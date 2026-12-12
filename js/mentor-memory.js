/* Independent EduCoach modules. No real payments or communication channels. */
(() => {
  const students=['student','qa_student'], mentors=['teacher','tutor','qa_coach','coach'];
  const esc=escapeHtml;
  const checked=async p=>{const r=await p;if(r.error)throw r.error;return r.data;};
  const hero=(tag,title,desc)=>`<section class="ec-mm"><header class="ec-mm-hero"><small>${tag}</small><h1>${title}</h1><p>${desc}</p></header><div class="card ec-mm-body" id="ecMMBody" aria-live="polite">Yükleniyor…</div></section>`;
  pageRegistry['edu-mentor']={title:'EduMentor',render:()=>hero('EDUMENTOR / DEMO','Birlikte ilerle.','Aylık 60 dakikalık görüşme planı ve hedefler. Gerçek görüşme veya ödeme bu sürümde yok.')};
  pageRegistry['learning-memory']={title:'Öğrenme Hafızası',render:()=>hero('LEARNING MEMORY','Bilgini kalıcı hale getir.','Yanlışlarını kaydet, bilgiyi hatırlamaya çalış ve zamanı geldiğinde tekrar et.')};
  for(const r of students){menuConfig[r].splice(2,0,['learning-memory','↻','Öğrenme Hafızası'],['edu-mentor','◇','EduMentor']);}
  for(const r of mentors){if(menuConfig[r])menuConfig[r].splice(2,0,['edu-mentor','◇','EduMentor']);}
  const previous=renderApp;
  renderApp=function(){previous();if(['edu-mentor','learning-memory'].includes(state.page))void load();};
  async function load(){
    const h=document.getElementById('ecMMBody'), uid=DB.currentUser?.id, page=state.page, role=state.role;
    if(!h)return;
    const current=()=>h.isConnected&&DB.currentUser?.id===uid&&state.page===page;
    const write=async (button,fn)=>{button.disabled=true;try{await fn();if(current()){showToast('Kaydedildi.');void load();}}catch(e){if(current())showToast('İşlem başarısız: '+e.message);}finally{button.disabled=false;}};
    const form=(id,fn)=>{const f=h.querySelector('#'+id);if(f)f.onsubmit=e=>{e.preventDefault();void write(f.querySelector('button[type=submit]'),()=>fn(new FormData(f)));};};
    if(!uid||!supabaseClient){h.textContent='Oturum açmanız gerekiyor.';return;}
    try{
      if(page==='learning-memory'&&students.includes(role)){
        const cards=await checked(supabaseClient.from('learning_cards').select('*').eq('student_id',uid).order('due_at'));if(!current())return;
        const due=cards.filter(c=>new Date(c.due_at)<=new Date());
        h.innerHTML=`<div class="ec-mm-stats"><div><strong>${cards.length}</strong><small>Toplam kart</small></div><div><strong>${due.length}</strong><small>Bugünkü tekrar</small></div><div><strong>${cards.filter(c=>c.kind==='mistake').length}</strong><small>Yanlış soru</small></div></div><h2>Yeni bilgi kartı</h2><form id="ecCardForm" class="ec-mm-form"><label>Ders / konu<input name="subject" required maxlength="100"></label><label>Tür<select name="kind"><option value="flashcard">Bilgi kartı</option><option value="mistake">Yanlış soru</option></select></label><label>Soru<textarea name="prompt" required maxlength="2000"></textarea></label><label>Cevap / açıklama<textarea name="answer" required maxlength="3000"></textarea></label><button type="submit" class="btn btn-primary">Kartı kaydet</button></form><h2>Tekrar sırası</h2><p>Önce cevabı kendin hatırlamaya çalış. Sonra kartı aç.</p><div id="ecReview"></div><h2>Kart arşivim</h2><div id="ecCardArchive"></div>`;
        form('ecCardForm',d=>checked(supabaseClient.from('learning_cards').insert({student_id:uid,subject:d.get('subject').trim(),kind:d.get('kind'),prompt:d.get('prompt').trim(),answer:d.get('answer').trim()})));
        const review=h.querySelector('#ecReview');if(!due.length)review.textContent='Şu anda tekrar bekleyen kart yok.';else{
          const c=due[0];review.innerHTML=`<article class="ec-mm-review"><small>${esc(c.subject)}</small><h3>${esc(c.prompt)}</h3><button class="btn btn-light" type="button" data-reveal>Cevabı göster</button><div hidden data-answer><p>${esc(c.answer)}</p><div class="ec-mm-actions"><button class="btn btn-light" data-grade="0">Hatırlamadım</button><button class="btn btn-primary" data-grade="1">Hatırladım</button></div></div></article>`;
          review.querySelector('[data-reveal]').onclick=e=>{e.currentTarget.hidden=true;review.querySelector('[data-answer]').hidden=false;};
          review.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{const stage=b.dataset.grade==='1'?Math.min(c.stage+1,5):0;const days=[0,1,3,7,14,30][stage];const delay=days?days*86400000:600000;review.querySelectorAll('[data-grade]').forEach(x=>x.disabled=true);void write(b,async()=>{try{await checked(supabaseClient.from('learning_cards').update({stage,due_at:new Date(Date.now()+delay).toISOString()}).eq('id',c.id).eq('student_id',uid));}finally{review.querySelectorAll('[data-grade]').forEach(x=>x.disabled=false);}});});
        }
        const archive=h.querySelector('#ecCardArchive');for(const c of cards){const row=document.createElement('article');row.className='ec-mm-row';row.innerHTML=`<div><strong>${esc(c.subject)} · ${esc(c.prompt)}</strong><small>Sonraki tekrar: ${esc(new Date(c.due_at).toLocaleString('tr-TR'))}</small></div><button class="btn btn-light" type="button">Sil</button>`;const b=row.querySelector('button');b.onclick=()=>{if(confirm('Kart silinsin mi?'))void write(b,()=>checked(supabaseClient.from('learning_cards').delete().eq('id',c.id).eq('student_id',uid)));};archive.append(row);}
      }else if(page==='edu-mentor'&&students.includes(role)){
        const req=await checked(supabaseClient.from('mentor_requests').select('*').eq('student_id',uid).maybeSingle());if(!current())return;
        if(!req){h.innerHTML=`<h2>Mentor talep et</h2><p>Demo eşleştirme yönetici onayıyla yapılır. Kişisel iletişim bilgisi veya hassas bilgi yazma.</p><form id="ecMentorRequest" class="ec-mm-form"><label>Bu ayki öğrenme hedefim<textarea name="goal" required minlength="3" maxlength="500"></textarea></label><button type="submit" class="btn btn-primary">Talep oluştur</button></form>`;form('ecMentorRequest',d=>checked(supabaseClient.from('mentor_requests').insert({student_id:uid,goal:d.get('goal').trim()})));return;}
        h.innerHTML=`<h2>${req.mentor_id?'Demo mentor eşleştirildi':'Eşleştirme bekleniyor'}</h2><p>${esc(req.goal)}</p><p>Görüşme süresi: 60 dakika. Bu ekran gerçek görüşme başlatmaz.</p>`;
        if(req.mentor_id){const meetings=await checked(supabaseClient.from('mentor_meetings').select('*').eq('student_id',uid).order('starts_at'));if(!current())return;h.insertAdjacentHTML('beforeend',`<form id="ecMeetingForm" class="ec-mm-form"><label>Görüşme zamanı<input type="datetime-local" name="when" required></label><button type="submit" class="btn btn-primary">Görüşme talep et</button></form><h2>Görüşme takvimim</h2>${meetingRows(meetings,false)}`);form('ecMeetingForm',d=>checked(supabaseClient.from('mentor_meetings').insert({student_id:uid,starts_at:new Date(d.get('when')).toISOString()})));}
      }else if(page==='edu-mentor'&&mentors.includes(role)){
        const a=await checked(supabaseClient.from('mentor_applications').select('*').eq('mentor_id',uid).maybeSingle());if(!current())return;
        if(!a){h.innerHTML=`<h2>Mentor olmak istiyorum</h2><p>Bu bir demo başvurusudur; gerçek yetkinlik doğrulaması veya kazanç sağlamaz.</p><form id="ecMentorApply" class="ec-mm-form"><label>Uzmanlık alanı<textarea name="expertise" required minlength="3" maxlength="500"></textarea></label><button type="submit" class="btn btn-primary">Başvur</button></form>`;form('ecMentorApply',d=>checked(supabaseClient.from('mentor_applications').insert({mentor_id:uid,expertise:d.get('expertise').trim()})));return;}
        h.innerHTML=`<h2>Başvuru: ${esc(labels[a.status]||a.status)}</h2><p>${esc(a.expertise)}</p>`;
        if(a.status==='approved'){const [reqs,meetings]=await Promise.all([checked(supabaseClient.from('mentor_requests').select('student_id,goal').eq('mentor_id',uid)),checked(supabaseClient.from('mentor_meetings').select('*').order('starts_at'))]);if(!current())return;h.insertAdjacentHTML('beforeend',`<h2>Paylaşılan hedefler</h2>${reqs.map(r=>`<p>${esc(r.goal)}</p>`).join('')||'<p>Henüz eşleştirme yok.</p>'}<h2>Görüşme talepleri</h2>${meetingRows(meetings,true)}`);h.querySelectorAll('[data-meeting]').forEach(b=>b.onclick=()=>void write(b,()=>checked(supabaseClient.from('mentor_meetings').update({status:b.dataset.status}).eq('id',b.dataset.meeting).eq('status','pending').select('id').single())));}
      }else h.textContent='Bu alan hesabınız için açık değil.';
    }catch(e){if(current()){h.textContent='Veriler yüklenemedi: '+e.message;const b=document.createElement('button');b.className='btn btn-light';b.textContent='Tekrar dene';b.onclick=load;h.append(b);}}
  }
  const labels={pending:'Bekliyor',approved:'Demo onaylı',rejected:'Reddedildi',confirmed:'Onaylandı',declined:'Reddedildi'};
  function meetingRows(rows,manage){return rows.map(m=>`<article class="ec-mm-row"><div><strong>${esc(new Date(m.starts_at).toLocaleString('tr-TR'))} · 60 dk</strong><small>${esc(labels[m.status])}</small></div>${manage&&m.status==='pending'?`<div class="ec-mm-actions"><button class="btn btn-primary" data-meeting="${esc(m.id)}" data-status="confirmed">Onayla</button><button class="btn btn-light" data-meeting="${esc(m.id)}" data-status="declined">Reddet</button></div>`:''}</article>`).join('')||'<p>Henüz görüşme yok.</p>';}
})();
