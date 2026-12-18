/* App52: Layer onto existing flashcard persistence and existing Buddy homework alerts. */
(() => {
 "use strict";
 if(window.EduBuddy52||typeof renderApp!=="function")return;
 window.EduBuddy52=true;
 const get=id=>document.getElementById(id);
 const list=v=>Array.isArray(v)?v:[];
 const student=()=>typeof DB!=="undefined"&&!!DB.currentUser?.id&&["student","qa_student"].includes(state.role)&&!!get("app")&&!get("app").classList.contains("hidden");
 const now=()=>Date.now();
 const pick=a=>a[Math.floor(Math.random()*a.length)];
 const greetings=[
 "Selam çekirge! Seni görmek güzel. Bugün ne öğreniyoruz?",
 "Hey, çalışma arkadaşım! Hazır mısın?","Hoş geldin! Bugün de birlikte bir şeyler keşfedelim.",
 "Vay, kimler gelmiş! Yeni bir sayfa açmaya hazır mısın?","Geldin ya, gün güzelleşti. Hadi bir küçük adım atalım!",
 "Selam yıldız! Bugün kendine güzel bir yatırım yapıyorsun.","Karga radarım seni yakaladı! Başlayalım mı?",
 "Merhaba meraklı zihin! Bugünün keşfi ne olacak?","Öğrenme ekibinin en tatlı üyesi geldi!",
 "Hey, buradayım! Birlikte ilerlemek daha güzel.","Bir kanat çırpışı kadar küçük bir adım bile değerli.",
 "Hoş geldin kaptan! Bugünün rotasını belirleyelim.","Selam! Kitaplar, kahve ve merak; gerisini hallederiz.",
 "Seni yeniden görmek harika! Kendi hızında devam et.","Bugün yeni bir fırsat, ben de yanındayım!",
 "Merhaba! İlk adım için mükemmel bir gün.","Hadi bakalım çekirge, küçük bir hedef seçelim!",
 "Günaydın demesem de olur; öğrenmenin saati yok.","Koca günün içinden kendine zaman ayırman çok güzel.",
 "Selam kahraman! Bugün dünkü kendinle değil, kendi hedefinle ilgilen."
 ];
 const motivations=[
 "Bir konuyu gerçekten anlamak, onu aceleyle bitirmekten daha değerli.",
 "Her yeni bilgi, yarınki sana küçük bir hediye.",
 "Bir soruyu yanlış yapmak da öğrenmenin bir parçası.",
 "Bugün yaptığın küçük tekrarlar, ileride işini kolaylaştıracak.",
 "Zorlandığında kısa bir ara ver. Dinlenmek de çalışma planının bir parçası.",
 "Hedefine bir anda değil, küçük adımlarla yaklaşıyorsun.",
 "Kendini başka biriyle değil, kendi ilerlemenle değerlendir.",
 "Öğrendiğin bir şeyi kendi cümlenle anlatmayı dene.",
 "Bir önceki hatanı fark etmen bile geliştiğinin göstergesi.",
 "Küçük bir başarıyı kutlamak için büyük bir sınavı bekleme.",
 "Her şeyi bugün bitirmek zorunda değilsin. Önceliklerini seç.",
 "Merakını koru; iyi sorular bazen iyi cevaplardan daha değerlidir.",
 "İyi gidiyorsun! Hazır olduğunda bir sonraki küçük adıma geç.",
 "Bir notu kapatıp ne hatırladığını düşün. Kendine bir şans ver.",
 "Öğrenme düz bir çizgi değil. Kendi ritmini bul."
 ];
 const guides=[
 ["program","Programım","tasks","Günlük veya haftalık görev oluştur, tamamladıklarını işaretle. Programın ilerlemesini ana sayfada görebilirsin.",["program","plan","gorev","takvim"]],
 ["homework","Ödevlerim","student-homework","Öğretmeninin verdiği ödevleri ve teslim tarihlerini Ödevlerim bölümünde görebilirsin.",["odev","teslim"]],
 ["notebook","Defterlerim","notebooks","Defterlerim bölümünde defter aç, sayfanı yaz, çizim ve medya ekle, sonra kaydet.",["defter","not tut","cizim"]],
 ["voice","EduVoice","edu-voice","Notlarını defterden seçebilir, PDF/Word/metin dosyası veya fotoğraf yükleyebilir, metni düzenledikten sonra dinleyebilirsin. Yerel ses paketi gerekebilir.",["eduvoice","sesli","dinle","seslendirme","pdf","fotograf"]],
 ["memory","Öğrenme Hafızası","learning-memory","Bilgi kartı veya yanlış soru oluştur. Önce cevabı zihninden hatırla, sonra göster ve hatırlayıp hatırlamadığını seç. Sonraki tekrar zamanı buna göre ayarlanır.",["hafiza","tekrar","kart","yanlis soru"]],
 ["exams","Denemelerim","exams","Deneme sonuçlarını ve netlerini kaydet. Geçmiş performansını karşılaştır.",["deneme","net","sinav"]],
 ["curriculum","Konu takibi","curriculum","Ders ve konularının öğrenme durumunu işaretleyerek eksiklerini takip et.",["konu","mufredat"]],
 ["stats","Gelişimim","edu-stats","Çalışma kayıtlarını ve istatistiklerini Gelişimim bölümünde inceleyebilirsin.",["istatistik","grafik","gelisim","calisma suresi"]],
 ["world","EduWorld","edu-world","Çalışma ortamını seç, kronometreyi başlat ve bitirdiğinde çalışma oturumunu kaydet.",["edu world","eduworld","odak","kronometre","pomodoro"]],
 ["messages","Mesajlarım","messages","Öğretmenlerinle Mesajlarım bölümünden iletişim kur. Öğretmen veya sınıf bağlantın yoksa önce ilgili bağlantıyı ekle.",["mesaj","ogretmen","soru sor"]],
 ["arena","EduArena","arena-practice","EduArena'da kendi bilgi seviyeni test et ve tekrarlarla geliş.",["eduarena","arena","yarisma","test"]],
 ["english","EduEnglish","edu-english","EduEnglish bölümünde İngilizce alıştırmaları yap.",["eduenglish","ingilizce","kelime"]],
 ["profile","Hesabım","notifications","Profil ve hesap ayarlarından kişisel bilgilerini ve eğitim hedeflerini yönet.",["hesap","profil","sifre","tema"]],
 ["tutoring","Özel ders","tutoring","Özel ders alanında eğitmenleri inceleyebilir ve uygun ders için talep oluşturabilirsin.",["ozel ders","egitmen"]]
 ];
 const norm=s=>String(s||"").toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ı/g,"i");
 const allowed=id=>typeof menuConfig!=="undefined"&&list(menuConfig[state.role]).some(x=>x[0]===id)&&!!pageRegistry[id];
 const go=id=>{if(allowed(id)){state.page=id;renderApp();}};
 const dayKey=d=>[d.getFullYear(),d.getMonth(),d.getDate()].join("-");
 function todayMinutes(sessions,date=new Date()){
   const key=dayKey(date);return list(sessions).reduce((n,s)=>{const d=new Date(s.created_at),v=Number(s.minutes);return Number.isFinite(d.getTime())&&d<=date&&dayKey(d)===key&&Number.isFinite(v)&&v>0?n+v:n;},0);
 }
 function duration(n){n=Math.max(0,Math.round(n));return (n>=60?Math.floor(n/60)+" saat":"")+(n>=60&&n%60?" ":"")+(n%60||n===0?n%60+" dakika":"");}
 const pendingTasks=()=>list(typeof db!=="undefined"?db.tasks:[]).filter(t=>!(t.done??t.is_completed));
 function answer(input){
   const q=norm(input);
   if(!q.trim())return {text:"EduCoach hakkında merak ettiğin bir şey yaz."};
   if(/(kac|ne kadar|bugun|toplam).*(dakika|saat|calis)|(calis).*(kac|ne kadar)/.test(q)){
     if(state.role!=="student"||typeof db==="undefined"||!Array.isArray(db.studySessions))return {text:"Bu hesapta çalışma kayıtlarını şu an göremiyorum."};
     return {text:"Bugün kayıtlı çalışma süren "+duration(todayMinutes(db.studySessions))+". Bu süre yalnızca kaydedilmiş oturumlardan hesaplanır.",route:"edu-stats"};
   }
   if(/(kac|bekleyen|kalan).*(gorev)|(gorev).*(kac|kalan)/.test(q)&&state.role==="student"&&typeof db!=="undefined"&&Array.isArray(db.tasks))return {text:pendingTasks().length+" tamamlanmamış kişisel görevin var.",route:"tasks"};
   if(/(kac|yeni|bildirim).*(odev)|(odev).*(kac|yeni)/.test(q)){
     const badge=get("eb-root")?.querySelector(".eb-alert-count");
     if(state.role==="student"&&badge&&!badge.hidden&&/^\d+$/.test(badge.textContent.trim()))return {text:badge.textContent.trim()+" görülmemiş ödev bildirimin var.",route:"student-homework"};
     return {text:"Güncel ödevlerini Ödevlerim bölümünde görebilirsin. Görülmemiş bildirim sayısını kesin olarak doğrulayamadım.",route:"student-homework"};
   }
   return {text:"Şu anda EduCoach'un kullanımına yardımcı olabiliyorum. Program, defter, ödev, EduVoice, tekrar kartları veya çalışma süresi hakkında sorabilirsin. Bu sorunun cevabını bilmiyorum."};
 }
 // The answer field is index 3; keywords are index 4.
 function ask(input){
   const q=norm(input);
   if(/(kac|ne kadar|bugun|toplam).*(dakika|saat|calis)|(calis).*(kac|ne kadar)|(kac|bekleyen|kalan).*(gorev)|(gorev).*(kac|kalan)|(kac|yeni|bildirim).*(odev)|(odev).*(kac|yeni)/.test(q))return answer(input);
   const g=(/sesli|dinle|eduvoice|pdf|fotograf/.test(q)?guides.find(x=>x[0]==="voice"):null)||guides.find(g=>g[4].some(k=>q.includes(k)));
   if(g){let route=g[2];if(route==="arena-practice"&&!allowed(route))route=["edu-arena","arena"].find(allowed);return {text:g[3],route};}
   return {text:"Bu sorunun cevabını bilmiyorum. Program, defter, ödev, EduVoice, öğrenme hafızası, denemeler veya çalışma sürenle ilgili bir şey sorabilirsin."};
 }
 let owner="",elapsed=0,lastTick=now(),motivated=false,taskIds=null,lastHomework=null,lastMinutes=null,lastDay="",queue=[],notice=null,noticeUntil=0;
 const thresholds=[15,30,60,120,180,240];
 function enqueue(text,route){if(!text||queue.some(x=>x.text===text)||notice?.text===text)return;queue.push({text,route});if(queue.length>8)queue.shift();}
 function safeToNotify(){return !document.hidden&&student()&&!get("ewImmersive")&&(get("modalBackdrop")?.classList.contains("hidden")!==false)&&!get("eb-panel")?.matches(":not([hidden])")&&!document.activeElement?.matches("input,textarea,select,[contenteditable=true]");}
 function closeBubble(){notice=null;noticeUntil=0;get("eb52-bubble")?.remove();}
 function drawBubble(){
   if(!student()){closeBubble();return;}
   if(notice&&now()>noticeUntil)closeBubble();
   if(!notice&&queue.length&&safeToNotify()){notice=queue.shift();noticeUntil=now()+13000;}
   if(!notice||!safeToNotify()){get("eb52-bubble")?.remove();return;}
   if(get("eb52-bubble"))return;
   const root=document.createElement("aside");root.id="eb52-bubble";root.setAttribute("role","status");root.innerHTML='<div class="eb52-bubble-head"><strong>EduBuddy</strong><button type="button" aria-label="Kapat">×</button></div><p></p>';
   root.querySelector("p").textContent=notice.text;root.querySelector("button").onclick=closeBubble;
   if(notice.route&&allowed(notice.route)){const b=document.createElement("button");b.type="button";b.className="eb52-go";b.textContent="Görüntüle →";const route=notice.route;b.onclick=()=>{closeBubble();go(route);};root.append(b);}
   document.body.append(root);
 }
 function resetSession(key){owner=key;elapsed=0;lastTick=now();motivated=false;taskIds=null;lastHomework=null;lastMinutes=null;lastDay="";queue=[];closeBubble();}
 function tick(){
   const t=now(),delta=Math.max(0,Math.min(15000,t-lastTick));lastTick=t;
   if(!student()){if(owner)resetSession("");return;}
   const key=DB.currentUser.id+":"+state.role;
   if(owner!==key){resetSession(key);enqueue(pick(greetings));}
   else if(!document.hidden)elapsed+=delta;
   if(!motivated&&elapsed>=600000){motivated=true;enqueue(pick(motivations));}
   if(state.role==="student"){
     if(typeof db!=="undefined"&&Array.isArray(db.tasks)){
       const tasks=pendingTasks(),ids=new Set(db.tasks.map(t=>String(t.id)).filter(x=>x!=="undefined"&&x!=="null"));
       if(taskIds===null){if(tasks.length)enqueue("Programında "+tasks.length+" tamamlanmamış görev var. Küçük bir tanesiyle başlayalım mı?","tasks");}
       else{const fresh=[...new Set(tasks.map(t=>String(t.id)))].filter(id=>ids.has(id)&&!taskIds.has(id));if(fresh.length)enqueue("Hey çekirge! Programına "+fresh.length+" yeni görev eklendi.","tasks");}
       taskIds=ids;
     }
     const badge=get("eb-root")?.querySelector(".eb-alert-count");
     if(badge){const value=badge.hidden?0:parseInt(badge.textContent,10);if(Number.isFinite(value)){if(value>0&&(lastHomework===null||value>lastHomework))enqueue("Yeni ödev haberim var! "+(badge.textContent.includes("+")?"99'dan fazla":value)+" görülmemiş ödev bildirimin var.","student-homework");lastHomework=value;}}
     if(typeof db!=="undefined"&&Array.isArray(db.studySessions)){
       const d=new Date(),day=dayKey(d),mins=todayMinutes(db.studySessions,d);
       if(day!==lastDay){lastDay=day;lastMinutes=null;}
       if(lastMinutes===null){if(mins>=15)enqueue("Vov! Bugün "+duration(mins)+" çalışmayı kaydetmişsin. Emeğine sağlık!","edu-stats");}
       else if(mins>lastMinutes&&thresholds.some(n=>lastMinutes<n&&mins>=n))enqueue("Harika, bugünkü kayıtlı çalışma süren "+duration(mins)+" oldu!","edu-stats");
       lastMinutes=mins;
     }
   }
   drawBubble();
 }
 function mountChat(){
   if(!student())return;
   const panel=get("eb-panel");
   if(!panel||panel.querySelector(".eb52-chat"))return;
   const box=document.createElement("section");box.className="eb52-chat";
   box.innerHTML='<h3>Buddy’ye sor</h3><small>EduCoach kullanım rehberi</small><div class="eb52-answer" role="status">Neyi merak ediyorsun?</div><form><input type="text" aria-label="EduCoach hakkında soru sor" maxlength="300" placeholder="Bugün ne kadar çalıştım?" required><button type="submit">Sor</button></form><button type="button" class="eb52-route" hidden></button>';
   const field=box.querySelector("input"),result=box.querySelector(".eb52-answer"),button=box.querySelector(".eb52-route");
   box.querySelector("form").onsubmit=e=>{e.preventDefault();const res=ask(field.value);result.textContent=res.text;button.hidden=!res.route||!allowed(res.route);button.textContent="İlgili bölüme git →";button.onclick=()=>go(res.route);};
   const alerts=panel.querySelector(".eb-alert-box");panel.insertBefore(box,alerts||null);
   const guide=get("eb-guide");if(guide)guide.onclick=()=>{const g=guides.find(x=>x[2]===state.page);panel.querySelector(".eb-message").textContent=g?g[3]:"Ben EduBuddy! Programını, defterlerini ve gelişimini takip etmene yardımcı olurum.";};
   const motivate=get("eb-motivate");if(motivate)motivate.onclick=()=>{panel.querySelector(".eb-message").textContent=pick(motivations);};
 }
 function enhanceMemory(){
   if(state.page!=="learning-memory")return;
   const h=get("ecMMBody"),stats=h?.querySelector(".ec-mm-stats"),form=get("ecCardForm"),review=get("ecReview"),archive=get("ecCardArchive");
   if(!h||!stats||!form||!review||!archive||stats.dataset.ec52==="1")return;
   stats.dataset.ec52="1";
   const reviewTitle=[...h.children].find(el=>el.tagName==="H2"&&el.textContent.trim()==="Tekrar sırası");
   const reviewHint=reviewTitle?.nextElementSibling;
   const formTitle=[...h.children].find(el=>el.tagName==="H2"&&el.textContent.trim()==="Yeni bilgi kartı");
   const archiveTitle=[...h.children].find(el=>el.tagName==="H2"&&el.textContent.trim()==="Kart arşivim");
   const top=document.createElement("section");top.className="ec52-review-zone";
   if(reviewTitle){reviewTitle.textContent="Bugünün tekrarı";top.append(reviewTitle);}
   if(reviewHint?.tagName==="P")top.append(reviewHint);top.append(review);stats.after(top);
   const details=document.createElement("details");details.className="ec52-add";details.open=archive.children.length===0;
   const sum=document.createElement("summary");sum.textContent="+ Yeni bilgi kartı";details.append(sum);
   formTitle?.remove();details.append(form);top.after(details);
   const samples=[
     ["Biyoloji · Hücre","Mitokondrinin temel görevi nedir?","Hücresel solunum yoluyla ATP üretmek.","flashcard"],
     ["Matematik · Üslü sayılar","2'nin 3. kuvveti kaçtır?","2 × 2 × 2 = 8.","mistake"],
     ["Coğrafya · Dünya","Gece ve gündüzün oluşmasının nedeni nedir?","Dünya'nın kendi ekseni etrafında dönmesi.","flashcard"]
   ];
   const ex=document.createElement("div");ex.className="ec52-example";ex.innerHTML='<small>Nasıl bir kart hazırlayacağını görmek ister misin?</small><button type="button">Örnek kart doldur</button>';
   ex.querySelector("button").onclick=()=>{const data=pick(samples);if([...form.querySelectorAll("input,textarea")].some(el=>el.value.trim())&&!confirm("Yazdığın taslak yerine örnek kart gelsin mi?"))return;form.elements.subject.value=data[0];form.elements.prompt.value=data[1];form.elements.answer.value=data[2];form.elements.kind.value=data[3];};form.prepend(ex);
   for(const [name,value] of [["subject","Örn. Matematik · Problemler"],["prompt","Hatırlamak istediğin soruyu yaz"],["answer","Kısa ve anlaşılır cevabı yaz"]])form.elements[name].placeholder=value;
   if(archiveTitle&&archive.children.length){const search=document.createElement("input");search.type="search";search.placeholder="Kartlarında ara…";search.className="ec52-search";search.setAttribute("aria-label","Kart arşivinde ara");search.oninput=()=>{const q=norm(search.value);[...archive.children].forEach(row=>row.hidden=!norm(row.textContent).includes(q));};archiveTitle.after(search);}
   const hero=h.closest(".ec-mm")?.querySelector(".ec-mm-hero");if(hero){hero.querySelector("small").textContent="Öğrenme Hafızası";hero.querySelector("h1").textContent="Hatırla. Tekrar et. Pekiştir.";hero.querySelector("p").textContent="Bugünkü kartlarını tamamla, zorlandığın bilgileri yeniden gör. Her tekrar, öğrendiklerini sağlamlaştırır.";}
 }
 let scheduled=false;
 function update(){scheduled=false;mountChat();enhanceMemory();tick();}
 function schedule(){if(!scheduled){scheduled=true;queueMicrotask(update);}}
 const old=renderApp;renderApp=function(...args){const r=old.apply(this,args);schedule();return r;};
 const obs=new MutationObserver(schedule);
 const content=get("content");if(content)obs.observe(content,{childList:true,subtree:true});
 const app=get("app");if(app)obs.observe(app,{attributes:true,attributeFilter:["class","style","data-role"]});
 let interval=setInterval(update,5000);
 document.addEventListener("visibilitychange",()=>{lastTick=now();schedule();});
 window.addEventListener("pagehide",()=>{clearInterval(interval);obs.disconnect();closeBubble();});
 schedule();
 window.EduBuddy52={todayMinutes,duration,ask,greetings,motivations};
})();
