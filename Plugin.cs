using System;
using System.IO;
using System.Windows;
using QuickLook.Common.Plugin;
using QuickLook.Plugin.AlphaVideoViewer.Probing;

namespace QuickLook.Plugin.AlphaVideoViewer
{
    /// <summary>
    /// 接管「Alpha/RGB 左右或上下拼接」的透明视频（MP4/MOV），透明合成播放。
    /// 三级判定：vapc 元数据（腾讯 VAP v2 官方对位坐标）命中即定案；
    /// 无 vapc 时走容器 tkhd 宽高比初筛 + 解码像素自检（FrameProbe）确认拼接特征；
    /// 普通 MP4（两半都彩色）经自检确认后交回内置 VideoViewer，无法定论时才沿用初筛（宁漏勿抢）。
    /// </summary>
    internal sealed class Format : MotionCore.IFormat
    {
        public bool SupportsPath(string path) =>
            path.EndsWith(".mp4", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".mov", StringComparison.OrdinalIgnoreCase) ||
                path.EndsWith(".m4v", StringComparison.OrdinalIgnoreCase);

        public bool CanHandle(string path)
        {
            if (Directory.Exists(path)) return false;

            if (HasForceMarker(path)) return true;

            var probe = Mp4Probe.Probe(path);
            if (probe == null || probe.Layout == AlphaLayout.None) return false;

            // vapc 是官方写进文件的权威对位信息，命中即定案，无需像素自检
            if (probe.Layout == AlphaLayout.Vapc) return true;

            // 严格模式：仅当解码像素自检明确确认「近灰度遮罩 + 有色内容」特征（AlphaLike）时接管；
            // 普通视频（NotAlpha）或无法定论的素材（Unknown，如特殊编码 .mov / 纯暗灰画面）交回原生 VideoViewer。
            var check = FrameProbe.Check(path, probe.Width, probe.Height, probe.DurationSeconds);
            return check == SplitCheck.AlphaLike;
        }

        private static bool HasForceMarker(string path)
        {
            var stem = Path.GetFileNameWithoutExtension(path);
            if (string.IsNullOrEmpty(stem)) return false;
            return stem.EndsWith("_alpha", StringComparison.OrdinalIgnoreCase) ||
                   stem.EndsWith(".alpha", StringComparison.OrdinalIgnoreCase) ||
                   stem.EndsWith("-alpha", StringComparison.OrdinalIgnoreCase) ||
                   stem.EndsWith("_vap", StringComparison.OrdinalIgnoreCase) ||
                   stem.EndsWith(".vap", StringComparison.OrdinalIgnoreCase) ||
                   stem.EndsWith("-vap", StringComparison.OrdinalIgnoreCase);
        }

        public string TitleSuffix => "";
        public MotionCore.MotionShell Create(string path)
        {
            var panel = new AlphaVideoViewerPanel();

            // CanHandle 阶段结果已缓存（60s TTL），此处直接复用探测数据
            var probe = Mp4Probe.Probe(path);
            if (probe != null && probe.Layout != AlphaLayout.None)
                panel.SetDetectedSize(probe.Width, probe.Height);

            // vapc 元数据直送前端：精确矩形跳过像素检测，对位由官方坐标决定
            if (probe != null && probe.Layout == AlphaLayout.Vapc && probe.Vap != null)
                panel.SetVapRects(probe.Vap.RgbRect, probe.Vap.AlphaRect, probe.Vap.OutW, probe.Vap.OutH, probe.Vap.IsVapx);
            return panel;
        }
    }

#if !MOTION_BUNDLE
    public sealed class Plugin : MotionCore.Viewer
    {
        private static readonly Format Module = new Format();
        public Plugin() : base(600, 440) { }
        public override int Priority => 100;
        internal override MotionCore.IFormat Candidate(string path) => Module.SupportsPath(path) ? Module : null;
    }
#endif
}
