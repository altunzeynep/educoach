/* Local practice only. No public ranking or school account is required. */
(() => {
const questions = [
['Coğrafya','Dünya’nın en büyük okyanusu hangisidir?','Pasifik','Atlantik','Hint','Arktik'],
['Coğrafya','Türkiye’nin başkenti neresidir?','Ankara','İstanbul','İzmir','Bursa'],
['Coğrafya','Nil Nehri hangi kıtadadır?','Afrika','Asya','Avrupa','Okyanusya'],
['Coğrafya','Japonya’nın başkenti neresidir?','Tokyo','Seul','Pekin','Bangkok'],
['Tarih','İstanbul hangi yılda fethedildi?','1453','1492','1071','1923'],
['Tarih','Türkiye Cumhuriyeti hangi yılda kuruldu?','1923','1920','1919','1938'],
['Tarih','Rönesans ilk olarak hangi ülkede gelişti?','İtalya','İspanya','Norveç','Polonya'],
['Tarih','Yazının erken örneklerini geliştiren Mezopotamya uygarlığı hangisidir?','Sümerler','Vikingler','İnkalar','Aztekler'],
['Bilim','Suyun kimyasal formülü nedir?','H₂O','CO₂','O₂','NaCl'],
['Bilim','Altının kimyasal sembolü nedir?','Au','Ag','Fe','Al'],
['Bilim','Güneş sistemindeki en büyük gezegen hangisidir?','Jüpiter','Mars','Dünya','Merkür'],
['Bilim','Bitkiler fotosentez sırasında hangi gazı kullanır?','Karbondioksit','Helyum','Neon','Argon'],
['İngilizce','Which word means “to improve”?','Enhance','Destroy','Avoid','Forget'],
['İngilizce','What is the opposite of “early”?','Late','Fast','Near','Small'],
['İngilizce','Choose the correct sentence.','She likes music.','She like music.','She liking music.','She likes musics.'],
['İngilizce','What does “curious” mean in Turkish?','Meraklı','Yorgun','Üzgün','Kızgın'],
['Genel Kültür','Mona Lisa’nın ressamı kimdir?','Leonardo da Vinci','Monet','Picasso','Van Gogh'],
['Genel Kültür','Bir oktav kaç yarım ses içerir?','12','5','8','10'],
['Genel Kültür','Don Kişot’un yazarı kimdir?','Miguel de Cervantes','Victor Hugo','Tolstoy','Dante'],
['Genel Kültür','Satrançta her oyuncu oyuna kaç taşla başlar?','16','12','20','8']
];
const arena=document.getElementById('guestArena'), body=document.getElementById('arenaBody');
let nickname='', round=[], pos=0, score=0;
function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function setup(){body.innerHTML=`<span class="ec-kicker" style="color:#c5a7ff">EDUARENA / 01</span><h1 id="arenaTitle">Merakınla yarış.</h1><p>Bilgini dene, yeni şeyler öğren. Hesap açmak zorunda değilsin.</p><form id="arenaForm"><label for="arenaName">Takma adın</label><input id="arenaName" maxlength="20" required placeholder="Örn. Atlas" autocomplete="off"><label for="arenaCategory">Kategori</label><select id="arenaCategory"><option value="all">Karışık · 20 soru</option>${['Coğrafya','Tarih','Bilim','İngilizce','Genel Kültür'].map(c=>`<option>${c}</option>`).join('')}</select><button class="ec-primary">Oyuna başla →</button></form><p class="ec-arena-note">Yerel antrenman: sonuçlar internete gönderilmez. Gerçek adını veya kişisel bilgilerini kullanma.</p>`;
body.querySelector('#arenaName').value=nickname;body.querySelector('#arenaForm').onsubmit=e=>{e.preventDefault();nickname=body.querySelector('#arenaName').value.trim();if(!nickname){body.querySelector('#arenaName').focus();return}const c=body.querySelector('#arenaCategory').value;round=shuffle(questions.filter(q=>c==='all'||q[0]===c));pos=0;score=0;renderQuestion()};}
function renderQuestion(){const q=round[pos];body.innerHTML=`<div class="ec-quiz-meta"><span>${q[0]} · ${pos+1}/${round.length}</span><span>${score} XP</span></div><div class="ec-progress"><i style="width:${100*pos/round.length}%"></i></div><h1 id="arenaTitle"></h1><div class="ec-quiz-options"></div><p id="arenaFeedback" role="status"></p><button id="arenaNext" class="ec-primary hidden">${pos===round.length-1?'Sonucu gör':'Sonraki soru →'}</button>`;body.querySelector('h1').textContent=q[1];const options=body.querySelector('.ec-quiz-options');for(const value of shuffle(q.slice(2))){const b=document.createElement('button');b.className='ec-answer';b.textContent=value;b.onclick=()=>{const correct=value===q[2];if(correct)score+=100;for(const el of options.children){el.disabled=true;if(el.textContent===q[2])el.classList.add('correct')}if(!correct)b.classList.add('wrong');body.querySelector('#arenaFeedback').textContent=correct?'Doğru! +100 XP':'Doğru cevap: '+q[2];body.querySelector('#arenaNext').classList.remove('hidden');body.querySelector('#arenaNext').focus()};options.append(b)}body.querySelector('#arenaNext').onclick=()=>{pos++;if(pos<round.length)renderQuestion();else finish()};}
function finish(){body.innerHTML=`<span class="ec-kicker" style="color:#c5a7ff">TUR TAMAMLANDI</span><h1 id="arenaTitle"></h1><div class="ec-result">${score} XP</div><p>${score/100} / ${round.length} doğru cevap</p><button id="arenaReplay" class="ec-primary">Yeni oyun</button><p class="ec-arena-note">Bu puan yalnızca bu antrenmana aittir; küresel sıralamaya eklenmedi.</p>`;body.querySelector('h1').textContent='Tebrikler, '+nickname+'!';body.querySelector('#arenaReplay').onclick=setup;}
document.getElementById('guestStart').onclick=()=>{if(DB.currentUser)return;landing.classList.add('hidden');authSection.classList.add('hidden');app.classList.add('hidden');arena.classList.remove('hidden');setup();window.scrollTo(0,0)};
document.getElementById('guestBack').onclick=()=>{arena.classList.add('hidden');body.replaceChildren();nickname='';round=[];showLandingScreen();window.scrollTo(0,0)};
})();
