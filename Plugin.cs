using System;
using System.IO;
using System.Windows;
using QuickLook.Common.Plugin;
using QuickLook.Plugin.AlphaVideoViewer.Probing;

namespace QuickLook.Plugin.AlphaVideoViewer
{
    /// <summary>
    /// 接管「Alpha/RGB 左右或上下拼接」的透明视频（MP4/MOV），透明合成播放。
    /// 优先验证 VAP / YYEVA 元数据，否则按策略检查多帧；证据不足交回宿主。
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

            var policy = AlphaPolicy.Read();
            if (policy.AllowMarker && HasForceMarker(path)) return true;

            var probe = Mp4Probe.Probe(path);
            if (probe == null || probe.Layout == AlphaLayout.None) return false;

            // vapc 是官方写进文件的权威对位信息，命中即定案，无需像素自检
            if (probe.Vap != null) return true;
            if (policy.Mode == "metadata") return false;

            // 严格模式：仅当解码像素自检明确确认「近灰度遮罩 + 有色内容」特征（AlphaLike）时接管；
            // 普通视频（NotAlpha）或无法定论的素材（Unknown，如特殊编码 .mov / 纯暗灰画面）交回原生 VideoViewer。
            var check = FrameProbe.Check(path, probe.Width, probe.Height, probe.DurationSeconds, policy.Mode == "relaxed");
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
                panel.SetVapRects(probe.Vap.RgbRect, probe.Vap.AlphaRect, probe.Vap.OutW, probe.Vap.OutH, probe.Vap.IsVapx, probe.Vap.IsYy);
            return panel;
        }
    }

    // Both assemblies share one per-user policy. File name markers are an explicit override.
    internal sealed class AlphaPolicy
    {
        public string Mode = "smart";
        public bool AllowMarker = true;
        private static string Location => Path.Combine(
            Environment.GetEnvironmentVariable("MOTIONVIEWER_SETTINGS_ROOT") ??
            QuickLook.Common.Helpers.SettingHelper.LocalDataPath, "AlphaVideoViewer.policy");
        public static AlphaPolicy Read()
        {
            var p = new AlphaPolicy();
            try
            {
                if (!File.Exists(Location)) return p;
                var parts = File.ReadAllText(Location).Trim().Split('|');
                if (parts.Length == 2 && Valid(parts[0]))
                {
                    p.Mode = parts[0];
                    p.AllowMarker = parts[1] != "off";
                }
            }
            catch (Exception ex) { System.Diagnostics.Debug.WriteLine(ex.Message); }
            return p;
        }
        private static bool Valid(string mode) => mode=="metadata" || mode=="smart" || mode=="relaxed";
        public static void Save(string command)
        {
            var parts=command.Split('|');
            if(parts.Length!=3 || parts[0]!="alpha-policy" || !Valid(parts[1]) ||
               (parts[2]!="on" && parts[2]!="off")) return;
            Directory.CreateDirectory(Path.GetDirectoryName(Location));
            File.WriteAllText(Location,parts[1]+"|"+parts[2]);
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
