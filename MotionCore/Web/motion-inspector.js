// Shared layer inspector for structure panels: lazy thumbnails, hover preview and a pinned footer preview.
// Format adapters own rows and pixel sources; this file owns selection, loading, caching and cleanup.
(() => {
  const THUMB_SIZE = 28;
  const PREVIEW_W = 56, PREVIEW_H = 56;
  const POPOVER_W = 240, POPOVER_H = 180;
  const ICONS = {
    vector: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 20 9l-3 9.5H7L4 9z"/><circle cx="12" cy="9" r="2.2"/><circle cx="7.2" cy="18.5" r="1.6"/><circle cx="16.8" cy="18.5" r="1.6"/></svg>',
    missing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 5"/><path d="M4 4l16 16"/></svg>',
    error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 16 5-5 4 4 3-3 6 5"/><path d="M12 8.5v3.5m0 2.2v.1"/></svg>',
    audio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>',
    image: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m3 16 5-5 4 4 3-3 6 5"/></svg>',
    shape: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M5 18 12 4l7 14z"/></svg>',
    text: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6h14M12 6v13M8.5 19h7"/></svg>',
    channel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/></svg>',
    composite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="12" height="12" rx="2"/><rect x="9" y="9" width="12" height="12" rx="2"/></svg>'
  };
  const EMPTY_LABELS = {
    hint: '', source: '', sourceNote: '', vector: '', vectorNote: '', missing: '', missingNote: '',
    audio: '', audioNote: '', error: '', errorNote: '', loading: '', shape: '', shapeNote: '',
    text: '', textNote: '', channel: '', channelNote: '', composite: '', compositeNote: '',
    tabLayers: '', tabResources: '', resourcesEmpty: '', refs: '', actionLocate: '',
    actionIsolate: '', actionExitIsolate: '', actionHide: '', actionShow: '',
    actionExport: '', multiSelected: ''
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function fmtBytes(b) {
    if (!b || b <= 0) return '';
    if (b >= 1048576) return (b / 1048576).toFixed(2) + 'M';
    if (b >= 1024) return (b / 1024).toFixed(1) + 'K';
    return b + 'B';
  }
  function mimeOfBase64(b64) {
    if (b64.indexOf('iVBOR') === 0) return 'image/png';
    if (b64.indexOf('/9j/') === 0) return 'image/jpeg';
    if (b64.indexOf('R0lGOD') === 0) return 'image/gif';
    if (b64.indexOf('UklGR') === 0) return 'image/webp';
    return 'image/png';
  }
  function base64ToBlob(b64, mime) {
    const clean = String(b64).replace(/\s+/g, '');
    const bin = atob(clean);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime || mimeOfBase64(clean) });
  }
  function dataUrlToBlob(url) {
    const comma = url.indexOf(',');
    if (comma < 0) throw new Error('Bad data URL');
    const meta = url.slice(5, comma);
    const mime = (meta.split(';')[0] || 'image/png').replace(/^data:?/, '') || 'image/png';
    return base64ToBlob(url.slice(comma + 1), mime);
  }
  function sourceToBlob(source) {
    if (!source) return null;
    if (source instanceof Blob) return source;
    if (source.blob) return source.blob;
    if (source.bytes) return new Blob([source.bytes], { type: source.mime || 'image/png' });
    if (source.base64) return base64ToBlob(source.base64, source.mime);
    if (source.dataUrl) return dataUrlToBlob(source.dataUrl);
    if (source.url) {
      const release = () => { if (source.revoke) { try { URL.revokeObjectURL(source.url); } catch { /* ignore */ } } };
      return fetch(source.url).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.blob(); }).then(blob => { release(); return blob; }, err => { release(); throw err; });
    }
    return null;
  }
  function disposeDecoded(decoded) {
    if (!decoded) return;
    try {
      if (decoded.bitmap && typeof decoded.bitmap.close === 'function') decoded.bitmap.close();
      else if (decoded.bitmap) decoded.bitmap.src = '';
    } catch { /* ignore */ }
    if (decoded.url) { try { URL.revokeObjectURL(decoded.url); } catch { /* ignore */ } }
  }
  function decodeBlob(blob) {
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(blob).then(bitmap => ({ bitmap }));
    }
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => resolve({ bitmap: img, url });
      img.onerror = () => { try { URL.revokeObjectURL(url); } catch { /* ignore */ } reject(new Error('Image decode failed')); };
      img.src = url;
    });
  }
  function bitmapSize(bitmap) {
    return {
      width: bitmap.width || bitmap.naturalWidth || 0,
      height: bitmap.height || bitmap.naturalHeight || 0
    };
  }
  function drawThumbAt(canvas, bitmap, cssSize) {
    const size = bitmapSize(bitmap);
    if (!size.width || !size.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const side = Math.round(cssSize * dpr);
    canvas.width = side;
    canvas.height = side;
    canvas.style.width = cssSize + 'px';
    canvas.style.height = cssSize + 'px';
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, side, side);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const scale = Math.min(side / size.width, side / size.height);
    const dw = Math.max(1, size.width * scale), dh = Math.max(1, size.height * scale);
    ctx.drawImage(bitmap, (side - dw) / 2, (side - dh) / 2, dw, dh);
  }
  function drawThumb(canvas, bitmap) { drawThumbAt(canvas, bitmap, THUMB_SIZE); }
  function drawFit(canvas, bitmap, maxW, maxH, maxScale) {
    const size = bitmapSize(bitmap);
    if (!size.width || !size.height) return null;
    const scale = Math.min(maxW / size.width, maxH / size.height, maxScale || 1);
    const dw = Math.max(1, Math.round(size.width * scale));
    const dh = Math.max(1, Math.round(size.height * scale));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(dw * dpr);
    canvas.height = Math.round(dh * dpr);
    canvas.style.width = dw + 'px';
    canvas.style.height = dh + 'px';
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { width: size.width, height: size.height, displayWidth: dw, displayHeight: dh };
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const s = String(reader.result || '');
        const comma = s.indexOf(',');
        resolve(comma >= 0 ? s.slice(comma + 1) : '');
      };
      reader.onerror = () => reject(reader.error || new Error('read failed'));
      reader.readAsDataURL(blob);
    });
  }

  window.MotionInspector = {
    exportAsset(blob, fileName) {
      const name = fileName || 'asset.bin';
      if (typeof window.__motionExportAsset === 'function') return Promise.resolve(window.__motionExportAsset(blob, name));
      return blobToBase64(blob).then(data => {
        if (window.chrome && window.chrome.webview) {
          window.chrome.webview.postMessage({ type: 'saveAsset', data, fileName: name });
          return { ok: true, via: 'host' };
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        return { ok: true, via: 'download' };
      });
    },
    create(options) {
      const panel = options.panel;
      const body = options.body;
      const footer = options.footer;
      const labels = Object.assign({}, EMPTY_LABELS, options.labels || {});
      const hoverDelay = options.hoverDelay ?? 300;
      const concurrency = Math.max(1, options.maxConcurrency || 3);
      const cacheLimit = Math.max(2, options.cacheLimit || 48);
      const rowSelector = options.rowSelector || '.s-row[data-row-id]';
      const nameSelector = options.nameSelector || '.s-name';
      const nameTextSelector = options.nameTextSelector || '.s-name-text';
      const multiSelect = !!options.multiSelect;
      const actions = options.actions || {};
      const actionDefs = [
        ['locate', 'actionLocate'],
        ['isolate', 'actionIsolate'],
        ['hide', 'actionHide'],
        ['export', 'actionExport']
      ];

      let gen = 0;
      const items = new Map();
      const resources = new Map();
      const cache = new Map();
      const queue = [];
      let running = 0;
      let clock = 0;
      let loads = 0;
      let evicted = 0;
      let closed = 0;
      let maxRunning = 0;
      let open = false;
      let raf = 0;
      let selectedId = '';
      const selectedIds = new Set();
      let selectedResource = '';
      let selectedResourceId = '';
      let activeTab = 'layers';
      let hoverResource = '';
      let footToken = 0;
      let hoverToken = 0;
      let popover = null;
      let popEls = null;
      let footEls = null;
      let tabsEl = null;
      let tabButtons = null;
      let resView = null;
      let resGrid = null;
      let resEmpty = null;
      let ro = null;
      const visibleKeys = new Set();
      const hover = { id: '', timer: 0 };

      if (panel) panel.classList.add('mi-panel');

      // ---------- cache / queue ----------
      function disposeEntry(entry) {
        if (!entry) return;
        if (entry.bitmap) {
          closed++;
          try {
            if (typeof entry.bitmap.close === 'function') entry.bitmap.close();
            else entry.bitmap.src = '';
          } catch { /* ignore */ }
        }
        if (entry.url) { try { URL.revokeObjectURL(entry.url); } catch { /* ignore */ } }
        entry.bitmap = null;
      }
      function enqueue(priority, task) {
        queue.push({ priority, task });
        queue.sort((a, b) => b.priority - a.priority);
        pump();
      }
      function pump() {
        while (running < concurrency && queue.length) {
          const job = queue.shift();
          running++;
          if (running > maxRunning) maxRunning = running;
          let finished = false;
          const done = () => {
            if (finished) return;
            finished = true;
            running--;
            pump();
          };
          try { job.task(done); } catch { done(); }
        }
      }
      function getEntry(resourceId, priority) {
        const hit = cache.get(resourceId);
        if (hit) { hit.lastUsed = ++clock; return hit.promise; }
        const entry = { key: resourceId, generation: gen, status: 'loading', lastUsed: ++clock, cancel: null };
        loads++;
        entry.promise = new Promise(resolve => {
          let resolved = false;
          const resolveOnce = () => { if (resolved) return; resolved = true; resolve(entry); };
          entry.cancel = () => {
            if (entry.status === 'loading') entry.status = 'cancelled';
            resolveOnce();
          };
          enqueue(priority || 0, done => {
            const finish = () => {
              done();
              resolveOnce();
              trimCache();
            };
            if (entry.cancelled || entry.generation !== gen) { entry.status = 'cancelled'; finish(); return; }
            Promise.resolve()
              .then(() => options.resolve(resourceId))
              .then(sourceToBlob)
              .then(blob => {
                if (!blob) { entry.status = 'unavailable'; return null; }
                return decodeBlob(blob).then(decoded => {
                  if (entry.cancelled || entry.generation !== gen) { disposeDecoded(decoded); entry.status = 'cancelled'; return; }
                  const size = bitmapSize(decoded.bitmap);
                  if (!size.width || !size.height) { disposeDecoded(decoded); entry.status = 'error'; return; }
                  entry.bitmap = decoded.bitmap;
                  entry.url = decoded.url || '';
                  entry.width = size.width;
                  entry.height = size.height;
                  entry.status = 'ready';
                });
              })
              .catch(err => { entry.status = 'error'; entry.error = err; })
              .then(finish);
          });
        });
        cache.set(resourceId, entry);
        return entry.promise;
      }
      function disposeAllEntries() {
        for (const entry of cache.values()) disposeEntry(entry);
        cache.clear();
      }
      function trimCache() {
        if (cache.size <= cacheLimit) return;
        const list = Array.from(cache.values())
          .filter(e => e.status !== 'loading')
          .sort((a, b) => a.lastUsed - b.lastUsed);
        for (const entry of list) {
          if (cache.size <= cacheLimit) break;
          if (entry.key === selectedResource || entry.key === hoverResource || visibleKeys.has(entry.key)) continue;
          evict(entry.key);
        }
      }
      function evict(resourceId) {
        const entry = cache.get(resourceId);
        if (!entry) return;
        cache.delete(resourceId);
        evicted++;
        entry.cancelled = true;
        disposeEntry(entry);
        resetRowsForResource(resourceId);
      }

      // ---------- rows ----------
      function rowItem(row) {
        return items.get(row.getAttribute('data-row-id'));
      }
      function rows() {
        return body ? Array.from(body.querySelectorAll(rowSelector)) : [];
      }
      function ensureThumb(row) {
        let slot = row.querySelector('.s-thumb');
        if (!slot) {
          slot = el('span', 's-thumb');
          const name = row.querySelector(nameSelector);
          if (name) {
            const text = nameTextSelector ? name.querySelector(nameTextSelector) : null;
            if (text && text.parentNode === name) name.insertBefore(slot, text);
            else name.insertBefore(slot, name.firstChild);
            name.classList.add('s-name-with-thumb');
          }
          else row.insertBefore(slot, row.firstChild);
        }
        return slot;
      }
      function placeholderLabel(kind) {
        if (kind === 'error') return labels.error || labels.missing || '';
        return labels[kind] || '';
      }
      function placeholderNote(kind) {
        if (kind === 'error') return labels.errorNote || labels.missingNote || '';
        return labels[kind + 'Note'] || '';
      }
      function setSlotPlaceholder(slot, kind) {
        slot.dataset.state = kind;
        slot.innerHTML = '<span class="mi-ph-icon">' + (ICONS[kind] || ICONS.image) + '</span>';
        slot.title = placeholderLabel(kind);
      }
      function placeholderKindFor(item) {
        if (item.placeholder) return item.placeholder;
        if (!item.resourceId) {
          if (item.kind === 'audio') return 'audio';
          if (item.placeholderKind) return item.placeholderKind;
          if (item.kind === 'text') return 'text';
          if (item.kind === 'shape' || item.kind === 'sprite' || item.kind === 'item') return 'shape';
          if (item.kind === 'channel') return 'channel';
          return 'vector';
        }
        return '';
      }
      function prepareRow(row) {
        const item = rowItem(row);
        if (!item || !body.contains(row)) return;
        row.setAttribute('tabindex', '0');
        row.setAttribute('role', 'option');
        row.dataset.miBound = '1';
        row.dataset.resourceId = item.resourceId || '';
        row.dataset.miThumb = '';
        const slot = ensureThumb(row);
        slot.innerHTML = '';
        slot.removeAttribute('title');
        const ph = placeholderKindFor(item);
        if (ph) {
          setSlotPlaceholder(slot, ph);
          row.dataset.miThumb = ph;
        } else {
          slot.dataset.state = 'idle';
        }
        applySelectedClass(row);
      }
      function isSelected(id) {
        return selectedIds.has(id);
      }
      function applySelectedClass(row) {
        const id = row.getAttribute('data-row-id');
        const on = isSelected(id);
        row.classList.toggle('selected', on);
        row.setAttribute('aria-selected', on ? 'true' : 'false');
      }
      function applySelection() {
        for (const row of rows()) applySelectedClass(row);
        applyResourceSelection();
      }
      function resetRowsForResource(resourceId) {
        for (const row of rows()) {
          if (row.dataset.resourceId !== resourceId) continue;
          row.dataset.miThumb = '';
          const slot = row.querySelector('.s-thumb');
          if (slot) { slot.innerHTML = ''; slot.dataset.state = 'idle'; slot.removeAttribute('title'); }
        }
        for (const cell of resourceCells()) {
          if (cell.getAttribute('data-resource-id') !== resourceId) continue;
          cell.dataset.miThumb = '';
          const slot = cell.querySelector('.mi-res-thumb');
          if (slot) { slot.innerHTML = ''; slot.dataset.state = 'idle'; }
        }
        scheduleVisible();
      }

      // ---------- visibility / thumbnails ----------
      function scheduleVisible() {
        if (!open || raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          if (!open || !body) return;
          if (activeTab === 'resources') {
            if (!resGrid) return;
            const br = resGrid.getBoundingClientRect();
            if (!br.width || !br.height) return;
            const margin = 80;
            const top = br.top - margin, bottom = br.bottom + margin;
            for (const cell of resourceCells()) {
              const rr = cell.getBoundingClientRect();
              if (rr.bottom >= top && rr.top <= bottom) {
                const rid = cell.getAttribute('data-resource-id');
                if (rid && !cell.dataset.miThumb) loadResourceThumb(cell, rid);
              }
            }
            return;
          }
          const br = body.getBoundingClientRect();
          if (!br.width || !br.height) return;
          const margin = 80;
          const top = br.top - margin, bottom = br.bottom + margin;
          visibleKeys.clear();
          for (const row of rows()) {
            if (row.dataset.miBound !== '1') continue;
            const rr = row.getBoundingClientRect();
            const item = rowItem(row);
            if (rr.bottom >= top && rr.top <= bottom) {
              if (item && item.resourceId) visibleKeys.add(item.resourceId);
              if (item && item.resourceId && !placeholderKindFor(item) && !row.dataset.miThumb) loadThumb(row, item);
            }
          }
        });
      }
      function loadThumb(row, item) {
        if (row.dataset.miThumb === 'loading' || row.dataset.miThumb === 'ready') return;
        const rid = item.resourceId;
        row.dataset.miThumb = 'loading';
        getEntry(rid, 0).then(entry => {
          if (!row.isConnected || entry.generation !== gen || cache.get(rid) !== entry) return;
          const cur = rowItem(row);
          if (!cur || cur.resourceId !== rid) return;
          const slot = row.querySelector('.s-thumb');
          if (!slot) return;
          if (entry.status === 'ready' && entry.bitmap) {
            const canvas = document.createElement('canvas');
            canvas.className = 'mi-thumb-canvas';
            drawThumb(canvas, entry.bitmap);
            slot.innerHTML = '';
            slot.appendChild(canvas);
            slot.dataset.state = 'ready';
            slot.removeAttribute('title');
            row.dataset.miThumb = 'ready';
          } else {
            const kind = entry.status === 'error' ? 'error' : 'missing';
            setSlotPlaceholder(slot, kind);
            row.dataset.miThumb = kind;
          }
        });
      }

      // ---------- footer preview ----------
      function setPreviewShell(kind) {
        if (!footEls) return;
        footEls.media.dataset.state = kind;
        if (ICONS[kind]) footEls.icon.innerHTML = ICONS[kind];
        else footEls.icon.innerHTML = '';
        footEls.txt.textContent = kind === 'loading' ? '' : placeholderLabel(kind);
      }
      function fillPreviewMeta(item, dims) {
        if (!footEls) return;
        const parts = [];
        if (item.typeLabel) parts.push(item.typeLabel);
        const w = dims ? dims.width : item.width;
        const h = dims ? dims.height : item.height;
        if (w > 0 && h > 0) parts.push(w + ' × ' + h);
        const bytes = fmtBytes(item.bytes);
        if (bytes) parts.push(bytes);
        footEls.meta.textContent = parts.join(' · ');
        footEls.tags.innerHTML = '';
        for (const attr of (item.attrs || [])) {
          if (!attr || !attr.label) continue;
          footEls.tags.appendChild(el('span', 'sf-tag', attr.label + (attr.value !== undefined && attr.value !== '' ? ': ' + attr.value : '')));
        }
        footEls.tags.style.display = footEls.tags.childNodes.length ? '' : 'none';
      }
      function sourceNoteFor(item) {
        return [item.sourceLabel || labels.source, item.sourceNote || labels.sourceNote].filter(Boolean).join(' · ');
      }
      function selectedItems() {
        const out = [];
        for (const id of selectedIds) { const it = items.get(id); if (it) out.push(it); }
        return out;
      }
      function renderFooterActions(item) {
        if (!footEls || !footEls.info) return;
        const old = footEls.info.querySelector('.mi-actions');
        if (old) old.remove();
        const state = (options.getState && options.getState(item, selectedItems())) || {};
        const wrap = el('div', 'mi-actions');
        for (const [name, labelKey] of actionDefs) {
          if (!item.capabilities || !item.capabilities[name] || typeof actions[name] !== 'function') continue;
          let text = labels[labelKey] || '';
          if (name === 'isolate' && state.soloed) text = labels.actionExitIsolate || text;
          if (name === 'hide' && state.hidden) text = labels.actionShow || text;
          const btn = el('button', 'mi-action', text || name);
          btn.type = 'button';
          btn.dataset.miAction = name;
          btn.onclick = e => {
            e.stopPropagation();
            const list = selectedItems();
            try { Promise.resolve(actions[name](item, list)).then(() => api.refresh()); } catch (_) {}
          };
          wrap.appendChild(btn);
        }
        if (wrap.childNodes.length) footEls.info.appendChild(wrap);
      }
      function renderFooter(item) {
        if (!footer) return;
        footer.innerHTML = '';
        footEls = null;
        if (!item) {
          const hint = el('div', 'mi-hint', labels.hint || '');
          footer.appendChild(hint);
          return;
        }
        const box = el('div', 'mi-preview');
        box.dataset.kind = item.placeholder || (item.resourceId ? 'bitmap' : 'none');
        const media = el('div', 'mi-preview-media');
        const canvas = document.createElement('canvas');
        canvas.className = 'mi-preview-canvas';
        const ph = el('div', 'mi-ph-big');
        const icon = el('span', 'mi-ph-icon');
        const txt = el('span', 'mi-ph-text');
        ph.append(icon, txt);
        media.append(canvas, ph);
        const info = el('div', 'mi-preview-info');
        const title = el('div', 'mi-preview-title');
        const name = el('span', 'mi-preview-name', item.name || item.key || '');
        name.title = item.name || item.key || '';
        const badge = el('span', 'mi-preview-badge', item.typeLabel || '');
        title.append(name, badge);
        if (multiSelect && selectedIds.size > 1) {
          const count = el('span', 'mi-preview-badge mi-multi-badge', (labels.multiSelected || '{n}').replace('{n}', selectedIds.size));
          title.appendChild(count);
        }
        const meta = el('div', 'mi-preview-meta');
        const tags = el('div', 'mi-preview-tags');
        const note = el('div', 'mi-preview-note');
        info.append(title, meta, tags, note);
        box.append(media, info);
        footer.appendChild(box);
        footEls = { item, media, canvas, ph, icon, txt, meta, tags, note, info };
        const phKind = placeholderKindFor(item);
        if (phKind) {
          const explicit = item.placeholder || (item.resourceId ? null : (item.kind === 'audio' ? 'audio' : item.placeholderKind || 'vector'));
          const kind = explicit || phKind;
          setPreviewShell(kind === 'shape' && item.kind === 'image' ? 'image' : kind);
          fillPreviewMeta(item, null);
          note.textContent = item.placeholderNote || placeholderNote(kind);
          note.className = 'mi-preview-note mi-note-placeholder';
        } else {
          setPreviewShell('loading');
          fillPreviewMeta(item, null);
          note.textContent = labels.loading || '';
          note.className = 'mi-preview-note';
          requestFooterBitmap(item);
        }
        renderFooterActions(item);
      }
      function requestFooterBitmap(item) {
        const token = ++footToken;
        const rid = item.resourceId;
        getEntry(rid, 1).then(entry => {
          if (token !== footToken || entry.generation !== gen || !footEls || footEls.item !== item) return;
          if (cache.get(rid) !== entry) return;
          if (entry.status === 'ready' && entry.bitmap) {
            const drawn = drawFit(footEls.canvas, entry.bitmap, PREVIEW_W, PREVIEW_H, 2);
            if (!drawn) { fillPreviewFailure(item, entry, token); return; }
            footEls.media.dataset.state = 'ready';
            fillPreviewMeta(item, drawn);
            footEls.note.textContent = sourceNoteFor(item);
            footEls.note.className = 'mi-preview-note mi-note-source';
          } else {
            fillPreviewFailure(item, entry, token);
          }
        });
      }
      function fillPreviewFailure(item, entry, token) {
        if (token !== footToken || !footEls) return;
        const kind = entry.status === 'error' ? 'error' : 'missing';
        setPreviewShell(kind);
        fillPreviewMeta(item, null);
        footEls.note.textContent = item.placeholderNote || placeholderNote(kind);
        footEls.note.className = 'mi-preview-note mi-note-placeholder';
      }
      function updateFooter() {
        footToken++;
        if (activeTab === 'resources') {
          renderResourceFooter();
          return;
        }
        const item = selectedId ? items.get(selectedId) : null;
        selectedResource = item && item.resourceId ? item.resourceId : '';
        renderFooter(item);
      }

      // ---------- hover popover ----------
      function ensurePopover() {
        if (popover) return;
        popover = el('div', 'mi-popover');
        popover.id = 'miPopover';
        popover.setAttribute('role', 'tooltip');
        const media = el('div', 'mi-popover-media');
        const canvas = document.createElement('canvas');
        canvas.className = 'mi-popover-canvas';
        const ph = el('div', 'mi-ph-big');
        const icon = el('span', 'mi-ph-icon');
        const txt = el('span', 'mi-ph-text');
        ph.append(icon, txt);
        media.append(canvas, ph);
        const name = el('div', 'mi-popover-name');
        const meta = el('div', 'mi-popover-meta');
        const note = el('div', 'mi-popover-note');
        popover.append(media, name, meta, note);
        document.body.appendChild(popover);
        popEls = { media, canvas, ph, icon, txt, name, meta, note };
      }
      function positionPopover(row) {
        if (!popover || !panel || !row) return;
        const panelRect = panel.getBoundingClientRect();
        const rowRect = row.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const vh = document.documentElement.clientHeight;
        const pw = popover.offsetWidth, ph = popover.offsetHeight;
        let left = panelRect.left - pw - 8;
        if (left < 8) {
          const right = panelRect.right + 8;
          if (right + pw <= vw - 8) left = right;
          else left = Math.max(8, Math.min(vw - pw - 8, panelRect.left + 8));
        }
        let top = rowRect.top - 8;
        if (top + ph > vh - 40) top = vh - 40 - ph;
        if (top < 8) top = 8;
        popover.style.left = Math.round(left) + 'px';
        popover.style.top = Math.round(top) + 'px';
      }
      function hidePopover() {
        hoverToken++;
        hoverResource = '';
        if (popover) popover.classList.remove('show');
      }
      function cancelHover() {
        if (hover.timer) { clearTimeout(hover.timer); hover.timer = 0; }
        hover.id = '';
        hidePopover();
      }
      function setPopoverPlaceholder(kind) {
        popEls.media.dataset.state = kind === 'vector' || kind === 'missing' || kind === 'audio' || kind === 'error' ? kind : 'placeholder';
        popEls.icon.innerHTML = ICONS[kind] || ICONS.image;
        popEls.txt.textContent = placeholderLabel(kind);
      }
      function fillPopoverMeta(item, dims) {
        const parts = [];
        if (item.typeLabel) parts.push(item.typeLabel);
        const w = dims ? dims.width : item.width;
        const h = dims ? dims.height : item.height;
        if (w > 0 && h > 0) parts.push(w + ' × ' + h);
        const bytes = fmtBytes(item.bytes);
        if (bytes) parts.push(bytes);
        popEls.meta.textContent = parts.join(' · ');
      }
      function showHoverFor(row, item) {
        if (!item) return;
        ensurePopover();
        const token = ++hoverToken;
        popEls.name.textContent = item.name || item.key || '';
        popEls.media.dataset.state = 'loading';
        popEls.canvas.style.width = '';
        popEls.canvas.style.height = '';
        popEls.icon.innerHTML = '';
        popEls.txt.textContent = '';
        fillPopoverMeta(item, null);
        popEls.note.textContent = labels.loading || '';
        popEls.note.className = 'mi-popover-note';
        const phKind = placeholderKindFor(item);
        if (phKind) {
          const kind = item.placeholder || (item.resourceId ? phKind : (item.kind === 'audio' ? 'audio' : item.placeholderKind || 'vector'));
          setPopoverPlaceholder(kind === 'shape' && item.kind === 'image' ? 'image' : kind);
          popEls.note.textContent = item.placeholderNote || placeholderNote(kind);
          popEls.note.className = 'mi-popover-note mi-note-placeholder';
          popover.classList.add('show');
          positionPopover(row);
          return;
        }
        hoverResource = item.resourceId;
        popover.classList.add('show');
        positionPopover(row);
        const rid = item.resourceId;
        getEntry(rid, 2).then(entry => {
          if (token !== hoverToken || entry.generation !== gen || !popover || !popover.classList.contains('show')) return;
          if (cache.get(rid) !== entry) return;
          if (entry.status === 'ready' && entry.bitmap) {
            const drawn = drawFit(popEls.canvas, entry.bitmap, POPOVER_W, POPOVER_H, 3);
            if (!drawn) { setPopoverPlaceholder('error'); popEls.note.textContent = placeholderNote('error'); return; }
            popEls.media.dataset.state = 'ready';
            fillPopoverMeta(item, drawn);
            popEls.note.textContent = sourceNoteFor(item);
            popEls.note.className = 'mi-popover-note mi-note-source';
            positionPopover(row);
          } else {
            const kind = entry.status === 'error' ? 'error' : 'missing';
            setPopoverPlaceholder(kind);
            popEls.note.textContent = item.placeholderNote || placeholderNote(kind);
            popEls.note.className = 'mi-popover-note mi-note-placeholder';
            positionPopover(row);
          }
        });
      }

      // ---------- resources ----------
      function resourceCells() {
        return resGrid ? Array.from(resGrid.querySelectorAll('.mi-res-cell')) : [];
      }
      function buildResources() {
        resources.clear();
        for (const item of items.values()) {
          if (!item.resourceId) continue;
          const rid = String(item.resourceId);
          let r = resources.get(rid);
          if (!r) {
            r = {
              resourceId: rid, refs: [], rep: item,
              name: item.resourceName || item.name || item.key || rid
            };
            resources.set(rid, r);
          }
          r.refs.push(item);
          if ((item.kind === 'image' || item.kind === 'resource') && r.rep.kind !== 'image' && r.rep.kind !== 'resource') r.rep = item;
        }
      }
      function ensureTabs() {
        if (tabsEl || !panel || !body) return;
        tabsEl = el('div', 'mi-tabs');
        tabsEl.setAttribute('role', 'tablist');
        const mk = (tab, label) => {
          const b = el('button', 'mi-tab');
          b.type = 'button';
          b.dataset.miTab = tab;
          b.setAttribute('role', 'tab');
          b.textContent = label;
          return b;
        };
        tabButtons = {
          layers: mk('layers', labels.tabLayers || 'Layers'),
          resources: mk('resources', labels.tabResources || 'Resources')
        };
        tabsEl.append(tabButtons.layers, tabButtons.resources);
        panel.insertBefore(tabsEl, body);
        resView = el('div', 'mi-resource-view');
        resGrid = el('div', 'mi-resource-grid');
        resEmpty = el('div', 'mi-res-empty', labels.resourcesEmpty || '');
        resView.append(resGrid, resEmpty);
        panel.insertBefore(resView, body);
        resView.style.display = 'none';
        tabsEl.addEventListener('click', e => {
          const btn = e.target.closest('.mi-tab');
          if (!btn) return;
          e.stopPropagation();
          setTab(btn.dataset.miTab);
        });
        resView.addEventListener('scroll', () => { cancelHover(); scheduleVisible(); }, { passive: true });
        resGrid.addEventListener('click', e => {
          const cell = e.target.closest('.mi-res-cell');
          if (!cell) return;
          e.stopPropagation();
          selectResource(cell.getAttribute('data-resource-id'), 'click');
        });
        resGrid.addEventListener('dblclick', e => {
          const cell = e.target.closest('.mi-res-cell');
          if (!cell) return;
          e.stopPropagation();
          jumpToResourceRef(cell.getAttribute('data-resource-id'));
        });
        updateTabLabels();
        setTab(activeTab);
      }
      function updateTabLabels() {
        if (!tabsEl) return;
        tabButtons.layers.textContent = (labels.tabLayers || 'Layers') + ' · ' + items.size;
        tabButtons.resources.textContent = (labels.tabResources || 'Resources') + ' · ' + resources.size;
        tabButtons.layers.setAttribute('aria-selected', activeTab === 'layers' ? 'true' : 'false');
        tabButtons.resources.setAttribute('aria-selected', activeTab === 'resources' ? 'true' : 'false');
        tabButtons.layers.classList.toggle('active', activeTab === 'layers');
        tabButtons.resources.classList.toggle('active', activeTab === 'resources');
        if (resEmpty) resEmpty.textContent = labels.resourcesEmpty || '';
      }
      function renderResourceGrid() {
        ensureTabs();
        if (!resGrid) return;
        resGrid.innerHTML = '';
        for (const r of resources.values()) {
          const cell = el('button', 'mi-res-cell');
          cell.type = 'button';
          cell.setAttribute('data-resource-id', r.resourceId);
          cell.title = r.name;
          const thumb = el('span', 'mi-res-thumb');
          thumb.dataset.state = 'idle';
          if (r.rep.placeholder || !r.rep.resourceId) {
            setSlotPlaceholder(thumb, r.rep.placeholder || 'image');
            cell.dataset.miThumb = r.rep.placeholder || 'image';
          }
          const name = el('span', 'mi-res-name', r.name);
          const refs = el('span', 'mi-res-count', String(r.refs.length));
          cell.append(thumb, name, refs);
          resGrid.appendChild(cell);
        }
        if (resEmpty) resEmpty.style.display = resources.size ? 'none' : '';
        resView.classList.toggle('is-empty', resources.size === 0);
        applyResourceSelection();
        scheduleVisible();
      }
      function applyResourceSelection() {
        const active = selectedResourceId || selectedResource;
        for (const cell of resourceCells()) {
          const rid = cell.getAttribute('data-resource-id');
          cell.classList.toggle('selected', !!selectedResourceId && rid === selectedResourceId);
          cell.classList.toggle('related', !!selectedResource && rid === selectedResource && rid !== selectedResourceId);
        }
      }
      function loadResourceThumb(cell, rid) {
        if (cell.dataset.miThumb === 'loading' || cell.dataset.miThumb === 'ready') return;
        cell.dataset.miThumb = 'loading';
        getEntry(rid, 0).then(entry => {
          if (!cell.isConnected || entry.generation !== gen || cache.get(rid) !== entry) return;
          const slot = cell.querySelector('.mi-res-thumb');
          if (!slot) return;
          if (entry.status === 'ready' && entry.bitmap) {
            const canvas = document.createElement('canvas');
            canvas.className = 'mi-thumb-canvas';
            drawThumbAt(canvas, entry.bitmap, 42);
            slot.innerHTML = '';
            slot.appendChild(canvas);
            slot.dataset.state = 'ready';
            cell.dataset.miThumb = 'ready';
          } else {
            const kind = entry.status === 'error' ? 'error' : 'missing';
            setSlotPlaceholder(slot, kind);
            cell.dataset.miThumb = kind;
          }
        });
      }
      function selectResource(rid, source) {
        if (!resources.has(rid)) return;
        selectedResourceId = rid;
        selectedResource = rid;
        cancelHover();
        applyResourceSelection();
        updateFooter();
        if (typeof options.onSelectResource === 'function') options.onSelectResource(resources.get(rid), source || 'api');
      }
      function setTab(tab) {
        activeTab = tab === 'resources' ? 'resources' : 'layers';
        ensureTabs();
        if (panel) panel.classList.toggle('mi-resources-mode', activeTab === 'resources');
        if (resView) resView.style.display = activeTab === 'resources' ? '' : 'none';
        updateTabLabels();
        if (activeTab !== 'resources') hidePopover();
        updateFooter();
        scheduleVisible();
      }
      function refLabel(item) { return item.name || item.key || item.id; }
      function jumpToResourceRef(rid) {
        const r = resources.get(rid);
        if (!r || !r.refs.length) return;
        const refs = r.refs;
        const target = refs.find(it => it.kind !== 'image' && it.kind !== 'resource' && it.kind !== 'audio') || refs[0];
        setTab('layers');
        select(target.id, 'resource-ref');
        const row = rows().find(x => x.getAttribute('data-row-id') === target.id);
        if (row) {
          row.scrollIntoView({ block: 'nearest' });
          try { row.focus({ preventScroll: true }); } catch (_) {}
        }
      }
      function renderResourceFooter() {
        if (!footer) return;
        footer.innerHTML = '';
        footEls = null;
        const r = selectedResourceId ? resources.get(selectedResourceId) : null;
        if (!r) {
          footer.appendChild(el('div', 'mi-hint', labels.resourcesEmpty || labels.hint || ''));
          return;
        }
        const item = r.rep;
        const box = el('div', 'mi-preview');
        box.dataset.kind = item.placeholder || 'bitmap';
        const media = el('div', 'mi-preview-media');
        const canvas = document.createElement('canvas');
        canvas.className = 'mi-preview-canvas';
        const ph = el('div', 'mi-ph-big');
        const icon = el('span', 'mi-ph-icon');
        const txt = el('span', 'mi-ph-text');
        ph.append(icon, txt);
        media.append(canvas, ph);
        const info = el('div', 'mi-preview-info');
        const title = el('div', 'mi-preview-title');
        const name = el('span', 'mi-preview-name', r.name);
        name.title = r.name;
        const badge = el('span', 'mi-preview-badge', item.typeLabel || '');
        title.append(name, badge);
        const meta = el('div', 'mi-preview-meta');
        const tags = el('div', 'mi-preview-tags');
        const note = el('div', 'mi-preview-note');
        const refs = el('div', 'mi-ref-list');
        const refTitle = el('span', 'mi-ref-title', (labels.refs || 'Refs') + ' · ' + r.refs.length);
        refs.appendChild(refTitle);
        for (const ref of r.refs) {
          const b = el('button', 'mi-ref-btn', refLabel(ref));
          b.type = 'button';
          b.title = refLabel(ref);
          b.onclick = e => {
            e.stopPropagation();
            setTab('layers');
            select(ref.id, 'resource-ref');
            const row = rows().find(x => x.getAttribute('data-row-id') === ref.id);
            if (row) { row.scrollIntoView({ block: 'nearest' }); try { row.focus({ preventScroll: true }); } catch (_) {} }
          };
          refs.appendChild(b);
        }
        info.append(title, meta, tags, note, refs);
        box.append(media, info);
        footer.appendChild(box);
        footEls = { item, media, canvas, ph, icon, txt, meta, tags, note, info, resource: r };
        if (item.placeholder || placeholderKindFor(item)) {
          const kind = item.placeholder || placeholderKindFor(item);
          setPreviewShell(kind);
          fillPreviewMeta(item, null);
          note.textContent = item.placeholderNote || placeholderNote(kind);
          note.className = 'mi-preview-note mi-note-placeholder';
          return;
        }
        setPreviewShell('loading');
        fillPreviewMeta(item, null);
        note.textContent = labels.loading || '';
        note.className = 'mi-preview-note';
        const token = ++footToken;
        const rid = r.resourceId;
        getEntry(rid, 1).then(entry => {
          if (token !== footToken || entry.generation !== gen || !footEls || footEls.resource !== r || selectedResourceId !== rid) return;
          if (cache.get(rid) !== entry) return;
          if (entry.status === 'ready' && entry.bitmap) {
            const drawn = drawFit(footEls.canvas, entry.bitmap, PREVIEW_W, PREVIEW_H, 2);
            if (!drawn) { fillPreviewFailure(item, entry, token); return; }
            footEls.media.dataset.state = 'ready';
            fillPreviewMeta(item, drawn);
            footEls.note.textContent = sourceNoteFor(item);
            footEls.note.className = 'mi-preview-note mi-note-source';
          } else {
            fillPreviewFailure(item, entry, token);
          }
        });
      }

      // ---------- selection ----------
      function select(id, source, additive) {
        if (!items.has(id)) return;
        const item = items.get(id);
        if (multiSelect && additive) {
          if (selectedIds.has(id)) {
            selectedIds.delete(id);
            if (selectedId === id) selectedId = Array.from(selectedIds).pop() || '';
          } else {
            selectedIds.add(id);
            selectedId = id;
          }
        } else {
          selectedIds.clear();
          selectedIds.add(id);
          selectedId = id;
        }
        cancelHover();
        applySelection();
        updateFooter();
        if (typeof options.onSelect === 'function') options.onSelect(item, source || 'api', selectedItems());
        if (typeof options.onSelectionChange === 'function' && multiSelect) options.onSelectionChange(selectedItems(), selectedId ? items.get(selectedId) : null, source || 'api');
      }
      function clearSelection() {
        selectedId = '';
        selectedIds.clear();
        applySelection();
        updateFooter();
        if (typeof options.onSelectionChange === 'function' && multiSelect) options.onSelectionChange([], null, 'clear');
      }

      // ---------- lifecycle ----------
      function reset(keepItems) {
        gen++;
        for (const entry of cache.values()) { entry.cancelled = true; entry.cancel?.(); }
        disposeAllEntries();
        queue.length = 0;
        visibleKeys.clear();
        selectedId = '';
        selectedIds.clear();
        selectedResource = '';
        selectedResourceId = '';
        hoverToken++;
        footToken++;
        cancelHover();
        if (!keepItems) { items.clear(); resources.clear(); }
        if (body) {
          for (const row of rows()) {
            row.dataset.miThumb = '';
            const slot = row.querySelector('.s-thumb');
            if (slot) { slot.innerHTML = ''; slot.dataset.state = 'idle'; }
          }
        }
        if (resGrid) renderResourceGrid();
        updateTabLabels();
        updateFooter();
      }
      function setItems(list) {
        items.clear();
        for (const item of (list || [])) {
          if (item && item.id) items.set(String(item.id), item);
        }
        buildResources();
        for (const id of Array.from(selectedIds)) if (!items.has(id)) selectedIds.delete(id);
        if (selectedId && !items.has(selectedId)) selectedId = '';
        if (!selectedId && selectedIds.size) selectedId = Array.from(selectedIds).pop();
        if (!selectedId) selectedResource = '';
        if (selectedResourceId && !resources.has(selectedResourceId)) selectedResourceId = '';
        cancelHover();
        for (const row of rows()) prepareRow(row);
        renderResourceGrid();
        updateTabLabels();
        applySelection();
        updateFooter();
        scheduleVisible();
      }
      function setOpen(value) {
        open = !!value;
        updateCompact();
        if (!open) {
          cancelHover();
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          return;
        }
        scheduleVisible();
      }
      function updateCompact() {
        if (!panel) return;
        panel.classList.toggle('mi-compact', open && (panel.clientWidth < 290 || panel.clientHeight < 360));
      }
      function invalidateResource(resourceId, opts) {
        if (!resourceId) return;
        const entry = cache.get(resourceId);
        if (entry) {
          cache.delete(resourceId);
          entry.cancelled = true;
          entry.cancel?.();
          disposeEntry(entry);
        }
        resetRowsForResource(resourceId);
        if (selectedResource === resourceId) updateFooter();
        if (hoverResource === resourceId && popover && popover.classList.contains('show')) {
          const row = rows().find(r => r.getAttribute('data-row-id') === hover.id);
          const item = row && rowItem(row);
          if (item) showHoverFor(row, item);
        }
      }
      function invalidateAll() {
        disposeAllEntries();
        for (const row of rows()) {
          row.dataset.miThumb = '';
          const slot = row.querySelector('.s-thumb');
          if (slot) { slot.innerHTML = ''; slot.dataset.state = 'idle'; slot.removeAttribute('title'); }
        }
        for (const cell of resourceCells()) {
          cell.dataset.miThumb = '';
          const slot = cell.querySelector('.mi-res-thumb');
          if (slot) { slot.innerHTML = ''; slot.dataset.state = 'idle'; }
        }
        if (selectedId || selectedResourceId) updateFooter();
        scheduleVisible();
      }
      function setLabels(next) {
        Object.assign(labels, EMPTY_LABELS, next || {});
        if (tabsEl) updateTabLabels();
        if (resEmpty) resEmpty.textContent = labels.resourcesEmpty || '';
        if (footer && !selectedId && !selectedResourceId) renderFooter(null);
        else updateFooter();
        for (const row of rows()) {
          const slot = row.querySelector('.s-thumb');
          if (!slot) continue;
          const kind = slot.dataset.state;
          if (kind && kind !== 'ready' && kind !== 'idle' && kind !== 'loading') slot.title = placeholderLabel(kind);
        }
        cancelHover();
      }
      function stats() {
        let ready = 0;
        for (const entry of cache.values()) if (entry.status === 'ready') ready++;
        return {
          generation: gen, cacheSize: cache.size, ready, loads, evicted, closed,
          pending: queue.length, running, maxRunning, selectedId, hoverId: hover.id,
          hoverResource, popoverVisible: !!(popover && popover.classList.contains('show')),
          footerKind: footer && footer.firstChild ? footer.firstChild.className : '',
          activeTab, resourceCount: resources.size, selectedResourceId,
          selectedIds: Array.from(selectedIds), multiSelected: selectedIds.size > 1
        };
      }

      // ---------- events (registered once per inspector) ----------
      let pointerAdditive = false;
      function findRow(target) {
        return target && target.closest ? target.closest(rowSelector) : null;
      }
      function onMouseDown(e) {
        const row = findRow(e.target);
        pointerAdditive = !!(multiSelect && row && (e.ctrlKey || e.metaKey));
      }
      function onMouseOver(e) {
        if (!open || activeTab !== 'layers') return;
        const row = findRow(e.target);
        if (!row || !body.contains(row)) return;
        const id = row.getAttribute('data-row-id');
        if (hover.id === id) return;
        if (hover.timer) clearTimeout(hover.timer);
        hover.id = id;
        hidePopover();
        hover.timer = setTimeout(() => {
          hover.timer = 0;
          if (!open || activeTab !== 'layers' || !row.isConnected || hover.id !== id) return;
          const item = rowItem(row);
          if (item) showHoverFor(row, item);
        }, hoverDelay);
      }
      function onMouseOut(e) {
        if (activeTab !== 'layers') return;
        const row = findRow(e.target);
        if (!row) return;
        if (e.relatedTarget && row.contains(e.relatedTarget)) return;
        if (hover.id === row.getAttribute('data-row-id')) cancelHover();
      }
      function onClick(e) {
        if (activeTab !== 'layers') return;
        const row = findRow(e.target);
        if (!row || !body.contains(row)) return;
        const item = rowItem(row);
        if (item) select(item.id, 'click', e.ctrlKey || e.metaKey);
        pointerAdditive = false;
      }
      function onDblClick(e) {
        if (activeTab !== 'layers') return;
        const row = findRow(e.target);
        if (!row || !body.contains(row)) return;
        const item = rowItem(row);
        if (!item) return;
        cancelHover();
        if (typeof options.onActivate === 'function') options.onActivate(item, row);
      }
      function onFocusIn(e) {
        if (activeTab !== 'layers' || pointerAdditive) return;
        const row = findRow(e.target);
        if (!row) return;
        const item = rowItem(row);
        if (item && selectedId !== item.id) select(item.id, 'focus');
      }
      function onKeyDown(e) {
        if (activeTab !== 'layers') return;
        const row = findRow(e.target);
        if (!row || e.target !== row) return;
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
        const list = rows();
        const index = list.indexOf(row);
        if (index < 0) return;
        let next = index;
        if (e.key === 'ArrowDown') next = Math.min(list.length - 1, index + 1);
        else if (e.key === 'ArrowUp') next = Math.max(0, index - 1);
        else if (e.key === 'Home') next = 0;
        else next = list.length - 1;
        e.preventDefault();
        e.stopPropagation();
        if (list[next]) list[next].focus();
      }
      function onScroll() {
        if (hover.id || hover.timer) cancelHover();
        scheduleVisible();
      }
      function onWindowResize() {
        updateCompact();
        if (hover.id || hover.timer) cancelHover();
        scheduleVisible();
      }
      function onDocKeyDown(e) {
        if (!open || e.key !== 'Escape') return;
        if (popover && popover.classList.contains('show')) {
          e.preventDefault(); e.stopPropagation();
          cancelHover();
          return;
        }
        if (selectedId || selectedResourceId) {
          e.preventDefault(); e.stopPropagation();
          clearSelection();
          selectedResourceId = '';
          applyResourceSelection();
          updateFooter();
          if (typeof options.onEscape === 'function') options.onEscape();
        }
      }
      if (body) {
        body.addEventListener('mousedown', onMouseDown);
        body.addEventListener('mouseover', onMouseOver);
        body.addEventListener('mouseout', onMouseOut);
        body.addEventListener('click', onClick);
        body.addEventListener('dblclick', onDblClick);
        body.addEventListener('focusin', onFocusIn);
        body.addEventListener('keydown', onKeyDown);
        body.addEventListener('scroll', onScroll, { passive: true });
      }
      document.addEventListener('keydown', onDocKeyDown, true);
      window.addEventListener('resize', onWindowResize);
      if (typeof ResizeObserver === 'function' && panel) {
        ro = new ResizeObserver(() => { updateCompact(); scheduleVisible(); });
        ro.observe(panel);
      }

      updateFooter();

      const api = {
        setOpen, setItems, setLabels, select, clearSelection, setTab, selectResource,
        getSelectedItems: selectedItems,
        refresh() { updateFooter(); applySelection(); scheduleVisible(); },
        beginFile() { reset(false); },
        reset() { reset(false); },
        invalidateResource,
        invalidateAll,
        stats,
        dispose() {
          reset(false);
          gen++;
          if (body) {
            body.removeEventListener('mousedown', onMouseDown);
            body.removeEventListener('mouseover', onMouseOver);
            body.removeEventListener('mouseout', onMouseOut);
            body.removeEventListener('click', onClick);
            body.removeEventListener('dblclick', onDblClick);
            body.removeEventListener('focusin', onFocusIn);
            body.removeEventListener('keydown', onKeyDown);
            body.removeEventListener('scroll', onScroll);
          }
          document.removeEventListener('keydown', onDocKeyDown, true);
          window.removeEventListener('resize', onWindowResize);
          if (ro) { ro.disconnect(); ro = null; }
          if (raf) { cancelAnimationFrame(raf); raf = 0; }
          if (popover && popover.parentNode) popover.parentNode.removeChild(popover);
          popover = null; popEls = null;
          if (tabsEl && tabsEl.parentNode) tabsEl.parentNode.removeChild(tabsEl);
          if (resView && resView.parentNode) resView.parentNode.removeChild(resView);
          tabsEl = null; tabButtons = null; resView = null; resGrid = null; resEmpty = null;
          if (panel) panel.classList.remove('mi-panel', 'mi-compact', 'mi-resources-mode');
          if (footer) footer.innerHTML = '';
        }
      };
      return api;
    },

    createOverlay(opts) {
      opts = opts || {};
      const box = el('div', 'mi-canvas-box');
      const label = el('span', 'mi-canvas-box-label');
      box.appendChild(label);
      box.style.display = 'none';
      (opts.container || document.body).appendChild(box);
      let item = null;
      let visible = true;
      let raf = 0;
      let last = null;
      function update() {
        if (!item || !visible || typeof opts.getBounds !== 'function') {
          box.style.display = 'none';
          last = null;
          return;
        }
        const r = opts.getBounds(item);
        if (!r || !(r.width > 0) || !(r.height > 0)) {
          box.style.display = 'none';
          last = null;
          return;
        }
        const left = Math.round(r.left), top = Math.round(r.top);
        const width = Math.round(r.width), height = Math.round(r.height);
        box.style.display = 'block';
        box.style.left = left + 'px';
        box.style.top = top + 'px';
        box.style.width = width + 'px';
        box.style.height = height + 'px';
        label.textContent = r.label || item.name || item.key || '';
        last = { left, top, width, height };
      }
      function loop() {
        update();
        if (item && visible) raf = requestAnimationFrame(loop);
        else raf = 0;
      }
      function stop() { if (raf) { cancelAnimationFrame(raf); raf = 0; } }
      function setItem(next) {
        item = next || null;
        stop();
        update();
        if (item && visible) raf = requestAnimationFrame(loop);
      }
      return {
        setItem,
        refresh: update,
        setVisible(v) { visible = !!v; if (!visible) stop(); update(); if (visible && item) raf = requestAnimationFrame(loop); },
        stats() { return { visible: box.style.display !== 'none', itemId: item ? item.id : '', rect: last }; },
        dispose() { stop(); item = null; if (box.parentNode) box.parentNode.removeChild(box); }
      };
    }
  };
})();
