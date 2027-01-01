import {illuminate} from './reveal.js?v=edges1'
import {clips,draw,drawStats} from './compositor.js?v=mobile3'
import {clipBlobUrl,directClipUrl,playbackUrl,paintPoster,nativeVideoFirst} from './video-preload.js?v=mobile3'
// After initial load, download sample MP4s one by one in priority order so
// preloading never competes with first paint or interactive assets.
function warmClipsIdle(){
  const order=[3,0,1,2]
  let chain=Promise.resolve()
  for(const i of order)chain=chain.then(()=>clipBlobUrl(clips[i].file))
}
// Never background-fetch full MP4 blobs on phones: they starve the visible <video> stream.
if(!nativeVideoFirst){
  if(document.readyState==='complete')setTimeout(warmClipsIdle,300)
  else addEventListener('load',()=>setTimeout(warmClipsIdle,300),{once:true})
}
const $ = s => document.querySelector(s)
const en = () => document.documentElement.lang === 'en'
const tr = (zh, english) => en() ? english : zh
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
const clamp = x => Math.max(0, Math.min(1, x))
const ease = x => clamp(x)**2 * (3 - 2 * clamp(x))
function player(selector,index,render){
  const root=$(selector), video=document.createElement('video'), play=root.querySelector('.play')
  const palette=root.querySelector('.palette'), board=root.querySelector('.board')
  video.loop=video.muted=video.defaultMuted=video.playsInline=true
  for(const a of ['playsinline','webkit-playsinline','muted'])video.setAttribute(a,'')
  video.preload='metadata'
  try{video.disableRemotePlayback=true}catch{}
  // Keep the media element composited in the document; opacity:0.01 avoids WebKit zero-opacity layer culling.
  video.style.cssText='position:fixed;right:0;bottom:0;width:2px;height:2px;opacity:0.01;pointer-events:none'
  video.setAttribute('aria-hidden','true')
  document.body.appendChild(video)
  let visible=false,paused=reduce.matches,clip=clips[index],last=-1,raf,previousTime=-100
  for(const color of ['', '#fff','#08080a']){
    const b=document.createElement('button')
    b.className='swatch'+(color?'':' board')
    b.title=color||'棋盘格 / Grid'
    b.setAttribute('aria-pressed',!color)
    if(color)b.style.background=color
    b.onclick=()=>background(b,color)
    palette.append(b)
  }
  palette.insertAdjacentHTML('beforeend','<label class="pick"><input type="color" aria-label="自定义 / Color" value="#7769ae"></label>')
  palette.querySelector('input').oninput=e=>background(null,e.target.value)
  function background(active,color){
    if(root===story)story.classList.add("custom-backdrop")
    board.style.background=color
    palette.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b===active))
  }
  function showPoster(){for(const c of root.querySelectorAll('canvas')){c.dataset.videoReady='';paintPoster(c,clip.file)}}
  showPoster()
  let drawError='',lastDrawOk=false,blankWhilePlaying=0,nativeMode=false
  function mountNativeVideo(){
    if(nativeMode)return
    nativeMode=true
    const host=root.querySelector('.raw')||(root.querySelector('canvas')&&root.querySelector('canvas').parentElement)||board
    host.style.position=host.style.position||'relative'
    for(const c of host.querySelectorAll('canvas'))c.style.opacity='0'
    root.querySelectorAll('.raw i').forEach(i=>{i.style.zIndex='6'})
    video.classList.add('native-video-fallback')
    video.style.cssText='position:absolute;inset:0;width:100%;height:100%;opacity:1;z-index:4;background:transparent;object-fit:contain;pointer-events:auto'
    host.appendChild(video)
    root.classList.add('native-mode')
    play.dataset.native='1'
  }
  function redraw(){
    if(video.readyState>=2 && !video.seeking){
      try{
        const ok=render(root,video,clip)!==false
        if(ok){
          lastDrawOk=true;blankWhilePlaying=0
          for(const c of root.querySelectorAll('canvas'))if(c.width>1&&c.height>1)c.dataset.videoReady='1'
          drawError=''
        }else{
          lastDrawOk=false
          for(const c of root.querySelectorAll('canvas'))if(c.dataset.videoReady!=='1')paintPoster(c,clip.file)
          // Video clock advances but decoder delivers blank frames to canvas (common on X5/UC kernels):
          // switch to a real visible <video> element so playback is still visible natively.
          if(!nativeMode && !video.paused && video.currentTime>0.4){
            blankWhilePlaying++
            if(blankWhilePlaying>=6)mountNativeVideo()
          }
        }
      }catch(e){drawError=String(e&&e.message||e)}
    }
  }
  function stopTick(){
    if(video.cancelVideoFrameCallback)video.cancelVideoFrameCallback(raf)
    else cancelAnimationFrame(raf)
  }
  function tick(time=performance.now()){
    if(!visible||document.hidden||video.paused)return
    if(time-previousTime>=32 && last!==video.currentTime){
      redraw()
      previousTime=time
      last=video.currentTime
    }
    raf=video.requestVideoFrameCallback?.(tick)??requestAnimationFrame(tick)
  }
  function syncPlayUi(){
    const pausedNow=paused||video.paused||nativeMode&&video.paused
    play.textContent=pausedNow?'▶':'Ⅱ'
    play.title=pausedNow?tr('播放','Play'):tr('暂停','Pause')
  }
  function tryPlay(){
    if(visible)video.preload='auto'
    const p=video.play()
    if(p&&p.catch)p.catch(err=>{
      if(err&&err.name==='AbortError')return
      if(err&&err.name==='NotAllowedError'){paused=true;syncPlayUi()}
    })
  }
  function sync(){
    stopTick()
    syncPlayUi()
    if(!visible||document.hidden){video.preload='metadata';video.pause();syncPlayUi();return}
    if(!video.src)load()
    if(paused)video.pause()
    else if(!video.paused)tick()
    else tryPlay()
    syncPlayUi()
    redraw()
  }
  let retriedDirect=false,loadTimer=0
  function load(forceDirect=false){
    clearTimeout(loadTimer)
    const file=clip.file
    video.src=forceDirect?directClipUrl(file)+'?direct=1':playbackUrl(file)
    video.dataset.clipFile=file
    last=-1
    video.preload=visible?'auto':'metadata'
    video.load()
    if(visible && !paused && !document.hidden)tryPlay()
    else redraw()
    if(visible)loadTimer=setTimeout(()=>{
      if(visible && video.readyState<2 && !retriedDirect){retriedDirect=true;load(true)}
    },6000)
  }
  video.onloadedmetadata=()=>{if(paused)video.currentTime=clip===clips[2]?3:Math.min(1,video.duration*.4)}
  video.onloadeddata=video.oncanplay=video.onseeked=()=>{redraw();syncPlayUi()}
  video.onplaying=()=>{syncPlayUi();stopTick();tick()}
  video.onplay=syncPlayUi
  video.onpause=()=>{syncPlayUi();if(!paused)play.textContent='▶'}
  video.onerror=()=>{if(!retriedDirect){retriedDirect=true;load(true)}else{paused=true;play.textContent=tr('重试','Retry');play.title=video.error?('Media error '+video.error.code):''}}
  play.onclick=()=>{if(video.error||video.paused||paused){paused=false;if(video.error)load();sync()}else{paused=true;sync()}}
  new IntersectionObserver(([entry])=>{const active=entry.intersectionRatio>=.24;if(visible!==active){visible=active;sync()}},{threshold:.24}).observe(root.querySelector('canvas'))
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',()=>{paused=reduce.matches;sync()})
  return {video,redraw,play,pause(){paused=true;sync()},change(i){clip=clips[i];retriedDirect=false;showPoster();load();sync()}}
}
const hero=$('.original-hero')
let heroVisible=false,keyHeld=false
function sendHero(type,props){
  hero.contentWindow?.postMessage({type,...props},location.origin)
}
function syncHero(){
  sendHero('language',{english:en()})
  sendHero('motion',{paused:document.hidden||!heroVisible})
}
hero.addEventListener('load',syncHero)
$('#language').addEventListener('click',syncHero)
document.addEventListener('visibilitychange',syncHero)
new IntersectionObserver(([entry])=>{
  heroVisible=entry.intersectionRatio>=.2
  syncHero()
},{threshold:.2}).observe(hero)
addEventListener('keydown',e=>{
  if(!heroVisible||e.code!=='Space'||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('input,button,textarea,a,select,[contenteditable]'))return
  e.preventDefault()
  if(!e.repeat&&!keyHeld){keyHeld=true;sendHero('hero-key',{phase:'down'})}
})
addEventListener('keyup',e=>{
  if(e.code==='Space'&&keyHeld){e.preventDefault();keyHeld=false;sendHero('hero-key',{phase:'up'})}
})
addEventListener('blur',()=>{if(keyHeld)sendHero('hero-key',{phase:'cancel'});keyHeld=false})

