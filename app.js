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
const modalBackdrop = document.getElementById('modalBackdrop');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const modalBody = document.getElementById('modalBody');

let db = DB.load();

let state = {
  role: window.localStorage.getItem('educoachRole') || 'student',
  page: 'dashboard',
  tutorFilter: 'Tümü',
  tutorSearch: '',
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
    ['Özel Ders & Gelişim'],
    ['tutoring','★','Özel Ders Bul','Yeni'], ['topics','◫','Konu Takibi'], ['exams','▥','Deneme Sonuçları'], ['reports','⌁','Raporlar'], ['badges','✦','Rozetler'],
    ['İletişim'],
    ['questions','?','Soru Havuzu','3'], ['messages','✉','Mesajlar','2'], ['notifications','●','Bildirimler']
  ],
  parent: [
    ['Ana Menü'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders İlanları','Yeni'], ['student-progress','↗','Öğrenci Gelişimi'], ['schedule','▦','Günlük Program'], ['exams','▥','Deneme Sonuçları'],
    ['İletişim'],
    ['coach-notes','✎','Koç Notları'], ['reports','⌁','Haftalık Raporlar'], ['messages','✉','Mesajlar','1'], ['notifications','●','Bildirimler']
  ],
  coach: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders İlanlarım','Yeni'], ['students','♙','Öğrencilerim'], ['assignments','✓','Ödev Yönetimi'], ['program-builder','▦','Program Hazırla'], ['exam-entry','▥','Deneme Girişi'],
    ['Raporlama'],
    ['reports','⌁','Gelişim Raporları'], ['coach-notes','✎','Koç Notları'], ['questions','?','Soru Havuzu','8'], ['messages','✉','Veli Mesajları','3']
  ],
  teacher: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders İlanlarım','Yeni'], ['students','♙','Öğrenciler'], ['assignments','✓','Ödevler'], ['questions','?','Bana Yönlendirilen','8'], ['exam-entry','▥','Deneme Sonucu'],
    ['İletişim'],
    ['reports','⌁','Raporlar'], ['messages','✉','Mesajlar','2']
  ],
  admin: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders İlanları'], ['users','♙','Kullanıcılar'], ['packages','◇','Paketler & Üyelik'], ['payments','₺','Ödemeler'],
    ['Sistem'],
    ['statistics','⌁','İstatistikler'], ['questions','?','Soru Kotaları'], ['notifications','●','Bildirim Yönetimi'], ['logs','≡','Log Kayıtları'], ['settings','⚙','Sistem Ayarları']
  ]
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 2500);
}

function openModal(title, subtitle, html) {
  modalTitle.textContent = title;
  modalSubtitle.textContent = subtitle;
  modalBody.innerHTML = html;
  modalBackdrop.classList.remove('hidden');
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
}

function openDemo() {
  landing.classList.add('hidden');
  app.classList.remove('hidden');
  roleSelect.value = state.role;
  renderApp();
  window.scrollTo(0, 0);
}

function exitDemo() {
  clearInterval(state.timerId);
  state.timerRunning = false;
  app.classList.add('hidden');
  landing.classList.remove('hidden');
  window.scrollTo(0, 0);
}

function renderNav() {
  const items = menuConfig[state.role];
  sidebarNav.innerHTML = items.map(item => {
    if (item.length === 1) return `<div class="nav-label">${item[0]}</div>`;
    const [id, icon, label, badge] = item;
    return `<button class="nav-item ${state.page === id ? 'active' : ''}" data-page="${id}"><span class="nav-icon">${icon}</span><span>${label}</span>${badge ? `<span class="nav-badge">${badge}</span>` : ''}</button>`;
  }).join('');
  sidebarNav.querySelectorAll('[data-page]').forEach(btn => btn.addEventListener('click', () => {
    state.page = btn.dataset.page;
    closeSidebar();
    renderApp();
  }));
}

