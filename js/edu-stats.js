(() => {
  'use strict';

  const roles = ['student', 'parent', 'teacher'];
  const allowed = () => DB.currentUser &&
    roles.includes(DB.currentProfile?.role || state.role);

  const esc = v => escapeHtml(String(v ?? ''));

  const date = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

  const dayOf = r => r.study_date || date(new Date(r.created_at));
  const duration = n => `${Math.floor(n/60)} sa ${n%60} dk`;
  const total = rows => rows.reduce(
    (n,r) => n + Math.max(0, Number(r.minutes)||0), 0
  );

  const style = document.createElement('style');

  style.textContent = `
    .es-wrap {
      display:grid;
      gap:16px;
      max-width:1100px;
      margin:auto;
    }
    .es-panel {
      background:#fff;
      color:#201440;
      border:1px solid #e5dff2;
      border-radius:16px;
      padding:18px;
      min-width:0;
    }
    .es-wrap h2,.es-wrap h3 {
      margin:0 0 12px;
    }
    .es-wrap p {
      margin:6px 0;
    }
    .es-grid {
      display:grid;
      grid-template-columns:repeat(auto-fit,minmax(130px,1fr));
      gap:12px;
    }
    .es-stat {
      background:#f4f1fc;
      padding:14px;
      border-radius:12px;
    }
    .es-stat strong {
      display:block;
      font-size:22px;
      margin-top:7px;
    }
    .es-form {
      display:flex;
      flex-wrap:wrap;
      gap:10px;
      align-items:end;
    }
    .es-form label {
      display:grid;
      gap:5px;
      flex:1 1 140px;
      min-width:0;
    }
    .es-wrap input,
    .es-wrap select,
    .es-wrap button {
      font:inherit;
      padding:10px;
      border:1px solid #c9bce5;
      border-radius:9px;
      max-width:100%;
      min-width:0;
    }
    .es-wrap button {
      background:#7948ee;
      color:white;
      cursor:pointer;
    }
    .es-wrap button:disabled {
      opacity:.5;
    }
    .es-bar {
      height:10px;
      background:#eee9f7;
      border-radius:10px;
      overflow:hidden;
    }
    .es-bar span {
      display:block;
      height:100%;
      background:#7948ee;
    }
    .es-row {
      display:grid;
      grid-template-columns:minmax(75px,1fr) 2fr auto;
      align-items:center;
      gap:8px;
      margin:10px 0;
    }
    .es-list {
      display:grid;
      gap:8px;
    }
    .es-entry {
      border-bottom:1px solid #eee9f7;
      padding:8px 0;
      overflow-wrap:anywhere;
    }
  `;

  document.head.append(style);

  function render() {
    if (!allowed()) {
      return '<p>Bu alan için yetkiniz yok.</p>';
    }

    return `
      <section class="es-wrap">
        <header class="es-panel">
          <h2>EduStats · Çalışma İstatistikleri</h2>
          <p>Kronometre, Pomodoro ve manuel çalışma kayıtların tek yerde.</p>
        </header>
        <div class="es-panel" id="esHost" aria-live="polite">
          Yükleniyor…
        </div>
      </section>
    `;
  }

  async function all(query) {
    const rows = [];

    for (let offset = 0; ; offset += 500) {
      const { data, error } =
        await query().range(offset, offset + 499);

      if (error) throw error;

      rows.push(...data);

      if (data.length < 500) return rows;
    }
  }

  async function load(host) {
    const uid = DB.currentUser.id;
    const role = DB.currentProfile?.role || state.role;

    const live = () =>
      host.isConnected &&
      state.page === 'edu-stats' &&
      DB.currentUser?.id === uid;

    let students = [];

    try {
      if (role === 'student') {
        students = [
          { id: uid, name: 'Kendi kayıtlarım' }
        ];
      }

      if (role === 'parent') {
        const links = await all(() =>
          supabaseClient
            .from('parent_student_links')
            .select('student_id,student_name')
            .eq('parent_id', uid)
            .eq('status', 'approved')
            .order('id')
        );

        students = links.map(x => ({
          id: x.student_id,
          name: x.student_name || 'Öğrenci'
        }));
      }

      if (role === 'teacher') {
        const links = await all(() =>
          supabaseClient
            .from('student_teachers')
            .select('student_id')
            .eq('teacher_id', uid)
            .order('student_id')
        );

        students = [
          ...new Set(links.map(x => x.student_id))
        ].map((id, i) => ({
          id,
          name: `Öğrenci ${i+1} (${id.slice(0,8)})`
        }));
      }

      students = [
        ...new Map(students.map(s => [s.id,s])).values()
      ];

      if (!live()) return;

      if (!students.length) {
        host.textContent =
          'Henüz onaylı öğrenci bağlantısı bulunmuyor.';
        return;
      }

      host.innerHTML = `
        ${role !== 'student' ? `
          <label>
            Öğrenci
            <select id="esStudent">
              ${students.map(s => `
                <option value="${esc(s.id)}">
                  ${esc(s.name)}
                </option>
              `).join('')}
            </select>
          </label>
        ` : ''}
        <div id="esReport">Yükleniyor…</div>
      `;

      const report = host.querySelector('#esReport');
      const select = host.querySelector('#esStudent');

      let serial = 0;

      async function refresh() {
        const token = ++serial;
        const sid = select?.value || uid;

        report.textContent = 'Yükleniyor…';

        try {
          const rows = await all(() =>
            supabaseClient
              .from('study_sessions')
              .select('id,minutes,subject,source,study_date,created_at')
              .eq('student_id', sid)
              .order('id')
          );

          if (!live() || token !== serial) return;

          const now = new Date();
          const today = date(now);
          const monday = new Date(now);

          monday.setDate(
            now.getDate() - (now.getDay()+6)%7
          );

          const valid = rows.filter(
            r => dayOf(r) <= today
          );

          const week = valid.filter(
            r => dayOf(r) >= date(monday)
          );

          const month = valid.filter(
            r => dayOf(r).slice(0,7) === today.slice(0,7)
          );

          const year = valid.filter(
            r => dayOf(r).slice(0,4) === today.slice(0,4)
          );

          const days = Array.from({length:7}, (_,i) => {
            const d = new Date(monday);
            d.setDate(d.getDate()+i);

            return {
              label: d.toLocaleDateString('tr-TR', {
                weekday:'short'
              }),
              n: total(
                week.filter(r => dayOf(r) === date(d))
              )
            };
          });

          const subjects = new Map();

          month.forEach(r => {
            const subject = r.subject || 'Genel';

            subjects.set(
              subject,
              (subjects.get(subject)||0) +
              Number(r.minutes||0)
            );
          });

          const bars = items => {
            const max = Math.max(1,...items.map(x=>x.n));

            return items.map(x => `
              <div class="es-row">
                <span>${esc(x.label)}</span>
                <div class="es-bar">
                  <span style="width:${Math.max(0,x.n/max*100)}%">
                  </span>
                </div>
                <small>${duration(x.n)}</small>
              </div>
            `).join('');
          };

          report.innerHTML = `
            <div class="es-grid" style="margin:14px 0">
              ${[
                ['Bugün', total(valid.filter(
                  r => dayOf(r) === today
                ))],
                ['Bu hafta', total(week)],
                ['Bu ay', total(month)],
                ['Bu yıl', total(year)]
              ].map(([label,n]) => `
                <div class="es-stat">
                  ${label}
                  <strong>${duration(n)}</strong>
                </div>
              `).join('')}
            </div>

            ${role === 'student' ? `
              <h3>Manuel çalışma ekle</h3>

              <form class="es-form" id="esForm">
                <label>
                  Ders
                  <input name="subject"
                         maxlength="100"
                         required
                         placeholder="Matematik">
                </label>

                <label>
                  Dakika
                  <input name="minutes"
                         type="number"
                         min="1"
                         max="1440"
                         required>
                </label>

                <label>
                  Tarih
                  <input name="study_date"
                         type="date"
                         max="${today}"
                         value="${today}"
                         required>
                </label>

                <button type="submit">Kaydet</button>
              </form>

              <p id="esMessage" role="status"></p>
            ` : ''}

            <h3>Bu hafta</h3>
            ${bars(days)}

            <h3>Bu ay · Derslere göre</h3>
            ${bars([...subjects].map(([label,n])=>({
              label,n
            }))) || '<p>Henüz çalışma kaydı yok.</p>'}

            <h3>Son kayıtlar</h3>

            <div class="es-list">
              ${[...rows]
                .sort((a,b) =>
                  dayOf(b).localeCompare(dayOf(a)) ||
                  String(b.created_at).localeCompare(
                    String(a.created_at)
                  )
                )
                .slice(0,10)
                .map(r => `
                  <div class="es-entry">
                    ${esc(dayOf(r))} ·
                    ${esc(r.subject || 'Genel')} ·
                    ${duration(Number(r.minutes)||0)} ·
                    ${r.source === 'manual'
                      ? 'Manuel'
                      : 'Çalışma sayacı'}
                  </div>
                `).join('') || '<p>Kayıt yok.</p>'}
            </div>
          `;

          const form = report.querySelector('#esForm');

          if (form) {
            form.addEventListener('submit', async e => {
              e.preventDefault();

              if (!live() || state.role !== 'student') {
                return;
              }

              const fd = new FormData(form);
              const subject = String(fd.get('subject')).trim();
              const minutes = Number(fd.get('minutes'));
              const study_date = String(fd.get('study_date'));

              const message =
                report.querySelector('#esMessage');

              const button = form.querySelector('button');

              if (
                !subject ||
                !Number.isInteger(minutes) ||
                minutes < 1 ||
                minutes > 1440 ||
                !study_date ||
                study_date > date()
              ) {
                message.textContent =
                  'Geçerli ders, süre ve tarih gir.';
                return;
              }

              button.disabled = true;

              try {
                const { error } = await supabaseClient
                  .from('study_sessions')
                  .insert({
                    student_id: uid,
                    subject,
                    minutes,
                    study_date,
                    source: 'manual'
                  });

                if (error) throw error;
                if (!live()) return;

                showToast('Çalışma kaydedildi.');

                await refresh();

              } catch (err) {
                if (live()) {
                  message.textContent =
                    'Kayıt yapılamadı: ' +
                    (err.message || 'Bağlantıyı kontrol et.');
                }
              } finally {
                button.disabled = false;
              }
            });
          }

        } catch (err) {
          if (live() && token === serial) {
            report.textContent =
              'Veriler yüklenemedi: ' +
              (err.message || 'Bağlantıyı kontrol et.');
          }
        }
      }

      select?.addEventListener('change', refresh);

      await refresh();

    } catch (err) {
      if (live()) {
        host.textContent =
          'Veriler yüklenemedi: ' +
          (err.message || 'Bağlantıyı kontrol et.');
      }
    }
  }

  pageRegistry['edu-stats'] = {
    title: 'EduStats',
    render
  };

  roles.forEach(role => {
    menuConfig[role]?.push([
      'edu-stats',
      '▥',
      'Çalışma İstatistikleri'
    ]);
  });

  const previous = renderApp;

  renderApp = function(...args) {
    const result = previous.apply(this,args);
    const host = content.querySelector('#esHost');

    if (host && allowed()) {
      void load(host);
    }

    return result;
  };
})();
