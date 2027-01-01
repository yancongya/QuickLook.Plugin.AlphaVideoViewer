// Preload bundled sample MP4s into Blob URLs in the background so switching clips
// and seeking start instantly, while sharing the cache with same-origin hero frames.
let itemCache
try {
  const top = window.top
  if (top.location.origin === window.location.origin) {
    itemCache = top.__alphaVideoClipCache || (top.__alphaVideoClipCache = new Map())
  } else { itemCache = new Map() }
} catch { itemCache = new Map() }
const directClipUrl = file => './assets/clips/' + encodeURIComponent(file) + '.mp4'
export function clipBlobUrl(file) {
  if (!itemCache.has(file)) {
    const entry = { done: false, url: null }
    entry.promise = fetch('./assets/clips/' + file + '.mp4')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.blob() })
      .then(blob => { entry.url = URL.createObjectURL(blob); entry.done = true; return entry.url })
      .catch(() => { entry.url = directClipUrl(file); entry.done = true; return entry.url })
    itemCache.set(file, entry)
  }
  return itemCache.get(file).promise
}
// Returns the preloaded Blob URL synchronously when ready, otherwise null.
export function readyClipUrl(file) {
  const entry = itemCache.get(file)
  return entry && entry.done && entry.url.startsWith('blob:') ? entry.url : null
}
export { directClipUrl }

// Mobile WebKit / WKWebView decodes progressive MP4 URLs far more reliably than blob: URLs.
export const nativeVideoFirst = (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) ||
  /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '')
export function playbackUrl(file) {
  return nativeVideoFirst ? directClipUrl(file) : (readyClipUrl(file) || directClipUrl(file))
}

const posterEntries = new Map()
function drawPosterTo(canvas, img) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  const scale = Math.min(canvas.width / img.width, canvas.height / img.height)
  const w = img.width * scale, h = img.height * scale
  ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
}
// Show a lightweight poster frame immediately while the MP4 Blob finishes preloading.
export function paintPoster(canvas, file) {
  if (!canvas || canvas.dataset.videoReady === '1') return
  canvas.dataset.posterFor = file
  let entry = posterEntries.get(file)
  if (!entry) {
    entry = { ready: false, img: new Image(), targets: new Set() }
    entry.img.onload = () => {
      entry.ready = true
      for (const target of entry.targets) {
        if (target.dataset.videoReady !== '1' && target.dataset.posterFor === file) drawPosterTo(target, entry.img)
      }
    }
    entry.img.src = './assets/clips/' + file + '-poster.webp'
    posterEntries.set(file, entry)
  }
  if (entry.ready) drawPosterTo(canvas, entry.img)
  else entry.targets.add(canvas)
}
