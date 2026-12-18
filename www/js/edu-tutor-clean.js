(() => {
"use strict";
if(window.EduTutor48 || typeof pageRegistry==="undefined")return;
window.EduTutor48=true;
const roles=["tutor","tutor_seeker"], active=()=>roles.includes(state.role), seeker=()=>state.role==="tutor_seeker";
const arr=x=>Array.isArray(x)?x:[], esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const norm=x=>String(x??"").trim().toLocaleLowerCase("tr-TR").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");
const uid=()=>DB.currentUser?.id;
const cities="Adana|Adıyaman|Afyonkarahisar|Ağrı|Aksaray|Amasya|Ankara|Antalya|Ardahan|Artvin|Aydın|Balıkesir|Bartın|Batman|Bayburt|Bilecik|Bingöl|Bitlis|Bolu|Burdur|Bursa|Çanakkale|Çankırı|Çorum|Denizli|Diyarbakır|Düzce|Edirne|Elazığ|Erzincan|Erzurum|Eskişehir|Gaziantep|Giresun|Gümüşhane|Hakkâri|Hatay|Iğdır|Isparta|İstanbul|İzmir|Kahramanmaraş|Karabük|Karaman|Kars|Kastamonu|Kayseri|Kırıkkale|Kırklareli|Kırşehir|Kilis|Kocaeli|Konya|Kütahya|Malatya|Manisa|Mardin|Mersin|Muğla|Muş|Nevşehir|Niğde|Ordu|Osmaniye|Rize|Sakarya|Samsun|Siirt|Sinop|Sivas|Şanlıurfa|Şırnak|Tekirdağ|Tokat|Trabzon|Tunceli|Uşak|Van|Yalova|Yozgat|Zonguldak".split("|").sort((a,b)=>a.localeCompare(b,"tr"));
const defaults=()=>({q:"",branch:"",city:"",district:"",level:"",mode:"",min:"",max:"",sort:"recent",requests:false});
let filter=defaults(),owner=null;
function scope(){if(owner!==uid()){owner=uid();filter=defaults();}}
const listings=()=>arr(db.tutoringListings).filter(x=>x.listing_type!=="seeker");
const teacher=x=>x.teacherId||x.teacher_id||x.user_id;
const name=x=>x.teacher_name||x.teacher||x.author_name||"Eğitmen";
const branch=x=>x.subject||x.branch||"";
const level=x=>x.grade_level||x.level||"";
const mode=x=>x.location_type||x.delivery_mode||x.mode||"";
const rate=x=>{let v=x.hourly_rate;if(v==null&&x.price!=null)v=String(x.price).match(/\d+(?:[.,]\d+)?/)?.[0]?.replace(",",".");return v==null||v===""?null:Number(v);};
const unique=xs=>[...new Set(xs.map(x=>String(x??"").trim()).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"tr"));
const option=(label,value,selected)=>`<option value="${esc(value)}" ${value===selected?"selected":""}>${esc(label)}</option>`;
const options=(xs,selected,all="Tümü")=>option(all,"",selected)+xs.map(x=>option(x,x,selected)).join("");
const initials=s=>String(s||"E").trim().split(/\s+/).slice(0,2).map(x=>x.charAt(0).toLocaleUpperCase("tr-TR")).join("");
const money=x=>Number.isFinite(rate(x))?new Intl.NumberFormat("tr-TR").format(rate(x))+" TL / saat":"Ücret belirtilmemiş";
function matches(x,f){
 if(f.q&&!norm([name(x),branch(x),x.bio,x.description,x.headline].join(" ")).includes(norm(f.q)))return false;
 if(f.branch&&norm(branch(x))!==norm(f.branch))return false;
 if(f.city&&norm(x.city)!==norm(f.city))return false;
 if(f.district&&norm(x.district)!==norm(f.district))return false;
 if(f.level&&norm(level(x))!==norm(f.level))return false;
 const m=norm(mode(x)), hybrid=/hibrit|karma/.test(m);
 if(f.mode==="online"&&!(/online|cevrim ici/.test(m)||hybrid))return false;
 if(f.mode==="face"&&!(/yuz yuze/.test(m)||hybrid))return false;
 const p=rate(x);
 if(f.min!==""&&(!Number.isFinite(p)||p<Number(f.min)))return false;
 if(f.max!==""&&(!Number.isFinite(p)||p>Number(f.max)))return false;
 return true;
}
function nav(){return `<nav class="etc-tabs ec48-nav" aria-label="Özel ders menüsü">${[["tutoring",seeker()?"Eğitmenler":"İlanlarım"],["messages","Mesajlar"],["notifications","Profilim"]].map(([id,title])=>`<button type="button" data-page-go="${id}" ${state.page===id?'aria-current="page"':''}>${title}</button>`).join("")}</nav><button type="button" class="ec48-logout" data-etc-logout>Çıkış</button>`;}
function cards(){
 scope();
 const items=listings().filter(x=>matches(x,filter));
 if(filter.sort==="low"||filter.sort==="high")items.sort((a,b)=>{const av=rate(a),bv=rate(b);if(!Number.isFinite(av))return 1;if(!Number.isFinite(bv))return -1;return filter.sort==="low"?av-bv:bv-av});
 const requests=uid()?arr(db.tutoringRequests).filter(r=>String(r.student_id)===String(uid())):[];
 if(filter.requests){
 return `<section class="ec48-requests"><h2>Ders taleplerim</h2>${requests.length?requests.map(r=>{const x=listings().find(l=>String(l.id)===String(r.listing_id));return `<article class="ec48-request"><div><strong>${esc(x?name(x):"Eğitmen")}</strong><small>${esc(x?branch(x):"Özel ders talebi")}</small></div><span>${esc(r.status||"Durum belirtilmemiş")}</span></article>`}).join(""):'<div class="ec48-empty">Henüz kayıtlı ders talebin yok.</div>'}</section>`;
 }
 return `<div class="ec48-results-head"><strong>${items.length} ilan · ${new Set(items.map(x=>teacher(x)).filter(Boolean)).size} eğitmen</strong><span>Özel ders ilanları</span></div><div class="ec48-card-grid">${items.length?items.map(x=>{
 const t=teacher(x),n=name(x),applied=x.applied||requests.some(r=>String(r.listing_id)===String(x.id));
 return `<article class="ec48-listing tutor-card"><div class="ec48-list-head"><div class="ec48-photo" data-ec48-photo="${esc(t)}">${esc(initials(n))}</div><div class="ec48-list-info"><h2>${esc(n)}</h2><strong>${esc(branch(x)||"Özel ders")}</strong><small>${esc([x.city,x.district].filter(Boolean).join(" / ")||"Konum belirtilmemiş")}</small><small>${esc([level(x),mode(x)].filter(Boolean).join(" · ")||"Seviye belirtilmemiş")}</small></div><span class="ec48-price">${esc(money(x))}</span></div>${x.bio||x.description?`<p class="ec48-bio">${esc(x.bio||x.description)}</p>`:""}<div class="ec48-card-actions">${t&&String(t)!==String(uid())?`<button type="button" class="btn ${applied?"btn-light":"btn-primary"}" data-apply-tutoring="${esc(x.id)}" ${applied?"disabled":""}>${applied?"Talep gönderildi":"Ders talebi gönder"}</button><button type="button" class="btn btn-light ec48-msg" data-chat-with="${esc(t)}" data-chat-name="${esc(n)}" title="Mesaj gönder" aria-label="Mesaj gönder">✉</button>`:""}</div></article>`;
 }).join(""):'<div class="ec48-empty">Filtrelere uygun ilan bulunamadı. Filtreleri değiştirerek tekrar deneyebilirsin.</div>'}</div>`;
}
function districts(city){return unique(listings().filter(x=>!city||norm(x.city)===norm(city)).map(x=>x.district));}
const priorCards=typeof renderTutoringCardsHtml==="function"?renderTutoringCardsHtml:null;
if(priorCards)renderTutoringCardsHtml=function(...args){return seeker()&&state.page==="tutoring"?cards():priorCards.apply(this,args);};
const tutoring=pageRegistry.tutoring.render;
pageRegistry.tutoring.render=function(...args){
 if(!seeker())return tutoring.apply(this,args);
 scope(); const xs=listings(),f=filter;
 return `<header class="ec48-local">${nav()}</header><section class="ec48-market"><div class="ec48-pagehead"><h1>Eğitmenler</h1><button type="button" class="btn btn-light" id="ec48Requests">${f.requests?"Eğitmenlere dön":"Ders taleplerim"}</button></div><form id="ec48Filters"><input id="ec48Search" name="q" type="search" placeholder="Branş veya eğitmen ara…" value="${esc(f.q)}" aria-label="Branş veya eğitmen ara"><div class="ec48-market-grid"><aside class="ec48-filters"><header><h2>Filtreler</h2><button type="button" class="ec48-link" id="ec48Clear">Temizle</button></header><label>Branş<select name="branch">${options(unique(xs.map(branch)),f.branch)}</select></label><label>İl<select name="city" id="ec48City">${options(unique([...cities,...xs.map(x=>x.city)]),f.city,"Tüm iller")}</select></label><label>İlçe<select name="district" id="ec48District">${options(districts(f.city),f.district,"Tüm ilçeler")}</select></label><label>Sınıf / seviye<select name="level">${options(unique(xs.map(level)),f.level)}</select></label><label>Ders şekli<select name="mode">${option("Tümü","",f.mode)}${option("Online","online",f.mode)}${option("Yüz yüze","face",f.mode)}</select></label><label>Saatlik ücret (TL)<div class="ec48-pricerange"><input name="min" type="number" min="0" placeholder="Min" aria-label="En düşük ücret" value="${esc(f.min)}"><input name="max" type="number" min="0" placeholder="Max" aria-label="En yüksek ücret" value="${esc(f.max)}"></div></label><button type="submit" class="btn btn-primary">Filtrele</button></aside><div class="ec48-results"><div class="ec48-sort"><label>Sırala <select name="sort">${option("En yeni","recent",f.sort)}${option("En düşük ücret","low",f.sort)}${option("En yüksek ücret","high",f.sort)}</select></label></div><div id="tutoringCardsContainer">${cards()}</div></div></div></form></section>`;
};
function renderResults(){
 const target=document.getElementById("tutoringCardsContainer");if(!target)return;
 target.innerHTML=cards();if(typeof bindTutoringCardEvents==="function")bindTutoringCardEvents();void photos(target);
}
function readFilters(form){const d=new FormData(form);for(const k of ["q","branch","city","district","level","mode","min","max","sort"])filter[k]=String(d.get(k)||"");filter.requests=false;}
const cache=new Map();
async function photos(root){
 const session=uid(); if(!session||!root||!supabaseClient)return;
 const nodes=[...root.querySelectorAll("[data-ec48-photo]")].filter(n=>n.dataset.ec48Photo);
 const ids=unique(nodes.map(n=>n.dataset.ec48Photo)).filter(id=>!cache.has(id));
 if(ids.length){
 try{
 const {data,error}=await supabaseClient.from("edu_tutor_profiles").select("user_id,photo_path").in("user_id",ids).eq("published",true);
 if(!error&&uid()===session){
 for(const id of ids)cache.set(id,null);
 await Promise.all(arr(data).filter(p=>p.photo_path).map(async p=>{const r=await supabaseClient.storage.from("educoach-tutor-photos").createSignedUrl(p.photo_path,120);if(!r.error&&uid()===session)cache.set(p.user_id,{url:r.data?.signedUrl,expires:Date.now()+110000});}));
 }
 }catch(_){}
 }
 if(uid()!==session)return;
 for(const node of nodes){const val=cache.get(node.dataset.ec48Photo);if(!node.isConnected||node.querySelector("img")||!val?.url)continue;if(val.expires<Date.now()){cache.delete(node.dataset.ec48Photo);continue;}const img=document.createElement("img");img.alt="";img.src=val.url;img.onerror=()=>img.remove();node.append(img);}
}
// Preserve actual form controls/events by rearranging elements, not recreating their inputs.
function profileLayout(root){
 const base=root.querySelector("#profileNameInput")?.closest("article"),academic=root.querySelector("#ecAcademicSettings")?.closest("article");
 if(!base||!academic||root.querySelector(".ec48-profile-grid"))return;
 const intro=root.querySelector(".page-intro");if(intro)intro.remove();
 const group=document.createElement("div");group.className="ec48-profile-grid";
 const title=document.createElement("h1");title.className="ec48-page-title";title.textContent="Profilim";
 const personal=document.createElement("h2");personal.textContent="Kişisel bilgiler";base.prepend(personal);
 const avatar=document.createElement("div");avatar.className="ec48-profile-avatar";avatar.textContent=initials(state.userName);personal.after(avatar);
 const settings=base.querySelector(".form-grid");const security=[...base.querySelectorAll(".question-card")];
 const secondary=document.createElement("article");secondary.className="card ec48-security";secondary.innerHTML="<h2>Hesap ayarları</h2>";
 security.forEach(n=>secondary.append(n));
 academic.querySelector("h2").textContent="Eğitim profili";
 academic.querySelector("p")?.remove();
 academic.before(title,group);group.append(base,academic);group.after(secondary);
 const btn=base.querySelector("#updateProfileBtn");if(btn)btn.textContent="Değişiklikleri kaydet";
 if(settings)settings.style.borderBottom="0";
 const save=academic.querySelector("button[type=submit]");if(save)save.textContent="Değişiklikleri kaydet";
}
function messageLayout(root){
 const chat=root.querySelector(".chat-shell"),list=chat?.querySelector(".chat-list");if(!chat||!list||list.querySelector(".ec48-chat-search"))return;
 const intro=root.querySelector(".page-intro");if(intro){intro.querySelector("p")?.remove();}
 const search=document.createElement("input");search.type="search";search.className="ec48-chat-search";search.placeholder="Mesajlarda ara…";search.setAttribute("aria-label","Mesajlarda ara");
 list.prepend(search);
 const partners=[...list.querySelectorAll(".chat-person")];
 partners.forEach(el=>{
 const n=el.dataset.chatName||el.querySelector("strong")?.textContent||"Kullanıcı",id=el.dataset.chatWith;
 const icon=document.createElement("span");icon.className="ec48-chat-avatar";icon.textContent=initials(n);
 const copy=document.createElement("span");copy.className="ec48-chat-copy";
 const strong=el.querySelector("strong"),small=el.querySelector("small");if(strong)copy.append(strong);if(small)copy.append(small);
 const last=arr(db.messages).filter(m=>((m.sender_id===uid()&&m.receiver_id===id)||(m.receiver_id===uid()&&m.sender_id===id))).slice(-1)[0];
 if(small)small.textContent=last?(last.content||"Fotoğraf"):"Sohbeti aç";
 el.prepend(icon,copy);
 });
 search.addEventListener("input",()=>partners.forEach(el=>{el.hidden=!norm(el.textContent).includes(norm(search.value));}));
 const box=chat.querySelector("#chatMessagesBox");if(box)box.scrollTop=box.scrollHeight;
 const hint=chat.querySelector(".chat-head span");if(hint)hint.remove();
 const photo=chat.querySelector(".chat-compose label");if(photo){const input=photo.querySelector("input");photo.textContent="＋";if(input)photo.append(input);photo.title="Fotoğraf ekle";photo.setAttribute("aria-label","Fotoğraf ekle");}
}
function header(root){
 // Keep existing global topbar actions. Move the existing navigation without losing click handlers.
 const bar=document.querySelector("#app .topbar"), actions=bar?.querySelector(".topbar-actions");
 if(!bar||!actions)return;
 const old=bar.querySelector(".ec48-topnav");if(old)old.remove();
 let tabs=root.querySelector(".ec48-nav,.etc-tabs");if(!tabs)return;
 tabs.classList.add("ec48-topnav");tabs.classList.remove("ecpt-tabs");
 const logout=root.querySelector("[data-etc-logout]");
 const wrap=document.createElement("div");wrap.className="ec48-topnav";
 tabs.classList.remove("ec48-topnav");wrap.append(tabs);if(logout)wrap.append(logout);
 actions.before(wrap);
 root.querySelector(".etc-header")?.remove();root.querySelector(".ec48-local")?.remove();
}
let seenUser=null;
const prior=renderApp;
renderApp=function(...args){
 const navOld=document.querySelector("#app .topbar .ec48-topnav");if(navOld)navOld.remove();
 const result=prior.apply(this,args);
 if(!active()||!["tutoring","notifications","messages"].includes(state.page))return result;
 const current=uid();if(seenUser!==current){seenUser=current;cache.clear();}
 const root=document.getElementById("content");if(!root)return result;
 header(root);
 if(state.page==="tutoring"&&seeker()){
 const form=root.querySelector("#ec48Filters");
 if(form){
 form.addEventListener("submit",ev=>{ev.preventDefault();readFilters(form);if(filter.min!==""&&filter.max!==""&&Number(filter.min)>Number(filter.max)){showToast("Minimum ücret maksimumdan büyük olamaz.");return;}renderResults();});
 form.querySelector("#ec48City").addEventListener("change",ev=>{form.querySelector("#ec48District").innerHTML=options(districts(ev.target.value),"","Tüm ilçeler");});
 form.querySelector('[name="sort"]').addEventListener("change",ev=>{filter.sort=ev.target.value;renderResults();});
 form.querySelector("#ec48Clear").onclick=()=>{filter=defaults();renderApp();};
 let timer;form.querySelector("#ec48Search").addEventListener("input",ev=>{clearTimeout(timer);const v=ev.target.value;timer=setTimeout(()=>{if(form.isConnected&&seeker()){filter.q=v;filter.requests=false;renderResults();}},180);});
 root.querySelector("#ec48Requests").onclick=async()=>{
 if(filter.requests){filter.requests=false;renderApp();return;}
 const user=uid();if(!user)return;
 try{const {data,error}=await supabaseClient.from("tutoring_requests").select("*").eq("student_id",user);if(error)throw error;if(uid()!==user||!seeker()||state.page!=="tutoring")return;db.tutoringRequests=arr(data);}catch(err){showToast("Talepler yenilenemedi: "+err.message);}
 if(uid()===user&&seeker()&&state.page==="tutoring"){filter.requests=true;renderApp();}
 };
 void photos(root);
 const cardHost=root.querySelector("#tutoringCardsContainer");
 if(cardHost)new MutationObserver(()=>{if(cardHost.isConnected)void photos(cardHost);}).observe(cardHost,{childList:true});
 }
 }
 if(state.page==="messages")messageLayout(root);
 if(state.page==="notifications"&&seeker())profileLayout(root);
 return result;
};
// Some older data adapters omit geographical fields. Read the actual listing columns
// under the signed-in session and preserve all other data returned by the original adapter.
if(typeof DB.fetchCloudData==="function"){
 const fetchOriginal=DB.fetchCloudData;
 DB.fetchCloudData=async function(...args){
  const user=uid(),result=await fetchOriginal.apply(this,args);
  if(!user||user!==uid()||!roles.includes(state.role)||!result||!arr(result.tutoringListings).length)return result;
  if(result.tutoringListings.every(l=>Object.prototype.hasOwnProperty.call(l,"city")&&Object.prototype.hasOwnProperty.call(l,"district")))return result;
  try{
   const {data,error}=await supabaseClient.from("tutoring_listings").select("id,city,district");
   if(!error&&uid()===user){const locations=new Map(arr(data).map(l=>[String(l.id),l]));for(const l of result.tutoringListings){const found=locations.get(String(l.id));if(found){l.city=found.city;l.district=found.district;}}}
  }catch(_){}
  return result;
 };
}
// Add location fields to the native tutor listing modal. Existing database permissions remain unchanged.
document.addEventListener("click",ev=>{
 if(state.role!=="tutor"||!ev.target.closest('[data-action="new-tutoring"]'))return;
 queueMicrotask(()=>{
 const save=document.getElementById("mSaveTutoring"),bio=document.getElementById("mTutBio");
 if(!save||!bio||document.getElementById("ec48ListingCity"))return;
 const field=bio.closest(".field");if(!field)return;
 const location=document.createElement("div");location.className="field full ec48-location";location.innerHTML=`<label>İl<select id="ec48ListingCity">${options(cities,"","İl seç")}</select></label><label>İlçe<input id="ec48ListingDistrict" maxlength="100" placeholder="Örn. Kadıköy"></label>`;field.before(location);
 save.onclick=async()=>{
 const get=id=>document.getElementById(id)?.value?.trim()||"";
 const subject=get("mTutSubj"),level=get("mTutLevel"),mode=get("mTutMode"),raw=get("mTutPrice"),description=get("mTutBio"),city=get("ec48ListingCity"),district=get("ec48ListingDistrict");
 const hourly_rate=Number(raw),user=uid();
 if(!user||!subject||!description||!Number.isInteger(hourly_rate)||hourly_rate<=0)return showToast("Branş, açıklama ve geçerli ücret girin.");
 if(/yuz yuze|hibrit/i.test(norm(mode))&&(!city||!district))return showToast("Yüz yüze dersler için il ve ilçe seçin.");
 if(district&&!city)return showToast("İlçe için önce il seçin.");
 save.disabled=true;
 try{
 const row={teacher_id:user,teacher_name:state.userName,subject,grade_level:level,location_type:mode,hourly_rate,description};
 if(city)row.city=city;if(district)row.district=district;
 const {error}=await supabaseClient.from("tutoring_listings").insert(row);
 if(error)throw error;if(uid()!==user)return;
 db=await DB.fetchCloudData();closeModal();showToast("Özel ders ilanınız yayında!");renderApp();
 }catch(err){showToast("İlan yayınlanamadı: "+err.message);}finally{save.disabled=false;}
 };
 });
},true);
})();
