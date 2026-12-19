(() => {
"use strict";
if(window.EduQA56)return;
const branches=["Matematik","Geometri","Fizik","Kimya","Biyoloji","Türkçe / Edebiyat","Tarih","Coğrafya","İngilizce","Fen Bilimleri","Türkçe"];
const grades=["5-8. Sınıf (LGS)","9. Sınıf","10. Sınıf","11. Sınıf","12. Sınıf","YKS (TYT)","YKS (AYT)","KPSS / DGS","Diğer"];
const qa=()=>["qa_student","qa_coach"].includes(state.role);
const coach=()=>state.role==="qa_coach";
const owner=()=>DB.currentUser?.id;
const profile=()=>DB.currentProfile||{};
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const opts=(list,sel="")=>list.map(b=>'<option '+(b===sel?'selected ':'')+'value="'+esc(b)+'">'+esc(b)+'</option>').join("");
const picture=(path,alt)=>path?'<a data-private-link target="_blank" rel="noopener noreferrer"><img class="ec56-image" data-private-image="'+esc(path)+'" alt="'+esc(alt)+'"></a>':"";
const getBranches=()=>Array.isArray(profile().coach_branches)&&profile().coach_branches.length?profile().coach_branches:String(profile().branches||"").split(",").map(s=>s.trim()).filter(Boolean);
const err=e=>e?.message||String(e);
const rpc=async(name,args)=>{const r=await supabaseClient.rpc(name,args);if(r.error)throw r.error;return r.data;};
const go=page=>{state.page=page;renderApp();};
const page=archive=>'<section id="ec56Qa" class="ec56" data-ec56-archive="'+(archive?"yes":"no")+'"></section>';
const previousQuestions=pageRegistry.questions.render;
pageRegistry.questions.render=()=>qa()?page(false):previousQuestions();
pageRegistry['qa-archive'].render=()=>qa()?page(true):'<p>Bu alan Soru Çözüm hesabına özeldir.</p>';
pageRegistry['qa-public']={title:"Soru Çözüm Havuzu",render:()=>state.role==="student"?page(false):'<p>Bu alan öğrenci hesabına özeldir.</p>'};
const oldDashboard=pageRegistry.dashboard.render;
pageRegistry.dashboard.render=()=>oldDashboard()+(state.role==="student"?'<article class="card ec56-school-shortcut"><div><h3>Soru Çözüm Havuzu</h3><p>Takıldığın soruyu branş koçlarına gönder ve çözümünü takip et.</p></div><button type="button" class="btn btn-light" data-page-go="qa-public">Soru gönder →</button></article>':"");
const prevProfile=pageRegistry.notifications.render;
pageRegistry.notifications.render=()=> (coach()?'<section id="ec56Profile" class="ec56"></section>':"")+prevProfile();
if(!menuConfig.student.some(x=>x[0]==="qa-public"))menuConfig.student.push(["Soru Çözüm"],["qa-public","?","Soru Çözüm Havuzu"]);
let mounted=null;
function mount(root){
 const uid=owner(),role=state.role,isCoach=coach(),archive=root.dataset.ec56Archive==="yes";
 if(!uid)return;
 const unique=()=>root.isConnected&&owner()===uid&&state.role===role;
 let ratingRows=[];
 let rows=[],threads=[],filter="",mode=archive?(isCoach?"solved":"star"):isCoach?"pending":"all",last="",loading=false,busy=0;
 const status=(msg,failed=false)=>{if(unique()){root.querySelector(".ec56-status").textContent=msg;root.querySelector(".ec56-status").classList.toggle("error",failed);}};
 const btn=(label,act,cls="ec56-primary")=>'<button type="button" class="'+cls+'" data-q56="'+act+'">'+label+'</button>';
 root.innerHTML='<header class="ec56-hero"><div><h1>'+ (isCoach?"Soru çözüm merkezi":"Birlikte çözelim.")+'</h1><p>'+(isCoach?"Açık soruları keşfet, bildiğin konularda öğrencilere destek ol.":"Takıldığın soruyu paylaş. Bir branş koçu çözümünü gönderdiğinde burada görebilirsin.")+'</p></div><span class="ec56-mark" aria-hidden="true">'+(isCoach?"✎":"?")+'</span></header>'+
 '<div class="ec56-metrics"><div><strong id="ec56Count">—</strong><span>'+(isCoach?"Açık soru":"Sorularım")+'</span></div><div><strong id="ec56Solved">—</strong><span>Cevaplanan</span></div></div>'+
 (isCoach?'<div class="ec56-coachline"><div><strong>Koç profilim</strong><p>'+esc(getBranches().join(" · ")||"Branşlarını ve tanıtımını ekle.")+'</p></div>'+btn("Profili düzenle","profile","ec56-secondary")+'</div>':
 !archive?'<form class="ec56-card" id="ec56Post"><h2>Yeni soru gönder</h2><div class="ec56-grid"><label>Ders / branş<select name="branch">'+opts(branches)+'</select></label><label>Sınıf / sınav düzeyi<select name="grade">'+opts(grades)+'</select></label></div><label>Sorun<textarea name="text" maxlength="4000" rows="4" placeholder="Takıldığın noktayı yaz…"></textarea></label><label class="ec56-upload">Soru fotoğrafı<input name="image" type="file" accept="image/jpeg,image/png,image/webp"></label><p class="ec56-help">Soru ve varsa fotoğrafı çözüm koçlarıyla paylaşılır. Kişisel bilgi ekleme.</p><button class="ec56-primary" type="submit">Soruyu havuza gönder →</button></form>':"")+
 '<div class="ec56-toolbar"><div><h2>'+(isCoach?"Soru havuzu":"Sorularım")+'</h2><p class="ec56-help">En yeni sorular önce gösterilir.</p></div>'+btn("↻ Yenile","refresh","ec56-secondary")+'</div><div class="ec56-filters"><label>Durum<select id="ec56Mode">'+(isCoach?'<option value="pending">Çözüm bekleyen</option><option value="solved">Çözdüğüm sorular</option><option value="all">Tümü</option>':'<option value="all">Tüm sorularım</option><option value="pending">Çözüm bekleyen</option><option value="solved">Cevaplanan</option><option value="star">Yıldızlı arşiv</option>')+'</select></label><label>Branş<select id="ec56Branch"><option value="">Tüm branşlar</option>'+opts(branches)+'</select></label></div><p class="ec56-status" role="status">Sorular yükleniyor…</p><div id="ec56List"></div>'+
 (isCoach?'<details class="ec56-wallet"><summary>Demo kazanclarim</summary><div id="ec56Wallet">'+(typeof renderCoachWalletCard==="function"?renderCoachWalletCard():"")+'</div></details>':"");
 const list=root.querySelector("#ec56List"),m=root.querySelector("#ec56Mode"),f=root.querySelector("#ec56Branch");
 m.value=mode;
 const answered=q=>q.status==="Cevaplandı"||!!q.solver_id;
 const pending=q=>q.status==="Bekliyor"&&!q.solver_id;
 const dirty=()=>[...root.querySelectorAll("textarea,input[type=text],input[type=file]")].some(e=>e.type==="file"?e.files?.length:e.value.trim());
 const stars=()=>getLocalStars();
 function ratingControls(q) {
    const record=ratingRows.find(r=>r.question_id===q.id);
    if(!record)return "";
    return '<div class="ec56-answer"><small>'+
        (record.rating ? 'Degerlendirmen: '+record.rating+'/5' : 'Cozumu degerlendir')+
        '</small><div style="display:flex;gap:6px;flex-wrap:wrap;">'+
        [1,2,3,4,5].map(n=>btn(n+' &#9733;','rate-'+n,'ec56-secondary')).join("")+
        '</div></div>';
 }
 function draw(){
  if(!unique())return;
  const st=stars();
  root.querySelector("#ec56Count").textContent=isCoach?rows.filter(pending).length:rows.length;
  root.querySelector("#ec56Solved").textContent=rows.filter(answered).length;
  const visible=rows.filter(q=>(!filter||q.branch===filter)&&(mode==="all"||mode==="pending"&&pending(q)||mode==="solved"&&answered(q)&&(!isCoach||q.solver_id===uid)||mode==="star"&&st.has(q.id)));
  list.innerHTML=visible.length?visible.map(q=>{
    const done=answered(q),id=esc(q.id),chat=done&&(q.solver_id===uid||q.user_id===uid);
    return '<article class="ec56-card ec56-question" data-qid="'+id+'"><div class="ec56-tags"><span>'+esc(q.branch||q.subject||"Genel")+'</span><span>'+esc(q.grade_level||"")+'</span><span class="'+(done?"done":"waiting")+'">'+(done?"✓ Cevaplandı":"Çözüm bekliyor")+'</span>'+(!isCoach?btn(st.has(q.id)?"★ Arşivde":"☆ Arşivle","star","ec56-link"):"")+'</div><h3>'+esc(q.question||q.title||"Fotoğraflı soru")+'</h3>'+picture(q.image_url,"Soru fotoğrafı")+
    (done?'<div class="ec56-answer"><strong>'+esc(q.solver_name||"Koç")+' · Çözüm</strong><p>'+esc(q.answer||"")+'</p>'+picture(q.answer_image_url,"Çözüm fotoğrafı")+(!isCoach&&q.solver_id?btn("Koçu tanı","intro","ec56-secondary")+'<div class="ec56-intro"></div>'+ratingControls(q):"")+'</div>':isCoach&&pending(q)?'<div class="ec56-answer"><label>Çözümün<textarea rows="3" maxlength="4000" class="ec56-ans" placeholder="Çözümü adım adım anlat…"></textarea></label><label>Çözüm fotoğrafı<input class="ec56-ansfile" type="file" accept="image/jpeg,image/png,image/webp"></label>'+btn("Çözümü yayınla","solve")+'</div>':"")+
    (chat?'<details class="ec56-chat"><summary>Soru hakkında mesajlaş ('+threads.filter(t=>t.question_id===q.id).length+')</summary><div class="ec56-thread">'+threads.filter(t=>t.question_id===q.id).map(t=>'<div><strong>'+esc(t.sender_name||"Kullanıcı")+'</strong><p>'+esc(t.message)+'</p></div>').join("")+'</div><div class="ec56-send"><input type="text" maxlength="2000" placeholder="Mesajını yaz…">'+btn("Gönder","thread")+'</div></details>':"")+'</article>';
  }).join(""):'<div class="ec56-empty">'+(isCoach&&mode==="pending"?"Şu an bu filtreye uygun açık soru yok. Yeni gelen sorular otomatik güncellenir.":"Bu bölümde henüz soru yok.")+'</div>';
  void hydratePrivateImages();
 }
 async function refresh(force=false){
  if(!unique()||loading||busy||(!force&&dirty()))return;
  loading=true;
  try{
    const [q,t]=await Promise.all([supabaseClient.from("questions").select("*").order("created_at",{ascending:false}),supabaseClient.from("question_threads").select("*").order("created_at",{ascending:true})]);
    if(q.error)throw q.error;if(t.error)throw t.error;if(!unique())return;
    if(isCoach&&profile().role!=="qa_coach")throw Error("Bu hesabın sunucudaki aktif rolü koç değil. Soru Çözüm Koçu hesabıyla giriş yap.");
    if(!force&&dirty())return;
    const next=(q.data||[]).filter(x=>isCoach?(pending(x)||x.solver_id===uid):x.user_id===uid),nextT=t.data||[];
    if(isCoach){
          await loadCoachWalletAndPayouts();
          if(!unique())return;
          const wallet=root.querySelector("#ec56Wallet");
          if(wallet)wallet.innerHTML=renderCoachWalletCard();
        }else{
          const result=await supabaseClient
            .from("demo_coach_earnings")
            .select("question_id,rating")
            .eq("student_id",uid)
            .limit(1000);
          if(!unique())return;
          ratingRows=result.data||[];
        }
        if(!force&&dirty())return;
        const sig=JSON.stringify([next,nextT,ratingRows]);
    if(force||sig!==last){rows=next;threads=nextT;last=sig;const selected=f.value;f.innerHTML='<option value="">Tüm branşlar</option>'+opts([...new Set([...branches,...rows.map(q=>q.branch).filter(Boolean)])],selected);f.value=selected;draw();}
    status("Sorular güncel.");
  }catch(e){status("Sorular yüklenemedi: "+err(e),true);}
  finally{loading=false;}
 }
 function filtered(){if(dirty()){status("Önce yazdığın soru, çözüm veya mesajı gönder; sonra filtreyi değiştir.",true);m.value=mode;f.value=filter;return;}mode=m.value;filter=f.value;draw();}
 m.onchange=filtered;f.onchange=filtered;
 const post=root.querySelector("#ec56Post");
 if(post)post.onsubmit=async e=>{
  e.preventDefault();if(busy||!unique())return;
  const fd=new FormData(post),txt=String(fd.get("text")||"").trim(),file=post.elements.image.files[0],button=post.querySelector("button");
  if(!txt&&!file){status("Soru metni veya fotoğraf eklemelisin.",true);return;}
  busy++;button.disabled=true;button.textContent="Gönderiliyor…";
  try{const image=file?await uploadQuestionImage(file):null;if(!unique())return;await rpc("ec56_qa_post",{p_branch:fd.get("branch"),p_grade:fd.get("grade"),p_text:txt,p_image:image});if(!unique())return;post.reset();mode="all";m.value="all";filter="";f.value="";showToast("Soru koç havuzuna gönderildi.");}
  catch(e){status("Soru gönderilemedi: "+err(e),true);return;}
  finally{busy--;button.disabled=false;button.textContent="Soruyu havuza gönder →";}
  await refresh(true);
 };
 root.onclick=async e=>{
  const b=e.target.closest("[data-q56]");if(!b||!unique())return;
  const action=b.dataset.q56,card=b.closest("[data-qid]"),id=card?.dataset.qid;
  if(action==="profile"){go("notifications");return;}
  if(action==="refresh"){if(dirty()){status("Önce taslağını gönder; yenileme taslağını silmesin.",true);return;}await refresh(true);return;}
  if(action==="star"){const s=stars();s.has(id)?s.delete(id):s.add(id);localStorage.setItem("educoach_stars_"+uid,JSON.stringify([...s]));b.textContent=s.has(id)?"★ Arşivde":"☆ Arşivle";if(mode==="star"&&!s.has(id))card.remove();return;}
  if(busy)return;
  busy++;b.disabled=true;let update=false;
  try{
    if(/^rate-[1-5]$/.test(action)){
          await rpc("ec57_rate_solution",{
            p_question_id:id,
            p_rating:Number(action.slice(5))
          });
          showToast("Degerlendirmen kaydedildi.");
          update=true;
        }
        if(action==="intro"){const p=await rpc("ec56_coach_intro",{p_question:id});if(!unique())return;card.querySelector(".ec56-intro").innerHTML='<strong>'+esc(p.name)+'</strong><p>'+esc(p.education||"")+'</p><p>'+esc((p.branches||[]).join(" · "))+'</p><p>'+esc(p.bio||"Koç henüz tanıtım yazısı eklemedi.")+'</p>';return;}
    if(action==="solve"){const text=card.querySelector(".ec56-ans").value.trim(),file=card.querySelector(".ec56-ansfile").files[0];if(!text&&!file)throw Error("Çözüm açıklaması veya fotoğraf ekle.");const image=file?await uploadQuestionImage(file):null;if(!unique())return;await rpc("solve_question",{p_question_id:id,p_answer:text||"Fotoğraflı çözüm",p_answer_image_url:image});if(!unique())return;card.querySelector(".ec56-ans").value="";card.querySelector(".ec56-ansfile").value="";showToast("Çözüm öğrenciye gönderildi.");update=true;try{await loadCoachWalletAndPayouts();if(unique())root.querySelector("#ec56Wallet").innerHTML=renderCoachWalletCard();}catch{}}
    if(action==="thread"){const input=card.querySelector(".ec56-send input"),message=input.value.trim();if(!message)throw Error("Mesajını yaz.");const r=await supabaseClient.from("question_threads").insert({question_id:id,sender_id:uid,sender_name:profile().full_name,sender_role:profile().role,message});if(r.error)throw r.error;if(!unique())return;input.value="";update=true;showToast("Mesaj gönderildi.");}
  }catch(e){status(err(e),true);}
  finally{busy--;b.disabled=false;}
  if(update){if(!dirty())await refresh(true);else status("Kaydedildi. Diğer taslaklarını gönderdikten sonra liste güncellenecek.");}
 };
 mounted={root,uid,role,page:state.page,refresh,dirty};
 void refresh(true);
}
function mountProfile(root){
 const p=profile(),uid=owner();
 root.innerHTML='<header class="ec56-hero"><div><h1>Koç profilim</h1><p>Öğrencilerin seni ve uzmanlık alanlarını tanısın.</p></div><span class="ec56-mark">✎</span></header><div class="ec56-card"><div class="ec56-toolbar"><div><h2>'+esc(p.full_name||state.userName)+'</h2><p>'+esc(p.education_info||"Eğitim bilgisi eklenmedi.")+'</p><p>'+esc(getBranches().join(" · ")||"Branş seçilmedi.")+'</p></div><button class="ec56-secondary" type="button" id="ec56Edit">Kendimi tanıt / Düzenle</button></div><p>'+esc(p.bio||"Henüz tanıtım yazısı yok.")+'</p><form id="ec56CoachForm" hidden><label> Eğitim / uzmanlık<input name="education" maxlength="200" value="'+esc(p.education_info||"")+'" placeholder="Üniversite, bölüm veya deneyim"></label><label>Kendini tanıt<textarea name="bio" maxlength="1000" rows="5" placeholder="Öğrencilere nasıl yardımcı oluyorsun?">'+esc(p.bio||"")+'</textarea></label><fieldset><legend>Çözüm sunabileceğin branşlar</legend><div class="ec56-checks">'+branches.map(b=>'<label><input type="checkbox" name="branch" value="'+esc(b)+'" '+(getBranches().includes(b)?"checked":"")+'>'+esc(b)+'</label>').join("")+'</div></fieldset><button class="ec56-primary" type="submit">Profili kaydet</button><p class="ec56-status" role="status"></p></form></div>';
 const form=root.querySelector("form");root.querySelector("#ec56Edit").onclick=()=>{form.hidden=!form.hidden;};
 form.onsubmit=async e=>{e.preventDefault();const fd=new FormData(form),b=form.querySelector("button"),status=form.querySelector(".ec56-status");b.disabled=true;
 try{const r=await rpc("ec56_coach_profile",{p_bio:fd.get("bio"),p_education:fd.get("education"),p_branches:fd.getAll("branch")});if(owner()!==uid||!root.isConnected)return;Object.assign(DB.currentProfile,r);showToast("Koç profili güncellendi.");mountProfile(root);}
 catch(e){status.textContent="Kaydedilemedi: "+err(e);status.classList.add("error");}finally{b.disabled=false;}};
}
function enhance(){
 const app=document.getElementById("app");if(!app)return;
 const current=(qa()||state.role==="student"&&state.page==="qa-public")?"yes":"no";
 if(app.dataset.ec56!==current)app.dataset.ec56=current;
 const el=document.getElementById("ec56Qa");if(el&&mounted?.root!==el)mount(el);
 const prof=document.getElementById("ec56Profile");if(prof&&!prof.dataset.ready){prof.dataset.ready="yes";mountProfile(prof);}
}
const prev=renderApp;
renderApp=function(...args){
 if(!document.getElementById("app")?.classList.contains("hidden")&&mounted?.root?.isConnected&&mounted.uid===owner()&&mounted.role===state.role&&mounted.page===state.page){void mounted.refresh(false);return;}
 const result=prev.apply(this,args);enhance();return result;
};
setInterval(()=>{if(!document.hidden&&mounted?.root?.isConnected)void mounted.refresh(false);},12000);
enhance();
window.EduQA56={branches};
})();
