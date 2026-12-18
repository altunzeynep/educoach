/* Original practice bank. Math variants are generated deterministically, not exam copies. */
(function(root,factory){const result=factory();if(typeof module==="object"&&module.exports)module.exports=result;else root.EduArenaBank41=result;})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const bank=[];
 function add(id,level,subject,topic,exams,q,answer,wrong,explanation){
   const a=String(answer),opts=[a,...wrong.map(String)].filter((v,i,all)=>all.indexOf(v)===i);
   if(opts.length!==4)throw Error("Invalid options: "+id);
   bank.push({id,level,subject,topic,exams,q,a,options:opts,explanation});
 }
 const exams=["TYT","KPSS","LGS"];
 const numeric=(id,l,topic,groups,q,a,explanation)=>add(id,l,"Matematik",topic,groups,q,a,[a+1,a-1,a+3],explanation);
 for(let i=0;i<1000;i++){
   const l=i<200?1:i<600?2:3,n=l===1?i:i-(l===2?200:600),t=n%5,k=Math.floor(n/5);
   const id="m41-"+i;
   if(l===1){
     if(t===0){let x=13+k,y=8+(k%11);numeric(id,l,"Temel işlemler",exams,`${x} + ${y} kaçtır?`,x+y,`${x} + ${y} = ${x+y}.`);}
     if(t===1){let x=10+k,y=3+(k%8);numeric(id,l,"Temel işlemler",exams,`${x} × ${y} kaçtır?`,x*y,`Çarpım ${x*y} olur.`);}
     if(t===2){let x=20+5*k;numeric(id,l,"Yüzdeler",exams,`${x} sayısının %20'si kaçtır?`,x/5,`%20 = 1/5, dolayısıyla ${x}/5 = ${x/5}.`);}
     if(t===3){let x=2+k,y=3+k%7;numeric(id,l,"Geometri",exams,`Kenarları ${x} cm ve ${y} cm olan dikdörtgenin alanı kaç cm²?`,x*y,`Alan = kısa kenar × uzun kenar.`);}
     if(t===4){let x=2+k,y=3+k%5;numeric(id,l,"Denklemler",exams,`x + ${y} = ${x+y} ise x kaçtır?`,x,`Her iki taraftan ${y} çıkar.`);}
   }else if(l===2){
     if(t===0){let x=5+k,y=2+k%7,z=3+k%9;numeric(id,l,"Denklemler",exams,`${y}x + ${z} = ${x*y+z} ise x kaçtır?`,x,`Önce ${z} çıkar, sonra ${y} ile böl.`);}
     if(t===1){let x=100+20*k,p=5*(1+k%8);numeric(id,l,"Yüzdeler",exams,`${x} TL'lik bir ürün %${p} indirimle kaç TL olur?`,x*(100-p)/100,`Yeni fiyat = ${x} × ${100-p}/100.`);}
     if(t===2){let x=10+3*k,y=2+k%9;numeric(id,l,"Problemler",exams,`Bir araç ${x} km/sa hızla ${y} saat ilerlerse kaç km yol alır?`,x*y,`Yol = hız × süre.`);}
     if(t===3){let x=4+k,y=3+k%5;numeric(id,l,"Geometri",exams,`Tabanı ${2*x} cm, yüksekliği ${y} cm olan üçgenin alanı kaç cm²?`,x*y,`Alan = taban × yükseklik / 2.`);}
     if(t===4){let x=5+k,y=2*(1+k%9);numeric(id,l,"Sayılar",exams,`${x} ve ${x+y} sayılarının aritmetik ortalaması kaçtır?`,x+y/2,`İki sayının toplamını ikiye böl.`);}
   }else{
     if(t===0){let x=4+k,y=2+k%9;numeric(id,l,"Denklemler",["TYT","KPSS"],`${y}(x − 2) + 5 = ${y*(x-2)+5} ise x kaçtır?`,x,`5 çıkar, ${y} ile böl, 2 ekle.`);}
     if(t===1){let x=200+100*k,p=5*(1+k%5);numeric(id,l,"Yüzdeler",exams,`${x} TL'ye önce %${p} zam, sonra yeni fiyata %20 indirim uygulanıyor. Son fiyat kaç TL?`,Math.round(x*(100+p)*80/10000),`İşlemleri sırayla uygula: ${x} × ${100+p}/100 × 80/100.`);}
     if(t===2){let x=8+k,y=4+k%8;numeric(id,l,"Problemler",["TYT","KPSS"],`Bir işçi günde ${x} parça, diğeri ${y} parça üretiyor. İkisi 6 günde toplam kaç parça üretir?`,6*(x+y),`Günlük toplam üretimi 6 ile çarp.`);}
     if(t===3){let x=3+k;numeric(id,l,"Geometri",exams,`Bir dik üçgenin dik kenarları ${3*x} ve ${4*x} cm ise hipotenüsü kaç cm?`,5*x,`Pisagor: 3-4-5 üçgeninin ${x} katı.`);}
     if(t===4){let x=2+k,y=1+k%7;numeric(id,l,"Sayılar",["TYT","KPSS","LGS"],`Ardışık ${2*y+1} tam sayının ortalaması ${x+y} ise en küçük sayı kaçtır?`,x,`Ortalamadan ${y} çıkar.`);}
   }
 }
 // AYT original algebra and calculus practice (not a complete exam simulation).
 for(let i=0;i<300;i++){const l=1+Math.floor(i/100),k=i%100,x=k+2,t=k%4;
   if(l===1){numeric("a41-"+i,l,"Fonksiyonlar",["AYT"],`f(x) = 2x + ${x}, f(${x}) kaçtır?`,3*x,"Verilen x değerini fonksiyonda yerine koy.");}
   else if(l===2){numeric("a41-"+i,l,"Türev",["AYT"],`f(x) = x² + ${x}x ise f'(${t+1}) kaçtır?`,2*(t+1)+x,"Türev 2x + sabit katsayıdır.");}
   else {numeric("a41-"+i,l,"İntegral",["AYT"],`∫₀¹ (${2*x}x + ${t+1}) dx işleminin sonucu nedir?`,x+t+1,"İntegral x² katsayısı ile sabit terimin toplamını verir.");}
 }
 const fact=(subject,topic,groups,rows)=>rows.forEach((row,i)=>add(subject+"-"+topic+"-"+i,1+i%3,subject,topic,groups,...row));
 fact("Coğrafya","Dünya ve Türkiye",["TYT","AYT","KPSS","LGS"],[
 ["Türkiye'nin en büyük gölü hangisidir?","Van Gölü",["Tuz Gölü","Beyşehir Gölü","Eğirdir Gölü"],"Van Gölü yüzölçümü bakımından Türkiye'nin en büyük gölüdür."],
 ["Karadeniz kıyıları boyunca görülen dağların genel uzanışı nasıldır?","Kıyıya paralel",["Kıyıya dik","Dairesel","Rastgele"],"Kuzey Anadolu Dağları kıyıya büyük ölçüde paralel uzanır."],
 ["Ege Denizi kıyısında bulunan şehir hangisidir?","İzmir",["Konya","Ankara","Kayseri"],"İzmir Ege Denizi kıyısındadır."],
 ["Boylam farkı öncelikle hangi olguyu etkiler?","Yerel saat",["Yıllık yağış","Toprak türü","Bitki çeşitliliği"],"Dünya'nın dönmesi nedeniyle boylamlar arasında yerel saat farkı oluşur."],
 ["Ekvator'dan kutuplara doğru gidildikçe genel olarak ne azalır?","Güneş ışınlarının geliş açısı",["Enlem değeri","Gece-gündüz farkı","Boylam sayısı"],"Kutuplara doğru ışınların yüzeye geliş açısı küçülür."],
 ["Akdeniz ikliminin yazları genel olarak nasıldır?","Sıcak ve kurak",["Soğuk ve yağışlı","Serin ve sürekli yağışlı","Kar yağışlı"],"Akdeniz ikliminde yaz kuraklığı belirgindir."],
 ["Dünya'nın eksen eğikliği hangi olgunun temel nedenlerinden biridir?","Mevsimler",["Depremler","Gelgitin tek nedeni","Volkanizma"],"Eksen eğikliği ve Güneş çevresindeki dolanım birlikte mevsimleri oluşturur."],
 ["Akarsu vadisinin deniz altında kalmasıyla oluşan kıyı tipine ne denir?","Ria",["Fiyort","Dalmaçya","Limanlı"],"Ria kıyıları akarsu vadilerinin deniz altında kalmasıyla oluşur."],
 ["Karstik şekiller en çok hangi kayaçta gelişir?","Kireç taşı",["Granit","Bazalt","Obsidyen"],"Kireç taşı suda çözünerek karstik şekiller oluşturur."],
 ["Türkiye'nin yüzölçümü en geniş coğrafi bölgesi hangisidir?","Doğu Anadolu",["Marmara","Ege","Güneydoğu Anadolu"],"Doğu Anadolu yüzölçümü en geniş bölgedir."],
 ["Bir haritada ölçek küçüldükçe aynı kağıtta ne olur?","Gösterilen alan büyür",["Ayrıntı artar","Bozulma tamamen yok olur","Gösterilen alan küçülür"],"Küçük ölçek daha geniş alanı daha az ayrıntıyla gösterir."],
 ["Bir dağın rüzgâr alan yamacında yükselen nemli havanın yağış bırakmasına ne denir?","Orografik yağış",["Konveksiyonel yağış","Cephe yağışı","Çiy"],"Hava yamaç boyunca yükselip soğuduğunda orografik yağış oluşabilir."]
 ]);
 fact("Tarih","Türkiye tarihi",["TYT","AYT","KPSS","LGS"],[
 ["Türkiye Cumhuriyeti'nin ilk cumhurbaşkanı kimdir?","Mustafa Kemal Atatürk",["İsmet İnönü","Celal Bayar","Fevzi Çakmak"],"Cumhuriyetin ilanıyla Atatürk ilk cumhurbaşkanı seçildi."],
 ["Osmanlı Devleti'nin kurucusu kimdir?","Osman Bey",["Orhan Bey","I. Murad","Fatih Sultan Mehmet"],"Kuruluş Osman Bey döneminde gerçekleşti."],
 ["Çanakkale Cephesi hangi savaş sırasında açıldı?","I. Dünya Savaşı",["II. Dünya Savaşı","Kırım Savaşı","Balkan Savaşları"],"Çanakkale Cephesi I. Dünya Savaşı'nda açıldı."],
 ["Saltanat hangi yıl kaldırıldı?","1922",["1919","1925","1930"],"Saltanat 1 Kasım 1922 tarihinde kaldırıldı."],
 ["Harf İnkılabı hangi yıl gerçekleştirildi?","1928",["1920","1934","1938"],"Yeni Türk harfleri 1928'de kabul edildi."],
 ["Erzurum Kongresi hangi yıl düzenlendi?","1919",["1915","1921","1923"],"Erzurum Kongresi 1919 yılında toplandı."],
 ["Tanzimat Fermanı hangi yıl ilan edildi?","1839",["1808","1856","1876"],"Gülhane Hatt-ı Hümayunu 1839'da ilan edildi."],
 ["I. Meşrutiyet hangi yıl ilan edildi?","1876",["1839","1908","1922"],"1876'da Kanun-ı Esasi ile I. Meşrutiyet ilan edildi."],
 ["Mondros Ateşkes Antlaşması hangi yıl imzalandı?","1918",["1914","1920","1923"],"Mondros 30 Ekim 1918'de imzalandı."],
 ["Tevhid-i Tedrisat Kanunu hangi alanla ilgilidir?","Eğitim",["Ticaret","Tarım","Ulaşım"],"Kanun öğretim birliğini sağlamak amacıyla çıkarıldı."],
 ["Amasya Genelgesi'nin temel vurgularından biri nedir?","Milli bağımsızlığı milletin azmi kurtaracaktır",["Monarşinin güçlendirilmesi","Sömürge yönetimine geçiş","İşgallerin kabul edilmesi"],"Genelge milli irade ve bağımsızlığı vurgular."],
 ["Kapitülasyonların kaldırılması hangi barış antlaşmasıyla kesinleşti?","Lozan",["Sevr","Berlin","Paris 1856"],"Lozan Antlaşması kapitülasyonları kaldırdı."]
 ]);
 fact("Türkçe","Dil bilgisi ve anlam",["TYT","KPSS","LGS"],[
 ["Hangi sözcük eş anlamlısıyla birlikte verilmiştir?","Yanıt – cevap",["Uzun – kısa","Siyah – beyaz","Alçak – yüksek"],"Yanıt ve cevap eş anlamlıdır."],
 ["Hangi sözcük zıt anlamlısıyla verilmiştir?","Açık – kapalı",["Yıl – sene","Akıl – us","Kara – siyah"],"Açık ve kapalı karşıt anlamlıdır."],
 ["'Bugün çok yoruldum.' cümlesinde 'çok' hangi sözcük türündedir?","Zarf",["İsim","Zamir","Bağlaç"],"Çok sözcüğü yorulmanın derecesini belirtir."],
 ["'Kırmızı kalem'i oluşturan söz grubu nedir?","Sıfat tamlaması",["Belirtili isim tamlaması","Fiil grubu","Edat grubu"],"Kırmızı, kalemin niteliğini belirtir."],
 ["Hangisinde soru eki doğru yazılmıştır?","Geldin mi?",["Geldinmi?","Geldi nmi?","Geldinm i?"],"Soru eki mi ayrı yazılır."],
 ["Hangisinin yazımı doğrudur?","Her şey",["Herşey","Her-şey","Herş ey"],"Şey sözcüğü ayrı yazılır."],
 ["'Kitabı okuyan çocuk' ifadesinde 'okuyan' nedir?","Sıfat-fiil",["İsim-fiil","Zarf-fiil","Çekimli fiil"],"Okuyan sözcüğü çocuğu niteler."],
 ["'Gülerek konuştu' ifadesinde 'gülerek' nedir?","Zarf-fiil",["İsim-fiil","Sıfat-fiil","Bağlaç"],"Gülerek konuşma biçimini bildirir."],
 ["'Yazmak' sözcüğünde -mak eki hangi görevde?","İsim-fiil",["Sıfat-fiil","Zarf-fiil","Çoğul eki"],"Yazmak fiilin isimleşmiş biçimidir."],
 ["Hangisinde neden-sonuç ilişkisi vardır?","Yağmur yağdığı için maç ertelendi.",["Maç yarın oynanacak.","Maç başlamadan geldik.","Maç sanki bitmişti."],"Yağmur, ertelemenin nedenidir."],
 ["'Kitabın kapağı' hangi tamlamadır?","Belirtili isim tamlaması",["Sıfat tamlaması","Belirtisiz isim tamlaması","Zarf grubu"],"Her iki unsur da tamlama eki alır."],
 ["Hangisinde mecaz anlam vardır?","Bu sözler beni yaktı.",["Mum yandı.","Su kaynadı.","Odun kül oldu."],"Yakmak burada üzmek anlamında kullanılır."]
 ]);
 fact("Bilim","Fen ve bilim",["TYT","LGS"],[
 ["Bir bitki fotosentezde hangi enerjiyi kullanır?","Işık enerjisi",["Ses enerjisi","Nükleer enerji","Jeotermal enerji"],"Fotosentez ışık enerjisini kimyasal enerjiye dönüştürür."],
 ["Ses boşlukta yayılır mı?","Hayır",["Evet","Yalnızca gece","Yalnızca düşük sıcaklıkta"],"Sesin yayılması için maddesel ortam gerekir."],
 ["Elektrik akımının birimi nedir?","Amper",["Volt","Ohm","Watt"],"Amper elektrik akımının SI birimidir."],
 ["Saf suyun normal atmosfer basıncında donma noktası kaç °C?","0",["10","50","100"],"Saf su normal basınçta 0 °C'de donar."],
 ["Kütle çekimini etkileyen temel niceliklerden biri nedir?","Kütle",["Renk","Koku","Tat"],"Kütle çekimi cisimlerin kütlesine bağlıdır."],
 ["Hücre zarının temel görevlerinden biri nedir?","Madde alışverişini düzenlemek",["Işık üretmek","DNA'yı kopyalamak","Elektrik üretmek"],"Hücre zarı seçici geçirgendir."],
 ["Seri bağlı iki direnç nasıl toplanır?","Dirençler toplanır",["Farkları alınır","Çarpımları alınır","Daima sıfır olur"],"Seri devrede eşdeğer direnç R1 + R2 olur."],
 ["Bir bazın pH değeri 25 °C'de genellikle hangi aralıktadır?","7'den büyük",["7'den küçük","Daima 7","Daima 0"],"Sulu çözeltilerde bazların pH değeri 7'nin üzerindedir."],
 ["DNA'nın yapısındaki şeker nedir?","Deoksiriboz",["Riboz","Glikojen","Sükroz"],"DNA deoksiriboz şekeri içerir."],
 ["İvmenin SI birimi nedir?","m/s²",["m/s","kg","N·m"],"İvme hızın zamana göre değişimidir."],
 ["Kütlenin korunumu için kimyasal tepkime hangi koşulda ele alınır?","Madde alışverişi olmayan sistem",["Sadece açık kap","Yalnızca yüksek sıcaklık","Her zaman gaz kaçışı"],"Kapalı sistemde toplam kütle korunur."],
 ["Protein sentezinin gerçekleştiği yapı nedir?","Ribozom",["Lizozom","Sentrozom","Koful"],"Ribozomlar mRNA bilgisine göre protein sentezler."]
 ]);
 fact("Genel Kültür","Karma kültür",[],[
 ["Satrançta şahın bir hamlede hareket edebildiği normal kare sayısı en fazla kaçtır?","1",["2","3","8"],"Rok özel hamledir; normal şah hareketi bir karedir."],
 ["Güneş'e en yakın gezegen hangisidir?","Merkür",["Venüs","Mars","Dünya"],"Merkür Güneş'e en yakın gezegendir."],
 ["Bir yılın kaç ayı vardır?","12",["10","11","13"],"Gregoryen takvim 12 ay içerir."],
 ["Olimpiyat halkalarının sayısı kaçtır?","5",["4","6","7"],"Olimpiyat sembolü beş halkadan oluşur."],
 ["Dünya'nın en büyük memelisi hangisidir?","Mavi balina",["Afrika fili","Zürafa","Su aygırı"],"Mavi balina bilinen en büyük memelidir."],
 ["Piyanoda standart bir oktav kaç farklı yarım ses aralığı içerir?","12",["7","8","10"],"Batı müziğinde eşit aralıklı oktav 12 yarım sesten oluşur."],
 ["Periyodik tablodaki Fe hangi elementi gösterir?","Demir",["Bakır","Gümüş","Flor"],"Fe demirin simgesidir."],
 ["Bir kilometre kaç metredir?","1000",["100","10000","10"],"Kilo ön eki bin anlamına gelir."],
 ["Dünya'nın atmosferinde en fazla bulunan gaz hangisidir?","Azot",["Oksijen","Argon","Karbondioksit"],"Atmosferin büyük kısmını azot oluşturur."],
 ["'Düşünüyorum, öyleyse varım' sözü hangi filozofla ilişkilidir?","Descartes",["Kant","Platon","Aristoteles"],"Söz Descartes'ın düşüncesiyle özdeşleşir."],
 ["İzafiyet teorisi hangi bilim insanıyla özdeşleşir?","Albert Einstein",["Louis Pasteur","Charles Darwin","Gregor Mendel"],"Einstein özel ve genel görelilik teorilerini geliştirdi."],
 ["Dünya'nın çevresini dolaşan ilk seferi tamamlayan kişi kimdir?","Juan Sebastián Elcano",["Kristof Kolomb","Marco Polo","Vasco da Gama"],"Magellan sefer sırasında öldü; Elcano seferi tamamladı."]
 ]);
 fact("Edebiyat","Sanat ve edebiyat",["AYT","TYT","KPSS"],[
 ["Romeo ve Juliet'in yazarı kimdir?","William Shakespeare",["Molière","Goethe","Dante"],"Oyun Shakespeare'e aittir."],
 ["Küçük Prens'in yazarı kimdir?","Antoine de Saint-Exupéry",["Jules Verne","Victor Hugo","Albert Camus"],"Küçük Prens Saint-Exupéry'nin eseridir."],
 ["İnce Memed'in yazarı kimdir?","Yaşar Kemal",["Orhan Pamuk","Kemal Tahir","Sait Faik"],"İnce Memed Yaşar Kemal'indir."],
 ["Yıldızlı Gece tablosunun ressamı kimdir?","Vincent van Gogh",["Claude Monet","Salvador Dalí","Pablo Picasso"],"Van Gogh eseri 1889'da yaptı."],
 ["Sefiller'in yazarı kimdir?","Victor Hugo",["Balzac","Zola","Flaubert"],"Sefiller Victor Hugo'nun romanıdır."],
 ["İlahi Komedya hangi yazara aittir?","Dante Alighieri",["Petrarca","Boccaccio","Cervantes"],"Dante İlahi Komedya'yı yazdı."],
 ["Safahat'ın şairi kimdir?","Mehmet Âkif Ersoy",["Tevfik Fikret","Yahya Kemal","Ahmet Haşim"],"Safahat Mehmet Âkif'in şiir kitaplarının ortak adıdır."],
 ["Mai ve Siyah kimin romanıdır?","Halit Ziya Uşaklıgil",["Namık Kemal","Recaizade Mahmut Ekrem","Peyami Safa"],"Mai ve Siyah Halit Ziya'nın romanıdır."],
 ["Servetifünun şiirinin önemli temsilcilerinden biri kimdir?","Tevfik Fikret",["Karacaoğlan","Yunus Emre","Nedim"],"Tevfik Fikret Servetifünun kuşağındandır."],
 ["Bir tiyatro metninde kişilerin kendi kendine konuşmasına ne denir?","Monolog",["Diyalog","Koro","Perde"],"Monolog tek kişinin konuşmasıdır."],
 ["Romanın olaylarını aktaran ses nedir?","Anlatıcı",["Okur","Yayınevi","Kapak"],"Anlatıcı olayları okura aktaran kurmaca sestir."],
 ["Bir şiirde dizelerin sonundaki ses benzerliği nedir?","Kafiye",["Tema","Olay örgüsü","Bölüm"],"Kafiye dizeler arasındaki ses benzerliğidir."]
 ]);
 fact("Teknoloji","Dijital okuryazarlık",[],[
 ["Bir web sayfasının yapısını tanımlayan dil hangisidir?","HTML",["SQL","Python","CSS"],"HTML sayfanın yapısını tanımlar."],
 ["CSS ne için kullanılır?","Görünüm ve düzen",["Veritabanı yönetimi","Dosya şifreleme","Ağ kablosu üretimi"],"CSS web sayfasının sunumunu düzenler."],
 ["Veritabanında verileri sorgulamak için sık kullanılan dil nedir?","SQL",["HTML","SVG","CSS"],"SQL ilişkisel veritabanlarını sorgular."],
 ["Bir programda koşullu dallanma hangi yapıyla yapılabilir?","if",["font","img","href"],"if koşul doğru olduğunda belirli kodu çalıştırır."],
 ["Git ne için kullanılır?","Sürüm kontrolü",["Ses yükseltme","Ekran parlaklığı","Grafik çizimi"],"Git proje değişikliklerini takip eder."],
 ["İki faktörlü doğrulama neyi güçlendirir?","Hesap güvenliği",["Ekran çözünürlüğü","Dosya boyutu","Ses seviyesi"],"İkinci doğrulama faktörü ek koruma sağlar."],
 ["API ne sağlar?","Yazılımlar arası tanımlı iletişim",["Fiziksel klavye","Ekran kartı","Hoparlör"],"API yazılımların belirli bir arayüz üzerinden iletişim kurmasını sağlar."],
 ["RAM genel olarak ne tür bellektir?","Geçici çalışma belleği",["Kalıcı kağıt arşivi","Optik disk","Ağ kablosu"],"RAM çalışan programlar için geçici bellek sağlar."],
 ["JSON ne amaçla kullanılır?","Yapılandırılmış veri gösterimi",["Video kablosu","Pil şarjı","Ekran temizliği"],"JSON veri alışverişinde kullanılır."],
 ["Bir döngü ne yapar?","İşlemi tekrarlar",["Daima programı siler","Yalnız ekran kapatır","Sadece dosya adlandırır"],"Döngüler belirli koşullarda tekrar çalışır."],
 ["Birincil anahtar neyi sağlar?","Satırın benzersiz tanımlanması",["Ekran rengini değiştirme","Bütün tabloları silme","İnternet hızını artırma"],"Primary key kaydı benzersiz tanımlar."],
 ["Tarayıcıda HTTPS'nin amacı nedir?","İletişimi şifrelemek ve sunucuyu doğrulamak",["Ekranı büyütmek","Yazıyı kalın yapmak","İnterneti ücretsiz kılmak"],"HTTPS taşıma sırasında bağlantı güvenliği sağlar."]
 ]);
 return bank;
});
