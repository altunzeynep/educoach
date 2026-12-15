(() => {
    const colors = [
        '#6A3FA0','#3366CC','#1E5E4B',
        '#D6A245','#B96D91','#709A88'
    ];

    let filter = 'all';
    let owner = null;

    const esc = value => escapeHtml(String(value ?? ''));

    function number(value) {
        return Number(value || 0);
    }

    function fmt(value) {
        return number(value).toLocaleString('tr-TR',{
            maximumFractionDigits:2
        });
    }

    function date(value) {
        const d = new Date(value);
        return Number.isNaN(d.getTime())
            ? 'Tarih yok'
            : d.toLocaleDateString('tr-TR');
    }

    function typeOf(exam) {
        return exam.exam_type || 'legacy';
    }

    function typeLabel(type) {
        return type === 'legacy' ? 'Eski kayıtlar' : type;
    }

    function details(exam) {
        return Array.isArray(exam.subject_results)
            ? exam.subject_results.filter(r=>
                r && typeof r.subject === 'string' &&
                Number.isFinite(Number(r.net)) &&
                Number(r.questions)>0
            )
            : [];
    }

    function chart(exams) {
        const rows = exams.slice(0,10).reverse();

        if(!rows.length) {
            return '<p>Henüz sonuç kaydedilmedi.</p>';
        }

        const values = rows.map(e=>number(e.total));
        const min = Math.min(0,...values);
        const max = Math.max(1,...values);
        const span = max-min;

        const x = i => rows.length===1
            ? 300
            : 45+i*530/(rows.length-1);

        const y = v => 140-(v-min)/span*110;

        const points = values.map(
            (v,i)=>x(i)+','+y(v)
        ).join(' ');

        return `
          <svg viewBox="0 0 620 185"
              class="ea-chart"
              role="img"
              aria-label="Deneme netlerinin zaman içindeki değişimi">

            ${[0,1,2,3].map(i=>`
                <line x1="40" x2="585"
                    y1="${30+i*110/3}"
                    y2="${30+i*110/3}"
                    stroke="#E6E3ED"
                    stroke-dasharray="4 5"/>
            `).join('')}

            <polyline points="${points}"
                fill="none" stroke="#6A3FA0"
                stroke-width="3"
                stroke-linecap="round"
                stroke-linejoin="round"/>

            ${values.map((v,i)=>`
                <circle cx="${x(i)}" cy="${y(v)}" r="5"
                    fill="#6A3FA0" stroke="white"
                    stroke-width="2"/>
                <text x="${x(i)}" y="${y(v)-12}"
                    text-anchor="middle"
                    font-size="11" fill="#302747">
                    ${fmt(v)}
                </text>
            `).join('')}

          </svg>`;
    }

    function breakdown(exam) {
        const rows = details(exam);

        if(!rows.length) {
            return '<p>Bu eski kayıtta ders bazlı ayrıntı bulunmuyor.</p>';
        }

        return rows.map((r,i)=>{
            const percent = Math.max(0,Math.min(
                100,100*number(r.net)/number(r.questions)
            ));

            return `
              <div class="ea-subject">
                <div class="ea-subject-head">
                    <strong>${esc(r.subject)}</strong>
                    <strong>${fmt(r.net)} net</strong>
                </div>

                <div class="ea-track">
                    <i style="width:${percent}%;
                        background:${colors[i%colors.length]}">
                    </i>
                </div>

                <small>
                    ${fmt(r.correct)} doğru ·
                    ${fmt(r.wrong)} yanlış ·
                    ${fmt(r.blank)} boş
                </small>
              </div>`;
        }).join('');
    }

    function renderAnalytics() {
        const host = document.getElementById('eaAnalytics');
        if(!host) return;

        const key = [
            DB.currentUser?.id,
            db.activeStudentId || ''
        ].join(':');

        if(owner!==key) {
            owner=key;
            filter='all';
        }

        const all = [...(db.exams||[])]
            .sort((a,b)=>
                new Date(b.created_at||b.date||0)-
                new Date(a.created_at||a.date||0)
            );

        const types = [...new Set(all.map(typeOf))];

        if(filter!=='all'&&!types.includes(filter)) {
            filter='all';
        }

        const selected = filter==='all'
            ? all
            : all.filter(e=>typeOf(e)===filter);

        const last = selected[0];

        const comparable = last && typeOf(last)!=='legacy'
            ? selected.filter(e=>
                typeOf(e)===typeOf(last) &&
                details(e).map(r=>r.subject).join('|')===
                details(last).map(r=>r.subject).join('|')
            )
            : [];

        const totals = comparable.map(e=>number(e.total));

        const average = totals.length
            ? totals.reduce((a,b)=>a+b,0)/totals.length
            : 0;

        const change = totals.length>1
            ? totals[0]-totals[1]
            : null;

        const subjectList = last
            ? details(last).slice().sort((a,b)=>
                number(b.net)/number(b.questions)-
                number(a.net)/number(a.questions)
            )
            : [];

        const strongest = subjectList[0];
        const weakest = subjectList[subjectList.length-1];

        host.innerHTML = `
          <header class="ea-hero">
            <small>EDUCOACH / EXAM ANALYTICS</small>
            <h1>Gelişimini keşfet.</h1>
            <p>Her deneme, bir sonraki adımını belirlemene yardımcı olur.</p>
          </header>

          <div class="ea-toolbar">
            <label>Sınav türü
              <select id="eaFilter">
                <option value="all">Tüm kayıtlar</option>
                ${types.map(t=>`
                    <option value="${esc(t)}"
                    ${t===filter?'selected':''}>
                    ${esc(typeLabel(t))}
                    </option>
                `).join('')}
              </select>
            </label>

            ${state.role==='student'?`
                <button class="btn btn-primary"
                    id="eaNewExam">+ Deneme Ekle</button>
            `:''}
          </div>

          ${last?`
            <div class="ea-metrics">
                <article>
                    <small>Kayıt sayısı</small>
                    <strong>${selected.length}</strong>
                </article>
                <article>
                    <small>Son net</small>
                    <strong>${fmt(last.total)}</strong>
                </article>
                <article>
                    <small>Aynı tür ortalaması</small>
                    <strong>${totals.length?fmt(average):'-'}</strong>
                </article>
                <article>
                    <small>Net değişimi</small>
                    <strong>${change===null?'-':
                        (change>=0?'+':'')+fmt(change)}</strong>
                </article>
            </div>

            <section class="ea-card">
                <h3>Net gelişim grafiği</h3>
                <p>${esc(typeLabel(typeOf(last)))}
                · Karşılaştırılabilir son 10 deneme</p>
                ${chart(comparable)}
            </section>

            <section class="ea-card">
                <h3>Son denemenin ders analizi</h3>
                <p>${esc(last.exam_name||last.name)}</p>
                ${breakdown(last)}
            </section>

            ${strongest&&weakest?`
                <div class="ea-insights">
                    <article>
                        <small>En yüksek net oranı</small>
                        <h3>${esc(strongest.subject)}</h3>
                    </article>
                    <article>
                        <small>Tekrar önerisi</small>
                        <h3>${esc(weakest.subject)}</h3>
                    </article>
                </div>
            `:''}

            <section class="ea-card">
                <h3>Deneme geçmişi</h3>

                ${selected.map(e=>`
                    <details class="ea-history">
                        <summary>
                            <div>
                                <strong>${esc(e.exam_name||e.name)}</strong>
                                <small>${date(e.exam_date||e.date||e.created_at)}</small>
                            </div>
                            <strong>${fmt(e.total)} net</strong>
                        </summary>
                        ${breakdown(e)}
                    </details>
                `).join('')}
            </section>

          `:`
            <section class="ea-card">
                <h3>Henüz deneme kaydı yok.</h3>
                <p>Kaydedilen sonuçlar burada görüntülenecek.</p>
            </section>
          `}
        `;

        document.getElementById('eaFilter').value=filter;

        document.getElementById('eaFilter').onchange=e=>{
            filter=e.target.value;
            renderAnalytics();
        };

        const add=document.getElementById('eaNewExam');

        if(add) {
            add.onclick=()=>window.EduExams.open();
        }
    }

    const original = pageRegistry.exams.render;

    pageRegistry.exams.render = function(...args) {
        if(!['student','parent'].includes(state.role)) {
            return original.apply(this,args);
        }

        return `
            <section class="ea-wrap" id="eaAnalytics"></section>
            ${state.role==='parent'?`
                <details class="ea-card">
                    <summary>Mevcut veli raporu ve öğrenci seçimi</summary>
                    ${original.apply(this,args)}
                </details>
            `:''}
        `;
    };

    const previous = renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);

        if(state.page==='exams') renderAnalytics();

        return result;
    };

})();
