# Changelog

## [1.2.0] - 2026-12-31

### Added
- Added the F-key Channels & Assets inspector for filtering and viewing the current frame's color and alpha channels
- Added YYEVA embedded layout reading and the next-preview detection policy controls (Smart / Metadata only / Relaxed, plus filename override toggle) in the preview mode menu

### Changed
- Refactored onto the shared MotionCore WPF shell and web controls (`MotionCore/MotionShell`, `motion-layout.js`, `motion-ui.js`, `motion-interactions.js`): toolbar panels, mutual-exclusion rules, background cycle/long-press palette, and `perf-profiler.js` metrics now share one implementation source (`AlphaVideoViewerPanel.xaml.cs` reduced by ~330 lines)
- Replaced Windows icon font glyphs with inline SVG icons so controls stay visible on systems missing icon fonts

### Documentation & CI
- Updated bilingual READMEs with recognition policy and packing documentation, landing page live MP4 compositing samples, mobile tab scrolling, and global quicklook-plugin-ship workflow

# Changelog

## [1.1.2] - 2026-12-29

### Changed
- Background button now matches the rest of the QuickLook player family and the existing cycle controls: a short click cycles default → checker → white → black, while holding for ~450 ms (or right-clicking) opens the full color palette; releasing a long press does not trigger an extra cycle

## [1.1.1] - 2026-12-23

### Added
- Shared `perf-profiler.js` engine aligned with PagViewer: per-frame whole-clip timeline, `max(60, (width+1)/4)` column aggregation, stacked colors, `#E00F42` over-budget warning, hover readout, and AVG/MAX statistics
- `alpha-compositor.js` now measures `texImage2D` texture upload and WebGL clear/draw separately per presented frame and reports `{ intervalMs, mediaTime, uploadUs, drawUs }` to the panel
- Panel rows for FPS, Render, Upload, and Frame Interval with current, AVG, and MAX values; header shows playback time; meta grid switched to the 4-column PagViewer layout
- Packing and Preview mode buttons now support click-cycle with a 450 ms long-press dropdown: Preview mode cycles Auto → Alpha → Alpha mask only → Plain video, while packing cycles the fixed options Auto detect → Half left → Right → Top → Bottom → Auto detect

### Changed
- Removed the 60-sample rolling frame-interval chart with fixed 16.67ms reference line; Render + Upload are stacked against a 16.67ms JS frame budget (33.3ms on the first column) while frame interval is shown separately
- Status dot turns `#E00F42` when current Render + Upload exceeds the 16.67ms budget
- Copy summary includes Render, Upload, and Frame Interval average values
- Top-bar buttons now follow one exclusive-open rule: pinning Info & Performance closes Preview mode / Alpha side menus and the color picker, while opening those menus or the color picker unpins the info panel; hover preview is suppressed while a menu is open
- Preview mode and Alpha side dropdowns stay mutually exclusive; clicking an already-open list closes it without changing the selection, and long-press release does not trigger an extra cycle

### Fixed
- Preview mode Auto now stays selected after auto-detection instead of being overwritten to Alpha; auto-detected plain-video fallback keeps Auto selected
- Alpha side menu shows the checked state for 自动识别 / manual sides based on the real auto/manual packing state; selecting 自动识别 returns to Auto mode and re-runs detection; manual packing selection exits Auto mode
- Packing click-cycle no longer walks all 20+ quad candidates: it cycles Auto detect → Half left → Right → Top → Bottom → Auto detect, returning to Auto within at most five clicks
- Quad-split candidates remain available from the long-press Alpha 位置 menu via 下一个四分幅候选; VAP metadata assets keep their single fixed layout and show a toast instead of silently ignoring clicks
- Manual packing selection now awaits its candidate layout before releasing the click-cycle busy lock

### Documentation
- Landing page now auto-loops interactive demos and documents Alpha mask view, frame stepping, transparent PNG export, and Info & Performance waveform
- Added real screenshots and demo video, aligned bilingual README templates, and synced quicklook-plugin-ship v2.4.0–v2.4.2

## [1.1.0] - 2026-11-25

