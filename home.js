// Document navigation is independent of the full-screen factory and its gestures.
window.createHome = function createHome({translate, escapeHTML, openProject, navigate}) {
  const {featuredIds,historyIds}=window.portfolioData;
  const home=document.getElementById('home');
  const find=selector=>home.querySelector(selector);
  const toggle=find('#history-toggle'), panel=find('#history'), list=find('#chronology');
  const menu=find('.menu'), nav=find('#nav');
  const icon=id=>`<svg class="ic" aria-hidden="true"><use href="#${id}"/></svg>`;
  let olderFirst=false;
  function expand(show){
    panel.hidden=!show;
    toggle.setAttribute('aria-expanded',String(show));
    toggle.querySelector('span').textContent=show?translate('전체 이력 접기','Hide history'):
      translate(`전체 ${historyIds.length}개 보기`,`All ${historyIds.length} projects`);
  }
  function sort(reverse){
    olderFirst=reverse;
    for(const b of home.querySelectorAll('[data-sort]'))b.setAttribute('aria-pressed',String((b.dataset.sort==='old')===reverse));
    const ids=reverse?[...historyIds].reverse():historyIds;
    for(const id of ids)list.append(find(`[data-open="${id}"]`).parentElement);
  }
  function toggleMenu(show){
    nav.classList.toggle('open',show);
    menu.setAttribute('aria-expanded',String(show));
    menu.setAttribute('aria-label',show?translate('메뉴 닫기','Close menu'):translate('메뉴 열기','Open menu'));
  }
  function render({projects,timeline,questions}){
    const get=id=>projects.find(p=>p.id===id);
    nav.setAttribute('aria-label',translate('포트폴리오 탐색','Navigation'));
    find('.identity-links a[href="#interests"]').setAttribute('aria-label',translate('연구 관심사','Research interests'));
    find('.lang').setAttribute('aria-label',translate('언어','Language'));
    find('.sorter').setAttribute('aria-label',translate('정렬 순서','Order by date'));
    toggleMenu(false);
    const record=({name,role,date,upcoming})=>`<article class="record"><div class="entrytitle">
      <h3>${escapeHTML(name)}</h3><div class="date${upcoming?' upcoming':''}">${date}</div>
      </div><p class="position">${escapeHTML(role)}</p></article>`;
    find('.timeline').innerHTML=[timeline.sl,timeline.automation].map(record).join('');
    find('.education').querySelectorAll('.record').forEach(el=>el.remove());
    find('.education').insertAdjacentHTML('beforeend',[timeline.dgist,timeline.undergraduate].map(record).join(''));
    find('.questions').innerHTML=questions.map(([title,body])=>
      `<article><h3>${escapeHTML(title)}</h3><p>${escapeHTML(body)}</p></article>`).join('');
    const cards=find('.highlights');
    cards.style.setProperty('--columns',featuredIds.length);
    cards.innerHTML=featuredIds.map(get).map(p=>{
      const note=escapeHTML(p.note).replace(/( · | (?=단독 개발))(.+)$/,'<span class="divider">$1</span><span class="follow">$2</span>');
      return `<li><button class="highlight" aria-haspopup="dialog" data-detail="${p.id}">
        <svg class="glyph" viewBox="0 0 80 62" aria-hidden="true"><use href="#icon-${p.id}"/></svg>
        <span class="highlight-title">${escapeHTML(p.shortTitle)}</span>
        <span class="highlight-note">${note}</span>${icon('arrow')}</button></li>`;
    }).join('');
    find('.count').textContent=historyIds.length;
    list.innerHTML=historyIds.map(get).map(p=>`<li>
      <button class="history-row" data-open="${p.id}" aria-haspopup="dialog">
        <span class="when">${p.projectPeriod}</span>
        <span class="history-name">${escapeHTML(p.title)}</span>
        <span class="project-work">${escapeHTML(p.summary)}</span>${icon('next')}
      </button></li>`).join('');
    sort(olderFirst);
    expand(!panel.hidden);
    const stops=window.factoryStops;
    find('#tour-intro').textContent=translate(
      `조립라인을 따라 ${stops.length}개 프로젝트를 둘러보세요. 화면 속 설비와 신호는 이해를 돕기 위한 예시입니다.`,
      `Explore ${stops.length} projects along an assembly line. The equipment and signals are illustrative simulations.`);
    const pitch=48, width=80+pitch*(stops.length-1), x=i=>40+pitch*i;
    const center=x(Math.floor((stops.length-1)/2));
    find('.linework').setAttribute('viewBox',`0 0 ${width} 155`);
    find('#line-stations').innerHTML=`
      <path d="M5-14H${width-5}M5 14H${width-5}M28-22H${width-28}M28 22H${width-28}" stroke="#43576a"/>
      <path d="M5 0H${width-5}" stroke="#638899" stroke-dasharray="4 6"/>
      <g opacity=".72">${stops.map(p=>`<use data-bay="${p.id}" href="#station" x="${x(p.index)}"/>`).join('')}</g>
      <g transform="translate(${center} 0)" stroke="#79e6d4" fill="#79e6d4">
        <rect x="-24" y="-64" width="48" height="128" fill-opacity=".08"/>
        <path d="M-19 5V-5L-13-9H9L18-6V6L9 9H-13Z" fill-opacity=".3"/>
      </g>`;
  }
  function reveal(hash){
    toggleMenu(false);
    if(hash==='history')expand(true);
    if(['home','top',''].includes(hash))window.scrollTo(0,0);
    else find('#'+hash)?.scrollIntoView({block:'start'});
  }
  function bookmark(){
    const button=document.activeElement.closest('#home button, #home a');
    return {
      hash:location.hash.slice(1), y:window.scrollY, expanded:!panel.hidden, olderFirst,
      focus:button?Array.from(home.querySelectorAll('a,button')).indexOf(button):-1
    };
  }
  function restore(mark){
    expand(mark.expanded);
    sort(mark.olderFirst);
    window.scrollTo(0,mark.y);
    home.querySelectorAll('a,button')[mark.focus]?.focus({preventScroll:true});
  }
  menu.addEventListener('click',()=>toggleMenu(!nav.classList.contains('open')));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&nav.classList.contains('open')){toggleMenu(false);menu.focus();}
  });
  document.addEventListener('click',e=>{
    if(!e.target.closest('#home header')&&nav.classList.contains('open'))toggleMenu(false);
  });
  home.addEventListener('click',e=>{
    const link=e.target.closest('a[href^="#"]');
    if(link&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey){
      e.preventDefault();
      toggleMenu(false);
      if(!link.getClientRects().length)menu.focus({preventScroll:true});
      else link.focus({preventScroll:true});
      navigate(link.hash.slice(1));
    }
    const b=e.target.closest('button');
    if(!b)return;
    if(b.dataset.sort)sort(b.dataset.sort==='old');
    if(b.dataset.open||b.dataset.detail){
      b.focus({preventScroll:true});
      openProject(b.dataset.open||b.dataset.detail);
    }
    if(b===toggle||b.id==='fold-history'){
      if(!panel.hidden){
        expand(false);
        if(location.hash==='#history')history.replaceState(null,'','#selected');
        if(b!==toggle){toggle.focus({preventScroll:true});reveal('selected');}
      }else navigate('history');
    }
  });
  return {render,reveal,bookmark,restore};
};
