(() => {
  'use strict';

  let recorder = null;
  let stream = null;
  let timer = null;
  let audio = null;

  const esc = value =>
    escapeHtml(String(value ?? ''));

  const roles = [
    'student', 'teacher', 'qa_student', 'qa_coach'
  ];

  const css = document.createElement('style');

  css.textContent = `
    .ev-wrap {
      max-width:1000px;
      margin:auto;
      display:grid;
      gap:16px;
    }

    .ev-card {
      background:#fff;
      border:1px solid #e5dff2;
      padding:18px;
      border-radius:16px;
      color:#201440;
      min-width:0;
      overflow-wrap:anywhere;
    }

    .ev-card h3 {
      margin:0 0 12px;
    }

    .ev-actions {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin:12px 0;
    }

    .ev-wrap button,
    .ev-wrap select {
      padding:10px 14px;
      border:1px solid #d3bbff;
      border-radius:9px;
      font:inherit;
      max-width:100%;
    }

    .ev-wrap button {
      background:#7948ee;
      color:white;
      cursor:pointer;
    }

    .ev-wrap button:disabled {
      opacity:.5;
    }

    .ev-note {
      white-space:pre-wrap;
      line-height:1.7;
      background:#f4f1fc;
      padding:14px;
      border-radius:10px;
    }

    .ev-status {
      color:#7054a0;
      font-size:13px;
      margin-top:10px;
    }

    .ev-wrap audio {
      width:100%;
      margin-top:10px;
    }
  `;

  document.head.append(css);

  function stopVoice() {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audio = null;
    }
  }

  function releaseMic() {
    clearTimeout(timer);

    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
  }

  function render() {
    return `
      <section class="ev-wrap">
        <header class="ev-card">
          <h2>EduVoice</h2>
          <p>Notlarını oku, dinle ve sesli tekrar yap.</p>

          <label>
            Okuma hızı
            <select id="evSpeed">
              <option value="0.75">0.75×</option>
              <option value="1" selected>1×</option>
              <option value="1.25">1.25×</option>
              <option value="1.5">1.5×</option>
              <option value="2">2×</option>
            </select>
          </label>
        </header>

        <div id="evHost" class="ev-card">
          Defterlerin yükleniyor…
        </div>
      </section>
    `;
  }

  async function load(host) {
    const uid = DB.currentUser.id;

    const live = () =>
      host.isConnected &&
      state.page === 'edu-voice' &&
      DB.currentUser?.id === uid;

    try {
      const { data: notebooks, error } =
        await supabaseClient
          .from('notebooks')
          .select('id,title')
          .order('created_at', { ascending:false });

      if (error) throw error;
      if (!live()) return;

      if (!notebooks.length) {
        host.innerHTML = `
          <h3>Henüz defterin yok</h3>
          <p>Önce Defterlerim bölümünden bir not ekle.</p>
        `;
        return;
      }

      host.innerHTML = `
        <h3>Defter seç</h3>

        <select id="evNotebook">
          ${notebooks.map(n => `
            <option value="${esc(n.id)}">
              ${esc(n.title)}
            </option>
          `).join('')}
        </select>

        <div id="evNotes" style="margin-top:16px"></div>
      `;

      const select = host.querySelector('#evNotebook');
      const notes = host.querySelector('#evNotes');

      let request = 0;

      async function refresh() {
        const token = ++request;

        stopVoice();
        notes.textContent = 'Notlar yükleniyor…';

        const { data: pages, error } =
          await supabaseClient
            .from('notebook_pages')
            .select(
              'id,title,content_text,author_id,audio_path'
            )
            .eq('notebook_id', select.value)
            .order('created_at', { ascending:false });

        if (!live() || token !== request) return;

        if (error) {
          notes.textContent = error.message;
          return;
        }

        notes.innerHTML = pages.map(p => `
          <article class="ev-card"
                   style="margin-bottom:12px">

            <h3>${esc(p.title)}</h3>

            <div class="ev-note">
              ${esc(p.content_text || 'Yazılı içerik yok.')}
            </div>

            <div class="ev-actions">

              ${p.content_text ? `
                <button data-listen="${esc(p.id)}">
                  🔊 Notu Dinle
                </button>
              ` : ''}

              <button data-stop>
                Durdur
              </button>

              ${p.author_id === uid && !p.audio_path ? `
                <button data-record="${esc(p.id)}">
                  🎙 Ses Kaydet
                </button>

                <button data-finish="${esc(p.id)}"
                        disabled>
                  Kaydı Bitir
                </button>
              ` : ''}

              ${p.audio_path ? `
                <button data-audio="${esc(p.id)}">
                  ▶ Ses Kaydını Dinle
                </button>
              ` : ''}

            </div>

            <div class="ev-status" role="status"></div>
            <div class="ev-player"></div>
          </article>
        `).join('') || '<p>Bu defterde not bulunmuyor.</p>';

        const findPage = id =>
          pages.find(p => p.id === id);

        notes.querySelectorAll('[data-listen]')
          .forEach(btn => {

            btn.onclick = () => {
              if (!('speechSynthesis' in window)) {
                showToast('Cihaz seslendirmeyi desteklemiyor.');
                return;
              }

              stopVoice();

              const p = findPage(btn.dataset.listen);

              const voice = new SpeechSynthesisUtterance(
                p.content_text
              );

              voice.lang = 'tr-TR';

              voice.rate = Number(
                document.getElementById('evSpeed').value
              );

              const turkish = speechSynthesis.getVoices()
                .find(v =>
                  v.lang.toLowerCase().startsWith('tr')
                  && v.localService
                );

              if (!turkish) {
                showToast('Yerel Türkçe ses bulunamadı.');
                return;
              }

              voice.voice = turkish;

              voice.onerror = () =>
                showToast('Seslendirme başlatılamadı.');

              speechSynthesis.speak(voice);
            };
          });

        notes.querySelectorAll('[data-stop]')
          .forEach(btn => btn.onclick = stopVoice);

        notes.querySelectorAll('[data-audio]')
          .forEach(btn => {

            btn.onclick = async () => {
              const p = findPage(btn.dataset.audio);
              const card = btn.closest('article');
              const status = card.querySelector('.ev-status');

              stopVoice();

              const { data, error } =
                await supabaseClient.storage
                  .from('educoach-audio')
                  .createSignedUrl(p.audio_path, 3600);

              if (!live() || token !== request) return;

              if (error) {
                status.textContent = error.message;
                return;
              }

              stopVoice();

              audio = document.createElement('audio');
              audio.controls = true;
              audio.src = data.signedUrl;

              audio.playbackRate = Number(
                document.getElementById('evSpeed').value
              );

              card.querySelector('.ev-player')
                .replaceChildren(audio);

              status.textContent = 'Ses kaydı hazır.';
            };
          });

        notes.querySelectorAll('[data-record]')
          .forEach(btn => {

            btn.onclick = async () => {
              if (recorder || stream) return;

              const p = findPage(btn.dataset.record);
              const card = btn.closest('article');
              const status = card.querySelector('.ev-status');

              const finish =
                card.querySelector('[data-finish]');

              let chunks = [];
              let size = 0;

              btn.disabled = true;
              select.disabled = true;

              try {
                if (
                  !navigator.mediaDevices?.getUserMedia ||
                  !window.MediaRecorder
                ) {
                  throw new Error(
                    'Bu cihaz mikrofon kaydını desteklemiyor.'
                  );
                }

                const mic = await navigator.mediaDevices
                  .getUserMedia({ audio:true });

                if (!live() || token !== request) {
                  mic.getTracks().forEach(t => t.stop());
                  return;
                }

                stream = mic;

                const types = [
                  'audio/webm',
                  'audio/ogg',
                  'audio/mp4'
                ];

                const mimeType = types.find(t =>
                  MediaRecorder.isTypeSupported(t)
                );

                if (!mimeType) {
                  throw new Error('Desteklenen ses biçimi yok.');
                }

                recorder = new MediaRecorder(
                  stream, { mimeType }
                );

                recorder.ondataavailable = e => {
                  if (e.data.size) {
                    chunks.push(e.data);
                    size += e.data.size;
                  }

                  if (
                    size >= 19000000 &&
                    recorder?.state === 'recording'
                  ) {
                    recorder.stop();
                  }
                };

                recorder.onstop = async () => {
                  releaseMic();
                  recorder = null;
                  finish.disabled = true;

                  if (!live()) return;

                  status.textContent = 'Ses yükleniyor…';

                  try {
                    const blob = new Blob(
                      chunks, { type:mimeType }
                    );

                    if (!blob.size ||
                        blob.size > 20971520) {
                      throw new Error(
                        'Ses boş veya 20 MB sınırını aşıyor.'
                      );
                    }

                    const ext = mimeType.split('/')[1];

                    const path =
                      `${uid}/${p.id}/${crypto.randomUUID()}.${ext}`;

                    const { error: uploadError } =
                      await supabaseClient.storage
                        .from('educoach-audio')
                        .upload(path, blob, {
                          contentType:mimeType,
                          upsert:false
                        });

                    if (uploadError) throw uploadError;

                    if (!live()) return;

                    const { data: updated, error: saveError } =
                      await supabaseClient
                        .from('notebook_pages')
                        .update({ audio_path:path })
                        .eq('id', p.id)
                        .eq('author_id', uid)
                        .is('audio_path', null)
                        .select('id');

                    if (saveError) throw saveError;

                    if (!updated?.length) {
                      throw new Error('Not güncellenemedi.');
                    }

                    showToast('Ses kaydı kaydedildi.');

                    await refresh();

                  } catch (err) {
                    status.textContent = err.message;
                  } finally {
                    btn.disabled = false;
                    select.disabled = false;
                  }
                };

                recorder.onerror = () => {
                  releaseMic();
                  recorder = null;
                  select.disabled = false;
                  btn.disabled = false;
                  finish.disabled = true;
                  status.textContent = 'Ses kaydı başarısız.';
                };

                finish.onclick = () => {
                  if (recorder?.state === 'recording') {
                    recorder.stop();
                  }
                };

                recorder.start(1000);

                finish.disabled = false;

                status.textContent =
                  '🔴 Kayıt yapılıyor… En fazla 5 dakika.';

                timer = setTimeout(() => {
                  if (recorder?.state === 'recording') {
                    recorder.stop();
                  }
                }, 300000);

              } catch (err) {
                releaseMic();
                recorder = null;
                btn.disabled = false;
                select.disabled = false;
                status.textContent = err.message;
              }
            };
          });
      }

      select.onchange = refresh;

      await refresh();

    } catch (err) {
      if (live()) host.textContent = err.message;
    }
  }

  pageRegistry['edu-voice'] = {
    title:'EduVoice',
    render
  };

  if (
    menuConfig.teacher &&
    !menuConfig.teacher.some(x => x[0] === 'notebooks')
  ) {
    menuConfig.teacher.push([
      'notebooks', '📓', 'Defterlerim'
    ]);
  }

  roles.forEach(role => {
    menuConfig[role]?.push([
      'edu-voice', '🎧', 'Sesli Ders Notları'
    ]);
  });

  const previous = renderApp;

  renderApp = function(...args) {

    stopVoice();

    if (recorder?.state === 'recording') {
      recorder.onstop = null;
      recorder.stop();
      recorder = null;
    }

    releaseMic();

    const result = previous.apply(this,args);

    const host = content.querySelector('#evHost');

    if (host && DB.currentUser) {
      void load(host);
    }

    return result;
  };

  window.addEventListener('pagehide', () => {
    stopVoice();

    if (recorder?.state === 'recording') {
      recorder.onstop = null;
      recorder.stop();
      recorder = null;
    }

    releaseMic();
  });

})();