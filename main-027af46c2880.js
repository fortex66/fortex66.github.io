const projects = window.portfolioProjects || [];
// The employment/education periods are source-backed; project dates are not inferred.
const eras = [
  {id:'sl', title:'SL Corporation', period:'2025.07 — PRESENT', projects:['plc-ai','local-llm','g90','vision','process']},
  {id:'automation', title:'Industrial Automation Company', period:'2020–2023 / CONTRACT 2024', projects:['water','embedded','viewer']},
  {id:'undergraduate', title:'University Years', period:'2018.03 — 2025.02', projects:['battery','journey','smartfarm']}
];
const stops = eras.flatMap(era=>era.projects.map(id=>({...projects.find(p=>p.id===id),era:era.id,eraTitle:era.title,period:era.period}))).map((p,index)=>({...p,index}));
window.factoryStops = stops;
const portfolio=document.querySelector('#portfolio');
const dialog=document.querySelector('#project-dialog');
const content=document.querySelector('#dialog-content');
const card=document.querySelector('#station-card');
const slider=document.querySelector('#road-progress');
const previous=document.querySelector('#road-prev');
const nextProject=document.querySelector('#road-next');
const ticks=document.querySelector('#ticks');
const markerContainer=document.querySelector('#overview-markers');
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let mode='road',progress=0,active=0,ready=false,returnFocus=null,inspecting=false;
const stage=document.querySelector('#scene-viewport');
const summary=document.querySelector('#station-summary');
const explore=document.querySelector('#station-open');
const detailActions=document.querySelector('#detail-actions');
const back=document.querySelector('#road-back');
const nextDetail=document.querySelector('#project-next');
const hint=document.querySelector('#interaction-hint');
const zoneNav=document.querySelector('#zone-nav');
const zoneButtons=[...zoneNav.querySelectorAll('button')];
const zoneStarts=eras.map(era=>stops.findIndex(stop=>stop.era===era.id));
zoneButtons.forEach((button,i)=>button.addEventListener('click',()=>visit(zoneStarts[i])));
const number=i=>String(i+1).padStart(2,'0');
const captions=[
  'AI-assisted PLC engineering.',
  'Natural language for LabVIEW tools.',
  'Manufacturing process validation.',
  'Pick-and-place with optical alignment.',
  'Closed-loop dispensing control.',
  'Remote control and process monitoring.',
  'Embedded control software and HMIs.',
  'PLC data visualized on the web.',
  'Cell monitoring and charge control.',
  'A shared space for planning trips.',
  'An online market for farm produce.'
];
// The renderer supplies exact arc-length positions after constructing the road.
let positions=stops.map((_,i)=>i/(stops.length-1));
window.factoryState={mode,progress};
function openProject(id){
  const p=stops.find(p=>p.id===id);if(!p)return;
  returnFocus=document.activeElement;
  document.querySelector('#dialog-index').textContent=`PROJECT / ${String(p.index+1).padStart(2,'0')}`;
  content.innerHTML=`<p class="eyebrow">${escapeHTML(p.label)}</p><h2 id="dialog-title">${escapeHTML(p.title)}</h2><p class="dialog-summary">${escapeHTML(p.summary)}</p><div class="system-flow" aria-label="System architecture">${p.flow.map((label,i)=>`<div><small>0${i+1}</small><span>${escapeHTML(label)}</span></div>`).join('')}</div><p class="project-description">${escapeHTML(p.details)}</p><dl>${p.projectPeriod?`<div><dt>PROJECT PERIOD</dt><dd>${escapeHTML(p.projectPeriod)}${p.context?` · ${escapeHTML(p.context)}`:''}</dd></div>`:''}<div><dt>MY ROLE</dt><dd>${escapeHTML(p.role)}</dd></div><div><dt>TOOLS & TECHNOLOGIES</dt><dd>${p.stack.map(escapeHTML).join(' / ')}</dd></div>${p.status?`<div><dt>STATUS</dt><dd>${escapeHTML(p.status)}</dd></div>`:''}</dl><div class="project-links">${(p.links||[]).map(l=>`<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} →</a>`).join('')}</div>`;
  dialog.showModal();dialog.scrollTop=0;dialog.querySelector('.dialog-close').focus();
  window.dispatchEvent(new Event('factory-overlay'));
}
dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{returnFocus?.focus({preventScroll:true});window.dispatchEvent(new Event('factory-resume'));});
document.querySelector('#project-list').innerHTML=eras.map(era=>`<section class="career-projects" aria-label="${escapeHTML(era.title)}"><header class="era-heading"><h3>${escapeHTML(era.title)}</h3><span>${escapeHTML(era.period)}</span></header>${stops.filter(p=>p.era===era.id).map(p=>`<article class="project-row"><button class="project-name" data-project="${p.id}"><span class="list-number">${String(p.index+1).padStart(2,'0')}</span><h3>${escapeHTML(p.title)}</h3><span class="list-category">${escapeHTML(p.projectPeriod||p.category)}</span></button><button class="locate-project" data-stop="${p.index}" aria-label="Visit ${escapeHTML(p.title)} on the road"><span>On the road</span> →</button></article>`).join('')}</section>`).join('');
markerContainer.innerHTML=stops.map(p=>`<button class="map-marker" data-stop="${p.index}" aria-label="Visit ${escapeHTML(p.title)}"><span>${String(p.index+1).padStart(2,'0')}</span><strong>${escapeHTML(p.title)}</strong></button>`).join('');
document.querySelectorAll('[data-project]').forEach(b=>b.addEventListener('click',()=>openProject(b.dataset.project)));
function refreshView(){
  const road=mode==='road', overview=mode==='overview';
  const staticView=stage.classList.contains('scene-unavailable');
  card.hidden=!road;
  markerContainer.hidden=!overview||!ready;
  detailActions.hidden=!inspecting;
  zoneNav.hidden=!road||inspecting||staticView;
  portfolio.dataset.inspect=String(inspecting);
  summary.hidden=!inspecting;
  explore.firstChild.nodeValue=inspecting?'Project notes ':'Explore project ';
  document.querySelector('.road-scrubber').hidden=!road||inspecting||staticView;
  document.querySelector('#motion-toggle').hidden=!ready||(!road&&!overview);
  hint.hidden=inspecting||(!road&&!overview)||staticView;
  hint.textContent=overview?'Select a station':matchMedia('(pointer:coarse)').matches?'Swipe to explore ↑':'Scroll to explore ↓';
  window.factoryState.inspecting=inspecting;
}
function setMode(next,updateHash=true){
  if(!['road','overview','list','about'].includes(next))return;
  if(next==='overview'&&stage.classList.contains('scene-unavailable'))next='list';
  inspecting=false;
  mode=next;portfolio.dataset.mode=mode;window.factoryState.mode=mode;
  document.querySelectorAll('.mode-nav [data-mode]').forEach(b=>{if(b.dataset.mode===mode)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
  document.querySelector('#list-panel').hidden=mode!=='list';
  document.querySelector('#about-panel').hidden=mode!=='about';
  refreshView();
  document.body.classList.toggle('content-mode',mode==='list'||mode==='about');
  if(updateHash)history.replaceState(null,'','#'+mode);
  window.dispatchEvent(new CustomEvent('factory-mode',{detail:mode}));
}
function inspect(index){
  if(!ready || (inspecting && index===active)){openProject(stops[index].id);return;}
  inspecting=true;
  setProgress(positions[index]);
  refreshView();
  window.dispatchEvent(new CustomEvent('factory-inspect',{detail:true}));
  document.querySelector('#road-status').textContent=stops[index].title+'. Simulated signals. Select project notes for details.';
}
function leaveDetail(){
  inspecting=false;refreshView();
  window.dispatchEvent(new CustomEvent('factory-inspect',{detail:false}));
  explore.focus({preventScroll:true});
}
back.addEventListener('click',leaveDetail);
nextDetail.addEventListener('click',()=>inspect((active+1)%stops.length));
function setProgress(value){
  progress=Math.max(0,Math.min(1,value));window.factoryState.progress=progress;
  slider.value=Math.round(progress*1000);
  const next=positions.reduce((best,p,i)=>Math.abs(p-progress)<Math.abs(positions[best]-progress)?i:best,0);
  active=next;
  const p=stops[active];
  if(card.dataset.project!==p.id){
    card.dataset.project=p.id;
    portfolio.dataset.zone=p.era;
    zoneButtons.forEach((button,i)=>{
      if(eras[i].id===p.era)button.setAttribute('aria-current','location');
      else button.removeAttribute('aria-current');
    });
  }
  previous.disabled=active===0;
  nextProject.disabled=active===stops.length-1;
  slider.parentElement.style.setProperty('--progress',progress*100+'%');
  document.querySelector('#station-category').textContent='Cell '+String.fromCharCode(65+eras.findIndex(era=>era.id===p.era))+' / '+p.eraTitle;
  summary.textContent=captions[active];
  nextDetail.textContent=active===stops.length-1?'First project →':'Next project →';
  document.querySelector('#station-title').textContent=p.title;
  document.querySelector('#road-position').textContent=`${String(active+1).padStart(2,'0')} / ${stops.length}`;
  slider.setAttribute('aria-valuetext',`${Math.round(progress*100)}%, near ${p.title}`);
  window.dispatchEvent(new CustomEvent('factory-progress',{detail:progress}));
}
function visit(index){
  if(stage.classList.contains('scene-unavailable')){openProject(stops[index].id);return;}
  setProgress(positions[index]);
  window.dispatchEvent(new CustomEvent('factory-jump',{detail:positions[index]}));
  setMode('road');
  document.querySelector('#station-open').focus({preventScroll:true});
  document.querySelector('#road-status').textContent=`Station ${index+1}: ${stops[index].title}`;
}
document.querySelectorAll('button[data-mode]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.mode)));
document.querySelectorAll('[data-stop]').forEach(b=>b.addEventListener('click',()=>visit(+b.dataset.stop)));
explore.addEventListener('click',()=>inspect(active));
document.querySelector('.skip-link').addEventListener('click',e=>{e.preventDefault();setMode('list');document.querySelector('#project-list').focus();});
// Step between actual stations, including the longer bends between career chapters.
function step(direction){
  const index=active+direction;
  if(!stops[index])return;
  setProgress(positions[index]);
  document.querySelector('#road-status').textContent=stops[index].title;
  if(previous.disabled)nextProject.focus({preventScroll:true});
  if(nextProject.disabled)previous.focus({preventScroll:true});
}
previous.addEventListener('click',()=>step(-1));
nextProject.addEventListener('click',()=>step(1));
slider.addEventListener('input',()=>setProgress(+slider.value/1000));
window.addEventListener('wheel',e=>{
  if(!ready||inspecting||mode!=='road'||dialog.open||e.ctrlKey)return;
  e.preventDefault();
  // Continuous travel: no threshold, snap, chapter lock, or automatic cruise.
  const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1;
  setProgress(progress+e.deltaY*unit/8750);
},{passive:false});
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey||e.target===slider)return;
  if(inspecting){
    if(e.key==='Escape')leaveDetail();
    if(['ArrowRight','ArrowLeft'].includes(e.key))inspect((active+(e.key==='ArrowRight'?1:-1)+stops.length)%stops.length);
    return;
  }
  if(e.key==='Escape'&&mode!=='road'){setMode('road');document.querySelector('.mode-nav [data-mode="road"]').focus();return;}
  if(mode!=='road'||!ready)return;
  if(e.key==='PageDown'||e.key==='PageUp'){e.preventDefault();step(e.key==='PageDown'?1:-1);return;}
  const delta={ArrowDown:.012,ArrowRight:.012,ArrowUp:-.012,ArrowLeft:-.012}[e.key];
  if(delta!==undefined||['Home','End'].includes(e.key)){e.preventDefault();setProgress(e.key==='Home'?0:e.key==='End'?1:progress+delta);}
  if(e.key==='Enter'&&e.target===document.body)inspect(active);
});
let drag=null;
stage.addEventListener('pointerdown',e=>{if(!ready||inspecting||e.button!==0||!['road','overview'].includes(mode))return;drag={x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY,moved:0};stage.setPointerCapture(e.pointerId);stage.classList.add('dragging');});
stage.addEventListener('pointermove',e=>{
  if(!drag||mode!=='road')return;
  const dx=drag.lastX-e.clientX,dy=drag.lastY-e.clientY;
  drag.moved+=Math.abs(dx)+Math.abs(dy);drag.lastX=e.clientX;drag.lastY=e.clientY;
  if(drag.moved>5)setProgress(progress+(Math.abs(dy)>=Math.abs(dx)?dy:dx)/Math.max(3350,innerHeight*5.4));
});
stage.addEventListener('pointerup',e=>{
  if(!drag)return;
  const distance=Math.hypot(e.clientX-drag.x,e.clientY-drag.y);
  if(distance<7&&drag.moved<10)window.dispatchEvent(new CustomEvent('factory-pick',{detail:{x:e.clientX,y:e.clientY}}));
  drag=null;stage.classList.remove('dragging');if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
});
stage.addEventListener('pointercancel',()=>{drag=null;stage.classList.remove('dragging');});
window.addEventListener('factory-ready',e=>{ready=true;
  positions=e.detail.positions;
  ticks.replaceChildren(...positions.map(value=>{
    const tick=document.createElement('i');
    tick.style.left=value*100+'%';
    return tick;
  }));
  setProgress(positions[active]);refreshView();});
window.addEventListener('factory-visit',e=>visit(e.detail));
window.addEventListener('factory-open',e=>{explore.focus({preventScroll:true});inspect(stops.findIndex(p=>p.id===e.detail));});
window.addEventListener('factory-unavailable',()=>{
  ready=false;stage.classList.remove('webgl-ready');stage.classList.add('scene-unavailable');
  document.querySelector('.scene-fallback').hidden=false;
  document.querySelector('#signals').hidden=true;
  setProgress(0);
  document.querySelectorAll('.locate-project').forEach(button=>button.hidden=true);
  markerContainer.hidden=true;document.querySelector('#motion-toggle').hidden=true;
  if(mode==='overview')setMode('list');else setMode(mode,false);
});
function followHash(){const id=location.hash.slice(1);setMode(['projects','list'].includes(id)?'list':['identity','experience','contact','about'].includes(id)?'about':id==='overview'?'overview':'road',false);}
window.addEventListener('hashchange',followHash);followHash();setProgress(0);

// Start with the static view, so the index, notes and navigation are usable
// even on a slow connection. Direct visits to LIST or ABOUT don't load Three.
async function loadScene(){
  if(!['road','overview'].includes(mode))return;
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
