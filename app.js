const landing = document.getElementById('landing');
const app = document.getElementById('app');
const content = document.getElementById('content');
const pageTitle = document.getElementById('pageTitle');
const sidebarNav = document.getElementById('sidebarNav');
const roleSelect = document.getElementById('roleSelect');
const profileRole = document.getElementById('profileRole');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const toast = document.getElementById('toast');

const safeStorage = {
  get(key){ try { return window.localStorage.getItem(key); } catch { return null; } },
  set(key,value){ try { window.localStorage.setItem(key,value); } catch {} }
};

let state = {
  role: safeStorage.get('educoachRole') || 'student',
  page: 'dashboard',
  timer: 50 * 60,
  timerMode: 'Çalışma zamanı',
  timerRunning: false,
  timerId: null
};

const roleLabels = {
  student: 'Öğrenci hesabı',
  parent: 'Veli hesabı',
  coach: 'Koç hesabı',
  teacher: 'Öğretmen hesabı',
  admin: 'Yönetici hesabı'
};

const menuConfig = {
  student: [
    ['Ana Menü'],
    ['dashboard','⌂','Genel Bakış'], ['schedule','▦','Programım'], ['tasks','✓','Görevlerim'], ['pomodoro','◷','Pomodoro'],
    ['Gelişim'],
    ['topics','◫','Konu Takibi'], ['exams','▥','Deneme Sonuçları'], ['reports','⌁','Raporlar'], ['badges','✦','Rozetler'],
    ['İletişim'],
    ['questions','?','Soru Havuzu','3'], ['messages','✉','Mesajlar','2'], ['notifications','●','Bildirimler']
  ],
  parent: [
    ['Ana Menü'],
    ['dashboard','⌂','Genel Bakış'], ['student-progress','↗','Öğrenci Gelişimi'], ['schedule','▦','Günlük Program'], ['exams','▥','Deneme Sonuçları'],
    ['İletişim'],
    ['coach-notes','✎','Koç Notları'], ['reports','⌁','Haftalık Raporlar'], ['messages','✉','Mesajlar','1'], ['notifications','●','Bildirimler']
  ],
  coach: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['students','♙','Öğrencilerim'], ['assignments','✓','Ödev Yönetimi'], ['program-builder','▦','Program Hazırla'], ['exam-entry','▥','Deneme Girişi'],
    ['Raporlama'],
    ['reports','⌁','Gelişim Raporları'], ['coach-notes','✎','Koç Notları'], ['questions','?','Soru Havuzu','8'], ['messages','✉','Veli Mesajları','3']
  ],
  teacher: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['students','♙','Öğrenciler'], ['assignments','✓','Ödevler'], ['questions','?','Bana Yönlendirilen','8'], ['exam-entry','▥','Deneme Sonucu'],
    ['İletişim'],
    ['reports','⌁','Raporlar'], ['messages','✉','Mesajlar','2']
  ],
  admin: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['users','♙','Kullanıcılar'], ['packages','◇','Paketler & Üyelik'], ['payments','₺','Ödemeler'],
    ['Sistem'],
    ['statistics','⌁','İstatistikler'], ['questions','?','Soru Kotaları'], ['notifications','●','Bildirim Yönetimi'], ['logs','≡','Log Kayıtları'], ['settings','⚙','Sistem Ayarları']
  ]
};

function showToast(message){
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 2400);
}

function openDemo(){
  landing.classList.add('hidden');
  app.classList.remove('hidden');
  roleSelect.value = state.role;
  renderApp();
  window.scrollTo(0,0);
}

function exitDemo(){
  clearInterval(state.timerId);
  state.timerRunning = false;
  app.classList.add('hidden');
  landing.classList.remove('hidden');
  window.scrollTo(0,0);
}

function renderNav(){
  const items = menuConfig[state.role];
  sidebarNav.innerHTML = items.map(item => {
    if(item.length === 1) return `<div class="nav-label">${item[0]}</div>`;
    const [id, icon, label, badge] = item;
    return `<button class="nav-item ${state.page === id ? 'active' : ''}" data-page="${id}"><span class="nav-icon">${icon}</span><span>${label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ''}</button>`;
  }).join('');
  sidebarNav.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => {
    state.page = btn.dataset.page;
    closeSidebar();
    renderApp();
  }));
}

function renderApp(){
  renderNav();
  profileRole.textContent = roleLabels[state.role];
  const page = pageRegistry[state.page] || pageRegistry.dashboard;
  pageTitle.textContent = page.title;
  content.innerHTML = page.render();
  bindPageEvents();
}

const intro = (title, text, action = '') => `
  <div class="page-intro">
    <div><h1>${title}</h1><p>${text}</p></div>
    ${action ? `<div class="page-actions">${action}</div>` : ''}
  </div>`;

const stat = (icon, tone, label, value, detail, negative='') => `
  <article class="card stat-card"><div class="stat-icon ${tone}">${icon}</div><div class="stat-meta"><small>${label}</small><strong>${value}</strong><em class="${negative}">${detail}</em></div></article>`;

const progressRow = (name, percent, extra, tone='') => `
  <div class="progress-row"><div class="progress-row-top"><strong>${name}</strong><span>${extra || percent+'%'}</span></div><div class="progress ${tone}"><span style="width:${percent}%"></span></div></div>`;

