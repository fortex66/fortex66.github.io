const projects = window.portfolioProjects || [];
// The employment/education periods are source-backed; project dates are not inferred.
const eras = [
  {id:'sl', title:'SL Corporation', period:'2025.07 — PRESENT', projects:['plc-ai','local-llm','g90','vision','process']},
  {id:'automation', title:'Industrial Automation Company', period:'2020.10 — 2023.06 / CONTRACT 2024', projects:['water','embedded','viewer']},
  {id:'undergraduate', title:'University Years', period:'2018.03 — 2025.02', projects:['battery','journey','smartfarm']}
];
const stops = eras.flatMap((era,zone)=>era.projects.map(id=>({...projects.find(p=>p.id===id),zone,era:era.id,eraTitle:era.title,period:era.period}))).map((p,index)=>({...p,index}));
window.factoryStops = stops;
const portfolio=document.querySelector('#portfolio');
const dialog=document.querySelector('#project-dialog');
const content=document.querySelector('#dialog-content');
const card=document.querySelector('#station-card');
const stage=document.querySelector('#scene-viewport');
const cellMap=document.querySelector('#cell-map');
const back=document.querySelector('#factory-back');
const motion=document.querySelector('#motion-toggle');
const projectBack=document.querySelector('#project-back');
const projectNext=document.querySelector('#project-next');
const explore=document.querySelector('#station-open');
const number=i=>String(i+1).padStart(2,'0');
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let mode='factory',active=0,zone=0,ready=false,returnFocus=null;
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
document.querySelector('#project-list').innerHTML=eras.map(era=>`<section class="career-projects" aria-label="${escapeHTML(era.title)}"><header class="era-heading"><h3>${escapeHTML(era.title)}</h3><span>${escapeHTML(era.period)}</span></header>${stops.filter(p=>p.era===era.id).map(p=>`<article class="project-row"><button class="project-name" data-project="${p.id}"><span class="list-number">${String(p.index+1).padStart(2,'0')}</span><h3>${escapeHTML(p.title)}</h3><span class="list-category">${escapeHTML(p.projectPeriod||p.category)}</span></button><button class="locate-project" data-stop="${p.index}" aria-label="Inspect ${escapeHTML(p.title)}"><span>Inspect</span> →</button></article>`).join('')}</section>`).join('');
const text=(id,s)=>{document.getElementById(id).textContent=s;};
const zoneButtons=[...cellMap.querySelectorAll('button[data-zone]')];
const sequence=document.querySelector('#sequence');
sequence.innerHTML=stops.map(p=>`<button data-stop="${p.index}" data-zone="${p.zone}" aria-label="${escapeHTML(p.title)}" title="${escapeHTML(p.title)}"></button>`).join('');
for(const button of zoneButtons){
  const count=eras[+button.dataset.zone].projects.length;
  const label=button.querySelector('strong').textContent+' · '+button.querySelector('span').textContent;
  const note=button.querySelector('small')?.textContent;
  button.setAttribute('aria-label',[label,note,count+' projects'].filter(Boolean).join(' · '));
}
const state=window.factoryState={mode,zone,active};
const viewport=window.matchMedia('(max-aspect-ratio: 1/1), (max-width: 650px) and (min-height: 501px)');
function frame(){
  const w=stage.clientWidth,h=stage.clientHeight;
  const portrait=viewport.matches;
  // Reserve the strip below the building for the timeline. On a tall screen
  // it sits to the right of the same building, seen from its short end.
  const unit=portrait?Math.min(w/27.2,(h-160)/31.6):Math.min(w/37.5,(h-140)/22);
  const mid=portrait?h*.5+22:h*.5-Math.min(38,h*.045);
  Object.assign(state,{portrait,unit:Math.max(1,unit),mid});
  portfolio.style.setProperty('--u',state.unit+'px');
  portfolio.style.setProperty('--mid',mid+'px');
  portfolio.classList.toggle('portrait',portrait);
}
frame();
window.addEventListener('resize',frame);

