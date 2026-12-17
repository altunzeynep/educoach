(() => {
    "use strict";

    const roles = ["tutor","tutor_seeker"];
    const routes = ["tutoring","notifications","messages"];

    const esc = v => escapeHtml(String(v ?? ""));

    function active() {
        return roles.includes(state.role);
    }

    function tabs() {

        const tutor = state.role === "tutor";

        return `
            <header class="etc-header">

                <h1>Özel Ders</h1>

                <button type="button" data-etc-logout
                    class="etc-logout">
                    Çıkış
                </button>

            </header>

            <nav class="etc-tabs" aria-label="Özel ders menüsü">

                ${[
                    ["tutoring",tutor?"İlanlarım":"Eğitmenler"],
                    ["notifications","Profilim"],
                    ["messages","Mesajlar"]
                ].map(([id,label]) => `
                    <button data-page-go="${id}"
                        ${state.page===id
                            ? 'aria-current="page"'
                            : ""}>
                        ${label}
                    </button>
                `).join("")}

            </nav>
        `;
    }

    function tutorHome() {

        const profile = DB.currentProfile || {};
        const uid = DB.currentUser?.id;

        const listings = (db.tutoringListings || [])
            .filter(item =>
                String(item.teacherId || item.teacher_id)
                === String(uid)
            );

        const requests = (db.tutoringRequests || [])
            .filter(r => r.teacher_id === uid);

        const pending = requests.filter(
            r => r.status === "Bekliyor"
        );

        const name = profile.full_name ||
            state.userName || "Eğitmen";

        return `
            ${tabs()}

            <section class="etc-content">

                <article class="etc-welcome">

                    <div class="etc-welcome-copy">

                        <h2>Merhaba, ${esc(name.split(" ")[0])}.</h2>

                        <p>Özel ders ilanlarını oluştur ve yönet.</p>

                        <button class="etc-primary"
                            data-action="new-tutoring">
                            + Yeni ilan oluştur
                        </button>

                    </div>

                    <div class="etc-avatar">
                        ${esc(name.slice(0,2).toUpperCase())}
                    </div>

                </article>

                <div class="etc-stats">

                    <article>
                        <strong>${listings.length}</strong>
                        <small>İlanlarım</small>
                    </article>

                    <article>
                        <strong>${pending.length}</strong>
                        <small>Bekleyen talepler</small>
                    </article>

                </div>

                <section class="etc-listings">

                    <header>
                        <h2>İlanlarım</h2>
                        <button data-action="new-tutoring">
                            + İlan ekle
                        </button>
                    </header>

                    ${listings.length ? `

                        <div class="etc-list-grid">

                            ${listings.map(item => `
                                <article class="etc-listing">

                                    <small>
                                        ${esc(item.level || item.grade_level)}
                                    </small>

                                    <h3>
                                        ${esc(item.subject)} özel ders
                                    </h3>

                                    <p>${esc(item.bio || item.description)}</p>

                                    <span class="etc-delivery">
                                        ${esc(item.mode || item.location_type)}
                                    </span>

                                    <footer>

                                        <strong>
                                            ${esc(item.price ||
                                                (item.hourly_rate+" TL / saat"))}
                                        </strong>

                                        <button
                                            data-delete-tutoring="${esc(item.id)}">
                                            İlanı kaldır
                                        </button>

                                    </footer>

                                </article>
                            `).join("")}

                        </div>

                    ` : `

                        <article class="etc-empty">
                            <h3>İlk ilanını oluştur.</h3>
                            <p>Öğrenciler yayınladığın ilanlardan
                                seni bulabilecek.</p>

                            <button class="etc-primary"
                                data-action="new-tutoring">
                                İlan oluştur
                            </button>
                        </article>

                    `}

                </section>

                ${requests.length ? `

                    <section class="etc-requests">

                        <h2>Ders talepleri</h2>

                        ${requests.map(req => `
                            <article class="etc-request">

                                <div>
                                    <strong>
                                        ${esc(req.student_name)}
                                    </strong>

                                    <small>${esc(req.status)}</small>
                                </div>

                                <div class="etc-actions">

                                    ${req.status === "Bekliyor" ? `
                                        <button class="etc-primary"
                                            data-approve-req="${esc(req.id)}">
                                            Onayla
                                        </button>

                                        <button
                                            data-reject-req="${esc(req.id)}">
                                            Reddet
                                        </button>
                                    ` : ""}

                                    ${req.status === "Onaylandı" ? `
                                        <button
                                            data-chat-with="${esc(req.student_id)}"
                                            data-chat-name="${esc(req.student_name)}">
                                            Mesaj gönder
                                        </button>
                                    ` : ""}

                                </div>

                            </article>
                        `).join("")}

                    </section>

                ` : ""}

            </section>
        `;
    }

    for (const role of roles) {

        menuConfig[role] = [
            ["Özel Ders"],
            ["tutoring","⌂",role==="tutor"
                ?"İlanlarım":"Eğitmenler"],
            ["notifications","◎","Profilim"],
            ["messages","✉","Mesajlar"]
        ];
    }

    const originalTutoring = pageRegistry.tutoring.render;

    pageRegistry.tutoring.title = "Özel Ders";

    pageRegistry.tutoring.render = function(...args) {

        if (state.role === "tutor") {
            return tutorHome();
        }

        const html = originalTutoring.apply(this,args);

        if (state.role !== "tutor_seeker") return html;

        return tabs() +
            '<section class="etc-content">' +
            html +
            '</section>';
    };

    for (const id of ["notifications","messages"]) {

        const original = pageRegistry[id].render;

        pageRegistry[id].render = function(...args) {

            const html = original.apply(this,args);

            if (!active()) return html;

            return tabs() +
                '<section class="etc-content">' +
                html +
                '</section>';
        };
    }

    const previous = renderApp;

    renderApp = function(...args) {

        const result = previous.apply(this,args);

        const appRoot = document.getElementById("app");

        if (active() && routes.includes(state.page)) {

            appRoot.dataset.ecTutorWorkspace = "true";

            document.getElementById("pageTitle")
                .textContent = "Özel Ders";

        } else {

            delete appRoot.dataset.ecTutorWorkspace;
        }

        return result;
    };

    document.addEventListener("click",event => {

        if (event.target.closest("[data-etc-logout]")) {
            document.getElementById("logoutBtn")?.click();
        }

    });

})();