const studentDashboard = () => `
  ${intro('Merhaba Zeynep 👋','Bugünkü hedeflerine kaldığın yerden devam et.', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-4">
    ${stat('◷','purple','Bugünkü çalışma','3 sa 20 dk','↑ Hedefin %74’ü')}
    ${stat('✓','green','Tamamlanan görev','6 / 8','2 görev kaldı')}
    ${stat('▥','orange','Son deneme','42,5 net','↑ 3,25 net artış')}
    ${stat('◎','blue','Haftalık seri','5 gün','Kişisel rekor: 8 gün')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card hero-card">
        <div class="card-head"><div><h3>Bugünün çalışma planı</h3><p>6 Ağustos Perşembe • 4 görev</p></div><span class="pill" style="background:rgba(255,255,255,.16);color:#fff">%65 tamamlandı</span></div>
        <h2 style="margin:4px 0 8px;font-size:25px">Hedefine 1 saat 10 dakika kaldı.</h2>
        <p style="max-width:570px;line-height:1.6;font-size:12px">Bugünkü görevlerini tamamladığında haftalık çalışma hedefinin %80’ine ulaşacaksın.</p>
        <button class="btn" data-page-go="schedule" style="margin-top:12px">Programı aç →</button>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Bugünkü görevler</h3><p>Planındaki görevleri tamamla</p></div><button class="link-btn" data-page-go="tasks">Tümünü gör</button></div>
        <div class="task-list">
          <label class="task"><input type="checkbox" checked><span class="task-copy"><strong>Türkçe paragraf testi</strong><small>40 soru • 50 dakika</small></span><span class="task-tag">Türkçe</span></label>
          <label class="task"><input type="checkbox" checked><span class="task-copy"><strong>Üslü ifadeler konu tekrarı</strong><small>Video + 20 soru</small></span><span class="task-tag">Matematik</span></label>
          <label class="task"><input type="checkbox"><span class="task-copy"><strong>DNA ve genetik kod</strong><small>30 soru • 40 dakika</small></span><span class="task-tag">Fen</span></label>
          <label class="task"><input type="checkbox"><span class="task-copy"><strong>İngilizce Unit 2 kelime</strong><small>15 dakika tekrar</small></span><span class="task-tag">İngilizce</span></label>
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Haftalık çalışma süresi</h3><p>Toplam 19 saat 40 dakika</p></div><span class="pill green">+%12</span></div>
        <div class="week-chart">
          ${[['Pzt',52,'2s 36dk'],['Sal',70,'3s 30dk'],['Çar',46,'2s 18dk'],['Per',82,'4s 06dk'],['Cum',64,'3s 12dk'],['Cmt',35,'1s 45dk'],['Paz',18,'54dk']].map(x=>`<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]}"></div><small>${x[0]}</small></div>`).join('')}
        </div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Pomodoro</h3><p>50 dakika çalışma • 10 dakika mola</p></div></div>
        ${pomodoroBlock()}
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Ders ilerlemesi</h3><p>MEB konu listesine göre</p></div><button class="link-btn" data-page-go="topics">Detay</button></div>
        ${progressRow('Türkçe',82,'18 / 22 konu')}
        ${progressRow('Matematik',64,'16 / 25 konu','green')}
        ${progressRow('Fen Bilimleri',71,'15 / 21 konu','orange')}
        ${progressRow('İnkılap Tarihi',58,'7 / 12 konu','blue')}
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Son başarılar</h3><p>Kazandığın rozetler</p></div><button class="link-btn" data-page-go="badges">Tümü</button></div>
        <div style="display:flex;gap:11px">
          ${[['🔥','5 Gün Seri'],['🎯','Hedef Avcısı'],['⚡','Hızlı Başlangıç']].map(x=>`<div style="flex:1;text-align:center;background:var(--surface-2);border-radius:14px;padding:12px 6px"><div style="font-size:23px">${x[0]}</div><strong style="font-size:9px">${x[1]}</strong></div>`).join('')}
        </div>
      </article>
    </div>
  </section>`;

const parentDashboard = () => `
  ${intro('Öğrenci Takip Özeti','Zeynep’in bugünkü çalışma ve gelişim bilgileri.')}
  <section class="grid grid-4">
    ${stat('◷','purple','Bugünkü çalışma','3 sa 20 dk','Günlük hedef: 4 sa 30 dk')}
    ${stat('✓','green','Tamamlanan görev','6 / 8','Programın %75’i')}
    ${stat('▥','orange','Son deneme','42,5 net','Önceki: 39,25 net')}
    ${stat('✎','blue','Koç notu','2 yeni','Son güncelleme bugün')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Haftalık çalışma görünümü</h3><p>Son 7 gün • toplam 19 saat 40 dakika</p></div><span class="pill green">Hedefin %78’i</span></div>
        <div class="week-chart">${[['Pzt',52,'2s 36dk'],['Sal',70,'3s 30dk'],['Çar',46,'2s 18dk'],['Per',82,'4s 06dk'],['Cum',64,'3s 12dk'],['Cmt',35,'1s 45dk'],['Paz',18,'54dk']].map(x=>`<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]}"></div><small>${x[0]}</small></div>`).join('')}</div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Bugünkü program</h3><p>4 görevden 2 tanesi tamamlandı</p></div><button class="link-btn" data-page-go="schedule">Programı aç</button></div>
        <div class="task-list">
          <label class="task"><input type="checkbox" checked disabled><span class="task-copy"><strong>Türkçe paragraf testi</strong><small>10:00 • tamamlandı</small></span><span class="task-tag">Türkçe</span></label>
          <label class="task"><input type="checkbox" checked disabled><span class="task-copy"><strong>Üslü ifadeler konu tekrarı</strong><small>11:30 • tamamlandı</small></span><span class="task-tag">Matematik</span></label>
          <label class="task"><input type="checkbox" disabled><span class="task-copy"><strong>DNA ve genetik kod</strong><small>15:00 • devam ediyor</small></span><span class="task-tag">Fen</span></label>
        </div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Koçun son notu</h3><p>Bugün, 12:40</p></div><span class="pill purple">Yeni</span></div>
        <p style="font-size:12px;line-height:1.7;color:var(--muted)">Zeynep bu hafta matematik çalışmalarında daha istikrarlı. Hafta sonu denemesinde özellikle problem sorularına ağırlık vermesini öneriyorum.</p>
        <button class="btn btn-light" style="width:100%;margin-top:8px" data-page-go="coach-notes">Tüm notları gör</button>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Ders bazlı ilerleme</h3><p>MEB konu listesi</p></div></div>
        ${progressRow('Türkçe',82,'82%')}${progressRow('Matematik',64,'64%','green')}${progressRow('Fen Bilimleri',71,'71%','orange')}
      </article>
      <article class="card hero-card"><h3 style="margin-top:0">Haftalık rapor hazır</h3><p style="font-size:12px;line-height:1.6">28 Temmuz – 3 Ağustos dönemine ait detaylı gelişim raporunu inceleyebilirsiniz.</p><button class="btn" data-page-go="reports">Raporu görüntüle</button></article>
    </div>
  </section>`;

const coachDashboard = () => `
  ${intro('Koç Kontrol Merkezi','Öğrencilerinin günlük durumunu ve bekleyen işlemleri takip et.', '<button class="btn btn-primary" data-page-go="program-builder">+ Program hazırla</button>')}
  <section class="grid grid-4">
    ${stat('♙','purple','Aktif öğrenci','24','3 yeni öğrenci')}
    ${stat('✓','green','Bugün tamamlanan','156 görev','↑ Dün: 139 görev')}
    ${stat('?','orange','Bekleyen soru','8','3 tanesi öncelikli')}
    ${stat('✎','blue','Rapor bekleyen','5 öğrenci','Bu hafta hazırlanacak')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Öğrenci durumu</h3><p>Bugünkü çalışma ve görev özeti</p></div><button class="link-btn" data-page-go="students">Tüm öğrenciler</button></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Çalışma</th><th>Görev</th><th>Haftalık hedef</th><th>Durum</th></tr></thead><tbody>
        ${[
          ['ZA','Zeynep Altun','3s 20dk','6 / 8',78,'İyi','green'],
          ['EK','Ege Kaya','2s 05dk','4 / 7',61,'Takip','orange'],
          ['AD','Ada Demir','4s 10dk','8 / 8',92,'Harika','purple'],
          ['MT','Mert Tunç','1s 15dk','2 / 6',34,'Düşük','red']
        ].map(x=>`<tr><td><div style="display:flex;align-items:center;gap:9px"><span class="mini-avatar">${x[0]}</span><strong>${x[1]}</strong></div></td><td>${x[2]}</td><td>${x[3]}</td><td style="min-width:120px"><div class="progress"><span style="width:${x[4]}%"></span></div></td><td><span class="pill ${x[6]}">${x[5]}</span></td></tr>`).join('')}
        </tbody></table></div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Haftalık tamamlanma oranı</h3><p>Tüm öğrencilerin görev performansı</p></div><span class="pill green">+%7</span></div>
        <div class="week-chart">${[['Pzt',62,'%62'],['Sal',70,'%70'],['Çar',68,'%68'],['Per',81,'%81'],['Cum',74,'%74'],['Cmt',49,'%49'],['Paz',35,'%35']].map(x=>`<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]}"></div><small>${x[0]}</small></div>`).join('')}</div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Hızlı işlemler</h3><p>Sık kullanılan araçlar</p></div></div>
        <div class="quick-actions"><button class="quick-action" data-page-go="assignments"><span>✓</span><strong>Ödev ver</strong></button><button class="quick-action" data-page-go="program-builder"><span>▦</span><strong>Program hazırla</strong></button><button class="quick-action" data-page-go="coach-notes"><span>✎</span><strong>Koç notu ekle</strong></button><button class="quick-action" data-page-go="exam-entry"><span>▥</span><strong>Deneme gir</strong></button></div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Bekleyen işlemler</h3><p>Öncelikli yapılacaklar</p></div></div>
        <div class="timeline"><div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>5 gelişim raporu bekliyor</strong><p>Bu haftanın veli raporlarını tamamla.</p></div></div><div class="timeline-item"><span class="timeline-dot" style="background:var(--orange)"></span><div class="timeline-copy"><strong>8 soru yönlendirilmeyi bekliyor</strong><p>İlgili branş öğretmenine ata.</p></div></div><div class="timeline-item"><span class="timeline-dot" style="background:var(--green)"></span><div class="timeline-copy"><strong>3 yeni öğrenci kaydı</strong><p>İlk çalışma programlarını oluştur.</p></div></div></div>
      </article>
    </div>
  </section>`;

const adminDashboard = () => `
  ${intro('Yönetim Paneli','Platformun genel kullanım, üyelik ve sistem durumunu izle.', '<button class="btn btn-primary" data-page-go="users">+ Kullanıcı ekle</button>')}
  <section class="grid grid-4">
    ${stat('♙','purple','Toplam kullanıcı','1.284','↑ Bu ay +86')}
    ${stat('◇','green','Aktif üyelik','936','Dönüşüm: %72,9')}
    ${stat('₺','orange','Aylık gelir','₺428.600','↑ Geçen aya göre %14')}
    ${stat('?','blue','Açık soru','146','Ortalama yanıt: 2,4 sa')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Üyelik büyümesi</h3><p>Son 7 gün yeni kullanıcı sayısı</p></div><span class="pill green">+%18,4</span></div>
        <div class="week-chart">${[['Pzt',44,'42'],['Sal',62,'61'],['Çar',51,'50'],['Per',83,'84'],['Cum',72,'70'],['Cmt',56,'54'],['Paz',38,'36']].map(x=>`<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]} kullanıcı"></div><small>${x[0]}</small></div>`).join('')}</div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Son ödemeler</h3><p>iyzico işlem taslağı</p></div><button class="link-btn" data-page-go="payments">Tümü</button></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Kullanıcı</th><th>Paket</th><th>Tutar</th><th>Tarih</th><th>Durum</th></tr></thead><tbody>
          <tr><td><strong>Selin Kaya</strong></td><td>Plus Öğrenci</td><td>₺799</td><td>Bugün 13:42</td><td><span class="pill green">Başarılı</span></td></tr>
          <tr><td><strong>Barış Tunç</strong></td><td>Koç Pro</td><td>₺1.499</td><td>Bugün 11:18</td><td><span class="pill green">Başarılı</span></td></tr>
          <tr><td><strong>Ece Deniz</strong></td><td>Plus Öğrenci</td><td>₺799</td><td>Dün 19:36</td><td><span class="pill orange">Bekliyor</span></td></tr>
        </tbody></table></div>
      </article>
    </div>
    <div class="grid">
      <article class="card"><div class="card-head"><div><h3>Kullanıcı dağılımı</h3><p>Aktif hesaplar</p></div></div><div style="display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap"><div class="donut"></div><div><div class="metric-row"><span>Öğrenci</span><strong>68%</strong></div><div class="metric-row"><span>Veli</span><strong>16%</strong></div><div class="metric-row"><span>Koç / Öğretmen</span><strong>12%</strong></div><div class="metric-row"><span>Yönetici</span><strong>4%</strong></div></div></div></article>
      <article class="card"><div class="card-head"><div><h3>Sistem durumu</h3><p>Servis ve güvenlik özeti</p></div><span class="pill green">Tümü çalışıyor</span></div><div class="metric-row"><span>API yanıt süresi</span><strong>128 ms</strong></div><div class="metric-row"><span>Son yedekleme</span><strong>Bugün 04:00</strong></div><div class="metric-row"><span>Başarısız giriş</span><strong>12 kayıt</strong></div><div class="metric-row"><span>Aktif oturum</span><strong>486</strong></div></article>
    </div>
  </section>`;

function pomodoroBlock(){
  const m = String(Math.floor(state.timer/60)).padStart(2,'0');
  const s = String(state.timer%60).padStart(2,'0');
  return `<div class="pomodoro"><div class="timer-ring"><div class="timer-copy"><strong id="timerText">${m}:${s}</strong><small id="timerMode">${state.timerMode}</small></div></div><div class="timer-actions"><button class="btn btn-primary" id="timerToggle">${state.timerRunning ? 'Duraklat' : 'Başlat'}</button><button class="btn btn-light" id="timerReset">Sıfırla</button></div></div>`;
}

const schedulePage = () => `
  ${intro('Haftalık Program','Derslerini ve görevlerini haftalık olarak planla.', '<button class="btn btn-light">← Önceki hafta</button><button class="btn btn-primary" data-action="new-task">+ Görev ekle</button>')}
  <article class="card" style="overflow:auto"><div class="schedule">
    <div class="schedule-cell head"></div>${['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'].map(x=>`<div class="schedule-cell head"><strong>${x}</strong><small>3 görev</small></div>`).join('')}
    <div class="schedule-cell time">10:00</div><div class="schedule-cell event"><strong>Paragraf Testi</strong><small>Türkçe • 50 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event green"><strong>Üslü İfadeler</strong><small>Matematik • 60 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event orange"><strong>Fen Denemesi</strong><small>40 soru • 45 dk</small></div>
    <div class="schedule-cell time">12:00</div><div class="schedule-cell"></div><div class="schedule-cell event orange"><strong>DNA ve Genetik</strong><small>Fen • 50 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>Cümlede Anlam</strong><small>Türkçe • 40 dk</small></div><div class="schedule-cell"></div>
    <div class="schedule-cell time">15:00</div><div class="schedule-cell event green"><strong>Problem Çözümü</strong><small>Matematik • 60 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>İngilizce Unit 2</strong><small>Kelime • 30 dk</small></div><div class="schedule-cell event orange"><strong>İnkılap Tarihi</strong><small>Konu tekrarı</small></div><div class="schedule-cell event green"><strong>Genel Tekrar</strong><small>60 dk</small></div>
    <div class="schedule-cell time">18:00</div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>Mini Deneme</strong><small>20 soru</small></div><div class="schedule-cell"></div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>Yanlış Analizi</strong><small>30 dk</small></div>
  </div></article>`;

const tasksPage = () => `
  ${intro('Görevlerim','Günlük ve haftalık görevlerini yönet.', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-3">
    <article class="card"><div class="card-head"><div><h3>Bugün</h3><p>6 görev • 4 tamamlandı</p></div><span class="pill purple">%67</span></div><div class="task-list">${['Paragraf testi – 40 soru','Üslü ifadeler konu tekrarı','DNA ve genetik – 30 soru','İngilizce kelime tekrar'].map((x,i)=>`<label class="task"><input type="checkbox" ${i<2?'checked':''}><span class="task-copy"><strong>${x}</strong><small>${10+i}:00</small></span></label>`).join('')}</div></article>
    <article class="card"><div class="card-head"><div><h3>Yarın</h3><p>5 görev planlandı</p></div></div><div class="task-list">${['Matematik denemesi','Fiilimsiler konu anlatımı','Basınç testi – 25 soru','İnkılap kronoloji tekrarı'].map(x=>`<label class="task"><input type="checkbox"><span class="task-copy"><strong>${x}</strong><small>Planlandı</small></span></label>`).join('')}</div></article>
    <article class="card"><div class="card-head"><div><h3>Bu hafta</h3><p>18 / 26 görev tamamlandı</p></div></div>${progressRow('Toplam ilerleme',69,'69%')}${progressRow('Soru hedefi',76,'380 / 500','green')}${progressRow('Çalışma süresi',63,'19s 40dk / 31s','orange')}</article>
  </section>`;

const pomodoroPage = () => `
  ${intro('Pomodoro Sayacı','50 dakika odaklan, 10 dakika dinlen.')}
  <section class="grid grid-2">
    <article class="card" style="min-height:470px;display:grid;place-items:center">${pomodoroBlock()}</article>
    <div class="grid"><article class="card"><div class="card-head"><div><h3>Bugünkü oturumlar</h3><p>4 oturum tamamlandı</p></div><span class="pill green">3 sa 20 dk</span></div><div class="timeline"><div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>Türkçe • Paragraf</strong><p>10:00 – 10:50 • tamamlandı</p></div></div><div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>Matematik • Üslü ifadeler</strong><p>11:10 – 12:00 • tamamlandı</p></div></div><div class="timeline-item"><span class="timeline-dot" style="background:var(--orange)"></span><div class="timeline-copy"><strong>Fen • DNA ve genetik kod</strong><p>Sıradaki oturum</p></div></div></div></article><article class="card"><div class="card-head"><div><h3>Odak istatistiği</h3><p>Bu hafta</p></div></div><div class="metric-row"><span>Tamamlanan pomodoro</span><strong>23</strong></div><div class="metric-row"><span>Toplam odak süresi</span><strong>19 sa 10 dk</strong></div><div class="metric-row"><span>En verimli gün</span><strong>Perşembe</strong></div></article></div>
  </section>`;

const topicsPage = () => `
  ${intro('LGS Konu Takibi','MEB müfredatındaki tamamlanan ve eksik konuları takip et.', '<button class="btn btn-primary">Hedef belirle</button>')}
  <section class="grid grid-4">${stat('T','purple','Türkçe','82%','18 / 22 konu')}${stat('M','green','Matematik','64%','16 / 25 konu')}${stat('F','orange','Fen Bilimleri','71%','15 / 21 konu')}${stat('İ','blue','İnkılap','58%','7 / 12 konu')}</section>
  <section class="grid grid-2" style="margin-top:18px">
    <article class="card"><div class="card-head"><div><h3>Matematik konuları</h3><p>16 tamamlandı • 9 eksik</p></div><span class="pill orange">Öncelikli</span></div><div class="task-list">${[['Çarpanlar ve Katlar',1],['Üslü İfadeler',1],['Kareköklü İfadeler',0],['Veri Analizi',1],['Basit Olayların Olma Olasılığı',0],['Cebirsel İfadeler',0]].map(x=>`<label class="task"><input type="checkbox" ${x[1]?'checked':''}><span class="task-copy"><strong>${x[0]}</strong><small>${x[1]?'Tamamlandı':'Eksik konu'}</small></span><span class="task-tag">${x[1]?'%100':'%0'}</span></label>`).join('')}</div></article>
    <article class="card"><div class="card-head"><div><h3>Aylık hedef</h3><p>Ağustos 2026</p></div></div><div style="display:flex;justify-content:center;margin:12px 0 24px"><div class="donut"></div></div>${progressRow('Tamamlanacak konu',68,'17 / 25')}${progressRow('Çözülecek soru',74,'1.480 / 2.000','green')}${progressRow('Deneme hedefi',50,'4 / 8','orange')}</article>
  </section>`;

const examsPage = () => `
  ${intro('Deneme Sonuçları','Netlerini, puanını ve ders bazlı gelişimini incele.', '<button class="btn btn-primary" data-action="add-exam">+ Sonuç ekle</button>')}
  <section class="grid grid-4">${stat('▥','purple','Son toplam net','42,50','↑ 3,25 net')}${stat('T','green','En güçlü ders','Türkçe','17,75 net')}${stat('M','orange','Geliştirilecek ders','Matematik','8,25 net')}${stat('★','blue','Tahmini puan','386','Son denemeye göre')}</section>
  <article class="card" style="margin-top:18px"><div class="card-head"><div><h3>Deneme geçmişi</h3><p>Son 5 deneme sonucu</p></div><button class="link-btn">PDF rapor indir</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam net</th><th>Puan</th><th>Değişim</th></tr></thead><tbody>
  ${[['LGS Prova 8','4 Ağu 2026','17,75','8,25','12,50','42,50','386','+3,25','green'],['Kurum Geneli 7','28 Tem 2026','16,50','7,00','11,75','39,25','362','+1,75','green'],['LGS Prova 6','21 Tem 2026','15,75','7,50','10,25','37,50','348','-0,50','red'],['Kurum Geneli 5','14 Tem 2026','16,00','6,75','10,00','38,00','351','+2,00','green']].map(x=>`<tr>${x.slice(0,7).map((v,i)=>`<td>${i===0?`<strong>${v}</strong>`:v}</td>`).join('')}<td><span class="pill ${x[8]}">${x[7]}</span></td></tr>`).join('')}
  </tbody></table></div></article>`;

const reportsPage = () => `
  ${intro('Başarı Raporları','Haftalık ve aylık gelişim raporlarını görüntüle.', '<button class="btn btn-primary">Rapor oluştur</button>')}
  <section class="grid grid-3">
    ${[['Haftalık Gelişim Raporu','28 Temmuz – 3 Ağustos','Çalışma, görev ve net analizi','green'],['Aylık Performans Raporu','Temmuz 2026','Ders bazlı detaylı gelişim','purple'],['Koç Değerlendirme Raporu','1 Ağustos 2026','Koç notları ve öneriler','orange']].map(x=>`<article class="card"><div class="card-head"><div><h3>${x[0]}</h3><p>${x[1]}</p></div><span class="pill ${x[3]}">Hazır</span></div><p style="color:var(--muted);font-size:11px;line-height:1.6">${x[2]}</p><button class="btn btn-light" style="width:100%;margin-top:12px">Raporu aç</button></article>`).join('')}
  </section>
  <section class="grid grid-2" style="margin-top:18px"><article class="card"><div class="card-head"><div><h3>Bu haftanın özeti</h3><p>Geçen haftaya kıyasla</p></div><span class="pill green">Olumlu</span></div><div class="metric-row"><span>Çalışma süresi</span><strong>+2 sa 15 dk</strong></div><div class="metric-row"><span>Tamamlanan görev</span><strong>+6 görev</strong></div><div class="metric-row"><span>Ortalama net</span><strong>+3,25 net</strong></div><div class="metric-row"><span>Eksik konu</span><strong>-2 konu</strong></div></article><article class="card"><div class="card-head"><div><h3>Koç önerisi</h3><p>Kişiselleştirilmiş değerlendirme</p></div></div><p style="font-size:12px;line-height:1.75;color:var(--muted)">Matematik problem sorularında süre yönetimine ağırlık verilmeli. Bu hafta iki ek problem oturumu ve bir mini deneme öneriliyor. Türkçe performansı istikrarlı şekilde yükseliyor.</p></article></section>`;

const badgesPage = () => `
  ${intro('Rozetler ve Başarılar','Düzenli çalışma ve hedeflerini tamamlayarak yeni rozetler kazan.')}
  <section class="grid grid-4">${[['🔥','5 Gün Seri','Aralıksız 5 gün çalıştın'],['🎯','Hedef Avcısı','Haftalık hedefini tamamladın'],['⚡','Hızlı Başlangıç','Güne 09:00’dan önce başladın'],['📚','Soru Ustası','1.000 soru çözdün'],['🏆','Net Şampiyonu','Tek denemede +5 net yaptın'],['🧠','Konu Fatihi','Bir dersi %100 tamamladın'],['🌙','Gece Kuşu','20:00 sonrası 10 oturum'],['💎','30 Gün Seri','Henüz kazanılmadı']].map((x,i)=>`<article class="card" style="text-align:center;opacity:${i===7?'.5':'1'}"><div style="font-size:42px;margin:12px 0 14px">${x[0]}</div><h3 style="margin:0 0 7px;font-size:14px">${x[1]}</h3><p style="margin:0;color:var(--muted);font-size:10px">${x[2]}</p></article>`).join('')}</section>`;

const questionsPage = () => `
  ${intro(state.role==='admin'?'Soru Kotası Yönetimi':'Soru Havuzu',state.role==='admin'?'Paketlere göre soru kotası tanımla ve kullanım durumunu izle.':'Fotoğraf veya PDF yükle, sorunu ilgili öğretmene yönlendir.', '<button class="btn btn-primary" data-action="new-question">+ Yeni soru</button>')}
  ${state.role==='admin' ? adminQuestionQuota() : questionPool()}`;

function questionPool(){return `
  <section class="grid dashboard-layout">
    <div class="grid"><article class="card"><div class="card-head"><div><h3>Yeni soru yükle</h3><p>JPG, PNG veya PDF • maksimum 15 MB</p></div><span class="pill purple">Aylık kota: 7 / 15</span></div><div class="upload-zone"><div class="upload-icon">⇧</div><strong>Soru görselini buraya sürükle</strong><p>veya bilgisayarından dosya seç</p><button class="btn btn-primary" data-action="upload">Dosya seç</button></div><div class="form-grid" style="margin-top:16px"><div class="field"><label>Ders</label><select><option>Matematik</option><option>Türkçe</option><option>Fen Bilimleri</option></select></div><div class="field"><label>Öğretmen</label><select><option>Otomatik yönlendir</option><option>Ayşe Öğretmen</option></select></div><div class="field full"><label>Notun</label><textarea placeholder="Soruda takıldığın kısmı yaz..."></textarea></div></div><button class="btn btn-primary" style="margin-top:14px" data-action="send-question">Soruyu gönder</button></article>
    <article class="card"><div class="card-head"><div><h3>Soru geçmişi</h3><p>Son yüklediğin sorular</p></div></div><div class="grid">${[['Matematik • Kareköklü İfadeler','Ayşe Öğretmen','Cevaplandı','green'],['Fen • Basınç','Mehmet Öğretmen','İnceleniyor','orange'],['Matematik • Olasılık','Ayşe Öğretmen','Cevaplandı','green']].map(x=>`<div class="question-card"><div class="question-thumb">▧</div><div class="question-copy"><strong>${x[0]}</strong><small>${x[1]} • 5 Ağustos 2026</small></div><span class="pill ${x[3]}">${x[2]}</span></div>`).join('')}</div></article></div>
    <div class="grid"><article class="card"><div class="card-head"><div><h3>Kota kullanımı</h3><p>Ağustos 2026</p></div></div>${progressRow('Kullanılan soru',47,'7 / 15')}${progressRow('Cevaplanan',71,'5 / 7','green')}<div class="metric-row"><span>Ortalama cevap süresi</span><strong>2 sa 24 dk</strong></div></article><article class="card hero-card"><h3 style="margin-top:0">Sorun mu var?</h3><p style="font-size:12px;line-height:1.6">WhatsApp üzerinden destek ekibine ulaşabilirsin.</p><button class="btn" data-action="whatsapp">WhatsApp’a git</button></article></div>
  </section>`}

function adminQuestionQuota(){return `<section class="grid grid-3">${[['Başlangıç','5 soru / ay','842 kullanıcı'],['Plus','15 soru / ay','368 kullanıcı'],['Pro','Sınırsız','74 kullanıcı']].map((x,i)=>`<article class="card"><div class="card-head"><div><h3>${x[0]} Paket</h3><p>${x[2]}</p></div><span class="pill ${i===1?'purple':i===2?'green':'orange'}">${x[1]}</span></div><div class="field"><label>Aylık soru kotası</label><input type="number" value="${i===0?5:i===1?15:999}"></div><button class="btn btn-light" style="width:100%;margin-top:14px">Kotayı güncelle</button></article>`).join('')}</section><article class="card" style="margin-top:18px"><div class="card-head"><div><h3>Kota kullanım istatistikleri</h3><p>Ağustos 2026</p></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Paket</th><th>Toplam kullanıcı</th><th>Yüklenen soru</th><th>Cevaplanan</th><th>Ortalama kullanım</th></tr></thead><tbody><tr><td>Başlangıç</td><td>842</td><td>2.104</td><td>1.986</td><td>%49</td></tr><tr><td>Plus</td><td>368</td><td>3.982</td><td>3.745</td><td>%72</td></tr><tr><td>Pro</td><td>74</td><td>1.406</td><td>1.380</td><td>Sınırsız</td></tr></tbody></table></div></article>`}

const messagesPage = () => `
  ${intro('Mesajlar','Koç, öğretmen ve velilerle uygulama içinden iletişim kur.')}
  <article class="card message-layout"><div class="conversation-list"><div class="field" style="margin-bottom:10px"><input placeholder="Mesajlarda ara..."></div>${[['AY','Ayşe Öğretmen','Kareköklü ifadeler sorunu cevapladım.'],['MK','Merve Koç','Haftalık programını güncelledim.'],['VE','Veli Grubu','Raporunuz hazırlandı.']].map((x,i)=>`<div class="conversation ${i===0?'active':''}"><span class="mini-avatar">${x[0]}</span><span class="conversation-copy"><strong>${x[1]}</strong><span>${x[2]}</span></span></div>`).join('')}</div><div class="chat-pane"><div class="chat-head"><span class="mini-avatar">AY</span><div><strong style="font-size:12px">Ayşe Öğretmen</strong><small style="display:block;color:var(--green);font-size:9px;margin-top:2px">Çevrimiçi</small></div></div><div class="chat-messages"><div class="bubble">Merhaba Zeynep, kareköklü ifadelerle ilgili gönderdiğin soruyu inceledim.</div><div class="bubble me">Merhaba öğretmenim, özellikle son adımda takıldım.</div><div class="bubble">Çözümü görsel olarak ekledim. Kök içlerini sadeleştirdikten sonra ortak çarpan parantezine almalısın.</div><div class="bubble me">Şimdi anladım, teşekkür ederim 🌸</div></div><div class="chat-compose"><input id="messageInput" placeholder="Bir mesaj yaz..."><button class="btn btn-primary" id="sendMessage">Gönder</button></div></div></article>`;

const notificationsPage = () => `
  ${intro('Bildirimler','Görev, mesaj, rapor ve sistem bildirimlerini yönet.')}
  <section class="grid dashboard-layout"><article class="card"><div class="card-head"><div><h3>Son bildirimler</h3><p>3 okunmamış bildirim</p></div><button class="link-btn">Tümünü okundu işaretle</button></div><div class="grid">${[['✓','Yeni görev atandı','Merve Koç sana “Matematik Mini Deneme” görevi verdi.','5 dk önce','purple'],['?','Sorun cevaplandı','Ayşe Öğretmen kareköklü ifadeler sorunu cevapladı.','18 dk önce','green'],['▥','Deneme sonucu eklendi','LGS Prova 8 sonucu sisteme eklendi.','2 saat önce','orange'],['✦','Yeni rozet kazandın','5 Gün Seri rozetini kazandın.','Dün','blue']].map(x=>`<div class="question-card"><div class="question-thumb">${x[0]}</div><div class="question-copy"><strong>${x[1]}</strong><small>${x[2]} • ${x[3]}</small></div><span class="pill ${x[4]}">Yeni</span></div>`).join('')}</div></article><article class="card"><div class="card-head"><div><h3>Bildirim tercihleri</h3><p>Kanal bazlı ayarlar</p></div></div>${[['Uygulama içi bildirim','Açık'],['E-posta bildirimleri','Açık'],['Veli haftalık raporu','Açık'],['WhatsApp bağlantısı','Bağlı değil']].map(x=>`<div class="metric-row"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('')}<button class="btn btn-light" style="width:100%;margin-top:14px">Tercihleri düzenle</button></article></section>`;

const studentsPage = () => `
  ${intro('Öğrencilerim','Atanmış öğrencilerin gelişim, görev ve çalışma durumlarını takip et.', '<button class="btn btn-primary">+ Öğrenci ekle</button>')}
  <article class="card"><div class="card-head"><div><h3>Öğrenci listesi</h3><p>24 aktif öğrenci</p></div><div class="field"><input placeholder="Öğrenci ara..."></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Bugünkü çalışma</th><th>Görev</th><th>Son deneme</th><th>Program</th><th>Durum</th></tr></thead><tbody>${[['ZA','Zeynep Altun','8. Sınıf','3s 20dk','6 / 8','42,5','Güncel','green'],['EK','Ege Kaya','8. Sınıf','2s 05dk','4 / 7','38,0','Güncel','orange'],['AD','Ada Demir','8. Sınıf','4s 10dk','8 / 8','46,2','Güncel','purple'],['MT','Mert Tunç','8. Sınıf','1s 15dk','2 / 6','33,5','Güncellenmeli','red']].map(x=>`<tr><td><div style="display:flex;align-items:center;gap:9px"><span class="mini-avatar">${x[0]}</span><strong>${x[1]}</strong></div></td>${x.slice(2,7).map(v=>`<td>${v}</td>`).join('')}<td><span class="pill ${x[7]}">${x[7]==='red'?'Takip':x[7]==='orange'?'Orta':'İyi'}</span></td></tr>`).join('')}</tbody></table></div></article>`;

const assignmentsPage = () => `
  ${intro('Ödev Yönetimi','Öğrenciye görev ve ödev ata, teslim durumunu takip et.', '<button class="btn btn-primary" data-action="new-assignment">+ Yeni ödev</button>')}
  <section class="grid dashboard-layout"><article class="card"><div class="card-head"><div><h3>Aktif ödevler</h3><p>Bu hafta atananlar</p></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Ödev</th><th>Öğrenci</th><th>Ders</th><th>Son tarih</th><th>Durum</th></tr></thead><tbody><tr><td><strong>Üslü ifadeler • 40 soru</strong></td><td>Zeynep Altun</td><td>Matematik</td><td>8 Ağustos</td><td><span class="pill orange">Devam ediyor</span></td></tr><tr><td><strong>Paragraf denemesi</strong></td><td>Ada Demir</td><td>Türkçe</td><td>7 Ağustos</td><td><span class="pill green">Tamamlandı</span></td></tr><tr><td><strong>DNA konu tekrarı</strong></td><td>Ege Kaya</td><td>Fen</td><td>9 Ağustos</td><td><span class="pill purple">Atandı</span></td></tr></tbody></table></div></article><article class="card"><div class="card-head"><div><h3>Hızlı ödev oluştur</h3><p>Yeni görev ata</p></div></div><div class="form-grid"><div class="field full"><label>Öğrenci</label><select><option>Zeynep Altun</option><option>Ege Kaya</option></select></div><div class="field full"><label>Ödev başlığı</label><input placeholder="Örn. Üslü ifadeler testi"></div><div class="field"><label>Ders</label><select><option>Matematik</option><option>Türkçe</option></select></div><div class="field"><label>Son tarih</label><input type="date"></div><div class="field full"><label>Açıklama</label><textarea placeholder="Görev detayları..."></textarea></div></div><button class="btn btn-primary" style="width:100%;margin-top:14px" data-action="save-assignment">Ödevi ata</button></article></section>`;

const programBuilderPage = () => `
  ${intro('Program Hazırla','Öğrenci için günlük veya haftalık çalışma programı oluştur.', '<button class="btn btn-primary" data-action="save-program">Programı kaydet</button>')}
  <section class="grid dashboard-layout"><article class="card" style="overflow:auto"><div class="card-head"><div><h3>Haftalık plan</h3><p>Zeynep Altun • 10–16 Ağustos</p></div></div>${schedulePage().split('<article class="card" style="overflow:auto">')[1].replace('</article>','')}</article><article class="card"><div class="card-head"><div><h3>Görev ekle</h3><p>Takvime yeni çalışma ekle</p></div></div><div class="form-grid"><div class="field full"><label>Öğrenci</label><select><option>Zeynep Altun</option></select></div><div class="field"><label>Gün</label><select><option>Pazartesi</option><option>Salı</option></select></div><div class="field"><label>Saat</label><input type="time" value="10:00"></div><div class="field full"><label>Ders / görev</label><input placeholder="Örn. Paragraf testi"></div><div class="field"><label>Süre</label><select><option>50 dakika</option><option>60 dakika</option></select></div><div class="field"><label>Soru hedefi</label><input type="number" value="40"></div></div><button class="btn btn-light" style="width:100%;margin-top:14px" data-action="add-to-program">Takvime ekle</button></article></section>`;

const examEntryPage = () => `
  ${intro('Deneme Sonucu Girişi','Öğrencinin ders bazlı doğru, yanlış ve net bilgilerini kaydet.')}
  <section class="grid dashboard-layout"><article class="card"><div class="card-head"><div><h3>Yeni deneme sonucu</h3><p>Netler otomatik hesaplanır</p></div></div><div class="form-grid"><div class="field"><label>Öğrenci</label><select><option>Zeynep Altun</option><option>Ege Kaya</option></select></div><div class="field"><label>Deneme adı</label><input placeholder="LGS Prova 9"></div><div class="field"><label>Tarih</label><input type="date"></div><div class="field"><label>Puan</label><input type="number" placeholder="386"></div>${['Türkçe','Matematik','Fen Bilimleri','İnkılap Tarihi','Din Kültürü','İngilizce'].map(x=>`<div class="field"><label>${x} neti</label><input type="number" step="0.25" placeholder="0,00"></div>`).join('')}<div class="field full"><label>Koç değerlendirmesi</label><textarea placeholder="Deneme analizi ve öneriler..."></textarea></div></div><button class="btn btn-primary" style="margin-top:14px" data-action="save-exam">Sonucu kaydet</button></article><article class="card"><div class="card-head"><div><h3>Son girişler</h3><p>Yakın zamanda eklenen sonuçlar</p></div></div>${[['Zeynep Altun','LGS Prova 8','42,50 net'],['Ada Demir','Kurum Geneli 7','46,20 net'],['Ege Kaya','LGS Prova 8','38,00 net']].map(x=>`<div class="question-card"><div class="question-thumb">▥</div><div class="question-copy"><strong>${x[0]}</strong><small>${x[1]} • ${x[2]}</small></div><span class="pill green">Kaydedildi</span></div>`).join('')}</article></section>`;

const coachNotesPage = () => `
  ${intro('Koç Notları','Öğrenci gelişimiyle ilgili notları veliyle paylaş.', '<button class="btn btn-primary" data-action="new-note">+ Not ekle</button>')}
  <section class="grid dashboard-layout"><article class="card"><div class="timeline">${[['6 Ağustos 2026','Bu hafta matematik çalışmalarında daha istikrarlı. Problem sorularında süre yönetimine ağırlık verilmeli.'],['1 Ağustos 2026','Temmuz hedeflerinin %82’si tamamlandı. Ağustos ayında fen bilimleri için ek iki çalışma planlandı.'],['25 Temmuz 2026','Paragraf çözme hızı artıyor; yanlış sayısı son üç denemede düzenli azaldı.']].map(x=>`<div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>${x[0]}</strong><p>${x[1]}</p></div></div>`).join('')}</div></article><article class="card"><div class="card-head"><div><h3>Yeni not ekle</h3><p>Veli görünürlüğünü seç</p></div></div><div class="field"><label>Öğrenci</label><select><option>Zeynep Altun</option></select></div><div class="field" style="margin-top:12px"><label>Not</label><textarea placeholder="Gelişim notu..."></textarea></div><div class="field" style="margin-top:12px"><label>Görünürlük</label><select><option>Öğrenci ve veli görebilir</option><option>Sadece koç ekibi</option></select></div><button class="btn btn-primary" style="width:100%;margin-top:14px" data-action="save-note">Notu kaydet</button></article></section>`;

const usersPage = () => `
  ${intro('Kullanıcı Yönetimi','Öğrenci, veli, koç, öğretmen ve yönetici hesaplarını yönet.', '<button class="btn btn-primary">+ Yeni kullanıcı</button>')}
  <section class="grid grid-4">${stat('♙','purple','Öğrenci','874','68%')}${stat('♙','green','Veli','205','16%')}${stat('♙','orange','Koç / Öğretmen','154','12%')}${stat('♙','blue','Yönetici','51','4%')}</section>
  <article class="card" style="margin-top:18px"><div class="card-head"><div><h3>Tüm kullanıcılar</h3><p>1.284 kayıt</p></div><div class="field"><input placeholder="Ad, e-posta veya rol ara..."></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Kullanıcı</th><th>Rol</th><th>Paket</th><th>Kayıt tarihi</th><th>Son giriş</th><th>Durum</th></tr></thead><tbody>${[['Zeynep Altun','Öğrenci','Plus','12 Haz 2026','Şimdi','green'],['Selin Kaya','Veli','Plus','4 Tem 2026','2 dk önce','green'],['Merve Aydın','Koç','Pro','8 May 2026','18 dk önce','green'],['Ayşe Yılmaz','Öğretmen','Pro','21 Nis 2026','1 saat önce','orange']].map(x=>`<tr><td><strong>${x[0]}</strong></td><td>${x[1]}</td><td>${x[2]}</td><td>${x[3]}</td><td>${x[4]}</td><td><span class="pill ${x[5]}">${x[5]==='green'?'Aktif':'Beklemede'}</span></td></tr>`).join('')}</tbody></table></div></article>`;

const packagesPage = () => `
  ${intro('Paketler ve Üyelik','Üyelik paketlerini, fiyatları ve özellikleri yönet.', '<button class="btn btn-primary">+ Paket oluştur</button>')}
  <section class="grid grid-3">${[['Başlangıç','₺299 / ay','Temel program ve konu takibi','5 soru / ay','842 üye','orange'],['Plus Öğrenci','₺799 / ay','Tüm öğrenci ve veli özellikleri','15 soru / ay','368 üye','purple'],['Koç Pro','₺1.499 / ay','Koç, öğrenci ve rapor yönetimi','Sınırsız soru','74 üye','green']].map(x=>`<article class="card"><div class="card-head"><div><h3>${x[0]}</h3><p>${x[4]}</p></div><span class="pill ${x[5]}">Aktif</span></div><h2 style="font-size:27px;margin:5px 0 20px">${x[1]}</h2><div class="metric-row"><span>Özellik</span><strong>${x[2]}</strong></div><div class="metric-row"><span>Soru kotası</span><strong>${x[3]}</strong></div><button class="btn btn-light" style="width:100%;margin-top:16px">Paketi düzenle</button></article>`).join('')}</section>`;

const paymentsPage = () => `
  ${intro('Ödemeler','iyzico üzerinden gerçekleşen üyelik ödemelerini takip et.')}
  <section class="grid grid-4">${stat('₺','purple','Bu ay gelir','₺428.600','+%14')}${stat('✓','green','Başarılı işlem','612','%96,8 başarı')}${stat('↻','orange','İade','₺12.450','18 işlem')}${stat('!','blue','Başarısız','20','Tekrar denenecek')}</section>
  <article class="card" style="margin-top:18px"><div class="card-head"><div><h3>İşlem geçmişi</h3><p>Son iyzico ödemeleri</p></div><button class="btn btn-light">Dışa aktar</button></div><div class="table-wrap"><table class="data-table"><thead><tr><th>İşlem no</th><th>Kullanıcı</th><th>Paket</th><th>Tutar</th><th>Tarih</th><th>Durum</th></tr></thead><tbody>${[['#IYZ-20481','Selin Kaya','Plus','₺799','Bugün 13:42','green'],['#IYZ-20480','Barış Tunç','Koç Pro','₺1.499','Bugün 11:18','green'],['#IYZ-20479','Ece Deniz','Plus','₺799','Dün 19:36','orange'],['#IYZ-20478','Mert Tunç','Başlangıç','₺299','Dün 15:22','red']].map(x=>`<tr>${x.slice(0,5).map((v,i)=>`<td>${i===0?`<strong>${v}</strong>`:v}</td>`).join('')}<td><span class="pill ${x[5]}">${x[5]==='green'?'Başarılı':x[5]==='orange'?'Bekliyor':'Başarısız'}</span></td></tr>`).join('')}</tbody></table></div></article>`;

const logsPage = () => `
  ${intro('Log Kayıtları','Giriş, yetki, ödeme ve sistem olaylarını incele.', '<button class="btn btn-light">Logları dışa aktar</button>')}
  <article class="card"><div class="table-wrap"><table class="data-table"><thead><tr><th>Zaman</th><th>Kullanıcı</th><th>Olay</th><th>IP</th><th>Seviye</th></tr></thead><tbody>${[['14:31:08','admin@educoach.com','Kullanıcı rolü güncellendi','185.12.44.18','Bilgi','blue'],['14:28:42','zeynep@example.com','Başarılı giriş','88.231.15.44','Başarılı','green'],['14:23:11','system','iyzico ödeme callback','—','Başarılı','green'],['14:18:55','unknown','Başarısız giriş denemesi','45.90.12.6','Uyarı','orange'],['13:59:02','mkoç@example.com','Rapor oluşturuldu','78.172.44.2','Bilgi','blue']].map(x=>`<tr><td>${x[0]}</td><td>${x[1]}</td><td><strong>${x[2]}</strong></td><td>${x[3]}</td><td><span class="pill ${x[5]}">${x[4]}</span></td></tr>`).join('')}</tbody></table></div></article>`;

const genericSettings = () => `${intro('Sistem Ayarları','Güvenlik, e-posta, bildirim ve entegrasyon ayarlarını yönet.')}<section class="grid grid-2"><article class="card"><div class="card-head"><div><h3>Genel ayarlar</h3><p>Platform bilgileri</p></div></div><div class="form-grid"><div class="field full"><label>Platform adı</label><input value="EduCoach"></div><div class="field"><label>Destek e-postası</label><input value="destek@educoach.com"></div><div class="field"><label>WhatsApp numarası</label><input value="+90 555 000 00 00"></div><div class="field full"><label>Varsayılan saat dilimi</label><select><option>Europe/Istanbul</option></select></div></div><button class="btn btn-primary" style="margin-top:14px">Ayarları kaydet</button></article><article class="card"><div class="card-head"><div><h3>Entegrasyonlar</h3><p>Bağlantı durumları</p></div></div>${[['iyzico ödeme altyapısı','Bağlı'],['SMTP e-posta servisi','Bağlı'],['WhatsApp bağlantısı','Bekliyor'],['Dosya depolama','Bağlı']].map(x=>`<div class="metric-row"><span>${x[0]}</span><strong>${x[1]}</strong></div>`).join('')}</article></section>`;

const pageRegistry = {
  dashboard:{title:'Genel Bakış',render:()=> state.role==='student'?studentDashboard():state.role==='parent'?parentDashboard():state.role==='admin'?adminDashboard():coachDashboard()},
  schedule:{title:'Program',render:schedulePage}, tasks:{title:'Görevlerim',render:tasksPage}, pomodoro:{title:'Pomodoro',render:pomodoroPage}, topics:{title:'Konu Takibi',render:topicsPage}, exams:{title:'Deneme Sonuçları',render:examsPage}, reports:{title:'Raporlar',render:reportsPage}, badges:{title:'Rozetler',render:badgesPage}, questions:{title:'Soru Havuzu',render:questionsPage}, messages:{title:'Mesajlar',render:messagesPage}, notifications:{title:'Bildirimler',render:notificationsPage},
  'student-progress':{title:'Öğrenci Gelişimi',render:parentDashboard}, 'coach-notes':{title:'Koç Notları',render:coachNotesPage}, students:{title:'Öğrenciler',render:studentsPage}, assignments:{title:'Ödev Yönetimi',render:assignmentsPage}, 'program-builder':{title:'Program Hazırla',render:programBuilderPage}, 'exam-entry':{title:'Deneme Girişi',render:examEntryPage},
  users:{title:'Kullanıcılar',render:usersPage}, packages:{title:'Paketler',render:packagesPage}, payments:{title:'Ödemeler',render:paymentsPage}, statistics:{title:'İstatistikler',render:adminDashboard}, logs:{title:'Log Kayıtları',render:logsPage}, settings:{title:'Sistem Ayarları',render:genericSettings}
};

function bindPageEvents(){
  document.querySelectorAll('[data-page-go]').forEach(btn=>btn.addEventListener('click',()=>{state.page=btn.dataset.pageGo;renderApp();}));
  document.querySelectorAll('[data-action]').forEach(btn=>btn.addEventListener('click',()=>{
    const messages={
      'new-task':'Yeni görev formu taslak olarak açıldı.', 'add-exam':'Deneme sonucu ekleme formu açıldı.', 'new-question':'Yeni soru yükleme alanı hazır.', 'upload':'Dosya seçimi bu prototipte simüle edildi.', 'send-question':'Sorun ilgili öğretmene yönlendirildi.', 'whatsapp':'WhatsApp bağlantısı gerçek projede numaraya bağlanacak.', 'new-assignment':'Yeni ödev formu açıldı.', 'save-assignment':'Ödev öğrenciye atandı.', 'save-program':'Haftalık program kaydedildi.', 'add-to-program':'Görev takvime eklendi.', 'save-exam':'Deneme sonucu kaydedildi.', 'new-note':'Yeni koç notu formu açıldı.', 'save-note':'Koç notu kaydedildi.'
    };
    showToast(messages[btn.dataset.action] || 'İşlem tamamlandı.');
  }));
  bindTimer();
  const send = document.getElementById('sendMessage');
  if(send) send.addEventListener('click',()=>{const inp=document.getElementById('messageInput'); if(inp.value.trim()){showToast('Mesaj gönderildi.'); inp.value='';}});
}

function bindTimer(){
  const toggle=document.getElementById('timerToggle');
  const reset=document.getElementById('timerReset');
  if(toggle) toggle.addEventListener('click',()=>{
    if(state.timerRunning){clearInterval(state.timerId);state.timerRunning=false;renderApp();return;}
    state.timerRunning=true;toggle.textContent='Duraklat';
    state.timerId=setInterval(()=>{
      state.timer--;
      if(state.timer<=0){
        clearInterval(state.timerId);state.timerRunning=false;
        if(state.timerMode==='Çalışma zamanı'){state.timer=10*60;state.timerMode='Mola zamanı';showToast('Çalışma tamamlandı. 10 dakika mola!');}
        else{state.timer=50*60;state.timerMode='Çalışma zamanı';showToast('Mola bitti. Yeni oturum hazır!');}
      }
      updateTimerText();
    },1000);
  });
  if(reset) reset.addEventListener('click',()=>{clearInterval(state.timerId);state.timerRunning=false;state.timer=50*60;state.timerMode='Çalışma zamanı';renderApp();});
}
function updateTimerText(){const el=document.getElementById('timerText');const mode=document.getElementById('timerMode');if(el){el.textContent=`${String(Math.floor(state.timer/60)).padStart(2,'0')}:${String(state.timer%60).padStart(2,'0')}`;}if(mode)mode.textContent=state.timerMode;}

function openSidebar(){sidebar.classList.add('open');sidebarOverlay.classList.add('show')}
function closeSidebar(){sidebar.classList.remove('open');sidebarOverlay.classList.remove('show')}

document.getElementById('openDemo').addEventListener('click',openDemo);
document.getElementById('openDemoTop').addEventListener('click',openDemo);
document.getElementById('exitDemo').addEventListener('click',exitDemo);
document.getElementById('menuBtn').addEventListener('click',openSidebar);
document.getElementById('closeSidebar').addEventListener('click',closeSidebar);
sidebarOverlay.addEventListener('click',closeSidebar);
roleSelect.addEventListener('change',()=>{state.role=roleSelect.value;state.page='dashboard';safeStorage.set('educoachRole',state.role);renderApp();showToast(`${roleLabels[state.role]} açıldı.`)});
document.getElementById('notificationBtn').addEventListener('click',()=>{state.page='notifications';renderApp();});

// keyboard access for demo
window.addEventListener('keydown',e=>{if(e.key==='Escape')closeSidebar()});
