(() => {
    "use strict";

    const esc = escapeHtml;

    function go(id) {
        if (!pageRegistry[id]) return;
        state.page = id;
        closeSidebar();
        renderApp();
        window.scrollTo(0, 0);
    }

    function dashboard() {

        const tasks = db.tasks || [];
        const sessions = db.studySessions || [];
        const notes = db.coachNotes || [];
        const done = tasks.filter(t => t.done).length;
        const weekly = getWeeklyMinutes(sessions);
        const streak = calculateStudyStreak(sessions);
        const exam = db.exams?.[0];

        return `
        <section class="ec-editorial">

            <header class="ec-daily-banner">
                <div>
                    <small>EDUCOACH / ÖĞRENME DÜNYASI</small>
                    <h1>Merhaba, ${esc(state.userName.split(' ')[0])}.</h1>
                    <p>Bugün geleceğin için yeni bir adım at.</p>
                </div>
                <img src="assets/images/buddy/buddy-welcome.png"
                     alt="EduBuddy">
            </header>

            ${(db.pendingParentLinks || []).map(req => `
                <article class="ec-parent-request">
                    <strong>Veli bağlantı isteği</strong>
                    <p>${esc(req.parent_name || 'Bir veli')} akademik gelişimini takip etmek istiyor.</p>
                    <button class="btn btn-primary"
                        data-approve-parent="${esc(req.id)}">Onayla</button>
                    <button class="btn btn-light"
                        data-reject-parent="${esc(req.id)}">Reddet</button>
                </article>
            `).join('')}

            <div class="ec-section-heading">
                <h2>Bugün ne yapmak istersin?</h2>
            </div>

            <div class="ec-editorial-grid">

                <button class="ec-editorial-feature"
                        data-portal-go="edu-world">
                    <div class="ec-editorial-picture ec-room-picture">
                        <img src="assets/images/EDU1.jpg" alt="">
                        <span>EDUWORLD</span>
                    </div>
                    <div class="ec-editorial-copy">
                        <small>ODAKLANMA</small>
                        <h3>Kendi çalışma dünyan.</h3>
                        <p>Ortamını seç, çalışmaya başla.</p>
                        <b>Çalışma odana gir →</b>
                    </div>
                </button>

                <button class="ec-editorial-feature"
                        data-portal-go="tasks">
                    <div class="ec-editorial-picture ec-planning-picture">
                        <img src="assets/images/buddy/buddy-thinking.png"
                             alt="">
                        <span>PLANLAYICI</span>
                    </div>
                    <div class="ec-editorial-copy">
                        <small>PLANLAMA</small>
                        <h3>Hedeflerine yer aç.</h3>
                        <p>Görevlerini ve çalışmalarını düzenle.</p>
                        <b>Planlayıcını aç →</b>
                    </div>
                </button>

                <button class="ec-editorial-feature"
                        data-portal-go="notebooks">
                    <div class="ec-editorial-picture ec-learning-picture">
                        <img src="assets/images/buddy/buddy-study.png"
                             alt="">
                        <span>ÖĞRENME</span>
                    </div>
                    <div class="ec-editorial-copy">
                        <small>DİJİTAL DEFTER</small>
                        <h3>Bilgini biriktir.</h3>
                        <p>Notlarını düzenle ve tekrar et.</p>
                        <b>Defterlerini aç →</b>
                    </div>
                </button>

            </div>

            <div class="ec-section-heading">
                <h2>Akademik gelişimin</h2>
                <button data-portal-go="edu-stats">
                    Ayrıntılı istatistikler →
                </button>
            </div>

            <div class="ec-editorial-stats">

                <article>
                    <small>TOPLAM ÇALIŞMA</small>
                    <strong style="color:#6A3FA0">
                        ${esc(formatStudyTime(db.studyMinutes))}
                    </strong>
                    <span>Hesabında kayıtlı süre</span>
                </article>

                <article>
                    <small>ÇALIŞMA SERİSİ</small>
                    <strong style="color:#946A27">
                        ${streak} gün
                    </strong>
                    <span>Düzenli çalışmaya devam et</span>
                </article>

                <article>
                    <small>TAMAMLANAN GÖREVLER</small>
                    <strong style="color:#1E5E4B">
                        ${done}/${tasks.length}
                    </strong>
                    <span>${tasks.length-done} görev kaldı</span>
                </article>

                <article>
                    <small>SON DENEME</small>
                    <strong style="color:#3366CC">
                        ${exam ? esc(exam.total)+' net' : '—'}
                    </strong>
                    <span>Akademik ilerlemen</span>
                </article>

            </div>

            <div class="ec-editorial-columns">

                <section class="ec-editorial-list">

                    <div class="ec-section-heading">
                        <h2>Görevlerin</h2>
                        <button data-action="new-task">
                            + Yeni görev
                        </button>
                    </div>

                    ${tasks.length ? tasks.slice(0,5).map(t => `
                        <label class="ec-editorial-task">
                            <input type="checkbox"
                                   data-toggle-task="${esc(t.id)}"
                                   ${t.done ? 'checked' : ''}>
                            <div>
                                <strong>${esc(t.title)}</strong>
                                <small>${esc(t.detail || '')}</small>
                            </div>
                            <span>${esc(t.tag || '')}</span>
                        </label>
                    `).join('') : `
                        <div class="ec-editorial-empty">
                            Henüz görev eklemedin.
                            İlk hedefini oluşturarak başlayabilirsin.
                        </div>
                    `}

                    <button class="ec-text-link"
                            data-portal-go="tasks">
                        Tüm görevleri gör →
                    </button>

                </section>

                <section class="ec-editorial-list">

                    <div class="ec-section-heading">
                        <h2>Haftalık hedef</h2>
                    </div>

                    <strong class="ec-weekly-time">
                        ${esc(formatStudyTime(weekly))}
                    </strong>

                    <p>10 saatlik haftalık çalışma hedefi</p>

                    <div class="ec-editorial-progress">
                        <i style="width:${Math.min(100,weekly/600*100)}%"></i>
                    </div>

                    <div class="ec-section-heading">
                        <h2>Öğretmen notları</h2>
                    </div>

                    ${notes.length ? notes.slice(0,2).map(n => `
                        <div class="ec-teacher-note">
                            <strong>${esc(n.author)}</strong>
                            <p>${esc(n.text)}</p>
                        </div>
                    `).join('') : `
                        <p>Henüz öğretmen notun bulunmuyor.</p>
                    `}

                    <button class="ec-text-link"
                            data-portal-go="coach-notes">
                        Tüm notları gör →
                    </button>

                </section>

            </div>

            <div class="ec-section-heading">
                <h2>Keşfetmeye devam et</h2>
            </div>

            <div class="ec-discover-grid">

                <button data-portal-go="edu-voice">
                    <small>01 / SESLİ ÖĞRENME</small>
                    <h3>EduVoice</h3>
                    <p>Notlarını dinle.</p>
                    <span>Keşfet →</span>
                </button>

                <button data-portal-go="edu-career">
                    <small>02 / GELECEK</small>
                    <h3>EduCareer</h3>
                    <p>Kariyer seçeneklerini araştır.</p>
                    <span>Keşfet →</span>
                </button>

                <button data-portal-go="edu-mentor">
                    <small>03 / REHBERLİK</small>
                    <h3>EduMentor</h3>
                    <p>Gelişim yolculuğuna yön ver.</p>
                    <span>Keşfet →</span>
                </button>

            </div>

            <div class="ec-academic-actions">
                <button class="btn btn-primary"
                        data-action="add-exam">Deneme sonucu gir</button>
                <button class="btn btn-light"
                        data-portal-go="mistake-book">Yanlış soru defteri</button>
                <button class="btn btn-light"
                        data-portal-go="tutoring">Özel ders bul</button>
            </div>

        </section>`;
    }

    const oldDashboard = pageRegistry.dashboard.render;

    pageRegistry.dashboard.render = () =>
        state.role === 'student'
            ? dashboard()
            : oldDashboard();


    const groups = [
        ['Akademik', [
            'lessons','tasks','exams',
            'curriculum','mistake-book','edu-stats'
        ]],
        ['Öğrenme', [
            'notebooks','edu-english','english',
            'edu-voice','learning-memory'
        ]],
        ['İletişim', [
            'messages','questions','coach-notes',
            'tutoring','edu-mentor'
        ]],
        ['Kariyer', ['edu-career']]
    ];

    function renderPortalNav() {

        document.getElementById('ecPortalNav')?.remove();

        app.dataset.role = state.role;

        if(state.role !== 'student') return;

        const topbar = document.querySelector('#app .topbar');
        if(!topbar) return;

        const available = (menuConfig.student || [])
            .filter(x => x.length > 1 && pageRegistry[x[0]]);

        const unique = [...new Map(
            available.map(x => [x[0],x])
        ).values()];

        const used = new Set([
            'dashboard','edu-world','pomodoro',
            'notifications'
        ]);

        const nav = document.createElement('nav');
        nav.id = 'ecPortalNav';
        nav.setAttribute('aria-label','Öğrenci navigasyonu');

        function button(id,label) {

            const b = document.createElement('button');

            b.type = 'button';
            b.dataset.portalGo = id;
            b.textContent = label;

            if(state.page === id) {
                b.setAttribute('aria-current','page');
            }

            return b;
        }

        function group(title,items) {

            if(!items.length) return;

            const details = document.createElement('details');

            const summary = document.createElement('summary');
            summary.textContent = title;

            const dropdown = document.createElement('div');
            dropdown.className = 'ec-portal-dropdown';

            items.forEach(item => {
                used.add(item[0]);
                dropdown.append(
                    button(item[0],item[2])
                );
            });

            if(items.some(x=>x[0]===state.page)) {
                details.classList.add('ec-current-group');
            }

            details.append(summary,dropdown);
            nav.append(details);

            details.addEventListener('toggle',()=>{
                if(details.open) {
                    nav.querySelectorAll('details').forEach(d=>{
                        if(d!==details) d.open=false;
                    });
                }
            });
        }

        nav.append(button('dashboard','Ana Sayfa'));

        groups.forEach(([title,ids])=>{

            const entries = unique.filter(x=>
                ids.includes(x[0])
            );

            if(title==='Akademik' && pageRegistry['mistake-book'] &&
                !entries.some(x=>x[0]==='mistake-book')) {
                entries.push([
                    'mistake-book','','Yanlış Soru Defteri'
                ]);
            }

            group(title,entries);

        });

        if(pageRegistry['edu-world']) {
            nav.append(button('edu-world','EduWorld'));
        }

        const arena = unique.find(x=>
            x[0]==='arena' ||
            x[0]==='edu-arena' ||
            x[0]==='arena-online' ||
            /EduArena/i.test(x[2] || '')
        );

        if(arena) {
            used.add(arena[0]);
            nav.append(button(arena[0],'EduArena'));
        }

        group('Diğer',unique.filter(x=>!used.has(x[0])));

        const spacer = document.createElement('div');
        spacer.className = 'ec-portal-spacer';
        nav.append(spacer);

        if(pageRegistry.notifications) {
            nav.append(button('notifications','Hesabım'));
        }

        const logout = document.createElement('button');
        logout.type = 'button';
        logout.textContent = 'Çıkış';
        logout.dataset.portalLogout = '';
        nav.append(logout);

        nav.addEventListener('keydown',e=>{
            if(e.key==='Escape') {
                nav.querySelectorAll('details[open]').forEach(d=>{
                    d.open=false;
                    d.querySelector('summary')?.focus();
                });
            }
        });

        topbar.insertAdjacentElement('afterend',nav);
    }

    document.addEventListener('click', e => {

        const target = e.target.closest('[data-portal-go]');

        if (target) {
            go(target.dataset.portalGo);
        }

        if (e.target.closest('[data-portal-logout]')) {
            document.getElementById('logoutBtn').click();
        }

        document.querySelectorAll('#ecPortalNav details[open]')
            .forEach(d => {
                if (!d.contains(e.target)) d.open = false;
            });
    });

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);
        renderPortalNav();
        return result;
    };

    if (!app.classList.contains('hidden')) {
        renderApp();
    }

})();
