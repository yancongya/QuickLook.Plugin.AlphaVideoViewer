<#
.SYNOPSIS
  Deterministic real WebView2-panel screenshots for README and landing pages.

.DESCRIPTION
  Mounts the real AlphaVideoViewer WPF panel with its WebView2 player
  off-screen, loads a repository VAP sample, drives real DOM controls through
  ExecuteScriptAsync, and captures each locale/state with
  CoreWebView2.CapturePreviewAsync. Default output: 2000x1400 PNG
  (1000x700 CSS viewport at ZoomFactor 2).

  -Check verifies image size/non-blank pixels and that README.md /
  README.zh-CN.md reference the localized assets inside Markdown tables.
#>
param(
    [string]$BundleBin = '',
    [ValidateSet('readme')]
    [string]$Preset = 'readme',
    [string[]]$Locale = @('zh-CN', 'en-US'),
    [int]$Width = 2000,
    [int]$Height = 1400,
    [double]$Zoom = 2,
    [string]$OutDir = '',
    [string]$Sample = '',
    [switch]$Check
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase

$repoRoot = Split-Path -Parent $PSScriptRoot
$binDir = Join-Path $repoRoot 'bin\Release'
$assemblyName = 'QuickLook.Plugin.AlphaVideoViewer'
if ($BundleBin) {
    $binDir = $BundleBin
    $assemblyName = 'QuickLook.Plugin.MotionViewer'
}
if ([string]::IsNullOrWhiteSpace($OutDir)) { $OutDir = Join-Path $repoRoot 'docs\assets' }
elseif (-not [System.IO.Path]::IsPathRooted($OutDir)) { $OutDir = Join-Path $repoRoot $OutDir }
$Locale = @($Locale | ForEach-Object { $_ -split ',' } | ForEach-Object { $_.Trim() } | Where-Object { $_ })
foreach ($cultureName in $Locale) {
    if ($cultureName -notin @('zh-CN', 'en-US')) { throw "Unknown locale '$cultureName'. Valid values: zh-CN, en-US" }
}
if ([string]::IsNullOrWhiteSpace($Sample)) { $Sample = Join-Path $repoRoot 'Samples\vap_demo.mp4' }
elseif (-not [System.IO.Path]::IsPathRooted($Sample)) { $Sample = Join-Path $repoRoot $Sample }

$states = @('playback', 'info', 'background')

function Get-LocaleSuffix([string]$cultureName) {
    if ($cultureName -like 'zh*') { return 'zh' }
    return 'en'
}

function Get-ExpectedShotPaths {
    foreach ($cultureName in $Locale) {
        $suffix = Get-LocaleSuffix $cultureName
        foreach ($state in $states) {
            $fileName = "real-$state.$suffix.png"
            [pscustomobject]@{
                Key = $state
                Culture = $cultureName
                FileName = $fileName
                Path = (Join-Path $OutDir $fileName)
            }
        }
    }
}

function Test-ImageNonBlank([string]$path) {
    $bmp = New-Object System.Drawing.Bitmap $path
    try {
        $seen = New-Object 'System.Collections.Generic.HashSet[int]'
        $stepX = [Math]::Max(1, [int]($bmp.Width / 24))
        $stepY = [Math]::Max(1, [int]($bmp.Height / 24))
        for ($y = 0; $y -lt $bmp.Height; $y += $stepY) {
            for ($x = 0; $x -lt $bmp.Width; $x += $stepX) {
                [void]$seen.Add($bmp.GetPixel($x, $y).ToArgb())
            }
        }
        return ($seen.Count -ge 6)
    } finally {
        $bmp.Dispose()
    }
}

function Invoke-Check {
    Add-Type -AssemblyName System.Drawing
    $pass = 0
    $fail = 0
    foreach ($shot in (Get-ExpectedShotPaths)) {
        if (-not (Test-Path -LiteralPath $shot.Path)) {
            Write-Host ("FAIL  missing  " + $shot.FileName) -ForegroundColor Red
            $fail++
            continue
        }
        $img = [System.Drawing.Image]::FromFile($shot.Path)
        try { $w = $img.Width; $h = $img.Height } finally { $img.Dispose() }
        if ($w -ne $Width -or $h -ne $Height) {
            Write-Host ("FAIL  size     {0} = {1}x{2}, expected {3}x{4}" -f $shot.FileName, $w, $h, $Width, $Height) -ForegroundColor Red
            $fail++
        } elseif (-not (Test-ImageNonBlank $shot.Path)) {
            Write-Host ("FAIL  blank    " + $shot.FileName) -ForegroundColor Red
            $fail++
        } else {
            Write-Host ("PASS  image    {0} ({1}x{2})" -f $shot.FileName, $w, $h) -ForegroundColor Green
            $pass++
        }
    }

    $readmeEn = Join-Path $repoRoot 'README.md'
    $readmeZh = Join-Path $repoRoot 'README.zh-CN.md'
    foreach ($pair in @(
        @{ Path = $readmeEn; Suffix = 'en'; Label = 'README.md' },
        @{ Path = $readmeZh; Suffix = 'zh'; Label = 'README.zh-CN.md' }
    )) {
        if (-not (Test-Path -LiteralPath $pair.Path)) {
            Write-Host ("FAIL  missing  " + $pair.Label) -ForegroundColor Red
            $fail++
            continue
        }
        $lines = [System.IO.File]::ReadAllLines($pair.Path)
        foreach ($state in $states) {
            $needle = "docs/assets/real-$state.$($pair.Suffix).png"
            $inTable = $false
            foreach ($line in $lines) {
                $trim = $line.Trim()
                if ($trim.StartsWith('|') -and $trim.Contains($needle) -and $trim.Contains('![')) {
                    $inTable = $true
                    break
                }
            }
            if ($inTable) {
                Write-Host ("PASS  table    {0} -> {1}" -f $pair.Label, $needle) -ForegroundColor Green
                $pass++
            } else {
                Write-Host ("FAIL  table    {0} -> {1} (must be inside a Markdown table row)" -f $pair.Label, $needle) -ForegroundColor Red
                $fail++
            }
        }
        $text = [System.IO.File]::ReadAllText($pair.Path)
        foreach ($stale in @('docs/assets/real-preview.png', 'docs/assets/real-info.png', 'docs/assets/real-background.png')) {
            if ($text.Contains($stale)) {
                Write-Host ("FAIL  stale    {0} still references {1}" -f $pair.Label, $stale) -ForegroundColor Red
                $fail++
            }
        }
    }

    Write-Host ''
    Write-Host ("TOTAL pass={0} fail={1}" -f $pass, $fail)
    if ($fail -gt 0) { exit 1 }
    exit 0
}

if ($Check) { Invoke-Check }

if (-not (Test-Path -LiteralPath (Join-Path $binDir "$assemblyName.dll"))) {
    throw "Build output not found in $binDir. Run Scripts\build.ps1 first."
}
if (-not (Test-Path -LiteralPath $Sample)) { throw "Sample not found: $Sample" }
$Sample = (Resolve-Path -LiteralPath $Sample).Path

$origTemp = $env:TEMP
$origTmp = $env:TMP
$tempDir = Join-Path ([System.IO.Path]::GetTempPath()) ("alpha-capture-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Path $tempDir -Force | Out-Null
$env:TEMP = $tempDir
$env:TMP = $tempDir

function Set-CaptureStateScript([string]$key) {
    return @"
(function() {
    if (!window.__capturePaused) {
        var pb = document.getElementById('btnPlayPause');
        if (pb) pb.click();
        window.__capturePaused = true;
    }
    var meta = document.getElementById('btnMeta');
    var wantMeta = '$key' === 'info';
    var metaOn = !!(meta && meta.classList.contains('pinned'));
    if (meta && wantMeta && !metaOn) meta.click();
    if (meta && !wantMeta && metaOn) meta.click();
    var bgName = '$key' === 'background' ? 'white' : 'default';
    var sw = document.querySelector('.swatch[data-bg="' + bgName + '"]');
    if (sw) sw.click();
    document.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
})();
"@
}

$pass = 0
$fail = 0
$exitCode = 0

try {
    [System.Reflection.Assembly]::LoadFrom((Join-Path $binDir 'QuickLook.Common.dll')) | Out-Null
    [System.Reflection.Assembly]::LoadFrom((Join-Path $binDir 'Microsoft.Web.WebView2.Core.dll')) | Out-Null
    [System.Reflection.Assembly]::LoadFrom((Join-Path $binDir 'Microsoft.Web.WebView2.Wpf.dll')) | Out-Null
    [System.Reflection.Assembly]::LoadFrom((Join-Path $binDir "$assemblyName.dll")) | Out-Null

    if (-not (Test-Path -LiteralPath $OutDir)) { New-Item -ItemType Directory -Path $OutDir -Force | Out-Null }

    foreach ($cultureName in $Locale) {
        $culture = [System.Globalization.CultureInfo]::GetCultureInfo($cultureName)
        [System.Threading.Thread]::CurrentThread.CurrentUICulture = $culture
        [System.Threading.Thread]::CurrentThread.CurrentCulture = $culture
        $suffix = Get-LocaleSuffix $cultureName
        $shots = @()
        foreach ($state in $states) {
            $shots += [pscustomobject]@{
                Key = $state
                Path = (Join-Path $OutDir "real-$state.$suffix.png")
            }
        }

        $ctx = New-Object QuickLook.Common.Plugin.ContextObject
        $plugin = New-Object "$assemblyName.Plugin"
        $plugin.Init()
        if (-not $plugin.CanHandle($Sample)) { throw "Plugin.CanHandle returned false for $Sample" }
        $plugin.Prepare($Sample, $ctx)
        $plugin.View($Sample, $ctx)
        $panel = $ctx.ViewerContent

        $script:wv = $panel.FindName('WebView')
        $script:loadingPanel = $panel.FindName('LoadingPanel')
        $script:win = New-Object System.Windows.Window
        $script:win.Title = 'AlphaVideoViewer Capture'
        $script:win.Width = $Width + 14
        $script:win.Height = $Height + 14
        $script:win.WindowStyle = 'None'
        $script:win.ShowInTaskbar = $false
        $script:win.ShowActivated = $false
        $script:win.Opacity = 0.01
        $script:win.Left = -32000
        $script:win.Top = -32000
        $script:win.Content = $panel

        $script:shotsForLocale = $shots
        $script:shotIndex = 0
        $script:loaded = $false
        $script:finished = $false
        $script:errMsg = $null
        $script:passedThisLocale = 0
        $script:failedThisLocale = 0
        $script:suffixForLocale = $suffix

        $script:stepTimer = New-Object System.Windows.Threading.DispatcherTimer
        $script:stepTimer.Add_Tick({
            $script:stepTimer.Stop()
            try {
                if ($script:phase -eq 'begin') {
                    $key = $script:shotsForLocale[$script:shotIndex].Key
                    $script:wv.CoreWebView2.ExecuteScriptAsync((Set-CaptureStateScript $key)) | Out-Null
                    $script:phase = 'capture'
                    $script:stepTimer.Interval = [TimeSpan]::FromMilliseconds(700)
                    $script:stepTimer.Start()
                } elseif ($script:phase -eq 'capture') {
                    $path = $script:shotsForLocale[$script:shotIndex].Path
                    $script:capStream = [System.IO.File]::Open($path, [System.IO.FileMode]::Create, [System.IO.FileAccess]::Write, [System.IO.FileShare]::ReadWrite)
                    $script:capKey = $script:shotsForLocale[$script:shotIndex].Key
                    $script:capOwnedStream = $script:capStream
                    $task = $script:wv.CoreWebView2.CapturePreviewAsync(
                        [Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat]::Png,
                        $script:capOwnedStream)
                    $task.GetAwaiter().OnCompleted([Action]{
                        try { $script:capOwnedStream.Dispose() } catch {}
                        Write-Host ("PASS  capture  real-{0}.{1}.png" -f $script:capKey, $script:suffixForLocale) -ForegroundColor Green
                        $script:passedThisLocale++
                        $script:shotIndex++
                        if ($script:shotIndex -lt $script:shotsForLocale.Count) {
                            $script:phase = 'begin'
                            $script:stepTimer.Interval = [TimeSpan]::FromMilliseconds(250)
                            $script:stepTimer.Start()
                        } else {
                            $script:finished = $true
                            $script:win.Close()
                        }
                    })
                }
            } catch {
                $script:failedThisLocale++
                Write-Host ("Capture step error (index={0}): {1}" -f $script:shotIndex, $_.Exception.Message) -ForegroundColor Yellow
                $script:errMsg = $_.Exception.Message
                $script:win.Close()
            }
        })

        $script:wv.add_CoreWebView2InitializationCompleted({
            param($s, $e)
            if (-not $e.IsSuccess) {
                $script:errMsg = 'WebView2 initialization failed'
                $script:win.Close()
                return
            }
            try { $script:wv.ZoomFactor = $Zoom } catch {}
            $script:wv.CoreWebView2.add_WebMessageReceived({
                param($s2, $e2)
                $raw = $e2.WebMessageAsJson
                if ($raw -match '"type"\s*:\s*"error"') {
                    $script:errMsg = $raw
                    $script:win.Close()
                    return
                }
                if ($raw -match '"type"\s*:\s*"loaded"' -and -not $script:loaded) {
                    if ($script:loadingPanel) { $script:loadingPanel.Visibility = [System.Windows.Visibility]::Collapsed }
                    $script:loaded = $true
                    $script:phase = 'begin'
                    $script:stepTimer.Interval = [TimeSpan]::FromMilliseconds(1900)
                    $script:stepTimer.Start()
                }
            })
        })

        $timeoutTimer = New-Object System.Windows.Threading.DispatcherTimer
        $timeoutTimer.Interval = [TimeSpan]::FromSeconds(40)
        $timeoutTimer.Add_Tick({
            $timeoutTimer.Stop()
            if (-not $script:finished) {
                if (-not $script:loaded) { Write-Host "Panel never received WebView loaded message." -ForegroundColor Yellow }
                $script:errMsg = 'Capture timed out'
                $script:win.Close()
            }
        })
        $timeoutTimer.Start()
        $script:win.ShowDialog() | Out-Null
        $timeoutTimer.Stop()
        $plugin.Cleanup()
        $script:win = $null

        if ($script:errMsg) { throw $script:errMsg }
        if (-not $script:loaded) { throw "Timed out waiting for loaded message ($cultureName)." }
        $pass += $script:passedThisLocale
        $fail += $script:failedThisLocale
    }
} catch {
    Write-Host ("FAIL  " + $_.Exception.Message) -ForegroundColor Red
    if ($_.ScriptStackTrace) { Write-Host $_.ScriptStackTrace -ForegroundColor DarkGray }
    $fail++
    $exitCode = 1
} finally {
    $env:TEMP = $origTemp
    $env:TMP = $origTmp
    if ($tempDir -and (Test-Path -LiteralPath $tempDir)) {
        Remove-Item -LiteralPath $tempDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

Write-Host ''
Write-Host ("TOTAL pass={0} fail={1}" -f $pass, $fail)
if ($fail -gt 0) { exit 1 }
exit $exitCode