// Terms for the illustrative controls; product claims live in the bilingual page.
const terms = {
'帧率与状态':'Frame rate & status','布局 · 左右拼接':'Layout · side by side',
'文件自带官方信息':'Official info in file','直接读到画面与遮罩的位置':'Reads picture and mask positions directly','不用猜位置':'No layout guessing','按文件里的信息对齐':'Aligns from stored info','直接显示透明效果':'Shows transparent result directly','位置不会对错':'No misaligned mask','找出可能的左右 / 上下拼接方式':'Finds possible side-by-side or stacked layouts','确认是透明拼接':'Confirmed alpha-packed video','默认抽 3 帧 / 宽松抽 2 帧确认':'Checks 3 frames by default, 2 in relaxed mode','交给插件预览':'Opens in plugin preview','自动选出正确的画面和遮罩位置':'Picks the right picture and mask positions','尺寸符合常见拼接比例':'Dimensions match common layout ratios','不是透明拼接':'Not an alpha-packed video','两半画面都是普通彩色内容':'Both halves are ordinary colour pictures','照常交给 QuickLook':'Hands it to QuickLook as usual','用普通视频预览打开':'Opens in the normal video preview','拿不准是不是透明素材':'Cannot tell if it is an alpha asset','解码失败、画面纯色或帧数太少':'Decode failed, flat frames or too few frames','两半都是普通彩色画面':'Both halves are ordinary colour pictures','照常普通播放':'Plays as an ordinary video','找到灰度遮罩和对应的彩色画面':'Finds the gray mask and matching colour picture','插件预览透明效果':'Plugin previews the transparent result','自动选择拼接方式':'Picks the layout automatically','解码失败 / 画面纯色 / 帧数太少':'Decode failed / flat frames / too few frames','当前拼接方式下看不到内容':'Nothing visible with this layout','插件内看普通视频':'Ordinary video in the plugin','继续播放原始画面':'Keeps playing the source frames','画面与遮罩分开看':'Picture and mask apart','合成后的透明画面':'Composited result','画面颜色 × 遮罩透明度':'Colour pixels × mask opacity','颜色 × 遮罩':'Colour × mask','缩放':'Zoom','遮罩':'Mask','信息':'Info','只看遮罩':'Mask only','拖动平移 · Ctrl + 滚轮缩放 · 遮罩视图 · 信息面板':'Drag to pan · Ctrl + wheel to zoom · mask view · info panel','已切换到只看遮罩':'Switched to mask-only view','已切回透明画面':'Switched back to the transparent view',
'透明预览':'Transparent preview','带官方信息':'Official info','透明拼接素材':'Alpha-packed video','拿不准':'Not sure','01 · 先看文件':'01 · CHECK FILE','02 · 抽帧确认':'02 · CHECK FRAMES','03 · 怎么预览':'03 · PREVIEW','同一帧里的两个区域':'Two regions in one frame','颜色 + 遮罩':'Colour + mask','遮罩区域':'Mask area','越亮越不透明':'Brighter = more opaque','颜色区域':'Colour area','画面颜色':'Picture colour','透明成品':'Transparent result','颜色 × 透明度':'Colour × opacity','遮罩强度':'Mask strength','调节遮罩强度':'Adjust mask strength','选择要模拟的情况':'Choose a scenario','确认透明拼接':'Confirmed alpha video','合成几乎全透明':'Composite almost empty','先看尺寸':'Check dimensions','抽帧确认':'Check frames','显示结果':'Preview result','选择文件':'Selected file',
'拼接素材':'Split video','普通视频':'Ordinary video','判断不明':'Unknown','明确普通':'Not alpha','近乎空白':'Empty output',
'几何预筛':'Geometry pre-filter','tkhd 几何初筛':'tkhd geometry','尺寸命中候选比例':'Candidate aspect ratio','两半都呈彩色':'Both halves colourful',
'交回 QuickLook':'Return to QuickLook','vapc 坐标有效':'Valid vapc coordinates','读取 rgbFrame / aFrame':'Read rgbFrame / aFrame',
'跳过像素门':'Skip pixel gate','元数据提供权威坐标':'Coordinates from metadata','直接送合成器':'Send to compositor','零猜测矩形对位':'Exact source rectangles',
'生成左右 / 上下候选':'Horizontal / vertical layouts','MF 解码 RGB32 帧确认':'MF checks RGB32 frames','插件接管预览':'Open plugin preview','前端逐帧选布局':'Player checks frame layouts',
'候选比例命中':'Geometry matches','解码失败或样本有歧义':'Decode failed or ambiguous','保留几何接管':'Keep geometry match','前端再逐帧自检':'Player checks frames',
'原生 VideoViewer':'Native VideoViewer','插件不接管':'Plugin releases file','找到近灰度遮罩与彩色内容':'Gray mask and colour found','Alpha 合成预览':'Alpha preview',
'进入候选布局检测':'Check candidate layouts','解码失败 / 采样不充分':'Decode failed / insufficient frames','保留宿主命中':'Keep host match','前端继续自检':'Continue player checks',
'近乎全透明':'Almost transparent','候选布局未得到可见结果':'No visible composite','插件内普通视频':'Plugin plain-video mode','原始帧继续播放':'Play original frames',
'遮罩强度 / ALPHA':'Mask strength / ALPHA','拆开展示':'Separate layers','合并图层':'Join layers','关闭预览':'Close preview',
'选择输入视频类型':'Choose input video type','选择自检结果':'Choose detection result','调节 Alpha 遮罩强度':'Adjust alpha strength',
'预览背景':'Preview background','棋盘格背景':'Checkerboard background','黑色背景':'Black background','白色背景':'White background',
'棋盘格':'Checkerboard','黑色':'Black','白色':'White','自定义背景颜色':'Custom background colour','自定义预览背景颜色':'Choose background colour',
'缩放预览画面':'Preview zoom','复位缩放与平移':'Reset zoom and pan','可平移缩放的透明合成样例':'Transparent sample: pan and zoom',
'灰度 Alpha 遮罩与 RGB 相乘得到的透明画面':'RGB pixels with alpha opacity','Alpha 源矩形':'Alpha source rectangle',
'RGB 源矩形':'RGB source rectangle','RGB 与 Alpha 合成输出':'Composited RGB and alpha','灰度 Alpha 遮罩像素':'Grayscale alpha pixels',
'RGB 颜色像素':'RGB colour pixels','将 RGB 与 Alpha 逐像素相乘后的透明结果':'Pixel-by-pixel RGB and alpha result','Alpha 遮罩强度':'Alpha mask strength',
'ALPHA 遮罩视图':'Alpha mask view','仅 Alpha 遮罩视图':'Alpha-only mask view',
'拖动平移 · Ctrl + 滚轮缩放 · ALPHA 遮罩视图 · INFO 性能波形':'Drag to pan · Ctrl + wheel to zoom · ALPHA mask · INFO perf',
'VAPC / YYEVA 元数据有效':'Valid VAPC / YYEVA metadata','读取官方 rgbFrame / aFrame':'Read official rgbFrame / aFrame',
'官方矩形直接定案':'Official rectangles confirmed','智能 3 帧 / 宽松 2 帧确认':'Smart 3 frames / Relaxed 2 frames',
'播放器自动给候选布局打分':'Player scores candidate layouts','解码失败、纯色或帧数不足':'Decode failed, flat clip or insufficient frames',
'官方元数据直通':'Official metadata passes through','无法定论，交回原生播放器':'Inconclusive files return to QuickLook',
'交回 QuickLook':'Return to QuickLook','原生 VideoViewer':'Native VideoViewer','插件不接管':'Plugin releases file',
'解码失败 / 纯色 / 帧数不足':'Decode failed / flat clip / insufficient frames',
'找到近灰度遮罩与彩色内容':'Gray mask and colour found','Alpha 合成预览':'Alpha preview',
'进入候选布局检测':'Check candidate layouts','插件内普通视频':'Plugin plain-video mode','原始帧继续播放':'Play original frames',
'示意参数':'Illustrative values',
};
const reverse = Object.fromEntries(Object.entries(terms).map(([zh,en])=>[en,zh]));
export function localizeExperience(root, english) {
 if (!root) return;
 const translate=value=>{const key=reverse[value]||value;return english?(terms[key]||value):key;};
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())) {const value=node.nodeValue.trim(); if(value)node.nodeValue=node.nodeValue.replace(value,translate(value));}
 for(const element of root.querySelectorAll('[aria-label],[title]'))for(const attr of ['aria-label','title'])if(element.hasAttribute(attr))element.setAttribute(attr,translate(element.getAttribute(attr)));
}
