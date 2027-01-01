# QuickLook.Plugin.AlphaVideoViewer

<p align="center">
  <img src="docs/assets/alpha-logo-mono.png" width="96" height="96" alt="AlphaVideoViewer logo">
</p>

<p align="center">
  <a href="https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/releases"><img src="https://img.shields.io/github/v/release/yancongya/QuickLook.Plugin.AlphaVideoViewer?label=release" alt="Release"></a>
  <a href="https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/actions/workflows/build.yml"><img src="https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/actions/workflows/build.yml/badge.svg?branch=master" alt="Build"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/yancongya/QuickLook.Plugin.AlphaVideoViewer?label=license" alt="License"></a>
  <img src="https://img.shields.io/badge/QuickLook-4.x-4a6fa5" alt="QuickLook 4.x">
  <img src="https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-0078d4" alt="Windows 10 | 11">
  <img src="https://img.shields.io/badge/WebView2-WebGL%20compositor-5a5a5a" alt="WebView2 · WebGL compositor">
</p>

<p align="center"><a href="README.md">English</a> | <a href="README.zh-CN.md">简体中文</a></p>

A [QuickLook](https://github.com/QL-Win/QuickLook) plugin for previewing **alpha-channel transparent videos** used in live streaming — **[ByteDance AlphaPlayer](https://github.com/bytedance/AlphaPlayer)**, **[Tencent VAP](https://github.com/Tencent/vap)**, and **[YYEVA](https://github.com/yylive/YYEVA)** alpha/RGB-split assets (`.mp4` / `.mov` / `.m4v`) — as real transparent composites in a WebView2 panel. Repository: [yancongya/QuickLook.Plugin.AlphaVideoViewer](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer) · Landing page: [yancongya.github.io/QuickLook.Plugin.AlphaVideoViewer](https://yancongya.github.io/QuickLook.Plugin.AlphaVideoViewer/)

## Related repositories

| Repository | Description |
| --- | --- |
| [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) | Development and release guidelines (Agent Skill) for the plugin family |
| [QuickLook.Plugin.PagViewer](https://github.com/yancongya/QuickLook.Plugin.PagViewer) | PAG animation preview plugin |
| [QuickLook.Plugin.SvgaViewer](https://github.com/yancongya/QuickLook.Plugin.SvgaViewer) | SVGA animation preview plugin |
| [QuickLook.Plugin.GalaceanEffectsViewer](https://github.com/yancongya/QuickLook.Plugin.GalaceanEffectsViewer) | Galacean Effects scene preview plugin |
| [QuickLook.Plugin.MotionViewer](https://github.com/yancongya/QuickLook.Plugin.MotionViewer) | Aggregate preview plugin for PAG, SVGA, Alpha Video and Galacean Effects |
| [QuickLook.Plugin.PluginManager](https://github.com/yancongya/QuickLook.Plugin.PluginManager) | Plugin manager for QuickLook's data folder |
| [QuickLook](https://github.com/QL-Win/QuickLook) | QuickLook host application |

> Development and release work uses the global [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) Agent Skill. Install it with `skilldo install --url https://github.com/yancongya/quicklook-plugin-ship` (or `skilldo track-local` for a local checkout); this repository does not bundle a copy.

## Features

- **Live-streaming alpha formats**: targets Alpha/RGB split assets from ByteDance AlphaPlayer, Tencent VAP (`vapc`, including [Vap Pro samples](https://github.com/Tencent/vap/blob/master/MIGRATION.md)) and YYEVA (`.mp4` / `.mov` / `.m4v`), not generic transparent-video playback.
- **Metadata-first detection**: reads VAP `vapc` (`VAPX` is flagged in the info panel) and embedded YYEVA configuration first; a valid configuration confirms takeover immediately and skips pixel probing. Without metadata, MP4 dimensions are pre-filtered and Media Foundation probes pixels.
- **Three takeover policies**: hold the preview mode button to choose Smart (default, at least three distinct timestamps matching in the same layout), Metadata only (no pixel probing) or Relaxed (two frames), and toggle filename overrides separately. The setting is shared with the aggregated MotionViewer plugin and applies to the next file opened. Untagged, flat, short, undecodable or inconclusive clips are handed back to QuickLook; the frontend only composites and switches preview modes. Basic compositing excludes encrypted files and dynamic resource replacement.
- **WebGL compositing**: a minimal self-written compositor samples two source regions from one frame texture, outputs premultiplied `rgb × alpha`, and is driven by `requestVideoFrameCallback` so the GPU stays idle while paused; includes an Alpha-only grayscale debug view
- **Streaming video input**: loads video through a `WebResourceRequested` + `RangeStream` virtual route (`https://alphavideo.local/`) without duplicating the whole file as a base64 string
- **Playback & frame tools**: frame stepping (`←` / `→`), `Space` play/pause, speed cycling (`0.5x` / `1x` / `1.5x` / `2x`), progress seek, loop, volume, preview-mode and layout switching
- **Info & Performance overlay**: dimensions, source size, file size, detected layout, `VAPX` tag, duration, live FPS, and a frame-time chart with a `16.67ms` budget line; drag, edge-resize, double-click reset, copy summary
- **Export & viewing aids**: save the current frame as a transparent PNG beside the video, `Ctrl+C` to copy the transparent PNG, checkerboard/white/black/custom backgrounds, zoom and pan
- **Native WPF shell**: monochrome loading indicator, monochrome gray/white UI, and full Chinese/English localization

## Screenshots

Real plugin panel screenshots generated from the WPF/WebView2 panel by `Scripts/capture-screenshots.ps1` (1000×700 CSS viewport at 2×, `vap_demo.mp4`) and a 56-second screen recording from the current desktop build:

https://github.com/user-attachments/assets/63008fd4-4942-4028-bef5-a741ddf75c10

| Transparent preview | Info & Performance | Transparency over a light background |
| --- | --- | --- |
| ![Transparent preview](docs/assets/real-playback.en.png) | ![Info & Performance](docs/assets/real-info.en.png) | ![Transparency over a light background](docs/assets/real-background.en.png) |

## Installation

1. Download `QuickLook.Plugin.AlphaVideoViewer.qlplugin` from [Releases](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/releases)
2. Make sure QuickLook is running
3. Select the downloaded `.qlplugin` file and press Space to preview it
4. Click "Click here to install this plugin" to hand it to the official installer
5. Restart QuickLook

## Usage

1. Select a supported `.mp4`, `.mov`, or `.m4v` file in File Explorer
2. Press Space; the plugin takes over when VAP / YYEVA metadata, an enabled filename override or Smart/Relaxed pixel probing confirms an AlphaLike asset; otherwise QuickLook's native video preview handles it
3. Switch detection policy (applies to the next opened file), preview mode/packing, step frames, inspect performance, or export a transparent PNG

### Takeover detection policies (host)

| Policy | Behaviour | When to use |
| --- | --- | --- |
| Official metadata (always first) | VAP `vapc` (including Vap Pro) or embedded YYEVA config supplies `rgbFrame` / `aFrame`; takeover is confirmed and pixel probing is skipped | Most VAP and YYEVA assets |
| Smart (default) | Without metadata, Media Foundation samples frames and requires matte/colour alignment at three distinct timestamps in the same layout | Daily previews with a balance of accuracy and coverage |
| Metadata only | Accepts only VAP / YYEVA metadata plus filename overrides when enabled; skips pixel probing entirely | Strictly avoid taking over ordinary videos |
| Relaxed | Lowers matte and alignment thresholds; two matching timestamps are enough | Dark, short or faint-mask split clips, with a higher false-positive risk |

- To switch, hold the preview-mode button (~450 ms) to open the list, pick Smart / Metadata only / Relaxed under Open next time, and optionally set Allow filename override. Official metadata always takes priority and is not a fourth dropdown item.
- Forced filename markers (on by default): `_alpha`, `.alpha`, `-alpha`, `_vap`, `.vap` or `-vap` before the extension force takeover even without metadata; disable them if not wanted.
- Every policy excludes folders and non-`.mp4`/`.mov`/`.m4v` containers. `NotAlpha` (both halves colourful), failed decodes, flat or too-short clips and `Unknown` (too few matching frames) always go back to QuickLook instead of compositing on a geometry guess.

| Action | How |
| --- | --- |
| Play / Pause | `Space` or the play button |
| Step one frame | `←` / `→` or the previous/next frame buttons |
| Speed | The speed button (`0.5x` / `1x` / `1.5x` / `2x`) |
| Seek | Click or drag the progress bar |
| Preview mode | Top-right mode button: click cycles Auto / Alpha compositing / Alpha only / Plain video; hold (~450 ms) opens the full list plus detection policy and filename overrides |
| Packing layout | Top-right packing button: click cycles Auto / half Left / Right / Top / Bottom; hold (~450 ms) opens the list including Next quarter-mask candidate. VAP / YYEVA metadata clips keep their fixed official layout and manual entries are disabled |
| Save / copy PNG | Save button / `Ctrl+C` |
| Info & Performance panel | Top-right Info button (hover or click to pin; drag, edge-resize, double-click reset, copy summary) |
| Background | Top-right background button: click to cycle (default/checker/white/black); hold for ~450 ms or right-click to pick a custom color |
| Zoom / pan | `Ctrl` + mouse wheel / drag / double-click reset |
| Force takeover | Append `_alpha`, `.alpha`, `-alpha`, `_vap`, `.vap`, or `-vap` before the extension (toggleable in the mode menu) |

## Notes and caveats

- **Routing boundary**. Only `.mp4`, `.mov` and `.m4v` are checked. Uncertain matches go back to QuickLook.
- **Detection limits**: standalone `.vap` / ZIP / JSON project files are not parsed, and YYEVA dynamic elements are not restored; YYEVA only reads the embedded Alpha/RGB rectangle config in the MP4 `moov` box. Without metadata, half/quadrant layouts are inferred from pixels and composited with the inferred rectangles; VAP / YYEVA metadata clips keep the official fixed rectangles
- **Out of scope**: `.gif`, `.webm`, other transparent containers, and ordinary videos (no metadata, no active forced marker, or failed pixel probing) are not handled
- **PNG export**: the current frame is written beside the source video as `<name>_<timestamp>.png`, so that directory must be writable
- **Runtime dependency**: the player requires the WebView2 Runtime; frame probing uses Windows Media Foundation
- **System language**: the interface follows the selected/system language (Chinese/English)

## Requirements

- Windows 10/11
- [QuickLook](https://github.com/QL-Win/QuickLook) 4.x
- [WebView2 Runtime](https://developer.microsoft.com/en-us/microsoft-edge/webview2/) (usually pre-installed on Windows 10/11)

## Build from source

```powershell
git clone https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer.git
cd QuickLook.Plugin.AlphaVideoViewer
dotnet build -c Release
powershell -ExecutionPolicy Bypass -File Scripts/build.ps1
```

The package is `QuickLook.Plugin.AlphaVideoViewer.qlplugin`.

`Samples/` keeps only the native demos shipped directly by their official repositories; sources and licences are listed in [Samples/SOURCES.md](Samples/SOURCES.md). CLI end-to-end checks and screenshot verification:

```powershell
powershell -STA -ExecutionPolicy Bypass -File Scripts/test-cli.ps1 -VerifyFeatures
powershell -STA -ExecutionPolicy Bypass -File Scripts/test-cli.ps1 -ScreenshotPath preview.png
```

## Project structure

```
├── MotionCore/                        # Synced shared-core snapshot (manifest.json verified; do not edit by hand)
├── MotionModule.targets               # Module compile declaration shared by standalone and aggregate builds
├── Plugin.cs                          # Alpha Video format module (.mp4/.mov/.m4v + vapc/pixel probing) and standalone entry (Priority 100)
├── Probing/Mp4Probe.cs                # Top-level vapc metadata, MP4 tkhd/mvhd geometry prefilter
├── Probing/FrameProbe.cs              # Media Foundation pixel self-check
├── AlphaVideoViewerPanel.xaml(.cs)    # WebGL compositing playback adapter panel + streaming virtual host
├── Resources/Web/                     # alpha-compositor.js WebGL compositor + alpha-player.html format adapter UI
├── Samples/                           # Native demo corpus and SOURCES.md
├── Translations.config                # Chinese/English translations
├── Scripts/                           # build.ps1 / test-cli.ps1 / update-version.ps1
└── docs/                              # Landing page and docs/assets
```

### Shared core and maintenance

This repository owns only the Alpha Video format business: the `Format` in `Plugin.cs` handles the `.mp4` / `.mov` / `.m4v` `vapc` metadata and pixel-probe detection plus the standalone entry point (Priority 100), while `Probing/`, `AlphaVideoViewerPanel` and `Resources/Web` own probing, transparent-compositing adaptation and runtime assets.

The shared WPF shell, WebView2 lifecycle, message bridge, export, localization, common player controls, background interaction, performance sampling and shared web layout/interactions are maintained in the shared core inside the `quicklook-plugin-ship` Skill (`core/Shared`) and synchronized into this repository as the `MotionCore/` snapshot (with a `manifest.json` hash) by `sync-motion-core.py`. Do not edit `MotionCore/` by hand: change the shared core at its source, sync it, then verify and build both the standalone and aggregate plugins.

[QuickLook.Plugin.MotionViewer](https://github.com/yancongya/QuickLook.Plugin.MotionViewer) is the aggregate four-format preview plugin (Priority 101, with a format takeover menu) and reuses the same shared core and four format modules. In the aggregate workspace, `scripts/build-motion.ps1` first syncs the core snapshots automatically, then runs `sync-motion-modules.py` to copy the shared core and four format modules into the aggregate `QuickLook.Plugin.MotionViewer/` snapshot before building it, so shared-core fixes and format-business updates in this repository flow into the aggregate preview plugin on its next build. The standalone plugin keeps its own Priority and package and is released separately.

## Feedback

Please open an [issue](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/issues) — Chinese or English is welcome.

## Changelog

See [CHANGELOG.md](CHANGELOG.md)

## Credits & License

- [QuickLook](https://github.com/QL-Win/QuickLook) by QL-Win
- [ByteDance AlphaPlayer](https://github.com/bytedance/AlphaPlayer), [Tencent VAP](https://github.com/Tencent/vap), and [YYEVA](https://github.com/yylive/YYEVA) — format references and sample sources
- UI design references official QuickLook plugins (VideoViewer, ImageViewer)
- Sample files come from the official AlphaPlayer / Tencent VAP / YYEVA repositories — sources and licences are listed in [Samples/SOURCES.md](Samples/SOURCES.md)
- License: [GPL-3.0](LICENSE)
