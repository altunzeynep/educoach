(() => {
  "use strict";
  if(window.EduFinish55)return;
  const crow="assets/images/buddy/edu-buddy-cherry.webp";
  const active=()=>typeof state!=="undefined"&&["student","parent"].includes(state.role)&&document.getElementById("app")&&!document.getElementById("app").classList.contains("hidden");
  let lastStudio=null,seq=0;
  function repaint(){
    if(!active())return;
    const app=document.getElementById("app"),content=document.getElementById("content");
    if(app.dataset.ec55Page!==state.page)app.dataset.ec55Page=state.page;
    if(!content)return;
    // Only the role dashboard and in-app Buddy images, never student uploads or logos.
    const images=[...content.querySelectorAll("img.jun-buddy,img.ec46-buddy,img.ec-buddy,img[src*='assets/images/buddy/buddy-'],img[src='assets/images/mascot.png']"),
      ...document.querySelectorAll("#eb-toggle img,#eb-alert-toggle img")];
    for(const img of images){
      if(img.getAttribute("src")!==crow){img.removeAttribute("srcset");img.setAttribute("src",crow);}
    }
    content.querySelectorAll(".nb-legacy-link,[data-page-go='notebook-legacy']").forEach(b=>{if(!b.classList.contains("ec55-archive-link"))b.remove();});
    if(state.role==="student"&&state.page==="notebook-studio"){
      const studio=content.querySelector("#np200");
      if(studio&&lastStudio!==studio){
        lastStudio=studio;const revision=++seq,id=state.activeNotebookId,owner=DB.currentUser?.id;
        // Preserve records from older versions that have no numbered digital page.
        if(id&&owner&&typeof fetchNotebookPages==="function"){
          void (async()=>{
            try{
              const rows=await fetchNotebookPages(id);
              const valid=()=>revision===seq&&studio.isConnected&&active()&&state.role==="student"&&state.page==="notebook-studio"&&state.activeNotebookId===id&&DB.currentUser?.id===owner;
              if(!valid())return;
              const old=rows.filter(n=>n.page_number==null||Number(n.page_number)<1);
              if(!old.length)return;
              const b=document.createElement("button");b.type="button";b.className="btn btn-light ec55-archive-link";b.textContent="Arşivlenmiş notlar ("+old.length+")";
              b.onclick=()=>{if(!valid())return;db.notebookPages=old;state.page="notebook-legacy";renderApp();};
              studio.querySelector(".np200-header")?.append(b);
            }catch{ /* Do not interfere with the numbered notebook editor. */ }
          })();
        }
      }
    }else{lastStudio=null;seq++;}
  }
  if(typeof renderApp==="function"){
    const prev=renderApp;
    renderApp=function(...args){const r=prev.apply(this,args);repaint();return r;};
  }
  let queued=false;
  const obs=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;repaint();});});
  obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["src","class","data-role"]});
  repaint();
  window.EduFinish55={repaint};
})();
