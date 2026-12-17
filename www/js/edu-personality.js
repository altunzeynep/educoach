(() => {
    "use strict";
    const root = document.getElementById("app");
    const content = document.getElementById("content");
    const modal = document.getElementById("modalBackdrop");
    const html = document.documentElement;
    if (!root || !content) return;
    const pupils = new Set(["student","qa_student","tutor_seeker"]);
    const protectedPages = new Set(["notebooks","notebook-studio","notebook-legacy","edu-world"]);
    function resolve(role, profile = {}) {
        if (!pupils.has(role)) return "professional";
        const grade = Number(profile?.grade_number);
        if (Number.isInteger(grade) && grade >= 1 && grade <= 13)
            return grade <= 8 ? "junior" : "focus";
        const level = String(profile?.grade_level || "").toLocaleLowerCase("tr-TR").trim();
        const legacy = /^(\d{1,2})(?:\s*\.?\s*sınıf)?$/.exec(level);
        if (legacy && Number(legacy[1]) >= 1 && Number(legacy[1]) <= 13)
            return Number(legacy[1]) <= 8 ? "junior" : "focus";
        return /^(lgs|ilkokul|ortaokul)$/.test(level) ? "junior" : "focus";
    }
    window.EduTheme = Object.freeze({resolve, current: () => resolve(state.role, DB.currentProfile)});
    function clear() {
        [html, root, content, modal].filter(Boolean).forEach(el => {
            delete el.dataset.ecPersonality;
            delete el.dataset.ecProtected;
        });
    }
    function apply() {
        if (!DB.currentUser || root.classList.contains("hidden")) { clear(); return; }
        const theme = window.EduTheme.current();
        html.dataset.ecPersonality = root.dataset.ecPersonality = theme;
        if (protectedPages.has(state.page)) {
            delete content.dataset.ecPersonality;
            content.dataset.ecProtected = "true";
            if (modal) delete modal.dataset.ecPersonality;
        } else {
            delete content.dataset.ecProtected;
            content.dataset.ecPersonality = theme;
            if (modal) modal.dataset.ecPersonality = theme;
        }
    }
    const previous = renderApp;
    renderApp = function(...args) {
        apply();
        const result = previous.apply(this,args);
        apply();
        return result;
    };
    new MutationObserver(apply).observe(root,{attributes:true,attributeFilter:["class"]});
    apply();
})();
