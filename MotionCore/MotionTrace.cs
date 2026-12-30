using System;
using System.Diagnostics;
using System.IO;

namespace MotionCore
{
    // Opt-in test diagnostics. No sample names, contents or activity log by default.
    internal static class MotionTrace
    {
        private static readonly string Folder = Environment.GetEnvironmentVariable("QL_MOTION_TRACE_DIR");
        private static readonly string Product = typeof(MotionTrace).Assembly.GetName().Name.Substring("QuickLook.Plugin.".Length);

        internal static void Mark(string action, long start = 0)
        {
            if (string.IsNullOrEmpty(Folder)) return;
            var now = Stopwatch.GetTimestamp();
            try
            {
                File.AppendAllText(Path.Combine(Folder, "motion-events.tsv"),
                    $"{now}\t{Product}\t{action}\t{(start == 0 ? 0 : now - start)}\r\n");
            }
            catch (Exception ex) { Debug.WriteLine(ex.Message); }
        }
    }
}
