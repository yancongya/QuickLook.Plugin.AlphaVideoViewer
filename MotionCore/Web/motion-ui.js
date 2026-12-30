(() => {
  const ICONS = {
    struct: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none"/><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none"/>',
    meta: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><circle cx="12" cy="7.7" r="1" fill="currentColor" stroke="none"/>',
    save: '<path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 16v4h16v-4"/>',
    bg: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
    opts: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    play: '<path d="M7 4.5 19 12 7 19.5z" fill="currentColor" stroke="none"/>',
    pause: '<rect x="6.5" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="5" width="3.5" height="14" rx="1" fill="currentColor" stroke="none"/>',
    prev: '<path d="M6 5v14"/><path d="M19 5.5 8.5 12 19 18.5z" fill="currentColor" stroke="none"/>',
    next: '<path d="M18 5v14"/><path d="M5 5.5 15.5 12 5 18.5z" fill="currentColor" stroke="none"/>',
    loop: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
    'loop-off': '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/><path d="M4 4l16 16"/>',
    volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
    'volume-mid': '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/>',
    'volume-low': '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 10.5a2.5 2.5 0 0 1 0 3"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m16 9 5 6m0-6-5 6"/>',
    formats: '<path d="m12 3-9 5 9 5 9-5-9-5Z"/><path d="m3 13 9 5 9-5"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    flip: '<path d="M4 7h16M4 17h16"/><path d="m8 4-4 3 4 3M16 14l4 3-4 3"/>',
    mode: '<path d="m6 9 6 6 6-6"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7"/>'
  };
  const iconNames = {btnStruct:'struct', btnMeta:'meta', btnSave:'save', btnBg:'bg', btnOpts:'opts',
    btnPlayPause:'play', btnPrevFrame:'prev', btnNextFrame:'next', btnLoop:'loop',
    btnMute:'volume', btnPlay:'play', btnFormats:'formats'};
  function iconMarkup(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (ICONS[name] || '') + '</svg>';
  }
  function setIcon(el, name) {
    if (!el) return;
    el.dataset.icon = name;
    el.innerHTML = iconMarkup(name);
  }
  window.MotionIcons = {set: setIcon, markup: iconMarkup};
  document.querySelectorAll('[data-icon]').forEach(el => setIcon(el, el.dataset.icon));
  function button(id, options = {}) {
    const el = document.createElement('button');
    el.type = 'button';
    el.className = id === 'btnLoop' ? 'btn active' : 'btn';
    el.id = id;
    const icon = document.createElement('span');
    icon.className = 'icon';
    if (options.span) icon.id = options.span;
    setIcon(icon, options.icon || iconNames[id] || 'meta');
    el.append(icon);
    if (id === 'btnPlay') {
      icon.id = 'iconPlay';
      icon.classList.add('hidden');
      const pause = document.createElement('span');
      pause.id = 'iconPause';
      pause.className = 'icon';
      setIcon(pause, 'pause');
      el.append(pause);
    }
    return el;
  }
  document.querySelectorAll('[data-control]').forEach(slot => {
    const el = button(slot.dataset.control, slot.dataset);
    if (slot.title) el.title = slot.title;
    if (slot.dataset.i18nTitle) el.dataset.i18nTitle = slot.dataset.i18nTitle;
    slot.replaceWith(el);
  });
  const colors = ['default', 'checker', 'white', 'black'];
  const picker = document.getElementById('colorPicker');
  if (picker) {
    const titles = ['默认','棋盘格','白色','黑色'];
    for (const [i, mode] of colors.entries()) {
      const swatch = document.createElement('button');
      swatch.className = 'swatch';
      swatch.type = 'button';
      swatch.dataset.bg = mode;
      swatch.dataset.i18nTitle = 'BG_' + mode[0].toUpperCase() + mode.slice(1);
      swatch.title = titles[i];
      picker.querySelector('.colorSwatches').append(swatch);
    }
    const custom = document.createElement('input');
    custom.type = 'color';
    custom.id = 'customColor';
    custom.value = '#202020';
    custom.title = '自定义颜色';
    custom.dataset.i18nTitle = 'BG_Custom';
    picker.append(custom);
  }
  window.MotionUI = {
    bindPalette(setMenu, current, apply) {
      const cycle = () => apply(colors[(colors.indexOf(current()) + 1) % colors.length]);
      this.bindBackground(setMenu, cycle);
      for (const el of picker.querySelectorAll('.swatch')) {
        el.addEventListener('click', () => {
          apply(el.dataset.bg);
          setMenu(false);
        });
      }
      const custom = document.getElementById('customColor');
      custom.addEventListener('input', () => apply(custom.value));
      document.addEventListener('click', e => {
        if (!picker.contains(e.target) && !e.target.closest?.('#btnBg')) setMenu(false);
      });
      return cycle;
    },
    bindStoredPalette(prefix, beforeOpen) {
      const layer = document.getElementById('bgLayer');
      const custom = document.getElementById('customColor');
      const key = prefix + '-bg-';
      let current = 'default';
      function apply(value) {
        const index = colors.indexOf(value);
        if (index < 0 && !/^#[0-9a-f]{6}$/i.test(value)) return;
        current = value;
        layer.className = index < 0 ? '' : value;
        if (value === 'checker') {
          const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
          layer.classList.toggle('dark', bg === '#202020' || bg === '#1a1a1a');
        }
        layer.style.background = index === 0 || index === 1 ? '' : value;
        if (index < 0) custom.value = value;
        try {
          if (index < 0) localStorage.setItem(key + 'custom', value);
          localStorage.setItem(key + 'index', index);
        } catch { /* Storage may be disabled in the host. */ }
      }
      this.bindPalette(open => {
        if (open) beforeOpen();
        picker.classList.toggle('show', open);
      }, () => current, apply);
      try {
        const index = Number(localStorage.getItem(key + 'index'));
        custom.value = localStorage.getItem(key + 'custom') || '#202020';
        apply(index === -1 ? custom.value : colors[index] || 'default');
      } catch { apply('default'); }
    },
    bindCycleButton(btn, {isOpen, setMenu, cycle}) {
      let timer, held = false;
      const clear = () => clearTimeout(timer);
      btn.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        clear();
        held = false;
        if (!isOpen()) timer = setTimeout(() => {
          held = true;
          setMenu(true);
        }, 450);
      });
      for (const event of ['pointerup', 'pointerleave', 'pointercancel'])
        btn.addEventListener(event, clear);
      btn.addEventListener('contextmenu', e => e.preventDefault());
      btn.addEventListener('click', e => {
        e.stopPropagation();
        clear();
        if (held) { held = false; return; }
        if (isOpen()) setMenu(false);
        else cycle();
      });
    },
    bindBackground(setMenu, cycle) {
      const btn = document.getElementById('btnBg');
      const isOpen = () => document.getElementById('colorPicker').classList.contains('show');
      this.bindCycleButton(btn, {isOpen, setMenu, cycle});
      btn.addEventListener('contextmenu', () => setMenu(!isOpen()));
    },
    bindFrames(step) {
      document.getElementById('btnPrevFrame').onclick = () => step(-1);
      document.getElementById('btnNextFrame').onclick = () => step(1);
    }
  };
  const byId = id => document.getElementById(id);
  let toastTimer;
  Object.assign(window.MotionUI, {
    toast(message) {
      const el = byId('toast');
      el.textContent = message || '';
      el.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => el.classList.remove('show'), 1500);
    },
    formatTime(seconds) {
      const value = Math.max(0, Math.floor(Number(seconds) || 0));
      return [Math.floor(value / 60), value % 60].map(x => String(x).padStart(2, '0')).join(':');
    },
    escapeHtml(value) {
      return String(value ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;')
        .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    },
    volumeIcon(volume, muted) {
      const el = byId('volumeIcon');
      if (el) setIcon(el, muted || volume < .01 ? 'mute' :
        volume < .34 ? 'volume-low' : volume < .67 ? 'volume-mid' : 'volume');
    },
    progress(event) {
      const rect = byId('progressWrap').getBoundingClientRect();
      return Math.max(0, Math.min(1, (event.clientX - rect.left - 10) / Math.max(1, rect.width - 20)));
    },
    bindControls(busy, closeExtras) {
      let timeout;
      const bars = [byId('controls'), byId('topBar')];
      function hide() {
        if (busy() || byId('formatMenu')?.hidden === false) {
          timeout = setTimeout(hide, 1500);
          return;
        }
        bars.forEach(el => el.classList.add('hidden'));
        for (const id of ['volumeLayer','colorPicker','optsMenu']) byId(id)?.classList.remove('show');
        closeExtras?.();
      }
      function show() {
        bars.forEach(el => el.classList.remove('hidden'));
        clearTimeout(timeout);
        timeout = setTimeout(hide, 1500);
      }
      document.addEventListener('mousemove', show);
      document.addEventListener('mousedown', show);
      return show;
    },
    setPlaying(playing) {
      const icon = byId('btnPlayPause')?.querySelector('.icon');
      if (icon) setIcon(icon, playing ? 'pause' : 'play');
    },
    setLoop(loop) {
      const button = byId('btnLoop');
      button.classList.toggle('active', loop);
      const icon = button.querySelector('.icon');
      if (icon) setIcon(icon, loop ? 'loop' : 'loop-off');
    },
    bindShortcuts(step, play, meta, structure, show, extra = {}) {
      const actions = Object.assign(Object.create(null), {
        arrowleft: () => step(-1), arrowright: () => step(1),
        ' ': () => play.click(), l: meta, f: structure
      }, extra);
      document.addEventListener('keydown', event => {
        if (event.altKey || event.target.closest?.('input,textarea,select,[contenteditable=true],#formatMenu')) return;
        const key = event.code === 'Space' ? ' ' : event.key.toLowerCase();
        const modified = event.ctrlKey || event.metaKey;
        const action = modified ? (key === 'c' && extra.copy) : actions[key];
        if (typeof action !== 'function') return;
        event.preventDefault();
        action();
        show?.();
      });
    },
    bindPerfPanel(perfDrag, perfResize, visible, drawPerfChart) {
      const SAFE_TOP = 36, SAFE_BOTTOM = 42, SAFE_SIDE = 8, MIN_PERF_W = 232, MIN_PERF_H = 200;
      const perfOverlay = byId('perfOverlay'), perfHeader = byId('perfHeader') || byId('perfHead');
      const perfResizeHandle = byId('perfResizeHandle'), perfResizeL = byId('perfResizeL'), perfResizeT = byId('perfResizeT');
      function clampPerfOverlay() {
          if (!perfOverlay || !visible()) return;
          var cw = document.documentElement.clientWidth;
          var ch = document.documentElement.clientHeight;
          var availH = Math.max(100, ch - SAFE_TOP - SAFE_BOTTOM);
          var rect = perfOverlay.getBoundingClientRect();
          if (rect.width === 0) return;
          var w = Math.max(MIN_PERF_W, Math.min(rect.width, Math.max(MIN_PERF_W, cw - SAFE_SIDE * 2)));
          var h = Math.min(Math.max(rect.height, MIN_PERF_H), availH);
          perfOverlay.style.width = w + 'px';
          if (perfOverlay.style.height) perfOverlay.style.height = h + 'px';
          if (perfOverlay.style.left && perfOverlay.style.left !== 'auto') {
              var curH = perfOverlay.getBoundingClientRect().height;
              var l = Math.max(SAFE_SIDE, Math.min(cw - w - SAFE_SIDE, parseFloat(perfOverlay.style.left) || rect.left));
              var t = Math.max(SAFE_TOP, Math.min(ch - curH - SAFE_BOTTOM, parseFloat(perfOverlay.style.top) || rect.top));
              perfOverlay.style.left = l + 'px';
              perfOverlay.style.top = t + 'px';
          } else {
              var curH2 = perfOverlay.getBoundingClientRect().height;
              var r = Math.max(SAFE_SIDE, Math.min(cw - w - SAFE_SIDE, parseFloat(perfOverlay.style.right) || 10));
              var b = Math.max(SAFE_BOTTOM, Math.min(ch - curH2 - SAFE_TOP, parseFloat(perfOverlay.style.bottom) || SAFE_BOTTOM));
              perfOverlay.style.right = r + 'px';
              perfOverlay.style.bottom = b + 'px';
          }
      }

      function startPerfResize(mode, e) {
          if (e.button !== 0 || e.target.closest('button')) return;
          e.stopPropagation();
          e.preventDefault();
          var rect = perfOverlay.getBoundingClientRect();
          var cw = document.documentElement.clientWidth;
          var ch = document.documentElement.clientHeight;
          var safeBottomEdge = Math.min(rect.bottom, ch - SAFE_BOTTOM);
          perfOverlay.style.left = 'auto';
          perfOverlay.style.top = 'auto';
          perfOverlay.style.right = Math.max(SAFE_SIDE, cw - rect.right) + 'px';
          perfOverlay.style.bottom = Math.max(SAFE_BOTTOM, ch - safeBottomEdge) + 'px';
          perfOverlay.classList.add('interacting');
          perfResize.mode = mode;
          perfResize.startX = e.clientX;
          perfResize.startY = e.clientY;
          perfResize.origW = rect.width;
          perfResize.origH = rect.height;
          perfResize.rightX = rect.right;
          perfResize.bottomY = safeBottomEdge;
      }
      if (perfResizeHandle) perfResizeHandle.addEventListener('mousedown', function(e) { startPerfResize('nw', e); });
      if (perfResizeL) perfResizeL.addEventListener('mousedown', function(e) { startPerfResize('w', e); });
      if (perfResizeT) perfResizeT.addEventListener('mousedown', function(e) { startPerfResize('n', e); });

      document.addEventListener('mousemove', function(e) {
          if (!perfResize.mode) return;
          var maxW = Math.min(420, perfResize.rightX - SAFE_SIDE);
          var maxH = Math.min(340, perfResize.bottomY - SAFE_TOP);
          if (perfResize.mode === 'nw' || perfResize.mode === 'w') {
              var newW = Math.max(MIN_PERF_W, Math.min(maxW, perfResize.origW + (perfResize.startX - e.clientX)));
              perfOverlay.style.width = newW + 'px';
          }
          if (perfResize.mode === 'nw' || perfResize.mode === 'n') {
              var newH = Math.max(MIN_PERF_H, Math.min(maxH, perfResize.origH + (perfResize.startY - e.clientY)));
              perfOverlay.style.height = newH + 'px';
          }
          drawPerfChart();
      });
      document.addEventListener('mouseup', endInteraction);
      window.addEventListener('resize', function() { clampPerfOverlay(); drawPerfChart(); });
      window.addEventListener('blur', endInteraction);
      function endInteraction() {
        perfOverlay.classList.remove('interacting');
        perfResize.mode = '';
        perfDrag.active = false;
      }

      if (perfHeader) {
          perfHeader.addEventListener('dblclick', e => {
              if (e.target.closest('button')) return;
              e.stopPropagation();
              Object.assign(perfOverlay.style, {
                  left:'auto', top:'auto', right:'10px', bottom:'42px', width:'280px', height:''
              });
              clampPerfOverlay();
              drawPerfChart();
          });
          perfHeader.addEventListener('mousedown', function(e) {
              if (e.button !== 0 || e.target.closest('button')) return;
              e.stopPropagation();
              var rect = perfOverlay.getBoundingClientRect();
              perfOverlay.style.right = 'auto';
              perfOverlay.style.bottom = 'auto';
              perfOverlay.style.left = rect.left + 'px';
              perfOverlay.style.top = rect.top + 'px';
              perfOverlay.classList.add('interacting');
              perfDrag.active = true;
              perfDrag.startX = e.clientX;
              perfDrag.startY = e.clientY;
              perfDrag.origLeft = rect.left;
              perfDrag.origTop = rect.top;
          });
          document.addEventListener('mousemove', function(e) {
              if (!perfDrag.active) return;
              var cw = document.documentElement.clientWidth;
              var ch = document.documentElement.clientHeight;
              var rect = perfOverlay.getBoundingClientRect();
              var w = rect.width || 256;
              var h = rect.height || MIN_PERF_H;
              var nx = Math.max(SAFE_SIDE, Math.min(cw - w - SAFE_SIDE, perfDrag.origLeft + e.clientX - perfDrag.startX));
              var ny = Math.max(SAFE_TOP, Math.min(ch - h - SAFE_BOTTOM, perfDrag.origTop + e.clientY - perfDrag.startY));
              perfOverlay.style.left = nx + 'px';
              perfOverlay.style.top = ny + 'px';
          });

      }
      return clampPerfOverlay;
    }
  });
  const bridge = window.chrome?.webview;
  if (!bridge) return;
  const toggle = button('btnFormats');
  const menu = document.createElement('div');
  menu.id = 'formatMenu';
  const show = open => {
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.classList.toggle('active', open);
  };
  show(false);
  toggle.onclick = () => show(menu.hidden);
  document.addEventListener('pointerdown', e => {
    if (!menu.contains(e.target) && !toggle.contains(e.target)) show(false);
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menu.hidden) {
      show(false);
      e.stopImmediatePropagation();
    }
  }, true);
  for (const event of ['mousedown','pointerdown','click','dblclick','keydown'])
    menu.addEventListener(event, e => e.stopPropagation());
  bridge.addEventListener('message', ({data}) => {
    if (!data?.formats) return;
    if (!toggle.isConnected) {
      toggle.title = data.zh ? '格式接管' : 'Handled formats';
      toggle.setAttribute('aria-label', toggle.title);
      document.getElementById('topBar').prepend(toggle);
      document.body.append(menu);
      for (const name of Object.keys(data.formats)) {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.value = name;
        input.onchange = () => bridge.postMessage('motion:' + name);
        label.append(input, name);
        menu.append(label);
      }
    }
    for (const input of menu.querySelectorAll('input')) {
      input.checked = data.formats[input.value];
      input.disabled = input.checked && Object.values(data.formats).filter(Boolean).length === 1;
    }
    menu.title = data.error || '';
  });
  bridge.postMessage('motion:read');
})();

