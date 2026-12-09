const landing = document.getElementById('landing');
const authSection = document.getElementById('authSection');
const app = document.getElementById('app');
const content = document.getElementById('content');
const pageTitle = document.getElementById('pageTitle');
const sidebarNav = document.getElementById('sidebarNav');
const profileRole = document.getElementById('profileRole');
const userDisplayName = document.getElementById('userDisplayName');
const userAvatar = document.getElementById('userAvatar');
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
const toast = document.getElementById('toast');
const modalBackdrop = document.getElementById('modalBackdrop');
const modalTitle = document.getElementById('modalTitle');
const modalSubtitle = document.getElementById('modalSubtitle');
const modalBody = document.getElementById('modalBody');

let db = DB.load();
let isRegisterMode = false;

let state = {
  role: 'student',
  userName: 'Kullanıcı',
  page: 'dashboard',
  tutorFilter: 'Tümü',
  tutorSearch: '',
  activeChatUserId: null,
  activeChatUserName: null,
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
    ['tutoring','★','Özel Ders Bul','Canlı'], ['topics','◫','Konu Takibi'], ['exams','▥','Deneme Sonuçları'], ['reports','⌁','Raporlar'], ['badges','✦','Rozetler'],
    ['İletişim'],
    ['questions','?','Soru Havuzu'], ['messages','✉','Mesajlar'], ['notifications','●','Bildirimler']
  ],
  parent: [
    ['Ana Menü'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders İlanları','Canlı'], ['student-progress','↗','Öğrenci Gelişimi'], ['schedule','▦','Günlük Program'], ['exams','▥','Deneme Sonuçları'],
    ['İletişim'],
    ['coach-notes','✎','Koç Notları'], ['reports','⌁','Haftalık Raporlar'], ['messages','✉','Mesajlar'], ['notifications','●','Bildirimler']
  ],
  coach: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders & Talepler','Canlı'], ['students','♙','Öğrencilerim'], ['assignments','✓','Ödev Yönetimi'], ['program-builder','▦','Program Hazırla'], ['exam-entry','▥','Deneme Girişi'],
    ['Raporlama'],
    ['reports','⌁','Gelişim Raporları'], ['coach-notes','✎','Koç Notları'], ['questions','?','Soru Havuzu'], ['messages','✉','Mesajlar']
  ],
  teacher: [
    ['Yönetim'],
    ['dashboard','⌂','Genel Bakış'], ['tutoring','★','Özel Ders & Talepler','Canlı'], ['students','♙','Öğrenciler'], ['assignments','✓','Ödevler'], ['questions','?','Soru Havuzu'], ['exam-entry','▥','Deneme Sonucu'],
    ['İletişim'],
    ['reports','⌁','Raporlar'], ['messages','✉','Mesajlar']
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
  showToast.t = setTimeout(() => toast.classList.remove('show'), 2800);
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

function showAuthScreen() {
  landing.classList.add('hidden');
  app.classList.add('hidden');
  authSection.classList.remove('hidden');
  authSection.style.display = 'flex';
}

function showLandingScreen() {
  authSection.classList.add('hidden');
  authSection.style.display = 'none';
  app.classList.add('hidden');
  landing.classList.remove('hidden');
}

async function enterAppWithUser(user) {
  DB.currentUser = user;

  const { data: profile } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  if (profile) {
    DB.currentProfile = profile;
    state.role = profile.role || 'student';
    state.userName = profile.full_name || user.email.split('@')[0];
  } else {
    state.role = user.user_metadata?.role || 'student';
    state.userName = user.user_metadata?.full_name || user.email.split('@')[0];
  }

  db = await DB.fetchCloudData();

  landing.classList.add('hidden');
  authSection.classList.add('hidden');
  authSection.style.display = 'none';
  app.classList.remove('hidden');

  userDisplayName.textContent = state.userName;
  userAvatar.textContent = state.userName.slice(0, 2).toUpperCase();

  renderApp();
  window.scrollTo(0, 0);
}

(async function initSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session?.user) {
    await enterAppWithUser(session.user);
  }
})();

// --- AUTH FORM ---
const toggleAuthModeBtn = document.getElementById('toggleAuthMode');
const registerFields = document.getElementById('registerFields');
const authTitle = document.getElementById('authTitle');
const authSubtitle = document.getElementById('authSubtitle');
const authSubmitBtn = document.getElementById('authSubmitBtn');
const authSwitchText = document.getElementById('authSwitchText');

toggleAuthModeBtn.addEventListener('click', () => {
  isRegisterMode = !isRegisterMode;
  if (isRegisterMode) {
    registerFields.classList.remove('hidden');
    registerFields.style.display = 'grid';
    authTitle.textContent = 'Yeni Hesap Oluştur';
    authSubtitle.textContent = 'Rolünü seç ve EduCoach ekosistemine katıl';
    authSubmitBtn.textContent = 'Kayıt Ol';
    authSwitchText.textContent = 'Zaten hesabın var mı?';
    toggleAuthModeBtn.textContent = 'Giriş Yap';
  } else {
    registerFields.classList.add('hidden');
    registerFields.style.display = 'none';
    authTitle.textContent = "EduCoach'a Giriş Yap";
    authSubtitle.textContent = 'Hesabınla devam et veya yeni hesap oluştur';
    authSubmitBtn.textContent = 'Giriş Yap';
    authSwitchText.textContent = 'Hesabın yok mu?';
    toggleAuthModeBtn.textContent = 'Kayıt Ol';
  }
});

