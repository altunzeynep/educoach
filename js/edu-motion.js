(() => {
    "use strict";

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    const landing = document.getElementById("landing");

    if (!landing) return;

    /* TYPEWRITER */

    const actions = landing.querySelector(".ec-hero-actions");

    if (actions && !landing.querySelector(".ec-typewriter")) {

        const text = document.createElement("span");

        text.className = "ec-typewriter";
        text.setAttribute("aria-hidden", "true");

        actions.insertAdjacentElement("afterend", text);

        const messages = [
            "Hedeflerini belirle.",
            "Kendi hizinda ogren.",
            "Gelisimini takip et.",
            "Bilginin sinirlarini kesfet.",
            "Gelecegini sekillendir."
        ].map((value, i) => [
            "Hedeflerini belirle.",
            "Kendi hızında öğren.",
            "Gelişimini takip et.",
            "Bilginin sınırlarını keşfet.",
            "Geleceğini şekillendir."
        ][i]);

        let message = 0;
        let letter = 0;
        let deleting = false;

        function type() {

            if (reducedMotion.matches) {
                text.textContent = messages[0];
                return;
            }

            if (document.hidden ||
                landing.getClientRects().length === 0) {
                setTimeout(type, 600);
                return;
            }

            const current = messages[message];

            letter += deleting ? -1 : 1;

            text.textContent = current.slice(0, letter);

            if (!deleting && letter >= current.length) {
                deleting = true;
                setTimeout(type, 1800);
                return;
            }

            if (deleting && letter <= 0) {
                deleting = false;
                message = (message + 1) % messages.length;
                setTimeout(type, 350);
                return;
            }

            setTimeout(type, deleting ? 28 : 65);
        }

        type();
    }

    /* SCROLL REVEAL */

    if (!reducedMotion.matches &&
        "IntersectionObserver" in window) {

        const revealObserver = new IntersectionObserver(
            entries => {

                entries.forEach(entry => {

                    if (entry.isIntersecting) {

                        entry.target.classList.add(
                            "ec-revealed"
                        );

                        revealObserver.unobserve(
                            entry.target
                        );
                    }

                });
            },
            { threshold: 0.08 }
        );

        landing.querySelectorAll(
            ".ec-feature, .ec-roles-section"
        ).forEach(element => {

            element.classList.add("ec-reveal-ready");
            revealObserver.observe(element);

        });
    }

    /* NEURAL ORBIT */

    const section = landing.querySelector(
        ".ec-final-section"
    );

    if (!section) return;

    const heading = section.querySelector("h2");

    if (heading) {
        heading.textContent =
            "Bilgiyle büyü. Geleceğini şekillendir.";
    }

    const paragraph = section.querySelector(
        ".ec-final-inner > p:not(.ec-eyebrow)"
    );

    if (paragraph) {
        paragraph.textContent =
            "Her büyük başarı, küçük bir adımla başlar.";
    }

    const action = section.querySelector(
        ".ec-button"
    );

    if (action) {

        action.addEventListener("click", event => {

            const existingButton =
                document.getElementById("openDemo");

            if (existingButton) {
                event.preventDefault();
                existingButton.click();
            }

        });
    }

    const canvas = document.createElement("canvas");

    canvas.className = "ec-orbit-canvas";

    canvas.setAttribute("aria-hidden", "true");

    section.prepend(canvas);

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const colors = [
        "#6A3FA0",
        "#3366CC",
        "#D6A245",
        "#1E5E4B",
        "#BBA4DC"
    ];

    let width = 0;
    let height = 0;
    let time = 0;
    let visible = false;
    let raf = 0;
    let previous = 0;

    function resize() {

        const bounds = section.getBoundingClientRect();

        width = bounds.width;
        height = bounds.height;

        if (!width || !height) return;

        const ratio = Math.min(
            window.devicePixelRatio || 1,
            1.75
        );

        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);

        ctx.setTransform(
            ratio, 0, 0, ratio, 0, 0
        );

        draw();
    }

    function draw() {

        ctx.clearRect(0, 0, width, height);

        const cx = width * .5;
        const cy = height * .58;

        const count = width < 600 ? 30 : 64;

        for (let i = 0; i < count; i++) {

            const angle =
                i * Math.PI * 2 / count + time;

            const distance =
                (.24 + .13 * Math.sin(i * 4.73)) *
                Math.min(width, height) * 1.85;

            const ex =
                cx + Math.cos(angle) * distance;

            const ey =
                cy + Math.sin(angle) * distance * .8;

            ctx.beginPath();

            ctx.moveTo(cx, cy);

            ctx.quadraticCurveTo(
                cx + Math.cos(angle + .7) *
                    distance * .56,
                cy + Math.sin(angle + .7) *
                    distance * .45,
                ex, ey
            );

            ctx.strokeStyle =
                colors[i % colors.length];

            ctx.globalAlpha =
                .24 + .1 * Math.sin(time * 3 + i);

            ctx.lineWidth = .9;

            ctx.stroke();

            ctx.beginPath();

            ctx.arc(
                ex, ey, 1.5, 0, Math.PI * 2
            );

            ctx.fillStyle =
                colors[i % colors.length];

            ctx.fill();
        }

        ctx.globalAlpha = 1;
    }

    function animate(now) {

        raf = 0;

        if (!visible ||
            document.hidden ||
            reducedMotion.matches) {

            previous = 0;
            return;
        }

        const delta = previous ?
            Math.min(now - previous, 50) : 16;

        previous = now;

        time += delta * .00018;

        draw();

        raf = requestAnimationFrame(animate);
    }

    function start() {

        if (!raf && visible &&
            !document.hidden &&
            !reducedMotion.matches) {

            previous = 0;

            raf = requestAnimationFrame(animate);
        }
    }

    function stop() {

        if (raf) {
            cancelAnimationFrame(raf);
        }

        raf = 0;
        previous = 0;
    }

    if ("ResizeObserver" in window) {
        new ResizeObserver(resize).observe(section);
    } else {
        window.addEventListener("resize", resize);
    }

    if ("IntersectionObserver" in window) {

        new IntersectionObserver(entries => {

            visible = entries[0].isIntersecting;

            if (visible) {
                resize();
                start();
            } else {
                stop();
            }

        }).observe(section);

    } else {

        visible = true;
        resize();
        start();
    }

    document.addEventListener(
        "visibilitychange",
        () => document.hidden ? stop() : start()
    );

    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) {
            stop();
            draw();
        } else {
            start();
        }
    });

    resize();

})();
