(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const welcome = $("ecCherryWelcome");
  if (welcome) {
    welcome.querySelectorAll("[data-cw-demo], .ec-cw-guests, [data-cw-play]").forEach(el=>el.hidden=true);
    welcome.querySelectorAll("[data-cw-auth]").forEach(el=>{
      el.textContent=el.dataset.cwAuth==="register"?"Hesap oluştur":"Giriş yap";
    });
  }
  const auth=$("authSection"), selector=$("gateSelectorBox"), root=$("app");
  if (!auth || !selector || !root) return;
  const school=selector.querySelector('[data-select-gate="school"]');
  const grid=school?.parentElement;
  if (!school || !grid) return;
  grid.classList.add("ec37-gates");
  const heading=selector.querySelector("h2"), subtitle=selector.querySelector("p");
  if (heading) heading.textContent="Hangi alanda devam etmek istersin?";
  if (subtitle) subtitle.textContent="Kullanmak istediğin alanı seç.";
  const cards=[
    ["school","Akademik Takip","Öğrenci, veli ve öğretmenler için. Ders programını düzenle, dijital defterlerinde not tut, ödevlerini ve deneme netlerini takip et.","study","gate-akademik.png","buddy-study.png","▤","Akademik alana devam et"],
    ["tutoring","Özel Ders","İhtiyacın olan branş ve seviyede eğitmenleri keşfet, özel ders talebi oluştur. Eğitmensen profilini oluşturup ders ilanı verebilirsin.","tutor","gate-ozelders.png","buddy-welcome.png","✦","Özel derse devam et"],
    ["qa","Soru Çözüm","Çözemediğin sorunun fotoğrafını paylaş, gelen açıklamaları incele ve önemli soruları arşivle. Eğitmen veya koç olarak da sorulara çözüm sunabilirsin.","question","gate-sorucezum.png","buddy-thinking.png","?","Soru çözümüne devam et"],
    ["arena","EduArena","Sınav ve konu seç, karışık sorular çöz. Seviyeleri tamamla, yanlışlarını tekrar et ve kendi rekorunu geliştir.","arena","gate-eduarena.png","buddy-success.png","★","Yarışmalara devam et"],
    ["english","EduEnglish","A1'den B2'ye kadar İngilizce kelimeleri çoktan seçmeli oyunlarla çalış. Örnek cümleleri incele, yanlışlarını tekrar et ve ilerlemeni takip et.","english","gate-eduenglish.png","buddy-student.png","Aa","İngilizceye devam et"]
  ];
  let pending=null;
  function normalGate(){ window.EduGameEntry42?.reset();
    pending=null;
    const roles=$("subRoleButtons"); if(roles) roles.hidden=false;
  }
  function goGame(key){
    school.click(); // Existing school gate, student role, and auth form.
    pending=key;
    const roles=$("subRoleButtons"), badge=$("selectedGateBadge");
    if(roles) roles.hidden=true;
    if(badge) badge.textContent=key==="arena"?"EduArena":"EduEnglish"; window.EduGameEntry42?.open(key);
  }
  for (const [id,title,detail,tone,custom,img,mark,cta] of cards) {
    let card=selector.querySelector('[data-select-gate="'+id+'"]');
    if(!card){
      card=document.createElement("button");
      card.type="button";
      card.className="gate-card";
      card.addEventListener("click",()=>goGame(id));
      grid.append(card);
    }else{
      if(id==="arena"||id==="english"){card.addEventListener("click",e=>{e.preventDefault();e.stopImmediatePropagation();goGame(id);},true);}else{card.addEventListener("click",normalGate,true);}
      card.addEventListener("keydown",e=>{
        if(e.key==="Enter"||e.key===" "){e.preventDefault();card.click();}
      });
    }
    card.classList.add("ec37-gate","ec37-"+tone);
    card.innerHTML='<span class="ec37-visual ec38-fallback" aria-hidden="true"><span class="ec37-object">'+mark+'</span><img alt=""></span><strong>'+title+'</strong><p>'+detail+'</p><span class="ec38-cta">'+cta+' <span aria-hidden="true">→</span></span>';
    const image=card.querySelector("img"), art=card.querySelector(".ec37-visual");
    let customImage=true;
    image.addEventListener("load",()=>{if(art)art.classList.toggle("ec38-fallback",!customImage);});
    image.addEventListener("error",()=>{if(customImage){customImage=false;image.src="assets/images/buddy/"+img;}else image.hidden=true;});
    image.src="assets/images/"+custom;
  }
  $("changeGateBtn")?.addEventListener("click",normalGate);
  $("backToLanding")?.addEventListener("click",normalGate);
  welcome?.addEventListener("click",e=>{if(e.target.closest("[data-cw-auth]"))normalGate();},true);
  const sync=()=>auth.classList.toggle("ec37-choose",!selector.classList.contains("hidden"));
  new MutationObserver(sync).observe(selector,{attributes:true,attributeFilter:["class"]});
  sync();
  // Forward to existing game after genuine sign-in. Never create or alter an account role.
  if(typeof renderApp==="function"&&typeof pageRegistry!=="undefined"&&typeof state!=="undefined"){
    const prev=renderApp;
    renderApp=function(...args){
      if(pending&&!root.classList.contains("hidden")&&typeof DB!=="undefined"&&DB.currentUser){
        const requested=pending;normalGate();
        const target=requested==="arena"?"arena-practice":"edu-english";
        if(["student","qa_student"].includes(state.role)&&pageRegistry[target])state.page=target;
        else if(typeof showToast==="function")showToast("Bu etkinlik öğrenci hesabına özeldir.");
      }
      return prev.apply(this,args);
    };
  }
})();