function renderApp() {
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

const stat = (icon, tone, label, value, detail, negative = '') => `
  <article class="card stat-card"><div class="stat-icon ${tone}">${icon}</div><div class="stat-meta"><small>${label}</small><strong>${value}</strong><em class="${negative}">${detail}</em></div></article>`;

const progressRow = (name, percent, extra, tone = '') => `
  <div class="progress-row"><div class="progress-row-top"><strong>${name}</strong><span>${extra || percent + '%'}</span></div><div class="progress ${tone}"><span style="width:${percent}%"></span></div></div>`;

const studentDashboard = () => {
  const todayTasks = db.tasks.filter(t => t.day === 'today');
  const doneCount = todayTasks.filter(t => t.done).length;
  const lastExam = db.exams[0] || { total: 0, diff: '0' };
  return `
  ${intro('Merhaba Zeynep 👋', 'Bugünkü hedeflerine kaldığın yerden devam et.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders Bul</button><button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Bugünkü çalışma', '3 sa 20 dk', '↑ Hedefin %74’ü')}
    ${stat('✓', 'green', 'Tamamlanan görev', `${doneCount} / ${todayTasks.length}`, `${Math.max(0, todayTasks.length - doneCount)} görev kaldı`)}
    ${stat('▥', 'orange', 'Son deneme', `${String(lastExam.total).replace('.', ',')} net`, `↑ ${lastExam.diff} net değişim`)}
    ${stat('★', 'blue', 'Özel ders ilanı', `${db.tutoringListings.length} aktif`, 'Eğitmenlerle eşleş')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card hero-card">
        <div class="card-head"><div><h3>Bugünün çalışma planı</h3><p>Güncel takip • ${todayTasks.length} görev</p></div><span class="pill" style="background:rgba(255,255,255,.16);color:#fff">%${todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0} tamamlandı</span></div>
        <h2 style="margin:4px 0 8px;font-size:25px">Hedefine 1 saat 10 dakika kaldı.</h2>
        <p style="max-width:570px;line-height:1.6;font-size:12px">Görevlerini işaretlediğinde verilerin cihaz hafızasına otomatik kaydedilir.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn" data-page-go="schedule">Programı aç →</button>
          <button class="btn" style="background:rgba(255,255,255,.18);color:#fff" data-page-go="tutoring">Özel Ders İlanları</button>
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Bugünkü görevler</h3><p>İşaretlediklerin kalıcı olarak kaydedilir</p></div><button class="link-btn" data-page-go="tasks">Tümünü gör</button></div>
        <div class="task-list">
          ${todayTasks.length ? todayTasks.map(t => `
            <label class="task">
              <input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}>
              <span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span>
              <span class="task-tag">${t.tag}</span>
            </label>`).join('') : `<div class="empty-state"><p>Henüz görev eklenmedi. Yukarıdan yeni görev ekleyebilirsin.</p></div>`}
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Haftalık çalışma süresi</h3><p>Toplam 19 saat 40 dakika</p></div><span class="pill green">+%12</span></div>
        <div class="week-chart">
          ${[['Pzt',52,'2s 36dk'],['Sal',70,'3s 30dk'],['Çar',46,'2s 18dk'],['Per',82,'4s 06dk'],['Cum',64,'3s 12dk'],['Cmt',35,'1s 45dk'],['Paz',18,'54dk']].map(x => `<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]}"></div><small>${x[0]}</small></div>`).join('')}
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
        ${progressRow('Türkçe', 82, '18 / 22 konu')}
        ${progressRow('Matematik', 64, '16 / 25 konu', 'green')}
        ${progressRow('Fen Bilimleri', 71, '15 / 21 konu', 'orange')}
        ${progressRow('İnkılap Tarihi', 58, '7 / 12 konu', 'blue')}
      </article>
    </div>
  </section>`;
};

const tutoringPage = () => {
  const canPost = state.role === 'teacher' || state.role === 'coach' || state.role === 'admin';
  const filtered = db.tutoringListings.filter(item => {
    const matchCat = state.tutorFilter === 'Tümü' || item.subject.toLowerCase().includes(state.tutorFilter.toLowerCase());
    const q = state.tutorSearch.trim().toLowerCase();
    const matchQuery = !q || item.subject.toLowerCase().includes(q) || item.teacher.toLowerCase().includes(q) || item.bio.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  return `
  ${intro(
    canPost ? 'Özel Ders İlan Yönetimi' : 'Özel Ders İlanları',
    canPost ? 'Yeni özel ders ilanı yayınla ve öğrenci/veli başvurularını görüntüle.' : 'Alanında uzman öğretmen ve koçların özel ders ilanlarını incele, tek tıkla başvur.',
    canPost ? '<button class="btn btn-primary" data-action="new-tutoring">+ Yeni Özel Ders İlanı Ver</button>' : ''
  )}
  <div class="filter-bar">
    <input id="tutorSearchInput" placeholder="Branş veya eğitmen ara..." value="${state.tutorSearch}" style="flex:1;min-width:200px">
    <select id="tutorFilterSelect">
      ${['Tümü', 'Matematik', 'Fen', 'Koçluk', 'Türkçe', 'İngilizce'].map(c => `<option value="${c}" ${state.tutorFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
    </select>
  </div>
  ${filtered.length ? `
    <section class="grid grid-3">
      ${filtered.map(item => `
        <article class="card tutor-card">
          <div>
            <div class="card-head" style="margin-bottom:10px">
              <div style="display:flex;align-items:center;gap:10px">
                <span class="mini-avatar">${item.teacher.slice(0, 2).toUpperCase()}</span>
                <div>
                  <h3>${item.teacher}</h3>
                  <p>${item.role}</p>
                </div>
              </div>
              <span class="pill purple">${item.price}</span>
            </div>
            <strong style="font-size:14px;display:block;margin-bottom:6px">${item.subject}</strong>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0">${item.bio}</p>
            <div class="tutor-meta">
              <span class="pill blue">${item.level}</span>
              <span class="pill green">${item.mode}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px">
            ${canPost
              ? `<button class="btn btn-light" style="width:100%" data-delete-tutoring="${item.id}">İlanı Kaldır</button>`
              : `<button class="btn ${item.applied ? 'btn-light' : 'btn-primary'}" style="width:100%" data-apply-tutoring="${item.id}">${item.applied ? '✓ Talep Gönderildi' : 'Özel Ders Talebi Gönder'}</button>`
            }
          </div>
        </article>`).join('')}
    </section>
  ` : `
    <article class="card empty-state">
      <div class="empty-icon">★</div>
      <h3>Aramanıza uygun ilan bulunamadı</h3>
      <p>Farklı bir branş seçebilir veya arama filtresini temizleyebilirsiniz.</p>
    </article>
  `}`;
};

const parentDashboard = () => `
  ${intro('Öğrenci Takip Özeti', 'Zeynep’in bugünkü çalışma ve gelişim bilgileri.', '<button class="btn btn-primary" data-page-go="tutoring">★ Özel Ders İlanlarını İncele</button>')}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Bugünkü çalışma', '3 sa 20 dk', 'Günlük hedef: 4 sa 30 dk')}
    ${stat('✓', 'green', 'Tamamlanan görev', `${db.tasks.filter(t => t.done).length} / ${db.tasks.length}`, 'Canlı görev takibi')}
    ${stat('▥', 'orange', 'Son deneme', `${String(db.exams[0]?.total || 42.5).replace('.', ',')} net`, 'Güncel deneme sonucu')}
    ${stat('✎', 'blue', 'Koç notu', `${db.coachNotes.length} kayıt`, 'Son güncelleme bugün')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Haftalık çalışma görünümü</h3><p>Son 7 gün • toplam 19 saat 40 dakika</p></div><span class="pill green">Hedefin %78’i</span></div>
        <div class="week-chart">${[['Pzt',52,'2s 36dk'],['Sal',70,'3s 30dk'],['Çar',46,'2s 18dk'],['Per',82,'4s 06dk'],['Cum',64,'3s 12dk'],['Cmt',35,'1s 45dk'],['Paz',18,'54dk']].map(x => `<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]}"></div><small>${x[0]}</small></div>`).join('')}</div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Bugünkü program</h3><p>Öğrencinin güncel görev listesi</p></div><button class="link-btn" data-page-go="schedule">Programı aç</button></div>
        <div class="task-list">
          ${db.tasks.slice(0, 4).map(t => `<label class="task"><input type="checkbox" ${t.done ? 'checked' : ''} disabled><span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span><span class="task-tag">${t.tag}</span></label>`).join('')}
        </div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Koçun son notu</h3><p>${db.coachNotes[0]?.date || 'Bugün'}</p></div><span class="pill purple">Yeni</span></div>
        <p style="font-size:12px;line-height:1.7;color:var(--muted)">${db.coachNotes[0]?.text || ''}</p>
        <button class="btn btn-light" style="width:100%;margin-top:8px" data-page-go="coach-notes">Tüm notları gör</button>
      </article>
      <article class="card hero-card"><h3 style="margin-top:0">Birebir Özel Ders Desteği</h3><p style="font-size:12px;line-height:1.6">Eksik konular için onaylı branş öğretmenlerinden hemen özel ders talep edin.</p><button class="btn" data-page-go="tutoring">İlanlara Git</button></article>
    </div>
  </section>`;

const coachDashboard = () => `
  ${intro('Koç & Öğretmen Kontrol Merkezi', 'Öğrencilerinin günlük durumunu ve özel ders ilanlarını yönet.', '<button class="btn btn-light" data-action="new-tutoring">★ Özel Ders İlanı Ver</button><button class="btn btn-primary" data-page-go="program-builder">+ Program hazırla</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Aktif öğrenci', '24', '3 yeni öğrenci')}
    ${stat('★', 'green', 'Aktif özel ders ilanı', `${db.tutoringListings.length}`, 'Öğrenci başvurularına açık')}
    ${stat('?','orange','Bekleyen soru','8','3 tanesi öncelikli')}
    ${stat('✎','blue','Koç notları',`${db.coachNotes.length} not`,'Veli ile paylaşıldı')}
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
        ].map(x => `<tr><td><div style="display:flex;align-items:center;gap:9px"><span class="mini-avatar">${x[0]}</span><strong>${x[1]}</strong></div></td><td>${x[2]}</td><td>${x[3]}</td><td style="min-width:120px"><div class="progress"><span style="width:${x[4]}%"></span></div></td><td><span class="pill ${x[6]}">${x[5]}</span></td></tr>`).join('')}
        </tbody></table></div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Hızlı işlemler</h3><p>Sık kullanılan araçlar</p></div></div>
        <div class="quick-actions">
          <button class="quick-action" data-action="new-tutoring"><span>★</span><strong>Özel ders ilanı ver</strong></button>
          <button class="quick-action" data-page-go="assignments"><span>✓</span><strong>Ödev ver</strong></button>
          <button class="quick-action" data-page-go="coach-notes"><span>✎</span><strong>Koç notu ekle</strong></button>
          <button class="quick-action" data-page-go="exam-entry"><span>▥</span><strong>Deneme gir</strong></button>
        </div>
      </article>
    </div>
  </section>`;

const adminDashboard = () => `
  ${intro('Yönetim Paneli', 'Platformun genel kullanım, üyelik ve sistem durumunu izle.', '<button class="btn btn-primary" data-page-go="users">+ Kullanıcı ekle</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Toplam kullanıcı', '1.284', '↑ Bu ay +86')}
    ${stat('◇', 'green', 'Aktif üyelik', '936', 'Dönüşüm: %72,9')}
    ${stat('₺', 'orange', 'Aylık gelir', '₺428.600', '↑ Geçen aya göre %14')}
    ${stat('★', 'blue', 'Özel ders ilanları', `${db.tutoringListings.length}`, 'Yayında')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Üyelik büyümesi</h3><p>Son 7 gün yeni kullanıcı sayısı</p></div><span class="pill green">+%18,4</span></div>
        <div class="week-chart">${[['Pzt',44,'42'],['Sal',62,'61'],['Çar',51,'50'],['Per',83,'84'],['Cum',72,'70'],['Cmt',56,'54'],['Paz',38,'36']].map(x => `<div class="bar-wrap"><div class="bar" style="height:${x[1]}%" data-value="${x[2]} kullanıcı"></div><small>${x[0]}</small></div>`).join('')}</div>
      </article>
    </div>
    <div class="grid">
      <article class="card"><div class="card-head"><div><h3>Kullanıcı dağılımı</h3><p>Aktif hesaplar</p></div></div><div style="display:flex;align-items:center;justify-content:center;gap:28px;flex-wrap:wrap"><div class="donut"></div><div><div class="metric-row"><span>Öğrenci</span><strong>68%</strong></div><div class="metric-row"><span>Veli</span><strong>16%</strong></div><div class="metric-row"><span>Koç / Öğretmen</span><strong>12%</strong></div><div class="metric-row"><span>Yönetici</span><strong>4%</strong></div></div></div></article>
    </div>
  </section>`;

function pomodoroBlock() {
  const m = String(Math.floor(state.timer / 60)).padStart(2, '0');
  const s = String(state.timer % 60).padStart(2, '0');
  return `<div class="pomodoro"><div class="timer-ring"><div class="timer-copy"><strong id="timerText">${m}:${s}</strong><small id="timerMode">${state.timerMode}</small></div></div><div class="timer-actions"><button class="btn btn-primary" id="timerToggle">${state.timerRunning ? 'Duraklat' : 'Başlat'}</button><button class="btn btn-light" id="timerReset">Sıfırla</button></div></div>`;
}

const tasksPage = () => {
  const todayTasks = db.tasks.filter(t => t.day === 'today');
  const tomorrowTasks = db.tasks.filter(t => t.day !== 'today');
  const totalDone = db.tasks.filter(t => t.done).length;
  const pct = db.tasks.length ? Math.round((totalDone / db.tasks.length) * 100) : 0;

  return `
  ${intro('Görevlerim', 'Günlük ve haftalık görevlerini yönet (kalıcı kaydedilir).', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-3">
    <article class="card">
      <div class="card-head"><div><h3>Bugün</h3><p>${todayTasks.length} görev</p></div><span class="pill purple">%${pct}</span></div>
      <div class="task-list">
        ${todayTasks.map(t => `<label class="task"><input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}><span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span><span class="task-tag">${t.tag}</span></label>`).join('')}
      </div>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Planlanan</h3><p>${tomorrowTasks.length} görev</p></div></div>
      <div class="task-list">
        ${tomorrowTasks.length ? tomorrowTasks.map(t => `<label class="task"><input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}><span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span></label>`).join('') : '<p style="font-size:12px;color:var(--muted)">Ek görev bulunmuyor.</p>'}
      </div>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Genel İlerleme</h3><p>${totalDone} / ${db.tasks.length} görev tamamlandı</p></div></div>
      ${progressRow('Tamamlanma oranı', pct, `%${pct}`)}
      ${progressRow('Soru hedefi', 76, '380 / 500', 'green')}
      ${progressRow('Çalışma süresi', 63, '19s 40dk / 31s', 'orange')}
    </article>
  </section>`;
};

const examsPage = () => {
  const latest = db.exams[0] || { total: 0, tr: 0, mat: 0, score: 0, diff: '0' };
  return `
  ${intro('Deneme Sonuçları', 'Netlerini, puanını ve ders bazlı gelişimini incele.', '<button class="btn btn-primary" data-action="add-exam">+ Sonuç ekle</button>')}
  <section class="grid grid-4">
    ${stat('▥', 'purple', 'Son toplam net', String(latest.total).replace('.', ','), `${latest.diff} net değişim`)}
    ${stat('T', 'green', 'Türkçe neti', String(latest.tr).replace('.', ','), 'Son deneme')}
    ${stat('M', 'orange', 'Matematik neti', String(latest.mat).replace('.', ','), 'Son deneme')}
    ${stat('★', 'blue', 'Tahmini puan', `${latest.score}`, 'Güncel hesaplama')}
  </section>
  <article class="card" style="margin-top:18px">
    <div class="card-head"><div><h3>Deneme geçmişi</h3><p>Kayıtlı ${db.exams.length} deneme sonucu</p></div></div>
    <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam net</th><th>Puan</th><th>Değişim</th></tr></thead><tbody>
    ${db.exams.map(e => `<tr><td><strong>${e.name}</strong></td><td>${e.date}</td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td><td>${e.score}</td><td><span class="pill ${e.tone}">${e.diff}</span></td></tr>`).join('')}
    </tbody></table></div>
  </article>`;
};

const messagesPage = () => `
  ${intro('Mesajlar', 'Koç, öğretmen ve velilerle uygulama içinden iletişim kur.')}
  <article class="card message-layout">
    <div class="conversation-list">
      <div class="field" style="margin-bottom:10px"><input placeholder="Mesajlarda ara..."></div>
      ${[['AY','Ayşe Öğretmen','Kareköklü ifadeler sorunu cevapladım.'],['MK','Merve Koç','Haftalık programını güncelledim.'],['VE','Veli Grubu','Raporunuz hazırlandı.']].map((x, i) => `<div class="conversation ${i === 0 ? 'active' : ''}"><span class="mini-avatar">${x[0]}</span><span class="conversation-copy"><strong>${x[1]}</strong><span>${x[2]}</span></span></div>`).join('')}
    </div>
    <div class="chat-pane">
      <div class="chat-head"><span class="mini-avatar">AY</span><div><strong style="font-size:12px">Ayşe Öğretmen</strong><small style="display:block;color:var(--green);font-size:9px;margin-top:2px">Çevrimiçi</small></div></div>
      <div class="chat-messages" id="chatMessages">
        ${db.messages.map(m => `<div class="bubble ${m.sender === 'me' ? 'me' : ''}">${m.text}</div>`).join('')}
      </div>
      <div class="chat-compose"><input id="messageInput" placeholder="Bir mesaj yaz..."><button class="btn btn-primary" id="sendMessage">Gönder</button></div>
    </div>
  </article>`;

const coachNotesPage = () => `
  ${intro('Koç Notları', 'Öğrenci gelişimiyle ilgili notları veliyle paylaş.')}
  <section class="grid dashboard-layout">
    <article class="card"><div class="timeline">${db.coachNotes.map(n => `<div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>${n.date}</strong><p>${n.text}</p></div></div>`).join('')}</div></article>
    <article class="card">
      <div class="card-head"><div><h3>Yeni not ekle</h3><p>Veli ekranına anında yansır</p></div></div>
      <div class="field"><label>Öğrenci</label><select><option>Zeynep Altun</option></select></div>
      <div class="field" style="margin-top:12px"><label>Not</label><textarea id="newNoteInput" placeholder="Gelişim notu yazın..."></textarea></div>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" id="saveNoteBtn">Notu kaydet</button>
    </article>
  </section>`;

const schedulePage = () => `
  ${intro('Haftalık Program', 'Derslerini ve görevlerini haftalık olarak planla.', '<button class="btn btn-primary" data-action="new-task">+ Görev ekle</button>')}
  <article class="card" style="overflow:auto"><div class="schedule">
    <div class="schedule-cell head"></div>${['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'].map(x => `<div class="schedule-cell head"><strong>${x}</strong><small>3 görev</small></div>`).join('')}
    <div class="schedule-cell time">10:00</div><div class="schedule-cell event"><strong>Paragraf Testi</strong><small>Türkçe • 50 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event green"><strong>Üslü İfadeler</strong><small>Matematik • 60 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event orange"><strong>Fen Denemesi</strong><small>40 soru • 45 dk</small></div>
    <div class="schedule-cell time">12:00</div><div class="schedule-cell"></div><div class="schedule-cell event orange"><strong>DNA ve Genetik</strong><small>Fen • 50 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>Cümlede Anlam</strong><small>Türkçe • 40 dk</small></div><div class="schedule-cell"></div>
    <div class="schedule-cell time">15:00</div><div class="schedule-cell event green"><strong>Problem Çözümü</strong><small>Matematik • 60 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event"><strong>İngilizce Unit 2</strong><small>Kelime • 30 dk</small></div><div class="schedule-cell event orange"><strong>İnkılap Tarihi</strong><small>Konu tekrarı</small></div><div class="schedule-cell event green"><strong>Genel Tekrar</strong><small>60 dk</small></div>
  </div></article>`;

const pomodoroPage = () => `
  ${intro('Pomodoro Sayacı', '50 dakika odaklan, 10 dakika dinlen.')}
  <section class="grid grid-2">
    <article class="card" style="min-height:420px;display:grid;place-items:center">${pomodoroBlock()}</article>
    <article class="card"><div class="card-head"><div><h3>Bugünkü oturumlar</h3><p>Odak takibi</p></div><span class="pill green">3 sa 20 dk</span></div><div class="timeline"><div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>Türkçe • Paragraf</strong><p>10:00 – 10:50 • tamamlandı</p></div></div><div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>Matematik • Üslü ifadeler</strong><p>11:10 – 12:00 • tamamlandı</p></div></div></div></article>
  </section>`;

const topicsPage = () => `
  ${intro('Konu Takibi', 'Müfredattaki tamamlanan ve eksik konuları takip et.')}
  <section class="grid grid-4">${stat('T','purple','Türkçe','82%','18 / 22 konu')}${stat('M','green','Matematik','64%','16 / 25 konu')}${stat('F','orange','Fen Bilimleri','71%','15 / 21 konu')}${stat('İ','blue','İnkılap','58%','7 / 12 konu')}</section>`;

const reportsPage = () => `
  ${intro('Başarı Raporları', 'Haftalık ve aylık gelişim raporlarını görüntüle.')}
  <section class="grid grid-3">${[['Haftalık Gelişim Raporu','Son 7 Gün','Çalışma, görev ve net analizi','green'],['Aylık Performans Raporu','Aylık Özet','Ders bazlı detaylı gelişim','purple'],['Koç Değerlendirme Raporu','Güncel','Koç notları ve öneriler','orange']].map(x => `<article class="card"><div class="card-head"><div><h3>${x[0]}</h3><p>${x[1]}</p></div><span class="pill ${x[3]}">Hazır</span></div><p style="color:var(--muted);font-size:11px;line-height:1.6">${x[2]}</p></article>`).join('')}</section>`;

const badgesPage = () => `
  ${intro('Rozetler ve Başarılar', 'Düzenli çalışma ile rozetler kazan.')}
  <section class="grid grid-4">${[['🔥','5 Gün Seri','Aralıksız 5 gün çalıştın'],['🎯','Hedef Avcısı','Haftalık hedefini tamamladın'],['⚡','Hızlı Başlangıç','Güne erken başladın'],['📚','Soru Ustası','1.000 soru çözdün']].map(x => `<article class="card" style="text-align:center"><div style="font-size:42px;margin:12px 0 14px">${x[0]}</div><h3 style="margin:0 0 7px;font-size:14px">${x[1]}</h3><p style="margin:0;color:var(--muted);font-size:10px">${x[2]}</p></article>`).join('')}</section>`;

const questionsPage = () => `
  ${intro('Soru Havuzu', 'Fotoğraf veya PDF yükle, sorunu ilgili öğretmene yönlendir.')}
  <article class="card"><div class="upload-zone"><div class="upload-icon">⇧</div><strong>Soru görselini yükle</strong><p>JPG, PNG veya PDF</p><button class="btn btn-primary" onclick="showToast('Soru öğretmene yönlendirildi.')">Soru Gönder</button></div></article>`;

const notificationsPage = () => `
  ${intro('Bildirimler', 'Görev, mesaj, özel ders ve sistem bildirimleri.')}
  <article class="card"><div class="grid">${[['★','Özel ders modülü aktif','Eğitmen ilanlarına göz atabilir veya ilan verebilirsiniz.','Yeni','purple'],['✓','Veriler cihazda saklanıyor','Yaptığınız değişiklikler tarayıcı/uygulama kapanınca korunur.','Bilgi','green']].map(x => `<div class="question-card"><div class="question-thumb">${x[0]}</div><div class="question-copy"><strong>${x[1]}</strong><small>${x[2]}</small></div><span class="pill ${x[4]}">${x[3]}</span></div>`).join('')}</div></article>`;

const studentsPage = () => `
  ${intro('Öğrencilerim', 'Atanmış öğrencilerin gelişim ve görev durumları.')}
  <article class="card"><div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Çalışma</th><th>Son deneme</th><th>Durum</th></tr></thead><tbody><tr><td><strong>Zeynep Altun</strong></td><td>8. Sınıf</td><td>3s 20dk</td><td>42,5 net</td><td><span class="pill green">İyi</span></td></tr><tr><td><strong>Ege Kaya</strong></td><td>8. Sınıf</td><td>2s 05dk</td><td>38,0 net</td><td><span class="pill orange">Takip</span></td></tr></tbody></table></div></article>`;

const assignmentsPage = () => `
  ${intro('Ödev Yönetimi', 'Öğrenciye yeni görev ve ödev ata.')}
  <article class="card"><div class="form-grid"><div class="field"><label>Öğrenci</label><select><option>Zeynep Altun</option><option>Ege Kaya</option></select></div><div class="field"><label>Ders</label><select id="assignSubject"><option>Matematik</option><option>Türkçe</option><option>Fen</option></select></div><div class="field full"><label>Ödev Başlığı</label><input id="assignTitle" placeholder="Örn. Üslü ifadeler 30 soru"></div></div><button class="btn btn-primary" style="margin-top:14px" id="createAssignBtn">Öğrenci Görevlerine Ekle</button></article>`;

const programBuilderPage = () => schedulePage();
const examEntryPage = () => examsPage();
const usersPage = () => studentsPage();
const packagesPage = () => reportsPage();
const paymentsPage = () => reportsPage();
const logsPage = () => notificationsPage();
const genericSettings = () => notificationsPage();

const pageRegistry = {
  dashboard: { title: 'Genel Bakış', render: () => state.role === 'student' ? studentDashboard() : state.role === 'parent' ? parentDashboard() : state.role === 'admin' ? adminDashboard() : coachDashboard() },
  tutoring: { title: 'Özel Ders Platformu', render: tutoringPage },
  schedule: { title: 'Program', render: schedulePage },
  tasks: { title: 'Görevlerim', render: tasksPage },
  pomodoro: { title: 'Pomodoro', render: pomodoroPage },
  topics: { title: 'Konu Takibi', render: topicsPage },
  exams: { title: 'Deneme Sonuçları', render: examsPage },
  reports: { title: 'Raporlar', render: reportsPage },
  badges: { title: 'Rozetler', render: badgesPage },
  questions: { title: 'Soru Havuzu', render: questionsPage },
  messages: { title: 'Mesajlar', render: messagesPage },
  notifications: { title: 'Bildirimler', render: notificationsPage },
  'student-progress': { title: 'Öğrenci Gelişimi', render: parentDashboard },
  'coach-notes': { title: 'Koç Notları', render: coachNotesPage },
  students: { title: 'Öğrenciler', render: studentsPage },
  assignments: { title: 'Ödev Yönetimi', render: assignmentsPage },
  'program-builder': { title: 'Program Hazırla', render: programBuilderPage },
  'exam-entry': { title: 'Deneme Girişi', render: examEntryPage },
  users: { title: 'Kullanıcılar', render: usersPage },
  packages: { title: 'Paketler', render: packagesPage },
  payments: { title: 'Ödemeler', render: paymentsPage },
  statistics: { title: 'İstatistikler', render: adminDashboard },
  logs: { title: 'Log Kayıtları', render: logsPage },
  settings: { title: 'Sistem Ayarları', render: genericSettings }
};

function bindPageEvents() {
  document.querySelectorAll('[data-page-go]').forEach(btn => btn.addEventListener('click', () => {
    state.page = btn.dataset.pageGo;
    renderApp();
  }));

  // Görev tamamlama (Kalıcı)
  document.querySelectorAll('[data-toggle-task]').forEach(cb => cb.addEventListener('change', () => {
    const id = Number(cb.dataset.toggleTask);
    const task = db.tasks.find(t => t.id === id);
    if (task) {
      task.done = cb.checked;
      DB.save(db);
      showToast(task.done ? 'Görev tamamlandı olarak kaydedildi.' : 'Görev geri alındı.');
      renderApp();
    }
  }));

  // Özel ders arama & filtre
  const searchInp = document.getElementById('tutorSearchInput');
  if (searchInp) searchInp.addEventListener('input', e => { state.tutorSearch = e.target.value; renderApp(); });
  const filterSel = document.getElementById('tutorFilterSelect');
  if (filterSel) filterSel.addEventListener('change', e => { state.tutorFilter = e.target.value; renderApp(); });

  // Özel ders başvurusu
  document.querySelectorAll('[data-apply-tutoring]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.applyTutoring);
    const listing = db.tutoringListings.find(x => x.id === id);
    if (listing && !listing.applied) {
      listing.applied = true;
      DB.save(db);
      showToast(`${listing.teacher} için özel ders talebiniz iletildi!`);
      renderApp();
    }
  }));

  // Özel ders ilanı silme
  document.querySelectorAll('[data-delete-tutoring]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.deleteTutoring);
    db.tutoringListings = db.tutoringListings.filter(x => x.id !== id);
    DB.save(db);
    showToast('İlan yayından kaldırıldı.');
    renderApp();
  }));

  // Yeni görev / Deneme / Özel Ders İlanı Modalları
  document.querySelectorAll('[data-action]').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.action;
    if (act === 'new-task') {
      openModal('Yeni Görev Ekle', 'Öğrenci çalışma planına kalıcı görev ekleyin', `
        <div class="form-grid">
          <div class="field full"><label>Görev Başlığı *</label><input id="mTaskTitle" placeholder="Örn. Kareköklü İfadeler 30 Soru"></div>
          <div class="field"><label>Ders</label><select id="mTaskTag"><option>Matematik</option><option>Türkçe</option><option>Fen</option><option>İngilizce</option></select></div>
          <div class="field"><label>Süre / Detay</label><input id="mTaskDetail" placeholder="Örn. 45 dakika"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTask">Görevi Kaydet</button>
      `);
      document.getElementById('mSaveTask').onclick = () => {
        const title = document.getElementById('mTaskTitle').value.trim();
        if (!title) return showToast('Lütfen görev başlığı girin.');
        db.tasks.unshift({
          id: Date.now(),
          title,
          tag: document.getElementById('mTaskTag').value,
          detail: document.getElementById('mTaskDetail').value.trim() || 'Planlanan çalışma',
          done: false,
          day: 'today'
        });
        DB.save(db);
        closeModal();
        showToast('Yeni görev eklendi ve kaydedildi.');
        renderApp();
      };
    } else if (act === 'add-exam') {
      openModal('Deneme Sonucu Ekle', 'Netleriniz otomatik toplanıp kaydedilir', `
        <div class="form-grid">
          <div class="field full"><label>Deneme Adı *</label><input id="mExamName" placeholder="Örn. LGS Genel Deneme 9"></div>
          <div class="field"><label>Türkçe Neti</label><input type="number" step="0.25" id="mExamTr" value="18"></div>
          <div class="field"><label>Matematik Neti</label><input type="number" step="0.25" id="mExamMat" value="12"></div>
          <div class="field"><label>Fen Neti</label><input type="number" step="0.25" id="mExamFen" value="15"></div>
          <div class="field"><label>Tahmini Puan</label><input type="number" id="mExamScore" value="410"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveExam">Sonucu Kaydet</button>
      `);
      document.getElementById('mSaveExam').onclick = () => {
        const name = document.getElementById('mExamName').value.trim();
        if (!name) return showToast('Deneme adı zorunludur.');
        const tr = parseFloat(document.getElementById('mExamTr').value) || 0;
        const mat = parseFloat(document.getElementById('mExamMat').value) || 0;
        const fen = parseFloat(document.getElementById('mExamFen').value) || 0;
        const total = +(tr + mat + fen).toFixed(2);
        db.exams.unshift({
          id: Date.now(),
          name,
          date: 'Bugün',
          tr, mat, fen, total,
          score: parseInt(document.getElementById('mExamScore').value) || 350,
          diff: '+2,50',
          tone: 'green'
        });
        DB.save(db);
        closeModal();
        showToast('Deneme sonucu kaydedildi.');
        renderApp();
      };
    } else if (act === 'new-tutoring') {
      openModal('Özel Ders İlanı Yayınla', 'Öğrenci ve velilerin görebileceği yeni bir ilan oluşturun', `
        <div class="form-grid">
          <div class="field"><label>Eğitmen Adı *</label><input id="mTutTeacher" value="Zeynep Altun"></div>
          <div class="field"><label>Branş / Ders *</label><input id="mTutSubject" placeholder="Örn. İlkokul & Ortaokul Matematik"></div>
          <div class="field"><label>Seviye</label><input id="mTutLevel" placeholder="Örn. 5-8. Sınıf / LGS"></div>
          <div class="field"><label>Saatlik Ücret *</label><input id="mTutPrice" placeholder="Örn. ₺600 / saat"></div>
          <div class="field full"><label>Ders Şekli / Konum</label><input id="mTutMode" placeholder="Örn. Online veya İstanbul Yüz Yüze"></div>
          <div class="field full"><label>İlan Açıklaması *</label><textarea id="mTutBio" placeholder="Ders işleyişiniz ve deneyiminizden bahsedin..."></textarea></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTut">İlanı Yayınla</button>
      `);
      document.getElementById('mSaveTut').onclick = () => {
        const teacher = document.getElementById('mTutTeacher').value.trim();
        const subject = document.getElementById('mTutSubject').value.trim();
        const price = document.getElementById('mTutPrice').value.trim();
        const bio = document.getElementById('mTutBio').value.trim();
        if (!teacher || !subject || !price || !bio) return showToast('Lütfen zorunlu alanları doldurun.');
        db.tutoringListings.unshift({
          id: Date.now(),
          teacher,
          role: roleLabels[state.role],
          subject,
          level: document.getElementById('mTutLevel').value.trim() || 'Tüm Seviyeler',
          mode: document.getElementById('mTutMode').value.trim() || 'Online',
          price,
          bio,
          applied: false
        });
        DB.save(db);
        closeModal();
        state.page = 'tutoring';
        showToast('Özel ders ilanınız yayınlandı!');
        renderApp();
      };
    }
  }));

  // Koç / Öğretmen ödev atama
  const createAssignBtn = document.getElementById('createAssignBtn');
  if (createAssignBtn) createAssignBtn.addEventListener('click', () => {
    const title = document.getElementById('assignTitle').value.trim();
    if (!title) return showToast('Ödev başlığı boş olamaz.');
    db.tasks.unshift({
      id: Date.now(),
      title,
      tag: document.getElementById('assignSubject').value,
      detail: 'Koç tarafından atandı',
      done: false,
      day: 'today'
    });
    DB.save(db);
    showToast('Ödev öğrenci paneline eklendi!');
    document.getElementById('assignTitle').value = '';
  });

  // Koç notu kaydetme
  const saveNoteBtn = document.getElementById('saveNoteBtn');
  if (saveNoteBtn) saveNoteBtn.addEventListener('click', () => {
    const text = document.getElementById('newNoteInput').value.trim();
    if (!text) return showToast('Lütfen bir not yazın.');
    db.coachNotes.unshift({ id: Date.now(), date: 'Bugün', text });
    DB.save(db);
    showToast('Koç notu veli paneline eklendi.');
    renderApp();
  });

  // Mesaj gönderme (Kalıcı)
  const send = document.getElementById('sendMessage');
  if (send) send.addEventListener('click', () => {
    const inp = document.getElementById('messageInput');
    if (inp.value.trim()) {
      db.messages.push({ id: Date.now(), sender: 'me', text: inp.value.trim() });
      DB.save(db);
      renderApp();
    }
  });

  bindTimer();
}

function bindTimer() {
  const toggle = document.getElementById('timerToggle');
  const reset = document.getElementById('timerReset');
  if (toggle) toggle.addEventListener('click', () => {
    if (state.timerRunning) { clearInterval(state.timerId); state.timerRunning = false; renderApp(); return; }
    state.timerRunning = true; toggle.textContent = 'Duraklat';
    state.timerId = setInterval(() => {
      state.timer--;
      if (state.timer <= 0) {
        clearInterval(state.timerId); state.timerRunning = false;
        if (state.timerMode === 'Çalışma zamanı') { state.timer = 10 * 60; state.timerMode = 'Mola zamanı'; showToast('Çalışma tamamlandı. 10 dakika mola!'); }
        else { state.timer = 50 * 60; state.timerMode = 'Çalışma zamanı'; showToast('Mola bitti. Yeni oturum hazır!'); }
      }
      updateTimerText();
    }, 1000);
  });
  if (reset) reset.addEventListener('click', () => { clearInterval(state.timerId); state.timerRunning = false; state.timer = 50 * 60; state.timerMode = 'Çalışma zamanı'; renderApp(); });
}

function updateTimerText() {
  const el = document.getElementById('timerText');
  const mode = document.getElementById('timerMode');
  if (el) el.textContent = `${String(Math.floor(state.timer / 60)).padStart(2, '0')}:${String(state.timer % 60).padStart(2, '0')}`;
  if (mode) mode.textContent = state.timerMode;
}

function openSidebar() { sidebar.classList.add('open'); sidebarOverlay.classList.add('show'); }
function closeSidebar() { sidebar.classList.remove('open'); sidebarOverlay.classList.remove('show'); }

document.getElementById('openDemo').addEventListener('click', openDemo);
document.getElementById('openDemoTop').addEventListener('click', openDemo);
document.getElementById('exitDemo').addEventListener('click', exitDemo);
document.getElementById('menuBtn').addEventListener('click', openSidebar);
document.getElementById('closeSidebar').addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);
document.getElementById('closeModal').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });
document.getElementById('resetDbBtn').addEventListener('click', () => {
  db = DB.reset();
  showToast('Tüm demo verileri başlangıç durumuna döndürüldü.');
  renderApp();
});
roleSelect.addEventListener('change', () => {
  state.role = roleSelect.value;
  state.page = 'dashboard';
  window.localStorage.setItem('educoachRole', state.role);
  renderApp();
  showToast(`${roleLabels[state.role]} açıldı.`);
});
document.getElementById('notificationBtn').addEventListener('click', () => { state.page = 'notifications'; renderApp(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSidebar(); closeModal(); } });