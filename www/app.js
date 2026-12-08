let state = loadAppData();
let currentRole = 'student';
let currentTab = 'dashboard';
let timerSeconds = 25 * 60;
let timerInterval = null;

const mainEl = document.getElementById('main-content');
const navEl = document.getElementById('bottom-nav');
const roleSwitcher = document.getElementById('role-switcher');
const roleLabel = document.getElementById('active-role-label');

function showToast(msg) {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}
document.getElementById('modal-close').onclick = closeModal;

function renderNetChart() {
  const exams = state.exams.slice(-5);
  if (!exams.length) return '<p class="item-sub">Henüz deneme verisi yok.</p>';
  const w = 360, h = 120, pad = 24;
  const maxNet = 50;
  const pts = exams.map((ex, i) => {
    const x = pad + (i * (w - pad * 2)) / Math.max(1, exams.length - 1);
    const y = h - pad - ((Math.min(maxNet, ex.total) / maxNet) * (h - pad * 2));
    return { x, y, label: ex.name.slice(0, 8), val: ex.total };
  });
  const polyline = pts.map(p => `${p.x},${p.y}`).join(' ');
  const circles = pts.map(p => `
    <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#818cf8" />
    <text x="${p.x}" y="${p.y - 8}" fill="#f8fafc" font-size="10" text-anchor="middle" font-weight="bold">${p.val}</text>
    <text x="${p.x}" y="${h - 4}" fill="#94a3b8" font-size="9" text-anchor="middle">${p.label}</text>
  `).join('');

  return `
    <div class="chart-box">
      <svg viewBox="0 0 ${w} ${h}">
        <polyline fill="none" stroke="#6366f1" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${polyline}" />
        ${circles}
      </svg>
    </div>
  `;
}

function renderNav() {
  const pendingApps = state.applications.filter(a => a.status === 'Beklemede').length;
  const menus = {
    student: [
      { id: 'dashboard', ico: '🏠', label: 'Özet' },
      { id: 'tasks', ico: '✅', label: 'Görevler' },
      { id: 'tutoring', ico: '🎓', label: 'Özel Ders' },
      { id: 'exams', ico: '📈', label: 'Denemeler' }
    ],
    teacher: [
      { id: 'dashboard', ico: '👩‍🏫', label: 'Panel', badge: pendingApps },
      { id: 'tutoring', ico: '📋', label: 'İlanlarım' }
    ],
    coach: [
      { id: 'dashboard', ico: '🧭', label: 'Koçluk' },
      { id: 'exams', ico: '📊', label: 'Analiz' }
    ],
    parent: [
      { id: 'dashboard', ico: '👨‍👩‍👧', label: 'Veli Takip' },
      { id: 'exams', ico: '📈', label: 'Gelişim' }
    ],
    admin: [
      { id: 'dashboard', ico: '🛡️', label: 'Sistem' }
    ]
  };

  const items = menus[currentRole] || menus.student;
  if (!items.some(i => i.id === currentTab)) currentTab = items[0].id;

  navEl.innerHTML = items.map(item => `
    <button class="nav-btn ${currentTab === item.id ? 'active' : ''}" onclick="switchTab('${item.id}')">
      <span class="ico">${item.ico}</span>
      <span>${item.label}</span>
      ${item.badge ? `<span class="badge-dot">${item.badge}</span>` : ''}
    </button>
  `).join('');
}

window.switchTab = function(tab) {
  currentTab = tab;
  render();
};

roleSwitcher.onchange = (e) => {
  currentRole = e.target.value;
  const names = {
    student: 'Öğrenci Paneli',
    teacher: 'Öğretmen Paneli (Zeynep Altun)',
    coach: 'Eğitim Koçu Paneli',
    parent: 'Veli Bilgilendirme Paneli',
    admin: 'Sistem Yönetici Paneli'
  };
  roleLabel.textContent = names[currentRole];
  currentTab = 'dashboard';
  render();
};

