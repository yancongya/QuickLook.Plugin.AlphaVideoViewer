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

面向**直播领域**的透明视频预览插件，适配 **[字节 AlphaPlayer](https://github.com/bytedance/AlphaPlayer)**、**[腾讯 VAP](https://github.com/Tencent/vap)**、**[YYEVA](https://github.com/yylive/YYEVA)** 等 Alpha/RGB 拼接素材（`.mp4` / `.mov` / `.m4v`），在 WebView2 面板中合成真正的透明画面。项目仓库：[yancongya/QuickLook.Plugin.AlphaVideoViewer](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer) · 在线介绍页：[yancongya.github.io/QuickLook.Plugin.AlphaVideoViewer](https://yancongya.github.io/QuickLook.Plugin.AlphaVideoViewer/)

## 相关仓库

| 仓库 | 说明 |
| --- | --- |
| [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) | 插件族开发与发布规范（Agent Skill）：打包、Release 说明、CI、宿主冒烟测试 |
| [QuickLook.Plugin.PagViewer](https://github.com/yancongya/QuickLook.Plugin.PagViewer) | PAG 动画预览插件 |
| [QuickLook.Plugin.SvgaViewer](https://github.com/yancongya/QuickLook.Plugin.SvgaViewer) | SVGA 动画预览插件 |
| [QuickLook.Plugin.GalaceanEffectsViewer](https://github.com/yancongya/QuickLook.Plugin.GalaceanEffectsViewer) | Galacean Effects 场景预览插件 |
| [QuickLook.Plugin.MotionViewer](https://github.com/yancongya/QuickLook.Plugin.MotionViewer) | PAG / SVGA / Alpha Video / Galacean Effects 四格式聚合预览插件 |
| [QuickLook.Plugin.PluginManager](https://github.com/yancongya/QuickLook.Plugin.PluginManager) | QuickLook 数据目录插件管理器 |
| [QuickLook](https://github.com/QL-Win/QuickLook) | QuickLook 官方宿主 |

> 开发与发版请配合全局 [quicklook-plugin-ship](https://github.com/yancongya/quicklook-plugin-ship) Agent Skill 使用：通过 `skilldo install --url https://github.com/yancongya/quicklook-plugin-ship` 安装，本地开发可用 `skilldo track-local` 指向本地仓库；本仓库不内嵌 Skill 副本。

## 功能特性

- **直播透明素材适配**：面向字节 AlphaPlayer、腾讯 VAP（`vapc`，含 [Vap Pro 官方示例](https://github.com/Tencent/vap/blob/master/MIGRATION.md)）与 YYEVA 的 Alpha/RGB 拼接素材（`.mp4` / `.mov` / `.m4v`），不是通用透明视频播放器。
- **元数据优先识别**：先读 VAP `vapc`（`VAPX` 会在信息面板标记）与 YYEVA 内嵌配置，有效配置直接定案并跳过像素自检；没有元数据时才进入 MP4 尺寸初筛与 Media Foundation 像素自检。
- **三档接管策略**：长按预览模式按钮可选智能识别（默认，同一布局至少 3 个不同时间戳确认）、仅官方元数据（不做像素探测）或宽松识别（2 帧确认），并可单独开关文件名强制识别。设置与 MotionViewer 聚合版共享，下次打开文件生效。无配置素材、纯色、过短、解码失败或无法定论时一律交回 QuickLook，前端只负责合成与模式切换。支持基础合成，不包含加密素材解密或动态资源替换。
- **WebGL 合成**：自写极简合成器从同一帧纹理取两个源矩形，预乘输出 `rgb × alpha`，由 `requestVideoFrameCallback` 按帧驱动（暂停时 GPU 不空转）；支持仅 Alpha 灰度遮罩调试视图
- **流式加载**：通过 `WebResourceRequested` + `RangeStream` 虚拟路由（`https://alphavideo.local/`）按字节切片读取视频，避免整文件 base64 内存拷贝
- **播放与逐帧工具**：逐帧步进（`←` / `→`）、`Space` 播放/暂停、倍速循环（`0.5x` / `1x` / `1.5x` / `2x`）、进度条跳转、循环、音量、预览模式与拼接布局切换
- **信息与性能面板**：显示尺寸、源视频尺寸、文件大小、布局、`VAPX` 标识、时长、实时 FPS 与带 `16.67ms` 预算线的帧耗时波形；支持拖拽、边缘缩放、双击复位与复制摘要
- **导出与查看辅助**：将当前帧保存为透明 PNG 到视频旁，按 `Ctrl+C` 复制透明 PNG；支持棋盘格/白色/黑色/自定义背景、缩放与平移
- **原生 WPF 外壳**：单色旋转 Loading 指示器、黑白灰界面、完整中英双语

## 界面预览

以下实拍截图由 `Scripts/capture-screenshots.ps1` 驱动真实 WPF/WebView2 面板自动生成（1000×700 逻辑视口、2× 输出，`vap_demo.mp4`），并附 56 秒实机演示视频：

https://github.com/user-attachments/assets/63008fd4-4942-4028-bef5-a741ddf75c10

| 透明合成预览 | 信息与性能面板 | 浅色背景下的透明效果 |
| --- | --- | --- |
| ![透明合成预览](docs/assets/real-playback.zh.png) | ![信息与性能面板](docs/assets/real-info.zh.png) | ![浅色背景下的透明效果](docs/assets/real-background.zh.png) |

## 安装

1. 从 [Releases](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/releases) 下载 `QuickLook.Plugin.AlphaVideoViewer.qlplugin`
2. 确保 QuickLook 正在运行
3. 选中下载的 `.qlplugin` 文件，按空格键预览
4. 点击「安装 / Click here to install this plugin」交给官方安装器
5. 重启 QuickLook

## 使用方法

1. 在资源管理器中选中受支持的 `.mp4`、`.mov` 或 `.m4v` 文件
2. 按空格键；VAP / YYEVA 元数据、开启的文件名强制标记或智能/宽松像素自检确认是 AlphaLike 时，插件接管预览；否则交回 QuickLook 原生视频预览
3. 在面板中切换识别策略（下次打开文件生效）、预览模式/拼接布局、逐帧检查、查看性能或导出透明 PNG

### 接管识别策略（宿主）

| 策略 | 行为 | 适用场景 |
| --- | --- | --- |
| 官方元数据（始终优先） | VAP `vapc`（含 Vap Pro）或 YYEVA 内嵌配置给出 `rgbFrame` / `aFrame`，命中即接管并跳过像素自检 | 绝大多数 VAP / YYEVA 素材 |
| 智能识别（默认） | 无元数据时用 Media Foundation 抽样，同一布局至少 3 个不同时间戳确认遮罩与彩色画面对位才接管 | 日常预览，兼顾准确与覆盖 |
| 仅官方元数据 | 只认 VAP / YYEVA 元数据与开启时的文件名强制标记，完全不做像素探测 | 严格避免误接管普通视频 |
| 宽松识别 | 降低遮罩纯度与对位阈值，2 帧确认即可接管 | 较暗、较短或遮罩较淡的拼接素材，误接管风险更高 |

- 切换方式：长按预览模式按钮（约 450ms）展开菜单，在「下次预览时接管」下拉中选择「智能识别 / 仅官方元数据 / 宽松识别」，并按需勾选「允许文件名强制识别」。官方元数据命中始终优先接管，不占下拉档位。
- 文件名强制标记（默认开启）：扩展名前带 `_alpha`、`.alpha`、`-alpha`、`_vap`、`.vap`、`-vap` 的文件即使没有元数据也会直接接管，可单独关闭。
- 所有策略都会先排除目录与非 `.mp4` / `.mov` / `.m4v` 容器；`NotAlpha`（两半都是彩色）、解码失败、纯色、过短或帧数不足（`Unknown`）一律交回 QuickLook，不会带着几何猜测继续合成。

| 操作 | 方式 |
| --- | --- |
| 播放 / 暂停 | `Space` 或播放按钮 |
| 逐帧步进 | `←` / `→` 或上一帧/下一帧按钮 |
| 倍速播放 | 倍速按钮（`0.5x` / `1x` / `1.5x` / `2x`） |
| 跳转 | 点击/拖拽进度条 |
| 预览模式 | 右上角模式按钮：点击轮换 自动 / 透明合成 / 仅 Alpha 遮罩 / 普通视频；长按（约 450ms）展开完整列表（含识别策略与文件名开关） |
| 拼接布局 | 右上角拼接按钮：点击轮换 自动 / 半幅左·右·上·下；长按（约 450ms）展开列表（含“下一个四分幅候选”）。VAP / YYEVA 元数据布局固定，手动项禁用 |
| 保存 / 复制 PNG | 保存按钮 / `Ctrl+C` |
| 信息与性能面板 | 右上角信息按钮（悬停或点击固定；支持拖拽、边缘缩放、双击复位、复制摘要） |
| 背景 | 右上角背景按钮：点击循环切换（默认/棋盘格/白/黑）；长按约 450ms 或右键选择自定义颜色 |
| 缩放 / 平移 | `Ctrl` + 鼠标滚轮 / 拖拽 / 双击复位 |
| 强制接管文件 | 在扩展名前加 `_alpha`、`.alpha`、`-alpha`、`_vap`、`.vap` 或 `-vap`（可在模式菜单关闭） |

## 注意事项

- **路由边界**：仅检测 `.mp4`、`.mov`、`.m4v`，证据不足时交回 QuickLook。
- **识别限制**：不解析独立 `.vap` / ZIP / JSON 工程文件，也不还原 YYEVA 动态元素；YYEVA 仅读取 MP4 `moov` 内嵌的 Alpha/RGB 坐标配置。无元数据时半幅/四分幅布局由像素推断并按推断矩形合成；VAP / YYEVA 元数据素材使用官方固定矩形
- **不适用范围**：`.gif`、`.webm` 等其他透明视频容器以及普通视频（无元数据、未加启用中的强制标记，或像素自检未通过）不在接管范围
- **PNG 导出**：当前帧写到源视频旁，文件名为 `<名称>_<时间戳>.png`，因此该目录需要可写
- **运行依赖**：播放器依赖 WebView2 Runtime；像素自检使用 Windows Media Foundation
- **界面语言**：跟随所选/系统语言切换中文/英文

## 系统要求

- Windows 10/11
- [QuickLook](https://github.com/QL-Win/QuickLook) 4.x
- [WebView2 Runtime](https://developer.microsoft.com/zh-cn/microsoft-edge/webview2/)（Windows 10/11 通常已预装）

## 从源码构建

```powershell
git clone https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer.git
cd QuickLook.Plugin.AlphaVideoViewer
dotnet build -c Release
powershell -ExecutionPolicy Bypass -File Scripts/build.ps1
```

产出 `QuickLook.Plugin.AlphaVideoViewer.qlplugin`。

`Samples/` 只保留各官方仓库直接提供的原生 demo，来源与许可见 [Samples/SOURCES.md](Samples/SOURCES.md)。CLI 端到端检查与截图自检：

```powershell
powershell -STA -ExecutionPolicy Bypass -File Scripts/test-cli.ps1 -VerifyFeatures
powershell -STA -ExecutionPolicy Bypass -File Scripts/test-cli.ps1 -ScreenshotPath preview.png
```

## 项目结构

```
├── MotionCore/                        # 共享核心同步快照（manifest.json 校验，请勿手改）
├── MotionModule.targets               # 独立版与聚合版共用的模块编译声明
├── Plugin.cs                          # Alpha Video 格式模块（.mp4/.mov/.m4v + vapc/像素自检）与独立版入口（Priority 100）
├── Probing/Mp4Probe.cs                # 顶层 vapc 元数据盒、MP4 tkhd/mvhd 尺寸与几何初筛
├── Probing/FrameProbe.cs              # Media Foundation 解码像素自检
├── AlphaVideoViewerPanel.xaml(.cs)    # WebGL 合成播放适配面板 + 流式虚拟主机
├── Resources/Web/                     # alpha-compositor.js WebGL 合成器 + alpha-player.html 格式适配界面
├── Samples/                           # 原生 demo 素材与 SOURCES.md
├── Translations.config                # 中英文翻译
├── Scripts/                           # build.ps1 / test-cli.ps1 / update-version.ps1
└── docs/                              # 落地页与 docs/assets 资源
```

### 共用核心与维护方式

本仓库只维护 Alpha Video 格式业务：`Plugin.cs` 中的 `Format` 负责 `.mp4` / `.mov` / `.m4v` 的 `vapc` 元数据与像素自检判定及独立版入口（Priority 100），`Probing/`、`AlphaVideoViewerPanel` 与 `Resources/Web` 负责探测、透明合成适配和运行资源。

公共 WPF 外壳、WebView2 生命周期、消息桥接、导出、界面语言、公共播放控件、背景交互、性能采样和通用 Web 布局/交互统一维护在 `quicklook-plugin-ship` Skill 的共享核心（`core/Shared`），并通过 `sync-motion-core.py` 同步为本仓库的 `MotionCore/` 快照（带 `manifest.json` 哈希校验）。请不要手改 `MotionCore/`；公共改动应回到共享核心完成并同步，再分别验证和构建独立版与聚合版。

同系列的 [QuickLook.Plugin.MotionViewer](https://github.com/yancongya/QuickLook.Plugin.MotionViewer) 是四格式聚合预览插件（Priority 101，带格式接管菜单），复用同一套共享核心与四个格式模块。在总工作区中，`scripts/build-motion.ps1` 会先自动同步核心快照，再通过 `sync-motion-modules.py` 把共享核心与四个格式模块同步到 `QuickLook.Plugin.MotionViewer/` 的聚合快照后构建总预览插件；因此共享核心修复和本仓库的格式业务更新会在总预览插件下一次构建时自动进入聚合版。独立插件保留自己的 Priority 和安装包，分别发布。

## 反馈

有问题或建议请直接开 [Issue](https://github.com/yancongya/QuickLook.Plugin.AlphaVideoViewer/issues)，中文或 English 均可。

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)

## 版权与许可

- [QuickLook](https://github.com/QL-Win/QuickLook) by QL-Win
- [字节 AlphaPlayer](https://github.com/bytedance/AlphaPlayer)、[腾讯 VAP](https://github.com/Tencent/vap)、[YYEVA](https://github.com/yylive/YYEVA) —— 格式参考与样例来源
- 界面设计参考 QuickLook 官方插件（VideoViewer、ImageViewer）
- 示例素材来自 AlphaPlayer / 腾讯 VAP / YYEVA 官方仓库，来源与许可见 [Samples/SOURCES.md](Samples/SOURCES.md)
- License: [GPL-3.0](LICENSE)
