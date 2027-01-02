const {localize,eras}=window.portfolioData;
const $=selector=>document.querySelector(selector);
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const touch=matchMedia('(pointer:coarse)');
let mode='home',active=0,zone=0,ready=false,followed=false;
let lang=new URLSearchParams(location.search).get('lang');
if(!lang)try{lang=localStorage.getItem('portfolio-lang');}catch{}
if(lang!=='en')lang='ko';
const state=window.factoryState={mode,zone,active,paused:reducedMotion.matches,lang};
const tr=(ko,en)=>state.lang==='en'?en:ko;
const themeButtons=document.querySelectorAll('.theme-toggle');
function updateBrowserColor(){
  const light=!is3d(mode)&&document.documentElement.dataset.theme==='light';
  $('meta[name="theme-color"]').content=light?'#ffffff':'#0b1119';
}
function updateThemeLabels(){
  const light=document.documentElement.dataset.theme==='light';
  updateBrowserColor();
  for(const button of themeButtons){
    button.setAttribute('aria-pressed',String(light));
    button.setAttribute('aria-label',tr('라이트 모드','Light mode'));
    button.title=light?tr('다크 모드로 전환','Switch to dark mode'):tr('라이트 모드로 전환','Switch to light mode');
  }
}
function setTheme(theme){
  document.documentElement.dataset.theme=theme;
  updateThemeLabels();
}
for(const button of themeButtons){
  button.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true">
    <g class="sun"><circle cx="12" cy="12" r="4.3"/><path d="M12 1.6v2.3M12 20.1v2.3M1.6 12h2.3M20.1 12h2.3M4.65 4.65l1.62 1.62M17.73 17.73l1.62 1.62M4.65 19.35l1.62-1.62M17.73 6.27l1.62-1.62"/></g>
    <path class="moon" d="M20.8 14.45A9.15 9.15 0 0 1 9.55 3.2 9.05 9.05 0 1 0 20.8 14.45Z"/>
  </svg>`;
  button.addEventListener('click',()=>{
    const theme=document.documentElement.dataset.theme==='light'?'dark':'light';
    setTheme(theme);
    try{localStorage.setItem('portfolio-theme',theme);}catch{}
  });
}
window.addEventListener('storage',e=>{
  if(e.key==='portfolio-theme')setTheme(e.newValue==='light'?'light':'dark');
});

const number=i=>String(i+1).padStart(2,'0');
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const focus=el=>el?.focus({preventScroll:true});
const text=(id,s)=>{document.getElementById(id).textContent=s;};
const aria=(selector,label)=>$(selector).setAttribute('aria-label',label);
const is3d=view=>['road','project','factory'].includes(view);
const phases=[
  ['차체 스캔','Body scan'],['시트','Seats'],['램프 모듈','Lamp modules'],['앞유리','Windshield'],
  ['파노라마 루프','Panoramic roof'],['도어','Doors'],['측면 유리·미러','Side glass & mirrors'],
  ['테일게이트','Liftgate'],['앞바퀴','Front wheels'],['뒷바퀴','Rear wheels'],
  ['범퍼 장착','Bumper fitting'],['최종 검사','Final inspection']
];
const stops=window.factoryStops=eras.flatMap((era,zone)=>era.projects.map((id,order)=>{
  const size=id==='water'?.725:id==='plc-ai'?.9:1.04;
  const baseY=id==='plc-ai'||id==='water'?.012:.676;
  return {id,zone,era:era.id,order,x:5.75*(order-(era.projects.length-1)/2),size,baseY};
}));
for(const [index,p] of stops.entries())Object.assign(p,{index,isExit:index===stops.length-1});
const portfolio=$('#portfolio'), dialog=$('#project-dialog'), content=$('#dialog-content');
const card=$('#station-card'), stage=$('#scene-viewport'), cellMap=$('#cell-map');
const lineMap=$('#line-map'), bayMap=$('#bay-map'), mapHint=$('#map-hint');
const buildStage=$('#build-stage'), back=$('#factory-back'), motion=$('#motion-toggle');
const projectBack=$('#project-back'), projectNext=$('#project-next'), explore=$('#station-open');
const cue=$('#scroll-cue'), roadCue=$('#road-cue'), sequence=$('#sequence');
const home=window.createHome({translate:tr,escapeHTML,openProject,navigate});
const viewport=matchMedia('(max-aspect-ratio: 1/1), (max-width: 650px) and (min-height: 501px)');
function frame(){
  state.portrait=viewport.matches;
  portfolio.classList.toggle('portrait',state.portrait);
}
frame();
window.addEventListener('resize',frame);

let returnFocus=null, homeMark=null;
function renderDialog(p){
  dialog.dataset.id=p.id;
  text('dialog-index',p.label);
  const facts=[...p.meta,[tr('사용 기술','Tools'),p.stack.join(' · ')]];
  content.innerHTML=`
    <h2 id="dialog-title">${escapeHTML(p.title)}</h2>
    <p class="dialog-summary">${escapeHTML(p.summary)}</p>
    <h3>${tr('담당 업무','My role')}</h3>
    <ul class="project-description contributions">${p.tasks.map(item=>`<li>${escapeHTML(item)}</li>`).join('')}</ul>
    <dl>${facts.map(([key,value])=>`<div><dt>${escapeHTML(key)}</dt><dd>${escapeHTML(value)}</dd></div>`).join('')}</dl>
    <ol class="system-flow" aria-label="${tr('작업 흐름','Project workflow')}">
      ${p.flow.map((label,i)=>`<li><small aria-hidden="true">${number(i)}</small>${escapeHTML(label)}</li>`).join('')}
    </ol>
    ${p.links.length?`<div class="project-links">${p.links.map(l=>
      `<a href="${escapeHTML(l.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(l.label)} ↗</a>`).join('')}</div>`:''}
    ${p.hasScene&&!stage.classList.contains('scene-unavailable')?`<a class="inspect-cell" href="#project/${p.id}">${tr('3D에서 보기','Inspect in 3D')} →</a>`:''}`;
}
function openProject(id){
  const p=stops.find(s=>s.id===id);
  if(!p)return;
  returnFocus=document.activeElement;
  renderDialog(p);
  dialog.showModal();
  dialog.scrollTop=0;
  focus(dialog.querySelector('.dialog-close'));
  window.dispatchEvent(new Event('factory-overlay'));
}
dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.altKey||e.ctrlKey||e.metaKey)return;
  // Wrap through the current controls, including links replaced on translation.
  const controls=dialog.querySelectorAll('button:not([disabled]),a[href]');
  const first=controls[0],last=controls[controls.length-1];
  if(document.activeElement===(e.shiftKey?first:last)){
    e.preventDefault();
    (e.shiftKey?last:first).focus();
  }
});
dialog.addEventListener('click',e=>{
  if(e.target.closest('.inspect-cell')){
    e.preventDefault();
    const id=dialog.dataset.id;
    dialog.close();
    // A language change can replace the button saved by the native dialog.
    focus(returnFocus);
    returnFocus=null;
    visit(stops.findIndex(p=>p.id===id));
  }else if(e.target===dialog){
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  }
});
dialog.addEventListener('close',()=>{
  if(dialog.open)return;
  focus(returnFocus);
  returnFocus=null;
  if(is3d(mode))window.dispatchEvent(new Event('factory-resume'));
});

cellMap.style.setProperty('--chapters',eras.map(era=>era.projects.length+'fr').join(' '));
lineMap.style.setProperty('--line-length',stops.length*11);
cellMap.innerHTML=eras.map((_,i)=>`<button data-zone="${i}"><em>${number(i)}</em><strong></strong><span></span></button>`).join('');
const zoneButtons=[...cellMap.children];
sequence.innerHTML=stops.map(p=>`<button data-stop="${p.index}" data-zone="${p.zone}"></button>`).join('');
bayMap.innerHTML=stops.map(p=>`<button data-stop="${p.index}" data-zone="${p.zone}"><span>${number(p.index)}</span></button>`).join('');

function translatePage(){
  const data=localize(state.lang);
  document.documentElement.lang=state.lang;
  updateThemeLabels();
  window.portfolioProjects=data.projects;
  const projects=new Map(data.projects.map(p=>[p.id,p]));
  // Scene objects retain references to the stops while the language changes.
  for(const p of stops){
    const row=data.timeline[p.era];
    Object.assign(p,projects.get(p.id),{eraTitle:row.name,period:row.date,operation:tr(...phases[p.index])});
    const mark=sequence.children[p.index];
    mark.title=p.title;
    mark.setAttribute('aria-label',p.title);
    bayMap.children[p.index].setAttribute('aria-label',tr(p.title+' 공정으로 이동','Open '+p.title+' on Road'));
  }
  for(const [i,era] of eras.entries()){
    const row=data.timeline[era.id],button=zoneButtons[i];
    era.title=row.name;
    era.period=row.date;
    const years=row.date.replace(/\.\d\d/g,'');
    button.querySelector('strong').textContent=years;
    button.querySelector('span').textContent=era.title;
    button.setAttribute('aria-label',years+' · '+era.title+' · '+tr('프로젝트 '+era.projects.length+'개',era.projects.length+' projects'));
  }
  home.render(data);
  for(const b of document.querySelectorAll('.lang [data-lang]'))b.setAttribute('aria-pressed',String(b.dataset.lang===state.lang));
  for(const b of [$('#tour-language'),$('#dialog-language')]){
    b.dataset.lang=tr('en','ko');
    b.textContent=b.dataset.lang.toUpperCase();
    b.setAttribute('aria-label',tr('English','한국어'));
  }
  const role=$('.role [lang='+state.lang+']').textContent;
  document.title='Eonsang Son — '+role;
  $('#portfolio h1').textContent=document.title;
  $('.wordmark span').textContent=role;
  $('.skip-link').textContent=tr('프로젝트 목록 바로가기','Skip to project list');
  text('return-home',tr('← 포트폴리오','← Portfolio'));
  aria('#return-home',tr('포트폴리오로 돌아가기','Return to portfolio'));
  aria('.wordmark',tr('Eonsang Son, 조립라인 처음으로','Eonsang Son, return to the start of Road'));
  aria('.mode-nav',tr('공장 메뉴','Portfolio views'));
  const modes=tr(['조립라인','전체 지도','목록','소개'],['ROAD','OVERVIEW','LIST','ABOUT']);
  document.querySelectorAll('.mode-nav button').forEach((b,i)=>b.textContent=modes[i]);
  aria('#cell-map',tr('경력 구간 선택','Explore a career period'));
  aria('#bay-map',tr('공정 선택','Choose a station on Road'));
  aria('#sequence',tr('프로젝트 이동','Jump to project'));
  aria('#inspection',tr('차량 외관 검사 시뮬레이션','Simulated exterior inspection'));
  aria('.inspection-results',tr('검사 결과, 단위 밀리미터','Inspection results in millimetres'));
  const labels=tr(['측정값','기준 ± 공차','부위','측정값','기준 ± 공차','결과'],
    ['Measured','Nominal ± Tol.','Feature','Measured','Nominal ± Tol.','Result']);
  document.querySelectorAll('.live-dimensions small,.result-head small').forEach((el,i)=>el.textContent=labels[i]);
  $('.dialog-close').textContent=tr('닫기 ×','Close ×');
  aria('.dialog-close',tr('프로젝트 상세 닫기','Close project details'));
  $('#equipment-zoom span').textContent=back.textContent=tr('← 조립라인으로','← Back to Road');
  text('simulation',tr('모의 신호','Simulation'));
  $('#list-title').innerHTML=tr('전체 프로젝트','Project list')+`<span> / ${stops.length}</span>`;
  $('.panel-heading p').textContent=tr('공장 투어 순서','ASSEMBLY LINE ORDER');
  $('#project-list').innerHTML=eras.map(era=>`<section class="career-projects" aria-label="${era.title}">
    <header class="era-heading"><h3>${era.title}</h3><span>${era.period}</span></header>
    ${stops.filter(p=>p.era===era.id).map(p=>`<article class="project-row">
      <button class="project-name" data-project="${p.id}" aria-haspopup="dialog"><span class="list-number">${number(p.index)}</span>
      <h3>${escapeHTML(p.title)}</h3><span class="list-category">${p.projectPeriod}</span></button>
      <button class="locate-project" data-stop="${p.index}" aria-label="${tr('설비 보기','Inspect')} ${escapeHTML(p.title)}"><span>${tr('설비 보기','Inspect')}</span> →</button>
    </article>`).join('')}</section>`).join('');
  $('.about-intro .eyebrow').textContent=tr('소개','ABOUT');
  $('.about-role').textContent=role;
  $('.about-description').textContent=$('.summary [lang='+state.lang+']').textContent;
  $('.about-details').innerHTML=Object.values(data.timeline).map(r=>`<div class="career-row"><span>${r.date}</span>
    <div><h3>${r.name}</h3><p>${r.role}</p></div></div>`).join('')+
    `<div class="about-contact"><a href="https://github.com/fortex66" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    <a href="https://fortex66.tistory.com/" target="_blank" rel="noopener noreferrer">${tr('기술 블로그','Journal')} ↗</a></div>`;
  if(dialog.open){
    const id=dialog.dataset.id;
    if(returnFocus?.dataset.open)returnFocus=$('[data-open="'+id+'"]');
    if(returnFocus?.dataset.detail)returnFocus=$('[data-detail="'+id+'"]');
    if(returnFocus?.dataset.project&&returnFocus!==explore)returnFocus=$('.project-name[data-project="'+id+'"]');
    renderDialog(stops.find(p=>p.id===id));
  }
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button[data-lang]');
  if(!button||button.dataset.lang===state.lang)return;
  const anchor=mode==='home'&&[...document.querySelectorAll('#home section,#career,#home footer')]
    .filter(el=>el.offsetHeight&&el.getBoundingClientRect().top<=120).at(-1);
  const offset=anchor&&anchor.getBoundingClientRect().top;
  state.lang=button.dataset.lang;
  try{localStorage.setItem('portfolio-lang',state.lang);}catch{}
  if(location.search.includes('lang=')){
    const url=new URL(location.href);
    url.searchParams.set('lang',state.lang);
    history.replaceState(history.state,'',url);
  }
  translatePage();
  if(anchor)window.scrollBy(0,anchor.getBoundingClientRect().top-offset);
  if(mode!=='home')renderTour();
  window.dispatchEvent(new Event('factory-language'));
});

function previewBay(i){
  mapHint.dataset.zone=stops[i].zone;
  text('map-phase',number(i)+'  /  '+stops[i].operation);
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

function renderTour(){
  const factory=mode==='factory',detail=mode==='project',road=mode==='road';
  const content=mode==='about'||mode==='list';
  for(const b of document.querySelectorAll('.mode-nav button')){
    if(b.dataset.mode===(detail?'road':mode))b.setAttribute('aria-current','page');
    else b.removeAttribute('aria-current');
  }
  lineMap.hidden=!factory&&!portfolio.hasAttribute('data-driving');
  mapHint.hidden=!factory;
  buildStage.hidden=!road;
  if(road)buildStage.textContent=stops[active].operation;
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
  roadCue.textContent=factory?tr('공정 선택','Select a station'):touch.matches?tr('밀어서 조립 ↑','Swipe to assemble ↑'):tr('스크롤하여 조립 ↓','Scroll to assemble ↓');
  explore.textContent=road?tr('프로젝트 보기','Explore project'):tr('프로젝트 상세','Project notes');
  aria('#identity-canvas',factory?tr('조립라인 전체 지도입니다. 공정을 선택하세요.','Overhead view of the same assembly line. Choose a station to open it on Road.'):
    road?tr('스크롤, 스와이프 또는 방향키로 차량 조립 과정을 이동하세요.','Scroll, swipe or use the arrow keys to assemble the vehicle.'):tr('모의 신호가 표시된 설비 모형','Project model with simulated signals.'));
  $('#detail-actions').hidden=!(road||detail);
  $('#list-panel').hidden=mode!=='list';
  $('#about-panel').hidden=mode!=='about';
  document.body.classList.toggle('content-mode',content);
  if(!detail)$('#signals').hidden=true;
  if(road||detail){
    const p=stops[active];
    card.dataset.project=p.id;
    text('station-category',p.eraTitle+'  /  '+p.projectPeriod);
    text('station-title',p.title);
    text('station-summary',p.caption);
    const count=road?stops.length:eras[zone].projects.length;
    text('position',number(road?active:p.order)+' / '+String(count).padStart(2,'0'));
    const first=p.order===0,last=p.order===count-1;
    projectBack.textContent=first?tr('← 전체 지도','← Overview'):tr('← 이전','← Previous');
    projectNext.textContent=last?tr('전체 지도 →','Overview →'):tr('다음 프로젝트 →','Next project →');
    cue.textContent=touch.matches
      ? (last?tr('아래로 밀어 이전 설비 보기','Swipe down to go back'):tr('밀어서 이동','Swipe to explore'))
      : (last?tr('위로 스크롤하여 이전 설비 보기','Scroll up to go back'):tr('스크롤하여 이동','Scroll to explore'));
    for(const mark of sequence.children){
      mark.hidden=!road&&+mark.dataset.zone!==zone;
      if(+mark.dataset.stop===active)mark.setAttribute('aria-current','step');
      else mark.removeAttribute('aria-current');
    }
  }
  text('status',road||factory?stops[active].title+' · '+stops[active].operation:detail?stops[active].title:mode==='list'?$('#list-title').textContent:$('.about-intro .eyebrow').textContent);
}

const homePaths=['','home','top','career','selected','interests','reach','history'];
history.scrollRestoration='manual';
function route(){
  if(mode==='road')return active?'road/'+stops[active].id:'road';
  if(mode==='factory')return 'overview';
  if(mode==='project')return 'project/'+stops[active].id;
  return mode;
}
function rememberHome(){
  homeMark=home.bookmark();
  history.replaceState({homeMark},'');
}
function show(next,index=active,push=true,delivered=false){
  const leavingHome=mode==='home';
  if(leavingHome&&push)rememberHome();
  if(next!==mode)resetGesture();
  if(is3d(next)){active=index;zone=stops[active].zone;}
  mode=next;
  updateBrowserColor();
  Object.assign(state,{mode,zone,active,delivered});
  portfolio.dataset.mode=mode;
  portfolio.dataset.zone=zone;
  $('#home').hidden=true;
  $('#tour').hidden=false;
  document.documentElement.classList.add('tour-mode');
  if(leavingHome)window.scrollTo(0,0);
  renderTour();
  if(push){
    if(location.hash!=='#'+route())history.pushState({homeMark,active},'','#'+route());
    else if(mode==='factory')history.replaceState({homeMark,active},'');
  }
  window.dispatchEvent(new CustomEvent('factory-mode',{detail:state}));
  if(is3d(mode))loadScene();
}
function showHome(name,mark){
  if(mode!=='home'){
    resetGesture();
    mode=state.mode='home';
    updateBrowserColor();
    portfolio.dataset.mode=mode;
    window.dispatchEvent(new CustomEvent('factory-mode',{detail:state}));
  }
  document.documentElement.classList.remove('tour-mode');
  document.body.classList.remove('content-mode');
  $('#tour').hidden=true;
  $('#home').hidden=false;
  if(mark)home.restore(mark);
  else home.reveal(name);
}
function navigate(name){
  if(!homePaths.includes(name))return show(name==='overview'?'factory':'road',0);
  rememberHome();
  history.pushState(null,'','#'+name);
  showHome(name);
  const section=document.getElementById(name);
  if(section&&name!=='top'){section.tabIndex=-1;focus(section);}
}
$('#return-home').addEventListener('click',()=>{
  const hash=homeMark?.hash||'home';
  history.pushState({homeMark},'','#'+hash);
  showHome(hash,homeMark);
  if(!homeMark||homeMark.focus<0)focus($('.brand'));
});
function followHash(){
  if(dialog.open){returnFocus=null;dialog.close();}
  const hash=location.hash.slice(1);
  const [page,id]=hash.split('/');
  homeMark=history.state?.homeMark||null;
  if(homePaths.includes(hash))return showHome(hash,homeMark);
  const projectId=page==='cell'?eras.find(era=>era.id===id)?.projects[0]:id;
  const project=stops.findIndex(p=>p.id===projectId);
  if(hash==='road')return show('road',0,false);
  if(['cell','road','project'].includes(page)&&project>=0&&hash===page+'/'+id){
    if(page!=='road'&&stage.classList.contains('scene-unavailable'))return showNotesOnly(project);
    return show(page==='project'?'project':'road',project,false);
  }
  if(['projects','list'].includes(hash))return show('list',0,false);
  if(['about','identity','experience','contact'].includes(hash))return show('about',0,false);
  if(['overview','factory'].includes(hash))return show('factory',history.state?.active??active,false);
  history.replaceState(null,'','#home');
  showHome('home');
}
function chooseCell(i){
  const first=stops.findIndex(p=>p.zone===i);
  openBay(first);
}
function showNotesOnly(i){
  // Keep the entire chapter available on browsers without a 3D context.
  show('list',0,false);
  history.replaceState({homeMark},'','#list');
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
  if(mode==="home")return;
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
  if(mode==='home'||dialog.open||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Escape'){
    if(portfolio.hasAttribute('data-inspecting'))document.querySelector('#equipment-zoom').click();
    else if(mode==='project')back.click();
    else if(mode==='road')leaveFactoryDetail();
    else if(mode==='list'||mode==='about')$('#return-home').click();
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
// pushState updates the URL synchronously. Back/forward and external hash
// changes each enter through popstate, without a second scene selection.
window.addEventListener('popstate',followHash);
let loading=false;
async function loadScene(){
  if(ready||loading||stage.classList.contains('scene-unavailable'))return;
  loading=true;
  try {
    const poster=$('#first-frame');
    if(!poster.hasAttribute('src')){
      const source=stage.querySelector('source');
      source.srcset=source.dataset.file;
      poster.src=poster.dataset.file;
    }
    await Promise.race([poster.decode().catch(()=>{}),new Promise(done=>setTimeout(done,300))]);
    if(!is3d(mode))return;
    stage.classList.add('entering');
    const scene=await import(stage.dataset.src);
    if(is3d(mode))scene.startFactory();
  } catch(error){
    console.warn('Failed to load the factory',error);
    window.dispatchEvent(new Event('factory-unavailable'));
  } finally {loading=false;}
}
translatePage();
followHash();
