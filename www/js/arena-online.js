(() => {
  'use strict';

  const esc = v => escapeHtml(String(v ?? ''));

  const roles = ['student', 'qa_student'];

  const style = document.createElement('style');

  style.textContent = `
    .ao-wrap {
      max-width:1000px;
      margin:auto;
      display:grid;
      gap:16px;
    }

    .ao-card {
      padding:18px;
      border:1px solid #e5dff2;
      border-radius:16px;
      background:#fff;
      color:#201440;
      min-width:0;
      overflow-wrap:anywhere;
    }

    .ao-actions {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin:12px 0;
    }

    .ao-wrap button,
    .ao-wrap input {
      font:inherit;
      padding:12px;
      border:1px solid #d3bbff;
      border-radius:10px;
      max-width:100%;
      box-sizing:border-box;
    }

    .ao-wrap button {
      background:#7948ee;
      color:white;
      cursor:pointer;
    }

    .ao-wrap button:disabled {
      opacity:.5;
    }

    .ao-options {
      display:grid;
      gap:10px;
      margin:16px 0;
    }

    .ao-options button {
      background:#f4f1fc;
      color:#201440;
      text-align:left;
    }

    .ao-timer {
      font-size:26px;
      font-weight:bold;
      color:#7948ee;
    }

    .ao-row {
      padding:14px 0;
      border-bottom:1px solid #eee9f7;
    }

    .ao-status {
      color:#7054a0;
      font-size:14px;
    }
  `;

  style.textContent += `
    #app#app #content .ao-wrap > header.ao-card {
      padding:clamp(22px,5vw,42px)!important;border:0!important;
      background:linear-gradient(105deg,#251344a3,#7c37ad29),url("assets/images/oyun2.png"),linear-gradient(110deg,#6d35c7,#ed75ab)!important;
      background-size:cover!important;background-position:center!important;color:#fff!important;
      border-radius:26px!important;
    }
    #app#app #content .ao-wrap > header.ao-card :is(h2,p) {color:#fff!important;}
    #app#app #content .ao-wrap .ao-card {border-radius:24px!important;}
    #app#app #content .ao-wrap .ao-row {padding:18px;border-radius:16px;margin:10px 0;background:var(--ec-soft,#f3eaff);border:1px solid var(--ec-line,#ded2ef);}
    #app#app #content .ao-wrap .ao-options button {background:#ffc657!important;color:#301d50!important;min-height:60px;border:0!important;font-size:16px;font-weight:700;}
    #app#app #content .ao-wrap .ao-options button:nth-child(2) {background:#d4b5ff!important;}
    #app#app #content .ao-wrap .ao-options button:nth-child(3) {background:#82e7d0!important;}
    #app#app #content .ao-wrap .ao-options button:nth-child(4) {background:#ffb7d4!important;}
    #app#app #content .ao-wrap .ao-options button:nth-child(5) {background:#a7d9ff!important;}
    #app#app #content .ao-wrap .ao-actions {flex-wrap:wrap;}
    #app#app #content .ao-wrap > header .ao-actions button {background:#ffc657!important;color:#301d50!important;border:0!important;}
  `;
  style.textContent += `
    #app#app #content .ao-wrap:has(.ao-play){max-width:1100px;}
    #app#app #content .ao-wrap:has(.ao-play) #aoHost{padding:0!important;background:transparent!important;border:0!important;}
    #app#app #content .ao-wrap .ao-play{
      display:grid;gap:18px;min-height:550px;align-content:space-between;
      border-radius:25px;overflow:hidden;padding:clamp(14px,3vw,35px);
      background-color:#34205d;
      background-image:linear-gradient(180deg,#16092330,#16092366),var(--ao-scene);
      background-position:center;background-size:cover;
    }
    #app#app #content .ao-wrap .ao-question{padding:clamp(15px,2vw,25px);background:#170d3194;border:1px solid #ffffff48;border-radius:19px;}
    #app#app #content .ao-wrap .ao-question :is(h3,p){color:white!important;margin:8px 0;}
    #app#app #content .ao-wrap .ao-question .ao-timer{color:#ffe3a4!important;}
    #app#app #content .ao-wrap .ao-play .ao-options{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:0;}
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(1){--ao-choice:#ffc657;}
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(2){--ao-choice:#d4b5ff;}
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(3){--ao-choice:#82e7d0;}
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(4){--ao-choice:#ffb7d4;}
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(5){--ao-choice:#a7d9ff;}
    #app#app #content .ao-wrap .ao-play .ao-options button{
      grid-column:span 2;display:flex;gap:10px;align-items:center;min-height:85px;
      background:linear-gradient(130deg,color-mix(in srgb,var(--ao-choice,#d4b5ff) 37%,transparent),color-mix(in srgb,var(--ao-choice,#d4b5ff) 17%,transparent)),#24143c75!important;
      border:1px solid var(--ao-choice,#d4b5ff)!important;border-bottom-width:4px!important;
      color:white!important;text-shadow:0 1px 4px #140b2c;border-radius:17px!important;overflow-wrap:anywhere;
      backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);
      transition:transform .18s ease,filter .18s ease;animation:aoRise .3s ease both;
    }
    #app#app #content .ao-wrap .ao-play .ao-options button:nth-child(5):last-child{grid-column:2/span 2;}
    #app#app #content .ao-wrap .ao-play .ao-options button b{display:grid;place-items:center;width:36px;height:36px;flex-shrink:0;background:var(--ao-choice,#d4b5ff);color:#25163f;text-shadow:none;border-radius:10px;}
    #app#app #content .ao-wrap .ao-play .ao-options button.ao-picked{outline:3px solid white;outline-offset:-2px;opacity:1;}
    #app#app #content .ao-wrap .ao-play .ao-status:empty{display:none;}
    #app#app #content .ao-wrap .ao-play #aoBack{justify-self:start;background:#170d31ad!important;border:1px solid #ffffff66!important;color:white!important;}
    @media(hover:hover){#app#app #content .ao-wrap .ao-play .ao-options button:not(:disabled):hover{transform:translateY(-3px);filter:brightness(1.16);}}
    #app#app #content .ao-wrap .ao-play .ao-options button:not(:disabled):active{transform:scale(.98);}
    @keyframes aoRise{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
    @media(max-width:640px){#app#app #content .ao-wrap .ao-play{padding:12px;min-height:0;}#app#app #content .ao-wrap .ao-play .ao-options{gap:8px;}#app#app #content .ao-wrap .ao-play .ao-options button{padding:9px;gap:6px;font-size:14px;min-height:85px;}#app#app #content .ao-wrap .ao-play .ao-options button b{width:26px;height:26px;}}
    @media(prefers-reduced-motion:reduce){#app#app #content .ao-wrap .ao-play *{animation:none!important;transition:none!important;}}
`;
  document.head.append(style);

  let timer = null;

  function clearTimer() {
    clearInterval(timer);
    timer = null;
  }

  function render() {
    return `
      <section class="ao-wrap">
        <header class="ao-card">
          <h2>🏆 EduArena Turnuvaları</h2>
          <p>Gerçek yarışmalara katıl, maç sonuçlarının sıralamasını gör.</p>
          <p>Her doğru cevap 10 puan.</p>
          <div class="ao-actions"><button class="btn" data-page-go="arena-practice">⚡ Antrenman moduna geç</button></div>
        </header>

        <div class="ao-card" id="aoHost">
          Yarışmalar yükleniyor…
        </div>
      </section>
    `;
  }

  async function mount(host) {

    const uid = DB.currentUser.id;

    const live = () =>
      host.isConnected &&
      state.page === 'arena-online' &&
      DB.currentUser?.id === uid;

    let revision = 0;

    async function rpc(name,args) {
      if (["arena_join_match","arena_get_questions","arena_submit_answer"].includes(name)) {
        const {data:authData,error:authError}=await supabaseClient.auth.getUser();
        if(authError) throw authError;
        const u=authData?.user;
        if(!u || u.id!==uid || !(u.email_confirmed_at || u.phone_confirmed_at)) {
           throw new Error("Online turnuva için önce e-posta veya telefonunu doğrula.");
        }
      }
      const { data,error } =
        await supabaseClient.rpc(name,args);

      if (error) throw error;

      return data;
    }

    function errorMessage(err) {
      const message =
        host.querySelector('.ao-status');

      if (message && live()) {
        message.textContent =
          err.message || 'İşlem gerçekleştirilemedi.';
      }
    }

    async function list() {

      clearTimer();

      const token = ++revision;

      host.textContent = 'Yükleniyor…';

      try {

        const { data:matches,error } =
          await supabaseClient
            .from('arena_matches')
            .select(
              'id,title,category,status,question_count,ends_at'
            )
            .eq('mode','global')
            .order('created_at',{ascending:false})
            .limit(50);

        if (error) throw error;

        const { data:joined,error:joinError } =
          await supabaseClient
            .from('arena_participants')
            .select('id,match_id,nickname')
            .eq('user_id',uid);

        if (joinError) throw joinError;

        if (!live() || token !== revision) return;

        const membership = new Set(
          joined.map(p => p.match_id)
        );

        host.innerHTML = `
          <h3>Türkiye turnuvaları</h3>

          <div class="ao-actions">
            <button id="aoRefresh">Yenile</button>
          </div>

          <label>
            Takma adın
            <input autocomplete="off" id="aoNickname"
                   maxlength="30"
                   placeholder="Takma ad">
          </label>

          <p class="ao-status" role="status"></p>
          <p>Takma adını kullan; gerçek adını veya iletişim bilgilerini paylaşma. Online oyun için doğrulanmış hesap gerekir.</p>

          ${matches.map(m => {

            const expired =
              m.status === 'active' &&
              new Date(m.ends_at).getTime() <= Date.now();

            const labels = {
              waiting:'Katılım açık',
              active:'Devam ediyor',
              finished:'Tamamlandı',
              cancelled:'İptal edildi'
            };

            const member = membership.has(m.id);

            return `
              <div class="ao-row">
                <strong>${esc(m.title)}</strong>

                <p>
                  ${esc(m.category)} ·
                  ${m.question_count} soru
                </p>

                <p>
                  ${expired
                    ? 'Süre doldu'
                    : esc(labels[m.status])}
                </p>

                <div class="ao-actions">

                  ${m.status === 'waiting' && !member
                    ? `<button data-join="${esc(m.id)}">
                         Katıl
                       </button>` : ''}

                  ${m.status === 'waiting' && member
                    ? '<span>✓ Katıldın. Başlaması bekleniyor.</span>'
                    : ''}

                  ${m.status === 'active' &&
                    member && !expired
                    ? `<button data-play="${esc(m.id)}">
                         Yarışmaya Gir
                       </button>` : ''}

                  ${m.status === 'finished' || expired
                    ? `<button data-results="${esc(m.id)}">
                         Sıralama
                       </button>` : ''}

                </div>
              </div>
            `;
          }).join('') || '<p>Henüz online yarışma yok.</p>'}
        `;

        host.querySelector('#aoRefresh').onclick = list;

        host.querySelectorAll('[data-join]')
          .forEach(btn => {

            btn.onclick = async () => {

              const nickname = host
                .querySelector('#aoNickname')
                .value.trim();

              if (nickname.length < 2 ||
                  nickname.length > 30) {

                errorMessage({
                  message:'2–30 karakterli takma ad gir.'
                });

                return;
              }

              btn.disabled = true;

              try {

                await rpc('arena_join_match',{
                  p_match:btn.dataset.join,
                  p_nickname:nickname
                });

                if (!live() || token !== revision) return;

                showToast('Yarışmaya katıldın!');

                await list();

              } catch(err) {
                errorMessage(err);
                btn.disabled = false;
              }
            };
          });

        host.querySelectorAll('[data-play]')
          .forEach(btn => {

            btn.onclick = () => play(
              matches.find(m => m.id === btn.dataset.play)
            );
          });

        host.querySelectorAll('[data-results]')
          .forEach(btn => {

            btn.onclick = () =>
              results(btn.dataset.results);
          });

      } catch(err) {

        if (live() && token === revision) {
          host.textContent = err.message;
        }
      }
    }

    async function play(match) {

      clearTimer();

      const token = ++revision;

      host.textContent = 'Sorular yükleniyor…';

      try {

        const questions = await rpc(
          'arena_get_questions',
          {p_match:match.id}
        );

        if (!live() || token !== revision) return;

        let index = 0;
        let busy = false;

        const end = new Date(match.ends_at).getTime();

        function draw() {

          if (!live() || token !== revision) return;

          if (Date.now() >= end) {

            clearTimer();

            host.innerHTML = `
              <h3>Yarışma süresi doldu!</h3>
              <button id="aoResults">Sonuçları Gör</button>
            `;

            host.querySelector('#aoResults').onclick =
              () => results(match.id);

            return;
          }

          const q = questions[index];

          if (!q) {

            host.innerHTML = `
              <h3>Cevaplama tamamlandı!</h3>
              <p>Sonuçlar yarışma süresi dolunca açıklanacak.</p>
              <p class="ao-timer" id="aoClock"></p>
              <button id="aoBack">Yarışmalara Dön</button>
            `;

            host.querySelector('#aoBack').onclick = list;

            return;
          }

          host.innerHTML = `
            <section class="ao-play">
            <div class="ao-question">
            <h3>${esc(match.title)}</h3>

            <p class="ao-timer" id="aoClock"></p>

            <p>Soru ${index+1} / ${questions.length}</p>

            <h3>${esc(q.question_text)}</h3>
            </div>
            <div class="ao-options">
              ${q.options.map((option,i) => `
                <button data-option="${i}">
                  <b>${String.fromCharCode(65+i)}</b>
                  <span>${esc(option)}</span>
                </button>
              `).join('')}
            </div>

            <p class="ao-status" role="status"></p>

            <button id="aoBack">Yarışmalara Dön</button>
            </section>
          `;

          const scene=host.querySelector('.ao-play');
          const n=1+(index%20), fallback=1+(index%6);
          scene.style.setProperty('--ao-scene',`url("assets/images/oyun${n}.png"),url("assets/images/oyun${fallback}.png"),url("assets/images/oyun1.png")`);
          host.querySelector('#aoBack').onclick = list;

          host.querySelectorAll('[data-option]')
            .forEach(btn => {

              btn.onclick = async () => {

                if (busy || !live() ||
                    token !== revision) return;

                busy = true;

                const buttons = host.querySelectorAll(
                  '[data-option]'
                );

                buttons.forEach(b => b.disabled = true);
                btn.classList.add("ao-picked");

                try {

                  await rpc('arena_submit_answer',{
                    p_match:match.id,
                    p_question:q.question_id,
                    p_option:Number(btn.dataset.option)
                  });

                  if (!live() || token !== revision) return;

                  index++;
                  draw();
                  tick();

                } catch(err) {

                  if (!live() || token !== revision) return;

                  errorMessage(err);

                  if (err.message.includes('zaten cevaplandı')) {
                    index++;
                    draw();
                    tick();
                  } else {
                    buttons.forEach(b => b.disabled = false);
                    btn.classList.remove("ao-picked");
                  }

                } finally {
                  busy = false;
                }
              };
            });
        }

        function tick() {

          if (!live() || token !== revision) {
            clearTimer();
            return;
          }

          const seconds = Math.max(
            0,
            Math.ceil((end-Date.now())/1000)
          );

          const clock = host.querySelector('#aoClock');

          if (clock) {

            clock.textContent =
              String(Math.floor(seconds/60))
                .padStart(2,'0') +
              ':' +
              String(seconds%60).padStart(2,'0');
          }

          if (seconds === 0) {
            draw();
          }
        }

        draw();
        tick();

        if (Date.now() < end) {
          timer = setInterval(tick,1000);
        }

      } catch(err) {

        if (!live() || token !== revision) return;

        host.textContent = err.message;

        const back = document.createElement('button');
        back.textContent = 'Yarışmalara Dön';
        back.onclick = list;

        host.append(back);
      }
    }

    async function results(id) {

      clearTimer();

      const token = ++revision;

      host.textContent = 'Sonuçlar yükleniyor…';

      try {

        const rows = await rpc(
          'arena_leaderboard',
          {p_match:id}
        );

        if (!live() || token !== revision) return;

        host.innerHTML = `
          <h2>🏆 Yarışma Sıralaması</h2>

          ${rows.map(r => `
            <div class="ao-row">
              <strong>${r.ranking}. ${esc(r.nickname)}</strong>
              <p>${r.score} puan</p>
            </div>
          `).join('') || '<p>Henüz sonuç yok.</p>'}

          <div class="ao-actions">
            <button id="aoBack">Yarışmalara Dön</button>
          </div>
        `;

        host.querySelector('#aoBack').onclick = list;

      } catch(err) {

        if (!live() || token !== revision) return;

        host.textContent = err.message;

        const back = document.createElement('button');
        back.textContent = 'Geri Dön';
        back.onclick = list;

        host.append(back);
      }
    }

    await list();
  }

  pageRegistry['arena-online'] = {
    title:'EduArena Online',
    render
  };

  roles.forEach(role => {

    if (menuConfig[role] &&
        !menuConfig[role].some(
          x => x[0] === 'arena-online'
        )) {

      menuConfig[role].push([
        'arena-online',
        '🏆',
        'Online Yarışmalar'
      ]);
    }
  });

  const previous = renderApp;

  renderApp = function(...args) {

    clearTimer();

    const result = previous.apply(this,args);

    const host = content.querySelector('#aoHost');

    if (host && DB.currentUser &&
        roles.includes(DB.currentProfile?.role || state.role)) {

      void mount(host);
    }

    return result;
  };

  window.addEventListener('pagehide',clearTimer);

})();