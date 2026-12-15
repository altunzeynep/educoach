(() => {
    "use strict";

    const previous = pageRegistry.dashboard.render;

    const esc = value => escapeHtml(String(value ?? ""));

    function isJunior() {

        if (state.role !== "student") return false;

        let saved = null;

        try {
            saved = localStorage.getItem(
                "educoach-theme-v1:" +
                DB.currentUser?.id + ":" + state.role
            );
        } catch (_) {}

        if (saved) return saved === "junior";

        const level = String(
            DB.currentProfile?.grade_level || ""
        ).toLocaleLowerCase("tr-TR");

        return /lgs|ortaokul|^[5-8]$|^[5-8]\s*\.?\s*sınıf/.test(level);
    }

    function renderJunior() {

        const sessions = db.studySessions || [];
        const tasks = db.tasks || [];

        const completed = tasks.filter(t => t.done).length;

        const minutes = getWeeklyMinutes(sessions);
        const streak = calculateStudyStreak(sessions);

        const name = String(
            state.userName || "Öğrenci"
        ).trim().split(/\s+/)[0];

        const date = new Date().toLocaleDateString("tr-TR",{
            weekday:"long",
            day:"numeric",
            month:"long"
        });

        const available = new Set(
            (menuConfig.student || [])
                .filter(x => x.length > 1)
                .map(x => x[0])
        );

        const modules = [
            ["lessons","📚","Derslerim","blue"],
            ["notebooks","📓","Defterlerim","pink"],
            ["edu-voice","🎧","EduVoice","purple"],
            ["edu-arena","🏆","EduArena","yellow"],
            ["tasks","📅","Programım","green"],
            ["student-homework","✏️","Ödevlerim","orange"],
            ["exams","📊","Denemelerim","blue"],
            ["edu-stats","🌱","Gelişimim","green"],
            ["messages","💬","Mesajlarım","pink"]
        ];

        const badges = [
            ["⭐","İlk adım",sessions.length > 0,
                "İlk çalışma oturumunu kaydet."],

            ["🔥","İstikrar",streak >= 3,
                "3 günlük çalışma serisi oluştur."],

            ["🏅","Odak ustası",minutes >= 300,
                "Son 7 günde 5 saat çalış."],

            ["🚀","Planlama yıldızı",completed >= 10,
                "10 kişisel görev tamamla."]
        ];

        const requests = db.pendingParentLinks || [];

        return `
            <section class="ec-junior-home">

                <header class="jun-greeting">
                    <div>
                        <small>${esc(date)}</small>
                        <h1>Merhaba, ${esc(name)}! ✨</h1>
                    </div>
                </header>

                ${requests.length ? `
                    <article class="jun-parent">
                        <h3>Veli bağlantı istekleri</h3>

                        <p>Onay verdiğinde velin çalışma sürelerini,
                        görevlerini ve deneme sonuçlarını görebilir.</p>

                        ${requests.map(req => `
                            <div>
                                <strong>${esc(req.parent_name || "Veli")}</strong>

                                <button class="btn"
                                    data-approve-parent="${esc(req.id)}">
                                    Onayla
                                </button>

                                <button class="btn"
                                    data-reject-parent="${esc(req.id)}">
                                    Reddet
                                </button>
                            </div>
                        `).join("")}
                    </article>
                ` : ""}

                <article class="jun-hero">
                    <div class="jun-hero-copy">
                        <h2>Bugünkü maceran başlıyor!</h2>

                        <p>Çalışma ortamını seç.</p>

                        ${pageRegistry["edu-world"] ? `
                            <button data-page-go="edu-world"
                                class="jun-start">
                                Hadi odaklanalım! →
                            </button>
                        ` : ""}
                    </div>

                    <img
                        src="assets/images/buddy/buddy-student.png"
                        alt="EduBuddy"
                        class="jun-buddy">
                </article>

                <div class="jun-stat-grid">

                    <article class="jun-stat jun-yellow">
                        <span class="jun-emoji">🔥</span>
                        <strong>${streak} gün</strong>
                        <small>Çalışma serisi</small>
                    </article>

                    <article class="jun-stat jun-green">
                        <span class="jun-emoji">⏱️</span>
                        <strong>${esc(formatStudyTime(minutes))}</strong>
                        <small>Son 7 gün</small>
                    </article>

                    <article class="jun-stat jun-blue">
                        <span class="jun-emoji">🎯</span>
                        <strong>${completed}/${tasks.length}</strong>
                        <small>Tamamlanan plan</small>
                    </article>

                </div>

                <section>

                    <h2>Çalışma alanım</h2>

                    <div class="jun-modules">

                        ${modules.filter(([id]) =>
                            pageRegistry[id] && available.has(id)
                        ).map(([id,icon,label,color]) => `
                            <button
                                class="jun-module jun-${color}"
                                data-page-go="${id}">

                                <span class="jun-emoji">
                                    ${icon}
                                </span>

                                <strong>${label}</strong>
                            </button>
                        `).join("")}

                    </div>

                </section>

                <section class="jun-collection">

                    <h2>Başarı koleksiyonum</h2>

                    <div class="jun-badges">

                        ${badges.map(([icon,label,earned,goal]) => `
                            <article class="jun-badge
                                ${earned ? "earned" : "locked"}">

                                <span>${icon}</span>

                                <strong>${label}</strong>

                                <small>
                                    ${earned ? "Kazanıldı!" : esc(goal)}
                                </small>

                            </article>
                        `).join("")}

                    </div>

                </section>

            </section>
        `;
    }

    pageRegistry.dashboard.render = function(...args) {

        if (isJunior()) return renderJunior();

        return previous.apply(this,args);
    };

    const root = document.getElementById("app");

    new MutationObserver(() => {

        if (root.classList.contains("hidden")) return;

        if (state.page !== "dashboard") return;

        const juniorVisible =
            !!document.querySelector(".ec-junior-home");

        if (juniorVisible !== isJunior()) {
            renderApp();
        }

    }).observe(root,{
        attributes:true,
        attributeFilter:["data-ec-personality"]
    });

})();
