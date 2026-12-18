(() => {
  "use strict";
  if (window.EduStudent44 || typeof pageRegistry === "undefined" || !pageRegistry.dashboard) return;
  window.EduStudent44 = true;
  const esc = v => escapeHtml(String(v ?? ""));
  const array = a => Array.isArray(a) ? a : [];
  const groups = [
    ["Günlük çalışma", ["dashboard","tasks","student-homework","edu-world","pomodoro"]],
    ["Akademik takip", ["lessons","curriculum","notebooks","notebook-studio","exams","mistake-book","edu-stats","academic-profile","exam-progress"]],
    ["Okul ve iletişim", ["messages","questions","coach-notes","tutoring","qa-archive","announcements"]],
    ["Öğrenme araçları", ["edu-voice","learning-memory"]],
    ["Keşif ve gelişim", ["arena-practice","edu-arena","arena","edu-english","english","arena-online","edu-mentor","edu-career"]],
    ["Hesap", ["notifications","profile","settings"]]
  ];
  const labels = {dashboard:"Ana sayfa",tasks:"Programım","student-homework":"Ödevlerim","edu-world":"Odaklan · EduWorld",exams:"Deneme sonuçlarım","edu-stats":"Çalışma istatistikleri"};
  function organize(items) {
    const unique = new Map();
    for (const x of array(items)) if (Array.isArray(x) && x.length > 1 && !unique.has(x[0])) unique.set(x[0],x);
    const used = new Set();
    const result = [];
    const known = new Set(groups.flatMap(g=>g[1]));
    for (const [title,ids] of groups) {
      if(title === "Keşif ve gelişim") {
        const extras = [...unique.values()].filter(x=>!known.has(x[0]));
        if(extras.length) { result.push(["Diğer araçlar"],...extras);extras.forEach(x=>used.add(x[0])); }
      }
      const entries = ids.filter(id=>unique.has(id) && !used.has(id)).map(id=>{
        used.add(id);const item=unique.get(id);
        return labels[id] ? [id,item[1],labels[id],...item.slice(3)] : item;
      });
      if(entries.length) result.push([title],...entries);
    }
    return result;
  }
  function orderMenu() { if (Array.isArray(menuConfig.student)) menuConfig.student.splice(0,menuConfig.student.length,...organize(menuConfig.student)); }
  const localKey = (d) => {
    const dt = new Date(d);
    if(!Number.isFinite(dt.getTime())) return "";
    return dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");
  };
  function dayBefore(now,n) { const d=new Date(now);d.setDate(d.getDate()-n);return d; }
  function duration(n) { n=Math.max(0,Math.round(n||0)); const h=Math.floor(n/60),m=n%60;return h?(h+" sa"+(m?" "+m+" dk":"")):m+" dk"; }
  function stats(sessions,tasks,now=new Date()) {
    const days = new Map();
    for(const s of array(sessions)){
      const date = new Date(s.created_at);
      const k=localKey(date),n=Number(s.minutes);
      if(k && Number.isFinite(n) && n>0 && date<=now) days.set(k,(days.get(k)||0)+n);
    }
    const today=days.get(localKey(now))||0, yesterday=days.get(localKey(dayBefore(now,1)))||0;
    const week=Array.from({length:7},(_,i)=>days.get(localKey(dayBefore(now,6-i)))||0);
    let streak=0, start=today>0?0:1;
    while(days.has(localKey(dayBefore(now,start+streak))))streak++;
    const total=array(tasks).length,done=array(tasks).filter(t=>t.done??t.is_completed).length;
    return {today,yesterday,week,weekly:week.reduce((a,b)=>a+b,0),streak,total,done,ever:[...days.values()].some(n=>n>0)};
  }
  const modules = [
    [["tasks"],"📅","Programım","Günlük ve haftalık hedeflerini planla.","green"],
    [["student-homework"],"✏️","Ödevlerim","Öğretmenin verdiği ödevleri takip et.","orange"],
    [["lessons"],"📚","Derslerim","Derslerini ve müfredatını incele.","blue"],
    [["notebooks","notebook-studio"],"📓","Defterlerim","Not al, çiz ve tekrar et.","pink"],
    [["exams"],"📊","Denemelerim","Netlerini kaydet ve gelişimini gör.","blue"],
    [["curriculum"],"▤","Konu takibi","Eksik konularını belirle, ilerlemeni izle.","purple"],
    [["mistake-book"],"✎","Yanlış soru defteri","Hatalarını yeniden çöz.","yellow"],
    [["edu-stats"],"🌱","Gelişimim","Çalışma istatistiklerini incele.","green"],
    [["messages"],"💬","Mesajlarım","Öğretmenlerinle iletişim kur.","pink"],
    [["questions"],"❔","Öğretmene soru sor","Takıldığın sorular için destek al.","purple"],
    [["coach-notes"],"📝","Öğretmen notları","Geri bildirimlerini incele.","orange"]
  ];
  const extras = [
    [["arena-practice","edu-arena","arena"],"🏆","EduArena","Testlerle kendine meydan oku.","yellow"],
    [["edu-english","english"],"Aa","EduEnglish","Kelime pratiği yap ve kendini geliştir.","blue"],
    [["edu-mentor"],"◇","EduMentor","Hedeflerine yönelik rehberliği keşfet.","purple"],
    [["edu-career"],"◎","EduCareer","Gelecekteki meslekleri keşfet.","green"],
    [["edu-voice"],"🎧","EduVoice","Notlarını gönder, Buddy sana okusun.","pink"],
    [["learning-memory"],"↻","Öğrenme Hafızası","Bilgilerini tekrar ederek pekiştir.","orange"],
    [["arena-online"],"★","Online yarışmalar","Hesabınla yarışma alanına git.","yellow"],
    [["tutoring"],"✦","Özel ders","İhtiyacına göre eğitmenleri keşfet.","blue"]
  ];
  function junior() {
    let value;try{value=localStorage.getItem("educoach-theme-v1:"+DB.currentUser?.id+":"+state.role);}catch(_){}
    return value?value==="junior":/lgs|ortaokul|^[5-8]$|^[5-8]\s*\.?\s*sınıf/.test(String(DB.currentProfile?.grade_level||"").toLocaleLowerCase("tr-TR"));
  }
  const previous = pageRegistry.dashboard.render;
  function renderDashboard() {
    if(state.role!=="student") return previous.apply(this,arguments);
    const now = new Date(), s=stats(db.studySessions,db.tasks,now);
    const allowed = new Set(array(menuConfig.student).filter(x=>x.length>1).map(x=>x[0]));
    const target = ids=>ids.find(id=>allowed.has(id)&&pageRegistry[id]);
    const go = (ids,copy,cls="jun-start") => {const id=target(ids); return id?'<button type="button" class="'+cls+'" data-page-go="'+esc(id)+'">'+esc(copy)+'</button>':"";};
    const cards=items=>items.map(([ids,icon,title,desc,tone])=>{const id=target(ids);return id?'<button type="button" class="jun-module jun-'+tone+'" data-page-go="'+esc(id)+'"><span class="jun-emoji" aria-hidden="true">'+icon+'</span><span class="ec44-module-copy"><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small></span><span class="ec44-arrow" aria-hidden="true">↗</span></button>':"";}).join("");
    const name=String(state.userName||"Öğrenci").trim().split(/\s+/)[0]||"Öğrenci";
    const firstName=name.charAt(0).toLocaleUpperCase("tr-TR")+name.slice(1);
    const delta=Math.round(s.today-s.yesterday);
    let message,detail;
    if(delta>0 && s.yesterday>0){message="Dünden "+duration(delta)+" daha fazla çalıştın!";detail="Bugünkü emeğin bir adım daha ileri taşıdı.";}
    else if(s.today>0 && !s.yesterday){message="Bugün "+duration(s.today)+" çalıştın!";detail="Yeni bir başlangıç, yeni bir ilerleme.";}
    else if(s.today>0 && delta===0){message="Dünkü çalışma sürene ulaştın!";detail="İstikrarın hedeflerine yaklaşmanı sağlıyor.";}
    else if(s.today>0){message="Bugün "+duration(s.today)+" çalışma kaydettin.";detail="Dün "+duration(s.yesterday)+" çalışmıştın. Kendi ritminde devam et.";}
    else if(s.yesterday>0){message="Dün "+duration(s.yesterday)+" çalıştın.";detail="Bugünkü ilk çalışma oturumuna hazır olduğunda başla.";}
    else{message="Bugün yeni bir başlangıç.";detail="Bir çalışma oturumu kaydet, gelişimini burada takip et.";}
    const badges=[["⭐","İlk adım",s.ever?1:0,1,"İlk çalışma oturumunu kaydet."],["🔥","İstikrar",s.streak,3,"3 günlük çalışma serisi."],["🏅","Odak ustası",s.weekly,300,"7 günde 5 saat çalışma."],["🚀","Planlama yıldızı",s.done,10,"10 kişisel görev tamamla."]];
    const completed=badges.filter(b=>b[2]>=b[3]).length;
    const quotes=["Öğrendiğin her yeni bilgi seni hedeflerine bir adım daha yaklaştırır.","Küçük adımlar, büyük başarıların başlangıcıdır.","Bugün kendine ayırdığın zaman, yarın sana güç verecek.","Her yeni deneme, öğrenmek için yeni bir fırsat."];
    const planPercent=s.total?Math.round(s.done/s.total*100):0;
    const requests=array(db.pendingParentLinks);
    const max=Math.max(...s.week,1);
    return '<section class="ec44-home '+(junior()?'ec-junior-home':'ec44-neutral')+'">'+
      '<header class="jun-greeting"><small>'+esc(now.toLocaleDateString("tr-TR",{weekday:"long",day:"numeric",month:"long"}))+'</small><h1>Merhaba, '+esc(firstName)+'! ✨</h1></header>'+
      (requests.length?'<article class="jun-parent"><h3>Veli bağlantı istekleri</h3><p>Onay verirsen velin çalışma süreni, görevlerini ve deneme sonuçlarını görebilir.</p>'+requests.map(r=>'<div><strong>'+esc(r.parent_name||"Veli")+'</strong><button class="btn btn-primary" data-approve-parent="'+esc(r.id)+'">Onayla</button><button class="btn btn-light" data-reject-parent="'+esc(r.id)+'">Reddet</button></div>').join("")+'</article>':"")+
      '<article class="jun-hero"><div class="jun-hero-copy"><h2>Bugünkü maceran başlıyor!</h2><p>'+esc(quotes[now.getDate()%quotes.length])+'</p>'+go(["edu-world","pomodoro"],"Hadi odaklanalım! →")+'</div><img class="jun-buddy" src="assets/images/buddy/buddy-student.png" alt="EduBuddy"></article>'+
      '<div class="jun-stat-grid"><article class="jun-stat jun-yellow"><span class="jun-emoji" aria-hidden="true">🔥</span><strong>'+s.streak+' gün</strong><small>Çalışma serisi</small></article><article class="jun-stat jun-green"><span class="jun-emoji" aria-hidden="true">⏱️</span><strong>'+duration(s.weekly)+'</strong><small>Son 7 gün çalışma</small></article><article class="jun-stat jun-blue"><span class="jun-emoji" aria-hidden="true">🎯</span><strong>'+s.done+'/'+s.total+'</strong><small>Programım · Tamamlanan görev</small><div class="ec44-progress" role="progressbar" aria-label="Program tamamlanma oranı" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+planPercent+'"><span style="width:'+planPercent+'%"></span></div>'+go(["tasks"],"Programımı aç →","ec44-text-link")+'</article></div>'+
      '<section class="ec44-section"><h2>Çalışma alanım</h2><div class="jun-modules">'+cards(modules)+'</div></section>'+
      '<section class="ec44-insight jun-collection"><div><h2>Gelişimin farkında ol</h2><strong>'+esc(message)+'</strong><p>'+esc(detail)+'</p><div class="ec44-day-totals"><span>Bugün <b>'+duration(s.today)+'</b></span><span>Dün <b>'+duration(s.yesterday)+'</b></span></div>'+go(["edu-stats"],"İstatistiklerimi gör →","ec44-text-link")+'</div><div class="ec44-week"><h3>Son 7 gün</h3><div class="ec44-bars">'+s.week.map((n,i)=>'<div class="ec44-bar" aria-label="'+esc(dayBefore(now,6-i).toLocaleDateString("tr-TR",{weekday:"long"}))+': '+duration(n)+'"><small>'+duration(n)+'</small><div class="ec44-bar-track"><i style="height:'+Math.round(n/max*100)+'%"></i></div><span>'+esc(dayBefore(now,6-i).toLocaleDateString("tr-TR",{weekday:"short"}))+'</span></div>').join("")+'</div></div></section>'+
      '<section class="jun-collection ec44-section"><div class="ec44-section-head"><h2>Başarı koleksiyonum</h2><span>'+completed+'/'+badges.length+' kazanıldı</span></div><div class="jun-badges">'+badges.map(([icon,title,n,goal,desc])=>{const earned=n>=goal;return '<article class="jun-badge '+(earned?"earned":"locked")+'"><span aria-hidden="true">'+icon+'</span><strong>'+esc(title)+'</strong><small>'+esc(desc)+'</small><div class="ec44-progress" role="progressbar" aria-label="'+esc(title)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.min(100,Math.round(n/goal*100))+'"><span style="width:'+Math.min(100,Math.round(n/goal*100))+'%"></span></div><small>'+ (earned?"✓ Kazanıldı":(goal===300?duration(n)+" / 5 sa":Math.min(goal,n)+"/"+goal))+'</small></article>';}).join("")+'</div></section>'+
      '<section class="ec44-section ec44-explore"><h2>Keşfet ve geliş</h2><div class="jun-modules">'+cards(extras)+'</div></section></section>';
  }
  pageRegistry.dashboard.render=renderDashboard;
  orderMenu();
  function organizeDesktop() {
    const nav=document.getElementById("ecPortalNav");
    if(!nav)return;
    const nodes=new Map();
    nav.querySelectorAll("[data-portal-go]").forEach(b=>{if(!nodes.has(b.dataset.portalGo))nodes.set(b.dataset.portalGo,b);});
    const logout=nav.querySelector("[data-portal-logout]"),home=nodes.get("dashboard"),account=nodes.get("notifications");
    const menus=organize([...nodes].map(([id,b])=>[id,"",b.textContent]));
    const titles={"Günlük çalışma":"Plan & odak","Akademik takip":"Akademik","Okul ve iletişim":"İletişim","Öğrenme araçları":"Öğrenme","Keşif ve gelişim":"Keşfet","Diğer araçlar":"Diğer","Hesap":"Hesap"};
    nav.replaceChildren();
    if(home)nav.append(home);
    let detail=null,dropdown=null;
    for(const item of menus) {
      if(item.length===1){
        detail=document.createElement("details");const summary=document.createElement("summary");summary.textContent=titles[item[0]]||item[0];
        dropdown=document.createElement("div");dropdown.className="ec-portal-dropdown";detail.append(summary,dropdown);
        // Bind the current element, not the loop's mutable detail.
        const current=detail;
        current.addEventListener("toggle",()=>{if(current.open)nav.querySelectorAll("details[open]").forEach(d=>{if(d!==current)d.open=false;});});
        continue;
      }
      const id=item[0],b=nodes.get(id);
      if(!b||id==="dashboard"||id==="notifications")continue;
      if(detail&&!detail.isConnected)nav.append(detail);
      if(dropdown)dropdown.append(b);
      if(state.page===id)detail?.classList.add("ec-current-group");
    }
    const spacer=document.createElement("div");spacer.className="ec-portal-spacer";nav.append(spacer);
    if(account)nav.append(account);if(logout)nav.append(logout);
  }
  const prior=renderApp;
  renderApp=function(...args){
    if(state.role==="student")orderMenu();
    const result=prior.apply(this,args);
    if(state.role==="student")organizeDesktop();
    return result;
  };
  if(!document.getElementById("app")?.classList.contains("hidden")&&state.role==="student")renderApp();
  window.EduStudent44={stats,organize};
})();
