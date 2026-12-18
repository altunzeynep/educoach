/* EduArena: local practice; the answer keys below are not used for ranked play. */
(() => {
  "use strict";
  const guest = document.getElementById("guestArena");
  const guestBody = document.getElementById("arenaBody");
  if (!guest || !guestBody) return;
  const bank = [
    // Sample questions: replace or extend the bank with your own original questions.
    // difficulty, category, question, correct answer, four wrong answers
    ["easy","Coğrafya","Türkiye'nin başkenti neresidir?","Ankara","İstanbul","İzmir","Bursa","Antalya"],
    ["easy","Coğrafya","Japonya'nın başkenti neresidir?","Tokyo","Seul","Pekin","Bangkok","Osaka"],
    ["easy","Coğrafya","Nil Nehri hangi kıtadadır?","Afrika","Asya","Avrupa","Okyanusya","Kuzey Amerika"],
    ["easy","Tarih","Türkiye Cumhuriyeti hangi yılda ilan edildi?","1923","1920","1919","1938","1924"],
    ["easy","Tarih","İstanbul hangi yılda fethedildi?","1453","1492","1071","1923","1402"],
    ["easy","Bilim","Suyun kimyasal formülü nedir?","H₂O","CO₂","O₂","NaCl","H₂"],
    ["easy","Bilim","Güneş sistemindeki en büyük gezegen hangisidir?","Jüpiter","Mars","Dünya","Merkür","Venüs"],
    ["easy","İngilizce","What is the opposite of early?","Late","Fast","Near","Small","Old"],
    ["easy","İngilizce","What does curious mean in Turkish?","Meraklı","Yorgun","Üzgün","Kızgın","Sessiz"],
    ["easy","Genel Kültür","Satrançta her oyuncu kaç taşla oyuna başlar?","16","12","20","8","24"],
    ["easy","Matematik","7 × 8 kaçtır?","56","48","54","64","63"],
    ["easy","Matematik","Bir saatte kaç dakika vardır?","60","30","100","24","90"],
    ["easy","Türkçe","Hangisi bir renk adıdır?","Mor","Masa","Kalem","Kuş","Deniz"],
    ["easy","Bilim","Dünya'nın doğal uydusu nedir?","Ay","Mars","Güneş","Venüs","Merkür"],
    ["easy","Coğrafya","Türkiye'nin güneyindeki deniz hangisidir?","Akdeniz","Karadeniz","Baltık Denizi","Kuzey Denizi","Hazar Denizi"],
    ["easy","Genel Kültür","Bir haftada kaç gün vardır?","7","5","6","8","10"],
    ["easy","Matematik","25 + 17 kaçtır?","42","32","41","43","52"],
    ["easy","Türkçe","Büyük kelimesinin zıt anlamlısı hangisidir?","Küçük","Uzun","Geniş","Yüksek","Kalın"],
    ["easy","Bilim","İnsanlar solunum için hangi gazı kullanır?","Oksijen","Helyum","Neon","Argon","Metan"],
    ["easy","Edebiyat","İstiklâl Marşı'nın şairi kimdir?","Mehmet Âkif Ersoy","Yahya Kemal","Orhan Veli","Tevfik Fikret","Nazım Hikmet"],
    ["medium","Coğrafya","Dünya'nın en büyük okyanusu hangisidir?","Pasifik","Atlantik","Hint","Arktik","Güney Okyanusu"],
    ["medium","Tarih","Rönesans ilk olarak hangi ülkede gelişti?","İtalya","İspanya","Norveç","Polonya","Portekiz"],
    ["medium","Tarih","Yazının erken örneklerini geliştiren Mezopotamya uygarlığı hangisidir?","Sümerler","Vikingler","İnkalar","Aztekler","Hititler"],
    ["medium","Bilim","Altının kimyasal sembolü nedir?","Au","Ag","Fe","Al","Cu"],
    ["medium","Bilim","Bitkiler fotosentez sırasında hangi gazı kullanır?","Karbondioksit","Helyum","Neon","Argon","Metan"],
    ["medium","İngilizce","Which word means to improve?","Enhance","Destroy","Avoid","Forget","Reduce"],
    ["medium","İngilizce","Choose the correct sentence.","She likes music.","She like music.","She liking music.","She likes musics.","She to like music."],
    ["medium","Genel Kültür","Mona Lisa'nın ressamı kimdir?","Leonardo da Vinci","Monet","Picasso","Van Gogh","Rembrandt"],
    ["medium","Genel Kültür","Bir oktav kaç yarım ses içerir?","12","5","8","10","7"],
    ["medium","Edebiyat","Don Kişot'un yazarı kimdir?","Miguel de Cervantes","Victor Hugo","Tolstoy","Dante","Goethe"],
    ["medium","Matematik","240'ın yüzde 15'i kaçtır?","36","24","30","48","40"],
    ["medium","Matematik","3x + 7 = 22 ise x kaçtır?","5","4","6","7","3"],
    ["medium","Türkçe","Hangisi türemiş bir sözcüktür?","Kitaplık","Ev","Su","Taş","Masa"],
    ["medium","Edebiyat","Çalıkuşu romanının yazarı kimdir?","Reşat Nuri Güntekin","Halide Edib Adıvar","Yakup Kadri Karaosmanoğlu","Peyami Safa","Ahmet Hamdi Tanpınar"],
    ["medium","Coğrafya","Ekvator'un enlem değeri kaç derecedir?","0","23","45","66","90"],
    ["medium","Bilim","Hücrenin enerji üretiminde başlıca rol oynayan organel hangisidir?","Mitokondri","Ribozom","Golgi aygıtı","Lizozom","Çekirdekçik"],
    ["medium","Tarih","TBMM hangi tarihte açılmıştır?","23 Nisan 1920","19 Mayıs 1919","29 Ekim 1923","30 Ağustos 1922","24 Temmuz 1923"],
    ["medium","Genel Kültür","Dünya'nın en büyük yüzölçümüne sahip ülkesi hangisidir?","Rusya","Kanada","Çin","Brezilya","Avustralya"],
    ["medium","Matematik","Bir üçgenin iç açıları toplamı kaç derecedir?","180","90","270","360","120"],
    ["medium","İngilizce","Which is the past tense of write?","Wrote","Written","Writing","Writes","Writed"],
    ["hard","Matematik","2 üzeri 5 ile 3 üzeri 3 toplamı kaçtır?","59","55","64","49","61"],
    ["hard","Matematik","x² - 7x + 12 = 0 denkleminin kökleri hangileridir?","3 ve 4","2 ve 6","1 ve 12","-3 ve -4","2 ve 5"],
    ["hard","Matematik","Bir zar iki kez atılıyor. İki atışın da 6 gelme olasılığı nedir?","1/36","1/12","1/6","1/18","1/72"],
    ["hard","Matematik","12 ve 18'in en küçük ortak katı kaçtır?","36","72","24","54","6"],
    ["hard","Matematik","f(x)=2x²-3 ise f(-2) kaçtır?","5","-11","1","11","-5"],
    ["hard","Bilim","Atom numarası neyi gösterir?","Proton sayısı","Nötron sayısı","Kütle numarası","İzotop sayısı","Elektron katmanı sayısı"],
    ["hard","Bilim","DNA'da adenin hangi bazla eşleşir?","Timin","Guanin","Sitozin","Urasil","Riboz"],
    ["hard","Bilim","SI sisteminde elektriksel direncin birimi nedir?","Ohm","Volt","Amper","Watt","Joule"],
    ["hard","Bilim","Deniz seviyesinde saf suyun normal kaynama sıcaklığı kaç °C'dir?","100","90","110","80","120"],
    ["hard","Coğrafya","Başlangıç meridyeni hangisidir?","Greenwich","Ekvator","Yengeç Dönencesi","Oğlak Dönencesi","Tarih değiştirme çizgisi"],
    ["hard","Coğrafya","Hangi ülkenin Atlantik Okyanusu'na kıyısı yoktur?","Nepal","Portekiz","Fas","Brezilya","Norveç"],
    ["hard","Tarih","Lozan Barış Antlaşması hangi yıl imzalandı?","1923","1920","1921","1922","1924"],
    ["hard","Tarih","Magna Carta hangi yıl kabul edildi?","1215","1066","1492","1453","1517"],
    ["hard","Edebiyat","Huzur romanının yazarı kimdir?","Ahmet Hamdi Tanpınar","Oğuz Atay","Yaşar Kemal","Orhan Kemal","Sabahattin Ali"],
    ["hard","Edebiyat","Kutadgu Bilig'in yazarı kimdir?","Yusuf Has Hacib","Kaşgarlı Mahmud","Âşık Paşa","Ali Şir Nevai","Ahmet Yesevi"],
    ["hard","Türkçe","Hangisinde sıfat tamlaması vardır?","Eski kitap","Kitabın kapağı","Okul bahçesi","Evin kapısı","Çocuğun sesi"],
    ["hard","İngilizce","Complete: If I had known, I ___ earlier.","would have arrived","will arrive","arrived","would arrive","have arrive"],
    ["hard","İngilizce","Which word is closest in meaning to reluctant?","Unwilling","Eager","Certain","Generous","Careless"],
    ["hard","Genel Kültür","Nobel Edebiyat Ödülü'nü kazanan ilk Türk yazar kimdir?","Orhan Pamuk","Yaşar Kemal","Aziz Nesin","Elif Şafak","Nazım Hikmet"],
    ["hard","Genel Kültür","Guernica tablosunun ressamı kimdir?","Pablo Picasso","Salvador Dalí","Claude Monet","Henri Matisse","Paul Cézanne"]
  ];
  const categories = ["all","Genel Kültür","Tarih","Coğrafya","Edebiyat","Türkçe","Matematik","Bilim","İngilizce"];
  const difficulty = {all:"Karışık",easy:"Kolay",medium:"Orta",hard:"Zor"};
  const colors = ["#ffc657","#d4b5ff","#82e7d0","#ffb7d4","#a7d9ff"];
  const scene = pos => {
    const n=1+(pos%20), fallback=1+(pos%6);
    return `url("assets/images/oyun${n}.png")${n===fallback?"":`,url("assets/images/oyun${fallback}.png")`},url("assets/images/oyun1.png")`;
  };
  const escape = v => String(v ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const shuffle = a => {const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;};
  const pool = (c,d) => bank.filter(q=>(c==="all"||q[1]===c)&&(d==="all"||q[0]===d));
  const style = document.createElement("style");
  style.textContent = `
  #guestArena:not(.hidden){min-height:100dvh;background:#24164a;color:#fff;padding:18px clamp(13px,4vw,48px) 55px;}
  #guestArena .ec-arena-header{max-width:1100px;gap:10px;}
  #guestArena .ec-arena-header strong{font:800 28px "Edu Jakarta",system-ui;letter-spacing:-1px;}
  #guestArena .ec-arena-header>span{display:none;}
  #guestArena .ec-arena-body{max-width:1100px;margin:28px auto;}
  .ega{font-family:"Edu DM Sans",system-ui,sans-serif;--e-ink:#2d1c50;color:var(--e-ink);display:grid;gap:18px;min-width:0;}
  .ega *{box-sizing:border-box;}
  .ega h1,.ega h2,.ega h3{font-family:"Edu Jakarta",system-ui,sans-serif;font-weight:800;line-height:1.17;letter-spacing:-.5px;margin:0;}
  .ega p{margin:5px 0;color:inherit!important;line-height:1.5;}
  .ega-hero{border-radius:28px;min-height:245px;padding:clamp(22px,5vw,44px);display:flex;align-items:flex-end;color:white;background-color:#6a36c7;background-image:linear-gradient(100deg,#24134ba8,#42216b25),url('assets/images/oyun1.png'),linear-gradient(120deg,#693dc5,#ef73ac);background-size:cover;background-position:center;overflow:hidden;}
  .ega .ega-hero h1{font-size:clamp(34px,5vw,55px)!important;letter-spacing:-1.5px!important;color:white!important;max-width:580px;}
  .ega .ega-hero p{max-width:510px;margin-top:9px;color:#fff!important;}
  .ega-hero img{width:min(25%,155px);object-fit:contain;margin-left:auto;}
  .ega-modes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
  .ega-mode{border:0;border-radius:22px;color:#2d1c50;padding:20px;min-height:145px;text-align:left;background:#ffc657;display:grid;gap:6px;align-content:space-between;font:inherit;cursor:pointer;}
  .ega-mode:nth-child(2){background:#a7d9ff;}
  .ega-mode:nth-child(3){background:#ffb7d4;}
  .ega-mode strong{font-size:19px;font-weight:800;}
  .ega-mode small{font-size:14px;line-height:1.35;}
  .ega-mode span{font-size:24px;}
  .ega-card{background:#fff;color:#2d1c50;border-radius:24px;padding:clamp(18px,3vw,28px);box-shadow:0 4px 18px #17112b18;min-width:0;}
  .ega-card h2{font-size:24px!important;color:#2d1c50!important;}
  .ega label{display:grid;gap:6px;margin:10px 0 3px;color:#493669;font-size:14px;font-weight:700;}
  .ega input,.ega select{font:inherit;font-size:16px!important;width:100%;min-height:48px;background:#f5efff!important;color:#2d1c50!important;border:1px solid #d9cbef!important;border-radius:13px!important;padding:11px 13px!important;}
  .ega-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
  .ega-counts{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;}
  .ega-btn,.ega-choice{min-height:48px;padding:12px 17px;border:1px solid transparent;border-radius:14px;font:750 15px "Edu DM Sans",system-ui;cursor:pointer;background:#6235bd;color:white;}
  .ega-choice{background:#f1e9ff;color:#422471;border:1px solid #e2d6f7;}
  .ega-choice[aria-pressed="true"]{background:#6235bd;color:white;border-color:#6235bd;}
  .ega-btn[disabled],.ega-choice[disabled]{opacity:.5;cursor:not-allowed;}
  .ega-btn.alt{background:#f0e6ff;color:#422471;}
  .ega-btn.gold{background:#ffc657;color:#2d1c50;}
  .ega-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;}
  .ega-actions>.ega-btn{flex:1;min-width:0;}
  .ega .ega-note{color:#695981!important;font-size:14px;}
  .ega-stage{min-height:180px;display:grid;gap:12px;background-color:#3b2574;background-size:cover;background-position:center;border-radius:24px;padding:clamp(18px,4vw,35px);color:#fff;}
  .ega-stage h2{font-size:clamp(23px,4vw,35px)!important;color:white!important;}
  .ega-meta{display:flex;justify-content:space-between;gap:10px;align-items:center;font-weight:750;font-size:15px;}
  .ega-progress{height:9px;background:#ffffff35;border-radius:15px;overflow:hidden;}.ega-progress>div{height:100%;background:#ffc657;border-radius:15px;}
  .ega-options{display:grid;gap:9px;}
  .ega-answer{display:flex;align-items:center;gap:12px;text-align:left;width:100%;min-height:60px;padding:12px 14px;background:var(--choice,#e8d7ff);color:#2d1c50;border:2px solid transparent;border-radius:16px;font:700 16px "Edu DM Sans",system-ui;overflow-wrap:anywhere;cursor:pointer;}
  .ega-answer b{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:#2d1c5015;flex-shrink:0;}
  .ega-answer.correct{background:#b6f2cd;border-color:#1c7740;color:#15351f;}
  .ega-answer.wrong{background:#ffd1da;border-color:#b52e50;color:#6f1532;}
  .ega-answer:disabled{cursor:default;}
  .ega-result{font-size:52px;font-weight:900;line-height:1.1;color:#6735c4;}
  .ega button:focus-visible{outline:3px solid #ffab18;outline-offset:3px;}
  .ega-local-link{border:0;border-radius:14px;background:#6b35c7;color:white;min-height:48px;font-weight:800;font-size:15px;padding:12px 19px;cursor:pointer;}
  #app #content .ega{max-width:1100px;margin:auto;}
  #app#app #content .ega :is(h1,h2,h3){letter-spacing:-.5px;}
  #app#app #content .ega .ega-card :is(input,select){background:#f5efff!important;color:#2d1c50!important;border-color:#d9cbef!important;}
  #app#app #content .ega .ega-card label{color:#493669!important;}
  @media(max-width:640px){.ega-modes{grid-template-columns:1fr;}.ega-mode{min-height:95px;}.ega-grid{grid-template-columns:1fr;}.ega-hero{min-height:210px;}.ega-hero img{width:95px;}.ega-card{border-radius:20px;}.ega-actions>.ega-btn{flex-basis:100%;}}
  `;
  style.textContent += `
  /* EduArena immersive scenes: game only, no global theme changes */
  #guestArena:not(.hidden):has(.ega-play){
    background-color:#24164a;
    background-image:linear-gradient(180deg,#140b2929,#140b294f),var(--ega-scene);
    background-position:center;background-size:cover;
    background-repeat:no-repeat;
  }
  #guestArena:has(.ega-play) .ec-arena-body{max-width:1320px;margin:16px auto;}
  #guestArena:has(.ega-play) .ec-arena-header{max-width:1320px;}
  .ega.ega-play{
    min-height:min(720px,78dvh);padding:clamp(18px,4vw,50px);
    align-content:space-between;gap:clamp(20px,5vh,50px);border-radius:28px;
    background-color:#38215f;
    background-image:linear-gradient(180deg,#140b2929,#140b2959),var(--ega-scene);
    background-size:cover;background-position:center;
    box-shadow:0 18px 60px #12092055;
  }
  #guestArena .ega.ega-play{background:none;box-shadow:none;min-height:min(720px,78dvh);}
  .ega.ega-play .ega-stage{
    background:#170d3194!important;border:1px solid #ffffff48;
    border-radius:24px;box-shadow:0 10px 30px #100b252c;
    min-height:160px;padding:clamp(17px,3vw,32px);
  }
  .ega.ega-play .ega-stage h2{text-shadow:0 2px 9px #0009;}
  .ega.ega-play .ega-progress{background:#ffffff4d;}
  .ega.ega-play .ega-progress>div{transition:width .3s ease;background:linear-gradient(90deg,#ffbf51,#ffe4a5);}
  .ega.ega-play .ega-card.ega-play-controls{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important;color:#fff;}
  .ega.ega-play .ega-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(9px,1.5vw,16px);}
  .ega.ega-play .ega-answer{
    grid-column:span 2;position:relative;isolation:isolate;min-height:clamp(75px,11vh,103px);
    border:1px solid color-mix(in srgb,var(--choice) 79%,white)!important;
    border-bottom:4px solid color-mix(in srgb,var(--choice) 66%,#25153c)!important;
    border-radius:20px!important;
    background:linear-gradient(130deg,color-mix(in srgb,var(--choice) 37%,transparent),color-mix(in srgb,var(--choice) 17%,transparent)),#24143c75!important;
    color:white!important;font-size:clamp(15px,1.35vw,20px)!important;
    text-shadow:0 1px 4px #140b2c;box-shadow:0 7px 20px #12092038;
    backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);
    transition:transform .19s ease,box-shadow .19s ease,filter .19s ease,background .19s ease;
    animation:egaRise .32s cubic-bezier(.23,.88,.4,1) both;
  }
  .ega.ega-play .ega-answer:nth-child(5){grid-column:2/span 2;}
  .ega.ega-play .ega-answer:nth-child(2){animation-delay:35ms;}
  .ega.ega-play .ega-answer:nth-child(3){animation-delay:70ms;}
  .ega.ega-play .ega-answer:nth-child(4){animation-delay:105ms;}
  .ega.ega-play .ega-answer:nth-child(5){animation-delay:140ms;}
  .ega.ega-play .ega-answer b{background:var(--choice)!important;color:#25163f!important;text-shadow:none;border-radius:12px;width:42px;height:42px;font-size:17px;}
  .ega.ega-play .ega-answer:disabled{opacity:1!important;}
  .ega.ega-play .ega-answer.correct{background:#125b3aca!important;border-color:#89fac2!important;box-shadow:0 0 22px #70ffb66b;}
  .ega.ega-play .ega-answer.wrong{background:#852744d9!important;border-color:#ff92ac!important;}
  .ega.ega-play .ega-answer.correct.picked{animation:egaPop .38s ease;}
  .ega.ega-play .ega-answer.wrong.picked{animation:egaShake .32s ease;}
  .ega.ega-play .ega-answer.correct b{background:#9af6c7!important;}
  .ega.ega-play .ega-answer.wrong b{background:#ffb0c5!important;}
  .ega.ega-play #egaFeedback:not(:empty){background:#170d31b8;border:1px solid #ffffff40;border-radius:13px;padding:12px 16px;color:#fff!important;margin:13px 0 0;}
  .ega.ega-play .ega-actions>.ega-btn{min-height:49px;max-width:230px;border-radius:15px;transition:transform .18s ease,filter .18s ease;}
  .ega.ega-play .ega-actions{justify-content:space-between;}
  .ega.ega-play .ega-btn.alt{background:#170d319c!important;color:white!important;border:1px solid #ffffff66;}
  .ega.ega-play #egaNext{background:#ffc657!important;color:#28183e!important;box-shadow:0 4px 0 #9d6429;}
  .ega.ega-play #egaNext:disabled{opacity:.65!important;box-shadow:none;}
  @media(hover:hover){.ega.ega-play .ega-answer:not(:disabled):hover{transform:translateY(-4px);filter:brightness(1.16);box-shadow:0 12px 28px #13092366;}.ega.ega-play .ega-btn:not(:disabled):hover{transform:translateY(-2px);filter:brightness(1.1);}}
  .ega.ega-play .ega-answer:not(:disabled):active,.ega.ega-play .ega-btn:not(:disabled):active{transform:translateY(2px) scale(.98);}
  @keyframes egaRise{from{opacity:0;transform:translateY(10px) scale(.975);}to{opacity:1;transform:none;}}
  @keyframes egaPop{0%,100%{transform:scale(1);}45%{transform:scale(1.025);}}
  @keyframes egaShake{0%,100%{transform:none;}25%,75%{transform:translateX(-5px);}50%{transform:translateX(5px);}}
  @media(max-width:640px){
    .ega.ega-play{padding:12px;gap:24px;border-radius:20px;min-height:0;}
    #guestArena .ega.ega-play{min-height:70dvh;padding:0;}
    .ega.ega-play .ega-answer{padding:10px;gap:7px;min-height:85px;border-radius:14px!important;}
    .ega.ega-play .ega-answer b{width:28px;height:28px;font-size:13px;}
    .ega.ega-play .ega-actions>.ega-btn{flex-basis:0;max-width:none;}
  }
  @media(prefers-reduced-motion:reduce){.ega.ega-play *{animation:none!important;transition:none!important;}}
`;
  document.head.append(style);
  const hero = document.querySelector("#landing .ec-hero-actions");
  const openGuest = () => {
    if (DB.currentUser) {state.page="arena-practice";renderApp();return;}
    landing.classList.add("hidden");authSection.classList.add("hidden");authSection.style.display="none";app.classList.add("hidden");
    guest.classList.remove("hidden");mount(guestBody,false);window.scrollTo(0,0);
  };
  if(hero && !document.getElementById("egaLanding")) {
    const b=document.createElement("button");b.id="egaLanding";b.className="ega-local-link";b.textContent="Genel kültür turnuvası · Kendini dene →";b.onclick=openGuest;hero.append(b);
  }
  const start=document.getElementById("guestStart");
  if(start){start.textContent="EduArena'ya gir →";start.onclick=openGuest;}
  const back=document.getElementById("guestBack");
  if(back) back.onclick=()=>{guest.classList.add("hidden");guestBody.replaceChildren();showLandingScreen();window.scrollTo(0,0);};
  document.getElementById("backToLanding")?.addEventListener("click",()=>{try{sessionStorage.removeItem("ega-intent");}catch(_){}});
  const rankedRoles=new Set(["student","qa_student"]);
  function auth(register) {
    try{sessionStorage.setItem("ega-intent","online");}catch(_){}
    showAuthScreen();
    if(typeof selectAuthGate==="function")selectAuthGate("school");
    if(isRegisterMode!==register)document.getElementById("toggleAuthMode")?.click();
    window.scrollTo(0,0);
  }
  function goOnline(signed) {
    if(!signed){auth(false);return;}
    if(!rankedRoles.has(state.role)){showToast("Online yarışmalar şu anda öğrenci hesaplarına açık.");return;}
    state.page="arena-online";renderApp();
  }
  function mount(host,signed) { if(window.EduArena41?.mount(host,signed,bank))return;
    let nickname="", category="all", level="all", count=20, round=[], pos=0, correct=0, streak=0, best=0, score=0;
    function setup(){
      let history=[];
      if(signed&&DB.currentUser?.id){try{const h=JSON.parse(localStorage.getItem("ega-practice:"+DB.currentUser.id)||"[]");if(Array.isArray(h))history=h;}catch(_){}}
      const bestLocal=history.reduce((max,r)=>Math.max(max,Number(r?.score)||0),0);
      host.innerHTML=`<section class="ega">
        <header class="ega-hero"><div><h1 id="arenaTitle">Bilgini yarıştır!</h1><p>Genel kültür, okul dersleri ve sınavlara hazırlık. Kendine meydan oku.</p>${signed?"":'<div class="ega-actions"><button type="button" class="ega-btn gold" data-auth="register">Kayıt ol</button><button type="button" class="ega-btn alt" data-auth="login">Giriş yap</button></div>'}</div><img src="assets/images/buddy/buddy-success.png" alt="" onerror="this.hidden=true"></header>
        <div class="ega-modes">
          <button type="button" class="ega-mode" data-mode="practice"><span>⚡</span><strong>Hızlı antrenman</strong><small>Tek başına, özgürce pratik yap.</small></button>
          <button type="button" class="ega-mode" data-mode="online"><span>🏆</span><strong>Türkiye turnuvaları</strong><small>Gerçek rakipler ve resmi yarışma sonuçları.</small></button>
          <button type="button" class="ega-mode" data-mode="future"><span>🌍</span><strong>Sınıf ve dünya ligi</strong><small>Hazırlık aşamasında.</small></button>
        </div>
        <div class="ega-card" id="egaSetup">
          <h2>Oyununu oluştur</h2>
          ${signed?'<p class="ega-note">Bu cihazdaki en iyi antrenman puanın: '+bestLocal+' XP</p>':""}
          <p class="ega-note">Örnek soru bankası • ${bank.length} soru</p>
          <form id="egaForm">
          <div class="ega-grid">
            <label>Takma ad<input id="egaNickname" maxlength="20" minlength="2" required autocomplete="off" placeholder="Örn. Kuzgun"></label>
            <label>Kategori<select id="egaCategory">${categories.map(c=>`<option value="${escape(c)}">${c==="all"?"Tüm kategoriler":escape(c)}</option>`).join("")}</select></label>
            <label>Zorluk<select id="egaLevel">${Object.entries(difficulty).map(([v,l])=>`<option value="${v}">${l}</option>`).join("")}</select></label>
            <div><label>Soru sayısı</label><div class="ega-counts">${[20,50,100].map(n=>`<button type="button" class="ega-choice" data-count="${n}">${n}</button>`).join("")}</div></div>
          </div>
          <p id="egaAvailability" class="ega-note" role="status"></p>
          <button type="submit" class="ega-btn" style="width:100%;margin-top:12px">Oyuna başla →</button>
          </form>
          <p class="ega-note" style="margin-top:10px">Antrenman puanları online sıralamaya yazılmaz. Gerçek adını, e-postanı veya telefonunu takma ad olarak kullanma.</p>
        </div>
        ${signed?"":`<div class="ega-card"><h2>Turnuva puanlarını kaydet!</h2><p>Online yarışmalara katılmak ve gerçek sıralamayı görmek için hesabını aç.</p><div class="ega-actions"><button type="button" class="ega-btn alt" data-auth="login">Giriş yap</button><button type="button" class="ega-btn" data-auth="register">Kayıt ol</button></div></div>`}
      </section>`;
      const q=s=>host.querySelector(s);
      q("#egaNickname").value=nickname;q("#egaCategory").value=category;q("#egaLevel").value=level;
      function refresh(){
        category=q("#egaCategory").value;level=q("#egaLevel").value;
        const available=pool(category,level).length;
        if(count>available && available>=20)count=[20,50,100].filter(n=>n<=available).at(-1);
        host.querySelectorAll("[data-count]").forEach(b=>{b.disabled=Number(b.dataset.count)>available;b.setAttribute("aria-pressed",String(Number(b.dataset.count)===count));});
        q("#egaAvailability").textContent=available>=count?`${available} uygun soru var.`:`Bu seçimde ${available} soru var. ${count} soruluk oyun için yeterli içerik henüz yok.`;
        q("#egaForm [type=submit]").disabled=available<count;
      }
      host.querySelectorAll("[data-count]").forEach(b=>b.onclick=()=>{count=Number(b.dataset.count);refresh();});
      q("#egaCategory").onchange=refresh;q("#egaLevel").onchange=refresh;
      host.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{
        if(b.dataset.mode==="online")goOnline(signed);
        else if(b.dataset.mode==="practice")q("#egaSetup").scrollIntoView({behavior:"smooth"});
        else {q("#egaAvailability").textContent="Sınıfa özel turnuvalar ve dünya ligi henüz etkin değil.";q("#egaSetup").scrollIntoView({behavior:"smooth"});}
      });
      host.querySelectorAll("[data-auth]").forEach(b=>b.onclick=()=>auth(b.dataset.auth==="register"));
      q("#egaForm").onsubmit=e=>{
        e.preventDefault();nickname=q("#egaNickname").value.trim();if(nickname.length<2)return;
        const available=pool(category,level);if(available.length<count)return;
        round=shuffle(available).slice(0,count);pos=correct=streak=best=score=0;question();
      };
      refresh();
    }
    function question(){
      const q=round[pos], opts=shuffle(q.slice(3));
      const background=scene(pos);
      host.innerHTML=`<section class="ega ega-play">
        <div class="ega-stage">
          <div class="ega-meta"><span>${escape(q[1])} · ${difficulty[q[0]]}</span><span id="egaScore">${score} XP</span></div>
          <div class="ega-progress"><div style="width:${100*pos/round.length}%"></div></div>
          <div class="ega-meta"><span>${pos+1}/${round.length} soru</span><span>Seri: ${streak}</span></div>
          <h2 id="arenaTitle">${escape(q[2])}</h2>
        </div>
        <div class="ega-card ega-play-controls"><div class="ega-options">${opts.map((o,i)=>`<button type="button" class="ega-answer" style="--choice:${colors[i]}" data-answer="${i}"><b>${"ABCDE"[i]}</b><span>${escape(o)}</span></button>`).join("")}</div>
          <p id="egaFeedback" role="status" class="ega-note"></p>
          <div class="ega-actions"><button type="button" class="ega-btn alt" id="egaQuit">Oyundan çık</button><button type="button" class="ega-btn" id="egaNext" disabled>${pos+1===round.length?"Sonucu gör":"Sonraki soru →"}</button></div>
        </div></section>`;
      host.querySelector(".ega-play").style.setProperty("--ega-scene",background);
      if(!signed)guest.style.setProperty("--ega-scene",background);
      const answers=[...host.querySelectorAll("[data-answer]")];
      const next=host.querySelector("#egaNext");
      let answered=false;
      for(const b of answers)b.onclick=()=>{
        if(answered)return;answered=true;const ok=opts[Number(b.dataset.answer)]===q[3];
        if(ok){correct++;streak++;best=Math.max(best,streak);score+=100;}else streak=0;
        answers.forEach(a=>{a.disabled=true;if(opts[Number(a.dataset.answer)]===q[3])a.classList.add("correct");});if(!ok)b.classList.add("wrong");b.classList.add("picked");
        host.querySelector("#egaScore").textContent=score+" XP";host.querySelector("#egaFeedback").textContent=ok?"Doğru! +100 XP":"Doğru cevap: "+q[3];next.disabled=false;next.focus();
      };
      next.onclick=()=>{if(!answered)return;if(++pos<round.length)question();else finish();};
      host.querySelector("#egaQuit").onclick=()=>{if(confirm("Bu antrenmanı sonlandırmak istiyor musun?"))setup();};
    }
    function finish(){
      let saved=false;
      if(signed && DB.currentUser?.id){try{const key="ega-practice:"+DB.currentUser.id;const prev=JSON.parse(localStorage.getItem(key)||"[]");localStorage.setItem(key,JSON.stringify([...prev.slice(-29),{score,correct,total:round.length,date:new Date().toISOString()}]));saved=true;}catch(_){}}
      host.innerHTML=`<section class="ega"><div class="ega-hero"><div><h1 id="arenaTitle">Harikasın, ${escape(nickname)}!</h1><p>Antrenmanı tamamladın.</p></div></div>
        <div class="ega-card"><h2>Sonucun</h2><div class="ega-result">${score} XP</div><p>${correct} / ${round.length} doğru · En iyi seri: ${best}</p><p class="ega-note">${saved?"Bu cihazdaki antrenman geçmişine kaydedildi.":"Bu antrenman puanı kayıtlı değil."} Dünya veya Türkiye sıralamasına eklenmedi.</p>
        <div class="ega-actions"><button class="ega-btn alt" type="button" id="egaReplay">Yeni oyun</button><button class="ega-btn" type="button" id="egaRanked">${signed?"Online yarışmalara geç":"Online puan için kayıt ol"}</button></div></div></section>`;
      host.querySelector("#egaReplay").onclick=setup;host.querySelector("#egaRanked").onclick=()=>signed?goOnline(true):auth(true);
    }
    setup();
  }
  if(typeof pageRegistry!=="undefined"){
    pageRegistry["arena-practice"]={title:"EduArena",render:()=>'<div id="egaAppHost"></div>'};
    const previous=renderApp;
    renderApp=function(...args){
      if(DB.currentUser && !app.classList.contains("hidden")){
        try{if(sessionStorage.getItem("ega-intent")==="online"){sessionStorage.removeItem("ega-intent");if(rankedRoles.has(state.role))state.page="arena-online";}}catch(_){}
      }
      const result=previous.apply(this,args);
      const host=document.getElementById("egaAppHost");
      if(host&&DB.currentUser)mount(host,true);
      return result;
    };
  }
})();
