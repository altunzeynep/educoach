/* App51 — scoped student navigation and a local document listening experience. */
(() => {
 "use strict";
 if(window.EduVoice51||typeof pageRegistry==="undefined"||!pageRegistry["edu-voice"])return;
 window.EduVoice51=true;
 const limited=["questions"];
 const navSelector=["data-page","data-page-go","data-portal-go","data-touch-go","data-mobile-go","data-nav-page","data-ec-go"].map(a=>'['+a+'="questions"]').join(",");
 const alive=host=>host.isConnected&&state.page==="edu-voice"&&DB.currentUser?.id===host.dataset.uid;
 const esc=v=>escapeHtml(String(v??""));
 let release=()=>{};
 function limitStudent(){
   if(typeof menuConfig!=="undefined"&&Array.isArray(menuConfig.student)){
     const items=menuConfig.student.filter(x=>x[0]!=="questions").map(x=>x[0]==="edu-voice"?[x[0],x[1],"EduVoice · Notlarını dinle",...x.slice(3)]:x);
     menuConfig.student.splice(0,menuConfig.student.length,...items);
   }
   if(state.role==="student"&&limited.includes(state.page))state.page="messages";
 }
 function cleanStudent(){
   if(state.role!=="student")return;
   document.getElementById("app")?.querySelectorAll(navSelector).forEach(el=>{el.hidden=true;el.dataset.ec51Hidden="1";});
 }
 pageRegistry["edu-voice"].render=()=>`
 <section class="ev51" id="ev51Host">
   <header class="ev51-hero">
     <div><p class="ev51-brand">EduVoice</p><h1>Notlarını bana gönder.<br>Kulaklığını tak!</h1><p>Dinleyerek de öğrenebilirsin. Notlarını sana okuyayım; ister yürürken, ister dinlenirken tekrar et.</p></div>
     <img src="assets/images/eduvoice-crow.webp" alt="Bordo gözlüklü, kulaklıklı siyah EduBuddy" onerror="this.hidden=true">
   </header>
   <section class="ev51-panel">
     <h2>Not ekle</h2>
     <div class="ev51-sources">
       <button type="button" data-source="notebook"><span>📓</span><strong>Defterlerim</strong><small>Kayıtlı notlarını seç</small></button>
       <button type="button" data-source="file"><span>📄</span><strong>Dosya yükle</strong><small>PDF, Word, TXT</small></button>
       <button type="button" data-source="photo"><span>📷</span><strong>Fotoğraf yükle</strong><small>Yazıyı metne dönüştür</small></button>
       <button type="button" data-source="text"><span>✎</span><strong>Metin yaz</strong><small>Kendi notunu ekle</small></button>
     </div>
     <input hidden type="file" id="ev51File" accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp,.bmp">
     <input hidden type="file" id="ev51Photo" accept="image/png,image/jpeg,image/webp,image/bmp">
     <div id="ev51Notebook" class="ev51-notebook" hidden><label for="ev51Book">Defter seç</label><select id="ev51Book"></select><label for="ev51Page">Sayfa seç</label><select id="ev51Page"></select><button id="ev51Import" type="button" disabled>Notu ekle</button></div>
     <p id="ev51ImportStatus" class="ev51-status" role="status"></p>
     <button type="button" id="ev51Cancel" hidden class="ev51-secondary">Yüklemeyi iptal et</button>
   </section>
   <section class="ev51-panel">
     <h2>Dinlenecek not</h2>
     <label for="ev51Text">Metni kontrol et veya düzenle</label>
     <textarea id="ev51Text" maxlength="120000" rows="7" placeholder="Dinlemek istediğin not burada görünecek…"></textarea>
     <div class="ev51-settings"><label for="ev51Speed">Okuma hızı<select id="ev51Speed"><option value="0.75">0,75×</option><option value="1" selected>1×</option><option value="1.25">1,25×</option><option value="1.5">1,5×</option></select></label><label for="ev51Voice">Ses dili<select id="ev51Voice"><option value="tr">Türkçe</option><option value="en">İngilizce</option></select></label></div>
     <div class="ev51-player"><button id="ev51Play" type="button">▶ Dinlemeye başla</button><button id="ev51Pause" type="button" class="ev51-secondary" disabled>Duraklat</button><button id="ev51Stop" type="button" class="ev51-secondary" disabled>Durdur</button></div>
     <progress id="ev51Progress" value="0" max="1" aria-label="Okuma ilerlemesi"></progress>
     <p id="ev51Status" class="ev51-status" role="status">Metin burada kalır; defterlerin değişmez.</p>
     <small>Seslendirme cihazındaki yerel seslerle yapılır. Fotoğraf ve PDF yazı tanıma ilk kullanımda internet gerektirebilir; çıkan metni dinlemeden önce kontrol et.</small>
   </section>
 </section>`;
 function mount(host){
   host.dataset.uid=DB.currentUser?.id||"";
   const $=id=>host.querySelector("#ev51"+id);
   const text=$("Text"),status=$("Status"),imp=$("ImportStatus"),book=$("Book"),page=$("Page"),player=$("Play"),pause=$("Pause"),stop=$("Stop"),progress=$("Progress");
   const speech=window.speechSynthesis;
   let pages=[], req=0, generation=0, utterance=null, chunks=[],index=0, paused=false;
   let pending=null;
   const say=s=>{if(alive(host))status.textContent=s;};
   const buttons=running=>{player.disabled=running;pause.disabled=!running;stop.disabled=!running;pause.textContent="Duraklat";};
   const halt=(show=true)=>{generation++;if(speech)speech.cancel();utterance=null;paused=false;buttons(false);if(show)say("Okuma durduruldu.");};
   const abortImport=(show=true)=>{if(pending){pending();pending=null;} $("Cancel").hidden=true;if(show)imp.textContent="Yükleme iptal edildi.";};
   function setText(value,name){
     if(value.length>120000){imp.textContent="Metin çok uzun. Daha kısa bir bölüm seç.";return;}
     halt(false);text.value=value;progress.value=0;imp.textContent=name+" eklendi. Metni kontrol edip dinlemeye başla.";say("Okumaya hazır.");
   }
   function importFile(file){
     if(!file)return;
     abortImport(false);halt(false);req++;
     if(file.size>20*1024*1024){imp.textContent="En fazla 20 MB dosya yükleyebilirsin.";return;}
     const ext=file.name.split(".").pop().toLowerCase();
     if(!["pdf","docx","txt","md","csv","jpg","jpeg","png","webp","bmp"].includes(ext)){imp.textContent="Bu dosya biçimi desteklenmiyor.";return;}
     if(["txt","md","csv"].includes(ext)){
       const token=++req;file.text().then(v=>{if(alive(host)&&token===req)setText(v,file.name);}).catch(()=>{if(alive(host)&&token===req)imp.textContent="Dosya okunamadı.";});return;
     }
     const iframe=document.createElement("iframe");
     iframe.hidden=true;iframe.setAttribute("sandbox","allow-scripts");iframe.src="assets/edu-voice-parser.html?v=51";
     const token=String(Date.now())+"-"+Math.random().toString(36).slice(2);
     let started=false;
     const cleanup=()=>{clearTimeout(timeout);window.removeEventListener("message",message);iframe.remove();pending=null;$("Cancel").hidden=true;};
     const message=e=>{
       if(e.source!==iframe.contentWindow||!alive(host)||e.data?.channel!=="eduvoice51")return;
       if(e.data.type==="ready"&&!started){started=true;iframe.contentWindow.postMessage({channel:"eduvoice51",token,file},"*");return;}
       if(e.data.token!==token)return;
       if(e.data.type==="progress")imp.textContent=String(e.data.value);
       if(e.data.type==="success"){cleanup();setText(String(e.data.value),file.name);}
       if(e.data.type==="error"){cleanup();imp.textContent=String(e.data.value);}
     };
     const timeout=setTimeout(()=>{cleanup();imp.textContent="Okuyucu zaman aşımına uğradı. Daha küçük dosya veya daha net fotoğraf dene.";},180000);
     pending=cleanup;window.addEventListener("message",message);
     imp.textContent="Belge okuyucu hazırlanıyor…";$("Cancel").hidden=false;host.append(iframe);
   }
   async function loadBooks(){
     $("Notebook").hidden=false;
     book.replaceChildren(new Option("Yükleniyor…",""));page.replaceChildren();$("Import").disabled=true;
     const token=++req;
     try{
       const {data,error}=await supabaseClient.from("notebooks").select("id,title").eq("owner_id",host.dataset.uid).order("created_at",{ascending:false});
       if(!alive(host)||token!==req)return;if(error)throw error;
       book.replaceChildren(new Option("Defter seç",""),...(data||[]).map(n=>new Option(n.title,n.id)));
       if(!data?.length)imp.textContent="Henüz kendi defterin yok.";
       else imp.textContent="Bir defter ve sayfa seç.";
     }catch(e){if(alive(host)&&token===req)imp.textContent="Defterler alınamadı: "+e.message;}
   }
   book.onchange=async()=>{
     pages=[];page.replaceChildren(new Option("Sayfalar yükleniyor…",""));$("Import").disabled=true;
     const token=++req;if(!book.value){page.replaceChildren();return;}
     try{
       const {data,error}=await supabaseClient.from("notebook_pages").select("id,title,content_text").eq("notebook_id",book.value).order("created_at",{ascending:true});
       if(!alive(host)||token!==req)return;if(error)throw error;
       pages=(data||[]).filter(p=>String(p.content_text||"").trim());
       page.replaceChildren(new Option("Sayfa seç",""),...pages.map((p,i)=>new Option(p.title||("Not "+(i+1)),p.id)));
       imp.textContent=pages.length?"Dinlemek istediğin sayfayı seç.":"Bu defterde yazılı not yok.";
     }catch(e){if(alive(host)&&token===req)imp.textContent="Sayfalar alınamadı: "+e.message;}
   };
   page.onchange=()=>{$("Import").disabled=!page.value;};
   $("Import").onclick=()=>{const p=pages.find(p=>String(p.id)===page.value);if(p)setText(p.content_text,p.title||"Defter notu");};
   host.querySelectorAll("[data-source]").forEach(b=>b.onclick=()=>{
     req++;abortImport(false);
     if(b.dataset.source==="notebook"){void loadBooks();return;}
     $("Notebook").hidden=true;
     if(b.dataset.source==="file")$("File").click();
     else if(b.dataset.source==="photo")$("Photo").click();
     else{text.focus();text.scrollIntoView({block:"center",behavior:"smooth"});}
   });
   for(const input of [$("File"),$("Photo")])input.onchange=()=>{const f=input.files[0];input.value="";importFile(f);};
   $("Cancel").onclick=()=>abortImport();
   function chunk(value){
     const words=value.trim().split(/\s+/);let out=[],buffer="";
     for(const w of words){if(buffer&&(buffer.length+w.length)>200){out.push(buffer);buffer="";}buffer+=(buffer?" ":"")+w;}
     if(buffer)out.push(buffer);
     return out;
   }
   player.onclick=()=>{
     if(!speech||!window.SpeechSynthesisUtterance){say("Cihazın seslendirmeyi desteklemiyor.");return;}
     if(!text.value.trim()){say("Önce bir not ekle.");return;}
     const lang=$("Voice").value;const voice=speech.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith(lang));
     if(!voice){say("Bu dilde yerel ses bulunamadı. Cihaz ayarlarından ses paketini etkinleştir; sonra yeniden dene.");return;}
     halt(false);if(speech.paused)speech.resume();const token=generation;chunks=chunk(text.value);index=0;progress.max=chunks.length;progress.value=0;buttons(true);
     function next(){
       if(token!==generation||!alive(host))return;
       if(index>=chunks.length){buttons(false);say("Not bitti. Harika iş!");return;}
       utterance=new SpeechSynthesisUtterance(chunks[index]);utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=Number($("Speed").value);
       utterance.onend=()=>{if(token!==generation)return;index++;progress.value=index;next();};
       utterance.onerror=e=>{if(token!==generation)return;halt(false);say("Seslendirme kesildi. Tekrar dene ("+e.error+").");};
       say("Okunuyor · %"+Math.round(index/chunks.length*100));speech.speak(utterance);
     }
     next();
   };
   pause.onclick=()=>{if(!speech)return;paused=!paused;if(paused){speech.pause();pause.textContent="Devam et";say("Duraklatıldı.");}else{speech.resume();pause.textContent="Duraklat";say("Okunuyor…");}};
   stop.onclick=()=>halt();
   text.addEventListener("input",()=>{halt(false);progress.value=0;});
   release=()=>{req++;abortImport(false);halt(false);};
 }
 limitStudent();
 const old=renderApp;
 renderApp=function(...args){release();release=()=>{};limitStudent();const result=old.apply(this,args);cleanStudent();const host=document.getElementById("ev51Host");if(host&&DB.currentUser)mount(host);return result;};
 window.addEventListener("pagehide",()=>release());
 if(!document.getElementById("app")?.classList.contains("hidden"))renderApp();
})();
