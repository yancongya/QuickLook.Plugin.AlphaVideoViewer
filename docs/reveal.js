// Both previews share the viewport. No canvas is kept alive between impacts.
const layer=document.querySelector('.hero-light')
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let effect
export function illuminate(bright,box){
  document.body.classList.toggle('daylight',bright)
  if(!box&&!bright)effect?.abort()
  if(!box||motion.matches)return
  effect?.abort()
  effect=new AbortController()
  const x=box.left+box.width/2,y=box.top+box.height/2
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y))
  if(motion.matches||y<0||y>innerHeight)return
  const signal=effect.signal
  const clip=r=>'circle('+r+'px at '+x+'px '+y+'px)'
  const reveal=bright&&layer.animate([{clipPath:clip(0)},{clipPath:clip(radius)}],
    {duration:1390,easing:'cubic-bezier(.19,.65,.28,1)'})
  const canvas=document.createElement('canvas')
  canvas.className='impact-field'
  canvas.setAttribute('aria-hidden','true')
  const scale=Math.min(1,1500/innerWidth,1100/innerHeight)
  canvas.width=innerWidth*scale
  canvas.height=innerHeight*scale
  document.body.append(canvas)
  const ctx=canvas.getContext('2d')
  ctx.scale(scale,scale)
  ctx.translate(x,y)
  const tau=2*Math.PI
  const sparks=Array.from({length:270},(_,i)=>({
    a:i*2.399963,speed:.18+.82*Math.random(),delay:Math.random()*.18,
    size:Math.random()*2+.65,spin:(Math.random()-.5)*.65
  }))
  function ring(r,width,color,start=0,end=tau){
    ctx.beginPath()
    ctx.arc(0,0,r,start,end)
    ctx.lineWidth=width
    ctx.strokeStyle=color
    ctx.stroke()
  }
  const start=performance.now()
  let frame
  signal.addEventListener('abort',()=>{
    cancelAnimationFrame(frame)
    if(reveal)reveal.cancel()
    canvas.remove()
  },{once:true})
  function paint(now){
    const t=(now-start)/1850
    if(t>=1||motion.matches){canvas.remove();return}
    ctx.clearRect(-x,-y,innerWidth,innerHeight)
    const fade=Math.min(1,(1-t)*2)
    const expand=u=>1-Math.pow(1-Math.min(1,Math.max(0,u)),3)
    const front=radius*expand(t*1.28)
    // A short horizontal flare, followed by refracted edges and two slower echoes.
    ctx.save()
    ctx.scale(1,.16)
    const w=220+front*.65
    const core=ctx.createRadialGradient(0,0,0,0,0,w)
    core.addColorStop(0,'#ffffff')
    core.addColorStop(.22,'#d5faffcc')
    core.addColorStop(1,'#ae90ff00')
    ctx.fillStyle=core
    ctx.globalAlpha=Math.max(0,1-3*t)
    ctx.fillRect(-w,-w,2*w,2*w)
    ctx.restore()
    for(let j=0;j<3;j++){
      const u=t-j*.076
      if(u<=0)continue
      const r=radius*expand(u*(1.28-j*.22))
      ctx.globalAlpha=fade*(1-j*.24)
      ring(r,16,'#ac9af52b')
      ring(r- Math.min(4,r),1.4,'#815de68a')
      ring(r+4,2,'#93ffff')
      ring(r,3,'#fffffff0')
      ctx.setLineDash([2,6+j*3])
      ring(r*.94,6,'#ffffffb0')
      ctx.setLineDash([])
      for(let k=0;k<9;k++){
        const a=k*tau/9+(j%2?-t:t)*.6
        ring(r*.88,1.6,'#6139cf77',a,a+.32)
      }
    }
    for(const s of sparks){
      const u=t-s.delay
      if(u<0)continue
      const a=s.a+s.spin*u, d=radius*s.speed*expand(u)
      const px=Math.cos(a)*d,py=Math.sin(a)*d
      ctx.globalAlpha=fade
      ctx.strokeStyle=s.size>2?'#fff':'#7754e688'
      ctx.lineWidth=s.size*.66
      ctx.beginPath()
      ctx.moveTo(px,py)
      const trail=(1-u)**4*44*s.speed
      ctx.lineTo(px-Math.cos(a)*trail,py-Math.sin(a)*trail)
      ctx.stroke()
      ctx.fillStyle='#fff'
      ctx.fillRect(px,py,s.size,s.size)
    }
    frame=requestAnimationFrame(paint)
  }
  frame=requestAnimationFrame(paint)
}
