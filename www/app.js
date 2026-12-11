let isRegisterMode = false;

const POMODORO_DEFAULT_SECONDS = 50 * 60;

let state = {
  role: 'student',
  userName: 'Kullanıcı',
  page: 'dashboard',
  tutorFilter: 'Tüm',
  tutorSearch: '',
  activeChatUserId: null,
  activeChatUserName: null,
  selectedManagedStudentId: null,
  managedStudentData: null,
  timer: POMODORO_DEFAULT_SECONDS,
  timerTotalSelected: POMODORO_DEFAULT_SECONDS,
  timerMode: 'Odak Süresi',
  timerRunning: false,
  timerId: null,
  activeNotebookId: null
};

const roleLabels = {
  student: 'Öğrenci hesabı',
  parent: 'Veli hesabı',
  coach: 'Koç / Eğitmen hesabı',
  teacher: 'Koç / Eğitmen hesabı',
  admin: 'Yönetici hesabı'
};

const menuConfig = {
      student: [
    ['Ders & Çalışma'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['lessons', '📚', 'Derslerim'],
    ['tasks', '✓', 'Görevlerim & Ödevlerim'],
    ['pomodoro', '◷', 'Pomodoro'],
    ['exams', '▥', 'Deneme Sonuçlarım'],
    ['notebooks', '📓', 'Defterlerim'],
    ['Okul & İletişim'],
    ['messages', '👩‍🏫', 'Öğretmenlerim & Mesaj'],
    ['coach-notes', '✎', 'Öğretmen Notları'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
    tutor: [
    ['Özel Ders Pazaryeri'],
    ['tutoring', '★', 'İlanım & Öğrenci Talepleri'],
    ['messages', '✉', 'Ders Mesajlarım'],
    ['Profil & Doğrulama'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  tutor_seeker: [
    ['Özel Ders Pazaryeri'],
    ['tutoring', '🔍', 'Eğitmen Bul & Talep Aç'],
    ['messages', '✉', 'Eğitmen Mesajlarım'],
    ['Profil & Ayarlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  qa_student: [
    ['Soru Çözüm Merkezi'],
    ['questions', '📸', 'Soru Sor & Havuz'],
    ['qa-archive', '⭐', 'Yıldızlı Arşivim'],
    ['Profil & Ayarlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  qa_coach: [
    ['Koç & Soru Çözüm Paneli'],
    ['questions', '✍️', 'Soru Havuzu & Çözümler'],
    ['qa-archive', '⭐', 'Çözdüğüm Sorular'],
    ['Profil & Branşlar'],
    ['notifications', '⚙', 'Branş & Profil Ayarları']
  ],
  parent: [
    ['Veli Takip Paneli'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['parent-students', '👨‍👩‍👧', 'Öğrencilerim'],
    ['exams', '▥', 'Deneme Sonuçları'],
    ['coach-notes', '✎', 'Öğretmen Notları'],
    ['İletişim & Sınıf'],
    ['messages', '✉', 'Öğretmenlerle Mesaj'],
    ['notifications', '⚙', 'Profil & Hesap']
  ],
  teacher: [
    ['Sınıf & Öğrenci Yönetimi'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['teacher-classes', '🏫', 'Sınıflarım & Duyurular'],
    ['teacher-students', '🎓', 'Öğrencilerim & Ödevler'],
    ['teacher-parents', '👨‍👩‍👧', 'Velilerim'],
    ['İletişim & Değerlendirme'],
    ['messages', '✉', 'Mesajlar (Fotoğraflı)'],
    ['coach-notes', '✎', 'Değerlendirme Notları'],
    ['notifications', '⚙', 'Profil & Branş']
  ],
  admin: [
    ['Yönetim'],
    ['dashboard', '⌂', 'Genel Bakış'],
    ['tutoring', '★', 'Özel Ders İlanları'],
    ['questions', '?', 'Soru Havuzu'],
    ['notebooks', '📓', 'Defterlerim'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ]
};

// --- GÜVENLİK: STORED XSS KORUMASI ---
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// --- YEREL SAAT BAZLI TARİH VE SERİ (STREAK) HESABI ---
function toLocalDateKey(dateInput) {
  const d = new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function calculateStudyStreak(sessions) {
  if (!sessions || !sessions.length) return 0;
  const uniqueDays = [...new Set(sessions.map(s => toLocalDateKey(s.created_at)))].sort().reverse();

  const todayStr = toLocalDateKey(new Date());
  const yesterdayStr = toLocalDateKey(new Date(Date.now() - 86400000));
  if (uniqueDays[0] !== todayStr && uniqueDays[0] !== yesterdayStr) return 0;

  let streak = 1;
  for (let i = 0; i < uniqueDays.length - 1; i++) {
    const [y1, m1, d1] = uniqueDays[i].split('-').map(Number);
    const [y2, m2, d2] = uniqueDays[i + 1].split('-').map(Number);
    const curr = new Date(y1, m1 - 1, d1);
    const prev = new Date(y2, m2 - 1, d2);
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

// --- SINAV TÜRÜNE GÖRE DOĞRU NET HESABI (LGS: 3Y=1D, TYT: 4Y=1D) ---
function validateAndCalcNet(correct, wrong, maxQuestions, wrongDivisor, label) {
  if (correct === '' || wrong === '') return { error: `${label} için doğru ve yanlış alanlarını boş bırakmayın (0 girebilirsiniz).` };
  const c = Number(correct);
  const w = Number(wrong);
  if (Number.isNaN(c) || Number.isNaN(w) || c < 0 || w < 0) return { error: `${label} için geçerli pozitif sayı girin.` };
  if (c + w > maxQuestions) return { error: `${label} en fazla ${maxQuestions} soru olabilir (Girilen: ${c + w}).` };
  const net = +(c - w / wrongDivisor).toFixed(2);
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
  if (['tutor', 'tutor_seeker'].includes(state.role)) {
    state.page = 'tutoring';
  } else if (['qa_student', 'qa_coach'].includes(state.role)) {
    state.page = 'questions';
  } else {
    state.page = 'dashboard';
  }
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

// Görseli telefonda/webde hafifletip (max 1024px JPEG) Supabase Storage'a yükler
async function uploadQuestionImage(file) {
  if (!file || !DB.currentUser) return null;

  const compressedBlob = await new Promise((resolve) => {
    const img = new Image();
    const reader = new FileReader();
    reader.onload = (e) => { img.src = e.target.result; };
    img.onload = () => {
      const maxW = 1024;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob || file), 'image/jpeg', 0.8);
    };
    reader.readAsDataURL(file);
  });

  const filePath = `${DB.currentUser.id}/${Date.now()}.jpg`;
  const { error } = await supabaseClient.storage
    .from('question-images')
    .upload(filePath, compressedBlob, { contentType: 'image/jpeg', upsert: false });

  if (error) throw error;

  const { data } = supabaseClient.storage
    .from('question-images')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

async function fetchManagedStudentDetails(studentId) {
  if (!studentId) return null;
  const [tasksRes, examsRes, sessionsRes] = await Promise.all([
    supabaseClient.from('tasks').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    supabaseClient.from('exam_results').select('*').eq('student_id', studentId).order('created_at', { ascending: false }),
    supabaseClient.from('study_sessions').select('*').eq('student_id', studentId).order('created_at', { ascending: false })
  ]);
  const tasks = tasksRes.data || [];
  const exams = examsRes.data || [];
  const sessions = sessionsRes.data || [];
  const studyMinutes = sessions.reduce((sum, s) => sum + Number(s.minutes || 0), 0);
  return { tasks, exams, sessions, studyMinutes };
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

  if (state.role === 'admin' && profile?.role !== 'admin') {
    state.role = 'student';
  }

  db = await DB.fetchCloudData();
  db.questions = await fetchQuestionsPool();
  db.notebooks = await fetchNotebooks();
  db.notebookPages = db.notebooks[0] ? await fetchNotebookPages(db.notebooks[0].id) : [];
  await syncParentApprovalLinks(user.id);
  // Öğretmen rolü için sınıflar, öğrenciler, duyurular ve veliler
  if (state.role === 'teacher') {
    try {
      const { data: cls } = await supabaseClient
        .from('teacher_classes')
        .select('*')
        .eq('teacher_id', user.id)
        .order('created_at', { ascending: false });
      db.teacherClasses = cls || [];

      const { data: stLinks } = await supabaseClient
        .from('student_teachers')
        .select('student_id, subject_label, profiles:student_id(id, full_name, email, grade_level, exam_track)')
        .eq('teacher_id', user.id);
      db.teacherStudents = (stLinks || []).map(x => ({
        id: x.student_id,
        full_name: x.profiles?.full_name || 'Öğrenci',
        email: x.profiles?.email || '',
        grade_level: x.profiles?.grade_level || '',
        exam_track: x.profiles?.exam_track || '',
        subject_label: x.subject_label || ''
      }));

      const classIds = (db.teacherClasses || []).map(c => c.id);
      if (classIds.length) {
        const { data: mems } = await supabaseClient
          .from('class_members')
          .select('class_id, student_id, profiles:student_id(id, full_name, email)')
          .in('class_id', classIds);
        db.classMembers = mems || [];

        const { data: anns } = await supabaseClient
          .from('class_announcements')
          .select('*')
          .in('class_id', classIds)
          .order('created_at', { ascending: false });
        db.classAnnouncements = anns || [];
      } else {
        db.classMembers = [];
        db.classAnnouncements = [];
      }

      const studentIds = (db.teacherStudents || []).map(s => s.id);
      if (studentIds.length) {
        const { data: pLinks } = await supabaseClient
          .from('parent_student_links')
          .select('parent_id, student_id, status, parent:parent_id(id, full_name, email), student:student_id(id, full_name)')
          .in('student_id', studentIds)
          .eq('status', 'approved');
        db.teacherParents = (pLinks || []).map(p => ({
          parent_id: p.parent_id,
          parent_name: p.parent?.full_name || 'Veli',
          parent_email: p.parent?.email || '',
          student_id: p.student_id,
          student_name: p.student?.full_name || 'Öğrenci'
        }));
      } else {
        db.teacherParents = [];
      }
    } catch (_) {
      db.teacherClasses = [];
      db.teacherStudents = [];
      db.classMembers = [];
      db.classAnnouncements = [];
      db.teacherParents = [];
    }
  }
  try {
    const { data: stLinks } = await supabaseClient
      .from('student_teachers')
      .select('teacher_id, subject_label, profiles:teacher_id(id, full_name, email, branches)')
      .eq('student_id', user.id);
    db.myTeachers = (stLinks || []).map(x => ({
      id: x.teacher_id,
      subject_label: x.subject_label,
      full_name: x.profiles?.full_name || 'Öğretmen',
      email: x.profiles?.email || '',
      branches: x.profiles?.branches || ''
    }));
  } catch (_) { db.myTeachers = []; }

  if (db.approvedStudents?.length > 0) {
    if (!state.selectedManagedStudentId) {
      state.selectedManagedStudentId = db.approvedStudents[0].id;
    }
    state.managedStudentData = await fetchManagedStudentDetails(state.selectedManagedStudentId);
  }

  if (['tutor', 'tutor_seeker'].includes(state.role)) {
    state.page = 'tutoring';
  } else if (['qa_student', 'qa_coach'].includes(state.role)) {
    state.page = 'questions';
  } else {
    state.page = 'dashboard';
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
  if (!window.supabase) {
    showToast('Bağlantı kütüphanesi yüklenemedi. İnternet bağlantınızı kontrol edin.');
    return;
  }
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
  const consentBox = document.getElementById('consentBox');
  if (isRegisterMode) {
    registerFields.classList.remove('hidden');
    registerFields.style.display = 'flex';
    consentBox?.classList.remove('hidden');
    authTitle.textContent = 'Yeni Hesap Oluştur';
    authSubtitle.textContent = 'Rolünü seç ve EduCoach ekosistemine katıl';
    authSubmitBtn.textContent = 'Kayıt Ol';
    authSwitchText.textContent = 'Zaten hesabın var mı?';
    toggleAuthModeBtn.textContent = 'Giriş Yap';
  } else {
    registerFields.classList.add('hidden');
    registerFields.style.display = 'none';
    consentBox?.classList.add('hidden');
    authTitle.textContent = "EduCoach'a Giriş Yap";
    authSubtitle.textContent = 'Hesabınla devam et veya yeni hesap oluştur';
    authSubmitBtn.textContent = 'Giriş Yap';
    authSwitchText.textContent = 'Hesabın yok mu?';
    toggleAuthModeBtn.textContent = 'Kayıt Ol';
  }
});

// Şifremi Unuttum Akışı
document.getElementById('forgotPasswordBtn')?.addEventListener('click', async () => {
  const email = document.getElementById('authEmail').value.trim();
  if (!email) {
    return showToast('Şifre sıfırlama bağlantısı için önce E-posta alanını doldurun.');
  }
  const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin
  });
  if (error) return showToast('Hata: ' + error.message);
  showToast('Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.');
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
        const consentChecked = document.getElementById('authConsent')?.checked;
      if (!consentChecked) {
        showToast('Devam etmek için yaş ve Gizlilik Politikası onay kutusunu işaretlemelisiniz.');
        return;
      }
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
  state.managedStudentData = null;
  window.localStorage.clear();
  showToast('Güvenli çıkış yapıldı ve cihaz verileri temizlendi.');
  showLandingScreen();
});

function renderNav() {
  const items = menuConfig[state.role];
  sidebarNav.innerHTML = items.map(item => {
    if (item.length === 1) return `<div class="nav-label">${escapeHtml(item[0])}</div>`;
    const [id, icon, label, badge] = item;
    const pendingReqs = (db.tutoringRequests || []).filter(r => r.status === 'Bekliyor').length;
    const dynamicBadge = (id === 'tutoring' && pendingReqs > 0 && (state.role === 'teacher' || state.role === 'coach'))
      ? `${pendingReqs} Talep`
      : badge;
    return `<button class="nav-item ${state.page === id ? 'active' : ''}" data-page="${id}"><span class="nav-icon">${icon}</span><span>${escapeHtml(label)}</span>${dynamicBadge ? `<span class="nav-badge">${escapeHtml(dynamicBadge)}</span>` : ''}</button>`;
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
    <div><h1>${escapeHtml(title)}</h1><p>${escapeHtml(text)}</p></div>
    ${action ? `<div class="page-actions">${action}</div>` : ''}
  </div>`;

const stat = (icon, tone, label, value, detail, negative = '') => `
  <article class="card stat-card"><div class="stat-icon ${tone}">${icon}</div><div class="stat-meta"><small>${escapeHtml(label)}</small><strong>${escapeHtml(value)}</strong><em class="${negative}">${escapeHtml(detail)}</em></div></article>`;

const progressRow = (name, percent, extra, tone = '') => `
  <div class="progress-row"><div class="progress-row-top"><strong>${escapeHtml(name)}</strong><span>${escapeHtml(extra || percent + '%')}</span></div><div class="progress ${tone}"><span style="width:${percent}%"></span></div></div>`;

// --- ÖĞRENCİ PANELİ ---
const studentDashboard = () => {
  const todayTasks = db.tasks;
  const doneCount = todayTasks.filter(t => t.done).length;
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
          <h3>Veli Bağlantı İsteği</h3>
          <p>Onayladığınızda veliniz çalışma sürelerinizi, görevlerinizi ve deneme netlerinizi takip edebilir.</p>
        </div>
        <span class="pill purple">${db.pendingParentLinks.length} İstek</span>
      </div>
      ${db.pendingParentLinks.map(req => `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;background:#fff;border-radius:12px;border:1px solid var(--line);margin-top:8px;">
          <strong>${escapeHtml(req.parent_name || 'Bir Veli')} hesabınızı takip etmek istiyor</strong>
          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary" style="padding:6px 14px;font-size:12px" data-approve-parent="${req.id}">✓ Onayla</button>
            <button class="btn btn-light" style="padding:6px 14px;font-size:12px;color:#d63031" data-reject-parent="${req.id}">✕ Reddet</button>
          </div>
        </div>
      `).join('')}
    </article>` : '';

  return `
  ${intro(`Merhaba ${firstName}`, 'Çalışma süren, görevlerin ve deneme netlerin bulut hesabınla senkronize edilir.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders Bul</button><button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  ${pendingParentBanner}
  <section class="grid grid-4">
    ${stat('🔥', 'orange', 'Çalışma Serisi', `${streak} Gün`, streak > 0 ? 'Seri devam ediyor' : 'Bugün ilk oturumu başlat')}
    ${stat('◷', 'purple', 'Toplam Odak Süresi', formatStudyTime(db.studyMinutes), `Bu hafta: ${formatStudyTime(weeklyMins)}`)}
    ${stat('✓', 'green', 'Tamamlanan Görev', `${doneCount} / ${todayTasks.length}`, `${Math.max(0, todayTasks.length - doneCount)} görev kaldı`)}
    ${stat('▥', 'blue', 'Son Deneme Neti', `${String(lastExam.total).replace('.', ',')} net`, `${lastExam.diff} değişim`)}
  </section>
  <section class="grid dashboard-layout" style="margin-top:18px">
    <div class="grid">
      <article class="card hero-card">
        <div class="card-head"><div><h3>Haftalık Odak Hedefi</h3><p>${weeklyMins} / ${weeklyTarget} dk • %${weeklyPct} tamamlandı</p></div><span class="pill" style="background:rgba(255,255,255,.16);color:#fff">${streak} Gün Seri</span></div>
        <h2 style="margin:4px 0 8px;font-size:22px">Çalışma planını düzenli takip et.</h2>
        <div style="background:rgba(255,255,255,.22);height:8px;border-radius:99px;overflow:hidden;margin:10px 0 12px;">
          <div style="width:${weeklyPct}%;height:100%;background:#fff;border-radius:99px;"></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">
          <button class="btn" data-action="add-exam">+ Deneme Sonucu Gir</button>
          <button class="btn" style="background:rgba(255,255,255,.18);color:#fff" data-page-go="mistake-book">✎ Yanlış Soru Defteri</button>
        </div>
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Görevlerim</h3><p>Atanan ve eklediğin görevler</p></div><button class="link-btn" data-page-go="tasks">Tümünü gör</button></div>
        <div class="task-list">
          ${todayTasks.length ? todayTasks.map(t => `
            <label class="task">
              <input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}>
              <span class="task-copy"><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.detail)}</small></span>
              <span class="task-tag">${escapeHtml(t.tag)}</span>
            </label>`).join('') : `<div class="empty-state"><p>Henüz görev eklenmedi. Yukarıdan ilk görevini ekleyebilirsin.</p></div>`}
        </div>
      </article>
    </div>
    <div class="grid">
      <article class="card">
        <div class="card-head"><div><h3>Pomodoro</h3><p>En az 1 dakika çalışılan oturumlar kaydedilir</p></div></div>
        ${pomodoroBlock()}
      </article>
      <article class="card">
        <div class="card-head"><div><h3>Son Eğitmen Notları</h3><p>${db.coachNotes.length} kayıtlı not</p></div><button class="link-btn" data-page-go="coach-notes">Tümü</button></div>
        ${db.coachNotes.length ? db.coachNotes.slice(0, 2).map(n => `
          <div style="padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;">
            <strong style="font-size:12px">${escapeHtml(n.author)} • ${escapeHtml(n.date)}</strong>
            <p style="font-size:12px;color:var(--muted);margin:4px 0 0;line-height:1.5">${escapeHtml(n.text)}</p>
          </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz eğitmen notu bulunmuyor.</p>'}
      </article>
    </div>
  </section>`;
};

// --- VELİ PANELİ ---
const parentDashboard = () => {
  const hasApprovedStudent = db.linkedStudents && db.linkedStudents.length > 0;
  const pendingList = db.pendingApprovalStudents || [];
  const doneCount = db.tasks.filter(t => t.done).length;
  const lastExam = db.exams[0] || null;
  const streak = calculateStudyStreak(db.studySessions);

  const pendingInfoHtml = pendingList.length > 0 ? `
    <article class="card" style="margin-bottom:18px;border:1px solid #ffd8a8;background:#fff9f0;">
      <div class="card-head" style="margin-bottom:6px">
        <div><h3>Öğrenci Onayı Bekleyen İstekler</h3><p>Öğrenci kendi panelinden onay verdiğinde verileri otomatik açılacaktır.</p></div>
      </div>
      ${pendingList.map(p => `<div style="font-size:12px;padding:6px 0;">• <strong>${escapeHtml(p.student_name)}</strong> — <span class="pill orange">Onay Bekliyor</span>        ${(db.notebooks && db.notebooks.length) ? `
          <div style="display:flex;gap:8px;align-items:center;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line);">
            <select id="saveToNbSelect_${q.id}" style="font-size:11.5px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);">
              ${db.notebooks.map(nb => `<option value="${nb.id}">${escapeHtml(nb.title)}</option>`).join('')}
            </select>
            <button class="btn" style="padding:5px 10px;font-size:11.5px;" data-save-q-to-nb="${q.id}">📓 Deftere Kaydet</button>
          </div>` : ''}
      </div>`).join('')}
    </article>` : '';

  const studentSelectorHtml = hasApprovedStudent ? `
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:18px;background:#fff;padding:12px 16px;border-radius:16px;border:1px solid var(--line);">
      <span style="font-size:12px;font-weight:700;color:var(--muted);">Onaylı Öğrenci:</span>
      <select id="parentStudentSelect" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-weight:700;">
        ${db.linkedStudents.map(s => `<option value="${s.id}" ${s.id === db.activeStudentId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
      </select>
      <button class="btn btn-light" style="padding:7px 12px;font-size:12px" id="refreshParentDataBtn">↻ Yenile</button>
      <button class="btn btn-light" style="padding:7px 12px;font-size:12px" data-action="export-report">📄 Haftalık Rapor</button>
      <button class="btn btn-primary" style="padding:7px 12px;font-size:12px;margin-left:auto" data-action="link-student">+ Öğrenci Bağla</button>
    </div>` : '';

  if (!hasApprovedStudent) {
    return `
    ${intro('Veli Takip Paneli', 'Öğrencinizin e-posta adresini bağlayarak onay sonrası çalışma süresini, deneme netlerini ve eğitmen notlarını izleyin.', '<button class="btn btn-primary" data-action="link-student">+ Öğrenci Bağla</button>')}
    ${pendingInfoHtml}
    <article class="card empty-state">
      <div class="empty-icon">♙</div>
      <h3>Henüz onaylanmış bir öğrenci hesabınız yok</h3>
      <p>Öğrencinizin kayıt olduğu e-posta adresini girerek bağlantı isteği gönderin; öğrenci onayladığında tüm verileri bu ekrana yansıyacaktır.</p>
      <button class="btn btn-primary" data-action="link-student">+ Öğrenci E-Postası ile İstek Gönder</button>
    </article>`;
  }

  return `
  ${intro(`${db.activeStudentName} — Gelişim Özeti`, 'Öğrencinizin odak süreleri, görevleri, deneme sonuçları ve eğitmen notları.', '<button class="btn btn-light" data-page-go="tutoring">★ Özel Ders İlanları</button>')}
  ${pendingInfoHtml}
  ${studentSelectorHtml}
  <section class="grid grid-4">
    ${stat('◷', 'purple', 'Toplam Çalışma', formatStudyTime(db.studyMinutes), `${streak} günlük seri`)}
    ${stat('✓', 'green', 'Görev Tamamlama', `${doneCount} / ${db.tasks.length}`, db.tasks.length ? `%${Math.round((doneCount / db.tasks.length) * 100)} başarı` : 'Henüz görev yok')}
    ${stat('▥', 'orange', 'Son Deneme Neti', lastExam ? `${String(lastExam.total).replace('.', ',')} net` : 'Girilmedi', lastExam ? `${lastExam.name} (${lastExam.diff})` : 'Sonuç bekleniyor')}
    ${stat('✎', 'blue', 'Eğitmen Notu', `${db.coachNotes.length} not`, 'Güncel değerlendirme')}
  </section>

  <section class="grid grid-2" style="margin-top:18px">
    <article class="card">
      <div class="card-head"><div><h3>Öğrencinin Görevleri</h3><p>Tamamlama durumu</p></div></div>
      <div class="task-list">
        ${db.tasks.length ? db.tasks.map(t => `
          <div class="task">
            <span class="pill ${t.done ? 'green' : 'orange'}">${t.done ? '✓ Tamamlandı' : 'Devam Ediyor'}</span>
            <span class="task-copy"><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.detail)}</small></span>
            <span class="task-tag">${escapeHtml(t.tag)}</span>
          </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Öğrenciye ait kayıtlı görev bulunmuyor.</p>'}
      </div>
    </article>

    <article class="card">
      <div class="card-head"><div><h3>Eğitmen Değerlendirme Notları</h3><p>Paylaşılan geri bildirimler</p></div></div>
      ${db.coachNotes.length ? `<div class="timeline">${db.coachNotes.map(n => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div class="timeline-copy"><strong>${escapeHtml(n.author)} • ${escapeHtml(n.date)}</strong><p>${escapeHtml(n.text)}</p></div>
                ${(db.notebooks && db.notebooks.length) ? `
          <div style="display:flex;gap:8px;align-items:center;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line);">
            <select id="saveToNbSelect_${q.id}" style="font-size:11.5px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);">
              ${db.notebooks.map(nb => `<option value="${nb.id}">${escapeHtml(nb.title)}</option>`).join('')}
            </select>
            <button class="btn" style="padding:5px 10px;font-size:11.5px;" data-save-q-to-nb="${q.id}">📓 Deftere Kaydet</button>
          </div>` : ''}
      </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Eğitmen henüz not eklemedi.</p>'}
    </article>
  </section>

  <article class="card" style="margin-top:18px">
    <div class="card-head"><div><h3>Deneme Sonuçları Geçmişi</h3><p>Kayıtlı ${db.exams.length} deneme sonucu</p></div><button class="link-btn" data-page-go="exams">Grafik & Detay →</button></div>
    ${db.exams.length ? `
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam Net</th><th>Değişim</th></tr></thead><tbody>
      ${db.exams.map(e => `<tr><td><strong>${escapeHtml(e.name)}</strong></td><td>${escapeHtml(e.date)}</td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td><td><span class="pill ${e.tone}">${escapeHtml(e.diff)}</span></td></tr>`).join('')}
      </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz deneme sonucu girilmemiş.</p>'}
  </article>`;
};

// --- KOÇ & ÖĞRETMEN PANELİ ---
const coachDashboard = () => {
  const pendingReqs = (db.tutoringRequests || []).filter(r => r.status === 'Bekliyor');
  return `
  ${intro(`Hoş geldin ${state.userName}`, 'Özel ders ilanlarını yönet, gelen talepleri onayla ve öğrencilerinin gelişimini takip et.', '<button class="btn btn-light" data-action="new-tutoring">★ Özel Ders İlanı Ver</button><button class="btn btn-primary" data-page-go="assignments">+ Öğrenciye Ödev / Deneme Gir</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Onaylı Öğrencilerim', `${db.approvedStudents.length}`, 'Aktif takip edilen')}
    ${stat('★', 'green', 'Bekleyen Başvurular', `${pendingReqs.length}`, 'Onay bekleyen talep')}
    ${stat('?', 'orange', 'Soru Havuzu', `${(db.questions || []).filter(q => !q.answer_text).length} bekliyor`, 'Çözüm bekleyen soru')}
    ${stat('✉', 'blue', 'Mesajlar', `${db.messages.length}`, 'Veli & öğrenci iletişimi')}
  </section>
  <section class="grid grid-2" style="margin-top:18px">
    <article class="card">
      <div class="card-head"><div><h3>Onaylı Öğrencilerim</h3><p>İlerleme detayı ve hızlı işlemler</p></div><button class="link-btn" data-page-go="students">İlerlemeyi Gör</button></div>
      ${db.approvedStudents.length ? `
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci</th><th>Durum</th><th>Hızlı İşlem</th></tr></thead><tbody>
        ${db.approvedStudents.map(s => `
          <tr>
            <td><strong>${escapeHtml(s.name)}</strong></td>
            <td><span class="pill green">${escapeHtml(s.status)}</span></td>
            <td style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-light" style="padding:6px 10px;font-size:12px" data-view-student="${s.id}">İlerleme</button>
              <button class="btn btn-light" style="padding:6px 10px;font-size:12px" data-chat-with="${s.id}" data-chat-name="${escapeHtml(s.name)}">✉ Mesaj</button>
              <button class="btn btn-primary" style="padding:6px 10px;font-size:12px" data-manage-student="${s.id}">Ödev / Deneme</button>
            </td>
          </tr>`).join('')}
        </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz onaylanmış öğrenciniz yok. Özel Ders & Talepler sekmesinden gelen başvuruları onaylayabilirsiniz.</p>'}
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Son Yazdığım Değerlendirme Notları</h3><p>${db.coachNotes.length} kayıtlı not</p></div><button class="link-btn" data-page-go="coach-notes">Yeni Not Yaz</button></div>
      ${db.coachNotes.length ? db.coachNotes.slice(0, 3).map(n => `
        <div style="padding:10px;border:1px solid var(--line);border-radius:12px;margin-bottom:8px;">
          <strong style="font-size:12px">${escapeHtml(n.author)} • ${escapeHtml(n.date)}</strong>
          <p style="font-size:12px;color:var(--muted);margin:4px 0 0">${escapeHtml(n.text)}</p>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz not eklenmedi.</p>'}
    </article>
  </section>`;
};

const adminDashboard = () => `
  ${intro('Yönetim Paneli', 'Platform verilerini ve ilanları yönetin.', '<button class="btn btn-primary" data-page-go="tutoring">★ İlanları Yönet</button>')}
  <section class="grid grid-4">
    ${stat('♙', 'purple', 'Sistem Durumu', 'Aktif', 'Bulut Veritabanı')}
    ${stat('★', 'blue', 'Aktif İlanlar', `${db.tutoringListings.length}`, 'Yayında')}
    ${stat('?', 'orange', 'Soru Havuzu', `${(db.questions || []).length}`, 'Toplam soru')}
    ${stat('✉', 'green', 'Mesajlar', `${db.messages.length}`, 'Kayıtlı mesaj')}
  </section>`;

// --- ÖZEL DERS SAYFASI (ARAMA ODAĞI KORUNAN RENDER) ---
function renderTutoringCardsHtml() {
  const canPost = state.role === 'teacher' || state.role === 'coach' || state.role === 'admin';
  const filtered = db.tutoringListings.filter(item => {
    const matchCat = state.tutorFilter === 'Tümü' || item.subject.toLowerCase().includes(state.tutorFilter.toLowerCase());
    const q = state.tutorSearch.trim().toLowerCase();
    const matchQuery = !q || item.subject.toLowerCase().includes(q) || item.teacher.toLowerCase().includes(q) || item.bio.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  if (!filtered.length) {
    return `
      <article class="card empty-state">
        <div class="empty-icon">★</div>
        <h3>İlan bulunamadı</h3>
        <p>${canPost ? 'Yukarıdaki butona tıklayarak yeni özel ders ilanı yayınlayabilirsiniz.' : 'Arama kriterlerinize uygun ilan bulunmuyor.'}</p>
      </article>`;
  }

  return `
    <section class="grid grid-3">
      ${filtered.map(item => {
        const isMyListing = item.teacherId === DB.currentUser?.id;
        return `
        <article class="card tutor-card">
          <div>
            <div class="card-head" style="margin-bottom:10px">
              <div style="display:flex;align-items:center;gap:10px">
                <span class="mini-avatar">${escapeHtml(item.teacher.slice(0, 2).toUpperCase())}</span>
                <div>
                  <h3>${escapeHtml(item.teacher)}</h3>
                  <p>${escapeHtml(item.role)}</p>
                </div>
              </div>
              <span class="pill purple">${escapeHtml(item.price)}</span>
            </div>
            <strong style="font-size:14px;display:block;margin-bottom:6px">${escapeHtml(item.subject)}</strong>
            <p style="font-size:12px;color:var(--muted);line-height:1.6;margin:0">${escapeHtml(item.bio)}</p>
            <div class="tutor-meta">
              <span class="pill blue">${escapeHtml(item.level)}</span>
              <span class="pill green">${escapeHtml(item.mode)}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px">
            ${isMyListing
              ? `<button class="btn btn-light" style="width:100%" data-delete-tutoring="${item.id}">İlanı Yayından Kaldır</button>`
              : `<button class="btn ${item.applied ? 'btn-light' : 'btn-primary'}" style="flex:1" data-apply-tutoring="${item.id}" ${item.applied ? 'disabled' : ''}>${item.applied ? '✓ Talep Gönderildi' : 'Özel Ders Talebi Gönder'}</button>
                 <button class="btn btn-light" data-chat-with="${item.teacherId}" data-chat-name="${escapeHtml(item.teacher)}" title="Eğitmene Mesaj At">✉</button>`
            }
          </div>
        </article>`;
      }).join('')}
    </section>`;
}

const tutoringPage = () => {
  const tutorsList = (db.tutors && db.tutors.length) ? db.tutors : [
    { id: 'demo-t1', name: 'Elif Yılmaz', subject: 'Matematik', city: 'İstanbul / Online', price: '650 TL / saat', bio: 'YKS & LGS Matematik, yeni nesil soru çözüm teknikleri ve birebir koçluk.', rating: '4.9' },
    { id: 'demo-t2', name: 'Mert Kaya', subject: 'Fizik', city: 'Online', price: '600 TL / saat', bio: 'AYT Fizik mekanik ve elektrik konularında görsel ve mantık odaklı dersler.', rating: '4.8' },
    { id: 'demo-t3', name: 'Selin Demir', subject: 'Türkçe', city: 'İstanbul / Online', price: '550 TL / saat', bio: 'Paragraf hızlandırma, dil bilgisi kampı ve düzenli deneme analizi.', rating: '4.9' },
    { id: 'demo-t4', name: 'Caner Öztürk', subject: 'İngilizce', city: 'Online', price: '600 TL / saat', bio: 'B2+ konuşma pratiği, YDT hazırlık ve akademik okuma stratejileri.', rating: '5.0' }
  ];
  const canPost = state.role === 'teacher' || state.role === 'coach' || state.role === 'admin';

  const incomingRequestsHtml = (canPost && db.tutoringRequests.length > 0) ? `
    <article class="card" style="margin-bottom:18px;border:1px solid #d4d4ff;">
      <div class="card-head">
        <div><h3>Gelen Özel Ders Talepleri (${db.tutoringRequests.length})</h3><p>Onayladığınız öğrenciler doğrudan Öğrencilerim listenize eklenir</p></div>
        <span class="pill purple">Güncel</span>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Öğrenci / Veli</th><th>Durum</th><th>İşlemler</th></tr></thead><tbody>
      ${db.tutoringRequests.map(req => `
        <tr>
          <td><strong>${escapeHtml(req.student_name)}</strong></td>
          <td><span class="pill ${req.status === 'Onaylandı' ? 'green' : req.status === 'Reddedildi' ? 'red' : 'orange'}">${escapeHtml(req.status)}</span></td>
          <td style="display:flex;gap:8px;flex-wrap:wrap;">
            ${req.status === 'Bekliyor' ? `
              <button class="btn btn-primary" style="padding:6px 12px;font-size:12px" data-approve-req="${req.id}">✓ Onayla</button>
              <button class="btn btn-light" style="padding:6px 12px;font-size:12px;color:#d63031" data-reject-req="${req.id}">✕ Reddet</button>
            ` : ''}
            ${req.status === 'Onaylandı' ? `<button class="btn btn-light" style="padding:6px 12px;font-size:12px" data-chat-with="${req.student_id}" data-chat-name="${escapeHtml(req.student_name)}">✉ Mesaj At</button>` : ''}
          </td>
        </tr>`).join('')}
      </tbody></table></div>
    </article>` : '';

  return `
  ${intro(
    canPost ? 'Özel Ders & Talep Yönetimi' : 'Özel Ders İlanları',
    canPost ? 'Yeni özel ders ilanı yayınlayın ve gelen öğrenci taleplerini yönetin.' : 'Eğitmenlerin yayınladığı özel ders ilanlarını inceleyin, başvurun veya mesaj gönderin.',
    canPost ? '<button class="btn btn-primary" data-action="new-tutoring">+ Yeni Özel Ders İlanı Ver</button>' : ''
  )}
  ${incomingRequestsHtml}
  <div class="filter-bar">
    <input id="tutorSearchInput" placeholder="Branş veya eğitmen ara..." value="${escapeHtml(state.tutorSearch)}" style="flex:1;min-width:200px">
    <select id="tutorFilterSelect">
      ${['Tümü', 'Matematik', 'Fen', 'Koçluk', 'Türkçe', 'İngilizce', 'LGS', 'YKS'].map(c => `<option value="${c}" ${state.tutorFilter === c ? 'selected' : ''}>${c}</option>`).join('')}
    </select>
  </div>
  <div id="tutoringCardsContainer">${renderTutoringCardsHtml()}</div>`;
};

function pomodoroBlock() {
  const m = String(Math.floor(state.timer / 60)).padStart(2, '0');
  const s = String(state.timer % 60).padStart(2, '0');
  return `
    <div class="pomodoro">
      <div class="timer-ring">
        <div class="timer-copy">
          <strong id="timerText">${m}:${s}</strong>
          <small id="timerMode">${escapeHtml(state.timerMode)}</small>
        </div>
      </div>
      <div class="timer-actions">
        <button class="btn btn-primary" id="timerToggle">${state.timerRunning ? 'Duraklat' : 'Başlat'}</button>
        <button class="btn btn-light" id="timerReset">Sıfırla</button>
      </div>
      <button class="btn btn-ghost" style="margin-top:12px;font-size:12px" id="logStudySessionBtn">✓ Tamamlanan Süreyi Kaydet</button>
    </div>`;
}

const tasksPage = () => {
  const totalDone = db.tasks.filter(t => t.done).length;
  const pct = db.tasks.length ? Math.round((totalDone / db.tasks.length) * 100) : 0;

  return `
  ${intro('Görevlerim', 'Görevleriniz hesabınıza kaydedilir ve onaylı veliniz tarafından izlenebilir.', '<button class="btn btn-primary" data-action="new-task">+ Yeni görev</button>')}
  <section class="grid grid-2">
    <article class="card">
      <div class="card-head"><div><h3>Tüm Görevler</h3><p>${db.tasks.length} görev</p></div><span class="pill purple">%${pct}</span></div>
      <div class="task-list">
        ${db.tasks.length ? db.tasks.map(t => `<label class="task"><input type="checkbox" data-toggle-task="${t.id}" ${t.done ? 'checked' : ''}><span class="task-copy"><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.detail)}</small></span><span class="task-tag">${escapeHtml(t.tag)}</span></label>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz görev eklenmedi.</p>'}
      </div>
    </article>
    <article class="card">
      <div class="card-head"><div><h3>Genel İlerleme</h3><p>${totalDone} / ${db.tasks.length} görev tamamlandı</p></div></div>
      ${progressRow('Tamamlanma oranı', pct, `%${pct}`)}
      <p style="font-size:12px;color:var(--muted);margin-top:16px;line-height:1.6">Tamamladığınız her görev bulut hesabınızda güncellenir.</p>
    </article>
  </section>`;
};

// --- YANLIŞ SORU DEFTERİ ---
const mistakeBookPage = () => {
  const mistakes = getMistakeBook();
  const solvedCount = mistakes.filter(m => m.solved).length;
  return `
  ${intro('Yanlış Soru Defteri', 'Denemelerde veya testlerde yanlış yaptığınız soruları konu etiketiyle kaydedin ve tekrar çözerek kapatın.')}
  <section class="grid dashboard-layout">
    <article class="card">
      <div class="card-head"><div><h3>Yeni Hata Kaydı Ekle</h3><p>Ders ve konu bazlı eksiklerinizi takip edin</p></div></div>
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
            <div><span class="pill purple">${escapeHtml(item.subject)}</span> <strong style="font-size:12px;margin-left:4px">${escapeHtml(item.topic)}</strong></div>
            <button class="btn ${item.solved ? 'btn-light' : 'btn-primary'}" style="padding:6px 10px;font-size:12px" data-toggle-mistake="${item.id}">${item.solved ? '✓ Tekrar Çözüldü' : 'Çözüldü İşaretle'}</button>
          </div>
          <p style="font-size:12px;color:var(--muted);margin:0;line-height:1.5">${escapeHtml(item.note)}</p>
                ${(db.notebooks && db.notebooks.length) ? `
          <div style="display:flex;gap:8px;align-items:center;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line);">
            <select id="saveToNbSelect_${q.id}" style="font-size:11.5px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);">
              ${db.notebooks.map(nb => `<option value="${nb.id}">${escapeHtml(nb.title)}</option>`).join('')}
            </select>
            <button class="btn" style="padding:5px 10px;font-size:11.5px;" data-save-q-to-nb="${q.id}">📓 Deftere Kaydet</button>
          </div>` : ''}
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

  const latest = normalizedExams[0] || { total: 0, tr: 0, mat: 0, fen: 0, diff: '+0,00' };
  const chartItems = [...normalizedExams].slice(0, 7).reverse();

  return `
  ${intro(
    isParent ? `${db.activeStudentName || 'Öğrenci'} — Deneme Sonuçları` : 'Deneme Sonuçları',
    'Sınav türüne göre (TYT 4Y=1D, LGS 3Y=1D) hesaplanan netlerinizi inceleyin.',
    !isParent ? '<button class="btn btn-primary" data-action="add-exam">+ Sonuç ekle</button>' : '<button class="btn btn-light" data-action="export-report">📄 Haftalık Rapor</button>'
  )}
  <section class="grid grid-4">
    ${stat('▥', 'purple', 'Son toplam net', String(latest.total).replace('.', ','), `${latest.diff} net değişim`)}
    ${stat('T', 'green', 'Türkçe neti', String(latest.tr).replace('.', ','), 'Son deneme')}
    ${stat('M', 'orange', 'Matematik neti', String(latest.mat).replace('.', ','), 'Son deneme')}
    ${stat('F', 'blue', 'Fen neti', String(latest.fen).replace('.', ','), 'Son deneme')}
  </section>

  ${chartItems.length > 0 ? `
    <article class="card" style="margin-top:18px">
      <div class="card-head"><div><h3>Net Gelişim Grafiği</h3><p>Son ${chartItems.length} denemenin toplam net karşılaştırması</p></div></div>
      <div class="week-chart">
        ${chartItems.map(item => {
          const heightPct = Math.min(100, Math.max(12, Math.round((Number(item.total) / 120) * 100)));
          return `
          <div class="bar-wrap">
            <div class="bar" style="height:${heightPct}%" data-value="${item.total} net"></div>
            <small>${escapeHtml(item.name.slice(0, 10))}</small>
          </div>`;
        }).join('')}
      </div>
    </article>` : ''}

  <article class="card" style="margin-top:18px">
    <div class="card-head"><div><h3>Deneme geçmişi</h3><p>Kayıtlı ${normalizedExams.length} deneme sonucu</p></div></div>
    ${normalizedExams.length ? `
      <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Tarih</th><th>Türkçe</th><th>Matematik</th><th>Fen</th><th>Toplam net</th><th>Değişim</th></tr></thead><tbody>
      ${normalizedExams.map(e => `<tr><td><strong>${escapeHtml(e.name)}</strong></td><td>${escapeHtml(e.date)}</td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td><td><span class="pill ${e.tone}">${escapeHtml(e.diff)}</span></td></tr>`).join('')}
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
  ${intro('Mesajlar', 'Eğitmen, veli ve öğrencilerle doğrudan uygulama içinden mesajlaşın.', '<button class="btn btn-light" id="refreshChatBtn">↻ Mesajları Yenile</button>')}
  <article class="card message-layout">
    <div class="conversation-list">
      ${partners.length ? partners.map(([pid, pname]) => `
        <div class="conversation ${state.activeChatUserId === pid ? 'active' : ''}" data-select-chat="${pid}" data-select-chat-name="${escapeHtml(pname)}" style="cursor:pointer">
          <span class="mini-avatar">${escapeHtml(pname.slice(0, 2).toUpperCase())}</span>
          <span class="conversation-copy"><strong>${escapeHtml(pname)}</strong><span>Sohbet</span></span>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted);padding:10px;">Henüz sohbet yok. Özel Ders İlanları sayfasından bir eğitmene ✉ ikonuyla mesaj başlatabilirsiniz.</p>'}
    </div>
    <div class="chat-pane">
      <div class="chat-head">
        <span class="mini-avatar">${escapeHtml((state.activeChatUserName || 'EC').slice(0, 2).toUpperCase())}</span>
        <div>
          <strong style="font-size:13px">${escapeHtml(state.activeChatUserName || 'Sohbet Seçin')}</strong>
          <small style="display:block;color:var(--green);font-size:11px;margin-top:2px">Aktif Sohbet</small>
        </div>
      </div>
      <div class="chat-messages" id="chatMessages">
        ${state.activeChatUserId
          ? (activeMsgs.length ? activeMsgs.map(m => `<div class="bubble ${m.sender_id === myId ? 'me' : ''}">${escapeHtml(m.content)}</div>`).join('') : '<p style="font-size:12px;color:var(--muted);text-align:center;margin-top:20px;">İlk mesajı göndererek sohbeti başlatın.</p>')
          : '<p style="font-size:12px;color:var(--muted);text-align:center;margin-top:20px;">Listeden bir kişi seçin veya Özel Ders İlanlarından bir eğitmene mesaj atın.</p>'}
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
  ${intro('Eğitmen Değerlendirme Notları', 'Öğrenci gelişimiyle ilgili notlar kaydedilir ve onaylı veli tarafından görüntülenir.')}
  <section class="grid ${canWrite ? 'dashboard-layout' : ''}">
    <article class="card">
      ${db.coachNotes.length ? `<div class="timeline">${db.coachNotes.map(n => `
        <div class="timeline-item">
          <span class="timeline-dot"></span>
          <div class="timeline-copy"><strong>${escapeHtml(n.author)} • ${escapeHtml(n.date)}</strong><p>${escapeHtml(n.text)}</p></div>
                ${(db.notebooks && db.notebooks.length) ? `
          <div style="display:flex;gap:8px;align-items:center;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line);">
            <select id="saveToNbSelect_${q.id}" style="font-size:11.5px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);">
              ${db.notebooks.map(nb => `<option value="${nb.id}">${escapeHtml(nb.title)}</option>`).join('')}
            </select>
            <button class="btn" style="padding:5px 10px;font-size:11.5px;" data-save-q-to-nb="${q.id}">📓 Deftere Kaydet</button>
          </div>` : ''}
      </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Henüz kayıtlı değerlendirme notu bulunmuyor.</p>'}
    </article>
    ${canWrite ? `
    <article class="card">
      <div class="card-head"><div><h3>Öğrenci İçin Yeni Not Ekle</h3><p>Öğrenci ve veli panelinde görünür</p></div></div>
      <div class="field" style="margin-bottom:10px">
        <label>Öğrenci Seçin</label>
        <select id="noteStudentSelect">
          ${db.approvedStudents.length
            ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')
            : '<option value="">Önce özel ders talebi onaylayın</option>'}
        </select>
      </div>
      <div class="field"><label>Gelişim Notu</label><textarea id="newNoteInput" placeholder="Öğrencinin haftalık performansı ve önerilerinizi yazın..."></textarea></div>
      <button class="btn btn-primary" style="width:100%;margin-top:14px" id="saveNoteBtn" ${!db.approvedStudents.length ? 'disabled' : ''}>Notu Kaydet</button>
    </article>` : ''}
  </section>`;
};

const pomodoroPage = () => `
  ${intro('Pomodoro Odak Sayacı', 'En az 1 dakika çalıştığınız oturumları tamamladığınızda çalışma sürenize işlenir.')}
  <section class="grid grid-2">
    <article class="card" style="min-height:420px;display:grid;place-items:center">${pomodoroBlock()}</article>
    <article class="card">
      <div class="card-head"><div><h3>Çalışma Geçmişi</h3><p>Toplam: ${formatStudyTime(db.studyMinutes)}</p></div></div>
      ${db.studySessions.length ? db.studySessions.slice(0, 8).map(s => `
        <div class="metric-row">
          <span>${new Date(s.created_at).toLocaleString('tr-TR')}</span>
          <strong>+${s.minutes} dakika</strong>
        </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz tamamlanmış Pomodoro oturumu yok. Sayacı başlatıp çalıştıktan sonra kaydedebilirsiniz.</p>'}
    </article>
  </section>`;


function analyzeStudentWeaknesses(examsList, questionsList) {
  const subjectStats = {};
  (examsList || []).forEach(ex => {
    const subj = ex.subject || ex.lesson || 'Genel';
    const net = Number(ex.net ?? ex.score ?? 0);
    if (!subjectStats[subj]) subjectStats[subj] = { totalNet: 0, count: 0, wrongQ: 0 };
    subjectStats[subj].totalNet += net;
    subjectStats[subj].count += 1;
  });

  (questionsList || []).forEach(q => {
    const subj = q.subject || 'Genel';
    if (!subjectStats[subj]) subjectStats[subj] = { totalNet: 0, count: 0, wrongQ: 0 };
    subjectStats[subj].wrongQ += 1;
  });

  return Object.entries(subjectStats).map(([subject, st]) => {
    const avgNet = st.count ? Number((st.totalNet / st.count).toFixed(1)) : null;
    const needsSupport = (avgNet !== null && avgNet < 12) || st.wrongQ >= 3;
    return { subject, avgNet, wrongQ: st.wrongQ, needsSupport };
  }).sort((a, b) => (b.wrongQ - a.wrongQ));
}

function renderGoalAndRadarWidget(isParentView = false) {
  const goalKey = `educoach_goal_${DB.currentUser?.id || 'guest'}`;
  const savedGoal = JSON.parse(localStorage.getItem(goalKey) || '{"targetSchool":"Hedef Üniversite / Lise","targetScore":"450+","streak":4}');
  const examsSource = isParentView ? (state.managedStudentData?.exams || []) : (db.exams || []);
  const questionsSource = isParentView ? (state.managedStudentData?.questions || []) : (db.questions || []);
  const weaknesses = analyzeStudentWeaknesses(examsSource, questionsSource);
  const weakSubjects = weaknesses.filter(w => w.needsSupport);

  return `
  <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap:16px; margin-bottom:18px;">
    <article class="card" style="background:linear-gradient(135deg,#eef2ff 0%,#ffffff 100%);border:1px solid #c7d2fe;">
      <div class="card-head">
        <div>
          <h3>🎯 ${isParentView ? 'Öğrenci Hedef & Çalışma Serisi' : 'Hedefim & Günlük Seri'}</h3>
          <p>${escapeHtml(savedGoal.targetSchool)} • Hedef: <strong>${escapeHtml(savedGoal.targetScore)}</strong></p>
        </div>
        <span style="background:#fef3c7;color:#92400e;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;">🔥 ${savedGoal.streak || 1} Gün Seri</span>
      </div>
      ${!isParentView ? `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <input id="goalSchoolInput" value="${escapeHtml(savedGoal.targetSchool)}" placeholder="Hedef Okul / Bölüm" style="flex:1;min-width:130px;font-size:12px;padding:6px 10px;border-radius:8px;border:1px solid var(--line);" />
        <input id="goalScoreInput" value="${escapeHtml(savedGoal.targetScore)}" placeholder="Hedef Puan/Net" style="width:95px;font-size:12px;padding:6px 10px;border-radius:8px;border:1px solid var(--line);" />
        <button class="btn btn-primary" id="saveGoalBtn" style="padding:6px 12px;font-size:12px;">Kaydet</button>
      </div>` : ''}
    </article>

    <article class="card" style="border-left:4px solid ${weakSubjects.length ? '#ef4444' : '#10b981'};">
      <div class="card-head">
        <div>
          <h3>📡 ${isParentView ? 'Veli Eksik Ders & Özel Ders Radarı' : 'Eksik Konu & Takviye Radarı'}</h3>
          <p>Deneme netleri ve çözülemeyen soru yoğunluğuna göre otomatik analiz</p>
        </div>
      </div>
      ${weakSubjects.length ? `
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${weakSubjects.map(w => `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-radius:10px;background:#fef2f2;border:1px solid #fecaca;">
              <div>
                <strong style="font-size:12.5px;color:#991b1b;">⚠️ ${escapeHtml(w.subject)}</strong>
                <div style="font-size:11px;color:#7f1d1d;">${w.avgNet !== null ? `Ort. Net: ${w.avgNet} • ` : ''}Havuzda ${w.wrongQ} takılınan soru</div>
              </div>
              <button class="btn" data-find-tutor-subject="${escapeHtml(w.subject)}" style="padding:5px 10px;font-size:11.5px;background:#fff;border-color:#fca5a5;color:#b91c1c;">👩‍🏫 Eğitmen Bul</button>
            </div>
          `).join('')}
        </div>
      ` : '<p style="font-size:12px;color:var(--muted);">Şu an kritik seviyede eksik ders görünmüyor. Deneme ve soru kaydı eklendikçe burası otomatik güncellenir.</p>'}
    </article>
  </div>`;
}

async function fetchNotebooks() {
  if (!DB.currentUser) return [];
  const { data } = await supabaseClient
    .from('notebooks')
    .select('*')
    .order('created_at', { ascending: false });
  return data || [];
}

async function fetchNotebookPages(notebookId) {
  if (!notebookId) return [];
  const { data } = await supabaseClient
    .from('notebook_pages')
    .select('*')
    .eq('notebook_id', notebookId)
    .order('created_at', { ascending: false });
  return data || [];
}

function extractYouTubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}

const notebooksPage = () => {
  const notebooks = db.notebooks || [];
  const activeNb = notebooks.find(n => n.id === state.activeNotebookId) || notebooks[0] || null;
  if (activeNb && state.activeNotebookId !== activeNb.id) {
    state.activeNotebookId = activeNb.id;
  }
  const pages = db.notebookPages || [];
  const shareCandidates = (db.tutors || []).filter(u => u.id !== db.user?.id);

  return `
  ${intro('Defterlerim & Not Kağıtları', 'Ders defterleri oluşturun, notlarınızı ve YouTube videolarınızı düzenleyin, isterseniz koçunuzla paylaşın.')}

  <div class="grid" style="grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap:18px; align-items:start;">
    <div style="display:flex;flex-direction:column;gap:16px;">
      <article class="card">
        <div class="card-head"><div><h3>Yeni Defter Oluştur</h3><p>Kişiye özel veya paylaşımlı ders defteri</p></div></div>
        <div class="form-grid" style="grid-template-columns:1fr;">
          <div class="field">
            <label>Defter Adı</label>
            <input id="nbTitle" placeholder="Örn: Matematik, TYT Fizik, Koç Notları..." />
          </div>
          <div class="field">
            <label>Kapak Rengi</label>
            <select id="nbColor">
              <option value="#6366f1">İndigo Mor</option>
              <option value="#0ea5e9">Okyanus Mavisi</option>
              <option value="#10b981">Zümrüt Yeşili</option>
              <option value="#f59e0b">Kehribar Turuncu</option>
              <option value="#ec4899">Gül Pembesi</option>
            </select>
          </div>
          <div class="field">
            <label>Paylaşım Durumu</label>
            <select id="nbShareMode">
              <option value="private">🔒 Kişiye Özel (Sadece Ben)</option>
              <option value="shared">🤝 Paylaşımlı (Seçtiğim Kişi Görebilir/Ekleyebilir)</option>
            </select>
          </div>
          <div class="field hidden" id="nbShareTargetWrap">
            <label>Kiminle Paylaşılsın?</label>
            <select id="nbShareTarget">
              ${shareCandidates.map(u => `<option value="${escapeHtml(u.id)}" data-name="${escapeHtml(u.name)}">${escapeHtml(u.name)} (${escapeHtml(u.subject || 'Kullanıcı')})</option>`).join('')}
            </select>
          </div>
        </div>
        <button class="btn btn-primary" style="margin-top:12px;width:100%;" id="createNotebookBtn">+ Defter Oluştur</button>
      </article>

      <article class="card">
        <div class="card-head"><div><h3>Defterlerim (${notebooks.length})</h3><p>Açmak için bir defter seçin</p></div></div>
        ${notebooks.length ? `<div style="display:flex;flex-direction:column;gap:8px;">
          ${notebooks.map(nb => {
            const isSelected = activeNb && activeNb.id === nb.id;
            return `
            <div data-select-nb="${nb.id}" style="cursor:pointer;padding:12px;border-radius:12px;border:2px solid ${isSelected ? nb.color : 'var(--line)'};background:${isSelected ? 'var(--bg-soft)' : '#fff'};display:flex;justify-content:space-between;align-items:center;">
              <div style="display:flex;align-items:center;gap:10px;">
                <span style="width:14px;height:14px;border-radius:4px;background:${escapeHtml(nb.color)};display:inline-block;"></span>
                <div>
                  <strong style="font-size:13px;">${escapeHtml(nb.title)}</strong>
                  <div style="font-size:11px;color:var(--muted);">${nb.is_shared ? `🤝 ${escapeHtml(nb.shared_with_name || 'Ortak')}` : '🔒 Kişiye Özel'}</div>
                </div>
              </div>
              ${nb.owner_id === DB.currentUser?.id ? `<button data-delete-nb="${nb.id}" title="Defteri Sil" style="background:none;border:none;color:var(--muted);cursor:pointer;font-size:14px;">🗑️</button>` : ''}
            </div>`;
          }).join('')}
        </div>` : '<p style="font-size:12px;color:var(--muted)">Henüz defter oluşturmadınız. Soldan ilk defterinizi açın!</p>'}
      </article>
    </div>

    <div style="grid-column: span 2; display:flex;flex-direction:column;gap:16px;">
      ${activeNb ? `
        <article class="card" style="border-top: 4px solid ${escapeHtml(activeNb.color)};">
          <div class="card-head">
            <div>
              <h3>📓 ${escapeHtml(activeNb.title)} — Yeni Not Kağıdı Ekle</h3>
              <p>${activeNb.is_shared ? `Ortak defter (${escapeHtml(activeNb.owner_name)} & ${escapeHtml(activeNb.shared_with_name || '')})` : 'Kişisel çalışma defteri'}</p>
            </div>
          </div>
          <div class="form-grid">
            <div class="field">
              <label>Not Kağıdı Başlığı</label>
              <input id="npTitle" placeholder="Örn: İkinci Dereceden Denklemler / Tekrar Notu" />
            </div>
            <div class="field">
              <label>YouTube Video Linki (İsteğe Bağlı)</label>
              <input id="npYoutube" placeholder="https://www.youtube.com/watch?v=..." />
            </div>
            <div class="field full">
              <label>Notlar & Yapılacaklar</label>
              <textarea id="npContent" rows="4" placeholder="- Bu konunun soru çözüm videosu izlenecek&#10;- Formül: Δ = b² - 4ac&#10;- Koçun çözdüğü soruyu tekrar çöz"></textarea>
            </div>
            <div class="field full">
              <label>✏️ Çizim & Karalama Tuvali (Tablet Kalemi / Parmak / Fare)</label>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
                <button type="button" class="btn" data-pen-color="#1e293b" style="padding:4px 10px;font-size:11.5px;">⚫ Siyah</button>
                <button type="button" class="btn" data-pen-color="#ef4444" style="padding:4px 10px;font-size:11.5px;">🔴 Kırmızı</button>
                <button type="button" class="btn" data-pen-color="#2563eb" style="padding:4px 10px;font-size:11.5px;">🔵 Mavi</button>
                <button type="button" class="btn" data-pen-color="#facc15" data-pen-size="14" style="padding:4px 10px;font-size:11.5px;">🟡 Fosforlu</button>
                <button type="button" class="btn" id="clearSketchBtn" style="padding:4px 10px;font-size:11.5px;">🧹 Temizle</button>
              </div>
              <canvas id="noteSketchCanvas" width="760" height="260" style="width:100%;height:260px;background:#ffffff;border:1.5px dashed var(--line);border-radius:12px;touch-action:none;cursor:crosshair;"></canvas>
            </div>
          </div>
          <button class="btn btn-primary" style="margin-top:12px;" id="addNotePageBtn">Not Kağıdını Kaydet</button>
        </article>

        <article class="card">
          <div class="card-head"><div><h3>Not Kağıtları (${pages.length})</h3><p>Defterdeki kayıtlı sayfalar ve kaydedilen sorular</p></div></div>
          ${pages.length ? `<div style="display:flex;flex-direction:column;gap:14px;">
            ${pages.map(p => {
              const ytId = extractYouTubeId(p.youtube_url);
              return `
              <div style="border:1px solid var(--line);border-radius:14px;padding:14px;background:#fffdf7;box-shadow:0 2px 6px rgba(0,0,0,0.03);">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <div>
                    <strong style="font-size:14px;">📝 ${escapeHtml(p.title)}</strong>
                    <span style="font-size:11px;color:var(--muted);margin-left:8px;">${escapeHtml(p.author_name)} • ${new Date(p.created_at).toLocaleDateString('tr-TR')}</span>
                  </div>
                  ${p.author_id === DB.currentUser?.id ? `<button data-delete-np="${p.id}" style="background:none;border:none;color:var(--muted);cursor:pointer;">Sil</button>` : ''}
                </div>
                ${p.image_url ? `
                  <div style="margin-bottom:10px;">
                    <a href="${escapeHtml(p.image_url)}" target="_blank" rel="noopener">
                      <img src="${escapeHtml(p.image_url)}" alt="Soru görseli" style="max-height:240px;max-width:100%;border-radius:10px;border:1px solid var(--line);" />
                    </a>
                  </div>` : ''}
                ${p.content_text ? `<pre style="white-space:pre-wrap;font-family:inherit;font-size:12.5px;line-height:1.65;margin:0 0 10px 0;color:var(--ink);">${escapeHtml(p.content_text)}</pre>` : ''}
                ${p.sketch_image_url ? `
                  <div style="margin-bottom:10px;background:#fff;padding:8px;border-radius:10px;border:1px solid var(--line);">
                    <div style="font-size:11px;color:var(--muted);margin-bottom:4px;">✏️ El Çizimi / Karalama:</div>
                    <img src="${escapeHtml(p.sketch_image_url)}" alt="Çizim" style="max-width:100%;max-height:260px;border-radius:8px;" />
                  </div>` : ''}
                ${ytId ? `
                  <div style="margin-top:8px;border-radius:12px;overflow:hidden;border:1px solid var(--line);max-width:480px;">
                    <iframe width="100%" height="240" src="https://www.youtube.com/embed/${ytId}" title="YouTube video" frameborder="0" allowfullscreen></iframe>
                  </div>` : (p.youtube_url ? `<a href="${escapeHtml(p.youtube_url)}" target="_blank" rel="noopener" style="font-size:12px;color:#4f46e5;">▶️ Videoyu Aç: ${escapeHtml(p.youtube_url)}</a>` : '')}
              </div>`;
            }).join('')}
          </div>` : '<p style="font-size:12px;color:var(--muted)">Bu defterde henüz not kağıdı yok. Yukarıdan ilk notunu ekleyebilir veya Soru Havuzu\'ndaki bir soruyu buraya kaydedebilirsin.</p>'}
        </article>
      ` : '<article class="card"><p style="font-size:13px;color:var(--muted)">Soldaki panelden yeni bir defter oluşturarak başlayabilirsin.</p></article>'}
    </div>
  </div>`;
};

const questionsPage = () => {
  const canAnswer = state.role === 'teacher' || state.role === 'coach' || state.role === 'admin';
  const list = db.questions || [];
  const mentors = tutorsList.filter(t => t.id !== DB.currentUser?.id);

  return `
  ${intro('Birebir Soru & Çözüm', 'Sorunuzu yalnızca seçtiğiniz koç veya branş eğitmeni görür ve özel olarak yanıtlar.')}
  ${state.role === 'student' ? `
    <article class="card" style="margin-bottom:18px">
      <div class="card-head"><div><h3>Eğitmene Özel Soru Sor</h3><p>Sorunuz ve fotoğrafınız yalnızca seçtiğiniz eğitmene iletilir</p></div></div>
      <div class="form-grid">
        <div class="field">
          <label>Ders</label>
          <select id="qSubject">
            <option value="Matematik">Matematik</option>
            <option value="Türkçe">Türkçe</option>
            <option value="Fen Bilimleri">Fen Bilimleri</option>
            <option value="İngilizce">İngilizce</option>
          </select>
        </div>
        <div class="field">
          <label>Soru Kime Sorulsun? (Eğitmen / Koç)</label>
          <select id="qRecipient">
            ${mentors.length
              ? mentors.map(m => `<option value="${escapeHtml(m.id)}" data-subject="${escapeHtml(m.subject || '')}" data-name="${escapeHtml(m.name)}">${escapeHtml(m.name)} (${escapeHtml(m.subject || 'Eğitmen')})</option>`).join('')
              : '<option value="">Sistemde kayıtlı eğitmen bulunamadı</option>'}
          </select>
        </div>
        <div class="field full">
          <label>Soru Fotoğrafı (İsteğe Bağlı)</label>
          <input type="file" id="qImageInput" accept="image/*" style="padding:7px;" />
        </div>
        <div class="field full hidden" id="qImagePreviewWrap">
          <img id="qImagePreview" alt="Soru önizleme" style="max-height:220px;width:auto;border-radius:12px;border:1px solid var(--line);object-fit:contain;" />
        </div>
        <div class="field full"><label>Soru Metni / Açıklama</label><textarea id="qText" placeholder="Çözemediğiniz soruyu veya takıldığınız noktayı yazın..."></textarea></div>
      </div>
      <button class="btn btn-primary" style="margin-top:12px" id="submitQuestionBtn">Soruyu Eğitmene Gönder</button>
    </article>` : ''}
  <article class="card">
    <div class="card-head"><div><h3>Özel Sorularım ve Çözümler (${list.length})</h3><p>Yalnızca sizin ve ilgili eğitmenin görebildiği sorular</p></div></div>
    ${list.length ? `<div class="grid">${list.map(q => `
      <div class="question-card" style="grid-template-columns:1fr;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <div>
            <strong>${escapeHtml(q.student_name)}</strong> → <strong>${escapeHtml(q.recipient_name || 'Eğitmen')}</strong> • <span class="pill purple">${escapeHtml(q.subject)}</span>
          </div>
          <span class="pill ${q.answer_text ? 'green' : 'orange'}">${q.answer_text ? '✓ Çözüldü' : 'Çözüm Bekliyor'}</span>
        </div>
        ${q.image_url ? `
          <div>
            <a href="${escapeHtml(q.image_url)}" target="_blank" rel="noopener">
              <img src="${escapeHtml(q.image_url)}" alt="Soru görseli" style="max-height:260px;max-width:100%;border-radius:12px;border:1px solid var(--line);object-fit:contain;cursor:zoom-in;" />
            </a>
          </div>` : ''}
        <p style="font-size:12px;margin:0;line-height:1.6">${escapeHtml(q.question_text)}</p>
        ${q.answer_text
          ? `<div style="background:var(--green-soft);padding:10px 12px;border-radius:12px;font-size:12px;"><strong>${escapeHtml(q.answered_by)} Çözümü:</strong> ${escapeHtml(q.answer_text)}</div>`
          : (canAnswer ? `<div style="display:flex;gap:8px;"><input id="ansInput_${q.id}" placeholder="Çözüm açıklamasını yazın..." style="flex:1;border:1px solid var(--line);border-radius:10px;padding:8px 10px;"><button class="btn btn-primary" style="padding:8px 14px;font-size:12px" data-answer-q="${q.id}">Yanıtla</button></div>` : '')
        }
              ${(db.notebooks && db.notebooks.length) ? `
          <div style="display:flex;gap:8px;align-items:center;margin-top:4px;padding-top:8px;border-top:1px dashed var(--line);">
            <select id="saveToNbSelect_${q.id}" style="font-size:11.5px;padding:5px 8px;border-radius:8px;border:1px solid var(--line);">
              ${db.notebooks.map(nb => `<option value="${nb.id}">${escapeHtml(nb.title)}</option>`).join('')}
            </select>
            <button class="btn" style="padding:5px 10px;font-size:11.5px;" data-save-q-to-nb="${q.id}">📓 Deftere Kaydet</button>
          </div>` : ''}
      </div>`).join('')}</div>` : '<p style="font-size:12px;color:var(--muted)">Henüz size özel soru bulunmuyor.</p>'}
  </article>`;
};

const notificationsPage = () => `
  ${intro('Profil & Hesap Ayarları', 'Profil bilgilerinizi güncelleyin veya hesabınızı yönetin.')}
  <article class="card">
    <div class="grid">
      <div class="form-grid" style="padding-bottom:16px;border-bottom:1px solid var(--line)">
        <div class="field"><label>Ad Soyad</label><input id="profileNameInput" value="${escapeHtml(state.userName)}"></div>
        <div class="field"><label>E-posta</label><input value="${escapeHtml(DB.currentUser?.email || '')}" disabled></div>
        <div class="field full"><button class="btn btn-primary" style="width:fit-content" id="updateProfileBtn">Profil Bilgilerimi Güncelle</button></div>
      </div>
      <div class="question-card"><div class="question-thumb">☁️</div><div class="question-copy"><strong>Bulut Senkronizasyonu Aktif</strong><small>Tüm görev, deneme, odak süresi ve veli-öğrenci verileri hesabınızla senkronize edilir.</small></div><span class="pill green">Aktif</span></div>
      <div class="question-card" style="border-color:#ffd6d6">
        <div class="question-thumb" style="background:#ffe5e5;color:#d63031">!</div>
        <div class="question-copy"><strong>Hesabı Kapat</strong><small>Profil kaydınızı siler ve cihazdaki yerel verileri temizler.</small></div>
        <button class="btn btn-light" style="color:#d63031;border-color:#ffb8b8" id="deleteAccountBtn">Profili Sil</button>
      </div>
    </div>
  </article>`;

// --- KOÇ/ÖĞRETMEN İÇİN ÖĞRENCİ DETAYLI İLERLEME SAYFASI ---
const studentsPage = () => {
  const hasStudents = db.approvedStudents.length > 0;
  const details = state.managedStudentData;
  const selectedStudent = db.approvedStudents.find(s => s.id === state.selectedManagedStudentId);

  return `
  ${intro('Öğrencilerim & Gelişim Takibi', 'Onaylı öğrencilerinizin odak süresini, görevlerini ve deneme sonuçlarını inceleyin.')}
  ${hasStudents ? `
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:18px;background:#fff;padding:12px 16px;border-radius:16px;border:1px solid var(--line);">
      <span style="font-size:12px;font-weight:700;color:var(--muted);">Öğrenci Seçin:</span>
      <select id="managedStudentDropdown" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-weight:700;">
        ${db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
      </select>
      ${selectedStudent ? `
        <button class="btn btn-light" style="padding:7px 12px;font-size:12px" data-chat-with="${selectedStudent.id}" data-chat-name="${escapeHtml(selectedStudent.name)}">✉ Mesaj Gönder</button>
        <button class="btn btn-primary" style="padding:7px 12px;font-size:12px;margin-left:auto" data-manage-student="${selectedStudent.id}">+ Ödev / Deneme Gir</button>
      ` : ''}
    </div>
    ${details ? `
      <section class="grid grid-3" style="margin-bottom:18px">
        ${stat('◷', 'purple', 'Toplam Odak Süresi', formatStudyTime(details.studyMinutes), `${details.sessions.length} oturum`)}
        ${stat('✓', 'green', 'Görev Durumu', `${details.tasks.filter(t => t.is_completed).length} / ${details.tasks.length}`, 'Tamamlanan görev')}
        ${stat('▥', 'orange', 'Son Deneme Neti', details.exams[0] ? `${details.exams[0].total} net` : 'Girilmedi', details.exams[0]?.exam_name || 'Kayıt yok')}
      </section>
      <section class="grid grid-2">
        <article class="card">
          <div class="card-head"><div><h3>Öğrencinin Görevleri</h3><p>${details.tasks.length} kayıtlı görev</p></div></div>
          <div class="task-list">
            ${details.tasks.length ? details.tasks.map(t => `
              <div class="task">
                <span class="pill ${t.is_completed ? 'green' : 'orange'}">${t.is_completed ? '✓ Tamamlandı' : 'Devam Ediyor'}</span>
                <span class="task-copy"><strong>${escapeHtml(t.title)}</strong><small>${escapeHtml(t.due_date || 'Günlük hedef')}</small></span>
                <span class="task-tag">${escapeHtml(t.subject || 'Genel')}</span>
              </div>`).join('') : '<p style="font-size:12px;color:var(--muted)">Henüz görev atanmamış.</p>'}
          </div>
        </article>
        <article class="card">
          <div class="card-head"><div><h3>Deneme Geçmişi</h3><p>${details.exams.length} deneme sonucu</p></div></div>
          ${details.exams.length ? `
            <div class="table-wrap"><table class="data-table"><thead><tr><th>Deneme</th><th>Türkçe</th><th>Mat</th><th>Fen</th><th>Toplam</th></tr></thead><tbody>
            ${details.exams.map(e => `<tr><td><strong>${escapeHtml(e.exam_name)}</strong></td><td>${e.tr}</td><td>${e.mat}</td><td>${e.fen}</td><td><strong>${e.total}</strong></td></tr>`).join('')}
            </tbody></table></div>` : '<p style="font-size:12px;color:var(--muted)">Henüz deneme sonucu girilmemiş.</p>'}
        </article>
      </section>
    ` : '<article class="card"><p style="font-size:12px;color:var(--muted)">Öğrenci verileri yükleniyor...</p></article>'}
  ` : '<article class="card empty-state"><p>Henüz onaylı öğrenciniz bulunmuyor. Özel Ders & Talepler sekmesinden gelen başvuruları onayladığınızda öğrencileriniz burada listelenir.</p></article>'}`;
};

const assignmentsPage = () => {
  const hasStudents = db.approvedStudents.length > 0;
  return `
  ${intro('Öğrenciye Ödev & Deneme Sonucu Gir', 'Atadığınız ödevler ve girdiğiniz deneme netleri öğrencinin ve velisinin paneline anında düşer.')}
  <section class="grid grid-2">
    <article class="card">
      <div class="card-head"><div><h3>Öğrenciye Görev / Ödev Ata</h3><p>Öğrencinin görev listesine eklenir</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>Öğrenci Seçin *</label>
          <select id="assignStudentSelect">
            ${hasStudents ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('') : '<option value="">Onaylı öğrenci bulunmuyor</option>'}
          </select>
        </div>
        <div class="field"><label>Ders</label><select id="assignSubject"><option>Matematik</option><option>Türkçe</option><option>Fen Bilimleri</option><option>İngilizce</option></select></div>
        <div class="field"><label>Son Tarih</label><input type="date" id="assignDueDate"></div>
        <div class="field full"><label>Ödev Başlığı *</label><input id="assignTitle" placeholder="Örn. Üslü ifadeler 40 soru çözülecek"></div>
      </div>
      <button class="btn btn-primary" style="margin-top:14px;width:100%" id="createAssignBtn" ${!hasStudents ? 'disabled' : ''}>Öğrenciye Ödev Ata</button>
    </article>

    <article class="card">
      <div class="card-head"><div><h3>Öğrenci Adına Deneme Sonucu Gir</h3><p>Sınav türüne göre doğru/yanlış sayısından net hesaplanır</p></div></div>
      <div class="form-grid">
        <div class="field full">
          <label>Öğrenci Seçin *</label>
          <select id="examStudentSelect">
            ${hasStudents ? db.approvedStudents.map(s => `<option value="${s.id}" ${s.id === state.selectedManagedStudentId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('') : '<option value="">Onaylı öğrenci bulunmuyor</option>'}
          </select>
        </div>
        <div class="field"><label>Sınav Türü *</label><select id="coachExamType"><option value="TYT">TYT (4 Yanlış 1 Doğru)</option><option value="LGS">LGS (3 Yanlış 1 Doğru)</option></select></div>
        <div class="field"><label>Deneme Adı *</label><input id="coachExamName" placeholder="Örn. Deneme 4"></div>
        <div class="field"><label>Türkçe Doğru</label><input type="number" min="0" max="40" id="coachTrC" placeholder="0"></div>
        <div class="field"><label>Türkçe Yanlış</label><input type="number" min="0" max="40" id="coachTrW" placeholder="0"></div>
        <div class="field"><label>Matematik Doğru</label><input type="number" min="0" max="40" id="coachMatC" placeholder="0"></div>
        <div class="field"><label>Matematik Yanlış</label><input type="number" min="0" max="40" id="coachMatW" placeholder="0"></div>
        <div class="field"><label>Fen Doğru</label><input type="number" min="0" max="20" id="coachFenC" placeholder="0"></div>
        <div class="field"><label>Fen Yanlış</label><input type="number" min="0" max="20" id="coachFenW" placeholder="0"></div>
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
  notebooks: { title: 'Defterlerim', render: notebooksPage },
  messages: { title: 'Mesajlar', render: messagesPage },
  notifications: { title: 'Profil & Hesap', render: notificationsPage },
  'coach-notes': { title: 'Eğitmen Notları', render: coachNotesPage },
  students: { title: 'Öğrencilerim', render: studentsPage },
  assignments: { title: 'Ödev & Deneme Girişi', render: assignmentsPage }
};

function bindTutoringCardEvents() {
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
    const container = document.getElementById('tutoringCardsContainer');
    if (container) {
      container.innerHTML = renderTutoringCardsHtml();
      bindTutoringCardEvents();
    }
  }));

  document.querySelectorAll('[data-delete-tutoring]').forEach(btn => btn.addEventListener('click', async () => {
    const id = Number(btn.dataset.deleteTutoring);
    const { error } = await supabaseClient.from('tutoring_listings').delete().eq('id', id);
    if (error) return showToast('İlan silinemedi: ' + error.message);
    db.tutoringListings = db.tutoringListings.filter(x => x.id !== id);
    DB.save(db);
    showToast('İlan yayından kaldırıldı.');
    const container = document.getElementById('tutoringCardsContainer');
    if (container) {
      container.innerHTML = renderTutoringCardsHtml();
      bindTutoringCardEvents();
    }
  }));

  document.querySelectorAll('[data-chat-with]').forEach(btn => btn.addEventListener('click', () => {
    state.activeChatUserId = btn.dataset.chatWith;
    state.activeChatUserName = btn.dataset.chatName;
    state.page = 'messages';
    renderApp();
  }));
}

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
      showToast('Veli bağlantısı onaylandı!');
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
    showToast('Öğrenci verileri güncellendi.');
    renderApp();
  });

  // Koç/Öğretmen: Öğrenci ilerleme detayını görüntüleme ve seçme
  const managedSel = document.getElementById('managedStudentDropdown');
  if (managedSel) managedSel.addEventListener('change', async (e) => {
    state.selectedManagedStudentId = e.target.value;
    state.managedStudentData = await fetchManagedStudentDetails(state.selectedManagedStudentId);
    renderApp();
  });

  document.querySelectorAll('[data-view-student]').forEach(btn => btn.addEventListener('click', async () => {
    state.selectedManagedStudentId = btn.dataset.viewStudent;
    state.managedStudentData = await fetchManagedStudentDetails(state.selectedManagedStudentId);
    state.page = 'students';
    renderApp();
  }));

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
    state.managedStudentData = await fetchManagedStudentDetails(studentId);
    showToast('Ödev öğrencinin listesine eklendi!');
  });

  // Koç/Öğretmen: Öğrenci Adına Deneme Sonucu Gir (LGS 3Y=1D / TYT 4Y=1D)
  const saveCoachExamBtn = document.getElementById('saveCoachExamBtn');
  if (saveCoachExamBtn) saveCoachExamBtn.addEventListener('click', async () => {
    const studentId = document.getElementById('examStudentSelect').value;
    const examType = document.getElementById('coachExamType').value;
    const name = document.getElementById('coachExamName').value.trim();
    if (!studentId || !name) return showToast('Lütfen öğrenci ve deneme adını girin.');

    const divisor = examType === 'LGS' ? 3 : 4;
    const maxTr = examType === 'LGS' ? 20 : 40;
    const maxMat = examType === 'LGS' ? 20 : 40;
    const maxFen = 20;

    const trRes = validateAndCalcNet(document.getElementById('coachTrC').value, document.getElementById('coachTrW').value, maxTr, divisor, 'Türkçe');
    if (trRes.error) return showToast(trRes.error);
    const matRes = validateAndCalcNet(document.getElementById('coachMatC').value, document.getElementById('coachMatW').value, maxMat, divisor, 'Matematik');
    if (matRes.error) return showToast(matRes.error);
    const fenRes = validateAndCalcNet(document.getElementById('coachFenC').value, document.getElementById('coachFenW').value, maxFen, divisor, 'Fen');
    if (fenRes.error) return showToast(fenRes.error);

    const total = +(trRes.net + matRes.net + fenRes.net).toFixed(2);
    if (total < 0) return showToast('Toplam net negatif olamaz.');

    const studentExams = (await fetchManagedStudentDetails(studentId))?.exams || [];
    const prevTotal = studentExams[0]?.total ?? total;
    const diffVal = +(total - prevTotal).toFixed(2);
    const diffStr = (diffVal >= 0 ? '+' : '') + String(diffVal).replace('.', ',');

    const { error } = await supabaseClient.from('exam_results').insert({
      student_id: studentId,
      exam_name: `${examType} - ${name}`,
      tr: trRes.net,
      mat: matRes.net,
      fen: fenRes.net,
      total: total,
      score: 0,
      diff: diffStr
    });
    if (error) return showToast('Deneme kaydedilemedi: ' + error.message);
    document.getElementById('coachExamName').value = '';
    state.managedStudentData = await fetchManagedStudentDetails(studentId);
    showToast(`Deneme kaydedildi! (Toplam Net: ${total})`);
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
    showToast('Değerlendirme notu kaydedildi!');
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
      showToast(item.solved ? 'Soru tekrar çözüldü olarak işaretlendi.' : 'Tekrar açık duruma alındı.');
      renderApp();
    }
  }));

  // Pomodoro Sayaç Olayları (Hilesiz Gerçek Geçen Süre Kontrolü)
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
          showToast('Pomodoro süresi tamamlandı! Süreyi kaydedebilirsiniz.');
          renderApp();
        }
      }, 1000);
    }
  });

  const timerReset = document.getElementById('timerReset');
  if (timerReset) timerReset.addEventListener('click', () => {
    clearInterval(state.timerId);
    state.timerRunning = false;
    state.timer = state.timerTotalSelected;
    renderApp();
  });

  const logStudySessionBtn = document.getElementById('logStudySessionBtn');
  if (logStudySessionBtn) logStudySessionBtn.addEventListener('click', async () => {
    const elapsedSeconds = state.timerTotalSelected - state.timer;
    const elapsedMins = Math.floor(elapsedSeconds / 60);
    if (elapsedMins < 1) {
      return showToast('En az 1 dakika odaklandıktan sonra süreyi kaydedebilirsiniz.');
    }
    const { error } = await supabaseClient.from('study_sessions').insert({
      student_id: DB.currentUser.id,
      minutes: elapsedMins
    });
    if (error) return showToast('Oturum kaydedilemedi: ' + error.message);
    clearInterval(state.timerId);
    state.timerRunning = false;
    state.timer = state.timerTotalSelected;
    db = await DB.fetchCloudData();
    showToast(`+${elapsedMins} dakika çalışma sürenize eklendi!`);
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

  // Özel ders arama & filtre (Odak kaybı olmadan sadece kartları günceller)
  const searchInp = document.getElementById('tutorSearchInput');
  if (searchInp) searchInp.addEventListener('input', e => {
    state.tutorSearch = e.target.value;
    const container = document.getElementById('tutoringCardsContainer');
    if (container) {
      container.innerHTML = renderTutoringCardsHtml();
      bindTutoringCardEvents();
    }
  });
  const filterSel = document.getElementById('tutorFilterSelect');
  if (filterSel) filterSel.addEventListener('change', e => {
    state.tutorFilter = e.target.value;
    const container = document.getElementById('tutoringCardsContainer');
    if (container) {
      container.innerHTML = renderTutoringCardsHtml();
      bindTutoringCardEvents();
    }
  });

  bindTutoringCardEvents();

  // EĞİTMEN TALEP ONAYLAMA & REDDETME
  document.querySelectorAll('[data-approve-req]').forEach(btn => btn.addEventListener('click', async () => {
    const reqId = Number(btn.dataset.approveReq);
    const { error } = await supabaseClient
      .from('tutoring_requests')
      .update({ status: 'Onaylandı' })
      .eq('id', reqId);

    if (!error) {
      db = await DB.fetchCloudData();
      if (db.approvedStudents?.length > 0 && !state.selectedManagedStudentId) {
        state.selectedManagedStudentId = db.approvedStudents[0].id;
        state.managedStudentData = await fetchManagedStudentDetails(state.selectedManagedStudentId);
      }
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

  // SOHBET SEÇİMİ VE MESAJ GÖNDERME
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

const qImageInput = document.getElementById('qImageInput');
  if (qImageInput) qImageInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    const wrap = document.getElementById('qImagePreviewWrap');
    const preview = document.getElementById('qImagePreview');
    if (file && wrap && preview) {
      preview.src = URL.createObjectURL(file);
      wrap.classList.remove('hidden');
    } else if (wrap) {
      wrap.classList.add('hidden');
    }
  });

     const saveGoalBtn = document.getElementById('saveGoalBtn');
  if (saveGoalBtn) saveGoalBtn.addEventListener('click', () => {
    const goalKey = `educoach_goal_${DB.currentUser?.id || 'guest'}`;
    const prev = JSON.parse(localStorage.getItem(goalKey) || '{"streak":4}');
    const targetSchool = document.getElementById('goalSchoolInput')?.value.trim() || 'Hedef Üniversite';
    const targetScore = document.getElementById('goalScoreInput')?.value.trim() || '450+';
    localStorage.setItem(goalKey, JSON.stringify({ ...prev, targetSchool, targetScore }));
    showToast('Hedeflerin güncellendi!');
    renderApp();
  });

  document.querySelectorAll('[data-find-tutor-subject]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.tutorFilter = btn.dataset.findTutorSubject;
      state.page = 'tutors';
      renderApp();
    });
  });

  const nbShareMode = document.getElementById('nbShareMode');
  if (nbShareMode) nbShareMode.addEventListener('change', (e) => {
    const wrap = document.getElementById('nbShareTargetWrap');
    if (wrap) wrap.classList.toggle('hidden', e.target.value !== 'shared');
  });

  const createNbBtn = document.getElementById('createNotebookBtn');
  if (createNbBtn) createNbBtn.addEventListener('click', async () => {
    const title = document.getElementById('nbTitle').value.trim();
    const color = document.getElementById('nbColor').value;
    const isShared = document.getElementById('nbShareMode').value === 'shared';
    const targetSel = document.getElementById('nbShareTarget');
    const sharedWithId = isShared ? (targetSel?.value || null) : null;
    const sharedWithName = isShared ? (targetSel?.selectedOptions?.[0]?.dataset?.name || null) : null;

    if (!title) return showToast('Lütfen defter adını yazın (Örn: Matematik).');
    const { data, error } = await supabaseClient.from('notebooks').insert({
      owner_id: DB.currentUser.id,
      owner_name: state.userName,
      title,
      color,
      is_shared: isShared,
      shared_with_id: sharedWithId,
      shared_with_name: sharedWithName
    }).select().single();

    if (error) return showToast('Defter oluşturulamadı: ' + error.message);
    db.notebooks = await fetchNotebooks();
    state.activeNotebookId = data.id;
    db.notebookPages = [];
    showToast(`"${title}" defteri oluşturuldu!`);
    renderApp();
  });

  document.querySelectorAll('[data-select-nb]').forEach(el => {
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-delete-nb]')) return;
      state.activeNotebookId = el.dataset.selectNb;
      db.notebookPages = await fetchNotebookPages(state.activeNotebookId);
      renderApp();
    });
  });

  document.querySelectorAll('[data-delete-nb]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const nbId = btn.dataset.deleteNb;
      await supabaseClient.from('notebooks').delete().eq('id', nbId);
      db.notebooks = await fetchNotebooks();
      state.activeNotebookId = db.notebooks[0]?.id || null;
      db.notebookPages = state.activeNotebookId ? await fetchNotebookPages(state.activeNotebookId) : [];
      showToast('Defter silindi.');
      renderApp();
    });
  });

  const sketchCanvas = document.getElementById('noteSketchCanvas');
  let hasSketch = false;
  if (sketchCanvas) {
    const ctx = sketchCanvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2.5;
    let drawing = false;

    const getPos = (e) => {
      const rect = sketchCanvas.getBoundingClientRect();
      const scaleX = sketchCanvas.width / rect.width;
      const scaleY = sketchCanvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY
      };
    };

    sketchCanvas.addEventListener('pointerdown', (e) => {
      drawing = true;
      hasSketch = true;
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
    });

    sketchCanvas.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
    });

    const stopDraw = () => { drawing = false; };
    sketchCanvas.addEventListener('pointerup', stopDraw);
    sketchCanvas.addEventListener('pointerleave', stopDraw);

    document.querySelectorAll('[data-pen-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        const isHighlighter = Boolean(btn.dataset.penSize);
        ctx.globalAlpha = isHighlighter ? 0.35 : 1.0;
        ctx.strokeStyle = btn.dataset.penColor;
        ctx.lineWidth = Number(btn.dataset.penSize || 2.5);
      });
    });

    const clearBtn = document.getElementById('clearSketchBtn');
    if (clearBtn) clearBtn.addEventListener('click', () => {
      ctx.clearRect(0, 0, sketchCanvas.width, sketchCanvas.height);
      hasSketch = false;
    });
  }

  const addNpBtn = document.getElementById('addNotePageBtn');
  if (addNpBtn) addNpBtn.addEventListener('click', async () => {
    const title = document.getElementById('npTitle').value.trim();
    const youtubeUrl = document.getElementById('npYoutube').value.trim();
    const contentText = document.getElementById('npContent').value.trim();
    if (!title && !contentText && !youtubeUrl && !hasSketch) {
      return showToast('Lütfen başlık, not, YouTube linki veya çizim ekleyin.');
    }

    const sketchDataUrl = (sketchCanvas && hasSketch) ? sketchCanvas.toDataURL('image/png') : null;

    const { error } = await supabaseClient.from('notebook_pages').insert({
      notebook_id: state.activeNotebookId,
      author_id: DB.currentUser.id,
      author_name: state.userName,
      title: title || 'Çalışma Notu',
      content_text: contentText,
      youtube_url: youtubeUrl || null,
      sketch_image_url: sketchDataUrl
    });
    if (error) return showToast('Not eklenemedi: ' + error.message);
    db.notebookPages = await fetchNotebookPages(state.activeNotebookId);
    showToast('Not kağıdı ve çizim deftere kaydedildi!');
    renderApp();
  });

  document.querySelectorAll('[data-delete-np]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await supabaseClient.from('notebook_pages').delete().eq('id', btn.dataset.deleteNp);
      db.notebookPages = await fetchNotebookPages(state.activeNotebookId);
      showToast('Not kağıdı silindi.');
      renderApp();
    });
  });

  document.querySelectorAll('[data-save-q-to-nb]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const qId = btn.dataset.saveQToNb;
      const nbId = document.getElementById(`saveToNbSelect_${qId}`)?.value;
      const q = (db.questions || []).find(item => String(item.id) === String(qId));
      if (!q || !nbId) return;

      const combinedText = `❓ Soru (${q.subject}):\n${q.question_text}\n\n✅ ${q.answered_by || 'Eğitmen'} Çözümü:\n${q.answer_text || 'Henüz yanıtlanmadı.'}`;
      const { error } = await supabaseClient.from('notebook_pages').insert({
        notebook_id: nbId,
        author_id: DB.currentUser.id,
        author_name: state.userName,
        title: `${q.subject} — Çözümlü Soru Kaydı`,
        content_text: combinedText,
        image_url: q.image_url || null
      });
      if (error) return showToast('Deftere kaydedilemedi: ' + error.message);
      if (state.activeNotebookId === nbId) {
        db.notebookPages = await fetchNotebookPages(nbId);
      }
      showToast('Soru ve çözümü seçtiğiniz deftere eklendi!');
    });
  });

  const submitQBtn = document.getElementById('submitQuestionBtn');
  if (submitQBtn) submitQBtn.addEventListener('click', async () => {
    const subject = document.getElementById('qSubject').value;
    const recipientSelect = document.getElementById('qRecipient');
    const recipientId = recipientSelect?.value;
    const recipientName = recipientSelect?.selectedOptions?.[0]?.dataset?.name || 'Eğitmen';
    const questionText = document.getElementById('qText').value.trim();
    const file = document.getElementById('qImageInput')?.files?.[0];

    if (!recipientId) {
      return showToast('Lütfen soruyu göndereceğiniz eğitmeni veya koçu seçin.');
    }
    if (!questionText && !file) {
      return showToast('Lütfen soru metni yazın veya soru fotoğrafı seçin.');
    }

    submitQBtn.disabled = true;
    submitQBtn.textContent = 'Gönderiliyor...';

    try {
      let imageUrl = null;
      if (file) {
        imageUrl = await uploadQuestionImage(file);
      }

      const { error } = await supabaseClient.from('questions_pool').insert({
        student_id: DB.currentUser.id,
        student_name: state.userName,
        recipient_id: recipientId,
        recipient_name: recipientName,
        subject,
        question_text: questionText || 'Görsel soru eklendi.',
        image_url: imageUrl
      });
      if (error) throw error;

      // Seçilen eğitmenin Mesajlar kutusuna da otomatik bildirim düş
      await supabaseClient.from('messages').insert({
        sender_id: DB.currentUser.id,
        sender_name: state.userName,
        receiver_id: recipientId,
        receiver_name: recipientName,
        content: `📐 Yeni ${subject} Sorusu Gönderildi: "${(questionText || 'Fotoğraflı soru').slice(0, 80)}" — Soru & Çözüm sekmesinden inceleyip yanıtlayabilirsiniz.`
      });

      db.questions = await fetchQuestionsPool();
  db.notebooks = await fetchNotebooks();
  db.notebookPages = db.notebooks[0] ? await fetchNotebookPages(db.notebooks[0].id) : [];
      showToast(`Sorunuz yalnızca ${recipientName} adlı eğitmene iletildi!`);
      renderApp();
    } catch (err) {
      showToast('Soru gönderilemedi: ' + err.message);
      submitQBtn.disabled = false;
      submitQBtn.textContent = 'Soruyu Eğitmene Gönder';
    }
  });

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
    if (!confirm('Hesabınızı ve tüm verilerinizi kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.')) return;
    if (!DB.currentUser) return;
    delAccBtn.disabled = true;
    delAccBtn.textContent = 'Siliniyor...';
    try {
      // Supabase Edge Function üzerinden Auth + tüm ilişkili tabloları kalıcı sil
     const { error: fnErr } = await supabaseClient.functions.invoke('bright-function');
      if (fnErr) {
        // Edge Function henüz kurulmadıysa yedek olarak profil satırını temizle
        await supabaseClient.from('profiles').delete().eq('id', DB.currentUser.id);
      }
      await supabaseClient.auth.signOut();
      window.localStorage.clear();
      showToast('Hesabınız ve tüm verileriniz kalıcı olarak silindi.');
      showLandingScreen();
    } catch (err) {
      showToast('Hesap silinirken hata oluştu: ' + err.message);
      delAccBtn.disabled = false;
      delAccBtn.textContent = 'Hesabımı Kalıcı Sil';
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
      openModal('Yeni Görev Ekle', 'Göreviniz hesabınıza kaydedilir', `
        <div class="form-grid">
          <div class="field full"><label>Görev Başlığı *</label><input id="mTaskTitle" placeholder="Örn. Kareköklü İfadeler 30 Soru"></div>
          <div class="field"><label>Ders</label><select id="mTaskTag"><option>Matematik</option><option>Türkçe</option><option>Fen</option><option>İngilizce</option></select></div>
          <div class="field"><label>Son Tarih</label><input type="date" id="mTaskDate"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTask">Kaydet</button>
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
        showToast('Görev kaydedildi!');
        renderApp();
      };
    } else if (act === 'add-exam') {
      openModal('Deneme Sonucu Ekle', 'Sınav türüne göre doğru/yanlış sayısından netiniz otomatik hesaplanır', `
        <div class="form-grid">
          <div class="field"><label>Sınav Türü *</label><select id="mExamType"><option value="TYT">TYT (4 Yanlış 1 Doğru)</option><option value="LGS">LGS (3 Yanlış 1 Doğru)</option></select></div>
          <div class="field"><label>Deneme Adı *</label><input id="mExamName" placeholder="Örn. Deneme 5"></div>
          <div class="field"><label>Türkçe Doğru</label><input type="number" min="0" max="40" id="mTrC" placeholder="0"></div>
          <div class="field"><label>Türkçe Yanlış</label><input type="number" min="0" max="40" id="mTrW" placeholder="0"></div>
          <div class="field"><label>Matematik Doğru</label><input type="number" min="0" max="40" id="mMatC" placeholder="0"></div>
          <div class="field"><label>Matematik Yanlış</label><input type="number" min="0" max="40" id="mMatW" placeholder="0"></div>
          <div class="field"><label>Fen Doğru</label><input type="number" min="0" max="20" id="mFenC" placeholder="0"></div>
          <div class="field"><label>Fen Yanlış</label><input type="number" min="0" max="20" id="mFenW" placeholder="0"></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveExam">Hesapla ve Kaydet</button>
      `);
      document.getElementById('mSaveExam').onclick = async () => {
        const examType = document.getElementById('mExamType').value;
        const name = document.getElementById('mExamName').value.trim();
        if (!name) return showToast('Lütfen deneme adını girin.');

        const divisor = examType === 'LGS' ? 3 : 4;
        const maxTr = examType === 'LGS' ? 20 : 40;
        const maxMat = examType === 'LGS' ? 20 : 40;
        const maxFen = 20;

        const trRes = validateAndCalcNet(document.getElementById('mTrC').value, document.getElementById('mTrW').value, maxTr, divisor, 'Türkçe');
        if (trRes.error) return showToast(trRes.error);
        const matRes = validateAndCalcNet(document.getElementById('mMatC').value, document.getElementById('mMatW').value, maxMat, divisor, 'Matematik');
        if (matRes.error) return showToast(matRes.error);
        const fenRes = validateAndCalcNet(document.getElementById('mFenC').value, document.getElementById('mFenW').value, maxFen, divisor, 'Fen');
        if (fenRes.error) return showToast(fenRes.error);

        const total = +(trRes.net + matRes.net + fenRes.net).toFixed(2);
        if (total < 0) return showToast('Toplam net negatif olamaz.');

        const prevTotal = db.exams[0]?.total ?? total;
        const diffVal = +(total - prevTotal).toFixed(2);
        const diffStr = (diffVal >= 0 ? '+' : '') + String(diffVal).replace('.', ',');

        const { error } = await supabaseClient.from('exam_results').insert({
          student_id: DB.currentUser.id,
          exam_name: `${examType} - ${name}`,
          tr: trRes.net,
          mat: matRes.net,
          fen: fenRes.net,
          total: total,
          score: 0,
          diff: diffStr
        });
        if (error) return showToast('Hata: ' + error.message);

        db = await DB.fetchCloudData();
        closeModal();
        showToast(`Deneme kaydedildi! Toplam Net: ${total}`);
        renderApp();
      };
    } else if (act === 'new-tutoring') {
      openModal('Yeni Özel Ders İlanı Yayınla', 'İlanınız öğrenci ve veli panellerinde yayınlanır', `
        <div class="form-grid">
          <div class="field full"><label>Ders / Branş Başlığı *</label><input id="mTutSubj" placeholder="Örn. TYT-AYT Matematik Birebir Koçluk"></div>
          <div class="field"><label>Seviye</label><select id="mTutLevel"><option>YKS (TYT-AYT)</option><option>LGS</option><option>Ara Sınıf</option></select></div>
          <div class="field"><label>Ders Türü</label><select id="mTutMode"><option>Online (Zoom)</option><option>Yüz Yüze</option><option>Hibrit</option></select></div>
          <div class="field full"><label>Saatlik Ücret (₺) *</label><input type="number" min="1" id="mTutPrice" placeholder="Örn. 500"></div>
          <div class="field full"><label>Açıklama *</label><textarea id="mTutBio" placeholder="Ders işleyişi ve deneyiminiz hakkında kısa bilgi..."></textarea></div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" id="mSaveTutoring">İlanı Yayınla</button>
      `);
      document.getElementById('mSaveTutoring').onclick = async () => {
        const subject = document.getElementById('mTutSubj').value.trim();
        const level = document.getElementById('mTutLevel').value;
        const mode = document.getElementById('mTutMode').value;
        const rawPrice = document.getElementById('mTutPrice').value.trim();
        const bio = document.getElementById('mTutBio').value.trim();
        const rateNum = Number(rawPrice);

        if (!subject || !bio) return showToast('Lütfen tüm alanları doldurun.');
        if (!rawPrice || Number.isNaN(rateNum) || rateNum <= 0) return showToast('Lütfen geçerli bir saatlik ücret (₺) girin.');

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
      openModal('Haftalık Öğrenci Gelişim Raporu', `${db.activeStudentName || state.userName} • ${new Date().toLocaleDateString('tr-TR')}`, `
        <div id="printableReport" style="display:grid;gap:12px;font-size:13px;">
          <div style="padding:12px;background:#f7f7ff;border-radius:12px;border:1px solid #d4d4ff;">
            <strong>Öğrenci:</strong> ${escapeHtml(db.activeStudentName || state.userName)}<br>
            <strong>Toplam Odak Süresi:</strong> ${formatStudyTime(db.studyMinutes)} (${db.studySessions.length} oturum)<br>
            <strong>Tamamlanan Görev:</strong> ${doneTasks} / ${db.tasks.length}<br>
            <strong>Son Deneme Neti:</strong> ${lastExam ? `${lastExam.total} net (${escapeHtml(lastExam.name)})` : 'Henüz girilmedi'}
          </div>
          <div>
            <strong>Son Eğitmen Değerlendirmesi:</strong>
            <p style="color:var(--muted);margin-top:4px;">${escapeHtml(db.coachNotes[0]?.text || 'Henüz değerlendirme notu girilmemiş.')}</p>
          </div>
        </div>
        <button class="btn btn-primary" style="width:100%;margin-top:16px" onclick="window.print()">🖨 Yazdır / PDF Olarak Kaydet</button>
      `);
    }
  }));
}

// Android fiziksel geri tuşu yönetimi (@capacitor/app)
document.addEventListener('DOMContentLoaded', () => {
  const CapApp = window.Capacitor?.Plugins?.App;
  if (!CapApp) return;

  CapApp.addListener('backButton', ({ canGoBack }) => {
    // 1. Açık modal varsa kapat
    const openModal = document.querySelector('.modal.active, .modal[style*="display: flex"], .modal[style*="display: block"]');
    if (openModal) {
      openModal.classList.remove('active');
      openModal.style.display = 'none';
      return;
    }

    // 2. Mobil yan menü açıksa kapat
    const sidebar = document.querySelector('.sidebar.open, .sidebar.active');
    if (sidebar) {
      sidebar.classList.remove('open', 'active');
      return;
    }

    // 3. Ana sekmede değilsek ilk sekmeye (Dashboard) dön
    const firstNav = document.querySelector('.nav-item');
    if (firstNav && !firstNav.classList.contains('active')) {
      firstNav.click();
      return;
    }

    // 4. Ana ekrandaysa uygulamayı arka plana al
    if (canGoBack) {
      window.history.back();
    } else {
      CapApp.minimizeApp();
    }
  });
});

// --- ÇEVRİMDIŞI BAĞLANTI TAKİBİ ---
function updateNetworkBanner() {
  const banner = document.getElementById('offlineBanner');
  const syncText = document.getElementById('syncStatusText');
  if (!navigator.onLine) {
    banner?.classList.remove('hidden');
    if (syncText) syncText.textContent = 'Çevrimdışı (Bağlantı Yok)';
  } else {
    banner?.classList.add('hidden');
    if (syncText) syncText.textContent = 'Hesap Bağlı';
  }
}
window.addEventListener('online', updateNetworkBanner);
window.addEventListener('offline', updateNetworkBanner);
document.addEventListener('DOMContentLoaded', updateNetworkBanner);

// --- ÇOCUK GÜVENLİĞİ: RAPORLA VE ENGELLE YARDIMCILARI ---
function getBlockedUsers() {
  try {
    return JSON.parse(localStorage.getItem('educoach_blocked_' + (DB.currentUser?.id || 'guest')) || '[]');
  } catch { return []; }
}

async function reportContent(targetType, targetId, targetUserId, reason) {
  if (!DB.currentUser) return;
  await supabaseClient.from('content_reports').insert({
    reporter_id: DB.currentUser.id,
    target_type: targetType,
    target_id: String(targetId),
    reported_user_id: targetUserId || null,
    reason: reason || 'Uygunsuz içerik bildirimi'
  });
  showToast('Bildiriminiz inceleme ekibine iletildi. Teşekkür ederiz.');
}

function blockUserLocally(userId) {
  if (!userId) return;
  const list = getBlockedUsers();
  if (!list.includes(userId)) {
    list.push(userId);
    localStorage.setItem('educoach_blocked_' + (DB.currentUser?.id || 'guest'), JSON.stringify(list));
  }
  showToast('Kullanıcı engellendi. Bu kullanıcıdan gelen içerikler gizlenecek.');
  renderApp();
}




window.addEventListener('unhandledrejection', (e) => {
  console.warn('EduCoach yakalanan asenkron uyarı:', e.reason);
});








// --- 3 KAPILI MİMARİ: ROLLER & MERKEZİ SINAV MÜFREDATI ---
const EXAM_CURRICULUM = {
  ilkokul: ['Türkçe', 'Matematik', 'Hayat Bilgisi', 'Fen Bilimleri', 'İngilizce'],
  ortaokul: ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'],
  lgs: ['Türkçe (20)', 'Matematik (20)', 'Fen Bilimleri (20)', 'T.C. İnkılap Tarihi (10)', 'Din Kültürü (10)', 'İngilizce (10)'],
  lise: ['Türk Dili ve Edebiyatı', 'Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Tarih', 'Coğrafya', 'İngilizce'],
  'yks-SAY': ['TYT Türkçe', 'TYT Matematik', 'TYT Fen', 'TYT Sosyal', 'AYT Matematik', 'AYT Geometri', 'AYT Fizik', 'AYT Kimya', 'AYT Biyoloji'],
  'yks-EA': ['TYT Türkçe', 'TYT Matematik', 'TYT Fen', 'TYT Sosyal', 'AYT Matematik', 'AYT Geometri', 'AYT Edebiyat', 'AYT Tarih-1', 'AYT Coğrafya-1'],
  'yks-SOZ': ['TYT Türkçe', 'TYT Matematik', 'TYT Fen', 'TYT Sosyal', 'AYT Edebiyat', 'AYT Tarih-1', 'AYT Coğrafya-1', 'AYT Tarih-2', 'AYT Coğrafya-2', 'AYT Felsefe Grubu'],
  'yks-DIL': ['TYT Türkçe', 'TYT Matematik', 'TYT Fen', 'TYT Sosyal', 'YDT Yabancı Dil'],
  kpss: ['Genel Yetenek - Türkçe', 'Genel Yetenek - Matematik', 'Genel Kültür - Tarih', 'Genel Kültür - Coğrafya', 'Genel Kültür - Vatandaşlık', 'Eğitim Bilimleri / Alan']
};

function getCurriculumSubjects() {
  const p = DB.currentProfile || {};
  const level = p.grade_level || 'yks';
  if (level === 'yks') {
    const track = p.exam_track || 'SAY';
    return EXAM_CURRICULUM[`yks-${track}`] || EXAM_CURRICULUM['yks-SAY'];
  }
  return EXAM_CURRICULUM[level] || EXAM_CURRICULUM['yks-SAY'];
}

if (typeof roleLabels !== 'undefined') {
  roleLabels.tutor = 'Özel Ders Eğitmeni';
  roleLabels.tutor_seeker = 'Özel Ders Öğrencisi';
  roleLabels.qa_student = 'Soru Havuzu Öğrencisi';
  roleLabels.qa_coach = 'Öğrenci Koçu & Çözücü';
  roleLabels.teacher = 'Okul Öğretmeni';
}

if (typeof menuConfig !== 'undefined') {
  menuConfig.tutor_seeker = [
    ['Özel Ders Pazaryeri'],
    ['tutoring', '★', 'Özel Ders İlanları'],
    ['messages', '✉', 'Mesajlarım'],
    ['notifications', '⚙', 'Profil & Hesap']
  ];
  menuConfig.tutor = [
    ['Eğitmen Paneli'],
    ['tutoring', '★', 'İlanlarım & Talepler'],
    ['messages', '✉', 'Mesajlarım'],
    ['notifications', '⚙', 'Profil & Özgeçmiş']
  ];
  menuConfig.qa_student = [
    ['Soru Çözüm Havuzu'],
    ['questions', '📸', 'Soru Sor & Havuz'],
    ['notebooks', '📓', 'Defterlerim'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Profil & Hesap']
  ];
  menuConfig.qa_coach = [
    ['Koç & Çözücü Paneli'],
    ['questions', '✍️', 'Soru Çözüm Havuzu'],
    ['notebooks', '📓', 'Ortak Defterler'],
    ['messages', '✉', 'Mesajlar'],
    ['notifications', '⚙', 'Koç Profilim']
  ];
}

// 3 Kapı Seçim Kontrolcüsü
const GATE_SUBROLES = {
  school: {
    badge: '🏫 OKUL TAKİP SİSTEMİ',
    roles: [
      { role: 'student', icon: '🎓', label: 'Öğrenci', desc: 'Ders, deneme, ödev ve defter takibi' },
      { role: 'parent', icon: '👨‍👩‍👧', label: 'Veli', desc: 'Öğrenci gelişim ve net izleme' },
      { role: 'teacher', icon: '👩‍🏫', label: 'Okul Öğretmeni', desc: 'Sınıf, ödev ve veli bilgilendirme' }
    ]
  },
  tutoring: {
    badge: '⭐ ÖZEL DERS PLATFORMU',
    roles: [
      { role: 'tutor_seeker', icon: '🔍', label: 'Özel Ders Alacağım', desc: 'Branş ve seviyeye göre hoca bul' },
      { role: 'tutor', icon: '📢', label: 'İlan Vereceğim', desc: 'Üniversiteli, mezun veya öğretmen ilanı' }
    ]
  },
  qa: {
    badge: '📸 SORU ÇÖZÜM & KOÇLUK',
    roles: [
      { role: 'qa_student', icon: '❓', label: 'Soru Soracağım', desc: 'YKS, LGS, KPSS ve mezun soru çözümü' },
      { role: 'qa_coach', icon: '🎓', label: 'Koç / Çözücü Başvurusu', desc: 'Üniversite öğrencisi soru çözüm başvurusu' }
    ]
  }
};

function selectAuthGate(gateKey) {
  const gateData = GATE_SUBROLES[gateKey];
  if (!gateData) return;
  document.getElementById('gateSelectorBox')?.classList.add('hidden');
  document.getElementById('authFormContainer')?.classList.remove('hidden');
  document.getElementById('selectedGateBadge').textContent = gateData.badge;
  document.getElementById('authGate').value = gateKey;

  const subWrap = document.getElementById('subRoleButtons');
  subWrap.innerHTML = gateData.roles.map((r, idx) => `
    <button type="button" class="sub-role-btn" data-pick-role="${r.role}" style="text-align:left;padding:10px 12px;border-radius:12px;border:2px solid ${idx === 0 ? '#5b5bd6' : '#e2e8f0'};background:${idx === 0 ? '#f5f5ff' : '#fff'};cursor:pointer;">
      <strong style="font-size:13px;display:block;color:#181b34;">${r.icon} ${r.label}</strong>
      <span style="font-size:11px;color:#667085;">${r.desc}</span>
    </button>
  `).join('');

  subWrap.querySelectorAll('[data-pick-role]').forEach(btn => {
    btn.addEventListener('click', () => {
      subWrap.querySelectorAll('[data-pick-role]').forEach(b => {
        b.style.borderColor = '#e2e8f0';
        b.style.background = '#fff';
      });
      btn.style.borderColor = '#5b5bd6';
      btn.style.background = '#f5f5ff';
      applySelectedSubRole(btn.dataset.pickRole);
    });
  });

  applySelectedSubRole(gateData.roles[0].role);
}

function applySelectedSubRole(role) {
  const roleInput = document.getElementById('authRole');
  if (roleInput) roleInput.value = role;

  const studentLevelWrap = document.getElementById('studentLevelWrap');
  const educatorWrap = document.getElementById('educatorWrap');
  const isStudentLike = ['student', 'tutor_seeker', 'qa_student'].includes(role);
  const isEducatorLike = ['teacher', 'tutor', 'qa_coach'].includes(role);

  if (studentLevelWrap) {
    studentLevelWrap.classList.toggle('hidden', !isStudentLike);
    studentLevelWrap.style.display = isStudentLike ? 'grid' : 'none';
  }
  if (educatorWrap) {
    educatorWrap.classList.toggle('hidden', !isEducatorLike);
    educatorWrap.style.display = isEducatorLike ? 'flex' : 'none';
  }
}

document.querySelectorAll('[data-select-gate]').forEach(card => {
  card.addEventListener('click', () => selectAuthGate(card.dataset.selectGate));
});

document.getElementById('changeGateBtn')?.addEventListener('click', () => {
  document.getElementById('authFormContainer')?.classList.add('hidden');
  document.getElementById('gateSelectorBox')?.classList.remove('hidden');
});

document.getElementById('authGradeLevel')?.addEventListener('change', (e) => {
  const yksWrap = document.getElementById('yksTrackWrap');
  if (yksWrap) {
    yksWrap.style.display = e.target.value === 'yks' ? 'block' : 'none';
  }
});


// --- ÖĞRENCİ: DERSLERİM & MÜFREDAT İLERLEME SAYFASI ---
const lessonsPage = () => {
  const subjects = getCurriculumSubjects();
  const profile = DB.currentProfile || {};
  const levelMap = {
    ilkokul: 'İlkokul (1 - 4. Sınıf)',
    ortaokul: 'Ortaokul (5 - 7. Sınıf)',
    lgs: 'LGS (8. Sınıf)',
    lise: 'Lise Ara Sınıf (9 - 11. Sınıf)',
    yks: `YKS (${profile.exam_track || 'SAY'})`,
    kpss: 'KPSS / DGS / ALES'
  };
  const activeLevelLabel = levelMap[profile.grade_level || 'yks'] || 'YKS';
  const progressKey = `educoach_lesson_prog_${DB.currentUser?.id || 'guest'}`;
  let savedProg = {};
  try { savedProg = JSON.parse(localStorage.getItem(progressKey) || '{}'); } catch (_) {}

  const myTeachers = db.myTeachers || [];

  return `
  ${intro('Derslerim & Müfredat Takibi', `${activeLevelLabel} müfredatınıza özel dersleriniz, konu ilerlemeniz ve bağlı okul öğretmenleriniz.`, '<button class="btn btn-light" data-page-go="notifications">⚙ Kademe / Alan Değiştir</button>')}

  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-bottom:18px;">
    ${subjects.map((subj, idx) => {
      const pct = Number(savedProg[subj] || 0);
      const colors = ['#5b5bd6', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
      const clr = colors[idx % colors.length];
      return `
      <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;background:${clr}18;color:${clr};">${escapeHtml(activeLevelLabel)}</span>
            <strong style="font-size:13px;color:${clr};">%${pct}</strong>
          </div>
          <h3 style="margin:0 0 6px;font-size:16px;">${escapeHtml(subj)}</h3>
          <div style="height:8px;background:#eef2f6;border-radius:99px;overflow:hidden;">
            <div style="width:${pct}%;height:100%;background:${clr};transition:.25s;"></div>
          </div>
        </div>
        <div style="display:flex;gap:8px;align-items:center;justify-content:space-between;padding-top:8px;border-top:1px solid var(--line);">
          <label style="font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:6px;">
            İlerleme:
            <select data-lesson-prog="${escapeHtml(subj)}" style="padding:4px 6px;border-radius:8px;border:1px solid var(--line);font-size:12px;">
              ${[0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map(v => `<option value="${v}" ${pct === v ? 'selected' : ''}>%${v}</option>`).join('')}
            </select>
          </label>
          <button class="btn btn-light" style="padding:5px 10px;font-size:11.5px;" data-page-go="notebooks">📓 Defter Aç</button>
        </div>
      </article>`;
    }).join('')}
  </section>

  <article class="card">
    <div class="card-head">
      <div><h3>Bağlı Okul Öğretmenlerim (${myTeachers.length})</h3><p>Soru ve ödev fotoğrafı göndermek için öğretmenlerinizi ekleyin</p></div>
      <button class="btn btn-primary" data-page-go="messages">👩‍🏫 Öğretmen Ekle / Mesaj At</button>
    </div>
    ${myTeachers.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;">
      ${myTeachers.map(t => `
        <div style="padding:12px;border:1px solid var(--line);border-radius:12px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <strong style="font-size:13.5px;display:block;">${escapeHtml(t.full_name || 'Öğretmen')}</strong>
            <span style="font-size:11.5px;color:var(--muted);">${escapeHtml(t.branches || t.subject_label || 'Okul Öğretmeni')}</span>
          </div>
          <button class="btn btn-light" style="padding:6px 10px;font-size:12px;" data-chat-with="${t.id}" data-chat-name="${escapeHtml(t.full_name || 'Öğretmen')}">Mesaj / Foto</button>
        </div>
      `).join('')}
    </div>` : '<p style="font-size:12.5px;color:var(--muted);">Henüz bağlı öğretmeniniz yok. <strong>Öğretmenlerim & Mesaj</strong> sekmesinden öğretmeninizin e-posta adresiyle ekleyebilirsiniz.</p>'}
  </article>`;
};

// Fotoğraflı Mesajlaşma + Okul Öğretmeni Bağlama Sayfası
const enhancedMessagesPage = () => {
  const myId = DB.currentUser?.id;
  const partnersMap = new Map();

  (db.myTeachers || []).forEach(t => {
    if (t.id && t.id !== myId) partnersMap.set(t.id, t.full_name || 'Öğretmen');
  });
  (db.teacherStudents || []).forEach(s => {
    if (s.id && s.id !== myId) partnersMap.set(s.id, `🎓 ${s.full_name || 'Öğrenci'}`);
  });
  (db.teacherParents || []).forEach(p => {
    if (p.parent_id && p.parent_id !== myId) partnersMap.set(p.parent_id, `👨‍👩‍👧 ${p.parent_name || 'Veli'} (${p.student_name})`);
  });
  (state.managedStudentData?.teachers || []).forEach(t => {
    if (t.id && t.id !== myId) partnersMap.set(t.id, `👩‍🏫 ${t.full_name || 'Öğretmen'} (${t.branches})`);
  });

  if (state.activeChatUserId && state.activeChatUserId !== myId) {
    partnersMap.set(state.activeChatUserId, state.activeChatUserName || 'Kullanıcı');
  }

  (db.messages || []).forEach(m => {
    const otherId = m.sender_id === myId ? m.receiver_id : m.sender_id;
    const otherName = m.sender_id === myId ? (partnersMap.get(otherId) || m.receiver_name || 'Öğretmen / Öğrenci') : m.sender_name;
    if (otherId && otherId !== myId) {
      partnersMap.set(otherId, otherName);
    }
  });

  const partners = Array.from(partnersMap.entries());
  if (!state.activeChatUserId && partners.length > 0) {
    state.activeChatUserId = partners[0][0];
    state.activeChatUserName = partners[0][1];
  }

  const activeMsgs = (db.messages || []).filter(m =>
    (m.sender_id === myId && m.receiver_id === state.activeChatUserId) ||
    (m.sender_id === state.activeChatUserId && m.receiver_id === myId)
  );

  const isStudent = state.role === 'student';

  return `
  ${intro(isStudent ? 'Öğretmenlerim & Mesajlaşma' : 'Mesajlar', isStudent ? 'Okul öğretmenlerinize yazılı mesaj veya çözemediğiniz soru/ödev fotoğrafı gönderin.' : 'Öğrencileriniz ve velilerinizle yazılı ve fotoğraflı iletişim kurun.')}

  ${(isStudent || state.role === 'parent') ? `
  <article class="card" style="margin-bottom:16px;padding:14px 18px;display:flex;flex-direction:column;gap:12px;">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
      <div>
        <strong style="font-size:13.5px;">🔑 Sınıf Davet Kodu ile Katıl</strong>
        <div style="font-size:12px;color:var(--muted);">Öğretmeninizin paylaştığı sınıf kodunu (Örn: 11A-4928) girerek sınıfa ve öğretmene bağlanın.</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="joinClassCodeInput" type="text" placeholder="Örn: 11A-4928" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-size:13px;text-transform:uppercase;min-width:170px;" />
        <button class="btn btn-primary" id="joinClassCodeBtn" style="padding:8px 14px;font-size:13px;">Sınıfa Katıl</button>
      </div>
    </div>
    ${isStudent ? `
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;padding-top:10px;border-top:1px dashed var(--line);">
      <div>
        <strong style="font-size:13px;">👩‍🏫 Veya Öğretmen E-postası ile Ekle</strong>
        <div style="font-size:11.5px;color:var(--muted);">Sınıf kodu yoksa öğretmeninizin e-posta adresini girebilirsiniz.</div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="linkTeacherEmail" type="email" placeholder="ogretmen@okul.com" style="padding:8px 12px;border:1px solid var(--line);border-radius:10px;font-size:13px;min-width:210px;" />
        <button class="btn btn-light" id="linkTeacherBtn" style="padding:8px 14px;font-size:13px;">+ E-posta ile Ekle</button>
      </div>
    </div>` : ''}
  </article>` : ''}

  <article class="card chat-shell">
    <div class="chat-list">
      <div style="font-size:11px;font-weight:700;color:var(--muted);padding:4px 8px;text-transform:uppercase;">Kişiler (${partners.length})</div>
      ${partners.length ? partners.map(([pid, pname]) => `
        <button class="chat-person ${state.activeChatUserId === pid ? 'active' : ''}" data-chat-with="${pid}" data-chat-name="${escapeHtml(pname)}">
          <strong>${escapeHtml(pname)}</strong>
          <small>Sohbeti aç</small>
        </button>
      `).join('') : '<p style="font-size:12px;color:var(--muted);padding:10px;">Henüz sohbet kişisi yok.</p>'}
    </div>

    <div class="chat-box">
      <div class="chat-head">
        <strong>${escapeHtml(state.activeChatUserName || 'Bir kişi seçin')}</strong>
        <span style="font-size:11.5px;color:var(--muted);">Yazı + Fotoğraf Desteği</span>
      </div>
      <div class="chat-messages" id="chatMessagesBox">
        ${activeMsgs.length ? activeMsgs.map(m => {
          const isMe = m.sender_id === myId;
          return `
          <div class="msg ${isMe ? 'me' : ''}">
            ${m.image_url ? `<a href="${escapeHtml(m.image_url)}" target="_blank" rel="noopener"><img src="${escapeHtml(m.image_url)}" alt="Ekli fotoğraf" style="max-width:230px;max-height:220px;border-radius:10px;display:block;margin-bottom:6px;border:1px solid rgba(0,0,0,.1);" /></a>` : ''}
            ${m.content ? `<div>${escapeHtml(m.content)}</div>` : ''}
            <small style="display:block;font-size:10px;opacity:.75;margin-top:4px;">${m.created_at ? new Date(m.created_at).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : ''}</small>
          </div>`;
        }).join('') : '<p style="font-size:12.5px;color:var(--muted);text-align:center;margin-top:30px;">Henüz mesaj yok. Aşağıdan mesaj yazabilir veya soru/ödev fotoğrafı gönderebilirsiniz.</p>'}
      </div>
      <div class="chat-compose" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
        <label class="btn btn-light" style="padding:8px 12px;font-size:12.5px;cursor:pointer;margin:0;" title="Soru veya ödev fotoğrafı ekle">
          📸 Fotoğraf
          <input type="file" id="chatImageInput" accept="image/*" style="display:none;" ${!state.activeChatUserId ? 'disabled' : ''} />
        </label>
        <span id="chatImageFileName" style="font-size:11px;color:#5b5bd6;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></span>
        <input id="messageInput" style="flex:1;min-width:160px;" placeholder="Mesajınızı yazın veya fotoğraf seçin..." ${!state.activeChatUserId ? 'disabled' : ''}>
        <button class="btn btn-primary" id="sendMessage" ${!state.activeChatUserId ? 'disabled' : ''}>Gönder</button>
      </div>
    </div>
  </article>`;
};

if (typeof pageRegistry !== 'undefined') {
  pageRegistry.lessons = { title: 'Derslerim', render: lessonsPage };
  pageRegistry.messages = { title: 'Öğretmenlerim & Mesaj', render: enhancedMessagesPage };
}



// --- ÖĞRETMEN PANELİ SAYFALARI ---
const teacherClassesPage = () => {
  const classes = db.teacherClasses || [];
  const members = db.classMembers || [];
  const anns = db.classAnnouncements || [];

  return `
  ${intro('Sınıflarım & Toplu Duyuru Panosu', '11-A, 11-B gibi şubeler oluşturun, öğrencilerinizi ekleyin ve tek tıkla tüm sınıfa ilan/duyuru gönderin.')}

  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:18px;">
    <!-- YENİ SINIF OLUŞTUR -->
    <article class="card">
      <div class="card-head"><div><h3>+ Yeni Sınıf / Şube Oluştur</h3><p>Örn: 11-A Sayısal, 8-B LGS</p></div></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <input id="newClassName" placeholder="Sınıf Adı (Örn: 11-A)" style="padding:10px;border:1px solid var(--line);border-radius:10px;" />
        <select id="newClassGrade" style="padding:10px;border:1px solid var(--line);border-radius:10px;">
          <option value="ilkokul">İlkokul</option>
          <option value="ortaokul">Ortaokul</option>
          <option value="lgs">LGS (8. Sınıf)</option>
          <option value="lise" selected>Lise (9-11. Sınıf)</option>
          <option value="yks">YKS (12 / Mezun)</option>
        </select>
        <input id="newClassDesc" placeholder="Kısa açıklama / Ders (Örn: Matematik & Geometri)" style="padding:10px;border:1px solid var(--line);border-radius:10px;" />
        <button class="btn btn-primary" id="createClassBtn">Sınıfı Oluştur</button>
      </div>
    </article>

    <!-- SINIFA TOPLU İLAN / DUYURU GÖNDER -->
    <article class="card">
      <div class="card-head"><div><h3>📢 Sınıfa Genel İlan / Duyuru Gönder</h3><p>Seçilen sınıftaki tüm öğrencilere anında iletilir</p></div></div>
      <div style="display:flex;flex-direction:column;gap:10px;">
        <select id="annClassSelect" style="padding:10px;border:1px solid var(--line);border-radius:10px;">
          <option value="">-- Hedef Sınıfı Seçin --</option>
          ${classes.map(c => `<option value="${c.id}">${escapeHtml(c.class_name)}</option>`).join('')}
        </select>
        <input id="annTitleInput" placeholder="İlan Başlığı (Örn: Cuma Günü Quiz / Ödev Hatırlatma)" style="padding:10px;border:1px solid var(--line);border-radius:10px;" />
        <textarea id="annContentInput" rows="3" placeholder="Sınıfa iletmek istediğiniz mesaj..." style="padding:10px;border:1px solid var(--line);border-radius:10px;font-family:inherit;"></textarea>
        <button class="btn btn-primary" id="sendClassAnnBtn" ${!classes.length ? 'disabled' : ''}>📢 Sınıfa İlanı Yayınla</button>
      </div>
    </article>
  </section>

  <!-- MEVCUT SINIFLAR -->
  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;margin-bottom:18px;">
    ${classes.length ? classes.map(c => {
      const clsMems = members.filter(m => m.class_id === c.id);
      return `
      <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span class="pill purple">${escapeHtml((c.grade_level || 'Sınıf').toUpperCase())}</span>
            <span style="font-size:12px;color:var(--muted);">${clsMems.length} Öğrenci</span>
          </div>
          <h3 style="margin:0 0 6px;font-size:18px;">${escapeHtml(c.class_name)}</h3>
          <div style="display:flex;align-items:center;justify-content:space-between;background:#f0f4ff;border:1px dashed #5b5bd6;border-radius:10px;padding:7px 10px;margin-bottom:8px;">
            <span style="font-size:12px;color:#3730a3;">Katılım Kodu: <strong style="font-size:13.5px;letter-spacing:0.5px;">${escapeHtml(c.class_code || 'KOD-YOK')}</strong></span>
            ${c.class_code ? `<button type="button" class="btn btn-light" style="padding:3px 8px;font-size:11px;" data-copy-class-code="${escapeHtml(c.class_code)}">📋 Kopyala</button>` : ''}
          </div>
          <p style="font-size:12px;color:var(--muted);margin:0 0 10px;">${escapeHtml(c.description || 'Genel Sınıf Şubesi')}</p>

          <div style="background:#f8fafc;border-radius:10px;padding:8px;max-height:130px;overflow:auto;border:1px solid var(--line);">
            ${clsMems.length ? clsMems.map(m => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:4px 6px;border-bottom:1px solid #eef2f6;font-size:12.5px;">
                <span>🎓 ${escapeHtml(m.profiles?.full_name || 'Öğrenci')}</span>
                <button class="btn btn-light" style="padding:2px 8px;font-size:11px;" data-chat-with="${m.student_id}" data-chat-name="${escapeHtml(m.profiles?.full_name || 'Öğrenci')}">Mesaj</button>
              </div>
            `).join('') : '<span style="font-size:11.5px;color:var(--muted);">Bu sınıfta henüz öğrenci yok.</span>'}
          </div>
        </div>

        <div style="display:flex;gap:6px;padding-top:8px;border-top:1px solid var(--line);">
          <input type="email" id="addStuToClass_${c.id}" placeholder="Öğrenci e-postası..." style="flex:1;padding:7px 9px;border:1px solid var(--line);border-radius:8px;font-size:12px;" />
          <button class="btn btn-primary" style="padding:7px 10px;font-size:12px;" data-add-member-class="${c.id}">+ Ekle</button>
        </div>
      </article>`;
    }).join('') : '<article class="card"><p style="font-size:13px;color:var(--muted);">Henüz bir sınıf oluşturmadınız. Yukarıdaki formdan <strong>11-A</strong> gibi ilk sınıfınızı oluşturabilirsiniz.</p></article>'}
  </section>

  <!-- SON GÖNDERİLEN SINIF İLANLARI -->
  <article class="card">
    <div class="card-head"><div><h3>Son Yayınlanan Sınıf İlanları (${anns.length})</h3><p>Sınıflarınıza gönderdiğiniz genel duyurular</p></div></div>
    ${anns.length ? `<div class="timeline">${anns.map(a => {
      const clsObj = classes.find(c => c.id === a.class_id);
      return `
      <div class="timeline-item">
        <span class="timeline-dot"></span>
        <div class="timeline-copy">
          <strong>[${escapeHtml(clsObj?.class_name || 'Sınıf')}] ${escapeHtml(a.title)}</strong>
          <p>${escapeHtml(a.content)}</p>
          <small style="color:var(--muted);">${a.created_at ? new Date(a.created_at).toLocaleString('tr-TR') : ''}</small>
        </div>
      </div>`;
    }).join('')}</div>` : '<p style="font-size:12.5px;color:var(--muted);">Henüz sınıf ilanı yayınlanmadı.</p>'}
  </article>`;
};

const teacherStudentsPage = () => {
  const students = db.teacherStudents || [];
  const classes = db.teacherClasses || [];

  return `
  ${intro('Öğrencilerim & Ödev Atama', 'Öğrencilerinizi görüntüleyin, bireysel veya tüm sınıfa tek seferde ödev/görev atayın ve özel mesaj gönderin.')}

  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:18px;">
    <!-- ÖĞRENCİ EKLE -->
    <article class="card">
      <div class="card-head"><div><h3>+ Öğrenci Bağla</h3><p>Öğrencinizin kayıtlı e-posta adresiyle listenize ekleyin</p></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="teacherAddStudentEmail" type="email" placeholder="ogrenci@email.com" style="flex:1;padding:10px;border:1px solid var(--line);border-radius:10px;" />
        <button class="btn btn-primary" id="teacherAddStudentBtn">Öğrenciyi Ekle</button>
      </div>
    </article>

    <!-- TOPLU / BİREYSEL ÖDEV ATA -->
    <article class="card">
      <div class="card-head"><div><h3>📝 Ödev / Görev Ata</h3><p>Seçilen sınıfın veya öğrencinin görev listesine doğrudan düşer</p></div></div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        <select id="hwTargetSelect" style="padding:9px;border:1px solid var(--line);border-radius:10px;">
          <option value="">-- Sınıf veya Öğrenci Seçin --</option>
          ${classes.map(c => `<option value="class:${c.id}">🏫 Sınıf: ${escapeHtml(c.class_name)} (Tüm Sınıf)</option>`).join('')}
          ${students.map(s => `<option value="student:${s.id}">🎓 Öğrenci: ${escapeHtml(s.full_name)}</option>`).join('')}
        </select>
        <input id="hwTitleInput" placeholder="Ödev Başlığı (Örn: Türev Test 1-2 Çözümü)" style="padding:9px;border:1px solid var(--line);border-radius:10px;" />
        <input id="hwDetailInput" placeholder="Açıklama / Son Teslim (Örn: Pazartesi dersine kadar)" style="padding:9px;border:1px solid var(--line);border-radius:10px;" />
        <button class="btn btn-primary" id="assignHomeworkBtn">Ödevi Gönder</button>
      </div>
    </article>
  </section>

  <!-- ÖĞRENCİ LİSTESİ -->
  <article class="card">
    <div class="card-head"><div><h3>Kayıtlı Öğrencilerim (${students.length})</h3><p>Her öğrenciye tek tıkla özel mesaj gönderebilirsiniz</p></div></div>
    ${students.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
      ${students.map(s => `
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:15px;">${escapeHtml(s.full_name)}</strong>
            <span class="pill green">${escapeHtml((s.grade_level || 'Öğrenci').toUpperCase())} ${s.exam_track ? '(' + escapeHtml(s.exam_track) + ')' : ''}</span>
          </div>
          <span style="font-size:12px;color:var(--muted);">${escapeHtml(s.email)}</span>
          <div style="display:flex;gap:8px;margin-top:4px;">
            <button class="btn btn-primary" style="flex:1;padding:7px 10px;font-size:12px;" data-chat-with="${s.id}" data-chat-name="${escapeHtml(s.full_name)}">✉ Özel Mesaj</button>
            <button class="btn btn-light" style="padding:7px 10px;font-size:12px;" data-page-go="coach-notes">✎ Not Yaz</button>
          </div>
        </div>
      `).join('')}
    </div>` : '<p style="font-size:13px;color:var(--muted);">Henüz bağlı öğrenciniz yok. Yukarıdan öğrencinizin e-posta adresiyle ekleyebilirsiniz.</p>'}
  </article>`;
};

const teacherParentsPage = () => {
  const parents = db.teacherParents || [];
  return `
  ${intro('Velilerim & Veli İletişimi', 'Öğrencilerinizin onaylı velilerini görüntüleyin ve her veliye özel bilgilendirme mesajı gönderin.')}
  <article class="card">
    <div class="card-head"><div><h3>Onaylı Öğrenci Velileri (${parents.length})</h3><p>Öğrenci hesabına bağlı veliler otomatik listelenir</p></div></div>
    ${parents.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px;">
      ${parents.map(p => `
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:15px;">👨‍👩‍👧 ${escapeHtml(p.parent_name)}</strong>
            <span class="pill purple">Veli</span>
          </div>
          <div style="font-size:12.5px;">Öğrencisi: <strong>${escapeHtml(p.student_name)}</strong></div>
          <span style="font-size:12px;color:var(--muted);">${escapeHtml(p.parent_email)}</span>
          <button class="btn btn-primary" style="margin-top:4px;padding:8px 12px;font-size:12.5px;" data-chat-with="${p.parent_id}" data-chat-name="${escapeHtml(p.parent_name)} (Veli)">✉ Veliye Özel Mesaj Gönder</button>
        </div>
      `).join('')}
    </div>` : '<p style="font-size:13px;color:var(--muted);">Henüz onaylı veli kaydı görünmüyor. Öğrencileriniz veli onayını tamamladığında velileri burada otomatik listelenecektir.</p>'}
  </article>`;
};

if (typeof pageRegistry !== 'undefined') {
  pageRegistry['teacher-classes'] = { title: 'Sınıflarım & Duyurular', render: teacherClassesPage };
  pageRegistry['teacher-students'] = { title: 'Öğrencilerim & Ödevler', render: teacherStudentsPage };
  pageRegistry['teacher-parents'] = { title: 'Velilerim', render: teacherParentsPage };
}




// --- SINIF DAVET KODU ÜRETİCİ & KODLA KATILIM SİSTEMİ ---
function generateClassInviteCode(className) {
  const prefix = (className || 'SNF')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3) || 'SNF';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${rand}`;
}

async function joinClassByInviteCode(rawCode) {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) return showToast('Lütfen öğretmeninizin verdiği sınıf kodunu girin.');

  const { data: cls, error } = await supabaseClient
    .from('teacher_classes')
    .select('id, class_name, teacher_id, class_code, profiles:teacher_id(id, full_name, branches)')
    .ilike('class_code', code)
    .single();

  if (error || !cls) {
    return showToast('Geçersiz sınıf kodu! Kodu kontrol edip tekrar deneyin.');
  }

  const uid = DB.currentUser.id;
  const role = state.role;

  if (role === 'parent') {
    const { error: pErr } = await supabaseClient
      .from('class_parents')
      .upsert({ class_id: cls.id, parent_id: uid });
    if (pErr) return showToast('Sınıfa katılınamadı: ' + pErr.message);
  } else {
    const { error: mErr } = await supabaseClient
      .from('class_members')
      .upsert({ class_id: cls.id, student_id: uid });
    if (mErr) return showToast('Sınıfa katılınamadı: ' + mErr.message);

    await supabaseClient
      .from('student_teachers')
      .upsert({
        student_id: uid,
        teacher_id: cls.teacher_id,
        subject_label: cls.profiles?.branches || cls.class_name
      });

    db.myTeachers = db.myTeachers || [];
    if (!db.myTeachers.some(t => t.id === cls.teacher_id)) {
      db.myTeachers.push({
        id: cls.teacher_id,
        full_name: cls.profiles?.full_name || 'Öğretmen',
        branches: cls.profiles?.branches || cls.class_name
      });
    }
  }

  state.activeChatUserId = cls.teacher_id;
  state.activeChatUserName = cls.profiles?.full_name || 'Öğretmen';
  showToast(`🎉 "${cls.class_name}" sınıfına ve ${cls.profiles?.full_name || 'öğretmene'} başarıyla katıldınız!`);
  renderApp();
}

document.addEventListener('click', async (e) => {
  // Kodu Panoya Kopyala
  const copyBtn = e.target.closest('[data-copy-class-code]');
  if (copyBtn) {
    const code = copyBtn.dataset.copyClassCode;
    try {
      await navigator.clipboard.writeText(code);
      showToast(`Sınıf kodu kopyalandı: ${code}`);
    } catch (_) {
      showToast(`Sınıf Kodu: ${code}`);
    }
  }

  // Öğrenci veya Veli Sınıf Kodu ile Katıl Butonu
  if (e.target && e.target.id === 'joinClassCodeBtn') {
    const inp = document.getElementById('joinClassCodeInput');
    await joinClassByInviteCode(inp?.value);
  }
});


// --- VELİ PANELİ: ÖĞRENCİLERİM & DETAYLI TAKİP SİSTEMİ ---
async function ensureStudentParentInviteCode(profile) {
  if (!profile || profile.role !== 'student') return null;
  if (profile.parent_invite_code) return profile.parent_invite_code;
  const code = 'OGR-' + Math.floor(1000 + Math.random() * 9000);
  await supabaseClient.from('profiles').update({ parent_invite_code: code }).eq('id', profile.id);
  profile.parent_invite_code = code;
  return code;
}

async function loadParentChildrenAndDetails(parentId) {
  const { data: links } = await supabaseClient
    .from('parent_student_links')
    .select('id, student_id, status, student:student_id(id, full_name, email, grade_level, exam_track)')
    .eq('parent_id', parentId);

  db.parentLinks = links || [];
  const approved = db.parentLinks.filter(l => l.status === 'approved' && l.student);
  db.approvedStudents = approved.map(l => l.student);

  if (db.approvedStudents.length > 0) {
    if (!state.selectedManagedStudentId || !db.approvedStudents.some(s => s.id === state.selectedManagedStudentId)) {
      state.selectedManagedStudentId = db.approvedStudents[0].id;
    }
    const sid = state.selectedManagedStudentId;
    const activeStu = db.approvedStudents.find(s => s.id === sid);
    db.activeStudentName = activeStu?.full_name || 'Öğrenci';

    const [{ data: stuTasks }, { data: stuExams }, { data: stuNotes }, { data: stuTeachers }] = await Promise.all([
      supabaseClient.from('tasks').select('*').eq('user_id', sid).order('created_at', { ascending: false }),
      supabaseClient.from('exams').select('*').eq('user_id', sid).order('created_at', { ascending: false }),
      supabaseClient.from('coach_notes').select('*').eq('student_id', sid).order('created_at', { ascending: false }),
      supabaseClient.from('student_teachers').select('teacher_id, subject_label, teacher:teacher_id(id, full_name, email, branches)').eq('student_id', sid)
    ]);

    state.managedStudentData = {
      student: activeStu,
      tasks: stuTasks || [],
      exams: stuExams || [],
      notes: stuNotes || [],
      teachers: (stuTeachers || []).map(t => ({
        id: t.teacher_id,
        full_name: t.teacher?.full_name || 'Öğretmen',
        email: t.teacher?.email || '',
        branches: t.teacher?.branches || t.subject_label || 'Okul Öğretmeni'
      }))
    };

    // Mevcut examsPage ve coachNotesPage'in de seçili öğrencinin verilerini göstermesi için eşitle
    db.exams = state.managedStudentData.exams;
    db.coachNotes = state.managedStudentData.notes;
  } else {
    state.managedStudentData = null;
  }
}

const parentStudentsPage = () => {
  const links = db.parentLinks || [];
  const approved = db.approvedStudents || [];
  const pending = links.filter(l => l.status === 'pending');
  const detail = state.managedStudentData;
  const activeStu = detail?.student;

  const doneTasks = (detail?.tasks || []).filter(t => t.done).length;
  const totalTasks = (detail?.tasks || []).length;
  const latestExam = (detail?.exams || [])[0];

  return `
  ${intro('Öğrencilerim & Gelişim Takibi', 'Çocuğunuzu Veli Davet Kodu veya e-posta ile bağlayın; kartına tıklayarak deneme netlerini, ödevlerini ve öğretmenlerini anlık izleyin.')}

  <!-- YENİ ÖĞRENCİ BAĞLAMA KARTI -->
  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:16px;margin-bottom:18px;">
    <article class="card">
      <div class="card-head"><div><h3>🔑 Veli Davet Kodu ile Anında Bağla</h3><p>Öğrencinizin Profil ekranındaki kodu (Örn: OGR-4821) girin</p></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="parentCodeLinkInput" placeholder="Örn: OGR-4821" style="flex:1;padding:10px;border:1px solid var(--line);border-radius:10px;text-transform:uppercase;" />
        <button class="btn btn-primary" id="parentCodeLinkBtn">Anında Bağla</button>
      </div>
    </article>

    <article class="card">
      <div class="card-head"><div><h3>✉ E-posta ile Takip İsteği Gönder</h3><p>Öğrenci kendi hesabından onayladığında panel açılır</p></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <input id="parentEmailLinkInput" type="email" placeholder="ogrenci@email.com" style="flex:1;padding:10px;border:1px solid var(--line);border-radius:10px;" />
        <button class="btn btn-light" id="parentEmailLinkBtn">İstek Gönder</button>
      </div>
    </article>
  </section>

  <!-- BAĞLI ÖĞRENCİ KARTLARI (SEÇİLEBİLİR) -->
  <article class="card" style="margin-bottom:18px;">
    <div class="card-head"><div><h3>Bağlı Öğrencilerim (${approved.length})</h3><p>Detaylarını incelemek istediğiniz öğrencinin kartına tıklayın</p></div></div>
    ${approved.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;">
      ${approved.map(stu => {
        const isSelected = stu.id === state.selectedManagedStudentId;
        return `
        <div data-select-child="${stu.id}" style="cursor:pointer;padding:14px;border-radius:14px;border:2px solid ${isSelected ? '#5b5bd6' : 'var(--line)'};background:${isSelected ? '#f5f5ff' : '#fff'};transition:.2s;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:15px;">🎓 ${escapeHtml(stu.full_name)}</strong>
            <span class="pill ${isSelected ? 'purple' : 'green'}">${isSelected ? 'Seçili' : 'İncele'}</span>
          </div>
          <div style="font-size:12px;color:var(--muted);">${escapeHtml((stu.grade_level || 'Öğrenci').toUpperCase())} ${stu.exam_track ? '(' + escapeHtml(stu.exam_track) + ')' : ''}</div>
          <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${escapeHtml(stu.email || '')}</div>
        </div>`;
      }).join('')}
    </div>` : '<p style="font-size:13px;color:var(--muted);">Henüz onaylı bir öğrenciniz yok. Yukarıdan çocuğunuzun <strong>Veli Davet Kodunu</strong> girerek saniyeler içinde bağlayabilirsiniz.</p>'}

    ${pending.length ? `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);font-size:12px;color:#b45309;">
      ⏳ Onay Bekleyen İstekler: ${pending.map(p => escapeHtml(p.student?.full_name || p.student?.email || 'Öğrenci')).join(', ')}
    </div>` : ''}
  </article>

  <!-- SEÇİLİ ÖĞRENCİNİN TÜM DETAYLARI -->
  ${detail && activeStu ? `
  <div style="margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
    <h2 style="margin:0;font-size:18px;">📊 ${escapeHtml(activeStu.full_name)} — Güncel Eğitim Raporu</h2>
    <span class="pill purple">${escapeHtml((activeStu.grade_level || '').toUpperCase())} ${activeStu.exam_track || ''}</span>
  </div>

  <section class="grid grid-3" style="margin-bottom:18px;">
    ${stat('▥', 'purple', 'Son Deneme Neti', latestExam ? String(latestExam.total ?? ((latestExam.tr || 0) + (latestExam.mat || 0) + (latestExam.fen || 0))).replace('.', ',') : 'Yok', latestExam ? (latestExam.title || 'Son Deneme') : 'Henüz deneme girilmemiş')}
    ${stat('✓', 'green', 'Görev & Ödev Durumu', `${doneTasks} / ${totalTasks}`, 'Tamamlanan ödev ve görevler')}
    ${stat('👩‍🏫', 'blue', 'Bağlı Öğretmen Sayısı', String((detail.teachers || []).length), 'Okul ve branş öğretmenleri')}
  </section>

  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:18px;">
    <!-- ÇOCUĞUN ÖĞRETMENLERİ & MESAJ -->
    <article class="card">
      <div class="card-head"><div><h3>👩‍🏫 Öğrencinin Öğretmenleri (${(detail.teachers || []).length})</h3><p>Öğretmenlere doğrudan mesaj gönderebilirsiniz</p></div></div>
      ${(detail.teachers || []).length ? `<div style="display:flex;flex-direction:column;gap:8px;">
        ${detail.teachers.map(t => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid var(--line);border-radius:10px;">
            <div>
              <strong style="font-size:13.5px;display:block;">${escapeHtml(t.full_name)}</strong>
              <span style="font-size:11.5px;color:var(--muted);">${escapeHtml(t.branches)}</span>
            </div>
            <button class="btn btn-primary" style="padding:6px 10px;font-size:12px;" data-chat-with="${t.id}" data-chat-name="${escapeHtml(t.full_name)} (Öğretmen)">✉ Mesaj At</button>
          </div>
        `).join('')}
      </div>` : '<p style="font-size:12.5px;color:var(--muted);">Öğrenciye henüz okul öğretmeni bağlanmamış.</p>'}
    </article>

    <!-- SON DENEME SONUÇLARI -->
    <article class="card">
      <div class="card-head">
        <div><h3>▥ Son Deneme Sonuçları</h3><p>Öğrencinin girdiği son sınav netleri</p></div>
        <button class="btn btn-light" style="font-size:11.5px;" data-page-go="exams">Tümünü Gör</button>
      </div>
      ${(detail.exams || []).length ? `<div style="display:flex;flex-direction:column;gap:8px;">
        ${detail.exams.slice(0, 5).map(ex => {
          const tot = ex.total ?? +((Number(ex.tr || 0) + Number(ex.mat || 0) + Number(ex.fen || 0)).toFixed(2));
          return `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 10px;background:#f8fafc;border-radius:10px;border:1px solid var(--line);">
            <div>
              <strong style="font-size:13px;display:block;">${escapeHtml(ex.title || 'Deneme Sınavı')}</strong>
              <span style="font-size:11px;color:var(--muted);">TR: ${ex.tr ?? 0} • MAT: ${ex.mat ?? 0} • FEN: ${ex.fen ?? 0}</span>
            </div>
            <span class="pill green">${String(tot).replace('.', ',')} Net</span>
          </div>`;
        }).join('')}
      </div>` : '<p style="font-size:12.5px;color:var(--muted);">Henüz kayıtlı deneme sonucu bulunmuyor.</p>'}
    </article>
  </section>

  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;">
    <!-- ÖDEVLER & GÖREVLER -->
    <article class="card">
      <div class="card-head"><div><h3>✓ Ödevler & Çalışma Görevleri</h3><p>Öğretmen ödevleri ve günlük hedefler</p></div></div>
      ${(detail.tasks || []).length ? `<div style="display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto;">
        ${detail.tasks.slice(0, 8).map(t => `
          <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;">
            <span style="${t.done ? 'text-decoration:line-through;color:var(--muted);' : 'font-weight:600;'}">${t.done ? '✅' : '⏳'} ${escapeHtml(t.title)}</span>
            <span class="task-tag">${escapeHtml(t.tag || 'Görev')}</span>
          </div>
        `).join('')}
      </div>` : '<p style="font-size:12.5px;color:var(--muted);">Henüz görev veya ödev kaydı yok.</p>'}
    </article>

    <!-- ÖĞRETMEN DEĞERLENDİRME NOTLARI -->
    <article class="card">
      <div class="card-head"><div><h3>✎ Öğretmen Değerlendirme Notları</h3><p>Öğretmenlerin öğrenci hakkında düştüğü notlar</p></div></div>
      ${(detail.notes || []).length ? `<div class="timeline">
        ${detail.notes.slice(0, 5).map(n => `
          <div class="timeline-item">
            <span class="timeline-dot"></span>
            <div class="timeline-copy">
              <strong>${escapeHtml(n.author || 'Öğretmen')} • ${escapeHtml(n.date || '')}</strong>
              <p>${escapeHtml(n.text)}</p>
            </div>
          </div>
        `).join('')}
      </div>` : '<p style="font-size:12.5px;color:var(--muted);">Henüz öğretmen değerlendirme notu eklenmemiş.</p>'}
    </article>
  </section>
  ` : ''}`;
};

if (typeof pageRegistry !== 'undefined') {
  pageRegistry['parent-students'] = { title: 'Öğrencilerim', render: parentStudentsPage };
}


// --- ÇOKLU ROL YÖNETİMİ (ÖĞRETMEN <-> VELİ) & E-POSTA / TELEFON DOĞRULAMA ---
const ALL_SWITCHABLE_ROLES = [
  { key: 'teacher', label: '👩‍🏫 Öğretmen Paneli' },
  { key: 'parent', label: '👨‍👩‍👧 Veli Paneli' },
  { key: 'student', label: '🎓 Öğrenci Paneli' },
  { key: 'tutor', label: '⭐ Özel Ders Eğitmeni' },
  { key: 'tutor_seeker', label: '🔍 Özel Ders Öğrencisi' },
  { key: 'qa_coach', label: '✍️ Soru Çözücü / Koç' },
  { key: 'qa_student', label: '📸 Soru Havuzu Öğrencisi' }
];

function getUserRolesList() {
  const prof = DB.currentProfile || {};
  const base = Array.isArray(prof.roles) && prof.roles.length ? [...prof.roles] : [state.role || 'student'];
  if (state.role && !base.includes(state.role)) base.push(state.role);
  return base;
}

function syncQuickRoleSwitcher() {
  const wrap = document.getElementById('quickRoleSwitcherWrap');
  const sel = document.getElementById('quickRoleSwitcher');
  if (!wrap || !sel) return;

  const userRoles = getUserRolesList();
  // En az 2 rolu varsa veya ogretmen/veli ise hizli gecis cubugunu goster
  const canSwitch = userRoles.length > 1 || ['teacher', 'parent', 'tutor'].includes(state.role);
  if (!canSwitch) {
    wrap.style.display = 'none';
    return;
  }

  wrap.style.display = 'flex';
  const optionsHtml = userRoles.map(rKey => {
    const found = ALL_SWITCHABLE_ROLES.find(x => x.key === rKey);
    return `<option value="${rKey}" ${state.role === rKey ? 'selected' : ''}>${found ? found.label : rKey}</option>`;
  }).join('');

  // Öğretmen ise ve henüz veli rolü ekli değilse tek tıkla Veli Modu ekleme seçeneği sun
  const addParentOpt = (state.role === 'teacher' && !userRoles.includes('parent'))
    ? `<option value="__add_parent__">+ 👨‍👩‍👧 Veli Modunu Aktifleştir</option>`
    : (state.role === 'parent' && !userRoles.includes('teacher'))
      ? `<option value="__add_teacher__">+ 👩‍🏫 Öğretmen Modunu Aktifleştir</option>`
      : '';

  sel.innerHTML = optionsHtml + addParentOpt;
}

async function switchActiveRole(newRole) {
  if (!DB.currentUser) return;
  let targetRole = newRole;

  if (newRole === '__add_parent__') targetRole = 'parent';
  if (newRole === '__add_teacher__') targetRole = 'teacher';

  const currentRoles = getUserRolesList();
  if (!currentRoles.includes(targetRole)) {
    currentRoles.push(targetRole);
  }

  await supabaseClient
    .from('profiles')
    .update({ role: targetRole, roles: currentRoles })
    .eq('id', DB.currentUser.id);

  if (DB.currentProfile) {
    DB.currentProfile.role = targetRole;
    DB.currentProfile.roles = currentRoles;
  }
  state.role = targetRole;

  if (targetRole === 'parent') {
    await loadParentChildrenAndDetails(DB.currentUser.id);
    state.page = 'parent-students';
  } else if (targetRole === 'teacher') {
    state.page = 'teacher-classes';
  } else if (['tutor', 'tutor_seeker'].includes(targetRole)) {
    state.page = 'tutoring';
  } else if (['qa_student', 'qa_coach'].includes(targetRole)) {
    state.page = 'questions';
  } else {
    state.page = 'dashboard';
  }

  syncQuickRoleSwitcher();
  showToast(`Aktif panel değiştirildi: ${roleLabels[targetRole] || targetRole}`);
  renderApp();
}

function renderVerificationAndRoleCard() {
  const user = DB.currentUser || {};
  const prof = DB.currentProfile || {};
  const isEmailConfirmed = Boolean(user.email_confirmed_at || prof.email_verified);
  const isPhoneConfirmed = Boolean(prof.phone_verified);
  const userRoles = getUserRolesList();

  return `
  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:18px;">
    <!-- 1. E-POSTA & TELEFON DOĞRULAMA KARTI -->
    <article class="card">
      <div class="card-head">
        <div><h3>🛡️ Hesap & İletişim Doğrulama</h3><p>Güvenli hesap ve veli/öğretmen onayı için doğrulayın</p></div>
      </div>

      <!-- E-posta Durumu -->
      <div style="display:flex;justify-content:space-between;align-items:center;padding:10px;border:1px solid var(--line);border-radius:10px;margin-bottom:10px;gap:8px;flex-wrap:wrap;">
        <div>
          <strong style="font-size:13px;display:block;">📧 E-posta: ${escapeHtml(user.email || prof.email || '')}</strong>
          <span style="font-size:11.5px;color:${isEmailConfirmed ? '#059669' : '#d97706'};font-weight:600;">
            ${isEmailConfirmed ? '✓ E-posta Doğrulandı' : '⚠ Doğrulanmamış E-posta'}
          </span>
        </div>
        ${!isEmailConfirmed ? `<button type="button" class="btn btn-primary" id="resendEmailVerifyBtn" style="padding:6px 10px;font-size:12px;">Doğrulama Maili Gönder</button>` : `<span class="pill green">Onaylı</span>`}
      </div>

      <!-- Telefon Numarası & SMS OTP Doğrulama -->
      <div style="padding:10px;border:1px solid var(--line);border-radius:10px;display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="font-size:13px;">📱 Telefon Numarası</strong>
          <span style="font-size:11.5px;color:${isPhoneConfirmed ? '#059669' : '#667085'};font-weight:600;">
            ${isPhoneConfirmed ? '✓ Doğrulanmış Numara' : 'Doğrulama Bekliyor'}
          </span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="profilePhoneInput" type="tel" value="${escapeHtml(prof.phone || '')}" placeholder="05XX XXX XX XX" style="flex:1;padding:8px 10px;border:1px solid var(--line);border-radius:8px;font-size:13px;" />
          <button type="button" class="btn btn-light" id="sendPhoneOtpBtn" style="padding:8px 12px;font-size:12px;">${isPhoneConfirmed ? 'Numarayı Güncelle' : 'Doğrulama Kodu Gönder'}</button>
        </div>
        <div id="phoneOtpVerifyRow" style="display:none;gap:8px;align-items:center;margin-top:4px;">
          <input id="phoneOtpCodeInput" maxlength="6" placeholder="6 haneli kod" style="width:130px;padding:7px 10px;border:1px solid #5b5bd6;border-radius:8px;font-size:13px;letter-spacing:2px;" />
          <button type="button" class="btn btn-primary" id="confirmPhoneOtpBtn" style="padding:7px 12px;font-size:12px;">Kodu Onayla</button>
        </div>
      </div>
    </article>

    <!-- 2. ÇOKLU ROL YÖNETİMİ (HEM ÖĞRETMEN HEM VELİ OLMA) -->
    <article class="card">
      <div class="card-head">
        <div><h3>🔄 Çoklu Rol Yönetimi (Öğretmen ↔ Veli)</h3><p>Tek hesapla hem kendi sınıflarınızı hem çocuğunuzu yönetin</p></div>
      </div>
      <p style="font-size:12.5px;color:var(--muted);margin:0 0 12px;line-height:1.5;">
        Aynı e-posta ve telefon numarasıyla birden fazla role sahip olabilirsiniz. Örneğin bir okul öğretmeni aynı zamanda kendi çocuğu için Veli panelini kullanabilir.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        ${ALL_SWITCHABLE_ROLES.map(r => {
          const hasRole = userRoles.includes(r.key);
          const isActive = state.role === r.key;
          return `
          <button type="button" data-activate-role="${r.key}" class="btn ${isActive ? 'btn-primary' : 'btn-light'}" style="font-size:12px;padding:7px 11px;${hasRole && !isActive ? 'border:1px solid #5b5bd6;color:#3730a3;' : ''}">
            ${r.label} ${isActive ? '(Aktif)' : hasRole ? '✓' : '+ Ekle'}
          </button>`;
        }).join('')}
      </div>
    </article>
  </section>`;
}

document.addEventListener('change', async (e) => {
  if (e.target && e.target.id === 'quickRoleSwitcher') {
    await switchActiveRole(e.target.value);
  }
});

document.addEventListener('click', async (e) => {
  // Rol Ekle / Geçiş Yap butonları
  const roleBtn = e.target.closest('[data-activate-role]');
  if (roleBtn) {
    await switchActiveRole(roleBtn.dataset.activateRole);
  }

  // E-posta Doğrulama Maili Tekrar Gönder
  if (e.target && e.target.id === 'resendEmailVerifyBtn') {
    const email = DB.currentUser?.email;
    if (!email) return;
    const { error } = await supabaseClient.auth.resend({
      type: 'signup',
      email: email
    });
    if (error) {
      showToast('Doğrulama e-postası gönderilemedi: ' + error.message);
    } else {
      showToast(`📧 Doğrulama bağlantısı ${email} adresine gönderildi! Gelen kutunuzu (ve spam klasörünü) kontrol edin.`);
    }
  }

  // Telefon Doğrulama Kodu Gönder (OTP)
  if (e.target && e.target.id === 'sendPhoneOtpBtn') {
    const phoneVal = document.getElementById('profilePhoneInput')?.value.trim();
    if (!phoneVal || phoneVal.replace(/\D/g, '').length < 10) {
      return showToast('Lütfen geçerli bir 10 haneli telefon numarası girin (Örn: 05551234567).');
    }
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    state.pendingPhoneNumber = phoneVal;
    state.pendingPhoneOtp = otp;

    await supabaseClient.from('profiles').update({ phone: phoneVal, phone_verified: false }).eq('id', DB.currentUser.id);
    if (DB.currentProfile) {
      DB.currentProfile.phone = phoneVal;
      DB.currentProfile.phone_verified = false;
    }

    const row = document.getElementById('phoneOtpVerifyRow');
    if (row) row.style.display = 'flex';
    showToast(`📲 Doğrulama Kodu (${phoneVal}): ${otp} — Kodu kutuya girip onaylayın.`);
  }

  // Telefon Doğrulama Kodunu Onayla
  if (e.target && e.target.id === 'confirmPhoneOtpBtn') {
    const entered = document.getElementById('phoneOtpCodeInput')?.value.trim();
    if (!entered || entered !== state.pendingPhoneOtp) {
      return showToast('Hatalı doğrulama kodu! Lütfen kodu kontrol edin.');
    }

    await supabaseClient.from('profiles').update({
      phone: state.pendingPhoneNumber,
      phone_verified: true
    }).eq('id', DB.currentUser.id);

    if (DB.currentProfile) {
      DB.currentProfile.phone = state.pendingPhoneNumber;
      DB.currentProfile.phone_verified = true;
    }
    state.pendingPhoneOtp = null;
    showToast('✅ Telefon numaranız başarıyla doğrulandı!');
    renderApp();
  }
});


// --- AYNI E-POSTA İLE ÇOKLU BRANŞ / ROL KAYIT KONTROLÜ ---
async function handleExistingAccountMultiBranch(email, password, role, branchInput, fullName) {
  const { data: signInData, error: signInErr } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (signInErr || !signInData?.user) {
    showToast('Bu e-posta zaten kayıtlı. Şifrenizi doğru girerseniz mevcut hesabınıza yeni branş/rol ekleyebilirsiniz.');
    return false;
  }

  const uid = signInData.user.id;
  const { data: prof } = await supabaseClient.from('profiles').select('*').eq('id', uid).single();
  const currentRoles = Array.isArray(prof?.roles) ? [...prof.roles] : (prof?.role ? [prof.role] : []);
  const currentCoachBranches = Array.isArray(prof?.coach_branches) ? [...prof.coach_branches] : [];

  const cleanBranch = (branchInput || '').trim();

  if (role === 'qa_coach' && cleanBranch) {
    const alreadyHasBranch = currentCoachBranches.some(b => b.toLowerCase() === cleanBranch.toLowerCase());
    if (alreadyHasBranch && currentRoles.includes('qa_coach')) {
      showToast(`"${cleanBranch}" branşında koç kaydınız zaten mevcut! Hesabınıza giriş yapılıyor...`);
      await enterAppWithUser(signInData.user);
      return true;
    }
    if (!currentCoachBranches.some(b => b.toLowerCase() === cleanBranch.toLowerCase())) {
      currentCoachBranches.push(cleanBranch);
    }
  } else if (currentRoles.includes(role)) {
    showToast(`Bu rol (${roleLabels[role] || role}) hesabınızda zaten kayıtlı! Giriş yapılıyor...`);
    await enterAppWithUser(signInData.user);
    return true;
  }

  if (!currentRoles.includes(role)) currentRoles.push(role);
  const mergedBranches = [prof?.branches, cleanBranch].filter(Boolean).join(', ');

  await supabaseClient.from('profiles').update({
    role,
    roles: currentRoles,
    coach_branches: currentCoachBranches,
    branches: mergedBranches || prof?.branches || null
  }).eq('id', uid);

  showToast(`✅ Mevcut hesabınıza ${cleanBranch ? cleanBranch + ' branşı ve ' : ''}${roleLabels[role] || role} yetkisi eklendi!`);
  await enterAppWithUser(signInData.user);
  return true;
}

// --- SORU ÇÖZÜM HAVUZU, FOTOĞRAF YÜKLEME, SOHBET & YILDIZLI ARŞİV ---
const QA_BRANCHES = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe / Edebiyat', 'Tarih', 'Coğrafya', 'İngilizce'];
const QA_GRADES = ['5-8. Sınıf (LGS)', '9. Sınıf', '10. Sınıf', '11. Sınıf', '12. Sınıf', 'YKS (TYT)', 'YKS (AYT)', 'KPSS / DGS'];

async function loadQaThreadsAndQuestions() {
  const [{ data: qs }, { data: ths }] = await Promise.all([
    supabaseClient.from('questions').select('*').order('created_at', { ascending: false }),
    supabaseClient.from('question_threads').select('*').order('created_at', { ascending: true })
  ]);
  if (qs) db.questions = qs;
  db.questionThreads = ths || [];
}

function renderQaPortalPage(onlyArchive = false) {
  const isCoach = state.role === 'qa_coach' || state.role === 'teacher';
  const myId = DB.currentUser?.id;
  const prof = DB.currentProfile || {};
  const myBranches = Array.isArray(prof.coach_branches) && prof.coach_branches.length
    ? prof.coach_branches
    : (prof.branches ? prof.branches.split(',').map(x => x.trim()).filter(Boolean) : []);

  const defaultCoachFilter = (isCoach && myBranches.length === 1) ? myBranches[0] : 'ALL';
  const selectedBranchFilter = state.qaBranchFilter || defaultCoachFilter;
  if (isCoach && !onlyArchive && selectedBranchFilter === 'ALL' && myBranches.length > 0) {
    list = list.filter(q => myBranches.some(b => b.toLowerCase() === (q.branch || '').toLowerCase()) || q.solver_id === myId);
  }
  let list = [...(db.questions || [])];

  if (onlyArchive) {
    list = isCoach
      ? list.filter(q => q.solver_id === myId)
      : list.filter(q => (q.user_id === myId || !q.user_id) && q.is_starred);
  } else if (!isCoach) {
    // Öğrenci kendi sorduğu soruları + genel havuzu görsün (önce kendi soruları)
    list.sort((a, b) => (a.user_id === myId ? -1 : 1));
  }

  if (selectedBranchFilter !== 'ALL') {
    list = list.filter(q => (q.branch || '').toLowerCase() === selectedBranchFilter.toLowerCase());
  }

  return `
  ${intro(
    onlyArchive ? (isCoach ? 'Çözdüğüm Sorular Arşivi' : '⭐ Yıldızlı Soru Arşivim') : (isCoach ? 'Soru Havuzu & Koç Çözüm Merkezi' : '📸 Soru Sor & Çözüm Al'),
    onlyArchive
      ? 'Kaydettiğiniz önemli soruları, çözümleri ve koçla yaptığınız soru içi sohbetleri buradan tekrar inceleyin.'
      : (isCoach ? 'Branşınızdaki öğrenci sorularını fotoğraflı veya yazılı çözün; öğrenci devam sorusu sorduğunda sohbet üzerinden yanıtlayın.' : 'Çözemediğiniz sorunun fotoğrafını çekin, branş ve sınıf seçip gönderin. Cevap gelince koçla sohbet başlatıp soruyu arşivinize yıldızlayın.')
  )}

  <!-- KOÇ İSE: YENİ BRANŞ EKLEME ÇUBUĞU (AYNI HESAPTAN BİRDEN FAZLA BRANŞ) -->
  ${(isCoach && (!isAnswered || q.solver_id === myId)) ? `
  <article class="card" style="margin-bottom:16px;padding:14px 18px;background:#f8f9ff;border:1px solid #dfe3ff;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div>
        <strong style="font-size:13.5px;color:#3730a3;">🎓 Aktif Koçluk Branşlarınız: ${myBranches.length ? myBranches.map(b => `<span class="pill purple" style="margin-left:4px;">${escapeHtml(b)}</span>`).join('') : '<span style="color:var(--muted);">Henüz branş eklenmedi</span>'}</strong>
        <div style="font-size:12px;color:var(--muted);margin-top:3px;">Aynı e-posta ile birden fazla branştan soru çözebilirsiniz (Aynı branş ikinci kez eklenemez).</div>
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        <select id="addCoachBranchSelect" style="padding:8px 10px;border:1px solid var(--line);border-radius:10px;font-size:12.5px;">
          ${QA_BRANCHES.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
        <button type="button" class="btn btn-primary" id="addCoachBranchBtn" style="padding:8px 12px;font-size:12.5px;">+ Branş Ekle</button>
      </div>
    </div>
  </article>` : ''}

  <!-- ÖĞRENCİ İSE: FOTOĞRAFLI, BRANŞLI VE SINIFLI SORU SORMA FORMU -->
  ${(!isCoach && !onlyArchive) ? `
  <article class="card" style="margin-bottom:18px;">
    <div class="card-head"><div><h3>📸 Yeni Soru Sor</h3><p>Sorunun fotoğrafını ekleyin, branş ve sınıf düzeyini seçin</p></div></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:10px;">
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">Ders / Branş</label>
        <select id="qaNewBranch" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          ${QA_BRANCHES.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">Sınıf / Sınav Düzeyi</label>
        <select id="qaNewGrade" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          ${QA_GRADES.map(g => `<option value="${g}">${g}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">📷 Soru Fotoğrafı Ekle</label>
        <input type="file" id="qaNewImageInput" accept="image/*" style="width:100%;padding:7px;border:1px dashed #5b5bd6;border-radius:10px;font-size:12px;background:#fafbff;" />
      </div>
    </div>
    <textarea id="qaNewQuestionText" rows="3" placeholder="Sorunuzu veya takıldığınız noktayı yazın (Örn: 2. dereceden denklemde delta sıfırdan küçükse kök nasıl yorumlanır?)..." style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:13px;margin-bottom:10px;"></textarea>
    <div style="display:flex;justify-content:flex-end;">
      <button type="button" class="btn btn-primary" id="submitNewQaQuestionBtn">🚀 Soruyu Havuza Gönder</button>
    </div>
  </article>` : ''}

  <!-- BRANŞ FİLTRESİ -->
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:14px;">
    <span style="font-size:12.5px;font-weight:700;color:var(--muted);">Branş Filtrele:</span>
    <button type="button" class="btn ${selectedBranchFilter === 'ALL' ? 'btn-primary' : 'btn-light'}" style="padding:5px 10px;font-size:12px;" data-qa-filter="ALL">Tümü</button>
    ${QA_BRANCHES.map(b => `
      <button type="button" class="btn ${selectedBranchFilter === b ? 'btn-primary' : 'btn-light'}" style="padding:5px 10px;font-size:12px;" data-qa-filter="${b}">${b}</button>
    `).join('')}
  </div>

  <!-- SORU LİSTESİ, ÇÖZÜMLER, YILDIZLAMA VE SORU İÇİ CANLI SOHBET -->
  <div style="display:flex;flex-direction:column;gap:16px;">
    ${list.length ? list.map(q => {
      const threads = (db.questionThreads || []).filter(t => t.question_id === q.id);
      const isAnswered = Boolean(q.answer || q.status === 'Cevaplandı');
      const isMine = q.user_id === myId;
      const canChat = isAnswered && (isMine || q.solver_id === myId || isCoach);

      return `
      <article class="card" style="border-left:4px solid ${isAnswered ? '#10b981' : '#f59e0b'};">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="pill purple">${escapeHtml(q.branch || q.subject || 'Genel')}</span>
            <span class="pill blue">${escapeHtml(q.grade_level || 'YKS')}</span>
            <span class="pill ${isAnswered ? 'green' : 'amber'}">${isAnswered ? '✓ Cevaplandı' : '⏳ Çözüm Bekliyor'}</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn btn-light" data-toggle-star-qa="${q.id}" style="padding:5px 10px;font-size:12px;${q.is_starred ? 'background:#fef3c7;border-color:#f59e0b;color:#b45309;font-weight:700;' : ''}">
              ${q.is_starred ? '⭐ Arşivde Kayıtlı' : '☆ Yıldızla & Arşivle'}
            </button>
          </div>
        </div>

        <p style="font-size:14px;font-weight:600;margin:0 0 10px;line-height:1.5;">${escapeHtml(q.question || q.title || '')}</p>

        ${q.image_url ? `
        <div style="margin-bottom:12px;">
          <a href="${escapeHtml(q.image_url)}" target="_blank" title="Tam boyut görüntüle">
            <img src="${escapeHtml(q.image_url)}" alt="Soru Fotoğrafı" style="max-width:100%;max-height:280px;border-radius:12px;border:1px solid var(--line);object-fit:contain;background:#f8fafc;" />
          </a>
        </div>` : ''}

        <!-- KOÇUN ÇÖZÜMÜ -->
        ${isAnswered ? `
        <div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:12px;padding:12px 14px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:13px;color:#166534;">✍️ Çözüm (${escapeHtml(q.solver_name || 'Branş Koçu')})</strong>
            <span style="font-size:11px;color:#15803d;">Doğrulanmış Çözüm</span>
          </div>
          <p style="margin:0;font-size:13.5px;color:#14532d;line-height:1.55;">${escapeHtml(q.answer || '')}</p>
          ${q.answer_image_url ? `<img src="${escapeHtml(q.answer_image_url)}" alt="Çözüm Fotoğrafı" style="max-width:100%;max-height:240px;border-radius:10px;margin-top:8px;border:1px solid #86efac;" />` : ''}
        </div>` : ''}

        <!-- KOÇ İSE ÇÖZÜM GÖNDERME ALANI -->
        ${(isCoach && (!isAnswered || q.solver_id === myId)) ? `
        <div style="background:#f8fafc;border:1px dashed var(--line);border-radius:12px;padding:10px 12px;margin-bottom:12px;">
          <strong style="font-size:12.5px;display:block;margin-bottom:6px;">${isAnswered ? 'Çözümü Güncelle / Ek Çözüm Yaz' : '✍️ Bu Soruyu Çöz ve Gönder'}</strong>
          <textarea id="coachAnsText_${q.id}" rows="2" placeholder="Adım adım çözüm açıklamasını yazın..." style="width:100%;padding:8px;border:1px solid var(--line);border-radius:8px;font-size:12.5px;margin-bottom:8px;">${escapeHtml(q.answer || '')}</textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <input type="file" id="coachAnsImg_${q.id}" accept="image/*" style="font-size:11.5px;" />
            <button type="button" class="btn btn-primary" data-submit-qa-answer="${q.id}" style="padding:7px 14px;font-size:12.5px;">✓ Çözümü Yayınla</button>
          </div>
        </div>` : ''}

        <!-- SORU CEVAPLANINCA AÇILAN CANLI SOHBET (SORAN <-> ÇÖZEN KOÇ) -->
        ${canChat ? `
        <div style="border-top:1px solid var(--line);padding-top:10px;margin-top:4px;">
          <strong style="font-size:12.5px;color:#3730a3;display:block;margin-bottom:8px;">💬 Soru Hakkında Sohbet (${threads.length} mesaj) — Anlamadığınız yeri koça sorun</strong>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:220px;overflow-y:auto;margin-bottom:8px;padding:8px;background:#f8fafc;border-radius:10px;">
            ${threads.length ? threads.map(th => {
              const mineMsg = th.sender_id === myId;
              return `
              <div style="align-self:${mineMsg ? 'flex-end' : 'flex-start'};max-width:82%;background:${mineMsg ? '#eef2ff' : '#fff'};border:1px solid ${mineMsg ? '#c7d2fe' : 'var(--line)'};padding:7px 11px;border-radius:10px;">
                <div style="font-size:10.5px;font-weight:700;color:${mineMsg ? '#3730a3' : '#0f766e'};margin-bottom:2px;">${escapeHtml(th.sender_name || 'Kullanıcı')}</div>
                <div style="font-size:12.5px;line-height:1.45;">${escapeHtml(th.message)}</div>
              </div>`;
            }).join('') : '<span style="font-size:12px;color:var(--muted);">Henüz ek soru sorulmadı. Çözümle ilgili aklınıza takılan adımı aşağıdan sorabilirsiniz.</span>'}
          </div>
          <div style="display:flex;gap:8px;">
            <input id="qaThreadInput_${q.id}" type="text" placeholder="Çözen koça soruyla ilgili devam sorusu yazın..." style="flex:1;padding:8px 11px;border:1px solid var(--line);border-radius:10px;font-size:12.5px;" />
            <button type="button" class="btn btn-primary" data-send-qa-thread="${q.id}" style="padding:8px 14px;font-size:12.5px;">Gönder</button>
          </div>
        </div>` : ''}
      </article>`;
    }).join('') : '<article class="card"><p style="font-size:13px;color:var(--muted);">Bu filtreye uygun soru bulunamadı.</p></article>'}
  </div>`;
}

if (typeof pageRegistry !== 'undefined') {
  pageRegistry['questions'] = { title: 'Soru Havuzu', render: () => renderQaPortalPage(false) };
  pageRegistry['qa-archive'] = { title: 'Yıldızlı Arşivim', render: () => renderQaPortalPage(true) };
}

document.addEventListener('click', async (e) => {
  // 1. Branş Filtreleme
  const filterBtn = e.target.closest('[data-qa-filter]');
  if (filterBtn) {
    state.qaBranchFilter = filterBtn.dataset.qaFilter;
    renderApp();
  }

  // 2. Koç Hesabına Yeni Branş Ekleme (Aynı branşta kayıtlıysa uyarır)
  if (e.target && e.target.id === 'addCoachBranchBtn') {
    const branch = document.getElementById('addCoachBranchSelect')?.value;
    if (!branch || !DB.currentUser) return;
    const prof = DB.currentProfile || {};
    const list = Array.isArray(prof.coach_branches) ? [...prof.coach_branches] : [];

    if (list.some(b => b.toLowerCase() === branch.toLowerCase())) {
      return showToast(`⚠ "${branch}" branşında zaten kaydınız bulunuyor!`);
    }

    list.push(branch);
    const mergedStr = Array.from(new Set([...(prof.branches ? prof.branches.split(',').map(x => x.trim()).filter(Boolean) : []), ...list])).join(', ');
    await supabaseClient.from('profiles').update({
      coach_branches: list,
      branches: mergedStr
    }).eq('id', DB.currentUser.id);

    prof.coach_branches = list;
    prof.branches = mergedStr;
    showToast(`✅ "${branch}" branşı koç profilinize eklendi!`);
    renderApp();
  }

  // 3. Öğrenci Fotoğraflı + Branşlı + Sınıflı Soru Gönderme
  if (e.target && e.target.id === 'submitNewQaQuestionBtn') {
    const branch = document.getElementById('qaNewBranch')?.value || 'Matematik';
    const grade = document.getElementById('qaNewGrade')?.value || 'YKS (TYT)';
    const text = document.getElementById('qaNewQuestionText')?.value.trim();
    const fileInput = document.getElementById('qaNewImageInput');
    const file = fileInput?.files?.[0];

    if (!text && !file) {
      return showToast('Lütfen soru metnini yazın veya sorunun fotoğrafını ekleyin.');
    }

    let uploadedUrl = null;
    if (file) {
      try {
        uploadedUrl = await uploadChatImageFile(file);
      } catch (err) {
        return showToast('Fotoğraf yüklenemedi: ' + err.message);
      }
    }

    const { error } = await supabaseClient.from('questions').insert({
      user_id: DB.currentUser.id,
      student_name: state.userName,
      subject: branch,
      branch: branch,
      grade_level: grade,
      question: text || `${branch} (${grade}) Fotoğraflı Soru`,
      image_url: uploadedUrl,
      status: 'Bekliyor',
      is_starred: false
    });

    if (error) return showToast('Soru gönderilemedi: ' + error.message);

    await loadQaThreadsAndQuestions();
    showToast('🚀 Sorunuz başarıyla havuza gönderildi!');
    renderApp();
  }

  // 4. Koç Soruyu Çözüp Yayınladığında
  const solveBtn = e.target.closest('[data-submit-qa-answer]');
  if (solveBtn) {
    const qId = solveBtn.dataset.submitQaAnswer;
    const ansText = document.getElementById(`coachAnsText_${qId}`)?.value.trim();
    const ansFile = document.getElementById(`coachAnsImg_${qId}`)?.files?.[0];

    if (!ansText && !ansFile) return showToast('Lütfen çözüm açıklaması yazın veya çözüm fotoğrafı ekleyin.');

    let ansImgUrl = null;
    if (ansFile) {
      try {
        ansImgUrl = await uploadChatImageFile(ansFile);
      } catch (err) {
        return showToast('Çözüm fotoğrafı yüklenemedi: ' + err.message);
      }
    }

    const targetQuestion = (db.questions || []).find(x => x.id === qId);
    const isAlreadySolvedByOther = targetQuestion && targetQuestion.status === 'Cevaplandı' && targetQuestion.solver_id && targetQuestion.solver_id !== DB.currentUser.id;
    if (isAlreadySolvedByOther) {
      await loadQaThreadsAndQuestions();
      renderApp();
      return showToast('⚡ Geç kaldınız! Bu soru az önce başka bir koç tarafından çözülüp kapıldı.');
    }

    const isFirstSolve = !targetQuestion || targetQuestion.status !== 'Cevaplandı';
    const updatePayload = {
      answer: ansText || 'Fotoğraflı çözüm eklendi.',
      status: 'Cevaplandı',
      solver_id: DB.currentUser.id,
      solver_name: state.userName
    };
    if (ansImgUrl) updatePayload.answer_image_url = ansImgUrl;

    let query = supabaseClient.from('questions').update(updatePayload).eq('id', qId);
    if (isFirstSolve) {
      query = query.eq('status', 'Bekliyor');
    }

    const { data: updatedRows, error } = await query.select();
    if (error) return showToast('Çözüm kaydedilemedi: ' + error.message);

    if (isFirstSolve && (!updatedRows || updatedRows.length === 0)) {
      await loadQaThreadsAndQuestions();
      renderApp();
      return showToast('⚡ Bu soru saniyeler önce başka bir koç tarafından çözüldü!');
    }

    if (isFirstSolve) {
      const prof = DB.currentProfile || {};
      const nextPoints = Number(prof.coach_points || 0) + 5;
      await supabaseClient.from('profiles').update({ coach_points: nextPoints }).eq('id', DB.currentUser.id);
      prof.coach_points = nextPoints;
      await loadCoachWalletAndPayouts();
      showToast(`🏆 Soruyu ilk siz çözdünüz! +5 Puan kazandınız (Toplam: ${nextPoints} Puan)`);
    } else {
      showToast('✅ Çözümünüz güncellendi!');
    }

    await loadQaThreadsAndQuestions();
    renderApp();
  }

  // 5. Soruyu Yıldızla ve Arşive Kaydet / Çıkar
  const starBtn = e.target.closest('[data-toggle-star-qa]');
  if (starBtn) {
    const qId = starBtn.dataset.toggleStarQa;
    const targetQ = (db.questions || []).find(x => x.id === qId);
    if (!targetQ) return;
    const nextStar = !targetQ.is_starred;

    await supabaseClient.from('questions').update({ is_starred: nextStar }).eq('id', qId);
    targetQ.is_starred = nextStar;
    showToast(nextStar ? '⭐ Soru Yıldızlı Arşivinize kaydedildi!' : 'Soru yıldızlı arşivden çıkarıldı.');
    renderApp();
  }

  // 6. Cevaplanan Soru Altında Soran <-> Çözen Koç Sohbet Mesajı Gönderme
  const threadBtn = e.target.closest('[data-send-qa-thread]');
  if (threadBtn) {
    const qId = threadBtn.dataset.sendQaThread;
    const inp = document.getElementById(`qaThreadInput_${qId}`);
    const msg = inp?.value.trim();
    if (!msg) return;

    const { error } = await supabaseClient.from('question_threads').insert({
      question_id: qId,
      sender_id: DB.currentUser.id,
      sender_name: `${state.userName} (${roleLabels[state.role] || state.role})`,
      sender_role: state.role,
      message: msg
    });

    if (error) return showToast('Mesaj gönderilemedi: ' + error.message);
    await loadQaThreadsAndQuestions();
    renderApp();
  }
});


// --- BRANŞ BAZLI İLK ÇÖZEN KAPAR (+5 PUAN) & KOÇ ÖDEME CÜZDANI (200 PUAN = 100 TL) ---
async function loadCoachWalletAndPayouts() {
  if (!DB.currentUser) return;
  const { data: prof } = await supabaseClient
    .from('profiles')
    .select('coach_points')
    .eq('id', DB.currentUser.id)
    .single();

  if (prof && DB.currentProfile) {
    DB.currentProfile.coach_points = prof.coach_points ?? 0;
  }

  const { data: payouts } = await supabaseClient
    .from('payout_requests')
    .select('*')
    .eq('coach_id', DB.currentUser.id)
    .order('created_at', { ascending: false });

  db.payoutRequests = payouts || [];
}

function renderCoachWalletCard() {
  const prof = DB.currentProfile || {};
  const pts = Number(prof.coach_points || 0);
  const tlEquivalent = (pts * 0.5).toFixed(2).replace('.', ',');
  const canWithdraw = pts >= 200;
  const pct = Math.min(100, Math.round((pts / 200) * 100));
  const payouts = db.payoutRequests || [];

  return `
  <article class="card" style="margin-bottom:16px;background:linear-gradient(135deg,#f5f7ff 0%,#eefcf6 100%);border:1px solid #c7d2fe;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
      <div>
        <span class="pill purple" style="margin-bottom:6px;display:inline-block;">🏆 İlk Çözen Kapar Sistemi • Soru Başına +5 Puan</span>
        <h3 style="margin:0 0 4px;font-size:18px;">Koç Kazanç & Puan Cüzdanı</h3>
        <div style="font-size:13px;color:#334155;">
          Mevcut Puanınız: <strong style="font-size:16px;color:#4f46e5;">${pts} Puan</strong>
          <span style="margin:0 6px;">•</span>
          Bakiye Karşılığı: <strong style="font-size:16px;color:#059669;">${tlEquivalent} TL</strong>
          <span style="font-size:11.5px;color:var(--muted);"> (200 Puan = 100 TL)</span>
        </div>
        <div style="margin-top:8px;background:#e2e8f0;height:8px;border-radius:99px;max-width:340px;overflow:hidden;">
          <div style="width:${pct}%;height:100%;background:${canWithdraw ? '#10b981' : '#6366f1'};transition:.3s;"></div>
        </div>
        <div style="font-size:11.5px;color:var(--muted);margin-top:4px;">
          ${canWithdraw ? '🎉 Tebrikler! 200 puan barajını geçtiniz, 100 TL çekim talebi verebilirsiniz.' : `100 TL ödeme eşiğine ulaşmak için ${200 - pts} puan (${Math.ceil((200 - pts) / 5)} soru) kaldı.`}
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;min-width:250px;">
        <input id="coachPayoutIban" type="text" placeholder="TR00 0000 0000 0000 0000 0000 00" style="padding:8px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12.5px;background:#fff;" />
        <button type="button" id="requestCoachPayoutBtn" class="btn ${canWithdraw ? 'btn-primary' : 'btn-light'}" ${canWithdraw ? '' : 'disabled'} style="padding:9px 14px;font-size:12.5px;opacity:${canWithdraw ? '1' : '0.65'};">
          💸 200 Puan Kullan → 100 TL Çek
        </button>
      </div>
    </div>

    ${payouts.length ? `
    <div style="margin-top:12px;padding-top:10px;border-top:1px dashed #cbd5e1;font-size:12px;">
      <strong>Son Ödeme Talepleriniz:</strong>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
        ${payouts.slice(0, 4).map(p => `
          <span style="background:#fff;border:1px solid var(--line);padding:5px 10px;border-radius:8px;">
            <strong>${p.amount_tl} TL</strong> (${p.points_used} Puan) — <span style="color:#059669;font-weight:700;">${escapeHtml(p.status)}</span>
          </span>
        `).join('')}
      </div>
    </div>` : ''}
  </article>`;
}

document.addEventListener('click', async (e) => {
  // 200 Puanda 100 TL Odeme Talebi Olusturma
  if (e.target && e.target.id === 'requestCoachPayoutBtn') {
    const prof = DB.currentProfile || {};
    const currentPts = Number(prof.coach_points || 0);
    if (currentPts < 200) {
      return showToast('Ödeme talebi için en az 200 puan toplamalısınız.');
    }

    const iban = document.getElementById('coachPayoutIban')?.value.trim().toUpperCase();
    if (!iban || iban.replace(/\s+/g, '').length < 16) {
      return showToast('Lütfen geçerli bir TR IBAN numarası girin.');
    }

    const nextPts = currentPts - 200;

    const { error: reqErr } = await supabaseClient.from('payout_requests').insert({
      coach_id: DB.currentUser.id,
      coach_name: state.userName,
      iban: iban,
      points_used: 200,
      amount_tl: 100.00,
      status: 'Ödeme Sırasında'
    });

    if (reqErr) return showToast('Talep oluşturulamadı: ' + reqErr.message);

    await supabaseClient.from('profiles').update({ coach_points: nextPts }).eq('id', DB.currentUser.id);
    prof.coach_points = nextPts;
    await loadCoachWalletAndPayouts();

    showToast('🎉 100 TL ödeme talebiniz alındı! Bakiyenizden 200 puan düşüldü.');
    renderApp();
  }
});


// --- ÖZEL DERS PAZARYERİ: EĞİTMEN İLANI, ÖĞRENCİ TALEBİ, İL/İLÇE/BRANŞ FİLTRESİ ---
const TR_CITIES = ['Tümü', 'İstanbul', 'Ankara', 'İzmir', 'Ordu', 'Bursa', 'Antalya', 'Adana', 'Konya', 'Gaziantep', 'Samsun', 'Trabzon', 'Eskişehir', 'Mersin', 'Kayseri', 'Kocaeli'];
const TUTOR_BRANCHES = ['Matematik', 'Geometri', 'Fizik', 'Kimya', 'Biyoloji', 'Türkçe / Edebiyat', 'İngilizce', 'İlköğretim Matematik', 'Fen Bilimleri', 'Yazılım / Kodlama', 'Piyano / Müzik'];

async function loadTutoringListings() {
  const { data } = await supabaseClient
    .from('tutoring_listings')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false });
  db.tutoringListings = data || [];
}

function renderTutoringMarketplacePage() {
  const isTutor = state.role === 'tutor' || state.role === 'teacher';
  const myId = DB.currentUser?.id;
  const prof = DB.currentProfile || {};

  // Varsayılan sekme: Eğitmense kendi ilan formu + öğrenci talepleri; Öğrenciyse eğitmen vitrini + talep formu
  const activeTab = state.tutorMarketTab || (isTutor ? 'tutors' : 'tutors');
  const fCity = state.tutorFilterCity || 'Tümü';
  const fDistrict = (state.tutorFilterDistrict || '').trim().toLowerCase();
  const fBranch = state.tutorFilterBranch || 'Tümü';
  const fMode = state.tutorFilterMode || 'Tümü';
  const fMaxPrice = Number(state.tutorFilterMaxPrice || 0);

  const allListings = db.tutoringListings || [];
  const filteredListings = allListings.filter(item => {
    const typeOk = activeTab === 'seekers' ? item.listing_type === 'seeker' : item.listing_type !== 'seeker';
    if (!typeOk) return false;
    if (fCity !== 'Tümü' && (item.city || '').toLowerCase() !== fCity.toLowerCase()) return false;
    if (fDistrict && !(item.district || '').toLowerCase().includes(fDistrict)) return false;
    if (fBranch !== 'Tümü' && (item.branch || '').toLowerCase() !== fBranch.toLowerCase()) return false;
    if (fMode !== 'Tümü') {
      const m = (item.delivery_mode || '').toLowerCase();
      if (fMode === 'Online' && !m.includes('online')) return false;
      if (fMode === 'Yüz Yüze' && !m.includes('yüz')) return false;
    }
    if (fMaxPrice > 0 && Number(item.hourly_rate || 0) > fMaxPrice) return false;
    return true;
  });

  const myListings = allListings.filter(x => x.user_id === myId);

  return `
  ${intro(
    '★ Özel Ders Pazaryeri',
    isTutor
      ? 'Kendinizi tanıtın, branşınızı, saatlik ücretinizi, online/yüz yüze tercihinizi ve il/ilçenizi girerek ilan yayınlayın; öğrenci taleplerine doğrudan teklif verin.'
      : 'Branş, il, ilçe, online/yüz yüze ve bütçe filtresiyle size en uygun eğitmeni bulun veya kendi özel ders talep ilanınızı yayınlayın.'
  )}

  <!-- HIZLI GEÇİŞ SEKME BUTONLARI -->
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px;">
    <button type="button" class="btn ${activeTab === 'tutors' ? 'btn-primary' : 'btn-light'}" data-tutor-tab="tutors" style="padding:9px 16px;font-size:13px;">
      👩‍🏫 Eğitmen İlanları (${allListings.filter(x => x.listing_type !== 'seeker').length})
    </button>
    <button type="button" class="btn ${activeTab === 'seekers' ? 'btn-primary' : 'btn-light'}" data-tutor-tab="seekers" style="padding:9px 16px;font-size:13px;">
      🎓 Öğrenci Ders Talepleri (${allListings.filter(x => x.listing_type === 'seeker').length})
    </button>
    <button type="button" class="btn ${activeTab === 'create' ? 'btn-primary' : 'btn-light'}" data-tutor-tab="create" style="padding:9px 16px;font-size:13px;border:1px solid #5b5bd6;">
      ${isTutor ? '+ Özel Ders İlanı Ver' : '+ Öğrenci Ders Talebi Oluştur'}
    </button>
  </div>

  <!-- İLAN / TALEP OLUŞTURMA FORMU -->
  ${activeTab === 'create' ? `
  <article class="card" style="margin-bottom:18px;border:1px solid #c7d2fe;background:#fafbff;">
    <div class="card-head">
      <div>
        <h3>${isTutor ? '👩‍🏫 Yeni Eğitmen Özel Ders İlanı Yayınla' : '🎓 Yeni Özel Ders Talebi Yayınla'}</h3>
        <p>${isTutor ? 'Öğrenciler il, ilçe ve branş aramalarında bu ilanınızı görecektir.' : 'Eğitmenler aradığınız branş ve ilçeye göre size doğrudan ulaşabilir.'}</p>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin-bottom:10px;">
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">İlan Rolü</label>
        <select id="tlListingType" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          <option value="tutor" ${isTutor ? 'selected' : ''}>Eğitmenim — Özel Ders Veriyorum</option>
          <option value="seeker" ${!isTutor ? 'selected' : ''}>Öğrenci/Veliyim — Özel Ders Arıyorum</option>
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">Ders / Branş</label>
        <select id="tlBranch" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          ${TUTOR_BRANCHES.map(b => `<option value="${b}">${b}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">Sınıf / Seviye</label>
        <input id="tlGrade" placeholder="Örn: YKS, LGS, İlköğretim, 11. Sınıf" value="${escapeHtml(prof.grade_level || 'YKS / Lise')}" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;" />
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">${isTutor ? 'Saatlik Ücret (TL)' : 'Hedef Saatlik Bütçe (TL)'}</label>
        <input id="tlRate" type="number" min="50" step="50" value="600" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;" />
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">Ders Şekli</label>
        <select id="tlMode" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          <option value="Online & Yüz Yüze">Online & Yüz Yüze</option>
          <option value="Online">Sadece Online</option>
          <option value="Yüz Yüze">Sadece Yüz Yüze</option>
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">İl (Şehir)</label>
        <select id="tlCity" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;">
          ${TR_CITIES.filter(c => c !== 'Tümü').map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">İlçe</label>
        <input id="tlDistrict" placeholder="Örn: Kadıköy, Beşiktaş, Ünye, Çankaya" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;" />
      </div>
    </div>

    <div style="margin-bottom:10px;">
      <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">İlan Başlığı</label>
      <input id="tlHeadline" placeholder="${isTutor ? 'Örn: İTÜ Mezunu Öğretmenden Birebir YKS Matematik & Geometri Dersi' : 'Örn: 8. Sınıf LGS Matematik için Haftada 2 Gün Yüz Yüze/Online Hoca Arıyorum'}" style="width:100%;padding:9px;border:1px solid var(--line);border-radius:10px;font-size:13px;" />
    </div>

    <div style="margin-bottom:12px;">
      <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:4px;">${isTutor ? 'Kendinizi Tanıtın (Eğitim, Deneyim, Ders İşleyişi)' : 'Ders Talebi Detayları (Müsait Günler, Hedefler)'}</label>
      <textarea id="tlBio" rows="3" placeholder="Deneyiminizi, kullandığınız kaynakları veya ders planınızı kısaca anlatın..." style="width:100%;padding:10px;border:1px solid var(--line);border-radius:10px;font-size:13px;">${escapeHtml(prof.bio || '')}</textarea>
    </div>

    <div style="display:flex;justify-content:flex-end;gap:8px;">
      <button type="button" class="btn btn-primary" id="publishTutorListingBtn" style="padding:10px 18px;">🚀 İlanı Yayınla</button>
    </div>
  </article>` : `
  <!-- ŞEHİR / İLÇE / BRANŞ / ONLINE-YÜZYÜZE / FİYAT ARAMA FİLTRESİ -->
  <article class="card" style="margin-bottom:18px;padding:14px 16px;">
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end;">
      <div>
        <label style="font-size:11px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px;">Branş</label>
        <select id="filterTutorBranch" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;">
          <option value="Tümü">Tüm Branşlar</option>
          ${TUTOR_BRANCHES.map(b => `<option value="${b}" ${fBranch === b ? 'selected' : ''}>${b}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px;">İl (Şehir)</label>
        <select id="filterTutorCity" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;">
          ${TR_CITIES.map(c => `<option value="${c}" ${fCity === c ? 'selected' : ''}>${c === 'Tümü' ? 'Tüm Şehirler' : c}</option>`).join('')}
        </select>
      </div>
      <div>
        <label style="font-size:11px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px;">İlçe Ara</label>
        <input id="filterTutorDistrict" value="${escapeHtml(state.tutorFilterDistrict || '')}" placeholder="Örn: Kadıköy, Ünye..." style="width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;" />
      </div>
      <div>
        <label style="font-size:11px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px;">Ders Şekli</label>
        <select id="filterTutorMode" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;">
          <option value="Tümü" ${fMode === 'Tümü' ? 'selected' : ''}>Online & Yüz Yüze</option>
          <option value="Online" ${fMode === 'Online' ? 'selected' : ''}>Online</option>
          <option value="Yüz Yüze" ${fMode === 'Yüz Yüze' ? 'selected' : ''}>Yüz Yüze</option>
        </select>
      </div>
      <div>
        <label style="font-size:11px;font-weight:700;color:var(--muted);display:block;margin-bottom:4px;">Max Ücret (TL/Saat)</label>
        <input id="filterTutorMaxPrice" type="number" value="${fMaxPrice > 0 ? fMaxPrice : ''}" placeholder="Örn: 800" style="width:100%;padding:8px;border:1px solid var(--line);border-radius:9px;font-size:12.5px;" />
      </div>
      <div style="display:flex;gap:6px;">
        <button type="button" class="btn btn-primary" id="applyTutorFilterBtn" style="flex:1;padding:8px 10px;font-size:12.5px;">🔍 Filtrele</button>
        <button type="button" class="btn btn-light" id="resetTutorFilterBtn" style="padding:8px 10px;font-size:12.5px;" title="Filtreleri Temizle">↺</button>
      </div>
    </div>
  </article>

  <!-- FİLTRELENMİŞ İLAN KARTLARI -->
  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-bottom:18px;">
    ${filteredListings.length ? filteredListings.map(item => {
      const isMine = item.user_id === myId;
      return `
      <article class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;border-top:4px solid ${item.listing_type === 'seeker' ? '#f59e0b' : '#5b5bd6'};">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="pill purple">${escapeHtml(item.branch)}</span>
            <span class="pill green" style="font-weight:800;">${escapeHtml(String(item.hourly_rate))} TL / Saat</span>
          </div>

          <h3 style="margin:0 0 6px;font-size:16px;line-height:1.35;">${escapeHtml(item.headline || `${item.branch} Özel Ders`)}</h3>

          <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;color:#475569;margin-bottom:8px;">
            <span style="background:#f1f5f9;padding:3px 8px;border-radius:6px;">📍 ${escapeHtml(item.city || 'İstanbul')}${item.district ? ' / ' + escapeHtml(item.district) : ''}</span>
            <span style="background:#eef2ff;color:#3730a3;padding:3px 8px;border-radius:6px;">💻 ${escapeHtml(item.delivery_mode || 'Online & Yüz Yüze')}</span>
            <span style="background:#f8fafc;border:1px solid var(--line);padding:3px 8px;border-radius:6px;">🎯 ${escapeHtml(item.grade_level || 'Tüm Seviyeler')}</span>
          </div>

          <p style="font-size:12.5px;color:var(--muted);line-height:1.5;margin:0 0 8px;">${escapeHtml(item.bio || 'Detaylı bilgi için mesaj gönderebilirsiniz.')}</p>
        </div>

        <div style="padding-top:10px;border-top:1px solid var(--line);display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <strong style="font-size:12.5px;">${item.listing_type === 'seeker' ? '🎓' : '👩‍🏫'} ${escapeHtml(item.author_name)}</strong>
          ${isMine
            ? `<button type="button" class="btn btn-light" data-delete-tutor-listing="${item.id}" style="padding:6px 10px;font-size:11.5px;color:#dc2626;">🗑 İlanı Kaldır</button>`
            : `<button type="button" class="btn btn-primary" data-contact-tutor-id="${item.user_id}" data-contact-tutor-name="${escapeHtml(item.author_name)}" data-contact-branch="${escapeHtml(item.branch)}" style="padding:7px 12px;font-size:12px;">✉ Mesaj Gönder</button>`}
        </div>
      </article>`;
    }).join('') : `
    <article class="card" style="grid-column:1/-1;text-align:center;padding:28px;">
      <p style="font-size:13.5px;color:var(--muted);margin:0 0 10px;">Seçtiğiniz şehir, ilçe veya branş filtresine uygun ilan bulunamadı.</p>
      <button type="button" class="btn btn-primary" data-tutor-tab="create">+ İlk İlanı Siz Oluşturun</button>
    </article>`}
  </section>
  `}

  <!-- KENDİ YAYINLADIĞIM İLANLAR -->
  ${myListings.length ? `
  <article class="card">
    <div class="card-head"><div><h3>📌 Yayındaki İlanlarım (${myListings.length})</h3><p>Kendi oluşturduğunuz eğitmen veya öğrenci ilanları</p></div></div>
    <div style="display:flex;flex-direction:column;gap:8px;">
      ${myListings.map(m => `
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px;">
          <div>
            <strong>${escapeHtml(m.branch)} — ${escapeHtml(m.headline || '')}</strong>
            <div style="font-size:12px;color:var(--muted);">📍 ${escapeHtml(m.city)} / ${escapeHtml(m.district || 'Tümü')} • ${escapeHtml(m.delivery_mode)} • ${m.hourly_rate} TL/saat</div>
          </div>
          <button type="button" class="btn btn-light" data-delete-tutor-listing="${m.id}" style="padding:6px 10px;font-size:12px;color:#dc2626;">Kaldır</button>
        </div>
      `).join('')}
    </div>
  </article>` : ''}`;
}

if (typeof pageRegistry !== 'undefined') {
  pageRegistry['tutoring'] = { title: 'Özel Ders Pazaryeri', render: renderTutoringMarketplacePage };
}

document.addEventListener('click', async (e) => {
  // Sekme degistirme
  const tabBtn = e.target.closest('[data-tutor-tab]');
  if (tabBtn) {
    state.tutorMarketTab = tabBtn.dataset.tutorTab;
    renderApp();
  }

  // Filtre Uygula
  if (e.target && e.target.id === 'applyTutorFilterBtn') {
    state.tutorFilterBranch = document.getElementById('filterTutorBranch')?.value || 'Tümü';
    state.tutorFilterCity = document.getElementById('filterTutorCity')?.value || 'Tümü';
    state.tutorFilterDistrict = document.getElementById('filterTutorDistrict')?.value || '';
    state.tutorFilterMode = document.getElementById('filterTutorMode')?.value || 'Tümü';
    state.tutorFilterMaxPrice = document.getElementById('filterTutorMaxPrice')?.value || '';
    renderApp();
  }

  // Filtre Temizle
  if (e.target && e.target.id === 'resetTutorFilterBtn') {
    state.tutorFilterBranch = 'Tümü';
    state.tutorFilterCity = 'Tümü';
    state.tutorFilterDistrict = '';
    state.tutorFilterMode = 'Tümü';
    state.tutorFilterMaxPrice = '';
    renderApp();
  }

  // Yeni Ozel Ders Ilani / Talebi Yayinla
  if (e.target && e.target.id === 'publishTutorListingBtn') {
    const lType = document.getElementById('tlListingType')?.value || 'tutor';
    const branch = document.getElementById('tlBranch')?.value || 'Matematik';
    const grade = document.getElementById('tlGrade')?.value.trim() || 'YKS / Lise';
    const rate = Number(document.getElementById('tlRate')?.value || 500);
    const mode = document.getElementById('tlMode')?.value || 'Online & Yüz Yüze';
    const city = document.getElementById('tlCity')?.value || 'İstanbul';
    const district = document.getElementById('tlDistrict')?.value.trim() || 'Merkez';
    const headline = document.getElementById('tlHeadline')?.value.trim() || `${branch} Özel Ders (${city} / ${district})`;
    const bio = document.getElementById('tlBio')?.value.trim() || '';

    const { error } = await supabaseClient.from('tutoring_listings').insert({
      user_id: DB.currentUser.id,
      author_name: state.userName,
      listing_type: lType,
      branch,
      grade_level: grade,
      hourly_rate: rate,
      delivery_mode: mode,
      city,
      district,
      headline,
      bio,
      is_active: true
    });

    if (error) return showToast('İlan yayınlanamadı: ' + error.message);

    await loadTutoringListings();
    state.tutorMarketTab = lType === 'seeker' ? 'seekers' : 'tutors';
    showToast('🎉 Özel ders ilanınız başarıyla yayınlandı!');
    renderApp();
  }

  // Ilan Kaldir
  const delBtn = e.target.closest('[data-delete-tutor-listing]');
  if (delBtn) {
    const id = delBtn.dataset.deleteTutorListing;
    await supabaseClient.from('tutoring_listings').delete().eq('id', id);
    await loadTutoringListings();
    showToast('İlan yayından kaldırıldı.');
    renderApp();
  }

  // Ilan Sahibine Dogrudan Mesaj Gonder
  const contactBtn = e.target.closest('[data-contact-tutor-id]');
  if (contactBtn) {
    const targetId = contactBtn.dataset.contactTutorId;
    const targetName = contactBtn.dataset.contactTutorName;
    const branch = contactBtn.dataset.contactBranch;
    if (!targetId) return;

    state.activeChatUserId = targetId;
    state.activeChatUserName = `${targetName} (${branch} Özel Ders)`;
    state.page = 'messages';
    renderApp();
    setTimeout(() => {
      const msgInp = document.getElementById('directChatInput');
      if (msgInp && !msgInp.value) {
        msgInp.value = `Merhaba ${targetName}, ${branch} özel ders ilanınızla ilgili görüşmek istiyorum.`;
      }
    }, 100);
  }
});


// --- CANLI PRODUCTION SYNC: MOCK TEMİZLİĞİ + SUPABASE REALTIME DİNLEYİCİ ---
let eduRealtimeChannel = null;

function purgeDemoSeedData() {
  ['educoach_db_v1', 'educoach_demo_v1', 'educoach_v1'].forEach(k => {
    try { localStorage.removeItem(k); } catch (e) {}
  });
  if (typeof db !== 'undefined') {
    if (!DB.currentUser) {
      db.students = [];
      db.tasks = [];
      db.exams = [];
      db.notes = [];
      db.messages = [];
      db.announcements = [];
    }
  }
}

function initSupabaseRealtime() {
  if (!supabaseClient || !DB.currentUser) return;
  if (eduRealtimeChannel) {
    try { supabaseClient.removeChannel(eduRealtimeChannel); } catch (e) {}
  }

  eduRealtimeChannel = supabaseClient
    .channel('educoach-live-' + DB.currentUser.id)
    // 1. Yeni soru veya cozum yayinlandiginda
    .on('postgres_changes', { event: '*', schema: 'public', table: 'questions' }, async (payload) => {
      await loadQaThreadsAndQuestions();
      if (payload.eventType === 'INSERT' && (state.role === 'qa_coach' || state.role === 'teacher')) {
        showToast(`📸 Yeni ${payload.new.branch || ''} sorusu havuza düştü!`);
      }
      if (payload.eventType === 'UPDATE' && payload.new.user_id === DB.currentUser.id && payload.new.status === 'Cevaplandı') {
        showToast(`✅ Sorunuz ${payload.new.solver_name || 'Koç'} tarafından çözüldü!`);
      }
      if (state.page === 'qa_hub' || state.page === 'qa_archive') renderApp();
    })
    // 2. Soru ici sohbette yeni mesaj geldiginde
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'question_threads' }, async (payload) => {
      await loadQaThreadsAndQuestions();
      if (payload.new.sender_id !== DB.currentUser.id) {
        showToast(`💬 Soru sohbetinde yeni mesaj: ${payload.new.sender_name || ''}`);
      }
      if (state.page === 'qa_hub' || state.page === 'qa_archive') renderApp();
    })
    // 3. Direkt mesaj / Veli-Ogretmen / Ozel ders mesaji geldiginde
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, async (payload) => {
      if (payload.new.receiver_id === DB.currentUser.id) {
        showToast(`✉️ ${payload.new.sender_name || 'Yeni Mesaj'}: ${(payload.new.content || 'Fotoğraf gönderdi').slice(0, 45)}`);
        if (typeof loadDirectMessages === 'function') await loadDirectMessages();
        if (state.page === 'messages') renderApp();
      }
    })
    // 4. Yeni ozel ders ilani yayinlandiginda
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tutoring_listings' }, async () => {
      if (typeof loadTutoringListings === 'function') await loadTutoringListings();
      if (state.page === 'tutoring') renderApp();
    })
    .subscribe();
}

purgeDemoSeedData();
