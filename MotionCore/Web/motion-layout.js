// Synchronous mount: adapters look up these IDs as soon as their script runs.
// A page declares capabilities, never a second copy of the transport markup.
(() => {
  const id = name => document.getElementById(name);
  const features = new Set(document.currentScript.dataset.features.split(/\s+/));
  const has = feature => features.has(feature);
  const titles = {
    Struct: '文件结构 (F)', Meta: '信息与性能', Save: '保存当前帧为 PNG',
    Bg: '切换背景', Opts: '播放与调试选项', PlayPause: '播放 / 暂停',
    PrevFrame: '上一帧', NextFrame: '下一帧', Loop: '循环', Mute: '音量'
  };
  function slot(name, span = '') {
    const el = document.createElement('i');
    const key = { Bg:'Background', Mute:'Volume' }[name] || name;
    el.dataset.control = 'btn' + name;
    el.title = titles[name] || '';
    if (span) el.dataset.span = span;
    if (name !== 'Play') el.dataset.i18nTitle = 'BTN_' + key;
    return el;
  }
  const top = id('topBar');
  const extras = [...top.children]; // format-specific controls (packing, mode)
  if (id('structPanel')) top.prepend(slot('Struct'));
  top.append(slot('Meta'), ...extras, slot('Save'), slot('Bg'));
  if (id('optsMenu')) top.append(slot('Opts'));

  const controls = id('controls');
  const prev = slot('PrevFrame');
  const play = slot(has('dualPlay') ? 'Play' : 'PlayPause');
  const loop = slot('Loop', 'loopIcon');
  const speed = id('btnSpeed');
  controls.append(...(has('centerPlay') ? [prev, play] : [play, prev]), slot('NextFrame'), loop);
  if (speed && has('centerPlay')) controls.append(speed);
  const track = document.createElement('div');
  track.id = 'progressWrap';
  track.innerHTML = '<div id="progressBg"></div><div id="progressFill"></div>' +
    (has('markers') ? '<div id="progressMarkers"></div>' : '') +
    '<div id="progressThumb"></div>';
  if (has('range')) {
    track.insertAdjacentHTML('beforeend', '<input id="seek" type="range" aria-label="Timeline" min="0" max="1000" value="0">');
  } else {
    track.tabIndex = 0;
    track.setAttribute('role','slider');
    track.setAttribute('aria-label','Timeline');
  }
  const time = document.createElement('span');
  time.id = 'time';
  time.textContent = '00:00 / 00:00';
  controls.append(track, time, slot('Mute','volumeIcon'));
  if (speed && !has('centerPlay')) controls.append(speed);
  id('volumeLayer').innerHTML = '<input id="volumeSlider" aria-label="Volume" type="range" min="0" max="100" step="1" value="' +
    (has('muted') ? 0 : 100) + '">';

  const structure = document.querySelector('.struct-top');
  if (structure) {
    const extra = [...structure.children];
    structure.innerHTML = '<span id="structTitle">文件结构</span><input id="structSearch" type="text" placeholder="搜索…">';
    structure.append(...extra);
    structure.insertAdjacentHTML('beforeend','<button id="btnStructClose" type="button" title="关闭">✕</button>');
  }

  const panel = id('perfOverlay');
  const compact = has('compactHeader');
  const metrics = panel.dataset.metrics.split(' ');
  for (const [edge, name] of [['nw','Handle'],['w','L'],['n','T']]) {
    const handle = document.createElement('div');
    handle.id = 'perfResize' + name;
    if (compact) handle.className = 'perf-resize perf-resize-' + edge;
    handle.dataset.edge = edge;
    panel.append(handle);
  }
  const header = document.createElement('div');
  header.id = compact ? 'perfHead' : 'perfHeader';
  if (compact) header.className = 'perf-head';
  header.innerHTML = (compact
    ? '<span class="perf-dot idle" id="perfDot"></span><span class="perf-title" id="perfTitle">信息与性能</span>'
    : '<span><span id="perfDot"></span><span id="perfTitle">信息与性能</span></span>') +
    '<span id="perfFrameLabel">0 / 0</span>' +
    (compact
      ? '<button type="button" class="perf-copy-btn" id="btnCopyMeta" title="复制摘要"><span class="icon" data-icon="copy"></span></button>'
      : '<button type="button" id="btnCopyPerf" title="复制摘要"><span class="icon" data-icon="copy"></span></button><span id="perfDragGrip">⋮⋮</span>');
  panel.append(header);
  const grid = document.createElement('div');
  grid.id = 'perfMetaGrid';
  if (compact) grid.className = 'perf-meta-grid';
  panel.append(grid);
  panel.insertAdjacentHTML('beforeend', '<canvas id="perfChart" width="232" height="48"></canvas>');
  const labels = {Fps:'帧率',Render:'渲染',Upload:'上传',Image:'图像',Present:'呈现',Interval:'间隔'};
  for (const metric of metrics) {
    const row = document.createElement('div');
    row.className = 'perf-row';
    for (const field of ['Label','Cur','Avg',metric === 'Fps' ? 'Min' : 'Max']) {
      const cell = document.createElement('span');
      cell.id = 'p' + metric + field;
      cell.className = field === 'Label' ? 'p-name' : 'p-val';
      cell.textContent = field === 'Label' ? labels[metric] : '0';
      row.append(cell);
    }
    panel.append(row);
  }
})();
