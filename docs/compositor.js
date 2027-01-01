export const clips = [
  {file:'alphaplayer_heartbeats', rgb:[720,0,720,1280], mask:[0,0,720,1280],
    label:['左边是遮罩，右边是颜色。没有布局信息时，插件会抽帧检查两边是否对齐。','Mask on the left, color on the right. Without layout data the plugin checks several frames for alignment.']},
  {file:'vap_demo', rgb:[4,4,736,576], mask:[4,588,368,288],
    label:['腾讯 VAP 把遮罩缩小后放在左下角。插件从 vapc 读取位置，还原到画面大小。','VAP packs a smaller mask at bottom left. The plugin reads its position from vapc and scales it to fit.']},
  {file:'fh-264',rgb:[0,0,900,1000],mask:[900,0,450,500],
    label:['这份 YYEVA 把遮罩放在右上角。插件按文件里记录的区域取出颜色和遮罩。','This YYEVA export puts the mask at top right. The plugin reads both regions from the embedded layout.']},
  {file:'hourglass',rgb:[450,0,450,800],mask:[0,0,450,800]}
]

// One shared drawing surface. All regions for a scene are sampled from the same decoded frame.
const surface = document.createElement('canvas')
const uniforms = {}
const gl = surface.getContext('webgl',{premultipliedAlpha:true,antialias:false,preserveDrawingBuffer:true})
if(gl){
  const program = gl.createProgram()
  function compile(type,code){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
  }
  compile(gl.VERTEX_SHADER,`attribute vec2 p; varying vec2 uv;
    void main(){uv=vec2(p.x,-p.y)*.5+.5; gl_Position=vec4(p,0.,1.);}`)
  compile(gl.FRAGMENT_SHADER,`precision highp float;
    varying vec2 uv; uniform sampler2D source; uniform vec4 colorRect,maskRect; uniform float amount;
    void main(){
      vec3 rgb=texture2D(source,colorRect.xy+uv*colorRect.zw).rgb;
      float a=texture2D(source,maskRect.xy+uv*maskRect.zw).r;
      // The bundled samples already contain RGB premultiplied against black.
      // Keep the original color energy while the mask fades in.
      float opacity=mix(1.,a,amount);
      gl_FragColor=vec4(min(rgb,vec3(opacity)),opacity);
    }`)
  gl.linkProgram(program)
  gl.useProgram(program)
  for(const key of ['colorRect','maskRect','amount']) uniforms[key]=gl.getUniformLocation(program,key)
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW)
  const pos=gl.getAttribLocation(program,'p')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0)
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
  for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
}
// Pure 2D canvas pixel compositor: avoids mobile WebGL video-texture / readback quirks.
const force2D = (() => {
  try {
    const q = new URLSearchParams(location.search)
    if (q.get('force2d') === '1') return true
    if (q.get('force2d') === '0') return false
  } catch {}
  return matchMedia('(pointer: coarse)').matches || /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)
})();
let webglUsable = !!gl
if (gl) {
  try {
    // Verify that WebGL output can actually be read back via drawImage onto a 2D canvas
    // (some mobile GPUs return cleared buffers without preserveDrawingBuffer / sync).
    const probe = document.createElement('canvas')
    probe.width = 4; probe.height = 4
    const sw = surface.width, sh = surface.height
    surface.width = 4; surface.height = 4
    const tc = document.createElement('canvas'); tc.width = 4; tc.height = 4
    const tctx = tc.getContext('2d')
    tctx.fillStyle = '#ff8080'; tctx.fillRect(0, 0, 4, 4)
    tctx.fillStyle = '#80ff80'; tctx.fillRect(0, 0, 4, 4)
    gl.viewport(0, 0, 4, 4)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, tc)
    for (const key of ['colorRect', 'maskRect']) gl.uniform4f(uniforms[key], 0, 0, 1, 1)
    gl.uniform1f(uniforms.amount, 1)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    const pctx = probe.getContext('2d')
    pctx.drawImage(surface, 0, 0)
    const px = pctx.getImageData(1, 1, 1, 1).data
    if (px[3] === 0 || px[1] === 0) webglUsable = false
    surface.width = sw || 300; surface.height = sh || 150
  } catch { webglUsable = false }
}
const use2D = force2D || !webglUsable
const cap = Math.min(2.5, Math.max(1.35, window.devicePixelRatio || 1));

