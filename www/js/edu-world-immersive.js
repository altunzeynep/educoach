(() => {
    "use strict";

    const rooms = Array.from({length:10}, (_,i) => i+1);

    const sounds = [
        ['rain','Yağmur'],
        ['lofi','Lo-fi'],
        ['classical','Klasik müzik'],
        ['library','Kütüphane'],
        ['fireplace','Şömine']
    ];

    const player = new Audio();
    player.loop = true;
    player.volume = .5;

    let room = null;
    let owner = null;
    let mode = 'clock';
    let duration = 25 * 60;
    let accumulated = 0;
    let subject = '';
    let studyDate = null;
    let startedAt = null;
    let saving = false;
    let sound = 'rain';
    let controlsHidden = false;

    const allowed = () =>
        !!DB.currentUser?.id &&
        state.role === 'student';

    function elapsed() {
        return accumulated + (
            startedAt !== null
            ? Math.max(0,Date.now()-startedAt)
            : 0
        );
    }

    function seconds() {
        return Math.floor(
            mode === 'pomo'
            ? Math.min(duration*1000,elapsed())/1000
            : elapsed()/1000
        );
    }

    function pause() {
        accumulated = mode === "pomo" ? Math.min(duration*1000,elapsed()) : elapsed();
        startedAt = null;
    }

    function reset() {
        accumulated = 0;
        startedAt = null;
        studyDate = null;
    }

    function syncAccount() {
        const id = allowed() ? DB.currentUser.id : null;

        if (owner !== id) {
            reset();
            player.pause();
            room = null;
            owner = id;
            subject = '';
            studyDate = null;
            mode = 'clock';
            duration = 25*60;
            controlsHidden = false;
        }
    }

    function formatTime(n) {
        return [
            Math.floor(n/3600),
            Math.floor(n/60)%60,
            n%60
        ].map(v=>String(v).padStart(2,'0')).join(':');
    }

    function gallery() {
        return `
        <section class="ew-gallery">

            <header class="ew-gallery-heading">
                <small>EDUCOACH / EDUWORLD</small>
                <h1>Dünyanı seç.</h1>
                <p>Gürültüyü geride bırak.
                Kendine ait bir çalışma alanı oluştur.</p>
            </header>

            ${seconds()>0 || startedAt!==null
                ? '<p class="ew-notice">Devam eden çalışma oturumun korunuyor.</p>'
                : ''}

            <div class="ew-gallery-grid">
                ${rooms.map(i=>`
                    <button class="ew-room-card"
                            data-ew-room="${i}">

                        <img src="assets/images/ortam${i}.png"
                             alt="Çalışma ortamı ${i}"
                             loading="lazy">

                        <div>
                            <small>EDUWORLD / ${String(i).padStart(2,'0')}</small>
                            <h2>Ortam ${i}</h2>
                            <span>Çalışmaya başla →</span>
                        </div>

                    </button>
                `).join('')}
            </div>
        </section>`;
    }

    function roomView() {
        return `
        <section id="ewImmersive"
                 class="ew-immersive ${controlsHidden?'ew-hide-controls':''}">

            <img class="ew-background"
                 src="assets/images/ortam${room}.png"
                 alt="Çalışma ortamı ${room}">

            <div class="ew-top">
                <div class="ew-brand">
                    <strong>EduWorld</strong>
                    <small>ORTAM ${room}</small>
                </div>

                <div class="ew-top-actions">
                    <button data-ew="hide">
                        Kontroller
                    </button>

                    <button data-ew="fullscreen">
                        Tam ekran
                    </button>

                    <button data-ew="back">
                        Ortamlar
                    </button>
                </div>
            </div>

            <div class="ew-control-panel">

                    <label class="ew-duration" style="margin-bottom:18px">
        Hangi derse çalışıyorsun?
        <input id="ewSubject" list="ewSubjectOptions" autocomplete="off"
               maxlength="100"
               placeholder="Örn. Matematik"
               value="${escapeHtml(subject)}"
               style="padding:12px;border-radius:8px;background:#25252F;color:white;border:1px solid #ffffff44;width:100%">
    
    <datalist id="ewSubjectOptions">
        ${(window.EduAcademic?.subjects?.() || [])
            .map(s=>'<option value="'+escapeHtml(s)+'"></option>')
            .join('')}
    </datalist>

    </label>

    <div class="ew-mode-switch">
                    <button data-ew="clock"
                        aria-pressed="${mode==='clock'}">
                        Kronometre
                    </button>

                    <button data-ew="pomo"
                        aria-pressed="${mode==='pomo'}">
                        Pomodoro
                    </button>
                </div>

                <div id="ewTime" class="ew-time">
                    00:00:00
                </div>

                <div id="ewStatus" class="ew-status">
                    ÇALIŞMA SÜRESİ
                </div>

                ${mode==='pomo'?`
                    <label class="ew-duration">
                        Odak süresi
                        <select id="ewDuration">
                            ${[15,25,30,45,50,60,90].map(m=>`
                                <option value="${m}"
                                ${duration===m*60?'selected':''}>
                                    ${m} dakika
                                </option>
                            `).join('')}
                        </select>
                    </label>
                `:''}

                <div class="ew-timer-actions">

                    <button data-ew="reset"
                            aria-label="Süreyi sıfırla">
                        ↺
                    </button>

                    <button class="ew-play"
                            id="ewToggle"
                            data-ew="toggle">
                        Başlat
                    </button>

                    <button data-ew="save"
                            aria-label="Çalışmayı kaydet">
                        Bitir
                    </button>

                </div>

                <div class="ew-audio">

                    <label>
                        Ortam müziği
                        <select id="ewSound">
                            ${sounds.map(([id,label])=>`
                                <option value="${id}"
                                ${sound===id?'selected':''}>
                                    ${label}
                                </option>
                            `).join('')}
                        </select>
                    </label>

                    <button data-ew="audio"
                            id="ewAudio">
                        ${player.paused?'Oynat':'Duraklat'}
                    </button>

                    <label>
                        Ses seviyesi
                        <input id="ewVolume"
                               type="range"
                               min="0" max="1"
                               step=".05"
                               value="${player.volume}">
                    </label>

                </div>

                <p class="ew-caption">
                    En az 1 dakika çalıştıktan sonra
                    oturumunu hesabına kaydedebilirsin.
                </p>

            </div>

            <div id="ewFeedback" role="status"></div>

        </section>`;
    }

    function world() {
        if (!allowed()) return '';
        syncAccount();
        return room ? roomView() : gallery();
    }

    function refreshTimer() {

        if (!allowed() || DB.currentUser.id!==owner) {
            player.pause();
            return;
        }

        if (mode==='pomo' &&
            startedAt!==null &&
            seconds()>=duration) {

            pause();
            void saveSession();
        }

            const subjectInput = document.getElementById('ewSubject');

    if (subjectInput) {
        subjectInput.disabled =
            saving || elapsed()>0 || startedAt!==null;
    }

    const clock = document.getElementById('ewTime');
        if (!clock) return;

        const time = mode==='pomo'
            ? Math.max(0,duration-seconds())
            : seconds();

        clock.textContent = formatTime(time);

        const toggle = document.getElementById('ewToggle');

        if (toggle) {
            toggle.textContent = startedAt!==null
                ? 'Duraklat'
                : seconds()>0?'Devam et':'Başlat';
        }

        const status = document.getElementById('ewStatus');

        if (status) {
            status.textContent = startedAt!==null
                ? 'ODAKLANIYORSUN'
                : 'ÇALIŞMA SÜRESİ';
        }
    }

    async function saveSession() {

        if (saving || !allowed()) return;

        pause();

        const minutes = Math.floor(seconds()/60);

        if (minutes<1) {
            showToast('En az 1 dakika çalışmalısın.');
            refreshTimer();
            return;
        }

        saving = true;
        const userId = DB.currentUser.id;

        try {
            const {error} = await supabaseClient
                .from('study_sessions')
                .insert({
                    student_id:userId,
                        minutes:minutes,
    subject:subject.trim() || 'Genel',
    study_date:studyDate || toLocalDateKey(new Date()),
    source:'pomodoro'
                });

            if (error) throw error;

            if (DB.currentUser?.id!==userId) return;

            reset();

                const fresh = await DB.fetchCloudData();

    if(DB.currentUser?.id !== userId) return;

    db = fresh;

    if(state.page !== 'edu-world') {
        renderApp();
    }

            showToast(minutes+' dakika çalışma kaydedildi!');

            refreshTimer();

            const feedback = document.getElementById('ewFeedback');

            if(feedback) {
                feedback.textContent =
                    '+'+minutes+' dakika kaydedildi.';
            }

        } catch(error) {

                showToast('Kayıt işlemini kontrol et: '+error.message);

    const feedback = document.getElementById('ewFeedback');

    if(feedback) {
        feedback.textContent =
            'Kayıt hatası: '+error.message;
    }

    console.error('EduWorld kayıt hatası:',error);

        } finally {
            saving = false;
        }
    }

    function switchMode(next) {
        if (mode===next) return;

        if (seconds()>0 || startedAt!==null) {
            showToast('Önce mevcut çalışmanı kaydet veya sıfırla.');
            return;
        }

        mode = next;
        redraw();
    }

    function redraw() {
        if (!allowed() || state.page!=='edu-world') return;
        renderApp();
        refreshTimer();
    }

    function fullscreen() {
        const root = document.getElementById('ewImmersive');

        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(()=>{});
        } else {
            root?.requestFullscreen?.().catch(()=>{});
        }
    }

    content.addEventListener('click',async e=>{

        if (!allowed() || state.page!=='edu-world') return;

        const selection = e.target.closest('[data-ew-room]');

        if(selection) {
            room = Number(selection.dataset.ewRoom);
            controlsHidden = false;
            redraw();
            fullscreen();
            return;
        }

        const b = e.target.closest('[data-ew]');
        if (!b) return;

        const action = b.dataset.ew;

        if (action==='back') {

            if (document.fullscreenElement) {
                await document.exitFullscreen?.().catch(()=>{});
            }

            player.pause();
            room = null;
            controlsHidden = false;
            redraw();

        } else if(action==='fullscreen') {

            fullscreen();

        } else if(action==='hide') {

            controlsHidden = !controlsHidden;

            document.getElementById('ewImmersive')
                ?.classList.toggle(
                    'ew-hide-controls',
                    controlsHidden
                );

        } else if(action==='clock' || action==='pomo') {

            if(!saving) switchMode(action);

        } else if(action==='toggle') {

            if(saving) return;

            if(startedAt!==null) {
                pause();
            } else if(mode==='pomo' && seconds()>=duration) {
                showToast('Tamamlanan süreyi kaydet veya sıfırla.');
            } else {
                    if (!subject.trim()) {
        showToast('Önce çalışacağın dersi yaz.');
        document.getElementById('ewSubject')?.focus();
        return;
    }

    if (!studyDate) {
        studyDate = toLocalDateKey(new Date());
    }

    startedAt = Date.now();
            }

            refreshTimer();

        } else if(action==='reset') {

            if(saving) return;

            if(seconds()>0 &&
                !confirm('Kaydedilmemiş süre sıfırlansın mı?')) return;

            reset();
            refreshTimer();

        } else if(action==='save') {

            await saveSession();

        } else if(action==='audio') {

            if(player.paused) {
                try {
                    const src = 'assets/audio/'+sound+'.mp3';

                    if(player.getAttribute('src')!==src) {
                        player.src = src;
                    }

                    await player.play();

                    if(!allowed() || state.page!=='edu-world' || !room) {
                        player.pause();
                        return;
                    }

                    b.textContent = 'Duraklat';

                } catch {
                    showToast('Ses dosyası henüz eklenmemiş.');
                }
            } else {
                player.pause();
                b.textContent = 'Oynat';
            }
        }
    });

    content.addEventListener('change',e=>{

        if (!allowed() || state.page!=='edu-world') return;

        if(e.target.id==='ewDuration') {

            if(saving || seconds()>0 || startedAt!==null) {
                e.target.value = duration/60;
                showToast('Süreyi değiştirmeden önce oturumu bitir.');
                return;
            }

            duration = Number(e.target.value)*60;
            refreshTimer();
        }

        if(e.target.id==='ewSound') {
            player.pause();
            sound = e.target.value;

            const b = document.getElementById('ewAudio');
            if(b) b.textContent = 'Oynat';
        }
    });

    content.addEventListener('input',e=>{
            if(e.target.id==='ewSubject') {
        if(!saving && elapsed()===0 && startedAt===null) {
            subject = e.target.value.trim();
        }
    }

    if(e.target.id==='ewVolume') {
            player.volume = Number(e.target.value);
        }
    });

    pageRegistry['edu-world'] = {
        title:'EduWorld',
        render:world
    };

    new MutationObserver(()=>{
        syncAccount();

        if(!allowed() ||
            state.page!=='edu-world' ||
            app.classList.contains('hidden')) {

            pause();
            player.pause();
            room = null;
        }

        refreshTimer();

    }).observe(app,{
        attributes:true,
        attributeFilter:['class']
    });

    const previous = renderApp;

    renderApp = function(...args) {

        syncAccount();

        if(state.page!=='edu-world') {
            pause();
            player.pause();
            room = null;
        }

        const result = previous.apply(this,args);
        refreshTimer();
        return result;
    };

    setInterval(refreshTimer,250);

    window.addEventListener('pagehide',()=>{
        player.pause();
    });

})();

