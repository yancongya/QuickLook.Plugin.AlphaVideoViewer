// Section entrances and exits share the existing motion preference and pause control.
const revealGroups = [
  ['#top .main-content', '#top .original-hero'],
  ['#why .why-copy', '#why .pain-list', '#why .pain-turn'],
  ...[...document.querySelectorAll('#features .chapter')].map((_, index) => [
    `#features .chapter:nth-child(${index + 1}) .detail`,
    `#features .chapter:nth-child(${index + 1}) .scene`
  ]),
  ['#demo .demo-copy', '#demo .compositing-lab'],
  ['#modes .mode-head', '#modes .mode-grid'],
  ['#docs .docs-copy', '#docs .docs-panel'],
  ['#dev .story-heading', '#dev .developer-workspace'],
  ['#download h2', '#download p', '#download .download-buttons', '#download .download-note'],
  ['.page-footer .wrap:first-child', '.page-footer .footer-fine']
];
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const element = entry.target;
      if (entry.isIntersecting) element.dataset.reveal = 'visible';
      else if (!element.contains(document.activeElement)) element.dataset.reveal = 'hidden';
    }
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0.04 });
  for (const group of revealGroups) group.forEach((selector, index) => {
    const element = document.querySelector(selector);
    if (!element) return;
    element.dataset.reveal = 'hidden';
    element.dataset.revealSide = index % 2 ? 'right' : 'left';
    element.style.setProperty('--reveal-delay', `${index * 85}ms`);
    revealObserver.observe(element);
  });
  document.documentElement.classList.add('has-reveals');
  document.addEventListener('focusin', event => {
    event.target.closest('[data-reveal]')?.setAttribute('data-reveal', 'visible');
  });
}
const helpToggle = document.getElementById('help-toggle');
const helpPanel = document.getElementById('help-panel');
helpToggle.addEventListener('click', () => {
  helpPanel.hidden = !helpPanel.hidden;
  helpToggle.setAttribute('aria-expanded', String(!helpPanel.hidden));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if(helpPanel.contains(document.activeElement))helpToggle.focus();
    if(document.querySelector('.desktop-nav.open')?.contains(document.activeElement))document.getElementById('menu').focus();
    helpPanel.hidden = true;
    helpToggle.setAttribute('aria-expanded', 'false');
    document.querySelector('.desktop-nav').classList.remove('open');
    document.getElementById('menu').setAttribute('aria-expanded', 'false');
  }
});
const menu = document.getElementById('menu');
menu.addEventListener('click', () => {
  const expanded = document.querySelector('.desktop-nav').classList.toggle('open');
  menu.setAttribute('aria-expanded', String(expanded));
});
document.querySelectorAll('.desktop-nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('.desktop-nav').classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
}));

const language = document.getElementById('language');
let english = false;
document.querySelectorAll('[data-en]').forEach(element => { element.dataset.zh = element.innerHTML; });
language.addEventListener('click', () => {
  english = !english;
  document.documentElement.lang = english ? 'en' : 'zh-CN';
  document.querySelectorAll('[data-en]').forEach(element => { element.innerHTML = english ? element.dataset.en : element.dataset.zh; });
  language.textContent = english ? 'EN' : 'CN';
  language.setAttribute('aria-label', english ? '切换到中文' : 'Switch to English');

  menu.setAttribute('aria-label',english?'Toggle navigation':'展开导航');
  helpToggle.setAttribute('aria-label',english?'Frequently asked questions':'常见问题');
  updateNavigation();
});

function syncFlow(){
 document.querySelectorAll('.workflow-graphic,.story-motion').forEach(graphic=>{
  graphic.setAttribute('data-paused',String(document.hidden||graphic.dataset.visible!=='true'));
 });
}
document.addEventListener('visibilitychange',syncFlow);
const storyObserver=new IntersectionObserver(entries=>{
 entries.forEach(entry=>{entry.target.dataset.visible=String(entry.isIntersecting)});
 syncFlow();
},{threshold:.15});
document.querySelectorAll('.workflow-graphic,.story-motion').forEach(graphic=>storyObserver.observe(graphic));

const sectionLinks=[...document.querySelectorAll('.desktop-nav a[href^="#"]')];
const sectionGroups=[['top','top'],['features','features'],['why','why'],['demo','demo'],['modes','demo'],['docs','docs'],['about','about'],['faq','about'],['download','download'],['dev','dev']];
function activateNavigation(id){
 sectionLinks.forEach(link=>{
  const active=link.hash==='#'+id;link.classList.toggle('active',active);
  if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
 });
}
function updateNavigation(){
 const line=document.querySelector('.site-header').getBoundingClientRect().height+72;
 let active='top';
 for(const [id,group] of sectionGroups){const section=document.getElementById(id);if(section&&section.getBoundingClientRect().top<=line)active=group;}
 activateNavigation(active);
}
let navigationFrame=0;
addEventListener('scroll',()=>{if(!navigationFrame)navigationFrame=requestAnimationFrame(()=>{navigationFrame=0;updateNavigation();});},{passive:true});
addEventListener('resize',updateNavigation);
sectionLinks.forEach(link=>link.addEventListener('click',()=>activateNavigation(link.hash.slice(1))));
updateNavigation();

const docTabs=[...document.querySelectorAll('.docs-tabs [role="tab"]')];
function openDocTab(tab){
 docTabs.forEach(button=>{
  const selected=button===tab;button.setAttribute('aria-selected',String(selected));button.tabIndex=selected?0:-1;
  document.getElementById(button.getAttribute('aria-controls')).hidden=!selected;
 });
}
docTabs.forEach((tab,index)=>{
 tab.addEventListener('click',()=>openDocTab(tab));
 tab.addEventListener('keydown',event=>{
  let next=index;
  if(event.key==='ArrowRight')next=(index+1)%docTabs.length;
  else if(event.key==='ArrowLeft')next=(index+docTabs.length-1)%docTabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=docTabs.length-1;
  else return;
  event.preventDefault();openDocTab(docTabs[next]);docTabs[next].focus();
 });
});
