import { localizeExperience } from './experience-i18n.js?v=20261231-7';
const assetPaths = {
  rgb: './assets/illustrations/demo-rgb.png',
  mask: './assets/illustrations/demo-mask.png'
};

const panelMarkup = {
  space: [
    '<div class="xp-shell xp-space-demo" data-run="paused" data-demo-state="idle">',
    '<div class="xp-topline"><span><i></i> FILE EXPLORER</span><span>LOCAL PREVIEW</span></div>',
    '<div class="xp-workarea">',
    '<button class="xp-file" type="button" data-action="file-select" aria-pressed="false">',
    '<span class="xp-file-icon"><svg viewBox="0 0 40 48" aria-hidden="true"><path d="M7 2h17l11 11v31a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" fill="#171717" stroke="#9b9b9b"/><path d="M24 2v11h11" fill="#343434" stroke="#9b9b9b"/><path d="M12 29c3-6 8-6 10 0s7 6 10 0" fill="none" stroke="#ededed" stroke-width="2"/></svg></span>',
    '<span class="xp-file-name">gift-effect.mp4</span><span class="xp-file-meta">MP4 · 1920 × 1080</span></button>',
    '<span class="xp-file-hint" data-file-hint>点击文件以选中</span>',
    '<div class="xp-preview" data-preview hidden><div class="xp-preview-head"><span><i></i><i></i><i></i> QuickLook</span><button type="button" data-action="preview-close" aria-label="关闭预览">×</button></div>',
    '<div class="xp-preview-frame"><div class="xp-transparent"><canvas data-art="result" aria-label="灰度 Alpha 遮罩与 RGB 相乘得到的透明画面"></canvas></div><span class="xp-preview-tag">透明预览</span></div>',
    '<div class="xp-preview-foot"><span>gift-effect.mp4</span><span>00:04 / 00:08</span></div></div>',
    '</div><div class="xp-bottom"><button class="xp-space-key" type="button" data-action="space"><kbd>SPACE</kbd><span data-space-label>打开预览</span></button><p class="xp-status" data-live aria-live="polite">先选中视频文件</p></div>',
    '</div>'
  ].join(''),
  detection: [
    '<div class="xp-shell xp-detection" data-run="paused" data-kind="split">',
    '<div class="dx-switch" role="group" aria-label="选择输入视频类型">',
    '<button type="button" data-kind="vapc" aria-pressed="false">带官方信息</button><button type="button" data-kind="split" aria-pressed="true">透明拼接素材</button><button type="button" data-kind="ordinary" aria-pressed="false">普通视频</button><button type="button" data-kind="unknown" aria-pressed="false">拿不准</button>',
    '</div><div class="dx-flow">',
    '<div class="dx-step" data-step="probe"><span>01 · 先看文件</span><strong data-value></strong><small data-detail></small></div>',
    '<i aria-hidden="true">→</i>',
    '<div class="dx-step" data-step="pixels"><span>02 · 抽帧确认</span><strong data-value></strong><small data-detail></small></div>',
    '<i aria-hidden="true">→</i>',
    '<div class="dx-step" data-step="route"><span>03 · 怎么预览</span><strong data-value></strong><small data-detail></small></div>',
    '</div><div class="dx-outcome" role="status" aria-live="polite"><span data-outcome-title></span><p data-outcome-copy></p></div>',
    '</div>'
  ].join(''),
  compositor: [
    '<div class="xp-shell xp-compositor" data-run="paused" data-composed="true">',
    '<div class="xp-topline"><span>同一帧里的两个区域</span><span>颜色 + 遮罩</span></div>',
    '<div class="comp-layers">',
    '<div class="comp-layer"><span class="comp-label">遮罩区域</span><div class="comp-canvas comp-checker"><canvas data-art="mask" aria-label="遮罩区域"></canvas><i class="comp-rect" aria-hidden="true"></i></div><small>越亮越不透明</small></div>',
    '<span class="comp-symbol" aria-hidden="true">×</span>',
    '<div class="comp-layer"><span class="comp-label">颜色区域</span><div class="comp-canvas"><canvas data-art="rgb" aria-label="颜色区域"></canvas><i class="comp-rect" aria-hidden="true"></i></div><small>画面颜色</small></div>',
    '<span class="comp-symbol" aria-hidden="true">=</span>',
    '<div class="comp-layer comp-output"><span class="comp-label">透明成品</span><div class="comp-canvas comp-checker"><canvas data-art="result" aria-label="透明成品"></canvas></div><small data-comp-result>颜色 × 透明度</small></div>',
    '</div><div class="comp-controls"><label for="scene-opacity"><span>遮罩强度</span><output data-opacity-output>100%</output></label><input id="scene-opacity" type="range" min="0" max="100" value="100" data-opacity aria-label="调节遮罩强度"><button type="button" data-action="compose" aria-pressed="true">拆开展示</button></div>',
    '</div>'
  ].join(''),
  fallback: [
    '<div class="xp-shell xp-fallback" data-run="paused" data-kind="ordinary">',
    '<div class="fb-switch" role="group" aria-label="选择要模拟的情况">',
    '<button type="button" data-kind="ordinary" aria-pressed="true">普通视频</button><button type="button" data-kind="alpha" aria-pressed="false">确认透明拼接</button><button type="button" data-kind="unknown" aria-pressed="false">拿不准</button><button type="button" data-kind="empty" aria-pressed="false">合成几乎全透明</button>',
    '</div><div class="fb-flow"><div class="fb-file"><span>选择文件</span><b>gift-effect.mp4</b><small>先看尺寸</small></div><span class="fb-arrow" aria-hidden="true">→</span><div class="fb-gate" data-gate><span>抽帧确认</span><b data-gate-title></b><small data-gate-copy></small></div><span class="fb-arrow" aria-hidden="true">→</span><div class="fb-route" data-route><span>显示结果</span><b data-route-title></b><small data-route-copy></small></div></div>',
    '<p class="fb-note" data-live aria-live="polite"></p></div>'
  ].join(''),
  inspect: [
    '<div class="xp-shell xp-inspect" data-run="paused" data-bg="checker">',
    '<div class="inspect-view" data-inspect-view><canvas data-art="result" data-inspect-art aria-label="可平移缩放的透明合成样例"></canvas><aside class="inspect-info" data-info hidden><b>帧率与状态</b><span>1920 × 1080 · 30 FPS · VAPX</span><span>布局 · 左右拼接</span><span>60 FPS · 4.2ms / 16.67ms</span><i class="inspect-wave" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b><b></b><b></b><b></b></i></aside></div>',
    '<div class="inspect-toolbar"><div class="inspect-swatches" role="group" aria-label="预览背景">',
    '<button type="button" data-bg="checker" aria-pressed="true" aria-label="棋盘格背景" title="棋盘格"><i class="swatch-checker"></i></button><button type="button" data-bg="black" aria-pressed="false" aria-label="黑色背景" title="黑色"><i class="swatch-black"></i></button><button type="button" data-bg="white" aria-pressed="false" aria-label="白色背景" title="白色"><i class="swatch-white"></i></button><label class="inspect-color" title="自定义背景颜色"><input type="color" data-bg-color value="#6f6f6f" aria-label="自定义预览背景颜色"></label></div>',
    '<label class="inspect-zoom"><span>缩放 <output data-zoom-output>100%</output></span><input type="range" min="75" max="220" value="100" data-zoom aria-label="缩放预览画面"></label>',
    '<button class="inspect-info-toggle" type="button" data-action="alpha-only" aria-pressed="false" title="只看遮罩">遮罩</button><button class="inspect-info-toggle" type="button" data-action="info" aria-pressed="false">信息</button><button class="inspect-reset" type="button" data-action="reset" title="复位缩放与平移" aria-label="复位缩放与平移">↺</button></div>',
    '<p class="inspect-status" data-live aria-live="polite">拖动平移 · Ctrl + 滚轮缩放 · 遮罩视图 · 信息面板</p>',
    '</div>'
  ].join('')
};

