const projects = window.portfolioProjects || [];
// The employment/education periods are source-backed; project dates are not inferred.
const eras = [
  {id:'undergraduate', title:'University Years', period:'2018.03 — 2025.02', projects:['smartfarm','journey','battery']},
  {id:'automation', title:'Industrial Automation Company', period:'2020.10 — 2023.06 / CONTRACT 2024', projects:['viewer','embedded','water']},
  {id:'sl', title:'SL Corporation', period:'2025.07 — PRESENT', projects:['process','vision','g90','local-llm','plc-ai']}
];
const stops = eras.flatMap((era,zone)=>era.projects.map(id=>({...projects.find(p=>p.id===id),zone,era:era.id,eraTitle:era.title,period:era.period}))).map((p,index)=>({...p,index}));
const phases=['Body scan','Seats','Lamp modules','Windshield','Panoramic roof','Doors','Side glass & mirrors','Liftgate','Front wheels','Rear wheels','Assembly complete'];
// Each optional close-up inspection uses a chapter-local workbench.
for(const p of stops){
  const chapter=eras[p.zone].projects,order=chapter.indexOf(p.id);
  const size=p.id==='water' ? .725 : p.id==='plc-ai' ? .9 : 1.04;
  const baseY=p.id==='plc-ai'||p.id==='water' ? .012 : .676;
  Object.assign(p,{operation:phases[p.index],isExit:p.index===stops.length-1,order,x:5.75*(order-(chapter.length-1)/2),size,baseY});
}
window.factoryStops=stops;
const portfolio=document.querySelector('#portfolio');
const dialog=document.querySelector('#project-dialog');
const content=document.querySelector('#dialog-content');
const card=document.querySelector('#station-card');
const stage=document.querySelector('#scene-viewport');
const cellMap=document.querySelector('#cell-map');
const lineMap=document.querySelector('#line-map');
const bayMap=document.querySelector('#bay-map');
const mapHint=document.querySelector('#map-hint');
const buildStage=document.querySelector('#build-stage');
const back=document.querySelector('#factory-back');
const motion=document.querySelector('#motion-toggle');
const projectBack=document.querySelector('#project-back');
const projectNext=document.querySelector('#project-next');
const explore=document.querySelector('#station-open');
const number=i=>String(i+1).padStart(2,'0');
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let mode='road',active=0,zone=0,ready=false,returnFocus=null;
function openProject(id){
  const p=stops.find(p=>p.id===id);if(!p)return;
  returnFocus=document.activeElement;
  document.querySelector('#dialog-index').textContent=`PROJECT / ${String(p.index+1).padStart(2,'0')}`;
  const facts=[
    ['My role',p.role],
    ['Tools',p.stack.join(' · ')],
    ['Period',[p.projectPeriod,p.context].filter(Boolean).join(' · ')],
    ['Status',p.status],
    ['3D view',p.modelNote]
  ];
  content.innerHTML=`
    <p class="eyebrow">${escapeHTML(p.label)}</p>
    <h2 id="dialog-title">${escapeHTML(p.title)}</h2>
    <p class="dialog-summary">${escapeHTML(p.summary)}</p>
    <p class="project-description">${escapeHTML(p.details)}</p>
    <ol class="system-flow" aria-label="Project workflow">
      ${p.flow.map((label,i)=>`<li><small aria-hidden="true">${number(i)}</small>${escapeHTML(label)}</li>`).join('')}
    </ol>
    <dl>${facts.filter(([,value])=>value).map(([name,value])=>
      `<div><dt>${name}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl>
    ${p.links?.length?`<div class="project-links">${p.links.map(l=>
      `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} →</a>`).join('')}</div>`:''}`;
  if(mode==='road' && !stage.classList.contains('scene-unavailable')){
    const inspect=document.createElement('button');
    inspect.className='inspect-cell';
    inspect.textContent='Inspect in 3D →';
    inspect.addEventListener('click',()=>{
      returnFocus=null;
      dialog.close();
      visit(p.index);
    });
    content.querySelector('.project-description').after(inspect);
  }
  dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.dialog-close').focus();
  window.dispatchEvent(new Event('factory-overlay'));
}
dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{returnFocus?.focus({preventScroll:true});window.dispatchEvent(new Event('factory-resume'));});
document.querySelector('#project-list').innerHTML=eras.map(era=>`<section class="career-projects" aria-label="${escapeHTML(era.title)}"><header class="era-heading"><h3>${escapeHTML(era.title)}</h3><span>${escapeHTML(era.period)}</span></header>${stops.filter(p=>p.era===era.id).map(p=>`<article class="project-row"><button class="project-name" data-project="${p.id}"><span class="list-number">${String(p.index+1).padStart(2,'0')}</span><h3>${escapeHTML(p.title)}</h3><span class="list-category">${escapeHTML(p.projectPeriod||p.category)}</span></button><button class="locate-project" data-stop="${p.index}" aria-label="Inspect ${escapeHTML(p.title)}"><span>Inspect</span> →</button></article>`).join('')}</section>`).join('');
const text=(id,s)=>{document.getElementById(id).textContent=s;};
cellMap.style.setProperty('--chapters',eras.map(era=>era.projects.length+'fr').join(' '));
const zoneButtons=[...cellMap.querySelectorAll('button[data-zone]')];
const sequence=document.querySelector('#sequence');
sequence.innerHTML=stops.map(p=>`<button data-stop="${p.index}" data-zone="${p.zone}" aria-label="${escapeHTML(p.title)}" title="${escapeHTML(p.title)}"></button>`).join('');
for(const button of zoneButtons){
  const count=eras[+button.dataset.zone].projects.length;
  const label=button.querySelector('strong').textContent+' · '+button.querySelector('span').textContent;
  const note=button.querySelector('small')?.textContent;
  button.setAttribute('aria-label',[label,note,count+' projects'].filter(Boolean).join(' · '));
}
// Each accessible target covers one bay in the overhead projection.
bayMap.innerHTML=stops.map(p=>`<button data-stop="${p.index}" data-zone="${p.zone}" aria-label="Open ${escapeHTML(p.title)} on Road"><span>${number(p.index)}</span></button>`).join('');
function previewBay(i){
  mapHint.dataset.zone=stops[i].zone;
  text('map-phase',number(i)+'  /  '+phases[i]);
  text('map-instruction',stops[i].title);
}
function openBay(index){
  if(stage.classList.contains('scene-unavailable'))return showNotesOnly(index);
  show('road',index);
  focus(explore);
}
for(const b of bayMap.children){
  const i=+b.dataset.stop;
  b.addEventListener('click',()=>openBay(i));
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')previewBay(i);});
  b.addEventListener('focus',()=>previewBay(i));
  b.addEventListener('blur',()=>previewBay(active));
}
bayMap.addEventListener('pointerleave',()=>previewBay(active));
mapHint.addEventListener('click',()=>openBay(active));
const cue=document.querySelector('#scroll-cue');
const roadCue=document.querySelector('#road-cue');
// Use the OS preference as the initial value. Input and rendering must
// follow the same setting after the visitor explicitly chooses Play.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const state=window.factoryState={mode,zone,active,paused:reducedMotion.matches};
let followed=false;
const touch=matchMedia('(pointer:coarse)');
const viewport=window.matchMedia('(max-aspect-ratio: 1/1), (max-width: 650px) and (min-height: 501px)');
function frame(){
  const portrait=viewport.matches;
  state.portrait=portrait;
  portfolio.classList.toggle('portrait',portrait);
}
frame();
window.addEventListener('resize',frame);

function route(){
  if(mode==='road')return active?'road/'+stops[active].id:'road';
  if(mode==='factory')return 'overview';
  if(mode==='project')return 'project/'+stops[active].id;
  return mode;
}
function show(next,index=active,push=true,delivered=false){
  if(next!==mode)resetGesture();
  if(next==='road'||next==='project'||next==='factory'){
    active=index;
    zone=stops[active].zone;
  }
  mode=next;
  Object.assign(state,{mode,zone,active,delivered});
  const factory=mode==='factory',detail=mode==='project',road=mode==='road';
  const content=mode==='about'||mode==='list';
  portfolio.dataset.mode=mode;
  portfolio.dataset.zone=zone;
  for(const b of document.querySelectorAll('.mode-nav button')){
    if(b.dataset.mode===(detail?'road':mode))b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  lineMap.hidden=!factory;
  mapHint.hidden=!factory;
  buildStage.hidden=!road;
  if(road)buildStage.textContent=phases[active];
  if(factory){
    previewBay(active);
    for(const b of bayMap.children){
      if(+b.dataset.stop===active)b.setAttribute('aria-current','step');
      else b.removeAttribute('aria-current');
    }
  }
  back.hidden=!detail;
  motion.hidden=!ready||content;
  card.hidden=!(road||detail);
  if(road && active)followed=true;
  roadCue.hidden=!(factory||road&&!followed);
  roadCue.textContent=factory?'Select a station':touch.matches?'Swipe to assemble ↑':'Scroll to assemble ↓';
  explore.textContent=road?'Explore project':'Project notes';
  document.querySelector('#identity-canvas').setAttribute('aria-label',factory?
    'Overhead view of the same assembly line. Choose a station to open it on Road.':
    road?'Scroll, swipe or use the arrow keys to assemble the vehicle.':'Project model with simulated signals.');
  document.querySelector('#detail-actions').hidden=!(road||detail);
  document.querySelector('#list-panel').hidden=mode!=='list';
  document.querySelector('#about-panel').hidden=mode!=='about';
  document.body.classList.toggle('content-mode',content);
  if(!detail)document.querySelector('#signals').hidden=true;
  if(road||detail){
    const p=stops[active];
    card.dataset.project=p.id;
    const year=p.id==='water'?'2024 Contract':p.projectPeriod || zoneButtons[zone].querySelector('strong').textContent;
    const organization=zoneButtons[zone].querySelector('span').textContent;
    text('station-category',organization+'  /  '+year);
    text('station-title',p.title);
    text('station-summary',p.caption);
    const count=road?stops.length:eras[zone].projects.length;
    text('position',number(road?active:p.order)+' / '+String(count).padStart(2,'0'));
    const first=p.order===0,last=p.order===count-1;
    projectBack.textContent=first?'← Overview':'← Previous';
    projectNext.textContent=last?'Overview →':'Next project →';
    cue.textContent=touch.matches
      ? (last?'Swipe down to go back':'Swipe to explore')
      : (last?'Scroll up to go back':'Scroll to explore');
    for(const mark of sequence.children){
      mark.hidden=!road&&+mark.dataset.zone!==zone;
      if(+mark.dataset.stop===active)mark.setAttribute('aria-current','step');
      else mark.removeAttribute('aria-current');
    }
  }
  text('status',road||factory?stops[active].title+' · '+phases[active]:detail?stops[active].title:mode);
  if(push&&location.hash!=='#'+route())location.hash=route();
  window.dispatchEvent(new CustomEvent('factory-mode',{detail:state}));
}
function followHash(){
  const [page,id]=location.hash.slice(1).split('/');
  // Keep the old cell links useful. Each now opens the first project of that period.
  const projectId=page==='cell'?eras.find(era=>era.id===id)?.projects[0]:id;
  const project=stops.findIndex(p=>p.id===projectId);
  if((page==='cell'||page==='road')&&project>=0){
    if(page==='cell'&&stage.classList.contains('scene-unavailable'))showNotesOnly(project);
    else show('road',project,false);
  }
  else if(page==='project'&&project>=0){
    if(stage.classList.contains('scene-unavailable'))showNotesOnly(project);
    else show('project',project,false);
  }
  else if(['projects','list'].includes(page))show('list',0,false);
  else if(['about','identity','experience','contact'].includes(page))show('about',0,false);
  else if(['overview','factory'].includes(page))show('factory',project>=0?project:active,false);
  else show('road',0,false);
}
const focus=el=>el?.focus({preventScroll:true});
function chooseCell(i){
  const first=stops.findIndex(p=>p.zone===i);
  openBay(first);
}
function showNotesOnly(i){
  // Keep the entire chapter available on browsers without a 3D context.
  show('list',0,false);
  history.replaceState(null,'','#list');
  const source=document.querySelector('.project-name[data-project="'+stops[i].id+'"]');
  source.focus();
  openProject(stops[i].id);
}
function visit(i,keepFocus=false){
  if(!stops[i])return;
  if(stage.classList.contains('scene-unavailable')){showNotesOnly(i);return;}
  show('project',i);
  if(!keepFocus)focus(explore);
}
function step(direction){
  const i=active+direction;
  if(stops[i]?.zone!==zone)return leaveFactoryDetail();
  visit(i,true);
}
// A trackpad gesture can send a tail of tiny events after the fingers lift.
let wheelSum=0,lastWheel=0,lastChange=0,locked=false,swipeStart=null;
function resetGesture(){
  wheelSum=lastWheel=lastChange=0;
  locked=false;
  swipeStart=null;state.drag=0;
}
function setPaused(paused){
  resetGesture();
  state.paused=paused;
  window.dispatchEvent(new Event('factory-motion'));
}
motion.addEventListener('click',()=>setPaused(!state.paused));
reducedMotion.addEventListener('change',e=>setPaused(e.matches));
const canBrowse=()=>['road','factory','project'].includes(mode)&&!dialog.open;
function browse(direction){
  const next=active+direction;
  if(mode==='road'&&next===stops.length&&!state.paused){
    window.dispatchEvent(new Event('factory-dispatch'));
    return;
  }
  if(!stops[next])return;
  if(mode==='road'||mode==='factory')show(mode,next);
  else if(stops[next].zone===zone)visit(next,true);
}
window.addEventListener('wheel',e=>{
  if(!canBrowse()||e.ctrlKey||e.metaKey||e.altKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  if(!e.deltaY)return;
  e.preventDefault();
  const now=performance.now();
  const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
  const reverse=wheelSum*delta<0;
  const touring=mode!=='project'&&!state.paused;
  // One sweep includes the trackpad's decaying tail. A deliberate reversal
  // can interrupt the move, even while the carrier is still approaching.
  const fresh=now-lastWheel>200;
  lastWheel=now;
  if(locked&&!reverse){
    if(touring&&now-lastChange<1700)return;
    if(!fresh&&(now-lastChange<300||Math.abs(delta)<60))return;
  }
  if(reverse||fresh||locked){
    wheelSum=0;
    locked=false;
  }
  wheelSum+=delta;
  if(Math.abs(wheelSum)<46)return;
  locked=true;
  lastChange=now;
  browse(Math.sign(wheelSum));
},{passive:false});
window.addEventListener('touchstart',e=>{
  if(swipeStart)releaseSwipe();
  if(!canBrowse()||e.touches.length!==1)return;
  // A tap opens a station, a drag across its footprint moves the car.
  if(e.target.closest('button,a,dialog')&&!bayMap.contains(e.target)&&!e.target.closest('#equipment-zoom'))return;
  const {clientX:x,clientY:y}=e.touches[0];
  swipeStart={x,y,active};
},{passive:true});
// Claim one-finger movement on the project view so the browser's fling
// recognizer doesn't consume a tap on Previous immediately after a swipe.
portfolio.addEventListener('touchmove',e=>{
  if(!swipeStart||!canBrowse()||e.touches.length!==1)return;
  if(e.cancelable)e.preventDefault();
  if(!state.paused&&(mode==='road'||mode==='factory')){
    const dx=swipeStart.x-e.touches[0].clientX,dy=swipeStart.y-e.touches[0].clientY;
    const drag=Math.abs(dy)>Math.abs(dx)?dy:dx;
    state.drag=Math.max(-.52,Math.min(.52,drag/Math.max(320,innerHeight*.72)));
    window.dispatchEvent(new Event('factory-resume'));
  }
},{passive:false});
function releaseSwipe(){
  swipeStart=null;
  state.drag=0;
  window.dispatchEvent(new Event('factory-resume'));
}
window.addEventListener('touchcancel',releaseSwipe);
window.addEventListener('touchend',e=>{
  const start=swipeStart;
  if(!start)return;
  releaseSwipe();
  if(!canBrowse()||e.touches.length||start.active!==active)return;
  const {clientX,clientY}=e.changedTouches[0];
  const dx=start.x-clientX,dy=start.y-clientY;
  const distance=Math.abs(dy)>Math.abs(dx)?dy:dx;
  if(Math.abs(distance)>=42)browse(Math.sign(distance));
},{passive:true});

function leaveFactoryDetail(){
  show('factory');
  focus(zoneButtons[zone]);
}
for(const b of zoneButtons)b.addEventListener('click',()=>chooseCell(+b.dataset.zone));
for(const b of document.querySelectorAll('button[data-mode]'))b.addEventListener('click',()=>{
  const home=b.classList.contains('wordmark');
  if(home)followed=false;
  show(b.dataset.mode,home?0:active);
});
document.querySelector('#project-list').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.project)openProject(button.dataset.project);
  else visit(+button.dataset.stop);
});
sequence.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button){
    if(mode==='road')show('road',+button.dataset.stop);
    else visit(+button.dataset.stop,true);
  }
});
back.addEventListener('click',()=>{show('road',active);focus(explore);});
projectBack.addEventListener('click',()=>step(-1));
projectNext.addEventListener('click',()=>step(1));
explore.addEventListener('click',()=>openProject(stops[active].id));
document.querySelector('.skip-link').addEventListener('click',e=>{
  e.preventDefault();show('list');focus(document.querySelector('#project-list'));
});
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(portfolio.hasAttribute('data-inspecting'))document.querySelector('#equipment-zoom').click();
    else if(mode==='project')back.click();
    else if(mode!=='factory')leaveFactoryDetail();
  }
  if((mode==='road'||mode==='factory')&&['Home','End'].includes(e.key)){
    e.preventDefault();show(mode,e.key==='Home'?0:stops.length-1);
  }
  if(canBrowse()&&['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','PageDown','PageUp'].includes(e.key)){
    e.preventDefault();browse(e.key==='ArrowRight'||e.key==='ArrowDown'||e.key==='PageDown'?1:-1);
  }
});
window.addEventListener('factory-departed',()=>{
  if(mode!=='road'||active!==stops.length-1)return;
  const fromControl=document.activeElement.id==='dispatch';
  show('factory',active,true,true);
  if(fromControl)focus(bayMap.children[active]);
});
window.addEventListener('factory-ready',()=>{ready=true;motion.hidden=!['factory','project','road'].includes(mode);});
window.addEventListener('factory-visit',e=>visit(e.detail));
window.addEventListener('factory-unavailable',()=>{
  ready=false;motion.hidden=true;
  document.querySelector('#dispatch').hidden=true;
  delete portfolio.dataset.driving;
  stage.style.opacity='';
  stage.classList.remove('webgl-ready');stage.classList.add('scene-unavailable');
  if(mode==='project'||(mode==='road'&&location.hash.startsWith('#cell/')))showNotesOnly(active);
});
window.addEventListener('hashchange',()=>{
  if(location.hash==='#'+route())return;
  if(dialog.open)dialog.close();
  followHash();
});
followHash();
// Start with the ROAD render, so the index, notes and navigation are usable
// even on a slow connection. Direct visits to LIST or ABOUT don't load Three.
async function loadScene(){
  if(!['factory','project','road'].includes(mode))return;
  window.removeEventListener('factory-mode',loadScene);
  const poster=document.querySelector('#first-frame');
  await Promise.race([poster.decode().catch(()=>{}),new Promise(done=>setTimeout(done,300))]);
  if(typeof PerformanceObserver!=='undefined' && PerformanceObserver.supportedEntryTypes?.includes('paint')){
    await new Promise(resolve=>{
      const done=()=>{observer.disconnect();clearTimeout(timeout);resolve();};
      const observer=new PerformanceObserver(done);
      const timeout=setTimeout(done,450);
      observer.observe({type:'paint',buffered:true});
    });
  }
  for(const file of ['three.module.min.js','three.core.min.js']){
    const preload=document.createElement('link');
    preload.rel='modulepreload';
    preload.href='./vendor/'+file;
    document.head.append(preload);
  }
  stage.classList.add('entering');
  try {
    await import(stage.dataset.src);
  } catch(error){
    console.warn('Failed to load the factory',error);
    window.dispatchEvent(new Event('factory-unavailable'));
  }
}
window.addEventListener('factory-mode',loadScene);
loadScene();