### Added
- Streaming virtual-host video loading (`https://alphavideo.local/`) in `AlphaVideoViewerPanel`, removing full-file `File.ReadAllBytes` + base64 memory duplication
- `requestVideoFrameCallback`-driven WebGL rendering in `alpha-compositor.js`, eliminating GPU idle spinning while paused
- Alpha-only monochrome mask debug view (`MODE_AlphaOnly`) via `uViewMode` uniform in `alpha-compositor.js`
- Transparent PNG current-frame export (`#btnSave`) and clipboard copy (`Ctrl+C`)
- Frame-by-frame stepping (`#btnPrevFrame` / `#btnNextFrame`, `←` / `→` / `Space` shortcuts) and playback speed cycling (`0.5x` / `1x` / `1.5x` / `2x`)
- Unified bottom-right transparent Info & Performance overlay (`#perfOverlay`) with live FPS, frame-time waveform chart (`16.67ms` budget reference line + bar hover readout), drag/edge-resize, double-click reset, summary copy, file size, and `VAPX` tag
- Full bilingual Chinese/English `Translations.config` coverage for all new controls and telemetry labels
- Strict takeover mode in `Plugin.CanHandle` (takes over only on `Vapc` or `SplitCheck.AlphaLike`), plus force-takeover filename markers (`_alpha`, `.alpha`, `-alpha`, `_vap`, `.vap`, `-vap`)
- Unified monochrome spinning Loading indicator in `AlphaVideoViewerPanel.xaml(.cs)` with localized status text
- Headless CLI E2E test & screenshot script (`Scripts/test-cli.ps1`) supporting `-VerifyFeatures` and `-ScreenshotPath`

### Changed
- `Mp4Probe` and `FrameProbe` caches now validate `FileLength` + `LastWriteTimeUtc` fingerprints to prevent stale hits when files are replaced in place
- `FrameProbe` now skips black keyframe intros and uses foreground-only chroma contrast so all 5 official reference samples pass in strict mode
- Replaced `System.Text.Json` with built-in `System.Web.Extensions` (`JavaScriptSerializer`), eliminating `System.Runtime.CompilerServices.Unsafe` binding errors and shrinking `.qlplugin` size (`0.84 MB -> 0.48 MB`)
- Served streaming video via `https://alphavideo.local/__video__` (`WebResourceRequested` + `RangeStream` with CORS) instead of `SetVirtualHostNameToFolderMapping`, fixing `MEDIA_ERR_SRC_NOT_SUPPORTED` (code 4)
- Native monochrome gray/white styling (`--accent: #e0e0e0`), raised control/toolbar z-index (`25`), tightened `#perfOverlay` chart default height (`40px`), and removed top-left `#info` / old `#metaPanel`

## [1.0.0] - 2026-10-29

### Added
- Official VAP `vapc` metadata path: `Mp4Probe` scans top-level boxes for the Tencent VAP v2 `vapc` box and parses its JSON (`videoW/H`, `w/h`, `rgbFrame`, `aFrame`); when present the exact normalized rects go straight to the compositor (pixel-level alignment, no guessing) and `CanHandle` skips the decode self-check. Pixel detection remains the fallback for flattened assets without the box
- WebView2 transparent preview with a self-written WebGL compositor (`alpha-compositor.js`): two source rects from one frame texture, premultiplied `rgb × alpha`
- Loose split detection: MP4 `tkhd` pre-filter + per-frame pixel self-check (side-by-side / top-bottom halves, Tencent VAP quadrant masks at half resolution), scored by alpha purity × content colourfulness × bounding-box alignment
- Decode gate in `CanHandle`: Media Foundation `IMFSourceReader` samples a few RGB32 frames; ordinary MP4/MOV/M4V (both halves colourful) returns `false` so the built-in VideoViewer takes over; any uncertainty (missing decoder, ambiguous monochrome, decode error) keeps the pre-filter result — "would rather miss than grab"
- Auto fallback to the untouched video preview when no split is found or the composite is essentially empty
- Toolbar candidate flip, background cycle (default/checker/white/black/custom), zoom & pan
- `?autotest=<path>[|WxH]` browser harness hook for loading a sample straight into the detector
- README/AGENTS testing section documenting the native sample corpus
- CI build + packaging + tag-driven release

### Changed
- Preview-mode control is now a dropdown list (expand icon on the toolbar): **Auto** (default, pixel self-check decides) / **Alpha compositing** / **Plain video**, replacing the binary toggle; picking Auto re-runs the detection pass
- Alpha-side control is now a dropdown too: **Auto detect** (default) / manual half-split side (left/right/top/bottom) / next quarter-mask candidate, replacing the one-by-one flip cycling; with vapc metadata the manual items are disabled
- Flattened `Samples/external/` into a single `Samples/` and trimmed to the native demos shipped by their official repos (AlphaPlayer ×2, Tencent VAP `vap_demo`, YYEVA ×3); VAP-quadrant regression now keys off the native `vap_demo.mp4`

### Fixed
- `Scripts/update-version.ps1` no longer writes a raw commit hash into `AssemblyVersion` when the repo has no tags yet (`git describe --always` fallback) — local packaging and pre-tag CI builds used to fail with CS7034 (fix applied to all three plugin repos' scripts)

### Removed
- ffmpeg-generated placeholder samples and the hand-recombined `*_2to1` / transcoded `vap_*` fixtures — the pixel self-check matches the real files directly
- `?autotest=side|top` shortcuts (they pointed at the removed synthetic files); the generic `?autotest=<path>[|WxH]` form stays
