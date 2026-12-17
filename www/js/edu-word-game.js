(() => {
    "use strict";

    const words = {
        A1: [
            ["Apple","Elma"],
            ["Window","Pencere"],
            ["Morning","Sabah"],
            ["Friend","Arkadaş"],
            ["Water","Su"],
            ["School","Okul"],
            ["Beautiful","Güzel"],
            ["Hungry","Aç"]
        ],

        A2: [
            ["Adventure","Macera"],
            ["Journey","Yolculuk"],
            ["Improve","Geliştirmek"],
            ["Healthy","Sağlıklı"],
            ["Borrow","Ödünç almak"],
            ["Quiet","Sessiz"],
            ["Remember","Hatırlamak"],
            ["Usually","Genellikle"]
        ],

        B1: [
            ["Achievement","Başarı"],
            ["Challenge","Zorluk"],
            ["Opportunity","Fırsat"],
            ["Confidence","Özgüven"],
            ["Suggest","Önermek"],
            ["Avoid","Kaçınmak"],
            ["Support","Desteklemek"],
            ["Experience","Deneyim"]
        ],

        B2: [
            ["Nevertheless","Buna rağmen"],
            ["Reliable","Güvenilir"],
            ["Consequently","Sonuç olarak"],
            ["Sustainable","Sürdürülebilir"],
            ["Awareness","Farkındalık"],
            ["Determination","Kararlılık"],
            ["Significant","Önemli"],
            ["Evaluate","Değerlendirmek"]
        ]
    };

    let game = null;

    function shuffle(items) {

        const result = [...items];

        for(let i=result.length-1;i>0;i--) {

            const j=Math.floor(Math.random()*(i+1));

            [result[i],result[j]] =
                [result[j],result[i]];
        }

        return result;
    }

    function currentUser() {
        return DB.currentUser?.id;
    }

    function allowed() {
        return currentUser() &&
            ["student","qa_student"].includes(state.role);
    }

    function recordKey(level) {
        return "educoach-word-record:" +
            currentUser() + ":" + level;
    }

    function getBest(level) {
        try {
            return Number(
                localStorage.getItem(recordKey(level)) || 0
            );
        } catch (_) {
            return 0;
        }
    }

    function saveBest() {

        const previous = getBest(game.level);

        try {
            localStorage.setItem(
                recordKey(game.level),
                String(Math.max(previous,game.score))
            );
        } catch (_) {
            // Game remains playable.
        }
    }

    function renderHome() {

        return `
            <section class="eword-card">

                <header class="eword-hero">
                    <div>
                        <h2>Kelime Rotası</h2>

                        <p>8 soruyla İngilizce kelime pratiği.</p>
                    </div>

                    <span class="eword-symbol">Aa</span>
                </header>

                <div class="eword-levels">

                    ${Object.keys(words).map(level => `
                        <button
                            data-eword-start="${level}"
                            class="eword-level">

                            <strong>${level}</strong>

                            <small>
                                Rekor: ${getBest(level)}/8
                            </small>

                            <span>Başla →</span>

                        </button>
                    `).join("")}

                </div>

                <div id="ewordGame"></div>

            </section>
        `;
    }

    function start(level) {

        if (!allowed() || !words[level]) return;

        game = {
            user:currentUser(),
            level,
            list:shuffle(words[level]),
            index:0,
            score:0,
            answered:false
        };

        showQuestion();
    }

    function showQuestion() {

        const host = document.getElementById("ewordGame");

        if (!host || !game ||
            game.user !== currentUser()) return;

        if (game.index >= game.list.length) {

            saveBest();

            host.innerHTML = `
                <div class="eword-finish">

                    <span>🏆</span>

                    <h2>Tur tamamlandı!</h2>

                    <strong>${game.score}/8</strong>

                    <p>Kişisel rekorun:
                        ${getBest(game.level)}/8
                    </p>

                    <button
                        class="eword-primary"
                        data-eword-start="${game.level}">
                        Tekrar oyna
                    </button>

                </div>
            `;

            return;
        }

        const current = game.list[game.index];

        const wrong = shuffle(
            words[game.level]
                .map(pair => pair[1])
                .filter(value => value !== current[1])
        ).slice(0,3);

        const options = shuffle([current[1],...wrong]);

        game.answered = false;

        host.innerHTML = `
            <div class="eword-progress-info">
                <span>Soru ${game.index+1}/8</span>
                <span>${game.score} doğru</span>
            </div>

            <div class="eword-progress">
                <div style="width:${game.index/8*100}%"></div>
            </div>

            <div class="eword-word">

                <button
                    data-eword-speak
                    aria-label="Kelimeyi seslendir">
                    🔊
                </button>

                <h2>${escapeHtml(current[0])}</h2>

                <p>Kelimenin anlamını bul.</p>

            </div>

            <div class="eword-options">

                ${options.map(option => `
                    <button data-eword-answer="${escapeHtml(option)}">
                        ${escapeHtml(option)}
                    </button>
                `).join("")}

            </div>

            <p id="ewordFeedback" role="status"></p>

            <button
                class="eword-primary"
                data-eword-next
                hidden>
                Sonraki soru →
            </button>
        `;

        host.scrollIntoView({
            behavior:matchMedia(
                "(prefers-reduced-motion: reduce)"
            ).matches ? "instant" : "smooth",
            block:"nearest"
        });
    }

    function answer(button) {

        if (!game || game.answered ||
            game.user !== currentUser()) return;

        game.answered = true;

        const correct = game.list[game.index][1];
        const chosen = button.dataset.ewordAnswer;
        const isCorrect = chosen === correct;

        if (isCorrect) game.score++;

        const host = document.getElementById("ewordGame");

        host.querySelectorAll("[data-eword-answer]")
            .forEach(btn => {

                btn.disabled = true;

                if (btn.dataset.ewordAnswer === correct) {
                    btn.classList.add("correct");
                } else if (btn === button) {
                    btn.classList.add("wrong");
                }
            });

        document.getElementById("ewordFeedback")
            .textContent = isCorrect
                ? "Doğru cevap! ✨"
                : "Doğru cevap: " + correct;

        host.querySelectorAll(".eword-progress-info span")[1]
            .textContent = game.score + " doğru";

        host.querySelector("[data-eword-next]")
            .hidden = false;
    }

    function speakWord() {

        if (!game ||
            !("speechSynthesis" in window) ||
            game.index >= game.list.length) return;

        const voice = speechSynthesis.getVoices()
            .find(v =>
                v.lang.toLowerCase().startsWith("en") &&
                v.localService
            );

        if (!voice) {
            showToast("Cihazda İngilizce ses bulunamadı.");
            return;
        }

        speechSynthesis.cancel();

        const speech = new SpeechSynthesisUtterance(
            game.list[game.index][0]
        );

        speech.voice = voice;
        speech.lang = voice.lang;
        speech.rate = .85;

        speechSynthesis.speak(speech);
    }

    document.addEventListener("click",event => {

        if (!allowed() ||
            state.page !== "edu-english") return;

        const btn = event.target.closest("button");

        if (!btn) return;

        if (btn.hasAttribute("data-eword-start")) {
            start(btn.dataset.ewordStart);
        }

        if (btn.hasAttribute("data-eword-answer")) {
            answer(btn);
        }

        if (btn.hasAttribute("data-eword-speak")) {
            speakWord();
        }

        if (btn.hasAttribute("data-eword-next") &&
            game?.answered) {

            game.index++;
            showQuestion();
        }
    });

    if (pageRegistry["edu-english"]) {

        const original =
            pageRegistry["edu-english"].render;

        pageRegistry["edu-english"].render =
            function(...args) {

                game = null;

                return renderHome() +
                    original.apply(this,args);
            };
    }

    if (pageRegistry["arena-online"]) {

        const original =
            pageRegistry["arena-online"].render;

        pageRegistry["arena-online"].render =
            function(...args) {

                const html = original.apply(this,args);

                if (!allowed()) return html;

                const hasEnglish = (menuConfig[state.role] || [])
                    .some(item => item[0] === "edu-english");

                if (!hasEnglish) return html;

                return `
                    <article class="eword-arena-link">

                        <div>
                            <h3>Kelime Rotası</h3>
                            <p>Tek oyunculu İngilizce antrenmanı</p>
                        </div>

                        <button
                            class="eword-primary"
                            data-page-go="edu-english">
                            Oyna →
                        </button>

                    </article>
                ` + html;
            };
    }

})();
