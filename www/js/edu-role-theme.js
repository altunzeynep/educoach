(() => {
"use strict";
if (window.EduRole46 || typeof pageRegistry === "undefined" || !pageRegistry.dashboard) return;
window.EduRole46 = true;
const arr = v => Array.isArray(v) ? v : [];
const e = v => String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const first = () => String(state.userName || "").trim().split(/\s+/)[0];
const name = v => v?.full_name || v?.name || "Öğrenci";
const date = () => new Date().toLocaleDateString("tr-TR",{weekday:"long",day:"numeric",month:"long"});
const time = n => n>=60 ? Math.floor(n/60)+" sa "+(n%60)+" dk" : n+" dk";
const btn = (id, label, primary=false) => pageRegistry[id] ? `<button type="button" class="btn ${primary?"btn-primary":"btn-light"}" data-page-go="${e(id)}">${e(label)}</button>` : "";
const buddy = '<img class="ec46-buddy" src="assets/images/buddy/buddy-student.png" alt="" decoding="async">';
const empty = s => `<p class="ec46-empty">${e(s)}</p>`;
const head = (title, subtitle, action="") => `<header class="ec46-section-head"><div><h2>${e(title)}</h2><p>${e(subtitle)}</p></div>${action}</header>`;
const tile = (icon,label,value,detail,tone) => `<article class="ec46-stat ${tone}"><span class="ec46-symbol" aria-hidden="true">${icon}</span><small>${e(label)}</small><strong>${e(value)}</strong><p>${e(detail)}</p></article>`;
const panel = (title,subtitle,action,body) => `<article class="ec46-panel">${head(title,subtitle,action)}${body}</article>`;
const greeting = (subtitle) => `<header class="ec46-greeting"><small>${e(date())}</small><h1>Merhaba${first()?", "+e(first()):""}!</h1><p>${e(subtitle)}</p></header>`;
const hero = (title,copy,action,tone="") => `<article class="ec46-hero ${tone}"><div><h2>${e(title)}</h2><p>${e(copy)}</p>${action}</div>${buddy}</article>`;
function weekly(sessions) {
 const days = Array.from({length:7},(_,i)=>{const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-6+i);return {d,m:0};});
 for(const s of arr(sessions)){
  const d=new Date(s.created_at||s.date||s.started_at||"");if(!Number.isFinite(+d))continue;
  d.setHours(0,0,0,0);
  const hit=days.find(x=>+x.d===+d);const n=Number(s.minutes);if(hit&&Number.isFinite(n)&&n>0)hit.m+=n;
 }
 return days.map(x=>({...x,m:Math.round(x.m)}));
}
function chart(days){
 const max=Math.max(60,...days.map(x=>x.m));
 return `<div class="ec46-chart" aria-label="Son yedi günün çalışma süreleri">${days.map(x=>`<div class="ec46-day"><small>${e(time(x.m))}</small><div class="ec46-track"><i style="height:${Math.round(x.m/max*100)}%"></i></div><span>${e(x.d.toLocaleDateString("tr-TR",{weekday:"short"}))}</span></div>`).join("")}</div>`;
}
function parent(){
 const students=arr(db.linkedStudents),active=students.find(s=>String(s.id)===String(db.activeStudentId));
 const pending=arr(db.pendingApprovalStudents);
 const connect='<button type="button" class="btn btn-primary" data-action="link-student">+ Öğrenci bağla</button>';
 const pendingBox=pending.length?panel("Bağlantı istekleri","Öğrenci onayı bekleniyor.","",pending.map(p=>`<div class="ec46-row"><strong>${e(p.student_name||"Öğrenci")}</strong><span>Onay bekliyor</span></div>`).join("")):"";
 const top=greeting("Öğrencinizin eğitim yolculuğunu takip edin.")+hero("Birlikte gelişiyoruz.","Her küçük adım büyük bir ilerlemenin parçası. Öğrencinizin çalışma düzenini ve gelişimini birlikte keşfedin.",btn("messages","Mesajlar"));
 const selector=students.length?`<div class="ec46-tools"><label for="parentStudentSelect">Onaylı öğrenci</label><select id="parentStudentSelect">${students.map(s=>`<option value="${e(s.id)}" ${s===active?"selected":""}>${e(name(s))}</option>`).join("")}</select><button type="button" class="btn btn-light" id="refreshParentDataBtn">↻ Yenile</button><button type="button" class="btn btn-light" data-action="export-report">Haftalık rapor</button>${connect}</div>`:"";
 if(!active) return `<section class="ec46-home">${top}${selector}${pendingBox}${panel("Öğrenci bağlantısı",students.length?"Öğrencinin güncel verilerini yüklemek için yenile.":"Öğrenci onay verdikten sonra bu panelde gelişimini görebilirsiniz.",connect,empty("Henüz görüntülenebilir öğrenci verisi yok."))}</section>`;
 const tasks=arr(db.tasks),notes=arr(db.coachNotes),exams=arr(db.exams),days=weekly(db.studySessions),total=days.reduce((a,x)=>a+x.m,0),done=tasks.filter(t=>t.done===true||t.is_completed===true).length;
 const exam=exams[0],net=exam?.total??exam?.net;
 const study=panel("Haftalık çalışma","Son 7 günün kaydedilmiş odak süreleri.","",chart(days));
 const taskPanel=panel("Görev takibi",done+" / "+tasks.length+" görev tamamlandı",btn("homework-reports","Ödev raporları"),tasks.length?`<div class="ec46-progress"><i style="width:${Math.round(done/tasks.length*100)}%"></i></div>`+tasks.map(t=>`<div class="ec46-row"><div><strong>${e(t.title)}</strong><small>${e(t.tag||t.subject||t.detail||"")}</small></div><span class="ec46-status">${t.done||t.is_completed?"Tamamlandı":"Bekliyor"}</span></div>`).join(""):empty("Kayıtlı görev bulunmuyor."));
 const notePanel=panel("Öğretmen notları","Öğrencinize iletilen değerlendirmeler",btn("coach-notes","Tüm notlar"),notes.length?notes.map(n=>`<div class="ec46-row"><div><strong>${e(n.author||n.author_name||"Eğitmen")}</strong><p>${e(n.text||n.note_text||"")}</p></div></div>`).join(""):empty("Henüz öğretmen notu yok."));
 const examPanel=panel("Deneme geçmişi","Kayıtlı deneme sonuçları",btn("exams","Tüm sonuçlar"),exams.length?exams.map(x=>`<div class="ec46-row"><div><strong>${e(x.name||x.exam_name||"Deneme")}</strong><small>${e(x.date||x.exam_date||"")}</small></div><b>${e(x.total??x.net??"—")} net</b></div>`).join(""):empty("Henüz deneme sonucu girilmemiş."));
 return `<section class="ec46-home">${top}${selector}${pendingBox}<div class="ec46-stats">${tile("◷","Son 7 gün",time(total),"Toplam çalışma süresi","butter")}${tile("✓","Tamamlanan görevler",done+"/"+tasks.length,"Kayıtlı program","rose")}${tile("▥","Son deneme neti",net==null?"—":String(net).replace(".",","),exam?.name||exam?.exam_name||"Sonuç bekleniyor","cream")}</div><div class="ec46-columns">${study}${taskPanel}${notePanel}${examPanel}</div><div class="ec46-tools">${btn("parent-students","Öğrencilerim")}${btn("tutoring","Özel ders bul")}</div></section>`;
}
function teacher(){
 const classes=arr(db.teacherClasses),members=arr(db.classMembers).filter(m=>classes.some(c=>String(c.id)===String(m.class_id)));
 const ids=new Set([...arr(db.teacherStudents).map(s=>s.id),...members.map(m=>m.student_id)].filter(Boolean).map(String));
 const announcements=arr(db.classAnnouncements).filter(a=>classes.some(c=>String(c.id)===String(a.class_id)));
 const course=(c)=>c.name||c.class_name||c.title||"Sınıf";
 const q=arr(db.questions).filter(q=>!q.answer_text&&!q.answer&& !/cevaplandı|çözüldü|answered|resolved/i.test(q.status||""));
 const classesPanel=panel("Sınıflarım","Sınıf yönetimi ve öğrenci takibi",btn("teacher-classes","Tüm sınıflar"),classes.length?classes.map(c=>`<div class="ec46-row"><div class="ec46-classicon">▤</div><div class="ec46-grow"><strong>${e(course(c))}</strong><small>${e(c.description||c.grade_level||"")}</small></div><span>${new Set(members.filter(m=>String(m.class_id)===String(c.id)).map(m=>m.student_id)).size} öğrenci</span></div>`).join(""):empty("Henüz sınıf oluşturmadınız."));
 const studentsPanel=panel("Öğrenci takibi","Ödevler ve öğrenci gelişimi",btn("teacher-students","Öğrencilerim"),arr(db.teacherStudents).length?arr(db.teacherStudents).slice(0,5).map(s=>`<div class="ec46-row"><div><strong>${e(name(s))}</strong><small>${e(s.subject_label||s.grade_level||"")}</small></div></div>`).join(""):empty("Henüz bireysel öğrenci bağlantınız yok."));
 const annPanel=panel("Son duyurular","Sınıflarınıza iletilen duyurular",btn("teacher-classes","+ Duyuru"),announcements.length?announcements.slice(0,4).map(a=>`<div class="ec46-row"><div><strong>${e(a.title||"Duyuru")}</strong><p>${e(a.content||a.body||"")}</p></div></div>`).join(""):empty("Henüz duyuru paylaşılmamış."));
 return `<section class="ec46-home">${greeting("Sınıflarınızı, ödevlerinizi ve öğrencilerinizi tek yerden yönetin.")}${hero("Bugün de ilham ol.","Her öğrenciye yeni bir kapı açıyorsunuz. Öğrenme yolculuklarını birlikte şekillendirin.",btn(pageRegistry["publish-homework"]?"publish-homework":"teacher-students","+ Ödev oluştur",true),"soft")}<div class="ec46-stats">${tile("▤","Sınıflarım",classes.length,"Kayıtlı sınıflar","butter")}${tile("♙","Öğrencilerim",ids.size,"Bağlı öğrenciler","rose")}${tile("?","Soru havuzu",q.length,"Yanıt bekleyen görünen sorular","cream")}</div><div class="ec46-columns">${classesPanel}${studentsPanel}${annPanel}${panel("Hızlı işlemler","Öğretmen çalışma alanı","",`<div class="ec46-actions">${btn("publish-homework","Ödev oluştur")}${btn("teacher-parents","Velilerim")}${btn("messages","Mesajlar")}${btn("coach-notes","Öğretmen notları")}${btn("questions","Soru havuzu")}${btn("homework-reports","Ödev raporları")}</div>`)}</div></section>`;
}
const original=pageRegistry.dashboard.render;
pageRegistry.dashboard.render=function(...args){
 if(state.role==="parent")return parent();
 if(state.role==="teacher")return teacher();
 return original.apply(this,args);
};
document.addEventListener("change",ev=>{
 if(state.role==="parent"&&ev.target?.id==="parentStudentSelect"){
  const selected=arr(db.linkedStudents).find(s=>String(s.id)===String(ev.target.value));
  if(selected)state.selectedManagedStudentId=selected.id;
 }
},true);
if(pageRegistry.tutoring){
 const tut=pageRegistry.tutoring.render;
 pageRegistry.tutoring.render=function(...args){
  const html=tut.apply(this,args);
  if(state.role!=="tutor_seeker")return html;
  const banner=hero("Hedefine birlikte yaklaş.","Sana uygun eğitmeni bul, profilleri incele ve öğrenme hedeflerine uygun bir ders planla.",btn("messages","Mesajlarım"));
  const uid=typeof DB!=="undefined"?DB.currentUser?.id:null;
  const requests=uid?arr(db.tutoringRequests).filter(r=>String(r.student_id)===String(uid)):[];
  const summary=`<div class="ec46-market-summary"><h2>Sana uygun eğitmeni bul.</h2><p>Branş, seviye ve ders seçeneklerine göre eğitmenleri keşfet.</p><small>${requests.length} kayıtlı ders talebin var.</small></div>`;
  const marker='<section class="etc-content">';
  return html.includes(marker)?html.replace(marker,marker+banner+summary):'<section class="ec46-market">'+banner+summary+html+'</section>';
 };
}
})();