const routeStates = {
  ordinary: {
    probe: ['先看尺寸', '尺寸符合常见拼接比例'],
    pixels: ['不是透明拼接', '两半画面都是普通彩色内容'],
    route: ['照常交给 QuickLook', '用普通视频预览打开'],
    title: ['按普通视频打开', 'Opens as a normal video'],
    copy: ['插件看出它不是透明拼接素材，于是照常交给 QuickLook 的内置视频预览。', 'The plugin sees this is not an alpha-packed video, so QuickLook’s built-in video preview opens it as usual.']
  },
  vapc: {
    probe: ['文件自带官方信息', '直接读到画面与遮罩的位置'],
    pixels: ['不用猜位置', '按文件里的信息对齐'],
    route: ['直接显示透明效果', '位置不会对错'],
    title: ['直接把透明效果显示出来', 'Shows the transparent result directly'],
    copy: ['文件里已经写好了 VAP（含 Vap Pro）或 YYEVA 的画面与遮罩位置，插件直接按官方信息对齐，不用再抽帧猜测；VAPX 会在信息面板中标记。', 'VAP (including Vap Pro) or YYEVA files already describe where the picture and mask sit. The plugin aligns them directly from that info without frame guessing; VAPX is noted in the info panel.']
  },
  split: {
    probe: ['先看尺寸', '找出可能的左右 / 上下拼接方式'],
    pixels: ['确认是透明拼接', '默认抽 3 帧 / 宽松抽 2 帧确认'],
    route: ['交给插件预览', '自动选出正确的画面和遮罩位置'],
    title: ['确认是透明素材，进入播放器', 'Confirmed alpha asset — opens in the player'],
    copy: ['文件没有自带位置说明时，插件会先看尺寸，再抽几帧确认画面和遮罩能否对上；确认后才由插件接管，并自动选出合适的拼接方式。', 'When a file has no layout info, the plugin checks its dimensions and samples a few frames to confirm the picture and mask line up. Once confirmed, the plugin opens it and picks the right layout automatically.']
  },
  unknown: {
    probe: ['先看尺寸', '尺寸符合常见拼接比例'],
    pixels: ['拿不准是不是透明素材', '解码失败、画面纯色或帧数太少'],
    route: ['照常交给 QuickLook', '用普通视频预览打开'],
    title: ['判断不准，就不强行接管', 'When unsure, leave it to QuickLook'],
    copy: ['只有确认是透明拼接素材时，插件才会接管。遇到解码失败、画面纯色、时长太短或信息不足的情况，会照常交回 QuickLook 的视频预览，不会硬凑一个透明效果。', 'The plugin only takes over when an alpha-packed video is confirmed. Failed decodes, flat frames, very short clips or too little evidence are handed back to QuickLook’s video preview instead of forcing a transparent result.']
  }
};