function renderStudentDashboard() {
  const doneCount = state.tasks.filter(t => t.done).length;
  const totalCount = state.tasks.length || 1;
  const pct = Math.round((doneCount / totalCount) * 100);
  const dashOffset = 188 - (188 * pct) / 100;
  const lastExam = state.exams[state.exams.length - 1];

  return `
    <div class="card hero-stats">
      <div>
        <div class="streak-pill">🔥 ${state.streak} Günlük Kesintisiz Seri</div>
        <h2>Harika gidiyorsun, Elif!</h2>
        <p class="item-sub">Bugün ${doneCount}/${totalCount} görev tamamlandı • ${state.pomodoroSessions} Pomodoro</p>
      </div>
      <div class="ring-wrap">
        <svg width="76" height="76">
          <circle cx="38" cy="38" r="30" stroke="#334155" stroke-width="7" fill="none" />
          <circle cx="38" cy="38" r="30" stroke="#10b981" stroke-width="7" fill="none"
            stroke-dasharray="188" stroke-dashoffset="${dashOffset}" stroke-linecap="round" />
        </svg>
        <span class="ring-label">%${pct}</span>
      </div>
    </div>

    <div class="grid-2">
      <div class="stat-box">
        <span>Son Deneme Neti</span>
        <strong>${lastExam ? lastExam.total + ' Net' : '-'}</strong>
      </div>
      <div class="stat-box">
        <span>Özel Ders Başvurusu</span>
        <strong>${state.applications.length} Talep</strong>
      </div>
    </div>

    <div class="card pomodoro-box">
      <div class="card-header">
        <h3>⏱️ Odaklanma Sayacı (Pomodoro)</h3>
        <span class="tag">${state.pomodoroSessions} Oturum</span>
      </div>
      <div id="pomodoro-time" class="timer-display">${formatTime(timerSeconds)}</div>
      <div class="btn-row">
        <button class="btn" onclick="startPomodoro()">Başlat</button>
        <button class="btn ghost" onclick="pausePomodoro()">Duraklat</button>
        <button class="btn ghost" onclick="resetPomodoro()">Sıfırla</button>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📈 Son Denemeler Net Grafiği</h3>
        <button class="btn sm ghost" onclick="switchTab('exams')">Tümü</button>
      </div>
      ${renderNetChart()}
    </div>
  `;
}

function renderTasksTab() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>✅ Günlük Çalışma Programı</h3>
        <button class="btn sm" onclick="openAddTaskModal()">+ Görev Ekle</button>
      </div>
      ${state.tasks.map(t => `
        <div class="list-item ${t.done ? 'done' : ''}">
          <div onclick="toggleTask(${t.id})" style="cursor:pointer; flex:1;">
            <div class="item-title">${t.done ? '☑️' : '⬜'} ${t.title}</div>
            <div class="item-sub">${t.detail} • <span class="tag">${t.tag}</span> <span class="tag amber">${t.assignedBy}</span></div>
          </div>
          <button class="icon-btn" onclick="deleteTask(${t.id})">🗑️</button>
        </div>
      `).join('')}
    </div>
  `;
}

function renderTutoringTab() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>🎓 Birebir Özel Ders İlanları</h3>
        ${currentRole === 'teacher' ? `<button class="btn sm" onclick="openNewListingModal()">+ İlan Yayınla</button>` : ''}
      </div>
      ${state.tutoringListings.map(item => `
        <div class="list-item" style="flex-direction:column; align-items:flex-start;">
          <div style="display:flex; justify-content:space-between; width:100%;">
            <strong>${item.subject}</strong>
            <span class="tag green">${item.price}</span>
          </div>
          <div class="item-sub">👩‍🏫 ${item.teacher} • ${item.level} • ${item.mode}</div>
          <p class="item-sub" style="margin-top:6px;">${item.bio}</p>
          ${currentRole === 'student' ? `
            <button class="btn sm" style="margin-top:8px;" onclick="openApplyModal(${item.id})">Ders Talebi Gönder</button>
          ` : ''}
        </div>
      `).join('')}
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📩 Özel Ders Başvuruları & Durum</h3>
      </div>
      ${state.applications.map(app => `
        <div class="list-item">
          <div>
            <div class="item-title">${app.subject} (${app.teacher})</div>
            <div class="item-sub">Öğrenci: ${app.studentName} • "${app.note}"</div>
          </div>
          <span class="tag ${app.status === 'Onaylandı' ? 'green' : app.status === 'Reddedildi' ? 'red' : 'amber'}">${app.status}</span>
        </div>
      `).join('')}
    </div>
  `;
}

