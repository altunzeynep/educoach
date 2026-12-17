(() => {
    'use strict';

    const guides = {
        dashboard: 'Merhaba! Buradan günlük hedeflerini ve gelişimini takip edebilirsin.',
        tasks: 'Bugünkü görevlerini oluştur. Tamamladığın görevleri işaretlemeyi unutma.',
        pomodoro: '25 dakika odaklan, ardından kısa bir mola ver.',
        notebooks: 'Ders notlarını burada düzenleyebilir ve paylaşabilirsin.',
        curriculum: 'Öğrendiğin konuları işaretleyerek müfredat ilerlemeni takip et.',
        'edu-world': 'Çalışma odanı seç ve odaklanmaya başla.',
        'edu-career': 'İlgi alanlarına uygun meslekleri ve üniversiteleri keşfet.',
        'edu-stats': 'Pomodoro dışında yaptığın çalışmaları da kaydet.',
        'edu-voice': 'Ders notlarını dinleyebilir veya kendi sesini kaydedebilirsin.',
        'edu-mentor': 'Akademik hedeflerin için mentor desteği talep edebilirsin.',
        'learning-memory': 'Tekrar kartlarını kullanarak öğrendiklerini pekiştir.'
    };

    const juniorGuides = {
        dashboard:"Merhaba, şampiyon! Bugün ne öğrenelim? 🌟",
        tasks:"Bir hedef seç, tamamlayınca tik at! Her adım değerli.",
        "student-homework":"Hadi ödevlerimize göz atalım!",
        notebooks:"Burası fikirlerinin defteri. İstediğin gibi renk kat!",
        curriculum:"Öğrendiğin konuları işaretle. Birer birer ilerleyelim!",
        "edu-english":"Yeni kelimeler keşfetmeye hazır mısın?",
        "arena-online":"Hazırsan bilgini eğlenceli oyunlarda dene!"
    };
    const professionalGuides = {
        parent:"Hoş geldiniz. Çocuğunuzun akademik gelişimini ve ödevlerini inceleyebilirsiniz.",
        teacher:"Hoş geldiniz. Sınıflarınızı, ödevlerinizi ve öğrenci gelişimini yönetebilirsiniz.",
        coach:"Hoş geldiniz. Öğrencilerinizin hedeflerini ve çalışma sürecini takip edebilirsiniz.",
        tutor:"Hoş geldiniz. Özel ders ilanlarınızı, profilinizi ve öğrenci taleplerinizi yönetebilirsiniz.",
        qa_coach:"Hoş geldiniz. Soru çözüm alanında ilgili soruları inceleyebilirsiniz.",
        admin:"Hoş geldiniz. Yönetim alanındaki işlemlerinizi buradan takip edebilirsiniz."
    };
    const motivations = {
        junior:["Bir adım daha! Harika gidiyorsun. 🌟","Zorlanmak öğrenmenin bir parçası. İstersen kısa bir mola ver!","Bugün yeni bir şey keşfedelim!"],
        focus:["Kendi hızında ilerle. Küçük adımlar da ilerlemedir.","Bugünkü hedeflerinden birini seçip başlayabilirsin.","İhtiyaç duyduğunda mola vermeyi unutma."],
        professional:["Planlı ve düzenli takip, öğrencilerin gelişimini destekler.","Gününüzdeki öncelikleri belirleyerek ilerleyebilirsiniz.","Öğrencilerinizin bireysel ilerlemesini dikkate alabilirsiniz."]
    };
    const personality = () => window.EduTheme?.current() || (["student","qa_student","tutor_seeker"].includes(state.role)?"focus":"professional");
    function guideText() {
        const kind = personality();
        if(kind==="professional") {
            const common = {messages:"Mesajlarınızı ve görüşmelerinizi buradan takip edebilirsiniz.",notifications:"Hesap ve profil bilgilerinizi buradan düzenleyebilirsiniz."};
            return common[state.page] || professionalGuides[state.role] || "Hoş geldiniz. İşlemlerinizi ilgili menüden yönetebilirsiniz.";
        }
        if(state.role==="qa_student" && state.page==="questions")
            return kind==="junior"?"Takıldığın soruyu paylaş, yardım iste!":"Takıldığın soruyu ilgili alandan paylaşabilirsin.";
        if(state.role==="tutor_seeker" && state.page==="tutoring")
            return kind==="junior"?"Öğrenmek istediğin ders için eğitmenlere bakalım!":"İhtiyacına uygun özel ders ilanlarını inceleyebilirsin.";
        return (kind==="junior"?juniorGuides[state.page]:null) || guides[state.page] || (kind==="junior"?"Birlikte yeni şeyler öğrenelim!":"Çalışmalarını kendi hızında planlayabilirsin.");
    }

    const style = document.createElement('style');

    style.textContent = `
        #eb-root {
            position: fixed;
            right: 18px;
            bottom: calc(85px + env(safe-area-inset-bottom));
            z-index: 900;
            font-family: inherit;
        }

        #eb-toggle {
            width: 60px;
            height: 60px;
            border: 2px solid #d3bbff;
            border-radius: 50%;
            background: #7948ee;
            color: white;
            font-size: 30px;
            cursor: pointer;
            box-shadow: 0 5px 20px #20144033;
            overflow: hidden;
        }

        #eb-toggle img {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }

        #eb-panel {
            position: absolute;
            bottom: 74px;
            right: 0;
            width: min(310px, calc(100vw - 36px));
            padding: 18px;
            box-sizing: border-box;
            border: 1px solid #d3bbff;
            border-radius: 20px;
            background: #fff;
            color: #201440;
            box-shadow: 0 12px 40px #20144033;
        }

        #eb-panel[hidden] {
            display: none !important;
        }

        .eb-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
        }

        .eb-message {
            line-height: 1.6;
            padding: 14px;
            margin: 12px 0;
            background: #f4f1fc;
            border-radius: 12px;
        }

        .eb-actions {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
        }

        #eb-panel button {
            border: 0;
            background: #7948ee;
            color: white;
            border-radius: 9px;
            padding: 10px;
            font: inherit;
            cursor: pointer;
        }
    `;

    document.head.append(style);

    function stopSpeech() {
        if ('speechSynthesis' in window) {
            speechSynthesis.cancel();
        }
    }

    function speak(message) {
        if (!('speechSynthesis' in window)) {
            showToast('Cihaz seslendirmeyi desteklemiyor.');
            return;
        }

        stopSpeech();

        const voice = speechSynthesis.getVoices()
            .find(v =>
                v.lang.toLowerCase().startsWith('tr')
                && v.localService
            );

        if (!voice) {
            showToast('Yerel Türkçe ses bulunamadı.');
            return;
        }

        const speech = new SpeechSynthesisUtterance(message);

        speech.lang = 'tr-TR';
        speech.voice = voice;
        speech.rate = 0.95;

        speechSynthesis.speak(speech);
    }

    function mount() {
        document.getElementById('eb-root')?.remove();

        if (
            !DB.currentUser ||
            !['student','qa_student','tutor_seeker','parent','teacher','coach','tutor','qa_coach','admin'].includes(state.role)
        ) {
            return;
        }

        const key = 'eduBuddy_' + DB.currentUser.id + ':' + state.role;

        const root = document.createElement('aside');
        root.id = 'eb-root';

        root.innerHTML = `
            <section id="eb-panel" hidden>
                <div class="eb-header">
                    <strong>EduBuddy</strong>
                    <button id="eb-close" aria-label="Kapat">
                        ✕
                    </button>
                </div>

                <small>${personality()==="junior"?"Öğrenme arkadaşın":personality()==="focus"?"Çalışma rehberin":"EduCoach rehberiniz"}</small>

                <div class="eb-message" aria-live="polite"></div>

                <div class="eb-actions">
                    <button id="eb-guide">Rehber</button>
                    <button id="eb-speak">Dinle</button>
                    <button id="eb-motivate">${personality()==="professional"?"İpucu":"Motivasyon"}</button>
                    <button id="eb-stop">Sesi durdur</button>
                </div>
            </section>

            <button id="eb-toggle"
                    aria-label="EduBuddy rehberini aç"
                    aria-expanded="false">
                🦉
            </button>
        `;

        document.body.append(root);

        const panel = root.querySelector('#eb-panel');
        const message = root.querySelector('.eb-message');
        const toggle = root.querySelector('#eb-toggle');

        const guide = guideText;

        message.textContent = guide();

        function setOpen(open) {
            panel.hidden = !open;

            toggle.setAttribute(
                'aria-expanded',
                String(open)
            );

            localStorage.setItem(key, String(open));

            if (!open) stopSpeech();
        }

        setOpen(localStorage.getItem(key) === 'true');

        const mascot = new Image();

        mascot.onload = () => {
            mascot.alt = '';
            toggle.replaceChildren(mascot);
        };

        mascot.src = 'assets/images/buddy/buddy-thinking.png';

        toggle.onclick = () => setOpen(panel.hidden);

        root.querySelector('#eb-close').onclick =
            () => setOpen(false);

        root.querySelector('#eb-guide').onclick = () => {
            message.textContent = guide();
        };

        root.querySelector('#eb-speak').onclick =
            () => speak(message.textContent);

        root.querySelector('#eb-stop').onclick =
            stopSpeech;

        root.querySelector('#eb-motivate').onclick = () => {
            const choices = motivations[personality()];
            message.textContent = choices[Math.floor(Math.random()*choices.length)];
        };
    }

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this, args);
        mount();
        return result;
    };

    window.addEventListener('pagehide', stopSpeech);

})();
