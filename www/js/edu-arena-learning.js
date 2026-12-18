(function(root,factory){
 const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;else root.EduArena41=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(){
 "use strict";
 const targets=[100,200,200],names=["Temeller","Ustalaşma","Zirve"];
 const fields=[
 ["TYT","TYT","▤","Sınav hazırlığı"],["AYT","AYT","◆","Alan bilgisi"],["KPSS","KPSS","▦","Genel yetenek ve kültür"],["LGS","LGS","✦","Okul ve sınav hazırlığı"],
 ["Matematik","Matematik","∑","İşlemler, problemler, geometri"],["Türkçe","Türkçe","Aa","Dil bilgisi ve anlam"],["Coğrafya","Coğrafya","◎","Türkiye ve dünya"],["Tarih","Tarih","⌛","Tarih ve inkılaplar"],
 ["Bilim","Fen Bilimleri","⚗","Temel fen bilgisi"],["Genel Kültür","Genel Kültür","★","Karma bilgiler"],["Edebiyat","Sanat ve Edebiyat","✎","Yazarlar, eserler, sanat"],["Teknoloji","Bilim ve Teknoloji","⌘","Dijital okuryazarlık"]
 ];
 const examIds=new Set(["TYT","AYT","KPSS","LGS"]);
 const clean=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const shuffle=(arr,rng=Math.random)=>{let a=[...arr];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const empty=()=>({stats:{},round:null,field:null,level:1,topic:"all",size:20,clock:0,total:0,correct:0,best:0,streak:0});
 function combine(original,legacy=[]){
   const seen=new Set(),result=[];
   for(const q of original){if(!seen.has(q.q)){result.push(q);seen.add(q.q);}}
   const ex={"Coğrafya":["TYT","AYT","KPSS","LGS"],"Tarih":["TYT","AYT","KPSS","LGS"],"Edebiyat":["AYT"],"Türkçe":["TYT","KPSS","LGS"],"Matematik":["TYT","KPSS","LGS"],"Bilim":["TYT","LGS"]};
   for(const [legacyIndex,q] of legacy.entries()){if(!Array.isArray(q)||q.length<7||seen.has(q[2]))continue;seen.add(q[2]);result.push({id:"old41-"+legacyIndex,level:{easy:1,medium:2,hard:3}[q[0]]||1,subject:q[1],topic:"Karma",exams:ex[q[1]]||[],q:q[2],a:q[3],options:[q[3],...q.slice(4,7)],explanation:"Doğru cevap: "+q[3]});}
   return result;
 }
 const pool=(bank,field,level,topic="all")=>bank.filter(q=>(examIds.has(field)?q.exams.includes(field):q.subject===field)&&(!level||q.level===level)&&(topic==="all"||(examIds.has(field)?q.subject===topic:q.topic===topic)));
 const stateOf=(p,q)=>p.stats[q.id]||null;
 const mastered=(p,q)=>!!stateOf(p,q)?.mastered;
 function metric(bank,p,field,level){const eligible=pool(bank,field,level);const goal=Math.min(targets[level-1],eligible.length);const done=eligible.filter(q=>mastered(p,q)).length;return{available:eligible.length,goal,done,complete:goal>0&&done>=goal,wrong:eligible.filter(q=>stateOf(p,q)?.wrong).length};}
 function unlocked(bank,p,field,level){for(let l=1;l<level;l++){const m=metric(bank,p,field,l);if(m.goal&&!m.complete)return false;}return true;}
 function record(p,q,answer){
   const right=answer===q.a,old=p.stats[q.id]||{streak:0,wrong:false,mastered:false,attempts:0,due:0};
   p.clock++;p.total++;if(right){p.correct++;p.streak++;p.best=Math.max(p.best,p.streak);}else p.streak=0;
   const streak=right?old.streak+1:0;const wrong=!right||(old.wrong&&streak<2);
   p.stats[q.id]={streak,wrong,mastered:right&&(!old.wrong||streak>=2),attempts:old.attempts+1,due:wrong?p.clock+3:p.clock+12};
   return right;
 }
 function makeDeck(bank,p,field,level,topic,size,review=false,rng=Math.random){
   const candidates=pool(bank,field,review?null:level,topic);
   // At most one copy per round. Previously missed questions are due again after intervening answers.
   const wrong=shuffle(candidates.filter(q=>stateOf(p,q)?.wrong),rng);
   if(review)return wrong.slice(0,size).map(q=>({id:q.id,options:shuffle(q.options,rng)}));
   const due=wrong.filter(q=>stateOf(p,q).due<=p.clock),future=wrong.filter(q=>stateOf(p,q).due>p.clock);
   const unseen=shuffle(candidates.filter(q=>!stateOf(p,q)),rng);
   const known=shuffle(candidates.filter(q=>stateOf(p,q)&&!stateOf(p,q).wrong),rng);
   const first=due.slice(0,Math.ceil(size/3));
   const next=unseen.slice(0,Math.max(0,size-first.length));
   const tail=[...due.slice(first.length),...future,...known];
   const selected=shuffle([...first,...next,...tail.slice(0,Math.max(0,size-first.length-next.length))],rng);
   return selected.map(q=>({id:q.id,options:shuffle(q.options,rng)}));
 }
 function mount(host,signed,legacy){
   const bank=combine(window.EduArenaBank41||[],legacy),byId=new Map(bank.map(q=>[q.id,q]));
   if(!host||!bank.length)return false;
   const guestName=window.EduGuest40?.arenaName||"";
   const accountId=signed&&typeof DB!=="undefined"?DB.currentUser?.id:null;
   let nick=accountId?"":guestName, key=accountId?"user:"+accountId:null,p=empty(),saved=true;
   const storageKey=()=> "eduarena41:"+key;
   function load(){
     p=empty();try{const value=JSON.parse(localStorage.getItem(storageKey())||"null");if(value&&typeof value==="object"&&value.stats&&typeof value.stats==="object")p={...empty(),...value};}catch(_){saved=false;}
     if(p.round&&(!Array.isArray(p.round.deck)||p.round.deck.some(d=>!byId.has(d.id))||!Number.isInteger(p.round.pos)||p.round.pos<0||p.round.pos>p.round.deck.length))p.round=null;
   }
   function save(){try{localStorage.setItem(storageKey(),JSON.stringify(p));saved=true;}catch(_){saved=false;}}
   function paint(html){host.innerHTML='<section class="ea41">'+html+'</section>';}
   const $=s=>host.querySelector(s);
   function on(s,f){host.querySelectorAll(s).forEach(e=>e.addEventListener("click",()=>f(e)));}
   const caption=()=>saved?"İlerlemen bu cihazda saklanır.":"Cihazda kayıt yapılamıyor; ilerleme bu oturumla sınırlı.";
   const buddy=(msg)=>'<div class="ea41-buddy"><img src="assets/images/buddy/buddy-success.png" alt="" onerror="this.hidden=true"><p>'+clean(msg)+'</p></div>';
   const detail=field=>fields.find(f=>f[0]===field)?.[1]||field;
   function nickname(){
     paint('<div class="ea41-hero"><div><h1>EduArena</h1><p>Kendi rekorunu kır.</p></div><img src="assets/images/buddy/buddy-success.png" alt="" onerror="this.hidden=true"></div><form class="ea41-card" id="ea41Nick"><h2>Oyuncu adını seç</h2><label>Takma ad<input required minlength="2" maxlength="20" placeholder="Örn. Kuzgun" autocomplete="off"></label><small>Gerçek adını veya kişisel bilgilerini kullanma.</small><button class="ea41-primary">Başla →</button><p role="status"></p></form>');
     $("#ea41Nick").addEventListener("submit",e=>{e.preventDefault();const name=$("#ea41Nick input").value.trim().normalize("NFC");if(name.length<2||name.length>20||!/^[\p{L}\p{N}_ -]+$/u.test(name)||!/\p{L}/u.test(name)){$("#ea41Nick p").textContent="2–20 karakterlik bir takma ad gir.";return;}nick=name;key="guest:"+name.toLocaleLowerCase("tr-TR");load();home();});
   }
   function home(){
     const learned=Object.values(p.stats).filter(x=>x.mastered).length,wrong=Object.values(p.stats).filter(x=>x.wrong).length;
     paint('<div class="ea41-hero"><div><span class="ea41-kicker">EduArena</span><h1>Kendi rekorunu kır.</h1><p>Konunu seç, öğren, yanlışlarını düzelt ve her gün biraz daha ileri git.</p></div><img src="assets/images/buddy/buddy-success.png" alt="" onerror="this.hidden=true"></div>'+
       '<div class="ea41-stats"><div><b>'+learned+'</b><span>Öğrenilen soru</span></div><div><b>'+wrong+'</b><span>Tekrar bekleyen</span></div><div><b>'+p.best+'</b><span>En iyi seri</span></div></div>'+
       (p.round?'<div class="ea41-resume"><div><strong>Yarım kalan testin var</strong><p>'+clean(detail(p.round.field))+' · '+(p.round.pos+1)+'/'+p.round.deck.length+' soru</p></div><button class="ea41-primary" data-resume>Devam et →</button></div>':'')+
       '<h2>Hangi alanda ilerlemek istersin?</h2><div class="ea41-fields">'+fields.map((f,i)=>{const n=pool(bank,f[0]).length,m=pool(bank,f[0]).filter(q=>mastered(p,q)).length;return '<button class="ea41-field tone'+(i%4)+'" data-field="'+clean(f[0])+'"><span class="ea41-icon">'+f[2]+'</span><strong>'+f[1]+'</strong><small>'+f[3]+'</small><span class="ea41-count">'+n+' soru · '+m+' öğrenildi →</span></button>';}).join("")+'</div>'+
       '<div class="ea41-bottom"><span>'+clean(nick?"Misafir · "+nick:"Hesabınla oynuyorsun")+' · '+caption()+'</span>'+(signed?'<button class="ea41-link" data-online>Online turnuvalar ↗</button>':'')+'</div>');
     on("[data-field]",b=>{p.field=b.dataset.field;p.topic="all";p.level=[1,2,3].find(l=>unlocked(bank,p,p.field,l)&&!metric(bank,p,p.field,l).complete&&metric(bank,p,p.field,l).goal)||1;save();fieldPage();});
     on("[data-resume]",()=>question());on("[data-online]",()=>{if(typeof state!=="undefined"&&typeof renderApp==="function"&&typeof pageRegistry!=="undefined"&&pageRegistry["arena-online"]){state.page="arena-online";renderApp();}});
   }
   function fieldPage(){
     const f=p.field,topics=[...new Set(pool(bank,f).map(q=>examIds.has(f)?q.subject:q.topic))].sort((a,b)=>a.localeCompare(b,"tr")),count=pool(bank,f).length,wrong=pool(bank,f).filter(q=>stateOf(p,q)?.wrong).length;
     const eligible=pool(bank,f,p.level,p.topic).length;
     const fill=pool(bank,f,p.level,p.topic).filter(q=>mastered(p,q)).length;
     paint('<div class="ea41-top"><button class="ea41-link" data-home>← Tüm alanlar</button><span>'+clean(detail(f))+'</span></div><div class="ea41-card ea41-fieldhead"><div><h1>'+clean(detail(f))+'</h1><p>'+count+' hazır soru · Hedef: alan başına 1.000 soru.</p></div><img src="assets/images/buddy/buddy-study.png" alt="" onerror="this.hidden=true"></div><h2>Öğrenme yolculuğun</h2><div class="ea41-levels">'+[1,2,3].map(l=>{const m=metric(bank,p,f,l),open=unlocked(bank,p,f,l);return '<button class="ea41-level" data-level="'+l+'" aria-pressed="'+(p.level===l)+'" '+(!open||!m.available?"disabled":"")+'><span class="ea41-levelicon">'+(m.complete?"✓":l===1?"✦":l===2?"⚡":"★")+'</span><span><strong>Seviye '+l+' · '+names[l-1]+'</strong><small>'+m.done+' / '+m.goal+' öğrenildi'+(m.goal<targets[l-1]?' · mevcut içerik':'')+'</small><span class="ea41-meter"><i style="width:'+Math.min(100,m.goal?100*m.done/m.goal:0)+'%"></i></span></span><span>'+(!open?"🔒":m.complete?"✓":"→")+'</span></button>';}).join("")+'</div>'+
     '<div class="ea41-card ea41-settings"><h2>Testini oluştur</h2><label>Alt konu<select id="ea41Topic"><option value="all">Karma test</option>'+topics.map(t=>'<option value="'+clean(t)+'">'+clean(t)+'</option>').join("")+'</select></label><div><label>Soru sayısı</label><div class="ea41-sizes">'+[10,20,50,100].map(n=>'<button data-size="'+n+'" aria-pressed="'+(p.size===n)+'">'+n+'</button>').join("")+'</div></div><p>Seçilen grupta '+eligible+' soru var. '+fill+' tanesini öğrendin. Test en fazla mevcut soru sayısı kadar sürer.</p><button class="ea41-primary" data-start '+(!eligible?"disabled":"")+'>Testi başlat →</button><button class="ea41-secondary" data-review '+(!wrong?"disabled":"")+'>Yanlışlarımı tekrar et · '+wrong+'</button></div>'+buddy("Her yanlış, yeni bir öğrenme fırsatı. Hadi devam!"));
     $("#ea41Topic").value=p.topic;
     $("#ea41Topic").onchange=e=>{p.topic=e.target.value;save();fieldPage();};
     on("[data-home]",home);
     on("[data-level]",b=>{p.level=Number(b.dataset.level);p.topic="all";save();fieldPage();});
     on("[data-size]",b=>{p.size=Number(b.dataset.size);save();fieldPage();});
     on("[data-start]",()=>start(false));on("[data-review]",()=>start(true));
   }
   function start(review){
     if(p.round&&!window.confirm("Yarım kalan testin yerine yeni bir test başlatılsın mı?"))return;
     const deck=makeDeck(bank,p,p.field,p.level,review?"all":p.topic,p.size,review);
     if(!deck.length)return;
     p.round={field:p.field,level:p.level,topic:p.topic,review,deck,pos:0,correct:0,answer:null};save();question();
   }
   function question(){
     const r=p.round;if(!r){home();return;}if(r.pos>=r.deck.length){finish();return;}
     const item=r.deck[r.pos],q=byId.get(item.id);if(!q){p.round=null;save();home();return;}
     const answered=r.answer!==null,right=r.answer===q.a;
     paint('<div class="ea41-top"><button class="ea41-link" data-pause>← Ara ver</button><span>'+clean(detail(r.field))+' · '+(r.review?"Yanlış tekrarı":"Seviye "+r.level)+'</span><b>'+ (r.pos+1)+' / '+r.deck.length+'</b></div><span class="ea41-meter ea41-wide"><i style="width:'+100*(r.pos+(answered?1:0))/r.deck.length+'%"></i></span>'+
     '<div class="ea41-question ea41-card"><span class="ea41-kicker">'+clean(q.subject)+' / '+clean(q.topic)+'</span><h1>'+clean(q.q)+'</h1></div><div class="ea41-options">'+item.options.map((opt,i)=>'<button data-option="'+i+'" '+(answered?"disabled":"")+' class="'+(answered&&opt===q.a?"correct":answered&&opt===r.answer?"wrong":"")+'"><span>'+"ABCD"[i]+'</span>'+clean(opt)+'</button>').join("")+'</div>'+
     (answered?'<div class="ea41-feedback '+(right?"good":"bad")+'"><strong>'+(right?"Doğru!":"Doğru cevap: "+clean(q.a))+'</strong><p>'+clean(q.explanation)+'</p>'+buddy(right?(p.streak>=3?"Harika seri! Böyle devam et.":"İşte bu!"): "Bir daha karşına çıkacak. Birlikte öğreneceğiz.")+'<button class="ea41-primary" data-next>'+(r.pos+1===r.deck.length?"Sonucu gör":"Sonraki soru →")+'</button></div>':buddy("Sakin ol, düşün ve en iyi cevabını seç.")));
     on("[data-pause]",home);on("[data-option]",b=>{if(r.answer!==null)return;r.answer=item.options[Number(b.dataset.option)];if(record(p,q,r.answer))r.correct++;save();question();});
     on("[data-next]",()=>{if(r.answer===null)return;r.pos++;r.answer=null;save();question();});
   }
   function finish(){
     const r=p.round, m=metric(bank,p,r.field,r.level);p.field=r.field;p.level=r.level;p.topic=r.topic;p.round=null;save();
     paint('<div class="ea41-result ea41-card"><img src="assets/images/buddy/buddy-success.png" alt="" onerror="this.hidden=true"><h1>'+(m.complete?"Seviye hedefin tamamlandı!":"Tebrikler, testi tamamladın!")+'</h1><strong>'+r.correct+' / '+r.deck.length+'</strong><p>Doğru cevap · '+m.done+'/'+m.goal+' öğrenilen soru</p><p>'+(m.complete?(m.goal<targets[r.level-1]?"Mevcut soru setini bitirdin. Yeni içeriklerle devam edebilirsin.":"Bir sonraki seviyeye hazırsın!"):"Yanlışların tekrar havuzuna eklendi.")+'</p><button class="ea41-primary" data-fieldback>Öğrenmeye devam et →</button><button class="ea41-secondary" data-home>Tüm alanlar</button></div>');
     on("[data-fieldback]",fieldPage);on("[data-home]",home);
   }
   if(accountId){load();home();}else if(guestName){key="guest:"+guestName.toLocaleLowerCase("tr-TR").normalize("NFC");load();home();}else nickname();
   return true;
 }
 return {combine,pool,metric,unlocked,record,makeDeck,empty,mount,targets};
});

// Make personal mastery the default EduArena menu destination; retain the online page.
if(typeof document!=="undefined"&&typeof menuConfig!=="undefined"&&typeof pageRegistry!=="undefined"&&pageRegistry["arena-practice"]){
 for(const role of ["student","qa_student"]){
   const items=menuConfig[role];if(!Array.isArray(items))continue;
   const oldIndex=items.findIndex(x=>x[0]==="arena-online"),practiceIndex=items.findIndex(x=>x[0]==="arena-practice");
   if(practiceIndex<0){const item=["arena-practice","🏆","EduArena"];if(oldIndex>=0)items.splice(oldIndex,0,item);else items.push(item);}
 }
}
