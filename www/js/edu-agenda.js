(() => {
    "use strict";

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,c=>({
            "&":"&amp;","<":"&lt;",">":"&gt;",
            '"':"&quot;","'":"&#39;"
        })[c]
    );

    const dateKey = (d=new Date()) =>
        `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;

    const parse = d => new Date(d+"T12:00:00");

    const displayDate = d => d
        ? new Date(d.length===10?d+"T12:00:00":d)
            .toLocaleDateString("tr-TR")
        : "Tarih belirtilmedi";

    const completedDate = d =>
        new Date(d).toLocaleString("tr-TR");

    const role = () => state.role;
    const uid = () => DB.currentUser?.id;

    function allowed(host,user,expected) {
        return host.isConnected &&
            uid()===user &&
            role()===expected;
    }

    function menu(roleName,id,label,icon) {
        const list = menuConfig[roleName];
        if (!list) return;

        const item = list.find(x=>x[0]===id);
        if (item) item[2]=label;
        else list.push([id,icon,label]);
    }

    menu("student","tasks","Programım","▤");
    menu("student","student-homework","Ödevlerim","✓");
    menu("teacher","publish-homework","Ödev Yayınla","+");

    let period="week";
    let selectedDate=dateKey();

    const oldTasks = pageRegistry.tasks.render;

    pageRegistry.tasks = {
        title:"Programım",
        render:()=>role()!=="student"
            ? oldTasks()
            : `
            <section class="ea-page" id="eaAgenda">
                <h1>Programım</h1>

                <article class="card">
                    <div class="ea-period">
                        <button data-ea-period="day">Günlük</button>
                        <button data-ea-period="week">Haftalık</button>
                        <button data-ea-period="month">Aylık</button>
                        <button data-ea-period="none">Tarihsiz</button>
                    </div>

                    <input class="ea-input" type="date"
                        id="eaDate" value="${selectedDate}">

                    <div id="eaCalendar"></div>
                    <div id="eaPlans">Yükleniyor...</div>
                </article>

                <article class="card">
                    <h3>Yeni çalışma planı</h3>

                    <form id="eaPlanForm" class="ea-form">
                        <input class="ea-input" id="eaTitle"
                            required maxlength="200"
                            placeholder="Örn. 30 problem sorusu çöz">

                        <input class="ea-input" id="eaSubject"
                            placeholder="Ders / konu"
                            maxlength="100">

                        <input class="ea-input" id="eaPlanDate"
                            type="date" required
                            value="${selectedDate}">

                        <button class="btn btn-primary" type="submit">
                            + Programıma ekle
                        </button>

                        <p class="ea-status"></p>
                    </form>
                </article>
            </section>
            `
    };

    async function agenda(host) {
        const user=uid();
        const report=host.querySelector("#eaPlans");
        const calendar=host.querySelector("#eaCalendar");
        const input=host.querySelector("#eaDate");
        let rows=[];

        function draw() {
            let start=parse(selectedDate);
            let end=parse(selectedDate);

            host.querySelectorAll("[data-ea-period]").forEach(b=>{
                b.classList.toggle("active",b.dataset.eaPeriod===period);
            });

            if(period==="week") {
                start.setDate(start.getDate()-(start.getDay()+6)%7);
                end=new Date(start);
                end.setDate(end.getDate()+6);
            }

            if(period==="month") {
                start.setDate(1);
                end=new Date(start.getFullYear(),start.getMonth()+1,0,12);
            }

            let days=[];

            if(["week","month"].includes(period)) {
                for(let d=new Date(start);d<=end;d.setDate(d.getDate()+1)) {
                    days.push(dateKey(d));
                }
            }

            calendar.innerHTML=days.length?`
                <div class="ea-calendar">
                    ${days.map(day=>{
                        const count=rows.filter(r=>
                            String(r.due_date||"").slice(0,10)===day
                        ).length;

                        return `
                        <button data-ea-day="${day}"
                            class="${day===selectedDate?"active":""}">
                            <small>${parse(day).toLocaleDateString(
                                "tr-TR",{weekday:"short"}
                            )}</small>
                            <strong>${parse(day).getDate()}</strong>
                            <small>${count?count+" plan":" "}</small>
                        </button>`;
                    }).join("")}
                </div>`:"";

            const filtered=rows.filter(r=>{
                const d=String(r.due_date||"").slice(0,10);

                return period==="none"
                    ? !d
                    : d && d>=dateKey(start) && d<=dateKey(end);
            }).sort((a,b)=>
                String(a.due_date||"").localeCompare(
                    String(b.due_date||"")
                )
            );

            report.innerHTML=filtered.length?filtered.map(r=>`
                <label class="ea-task">
                    <input type="checkbox"
                        data-ea-task="${esc(r.id)}"
                        ${r.is_completed?"checked":""}>

                    <span>
                        <strong>${esc(r.title)}</strong>
                        <small>${esc(r.subject||"")}
                            ${displayDate(r.due_date)}</small>
                    </span>
                </label>
            `).join(""):"<p>Bu dönem için plan bulunmuyor.</p>";
        }

        async function refresh() {
            const {data,error}=await supabaseClient
                .from("tasks")
                .select("*")
                .eq("student_id",user);

            if(!allowed(host,user,"student")) return;

            if(error) {
                report.textContent=error.message;
                return;
            }

            rows=data||[];

            db.tasks=rows.map(t=>({
                ...t,
                done:!!t.is_completed,
                detail:t.due_date||"",
                tag:t.subject||""
            }));

            draw();
        }

        input.onchange=()=>{
            if(!input.value) return;
            selectedDate=input.value;
            host.querySelector("#eaPlanDate").value=selectedDate;
            draw();
        };

        host.addEventListener("click",e=>{
            const p=e.target.closest("[data-ea-period]");
            const d=e.target.closest("[data-ea-day]");

            if(p) {
                period=p.dataset.eaPeriod;
                draw();
            }

            if(d) {
                selectedDate=d.dataset.eaDay;
                period="day";
                input.value=selectedDate;
                host.querySelector("#eaPlanDate").value=selectedDate;
                draw();
            }
        });

        host.addEventListener("change",async e=>{
            const b=e.target.closest("[data-ea-task]");
            if(!b || !allowed(host,user,"student")) return;

            b.disabled=true;

            try {
                const {data,error}=await supabaseClient
                    .from("tasks")
                    .update({is_completed:b.checked})
                    .eq("id",b.dataset.eaTask)
                    .eq("student_id",user)
                    .select("id");

                if(error || !data?.length) {
                    throw new Error(error?.message||"Kayıt güncellenemedi.");
                }

                await refresh();

            } catch(err) {
                b.checked=!b.checked;
                showToast(err.message);
            } finally {
                b.disabled=false;
            }
        });

        host.querySelector("#eaPlanForm").onsubmit=async e=>{
            e.preventDefault();

            if(!allowed(host,user,"student")) return;

            const button=e.currentTarget.querySelector("button");
            const title=host.querySelector("#eaTitle").value.trim();

            if(!title) return;

            button.disabled=true;

            try {
                const {error}=await supabaseClient
                    .from("tasks")
                    .insert({
                        student_id:user,
                        title,
                        subject:host.querySelector("#eaSubject").value.trim()||"Genel",
                        due_date:host.querySelector("#eaPlanDate").value,
                        is_completed:false
                    });

                if(error) throw error;

                selectedDate=host.querySelector("#eaPlanDate").value;
                input.value=selectedDate;
                period="day";
                host.querySelector("#eaTitle").value="";

                await refresh();
                showToast("Çalışma planına eklendi.");

            } catch(err) {
                showToast(err.message);
            } finally {
                button.disabled=false;
            }
        };

        await refresh();
    }

    pageRegistry["student-homework"]={
        title:"Ödevlerim",
        render:()=>`
            <section class="ea-page" id="eaHomework">
                <h1>Ödevlerim</h1>
                <article class="card">
                    <div id="eaHomeworkList">Yükleniyor...</div>
                </article>
            </section>
        `
    };

    async function homework(host) {
        const user=uid();
        const report=host.querySelector("#eaHomeworkList");
        let busy=false;

        async function refresh() {
            const [a,c]=await Promise.all([
                supabaseClient.from("assignments")
                    .select("*")
                    .order("created_at",{ascending:false}),

                supabaseClient.from("assignment_completions")
                    .select("assignment_id,completed_at")
                    .eq("student_id",user)
            ]);

            if(!allowed(host,user,"student")) return;

            if(a.error || c.error) {
                report.textContent=(a.error||c.error).message;
                return;
            }

            const done=new Map((c.data||[]).map(r=>[
                String(r.assignment_id),r.completed_at
            ]));

            const rows=a.data||[];
            const today=dateKey();

            report.innerHTML=`
                <div class="ea-summary">
                    <strong>${rows.filter(a=>!done.has(String(a.id))).length}
                        Bekleyen</strong>
                    <strong>${rows.filter(a=>done.has(String(a.id))).length}
                        Tamamlanan</strong>
                </div>

                ${rows.length?rows.map(a=>{
                    const completed=done.get(String(a.id));
                    const late=!completed && a.due_date &&
                        String(a.due_date).slice(0,10)<today;

                    return `
                        <label class="ea-task">
                            <input type="checkbox"
                                data-ea-homework="${esc(a.id)}"
                                ${completed?"checked":""}>

                            <span>
                                <small>${esc(a.subject||"Ödev")}</small>
                                <strong>${esc(a.title)}</strong>
                                <small>${esc(a.description||"")}</small>
                                <small>Yayın:
                                    ${displayDate(a.created_at)}</small>
                                <small>Son teslim:
                                    ${displayDate(a.due_date)}</small>

                                ${completed
                                    ? `<small class="ea-completed">
                                        Tamamlandı:
                                        ${completedDate(completed)}
                                       </small>`
                                    : late
                                        ? '<small class="ea-late">Teslim süresi geçti</small>'
                                        : ""}
                            </span>
                        </label>
                    `;
                }).join(""):"<p>Henüz öğretmenin ödev yayınlamadı.</p>"}
            `;
        }

        host.addEventListener("change",async e=>{
            const b=e.target.closest("[data-ea-homework]");

            if(!b || busy || !allowed(host,user,"student")) return;

            busy=true;
            b.disabled=true;

            try {
                const query=supabaseClient.from("assignment_completions");

                const result=b.checked
                    ? await query.insert({
                        assignment_id:b.dataset.eaHomework,
                        student_id:user
                    })
                    : await query.delete()
                        .eq("assignment_id",b.dataset.eaHomework)
                        .eq("student_id",user);

                if(result.error) throw result.error;

                await refresh();

            } catch(err) {
                b.checked=!b.checked;
                showToast(err.message);
            } finally {
                busy=false;
                b.disabled=false;
            }
        });

        await refresh();

        const interval=setInterval(()=>{
            if(!allowed(host,user,"student")) {
                clearInterval(interval);
                return;
            }

            if(!busy && !document.hidden) {
                void refresh().catch(()=>{});
            }
        },20000);
    }

    pageRegistry["publish-homework"]={
        title:"Ödev Yayınla",
        render:()=>`
            <section class="ea-page" id="eaPublish">
                <h1>Ödev Yayınla</h1>

                <article class="card">
                    <form id="eaPublishForm" class="ea-form">

                        <label>Sınıf seç</label>
                        <select class="ea-input" id="eaClass" required>
                            <option value="">Sınıf seçiniz</option>
                            ${(db.teacherClasses||[]).map(c=>`
                                <option value="${esc(c.id)}">
                                    ${esc(c.class_name)}
                                </option>
                            `).join("")}
                        </select>

                        <label>Ders</label>
                        <input class="ea-input" id="eaHwSubject"
                            required maxlength="100"
                            placeholder="Matematik">

                        <label>Ödev</label>
                        <input class="ea-input" id="eaHwTitle"
                            required maxlength="200"
                            placeholder="Acil Soru Bankası - 50 soru">

                        <label>Açıklama</label>
                        <textarea class="ea-input" id="eaHwDetail"
                            placeholder="Sayfa, test veya konu bilgisi">
                        </textarea>

                        <label>Son teslim tarihi</label>
                        <input class="ea-input" type="date"
                            id="eaHwDate" required min="${dateKey()}">

                        <button type="submit" class="btn btn-primary">
                            Tüm sınıfa yayınla
                        </button>

                        <p class="ea-status"></p>
                    </form>
                </article>
            </section>
        `
    };

    function publish(host) {
        const user=uid();
        const form=host.querySelector("#eaPublishForm");

        form.onsubmit=async e=>{
            e.preventDefault();

            if(!allowed(host,user,"teacher")) return;

            const val=id=>host.querySelector("#"+id).value.trim();
            const button=form.querySelector("button");
            const status=form.querySelector(".ea-status");

            const classId=val("eaClass");

            if(!(db.teacherClasses||[]).some(
                c=>String(c.id)===classId
            )) {
                status.textContent="Geçerli bir sınıf seçin.";
                return;
            }

            if(!val("eaHwTitle") || !val("eaHwSubject") ||
                val("eaHwDate")<dateKey()) {
                status.textContent="Ödev bilgilerini ve tarihi kontrol edin.";
                return;
            }

            button.disabled=true;
            status.textContent="Yayınlanıyor...";

            try {
                const {error}=await supabaseClient
                    .from("assignments")
                    .insert({
                        teacher_id:user,
                        class_id:classId,
                        student_id:null,
                        title:val("eaHwTitle"),
                        subject:val("eaHwSubject"),
                        description:val("eaHwDetail"),
                        due_date:val("eaHwDate")
                    });

                if(error) throw error;

                form.reset();
                status.textContent="Ödev seçilen sınıfa yayınlandı.";
                showToast("Ödev yayınlandı!");

            } catch(err) {
                status.textContent=err.message;
            } finally {
                button.disabled=false;
            }
        };
    }

    const oldDashboard=pageRegistry.dashboard.render;

    pageRegistry.dashboard.render=function(...args) {
        const html=oldDashboard.apply(this,args);

        if(role()!=="student") return html;

        return html
            .replace("Bekleyen görevler","Programım")
            .replace("Tüm görevler","Programımı aç")
            + `
            <div class="ea-home-actions">
                <button class="btn btn-primary"
                    data-page-go="student-homework">
                    Ödevlerim
                </button>

                <button class="btn btn-light"
                    data-page-go="tasks">
                    Programım
                </button>
            </div>`;
    };

    if(pageRegistry["teacher-students"]) {
        const original=pageRegistry["teacher-students"].render;

        pageRegistry["teacher-students"].render=function(...args) {
            const html=original.apply(this,args);
            const shortcut=`
                <article class="card">
                    <button class="btn btn-primary"
                        data-page-go="publish-homework">
                        + Sınıfa Ödev Yayınla
                    </button>
                </article>
            `;

            const pattern=/<!-- TOPLU \/ BİREYSEL ÖDEV ATA -->[\s\S]*?<\/article>/;

            return pattern.test(html)
                ? html.replace(pattern,shortcut)
                : shortcut+html;
        };
    }

    const previous=renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);

        const a=document.getElementById("eaAgenda");
        const h=document.getElementById("eaHomework");
        const p=document.getElementById("eaPublish");

        if(a && role()==="student") {
            void agenda(a).catch(err=>showToast(err.message));
        }

        if(h && role()==="student") {
            void homework(h).catch(err=>showToast(err.message));
        }

        if(p && role()==="teacher") publish(p);

        return result;
    };
})();
