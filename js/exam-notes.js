(() => {
    "use strict";

    const colors = [
        ["default","Normal","#323640","#F0F1F4"],
        ["blue","Mavi","#4169AC","#9CBBF2"],
        ["green","Yeşil","#287B57","#8ED6B2"],
        ["amber","Altın","#95651D","#F0C77C"],
        ["purple","Mor","#7545A4","#C9A5EF"],
        ["red","Kırmızı","#B34751","#F1A2AD"]
    ];

    const esc = v => String(v ?? "").replace(
        /[&<>"']/g,c=>({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[c]
    );

    const previousExams=pageRegistry.exams.render;

    pageRegistry.exams.render=function(...args) {
        const html=previousExams.apply(this,args);

        if(state.role!=="student") return html;

        return `
            <article class="card"
                style="margin-bottom:20px">
                <h2>Deneme Notlarım</h2>
                <p>Eksiklerini, başarılarını ve hedeflerini kaydet.</p>
                <button class="btn btn-primary"
                    data-page-go="exam-notes">
                    Deneme notlarımı aç
                </button>
            </article>
        `+html;
    };

    pageRegistry["exam-notes"]={
        title:"Deneme Notlarım",
        render:()=>`
            <section id="enPage"
                style="max-width:850px;margin:auto">

                <h1>Deneme Notlarım</h1>

                <article class="card">
                    <label>Deneme seç</label>

                    <select id="enExam"
                        style="width:100%;padding:14px;margin:12px 0">
                    </select>

                    <h3>Yazı rengi</h3>

                    <div style="display:flex;gap:14px;
                        flex-wrap:wrap;margin:20px 0">

                        ${colors.map(([id,label,c])=>`
                            <button type="button"
                                data-en-color="${id}"
                                aria-label="${label}"
                                aria-pressed="false"
                                title="${label}"
                                style="width:38px;height:38px;
                                    border-radius:50%;
                                    border:3px solid transparent;
                                    background:${c}">
                            </button>
                        `).join("")}

                    </div>

                    <textarea id="enNote" data-color="default"
                        maxlength="4000"
                        placeholder="Neler iyi gitti? Nerede zorlandım? Bir sonraki denemede neyi değiştireceğim?"
                        style="width:100%;min-height:260px;
                            padding:18px;line-height:1.8;
                            font-size:16px;border-radius:12px;
                            border:1px solid var(--line)">
                    </textarea>

                    <p id="enStatus"></p>

                    <button id="enSave"
                        class="btn btn-primary"
                        style="width:100%">
                        Notumu kaydet
                    </button>
                </article>

                <button class="btn btn-light"
                    data-page-go="exams"
                    style="margin-top:16px">
                    Deneme sonuçlarına dön
                </button>
            </section>
        `
    };

    const style=document.createElement("style");

    style.textContent=colors.map(([id,label,light,dark])=>`
        #app#app #enNote[data-color="${id}"] {
            color:${light}!important;
        }

        html[data-ec-theme="dark"] #app#app #enNote[data-color="${id}"] {
            color:${dark}!important;
        }
    `).join("");

    document.head.append(style);

    async function load(host) {
        const user=DB.currentUser?.id;
        const select=host.querySelector("#enExam");
        const note=host.querySelector("#enNote");
        const save=host.querySelector("#enSave");
        const status=host.querySelector("#enStatus");

        let color="default";
        let token=0;

        const live=()=>host.isConnected &&
            DB.currentUser?.id===user &&
            state.role==="student";

        function paint(c) {
            color=colors.some(x=>x[0]===c)?c:"default";

            note.dataset.color=color;

            host.querySelectorAll("[data-en-color]").forEach(b=>{
                const active=b.dataset.enColor===color;

                b.style.outline=active
                    ?"3px solid #8D96A5":"none";

                b.style.outlineOffset="3px";
                b.setAttribute("aria-pressed",String(active));
            });
        }

        save.disabled=true;
        note.disabled=true;

        const {data,error}=await supabaseClient
            .from("exam_results")
            .select("id,exam_name")
            .eq("student_id",user)
            .order("created_at",{ascending:false});

        if(!live()) return;

        if(error) {
            status.textContent=error.message;
            return;
        }

        if(!data?.length) {
            status.textContent="Önce deneme sonucu eklemelisin.";
            return;
        }

        select.innerHTML=data.map(e=>`
            <option value="${esc(e.id)}">${esc(e.exam_name)}</option>
        `).join("");

        async function refresh() {
            const current=++token;

            save.disabled=true;
            note.disabled=true;
            note.value="";
            status.textContent="Yükleniyor...";

            const {data,error}=await supabaseClient
                .from("exam_review_notes")
                .select("*")
                .eq("exam_id",select.value)
                .eq("student_id",user)
                .maybeSingle();

            if(!live() || current!==token) return;

            if(error) {
                status.textContent=error.message;
                return;
            }

            note.value=data?.note||"";
            paint(data?.color||"default");

            status.textContent=data
                ?"Son kayıt: "+new Date(data.updated_at)
                    .toLocaleString("tr-TR")
                :"Henüz not yazılmadı.";

            save.disabled=false;
            note.disabled=false;
        }

        select.onchange=refresh;

        host.querySelectorAll("[data-en-color]").forEach(b=>{
            b.onclick=()=>paint(b.dataset.enColor);
        });

        save.onclick=async()=>{
            if(!live()) return;

            save.disabled=true;
            select.disabled=true;
            status.textContent="Kaydediliyor...";

            try {
                const {error}=await supabaseClient
                    .from("exam_review_notes")
                    .upsert({
                        exam_id:select.value,
                        student_id:user,
                        note:note.value,
                        color,
                        updated_at:new Date().toISOString()
                    },{onConflict:"exam_id"});

                if(error) throw error;

                status.textContent="Notun kaydedildi!";
                showToast("Deneme notun kaydedildi.");

            } catch(err) {
                status.textContent=err.message;
            } finally {
                save.disabled=false;
                select.disabled=false;
            }
        };

        await refresh();
    }

    function restoreLogo() {
        const header=document.querySelector("#app .topbar-left");

        if(header && !document.getElementById("eduBrandIcon")) {
            const img=document.createElement("img");
            img.id="eduBrandIcon";
            img.src="assets/images/brand/app-icon.png";
            img.alt="EduCoach";

            img.style.cssText=
                "width:38px;height:38px;border-radius:10px;object-fit:contain;flex-shrink:0";

            header.prepend(img);
        }
    }

    const previous=renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);

        restoreLogo();

        const host=document.getElementById("enPage");

        if(host && state.role==="student") {
            void load(host).catch(err=>showToast(err.message));
        }

        return result;
    };

    restoreLogo();
})();
