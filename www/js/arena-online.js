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
          <h2>🏆 EduArena Online</h2>
          <p>Bilgini gerçek yarışmalarda test et.</p>
          <p>Her doğru cevap 10 puan!</p>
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
          <h3>Online Yarışmalar</h3>

          <div class="ao-actions">
            <button id="aoRefresh">Yenile</button>
          </div>

          <label>
            Takma adın
            <input id="aoNickname"
                   maxlength="30"
                   placeholder="Takma ad">
          </label>

          <p class="ao-status" role="status"></p>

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
            <h3>${esc(match.title)}</h3>

            <p class="ao-timer" id="aoClock"></p>

            <p>Soru ${index+1} / ${questions.length}</p>

            <h3>${esc(q.question_text)}</h3>

            <div class="ao-options">
              ${q.options.map((option,i) => `
                <button data-option="${i}">
                  ${String.fromCharCode(65+i)}.
                  ${esc(option)}
                </button>
              `).join('')}
            </div>

            <p class="ao-status" role="status"></p>

            <button id="aoBack">Yarışmalara Dön</button>
          `;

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