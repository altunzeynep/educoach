(() => {
  "use strict";
  if (window.EduRoomClass53) return;
  const $ = id => document.getElementById(id);
  const uid = () => typeof DB !== "undefined" && typeof state !== "undefined" &&
    ["student","qa_student"].includes(state.role) && !$("app")?.classList.contains("hidden") ? DB.currentUser?.id || null : null;
  const key = id => "educoach-reminders53:" + id;
  const localDay = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  const tomorrow = (now = new Date()) => { const d = new Date(now); d.setDate(d.getDate()+1); return localDay(d); };
  function read(id) {
    const v = JSON.parse(localStorage.getItem(key(id)) || "[]");
    return Array.isArray(v) ? v.filter(n=>n && typeof n.text==="string" && typeof n.id==="string" && typeof n.due==="string") : [];
  }
  function save(id,list){ if(uid()!==id) throw Error("Oturum değişti."); localStorage.setItem(key(id),JSON.stringify(list)); }
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  const btn=(text,act,cls="ec53-secondary")=>{const b=el("button",text,cls);b.type="button";b.onclick=act;return b;};
  let owner=null, dismissed=new Set();
  function removeBubble(){ $("ec53-reminder-bubble")?.remove(); }
  function updateNote(id,nid,remove=false){
    const list=read(id); save(id,remove?list.filter(n=>n.id!==nid):list.map(n=>n.id===nid?{...n,done:true}:n));
    refreshNotes(); if($("ec53-reminder-bubble")?.dataset.note===nid)removeBubble();
  }
  function noteList(panel,id){
    const list=panel.querySelector(".ec53-notes"), status=panel.querySelector(".ec53-status");
    list.replaceChildren();
    let notes;
    try{notes=read(id);}catch{status.textContent="Notlara erişilemiyor.";return;}
    if(!notes.length){list.append(el("p","Henüz bir notun yok.","ec53-muted"));return;}
    notes.slice().sort((a,b)=>Number(!!a.done)-Number(!!b.done)||a.due.localeCompare(b.due)).forEach(n=>{
      const row=el("div",undefined,"ec53-note");
      row.append(el("strong",n.text),el("small",n.done?"Tamamlandı": "Hatırlatma: "+n.due.split("-").reverse().join(".")));
      const actions=el("div",undefined,"ec53-actions");
      const action=(remove)=>{try{updateNote(id,n.id,remove);}catch{status.textContent="Değişiklik kaydedilemedi.";}};
      if(!n.done)actions.append(btn("Tamamlandı",()=>action(false)));
      actions.append(btn("Sil",()=>action(true)));
      row.append(actions);list.append(row);
    });
  }
  function mountNotes(host,id,kind){
    if(!host||host.querySelector(".ec53-note-panel"))return;
    const panel=el("section",undefined,"ec53-note-panel");panel.dataset.owner=id;panel.dataset.kind=kind;
    panel.append(el("h2",kind==="buddy"?"Bana söyle, yarın hatırlatayım!":"Kendime not"));
    panel.append(el("p",kind==="buddy"?"Unutmak istemediğin şeyi yaz. Yarın burada seni bekliyor olacak.":"Yarın hatırlamak istediğin bir şeyi yaz. Buddy sana uygulamada hatırlatsın.","ec53-muted"));
    const form=el("form"), input=el("textarea");input.maxLength=300;input.required=true;input.rows=2;input.placeholder="Örn. Matematik ödevimi bitir";input.setAttribute("aria-label","Kendime not");
    const submit=el("button","Yarın hatırlat","ec53-primary");submit.type="submit";
    const status=el("p",undefined,"ec53-status");status.setAttribute("role","status");
    const list=el("div",undefined,"ec53-notes");
    form.append(input,submit);panel.append(form,status,list,el("small","Notların bu cihaz ve hesapta saklanır. Hatırlatma uygulama açıkken gösterilir.","ec53-muted"));
    form.onsubmit=e=>{
      e.preventDefault();const value=input.value.trim();if(!value||uid()!==id)return;
      try{
        const notes=read(id);if(notes.length>=100){status.textContent="100 not sınırına ulaştın. Önce eski notları sil.";return;}
        notes.push({id:globalThis.crypto?.randomUUID?.()||Date.now()+"-"+Math.random().toString(36).slice(2),text:value,due:tomorrow(),done:false});
        save(id,notes);input.value="";refreshNotes();status.textContent="Söz! Yarın hatırlatacağım.";
      }catch{status.textContent="Not kaydedilemedi. Cihaz depolama ayarlarını kontrol et.";}
    };
    host.append(panel);noteList(panel,id);
  }
  function refreshNotes(){ const id=uid();if(!id)return;document.querySelectorAll(".ec53-note-panel").forEach(p=>{if(p.dataset.owner===id)noteList(p,id);}); }
  function reminders(){
    const id=uid();
    if(id!==owner){owner=id;dismissed.clear();removeBubble();document.querySelectorAll(".ec53-note-panel").forEach(p=>p.remove());}
    if(!id)return;
    if(state.page==="notifications")mountNotes($("content"),id,"profile");
    mountNotes($("eb-panel"),id,"buddy");
    if(document.hidden||$("ewImmersive")||$("eb52-bubble")||$("eb-panel")?.matches(":not([hidden])")||$("modalBackdrop")?.matches(":not(.hidden)")||document.activeElement?.matches("input,textarea,select"))return;
    if($("ec53-reminder-bubble"))return;
    let n;try{n=read(id).find(x=>!x.done&&x.due<=localDay(new Date())&&!dismissed.has(x.id));}catch{return;}
    if(!n)return;
    const bubble=el("aside",undefined,"ec53-reminder-bubble");bubble.id="ec53-reminder-bubble";bubble.dataset.note=n.id;bubble.setAttribute("role","status");
    bubble.append(el("strong","EduBuddy · Hatırlatma"),el("p","Selam çekirge! Bunu hatırlatmamı istemiştin:"),el("p",n.text,"ec53-reminder-text"));
    const actions=el("div",undefined,"ec53-actions");
    actions.append(btn("Tamam",()=>{try{updateNote(id,n.id);}catch{bubble.append(el("p","Kaydedilemedi. Tekrar dene."));}},"ec53-primary"),btn("Daha sonra",()=>{dismissed.add(n.id);removeBubble();}));
    bubble.append(actions);document.body.append(bubble);
  }

  // Server-authorized class exams. No team creation or global matches.
  const examPage="arena-online",teacherPage="class-exams-teacher";
  let activeExamHost=null, activeExamUser=null;
  function classRender(){
    const host=$("ec53-class");if(!host||(activeExamHost===host&&activeExamUser===DB.currentUser?.id))return;
    activeExamHost=host;activeExamUser=DB.currentUser?.id;
    const teacher=state.page===teacherPage, user=DB.currentUser?.id;
    const live=()=>host.isConnected&&DB.currentUser?.id===user&&state.page===(teacher?teacherPage:examPage);
    const call=async(action,args={})=>{
      const {data,error}=await supabaseClient.rpc("ec54_class_exam",{p_action:action,...args});
      if(error)throw error;return data;
    };
    const report=(e,node)=>{
      if(!live())return;
      const message=e?.message||"İşlem başarısız.";
      node.textContent=/ec54_class_exam|PGRST202|schema cache/i.test(message)?"Sınıf sınavı veritabanı güncellemesi henüz kurulmamış.":message;
    };
    function header(){
      host.replaceChildren();
      const head=el("header",undefined,"ec53-class-head");
      head.append(el("small","EduArena"),el("h1",teacher?"Sınıf sınavları yönetimi":"Sınıf sınavlarım"),
        el("p",teacher?"Sınıfını seç, sorularını hazırla ve öğrencilerine sınav aç.":"Öğretmeninin açtığı sınavlara bireysel olarak katıl, sonucunu gör."));
      host.append(head);
    }
    function status(parent){const s=el("p","","ec53-status");s.setAttribute("role","status");parent.append(s);return s;}
    function action(text,fn,cls){const b=btn(text,async()=>{b.disabled=true;try{await fn();}finally{b.disabled=false;}},cls);return b;}
    let epoch=0;
    async function list(){
      const revision=++epoch;header();
      const card=el("section",undefined,"ec53-class-card");host.append(card);
      const message=status(card);message.textContent="Sınavlar yükleniyor…";
      try{
        const data=await call(teacher?"teacher_list":"student_list");
        if(!live()||revision!==epoch)return;
        card.replaceChildren();
        const actions=el("div",undefined,"ec53-actions");
        actions.append(action("Yenile",list));
        if(!teacher&&pageRegistry["arena-practice"])actions.append(btn("Bireysel EduArena",()=>{state.page="arena-practice";renderApp();}));
        if(teacher)actions.append(action("Yeni sınav oluştur",()=>form(data.classes),"ec53-primary"));
        card.append(actions,el("h2",teacher?"Yayınladığın sınavlar":"Öğretmenlerimin sınavları"));
        const rows=teacher?data.exams:data;
        if(!rows?.length)card.append(el("p",teacher?"Henüz sınıfına sınav açmadın.":"Öğretmenin henüz bir sınav yayınlamadı. Yeni sınav açıldığında burada göreceksin.","ec53-muted"));
        const msg=status(card);
        rows?.forEach(x=>{
          const row=el("article",undefined,"ec54-exam-row");
          row.append(el("h3",x.title),el("p",x.class_name+(teacher?"":" · "+x.teacher_name)+" · "+x.count+" soru","ec53-muted"));
          const completed=!teacher&&x.score!==null&&x.score!==undefined;
          const line=el("div",undefined,"ec53-actions");
          row.append(el("span",completed?"Tamamlandı · "+x.score+"/"+x.total+" doğru":x.closed?"Kapalı":"Katılıma açık","ec54-chip"));
          if(teacher){
            row.append(el("small",x.submitted+" öğrenci tamamladı","ec53-muted"));
            line.append(action("Sonuçları gör",async()=>{try{await results(x);}catch(e){report(e,msg);}}));
            if(!x.closed)line.append(action("Sınavı kapat",async()=>{if(!confirm("Yeni katılım ve teslimler kapatılsın mı?"))return;try{await call("close",{p_exam:x.id});if(live())await list();}catch(e){report(e,msg);}}));
          }else if(!completed&&!x.closed)line.append(action("Sınava gir",async()=>{try{await start(x);}catch(e){report(e,msg);}},"ec53-primary"));
          row.append(line);card.append(row);
        });
      }catch(e){report(e,message);card.append(action("Tekrar dene",list));}
    }
    function form(classes){
      if(!live())return;
      epoch++;header();
      const card=el("section",undefined,"ec53-class-card");host.append(card);
      card.append(btn("← Sınav listesi",list),el("h2","Yeni sınıf sınavı"));
      if(!classes?.length){card.append(el("p","Önce Sınıflarım bölümünden bir sınıf oluştur."));return;}
      const f=el("form",undefined,"ec54-form"),cls=el("select"),title=el("input");
      cls.required=true;title.required=true;title.maxLength=100;title.placeholder="Örn. Tarih konu tarama sınavı";
      classes.forEach(c=>{const o=el("option",c.name);o.value=c.id;cls.append(o);});
      const label=(s,field)=>{const l=el("label",s);l.append(field);return l;};
      f.append(label("Sınıf",cls),label("Sınav adı",title));
      const questions=el("div",undefined,"ec54-questions");f.append(questions);
      const add=btn("+ Soru ekle",()=>addQuestion(),"ec53-secondary");
      function renumber(){[...questions.children].forEach((q,i)=>q.querySelector("h3").textContent="Soru "+(i+1));add.disabled=questions.children.length>=50;}
      function addQuestion(){
        if(questions.children.length>=50)return;
        const q=el("section",undefined,"ec54-question"),t=el("textarea");t.required=true;t.maxLength=1000;t.rows=2;t.placeholder="Soru metni";t.className="ec54-qtext";
        q.append(el("h3","Soru"),label("Soru metni",t));
        for(let i=0;i<4;i++){const o=el("input");o.className="ec54-option";o.required=true;o.maxLength=300;o.placeholder=String.fromCharCode(65+i)+" seçeneği";q.append(label(String.fromCharCode(65+i),o));}
        const correct=el("select");correct.className="ec54-correct";correct.required=true;
        const placeholder=el("option","Doğru şıkkı seç");placeholder.value="";correct.append(placeholder);
        for(let i=0;i<4;i++){const o=el("option",String.fromCharCode(65+i));o.value=String(i);correct.append(o);}
        q.append(label("Doğru cevap",correct),btn("Soruyu sil",()=>{if(questions.children.length>1){q.remove();renumber();}}));questions.append(q);renumber();
      }
      const submit=el("button","Sınavı yayınla","ec53-primary");submit.type="submit";
      f.append(add,submit);const msg=status(f);card.append(f);addQuestion();
      f.onsubmit=async e=>{
        e.preventDefault();if(!live())return;
        const rows=[...questions.children].map(q=>({text:q.querySelector(".ec54-qtext").value.trim(),options:[...q.querySelectorAll(".ec54-option")].map(o=>o.value.trim()),correct:Number(q.querySelector(".ec54-correct").value)}));
        if(!title.value.trim()||rows.some(q=>!q.text||q.options.some(o=>!o)||new Set(q.options.map(s=>s.toLocaleLowerCase("tr"))).size!==4)){msg.textContent="Soruları ve dört farklı seçeneği eksiksiz doldur.";return;}
        if(!confirm("Sınav seçilen sınıfın öğrencilerine hemen açılsın mı?"))return;
        submit.disabled=true;
        try{await call("publish",{p_class:cls.value,p_title:title.value.trim(),p_questions:rows});if(live())await list();}catch(e){report(e,msg);}finally{submit.disabled=false;}
      };
    }
    async function start(x){
      const revision=++epoch;
      const data=await call("start",{p_exam:x.id});
      if(!live()||revision!==epoch)return;
      header();
      const card=el("section",undefined,"ec53-class-card");host.append(card);
      card.append(btn("← Sınavlarım",()=>{if(confirm("Yanıtların henüz gönderilmedi. Çıkmak istiyor musun?"))list();}),el("h2",data.title));
      const f=el("form",undefined,"ec54-form"),answers=new Array(data.questions.length).fill(null);
      const progress=el("p","0 / "+answers.length+" cevaplandı","ec54-chip");f.append(progress);
      data.questions.forEach((q,i)=>{
        const group=el("fieldset",undefined,"ec54-question");group.append(el("legend",(i+1)+". "+q.text));
        q.options.forEach((text,j)=>{
          const label=el("label",undefined,"ec54-choice"),input=el("input");input.type="radio";input.name="q"+i;input.value=String(j);input.required=true;
          input.onchange=()=>{answers[i]=j;progress.textContent=answers.filter(a=>a!==null).length+" / "+answers.length+" cevaplandı";};
          label.append(input,el("span",text));group.append(label);
        });f.append(group);
      });
      const send=el("button","Sınavı teslim et","ec53-primary");send.type="submit";f.append(send);const msg=status(f);card.append(f);
      f.onsubmit=async e=>{
        e.preventDefault();if(!live()||answers.includes(null))return;
        if(!confirm("Sınavı teslim ettikten sonra yanıtlarını değiştiremezsin. Onaylıyor musun?"))return;
        send.disabled=true;
        try{
          const score=await call("submit",{p_exam:x.id,p_answers:answers});
          if(!live()||revision!==epoch)return;
          header();const done=el("section",undefined,"ec53-class-card");done.append(el("h2","Tebrikler, sınavını tamamladın!"),el("p",score.score+" / "+score.total+" doğru","ec54-result"),el("p","Sonucun öğretmenine iletildi."),btn("Sınavlarıma dön",list,"ec53-primary"));host.append(done);
        }catch(err){report(err,msg);}finally{send.disabled=false;}
      };
    }
    async function results(x){
      const revision=++epoch;
      const rows=await call("results",{p_exam:x.id});if(!live()||revision!==epoch)return;
      header();const card=el("section",undefined,"ec53-class-card");host.append(card);
      card.append(btn("← Sınav listesi",list),el("h2",x.title+" · Sonuçlar"));
      if(!rows.length)card.append(el("p","Henüz sınavı tamamlayan öğrenci yok.","ec53-muted"));
      rows.forEach(r=>{const row=el("div",undefined,"ec53-score");row.append(el("strong",r.name),el("span",r.score+"/"+r.total+" doğru"));card.append(row);});
    }
    if(!user||(teacher?state.role!=="teacher":state.role!=="student")){header();host.append(el("p","Bu bölüm için uygun okul hesabıyla giriş yap."));return;}
    list();
  }
  function rename(){
    if(typeof menuConfig!=="undefined")Object.values(menuConfig).forEach(a=>{if(Array.isArray(a))a.forEach(i=>{if(i[0]==="arena-online")i[2]="Sınıf Sınavları";});});
    const selectors=["data-page","data-page-go","data-portal-go","data-touch-go","data-mobile-go"].map(a=>"["+a+'="arena-online"]').join(",");
    document.querySelectorAll(selectors+",[data-online]").forEach(b=>{
      const strong=b.querySelector(".ec44-module-copy strong"),small=b.querySelector(".ec44-module-copy small");
      if(strong){strong.textContent="Sınıf sınavları";if(small)small.textContent="Öğretmeninin açtığı sınavlara katıl.";}
      else {const walk=document.createTreeWalker(b,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode()){const t=n.nodeValue.replace(/EduArena Online|Online\s+yarışmalar|Online\s+turnuvalar|Sınıf yarışması/gi,"Sınıf sınavları");if(t!==n.nodeValue)n.nodeValue=t;}}
    });
  }
  function rooms(){
    const gallery=document.querySelector(".ew-gallery");
    if(gallery){
      const heading=gallery.querySelector(".ew-gallery-heading");if(heading){heading.querySelector("small")?.remove();const h=heading.querySelector("h1"),p=heading.querySelector("p");if(h)h.textContent="Çalışma odanı seç.";if(p)p.textContent="Gürültüyü geride bırak. Sana iyi gelen bir odada derslerine odaklan.";}
      gallery.querySelectorAll(".ew-room-card").forEach(b=>{const i=b.dataset.ewRoom;const h=b.querySelector("h2"),img=b.querySelector("img");if(h)h.textContent="Oda "+i;if(img)img.alt="Çalışma odası "+i;b.querySelector("small")?.remove();});
    }
    const immersive=$("ewImmersive");if(immersive){const brand=immersive.querySelector(".ew-brand small"),back=immersive.querySelector('[data-ew="back"]');if(brand)brand.textContent=brand.textContent.replace(/ORTAM/gi,"ODA");if(back)back.textContent="Odalar";}
  }
  function sync(){
    const app=$("app");if(app&&typeof state!=="undefined")app.dataset.ec53Page=state.page;
    rename();rooms();reminders();
  }
  if(typeof pageRegistry!=="undefined"){
    pageRegistry["arena-online"]={title:"Sınıf Sınavları",render:()=>'<section id="ec53-class"></section>'};
    pageRegistry[teacherPage]={title:"Sınıf Sınavları",render:()=>'<section id="ec53-class"></section>'};
    if(menuConfig.teacher&&!menuConfig.teacher.some(i=>i[0]===teacherPage)){
      const at=menuConfig.teacher.findIndex(i=>i[0]==="teacher-classes");menuConfig.teacher.splice(at+1,0,[teacherPage,"▤","Sınıf Sınavları"]);
    }
    if(pageRegistry["teacher-classes"]){
      const original=pageRegistry["teacher-classes"].render;
      pageRegistry["teacher-classes"].render=function(...args){return '<div class="ec54-teacher-shortcut"><button type="button" class="ec53-primary" data-page-go="class-exams-teacher">Sınıf sınavları · Sınav oluştur →</button></div>'+original.apply(this,args);};
    }
  }
  if(typeof renderApp==="function"){
    const previous=renderApp;renderApp=function(...args){rename();const r=previous.apply(this,args);sync();classRender();return r;};
  }
  let queued=false;
  new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;
    // Avoid rewriting text on each mutation; update only newly rendered room cards.
    if((document.querySelector(".ew-gallery h1")?.textContent!=="Çalışma odanı seç."&&document.querySelector(".ew-gallery"))||/ORTAM/i.test($("ewImmersive")?.querySelector(".ew-brand small")?.textContent||""))rooms();
    if($("eb-panel")&&!$("eb-panel").querySelector(".ec53-note-panel"))reminders();
    document.querySelectorAll("[data-online]").forEach(b=>{if(/online|sınıf yarışması/i.test(b.textContent))b.textContent="Sınıf sınavları ↗";});
  });}).observe(document.body,{childList:true,subtree:true});
  window.addEventListener("storage",e=>{if(owner&&e.key===key(owner)){refreshNotes();reminders();}});
  setInterval(reminders,4000);
  window.EduRoomClass53={tomorrow};
  sync();if($("ec53-class"))classRender();
})();
