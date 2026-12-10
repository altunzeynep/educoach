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
  selectedManagedStudentId: null,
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
    ['dashboard', '⌂', 'Genel Bakış'],
    ['tasks', '✓', 'Görevlerim'],
    ['pomodoro', '◷', 'Pomodoro'],
    ['exams', '▥', 'Deneme Sonuçları'],
    ['mistake-book', '✎', 'Yanlış Soru Defteri'],
    ['Özel Ders & İletişim'],
    ['tutoring', '★', 'Özel Ders Bul', 'Canlı'],
    ['questions', '?', 'Soru Havuzu'],
    ['coach-notes', '✎', 'Koç & Öğretmen Notları'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  parent: [
    ['Veli Takip'],
    ['dashboard', '⌂', 'Öğrenci Özeti'],
    ['exams', '▥', 'Deneme Netleri'],
    ['coach-notes', '✎', 'Koç & Öğretmen Notları'],
    ['Özel Ders & İletişim'],
    ['tutoring', '★', 'Özel Ders İlanları', 'Canlı'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  coach: [
    ['Yönetim'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['tutoring', '★', 'Özel Ders & Talepler', 'Canlı'],
    ['students', '♙', 'Öğrencilerim'],
    ['assignments', '✓', 'Ödev & Deneme Girişi'],
    ['coach-notes', '✎', 'Koç Notları'],
    ['İletişim'],
    ['questions', '?', 'Soru Havuzu'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  teacher: [
    ['Yönetim'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['tutoring', '★', 'Özel Ders & Talepler', 'Canlı'],
    ['students', '♙', 'Öğrencilerim'],
    ['assignments', '✓', 'Ödev & Deneme Girişi'],
    ['coach-notes', '✎', 'Öğretmen Notları'],
    ['İletişim'],
    ['questions', '?', 'Soru Havuzu'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  admin: [
    ['Yönetim'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['tutoring', '★', 'Özel Ders İlanları'],
    ['questions', '?', 'Soru Havuzu'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ]
};

// --- ÇEVRİMDIŞI (OFFLINE) DURUM İZLEYİCİ ---
function updateNetworkBanner() {
  let banner = document.getElementById('offlineBanner');
  if (!navigator.onLine) {
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'offlineBanner';
      banner.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#d63031;color:#fff;text-align:center;font-size:12px;font-weight:700;padding:6px 12px;';
      banner.textContent = '⚠ Çevrimdışı Mod — İnternet bağlantısı yok, veriler yerel önbellekten okunuyor.';
      document.body.prepend(banner);
    }
  } else if (banner) {
    banner.remove();
  }
}
window.addEventListener('online', () => { updateNetworkBanner(); showToast('İnternet bağlantısı yeniden kuruldu.'); });
window.addEventListener('offline', updateNetworkBanner);
updateNetworkBanner();

// --- YARDIMCI HESAPLAMALAR (STREAK & 4 YANLIŞ 1 DOĞRU) ---
function calculateStudyStreak(sessions) {
  if (!sessions || !sessions.length) return 0;
  const uniqueDays = [...new Set(
    sessions.map(s => new Date(s.created_at).toISOString().slice(0, 10))
  )].sort().reverse();

  const todayStr = new Date().toISOString().slice(0, 10);
  const yesterdayStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (uniqueDays[0] !== todayStr && uniqueDays[0] !== yesterdayStr) return 0;

  let streak = 1;
  for (let i = 0; i < uniqueDays.length - 1; i++) {
    const curr = new Date(uniqueDays[i]);
    const prev = new Date(uniqueDays[i + 1]);
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) streak++;
    else break;
  }
  return streak;
}

function getWeeklyMinutes(sessions) {
  if (!sessions || !sessions.length) return 0;
  const weekAgo = Date.now() - 7 * 86400000;
  return sessions
    .filter(s => new Date(s.created_at).getTime() >= weekAgo)
    .reduce((acc, s) => acc + Number(s.minutes || 0), 0);
}

function validateAndCalcNet(correct, wrong, maxQuestions, label) {
  const c = Number(correct || 0);
  const w = Number(wrong || 0);
  if (c < 0 || w < 0) return { error: `${label} için negatif soru sayısı girilemez.` };
  if (c + w > maxQuestions) return { error: `${label} en fazla ${maxQuestions} soru olabilir (Girilen: ${c + w}).` };
  const net = +(c - w / 4).toFixed(2);
  return { net };
}

function getMistakeBook() {
  try {
    return JSON.parse(localStorage.getItem('educoach_mistakes_' + (DB.currentUser?.id || 'guest')) || '[]');
  } catch {
    return [];
  }
}

function saveMistakeBook(list) {
  localStorage.setItem('educoach_mistakes_' + (DB.currentUser?.id || 'guest'), JSON.stringify(list));
}

function formatStudyTime(totalMinutes) {
  const mins = Number(totalMinutes || 0);
  if (mins <= 0) return '0 dk';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} sa ${m} dk` : `${m} dk`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast.t);
  showToast.t = setTimeout(() => toast.classList.remove('show'), 3000);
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

function closeSidebar() {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('show');
}

async function fetchQuestionsPool() {
  const { data, error } = await supabaseClient
    .from('questions_pool')
    .select('*')
    .order('created_at', { ascending: false });
  return !error && data ? data : [];
}

async function syncParentApprovalLinks(userId) {
  if (state.role === 'student') {
    const { data: pendingLinks } = await supabaseClient
      .from('parent_student_links')
      .select('*')
      .eq('student_id', userId)
      .eq('status', 'pending');
    db.pendingParentLinks = pendingLinks || [];
  } else if (state.role === 'parent') {
    const { data: allLinks } = await supabaseClient
      .from('parent_student_links')
      .select('*')
      .eq('parent_id', userId);
    const links = allLinks || [];
    db.pendingApprovalStudents = links.filter(l => l.status === 'pending');
    const approvedLinks = links.filter(l => l.status !== 'pending');
    db.linkedStudents = approvedLinks.map(l => ({ id: l.student_id, name: l.student_name }));
    if (db.linkedStudents.length > 0 && !db.linkedStudents.some(s => s.id === db.activeStudentId)) {
      db.activeStudentId = db.linkedStudents[0].id;
      db.activeStudentName = db.linkedStudents[0].name;
    } else if (db.linkedStudents.length === 0) {
      db.activeStudentId = null;
      db.activeStudentName = null;
    }
  }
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

  // Güvenlik: Admin rolü yalnızca profilde admin tanımlıysa geçerli
  if (state.role === 'admin' && profile?.role !== 'admin') {
    state.role = 'student';
  }

  db = await DB.fetchCloudData();
  db.questions = await fetchQuestionsPool();
  await syncParentApprovalLinks(user.id);

  if (db.approvedStudents?.length > 0 && !state.selectedManagedStudentId) {
    state.selectedManagedStudentId = db.approvedStudents[0].id;
  }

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

// --- LANDING & AUTH & SIDEBAR EVENTS ---
document.getElementById('openDemoTop')?.addEventListener('click', showAuthScreen);
document.getElementById('openDemo')?.addEventListener('click', showAuthScreen);
document.getElementById('backToLanding')?.addEventListener('click', showLandingScreen);
document.getElementById('closeModal')?.addEventListener('click', closeModal);
modalBackdrop?.addEventListener('click', (e) => { if (e.target === modalBackdrop) closeModal(); });
document.getElementById('menuBtn')?.addEventListener('click', () => { sidebar.classList.add('open'); sidebarOverlay.classList.add('show'); });
document.getElementById('closeSidebar')?.addEventListener('click', closeSidebar);
sidebarOverlay?.addEventListener('click', closeSidebar);
document.getElementById('notificationBtn')?.addEventListener('click', () => {
  if (state.role === 'student' && db.pendingParentLinks?.length > 0) {
    state.page = 'dashboard';
    renderApp();
    showToast(`${db.pendingParentLinks.length} adet bekleyen veli bağlantı isteğiniz var.`);
  } else {
    showToast('Tüm bildirimleriniz güncel.');
  }
});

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
      let role = document.getElementById('authRole').value;
      if (role === 'admin') role = 'student';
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
          role: role,
          email: email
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
    const pendingReqs = (db.tutoringRequests || []).filter(r => r.status !== 'Onaylandı' && r.status !== 'Reddedildi').length;
    const dynamicBadge = (id === 'tutoring' && pendingReqs > 0 && (state.role === 'teacher' || state.role === 'coach'))
      ? `${pendingReqs} Talep`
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

// --- ÖĞRENCİ PANELİ (VELİ ONAY BİLDİRİMİ + STREAK + HAFTALIK HEDEF) ---
const studentDashboard = () => {
  const todayTasks = db.tasks;
  const doneCount = todayTasks.filter(t => t.done).length;
  const pct = todayTasks.length ? Math.round((doneCount / todayTasks.length) * 100) : 0;
  const lastExam = db.exams[0] || { total: 0, diff: '+0,00' };
  const firstName = state.userName.split(' ')[0];
  const streak = calculateStudyStreak(db.studySessions);
  const weeklyMins = getWeeklyMinutes(db.studySessions);
  const weeklyTarget = 600;
  const weeklyPct = Math.min(100, Math.round((weeklyMins / weeklyTarget) * 100));

  const pendingParentBanner = (db.pendingParentLinks && db.pendingParentLinks.length > 0) ? `
    <article class="card" style="margin-bottom:18px;border:2px solid #5b5bd6;background:#f7f7ff;">
      <div class="card-head" style="margin-bottom:8px">
        <div>
          <h3>🔔 Veli Bağlantı İsteği</h3>
          <p>Onayladığınızda veliniz çalışma sürelerinizi, görevlerinizi ve deneme netlerinizi canlı takip edebilir.</p>
        </div>
        <span class="pill purple">${db.pendingParentLinks.length} İstek</span>
      </div>
      ${db.pendingParentLinks.map(req => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;background:#fff;border-radius:12px;border:1px solid var(--line);margin-top:8px;">
          <strong>${req.parent_name || 'Bir Veli'} hesabınızı takip etmek istiyor</strong>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" style="padding:6px 14px;font-size:12px" data-approve-parent="${req.id}">✓ Onayla</button>
            <button class="btn btn-light" style="padding:6px 14px;font-size:12px;color:#d63031" data-reject-parent="${req.id}">✕ Reddet</button>
          </div>
        </div>
      `).join('')}
    </article>` : '';

  return `
  ${intro(`Merhaba ${firstName} 👋`, 'Çalışma süren, görevlerin ve deneme netlerin bulut hesabınla canlı senkronize edilir.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders Bul</button><button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  ${pendingParentBanner}
  <section class="grid grid-4">
    ${stat('🔥', 'orange', 'Çalışma Serisi (Streak)', `${streak} Gün`, streak > 0 ? 'Harika gidiyorsun!' : 'Bugün ilk oturumu başlat')}
    ${stat('◷', 'purple', 'Toplam Pomodoro Süresi', formatStudyTime(db.studyMinutes), `Bu hafta: ${formatStudyTime(weeklyMins)}`)}
    ${stat('✓', 'green', 'Tamamlanan Görev', `${doneCount} / ${todayTasks.length}`, `${Math.max(0, todayTasks.length - doneCount)} görev kaldı`)}
    ${stat('▥', 'blue', 'Son Deneme Neti', `${String(lastExam.total).replace('.', ',')} net`, `${lastExam.diff} değişim`)}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card hero-card">
        <div class="card-head"><div><h3>Haftalık Odak Hedefi</h3><p>${weeklyMins} / ${weeklyTarget} dk • %${weeklyPct} tamamlandı</p></div><span class="pill" style="background:rgba(255,255,255,.16);color:#fff">🔥 ${streak} Gün Seri</span></div>
        <h2 style="margin:4px 0 8px;font-size:24px">Velin ve koçun ilerlemeni anlık takip edebilir.</h2>
        <div style="background:rgba(255,255,255,.22);height:8px;border-radius:99px;overflow:hidden;margin:10px 0 12px;">
          <div style="width:${weeklyPct}%;height:100%;background:#fff;border-radius:99px;"></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn" data-action="add-exam">+ Deneme Sonucu Gir</button>
          <button class="btn" style="background:rgba(255,255,255,.18);color:#fff" data-page-go="mistake-book">✎ Yanlış Soru Defteri</button>
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Görevlerim</h3><p>Koçunun atadığı ve senin eklediğin görevler</p></div><button class="link-btn" data-page-go="tasks">Tümünü gör</button></div>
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
        <div class="card-head"><div><h3>Pomodoro</h3><p>Tamamlanan oturumlar sürene eklenir</p></div></div>
        ${pomodoroBlock()}
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Son Koç & Öğretmen Notları</h3><p>${db.coachNotes.length} kayıtlı not</p></div><button class="link-btn" data-page-go="coach-notes">Tümü</button></div>
        ${db.coachNotes.length ? db.coachNotes.slice(0, 2).map(n => `
          <div style="padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;">
            <strong style="font-size:11px">${n.author} • ${n.date}</strong>
            <p style="font-size:11px;color:var(--muted);margin:4px 0 0;line-height:1.5">${n.text}</p>
          </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz koç veya öğretmen notu bulunmuyor.</p>'}
      </article>
    </div>
  </section>`;
};

// --- VELİ PANELİ (ONAY KONTROLÜ + HAFTALIK KARNE YAZDIRMA) ---
const parentDashboard = () => {
  const hasApprovedStudent = db.linkedStudents && db.linkedStudents.length > 0;
  const pendingList = db.pendingApprovalStudents || [];
  const doneCount = db.tasks.filter(t => t.done).length;
  const lastExam = db.exams[0] || null;
  const streak = calculateStudyStreak(db.studySessions);

  const pendingInfoHtml = pendingList.length > 0 ? `
    <article class="card" style="margin-bottom:18px;border:1px solid #ffd8a8;background:#fff9f0;">
      <div class="card-head" style="margin-bottom:6px">
        <div><h3>⏳ Öğrenci Onayı Bekleyen İstekler</h3><p>Öğrenci kendi panelinden onay verdiğinde verileri otomatik açılacaktır.</p></div>
      </div>
      ${pendingList.map(p => `<div style="font-size:12px;padding:6px 0;">• <strong>${p.student_name}</strong> — <span class="pill orange">Onay Bekliyor</span></div>`).join('')}
    </article>` : '';

  const studentSelectorHtml = hasApprovedStudent ? `
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:18px;background:#fff;padding:12px 16px;border-radius:16px;border:1px solid var(--line);">
      <span style="font-size:12px;font-weight:700;color:var(--muted);">Onaylı Öğrenci:</span>
      <select id="parentStudentSelect" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-weight:700;">
        ${db.linkedStudents.map(s => `<option value="${s.id}" ${s.id === db.activeStudentId ? 'selected' : ''}>${s.name}</option>`).join('')}
      </select>
      <button class="btn btn-light" style="padding:7px 12px;font-size:12px" id="refreshParentDataBtn">↻ Yenile</button>
      <button class="btn btn-light" style="padding:7px 12px;font-size:12px" data-action="export-report">📄 Haftalık Karne / PDF</button>
      <button class="btn btn-primary" style="padding:7px 12px;font-size:12px;margin-left:auto" data-action="link-student">+ Öğrenci Bağla</button>
    </div>` : '';

  if (!hasApprovedStudent) {
    return `
    ${intro('Veli Takip Paneli', 'Öğrencinizin e-posta adresini bağlayarak onay sonrası Pomodoro süresini, deneme netlerini ve koç notlarını izleyin.', '<button class="btn btn-primary" data-action="link-student">+ Öğrenci Bağla</button>')}
    ${pendingInfoHtml}
    <article class="card empty-state">
      <div class="empty-icon">♙</div>
      <h3>Henüz onaylanmış bir öğrenci hesabınız yok</h3>
      <p>Öğrencinizin EduCoach'a kayıt olduğu e-posta adresini girerek bağlantı isteği gönderin; öğrenci onayladığında tüm verileri bu ekrana yansıyacaktır.</p>
      <button class="btn btn-primary" data-action="link-student">+ Öğrenci E-Postası ile İstek Gönder</button>
    </article>`;
  }

  return `
  ${intro(`${db.activeStudentName} — Canlı Gelişim Özeti`, 'Öğrencinizin Pomodoro süreleri, görevleri, deneme sonuçları ve öğretmen/koç notları.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders İlanları</button>')}
  ${pendingInfoHtml}
  ${studentSelectorHtml}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Toplam Çalışma (Pomodoro)', formatStudyTime(db.studyMinutes), `🔥 ${streak} günlük seri`)}
    ${stat('✓', 'green', 'Görev Tamamlama', `${doneCount} / ${db.tasks.length}`, db.tasks.length ? `%${Math.round((doneCount / db.tasks.length) * 100)} başarı` : 'Henüz görev yok')}
    ${stat('▥', 'orange', 'Son Deneme Neti', lastExam ? `${String(lastExam.total).replace('.', ',')} net` : 'Girilmedi', lastExam ? `${lastExam.name} (${lastExam.diff})` : 'Sonuç bekleniyor')}
    ${stat('✎', 'blue', 'Koç & Öğretmen Notu', `${db.coachNotes.length} not`, 'Canlı değerlendirme')}
  </section>

  <section class="grid grid-2" style="margin-top:18px">
    <article class="card">
      <div class="card-head"><div><h3>Öğrencinin Görevleri</h3><p>Canlı tamamlama durumu</p></div></div>
      <div class="task-list">
        ${db.tasks.length ? db.tasks.map(t => `
          <div class="task">
            <span class="pill ${t.done ? 'green' : 'orange'}">${t.done ? '✓ Tamamlandı' : 'Devam Ediyor'}</span>
            <span class="task-copy"><strong>${t.title}</strong><small>${t.detail}</small></span>
            <span class="task-tag">${t.tag}</span>
          </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Öğrenciye ait kayıtlı görev bulunmuyor.</p>'}
      </div>
    </article>

    <article class="card">
      <div class="card-head"><div><h3>Koç & Öğretmen Değerlendirme Notları</h3><p>Eğitmenlerin paylaştığı canlı geri bildirimler</p></div></div>
      ${db.coachNotes.length ? `<div class="timeline">${db.coachNotes.map(n => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div class="timeline-copy"><strong>${n.author} • ${n.date}</strong><p>${n.text}</p></div>
        </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Eğitmen veya koç henüz not eklemedi.</p>'}
    </article>
  </section>

  <article class="card" style="margin-top:18px">
    <div class="card-head"><div><h3>Deneme Sonuçları Geçmişi</h3><p>Öğrencinin kayıtlı ${db.exams.length} deneme sonucu</p></div><button class="link-btn" data-page-go="exams">Grafik & Detay →</button></div>
    ${db.exams.length ? `
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam Net</th><th>Puan</th><th>Değişim</th></tr></thead><tbody>
      ${db.exams.map(e => `<tr><td><strong>${e.name}</strong></td><td>${e.date}</td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td><td>${e.score}</td><td><span class="pill ${e.tone}">${e.diff}</span></td></tr>`).join('')}
      </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz deneme sonucu girilmemiş.</p>'}
  </article>`;
};

// --- KOÇ & ÖĞRETMEN PANELİ ---
const coachDashboard = () => {
  const pendingReqs = (db.tutoringRequests || []).filter(r => r.status !== 'Onaylandı' && r.status !== 'Reddedildi');
  return `
  ${intro(`Hoş geldin ${state.userName} 👋`, 'Özel ders ilanlarını yayınla, gelen talepleri onayla ve öğrencilerine ödev/deneme/not gir.', '<button class="btn btn-light" data-action="new-tutoring">★ Özel Ders İlanı Ver</button><button class="btn btn-primary" data-page-go="assignments">+ Öğrenciye Ödev / Deneme Gir</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Onaylı Öğrencilerim', `${db.approvedStudents.length}`, 'Aktif takip edilen')}
    ${stat('★', 'green', 'Bekleyen Başvurular', `${pendingReqs.length}`, 'Onay bekleyen talep')}
    ${stat('?', 'orange', 'Soru Havuzu', `${(db.questions || []).filter(q => !q.answer_text).length} bekliyor`, 'Çözüm bekleyen soru')}
    ${stat('✉', 'blue', 'Canlı Mesajlar', `${db.messages.length}`, 'Veli & öğrenci iletişimi')}
  </section>
  <section class="grid grid-2" style="margin-top:18px">
    <article class="card">
      <div class="card-head"><div><h3>Onaylı Öğrencilerim</h3><p>Özel ders talebi onaylanan öğrenciler</p></div><button class="link-btn" data-page-go="students">Tümünü yönet</button></div>
      ${db.approvedStudents.length ? `
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Durum</th><th>Hızlı İşlem</th></tr></thead><tbody>
        ${db.approvedStudents.map(s => `
          <tr>
            <td><strong>${s.name}</strong></td>
            <td><span class="pill green">${s.status}</span></td>
            <td style="display:flex;gap:8px;">
              <button class="btn btn-light" style="padding:5px 10px;font-size:11px" data-chat-with="${s.id}" data-chat-name="${s.name}">✉ Mesaj</button>
              <button class="btn btn-primary" style="padding:5px 10px;font-size:11px" data-manage-student="${s.id}">Ödev / Not Gir</button>
            </td>
          </tr>`).join('')}
        </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz onaylanmış öğrenciniz yok. Özel Ders & Talepler sekmesinden gelen başvuruları onaylayabilirsiniz.</p>'}
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Son Yazdığım Koç / Öğretmen Notları</h3><p>Velinin panelinde canlı görünür</p></div><button class="link-btn" data-page-go="coach-notes">Yeni Not Yaz</button></div>
      ${db.coachNotes.length ? db.coachNotes.slice(0, 3).map(n => `
        <div style="padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;">
          <strong style="font-size:11px">${n.author} • ${n.date}</strong>
          <p style="font-size:11px;color:var(--muted);margin:4px 0 0">${n.text}</p>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz not eklenmedi.</p>'}
    </article>
  </section>`;
};

const adminDashboard = () => `
  ${intro('Yönetim Paneli', 'Platformun canlı veritabanı ve kullanım özetini izle.', '<button class="btn btn-primary" data-page-go="tutoring">★ İlanları Yönet</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Sistem Durumu', 'Aktif', 'Supabase PostgreSQL')}
    ${stat('★', 'blue', 'Canlı İlanlar', `${db.tutoringListings.length}`, 'Yayında')}
    ${stat('?', 'orange', 'Soru Havuzu', `${(db.questions || []).length}`, 'Toplam soru')}
    ${stat('✉', 'green', 'Canlı Mesajlar', `${db.messages.length}`, 'Veritabanında')}
  </section>`;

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
        <div><h3>Gelen Özel Ders Talepleri (${db.tutoringRequests.length})</h3><p>Onayladığınız öğrenciler doğrudan Öğrencilerim listenize eklenir; reddedilenler kapatılır</p></div>
        <span class="pill purple">Canlı</span>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci / Veli</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>
      ${db.tutoringRequests.map(req => `
        <tr>
          <td><strong>${req.student_name}</strong></td>
          <td><span class="pill ${req.status === 'Onaylandı' ? 'green' : req.status === 'Reddedildi' ? 'red' : 'orange'}">${req.status}</span></td>
          <td style="display:flex;gap:8px;flex-wrap:wrap;">
            ${req.status === 'Bekliyor' ? `
              <button class="btn btn-primary" style="padding:6px 12px;font-size:12px" data-approve-req="${req.id}">✓ Onayla</button>
              <button class="btn btn-light" style="padding:6px 12px;font-size:12px;color:#d63031" data-reject-req="${req.id}">✕ Reddet</button>
            ` : ''}
            ${req.status === 'Onaylandı' ? `<button class="btn btn-light" style="padding:6px 12px;font-size:12px" data-chat-with="${req.student_id}" data-chat-name="${req.student_name}">✉ Mesaj At</button>` : ''}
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

function pomodoroBlock() {
  const m = String(Math.floor(state.timer / 60)).padStart(2, '0');
  const s = String(state.timer % 60).padStart(2, '0');
  return `
    <div class="pomodoro">
      <div class="timer-ring">
        <div class="timer-copy">
          <strong id="timerText">${m}:${s}</strong>
          <small id="timerMode">${state.timerMode}</small>
        </div>
      </div>
      <div class="timer-actions">
        <button class="btn btn-primary" id="timerToggle">${state.timerRunning ? 'Duraklat' : 'Başlat'}</button>
        <button class="btn btn-light" id="timerReset">Sıfırla</button>
      </div>
      <button class="btn btn-ghost" style="margin-top:12px;font-size:11px" id="logStudySessionBtn">✓ Tamamlanan Süreyi Buluta İşle</button>
    </div>`;
}

const tasksPage = () => {
  const totalDone = db.tasks.filter(t => t.done).length;
  const pct = db.tasks.length ? Math.round((totalDone / db.tasks.length) * 100) : 0;

  return `
  ${intro('Görevlerim', 'Görevlerin Supabase hesabına canlı kaydedilir ve velin tarafından izlenebilir.', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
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
      <p style="font-size:12px;color:var(--muted);margin-top:16px;line-height:1.6">Tamamladığın her görev bulut veritabanında güncellenir ve veli paneline anlık yansır.</p>
    </article>
  </section>`;
};

// --- YENİ ÖZELLİK: YANLIŞ SORU DEFTERİ (HATA ANALİZİ) ---
const mistakeBookPage = () => {
  const mistakes = getMistakeBook();
  const solvedCount = mistakes.filter(m => m.solved).length;
  return `
  ${intro('Yanlış Soru Defteri (Hata Analizi)', 'Denemelerde veya testlerde yanlış yaptığın soruları konu etiketiyle kaydet ve tekrar çözerek kapat.')}
  <section class="grid dashboard-layout">
    <article class="card">
      <div class="card-head"><div><h3>Yeni Hata Kaydı Ekle</h3><p>Ders ve konu bazlı zayıf noktalarını takip et</p></div></div>
      <div class="form-grid">
        <div class="field"><label>Ders</label><select id="mBookSubject"><option>Matematik</option><option>Türkçe</option><option>Fen Bilimleri</option><option>İngilizce</option><option>Sosyal Bilimler</option></select></div>
        <div class="field"><label>Konu Etiketi *</label><input id="mBookTopic" placeholder="Örn. Problemler / Paragraf"></div>
        <div class="field full"><label>Hata Nedeni / Soru Notu *</label><textarea id="mBookNote" placeholder="Örn. İşlem hatası yapıldı, formül unutuldu..."></textarea></div>
      </div>
      <button class="btn btn-primary" style="margin-top:12px;width:100%" id="addMistakeBtn">+ Yanlış Defterine Ekle</button>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Kayıtlı Yanlışlar (${mistakes.length})</h3><p>${solvedCount} soru tekrar çözülüp kapatıldı</p></div><span class="pill green">%${mistakes.length ? Math.round((solvedCount / mistakes.length) * 100) : 0} Telafi</span></div>
      ${mistakes.length ? `<div class="grid">${mistakes.map(item => `
        <div style="padding:12px;border:1px solid var(--line);border-radius:14px;background:${item.solved ? '#f6fff9' : '#fff'};">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <div><span class="pill purple">${item.subject}</span> <strong style="font-size:12px;margin-left:4px">${item.topic}</strong></div>
            <button class="btn ${item.solved ? 'btn-light' : 'btn-primary'}" style="padding:4px 10px;font-size:11px" data-toggle-mistake="${item.id}">${item.solved ? '✓ Tekrar Çözüldü' : 'Çözüldü İşaretle'}</button>
          </div>
          <p style="font-size:12px;color:var(--muted);margin:0;line-height:1.5">${item.note}</p>
        </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Henüz yanlış soru kaydı eklemediniz.</p>'}
    </article>
  </section>`;
};

const examsPage = () => {
  const isParent = state.role === 'parent';
  const normalizedExams = (db.exams || []).map(e => {
    const tr = e.tr ?? 0;
    const mat = e.mat ?? 0;
    const fen = e.fen ?? 0;
    const total = e.total ?? +(Number(tr) + Number(mat) + Number(fen)).toFixed(2);
    const diff = e.diff ?? '+0,00';
    const tone = String(diff).startsWith('-') ? 'red' : 'green';
    return { ...e, tr, mat, fen, total, diff, tone };
  });

  const latest = normalizedExams[0] || { total: 0, tr: 0, mat: 0, score: 0, diff: '+0,00' };
  const chartItems = [...normalizedExams].slice(0, 7).reverse();

  return `
  ${intro(
    isParent ? `${db.activeStudentName || 'Öğrenci'} — Deneme Sonuçları` : 'Deneme Sonuçları',
    '4 yanlış 1 doğruyu götürür kuralıyla otomatik hesaplanan netlerini incele.',
    !isParent ? '<button class="btn btn-primary" data-action="add-exam">+ Sonuç ekle</button>' : '<button class="btn btn-light" data-action="export-report">📄 Haftalık Karne / PDF</button>'
  )}
  <section class="grid grid-4">
    ${stat('▥', 'purple', 'Son toplam net', String(latest.total).replace('.', ','), `${latest.diff} net değişim`)}
    ${stat('T', 'green', 'Türkçe neti', String(latest.tr).replace('.', ','), 'Son deneme')}
    ${stat('M', 'orange', 'Matematik neti', String(latest.mat).replace('.', ','), 'Son deneme')}
    ${stat('★', 'blue', 'Tahmini puan', `${latest.score}`, 'Güncel hesaplama')}
  </section>

  ${chartItems.length > 0 ? `
    <article class="card" style="margin-top:18px">
      <div class="card-head"><div><h3>Net Gelişim Grafiği</h3><p>Son ${chartItems.length} denemenin toplam net karşılaştırması</p></div></div>
      <div class="week-chart">
        ${chartItems.map(item => {
          const heightPct = Math.min(100, Math.max(12, Math.round((Number(item.total) / 90) * 100)));
          return `
          <div class="bar-wrap">
            <div class="bar" style="height:${heightPct}%" data-value="${item.total} net"></div>
            <small>${item.name.slice(0, 10)}</small>
          </div>`;
        }).join('')}
      </div>
    </article>` : ''}

  <article class="card" style="margin-top:18px">
    <div class="card-head"><div><h3>Deneme geçmişi</h3><p>Kayıtlı ${normalizedExams.length} deneme sonucu</p></div></div>
    ${normalizedExams.length ? `
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam net</th><th>Puan</th><th>Değişim</th></tr></thead><tbody>
      ${normalizedExams.map(e => `<tr><td><strong>${e.name}</strong></td><td>${e.date}</td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td><td>${e.score}</td><td><span class="pill ${e.tone}">${e.diff}</span></td></tr>`).join('')}
      </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz deneme sonucu eklenmedi.</p>'}
  </article>`;
};

const messagesPage = () => {
  const myId = DB.currentUser?.id;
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
  ${intro('Canlı Mesajlar', 'Eğitmen, koç, veli ve öğrencilerle doğrudan uygulama içinden mesajlaş.', '<button class="btn btn-light" id="refreshChatBtn">↻ Mesajları Yenile</button>')}
  <article class="card message-layout">
    <div class="conversation-list">
      ${partners.length ? partners.map(([pid, pname]) => `
        <div class="conversation ${state.activeChatUserId === pid ? 'active' : ''}" data-select-chat="${pid}" data-select-chat-name="${pname}" style="cursor:pointer">
          <span class="mini-avatar">${pname.slice(0, 2).toUpperCase()}</span>
          <span class="conversation-copy"><strong>${pname}</strong><span>Canlı sohbet</span></span>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted);padding:10px;">Henüz sohbet yok. Özel Ders İlanları sayfasından bir eğitmene ✉ ikonuyla mesaj başlatabilirsiniz.</p>'}
    </div>
    <div class="chat-pane">
      <div class="chat-head">
        <span class="mini-avatar">${(state.activeChatUserName || 'EC').slice(0, 2).toUpperCase()}</span>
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

const coachNotesPage = () => {
  const canWrite = state.role === 'coach' || state.role === 'teacher';
  return `
  ${intro('Koç & Öğretmen Değerlendirme Notları', 'Öğrenci gelişimiyle ilgili notlar buluta kaydedilir ve veli tarafından anlık görüntülenir.')}
  <section class="grid ${canWrite ? 'dashboard-layout' : ''}">
    <article class="card">
      ${db.coachNotes.length ? `<div class="timeline">${db.coachNotes.map(n => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div class="timeline-copy"><strong>${n.author} • ${n.date}</strong><p>${n.text}</p></div>
        </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Henüz kayıtlı değerlendirme notu bulunmuyor.</p>'}
    </article>
    ${canWrite ? `
    <article class="card">
      <div class="card-head"><div><h3>Öğrenci İçin Yeni Not Ekle</h3><p>Velinin panelinde doğrudan görünür</p></div></div>
      <div class="field" style="margin-bottom:10px">
        <label>Öğrenci Seçin</label>
        <select id="noteStudentSelect">
          ${db.approvedStudents.length
            ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${s.name}</option>`).join('')
            : '<option value="">Önce özel ders talebi onaylayın</option>'}
        </select>
      </div>
      <div class="field"><label>Gelişim Notu</label><textarea id="newNoteInput" placeholder="Öğrencinin haftalık performansı ve önerilerinizi yazın..."></textarea></div>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" id="saveNoteBtn" ${!db.approvedStudents.length ? 'disabled' : ''}>Buluta Kaydet</button>
    </article>` : ''}
  </section>`;
};

const pomodoroPage = () => `
  ${intro('Pomodoro Odak Sayacı', 'Tamamladığın her oturum çalışma sürene işlenir ve veli panelinde görünür.')}
  <section class="grid grid-2">
    <article class="card" style="min-height:420px;display:grid;place-items:center">${pomodoroBlock()}</article>
    <article class="card">
      <div class="card-head"><div><h3>Çalışma Geçmişi</h3><p>Toplam: ${formatStudyTime(db.studyMinutes)}</p></div></div>
      ${db.studySessions.length ? db.studySessions.slice(0, 6).map(s => `
        <div class="metric-row">
          <span>${new Date(s.created_at).toLocaleString('tr-TR')}</span>
          <strong>+${s.minutes} dakika</strong>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz tamamlanmış Pomodoro oturumu yok. Sayacı başlatın veya tamamlanan süreyi işleyin.</p>'}
    </article>
  </section>`;

const questionsPage = () => {
  const canAnswer = state.role === 'teacher' || state.role === 'coach' || state.role === 'admin';
  const list = db.questions || [];
  return `
  ${intro('Canlı Soru Havuzu', 'Öğrenciler çözemedikleri soruları paylaşır, öğretmen ve koçlar yanıtlar.')}
  ${state.role === 'student' ? `
    <article class="card" style="margin-bottom:18px">
      <div class="card-head"><div><h3>Yeni Soru Sor</h3><p>Sorun tüm eğitmenlerin Soru Havuzu ekranına düşer</p></div></div>
      <div class="form-grid">
        <div class="field"><label>Ders</label><select id="qSubject"><option>Matematik</option><option>Türkçe</option><option>Fen Bilimleri</option><option>İngilizce</option></select></div>
        <div class="field full"><label>Soru Metni / Açıklama</label><textarea id="qText" placeholder="Çözemediğiniz soruyu ve takıldığınız noktayı yazın..."></textarea></div>
      </div>
      <button class="btn btn-primary" style="margin-top:12px" id="submitQuestionBtn">Soruyu Havuza Gönder</button>
    </article>` : ''}
  <article class="card">
    <div class="card-head"><div><h3>Sorular ve Çözümler (${list.length})</h3><p>Supabase Canlı Soru Havuzu</p></div></div>
    ${list.length ? `<div class="grid">${list.map(q => `
      <div class="question-card" style="grid-template-columns:1fr;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div><strong>${q.student_name}</strong> • <span class="pill purple">${q.subject}</span></div>
          <span class="pill ${q.answer_text ? 'green' : 'orange'}">${q.answer_text ? '✓ Çözüldü' : 'Çözüm Bekliyor'}</span>
        </div>
        <p style="font-size:12px;margin:0;line-height:1.6">${q.question_text}</p>
        ${q.answer_text
          ? `<div style="background:var(--green-soft);padding:10px 12px;border-radius:12px;font-size:12px;"><strong>${q.answered_by} Çözümü:</strong> ${q.answer_text}</div>`
          : (canAnswer ? `<div style="display:flex;gap:8px;"><input id="ansInput_${q.id}" placeholder="Çözüm açıklamasını yazın..." style="flex:1;border:1px solid var(--line);border-radius:10px;padding:8px 10px;"><button class="btn btn-primary" style="padding:8px 14px;font-size:12px" data-answer-q="${q.id}">Yanıtla</button></div>` : '')
        }
      </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Henüz soru paylaşılmamış.</p>'}
  </article>`;
};

const notificationsPage = () => `
  ${intro('Profil & Hesap Ayarları', 'Adınızı güncelleyin veya Play Store veri gizliliği kapsamında hesabınızı yönetin.')}
  <article class="card">
    <div class="grid">
      <div class="form-grid" style="padding-bottom:16px;border-bottom:1px solid var(--line)">
        <div class="field"><label>Ad Soyad</label><input id="profileNameInput" value="${state.userName}"></div>
        <div class="field"><label>E-posta</label><input value="${DB.currentUser?.email || ''}" disabled></div>
        <div class="field full"><button class="btn btn-primary" style="width:fit-content" id="updateProfileBtn">Profil Bilgilerimi Güncelle</button></div>
      </div>
      <div class="question-card"><div class="question-thumb">☁️</div><div class="question-copy"><strong>Supabase Bulut Bağlantısı Aktif</strong><small>Tüm görev, deneme, Pomodoro ve veli-öğrenci verileri bulutta saklanıyor.</small></div><span class="pill green">Aktif</span></div>
      <div class="question-card" style="border-color:#ffd6d6">
        <div class="question-thumb" style="background:#ffe5e5;color:#d63031">!</div>
        <div class="question-copy"><strong>Hesap Yönetimi (Google Play Politikası)</strong><small>Hesabınızı ve ilişkili tüm profil verilerinizi kalıcı olarak silebilirsiniz.</small></div>
        <button class="btn btn-light" style="color:#d63031;border-color:#ffb8b8" id="deleteAccountBtn">Hesabımı Sil</button>
      </div>
    </div>
  </article>`;

const studentsPage = () => `
  ${intro('Öğrencilerim', 'Özel ders talebini onayladığınız aktif öğrencileriniz.')}
  <article class="card">
    ${db.approvedStudents.length ? `
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci Adı</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>
      ${db.approvedStudents.map(s => `
        <tr>
          <td><strong>${s.name}</strong></td>
          <td><span class="pill green">${s.status}</span></td>
          <td style="display:flex;gap:8px;">
            <button class="btn btn-light" style="padding:6px 12px;font-size:12px" data-chat-with="${s.id}" data-chat-name="${s.name}">✉ Mesaj Gönder</button>
            <button class="btn btn-primary" style="padding:6px 12px;font-size:12px" data-manage-student="${s.id}">Ödev / Deneme Gir</button>
          </td>
        </tr>`).join('')}
      </tbody></table></div>` : '<div class="empty-state"><p>Henüz onaylı öğrenciniz bulunmuyor. Özel Ders & Talepler sekmesinden gelen başvuruları onayladığınızda öğrencileriniz burada listelenir.</p></div>'}
  </article>`;

const assignmentsPage = () => {
  const hasStudents = db.approvedStudents.length > 0;
  return `
  ${intro('Öğrenciye Ödev & Deneme Sonucu Gir', 'Atadığınız ödevler ve girdiğiniz deneme netleri (4 yanlış 1 doğruyu götürür kuralıyla) öğrencinin ve velisinin paneline anında düşer.')}
  <section class="grid grid-2">
    <article class="card">
      <div class="card-head"><div><h3>Öğrenciye Görev / Ödev Ata</h3><p>Supabase Tasks tablosuna kaydedilir</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>Öğrenci Seçin *</label>
          <select id="assignStudentSelect">
            ${hasStudents ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${s.name}</option>`).join('') : '<option value="">Onaylı öğrenci bulunmuyor</option>'}
          </select>
        </div>
        <div class="field"><label>Ders</label><select id="assignSubject"><option>Matematik</option><option>Türkçe</option><option>Fen Bilimleri</option><option>İngilizce</option></select></div>
        <div class="field"><label>Son Tarih</label><input type="date" id="assignDueDate"></div>
        <div class="field full"><label>Ödev Başlığı *</label><input id="assignTitle" placeholder="Örn. Üslü ifadeler 40 soru çözülecek"></div>
      </div>
      <button class="btn btn-primary" style="margin-top:14px;width:100%" id="createAssignBtn" ${!hasStudents ? 'disabled' : ''}>Öğrenciye Ödev Ata</button>
    </article>

    <article class="card">
      <div class="card-head"><div><h3>Öğrenci Adına Deneme Sonucu Gir</h3><p>Doğru ve yanlış sayısından otomatik net hesaplanır</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>Öğrenci Seçin *</label>
          <select id="examStudentSelect">
            ${hasStudents ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${s.name}</option>`).join('') : '<option value="">Onaylı öğrenci bulunmuyor</option>'}
          </select>
        </div>
        <div class="field full"><label>Deneme Adı *</label><input id="coachExamName" placeholder="Örn. Kurum Geneli Deneme 4"></div>
        <div class="field"><label>Türkçe Doğru (Max 40)</label><input type="number" min="0" max="40" id="coachTrC" value="28"></div>
        <div class="field"><label>Türkçe Yanlış</label><input type="number" min="0" max="40" id="coachTrW" value="4"></div>
        <div class="field"><label>Matematik Doğru (Max 40)</label><input type="number" min="0" max="40" id="coachMatC" value="22"></div>
        <div class="field"><label>Matematik Yanlış</label><input type="number" min="0" max="40" id="coachMatW" value="4"></div>
        <div class="field"><label>Fen Doğru (Max 20)</label><input type="number" min="0" max="20" id="coachFenC" value="15"></div>
        <div class="field"><label>Fen Yanlış</label><input type="number" min="0" max="20" id="coachFenW" value="2"></div>
      </div>
      <button class="btn btn-primary" style="margin-top:14px;width:100%" id="saveCoachExamBtn" ${!hasStudents ? 'disabled' : ''}>Deneme Sonucunu Kaydet</button>
    </article>
  </section>`;
};

const pageRegistry = {
  dashboard: { title: 'Genel Bakış', render: () => state.role === 'student' ? studentDashboard() : state.role === 'parent' ? parentDashboard() : state.role === 'admin' ? adminDashboard() : coachDashboard() },
  tutoring: { title: 'Özel Ders Platformu', render: tutoringPage },
  tasks: { title: 'Görevlerim', render: tasksPage },
  pomodoro: { title: 'Pomodoro', render: pomodoroPage },
  exams: { title: 'Deneme Sonuçları', render: examsPage },
  'mistake-book': { title: 'Yanlış Soru Defteri', render: mistakeBookPage },
  questions: { title: 'Soru Havuzu', render: questionsPage },
  messages: { title: 'Canlı Mesajlar', render: messagesPage },
  notifications: { title: 'Profil & Hesap', render: notificationsPage },
  'coach-notes': { title: 'Koç & Öğretmen Notları', render: coachNotesPage },
  students: { title: 'Öğrencilerim', render: studentsPage },
  assignments: { title: 'Ödev & Deneme Girişi', render: assignmentsPage }
};

function bindPageEvents() {
  document.querySelectorAll('[data-page-go]').forEach(btn => btn.addEventListener('click', () => {
    state.page = btn.dataset.pageGo;
    renderApp();
  }));

  // Öğrenci: Veli bağlantı isteğini onayla / reddet
  document.querySelectorAll('[data-approve-parent]').forEach(btn => btn.addEventListener('click', async () => {
    const linkId = Number(btn.dataset.approveParent);
    const { error } = await supabaseClient
      .from('parent_student_links')
      .update({ status: 'approved' })
      .eq('id', linkId);
    if (!error) {
      db.pendingParentLinks = (db.pendingParentLinks || []).filter(x => x.id !== linkId);
      showToast('Veli bağlantısı onaylandı! Veliniz artık gelişiminizi takip edebilir.');
      renderApp();
    }
  }));

  document.querySelectorAll('[data-reject-parent]').forEach(btn => btn.addEventListener('click', async () => {
    const linkId = Number(btn.dataset.rejectParent);
    const { error } = await supabaseClient
      .from('parent_student_links')
      .delete()
      .eq('id', linkId);
    if (!error) {
      db.pendingParentLinks = (db.pendingParentLinks || []).filter(x => x.id !== linkId);
      showToast('Veli bağlantı isteği reddedildi.');
      renderApp();
    }
  }));

  // Veli: Öğrenci değiştirme ve yenileme
  const parentSel = document.getElementById('parentStudentSelect');
  if (parentSel) parentSel.addEventListener('change', async (e) => {
    const chosen = db.linkedStudents.find(s => s.id === e.target.value);
    if (chosen) {
      db.activeStudentId = chosen.id;
      db.activeStudentName = chosen.name;
      DB.save(db);
      db = await DB.fetchCloudData();
      await syncParentApprovalLinks(DB.currentUser.id);
      renderApp();
    }
  });

  const refreshParentBtn = document.getElementById('refreshParentDataBtn');
  if (refreshParentBtn) refreshParentBtn.addEventListener('click', async () => {
    db = await DB.fetchCloudData();
    await syncParentApprovalLinks(DB.currentUser.id);
    showToast('Öğrenci verileri buluttan güncellendi.');
    renderApp();
  });

  // Koç/Öğretmen: Öğrenci seçip ödev/not ekranına gitme
  document.querySelectorAll('[data-manage-student]').forEach(btn => btn.addEventListener('click', () => {
    state.selectedManagedStudentId = btn.dataset.manageStudent;
    state.page = 'assignments';
    renderApp();
  }));

  // Koç/Öğretmen: Öğrenciye Ödev Ata
  const createAssignBtn = document.getElementById('createAssignBtn');
  if (createAssignBtn) createAssignBtn.addEventListener('click', async () => {
    const studentId = document.getElementById('assignStudentSelect').value;
    const subject = document.getElementById('assignSubject').value;
    const dueDate = document.getElementById('assignDueDate').value || null;
    const title = document.getElementById('assignTitle').value.trim();
    if (!studentId || !title) return showToast('Lütfen öğrenci ve ödev başlığını girin.');

    const { error } = await supabaseClient.from('tasks').insert({
      student_id: studentId,
      title,
      subject,
      due_date: dueDate,
      is_completed: false
    });
    if (error) return showToast('Ödev atanamadı: ' + error.message);
    document.getElementById('assignTitle').value = '';
    showToast('Ödev öğrencinin listesine eklendi!');
  });

  // Koç/Öğretmen: Öğrenci Adına Deneme Sonucu Gir (storage.js şeması ile tam uyumlu)
  const saveCoachExamBtn = document.getElementById('saveCoachExamBtn');
  if (saveCoachExamBtn) saveCoachExamBtn.addEventListener('click', async () => {
    const studentId = document.getElementById('examStudentSelect').value;
    const name = document.getElementById('coachExamName').value.trim();
    if (!studentId || !name) return showToast('Lütfen öğrenci ve deneme adını girin.');

    const trRes = validateAndCalcNet(document.getElementById('coachTrC').value, document.getElementById('coachTrW').value, 40, 'Türkçe');
    if (trRes.error) return showToast(trRes.error);
    const matRes = validateAndCalcNet(document.getElementById('coachMatC').value, document.getElementById('coachMatW').value, 40, 'Matematik');
    if (matRes.error) return showToast(matRes.error);
    const fenRes = validateAndCalcNet(document.getElementById('coachFenC').value, document.getElementById('coachFenW').value, 20, 'Fen');
    if (fenRes.error) return showToast(fenRes.error);

    const total = +(trRes.net + matRes.net + fenRes.net).toFixed(2);
    if (total < 0) return showToast('Toplam net negatif olamaz.');
    const score = Math.round(180 + total * 3.2);

    const prevTotal = db.exams[0]?.total ?? total;
    const diffVal = +(total - prevTotal).toFixed(2);
    const diffStr = (diffVal >= 0 ? '+' : '') + String(diffVal).replace('.', ',');

    const { error } = await supabaseClient.from('exam_results').insert({
      student_id: studentId,
      exam_name: name,
      tr: trRes.net,
      mat: matRes.net,
      fen: fenRes.net,
      total: total,
      score: score,
      diff: diffStr
    });
    if (error) return showToast('Deneme kaydedilemedi: ' + error.message);
    document.getElementById('coachExamName').value = '';
    showToast(`Deneme kaydedildi! (Toplam Net: ${total}, Puan: ${score})`);
  });

  // Koç/Öğretmen: Not Kaydet
  const saveNoteBtn = document.getElementById('saveNoteBtn');
  if (saveNoteBtn) saveNoteBtn.addEventListener('click', async () => {
    const studentId = document.getElementById('noteStudentSelect').value;
    const text = document.getElementById('newNoteInput').value.trim();
    if (!studentId || !text) return showToast('Lütfen öğrenci seçin ve not yazın.');

    const { error } = await supabaseClient.from('coach_notes').insert({
      student_id: studentId,
      author_id: DB.currentUser.id,
      author_name: state.userName,
      note_text: text
    });
    if (error) return showToast('Not kaydedilemedi: ' + error.message);
    db = await DB.fetchCloudData();
    showToast('Değerlendirme notu buluta kaydedildi!');
    renderApp();
  });

  // Yanlış Soru Defteri Olayları
  const addMistakeBtn = document.getElementById('addMistakeBtn');
  if (addMistakeBtn) addMistakeBtn.addEventListener('click', () => {
    const subject = document.getElementById('mBookSubject').value;
    const topic = document.getElementById('mBookTopic').value.trim();
    const note = document.getElementById('mBookNote').value.trim();
    if (!topic || !note) return showToast('Lütfen konu etiketi ve soru notunu girin.');
    const list = getMistakeBook();
    list.unshift({ id: Date.now(), subject, topic, note, solved: false });
    saveMistakeBook(list);
    showToast('Soru Yanlış Defterine eklendi.');
    renderApp();
  });

  document.querySelectorAll('[data-toggle-mistake]').forEach(btn => btn.addEventListener('click', () => {
    const id = Number(btn.dataset.toggleMistake);
    const list = getMistakeBook();
    const item = list.find(x => x.id === id);
    if (item) {
      item.solved = !item.solved;
      saveMistakeBook(list);
      showToast(item.solved ? 'Harika! Soru tekrar çözüldü olarak işaretlendi.' : 'Tekrar açık duruma alındı.');
      renderApp();
    }
  }));

  // Pomodoro Sayaç Olayları
  const timerToggle = document.getElementById('timerToggle');
  if (timerToggle) timerToggle.addEventListener('click', () => {
    if (state.timerRunning) {
      clearInterval(state.timerId);
      state.timerRunning = false;
      renderApp();
    } else {
      state.timerRunning = true;
      renderApp();
      state.timerId = setInterval(() => {
        if (state.timer > 0) {
          state.timer--;
          const el = document.getElementById('timerText');
          if (el) {
            const m = String(Math.floor(state.timer / 60)).padStart(2, '0');
            const s = String(state.timer % 60).padStart(2, '0');
            el.textContent = `${m}:${s}`;
          }
        } else {
          clearInterval(state.timerId);
          state.timerRunning = false;
          showToast('Pomodoro süresi tamamlandı! Buluta işleyebilirsiniz.');
          renderApp();
        }
      }, 1000);
    }
  });

  const timerReset = document.getElementById('timerReset');
  if (timerReset) timerReset.addEventListener('click', () => {
    clearInterval(state.timerId);
    state.timerRunning = false;
    state.timer = 50 * 60;
    renderApp();
  });

  const logStudySessionBtn = document.getElementById('logStudySessionBtn');
  if (logStudySessionBtn) logStudySessionBtn.addEventListener('click', async () => {
    const elapsedMins = Math.max(1, Math.round((50 * 60 - state.timer) / 60) || 25);
    const { error } = await supabaseClient.from('study_sessions').insert({
      student_id: DB.currentUser.id,
      minutes: elapsedMins
    });
    if (error) return showToast('Oturum kaydedilemedi: ' + error.message);
    clearInterval(state.timerId);
    state.timerRunning = false;
    state.timer = 50 * 60;
    db = await DB.fetchCloudData();
    showToast(`+${elapsedMins} dakika çalışma sürenize işlendi!`);
    renderApp();
  });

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

  // CANLI ÖZEL DERS BAŞVURUSU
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

  // EĞİTMEN TALEP ONAYLAMA & REDDETME
  document.querySelectorAll('[data-approve-req]').forEach(btn => btn.addEventListener('click', async () => {
    const reqId = Number(btn.dataset.approveReq);
    const { error } = await supabaseClient
      .from('tutoring_requests')
      .update({ status: 'Onaylandı' })
      .eq('id', reqId);

    if (!error) {
      db = await DB.fetchCloudData();
      showToast('Talep onaylandı ve öğrenci listenize eklendi!');
      renderApp();
    }
  }));

  document.querySelectorAll('[data-reject-req]').forEach(btn => btn.addEventListener('click', async () => {
    const reqId = Number(btn.dataset.rejectReq);
    const { error } = await supabaseClient
      .from('tutoring_requests')
      .update({ status: 'Reddedildi' })
      .eq('id', reqId);

    if (!error) {
      db = await DB.fetchCloudData();
      showToast('Talep reddedildi.');
      renderApp();
    }
  }));

  // SOHBET BAŞLATMA
  document.querySelectorAll('[data-chat-with]').forEach(btn => btn.addEventListener('click', () => {
    state.activeChatUserId = btn.dataset.chatWith;
    state.activeChatUserName = btn.dataset.chatName;
    state.page = 'messages';
    renderApp();
  }));

  document.querySelectorAll('[data-select-chat]').forEach(el => el.addEventListener('click', () => {
    state.activeChatUserId = el.dataset.selectChat;
    state.activeChatUserName = el.dataset.selectChatName;
    renderApp();
  }));

  const refreshChatBtn = document.getElementById('refreshChatBtn');
  if (refreshChatBtn) refreshChatBtn.addEventListener('click', async () => {
    db = await DB.fetchCloudData();
    showToast('Mesajlar güncellendi.');
    renderApp();
  });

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

    if (error) return showToast('Mesaj gönderilemedi: ' + error.message);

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

  // Soru Havuzu: Soru Gönderme & Yanıtlama
  const submitQBtn = document.getElementById('submitQuestionBtn');
  if (submitQBtn) submitQBtn.addEventListener('click', async () => {
    const subject = document.getElementById('qSubject').value;
    const questionText = document.getElementById('qText').value.trim();
    if (!questionText) return showToast('Lütfen sorunuzu yazın.');

    const { error } = await supabaseClient.from('questions_pool').insert({
      student_id: DB.currentUser.id,
      student_name: state.userName,
      subject,
      question_text: questionText
    });

    if (error) return showToast('Soru gönderilemedi: ' + error.message);
    db.questions = await fetchQuestionsPool();
    showToast('Sorunuz eğitmen havuzuna iletildi!');
    renderApp();
  });

  document.querySelectorAll('[data-answer-q]').forEach(btn => btn.addEventListener('click', async () => {
    const qId = Number(btn.dataset.answerQ);
    const ansText = document.getElementById(`ansInput_${qId}`)?.value.trim();
    if (!ansText) return showToast('Lütfen çözüm açıklaması yazın.');

    const { error } = await supabaseClient
      .from('questions_pool')
      .update({ answer_text: ansText, answered_by: state.userName })
      .eq('id', qId);

    if (error) return showToast('Yanıt kaydedilemedi: ' + error.message);
    db.questions = await fetchQuestionsPool();
    showToast('Çözümünüz öğrenciyle paylaşıldı!');
    renderApp();
  }));

  // Profil Güncelleme & Hesap Silme
  const updateProfileBtn = document.getElementById('updateProfileBtn');
  if (updateProfileBtn) updateProfileBtn.addEventListener('click', async () => {
    const newName = document.getElementById('profileNameInput').value.trim();
    if (!newName) return showToast('Ad Soyad boş olamaz.');
    const { error } = await supabaseClient
      .from('profiles')
      .update({ full_name: newName })
      .eq('id', DB.currentUser.id);
    if (error) return showToast('Güncellenemedi: ' + error.message);
    state.userName = newName;
    userDisplayName.textContent = newName;
    userAvatar.textContent = newName.slice(0, 2).toUpperCase();
    showToast('Profil bilgileriniz güncellendi.');
  });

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

    if (act === 'link-student') {
      openModal('Öğrenci Hesabı Bağla', 'Öğrencinizin kayıtlı e-posta adresini girin (Öğrenci onayı gerekir)', `
        <div class="form-grid">
          <div class="field full">
            <label>Öğrenci E-posta Adresi *</label>
            <input type="email" id="mStudentEmail" placeholder="ogrenci@email.com">
          </div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mConfirmLinkStudent">Onay İsteği Gönder</button>
      `);
      document.getElementById('mConfirmLinkStudent').onclick = async () => {
        const email = document.getElementById('mStudentEmail').value.trim().toLowerCase();
        if (!email) return showToast('Lütfen öğrenci e-postasını girin.');

        const { data: studentProfile, error: findErr } = await supabaseClient
          .from('profiles')
          .select('*')
          .ilike('email', email)
          .eq('role', 'student')
          .single();

        if (findErr || !studentProfile) {
          return showToast('Bu e-posta adresine kayıtlı bir Öğrenci hesabı bulunamadı.');
        }

        const { error: linkErr } = await supabaseClient
          .from('parent_student_links')
          .upsert({
            parent_id: DB.currentUser.id,
            parent_name: state.userName,
            student_id: studentProfile.id,
            student_name: studentProfile.full_name,
            status: 'pending'
          }, { onConflict: 'parent_id,student_id' });

        if (linkErr) return showToast('Bağlantı isteği gönderilemedi: ' + linkErr.message);

        await syncParentApprovalLinks(DB.currentUser.id);
        closeModal();
        showToast(`${studentProfile.full_name} öğrencisine onay isteği gönderildi!`);
        renderApp();
      };
    } else if (act === 'new-task') {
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

        const { error } = await supabaseClient
          .from('tasks')
          .insert({ student_id: DB.currentUser.id, title, subject, due_date: dueDate, is_completed: false });

        if (error) return showToast('Hata: ' + error.message);

        db = await DB.fetchCloudData();
        closeModal();
        showToast('Görev buluta kaydedildi!');
        renderApp();
      };
    } else if (act === 'add-exam') {
      openModal('Deneme Sonucu Ekle', '4 Yanlış 1 Doğruyu Götürür kuralıyla netin otomatik hesaplanır', `
        <div class="form-grid">
          <div class="field full"><label>Deneme Adı *</label><input id="mExamName" placeholder="Örn. Türkiye Geneli Deneme 5"></div>
          <div class="field"><label>Türkçe Doğru (Max 40)</label><input type="number" min="0" max="40" id="mTrC" value="30"></div>
          <div class="field"><label>Türkçe Yanlış</label><input type="number" min="0" max="40" id="mTrW" value="4"></div>
          <div class="field"><label>Matematik Doğru (Max 40)</label><input type="number" min="0" max="40" id="mMatC" value="25"></div>
          <div class="field"><label>Matematik Yanlış</label><input type="number" min="0" max="40" id="mMatW" value="4"></div>
          <div class="field"><label>Fen Doğru (Max 20)</label><input type="number" min="0" max="20" id="mFenC" value="16"></div>
          <div class="field"><label>Fen Yanlış</label><input type="number" min="0" max="20" id="mFenW" value="0"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveExam">Hesapla ve Kaydet</button>
      `);
      document.getElementById('mSaveExam').onclick = async () => {
        const name = document.getElementById('mExamName').value.trim();
        if (!name) return showToast('Lütfen deneme adını girin.');

        const trRes = validateAndCalcNet(document.getElementById('mTrC').value, document.getElementById('mTrW').value, 40, 'Türkçe');
        if (trRes.error) return showToast(trRes.error);
        const matRes = validateAndCalcNet(document.getElementById('mMatC').value, document.getElementById('mMatW').value, 40, 'Matematik');
        if (matRes.error) return showToast(matRes.error);
        const fenRes = validateAndCalcNet(document.getElementById('mFenC').value, document.getElementById('mFenW').value, 20, 'Fen');
        if (fenRes.error) return showToast(fenRes.error);

        const total = +(trRes.net + matRes.net + fenRes.net).toFixed(2);
        if (total < 0) return showToast('Toplam net negatif olamaz.');
        const score = Math.round(180 + total * 3.2);

        const prevTotal = db.exams[0]?.total ?? total;
        const diffVal = +(total - prevTotal).toFixed(2);
        const diffStr = (diffVal >= 0 ? '+' : '') + String(diffVal).replace('.', ',');

        const { error } = await supabaseClient.from('exam_results').insert({
          student_id: DB.currentUser.id,
          exam_name: name,
          tr: trRes.net,
          mat: matRes.net,
          fen: fenRes.net,
          total: total,
          score: score,
          diff: diffStr
        });
        if (error) return showToast('Hata: ' + error.message);

        db = await DB.fetchCloudData();
        closeModal();
        showToast(`Deneme kaydedildi! Net: ${total} • Puan: ${score}`);
        renderApp();
      };
    } else if (act === 'new-tutoring') {
      openModal('Yeni Özel Ders İlanı Yayınla', 'İlanın tüm öğrenci ve veli panellerinde canlı görünür', `
        <div class="form-grid">
          <div class="field full"><label>Ders / Branş Başlığı *</label><input id="mTutSubj" placeholder="Örn. TYT-AYT Matematik Birebir Koçluk"></div>
          <div class="field"><label>Seviye</label><select id="mTutLevel"><option>YKS (TYT-AYT)</option><option>LGS</option><option>Ara Sınıf</option><option>İlkokul</option></select></div>
          <div class="field"><label>Ders Türü</label><select id="mTutMode"><option>Online (Zoom)</option><option>Yüz Yüze</option><option>Hibrit</option></select></div>
          <div class="field full"><label>Saatlik Ücret (₺) *</label><input id="mTutPrice" placeholder="Örn. 500"></div>
          <div class="field full"><label>Açıklama *</label><textarea id="mTutBio" placeholder="Ders işleyişi ve deneyiminiz hakkında kısa bilgi..."></textarea></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTutoring">İlanı Yayınla</button>
      `);
      document.getElementById('mSaveTutoring').onclick = async () => {
        const subject = document.getElementById('mTutSubj').value.trim();
        const level = document.getElementById('mTutLevel').value;
        const mode = document.getElementById('mTutMode').value;
        const price = document.getElementById('mTutPrice').value.trim();
        const bio = document.getElementById('mTutBio').value.trim();
        if (!subject || !price || !bio) return showToast('Lütfen tüm alanları doldurun.');

        const rateNum = Number(price.replace(/[^\d.]/g, '')) || 500;
        const { error } = await supabaseClient.from('tutoring_listings').insert({
          teacher_id: DB.currentUser.id,
          teacher_name: state.userName,
          subject,
          grade_level: level,
          location_type: mode,
          hourly_rate: rateNum,
          description: bio
        });
        if (error) return showToast('İlan yayınlanamadı: ' + error.message);

        db = await DB.fetchCloudData();
        closeModal();
        showToast('Özel ders ilanınız yayında!');
        renderApp();
      };
    } else if (act === 'export-report') {
      const doneTasks = db.tasks.filter(t => t.done).length;
      const lastExam = db.exams[0];
      openModal('Haftalık Öğrenci Gelişim Karnesi', `${db.activeStudentName || state.userName} • ${new Date().toLocaleDateString('tr-TR')}`, `
        <div id="printableReport" style="display:grid;gap:12px;font-size:13px;">
          <div style="padding:12px;background:#f7f7ff;border-radius:12px;border:1px solid #d4d4ff;">
            <strong>Öğrenci:</strong> ${db.activeStudentName || state.userName}<br>
            <strong>Toplam Odak Süresi:</strong> ${formatStudyTime(db.studyMinutes)} (${db.studySessions.length} oturum)<br>
            <strong>Tamamlanan Görev:</strong> ${doneTasks} / ${db.tasks.length}<br>
            <strong>Son Deneme Neti:</strong> ${lastExam ? `${lastExam.total} net (${lastExam.name})` : 'Henüz girilmedi'}
          </div>
          <div>
            <strong>Son Koç / Öğretmen Değerlendirmesi:</strong>
            <p style="color:var(--muted);margin-top:4px;">${db.coachNotes[0]?.text || 'Henüz değerlendirme notu girilmemiş.'}</p>
          </div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" onclick="window.print()">🖨 Yazdır / PDF Olarak Kaydet</button>
      `);
    }
  }));
}