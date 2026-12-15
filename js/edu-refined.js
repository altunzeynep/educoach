(() => {
    "use strict";

    const root = document.documentElement;
    const key = "educoach_theme_v1";

    let theme = "light";

    try {
        theme = localStorage.getItem(key)==="dark"
            ? "dark" : "light";
    } catch {}

    function applyTheme() {
        root.dataset.ecTheme = theme;

        const button = document.getElementById("ecThemeToggle");

        if (button) {
            button.textContent = theme==="dark" ? "☀" : "☾";
            button.setAttribute("aria-label",
                theme==="dark" ? "Açık temaya geç" : "Koyu temaya geç"
            );
            button.title = button.getAttribute("aria-label");
        }
    }

    function mountTheme() {
        const actions = document.querySelector("#app .topbar-actions");

        if (!actions) return;

        if (!document.getElementById("ecThemeToggle")) {
            const button = document.createElement("button");
            button.id = "ecThemeToggle";
            button.type = "button";
            button.className = "ec-theme-toggle";

            button.onclick = () => {
                theme = theme==="dark" ? "light" : "dark";

                try {
                    localStorage.setItem(key,theme);
                } catch {}

                applyTheme();
            };

            actions.prepend(button);
        }

        applyTheme();
    }

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,c=>({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[c]
    );

    const oldDashboard = pageRegistry.dashboard.render;

    pageRegistry.dashboard.render = function(...args) {
        if (state.role!=="student") {
            return oldDashboard.apply(this,args);
        }

        const name = String(
            state.userName || "Öğrenci"
        ).split(" ")[0];

        const tasks = (db.tasks || []).filter(
            t=>!(t.done ?? t.is_completed)
        );

        const weekly = getWeeklyMinutes(
            db.studySessions || []
        );

        const weeklyPct = Math.min(
            100,Math.max(0,weekly/600*100)
        );

        const focusPage = pageRegistry["edu-world"]
            ? "edu-world" : "pomodoro";

        const requests = db.pendingParentLinks || [];

        return `
            <section class="ec-home">

                <div class="ec-greeting">
                    <small>${new Date().toLocaleDateString("tr-TR",{
                        weekday:"long",
                        day:"numeric",
                        month:"long"
                    })}</small>
                    <h1>Merhaba, ${esc(name)}.</h1>
                </div>

                ${requests.map(r=>`
                    <div class="ec-parent-request">
                        <strong>Veli bağlantı isteği</strong>
                        <p>${esc(r.parent_name || "Bir veli")}
                        çalışma ve akademik bilgilerini takip etmek istiyor.</p>

                        <button class="btn btn-primary"
                            data-approve-parent="${esc(r.id)}">
                            Onayla
                        </button>
                        <button class="btn btn-light"
                            data-reject-parent="${esc(r.id)}">
                            Reddet
                        </button>
                    </div>
                `).join("")}

                <div class="ec-home-top">
                    <article class="ec-focus-hero">
                        <h2>Şimdi odaklanma zamanı.</h2>
                        <p>Çalışma ortamını seç ve kendi hızında ilerle.</p>

                        <button class="btn"
                            data-page-go="${focusPage}">
                            Çalışmaya başla →
                        </button>
                    </article>

                    <article class="ec-study-summary">
                        <h3>Bu hafta</h3>

                        <strong>${esc(formatStudyTime(weekly))}</strong>

                        <div class="ec-home-progress">
                            <div style="width:${weeklyPct}%"></div>
                        </div>

                        <p>10 saatlik haftalık hedefin
                           %${Math.round(weeklyPct)} tamamlandı.</p>

                        <button class="link-btn"
                            data-page-go="edu-stats">
                            İstatistiklerimi gör →
                        </button>
                    </article>
                </div>

                <div class="ec-home-bottom">

                    <article class="ec-task-panel">
                        <div class="ec-panel-head">
                            <h3>Bekleyen görevler</h3>
                            <button class="btn btn-light"
                                data-action="new-task">
                                + Ekle
                            </button>
                        </div>

                        ${tasks.length ? tasks.slice(0,3).map(t=>`
                            <label class="ec-task-row">
                                <input type="checkbox"
                                    data-toggle-task="${esc(t.id)}">

                                <span>
                                    <strong>${esc(t.title)}</strong>
                                    <small>${esc(t.detail || t.subject || "")}</small>
                                </span>
                            </label>
                        `).join("") :
                        "<p>Bekleyen görevin yok.</p>"}

                        <button class="link-btn"
                            data-page-go="tasks">
                            Tüm görevler →
                        </button>
                    </article>

                    <article class="ec-shortcuts">
                        <h3>Çalışma alanım</h3>

                        ${[
                            ["lessons","Derslerim"],
                            ["notebooks","Dijital defterlerim"],
                            ["exams","Deneme sonuçlarım"]
                        ].filter(([id])=>pageRegistry[id])
                        .map(([id,label])=>`
                            <button class="ec-shortcut"
                                data-page-go="${id}">
                                <span>${label}</span>
                                <span aria-hidden="true">→</span>
                            </button>
                        `).join("")}

                    </article>
                </div>
            </section>
        `;
    };

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);
        mountTheme();
        return result;
    };

    mountTheme();
})();