let offRgb, offMask, offRgbCtx, offMaskCtx, imgRgb, imgMask, imgOut
let skippedBlankDraws = 0, goodDraws = 0
function frameHasContent(data) {
  for (let i = 0; i < data.length; i += 20) {
    if (data[i] > 8 || data[i + 1] > 8 || data[i + 2] > 8) return true
  }
  return false
}
function draw2D(canvas, video, clip, mode, amount) {
  const {rgb, mask} = clip
  const w = video.videoWidth, h = video.videoHeight
  if (!w || !h || video.readyState < 2) return false
  const [,,sourceWidth,sourceHeight] = mode === 'raw' ? [0, 0, w, h] : rgb
  const scale = canvas.isConnected
    ? Math.min(1, cap * (canvas.clientWidth || sourceWidth) / sourceWidth, cap * (canvas.clientHeight || sourceHeight) / sourceHeight)
    : 1
  const width = Math.max(1, Math.round(sourceWidth * scale)), height = Math.max(1, Math.round(sourceHeight * scale))

  if (!offRgb) {
    offRgb = document.createElement('canvas'); offMask = document.createElement('canvas')
    offRgbCtx = offRgb.getContext('2d', {willReadFrequently: true})
    offMaskCtx = offMask.getContext('2d', {willReadFrequently: true})
  }
  if (offRgb.width !== width || offRgb.height !== height) {
    offRgb.width = offMask.width = width
    offRgb.height = offMask.height = height
    imgRgb = imgMask = imgOut = null
  }
  const ctx = canvas.getContext('2d', {willReadFrequently: mode === 'mix' && amount > 0})

  // Non-composited modes still go through offscreen buffer first so a blank decoder
  // frame never clears the poster that is currently on screen.
  if (mode === 'raw' || mode === 'mask' || !amount) {
    const [x, y, rw, rh] = mode === 'raw' ? [0, 0, w, h] : (mode === 'mask' ? mask : rgb)
    offRgbCtx.clearRect(0, 0, width, height)
    offRgbCtx.drawImage(video, x, y, rw, rh, 0, 0, width, height)
    if (!frameHasContent(offRgbCtx.getImageData(0, 0, width, height).data)) {
      skippedBlankDraws++
      return false
    }
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    ctx.drawImage(offRgb, 0, 0)
    goodDraws++
    return true
  }

  offMaskCtx.clearRect(0, 0, width, height)
  offMaskCtx.drawImage(video, mask[0], mask[1], mask[2], mask[3], 0, 0, width, height)
  offRgbCtx.clearRect(0, 0, width, height)
  offRgbCtx.drawImage(video, rgb[0], rgb[1], rgb[2], rgb[3], 0, 0, width, height)
  imgMask = offMaskCtx.getImageData(0, 0, width, height)
  imgRgb = offRgbCtx.getImageData(0, 0, width, height)
  if (!imgOut || imgOut.width !== width || imgOut.height !== height) imgOut = ctx.createImageData(width, height)
  const m = imgMask.data, c = imgRgb.data, out = imgOut.data
  let maxC = 0, alphaCount = 0
  for (let i = 0; i < out.length; i += 4) {
    const a = Math.round(255 + (m[i] - 255) * amount)
    const r = Math.min(c[i], a), g = Math.min(c[i + 1], a), b = Math.min(c[i + 2], a)
    if (a > 8) alphaCount++
    if (r > maxC) maxC = r
    if (g > maxC) maxC = g
    if (b > maxC) maxC = b
    if (a > 0 && a < 255) {
      const k = 255 / a
      out[i] = Math.min(255, (r * k) | 0)
      out[i + 1] = Math.min(255, (g * k) | 0)
      out[i + 2] = Math.min(255, (b * k) | 0)
    } else {
      out[i] = r; out[i + 1] = g; out[i + 2] = b
    }
    out[i + 3] = a
  }
  if (maxC <= 8 || alphaCount === 0) { skippedBlankDraws++; return false }
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
  ctx.putImageData(imgOut, 0, 0)
  goodDraws++
  return true
}

export function drawInfo() { return use2D ? '2d' : 'webgl' }
export function drawStats() { return { mode: drawInfo(), skippedBlank: skippedBlankDraws, goodDraws } }
if (typeof window !== 'undefined') window.__alphaDrawMode = drawInfo()

export function draw(canvas,video,clip,mode='mix',amount=1){
  const {rgb,mask}=clip
  const {videoWidth:w,videoHeight:h}=video
  if(!w||!h||video.readyState<2)return false
  if(use2D)return draw2D(canvas,video,clip,mode,amount)
  const [,,sourceWidth,sourceHeight]=mode==='raw'?[0,0,w,h]:rgb
  const scale=canvas.isConnected ? Math.min(1, cap*canvas.clientWidth/sourceWidth,cap*canvas.clientHeight/sourceHeight) : 1
  const width=Math.max(1,Math.round(sourceWidth*scale)),height=Math.max(1,Math.round(sourceHeight*scale))
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,width,height)
  const paint=rect=>ctx.drawImage(video,...rect,0,0,width,height)
  if(mode==='raw'){paint([0,0,w,h]);return true}
  if(mode==='mask'){paint(mask);return true}
  if(!amount){paint(rgb);return true}
  if(!gl || gl.isContextLost())return draw2D(canvas,video,clip,mode,amount)
  if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
  gl.viewport(0,0,width,height)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
  for(const [key,[x,y,r,b]] of [['colorRect',rgb],['maskRect',mask]]){
    gl.uniform4f(uniforms[key],x/w,y/h,r/w,b/h)
  }
  gl.uniform1f(uniforms.amount,amount)
  gl.drawArrays(gl.TRIANGLES,0,3)
  ctx.drawImage(surface,0,0)
  return true
}
