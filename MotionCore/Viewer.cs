using System;
using System.IO;
using System.Windows;
using QuickLook.Common.Plugin;

namespace MotionCore
{
    internal interface IFormat
    {
        bool SupportsPath(string path);
        bool CanHandle(string path);
        MotionShell Create(string path);
        string TitleSuffix { get; }
    }

    // QuickLook creates a new viewer after matching. Never cache a match on the viewer.
    public abstract class Viewer : IViewer
    {
        private static double _width, _height;
        private readonly Size _defaultSize;
        private MotionShell _panel;
        internal Viewer(int width, int height) { _defaultSize = new Size(width, height); }
        public abstract int Priority { get; }
        internal abstract IFormat Candidate(string path);
        internal virtual void Configure(MotionShell panel) { }
        public void Init() { }
        public bool CanHandle(string path)
        {
            var candidate = string.IsNullOrEmpty(path) ? null : Candidate(path);
            if (candidate == null) return false;
            var start = System.Diagnostics.Stopwatch.GetTimestamp();
            bool matched = candidate.CanHandle(path);
            MotionTrace.Mark(matched ? "hit" : "miss", start);
            return matched;
        }
        public void Prepare(string path, ContextObject context)
        {
            context.SetPreferredSizeFit(_width > 0 && _height > 0 ? new Size(_width, _height) : _defaultSize, 0.9);
        }
        public void View(string path, ContextObject context)
        {
            // QuickLook called CanHandle before creating this instance. Resolve only the adapter.
            var format = Candidate(path);
            if (format == null) { context.IsBusy = false; return; }
            MotionTrace.Mark("view");
            _panel = format.Create(path);
            Configure(_panel);
            _panel.SetTheme(context.Theme);
            _panel.LoadFile(path);
            context.ViewerContent = _panel;
            context.Title = Path.GetFileName(path) + format.TitleSuffix;
#if MOTION_BUNDLE
            context.Title += " · MotionViewer";
#endif
            _panel.Dispatcher.Invoke(() => { context.IsBusy = false; },
                System.Windows.Threading.DispatcherPriority.Loaded);
        }
        public void Cleanup()
        {
            if (_panel == null) return;
            if (_panel.ActualWidth > 0 && _panel.ActualHeight > 0)
            {
                _width = _panel.ActualWidth;
                _height = _panel.ActualHeight;
            }
            _panel.Dispose();
            _panel = null;
        }
    }
}
