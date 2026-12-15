(() => {
    function markNavigation() {
        const app = document.getElementById("app");

        if (!app) return;

        const controls = [...app.querySelectorAll(
            "button,a,summary"
        )];

        const labels = [
            "Ana Sayfa","Akademik","Öğrenme",
            "İletişim","Kariyer","EduWorld","EduArena"
        ];

        const first = controls.find(el =>
            el.textContent.trim().toLowerCase()==="ana sayfa"
        );

        if (!first) return;

        let parent = first.parentElement;

        while (parent && parent!==app) {
            const matches = labels.filter(label =>
                [...parent.querySelectorAll("button,a,summary")]
                .some(el=>el.textContent.trim()===label)
            );

            if (matches.length>=4) {
                parent.classList.add("ec-night-nav");
                return;
            }

            parent = parent.parentElement;
        }
    }

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);
        markNavigation();
        return result;
    };

    markNavigation();
})();
