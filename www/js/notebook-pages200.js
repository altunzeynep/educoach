(() => {
    "use strict";

    const colors=[
        ["yellow","Sarı","#FFF0A6"],
        ["pink","Pembe","#F8C9DD"],
        ["orange","Turuncu","#FFD0A1"],
        ["green","Yeşil","#CCE5BA"],
        ["blue","Mavi","#C2DDF5"],
        ["glitter","Simli","#E2CEF6"]
    ];

    const esc=v=>String(v??"").replace(
        /[&<>"']/g,c=>({
            "&":"&amp;",
            "<":"&lt;",
            ">":"&gt;",
            '"':"&quot;",
            "'":"&#39;"
        })[c]
    );

    const old=pageRegistry.notebooks.render;

    pageRegistry.notebooks.render=function(...args) {
        const html=old.apply(this,args);

        if(!html.includes("nb-detail-heading")) return html;

        return `
            <button class="btn btn-primary"
                data-page-go="notebook-studio"
                style="width:100%;margin-bottom:20px">
                200 sayfalı defteri aç
            </button>
        `+html;
    };

    const style=document.createElement("style");

    style.textContent=`
        .np200 {
            max-width:950px;
            margin:auto;
            display:grid;
            gap:20px;
        }

        .np200-header {
            display:flex;
            align-items:center;
            justify-content:space-between;
            flex-wrap:wrap;
            gap:12px;
        }

        .np200-header h1 {
            font-size:30px;
            margin:0;
        }

        .np-navigation {
            display:flex;
            justify-content:center;
            align-items:center;
            gap:12px;
        }

        .np-navigation select {
            padding:12px;
            min-height:46px;
            border:1px solid var(--line);
            border-radius:10px;
            background:var(--surface);
            color:var(--text);
        }

        .np-paper {
            background:var(--surface);
            border:1px solid var(--line);
            border-radius:14px;
            overflow:hidden;
        }

        #np200Title {
            width:100%;
            padding:18px;
            border:0;
            border-bottom:1px solid var(--line);
            background:transparent;
            color:var(--text);
            font-size:22px!important;
            font-weight:700;
        }

        #np200Text {
            width:100%;
            padding:18px;
            min-height:240px;
            background:transparent;
            color:var(--text);
            font-size:16px!important;
            line-height:1.8;
            border:0;
            resize:vertical;
        }

        .np-board {
            position:relative;
            min-height:400px;
            aspect-ratio:4/3;
            border-top:1px solid var(--line);
            background-color:#FBFAF5;
            background-image:
                radial-gradient(#CED0C8 1px, transparent 1px);
            background-size:22px 22px;
            overflow:hidden;
        }

        .np-palette {
            display:flex;
            flex-wrap:wrap;
            gap:12px;
        }

        .np-palette button {
            width:42px;
            height:42px;
            border:1px solid #0002;
            border-radius:8px;
            cursor:pointer;
            box-shadow:2px 3px 0 #0001;
        }

        .np-sticky {
            position:absolute;
            width:31%;
            min-width:108px;
            max-width:220px;
            height:145px;
            border-radius:3px;
            padding:7px;
            color:#313131;
            box-shadow:3px 5px 9px #0002;
            display:flex;
            flex-direction:column;
        }

        .np-sticky-head {
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:5px;
        }

        .np-drag {
            cursor:grab;
            touch-action:none;
            flex:1;
            padding:6px;
            font-size:17px;
            border:0;
            background:transparent;
        }

        .np-sticky button {
            color:#393939;
        }

        .np-remove {
            background:transparent;
            border:0;
            font-size:17px;
            cursor:pointer;
            padding:4px 7px;
        }

        #app#app .np-sticky textarea {
            min-height:0;
            flex:1;
            width:100%;
            resize:none;
            background:transparent!important;
            color:#292929!important;
            border:0!important;
            padding:7px;
            font:inherit;
            font-size:14px!important;
            line-height:1.5;
        }

        .np-glitter {
            background-image:
                radial-gradient(#FFFFFFCC 1px,transparent 2px);
            background-size:9px 11px;
        }

        .np-existing-media img {
            max-width:100%;
            display:block;
            margin:15px auto;
            border-radius:8px;
        }

        html[data-ec-theme="dark"] #app .np-board {
            background-color:#24262D;
            background-image:
                radial-gradient(#464A54 1px,transparent 1px);
        }

        html[data-ec-theme="dark"] #app#app .np-sticky textarea {
            color:#292929!important;
            background:transparent!important;
        }

        @media(max-width:600px) {
            .np-board {
                aspect-ratio:3/4;
                min-height:460px;
            }

            .np200-header h1 {
                font-size:25px;
            }

            .np-navigation {
                gap:6px;
            }
        }
    `;

    document.head.append(style);

    pageRegistry["notebook-studio"]={
        title:"Dijital Defter",

        render:()=>{
            const book=(db.notebooks||[]).find(
                n=>String(n.id)===String(state.activeNotebookId)
            );

            if(!book) {
                return `
                    <p>Önce bir defter seç.</p>
                    <button class="btn btn-light"
                        data-page-go="notebooks">
                        Defterlerim
                    </button>
                `;
            }

            return `
                <section class="np200" id="np200"
                    data-book="${esc(book.id)}">

                    <div class="np200-header">
                        <h1>${esc(book.title)}</h1>

                        <button class="btn btn-light" id="np200Back">
                            ← Defterlerim
                        </button>
                    </div>

                    <div class="np-navigation">
                        <button class="btn btn-light" id="npPrev">←</button>

                        <select id="npPage" aria-label="Sayfa numarası">
                            ${Array.from(
                                {length:200},(_,i)=>`
                                <option value="${i+1}">
                                    Sayfa ${i+1} / 200
                                </option>
                            `).join("")}
                        </select>

                        <button class="btn btn-light" id="npNext">→</button>
                    </div>

                    <article class="card">
                        <h3>Yapışkan not ekle</h3>

                        <div class="np-palette">
                            ${colors.map(([id,label,c])=>`
                                <button type="button"
                                    data-np-add="${id}"
                                    aria-label="${label} yapışkan not ekle"
                                    title="${label}"
                                    class="${id==="glitter"?"np-glitter":""}"
                                    style="background-color:${c}">
                                </button>
                            `).join("")}
                        </div>
                    </article>

                    <article class="np-paper">
                        <input id="np200Title"
                            maxlength="200"
                            placeholder="Sayfa başlığı">

                        <textarea id="np200Text"
                            maxlength="12000"
                            placeholder="Ders notlarını buraya yaz..."
                        ></textarea>

                        <div class="np-board" id="npBoard"></div>
                    </article>

                    <div class="np-existing-media"
                        id="npExistingMedia"></div>

                    <p id="np200Status">Yükleniyor...</p>

                    <button class="btn btn-primary"
                        id="np200Save">
                        Sayfayı kaydet
                    </button>
                </section>
            `;
        }
    };

    function mount(host) {
        const user=DB.currentUser?.id;
        const bookId=host.dataset.book;

        const board=host.querySelector("#npBoard");
        const select=host.querySelector("#npPage");
        const title=host.querySelector("#np200Title");
        const text=host.querySelector("#np200Text");
        const status=host.querySelector("#np200Status");
        const save=host.querySelector("#np200Save");
        const media=host.querySelector("#npExistingMedia");

        let number=1;
        let row=null;
        let notes=[];
        let dirty=false;
        let busy=false;
        let writable=false;

        host.addEventListener("edu:notebook-dirty",()=>{
            dirty=true;
        });

        const live=()=>host.isConnected &&
            DB.currentUser?.id===user;

        const clamp=(value,max)=>Math.max(0,
            Math.min(max,Number(value)||0)
        );

        function drawNotes() {
            board.querySelectorAll(".np-sticky")
                .forEach(el=>el.remove());

            notes.forEach((n,i)=>{
                const sticky=document.createElement("div");

                sticky.className="np-sticky"+
                    (n.color==="glitter"?" np-glitter":"");

                const c=colors.find(c=>c[0]===n.color)
                    ||colors[0];

                sticky.style.backgroundColor=c[2];

                sticky.innerHTML=`
                    <div class="np-sticky-head">
                        <button class="np-drag"
                            aria-label="Notu taşı">⠿</button>
                        <button class="np-remove"
                            aria-label="Notu kaldır">×</button>
                    </div>
                    <textarea maxlength="500"
                        aria-label="Yapışkan not"
                        placeholder="Notunu yaz..."></textarea>
                `;

                board.append(sticky);

                const input=sticky.querySelector("textarea");
                input.value=n.text||"";
                input.readOnly=!writable;

                function position() {
                    const maxX=Math.max(0,
                        100-sticky.offsetWidth/board.clientWidth*100
                    );

                    const maxY=Math.max(0,
                        100-sticky.offsetHeight/board.clientHeight*100
                    );

                    n.x=clamp(n.x,maxX);
                    n.y=clamp(n.y,maxY);

                    sticky.style.left=n.x+"%";
                    sticky.style.top=n.y+"%";
                }

                position();

                input.oninput=()=>{
                    n.text=input.value;
                    dirty=true;
                };

                const remove=sticky.querySelector(".np-remove");
                remove.disabled=!writable;

                remove.onclick=()=>{
                    if(!writable) return;
                    notes.splice(i,1);
                    dirty=true;
                    drawNotes();
                };

                const handle=sticky.querySelector(".np-drag");
                handle.disabled=!writable;

                let drag=null;

                handle.onpointerdown=e=>{
                    if(!writable || busy) return;

                    drag={
                        x:e.clientX,
                        y:e.clientY,
                        left:n.x,
                        top:n.y
                    };

                    handle.setPointerCapture(e.pointerId);
                };

                handle.onpointermove=e=>{
                    if(!drag) return;

                    n.x=drag.left+
                        (e.clientX-drag.x)/board.clientWidth*100;

                    n.y=drag.top+
                        (e.clientY-drag.y)/board.clientHeight*100;

                    position();
                    dirty=true;
                };

                handle.onpointerup=()=>drag=null;
                handle.onpointercancel=()=>drag=null;
            });
        }

        async function openPage(n) {
            if(busy) return;

            busy=true;
            writable=false;
            number=n;
            select.value=String(n);

            title.disabled=true;
            text.disabled=true;
            save.disabled=true;
            select.disabled=true;

            host.dispatchEvent(new CustomEvent(
            "edu:notebook-reset",{bubbles:true}
        ));

        status.textContent="Sayfa yükleniyor...";

            row=null;
            notes=[];
            title.value="";
            text.value="";
            board.replaceChildren();
            media.replaceChildren();

            try {
                const {data,error}=await supabaseClient
                    .from("notebook_pages")
                    .select("*")
                    .eq("notebook_id",bookId)
                    .eq("page_number",number)
                    .maybeSingle();

                if(error) throw error;
                if(!live()) return;

                row=data;
                writable=!row || row.author_id===user;

                title.value=row?.title||"";
                text.value=row?.content_text||"";

                notes=Array.isArray(row?.sticky_notes)
                    ? row.sticky_notes.map(n=>({
                        color:n.color,
                        x:Number(n.x)||0,
                        y:Number(n.y)||0,
                        text:String(n.text||"").slice(0,500)
                    }))
                    : [];

                title.disabled=!writable;
                text.disabled=!writable;
                save.disabled=!writable;

                drawNotes();
                dirty=false;

                host.dispatchEvent(new CustomEvent(
                    "edu:notebook-page",{
                        bubbles:true,
                        detail:{row,bookId,number,writable}
                    }
                ));

                status.textContent=writable
                    ? row
                        ?"Sayfa kaydedilmiş."
                        :"Boş sayfa. Yazmaya başlayabilirsin."
                    :"Bu sayfa başka bir kullanıcıya ait.";

                if(String(row?.sketch_image_url||"")
                    .startsWith("data:image/png;base64,")) {
                    const img=new Image();
                    img.src=row.sketch_image_url;
                    img.alt="Kayıtlı el çizimi";
                    media.append(img);
                }

                if(row?.image_url &&
                    typeof getSecureImageUrl==="function") {

                    const url=await getSecureImageUrl(row.image_url);

                    if(url && live()) {
                        const img=new Image();
                        img.src=url;
                        img.alt="Kayıtlı görsel";
                        media.append(img);
                    }
                }

            } catch(err) {
                if(live()) status.textContent=err.message;
            } finally {
                busy=false;
                select.disabled=false;
            }
        }

        function changePage(n) {
            if(busy || n<1 || n>200) return;

            if(dirty && !confirm(
                "Kaydedilmemiş değişiklikler var. Sayfa değiştirilsin mi?"
            )) {
                select.value=String(number);
                return;
            }

            void openPage(n);
        }

        select.onchange=()=>changePage(Number(select.value));

        host.querySelector("#npPrev").onclick=()=>
            changePage(number-1);

        host.querySelector("#npNext").onclick=()=>
            changePage(number+1);

        title.oninput=text.oninput=()=>dirty=true;

        host.querySelectorAll("[data-np-add]").forEach(b=>{
            b.onclick=()=>{
                if(!writable || busy) return;

                if(notes.length>=30) {
                    return showToast("Bir sayfada en fazla 30 yapışkan not olabilir.");
                }

                notes.push({
                    color:b.dataset.npAdd,
                    text:"",
                    x:5+notes.length%3*30,
                    y:5+Math.floor(notes.length/3)*12
                });

                dirty=true;
                drawNotes();
            };
        });

        save.onclick=async()=>{
            if(!live() || !writable || busy) return;

            busy=true;
            save.disabled=true;
            status.textContent="Kaydediliyor...";

            const payload={
                title:title.value.trim()||"Sayfa "+number,
                content_text:text.value,
                sticky_notes:notes
            };

            try {
                const accepted=host.dispatchEvent(
                    new CustomEvent("edu:notebook-before-save",{
                        bubbles:true,
                        cancelable:true,
                        detail:{payload}
                    })
                );

                if(!accepted) {
                    throw new Error("Sayfa eklerini kontrol edin.");
                }
                let result;

                if(row) {
                    result=await supabaseClient
                        .from("notebook_pages")
                        .update(payload)
                        .eq("id",row.id)
                        .eq("author_id",user)
                        .select("*")
                        .single();

                } else {
                    result=await supabaseClient
                        .from("notebook_pages")
                        .insert({
                            ...payload,
                            notebook_id:bookId,
                            page_number:number,
                            author_id:user,
                            author_name:DB.currentProfile?.full_name
                                ||state.userName
                        })
                        .select("*")
                        .single();
                }

                if(result.error) throw result.error;

                row=result.data;
                dirty=false;

                host.dispatchEvent(new CustomEvent(
                    "edu:notebook-page",{
                        bubbles:true,
                        detail:{row,bookId,number,writable}
                    }
                ));
                status.textContent="Sayfa başarıyla kaydedildi.";
                showToast("Defterin kaydedildi.");

            } catch(err) {
                status.textContent=err.message;
            } finally {
                busy=false;
                save.disabled=!writable;
            }
        };

        host.querySelector("#np200Back").onclick=()=>{
            if(busy) return;

            if(dirty&&!confirm(
                "Kaydedilmemiş değişiklikler var. Çıkılsın mı?"
            )) return;

            state.page="notebooks";
            renderApp();
        };

        void openPage(1);
    }

    const previous=renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);

        const host=document.getElementById("np200");

        if(host && DB.currentUser) mount(host);

        return result;
    };
})();
