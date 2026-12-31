using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using QuickLook.Common.Plugin;
using QuickLook.Plugin.AlphaVideoViewer.Probing;

namespace QuickLook.Plugin.AlphaVideoViewer
{
    internal sealed class AlphaVideoViewerPanel : MotionCore.MotionShell
    {

        private double _rawWidth;
        private double _rawHeight;

        // vapc 元数据（腾讯 VAP v2 官方对位坐标，已归一化）；非 null 时前端跳过像素检测直接合成
        private double[] _vapRgbRect;
        private double[] _vapAlphaRect;
        private double _vapOutW;
        private double _vapOutH;
        private bool _isVapx, _isYy;

        public AlphaVideoViewerPanel() : base("alpha-player.html", "AlphaVideoViewer") { }

        public void SetDetectedSize(double width, double height)
        {
            // 拼接方案（半幅 / 四分幅、Alpha 在哪一侧）由前端按解码帧像素自检决定，
            // 这里只透传探测到的帧尺寸供信息面板展示。
            _rawWidth = width;
            _rawHeight = height;
        }

        public void SetVapRects(double[] rgbRect, double[] alphaRect, double outW, double outH, bool isVapx = false, bool isYy = false)
        {
            _vapRgbRect = rgbRect;
            _vapAlphaRect = alphaRect;
            _vapOutW = outW;
            _vapOutH = outH;
            _isVapx = isVapx;
            _isYy = isYy;
        }

        protected override void Navigate(string htmlPath)
        {
            _webView.CoreWebView2.AddWebResourceRequestedFilter(
                "https://alphavideo.local/*",
                CoreWebView2WebResourceContext.All);
            _webView.CoreWebView2.WebResourceRequested += OnWebResourceRequested;

            _webView.CoreWebView2.SetVirtualHostNameToFolderMapping(
                "alphaassets.local",
                _webAssetsDir,
                CoreWebView2HostResourceAccessKind.Allow);

            // 走虚拟域名而不是 file:///：ES module import 在 file:// 下会被 CORS 拦掉
            _webView.CoreWebView2.WebMessageReceived += (sender,args) =>
            {
                if (args.Source != "https://alphaassets.local/alpha-player.html" ||
                    !args.WebMessageAsJson.StartsWith("\"alpha-policy|", StringComparison.Ordinal)) return;
                try { AlphaPolicy.Save(args.TryGetWebMessageAsString()); }
                catch(Exception ex) { Debug.WriteLine(ex.Message); }
            };
            OpenPlayer("https://alphaassets.local/alpha-player.html");
        }