function route(){
  if(mode==='project')return 'project/'+stops[active].id;
  return mode;
}
function show(next,index=0,push=true){
  if(next==='project'){
    active=index;
    zone=stops[active].zone;
  }
  mode=next;
  Object.assign(state,{mode,zone,active});
  const factory=mode==='factory',detail=mode==='project';
  const content=mode==='about'||mode==='list';
  portfolio.dataset.mode=mode;
  portfolio.dataset.zone=zone;
  for(const b of document.querySelectorAll('.mode-nav button')){
    if(b.dataset.mode===(content?mode:'factory'))b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  cellMap.hidden=!factory;
  back.hidden=!detail;
  motion.hidden=!ready||content;
  card.hidden=!detail;
  document.querySelector('#map-hint').hidden=!factory;
  document.querySelector('#detail-actions').hidden=!detail;
  document.querySelector('#list-panel').hidden=mode!=='list';
  document.querySelector('#about-panel').hidden=mode!=='about';
  document.body.classList.toggle('content-mode',content);
  if(!detail)document.querySelector('#signals').hidden=true;
  if(detail){
    const p=stops[active];
    card.dataset.project=p.id;
    const year=p.id==='water'?'2024 contract':p.projectPeriod || zoneButtons[zone].querySelector('strong').textContent;
    const organization=zoneButtons[zone].querySelector('span').textContent;
    text('station-category',organization+'  /  '+year);
    text('station-title',p.title);
    text('station-summary',captions[active]);
    text('position',number(active)+' / '+stops.length);
    projectBack.textContent=active===0?'← Overview':'← Previous';
    projectNext.textContent=active===stops.length-1?'Overview →':'Next project →';
    for(const mark of sequence.children){
      if(+mark.dataset.stop===active)mark.setAttribute('aria-current','step');
      else mark.removeAttribute('aria-current');
    }
  }
  text('status',detail?stops[active].title:mode);
  if(push&&location.hash!=='#'+route())location.hash=route();
  window.dispatchEvent(new CustomEvent('factory-mode',{detail:state}));
}
function followHash(){
  const [page,id]=location.hash.slice(1).split('/');
  // Keep the old cell links useful. Each now opens the first project of that period.
  const projectId=page==='cell'?eras.find(era=>era.id===id)?.projects[0]:id;
  const project=stops.findIndex(p=>p.id===projectId);
  if((page==='project'||page==='cell')&&project>=0){
    if(stage.classList.contains('scene-unavailable'))showNotesOnly(project);
    else show('project',project,false);
  }
  else if(['projects','list'].includes(page))show('list',0,false);
  else if(['about','identity','experience','contact'].includes(page))show('about',0,false);
  else show('factory',0,false);
}
const focus=el=>el?.focus({preventScroll:true});
function chooseCell(i){
  visit(stops.findIndex(p=>p.zone===i));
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
  if(!stops[i])return leaveFactoryDetail();
  visit(i,true);
}
function leaveFactoryDetail(){
  show('factory');
  focus(zoneButtons[zone]);
}
// The poster has the same camera and framing as the 3D view. Its three
// work areas can be selected even before the renderer is ready.
stage.addEventListener('click',event=>{
  if(ready||mode!=='factory')return;
  const {portrait,unit,mid}=state;
  const x=(event.clientX-stage.clientWidth*(portrait?.308:.5))/unit;
  const y=(event.clientY-mid)/unit;
  const along=portrait?y/.85:x;
  const across=portrait?x:y-x*.085;
  if(Math.abs(along)>15.6||Math.abs(across)>(portrait?6.6:5.35))return;
  chooseCell(along<-5.2?0:along<5.2?1:2);
});
for(const b of zoneButtons)b.addEventListener('click',()=>chooseCell(+b.dataset.zone));
for(const b of document.querySelectorAll('button[data-mode]'))b.addEventListener('click',()=>show(b.dataset.mode));
document.querySelector('#project-list').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.project)openProject(button.dataset.project);
  else visit(+button.dataset.stop);
});
sequence.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button)visit(+button.dataset.stop,true);
});
back.addEventListener('click',leaveFactoryDetail);
projectBack.addEventListener('click',()=>step(-1));
projectNext.addEventListener('click',()=>step(1));
explore.addEventListener('click',()=>openProject(stops[active].id));
document.querySelector('.skip-link').addEventListener('click',e=>{
  e.preventDefault();show('list');focus(document.querySelector('#project-list'));
});
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(mode!=='factory')leaveFactoryDetail();
  }
  if(mode==='project'&&['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();step(e.key==='ArrowRight'?1:-1);
  }
});
window.addEventListener('factory-ready',()=>{ready=true;motion.hidden=!['factory','project'].includes(mode);});
window.addEventListener('factory-visit',e=>visit(e.detail));
window.addEventListener('factory-select',e=>chooseCell(e.detail));
window.addEventListener('factory-unavailable',()=>{
  ready=false;motion.hidden=true;
  stage.classList.remove('webgl-ready');stage.classList.add('scene-unavailable');
  if(mode==='project')showNotesOnly(active);
});
window.addEventListener('hashchange',()=>{
  if(location.hash==='#'+route())return;
  if(dialog.open)dialog.close();
  followHash();
});
followHash();
// Start with the static view, so the index, notes and navigation are usable
// even on a slow connection. Direct visits to LIST or ABOUT don't load Three.
async function loadScene(){
  if(!['factory','project'].includes(mode))return;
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
