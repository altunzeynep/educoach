(() => {
    const auth = document.getElementById("authSection");
    if (!auth) return;

    let played = false;

    function visible() {
        return !auth.classList.contains("hidden") &&
               auth.getClientRects().length > 0;
    }

    function play() {
        if (!visible()) {
            document.querySelector(".ec-buddy-walk-stage")?.remove();
            return;
        }

        if (played || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        played = true;

        const stage = document.createElement("div");
        stage.className = "ec-buddy-walk-stage";
        stage.setAttribute("aria-hidden", "true");

        const bird = document.createElement("img");
        bird.className = "ec-walking-buddy";
        bird.src = "assets/images/buddy/buddy-walk.gif";
        bird.alt = "";

        stage.appendChild(bird);
        document.body.appendChild(stage);

        bird.addEventListener("animationend", () => stage.remove(), { once: true });
        bird.addEventListener("error", () => stage.remove(), { once: true });
        setTimeout(() => stage.remove(), 8500);
    }

    new MutationObserver(play).observe(auth, {
        attributes: true,
        attributeFilter: ["class", "style"]
    });

    play();
})();
