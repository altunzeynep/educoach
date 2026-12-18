/* App50: temporarily retire EduMentor and EduCareer in every account.
   No DB calls, no deletion of the original modules. */
(() => {
  "use strict";
  if(window.EduDelivery50) return;
  const retired = new Set(["edu-mentor","edu-career"]);
  const attrs = ["data-page","data-page-go","data-portal-go","data-touch-go","data-mobile-go","data-ec-go","data-nav-page","data-nav-go"];
  const selector = attrs.flatMap(attr=>[...retired].map(id=>'['+attr+'="'+id+'"]')).join(",");
  function filterMenu(items) {
    const result = [];
    let heading = null;
    for(const item of items) {
      if(!Array.isArray(item) || item.length === 0) continue;
      if(item.length === 1) {heading=item;continue;}
      if(retired.has(item[0])) continue;
      if(heading) {result.push(heading);heading=null;}
      result.push(item);
    }
    return result;
  }
  function constrain() {
    if(typeof menuConfig !== "undefined"){
      for(const role of Object.keys(menuConfig)){
        const items = menuConfig[role];
        if(Array.isArray(items)) items.splice(0,items.length,...filterMenu(items));
      }
    }
    if(typeof state !== "undefined" && retired.has(state.page)){
      const items=typeof menuConfig!=="undefined"?(menuConfig[state.role]||menuConfig.student||[]):[];
      const fallback=items.find(x=>x.length>1 && x[0]==="dashboard")||items.find(x=>x.length>1);
      state.page=fallback?.[0]||"dashboard";
    }
  }
  function prune(){
    const root=document.getElementById("app");
    root?.querySelectorAll(selector).forEach(el=>{el.dataset.ec50Retired="1";el.hidden=true;});
    const landing=document.getElementById("landing");
    landing?.querySelectorAll("span").forEach(el=>{
      if(/^(EduMentor|EduCareer|Mentorlar için\.)$/i.test(el.textContent.trim())) el.dataset.ec50Retired="1";
    });
    root?.querySelectorAll("#ecPortalNav details").forEach(el=>{
      if(![...el.querySelectorAll("button")].some(b=>!b.hidden&&!b.matches(selector))) el.hidden=true;
    });
  }
  constrain();
  if(typeof renderApp === "function"){
    const old=renderApp;
    renderApp=function(...args){
      constrain();
      const result=old.apply(this,args);
      prune();
      return result;
    };
  }
  document.addEventListener("click",e=>{
    if(e.target?.closest?.(selector)){
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  prune();
  if(typeof document.getElementById==="function" && !document.getElementById("app")?.classList.contains("hidden") && typeof renderApp==="function")renderApp();
  window.EduDelivery50={filterMenu,constrain};
})();