document.getElementById('authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  authSubmitBtn.disabled = true;
  authSubmitBtn.textContent = 'Lütfen bekleyin...';

  try {
    if (isRegisterMode) {
      const fullName = document.getElementById('authName').value.trim();
      const role = document.getElementById('authRole').value;
      if (!fullName) {
        showToast('Lütfen Ad Soyad girin.');
        return;
      }

      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName, role } }
      });

      if (error) throw error;

      if (data.user) {
        await supabaseClient.from('profiles').upsert({
          id: data.user.id,
          full_name: fullName,
          role: role
        });
        showToast('Kayıt başarılı! Hoş geldin ' + fullName);
        await enterAppWithUser(data.user);
      }
    } else {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      showToast('Giriş başarılı!');
      await enterAppWithUser(data.user);
    }
  } catch (err) {
    showToast('Hata: ' + (err.message || 'İşlem başarısız.'));
  } finally {
    authSubmitBtn.disabled = false;
    authSubmitBtn.textContent = isRegisterMode ? 'Kayıt Ol' : 'Giriş Yap';
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await supabaseClient.auth.signOut();
  DB.currentUser = null;
  DB.currentProfile = null;
  clearInterval(state.timerId);
  state.timerRunning = false;
  showToast('Güvenli çıkış yapıldı.');
  showLandingScreen();
});