        private void OnWebResourceRequested(object sender, CoreWebView2WebResourceRequestedEventArgs e)
        {
            if (string.IsNullOrEmpty(FilePath) || !File.Exists(FilePath))
            {
                e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(null, 404, "Not Found", "");
                return;
            }

            try
            {
                var fi = new FileInfo(FilePath);
                var total = fi.Length;
                var ext = Path.GetExtension(FilePath).ToLowerInvariant();
                var mime = ext == ".mov" ? "video/quicktime"
                         : ext == ".webm" ? "video/webm"
                         : "video/mp4";

                string rangeHeader = null;
                foreach (var h in e.Request.Headers)
                {
                    if (string.Equals(h.Key, "Range", StringComparison.OrdinalIgnoreCase))
                    {
                        rangeHeader = h.Value;
                        break;
                    }
                }

                long start = 0;
                long end = total > 0 ? total - 1 : 0;
                bool isRange = false;

                if (!string.IsNullOrEmpty(rangeHeader) && rangeHeader.StartsWith("bytes=", StringComparison.OrdinalIgnoreCase))
                {
                    var spec = rangeHeader.Substring(6).Split(',')[0].Trim();
                    var dash = spec.IndexOf('-');
                    if (dash >= 0)
                    {
                        var sPart = spec.Substring(0, dash).Trim();
                        var ePart = spec.Substring(dash + 1).Trim();
                        if (!string.IsNullOrEmpty(sPart) && long.TryParse(sPart, out var parsedStart))
                        {
                            start = Math.Max(0, parsedStart);
                            end = (!string.IsNullOrEmpty(ePart) && long.TryParse(ePart, out var parsedEnd))
                                ? Math.Min(total - 1, parsedEnd)
                                : total - 1;
                            isRange = true;
                        }
                        else if (!string.IsNullOrEmpty(ePart) && long.TryParse(ePart, out var suffixLen))
                        {
                            start = Math.Max(0, total - suffixLen);
                            end = total - 1;
                            isRange = true;
                        }
                    }
                }

                if (total <= 0 || start >= total || end < start)
                {
                    e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(
                        null, 416, "Range Not Satisfiable", $"Content-Range: bytes */{total}");
                    return;
                }

                var sliceLen = end - start + 1;
                var fs = new FileStream(FilePath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
                var stream = new RangeStream(fs, start, sliceLen);

                if (isRange)
                {
                    var headers = $"Content-Type: {mime}\r\nAccept-Ranges: bytes\r\nContent-Range: bytes {start}-{end}/{total}\r\nContent-Length: {sliceLen}\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Expose-Headers: Content-Range, Content-Length, Accept-Ranges";
                    e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(stream, 206, "Partial Content", headers);
                }
                else
                {
                    var headers = $"Content-Type: {mime}\r\nAccept-Ranges: bytes\r\nContent-Length: {total}\r\nAccess-Control-Allow-Origin: *\r\nAccess-Control-Expose-Headers: Content-Range, Content-Length, Accept-Ranges";
                    e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(stream, 200, "OK", headers);
                }
            }
            catch
            {
                e.Response = _webView.CoreWebView2.Environment.CreateWebResourceResponse(null, 500, "Internal Server Error", "");
            }
        }

        private sealed class RangeStream : Stream
        {
            private readonly FileStream _inner;
            private readonly long _start;
            private readonly long _length;
            private long _pos;

            public RangeStream(FileStream inner, long start, long length)
            {
                _inner = inner;
                _start = start;
                _length = length;
                _inner.Seek(_start, SeekOrigin.Begin);
            }

            public override bool CanRead => true;
            public override bool CanSeek => true;
            public override bool CanWrite => false;
            public override long Length => _length;
            public override long Position
            {
                get => _pos;
                set => Seek(value, SeekOrigin.Begin);
            }

            public override int Read(byte[] buffer, int offset, int count)
            {
                var remaining = _length - _pos;
                if (remaining <= 0) return 0;
                var toRead = (int)Math.Min(count, remaining);
                var read = _inner.Read(buffer, offset, toRead);
                _pos += read;
                return read;
            }

            public override long Seek(long offset, SeekOrigin origin)
            {
                long next;
                if (origin == SeekOrigin.Begin) next = offset;
                else if (origin == SeekOrigin.Current) next = _pos + offset;
                else next = _length + offset;
                next = Math.Max(0, Math.Min(_length, next));
                _pos = next;
                _inner.Seek(_start + _pos, SeekOrigin.Begin);
                return _pos;
            }

            public override void Flush() { }
            public override void SetLength(long value) => throw new NotSupportedException();
            public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();

            protected override void Dispose(bool disposing)
            {
                if (disposing) _inner.Dispose();
                base.Dispose(disposing);
            }
        }

        protected override void OnNavigationStarting(object sender, CoreWebView2NavigationStartingEventArgs e)
        {
            if (e.Uri.StartsWith("data:")) return;
            if (e.Uri.StartsWith("blob:")) return;
            if (e.Uri.StartsWith("https://alphaassets.local/")) return;
            if (e.Uri.StartsWith("https://alphavideo.local/")) return;
            if (e.Uri.StartsWith("file:")) return;
            e.Cancel = true;
        }


        protected override async Task SendFileToWebView()
        {
            if (string.IsNullOrEmpty(FilePath) || !File.Exists(FilePath))
            {
                ShowError("Video file not found.");
                return;
            }

            try
            {
                var fi = new FileInfo(FilePath);
                var videoUrl = "https://alphavideo.local/__video__?t=" + fi.LastWriteTimeUtc.Ticks;

                var msg = new
                {
                    type = "loadFile",
                    rawWidth = _rawWidth,
                    rawHeight = _rawHeight,
                    fileSize = fi.Length,
                    isVapx = _isVapx,
                    policy = AlphaPolicy.Read(),
                    isYy = _isYy,
                    // vapc 元数据（归一化矩形 + 输出尺寸）；无 vapc 时为 null，前端走像素自检
                    vapc = _vapRgbRect != null && _vapAlphaRect != null
                        ? (object)new
                        {
                            rgb = _vapRgbRect,
                            alpha = _vapAlphaRect,
                            outW = _vapOutW,
                            outH = _vapOutH
                        }
                        : null,
                    videoUrl = videoUrl
                };

                var jsonMsg = JsonSer.Serialize(msg);
                await _webView.CoreWebView2.ExecuteScriptAsync(
                    "window.postMessage(" + jsonMsg + ", '*');");
            }
            catch (Exception ex)
            {
                ShowError($"Failed to load file: {ex.Message}");
            }
        }

        protected override void ReleaseSource()
        {
            if (_webView.CoreWebView2 != null)
                _webView.CoreWebView2.WebResourceRequested -= OnWebResourceRequested;
        }
    }
}
