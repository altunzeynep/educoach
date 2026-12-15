/* EduCoach curriculum: account-owned progress; catalog managed in Supabase. */
(() => {
  const statuses = [['','Başlamadım'],['learning','Öğreniyorum'],['practicing','Pekiştiriyorum'],['completed','Tamamladım'],['review','Tekrar gerekli']];
  let track=null, owner=null, generation=0;

    function profileTracks() {
        return window.EduAcademic?.tracks?.() || [];
    }

    
    function subjectAllowed(topic) {

        const p = DB.currentProfile || {};
        const subject = String(topic.subject || '').trim();

        if(track === 'YDT') {

            const language = {
                English:'İngilizce',
                German:'Almanca',
                French:'Fransızca',
                Arabic:'Arapça',
                Russian:'Rusça'
            }[p.foreign_language];

            return p.exam_track === 'DIL' &&
                   subject === language;
        }

        if(track !== 'AYT') return true;

        const fields = {
            SAY:[
                'Matematik',
                'Geometri',
                'Fizik',
                'Kimya',
                'Biyoloji'
            ],
            EA:[
                'Matematik',
                'Geometri',
                'Türk Dili ve Edebiyatı',
                'Edebiyat',
                'Tarih-1',
                'Coğrafya-1'
            ],
            SOZ:[
                'Türk Dili ve Edebiyatı',
                'Edebiyat',
                'Tarih-1',
                'Tarih-2',
                'Coğrafya-1',
                'Coğrafya-2',
                'Felsefe Grubu',
                'Din Kültürü',
                'Din Kültürü ve Ahlak Bilgisi'
            ]
        };

        return (fields[p.exam_track] || [])
            .includes(subject);
    }

  const allowed=()=>['student','qa_student'].includes(state.role)&&!!DB.currentUser;
  pageRegistry.curriculum={title:'Konu takibi',render:()=>`<section class="ec-curriculum"><div class="ec-curriculum-hero"><small>ÖĞRENME HARİTAM</small><h1>Her konu, yeni bir adım.</h1><p>Eğitim profiline uygun konuları takip et ve gelişimini kaydet.</p></div><div id="ecCurriculumBody" class="card" aria-live="polite">Konular yükleniyor…</div></section>`};
  for(const role of ['student','qa_student'])menuConfig[role].splice(2,0,['curriculum','▤','Konu Takibi']);
  const original=renderApp;
  renderApp=function(){original(); if(state.page==='curriculum')void load();};
  async function load(){
    const host=document.getElementById('ecCurriculumBody');if(!host)return;
    if(!allowed()){host.textContent='Bu alan öğrenci hesabına özeldir.';return;}
    const uid=DB.currentUser.id;
    const tracks=profileTracks();

    if(owner!==uid || !tracks.includes(track)) {
        owner=uid;
        track=tracks[0] || null;
    }

    if(!tracks.length) {
        host.innerHTML =
          '<h2>Kademene özel öğrenme haritası</h2>'+
          '<p>Bu kademe veya alan için konu kataloğu henüz tamamlanmadı. Yanlış sınav içeriği gösterilmez.</p>'+
          '<button class="btn btn-light" id="ecOpenLessons">Derslerimi görüntüle</button>';

        host.querySelector('#ecOpenLessons').onclick=()=>{
            state.page='lessons';
            renderApp();
        };

        return;
    }
    const token=++generation;const current=()=>host.isConnected&&DB.currentUser?.id===uid&&token===generation;
    try{
      const [topics,progress]=await Promise.all([supabaseClient.from('curriculum_topics').select('id,subject,title,sort_order').eq('track',track).order('sort_order').order('title'),supabaseClient.from('curriculum_progress').select('topic_id,status').eq('student_id',uid)]);
      if(!current())return;if(topics.error||progress.error)throw topics.error||progress.error;
      const rows=(topics.data||[]).filter(subjectAllowed), saved=new Map((progress.data||[]).map(p=>[p.topic_id,p.status]));
      host.innerHTML=`<div class="ec-curriculum-tabs" aria-label="Sınav seçimi">${tracks.map(t=>`<button type="button" data-track="${t}" aria-pressed="${t===track}">${t}</button>`).join('')}</div><div class="ec-curriculum-summary"><strong id="ecCurrCount"></strong><div class="progress"><span id="ecCurrBar"></span></div><small>İşaretlediğin konular; öğrenme düzeyinin bağımsız ölçümü değildir.</small></div><div id="ecCurrTopics"></div>`;
      host.querySelectorAll('[data-track]').forEach(b=>b.onclick=()=>{track=b.dataset.track;void load()});
      const update=()=>{const done=rows.filter(t=>saved.get(t.id)==='completed').length;host.querySelector('#ecCurrCount').textContent=`${done} / ${rows.length} konu tamamlandı`;host.querySelector('#ecCurrBar').style.width=(rows.length?done/rows.length*100:0)+'%';};update();
      const list=host.querySelector('#ecCurrTopics');if(!rows.length)list.textContent='Bu sınav için henüz konu eklenmedi.';
      for(const subject of [...new Set(rows.map(t=>t.subject))]){
        const h=document.createElement('h3');h.textContent=subject;list.append(h);
        for(const topic of rows.filter(t=>t.subject===subject)){
          const label=document.createElement('label');label.className='ec-topic';const name=document.createElement('span');name.textContent=topic.title;const select=document.createElement('select');
          for(const [v,t] of statuses)select.add(new Option(t,v));select.value=saved.get(topic.id)||'';label.append(name,select);list.append(label);
          select.onchange=async()=>{const value=select.value;select.disabled=true;try{const result=value?await supabaseClient.from('curriculum_progress').upsert({student_id:uid,topic_id:topic.id,status:value},{onConflict:'student_id,topic_id'}):await supabaseClient.from('curriculum_progress').delete().eq('student_id',uid).eq('topic_id',topic.id);if(result.error)throw result.error;if(!current())return;saved.set(topic.id,value);update();showToast('Konu durumu kaydedildi.');}catch(e){if(current()){select.value=saved.get(topic.id)||'';showToast('Kaydedilemedi: '+e.message)}}finally{select.disabled=false}};
        }
      }
    }catch(e){if(current()){host.textContent='Konular yüklenemedi: '+e.message;const b=document.createElement('button');b.className='btn btn-light';b.textContent='Tekrar dene';b.onclick=load;host.append(b)}}
  }
})();
