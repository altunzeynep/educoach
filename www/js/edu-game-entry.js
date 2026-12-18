(() => {
 "use strict";
 const $=id=>document.getElementById(id);
 if(window.EduGameEntry42)return;
 const gameData={
   arena:{name:"EduArena",desc:"TYT, AYT, KPSS, LGS ve genel kültür testleriyle kendi rekorunu kır.",note:"Seviyeleri tamamla, yanlışlarını tekrar et. Misafir ilerlemen bu cihazda saklanır.",cta:"Yarışmaya başla",image:"gate-eduarena.png"},
   english:{name:"EduEnglish",desc:"A1–B2 İngilizce kelime testlerine gir, yanlışlarını tekrar et ve kendini geliştir.",note:"E-posta veya şifre gerekmez. Takma adınla başla.",cta:"İngilizceye başla",image:"gate-eduenglish.png"}
 };
 const session={englishName:"",arenaName:""};
 window.EduGuest40=session;
 let current=null,lastName="",dialog;
 function create(){
   if(dialog)return dialog;
   dialog=document.createElement("dialog");dialog.id="ec42GateDialog";dialog.setAttribute("aria-labelledby","ec42GameTitle");
   dialog.innerHTML='<main class="ec42-page"><header class="ec42-header"><button type="button" data-back>← Alan değiştir</button><img src="assets/images/brand/logo-transparent.png" alt="EduCoach" onerror="this.onerror=null;this.src=\'assets/images/brand/logo.png\'"><span></span></header><div class="ec42-content"><div class="ec42-hero"><div><h1 id="ec42GameTitle"></h1><p id="ec42GameDesc"></p></div><img id="ec42GameArt" alt=""></div><section class="ec42-account"><h2>Hesabınla devam et</h2><p>Yeni hesap oluştur veya mevcut hesabına giriş yap.</p><div class="ec42-actions"><button type="button" data-mode="register">Kayıt ol</button><button type="button" data-mode="login">Giriş yap</button></div></section><div class="ec42-or"><span>veya</span></div><form id="ec42GuestForm" class="ec42-guest"><h2>Misafir olarak devam et</h2><p id="ec42Note"></p><label for="ec42Nickname">Oyuncu adın</label><input id="ec42Nickname" required minlength="2" maxlength="20" placeholder="Örn. Kuzgun" autocomplete="off"><small>2–20 karakterlik bir takma ad kullan. Kişisel bilgi yazma.</small><p id="ec42Error" role="status" hidden></p><button type="submit" id="ec42Play"></button></form></div></main>';
   document.body.append(dialog);
   dialog.querySelector("[data-back]").onclick=()=>{close(true);$("changeGateBtn")?.click();};
   dialog.addEventListener("cancel",e=>{e.preventDefault();close(true);$("changeGateBtn")?.click();});
   dialog.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{
     close(false);
     const register=b.dataset.mode==="register", reg=$("registerFields");
     if(reg&&(!reg.classList.contains("hidden"))!==register)$("toggleAuthMode")?.click();
     window.scrollTo(0,0);
   });
   $("ec42GameArt").addEventListener("error",e=>{const img=e.currentTarget;if(!img.dataset.didFallback){img.dataset.didFallback="1";img.src="assets/images/buddy/buddy-success.png";}else img.hidden=true;});
   $("ec42GuestForm").addEventListener("submit",e=>{
     e.preventDefault();if(!current)return;
     const name=$("ec42Nickname").value.trim().replace(/\s+/g," ").normalize("NFC");
     if(name.length<2||name.length>20||!/^[\p{L}\p{N}_ -]+$/u.test(name)||!/\p{L}/u.test(name)){error("2–20 karakterlik bir oyuncu adı seç.");return;}
     if(typeof DB!=="undefined"&&DB.currentUser){error("Misafir oynamak için önce hesabından çık.");return;}
     const key=current,opener=key==="arena"?($("egaLanding")||$("guestStart")):$("ee31Landing");
     if(!opener){error("Oyun modülü henüz yüklenemedi. Sayfayı yenile.");return;}
     lastName=name;close(false);
     if(key==="arena"){
       session.arenaName=name;
       $("changeGateBtn")?.click();
       opener.click();
       const legacyInput=$("egaNickname");if(legacyInput)legacyInput.value=name;
       if(!$("guestArena")||$("guestArena").classList.contains("hidden")){open(key);error("EduArena açılamadı. Sayfayı yenile.");}
     }else{
       session.englishName=name;opener.click();const english=$("ee31Guest");
       if(english?.open){
         const bar=english.querySelector(".ee31-guestbar");if(bar){let player=bar.querySelector(".ec42-player");if(!player){player=document.createElement("span");player.className="ec42-player";bar.append(player);}player.textContent="Misafir · "+name;}
         english.addEventListener("close",()=>{session.englishName="";if(current==="english")open("english");},{once:true});
       }else{session.englishName="";open(key);error("EduEnglish açılamadı. Sayfayı yenile.");}
     }
   });
   return dialog;
 }
 function error(message){const node=$("ec42Error");node.textContent=message;node.hidden=false;}
 function close(reset=false){if(dialog?.open){if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");}if(reset)current=null;updateBack();}
 function updateBack(){
   const back=$("ec42BackToGame"),auth=$("authSection"),area=$("authFormContainer");
   if(back)back.hidden=!current||!!dialog?.open||!auth||auth.classList.contains("hidden")||area?.classList.contains("hidden");
 }
 function open(key){
   if(!gameData[key])return;
   current=key;const d=create(),data=gameData[key];
   $("ec42GameTitle").textContent=data.name;$("ec42GameDesc").textContent=data.desc;$("ec42Note").textContent=data.note;$("ec42Play").textContent=data.cta+" →";$("ec42Error").hidden=true;
   const art=$("ec42GameArt");art.hidden=false;art.dataset.didFallback="";art.src="assets/images/"+data.image;
   $("ec42Nickname").value=lastName;
   if(!d.open){if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");}
   d.scrollTop=0;updateBack();
 }
 window.EduGameEntry42={open,reset:()=>close(true)};
 function init(){
   const area=$("authFormContainer");
   if(area&&!$("ec42BackToGame")){
     const back=document.createElement("button");back.type="button";back.id="ec42BackToGame";back.hidden=true;back.textContent="← Misafir olarak devam et";back.onclick=()=>{if(current)open(current);};area.append(back);
   }
   for(const id of ["changeGateBtn","backToLanding"])$(id)?.addEventListener("click",()=>close(true));
   $("guestBack")?.addEventListener("click",()=>{session.arenaName="";});
   const auth=$("authSection");
   if(auth)new MutationObserver(()=>{if(auth.classList.contains("hidden"))close(true);else updateBack();}).observe(auth,{attributes:true,attributeFilter:["class"]});
 }
 init();
})();
