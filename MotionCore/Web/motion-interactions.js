// Shared input handling. Adapters own engine state and frame conversion.
(() => {
  const id = name => document.getElementById(name);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  function dragOn(surface, start, move, finish) {
    let active = false;
    surface.addEventListener('mousedown', e => {
      if (e.button !== 0 || start(e) === false) return;
      e.preventDefault();
      active = true;
    });
    document.addEventListener('mousemove', e => { if (active) move(e); });
    function release(e) {
      if (!active) return;
      active = false;
      finish(e);
    }
    document.addEventListener('mouseup', release);
    window.addEventListener('blur', release);
  }
  function bindTimeline({drag, seek, commit}) {
    const track = id('progressWrap'), range = id('seek');
    let active = false;
    function mark(value) {
      active = value;
      drag(value);
      track.classList.toggle('dragging', value);
    }
    if (range) {
      range.addEventListener('input', () => {
        mark(true);
        seek(range.valueAsNumber / Number(range.max));
      });
      function end() {
        if (active) {
          mark(false);
          commit();
        }
      }
      range.addEventListener('change', end);
      range.addEventListener('pointerup', end);
      range.addEventListener('pointercancel', () => mark(false));
      window.addEventListener('blur', () => mark(false));
      return;
    }
    const update = e => seek(MotionUI.progress(e));
    dragOn(track, e => { mark(true); update(e); }, update, () => mark(false));
    track.addEventListener('keydown', e => {
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        seek(e.key === 'End' ? 1 : 0);
      }
    });
  }
  function setProgress(value) {
    const percent = (clamp(value, 0, 1) * 100).toFixed(2);
    id('progressWrap').setAttribute('aria-valuenow', percent);
    id('progressFill').style.width = 'calc(' + percent + '% - 10px)';
    id('progressThumb').style.left = percent + '%';
  }
  function bindAudio({read, write, zoom, show, reveal, muteAtZero}) {
    const layer = id('volumeLayer'), slider = id('volumeSlider');
    let timer;
    id('btnMute').addEventListener('click', () => {
      const {volume, muted} = read();
      write(muteAtZero && muted && !volume ? 0.5 : volume, !muted);
      reveal?.();
    });
    function adjust(volume) {
      volume = clamp(volume, 0, 1);
      write(volume, !!muteAtZero && volume === 0);
      reveal?.();
    }
    slider.addEventListener('input', () => adjust(slider.valueAsNumber / 100));
    layer.addEventListener('click', e => e.stopPropagation());
    document.addEventListener('wheel', e => {
      if (!e.deltaY || e.target.closest?.('#structPanel,#perfOverlay,#optsMenu,#colorPicker,#volumeLayer,#formatMenu')) return;
      if (e.ctrlKey && !zoom) return;
      e.preventDefault();
      const direction = Math.sign(-e.deltaY);
      if (e.ctrlKey) zoom(direction);
      else {
        adjust(read().volume + direction * 0.04);
        if (!reveal) {
          layer.classList.add('show');
          clearTimeout(timer);
          timer = setTimeout(() => layer.classList.remove('show'), 1500);
        }
      }
      show?.();
    }, {passive:false});
  }
  function bindViewport({surface, target = surface, inspect}) {
    let scale = 1, x = 0, y = 0, sx, sy, moved, timer;
    function transform(hint) {
      target.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')';
      if (!hint) return;
      const info = id('zoomInfo');
      info.textContent = Math.round(scale * 100) + '%';
      info.style.opacity = '0.9';
      clearTimeout(timer);
      timer = setTimeout(() => { info.style.opacity = '0'; }, 600);
    }
    target.addEventListener('dblclick', () => { x = y = 0; scale = 1; transform(true); });
    dragOn(surface, e => {
      sx = e.clientX - x;
      sy = e.clientY - y;
      moved = false;
      surface.style.cursor = 'grabbing';
    }, e => {
      const nx = e.clientX - sx, ny = e.clientY - sy;
      if (!moved && Math.hypot(nx - x, ny - y) < 3) return;
      moved = true;
      x = nx;
      y = ny;
      transform(false);
    }, e => {
      surface.style.cursor = '';
      if (!moved && e.target === surface) inspect?.(e);
    });
    return direction => { scale = clamp(scale + direction / 10, 0.1, 5); transform(true); };
  }
  function bindStructure({toggle, filter, resize, limit = 520}) {
    const search = id('structSearch'), panel = id('structPanel');
    id('btnStruct').onclick = e => { e.stopPropagation(); toggle(); };
    id('btnStructClose').onclick = e => { e.stopPropagation(); toggle(false); };
    search.onclick = e => e.stopPropagation();
    search.oninput = () => filter(search.value.trim().toLowerCase());
    dragOn(id('structResizeL'), e => {
      e.stopPropagation();
      resize.active = true;
      resize.startX = e.clientX;
      resize.origW = panel.getBoundingClientRect().width;
    }, e => {
      const max = Math.min(limit, document.documentElement.clientWidth - 20);
      panel.style.width = clamp(resize.origW + resize.startX - e.clientX, 260, max) + 'px';
    }, () => { resize.active = false; });
  }
  function bindPanels({pinned, pin, structureOpen, toggleStruct, render, visible}) {
    const meta = id('btnMeta');
    function close(keep) {
      if (keep !== 'meta' && pinned()) toggle(false);
      if (keep !== 'struct' && structureOpen()) toggleStruct(false);
      if (keep !== 'opts') id('optsMenu')?.classList.remove('show');
      if (keep !== 'bg') id('colorPicker')?.classList.remove('show');
    }
    function toggle(force) {
      const open = force ?? !pinned();
      pin(open);
      meta.classList.toggle('pinned', open);
      if (open) { close('meta'); render(); }
      visible(open);
    }
    meta.onclick = e => { e.stopPropagation(); toggle(); };
    meta.onmouseenter = () => { if (!pinned() && !structureOpen()) { render(); visible(true); } };
    meta.onmouseleave = () => { if (!pinned()) visible(false); };
    return {close, toggle};
  }
  Object.assign(MotionUI, {bindTimeline, setProgress, bindAudio, bindViewport, bindStructure, bindPanels});
})();
