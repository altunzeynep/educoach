(() => {
  'use strict';

  const esc = v => escapeHtml(String(v ?? ''));

  const modules = {
    arena: 'Yarışma Soruları',
    english: 'İngilizce',
    parent_academy: 'Veli Akademisi',
    career: 'Meslekler',
    university: 'Üniversiteler'
  };

  const isAdmin = () =>
    DB.currentUser &&
    DB.currentProfile?.role === 'admin';

  const style = document.createElement('style');

  style.textContent = `
    .as-wrap {
      max-width:1100px;
      margin:auto;
      display:grid;
      gap:16px;
    }

    .as-card {
      background:white;
      border:1px solid #e5dff2;
      border-radius:16px;
      padding:18px;
      color:#201440;
      min-width:0;
      overflow-wrap:anywhere;
    }

    .as-tabs,.as-actions {
      display:flex;
      flex-wrap:wrap;
      gap:8px;
      margin:12px 0;
    }

    .as-form {
      display:grid;
      gap:12px;
    }

    .as-form label {
      display:grid;
      gap:5px;
    }

    .as-wrap input,
    .as-wrap select,
    .as-wrap textarea,
    .as-wrap button {
      font:inherit;
      border:1px solid #d3bbff;
      border-radius:9px;
      padding:10px;
      max-width:100%;
      box-sizing:border-box;
      min-width:0;
    }

    .as-wrap button {
      background:#7948ee;
      color:white;
      cursor:pointer;
    }

    .as-wrap button:disabled {
      opacity:.5;
    }

    .as-wrap textarea {
      min-height:100px;
      resize:vertical;
    }

    .as-item {
      border-bottom:1px solid #eee9f7;
      padding:14px 0;
    }

    .as-status {
      font-size:13px;
      color:#7054a0;
      white-space:pre-wrap;
    }

    .as-grid {
      display:grid;
      grid-template-columns:
        repeat(auto-fit,minmax(180px,1fr));
      gap:12px;
    }
  `;

  document.head.append(style);

  function render() {
    if (!isAdmin()) {
      return '<p>Bu alan için yönetici yetkisi gerekli.</p>';
    }

    return `
      <section class="as-wrap">
        <header class="as-card">
          <h2>EduCoach Admin Studio</h2>
          <p>Platform içeriklerini ve yarışmaları yönet.</p>

          <div class="as-tabs">
            <button data-as-tab="content">İçerikler</button>
            <button data-as-tab="curriculum">Müfredat</button>
            <button data-as-tab="matches">Yarışmalar</button>
          </div>
        </header>

        <div class="as-card" id="asHost"></div>
      </section>
    `;
  }

  async function mount(host) {

    const uid = DB.currentUser.id;

    const live = () =>
      host.isConnected &&
      state.page === 'admin-studio' &&
      DB.currentUser?.id === uid &&
      isAdmin();

    let revision = 0;

    async function open(tab) {
      if (!live()) return;

      const token = ++revision;
      const active = () => live() && revision === token;

      host.innerHTML = 'Yükleniyor…';

      try {
        if (tab === 'content') {
          await contentPanel(active);
        }

        if (tab === 'curriculum') {
          await curriculumPanel(active);
        }

        if (tab === 'matches') {
          await matchPanel(active);
        }
      } catch (err) {
        if (active()) {
          host.textContent = err.message;
        }
      }
    }

    async function contentPanel(active) {

      const { data: rows, error } =
        await supabaseClient
          .from('educational_content')
          .select('*')
          .order('created_at', { ascending:false })
          .limit(100);

      if (error) throw error;
      if (!active()) return;

      host.innerHTML = `
        <h3>Eğitim İçerikleri</h3>

        <form class="as-form" id="asContentForm">

          <label>
            Modül
            <select name="module">
              ${Object.entries(modules).map(([key,label]) =>
                `<option value="${key}">${label}</option>`
              ).join('')}
            </select>
          </label>

          <label>
            Başlık / Soru
            <input name="title" maxlength="250" required>
          </label>

          <label>
            Kategori
            <input name="category"
                   placeholder="Matematik, Tarih, İngilizce">
          </label>

          <div id="asFields"></div>

          <label>
            <span>
              <input type="checkbox" name="published">
              Yayınla
            </span>
          </label>

          <button type="submit">İçeriği Kaydet</button>
          <button type="button" id="asReset">Yeni İçerik</button>

          <p class="as-status" id="asMessage"></p>
        </form>

        <hr>

        <h3>Mevcut içerikler</h3>

        ${rows.map(r => `
          <div class="as-item">
            <strong>${esc(r.title)}</strong>
            <p>
              ${esc(modules[r.module])} ·
              ${esc(r.category)} ·
              ${r.is_published ? 'Yayında' : 'Taslak'}
            </p>

            <div class="as-actions">
              <button data-edit="${esc(r.id)}">Düzenle</button>
              <button data-publish="${esc(r.id)}">
                ${r.is_published ? 'Yayından Kaldır' : 'Yayınla'}
              </button>
            </div>
          </div>
        `).join('') || '<p>Henüz içerik yok.</p>'}
      `;

      const form = host.querySelector('#asContentForm');
      const fields = host.querySelector('#asFields');
      const message = host.querySelector('#asMessage');

      let editing = null;

      function renderFields(payload = {}) {

        if (form.elements.module.value === 'arena') {
          fields.innerHTML = `
            <div class="as-form">
              ${Array.from({ length:4 }, (_,i) => `
                <label>
                  Seçenek ${i+1}
                  <input name="option${i}"
                         value="${esc(payload.options?.[i])}"
                         required>
                </label>
              `).join('')}

              <label>
                Doğru cevap
                <select name="correct">
                  ${Array.from({ length:4 }, (_,i) => `
                    <option value="${i}"
                      ${payload.correct_option === i
                        ? 'selected' : ''}>
                      Seçenek ${i+1}
                    </option>
                  `).join('')}
                </select>
              </label>
            </div>
          `;
        } else {
          fields.innerHTML = `
            <div class="as-form">
              <label>
                İçerik
                <textarea name="body" required>${
                  esc(payload.body)
                }</textarea>
              </label>

              <label>
                Kaynak bağlantısı
                <input name="url"
                       type="url"
                       value="${esc(payload.url)}">
              </label>
            </div>
          `;
        }
      }

      renderFields();

      form.elements.module.onchange = () => renderFields();

      host.querySelector('#asReset').onclick = () => {
        editing = null;
        form.reset();
        renderFields();
        message.textContent = '';
      };

      form.onsubmit = async e => {

        e.preventDefault();

        if (!active()) return;

        const fd = new FormData(form);
        const module = fd.get('module');

        const payload = module === 'arena'
          ? {
              options: Array.from(
                { length:4 },
                (_,i) => String(fd.get('option'+i)).trim()
              ),
              correct_option: Number(fd.get('correct'))
            }
          : {
              body: String(fd.get('body')).trim(),
              url: String(fd.get('url') || '').trim()
            };

        const record = {
          module,
          title: String(fd.get('title')).trim(),
          category: String(fd.get('category')).trim(),
          payload,
          is_published: fd.has('published')
        };

        if (!record.title ||
            (module === 'arena' &&
             payload.options.some(x => !x))) {
          message.textContent = 'Boş alanları doldur.';
          return;
        }

        const button = form.querySelector('[type="submit"]');
        button.disabled = true;

        try {
          const query = supabaseClient
            .from('educational_content');

          const { error } = editing
            ? await query.update(record).eq('id', editing)
            : await query.insert(record);

          if (error) throw error;

          if (!active()) return;

          showToast('İçerik kaydedildi.');
          await open('content');

        } catch (err) {
          message.textContent = err.message;
        } finally {
          button.disabled = false;
        }
      };

      host.querySelectorAll('[data-edit]').forEach(btn => {
        btn.onclick = () => {
          const row = rows.find(r => r.id === btn.dataset.edit);

          if (!row) return;

          editing = row.id;

          form.elements.module.value = row.module;
          form.elements.title.value = row.title;
          form.elements.category.value = row.category;
          form.elements.published.checked = row.is_published;

          renderFields(row.payload || {});

          form.scrollIntoView({ behavior:'smooth' });
        };
      });

      host.querySelectorAll('[data-publish]').forEach(btn => {
        btn.onclick = async () => {

          if (!active()) return;

          const row = rows.find(
            r => r.id === btn.dataset.publish
          );

          if (!row) return;

          btn.disabled = true;

          const { error } = await supabaseClient
            .from('educational_content')
            .update({ is_published: !row.is_published })
            .eq('id',row.id);

          if (!active()) return;

          if (error) {
            message.textContent = error.message;
            btn.disabled = false;
          } else {
            await open('content');
          }
        };
      });
    }

    async function curriculumPanel(active) {

      const { data: rows, error } = await supabaseClient
        .from('curriculum_topics')
        .select('id,track,subject,title,sort_order')
        .order('sort_order')
        .limit(200);

      if (error) throw error;
      if (!active()) return;

      host.innerHTML = `
        <h3>Müfredat Yönetimi</h3>

        <form class="as-form" id="asTopicForm">

          <label>
            Sınav
            <select name="track">
              <option>LGS</option>
              <option>TYT</option>
              <option>AYT</option>
              <option>YDT</option>
            </select>
          </label>

          <label>
            Ders
            <input name="subject" required>
          </label>

          <label>
            Konu
            <input name="title" required>
          </label>

          <label>
            Sıra
            <input name="sort_order"
                   type="number" min="1"
                   value="1" required>
          </label>

          <button type="submit">Konuyu Kaydet</button>
          <button type="button" id="asTopicReset">
            Yeni Konu
          </button>

          <p class="as-status"></p>
        </form>

        <hr>

        ${rows.map(r => `
          <div class="as-item">
            <strong>${esc(r.title)}</strong>
            <p>${esc(r.track)} · ${esc(r.subject)}</p>
            <button data-topic="${esc(r.id)}">Düzenle</button>
          </div>
        `).join('') || '<p>Konu bulunamadı.</p>'}
      `;

      const form = host.querySelector('#asTopicForm');
      const message = form.querySelector('.as-status');

      let editing = null;

      host.querySelector('#asTopicReset').onclick = () => {
        editing = null;
        form.reset();
        message.textContent = '';
      };

      host.querySelectorAll('[data-topic]').forEach(btn => {
        btn.onclick = () => {
          const row = rows.find(r => r.id === btn.dataset.topic);
          if (!row) return;

          editing = row.id;

          ['track','subject','title','sort_order'].forEach(k => {
            form.elements[k].value = row[k];
          });

          form.scrollIntoView({ behavior:'smooth' });
        };
      });

      form.onsubmit = async e => {
        e.preventDefault();

        if (!active()) return;

        const fd = new FormData(form);

        const record = {
          track: fd.get('track'),
          subject: String(fd.get('subject')).trim(),
          title: String(fd.get('title')).trim(),
          sort_order: Number(fd.get('sort_order'))
        };

        if (!record.subject || !record.title ||
            !Number.isInteger(record.sort_order) ||
            record.sort_order < 1) {
          message.textContent = 'Geçerli konu bilgileri gir.';
          return;
        }

        const button = form.querySelector('[type="submit"]');
        button.disabled = true;

        try {
          const query = supabaseClient
            .from('curriculum_topics');

          const { error } = editing
            ? await query.update(record).eq('id',editing)
            : await query.insert(record);

          if (error) throw error;

          if (!active()) return;

          showToast('Müfredat kaydedildi.');
          await open('curriculum');

        } catch (err) {
          message.textContent = err.message;
        } finally {
          button.disabled = false;
        }
      };
    }

    async function matchPanel(active) {

      const { data: rows, error } = await supabaseClient
        .from('arena_matches')
        .select('id,title,status,category,question_count,ends_at')
        .eq('created_by',uid)
        .eq('mode','global')
        .order('created_at',{ ascending:false })
        .limit(100);

      if (error) throw error;
      if (!active()) return;

      host.innerHTML = `
        <h3>Online Yarışma Yönetimi</h3>

        <form class="as-form" id="asMatchForm">

          <label>
            Yarışma adı
            <input name="title" maxlength="100" required>
          </label>

          <label>
            Kategori
            <input name="category" value="all" required>
          </label>

          <label>
            Soru sayısı
            <select name="count">
              <option>10</option>
              <option>20</option>
              <option>50</option>
            </select>
          </label>

          <button type="submit">Yarışma Oluştur</button>
        </form>

        <p class="as-status" id="asMatchMessage"></p>

        <hr>

        <label>
          Yarışma süresi (dakika)
          <input id="asMinutes"
                 type="number"
                 value="10"
                 min="1" max="60">
        </label>

        ${rows.map(r => {

          const expired =
            r.status === 'active' &&
            new Date(r.ends_at).getTime() <= Date.now();

          return `
            <div class="as-item">
              <strong>${esc(r.title)}</strong>
              <p>
                ${esc(r.category)} ·
                ${r.question_count} soru ·
                ${esc(r.status)}
              </p>

              <div class="as-actions">

                ${r.status === 'waiting' ? `
                  <button data-start="${esc(r.id)}">
                    Başlat
                  </button>
                ` : ''}

                ${expired ? `
                  <button data-finish="${esc(r.id)}">
                    Yarışmayı Kapat
                  </button>
                ` : ''}

                ${r.status === 'finished' || expired ? `
                  <button data-results="${esc(r.id)}">
                    Sonuçlar
                  </button>
                ` : ''}

              </div>
            </div>
          `;
        }).join('') || '<p>Henüz yarışma yok.</p>'}

        <div id="asResults"></div>
      `;

      const form = host.querySelector('#asMatchForm');
      const message = host.querySelector('#asMatchMessage');

      async function rpc(name,args,btn,reload=true) {

        if (!active()) return;

        btn.disabled = true;

        try {
          const { data,error } =
            await supabaseClient.rpc(name,args);

          if (error) throw error;

          if (!active()) return;

          if (reload) {
            showToast('İşlem başarılı.');
            await open('matches');
          }

          return data;

        } catch(err) {
          message.textContent = err.message;
        } finally {
          btn.disabled = false;
        }
      }

      form.onsubmit = async e => {
        e.preventDefault();

        const fd = new FormData(form);

        await rpc(
          'arena_create_match',
          {
            p_title: String(fd.get('title')).trim(),
            p_category: String(fd.get('category')).trim(),
            p_count: Number(fd.get('count'))
          },
          form.querySelector('button')
        );
      };

      host.querySelectorAll('[data-start]').forEach(btn => {
        btn.onclick = () => {

          const minutes = Number(
            host.querySelector('#asMinutes').value
          );

          if (!Number.isInteger(minutes) ||
              minutes < 1 || minutes > 60) {
            message.textContent = '1–60 dakika gir.';
            return;
          }

          return rpc(
            'arena_start_match',
            {
              p_match:btn.dataset.start,
              p_minutes:minutes
            },
            btn
          );
        };
      });

      host.querySelectorAll('[data-finish]').forEach(btn => {
        btn.onclick = () => rpc(
          'arena_finish_match',
          { p_match:btn.dataset.finish },
          btn
        );
      });

      host.querySelectorAll('[data-results]').forEach(btn => {
        btn.onclick = async () => {

          const data = await rpc(
            'arena_leaderboard',
            { p_match:btn.dataset.results },
            btn,
            false
          );

          if (!active() || !data) return;

          host.querySelector('#asResults').innerHTML = `
            <h3>Yarışma Sonuçları</h3>

            ${data.map(r => `
              <div class="as-item">
                ${r.ranking}. ${esc(r.nickname)}
                — ${r.score} puan
              </div>
            `).join('') || '<p>Katılımcı yok.</p>'}
          `;
        };
      });
    }

    content.querySelectorAll('[data-as-tab]').forEach(btn => {
      btn.onclick = () => open(btn.dataset.asTab);
    });

    await open('content');
  }

  pageRegistry['admin-studio'] = {
    title:'Admin Studio',
    render
  };

  if (menuConfig.admin &&
      !menuConfig.admin.some(x => x[0] === 'admin-studio')) {

    menuConfig.admin.push([
      'admin-studio',
      '⚙',
      'Admin Studio'
    ]);
  }

  const previous = renderApp;

  renderApp = function(...args) {

    const result = previous.apply(this,args);
    const host = content.querySelector('#asHost');

    if (host && isAdmin()) {
      void mount(host);
    }

    return result;
  };

})();