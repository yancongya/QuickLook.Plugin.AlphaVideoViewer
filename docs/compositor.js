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
const gl = surface.getContext('webgl',{premultipliedAlpha:true,antialias:false})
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
export function draw(canvas,video,clip,mode='mix',amount=1){
  const {rgb,mask}=clip
  const {videoWidth:w,videoHeight:h}=video
  const [,,sourceWidth,sourceHeight]=mode==='raw'?[0,0,w,h]:rgb
  const scale=canvas.isConnected ? Math.min(1, 1.35*canvas.clientWidth/sourceWidth,1.35*canvas.clientHeight/sourceHeight) : 1
  const width=Math.max(1,Math.round(sourceWidth*scale)),height=Math.max(1,Math.round(sourceHeight*scale))
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
  const ctx=canvas.getContext('2d')
  ctx.clearRect(0,0,width,height)
  const paint=rect=>ctx.drawImage(video,...rect,0,0,width,height)
  if(mode==='raw')return paint([0,0,w,h])
  if(mode==='mask')return paint(mask)
  if(!amount)return paint(rgb)
  if(!gl || gl.isContextLost()){
    paint(mask)
    const alpha=ctx.getImageData(0,0,width,height).data
    paint(rgb)
    const pixels=ctx.getImageData(0,0,width,height)
    // ImageData uses straight color, including for transparent PNG export.
    const data=pixels.data
    for(let i=0;i<alpha.length;i+=4){
      const a=Math.round(255+(alpha[i]-255)*amount)
      const gain=a?255/a:0
      data[i]*=gain
      data[i+1]*=gain
      data[i+2]*=gain
      data[i+3]=a
    }
    ctx.putImageData(pixels,0,0)
    return
  }
  if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
  gl.viewport(0,0,width,height)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video)
  for(const [key,[x,y,r,b]] of [['colorRect',rgb],['maskRect',mask]]){
    gl.uniform4f(uniforms[key],x/w,y/h,r/w,b/h)
  }
  gl.uniform1f(uniforms.amount,amount)
  gl.drawArrays(gl.TRIANGLES,0,3)
  ctx.drawImage(surface,0,0)
}
