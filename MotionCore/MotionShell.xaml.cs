using System;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.Wpf;
using QuickLook.Common.Plugin;


namespace MotionCore
{
    internal partial class MotionShell : UserControl, IDisposable
    {
        protected readonly string _webAssetsDir;
        protected WebView2 _webView;
        protected Themes _theme = Themes.Dark;
        private Window _hostWindow;
        private readonly string _html, _profile, _translationPath;
        private bool _started;
        private string _trustedPage;
        internal Func<string> GetFormats { get; set; }
        internal Func<string, string> ChangeFormat { get; set; }
        protected string FilePath { get; private set; }
        public void LoadFile(string path) => FilePath = path;
        protected virtual bool PrepareSource() => true;
        protected virtual void Navigate(string htmlPath) { }
        protected virtual void ReleaseSource() { }
        protected readonly JavaScriptSerializer JsonSer = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        protected virtual async Task PlayerReady()
        {
            await ApplyTheme();
            if (_webView != null) await SendFileToWebView();
        }
        protected virtual Task SendFileToWebView() => Task.CompletedTask;
        protected virtual void PlayerError(string message) => ShowError(_profile + ": " + message);
        protected virtual void OnNavigationStarting(object sender, CoreWebView2NavigationStartingEventArgs e) { }

        [DllImport("user32.dll")]
        private static extern bool ReleaseCapture();

        [DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int msg, int wParam, int lParam);

        private const int WM_NCLBUTTONDOWN = 0xA1;
        private const int HTCAPTION = 0x2;

        protected MotionShell(string html, string profile)
        {
            _profile = profile;
            _html = html;
            var root = Path.GetDirectoryName(typeof(MotionShell).Assembly.Location) ?? "";
            _webAssetsDir = Path.Combine(root, "Resources", "Web");
#if MOTION_BUNDLE
            _translationPath = Path.Combine(root, "Translations", profile + ".config");
#else
            _translationPath = Path.Combine(root, "Translations.config");
#endif
            if (!IsWebView2Available())
            {
                Content = CreateDownloadButton();
                return;
            }

            InitializeComponent();
            var isZh = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "zh";
            TxtStatus.Text = isZh ? "加载中..." : "Loading...";
            _webView = WebView;

            Loaded += OnLoaded;
            Unloaded += OnUnloaded;
        }

        public void SetTheme(Themes theme)
        {
            _theme = theme;
        }

        private static bool IsWebView2Available()
        {
            try
            {
                return !string.IsNullOrEmpty(
                    CoreWebView2Environment.GetAvailableBrowserVersionString());
            }
            catch
            {
                return false;
            }
        }
        private async void OnLoaded(object sender, RoutedEventArgs e)
        {
            if (_started || _webView == null) return;
            _started = true;
            try
            {
                var htmlPath = Path.Combine(_webAssetsDir, _html);
                if (!File.Exists(htmlPath)) { ShowError(_html + " not found."); return; }
                if (!PrepareSource()) return;
                var env = await CoreWebView2Environment.CreateAsync(null,
                    Path.Combine(Path.GetTempPath(), _profile + "_WebView2"));
                if (_webView == null) return;
                await _webView.EnsureCoreWebView2Async(env);
                if (_webView == null) return;
                var browser = _webView.CoreWebView2;
                browser.WebMessageReceived += Receive;
                browser.NavigationStarting += OnNavigationStarting;
                browser.Settings.IsZoomControlEnabled = false;
                Navigate(htmlPath);
                _hostWindow = Window.GetWindow(this);
                if (_hostWindow != null) _hostWindow.DpiChanged += OnDpiChanged;
            }
            catch (Exception ex) { if (_webView != null) ShowError("WebView2 init failed: " + ex.Message); }
        }

        protected void OpenPlayer(string uri)
        {
            _trustedPage = new Uri(uri).AbsoluteUri;
            _webView.CoreWebView2.Navigate(_trustedPage);
        }

