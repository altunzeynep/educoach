(() => {
    "use strict";

    if (typeof pageRegistry === "undefined") return;

    const esc = value => String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[c]
    );

    pageRegistry["homework-reports"] = {
        title: "Ödev Takibi",
        render: () => `
            <section id="homeworkReport">
                <h2>Öğrenci Ödev Takibi</h2>
                <p>Ödevleri ve tamamlanma durumlarını takip edin.</p>

                <article class="card">
                    <label for="hrStudent">Öğrenci seçin</label>
                    <select id="hrStudent" style="width:100%;padding:12px;margin:12px 0">
                    </select>

                    <button class="btn btn-light"
                        data-page-go="edu-stats">
                        Çalışma İstatistikleri
                    </button>
                </article>

                <div id="hrResults" style="margin-top:18px">
                    Yükleniyor...
                </div>
            </section>
        `
    };

    ["teacher","parent"].forEach(role => {
        if (!menuConfig[role]) return;

        if (!menuConfig[role].some(
            item => item[0] === "homework-reports"
        )) {
            menuConfig[role].push([
                "homework-reports",
                "▤",
                "Ödev Takibi"
            ]);
        }
    });

    async function load(host) {
        const select = host.querySelector("#hrStudent");
        const results = host.querySelector("#hrResults");
        const uid = DB.currentUser?.id;
        let generation = 0;

        const live = () =>
            host.isConnected &&
            DB.currentUser?.id === uid &&
            ["teacher","parent"].includes(state.role);

        try {
            const {data,error} = await supabaseClient.rpc(
                "homework_report",
                {p_student:null}
            );

            if (error) throw error;
            if (!live()) return;

            const students = data || [];

            if (!students.length) {
                results.textContent =
                    "Henüz bağlantılı öğrenci bulunmuyor.";
                select.disabled = true;
                return;
            }

            select.innerHTML = students.map(s => `
                <option value="${esc(s.id)}">
                    ${esc(s.name || "Öğrenci")}
                </option>
            `).join("");

            async function refresh() {
                const request = ++generation;
                results.textContent = "Yükleniyor...";

                const {data,error} = await supabaseClient.rpc(
                    "homework_report",
                    {p_student:select.value}
                );

                if (!live() || request !== generation) return;

                if (error) {
                    results.textContent =
                        "Ödevler yüklenemedi: " + error.message;
                    return;
                }

                const rows = data || [];

                const completed = rows.filter(
                    a => a.completed_at
                ).length;

                const pending = rows.length - completed;

                const percent = rows.length
                    ? Math.round(completed / rows.length * 100)
                    : 0;

                results.innerHTML = `
                    <div class="grid"
                         style="grid-template-columns:
                         repeat(auto-fit,minmax(135px,1fr));
                         gap:12px">

                        ${[
                            ["Toplam Ödev",rows.length,"#243553"],
                            ["Tamamlanan",completed,"#1E5E4B"],
                            ["Bekleyen",pending,"#B7791F"],
                            ["Tamamlanma","%"+percent,"#574780"]
                        ].map(([title,value,color]) => `
                            <article class="card">
                                <small>${title}</small>
                                <h2 style="color:${color};margin:12px 0">
                                    ${value}
                                </h2>
                            </article>
                        `).join("")}
                    </div>

                    <article class="card" style="margin-top:16px">
                        <h3>Ödev Tamamlama Oranı</h3>
                        <div style="height:10px;background:#EEEAE5;
                             border-radius:20px;overflow:hidden;
                             margin:20px 0">
                            <div style="height:100%;width:${percent}%;
                                 background:#1E5E4B;
                                 transition:width .7s ease">
                            </div>
                        </div>
                    </article>

                    <article class="card" style="margin-top:16px">
                        <h3>Ödev Geçmişi</h3>

                        ${rows.length ? rows.map(a => `
                            <div style="padding:16px 0;
                                 border-bottom:1px solid #E8E5DF">
                                <strong>${esc(a.title)}</strong>

                                <p>${esc(a.subject || "Genel")}
                                    ${esc(a.topic || "")}</p>

                                <small>Teslim:
                                    ${esc(a.due_date || "Belirtilmedi")}
                                </small>

                                <p style="font-weight:600;color:
                                    ${a.completed_at
                                        ? "#1E5E4B"
                                        : "#B7791F"}">
                                    ${a.completed_at
                                        ? "✓ Tamamlandı"
                                        : "◷ Bekliyor"}
                                </p>
                            </div>
                        `).join("") : "<p>Henüz ödev bulunmuyor.</p>"}
                    </article>
                `;
            }

            select.addEventListener("change",refresh);

            await refresh();

        } catch(error) {
            if (live()) results.textContent =
                "Rapor yüklenemedi: " + error.message;
        }
    }

    const previous = renderApp;

    renderApp = function(...args) {
        const result = previous.apply(this,args);

        const host = document.getElementById("homeworkReport");

        if (host && ["teacher","parent"].includes(state.role)) {
            void load(host);
        }

        return result;
    };
})();
