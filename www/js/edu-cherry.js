(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const root = $("app"), auth = $("authSection"), land = $("landing");
  if (!root || !auth || !land) return;

  function tuneTheme() {
    const t = $("ecPersonalityButton");
    if (t) {
      const colors = ["#9E1B43", "#F5E8AA", "#F9E5EB"];
      t.querySelectorAll("span").forEach((el, i) => { if (colors[i]) el.style.background = colors[i]; });
    }
  }
  if (typeof renderApp === "function") {
    const prev = renderApp;
    renderApp = function (...args) {
      const r = prev.apply(this, args);
      tuneTheme();
      return r;
    };
  }
  tuneTheme();

  const isPreview = window.Capacitor?.isNativePlatform?.() ||
    (["127.0.0.1", "localhost"].includes(location.hostname) &&
     new URLSearchParams(location.search).get("app-preview") === "1");
  if (!isPreview || typeof showLandingScreen !== "function" || typeof showAuthScreen !== "function") return;

  document.documentElement.classList.add("ec-cherry-native");

  const welcome = document.createElement("section");
  welcome.id = "ecCherryWelcome";
  welcome.hidden = true;
  welcome.setAttribute("aria-label", "EduCoach");
  welcome.innerHTML = `
    <div class="ec-cw-beads" aria-hidden="true">
      <span class="ec-cw-bead b1"></span><span class="ec-cw-bead b2"></span>
      <span class="ec-cw-bead b3"></span><span class="ec-cw-bead b4"></span>
      <span class="ec-cw-bead b5"></span>
    </div>
    <div class="ec-cw-inner">
      <img class="ec-cw-logo" src="assets/images/brand/logo-transparent.png" onerror="this.src='assets/images/brand/logo.png'" alt="EduCoach">
      <div class="ec-cw-stage">
        <img src="assets/images/buddy/buddy-walk.gif" onerror="this.src='assets/images/buddy/buddy-welcome.png'" alt="EduCoach karga maskotu EduBuddy">
        <span class="ec-cw-badge">EduBuddy Hazır</span>
      </div>
      <h1>Dersin, sorun ve hedefin tek yerde.</h1>
      <p>Soru çözüm havuzu, deneme net analizi, dijital defterler ve odak odası cebinde.</p>
      <div class="ec-cw-actions">
        <button type="button" class="ec-cw-btn ec-cw-btn-primary" data-cw-auth="register">BAŞLA · YENİ HESAP</button>
        <button type="button" class="ec-cw-btn ec-cw-btn-secondary" data-cw-auth="login">ZATEN HESABIM VAR</button>
        <button type="button" class="ec-cw-btn ec-cw-btn-demo" data-cw-demo="student">UYGULAMAYI ÖNİZLE (DEMO)</button>
      </div>
      <div class="ec-cw-guests">
        <button type="button" data-cw-play="arena">EduArena</button>
        <span aria-hidden="true">·</span>
        <button type="button" data-cw-play="english">EduEnglish</button>
      </div>
    </div>`;
  land.after(welcome);

  const origLanding = showLandingScreen;
  const origAuth = showAuthScreen;

  function hideWelcome() {
    welcome.hidden = true;
    welcome.style.display = "none";
  }

  function showWelcome() {
    origLanding();
    land.classList.add("hidden");
    land.style.display = "none";
    auth.classList.add("hidden");
    auth.style.display = "none";
    root.classList.add("hidden");
    welcome.hidden = false;
    welcome.style.display = "flex";
    window.scrollTo(0, 0);
  }

  showLandingScreen = showWelcome;
  showAuthScreen = function (...args) {
    hideWelcome();
    land.classList.add("hidden");
    land.style.display = "none";
    const res = origAuth.apply(this, args);
    auth.classList.remove("hidden");
    auth.style.display = "flex";
    return res;
  };

  $("backToLanding")?.addEventListener("click", (e) => {
    e.preventDefault();
    showWelcome();
  });

  function enterDemoApp() {
    hideWelcome();
    land.classList.add("hidden");
    land.style.display = "none";
    auth.classList.add("hidden");
    auth.style.display = "none";

    if (typeof EduStorage !== "undefined" && typeof db !== "undefined") {
      const demoDb = EduStorage.getEmpty();
      demoDb.user = { id: "demo-student-preview" };
      demoDb.tasks = [
        { id: "d1", title: "TYT Matematik · 25 Problem Sorusu", tag: "Matematik", detail: "Bugün", done: false, is_completed: false },
        { id: "d2", title: "Paragraf Hız Testi (20 dk)", tag: "Türkçe", detail: "Bugün", done: true, is_completed: true },
        { id: "d3", title: "Kimya Mol Kavramı Tekrarı", tag: "Kimya", detail: "Yarın", done: false, is_completed: false }
      ];
      demoDb.exams = [
        { id: "e1", name: "TYT Deneme #4", net: 84.5, date: "14.12.2026", diff: "+4.2", tone: "green" },
        { id: "e2", name: "TYT Deneme #3", net: 80.3, date: "07.12.2026", diff: "+2.1", tone: "green" }
      ];
      demoDb.studyMinutes = 135;
      demoDb.studySessions = [{ id: "s1", minutes: 75, subject: "Matematik", created_at: new Date().toISOString() }];
      demoDb.questions = [
        { id: "q1", branch: "Matematik", title: "Logaritma Eşitsizlik Sorusu", status: "Cevaplandı", created_at: new Date().toISOString() }
      ];
      db = demoDb;
    }

    if (typeof DB !== "undefined") {
      DB.currentUser = { id: "demo-student-preview", email: "demo@educoach.app" };
      DB.currentProfile = { id: "demo-student-preview", full_name: "Zeynep (Önizleme)", role: "student", grade_level: "yks" };
    }
    if (typeof state !== "undefined") {
      state.role = "student";
      state.userName = "Zeynep";
      state.page = "dashboard";
    }
    root.classList.remove("hidden");
    root.style.display = "flex";
    const nameEl = $("userDisplayName"), avEl = $("userAvatar");
    if (nameEl) nameEl.textContent = "Zeynep";
    if (avEl) avEl.textContent = "ZE";
    if (typeof renderApp === "function") renderApp();
    if (typeof showToast === "function") showToast("Önizleme modu açıldı.");
    window.scrollTo(0, 0);
  }

  welcome.addEventListener("click", (e) => {
    const authBtn = e.target.closest("[data-cw-auth]");
    if (authBtn) {
      e.preventDefault();
      showAuthScreen();
      $("changeGateBtn")?.click();
      const register = authBtn.dataset.cwAuth === "register";
      if (typeof isRegisterMode !== "undefined" && isRegisterMode !== register) {
        $("toggleAuthMode")?.click();
      }
      window.scrollTo(0, 0);
      return;
    }

    const demoBtn = e.target.closest("[data-cw-demo]");
    if (demoBtn) {
      e.preventDefault();
      enterDemoApp();
      return;
    }

    const playBtn = e.target.closest("[data-cw-play]");
    if (playBtn) {
      e.preventDefault();
      const arena = playBtn.dataset.cwPlay === "arena";
      const original = arena ? ($("egaLanding") || $("guestStart")) : $("ee31Landing");
      if (original) {
        hideWelcome();
        original.click();
      } else if (typeof showToast === "function") {
        showToast("Bu alıştırma modülü şu an hazır değil.");
      }
    }
  });

  $("logoutBtn")?.addEventListener("click", () => {
    setTimeout(() => {
      if (typeof DB !== "undefined" && !DB.currentUser) showWelcome();
    }, 80);
  });

  const guest = $("guestArena");
  const sync = () => {
    if (!root.classList.contains("hidden") || !auth.classList.contains("hidden") || (guest && !guest.classList.contains("hidden"))) {
      hideWelcome();
    }
  };
  const observer = new MutationObserver(sync);
  for (const el of [root, auth, guest].filter(Boolean)) {
    observer.observe(el, { attributes: true, attributeFilter: ["class"] });
  }
  if (root.classList.contains("hidden") && auth.classList.contains("hidden") && (!guest || guest.classList.contains("hidden"))) {
    showWelcome();
  }
})();