function renderExamsTab() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>📊 Deneme Net Gelişimi</h3>
        ${currentRole === 'student' || currentRole === 'coach' ? `<button class="btn sm" onclick="openAddExamModal()">+ Deneme Gir</button>` : ''}
      </div>
      ${renderNetChart()}
      <div style="margin-top:12px;">
        ${state.exams.slice().reverse().map(ex => `
          <div class="list-item">
            <div>
              <div class="item-title">${ex.name}</div>
              <div class="item-sub">Tarih: ${ex.date} • LGS Puanı: ${ex.score}</div>
            </div>
            <span class="tag green">${ex.total} Net</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderTeacherDashboard() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>👩‍🏫 Gelen Özel Ders Talepleri (Canlı Akış)</h3>
        <button class="btn sm" onclick="openNewListingModal()">+ Yeni İlan</button>
      </div>
      <p class="item-sub" style="margin-bottom:12px;">Öğrencilerin gönderdiği talepleri onayladığınızda öğrenci ekranında anında güncellenir.</p>
      ${state.applications.map(app => `
        <div class="list-item" style="flex-direction:column; align-items:flex-start;">
          <div style="display:flex; justify-content:space-between; width:100%;">
            <strong>${app.studentName} — ${app.subject}</strong>
            <span class="tag ${app.status === 'Onaylandı' ? 'green' : app.status === 'Reddedildi' ? 'red' : 'amber'}">${app.status}</span>
          </div>
          <div class="item-sub">${app.note}</div>
          <div class="btn-row" style="margin-top:8px;">
            <button class="btn sm success" onclick="updateAppStatus(${app.id}, 'Onaylandı')">✓ Onayla</button>
            <button class="btn sm danger" onclick="updateAppStatus(${app.id}, 'Reddedildi')">✕ Reddet</button>
          </div>
        </div>
      `).join('')}
    </div>
    ${renderTutoringTab()}
  `;
}

function renderCoachDashboard() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>🧭 Koçluk Öğrenci Takibi (Elif Yılmaz)</h3>
        <button class="btn sm" onclick="openAddTaskModal('Koç Emre')">+ Öğrenciye Görev Ata</button>
      </div>
      <p class="item-sub" style="margin-bottom:10px;">Atadığınız görevler öğrencinin günlük programına ve hedef halkasına doğrudan eklenir.</p>
      ${renderNetChart()}
    </div>
    ${renderTasksTab()}
  `;
}

function renderParentDashboard() {
  const doneCount = state.tasks.filter(t => t.done).length;
  return `
    <div class="card">
      <div class="card-header">
        <h3>👨‍👩‍👧 Veli Haftalık Özet Raporu</h3>
        <span class="tag green">Aktif Çalışıyor</span>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="stat-box"><span>Çalışma Serisi</span><strong>🔥 ${state.streak} Gün</strong></div>
        <div class="stat-box"><span>Tamamlanan Görev</span><strong>${doneCount} / ${state.tasks.length}</strong></div>
      </div>
      ${renderNetChart()}
    </div>
  `;
}

function renderAdminDashboard() {
  return `
    <div class="card">
      <div class="card-header">
        <h3>🛡️ Sistem & Veri Yönetimi</h3>
      </div>
      <div class="grid-2" style="margin-bottom:12px;">
        <div class="stat-box"><span>Aktif İlan</span><strong>${state.tutoringListings.length}</strong></div>
        <div class="stat-box"><span>Toplam Başvuru</span><strong>${state.applications.length}</strong></div>
      </div>
      <button class="btn danger" onclick="handleResetData()">Varsayılan Demo Verilerine Sıfırla</button>
    </div>
  `;
}

// ETKİLEŞİM FONKSİYONLARI
window.toggleTask = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.done = !task.done;
    saveAppData(state);
    showToast(task.done ? 'Görev tamamlandı! İlerleme halkası güncellendi.' : 'Görev tekrar açıldı.');
    render();
  }
};

window.deleteTask = function(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveAppData(state);
  showToast('Görev silindi.');
  render();
};

window.openAddTaskModal = function(assigner = 'Öğrenci') {
  openModal('Yeni Çalışma Görevi Ekle', `
    <div class="form-group"><label>Görev Başlığı</label><input id="t-title" placeholder="Örn: Kareköklü İfadeler 30 Soru" /></div>
    <div class="form-group"><label>Detay / Süre</label><input id="t-detail" placeholder="Örn: 40 dakika odaklanma" /></div>
    <div class="form-group"><label>Ders</label>
      <select id="t-tag"><option>Matematik</option><option>Türkçe</option><option>Fen</option><option>İngilizce</option></select>
    </div>
    <button class="btn" style="width:100%;" onclick="submitTask('${assigner}')">Kaydet ve Listeye Ekle</button>
  `);
};

window.submitTask = function(assigner) {
  const title = document.getElementById('t-title').value.trim();
  const detail = document.getElementById('t-detail').value.trim() || 'Planlı çalışma';
  const tag = document.getElementById('t-tag').value;
  if (!title) return;
  state.tasks.unshift({ id: Date.now(), title, detail, tag, done: false, assignedBy: assigner });
  saveAppData(state);
  closeModal();
  showToast(`Görev eklendi (${assigner})`);
  render();
};

window.openApplyModal = function(listingId) {
  const item = state.tutoringListings.find(l => l.id === listingId);
  openModal(`Özel Ders Talebi: ${item.subject}`, `
    <p class="item-sub" style="margin-bottom:10px;">Eğitmen: <strong>${item.teacher}</strong> (${item.price})</p>
    <div class="form-group"><label>Öğrenci Adı</label><input id="app-student" value="Elif Yılmaz" /></div>
    <div class="form-group"><label>Eğitmene Notunuz</label><textarea id="app-note" rows="3" placeholder="Hangi günler ve hangi konular için destek istiyorsunuz?"></textarea></div>
    <button class="btn" style="width:100%;" onclick="submitApplication(${listingId})">Başvuruyu Gönder</button>
  `);
};

window.submitApplication = function(listingId) {
  const item = state.tutoringListings.find(l => l.id === listingId);
  const studentName = document.getElementById('app-student').value.trim() || 'Öğrenci';
  const note = document.getElementById('app-note').value.trim() || 'Birebir ders talebi';
  state.applications.unshift({
    id: Date.now(), listingId, studentName, subject: item.subject, teacher: item.teacher, note, status: 'Beklemede', date: 'Şimdi'
  });
  saveAppData(state);
  closeModal();
  showToast('Ders talebiniz öğretmene iletildi!');
  render();
};

window.updateAppStatus = function(appId, status) {
  const app = state.applications.find(a => a.id === appId);
  if (app) {
    app.status = status;
    saveAppData(state);
    showToast(`Talep durumu güncellendi: ${status}`);
    render();
  }
};

window.openNewListingModal = function() {
  openModal('Yeni Özel Ders İlanı Yayınla', `
    <div class="form-group"><label>Ders Adı</label><input id="l-sub" placeholder="Örn: Ortaokul Matematik & Geometri" /></div>
    <div class="form-group"><label>Seviye</label><input id="l-lvl" placeholder="Örn: 5-8. Sınıf / LGS" /></div>
    <div class="form-group"><label>Ders Şekli</label><input id="l-mode" value="Online / İstanbul Yüz Yüze" /></div>
    <div class="form-group"><label>Saatlik Ücret</label><input id="l-price" value="₺650 / saat" /></div>
    <div class="form-group"><label>Açıklama</label><textarea id="l-bio" rows="2" placeholder="Ders işleyişi hakkında kısa bilgi"></textarea></div>
    <button class="btn" style="width:100%;" onclick="submitListing()">İlanı Yayınla</button>
  `);
};

window.submitListing = function() {
  const subject = document.getElementById('l-sub').value.trim();
  if (!subject) return;
  state.tutoringListings.unshift({
    id: Date.now(),
    teacher: 'Zeynep Altun',
    subject,
    level: document.getElementById('l-lvl').value.trim() || 'Ortaokul',
    mode: document.getElementById('l-mode').value.trim(),
    price: document.getElementById('l-price').value.trim(),
    bio: document.getElementById('l-bio').value.trim() || 'Birebir özel ders ve ödev takibi.'
  });
  saveAppData(state);
  closeModal();
  showToast('Yeni özel ders ilanınız yayınlandı!');
  render();
};

window.openAddExamModal = function() {
  openModal('Yeni Deneme Sonucu Ekle', `
    <div class="form-group"><label>Deneme Adı</label><input id="e-name" placeholder="Örn: LGS Prova 9" /></div>
    <div class="form-group"><label>Toplam Net (Max 50)</label><input id="e-net" type="number" step="0.25" placeholder="44.5" /></div>
    <div class="form-group"><label>Puan</label><input id="e-score" type="number" placeholder="405" /></div>
    <button class="btn" style="width:100%;" onclick="submitExam()">Grafiğe Ekle</button>
  `);
};

window.submitExam = function() {
  const name = document.getElementById('e-name').value.trim();
  const total = parseFloat(document.getElementById('e-net').value);
  const score = parseInt(document.getElementById('e-score').value, 10) || 380;
  if (!name || isNaN(total)) return;
  state.exams.push({ id: Date.now(), name, date: 'Bugün', total, score });
  saveAppData(state);
  closeModal();
  showToast('Deneme sonucu net grafiğine eklendi!');
  render();
};

window.handleResetData = function() {
  state = resetAppData();
  showToast('Tüm veriler başlangıç haline sıfırlandı.');
  render();
};

// POMODORO
function formatTime(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

window.startPomodoro = function() {
  if (timerInterval) return;
  timerInterval = setInterval(() => {
    timerSeconds--;
    const disp = document.getElementById('pomodoro-time');
    if (disp) disp.textContent = formatTime(timerSeconds);
    if (timerSeconds <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSeconds = 25 * 60;
      state.pomodoroSessions += 1;
      saveAppData(state);
      showToast('🎉 Pomodoro tamamlandı! +1 odak oturumu kaydedildi.');
      render();
    }
  }, 1000);
};

window.pausePomodoro = function() {
  clearInterval(timerInterval);
  timerInterval = null;
};

window.resetPomodoro = function() {
  pausePomodoro();
  timerSeconds = 25 * 60;
  const disp = document.getElementById('pomodoro-time');
  if (disp) disp.textContent = formatTime(timerSeconds);
};

function render() {
  renderNav();
  if (currentRole === 'student') {
    if (currentTab === 'dashboard') mainEl.innerHTML = renderStudentDashboard();
    else if (currentTab === 'tasks') mainEl.innerHTML = renderTasksTab();
    else if (currentTab === 'tutoring') mainEl.innerHTML = renderTutoringTab();
    else if (currentTab === 'exams') mainEl.innerHTML = renderExamsTab();
  } else if (currentRole === 'teacher') {
    mainEl.innerHTML = currentTab === 'dashboard' ? renderTeacherDashboard() : renderTutoringTab();
  } else if (currentRole === 'coach') {
    mainEl.innerHTML = currentTab === 'dashboard' ? renderCoachDashboard() : renderExamsTab();
  } else if (currentRole === 'parent') {
    mainEl.innerHTML = currentTab === 'dashboard' ? renderParentDashboard() : renderExamsTab();
  } else if (currentRole === 'admin') {
    mainEl.innerHTML = renderAdminDashboard();
  }
}

render();

window.enterApp = function(role) {
  currentRole = role;
  roleSwitcher.value = role;
  roleSwitcher.dispatchEvent(new Event('change'));
  document.getElementById('welcome-screen').classList.add('hidden');
  document.getElementById('app-shell').classList.remove('hidden');
};