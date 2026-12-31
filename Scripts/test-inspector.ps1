param(
    [string]$BundleBin = '',
    [string]$OutDir = ''
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName PresentationFramework, PresentationCore, WindowsBase, System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$repoRoot = Split-Path -Parent $PSScriptRoot
$workspace = Split-Path -Parent $repoRoot
$binDir = Join-Path $repoRoot 'bin\Release'
$assemblyName = 'QuickLook.Plugin.AlphaVideoViewer'
if ($BundleBin) {
    $binDir = (Resolve-Path -LiteralPath $BundleBin).Path
    $assemblyName = 'QuickLook.Plugin.MotionViewer'
}
if ([string]::IsNullOrWhiteSpace($OutDir)) {
    $OutDir = Join-Path $workspace ("scratch\layer-inspector\alpha-" + [DateTime]::Now.ToString('yyyyMMdd-HHmmss'))
}
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null
$OutDir = (Resolve-Path -LiteralPath $OutDir).Path
$samplePath = Join-Path $repoRoot 'Samples\alphaplayer_heartbeats.mp4'
Write-Host "Alpha inspector test bin: $binDir"
Write-Host "Alpha inspector test out: $OutDir"

$script:passCount = 0
function Assert-True([bool]$Condition, [string]$Label) {
    if (-not $Condition) { throw "ASSERT FAILED: $Label" }
    $script:passCount++; Write-Host "PASS $Label"
}
function Assert-Equal($Actual, $Expected, [string]$Label) {
    if ("$Actual" -ne "$Expected") { throw "ASSERT FAILED: $Label (expected '$Expected', got '$Actual')" }
    $script:passCount++; Write-Host "PASS $Label"
}
foreach ($dll in 'QuickLook.Common', 'Microsoft.Web.WebView2.Core', 'Microsoft.Web.WebView2.Wpf', $assemblyName) {
    [Reflection.Assembly]::LoadFrom((Join-Path $binDir "$dll.dll")) | Out-Null
}
$script:wv = $null; $script:win = $null; $script:plugin = $null
function Wait-Motion([scriptblock]$Condition, [int]$TimeoutSec = 20) {
    $timer = [Diagnostics.Stopwatch]::StartNew()
    while (-not (& $Condition)) {
        if ($timer.Elapsed.TotalSeconds -gt $TimeoutSec) { throw "Timeout waiting for condition" }
        [Windows.Forms.Application]::DoEvents(); Start-Sleep -Milliseconds 25
    }
}
function Invoke-Js([string]$Js) {
    $pending = $script:wv.CoreWebView2.ExecuteScriptAsync($Js)
    Wait-Motion { $pending.IsCompleted }
    return $pending.Result
}
function JsBool([string]$Expr) { return ((Invoke-Js $Expr) -eq 'true') }
function JsVal([string]$Expr) {
    $raw = Invoke-Js $Expr
    if ($raw -eq 'null' -or $raw -eq 'undefined') { return $null }
    return ($raw | ConvertFrom-Json)
}
function Save-Shot([string]$Name) {
    $path = Join-Path $OutDir $Name
    $fs = [IO.File]::Open($path, [IO.FileMode]::Create, [IO.FileAccess]::Write, [IO.FileShare]::ReadWrite)
    try {
        $task = $script:wv.CoreWebView2.CapturePreviewAsync([Microsoft.Web.WebView2.Core.CoreWebView2CapturePreviewImageFormat]::Png, $fs)
        Wait-Motion { $task.IsCompleted } 15
        if ($task.IsFaulted) { throw "Capture failed: $Name" }
    } finally { $fs.Dispose() }
    Write-Host "SHOT $path"
}
$origTemp = $env:TEMP; $origTmp = $env:TMP
$tempSettings = Join-Path ([IO.Path]::GetTempPath()) ("mi-alpha-" + [Guid]::NewGuid().ToString('N').Substring(0, 8))
$env:MOTIONVIEWER_SETTINGS_ROOT = $tempSettings
New-Item -ItemType Directory -Path $tempSettings -Force | Out-Null
$exitCode = 0
try {
    [Threading.Thread]::CurrentThread.CurrentUICulture = [Globalization.CultureInfo]::GetCultureInfo('zh-CN')
    [Threading.Thread]::CurrentThread.CurrentCulture = [Globalization.CultureInfo]::GetCultureInfo('zh-CN')
    $script:plugin = New-Object "$assemblyName.Plugin"
    if ($script:plugin.PSObject.Methods['Init']) { $script:plugin.Init() }
    $ctx = New-Object QuickLook.Common.Plugin.ContextObject
    if (-not $script:plugin.CanHandle($samplePath)) { throw "CanHandle false" }
    $script:plugin.Prepare($samplePath, $ctx)
    $script:plugin.View($samplePath, $ctx)
    $panel = $ctx.ViewerContent
    $script:wv = $panel.FindName('WebView')
    $script:win = New-Object System.Windows.Window
    $script:win.Width = 1000; $script:win.Height = 700
    $script:win.ShowInTaskbar = $false; $script:win.Left = -3000; $script:win.Top = -100; $script:win.ShowActivated = $false
    $script:win.Content = $panel; $script:win.Show()
    Wait-Motion { $script:wv.CoreWebView2 -and (Invoke-Js "document.getElementById('status').style.display === 'none' && !!document.getElementById('btnStruct')") -eq 'true' } 30

    $init = JsVal "({ rows: document.querySelectorAll('.s-row[data-row-id]').length, hasInspector: !!window.__alphaInspector })"
    Assert-True ($init.rows -eq 0 -and ($init.hasInspector -eq $false)) 'alpha: inspector not created while panel closed'

    Invoke-Js "document.getElementById('btnStruct').click(); 'ok'" | Out-Null
    Wait-Motion { (JsBool "document.getElementById('structPanel').classList.contains('show') && document.querySelectorAll('.s-row[data-row-id]').length === 4 && !!window.__alphaInspector") } 8
    Wait-Motion { (JsBool "window.__miStats().resourceCount === 4 && window.__miStats().ready >= 1 && window.__miStats().pending === 0 && window.__miStats().running === 0") } 20
    $opened = JsVal "({ ids: Array.from(document.querySelectorAll('.s-row[data-row-id]')).map(r => r.getAttribute('data-row-id')), stats: window.__miStats(), ch: window.__alphaChannelItems().map(x => ({ id: x.id, name: x.name, resourceId: x.resourceId, caps: x.capabilities })) })"
    Assert-Equal @($opened.ids).Count 4 'alpha: four channel rows built'
    Assert-Equal $opened.stats.resourceCount 4 'alpha: all four channels indexed as resources'
    Assert-True (@($opened.ids) -contains 'channel_composite' -and @($opened.ids) -contains 'channel_rgb' -and @($opened.ids) -contains 'channel_mask' -and @($opened.ids) -contains 'channel_source') 'alpha: composite/rgb/mask/source channels available'
    Assert-True (@($opened.ch | Where-Object { $_.caps.locate -or $_.caps.hide -or $_.caps.isolate -or $_.caps.export }).Count -eq 0) 'alpha: no per-layer actions declared without runtime layer API'

    # Select each channel, verify preview renders and content differs across channels.
    $hashes = @()
    foreach ($cid in @('channel_composite', 'channel_rgb', 'channel_mask', 'channel_source')) {
        Invoke-Js "window.__alphaInspector.clearSelection(); document.querySelector('.s-row[data-row-id=$cid]').click(); 'ok'" | Out-Null
        Wait-Motion { (JsBool "document.querySelector('#structFooter .mi-preview-media')?.dataset.state === 'ready'") } 10
        $sig = JsVal @"
(() => {
  const c = document.querySelector('#structFooter .mi-preview-canvas');
  if (!c || !c.width || !c.height) return { ok: false };
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261 >>> 0, nonzero = 0;
  for (let i = 0; i < d.length; i += 16) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; h ^= d[i+3]; h = Math.imul(h, 16777619) >>> 0; if (d[i+3]) nonzero++; }
  return { ok: true, hash: h.toString(16), nonzero, w: c.width, h: c.height, selected: window.__miStats().selectedId, actions: document.querySelectorAll('#structFooter .mi-action').length };
})()
"@
        Assert-True ($sig.ok -and $sig.selected -eq $cid) "alpha: $cid selects and renders preview"
        Assert-True ($sig.actions -eq 0) "alpha: $cid exposes no unsupported layer actions"
        $hashes += $sig.hash
    }
    Assert-True (@($hashes | Select-Object -Unique).Count -ge 2) 'alpha: channel previews render distinct pixels'
    $footer = [string](JsVal "document.getElementById('structFooter').innerText")
    Assert-True ($footer -match '源帧|Source|当前|合成') 'alpha: channel preview carries source description'
    Save-Shot 'alpha-zh-channel.png'

    # Resources tab + reverse-reference jump.
    Invoke-Js "document.querySelectorAll('.mi-tab')[1].click(); 'ok'" | Out-Null
    Start-Sleep -Milliseconds 200; [Windows.Forms.Application]::DoEvents()
    $res = JsVal "({ cells: document.querySelectorAll('.mi-res-cell').length, counts: Array.from(document.querySelectorAll('.mi-res-cell')).map(c => Number(c.querySelector('.mi-res-count')?.textContent || 0)) })"
    Assert-Equal $res.cells 4 'alpha: resource grid shows four channel resources'
    Assert-True (@($res.counts | Where-Object { $_ -ge 1 }).Count -eq 4) 'alpha: each channel resource reports its reference'
    Invoke-Js "document.querySelector('.mi-res-cell').click(); 'ok'" | Out-Null
    Wait-Motion { (JsBool "document.querySelector('#structFooter .mi-ref-btn') !== null") } 5
    Invoke-Js "document.querySelector('#structFooter .mi-ref-btn').click(); 'ok'" | Out-Null
    Wait-Motion { (JsBool "window.__miStats().selectedId !== '' && window.__miStats().activeTab === 'layers'") } 5
    Assert-True ((JsVal "window.__miStats().selectedId") -ne '') 'alpha: reverse reference jumps back to channel row'

    # Multi-select disabled.
    $multi = JsVal @'
(() => {
  const rows = document.querySelectorAll('.s-row[data-row-id]');
  window.__alphaInspector.clearSelection();
  rows[0].click();
  rows[1].dispatchEvent(new MouseEvent('click', { bubbles: true, ctrlKey: true }));
  return { stats: window.__miStats(), highlighted: document.querySelectorAll('.s-row.selected').length };
})()
'@
    Assert-Equal $multi.stats.multiSelected $false 'alpha: multi-select stays disabled'
    Assert-True (@($multi.stats.selectedIds).Count -le 1) 'alpha: ctrl-click does not accumulate selection'

    # Esc clears selection but keeps panel open (Core intercepts before host shortcut close).
    Invoke-Js "window.__alphaInspector.clearSelection(); document.querySelector('.s-row[data-row-id=channel_composite]').click(); 'ok'" | Out-Null
    Wait-Motion { (JsBool "window.__miStats().selectedId === 'channel_composite'") } 4
    Invoke-Js "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })); 'ok'" | Out-Null
    Wait-Motion { (JsBool "window.__miStats().selectedId === ''") } 5
    Assert-Equal (JsVal "window.__miStats().selectedId") '' 'alpha: Esc clears channel selection'
    Assert-True (JsBool "document.getElementById('structPanel').classList.contains('show')") 'alpha: Esc keeps inspector panel open'

    # Step frame triggers debounced channel refresh and previews remain ready.
    $t0 = JsVal "window.__alphaChannelItems().find(x => x.id === 'channel_source').detail.time"
    Invoke-Js "document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', code: 'ArrowRight', bubbles: true, cancelable: true })); 'ok'" | Out-Null
    Start-Sleep -Milliseconds 350; [Windows.Forms.Application]::DoEvents()
    $afterSeek = JsVal "({ time: window.__alphaChannelItems().find(x => x.id === 'channel_source').detail.time, ready: window.__miStats().ready, rows: document.querySelectorAll('.s-row[data-row-id]').length })"
    Assert-True ($afterSeek.rows -eq 4) 'alpha: channel rows remain after frame step refresh'
    Assert-True ($afterSeek.time -ne $t0) 'alpha: channel detail time follows playback seek'
    Wait-Motion { (JsBool "window.__miStats().pending === 0 && window.__miStats().running === 0") } 8
    Save-Shot 'alpha-zh-final.png'
} catch {
    Write-Host "FAIL $($_.Exception.Message)"
    try { if ($script:wv) { Save-Shot 'failure.png' } } catch {}
    $exitCode = 1
} finally {
    if ($script:win) { try { $script:win.Close() } catch {} }
    if ($script:plugin) { try { $script:plugin.Cleanup() } catch {} }
    $env:TEMP = $origTemp; $env:TMP = $origTmp
    try { Remove-Item -LiteralPath $tempSettings -Recurse -Force -ErrorAction SilentlyContinue } catch {}
}
Write-Host "TOTAL pass=$($script:passCount) fail=$(if ($exitCode -eq 0) { 0 } else { 1 })"
exit $exitCode
