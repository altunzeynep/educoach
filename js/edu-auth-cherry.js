(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const auth=$("authSection"), container=$("authFormContainer"), selector=$("gateSelectorBox"),
    title=$("authTitle"), subtitle=$("authSubtitle"), roles=$("subRoleButtons"),
    reg=$("registerFields"), form=$("authForm"), password=$("authPassword"), submit=$("authSubmitBtn");
  if(!auth||!container||!selector||!title||!subtitle||!roles||!reg||!form||!password||!submit||container.dataset.ec39) return;
  const shell=container.parentElement, top=shell.firstElementChild, heading=container.firstElementChild;
  if(!top||!heading||!heading.contains(title))return;
  container.dataset.ec39="1";
  shell.classList.add("ec39-shell");top.classList.add("ec39-top");heading.classList.add("ec39-heading");
  const logo=document.createElement("img"); logo.className="ec39-logo";logo.alt="EduCoach";
  logo.src="assets/images/brand/logo-transparent.png";
  logo.addEventListener("error",()=>{logo.src=auth.querySelector(".ec-auth-logo")?.getAttribute("src")||"assets/images/brand/logo.png";},{once:true});
  top.insertBefore(logo,$("backToLanding"));
  const mascot=document.createElement("img");mascot.className="ec39-mascot";mascot.alt="";
  mascot.src=auth.querySelector(".ec-auth-mascot")?.getAttribute("src")||"assets/images/buddy/buddy-welcome.png";
  mascot.addEventListener("error",()=>{mascot.hidden=true;},{once:true});
  heading.insertBefore(mascot,$("changeGateBtn"));
  title.parentElement.append(subtitle);
  const email=$("authEmail");
  if(email){let creds=email.parentElement;while(creds&&creds.parentElement!==form)creds=creds.parentElement;if(creds)creds.classList.add("ec39-credentials");}
  const pwWrap=document.createElement("div");pwWrap.className="ec39-password";
  password.before(pwWrap);pwWrap.append(password);
  const show=document.createElement("button");show.type="button";show.className="ec39-show";show.textContent="Göster";show.setAttribute("aria-pressed","false");show.setAttribute("aria-label","Şifreyi göster");pwWrap.append(show);
  function conceal(){password.type="password";show.textContent="Göster";show.setAttribute("aria-pressed","false");show.setAttribute("aria-label","Şifreyi göster");}
  show.addEventListener("click",()=>{if(password.type==="password"){password.type="text";show.textContent="Gizle";show.setAttribute("aria-pressed","true");show.setAttribute("aria-label","Şifreyi gizle");}else conceal();});
  let lastRegister=null;
  const setText=(el,value)=>{if(el&&el.textContent!==value)el.textContent=value;};
  function sync(){
    const visible=!container.classList.contains("hidden")&&selector.classList.contains("hidden");
    auth.classList.toggle("ec39-form",visible);
    const registering=!reg.classList.contains("hidden");
    if(lastRegister!==registering||!visible){conceal();lastRegister=registering;}
    if(!visible)return;
    setText(title,registering?"Hesap oluştur":"Giriş yap");
    setText(subtitle,roles.hidden?(registering?"Bilgilerini gir ve devam et.":"Hesabınla devam et."):(registering?"Hesap türünü seç":"Hesap türünü seç ve devam et"));
    // Existing submit handler uses the form's real mode. Change displayed copy only.
    if(!submit.disabled)setText(submit,registering?"Hesap oluştur":"Giriş yap");
    setText($("toggleAuthMode"),registering?"Giriş yap":"Hesap oluştur");
    roles.querySelectorAll("[data-pick-role]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.pickRole===$("authRole")?.value)));
  }
  new MutationObserver(sync).observe(container,{attributes:true,attributeFilter:["class"]});
  new MutationObserver(sync).observe(selector,{attributes:true,attributeFilter:["class"]});
  new MutationObserver(sync).observe(reg,{attributes:true,attributeFilter:["class","style"]});
  new MutationObserver(sync).observe(roles,{childList:true,attributes:true,attributeFilter:["hidden"]});
  roles.addEventListener("click",()=>queueMicrotask(sync));
  auth.addEventListener("click",e=>{if(e.target.closest("#backToLanding,#changeGateBtn,#toggleAuthMode"))conceal();});
  window.addEventListener("pageshow",sync);
  sync();
})();
