(() => {
    "use strict";

    let alerts=[];
    let owner="";
    let lastCheck=0;
    let loading=false;
    let failure="";

    const esc=v=>String(v??"").replace(
        /[&<>"']/g,c=>({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[c]
    );

    const active=()=>!!DB.currentUser?.id &&
        ["student","parent"].includes(state.role) &&
        !document.getElementById("app")?.classList.contains("hidden");

    const account=()=>active()
        ? DB.currentUser.id+":"+state.role
        : "";

    function seenIds() {
        try {
            const data=JSON.parse(
                localStorage.getItem("eb_seen_"+owner)||"[]"
            );

            return new Set(Array.isArray(data)?data:[]);
        } catch {
            return new Set();
        }
    }

    function markSeen() {
        const seen=seenIds();

        alerts.forEach(a=>seen.add(a.key));

        try {
            localStorage.setItem(
                "eb_seen_"+owner,
                JSON.stringify([...seen])
            );
        } catch {}

        draw();
    }

    function daysLeft(date) {
        if(!date) return null;

        const match=String(date).match(/^\d{4}-\d{2}-\d{2}/);
        if(!match) return null;

        const d=new Date(match[0]+"T12:00:00");
        const now=new Date();
        now.setHours(12,0,0,0);

        return Math.round((d-now)/86400000);
    }

    async function fetchAlerts() {
        const user=DB.currentUser.id;

        if(state.role==="student") {
            const [assignments,completed]=await Promise.all([
                supabaseClient.from("assignments")
                    .select("id,title,subject,due_date"),

                supabaseClient.from("assignment_completions")
                    .select("assignment_id")
                    .eq("student_id",user)
            ]);

            if(assignments.error || completed.error) {
                throw assignments.error||completed.error;
            }

            const done=new Set((completed.data||[]).map(
                a=>String(a.assignment_id)
            ));

            return (assignments.data||[])
                .filter(a=>!done.has(String(a.id)))
                .map(a=>({
                    ...a,
                    key:user+":"+a.id
                }));
        }

        const {data,error}=await supabaseClient.rpc(
            "homework_report",
            {p_student:null}
        );

        if(error) throw error;

        const lists=await Promise.all((data||[]).map(async s=>{
            const result=await supabaseClient.rpc(
                "homework_report",
                {p_student:s.id}
            );

            if(result.error) throw result.error;

            return (result.data||[])
                .filter(a=>!a.completed_at)
                .map(a=>({
                    ...a,
                    student:s.name,
                    key:s.id+":"+a.id
                }));
        }));

        return lists.flat();
    }

    function draw() {
        if(!active()) return;

        const root=document.getElementById("eb-root")
            || document.getElementById("eb-alert-root");

        if(!root) return;

        const seen=seenIds();

        const unseen=alerts.filter(a=>!seen.has(a.key));

        let badge=root.querySelector(".eb-alert-count");

        if(!badge) {
            badge=document.createElement("span");
            badge.className="eb-alert-count";
            root.append(badge);
        }

        badge.textContent=unseen.length>99
            ?"99+"
            :String(unseen.length);

        badge.hidden=!unseen.length || !!failure;

        const panel=root.querySelector("#eb-panel")
            || root.querySelector("#eb-alert-panel");

        if(!panel) return;

        let box=panel.querySelector(".eb-alert-box");

        if(!box) {
            box=document.createElement("div");
            box.className="eb-alert-box";
            panel.append(box);
        }

        if(failure) {
            box.textContent="Ödev bilgileri yüklenemedi.";
            return;
        }

        if(loading && !lastCheck) {
            box.textContent="Ödevler kontrol ediliyor...";
            return;
        }

        const sorted=[...alerts].sort((a,b)=>
            (daysLeft(a.due_date)??9999)
            -(daysLeft(b.due_date)??9999)
        );

        box.innerHTML=`
            <h3>Ödev bildirimleri</h3>

            <p>${unseen.length
                ? (state.role==="parent"
                    ? `Çocuğunuzun ${unseen.length} görülmemiş ödev bildirimi bulunuyor.`
                    : window.EduTheme?.current()==="junior"
                        ? `Hey! ${unseen.length} yeni ödev bildirimin var. Birlikte bakalım mı?`
                        : `${unseen.length} yeni ödev bildirimin var.`)
                : (state.role==="parent" ? "Yeni ödev bildiriminiz bulunmuyor." : "Yeni ödev bildirimin yok.")}</p>

            ${sorted.slice(0,5).map(a=>{
                const days=daysLeft(a.due_date);

                const label=days===null
                    ? "Tarih belirtilmedi"
                    : days<0
                        ? "Teslim süresi geçti"
                        : days===0
                            ? "Bugün teslim"
                            : days+" gün kaldı";

                return `
                    <div class="eb-alert-row">
                        <strong>${esc(a.title)}</strong>
                        <small>${esc(a.student||a.subject||"Ödev")}</small>
                        <span style="color:${days!==null&&days<=0
                            ? "#DE7777":"inherit"}">
                            ${esc(label)}
                        </span>
                    </div>
                `;
            }).join("")}

            ${alerts.length>5
                ? `<small>${alerts.length-5} ödev daha var.</small>`
                : ""}

            <div class="eb-alert-actions">
                <button data-eb-open-homework>
                    Ödevleri görüntüle
                </button>

                ${unseen.length
                    ? '<button data-eb-mark-seen>Gördüm</button>'
                    : ""}
            </div>
        `;

        box.querySelector("[data-eb-open-homework]").onclick=()=>{
            state.page=state.role==="parent"
                ? "homework-reports"
                : "student-homework";

            renderApp();
        };

        const read=box.querySelector("[data-eb-mark-seen]");
        if(read) read.onclick=markSeen;
    }

    async function refresh(force=false) {
        if(!active()) return;

        const key=account();

        if(owner!==key) {
            owner=key;
            alerts=[];
            failure="";
            lastCheck=0;
            loading=false;
        }

        if(loading) return;

        if(!force && Date.now()-lastCheck<30000) {
            draw();
            return;
        }

        loading=true;
        draw();

        try {
            const data=await fetchAlerts();

            if(account()!==key) return;

            alerts=data;
            failure="";
            lastCheck=Date.now();

        } catch(err) {
            if(account()!==key) return;

            failure=err.message||"Bağlantı hatası";
            lastCheck=Date.now();

        } finally {
            if(account()===key) {
                loading=false;
                draw();
            }
        }
    }

    function mount() {
        const existing=document.getElementById("eb-alert-root");

        if(!active()) {
            existing?.remove();
            owner="";
            alerts=[];
            return;
        }

        if(document.getElementById("eb-root")) {
            existing?.remove();
            draw();
            void refresh();
            return;
        }

        if(!existing) {
            const root=document.createElement("div");
            root.id="eb-alert-root";

            root.innerHTML=`
                <section id="eb-alert-panel" hidden>
                    <h2>EduBuddy</h2>
                </section>

                <button id="eb-alert-toggle"
                    aria-label="EduBuddy bildirimleri">
                    <img src="assets/images/mascot.png"
                        alt="EduBuddy">
                </button>
            `;

            document.body.append(root);

            root.querySelector("#eb-alert-toggle").onclick=()=>{
                const panel=root.querySelector("#eb-alert-panel");
                panel.hidden=!panel.hidden;

                if(!panel.hidden) void refresh(true);
            };
        }

        draw();
        void refresh();
    }

    document.addEventListener("click",e=>{
        if(e.target.closest("#eb-toggle")) {
            const panel=document.getElementById("eb-panel");

            if(panel && !panel.hidden) {
                void refresh(true);
            }
        }
    });

    const style=document.createElement("style");

    style.textContent=`
        #eb-alert-root {
            position:fixed;
            right:18px;
            bottom:calc(85px + env(safe-area-inset-bottom));
            z-index:900;
        }

        #eb-alert-toggle {
            width:60px;
            height:60px;
            border-radius:50%;
            border:2px solid #B5C8EB;
            background:#344C70;
            overflow:hidden;
            cursor:pointer;
        }

        #eb-alert-toggle img {
            width:100%;
            height:100%;
            object-fit:contain;
        }

        #eb-alert-panel {
            position:absolute;
            bottom:74px;
            right:0;
            width:min(340px,calc(100vw - 36px));
            max-height:65vh;
            overflow:auto;
            border:1px solid #DCE0E6;
            background:white;
            color:#202631;
            padding:18px;
            border-radius:18px;
            box-shadow:0 10px 35px #0002;
        }

        #eb-alert-panel[hidden],
        .eb-alert-count[hidden] {
            display:none!important;
        }

        .eb-alert-count {
            position:absolute;
            right:-5px;
            top:-5px;
            z-index:5;
            border:2px solid white;
            padding:4px 7px;
            min-width:26px;
            border-radius:30px;
            background:#C14452;
            color:white;
            font-size:13px;
            font-weight:700;
            text-align:center;
            pointer-events:none;
        }

        .eb-alert-box {
            margin-top:18px;
            border-top:1px solid #C9CDD544;
            padding-top:12px;
            font-size:14px;
            line-height:1.5;
        }

        .eb-alert-row {
            padding:12px 0;
            display:grid;
            gap:5px;
            border-bottom:1px solid #C9CDD544;
        }

        .eb-alert-row strong {
            font-size:15px;
        }

        .eb-alert-actions {
            margin-top:14px;
            display:flex;
            flex-wrap:wrap;
            gap:8px;
        }

        .eb-alert-actions button {
            min-height:44px;
            padding:10px 14px;
            border:0;
            border-radius:9px;
            background:#344C70!important;
            color:white!important;
            cursor:pointer;
        }

        html[data-ec-theme="dark"] #eb-panel,
        html[data-ec-theme="dark"] #eb-alert-panel {
            background:#1C1E23!important;
            color:#F4F4F5!important;
            border-color:#343840!important;
        }

        html[data-ec-theme="dark"] #eb-panel .eb-message {
            background:#282B32!important;
            color:#F4F4F5!important;
        }

        body:has(#app.hidden) #eb-root,
        body:has(#app.hidden) #eb-alert-root {
            display:none!important;
        }
    `;

    document.head.append(style);

    const previous=renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);
        mount();
        return result;
    };

    setInterval(()=>{
        if(active() && !document.hidden) {
            void refresh();
        } else if(!active()) {
            mount();
        }
    },30000);

    mount();
})();
