/* EduCoach - Presentation layer only. */

(() => {
    const colors = [
        '#A9E5F5',
        '#FFE1A1',
        '#B9CDF9',
        '#A4EBD3',
        '#F7BBC9',
        '#DCD0F5'
    ];

    function decorate() {
        app.dataset.pastelRole = state.role;
        app.dataset.pastelPage = state.page;

        if (state.role !== 'student') return;

        if (state.page === 'lessons') {
            const cards = [
                ...content.querySelectorAll('[data-lesson-prog]')
            ].map(el => el.closest('article.card'))
             .filter(Boolean);

            cards.forEach((card, i) => {
                card.classList.add('ec-pastel-subject');
                card.style.setProperty(
                    '--subject-color',
                    colors[i % colors.length]
                );

                card.parentElement.classList.add(
                    'ec-pastel-lessons'
                );
            });
        }

        if (state.page === 'tasks') {
            const rows = new Set();

            content.querySelectorAll('[data-toggle-task]')
                .forEach(el => {
                    const row = el.closest('.task-row, .task-item');
                    if (row) rows.add(row);
                });

            [...rows].forEach((row, i) => {
                row.classList.add('ec-pastel-task');
                row.style.setProperty(
                    '--subject-color',
                    colors[i % colors.length]
                );
            });
        }
    }

    function mobileNav() {
        if (state.role !== 'student') return;

        const nav = document.getElementById('ecMobileNav');
        if (!nav) return;

        const tabs = [
            ['dashboard', 'Ana Sayfa',
             'M3 10l9-7 9 7v10H3z M9 20v-7h6v7'],
            ['lessons', 'Dersler',
             'M3 4h8v16H3z M13 4h8v16h-8z'],
            ['tasks', 'Gorevler',
             'M5 4h14v16H5z M8 9l2 2 5-5 M8 15h8'],
            ['edu-stats', 'Analiz',
             'M4 19V5 M4 19h16 M9 15v-4 M14 15V7 M19 15V3']
        ];

        nav.replaceChildren();

        tabs.forEach(([id,label,path]) => {
            if (!pageRegistry[id]) return;

            const b = document.createElement('button');
            b.type = 'button';

            b.innerHTML = `<svg viewBox="0 0 24 24"
                aria-hidden="true"><path d="${path}"/></svg>
                <span>${label === 'Gorevler' ? 'Görevler' : label}</span>`;

            if (state.page === id) {
                b.setAttribute('aria-current','page');
            }

            b.onclick = () => {
                state.page = id;
                closeSidebar();
                renderApp();
                window.scrollTo(0,0);
            };

            nav.append(b);
        });

        const more = document.createElement('button');
        more.type = 'button';
        more.innerHTML = `<svg viewBox="0 0 24 24"
            aria-hidden="true">
            <path d="M4 6h16 M4 12h16 M4 18h16"/>
            </svg><span>Menü</span>`;

        more.onclick = () => {
            sidebar.classList.add('open');
            sidebarOverlay.classList.add('show');
        };

        nav.append(more);
    }

    const previous = renderApp;

    renderApp = function() {
        previous();
        decorate();
        mobileNav();
    };

    if (!app.classList.contains('hidden')) {
        decorate();
        mobileNav();
    }
})();