        private async void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (_webView == null || !Uri.TryCreate(e.Source, UriKind.Absolute, out var source) ||
                source.AbsoluteUri != _trustedPage) return;
            if (e.WebMessageAsJson.StartsWith("\"motion:", StringComparison.Ordinal))
            {
                if (GetFormats == null) return;
                var command = e.TryGetWebMessageAsString().Substring(7);
                string result;
                try { result = command == "read" ? GetFormats() : ChangeFormat(command); }
                catch (Exception ex) { result = new JavaScriptSerializer().Serialize(new { error = ex.Message }); }
                _webView.CoreWebView2.PostWebMessageAsJson(result);
                return;
            }
            try
            {
                var msg = JsonSer.DeserializeObject(e.WebMessageAsJson) as Dictionary<string, object>;
                if (msg == null || !msg.TryGetValue("type", out var value)) return;
                switch (value as string)
                {
                    case "ready":
                        await PlayerReady();
                        break;
                    case "loaded":
                        MotionTrace.Mark("loaded");
                        LoadingPanel.Visibility = Visibility.Collapsed;
                        break;
                    case "startDrag":
                        StartWindowDrag();
                        break;
                    case "error":
                        MotionTrace.Mark("error");
                        PlayerError(msg.TryGetValue("message", out var error) ? error?.ToString() : "Unknown error");
                        break;
                    case "copyImage":
                    case "saveImage":
                        if (!msg.TryGetValue("dataUrl", out var data)) msg.TryGetValue("data", out data);
                        var raw = data as string;
                        if (string.IsNullOrEmpty(raw)) return;
                        if (raw.StartsWith("data:", StringComparison.Ordinal)) raw = raw.Substring(raw.IndexOf(',') + 1);
                        if ((string)value == "copyImage") CopyImageToClipboard(raw);
                        else SaveImage(raw);
                        break;
                    case "saveAsset":
                        if (!msg.TryGetValue("data", out var assetData)) return;
                        msg.TryGetValue("fileName", out var assetName);
                        var assetRaw = assetData as string;
                        if (string.IsNullOrEmpty(assetRaw)) return;
                        if (assetRaw.StartsWith("data:", StringComparison.Ordinal)) assetRaw = assetRaw.Substring(assetRaw.IndexOf(',') + 1);
                        SaveAsset(assetRaw, assetName?.ToString());
                        break;
                }
            }
            catch (Exception ex) { if (_webView != null) ShowError(ex.Message); }
        }

        protected void StartWindowDrag()
        {
            if (_hostWindow == null) return;
            var helper = new System.Windows.Interop.WindowInteropHelper(_hostWindow);
            ReleaseCapture();
            SendMessage(helper.Handle, WM_NCLBUTTONDOWN, HTCAPTION, 0);
        }

        protected async Task ApplyTheme()
        {
            string bg, fg, fgAlt;
            if (_theme == Themes.Light)
            {
                bg = "#ffffff"; fg = "#1a1a1a"; fgAlt = "#666666";
            }
            else
            {
                bg = "#202020"; fg = "#cccccc"; fgAlt = "#888888";
            }

            var translations = new JavaScriptSerializer().Serialize(LoadTranslations());
            var isEn = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName != "zh";
            var lang = isEn ? "en" : "zh";

            var script = $@"
                document.documentElement.style.setProperty('--bg', '{bg}');
                document.documentElement.style.setProperty('--fg', '{fg}');
                document.documentElement.style.setProperty('--fg-alt', '{fgAlt}');
                window.__lang = '{lang}';
                window.__translations = {translations};
                if (typeof applyI18n === 'function') applyI18n();
            ";
            await _webView.CoreWebView2.ExecuteScriptAsync(script);
        }

        protected Dictionary<string, object> LoadTranslations()
        {
            var dict = new Dictionary<string, object>();
            try
            {
                var configPath = _translationPath;
                if (!File.Exists(configPath)) return dict;

                var doc = new System.Xml.XmlDocument();
                doc.Load(configPath);
                var nodes = doc.SelectNodes("//Entry");
                if (nodes == null) return dict;

                foreach (System.Xml.XmlNode entry in nodes)
                {
                    var key = entry.Attributes?["Key"]?.Value;
                    if (key == null) continue;
                    dict[key] = new Dictionary<string, string>
                    {
                        { "zh", entry.Attributes["Value"]?.Value ?? "" },
                        { "en", entry.Attributes["ValueEn"]?.Value ?? "" }
                    };
                }
            }
            catch
            {
                // 返回空翻译表，前端会使用键名兜底
            }

            return dict;
        }

