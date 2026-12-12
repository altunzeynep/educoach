/* Two independent learning modules. No personal data or database writes. */
(() => {
  const words = [
    ['A1','book','kitap','I read a book.'],['A1','friend','arkadaş','She is my friend.'],['A1','morning','sabah','Good morning!'],['A1','learn','öğrenmek','I learn English.'],['A1','water','su','I drink water.'],['A1','school','okul','We go to school.'],
    ['A2','improve','geliştirmek','I want to improve my English.'],['A2','borrow','ödünç almak','Can I borrow your pen?'],['A2','usually','genellikle','I usually walk to school.'],['A2','enough','yeterli','We have enough time.'],['A2','choose','seçmek','Choose an answer.'],['A2','remember','hatırlamak','I remember your name.'],
    ['B1','achieve','başarmak','You can achieve your goal.'],['B1','avoid','kaçınmak','Avoid unnecessary distractions.'],['B1','effort','çaba','Learning takes effort.'],['B1','although','-e rağmen','Although it was late, we continued.'],['B1','challenge','zorluk','This is a new challenge.'],['B1','benefit','fayda','Reading has many benefits.']
  ];
  const shuffle = a => {const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
  let level='A1',mode='cards',index=0,score=0,deck=[],revealed=false,answered=false;
  const root=()=>document.getElementById('ecEnglishBody');
  function reset(){deck=shuffle(words.filter(w=>w[0]===level));index=0;score=0;revealed=false;answered=false;draw();}
  function draw(){const el=root();if(!el)return;
    const w=deck[index];
    el.innerHTML=`<div class="ec-lc-tabs" aria-label="Seviye">${['A1','A2','B1'].map(l=>`<button type="button" data-level="${l}" aria-pressed="${l===level}">${l}</button>`).join('')}</div><div class="ec-lc-tabs"><button type="button" data-mode="cards" aria-pressed="${mode==='cards'}">Kelime kartları</button><button type="button" data-mode="quiz" aria-pressed="${mode==='quiz'}">Mini test</button></div><div id="ecEnglishActivity" aria-live="polite"></div>`;
    el.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{level=b.dataset.level;reset()});el.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;reset()});
    const a=el.querySelector('#ecEnglishActivity');
    if(!w){a.innerHTML=`<h2>Alıştırma tamamlandı!</h2><p>${mode==='quiz'?`${score}/${deck.length} doğru cevap`:`${deck.length} kelime inceledin.`}</p><button class="btn btn-primary" id="ecEnglishRestart">Tekrar başla</button>`;a.querySelector('button').onclick=reset;return;}
    a.innerHTML=`<small>${index+1} / ${deck.length}</small><div class="ec-lc-progress"><span style="width:${100*(index+1)/deck.length}%"></span></div><div class="ec-word"><small>${level} · Kelime çalışması</small><h2>${w[1]}</h2><p>${w[3]}</p></div>`;
    if(mode==='cards'){
      const b=document.createElement('button');b.className='btn btn-primary';b.textContent='Anlamını göster';b.onclick=()=>{if(revealed)return;revealed=true;const p=document.createElement('p');p.className='ec-lc-feedback';p.textContent=w[2];a.insertBefore(p,b);b.disabled=true;nextButton(a)};a.append(b);
    }else{
      const options=shuffle([w[2],...shuffle(words.filter(x=>x[2]!==w[2]).map(x=>x[2])).slice(0,3)]);
      const grid=document.createElement('div');grid.className='ec-lc-options';a.append(grid);
      options.forEach(v=>{const b=document.createElement('button');b.type='button';b.textContent=v;b.onclick=()=>{if(answered)return;answered=true;if(v===w[2])score++;for(const x of grid.children){x.disabled=true;if(x.textContent===w[2])x.classList.add('correct');else if(x===b)x.classList.add('incorrect');}const p=document.createElement('p');p.className='ec-lc-feedback';p.textContent=v===w[2]?'Doğru!':`Doğru cevap: ${w[2]}`;a.append(p);nextButton(a)};grid.append(b)});
    }
  }
  function nextButton(a){const b=document.createElement('button');b.className='btn btn-primary';b.textContent=index+1===deck.length?'Sonucu gör':'Sonraki kelime';b.onclick=()=>{index++;revealed=false;answered=false;draw()};a.append(b);}
  pageRegistry['edu-english']={title:'EduEnglish',render:()=>['student','qa_student'].includes(state.role)?`<section class="ec-lc"><header class="ec-lc-hero"><small>EDUENGLISH / PRACTICE</small><h1>Every word is a new world.</h1><p>Kelime öğren, kendini dene, kendi ritminde ilerle.</p></header><div class="card" id="ecEnglishBody"></div><div class="card ec-lc-resources"><h2>Dinleme ve ek pratik</h2><p>British Council kaynakları · İnternet bağlantısı gerekir.</p><a href="https://learnenglish.britishcouncil.org/free-resources/listening" target="_blank" rel="noopener noreferrer">Dinleme alıştırmaları ↗</a><a href="https://learnenglishteens.britishcouncil.org/vocabulary" target="_blank" rel="noopener noreferrer">Kelime alıştırmaları ↗</a><small>Seviye etiketleri örnek alıştırma gruplarıdır; dil yeterliliği ölçümü değildir. Sonuçlar bu oturumda tutulur.</small></div></section>`:'<p>Bu alan öğrenci hesabına özeldir.</p>'};
  const guides=[
    ['İletişim','Her gün kısa bir sohbet','Çocuğunuza bugün neyin kolay, neyin zor geldiğini sorun. Cevabını kesmeden dinleyin.'],
    ['Çalışma düzeni','Birlikte ulaşılabilir hedef belirleyin','Haftalık planı çocuğunuzla birlikte oluşturun. Molalara ve dinlenmeye yer ayırın.'],
    ['Sınav dönemi','Sonuçtan önce çabayı görün','Notu başka öğrencilerle karşılaştırmak yerine bir sonraki öğrenme adımını konuşun.'],
    ['Teknoloji','Ortak ekran kuralları','Ders sırasında bildirimleri kapatma gibi uygulanabilir kuralları birlikte belirleyin.'],
    ['İletişim','Ergenlik döneminde destek','Çocuğunuzun düşüncelerine alan açın. Uzun süren belirgin sıkıntılarda okul rehberlik servisi veya uygun uzmandan destek isteyin.']
  ];
  const sources=[['UNICEF Türkiye — Ergenlik çağındaki çocuğunuzun ruh sağlığını desteklemek','https://www.unicef.org/turkiye/hikayeler/ergenlik-%C3%A7a%C4%9F%C4%B1ndaki-%C3%A7ocu%C4%9Funuzun-ruh-sa%C4%9Fl%C4%B1%C4%9F%C4%B1n%C4%B1-desteklemek-i%C3%A7in-yapabilece%C4%9Finiz-d%C3%B6rt-%C5%9Fey'],['UNICEF Türkiye — Küçük çocuğunuzla etkili iletişim','https://www.unicef.org/turkiye/hikayeler/k%C3%BC%C3%A7%C3%BCk-%C3%A7ocu%C4%9Funuzla-nas%C4%B1l-etkili-bir-ileti%C5%9Fim-kurars%C4%B1n%C4%B1z']];
  pageRegistry['parent-academy']={title:'Veli Akademisi',render:()=>state.role==='parent'?`<section class="ec-lc"><header class="ec-lc-hero ec-parent-hero"><small>VELİ AKADEMİSİ</small><h1>Çocuğum için neler yapabilirim?</h1><p>Kontrol etmek yerine destek olmak için küçük, uygulanabilir adımlar.</p></header><div class="ec-lc-tabs" id="ecParentFilters">${['Tümü',...new Set(guides.map(g=>g[0]))].map((g,i)=>`<button type="button" data-guide="${g}" aria-pressed="${i===0}">${g}</button>`).join('')}</div><div class="ec-guide-grid">${guides.map(g=>`<article class="card ec-guide" data-category="${g[0]}"><small>${g[0]} · 1 dk</small><h2>${g[1]}</h2><p>${g[2]}</p></article>`).join('')}</div><div class="card ec-lc-resources"><h2>Güvenilir kaynaklar</h2>${sources.map(s=>`<a href="${s[1]}" target="_blank" rel="noopener noreferrer">${s[0]} ↗</a>`).join('')}<small>Genel eğitim önerileridir; bireysel uzman değerlendirmesi yerine geçmez.</small></div></section>`:'<p>Bu alan veli hesabına özeldir.</p>'};
  for(const r of ['student','qa_student'])menuConfig[r].splice(2,0,['edu-english','EN','EduEnglish']);
  menuConfig.parent.splice(2,0,['parent-academy','▤','Veli Akademisi']);
  const previous=renderApp;
  renderApp=function(){previous();if(state.page==='edu-english'&&root()){level='A1';mode='cards';reset();}if(state.page==='parent-academy'){const f=document.getElementById('ecParentFilters');if(f)f.querySelectorAll('button').forEach(b=>b.onclick=()=>{f.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));content.querySelectorAll('.ec-guide').forEach(x=>x.hidden=b.dataset.guide!=='Tümü'&&x.dataset.category!==b.dataset.guide);});}};
})();