const story=$('#why'), layers=story.querySelectorAll('figure')
const captions=[
  ['双通道 MP4 如何还原透明画面？','How does a packed MP4 show transparency?','同一帧里，右侧 RGB 记录颜色，左侧 Alpha 记录透明度。向下滚动，看看它们如何合成。','Each frame packs RGB color on the right and an alpha mask on the left. Scroll to combine them.'],
  ['遮罩的明暗决定透明度','Mask brightness controls opacity','黑色区域完全透明，白色区域完全保留，灰色区域让背景部分透出。','Black reveals the background, white keeps the image, and gray blends the two.'],
  ['把颜色和遮罩逐像素对齐','Match each pixel to its mask','播放器取出同一位置的颜色和透明度，再将画面叠到背景上。','The player pairs each color pixel with its opacity and blends it over the background.'],
  ['透明动效，逐帧还原','Transparency, frame by frame','换个底色，看看半透明的光晕如何与背景融合。','Switch backgrounds to see how the translucent glow blends in.']
]
let amount=0,theme='auto'
const themeButton=$('#theme')
function applyTheme(impact=false){
  const merged=story.classList.contains('illuminated')
  const bright=theme==='auto'?merged:theme==='light'
  const label=theme==='auto'?tr('自动','Auto'):bright?tr('浅色','Light'):tr('深色','Dark')
  themeButton.textContent=theme==='auto'?'◐':bright?'☀':'☾'
  themeButton.title=tr('主题 · ','Theme · ')+label+tr('，点击切换',' · Click to switch')
  themeButton.setAttribute('aria-label',themeButton.title)
  illuminate(bright,impact?story.querySelector('.layers').getBoundingClientRect():null)
  sendHero('theme',{bright})
}
themeButton.onclick=()=>{
  theme=theme==='auto'?'light'
    :theme==='dark'?'auto':'dark'
  applyTheme()
}
hero.addEventListener('load',()=>applyTheme())
$('#language').addEventListener('click',()=>applyTheme())
applyTheme()
const merge=player('#why',3,(r,v,c)=>{
  const okMask=amount<1?draw(layers[0].firstElementChild,v,c,'mask'):true
  const okMain=draw(layers[1].firstElementChild,v,c,'mix',amount)
  return okMask&&okMain
})
function scrollScene(){
  const rect=story.getBoundingClientRect()
  if(rect.top>innerHeight&&!story.classList.contains('illuminated'))return
  const p=reduce.matches?(rect.top<innerHeight*.55?1:0):clamp((parseFloat(getComputedStyle($(".pin")).top)-rect.top)/(rect.height-$('.pin').offsetHeight))
  const split=ease((p-.08)/.24),join=ease((p-.38)/.4)
  const gap=(50+split*23)*(1-join)
  const previousAmount=amount
  amount=ease((p-.52)/.26)
  for(let i=0;i<2;i++){
    const side=i?1:-1, f=layers[i]
    f.style.transform=`translateX(${side*gap}%) rotateY(${-side*split*(1-join)*14}deg)`
    f.lastElementChild.style.opacity=split*(1-ease((p-.4)/.14))
  }
  layers[0].style.opacity=1-amount
  $('#why .layers').style.transform='scale('+(1+.13*amount)+')'
  const lit=p>=.78 || (p>.72 && story.classList.contains('illuminated'))
  if(lit!==story.classList.contains('illuminated')){
    story.classList.toggle('illuminated',lit)
    story.classList.remove('custom-backdrop')
    story.querySelectorAll('.palette button').forEach(b=>b.setAttribute('aria-pressed',false))
    applyTheme(lit)
  }
  $('#why .board').style.opacity=amount
  $('#why .palette').hidden=amount<.99
  $('#why .track i').style.transform='scaleX('+p+')'
  const text=captions[p<.16?0:p<.42?1:p<.78?2:3],i=en()?1:0
  if($('#why h2').textContent!==text[i]){
    $('#why h2').textContent=text[i]
    $('#why p').textContent=text[i+2]
  }
  if(merge.video.paused && previousAmount!==amount)merge.redraw()
}
let pending=false
addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;scrollScene()})}},{passive:true})
reduce.addEventListener('change',scrollScene)
scrollScene()

