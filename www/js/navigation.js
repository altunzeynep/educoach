/* Mobile shortcuts use the existing role-specific menu and renderer. */
(() => {
  const nav = document.getElementById('ecMobileNav');
  const paths = {home:'M3 10l9-7 9 7v10H3z M9 20v-7h6v7', tasks:'M5 4h14v16H5z M8 9l2 2 5-5 M8 15h8', book:'M3 4h8v16H3z M13 4h8v16h-8z', chat:'M3 4h18v13H9l-6 4z', user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21v-2a8 8 0 0 1 16 0v2', more:'M4 6h16 M4 12h16 M4 18h16'};
  const short = {dashboard:'Ana sayfa',tasks:'Görevler',lessons:'Dersler',messages:'Mesajlar',notifications:'Profil',tutoring:'Özel ders',questions:'Sorular','teacher-classes':'Sınıflar','parent-students':'Çocuklar','qa-archive':'Arşiv'};
  const icon = id => paths[({dashboard:'home',tasks:'tasks',messages:'chat',notifications:'user'})[id] || 'book'];
  window.EduNavigation = {render(){
    const available=(menuConfig[state.role]||menuConfig.student).filter(x=>x.length>1).map(x=>x[0]);
    const ids=[...new Set([available[0], ...['tasks','teacher-classes','parent-students','qa-archive','messages','notifications'].filter(x=>available.includes(x))])].slice(0,4);
    nav.replaceChildren();
    for(const id of ids){const b=document.createElement('button');b.type='button';b.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon(id)}"/></svg><span>${short[id]||'Panel'}</span>`;if(state.page===id)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{state.page=id;closeSidebar();renderApp();window.scrollTo(0,0)});nav.append(b)}
    const more=document.createElement('button');more.type='button';more.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths.more}"/></svg><span>Menü</span>`;more.onclick=()=>{sidebar.classList.add('open');sidebarOverlay.classList.add('show')};nav.append(more);
  }};
  document.querySelectorAll('[data-select-gate]').forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}}));
  if(!app.classList.contains('hidden'))window.EduNavigation.render();
})();
