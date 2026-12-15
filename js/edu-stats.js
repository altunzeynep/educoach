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

  
  const palette = [
    '#6A3FA0','#1E5E4B','#3366CC',
    '#D6A245','#7A5235','#A66E91',
    '#709A88','#8277A7'
  ];

  function subjectName(value) {
    const text = String(value || 'Genel').trim();
    const key = text.toLocaleLowerCase('tr-TR');

    const names = {
      'mat':'Matematik',
      'matematik':'Matematik',
      'ing':'İngilizce',
      'ingilizce':'İngilizce',
      'fizik':'Fizik',
      'kimya':'Kimya',
      'biyoloji':'Biyoloji',
      'türkçe':'Türkçe',
      'tarih':'Tarih',
      'coğrafya':'Coğrafya'
    };

    return Object.prototype.hasOwnProperty.call(names,key)
      ? names[key]
      : text.charAt(0).toLocaleUpperCase('tr-TR')+
        text.slice(1);
  }

  function weekColumns(days) {
    const max = Math.max(1,...days.map(d=>d.n));

    return '<div class="es-week-columns">'+
      days.map((d,i)=>`
        <div class="es-column">
          <span class="es-column-value">${d.n} dk</span>
          <div class="es-column-track">
            <div class="es-column-fill"
              style="height:${d.n/max*100}%;
                     background:${palette[i]}">
            </div>
          </div>
          <strong>${esc(d.label)}</strong>
        </div>
      `).join('')+'</div>';
  }

  function subjectDonut(rows) {
    const groups = new Map();

    rows.forEach(r=>{
      const subject = subjectName(r.subject);
      groups.set(subject,
        (groups.get(subject)||0)+
        Math.max(0,Number(r.minutes)||0));
    });

    const items = [...groups]
      .filter(([,n])=>n>0)
      .sort((a,b)=>b[1]-a[1]);

    if (!items.length) {
      return '<p>Bu hafta henüz çalışma kaydı yok.</p>';
    }

    const sum = items.reduce((a,b)=>a+b[1],0);
    let offset = 0;

    const segments = items.map((item,i)=>{
      const start = offset;
      offset += item[1]/sum*100;

      return palette[i%palette.length]+
        ' '+start+'% '+offset+'%';
    });

    return `
      <div class="es-donut-layout">
        <div class="es-donut"
          role="img"
          aria-label="Haftalık ders dağılımı"
          style="background:conic-gradient(${segments.join(',')})">
          <div class="es-donut-center">
            <strong>${duration(sum)}</strong>
            <small>Bu hafta</small>
          </div>
        </div>

        <div class="es-donut-legend">
          ${items.map(([name,n],i)=>`
            <div>
              <i style="background:${palette[i%palette.length]}"></i>
              <span>${esc(name)}</span>
              <strong>%${Math.round(n/sum*100)}</strong>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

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

  style.textContent += "\n.es-wrap {\n    max-width:1250px;\n    gap:22px;\n}\n\n.es-panel {\n    border:1px solid #E6D9C7;\n    border-radius:8px;\n    padding:26px;\n    background:#FFFCF8;\n    color:#0F2A4D;\n    box-shadow:none;\n}\n\n.es-wrap > header {\n    background:#E8EDE7;\n    border-left:5px solid #1E5E4B;\n    padding:32px;\n}\n\n.es-kicker {\n    color:#1E5E4B;\n    letter-spacing:2px;\n    font-size:10px;\n    font-weight:750;\n}\n\n.es-wrap > header h2 {\n    font-size:clamp(28px,4vw,43px);\n    letter-spacing:-1.5px;\n    margin:15px 0;\n}\n\n.es-stat {\n    padding:20px;\n    border-radius:5px;\n    background:#EDE6F7;\n    color:#6A3FA0;\n}\n\n.es-stat:nth-child(2) {\n    background:#E2EBE5;\n    color:#1E5E4B;\n}\n\n.es-stat:nth-child(3) {\n    background:#E3EBF4;\n    color:#0F2A4D;\n}\n\n.es-stat:nth-child(4) {\n    background:#F2E9DE;\n    color:#7A5235;\n}\n\n.es-stat strong {\n    font-size:clamp(21px,3vw,30px);\n    letter-spacing:-1px;\n}\n\n.es-wrap h3 {\n    margin:32px 0 18px;\n    font-size:21px;\n}\n\n.es-wrap button {\n    background:#0F2A4D;\n    border-color:#0F2A4D;\n}\n\n.es-week-columns {\n    display:grid;\n    grid-template-columns:repeat(7,minmax(0,1fr));\n    gap:12px;\n    padding:20px 0;\n    border-bottom:1px solid #E6D9C7;\n}\n\n.es-column {\n    min-width:0;\n    display:flex;\n    flex-direction:column;\n    align-items:center;\n    gap:12px;\n}\n\n.es-column-value {\n    font-size:11px;\n    font-variant-numeric:tabular-nums;\n}\n\n.es-column-track {\n    height:180px;\n    width:min(48px,85%);\n    display:flex;\n    align-items:flex-end;\n    background:#F0ECE6;\n    border-radius:4px 4px 0 0;\n    overflow:hidden;\n}\n\n.es-column-fill {\n    width:100%;\n    border-radius:4px 4px 0 0;\n    transform-origin:bottom;\n    animation:esGrow .9s ease both;\n}\n\n.es-column > strong {\n    font-size:12px;\n}\n\n.es-donut-layout {\n    display:flex;\n    align-items:center;\n    flex-wrap:wrap;\n    gap:35px;\n    padding:24px 0;\n}\n\n.es-donut {\n    position:relative;\n    width:210px;\n    height:210px;\n    flex-shrink:0;\n    border-radius:50%;\n    display:grid;\n    place-items:center;\n    animation:esFade .7s ease both;\n}\n\n.es-donut-center {\n    border-radius:50%;\n    width:73%;\n    height:73%;\n    display:flex;\n    flex-direction:column;\n    justify-content:center;\n    align-items:center;\n    background:#FFFCF8;\n}\n\n.es-donut-center strong {\n    font-size:23px;\n}\n\n.es-donut-center small {\n    color:#71758B;\n    margin-top:5px;\n}\n\n.es-donut-legend {\n    flex:1;\n    min-width:150px;\n    display:grid;\n    gap:15px;\n}\n\n.es-donut-legend > div {\n    display:flex;\n    align-items:center;\n    gap:12px;\n}\n\n.es-donut-legend i {\n    width:12px;\n    height:12px;\n    flex-shrink:0;\n}\n\n.es-donut-legend strong {\n    margin-left:auto;\n}\n\n.es-bar span {\n    background:#1E5E4B;\n}\n\n.es-entry {\n    padding:14px 0;\n    border-bottom:1px solid #E6D9C7;\n}\n\n@keyframes esGrow {\n    from {transform:scaleY(0)}\n    to {transform:scaleY(1)}\n}\n\n@keyframes esFade {\n    from {opacity:0;transform:scale(.94)}\n    to {opacity:1;transform:scale(1)}\n}\n\n@media(max-width:600px) {\n    .es-panel {padding:16px}\n    .es-week-columns {gap:5px}\n    .es-column-track {height:130px}\n    .es-column-value {font-size:9px}\n    .es-donut-layout {justify-content:center}\n}\n\n@media(prefers-reduced-motion:reduce) {\n    .es-column-fill,.es-donut {\n        animation:none!important;\n    }\n}\n";
document.head.append(style);

  function render() {
    if (!allowed()) {
      return '<p>Bu alan için yetkiniz yok.</p>';
    }

    return `
      <section class="es-wrap">
        <header class="es-panel">
          <small class="es-kicker">EDUSTATS / AKADEMİK GELİŞİM</small>
     <h2>Her dakika bir adım.</h2>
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
            const subject = subjectName(r.subject);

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

            <h3>Haftalık çalışma grafiğin</h3>
     ${weekColumns(days)}

     <h3>Bu hafta · Derslere göre dağılım</h3>
     ${subjectDonut(week)}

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
                    ${esc(subjectName(r.subject))} ·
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
