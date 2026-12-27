const projects = window.portfolioProjects || [];
// The employment/education periods are source-backed; project dates are not inferred.
const eras = [
  {id:'sl', title:'SL Corporation', period:'2025.07 — PRESENT', projects:['plc-ai','local-llm','g90','vision','process']},
  {id:'automation', title:'Industrial Automation Company', period:'2020–2023 / CONTRACT 2024', projects:['water','embedded','viewer']},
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
const cellPanel=document.querySelector('#cell-panel');
const cellProjects=document.querySelector('#cell-projects');
const back=document.querySelector('#factory-back');
const motion=document.querySelector('#motion-toggle');
const projectBack=document.querySelector('#project-back');
const projectNext=document.querySelector('#project-next');
const explore=document.querySelector('#station-open');
const zoneNav=document.querySelector('#zone-nav');
const number=i=>String(i+1).padStart(2,'0');
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

let mode='factory',active=0,zone=0,ready=false,returnFocus=null;
const letter=i=>'ABC'[i];
const projectsOf=i=>stops.filter(p=>p.era===eras[i].id);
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
const zoneButtons=[...document.querySelectorAll('button[data-zone]')];
const state=window.factoryState={mode,zone,active};
const viewport=window.matchMedia('(max-aspect-ratio: 1/1), (max-width: 650px) and (min-height: 501px)');
function frame(){
  const w=stage.clientWidth,h=stage.clientHeight;
  const portrait=viewport.matches;
  const unit=portrait?Math.min(w/22.65,(h-138)/25):Math.min(w/30,(h-94)/17.7);
  const mid=portrait?h*.5+29:h*.5+8;
  Object.assign(state,{portrait,unit:Math.max(1,unit),mid});
  portfolio.style.setProperty('--u',state.unit+'px');
  portfolio.style.setProperty('--mid',mid+'px');
  portfolio.classList.toggle('portrait',portrait);
}
frame();
window.addEventListener('resize',frame);

function route(){
  if(mode==='project')return 'project/'+stops[active].id;
  if(mode==='cell')return 'cell/'+eras[zone].id;
  return mode;
}
function show(next,index=0,push=true){
  if(next==='cell')zone=index;
  if(next==='project'){
    active=index;
    zone=stops[active].zone;
  }
  mode=next;
  Object.assign(state,{mode,zone,active});
  const factory=mode==='factory',cell=mode==='cell',detail=mode==='project';
  const content=mode==='about'||mode==='list';
  portfolio.dataset.mode=mode;
  portfolio.dataset.zone=zone;
  for(const b of document.querySelectorAll('.mode-nav button')){
    if(b.dataset.mode===(content?mode:'factory'))b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  for(const b of zoneNav.querySelectorAll('button')){
    if(+b.dataset.zone===zone)b.setAttribute('aria-current','location');
    else b.removeAttribute('aria-current');
  }
  cellMap.hidden=!factory;
  cellPanel.hidden=!cell;
  back.hidden=!cell&&!detail;
  zoneNav.hidden=!cell;
  motion.hidden=!ready||content;
  card.hidden=!detail;
  document.querySelector('#map-hint').hidden=!factory;
  document.querySelector('#detail-actions').hidden=!detail;
  document.querySelector('#list-panel').hidden=mode!=='list';
  document.querySelector('#about-panel').hidden=mode!=='about';
  document.body.classList.toggle('content-mode',content);
  if(!detail)document.querySelector('#signals').hidden=true;
  const era='Cell '+letter(zone);
  if(cell){
    text('cell-period',era+'  /  '+eras[zone].period);
    text('cell-title',eras[zone].title);
    cellProjects.innerHTML=projectsOf(zone).map(p=>`<button class="cell-project" data-stop="${p.index}"><small>${number(p.index)}</small><span>${escapeHTML(p.title)}</span><i aria-hidden="true"></i></button>`).join('');
    cellPanel.scrollTop=0;
  }
  if(detail){
    const p=stops[active];
    card.dataset.project=p.id;
    text('station-category',era+'  /  '+number(active)+'  /  '+p.eraTitle);
    text('station-title',p.title);
    text('station-summary',captions[active]);
    projectBack.textContent='← Cell '+letter(zone);
    projectNext.textContent=projectsOf(zone).at(-1).index===active?'First project →':'Next project →';
  }
  text('status',detail?stops[active].title:cell?eras[zone].title:mode);
  if(push&&location.hash!=='#'+route())location.hash=route();
  window.dispatchEvent(new CustomEvent('factory-mode',{detail:state}));
}
function followHash(){
  const [page,id]=location.hash.slice(1).split('/');
  const project=stops.findIndex(p=>p.id===id);
  const area=eras.findIndex(e=>e.id===id);
  if(page==='project'&&project>=0){
    if(stage.classList.contains('scene-unavailable'))showNotesOnly(project);
    else show('project',project,false);
  }
  else if(page==='cell'&&area>=0)show('cell',area,false);
  else if(['projects','list'].includes(page))show('list',0,false);
  else if(['about','identity','experience','contact'].includes(page))show('about',0,false);
  else show('factory',0,false);
}
const focus=el=>el?.focus({preventScroll:true});
function chooseCell(i){
  show('cell',i);
  focus(cellPanel.querySelector('.cell-project'));
}
// A direct project link should also open its notes if WebGL failed on an earlier view.
function showNotesOnly(i){
  show('cell',stops[i].zone,false);
  history.replaceState(null,'','#'+route());
  focus(cellPanel.querySelector('[data-stop="'+i+'"]'));
  openProject(stops[i].id);
}
function visit(i){
  if(!stops[i])return;
  if(stage.classList.contains('scene-unavailable')){openProject(stops[i].id);return;}
  show('project',i);
  focus(explore);
}
function step(direction){
  const list=projectsOf(zone);
  const pos=list.findIndex(p=>p.index===active);
  visit(list[(pos+direction+list.length)%list.length].index);
}
function leaveProject(){
  show('cell',zone);
  focus(cellPanel.querySelector('[data-stop="'+active+'"]'));
}
function leaveCell(){
  show('factory');
  focus(cellMap.querySelector('[data-zone="'+zone+'"]'));
}
for(const b of zoneButtons)b.addEventListener('click',()=>chooseCell(+b.dataset.zone));
for(const b of document.querySelectorAll('button[data-mode]'))b.addEventListener('click',()=>show(b.dataset.mode));
document.querySelector('#project-list').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  if(button.dataset.project)openProject(button.dataset.project);
  else visit(+button.dataset.stop);
});
cellPanel.addEventListener('click',e=>{
  const b=e.target.closest('.cell-project');
  if(b)visit(+b.dataset.stop);
});
back.addEventListener('click',leaveCell);
projectBack.addEventListener('click',leaveProject);
projectNext.addEventListener('click',()=>step(1));
explore.addEventListener('click',()=>openProject(stops[active].id));
document.querySelector('.skip-link').addEventListener('click',e=>{
  e.preventDefault();show('list');focus(document.querySelector('#project-list'));
});
window.addEventListener('keydown',e=>{
  if(dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(mode==='project')leaveProject();
    else if(mode!=='factory')leaveCell();
  }
  if(mode==='project'&&['ArrowRight','ArrowLeft'].includes(e.key)){
    e.preventDefault();step(e.key==='ArrowRight'?1:-1);
  }
});
window.addEventListener('factory-ready',()=>{ready=true;motion.hidden=!['factory','cell','project'].includes(mode);});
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
  if(!['factory','cell','project'].includes(mode))return;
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
