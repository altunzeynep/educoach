(() => {
    "use strict";

    const roles = ["student","teacher","parent"];

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,
        c => ({"&":"&amp;","<":"&lt;",">":"&gt;",
            '"':"&quot;","'":"&#39;"})[c]
    );

    const fmt = n => Number(n).toLocaleString("tr-TR", {
        maximumFractionDigits:2
    });

    const examType = name => {
        const match = String(name || "").match(
            /^(LGS|TYT|AYT|YDT)\s*(?:-|:)/i
        );
        return match ? match[1].toUpperCase() : "Diger";
    };

    const metric = (label,value,color) => `
        <article class="card">
            <small>${label}</small>
            <h2 style="color:${color};margin:14px 0">
                ${value}
            </h2>
        </article>
    `;

    pageRegistry["exam-progress"] = {
        title:"Akademik Gelişim",
        render:()=>`
            <section id="examProgress">
                <h2>Akademik Gelişim</h2>
                <p>Deneme sonuçlarını ve ilerlemeni takip et.</p>

                <article class="card" style="margin-bottom:16px">
                    <label for="epStudent">Öğrenci</label>
                    <select id="epStudent"
                        style="width:100%;padding:12px;margin:10px 0">
                    </select>

                    <label for="epType">Sınav türü</label>
                    <select id="epType"
                        style="width:100%;padding:12px;margin:10px 0">
                    </select>
                </article>

                <div id="epReport">Yükleniyor...</div>
            </section>
        `
    };

    if (!menuConfig.teacher.some(
        x=>x[0]==="exam-progress"
    )) {
        menuConfig.teacher.push([
            "exam-progress","▥","Akademik Gelişim"
        ]);
    }

    const oldExams = pageRegistry.exams.render;

    pageRegistry.exams.render = function(...args) {
        return `
            <div style="margin-bottom:16px">
                <button class="btn btn-light"
                    data-page-go="exam-progress">
                    Akademik Gelişim Grafikleri
                </button>
            </div>
        ` + oldExams.apply(this,args);
    };

    async function load(host) {
        const student = host.querySelector("#epStudent");
        const type = host.querySelector("#epType");
        const report = host.querySelector("#epReport");
        const uid = DB.currentUser?.id;

        let rows = [];
        let request = 0;

        const live = () =>
            host.isConnected &&
            DB.currentUser?.id === uid &&
            roles.includes(state.role);

        let students = [];

        if (state.role === "student") {
            students = [{
                id:uid,
                name:"Kendi sonuçlarım"
            }];
            student.disabled = true;
        } else if (state.role === "parent") {
            students = db.linkedStudents || [];
        } else {
            students = [
                ...(db.teacherStudents || []),
                ...(db.classMembers || []).map(m=>({
                    id:m.student_id,
                    name:m.student_name
                }))
            ];
        }

        students = [...new Map(
            students.filter(s=>s.id).map(s=>[s.id,s])
        ).values()];

        if (!students.length) {
            report.textContent = "Bağlantılı öğrenci bulunmuyor.";
            student.disabled = true;
            type.disabled = true;
            return;
        }

        student.innerHTML = students.map((s,i)=>`
            <option value="${esc(s.id)}">
                ${esc(s.name || s.full_name || `Öğrenci ${i+1}`)}
            </option>
        `).join("");

        function draw() {
            const selected = type.value;

            const exams = rows.filter(
                r=>examType(r.exam_name)===selected
            );

            if (!exams.length) {
                report.textContent = "Henüz deneme kaydı bulunmuyor.";
                return;
            }

            const values = exams.map(e=>Number(e.total));
            const latest = values[0];
            const average = values.reduce((a,b)=>a+b,0)
                / values.length;
            const best = Math.max(...values);
            const comparable = selected !== "Diger";
            const diff = values.length > 1
                ? latest-values[1]
                : null;

            const chart = exams.slice(0,8).reverse();

            const min = Math.min(0,...chart.map(e=>Number(e.total)));
            const max = Math.max(1,...chart.map(e=>Number(e.total)));
            const range = max-min;
            const zero = -min/range*100;

            report.innerHTML = `
                <div style="display:grid;
                    grid-template-columns:repeat(auto-fit,minmax(135px,1fr));
                    gap:12px">

                    ${metric("Son Net",fmt(latest),"#243553")}

                    ${metric("Ortalama",
                        comparable ? fmt(average) : "-","#574780")}

                    ${metric("En Yüksek Net",
                        comparable ? fmt(best) : "-","#1E5E4B")}

                    ${metric("Net Değişimi",
                        !comparable || diff===null ? "-" :
                        (diff>=0?"+":"")+fmt(diff),
                        diff===null || diff>=0 ? "#1E5E4B":"#B54747")}
                </div>

                <article class="card" style="margin-top:18px">
                    <h3>Net Gelişim Grafiği</h3>
                    ${comparable ? chart.map(e=>{
                        const net = Number(e.total);
                        return `
                        <div style="margin:20px 0">
                            <div style="display:flex;
                                justify-content:space-between;
                                gap:12px;margin-bottom:8px">
                                <small>${esc(e.exam_name)}</small>
                                <strong>${fmt(net)} net</strong>
                            </div>

                            <div style="position:relative;height:24px;
                                background:#EEEBE6;border-radius:6px">
                                <div style="position:absolute;height:100%;
                                    left:${zero+Math.min(0,net)/range*100}%;
                                    width:${Math.abs(net)/range*100}%;
                                    background:${net>=0?"#536B97":"#B54747"};
                                    border-radius:5px">
                                </div>
                            </div>
                        </div>
                        `;
                    }).join("") :
                    "<p>Sınav türü belirtilmeyen kayıtlar karşılaştırılmaz.</p>"}
                </article>

                <article class="card" style="margin-top:18px">
                    <h3>Son Deneme - Ders Performansı</h3>

                    <div style="display:grid;
                        grid-template-columns:repeat(auto-fit,minmax(90px,1fr));
                        gap:16px;margin-top:18px">

                        ${[
                            ["Türkçe",exams[0].tr,"#243553"],
                            ["Matematik",exams[0].mat,"#1E5E4B"],
                            ["Fen",exams[0].fen,"#B7791F"]
                        ].map(([label,value,color])=>`
                            <div style="padding:15px;background:#F6F4EF;
                                border-radius:10px">
                                <small>${label}</small>
                                <h2 style="color:${color}">
                                    ${value==null?"-":fmt(value)}
                                </h2>
                                <small>Net</small>
                            </div>
                        `).join("")}

                    </div>
                    <p style="font-size:12px;color:#717580;margin-top:18px">
                        Toplamlar mevcut kayıt sistemindeki dersleri kapsar;
                        tam sınav puanı değildir.
                    </p>
                </article>

                <article class="card" style="margin-top:18px">
                    <h3>Deneme Geçmişi</h3>
                    ${exams.map(e=>`
                        <div style="display:flex;justify-content:space-between;
                            gap:12px;padding:14px 0;
                            border-bottom:1px solid #E8E5DF">
                            <div>
                                <strong>${esc(e.exam_name)}</strong>
                                <div><small>${esc(String(
                                    e.exam_date || e.created_at || ""
                                ).slice(0,10))}</small></div>
                            </div>
                            <strong>${fmt(e.total)} net</strong>
                        </div>
                    `).join("")}
                </article>
            `;
        }

        async function refresh() {
            const token = ++request;
            report.textContent = "Yükleniyor...";
            type.disabled = true;

            try {
                const {data,error} = await supabaseClient
                    .from("exam_results")
                    .select("*")
                    .eq("student_id",student.value)
                    .order("created_at",{ascending:false})
                    .limit(200);

                if (!live() || token !== request) return;
                if (error) throw error;

                rows = (data || []).filter(e=>
                    e.total !== null &&
                    e.total !== "" &&
                    Number.isFinite(Number(e.total))
                );

                const types = [...new Set(
                    rows.map(e=>examType(e.exam_name))
                )];

                type.innerHTML = types.map(t=>
                    `<option value="${t}">
                        ${t==="Diger"?"Türü belirtilmemiş":t}
                    </option>`
                ).join("");

                type.disabled = !types.length;
                draw();

            } catch(err) {
                if (live() && token===request) {
                    report.textContent = "Sonuçlar yüklenemedi: "+err.message;
                }
            }
        }

        student.addEventListener("change",refresh);
        type.addEventListener("change",draw);

        await refresh();
    }

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);
        const host = document.getElementById("examProgress");

        if (host && roles.includes(state.role)) {
            void load(host);
        }

        return result;
    };
})();
