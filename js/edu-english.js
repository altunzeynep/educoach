/* EduEnglish 33: standalone practice with device-local progress. */
(() => {
  "use strict";
  const levels = ["A1","A2","B1","B2"];
  const bank = window.EduEnglishWords;
  if (!bank || levels.some(l => !Array.isArray(bank[l]) || bank[l].length < 4)) return;
  const labels = {A1:"Başlangıç",A2:"Temel",B1:"Orta",B2:"Orta üstü"};
  const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const shuffle = list => {const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  const keyOf = (l,w) => l+":"+w[0];
  const storageKey = scope => "eduenglish31:"+scope;
  function read(scope) {
    try {const p=JSON.parse(localStorage.getItem(storageKey(scope))||"{}");return p && typeof p==="object"&&!Array.isArray(p)?p:{};}catch(_){return {};}
  }
  function mastery(p,l,w) {const item=p[keyOf(l,w)];const n=item?.streak;return Number.isInteger(n)&&n>0&&!item.review?2:0;}
  function wrong(p,l,w) {return p[keyOf(l,w)]?.review===true && mastery(p,l,w)<2;}
  function record(p,l,w,correct) {
    const streak=correct?2:0;
    p[keyOf(l,w)]={streak,review:!correct};
    return streak;
  }
  function counts(p,l){return {mastered:bank[l].filter(w=>mastery(p,l,w)===2).length,review:bank[l].filter(w=>wrong(p,l,w)).length,total:bank[l].length};}
  function deckFor(p,l,mode){const due=shuffle(bank[l].filter(w=>wrong(p,l,w)));const pending=shuffle(bank[l].filter(w=>!wrong(p,l,w)&&mastery(p,l,w)<2));return Object.freeze((mode==="review"?due:[...pending,...due,...shuffle(bank[l].filter(w=>mastery(p,l,w)===2))]).slice(0,10));}
  const scopeForUser=()=>typeof DB!=="undefined"&&DB.currentUser?.id?"user:"+DB.currentUser.id:(window.EduGuest40?.englishName?"guest:nick:"+window.EduGuest40.englishName.toLocaleLowerCase("tr-TR").normalize("NFC"):"guest");
  const mountState=new WeakMap();
  function mount(host,scope) {
    if(mountState.get(host)===scope)return;
    mountState.set(host,scope);
    let p=read(scope),level=levels.includes(p.__level)?p.__level:(levels.find(l=>counts(p,l).mastered<bank[l].length)||"B2"),mode="",deck=[],pos=0,correct=0,attempts=0,answered=false,storageOK=true;
    const paint=html=>{host.innerHTML='<section class="ee31">'+html+'</section>';};
    const bind=(selector,fn)=>host.querySelectorAll(selector).forEach(el=>el.addEventListener("click",()=>fn(el)));
    function save(){try{const value=JSON.stringify(p);localStorage.setItem(storageKey(scope),value);storageOK=localStorage.getItem(storageKey(scope))===value;}catch(_){storageOK=false;}}
    const storageNotice=()=>storageOK?'<p class="ee31-note">İlerlemen bu cihazda'+((scope==="guest"||scope.startsWith("guest:nick:"))?" misafir olarak":" hesabına özel")+' saklanır. Bulut senkronizasyonu yok.</p>':'<p role="status" class="ee31-note">Cihazda kayıt yapılamadı. Bu oturumdaki ilerleme geçici.</p>';
    const speak=w=>{if(!("speechSynthesis" in window)||typeof SpeechSynthesisUtterance==="undefined"){const s=host.querySelector("[data-ee-audio-status]");if(s)s.textContent="Sesli okuma bu cihazda desteklenmiyor.";return;}try{window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(w);u.lang="en-US";u.rate=.85;u.onerror=()=>{const s=host.querySelector("[data-ee-audio-status]");if(s)s.textContent="Sesli okuma kullanılamadı.";};window.speechSynthesis.speak(u);}catch(_){const s=host.querySelector("[data-ee-audio-status]");if(s)s.textContent="Sesli okuma kullanılamadı.";}};
    function home(){
      const c=counts(p,level),last=p["round:"+level],total=levels.reduce((n,l)=>n+counts(p,l).mastered,0);
      paint(`<header class="ee31-hero"><div><span class="ee31-brand">EduEnglish<span>.</span></span><h1>Biraz İngilizce?</h1><p>Kelime öğren, mini oyun oyna. Acele etmeden, kendi hızında.</p></div><img src="assets/images/buddy/buddy-study.png" alt="" onerror="this.hidden=true"></header>
        <div class="ee31-summary"><div><strong>${total}</strong><span>Doğru bilinen kelime</span></div><div><strong>${levels.filter(l=>counts(p,l).mastered===bank[l].length).length}/4</strong><span>Seviye rozeti</span></div></div>
        <h2>Seviyeni seç</h2><div class="ee31-levels">${levels.map(l=>{const x=counts(p,l);return `<button type="button" data-ee-level="${l}" aria-pressed="${l===level}"><span class="ee31-levelname">${l}</span><span>${labels[l]}</span><span class="ee31-meter"><i style="width:${100*x.mastered/x.total}%"></i></span><small>${x.mastered}/${x.total} ${x.mastered===x.total?" · ★ Rozet":""}</small></button>`;}).join("")}</div>
        <div class="ee31-activities"><button type="button" data-ee-mode="quiz"><span class="ee31-symbol">?</span><b>Kelime oyununa başla</b><small>10 kelime · 4 şık · Süre sınırı yok</small></button><button type="button" data-ee-mode="review" ${c.review?"":"disabled"}><span class="ee31-symbol">↻</span><b>Yanlışlarımı tekrar et</b><small>${c.review?c.review+" kelime seni bekliyor":"Henüz tekrar bekleyen kelime yok"}</small></button></div>
        <div class="ee31-foot">${last&&Number.isInteger(last.correct)&&Number.isInteger(last.total)?`<p><b>${level} son tur:</b> ${last.correct}/${last.total} doğru cevap.</p>`:""}<p>Doğru bildiğin kelimeler ilerlemene eklenir. Yanlış kelimeler ayrı tekrar turunda çalışılır. Seviye rozeti kelime setini tamamladığını gösterir; dil yeterlilik belgesi değildir.</p>${storageNotice()}<div class="ee31-links"><a href="https://www.bbc.co.uk/learningenglish" target="_blank" rel="noopener noreferrer">BBC Learning English ↗</a><a href="https://learnenglish.britishcouncil.org/" target="_blank" rel="noopener noreferrer">British Council ↗</a></div></div>`);
      bind("[data-ee-level]",b=>{level=b.dataset.eeLevel;p.__level=level;save();home();});bind("[data-ee-mode]",b=>start(b.dataset.eeMode));
    }
    function start(m){mode=m;deck=deckFor(p,level,m);pos=correct=attempts=0;answered=false;if(!deck.length){home();return;}question();}
    function next(){pos++;answered=false;if(pos>=deck.length)finish();else question();}
    function question(){
      const w=deck[pos];answered=false;
      paint(`<div class="ee31-roundhead"><button type="button" data-ee-home class="ee31-soft">← EduEnglish</button><b>${level} · ${mode==="review"?"Tekrar":"Kelime oyunu"}</b><span>${pos+1}/${deck.length}</span></div>
        <div class="ee31-meter ee31-roundmeter"><i style="width:${100*pos/deck.length}%"></i></div>
        <article class="ee31-word"><span>Bu kelime ne demek?</span><h1 lang="en">${esc(w[0])}</h1><button type="button" class="ee31-listen" data-ee-speak aria-label="Kelimeyi dinle">♪ Dinle</button><small data-ee-audio-status role="status"></small></article>
        <div data-ee-answer></div>`);
      bind("[data-ee-home]",home);bind("[data-ee-speak]",()=>speak(w[0]));
      const area=host.querySelector("[data-ee-answer]");
        const alternatives=shuffle([...new Set(bank[level].filter(x=>x[1]!==w[1]).map(x=>x[1]))]).slice(0,3);
        const options=shuffle([w[1],...alternatives]);
        area.innerHTML=`<div class="ee31-options">${options.map((v,i)=>`<button type="button" data-ee-option="${i}"><span>${"ABCD"[i]}</span>${esc(v)}</button>`).join("")}</div><div data-ee-feedback role="status"></div>`;
        bind("[data-ee-option]",b=>{
          if(answered)return;answered=true;const ok=options[Number(b.dataset.eeOption)]===w[1];attempts++;if(ok)correct++;
          const old=mastery(p,level,w);record(p,level,w,ok);p.__level=level;save();
          host.querySelectorAll("[data-ee-option]").forEach((x,i)=>{x.disabled=true;if(options[i]===w[1])x.classList.add("ee31-correct");else if(x===b)x.classList.add("ee31-wrong");});
          area.querySelector("[data-ee-feedback]").innerHTML=`<div class="ee31-feedback ${ok?"":"ee31-try"}"><div class="ee32-feedback-title">${ok?(old<2&&mastery(p,level,w)===2?"★ İlerlemene eklendi!":"✓ Doğru!"):"Doğru cevap aşağıda · Tekrar listene eklendi."}</div><div class="ee32-meaning"><span lang="en">${esc(w[0])}</span> = ${esc(w[1])}</div><p class="ee32-example" lang="en">${esc(w[2])}</p><small class="ee33-save">${storageOK?"✓ Bu cihazda kaydedildi":"Kayıt yapılamadı; bu oturum geçici."} · ${counts(p,level).mastered}/${bank[level].length} doğru bilinen</small></div><button type="button" data-ee-next class="ee31-main">${pos+1>=deck.length?"Sonucu gör":"Sonraki kelime →"}</button>`;
          bind("[data-ee-next]",next);
        });
    }
    function finish(){
      p["round:"+level]={correct,total:deck.length};p.__level=level;save();
      const c=counts(p,level);const badge=c.mastered===c.total;const nextLevel=levels[levels.indexOf(level)+1];
      paint(`<div class="ee31-result"><span class="ee31-trophy">${badge?"★":"✓"}</span><h1>${badge?level+" kelime rozeti!":"Tur tamamlandı!"}</h1><p>${correct+" / "+attempts+" doğru cevap"}</p><p>${c.mastered} / ${c.total} kelime doğru bilindi · ${c.review} tekrar bekliyor.</p><button type="button" class="ee31-main" data-ee-again>${badge&&nextLevel?nextLevel+" seviyesine geç →":"Bir tur daha"}</button>${c.review?`<button type="button" class="ee31-soft" data-ee-review>Yanlışları tekrar et (${c.review})</button>`:""}<button type="button" class="ee31-soft" data-ee-home>EduEnglish'e dön</button>${storageNotice()}</div>`);
      bind("[data-ee-again]",()=>{if(badge&&nextLevel){level=nextLevel;p.__level=level;save();home();}else start("quiz");});bind("[data-ee-review]",()=>start("review"));bind("[data-ee-home]",home);
    }
    home();
  }
  // Export only pure logic for automated checks, not the user's local data.
  if(typeof module==="object"&&module.exports)module.exports={counts,record,mastery,wrong,deckFor};
  if(typeof document==="undefined")return;
  function enter(){
    if(typeof DB!=="undefined"&&DB.currentUser&&typeof state!=="undefined"&&["student","qa_student"].includes(state.role)){state.page="edu-english";renderApp();return;}
    let dialog=document.getElementById("ee31Guest");
    if(!dialog){
      dialog=document.createElement("dialog");dialog.id="ee31Guest";dialog.setAttribute("aria-label","EduEnglish");
      dialog.innerHTML='<div class="ee31-guestbar"><button type="button" data-ee-close>← Ana sayfaya dön</button><span>EduCoach</span></div><div id="ee31GuestHost"></div>';
      document.body.append(dialog);dialog.querySelector("[data-ee-close]").onclick=()=>dialog.close();
      dialog.addEventListener("close",()=>{dialog.querySelector("#ee31GuestHost").replaceChildren();mountState.delete(dialog.querySelector("#ee31GuestHost"));});
    }
    if(!dialog.open){dialog.showModal();mount(dialog.querySelector("#ee31GuestHost"),scopeForUser());dialog.scrollTop=0;}
  }
  const landingActions=document.querySelector("#landing .ec-hero-actions");
  if(landingActions&&!document.getElementById("ee31Landing")){
    const b=document.createElement("button");b.type="button";b.id="ee31Landing";b.className="ec-button";b.textContent="EduEnglish · Kelime oyna →";b.addEventListener("click",enter);landingActions.append(b);
  }
  if(typeof pageRegistry!=="undefined"&&typeof renderApp==="function"){
    pageRegistry["edu-english"]={title:"EduEnglish",render:()=>'<div id="ee31AppHost"></div>'};
    if(typeof menuConfig!=="undefined")for(const r of ["student","qa_student"]){if(Array.isArray(menuConfig[r])&&!menuConfig[r].some(x=>x[0]==="edu-english"))menuConfig[r].push(["edu-english","EN","EduEnglish"]);}
    const previous=renderApp;
    renderApp=function(...args){const result=previous.apply(this,args);const host=document.getElementById("ee31AppHost");if(host)mount(host,scopeForUser());return result;};
  }
})();