let selected=0
const brands=[...document.querySelectorAll('.brands button')]
const projects=[
  {repo:'bytedance/AlphaPlayer'},
  {repo:'Tencent/vap'},
  {repo:'yylive/YYEVA',site:'https://yyeva.yy.com/'}
]
function describe(){
  const {repo,site}=projects[selected]
  const info=$('.layout-info'),repository=$('.repository'),homepage=$('.project-site')
  repository.href='https://github.com/'+repo
  repository.textContent=tr('源码仓库 ↗','GitHub ↗')
  repository.title=repo
  homepage.hidden=!site
  homepage.textContent=site?tr('项目官网 ↗','Project site ↗'):''
  if(site)homepage.href=site
  else homepage.removeAttribute('href')
  info.href=site||repository.href
  info.textContent=clips[selected].label[en()?1:0]+' ↗'
  info.title=site?tr('查看项目官网','Visit project site'):repo
  const [a,b]=document.querySelectorAll('.compare figcaption')
  a.textContent=tr('原片','Source')+' · '+['1440 × 1280','752 × 880','1808 × 1008'][selected]
  b.textContent=tr('合成','Result')+' · '+clips[selected].rgb.slice(2).join(' × ')
}
function outline(){
  const raw=$('.raw'),v=formats.video
  if(!v.videoWidth)return
  const k=Math.min(raw.clientWidth/v.videoWidth,raw.clientHeight/v.videoHeight)
  raw.querySelectorAll('i').forEach((el,i)=>{
    const [x,y,w,h]=i?clips[selected].mask:clips[selected].rgb
    Object.assign(el.style,{left:(raw.clientWidth-v.videoWidth*k)/2+x*k+'px',top:(raw.clientHeight-v.videoHeight*k)/2+y*k+'px',width:w*k+'px',height:h*k+'px'})
  })
}
const formats=player('#features',0,(r,v,c)=>{
  const okRaw=draw($('.raw canvas'),v,c,'raw')
  const okMix=draw($('.compare .board canvas'),v,c)
  return okRaw&&okMix
})
formats.video.addEventListener('loadedmetadata',outline)
new ResizeObserver(outline).observe($('.raw'))
brands.forEach((b,i)=>b.onclick=()=>{
  if(i===selected)return
  selected=i
  brands.forEach(el=>el.setAttribute('aria-pressed',el===b))
  describe();formats.change(i)
})
describe()