function renderNav() {
  const items = menuConfig[state.role];
  sidebarNav.innerHTML = items.map(item => {
    if (item.length === 1) return `<div class="nav-label">${item[0]}</div>`;
    const [id, icon, label, badge] = item;
    const dynamicBadge = (id === 'tutoring' && db.tutoringRequests.length > 0 && (state.role === 'teacher' || state.role === 'coach'))
      ? `${db.tutoringRequests.length} Talep`
      : badge;
    return `<button class="nav-item ${state.page === id ? 'active' : ''}" data-page="${id}"><span class="nav-icon">${icon}</span><span>${label}</span>${dynamicBadge ? `<span class="nav-badge">${dynamicBadge}</span>` : ''}</button>`;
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
  const todayTasks = db.tasks;
  const doneCount = todayTasks.filter(t => t.done).length;
  const lastExam = db.exams[0] || { total: 0, diff: '0' };
  const firstName = state.userName.split(' ')[0];
  return `
  ${intro(`Merhaba ${firstName} 👋`, 'Bugünkü hedeflerine kaldığın yerden devam et.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders Bul</button><button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Bugünkü çalışma', '3 sa 20 dk', '↑ Hedefin %74’ü')}
    ${stat('✓', 'green', 'Tamamlanan görev', `${doneCount} / ${todayTasks.length}`, `${Math.max(0, todayTasks.length - doneCount)} görev kaldı`)}
    ${stat('▥', 'orange', 'Son deneme', `${String(lastExam.total).replace('.', ',')} net`, `↑ ${lastExam.diff} net değişim`)}
    ${stat('★', 'blue', 'Canlı özel ders ilanı', `${db.tutoringListings.length} aktif`, 'Eğitmenlerle eşleş')}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card hero-card">
        <div class="card-head"><div><h3>Bugünün çalışma planı</h3><p>Bulut senkronizasyonu aktif • ${todayTasks.length} görev</p></div><span class="pill" style="background:rgba(255,255,255,.16);color:#fff">%${todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0} tamamlandı</span></div>
        <h2 style="margin:4px 0 8px;font-size:25px">Hedeflerine adım adım ilerle.</h2>
        <p style="max-width:570px;line-height:1.6;font-size:12px">Görevlerini işaretlediğinde verilerin Supabase hesabına otomatik kaydedilir.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn" data-page-go="schedule">Programı aç →</button>
          <button class="btn" style="background:rgba(255,255,255,.18);color:#fff" data-page-go="tutoring">Özel Ders İlanları</button>
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Görevlerim</h3><p>Bulut veritabanıyla senkronize</p></div><button class="link-btn" data-page-go="tasks">Tümünü gör</button></div>
        <div class="task-list">
          ${todayTasks.length ? todayTasks.map(t => `
            <label class="task">
              <input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}>
              <span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span>
              <span class="task-tag">${t.tag}</span>
            </label>`).join('') : `<div class="empty-state"><p>Henüz görev eklenmedi. Yukarıdan ilk görevini ekleyebilirsin.</p></div>`}
        </div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Pomodoro</h3><p>50 dakika çalışma • 10 dakika mola</p></div></div>
        ${pomodoroBlock()}
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Ders ilerlemesi</h3><p>Müfredat takibi</p></div><button class="link-btn" data-page-go="topics">Detay</button></div>
        ${progressRow('Türkçe', 82, '18 / 22 konu')}
        ${progressRow('Matematik', 64, '16 / 25 konu', 'green')}
        ${progressRow('Fen Bilimleri', 71, '15 / 21 konu', 'orange')}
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

  const incomingRequestsHtml = (canPost && db.tutoringRequests.length > 0) ? `
    <article class="card" style="margin-bottom:18px;border:1px solid #d4d4ff;">
      <div class="card-head">
        <div><h3>Gelen Özel Ders Talepleri (${db.tutoringRequests.length})</h3><p>Öğrenci ve velilerden gelen canlı başvurular</p></div>
        <span class="pill purple">Canlı</span>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci / Veli</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>
      ${db.tutoringRequests.map(req => `
        <tr>
          <td><strong>${req.student_name}</strong></td>
          <td><span class="pill ${req.status === 'Onaylandı' ? 'green' : 'orange'}">${req.status}</span></td>
          <td style="display:flex;gap:8px;flex-wrap:wrap;">
            ${req.status !== 'Onaylandı' ? `<button class="btn btn-primary" style="padding:6px 12px;font-size:12px" data-approve-req="${req.id}">✓ Onayla</button>` : ''}
            <button class="btn btn-light" style="padding:6px 12px;font-size:12px" data-chat-with="${req.student_id}" data-chat-name="${req.student_name}">✉ Mesaj At</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>
    </article>` : '';

  return `
  ${intro(
    canPost ? 'Özel Ders & Talep Yönetimi' : 'Canlı Özel Ders İlanları',
    canPost ? 'Yeni özel ders ilanı yayınla ve gelen öğrenci taleplerini yönet.' : 'Eğitmenlerin yayınladığı canlı özel ders ilanlarını incele, tek tıkla başvur veya mesaj at.',
    canPost ? '<button class="btn btn-primary" data-action="new-tutoring">+ Yeni Özel Ders İlanı Ver</button>' : ''
  )}
  ${incomingRequestsHtml}
  <div class="filter-bar">
    <input id="tutorSearchInput" placeholder="Branş veya eğitmen ara..." value="${state.tutorSearch}" style="flex:1;min-width:200px">
    <select id="tutorFilterSelect">
      ${['Tümü', 'Matematik', 'Fen', 'Koçluk', 'Türkçe', 'İngilizce', 'İlkokul'].map(c => `<option value="${c}" ${state.tutorFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
    </select>
  </div>
  ${filtered.length ? `
    <section class="grid grid-3">
      ${filtered.map(item => {
        const isMyListing = item.teacherId === DB.currentUser?.id;
        return `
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
            ${isMyListing
              ? `<button class="btn btn-light" style="width:100%" data-delete-tutoring="${item.id}">İlanı Yayından Kaldır</button>`
              : `<button class="btn ${item.applied ? 'btn-light' : 'btn-primary'}" style="flex:1" data-apply-tutoring="${item.id}" ${item.applied ? 'disabled' : ''}>${item.applied ? '✓ Talep Gönderildi' : 'Özel Ders Talebi Gönder'}</button>
                 <button class="btn btn-light" data-chat-with="${item.teacherId}" data-chat-name="${item.teacher}" title="Eğitmene Mesaj At">✉</button>`
            }
          </div>
        </article>`;
      }).join('')}
    </section>
  ` : `
    <article class="card empty-state">
      <div class="empty-icon">★</div>
      <h3>Henüz ilan bulunmuyor</h3>
      <p>${canPost ? 'Yukarıdaki butona tıklayarak ilk canlı özel ders ilanını yayınlayabilirsin.' : 'Eğitmenler ilan eklediğinde burada canlı olarak listelenecektir.'}</p>
    </article>
  `}`;
};

const parentDashboard = () => `
  ${intro('Veli Takip Özeti', 'Öğrencinin bugünkü çalışma ve gelişim bilgileri.', '<button class="btn btn-primary" data-page-go="tutoring">★ Özel Ders İlanlarını İncele</button>')}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Bugünkü çalışma', '3 sa 20 dk', 'Günlük hedef: 4 sa 30 dk')}
    ${stat('✓', 'green', 'Tamamlanan görev', `${db.tasks.filter(t => t.done).length} / ${db.tasks.length}`, 'Canlı görev takibi')}
    ${stat('▥', 'orange', 'Son deneme', `${String(db.exams[0]?.total || 42.5).replace('.', ',')} net`, 'Güncel deneme sonucu')}
    ${stat('★', 'blue', 'Aktif ilan', `${db.tutoringListings.length} eğitmen`, 'Özel ders müsait')}
  </section>`;

const coachDashboard = () => `
  ${intro(`Hoş geldin ${state.userName} 👋`, 'Öğrencilerinin durumunu, gelen özel ders taleplerini ve ilanlarını yönet.', '<button class="btn btn-light" data-action="new-tutoring">★ Özel Ders İlanı Ver</button><button class="btn btn-primary" data-page-go="tutoring">Talepleri Gör (' + db.tutoringRequests.length + ')</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Gelen talepler', `${db.tutoringRequests.length}`, 'Canlı başvurular')}
    ${stat('★', 'green', 'Canlı özel ders ilanı', `${db.tutoringListings.length}`, 'Öğrenci başvurularına açık')}
    ${stat('✉','orange','Mesajlar',`${db.messages.length}`,'Canlı sohbet')}
    ${stat('✎','blue','Koç notları',`${db.coachNotes.length} not`,'Veli ile paylaşıldı')}
  </section>`;

const adminDashboard = () => `
  ${intro('Yönetim Paneli', 'Platformun genel kullanım ve canlı veritabanı durumunu izle.', '<button class="btn btn-primary" data-page-go="tutoring">★ İlanları Yönet</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Sistem Durumu', 'Aktif', 'Supabase Bağlı')}
    ${stat('★', 'blue', 'Canlı İlanlar', `${db.tutoringListings.length}`, 'Yayında')}
    ${stat('✓', 'green', 'Kayıtlı Görevler', `${db.tasks.length}`, 'Bulutta')}
    ${stat('✉', 'orange', 'Canlı Mesajlar', `${db.messages.length}`, 'Veritabanında')}
  </section>`;

function pomodoroBlock() {
  const m = String(Math.floor(state.timer / 60)).padStart(2, '0');
  const s = String(state.timer % 60).padStart(2, '0');
  return `<div class="pomodoro"><div class="timer-ring"><div class="timer-copy"><strong id="timerText">${m}:${s}</strong><small id="timerMode">${state.timerMode}</small></div></div><div class="timer-actions"><button class="btn btn-primary" id="timerToggle">${state.timerRunning ? 'Duraklat' : 'Başlat'}</button><button class="btn btn-light" id="timerReset">Sıfırla</button></div></div>`;
}

const tasksPage = () => {
  const totalDone = db.tasks.filter(t => t.done).length;
  const pct = db.tasks.length ? Math.round((totalDone / db.tasks.length) * 100) : 0;

  return `
  ${intro('Görevlerim', 'Görevlerin Supabase hesabına canlı olarak kaydedilir.', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-2">
    <article class="card">
      <div class="card-head"><div><h3>Tüm Görevler</h3><p>${db.tasks.length} görev</p></div><span class="pill purple">%${pct}</span></div>
      <div class="task-list">
        ${db.tasks.length ? db.tasks.map(t => `<label class="task"><input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}><span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span><span class="task-tag">${t.tag}</span></label>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz görev eklenmedi.</p>'}
      </div>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Genel İlerleme</h3><p>${totalDone} / ${db.tasks.length} görev tamamlandı</p></div></div>
      ${progressRow('Tamamlanma oranı', pct, `%${pct}`)}
      ${progressRow('Haftalık hedef', 76, 'Devam ediyor', 'green')}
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

const messagesPage = () => {
  const myId = DB.currentUser?.id;
  // Konuşulan kişileri çıkar
  const partnersMap = new Map();
  if (state.activeChatUserId && state.activeChatUserId !== myId) {
    partnersMap.set(state.activeChatUserId, state.activeChatUserName || 'Kullanıcı');
  }
  db.messages.forEach(m => {
    const otherId = m.sender_id === myId ? m.receiver_id : m.sender_id;
    const otherName = m.sender_id === myId ? (partnersMap.get(otherId) || 'Eğitmen / Öğrenci') : m.sender_name;
    if (otherId && otherId !== myId) {
      partnersMap.set(otherId, otherName);
    }
  });

  const partners = Array.from(partnersMap.entries());
  if (!state.activeChatUserId && partners.length > 0) {
    state.activeChatUserId = partners[0][0];
    state.activeChatUserName = partners[0][1];
  }

  const activeMsgs = db.messages.filter(m =>
    (m.sender_id === myId && m.receiver_id === state.activeChatUserId) ||
    (m.sender_id === state.activeChatUserId && m.receiver_id === myId)
  );

  return `
  ${intro('Canlı Mesajlar', 'Eğitmen, koç ve öğrencilerle doğrudan uygulama içinden mesajlaş.', '<button class="btn btn-light" id="refreshChatBtn">↻ Mesajları Yenile</button>')}
  <article class="card message-layout">
    <div class="conversation-list">
      ${partners.length ? partners.map(([pid, pname]) => `
        <div class="conversation ${state.activeChatUserId === pid ? 'active' : ''}" data-select-chat="${pid}" data-select-chat-name="${pname}" style="cursor:pointer">
          <span class="mini-avatar">${pname.slice(0,2).toUpperCase()}</span>
          <span class="conversation-copy"><strong>${pname}</strong><span>Canlı sohbet</span></span>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted);padding:10px;">Henüz sohbet yok. Özel Ders İlanları sayfasından bir eğitmene ✉ ikonuyla mesaj başlatabilirsiniz.</p>'}
    </div>
    <div class="chat-pane">
      <div class="chat-head">
        <span class="mini-avatar">${(state.activeChatUserName || 'EC').slice(0,2).toUpperCase()}</span>
        <div>
          <strong style="font-size:12px">${state.activeChatUserName || 'Sohbet Seçin'}</strong>
          <small style="display:block;color:var(--green);font-size:9px;margin-top:2px">Supabase Canlı</small>
        </div>
      </div>
      <div class="chat-messages" id="chatMessages">
        ${state.activeChatUserId
          ? (activeMsgs.length ? activeMsgs.map(m => `<div class="bubble ${m.sender_id === myId ? 'me' : ''}">${m.content}</div>`).join('') : '<p style="font-size:12px;color:var(--muted);text-align:center;margin-top:20px;">İlk mesajı göndererek sohbeti başlatın.</p>')
          : '<p style="font-size:12px;color:var(--muted);text-align:center;margin-top:20px;">Soldan bir kişi seçin veya Özel Ders İlanlarından bir eğitmene mesaj atın.</p>'}
      </div>
      <div class="chat-compose">
        <input id="messageInput" placeholder="Bir mesaj yaz..." ${!state.activeChatUserId ? 'disabled' : ''}>
        <button class="btn btn-primary" id="sendMessage" ${!state.activeChatUserId ? 'disabled' : ''}>Gönder</button>
      </div>
    </div>
  </article>`;
};

const coachNotesPage = () => `
  ${intro('Koç Notları', 'Öğrenci gelişimiyle ilgili notları veliyle paylaş.')}
  <section class="grid dashboard-layout">
    <article class="card"><div class="timeline">${db.coachNotes.map(n => `<div class="timeline-item"><span class="timeline-dot"></span><div class="timeline-copy"><strong>${n.date}</strong><p>${n.text}</p></div></div>`).join('')}</div></article>
    <article class="card">
      <div class="card-head"><div><h3>Yeni not ekle</h3></div></div>
      <div class="field" style="margin-top:12px"><label>Not</label><textarea id="newNoteInput" placeholder="Gelişim notu yazın..."></textarea></div>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" id="saveNoteBtn">Notu kaydet</button>
    </article>
  </section>`;

const schedulePage = () => `
  ${intro('Haftalık Program', 'Derslerini ve görevlerini haftalık olarak planla.', '<button class="btn btn-primary" data-action="new-task">+ Görev ekle</button>')}
  <article class="card" style="overflow:auto"><div class="schedule">
    <div class="schedule-cell head"></div>${['Pazartesi','Salı','Çarşamba','Perşembe','Cuma'].map(x => `<div class="schedule-cell head"><strong>${x}</strong></div>`).join('')}
    <div class="schedule-cell time">10:00</div><div class="schedule-cell event"><strong>Paragraf Testi</strong><small>Türkçe • 50 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event green"><strong>Üslü İfadeler</strong><small>Matematik • 60 dk</small></div><div class="schedule-cell"></div><div class="schedule-cell event orange"><strong>Fen Denemesi</strong><small>40 soru • 45 dk</small></div>
  </div></article>`;

const pomodoroPage = () => `
  ${intro('Pomodoro Sayacı', '50 dakika odaklan, 10 dakika dinlen.')}
  <section class="grid grid-2">
    <article class="card" style="min-height:420px;display:grid;place-items:center">${pomodoroBlock()}</article>
    <article class="card"><div class="card-head"><div><h3>Odak Oturumu</h3><p>Verimli çalışma tekniği</p></div></div><p style="font-size:12px;color:var(--muted);line-height:1.6">50 dakikalık odaklanma blokları dikkati dağıtmadan derin öğrenme sağlar.</p></article>
  </section>`;

const topicsPage = () => `
  ${intro('Konu Takibi', 'Müfredattaki tamamlanan ve eksik konuları takip et.')}
  <section class="grid grid-4">${stat('T','purple','Türkçe','82%','18 / 22 konu')}${stat('M','green','Matematik','64%','16 / 25 konu')}${stat('F','orange','Fen Bilimleri','71%','15 / 21 konu')}${stat('İ','blue','İnkılap','58%','7 / 12 konu')}</section>`;

const reportsPage = () => `
  ${intro('Başarı Raporları', 'Haftalık ve aylık gelişim raporlarını görüntüle.')}
  <section class="grid grid-3">${[['Haftalık Gelişim Raporu','Son 7 Gün','Çalışma, görev ve net analizi','green'],['Aylık Performans Raporu','Aylık Özet','Ders bazlı detaylı gelişim','purple']].map(x => `<article class="card"><div class="card-head"><div><h3>${x[0]}</h3><p>${x[1]}</p></div><span class="pill ${x[3]}">Hazır</span></div><p style="color:var(--muted);font-size:11px;line-height:1.6">${x[2]}</p></article>`).join('')}</section>`;

const badgesPage = () => `
  ${intro('Rozetler ve Başarılar', 'Düzenli çalışma ile rozetler kazan.')}
  <section class="grid grid-4">${[['🔥','5 Gün Seri','Aralıksız 5 gün çalıştın'],['🎯','Hedef Avcısı','Haftalık hedefini tamamladın'],['⚡','Hızlı Başlangıç','Güne erken başladın'],['📚','Soru Ustası','1.000 soru çözdün']].map(x => `<article class="card" style="text-align:center"><div style="font-size:42px;margin:12px 0 14px">${x[0]}</div><h3 style="margin:0 0 7px;font-size:14px">${x[1]}</h3><p style="margin:0;color:var(--muted);font-size:10px">${x[2]}</p></article>`).join('')}</section>`;

const questionsPage = () => `
  ${intro('Soru Havuzu', 'Fotoğraf veya PDF yükle, sorunu ilgili öğretmene yönlendir.')}
  <article class="card"><div class="upload-zone"><div class="upload-icon">⇧</div><strong>Soru görselini yükle</strong><p>JPG, PNG veya PDF</p><button class="btn btn-primary" onclick="showToast('Soru öğretmene yönlendirildi.')">Soru Gönder</button></div></article>`;

const notificationsPage = () => `
  ${intro('Bildirimler & Hesap', 'Sistem bildirimleri ve hesap ayarları.')}
  <article class="card">
    <div class="grid">
      <div class="question-card"><div class="question-thumb">☁️</div><div class="question-copy"><strong>Supabase Bulut Bağlantısı Aktif</strong><small>Verileriniz bulut veritabanında güvenle saklanıyor.</small></div><span class="pill green">Aktif</span></div>
      <div class="question-card" style="border-color:#ffd6d6">
        <div class="question-thumb" style="background:#ffe5e5;color:#d63031">!</div>
        <div class="question-copy"><strong>Hesap Yönetimi (Google Play Politikası)</strong><small>Hesabınızı ve ilişkili tüm profil verilerinizi kalıcı olarak silebilirsiniz.</small></div>
        <button class="btn btn-light" style="color:#d63031;border-color:#ffb8b8" id="deleteAccountBtn">Hesabımı Sil</button>
      </div>
    </div>
  </article>`;

const studentsPage = () => `
  ${intro('Öğrencilerim', 'Atanmış öğrencilerin gelişim ve görev durumları.')}
  <article class="card"><div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Sınıf</th><th>Çalışma</th><th>Son deneme</th><th>Durum</th></tr></thead><tbody><tr><td><strong>Zeynep Altun</strong></td><td>8. Sınıf</td><td>3s 20dk</td><td>42,5 net</td><td><span class="pill green">İyi</span></td></tr></tbody></table></div></article>`;

const assignmentsPage = () => `
  ${intro('Ödev Yönetimi', 'Kendinize veya öğrencinize yeni görev atayın.')}
  <article class="card"><div class="form-grid"><div class="field"><label>Ders</label><select id="assignSubject"><option>Matematik</option><option>Türkçe</option><option>Fen</option></select></div><div class="field full"><label>Ödev Başlığı</label><input id="assignTitle" placeholder="Örn. Üslü ifadeler 30 soru"></div></div><button class="btn btn-primary" style="margin-top:14px" id="createAssignBtn">Görevlere Ekle</button></article>`;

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
  messages: { title: 'Canlı Mesajlar', render: messagesPage },
  notifications: { title: 'Bildirimler & Hesap', render: notificationsPage },
  'student-progress': { title: 'Öğrenci Gelişimi', render: parentDashboard },
  'coach-notes': { title: 'Koç Notları', render: coachNotesPage },
  students: { title: 'Öğrenciler', render: studentsPage },
  assignments: { title: 'Ödev Yönetimi', render: assignmentsPage },
  'program-builder': { title: 'Program Hazırla', render: schedulePage },
  'exam-entry': { title: 'Deneme Girişi', render: examsPage },
  users: { title: 'Kullanıcılar', render: studentsPage },
  packages: { title: 'Paketler', render: reportsPage },
  payments: { title: 'Ödemeler', render: reportsPage },
  statistics: { title: 'İstatistikler', render: adminDashboard },
  logs: { title: 'Log Kayıtları', render: notificationsPage },
  settings: { title: 'Sistem Ayarları', render: notificationsPage }
};

function bindPageEvents() {
  document.querySelectorAll('[data-page-go]').forEach(btn => btn.addEventListener('click', () => {
    state.page = btn.dataset.pageGo;
    renderApp();
  }));

  // Görev tamamlama
  document.querySelectorAll('[data-toggle-task]').forEach(cb => cb.addEventListener('change', async () => {
    const id = Number(cb.dataset.toggleTask);
    const task = db.tasks.find(t => t.id === id);
    if (task) {
      task.done = cb.checked;
      DB.save(db);
      renderApp();
      const { error } = await supabaseClient.from('tasks').update({ is_completed: task.done }).eq('id', id);
      if (!error) showToast(task.done ? 'Görev tamamlandı!' : 'Görev geri alındı.');
    }
  }));

  // Özel ders arama & filtre
  const searchInp = document.getElementById('tutorSearchInput');
  if (searchInp) searchInp.addEventListener('input', e => { state.tutorSearch = e.target.value; renderApp(); });
  const filterSel = document.getElementById('tutorFilterSelect');
  if (filterSel) filterSel.addEventListener('change', e => { state.tutorFilter = e.target.value; renderApp(); });

  // CANLI ÖZEL DERS BAŞVURUSU (Supabase Insert)
  document.querySelectorAll('[data-apply-tutoring]').forEach(btn => btn.addEventListener('click', async () => {
    const id = Number(btn.dataset.applyTutoring);
    const listing = db.tutoringListings.find(x => x.id === id);
    if (!listing || listing.applied || !DB.currentUser) return;

    btn.disabled = true;
    btn.textContent = 'Gönderiliyor...';

    const { error } = await supabaseClient
      .from('tutoring_requests')
      .insert({
        listing_id: listing.id,
        student_id: DB.currentUser.id,
        student_name: state.userName,
        teacher_id: listing.teacherId,
        status: 'Bekliyor'
      });

    if (error) {
      showToast('Talep gönderilemedi: ' + error.message);
      btn.disabled = false;
      btn.textContent = 'Özel Ders Talebi Gönder';
      return;
    }

    listing.applied = true;
    DB.save(db);
    showToast(`${listing.teacher} eğitmenine özel ders talebiniz iletildi!`);
    renderApp();
  }));

  // EĞİTMEN TALEP ONAYLAMA (Supabase Update)
  document.querySelectorAll('[data-approve-req]').forEach(btn => btn.addEventListener('click', async () => {
    const reqId = Number(btn.dataset.approveReq);
    const { error } = await supabaseClient
      .from('tutoring_requests')
      .update({ status: 'Onaylandı' })
      .eq('id', reqId);

    if (!error) {
      const req = db.tutoringRequests.find(r => r.id === reqId);
      if (req) req.status = 'Onaylandı';
      DB.save(db);
      showToast('Özel ders talebi onaylandı!');
      renderApp();
    }
  }));

  // SOHBET BAŞLATMA BUTONU (İlan veya Talep üzerinden)
  document.querySelectorAll('[data-chat-with]').forEach(btn => btn.addEventListener('click', () => {
    state.activeChatUserId = btn.dataset.chatWith;
    state.activeChatUserName = btn.dataset.chatName;
    state.page = 'messages';
    renderApp();
  }));

  // Sohbet listesinde kişi seçme
  document.querySelectorAll('[data-select-chat]').forEach(el => el.addEventListener('click', () => {
    state.activeChatUserId = el.dataset.selectChat;
    state.activeChatUserName = el.dataset.selectChatName;
    renderApp();
  }));

  // Mesajları yenileme
  const refreshChatBtn = document.getElementById('refreshChatBtn');
  if (refreshChatBtn) refreshChatBtn.addEventListener('click', async () => {
    db = await DB.fetchCloudData();
    showToast('Mesajlar güncellendi.');
    renderApp();
  });

  // CANLI MESAJ GÖNDERME (Supabase Insert)
  const send = document.getElementById('sendMessage');
  if (send) send.addEventListener('click', async () => {
    const inp = document.getElementById('messageInput');
    const text = inp.value.trim();
    if (!text || !state.activeChatUserId || !DB.currentUser) return;

    inp.value = '';
    const { data, error } = await supabaseClient
      .from('messages')
      .insert({
        sender_id: DB.currentUser.id,
        sender_name: state.userName,
        receiver_id: state.activeChatUserId,
        content: text
      })
      .select()
      .single();

    if (error) {
      showToast('Mesaj gönderilemedi: ' + error.message);
      return;
    }

    db.messages.push(data);
    DB.save(db);
    renderApp();
  });

  // Özel ders ilanı silme
  document.querySelectorAll('[data-delete-tutoring]').forEach(btn => btn.addEventListener('click', async () => {
    const id = Number(btn.dataset.deleteTutoring);
    const { error } = await supabaseClient.from('tutoring_listings').delete().eq('id', id);
    if (error) return showToast('İlan silinemedi: ' + error.message);
    db.tutoringListings = db.tutoringListings.filter(x => x.id !== id);
    DB.save(db);
    showToast('İlan yayından kaldırıldı.');
    renderApp();
  }));

  // Hesap Silme
  const delAccBtn = document.getElementById('deleteAccountBtn');
  if (delAccBtn) delAccBtn.addEventListener('click', async () => {
    if (!confirm('Hesabınızı ve tüm verilerinizi kalıcı olarak silmek istediğinize emin misiniz?')) return;
    if (DB.currentUser) {
      await supabaseClient.from('profiles').delete().eq('id', DB.currentUser.id);
      await supabaseClient.auth.signOut();
      window.localStorage.clear();
      showToast('Hesabınız ve verileriniz silindi.');
      showLandingScreen();
    }
  });

  // Modallar
  document.querySelectorAll('[data-action]').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.action;
    if (act === 'new-task') {
      openModal('Yeni Görev Ekle', 'Görevin bulut hesabına kaydedilir', `
        <div class="form-grid">
          <div class="field full"><label>Görev Başlığı *</label><input id="mTaskTitle" placeholder="Örn. Kareköklü İfadeler 30 Soru"></div>
          <div class="field"><label>Ders</label><select id="mTaskTag"><option>Matematik</option><option>Türkçe</option><option>Fen</option><option>İngilizce</option></select></div>
          <div class="field"><label>Son Tarih</label><input type="date" id="mTaskDate"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTask">Buluta Kaydet</button>
      `);
      document.getElementById('mSaveTask').onclick = async () => {
        const title = document.getElementById('mTaskTitle').value.trim();
        if (!title) return showToast('Lütfen görev başlığı girin.');
        const subject = document.getElementById('mTaskTag').value;
        const dueDate = document.getElementById('mTaskDate').value || null;

        const { data, error } = await supabaseClient
          .from('tasks')
          .insert({ student_id: DB.currentUser.id, title, subject, due_date: dueDate, is_completed: false })
          .select()
          .single();

        if (error) return showToast('Hata: ' + error.message);

        db.tasks.unshift({
          id: data.id,
          title: data.title,
          tag: data.subject,
          detail: data.due_date ? `Son tarih: ${data.due_date}` : 'Günlük hedef',
          done: false,
          day: 'today'
        });
        DB.save(db);
        closeModal();
        showToast('Görev buluta kaydedildi!');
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
          id: Date.now(), name, date: 'Bugün', tr, mat, fen, total,
          score: parseInt(document.getElementById('mExamScore').value) || 350,
          diff: '+2,50', tone: 'green'
        });
        DB.save(db);
        closeModal();
        showToast('Deneme sonucu kaydedildi.');
        renderApp();
      };
    } else if (act === 'new-tutoring') {
      openModal('Canlı Özel Ders İlanı Yayınla', 'Tüm öğrencilerin görebileceği gerçek ilan oluşturun', `
        <div class="form-grid">
          <div class="field"><label>Eğitmen Adı *</label><input id="mTutTeacher" value="${state.userName}"></div>
          <div class="field"><label>Branş / Ders *</label><input id="mTutSubject" placeholder="Örn. İlkokul & Ortaokul Matematik"></div>
          <div class="field"><label>Seviye *</label><input id="mTutLevel" placeholder="Örn. 5-8. Sınıf / LGS"></div>
          <div class="field"><label>Saatlik Ücret (₺) *</label><input type="number" id="mTutPrice" placeholder="Örn. 600"></div>
          <div class="field full"><label>Ders Şekli</label><select id="mTutMode"><option value="Online">Online</option><option value="Yüz Yüze">Yüz Yüze</option><option value="Online / Yüz Yüze">Online / Yüz Yüze</option></select></div>
          <div class="field full"><label>İlan Açıklaması *</label><textarea id="mTutBio" placeholder="Ders işleyişiniz ve deneyiminizden bahsedin..."></textarea></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTut">Canlı Yayınla</button>
      `);
      document.getElementById('mSaveTut').onclick = async () => {
        const teacher = document.getElementById('mTutTeacher').value.trim();
        const subject = document.getElementById('mTutSubject').value.trim();
        const level = document.getElementById('mTutLevel').value.trim();
        const rate = parseInt(document.getElementById('mTutPrice').value);
        const mode = document.getElementById('mTutMode').value;
        const bio = document.getElementById('mTutBio').value.trim();

        if (!teacher || !subject || !level || !rate || !bio) return showToast('Lütfen tüm alanları doldurun.');

        const { data, error } = await supabaseClient
          .from('tutoring_listings')
          .insert({
            teacher_id: DB.currentUser.id,
            teacher_name: teacher,
            subject,
            grade_level: level,
            hourly_rate: rate,
            location_type: mode,
            description: bio
          })
          .select()
          .single();

        if (error) return showToast('İlan yayınlanamadı: ' + error.message);

        db.tutoringListings.unshift({
          id: data.id,
          teacherId: data.teacher_id,
          teacher: data.teacher_name,
          role: roleLabels[state.role],
          subject: data.subject,
          level: data.grade_level,
          mode: data.location_type,
          price: `₺${data.hourly_rate} / saat`,
          bio: data.description,
          applied: false
        });
        DB.save(db);
        closeModal();
        state.page = 'tutoring';
        showToast('Özel ders ilanınız canlı yayında!');
        renderApp();
      };
    }
  }));

  const createAssignBtn = document.getElementById('createAssignBtn');
  if (createAssignBtn) createAssignBtn.addEventListener('click', () => {
    const title = document.getElementById('assignTitle').value.trim();
    if (!title) return showToast('Ödev başlığı boş olamaz.');
    db.tasks.unshift({ id: Date.now(), title, tag: document.getElementById('assignSubject').value, detail: 'Atanan görev', done: false, day: 'today' });
    DB.save(db);
    showToast('Görev eklendi!');
    document.getElementById('assignTitle').value = '';
  });

  const saveNoteBtn = document.getElementById('saveNoteBtn');
  if (saveNoteBtn) saveNoteBtn.addEventListener('click', () => {
    const text = document.getElementById('newNoteInput').value.trim();
    if (!text) return showToast('Lütfen bir not yazın.');
    db.coachNotes.unshift({ id: Date.now(), date: 'Bugün', text });
    DB.save(db);
    showToast('Koç notu eklendi.');
    renderApp();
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

document.getElementById('openDemo').addEventListener('click', showAuthScreen);
document.getElementById('openDemoTop').addEventListener('click', showAuthScreen);
document.getElementById('backToLanding').addEventListener('click', showLandingScreen);
document.getElementById('menuBtn').addEventListener('click', openSidebar);
document.getElementById('closeSidebar').addEventListener('click', closeSidebar);
sidebarOverlay.addEventListener('click', closeSidebar);
document.getElementById('closeModal').addEventListener('click', closeModal);
modalBackdrop.addEventListener('click', e => { if (e.target === modalBackdrop) closeModal(); });

document.getElementById('notificationBtn').addEventListener('click', () => { state.page = 'notifications'; renderApp(); });
window.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSidebar(); closeModal(); } });