(() => {
    "use strict";

    const root = document.getElementById("app");
    const content = document.getElementById("content");

    if (!root || !content) return;

    const themes = [
        {
            id:"junior",
            name:"EduCoach Junior",
            description:"Renkli ve enerjik",
            colors:["#BCA5F3","#A9DBBF","#FFD29A"]
        },
        {
            id:"focus",
            name:"EduCoach Focus",
            description:"Sade ve odaklanmış",
            colors:["#415B79","#527D70","#846A91"]
        },
        {
            id:"professional",
            name:"EduCoach Professional",
            description:"Düzenli ve profesyonel",
            colors:["#344D68","#8998AB","#DFE5EC"]
        }
    ];

    function defaultTheme() {

        if (state.role !== "student" &&
            state.role !== "qa_student") {
            return "professional";
        }

        const level = String(
            DB.currentProfile?.grade_level || ""
        ).toLocaleLowerCase("tr-TR");

        return /lgs|ortaokul|^[5-8]$|^[5-8]\s*\.?\s*sınıf/.test(level)
            ? "junior"
            : "focus";
    }

    function key() {
        return "educoach-theme-v1:" +
            DB.currentUser?.id + ":" + state.role;
    }

    function selected() {

        let saved = null;

        try {
            saved = localStorage.getItem(key());
        } catch (_) {}

        return themes.some(t => t.id === saved)
            ? saved
            : defaultTheme();
    }

    function apply() {

        if (!DB.currentUser) return;

        const theme = selected();

        root.dataset.ecPersonality = theme;

        const protectedPages = [
            "notebooks",
            "notebook-studio",
            "notebook-legacy",
            "edu-world",
            "arena",
            "edu-arena",
            "arena-online"
        ];

        if (protectedPages.includes(state.page)) {
            delete content.dataset.ecPersonality;
        } else {
            content.dataset.ecPersonality = theme;
        }
    }

    function chooseTheme(id) {

        if (!themes.some(t => t.id === id)) return;

        try {
            localStorage.setItem(key(),id);
        } catch (_) {
            showToast("Tema tercihi kaydedilemedi.");
            return;
        }

        apply();

        showToast("Görünüm güncellendi.");
    }

    const dialog = document.createElement("dialog");
    dialog.id = "ecPersonalityDialog";

    root.append(dialog);

    function open() {

        dialog.replaceChildren();

        const title = document.createElement("h2");
        title.textContent = "Çalışma alanını kişiselleştir";

        dialog.append(title);

        themes.forEach(theme => {

            const button = document.createElement("button");

            button.type = "button";
            button.className = "ec-personality-option";

            if (selected() === theme.id) {
                button.setAttribute("aria-current","true");
            }

            const colors = document.createElement("div");
            colors.className = "ec-personality-colors";

            theme.colors.forEach(color => {
                const dot = document.createElement("span");
                dot.style.background = color;
                colors.append(dot);
            });

            const copy = document.createElement("div");

            const name = document.createElement("strong");
            name.textContent = theme.name;

            const description = document.createElement("small");
            description.textContent = theme.description;

            copy.append(name,description);

            button.append(colors,copy);

            button.onclick = () => {
                chooseTheme(theme.id);
                dialog.close();
            };

            dialog.append(button);
        });

        const close = document.createElement("button");
        close.className = "ec-personality-close";
        close.textContent = "Kapat";
        close.onclick = () => dialog.close();

        dialog.append(close);
        dialog.showModal();
    }

    function mount() {

        const target = root.querySelector(".topbar-actions");

        if (!target ||
            document.getElementById("ecPersonalityButton")) return;

        const button = document.createElement("button");

        button.id = "ecPersonalityButton";
        button.type = "button";
        button.title = "Tasarım temasını değiştir";
        button.setAttribute("aria-label","Tasarım temasını değiştir");

        button.innerHTML = `
            <span style="background:#846A91"></span>
            <span style="background:#527D70"></span>
            <span style="background:#AE8B58"></span>
        `;

        button.onclick = open;

        target.prepend(button);
    }

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);

        apply();
        mount();

        return result;
    };

    new MutationObserver(() => {

        if (root.classList.contains("hidden")) {

            if (dialog.open) dialog.close();

            delete root.dataset.ecPersonality;
            delete content.dataset.ecPersonality;

        }

    }).observe(root,{
        attributes:true,
        attributeFilter:["class"]
    });

    if (!root.classList.contains("hidden")) {
        apply();
        mount();
    }

})();