let mode='mix'
const timeline=$('.timeline')
const lab=player('#demo',1,(r,v,c)=>{
  const ok=draw(r.querySelector('canvas'),v,c,mode)
  timeline.value=Math.min(79,Math.floor(v.currentTime*25))
  $('.work figure output').textContent=String(+timeline.value+1).padStart(2,'0')+' / 80'
  return ok
})
const modes=document.querySelectorAll('.modes button')
modes.forEach((b,i)=>b.onclick=()=>{
  mode=['mix','mask','raw'][i]
  modes.forEach(el=>el.setAttribute('aria-pressed',el===b));lab.redraw()
})
function seek(frame){
  lab.pause()
  timeline.value=frame
  lab.video.currentTime=(+timeline.value+.5)/25
}
timeline.oninput=()=>seek(timeline.value)
$('.prev').onclick=()=>seek(+timeline.value-1)
$('.next').onclick=()=>seek(+timeline.value+1)
$('.work select').onchange=e=>lab.video.playbackRate=+e.target.value
async function exportFrame(copy){
  const status=$('.work article output')
  if(lab.video.readyState<2||lab.video.seeking){status.textContent=tr('等待画面载入','Waiting for frame');return}
  lab.pause()
  const canvas=document.createElement('canvas')
  draw(canvas,lab.video,clips[1])
  const blob=new Promise(resolve=>canvas.toBlob(resolve))
  if(copy){
    try{
      await navigator.clipboard.write([new ClipboardItem({'image/png':blob})])
      status.textContent=tr('已复制','Copied')
    }catch{status.textContent=tr('复制不可用，请保存 PNG','Clipboard unavailable. Save PNG instead.')}
  }else{
    const link=document.createElement('a')
    link.href=URL.createObjectURL(await blob)
    link.download='vap-'+(+timeline.value+1)+'.png';link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
    status.textContent=''
  }
}
$('.save').onclick=()=>exportFrame(false)
$('.copy').onclick=()=>exportFrame(true)
$('#language').addEventListener('click',()=>{describe();scrollScene()})
addEventListener('resize',scrollScene)

// Optional live media diagnostics on a phone: append ?vdebug=1 to the page URL.
if(new URLSearchParams(location.search).get('vdebug')==='1'){
  const box=document.createElement('pre')
  box.style.cssText='position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;margin:0;padding:8px 10px;background:rgba(0,0,0,.86);color:#8f8;font:11px/1.45 monospace;border-radius:8px;white-space:pre-wrap;pointer-events:none;max-height:45vh;overflow:hidden'
  document.body.appendChild(box)
  const labelOf=v=>v.dataset.clipFile||v.currentSrc.split('/').pop().split('?')[0]||'video'
  setInterval(()=>{
    const rows=[...document.querySelectorAll('video')].map((v,i)=>{
      const err=v.error?' ERR'+v.error.code:''
      const native=v.classList.contains('native-video-fallback')?'NATIVE ':''
      return `#${i+1} ${native}[${labelOf(v)}] rs=${v.readyState}${v.paused?' paused':' PLAYING'} t=${v.currentTime.toFixed(2)} dur=${(v.duration||0).toFixed(2)} ${v.videoWidth}x${v.videoHeight}${err} src=${v.src.startsWith('blob:')?'blob':'mp4'}`
    })
    const hd=window.__alphaHeroDebug?'\nhero: '+window.__alphaHeroDebug:''
    const ds=drawStats()
    box.textContent='mode='+ds.mode+' okDraws='+ds.goodDraws+' skipBlank='+ds.skippedBlank+'\n'+rows.join('\n')+hd
  },800)
}