        private void OnDpiChanged(object sender, DpiChangedEventArgs e)
        {
            if (_webView?.CoreWebView2 != null)
            {
                _webView.InvalidateVisual();
                _webView.UpdateLayout();
            }
        }

        protected void ShowError(string message)
        {
            if (LoadingSpinner != null) LoadingSpinner.Visibility = Visibility.Collapsed;
            if (TxtStatus != null)
            {
                TxtStatus.Text = message;
                TxtStatus.Foreground = new SolidColorBrush(Colors.OrangeRed);
                TxtStatus.Visibility = Visibility.Visible;
            }
            if (LoadingPanel != null) LoadingPanel.Visibility = Visibility.Visible;
        }

        private string SaveCapturedPng(string base64)
        {
            var bytes = Convert.FromBase64String(base64);
            var dir = Path.GetDirectoryName(FilePath) ?? "";
            var baseName = Path.GetFileNameWithoutExtension(FilePath);
            var timestamp = DateTime.Now.ToString("yyyyMMdd_HHmmss");
            var savePath = Path.Combine(dir, $"{baseName}_{timestamp}.png");
            File.WriteAllBytes(savePath, bytes);
            return savePath;
        }

        protected void SaveImage(string base64)
        {
            try
            {
                SaveCapturedPng(base64);
            }
            catch
            {
                // 忽略保存失败，前端已有提示
            }
        }

        protected void SaveAsset(string base64, string fileName)
        {
            try
            {
                var bytes = Convert.FromBase64String(base64);
                var dir = Path.GetDirectoryName(FilePath) ?? "";
                var baseName = Path.GetFileNameWithoutExtension(FilePath);
                var safeName = Path.GetFileName(fileName ?? "");
                if (string.IsNullOrWhiteSpace(safeName)) safeName = "asset.png";
                foreach (var ch in Path.GetInvalidFileNameChars())
                    safeName = safeName.Replace(ch, '_');
                if (string.IsNullOrWhiteSpace(safeName)) safeName = "asset.png";
                var timestamp = DateTime.Now.ToString("yyyyMMdd_HHmmss");
                var stem = $"{baseName}_{timestamp}_asset_{safeName}";
                var savePath = Path.Combine(dir, stem);
                var n = 2;
                while (File.Exists(savePath))
                {
                    savePath = Path.Combine(dir, $"{baseName}_{timestamp}_asset_{n}_{safeName}");
                    n++;
                }
                File.WriteAllBytes(savePath, bytes);
            }
            catch
            {
                // 忽略保存失败，前端已有提示
            }
        }

        protected void CopyImageToClipboard(string base64)
        {
            try
            {
                var savePath = SaveCapturedPng(base64);
                var fileList = new System.Collections.Specialized.StringCollection { savePath };
                Clipboard.SetFileDropList(fileList);
            }
            catch
            {
                // 忽略剪贴板写入失败
            }
        }

        private static Button CreateDownloadButton()
        {
            var button = new Button
            {
                Content = "WebView2 Runtime is required. Click to download.",
                HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Center,
                Padding = new Thickness(20, 6, 20, 6)
            };
            button.Click += (s, e) =>
                Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
            return button;
        }
        private void OnUnloaded(object sender, RoutedEventArgs e) => Dispose();

        public void Dispose()
        {
            Loaded -= OnLoaded;
            Unloaded -= OnUnloaded;
            if (_hostWindow != null) _hostWindow.DpiChanged -= OnDpiChanged;
            _hostWindow = null;
            if (_webView == null) return;
            var browser = _webView.CoreWebView2;
            if (browser != null)
            {
                browser.WebMessageReceived -= Receive;
                browser.NavigationStarting -= OnNavigationStarting;
            }
            ReleaseSource();
            _webView.Dispose();
            _webView = null;
        }
    }
}
