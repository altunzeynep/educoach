(() => {
    "use strict";

    const appRoot = document.getElementById("app");
    const main = appRoot.querySelector(".app-main");

    if (!main || document.getElementById("ecTouchNav")) return;

    const nav = document.createElement("nav");
    nav.id = "ecTouchNav";
    nav.setAttribute("aria-label", "Ana navigasyon");

    main.append(nav);

    const sheet = document.createElement("dialog");
    sheet.id = "ecTouchSheet";

    appRoot.append(sheet);

    const icons = {
        dashboard: "M3 10l9-7 9 7v11H3z M9 21v-8h6v8",
        tasks: "M4 5h16v16H4z M8 3v4 M16 3v4 M4 10h16 M8 14h3 M13 17h3",
        "edu-world": "M12 8v5l3 2 M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18",
        "student-homework": "M5 4h14v17H5z M8 10l2 2 5-5 M8 16h8",
        messages: "M3 4h18v13H9l-6 4z",
        notebooks: "M4 3h16v18H4z M8 3v18 M11 8h6",
        "edu-stats": "M4 20V12 M10 20V5 M16 20V9 M22 20H2",
        notifications: "M12 12a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M4 21a8 8 0 0 1 16 0",
        menu: "M4 6h16 M4 12h16 M4 18h16"
    };

    const shortcuts = {
        student: [
            ["dashboard","Ana sayfa"],
            ["tasks","Program"],
            ["edu-world","Odaklan"],
            ["student-homework","Ödevler"]
        ],
        teacher: [
            ["dashboard","Ana sayfa"],
            ["teacher-classes","Sınıflar"],
            ["publish-homework","Ödev ver"],
            ["messages","Mesajlar"]
        ],
        parent: [
            ["dashboard","Ana sayfa"],
            ["parent-students","Çocuğum"],
            ["homework-reports","Ödevler"],
            ["edu-stats","Gelişim"]
        ]
    };

    function icon(id) {
        return `<svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="${icons[id] || icons.notebooks}"/>
        </svg>`;
    }

    function available() {
        return (menuConfig[state.role] || [])
            .filter(x => x.length > 1 && pageRegistry[x[0]]);
    }

    function close() {
        if (sheet.open) sheet.close();
    }

    function go(id) {
        if (!available().some(x => x[0] === id)) return;

        close();
        closeSidebar();

        state.page = id;
        renderApp();

        window.scrollTo(0, 0);
        main.scrollTop = 0;
        document.getElementById("content").scrollTop = 0;
    }

    function makeButton(id, label, action) {
        const button = document.createElement("button");

        button.type = "button";
        button.innerHTML = icon(id);

        const span = document.createElement("span");
        span.textContent = label;
        button.append(span);

        if (state.page === id) {
            button.setAttribute("aria-current","page");
        }

        button.onclick = action;

        return button;
    }

    function openMenu() {
        sheet.replaceChildren();

        const head = document.createElement("header");
        const title = document.createElement("h2");

        title.textContent = "Menü";

        const exit = document.createElement("button");
        exit.type = "button";
        exit.textContent = "×";
        exit.setAttribute("aria-label","Menüyü kapat");
        exit.onclick = close;

        head.append(title, exit);
        sheet.append(head);

        const grid = document.createElement("div");
        grid.className = "ect-menu-grid";

        const used = new Set();

        available().forEach(([id, symbol, label]) => {
            if (used.has(id)) return;
            used.add(id);

            grid.append(
                makeButton(id, label, () => go(id))
            );
        });

        sheet.append(grid);

        const logout = document.createElement("button");
        logout.type = "button";
        logout.className = "ect-logout";
        logout.textContent = "Hesaptan çıkış yap";

        logout.onclick = () => {
            close();
            document.getElementById("logoutBtn")?.click();
        };

        sheet.append(logout);

        if (!sheet.open) sheet.showModal();
    }

    function render() {
        close();
        nav.replaceChildren();

        const items = available();
        const allowed = new Set(items.map(x => x[0]));

        const selected = (shortcuts[state.role] || [])
            .filter(([id]) => allowed.has(id));

        for (const [id, symbol, label] of items) {
            if (selected.length >= 4) break;

            if (!selected.some(x => x[0] === id)) {
                selected.push([id, label]);
            }
        }

        selected.forEach(([id,label]) => {
            nav.append(makeButton(id,label,() => go(id)));
        });

        nav.append(makeButton("menu","Menü",openMenu));
    }

    const original = renderApp;

    renderApp = function(...args) {
        const result = original.apply(this,args);
        render();
        return result;
    };

    sheet.addEventListener("click", e => {
        if (e.target === sheet) {
            const r = sheet.getBoundingClientRect();

            if (
                e.clientX < r.left ||
                e.clientX > r.right ||
                e.clientY < r.top ||
                e.clientY > r.bottom
            ) close();
        }
    });

    new MutationObserver(() => {
        if (appRoot.classList.contains("hidden")) close();
    }).observe(appRoot, {
        attributes:true,
        attributeFilter:["class"]
    });

    if (!appRoot.classList.contains("hidden")) render();

})();
