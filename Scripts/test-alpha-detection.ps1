# Run with Windows PowerShell -STA after a Release build. Requires FFmpeg on PATH.
param([string]$Cases,[switch]$FetchOfficial,[string]$Bin)
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot
if(!$Cases){$Cases=Join-Path $env:TEMP ("alpha-regression-"+[guid]::NewGuid().ToString('N'))}
if(!$Bin){$Bin=Join-Path $repo 'bin\Release'}
$Bin=(Resolve-Path $Bin).Path
[IO.Directory]::CreateDirectory($Cases)|Out-Null
$Cases=(Resolve-Path $Cases).Path
$settings=Join-Path $Cases ([guid]::NewGuid().ToString('N'))
[IO.Directory]::CreateDirectory($settings)|Out-Null
$env:MOTIONVIEWER_SETTINGS_ROOT=$settings
$policy=Join-Path $settings 'AlphaVideoViewer.policy'
Add-Type -AssemblyName PresentationFramework,PresentationCore,WindowsBase,System.Web.Extensions
[Reflection.Assembly]::LoadFrom("$Bin\QuickLook.Common.dll")|Out-Null
$dll=Get-ChildItem "$Bin\QuickLook.Plugin.*.dll" | Select-Object -First 1
$asm=[Reflection.Assembly]::LoadFrom($dll.FullName)
$plugin=$asm.CreateInstance($dll.BaseName+'.Plugin')
if(!$plugin){throw 'Cannot instantiate viewer'}
$samples=Join-Path $repo Samples
if(!(Test-Path "$samples\vap_demo.mp4")){$samples=Join-Path $repo 'alphavideoviewer\Samples'}
$bad=@{
    black='drawbox=x=0:y=0:w=iw/2:h=ih:color=black:t=fill'
    gray='drawbox=x=0:y=0:w=iw/2:h=ih:color=gray:t=fill'
    transition="drawbox=x=0:y=0:w=iw/2:h=ih:color=black:t=fill:enable='between(t,0,0.8)'"
    comparison='split[a][b];[a]hue=s=0[c];[c][b]hstack'
    ordinary='null'
    dark='drawbox=x=0:y=0:w=iw:h=ih/2:color=black:t=fill'
    editor='drawbox=x=0:y=0:w=iw/2:h=ih:color=black:t=fill,drawbox=x=20:y=80:w=230:h=22:color=white:t=fill'
    portrait='scale=360:640'
    square='scale=480:480'
    monochrome='hue=s=0'
    letterbox='pad=640:640:0:140'
}
$good=@()
foreach($n in 'demo','vap_car_ronghe','vap_king_ronghe','yy'){
    $leaf="pro-$n"
    $url="https://raw.githubusercontent.com/Tencent/vap/master/Android/VapProDemo/app/src/main/assets/$n.mp4"
    if($n -eq 'yy'){$leaf='yy';$url='https://raw.githubusercontent.com/yylive/YYEVA-Web/main/projects/es5-demo/public/demo3/dynamic_264_mid.mp4'}
    $path="$Cases\$leaf.mp4"
    if($FetchOfficial -and !(Test-Path $path)){Invoke-WebRequest -UseBasicParsing $url -OutFile $path}
    if(Test-Path $path){$good+=$path}
}
foreach($n in $bad.Keys){
    if(!(Test-Path "$Cases\$n.mp4")){
        & ffmpeg -loglevel error -nostdin -f lavfi -i testsrc2=s=640x360:d=4:r=24 -vf $bad[$n] -preset ultrafast -threads 2 -g 12 "$Cases\$n.mp4"
        if($LASTEXITCODE){throw "FFmpeg: $n"}
    }
}
$rows=New-Object Collections.ArrayList
function Assert-Route([string]$Path,[bool]$Expected,[string]$Mode='smart|on'){
    [IO.File]::WriteAllText($policy,$Mode)
    $sw=[Diagnostics.Stopwatch]::StartNew()
    $first=$plugin.CanHandle($Path)
    $cold=$sw.Elapsed.TotalMilliseconds
    $sw.Restart()
    $again=$plugin.CanHandle($Path)
    $warm=$sw.Elapsed.TotalMilliseconds
    $row=[pscustomobject]@{case=(Split-Path $Path -Leaf);policy=$Mode;expected=$Expected;actual=$first;pass=($Expected -eq $first -and $Expected -eq $again);firstMs=[math]::Round($cold,2);repeatMs=[math]::Round($warm,2)}
    [void]$rows.Add($row)
}
foreach($n in $bad.Keys){Assert-Route "$Cases\$n.mp4" $false}
foreach($p in ($good+@("$samples\vap_demo.mp4"))){Assert-Route $p $true 'metadata|off'}
foreach($name in 'alphaplayer_demo_video','alphaplayer_heartbeats'){
    $path="$samples\$name.mp4"
    Assert-Route $path $true
    Assert-Route $path $false 'metadata|off'
    Assert-Route $path $true 'relaxed|off'
}
$forced="$settings\manual_alpha.mp4"
Copy-Item "$Cases\ordinary.mp4" $forced
Assert-Route $forced $true
Assert-Route $forced $false 'smart|off'
Assert-Route $forced $false 'metadata|off'
$broken="$settings\broken.mp4"
[IO.File]::WriteAllBytes($broken,[byte[]](0..15))
Assert-Route $broken $false
$changed="$settings\changed.mp4"
Copy-Item "$samples\vap_demo.mp4" $changed
Assert-Route $changed $true
Copy-Item "$Cases\ordinary.mp4" $changed -Force
Assert-Route $changed $false
# An ordinary video with a forged, overlapping matte must not bypass the detector.
$fake="$settings\overlap.mp4"
$payload=[Text.Encoding]::UTF8.GetBytes('{"info":{"videoW":640,"videoH":360,"w":320,"h":360,"rgbFrame":[0,0,320,360],"aFrame":[0,0,320,360]}}')
$size=[BitConverter]::GetBytes([int]($payload.Length+8))
[Array]::Reverse($size)
[IO.File]::WriteAllBytes($fake,[IO.File]::ReadAllBytes("$Cases\ordinary.mp4")+$size+[Text.Encoding]::ASCII.GetBytes('vapc')+$payload)
Assert-Route $fake $false
if(Test-Path "$Cases\yy.mp4"){
    $bytes=[IO.File]::ReadAllBytes("$Cases\yy.mp4")
    $idx=[Text.Encoding]::ASCII.GetString($bytes).IndexOf('yyeffectmp4json[[',[StringComparison]::Ordinal)
    if($idx -lt 0){throw 'Expected a YYEVA metadata marker'}
    $bytes[$idx+18]=33
    $invalid="$settings\corrupt.mp4"
    [IO.File]::WriteAllBytes($invalid,$bytes)
    Assert-Route $invalid $false 'metadata|off'
}
# Fixed synthetic mattes in all four orientations. No filename overrides.
foreach($axis in 'hstack','vstack'){
    foreach($pair in '[a][b]','[b][a]'){
        $movie=Join-Path $settings ("layout-"+[guid]::NewGuid().ToString('N')+".mp4")
        & ffmpeg -loglevel error -nostdin -f lavfi -i 'color=black:s=320x240:d=3:r=24' -filter_complex "split[x][y];[x]drawbox=x=50:y=60:w=90:h=95:c=white:t=fill[a];[y]drawbox=x=50:y=60:w=90:h=95:c=red:t=fill[b];$pair$axis" -threads 2 -g 12 -preset ultrafast $movie
        if($LASTEXITCODE){throw "FFmpeg layout fixture"}
        Assert-Route $movie $true
        if($axis -eq 'vstack' -and $pair -eq '[a][b]' -and !(Test-Path "$Cases\vertical.mp4")){
            Copy-Item $movie "$Cases\vertical.mp4"
        }
    }
}
$rows | Export-Csv "$settings\routes.csv" -NoTypeInformation -Encoding UTF8
Write-Host "$($dll.BaseName) $($rows.Count) cases $settings"
$fail=@($rows|Where-Object {!$_.pass})
if($fail){$fail|Format-Table;throw "$($fail.Count) route failures"}
