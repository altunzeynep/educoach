(() => {

    const esc = s => String(s ?? '').replace(
        /[&<>"']/g,
        c=>({
            '&':'&amp;',
            '<':'&lt;',
            '>':'&gt;',
            '"':'&quot;',
            "'":'&#39;'
        }[c])
    );

    const colors = [
        '#DCD0F5',
        '#A9E5F5',
        '#FFE1A1',
        '#A4EBD3',
        '#F7BBC9',
        '#B9CDF9'
    ];

    let selected = 'all';
    let owner = null;

    function today() {
        const d=new Date();

        return [
            d.getFullYear(),
            String(d.getMonth()+1).padStart(2,'0'),
            String(d.getDate()).padStart(2,'0')
        ].join('-');
    }

    function dueLabel(value) {

        if(!value) return 'Teslim tarihi belirtilmedi';

        const d = new Date(value+'T00:00:00');

        return Number.isNaN(d.getTime())
            ? value
            : d.toLocaleDateString('tr-TR',{
                day:'numeric',
                month:'long',
                year:'numeric'
            });
    }

    async function load() {

        const host = document.getElementById(
            'ecStudentHomework'
        );

        const uid = DB.currentUser?.id;

        if(!host || !uid || state.role!=='student') return;

        if(owner!==uid) {
            owner=uid;
            selected='all';
        }

        host.innerHTML='<p>Ödevler yükleniyor...</p>';

        try {

            const membership = await supabaseClient
                .from('class_members')
                .select('class_id')
                .eq('student_id',uid);

            if(membership.error) throw membership.error;

            const ids = [...new Set(
                (membership.data||[])
                .map(m=>m.class_id)
                .filter(Boolean)
            )];

            let queries = [
                supabaseClient
                    .from('assignments')
                    .select('*')
                    .eq('student_id',uid),

                supabaseClient
                    .from('assignment_completions')
                    .select('assignment_id,completed_at')
                    .eq('student_id',uid)
            ];

            if(ids.length) {

                queries.push(
                    supabaseClient
                        .from('assignments')
                        .select('*')
                        .in('class_id',ids)
                        .is('student_id',null)
                );
            }

            const responses = await Promise.all(queries);

            for(const r of responses) {
                if(r.error) throw r.error;
            }

            if(DB.currentUser?.id!==uid ||
               state.role!=='student' ||
               !host.isConnected) return;

            const records = [
                ...(responses[0].data||[]),
                ...(responses[2]?.data||[])
            ];

            const completed = new Set(
                (responses[1].data||[])
                    .map(r=>r.assignment_id)
            );

            const assignments = [
                ...new Map(
                    records.map(a=>[a.id,a])
                ).values()
            ].sort((a,b)=>
                String(a.due_date||'9999')
                    .localeCompare(
                        String(b.due_date||'9999')
                    )
            );

            draw(host,assignments,completed,uid);

        } catch(error) {

            if(!host.isConnected ||
               DB.currentUser?.id!==uid) return;

            host.innerHTML=`
                <p>Ödevler yüklenemedi:
                ${esc(error.message)}</p>
                <button class="btn" id="ecHwRetry">
                    Tekrar dene
                </button>
            `;

            host.querySelector('#ecHwRetry').onclick=load;
        }
    }

    function draw(host,assignments,completed,uid) {

        const isLate = a =>
            !completed.has(a.id) &&
            /^\d{4}-\d{2}-\d{2}$/.test(
                a.due_date||''
            ) &&
            a.due_date<today();

        const doneCount = assignments.filter(
            a=>completed.has(a.id)
        ).length;

        const lateCount = assignments.filter(
            isLate
        ).length;

        const percent = assignments.length
            ? Math.round(
                doneCount/assignments.length*100
            )
            : 0;

        const rows = assignments.filter(a=>

            selected==='all' ||

            (selected==='pending' &&
                !completed.has(a.id)) ||

            (selected==='done' &&
                completed.has(a.id)) ||

            (selected==='late' && isLate(a))
        );

        const filters = [
            ['all','Tümü'],
            ['pending','Bekleyen'],
            ['done','Tamamlanan'],
            ['late','Geciken']
        ];

        host.innerHTML=`

            <header class="eh-hero">
                <small>EDUCOACH / HOMEWORK</small>
                <h1>Ödevlerim</h1>
                <p>Küçük adımlar, büyük başarılar.</p>

                <strong>
                    ${doneCount} / ${assignments.length}
                    tamamlandı
                </strong>

                <div class="eh-progress">
                    <i style="width:${percent}%"></i>
                </div>
            </header>

            <div class="eh-metrics">

                <article>
                    <small>Toplam ödev</small>
                    <strong>${assignments.length}</strong>
                </article>

                <article>
                    <small>Bekleyen</small>
                    <strong>
                        ${assignments.length-doneCount}
                    </strong>
                </article>

                <article>
                    <small>Geciken</small>
                    <strong>${lateCount}</strong>
                </article>

            </div>

            <div class="eh-filters">
                ${filters.map(([v,l])=>`
                    <button type="button"
                        data-eh-filter="${v}"
                        class="${selected===v?'active':''}">
                        ${l}
                    </button>
                `).join('')}
            </div>

            <div class="eh-grid">

                ${rows.length?rows.map((a,i)=>{

                    const done=completed.has(a.id);
                    const late=isLate(a);

                    return `
                        <article class="eh-homework"
                            style="background:${colors[i%colors.length]}">

                            <div class="eh-card-top">
                                <small>
                                    ${esc(a.subject||'Ödev')}
                                </small>

                                <span>
                                    ${done?'Tamamlandı':
                                    late?'Gecikti':'Bekliyor'}
                                </span>
                            </div>

                            <h3>${esc(a.title)}</h3>

                            ${a.topic?`
                                <strong>
                                    ${esc(a.topic)}
                                </strong>
                            `:''}

                            <p>${esc(a.description||'')}</p>

                            <div class="eh-meta">
                                <span>
                                    ${esc(dueLabel(a.due_date))}
                                </span>

                                ${a.estimated_minutes?`
                                    <span>
                                        ${esc(a.estimated_minutes)} dk
                                    </span>
                                `:''}
                            </div>

                            <button type="button"
                                data-eh-complete="${esc(a.id)}">
                                ${done
                                    ?'Tamamlanmayı geri al'
                                    :'Ödevi tamamladım'}
                            </button>

                        </article>`;
                }).join(''):`
                    <div class="eh-empty">
                        Bu kategoride ödev bulunmuyor.
                    </div>
                `}
            </div>
        `;

        host.querySelectorAll('[data-eh-filter]')
            .forEach(button=>{

                button.onclick=()=>{
                    selected=button.dataset.ehFilter;
                    draw(
                        host,assignments,
                        completed,uid
                    );
                };
            });

        host.querySelectorAll('[data-eh-complete]')
            .forEach(button=>{

                button.onclick=async()=>{

                    if(DB.currentUser?.id!==uid ||
                       state.role!=='student' ||
                       button.disabled) return;

                    const id=button.dataset.ehComplete;

                    if(!assignments.some(a=>a.id===id)) {
                        return;
                    }

                    button.disabled=true;

                    try {

                        let result;

                        if(completed.has(id)) {

                            result=await supabaseClient
                                .from('assignment_completions')
                                .delete()
                                .eq('assignment_id',id)
                                .eq('student_id',uid)
                                .select('assignment_id');

                        } else {

                            result=await supabaseClient
                                .from('assignment_completions')
                                .insert({
                                    assignment_id:id,
                                    student_id:uid
                                })
                                .select('assignment_id');
                        }

                        if(result.error) {
                            throw result.error;
                        }

                        if(!result.data?.length) {
                            throw new Error(
                                'İşlem doğrulanamadı.'
                            );
                        }

                        if(DB.currentUser?.id!==uid ||
                           !host.isConnected) return;

                        showToast('Ödev durumu güncellendi.');

                        await load();

                    } catch(error) {
                        showToast(error.message);
                    } finally {
                        button.disabled=false;
                    }
                };
            });
    }

    const original = pageRegistry.tasks.render;

    pageRegistry.tasks.render = function(...args) {

        const personal = original.apply(this,args);

        if(state.role!=='student') return personal;

        return `
            <section class="eh-wrap"
                id="ecStudentHomework"></section>

            <section style="margin-top:28px">
                <h2>Kişisel görevlerim</h2>
                ${personal}
            </section>
        `;
    };

    const previous = renderApp;

    renderApp=function(...args) {

        const result=previous.apply(this,args);

        if(state.page==='tasks' &&
           state.role==='student') {
            void load();
        }

        return result;
    };

})();