const fallbackStates = {
  ordinary: {
    gate: ['不是透明拼接', '两半都是普通彩色画面'],
    route: ['照常普通播放', '插件不接管'],
    note: ['已确认不是透明素材：原文件交给 QuickLook 内置的视频预览，照常播放。', 'Confirmed not an alpha asset: the original file goes to QuickLook’s built-in video preview and plays as usual.']
  },
  alpha: {
    gate: ['确认是透明拼接', '找到灰度遮罩和对应的彩色画面'],
    route: ['插件预览透明效果', '自动选择拼接方式'],
    note: ['确认素材由插件接管后打开播放器；带官方信息的直接使用文件里的位置，没有官方信息的会自动选出合适的拼接方式。', 'Once confirmed, the plugin opens the player. Files with official info use the layout stored in the file; files without it have the right layout picked automatically.']
  },
  unknown: {
    gate: ['拿不准', '解码失败 / 画面纯色 / 帧数太少'],
    route: ['照常普通播放', '插件不接管'],
    note: ['只有确认是透明素材时插件才会接管；拿不准的文件会和普通视频一样交回 QuickLook，不会硬猜。', 'The plugin only takes over confirmed alpha assets. Uncertain files go back to QuickLook like any ordinary video — no guessing.']
  },
  empty: {
    gate: ['合成几乎全透明', '当前拼接方式下看不到内容'],
    route: ['插件内看普通视频', '继续播放原始画面'],
    note: ['这是播放过程中的显示回退：自动切回未合成的原始画面，文件本身仍由插件打开。', 'This is a display fallback during playback: it switches to the untouched source frame while the file stays open in the plugin.']
  }
};

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function contentBounds(image) {
  const probe = document.createElement('canvas');
  probe.width = image.naturalWidth;
  probe.height = image.naturalHeight;
  const context = probe.getContext('2d', { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, probe.width, probe.height).data;
  let left = probe.width, top = probe.height, right = 0, bottom = 0;
  for (let y = 0; y < probe.height; y += 2) {
    for (let x = 0; x < probe.width; x += 2) {
      const i = (y * probe.width + x) * 4;
      if (pixels[i + 3] > 8 && Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 20) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
  }
  if (right <= left || bottom <= top) return { x: 0, y: 0, w: probe.width, h: probe.height };
  const padX = Math.round((right - left) * 0.025);
  const padY = Math.round((bottom - top) * 0.025);
  left = Math.max(0, left - padX);
  top = Math.max(0, top - padY);
  right = Math.min(probe.width - 1, right + padX);
  bottom = Math.min(probe.height - 1, bottom + padY);
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

function preparePixels(rgbImage, maskImage) {
  const bounds = contentBounds(rgbImage);
  const width = 240;
  const height = Math.max(160, Math.round(width * bounds.h / bounds.w));
  const rgbCanvas = document.createElement('canvas');
  const maskCanvas = document.createElement('canvas');
  rgbCanvas.width = maskCanvas.width = width;
  rgbCanvas.height = maskCanvas.height = height;
  const rgbContext = rgbCanvas.getContext('2d', { willReadFrequently: true });
  const maskContext = maskCanvas.getContext('2d', { willReadFrequently: true });
  rgbContext.drawImage(rgbImage, bounds.x, bounds.y, bounds.w, bounds.h, 0, 0, width, height);
  // Both source images share coordinates; independent cropping would misalign the mask.
  const maskBounds = bounds;
  maskContext.drawImage(maskImage, maskBounds.x, maskBounds.y, maskBounds.w, maskBounds.h, 0, 0, width, height);
  return {
    width,
    height,
    rgb: rgbContext.getImageData(0, 0, width, height),
    mask: maskContext.getImageData(0, 0, width, height)
  };
}

function paintArt(canvas, pixels, mode, strength = 1) {
  if (!canvas || !pixels) return;
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  const context = canvas.getContext('2d');
  const frame = mode === 'mask'
    ? new ImageData(new Uint8ClampedArray(pixels.mask.data), pixels.width, pixels.height)
    : new ImageData(new Uint8ClampedArray(pixels.rgb.data), pixels.width, pixels.height);
  if (mode === 'result') {
    const rgb = pixels.rgb.data;
    const mask = pixels.mask.data;
    for (let i = 0; i < frame.data.length; i += 4) {
      const alpha = Math.round(((mask[i] * 0.2126 + mask[i + 1] * 0.7152 + mask[i + 2] * 0.0722) / 255) * strength * 255);
      frame.data[i + 3] = Math.min(frame.data[i + 3], alpha);
    }
  }
  context.putImageData(frame, 0, 0);
}

function createLab() {
  const old = document.querySelector('#demo .demo-media');
  if (!old) return null;
  const lab = document.createElement('div');
  lab.className = 'compositing-lab';
  lab.dataset.lab = '';
  lab.innerHTML = [
    '<div class="lab-topline"><span data-en="LIVE COMPOSITE PREVIEW">实时合成预览</span><span class="lab-pixel-state" data-lab-state aria-live="polite">正在加载画面和遮罩样例</span></div>',
    '<div class="lab-stage">',
    '<div class="lab-layer"><span class="lab-label" data-en="MASK · OPACITY">遮罩 · 哪里透明</span><div class="lab-image lab-checker"><canvas data-art="mask" aria-label="黑白遮罩示意"></canvas></div><span class="lab-meta" data-en="brighter = more opaque">越亮越不透明</span></div>',
    '<span class="lab-operator" aria-hidden="true">×</span>',
    '<div class="lab-layer"><span class="lab-label" data-en="COLOUR · PICTURE">画面 · 显示什么</span><div class="lab-image"><canvas data-art="rgb" aria-label="彩色画面示意"></canvas></div><span class="lab-meta" data-en="what it looks like">画面颜色</span></div>',
    '<span class="lab-operator lab-equals" aria-hidden="true">=</span>',
    '<div class="lab-layer lab-output-layer"><span class="lab-label" data-en="RESULT · TRANSPARENT">成品 · 透明效果</span><div class="lab-image lab-checker"><canvas data-art="result" aria-label="合成后的透明效果"></canvas></div><span class="lab-meta" data-lab-result>颜色 × 遮罩</span></div>',
    '</div><div class="lab-controls"><label for="lab-opacity"><span data-en="Mask strength">遮罩强度</span><output id="lab-opacity-value" for="lab-opacity">100%</output></label>',
    '<input id="lab-opacity" data-lab-opacity type="range" min="0" max="100" value="100" aria-label="遮罩强度">',
    '<button type="button" data-lab-toggle data-action="lab-toggle" aria-pressed="false"><span data-en="Separate layers">拆开展示</span></button></div>'
  ].join('');
  old.replaceWith(lab);
  return lab;
}

function updatePixels(root, pixels, opacity) {
  root.querySelectorAll('[data-art]').forEach(canvas => {
    paintArt(canvas, pixels, canvas.dataset.art, opacity);
  });
}

export function initExperiences({ reducedMotion = false } = {}) {
  const kinds = ['space','detection','compositor','fallback','inspect'];
  document.querySelectorAll('#features .scene object').forEach((object,index)=>{
    const panel=document.createElement('div');
    panel.className='experience'; panel.dataset.experience=kinds[index];
    panel.setAttribute('aria-label',object.getAttribute('aria-label')||kinds[index]);
    object.replaceWith(panel);
  });
  document.querySelectorAll('.experience[data-experience]').forEach(element => {
    element.innerHTML = panelMarkup[element.dataset.experience] || '';
  });
  const lab = createLab();
  const roots = [...document.querySelectorAll('.experience')];
  let english = false;
  let pixels = null;
  let assetsReady = false;
  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let drag = null;
  let globalPaused = reducedMotion;

  function setMessage(root, zh, en) {
    const target = root.querySelector('[data-live]');
    if (!target) return;
    target.textContent = english ? en : zh;
  }

  function selectFile(root, selected) {
    const file = root.querySelector('.xp-file');
    file.setAttribute('aria-pressed', String(selected));
    root.classList.toggle('is-selected', selected);
    root.dataset.demoState = selected ? 'selected' : 'idle';
    root.querySelector('[data-file-hint]').textContent = selected ? (english ? 'FILE SELECTED' : '文件已选中') : (english ? 'Click the file to select it' : '点击文件以选中');
    setMessage(root, selected ? '文件已选中，现在按下方 Space 打开预览' : '先选中视频文件', selected ? 'File selected. Press Space below to open the preview.' : 'Select the video file first.');
  }

  function togglePreview(root, shouldOpen) {
    const preview = root.querySelector('[data-preview]');
    if (shouldOpen && root.querySelector('.xp-file').getAttribute('aria-pressed') !== 'true') {
      root.classList.remove('is-nudging');
      void root.offsetWidth;
      root.classList.add('is-nudging');
      setMessage(root, '先选中文件，QuickLook 才会响应空格', 'Select a file before opening QuickLook with Space.');
      return;
    }
    const restoreFocus = !shouldOpen && preview.contains(document.activeElement);
    preview.hidden = !shouldOpen;
    if (restoreFocus) root.querySelector('.xp-file').focus();
    root.dataset.demoState = shouldOpen ? 'open' : 'selected';
    root.querySelector('[data-action="space"]').setAttribute('aria-pressed', String(shouldOpen));
    root.querySelector('[data-space-label]').textContent = shouldOpen ? (english ? 'Close preview' : '关闭预览') : (english ? 'Open preview' : '打开预览');
    setMessage(root, shouldOpen ? 'QuickLook 预览已打开；再次按空格或关闭按钮收回' : '预览已关闭，文件仍保持选中', shouldOpen ? 'QuickLook preview is open. Press Space again or close it.' : 'Preview closed. The file remains selected.');
  }

  function renderDetection(root, kind) {
    const state = routeStates[kind];
    root.dataset.kind = kind;
    root.querySelectorAll('.dx-switch button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
    ['probe', 'pixels', 'route'].forEach(key => {
      const step = root.querySelector('[data-step="' + key + '"]');
      step.querySelector('[data-value]').textContent = state[key][0];
      step.querySelector('[data-detail]').textContent = state[key][1];
      step.dataset.active = key === (kind === 'vapc' ? 'probe' : 'pixels') ? 'true' : 'false';
    });
    root.querySelector('[data-outcome-title]').textContent = state.title[english ? 1 : 0];
    root.querySelector('[data-outcome-copy]').textContent = state.copy[english ? 1 : 0];
    localizeExperience(root, english);
  }

  function renderFallback(root, kind) {
    const state = fallbackStates[kind];
    root.dataset.kind = kind;
    root.querySelectorAll('.fb-switch button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.kind === kind)));
    root.querySelector('[data-gate-title]').textContent = state.gate[0];
    root.querySelector('[data-gate-copy]').textContent = state.gate[1];
    root.querySelector('[data-route-title]').textContent = state.route[0];
    root.querySelector('[data-route-copy]').textContent = state.route[1];
    root.querySelector('[data-gate]').dataset.state = kind;
    root.querySelector('[data-route]').dataset.state = kind;
    setMessage(root, state.note[0], state.note[1]);
    localizeExperience(root, english);
  }

  function setLabStatus() {
    if (!lab) return;
    const strength = Number(lab.querySelector('[data-lab-opacity]').value);
    lab.querySelector('[data-lab-opacity]').setAttribute('aria-valuetext', strength + '%');
    lab.querySelector('#lab-opacity-value').textContent = strength + '%';
    const separated = lab.dataset.separated === 'true';
    const button = lab.querySelector('[data-lab-toggle]');
    button.setAttribute('aria-pressed', String(separated));
    button.querySelector('span').textContent = separated ? (english ? 'Join layers' : '合并图层') : (english ? 'Separate layers' : '拆开展示');
    lab.querySelector('[data-lab-state]').textContent = assetsReady
      ? (english ? 'Colour pixels × mask opacity' : '画面颜色 × 遮罩透明度')
      : (english ? 'Loading sample frames' : '正在加载样例画面');
  }

  function resetInspect(root) {
    zoom = 1;
    panX = 0;
    panY = 0;
    const input = root.querySelector('[data-zoom]');
    input.value = '100';
    input.setAttribute('aria-valuetext', '100%');
    root.querySelector('[data-zoom-output]').textContent = '100%';
    const art = root.querySelector('[data-inspect-art]');
    art.style.transform = 'translate(0px, 0px) scale(1)';
    setMessage(root, '视图已复位 · 拖动查看细节 · Ctrl + 滚轮缩放', 'View reset. Drag to inspect; Ctrl + wheel to zoom.');
  }

  function setBackground(root, background, color) {
    root.dataset.bg = background; root.querySelector('.xp-inspect').dataset.bg = background;
    const view = root.querySelector('[data-inspect-view]');
    view.style.backgroundColor = background === 'custom' ? color : ''; view.style.backgroundImage = background === 'custom' ? 'none' : '';
    root.querySelectorAll('[data-bg]').forEach(button => {
      if (button instanceof HTMLButtonElement) button.setAttribute('aria-pressed', String(button.dataset.bg === background));
    });
    setMessage(root, '背景已切换，可在明暗底色上检查透明边缘', 'Background changed. Inspect transparency against light or dark.');
  }

  for (const root of roots) {
    if (root.dataset.experience === 'detection') renderDetection(root, 'split');
    if (root.dataset.experience === 'fallback') renderFallback(root, 'ordinary');
    if (root.dataset.experience === 'space') selectFile(root, false);
    if (root.dataset.experience === 'inspect') {
      root.querySelectorAll('[data-bg]').forEach(button => button.addEventListener('click', () => setBackground(root, button.dataset.bg)));
      root.querySelector('[data-bg-color]').addEventListener('input', event => setBackground(root, 'custom', event.target.value));
      root.querySelector('[data-zoom]').addEventListener('input', event => {
        zoom = Number(event.target.value) / 100;
        root.querySelector('[data-zoom-output]').textContent = event.target.value + '%';
        event.target.setAttribute('aria-valuetext', event.target.value + '%');
        const art = root.querySelector('[data-inspect-art]');
        art.style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoom + ')';
      });
      const view = root.querySelector('[data-inspect-view]');
      view.tabIndex = 0;
      view.addEventListener('keydown', event => {
        const delta = {ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[event.key];
        if(event.key==='Home'){event.preventDefault();resetInspect(root);return;}
        if(!delta)return;
        event.preventDefault();panX+=delta[0];panY+=delta[1];
        root.querySelector('[data-inspect-art]').style.transform='translate('+panX+'px, '+panY+'px) scale('+zoom+')';
      });
      view.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        drag = { root, id: event.pointerId, x: event.clientX, y: event.clientY, panX, panY };
        view.setPointerCapture(event.pointerId);
      });
      view.addEventListener('pointermove', event => {
        if (!drag || drag.root !== root || drag.id !== event.pointerId) return;
        panX = drag.panX + event.clientX - drag.x;
        panY = drag.panY + event.clientY - drag.y;
        root.querySelector('[data-inspect-art]').style.transform = 'translate(' + panX + 'px, ' + panY + 'px) scale(' + zoom + ')';
      });
      view.addEventListener('pointerup', event => { if (drag?.root === root && drag.id === event.pointerId) drag = null; });
      view.addEventListener('pointercancel', () => { drag = null; });
      view.addEventListener('dblclick', () => resetInspect(root));
      view.addEventListener('wheel', event => {
        if (!event.ctrlKey) return;
        event.preventDefault();
        const input = root.querySelector('[data-zoom]');
        input.value = String(Math.max(75, Math.min(220, Number(input.value) + (event.deltaY < 0 ? 10 : -10))));
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, { passive: false });
    }
  }

  document.addEventListener('keydown', event => {
    const root=event.target.closest('[data-experience="space"]');
    if(root && event.key==='Escape' && root.dataset.demoState==='open'){event.preventDefault();togglePreview(root,false);return;}
    if(!root || event.code!=='Space' || !event.target.matches('.xp-file')) return;
    event.preventDefault();
    if(!event.repeat) togglePreview(root,root.dataset.demoState!=='open');
  });
  document.addEventListener('keyup', event => {
    if(event.code==='Space' && event.target.matches('.xp-file')) event.preventDefault();
  });
  document.addEventListener('click', event => {
    const action = event.target.closest('[data-action]');
    if (action) {
      const root = action.closest('.experience');
      if (root) {
        if (action.dataset.action === 'file-select') selectFile(root, action.getAttribute('aria-pressed') !== 'true');
        if (action.dataset.action === 'space') togglePreview(root, root.dataset.demoState !== 'open');
        if (action.dataset.action === 'preview-close') togglePreview(root, false);
        if (action.dataset.action === 'compose') {
          const shell = root.querySelector('.xp-compositor'); const composed = shell.dataset.composed !== 'true'; shell.dataset.composed = String(composed); const separated = !composed;
          root.dataset.composed = String(!separated);
          action.setAttribute('aria-pressed', String(!separated));
          action.textContent = separated ? (english ? 'Join layers' : '合并图层') : (english ? 'Separate layers' : '拆开展示');
          root.querySelector('[data-comp-result]').textContent = separated ? (english ? 'Picture and mask apart' : '画面与遮罩分开看') : (english ? 'Composited result' : '合成后的透明画面');
        }
        if (action.dataset.action === 'alpha-only') {
          const canvas = root.querySelector('[data-inspect-art]');
          const alphaOnly = action.getAttribute('aria-pressed') !== 'true';
          action.setAttribute('aria-pressed', String(alphaOnly));
          canvas.dataset.art = alphaOnly ? 'mask' : 'result';
          if (assetsReady && pixels) paintArt(canvas, pixels, canvas.dataset.art, 1);
          setMessage(root, alphaOnly ? '已切换到只看遮罩' : '已切回透明画面', alphaOnly ? 'Switched to mask-only view.' : 'Switched back to the transparent view.');
        }
        if (action.dataset.action === 'info') {
          const info = root.querySelector('[data-info]');
          info.hidden = !info.hidden;
          action.setAttribute('aria-pressed', String(!info.hidden));
          setMessage(root, info.hidden ? '信息面板已关闭' : '信息与性能波形面板已打开 · 示意数据', info.hidden ? 'Info & perf panel closed.' : 'Info & perf panel open. Values are illustrative.');
        }
        if (action.dataset.action === 'reset') resetInspect(root);
      }
      const labToggle = action.closest('[data-lab-toggle]');
      if (labToggle && lab) {
        lab.dataset.separated = String(lab.dataset.separated !== 'true');
        setLabStatus();
      }
    }
    const kindButton = event.target.closest('[data-kind]');
    if (kindButton) {
      const root = kindButton.closest('.experience');
      if (root?.dataset.experience === 'detection') renderDetection(root, kindButton.dataset.kind);
      if (root?.dataset.experience === 'fallback') renderFallback(root, kindButton.dataset.kind);
    }
    const labOpacity = event.target.closest('[data-lab-opacity]');
    if (labOpacity && lab) setLabStatus();
  });

  function updateOpacity(value, scope) {
    const strength = Math.max(0, Math.min(1, Number(value) / 100));
    scope.querySelectorAll('[data-art="result"]').forEach(canvas => paintArt(canvas, pixels, 'result', strength));
  }
  document.addEventListener('input', event => {
    if (event.target.matches('[data-opacity]')) {
      const root = event.target.closest('.xp-compositor');
      root.querySelector('[data-opacity-output]').textContent = event.target.value + '%';
      event.target.setAttribute('aria-valuetext', event.target.value + '%');
      updateOpacity(event.target.value, root);
    }
    if (event.target.matches('[data-lab-opacity]')) { updateOpacity(event.target.value, lab); setLabStatus(); }
  });

  const labObserver = lab && 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
      lab.dataset.visible = String(entries.some(entry => entry.isIntersecting));
      lab.dataset.run = lab.dataset.visible === 'true' && !globalPaused ? 'playing' : 'paused';
    }, { threshold: 0.15 })
    : null;
  if (labObserver) labObserver.observe(lab);
  setLabStatus();

  Promise.all([loadImage(assetPaths.rgb), loadImage(assetPaths.mask)]).then(([rgbImage, maskImage]) => {
    pixels = preparePixels(rgbImage, maskImage);
    assetsReady = true;
    document.querySelectorAll('.experience,[data-lab]').forEach(root => updatePixels(root, pixels, 1));
    if (lab) setLabStatus();
  }).catch(() => {
    const state = lab?.querySelector('[data-lab-state]');
    if (state) state.textContent = english ? 'Local sample image failed to load' : '本地样例图片加载失败';
  });

  // Allow visitors to inspect a setting before the visible demo resumes.
  const loopSteps = new WeakMap();
  const resumeTimers = new WeakMap();
  function takeControl(e) {
    const root = e.target.closest('.experience') || (lab?.contains(e.target) ? lab : null);
    if (!root) return;
    root.dataset.manual = 'true';
    clearTimeout(resumeTimers.get(root));
    function release() {
      if (root.querySelector(':active')) {
        resumeTimers.set(root, setTimeout(release, 1000));
      } else {
        root.dataset.manual = 'false';
      }
    }
    resumeTimers.set(root, setTimeout(release, 5000));
  }
  document.addEventListener('pointerdown', takeControl, true);
  document.addEventListener('keydown', takeControl, true);
  let labStep = 0;
  if (!reducedMotion) {
    window.setInterval(() => {
      if (globalPaused || document.hidden) return;
      const slider = lab?.querySelector('[data-lab-opacity]');
      if (slider && lab.dataset.run === 'playing' && lab.dataset.manual !== 'true') {
        slider.value = [65, 30, 70, 100][labStep++ % 4];
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }
      roots.forEach(root => {
        if (root.dataset.run !== 'playing' || root.dataset.manual === 'true') return;
        const step = (loopSteps.get(root) || 0) + 1;
        loopSteps.set(root, step);
        const type = root.dataset.experience;
        if (type === 'space') {
          const phase = step % 3;
          if (phase === 1) { selectFile(root, true); togglePreview(root, false); }
          else if (phase === 2) { selectFile(root, true); togglePreview(root, true); }
          else { togglePreview(root, false); selectFile(root, false); }
        } else if (type === 'detection') {
          const kinds = ['split', 'vapc', 'ordinary', 'unknown'];
          renderDetection(root, kinds[step % kinds.length]);
        } else if (type === 'compositor') {
          const shell = root.querySelector('.xp-compositor');
          const btn = root.querySelector('[data-action="compose"]');
          const slider = root.querySelector('[data-opacity]');
          const phase = step % 3;
          if (phase === 1) {
            shell.dataset.composed = 'false'; btn.setAttribute('aria-pressed', 'false');
            btn.textContent = english ? 'Join layers' : '合并图层';
            root.querySelector('[data-comp-result]').textContent = english ? 'Picture and mask apart' : '画面与遮罩分开看';
          } else if (phase === 2) {
            shell.dataset.composed = 'true'; btn.setAttribute('aria-pressed', 'true');
            btn.textContent = english ? 'Separate layers' : '拆开展示';
            root.querySelector('[data-comp-result]').textContent = english ? 'Composited result' : '合成后的透明画面';
            slider.value = '45'; slider.dispatchEvent(new Event('input', { bubbles: true }));
          } else {
            slider.value = '100'; slider.dispatchEvent(new Event('input', { bubbles: true }));
          }
        } else if (type === 'fallback') {
          const kinds = ['ordinary', 'alpha', 'unknown', 'empty'];
          renderFallback(root, kinds[step % kinds.length]);
        } else if (type === 'inspect') {
          const phase = step % 4;
          const alphaBtn = root.querySelector('[data-action="alpha-only"]');
          const infoBtn = root.querySelector('[data-action="info"]');
          const info = root.querySelector('[data-info]');
          const canvas = root.querySelector('[data-inspect-art]');
          if (phase === 1) {
            alphaBtn.setAttribute('aria-pressed', 'true'); canvas.dataset.art = 'mask';
            if (assetsReady && pixels) paintArt(canvas, pixels, 'mask', 1);
            info.hidden = true; infoBtn.setAttribute('aria-pressed', 'false');
          } else if (phase === 2) {
            alphaBtn.setAttribute('aria-pressed', 'false'); canvas.dataset.art = 'result';
            if (assetsReady && pixels) paintArt(canvas, pixels, 'result', 1);
            info.hidden = false; infoBtn.setAttribute('aria-pressed', 'true');
          } else if (phase === 3) {
            root.querySelector('[data-bg="white"]')?.click();
          } else {
            resetInspect(root);
            alphaBtn.setAttribute('aria-pressed', 'false'); canvas.dataset.art = 'result';
            if (assetsReady && pixels) paintArt(canvas, pixels, 'result', 1);
            info.hidden = true; infoBtn.setAttribute('aria-pressed', 'false');
          }
        }
      });
    }, 2400);
  }

  return {
    setScenePlaying(scene, playing) {
      const root = scene.querySelector('.experience');
      if (root) root.dataset.run = playing ? 'playing' : 'paused';
    },
    replay(scene) {
      const root = scene.querySelector('.experience');
      if (!root) return;
      if(root.dataset.experience==='space'){selectFile(root,true);togglePreview(root,true);}
      if(root.dataset.experience==='detection')renderDetection(root,'split');
      if(root.dataset.experience==='fallback')renderFallback(root,'ordinary');
      if(root.dataset.experience==='inspect')resetInspect(root);
      if(root.dataset.experience==='compositor'){
        root.querySelector('.xp-compositor').dataset.composed='true';
        const button=root.querySelector('[data-action="compose"]');button.setAttribute('aria-pressed','true');button.textContent=english?'Separate layers':'拆开展示';
        const input=root.querySelector('[data-opacity]');input.value='100';input.dispatchEvent(new Event('input',{bubbles:true}));
      }
      root.dataset.replay = 'false';
      void root.offsetWidth;
      root.dataset.replay = 'true';
      window.setTimeout(() => { root.dataset.replay = 'false'; }, reducedMotion ? 1 : 720);
    },
    setMotionPaused(paused) {
      globalPaused = paused;
      if (lab) lab.dataset.run = !paused && lab.dataset.visible === 'true' ? 'playing' : 'paused';
    },
    setLanguage(value) {
      english = value;
      roots.forEach(root => {
        if (root.dataset.experience === 'detection') renderDetection(root, root.dataset.kind);
        if (root.dataset.experience === 'fallback') renderFallback(root, root.dataset.kind);
        if (root.dataset.experience === 'space') {
          const selected = root.querySelector('.xp-file').getAttribute('aria-pressed') === 'true';
          const open = root.dataset.demoState === 'open';
          root.querySelector('[data-file-hint]').textContent = selected ? (english ? 'FILE SELECTED' : '文件已选中') : (english ? 'Click the file to select it' : '点击文件以选中');
          root.querySelector('[data-space-label]').textContent = open ? (english ? 'Close preview' : '关闭预览') : (english ? 'Open preview' : '打开预览');
          setMessage(root, open ? 'QuickLook 预览已打开；再次按空格或关闭按钮收回' : selected ? '文件已选中，现在按下方 Space 打开预览' : '先选中视频文件', open ? 'QuickLook preview is open. Press Space again or close it.' : selected ? 'File selected. Press Space below to open the preview.' : 'Select the video file first.');
        }
        if (root.dataset.experience === 'inspect') setMessage(root, '拖动或方向键平移 · Ctrl + 滚轮缩放 · Home / 双击复位', 'Drag or arrow keys to pan · Ctrl + wheel to zoom · Home / double-click to reset');
      });
      roots.forEach(root=>localizeExperience(root,english));
      if (lab) { setLabStatus(); localizeExperience(lab,english); }
    }
  };
}
