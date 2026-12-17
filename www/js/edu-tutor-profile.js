(() => {
    "use strict";

    const table = "edu_tutor_profiles";
    const bucket = "educoach-tutor-photos";
    const esc = escapeHtml;

    const fields = [
        ["occupation","Öğrencilik / çalışma durumu",
         "Örn: Üniversite öğrencisi",150],

        ["education","Üniversite ve bölüm",
         "Örn: İstanbul Üniversitesi — Matematik",500],

        ["achievements","Dereceler ve başarılar",
         "Sınav derecelerin, sertifikaların...",1000],

        ["experience","Deneyim",
         "Öğretmenlik ve özel ders deneyimin...",1000],

        ["biography","Kendini tanıt",
         "Öğrencilerin seni biraz daha yakından tanısın.",3000]
    ];

    const style = document.createElement("style");

    style.textContent = `
        .ect-profile,.ect-dialog {
            --ect-bg:#ffffff;
            --ect-soft:#f2edf9;
            --ect-text:#292137;
            --ect-muted:#70667e;
            --ect-accent:var(--ec-primary,#35233F);
            --ect-border:#e4deed;
            color:var(--ect-text);
            font-family:"DM Sans",sans-serif;
        }

        .ect-profile {
            max-width:1050px;
            margin:0 auto 24px;
        }

        .ect-hero {
            display:flex;
            align-items:center;
            gap:24px;
            padding:30px;
            border-radius:26px;
            background:linear-gradient(
                135deg,var(--ec-hero,#35233F),var(--ec-hero-end,#65456E)
            );
            color:#fff;
            margin-bottom:22px;
        }

        .ect-hero h1 {
            font-family:"Plus Jakarta Sans",sans-serif;
            font-size:32px;
            letter-spacing:-1px;
            margin:0 0 7px;
        }

        .ect-hero p {
            margin:6px 0;
            line-height:1.5;
        }

        .ect-avatar {
            width:108px;
            height:108px;
            flex:none;
            position:relative;
            border-radius:50%;
            display:grid;
            place-items:center;
            overflow:hidden;
            background:var(--ec-soft,#E9DDFF);
            color:var(--ec-ink,#35233F);
            font-size:32px;
            font-weight:700;
            border:5px solid rgba(255,255,255,.8);
        }

        .ect-avatar img {
            position:absolute;
            inset:0;
            width:100%;
            height:100%;
            object-fit:cover;
        }

        .ect-avatar img[hidden] {
            display:none!important;
        }

        .ect-panel {
            background:var(--ect-bg);
            padding:28px;
            border:1px solid var(--ect-border);
            border-radius:24px;
            margin-bottom:18px;
        }

        .ect-panel h2 {
            font-size:21px;
            letter-spacing:-.4px;
            margin:0 0 20px;
        }

        .ect-fields {
            display:grid;
            grid-template-columns:1fr 1fr;
            gap:20px;
        }

        .ect-field {
            display:flex;
            flex-direction:column;
            gap:9px;
        }

        .ect-full {
            grid-column:1/-1;
        }

        .ect-field label {
            font-size:14px;
            font-weight:700;
        }

        .ect-field input,
        .ect-field textarea {
            width:100%;
            min-width:0;
            box-sizing:border-box;
            padding:14px 16px;
            font:inherit;
            font-size:16px;
            border:1px solid var(--ect-border);
            border-radius:13px;
            background:var(--ect-soft);
            color:var(--ect-text);
            outline:none;
        }

        .ect-field textarea {
            min-height:110px;
            resize:vertical;
        }

        .ect-field input:focus,
        .ect-field textarea:focus {
            border-color:var(--ect-accent);
            box-shadow:0 0 0 3px #7652ad22;
        }

        .ect-btn {
            min-height:50px;
            border-radius:14px;
            padding:12px 20px;
            font:inherit;
            font-size:15px;
            font-weight:700;
            cursor:pointer;
            border:1px solid var(--ect-border);
            background:var(--ect-soft);
            color:var(--ect-text);
        }

        .ect-primary {
            background:var(--ec-primary,#35233F);
            border-color:var(--ec-primary,#35233F);
            color:white;
        }

        .ect-btn:disabled {
            opacity:.55;
            cursor:wait;
        }

        .ect-actions {
            display:flex;
            flex-wrap:wrap;
            gap:10px;
            margin-top:18px;
        }

        .ect-caption {
            color:var(--ect-muted);
            font-size:14px;
            line-height:1.6;
        }

        .ect-status {
            display:inline-flex;
            padding:7px 13px;
            border-radius:30px;
            background:var(--ec-soft,#E9DDFF);
            color:var(--ec-ink,#35233F);
            font-size:13px;
            font-weight:700;
        }

        .ect-publish {
            display:flex;
            gap:12px;
            align-items:flex-start;
            padding:18px;
            background:var(--ect-soft);
            border-radius:14px;
        }

        .ect-publish input {
            appearance:auto;
            width:22px;
            height:22px;
            accent-color:var(--ec-primary,#35233F);
            flex:none;
        }

        .ect-dialog {
            width:min(620px,calc(100% - 28px));
            max-height:88dvh;
            overflow:auto;
            border:1px solid var(--ect-border);
            border-radius:26px;
            background:var(--ect-bg);
            padding:22px;
            box-sizing:border-box;
        }

        .ect-dialog::backdrop {
            background:#191322aa;
            backdrop-filter:blur(5px);
        }

        .ect-info {
            padding:16px 0;
            border-bottom:1px solid var(--ect-border);
        }

        .ect-info p {
            white-space:pre-wrap;
            overflow-wrap:anywhere;
            margin:8px 0 0;
            line-height:1.7;
        }

        .ect-listing {
            padding:14px;
            background:var(--ect-soft);
            border-radius:14px;
            margin:10px 0;
        }

        html[data-ec-theme="dark"] .ect-profile,
        html[data-ec-theme="dark"] .ect-dialog,
        body.dark .ect-profile,
        body.dark .ect-dialog {
            --ect-bg:#211d2a;
            --ect-soft:#30283d;
            --ect-text:#f2edf8;
            --ect-muted:#bdb2cb;
            --ect-border:#43394f;
            --ect-accent:#bf9be8;
        }

        @media(max-width:650px) {
            .ect-fields {
                grid-template-columns:1fr;
            }

            .ect-hero {
                padding:22px 16px;
                gap:14px;
                border-radius:22px;
            }

            .ect-hero h1 {
                font-size:23px;
            }

            .ect-avatar {
                width:76px;
                height:76px;
                font-size:24px;
            }

            .ect-panel {
                padding:19px;
            }

            .ect-actions .ect-btn {
                flex:1 1 140px;
            }
        }
    `;

    document.head.append(style);

    function avatar(name) {
        const letters = String(name || "E")
            .trim().slice(0,2).toLocaleUpperCase("tr-TR");

        return `
            <div class="ect-avatar">
                ${esc(letters)}
                <img alt="Eğitmen profil fotoğrafı" hidden>
            </div>
        `;
    }

    async function loadPhoto(root,path) {
        if(!path) return;

        const {data,error} = await supabaseClient
            .storage.from(bucket)
            .createSignedUrl(path,300);

        const img = root.querySelector(".ect-avatar img");

        if(!error && img && data?.signedUrl) {
            img.src = data.signedUrl;
            img.hidden = false;
        }
    }

    function getListings(uid) {
        return (db.tutoringListings || []).filter(x =>
            String(x.teacherId || x.teacher_id || x.user_id)
                === String(uid)
        );
    }

    async function openProfile(p,preview=false,file=null) {
        document.getElementById("ectDialog")?.close();

        const dialog = document.createElement("dialog");

        dialog.id = "ectDialog";
        dialog.className = "ect-dialog";

        const listings = getListings(p.user_id);

        dialog.innerHTML = `
            <div class="ect-actions"
                 style="justify-content:space-between;margin:0 0 16px">
                <strong>
                    ${preview?"Profil önizleme":"Eğitmen profili"}
                </strong>
                <button type="button" class="ect-btn"
                    data-ect-close>Kapat</button>
            </div>

            <div class="ect-hero">
                ${avatar(p.full_name)}
                <div>
                    <h1>${esc(p.full_name)}</h1>
                    <p>${esc([
                        p.age ? p.age+" yaş" : "",
                        p.occupation
                    ].filter(Boolean).join(" · "))}</p>
                </div>
            </div>

            ${[
                ["Hakkımda",p.biography],
                ["Eğitimim",p.education],
                ["Derecelerim ve başarılarım",p.achievements],
                ["Deneyimim",p.experience]
            ].filter(x=>x[1]).map(([label,value])=>`
                <div class="ect-info">
                    <strong>${label}</strong>
                    <p>${esc(value)}</p>
                </div>
            `).join("")}

            <p class="ect-caption">
                Eğitim ve deneyim bilgileri eğitmenin kendi beyanıdır.
            </p>

            ${listings.length?`
                <h2>Özel ders ilanları</h2>
                ${listings.map(item=>`
                    <div class="ect-listing">
                        <strong>${esc(item.subject || item.branch || "")}</strong>
                        <p>${esc(item.level || item.grade_level || "")}</p>
                        <strong>${esc(item.price ||
                            (item.hourly_rate+" TL / saat"))}</strong>
                    </div>
                `).join("")}
            `:""}

            ${!preview?`
                <button class="ect-btn ect-primary"
                    style="width:100%;margin-top:16px"
                    data-ect-message>
                    Mesaj gönder
                </button>
            `:""}
        `;

        document.body.append(dialog);

        let blobUrl = null;

        dialog.addEventListener("close",()=>{
            if(blobUrl) URL.revokeObjectURL(blobUrl);
            dialog.remove();
        },{once:true});

        dialog.querySelector("[data-ect-close]").onclick =
            () => dialog.close();

        const message = dialog.querySelector("[data-ect-message]");

        if(message) {
            message.onclick = () => {
                state.activeChatUserId = p.user_id;
                state.activeChatUserName = p.full_name;
                dialog.close();
                state.page = "messages";
                renderApp();
            };
        }

        dialog.showModal();

        if(file) {
            blobUrl = URL.createObjectURL(file);
            const img = dialog.querySelector("img");
            img.src = blobUrl;
            img.hidden = false;
        } else {
            await loadPhoto(dialog,p.photo_path);
        }
    }

    async function mountEditor(root,uid) {
        const {data,error} = await supabaseClient
            .from(table)
            .select("*")
            .eq("user_id",uid)
            .maybeSingle();

        if(!root.isConnected || DB.currentUser?.id!==uid) return;

        if(error) {
            root.textContent =
                "Eğitmen profili yüklenemedi: "+error.message;
            return;
        }

        const p = data || {};

        const name = DB.currentProfile?.full_name
            || state.userName || "";

        root.innerHTML = `
            <div class="ect-hero">
                ${avatar(name)}
                <div>
                    <span class="ect-status">
                        ${p.published?"Profil yayında":"Profil taslağı"}
                    </span>
                    <h1>${esc(name)}</h1>
                    <p>Kendi eğitmen profilini oluştur.</p>
                </div>
            </div>

            <form id="ectForm">

                <section class="ect-panel">
                    <h2>Profil fotoğrafın</h2>

                    <div class="ect-field">
                        <input type="file" id="ectPhoto"
                            accept="image/jpeg,image/png,image/webp">
                        <span class="ect-caption">
                            JPG, PNG veya WEBP. En fazla 3 MB.
                        </span>
                    </div>

                    ${p.photo_path?`
                        <label class="ect-publish"
                            style="margin-top:12px">
                            <input type="checkbox" id="ectRemovePhoto">
                            Fotoğrafımı kaldır
                        </label>
                    `:""}
                </section>

                <section class="ect-panel">
                    <h2>Sen kimsin?</h2>

                    <div class="ect-fields">
                        <div class="ect-field">
                            <label>Ad soyad</label>
                            <input value="${esc(name)}" readonly>
                        </div>

                        <div class="ect-field">
                            <label for="ectAge">Yaş (isteğe bağlı)</label>
                            <input id="ectAge" type="number"
                                min="13" max="120"
                                value="${esc(p.age ?? "")}">
                        </div>

                        ${fields.map(([key,label,placeholder,max])=>`
                            <div class="ect-field
                                ${max>=1000?"ect-full":""}">
                                <label for="ect-${key}">${label}</label>
                                ${max<1000?`
                                    <input id="ect-${key}"
                                        maxlength="${max}"
                                        placeholder="${placeholder}"
                                        value="${esc(p[key] || "")}">
                                `:`
                                    <textarea id="ect-${key}"
                                        maxlength="${max}"
                                        placeholder="${placeholder}"
                                    >${esc(p[key] || "")}</textarea>
                                `}
                            </div>
                        `).join("")}
                    </div>
                </section>

                <section class="ect-panel">
                    <h2>Profil görünürlüğü</h2>

                    <label class="ect-publish">
                        <input id="ectPublished" type="checkbox"
                            ${p.published?"checked":""}>
                        <div>
                            <strong>Profilimi yayınla</strong>
                            <p class="ect-caption" style="margin:5px 0">
                                EduCoach kullanıcıları eğitmen profilini
                                inceleyebilir. Telefon ve e-posta bilgilerin
                                bu profilde gösterilmez.
                            </p>
                        </div>
                    </label>

                    <div class="ect-actions">
                        <button type="button" class="ect-btn"
                            id="ectPreview">
                            Önizle
                        </button>

                        <button type="submit"
                            class="ect-btn ect-primary">
                            Profilimi kaydet
                        </button>
                    </div>
                </section>
            </form>
        `;

        void loadPhoto(root,p.photo_path);

        const $ = id => root.querySelector("#"+id);
        const form = $("ectForm");

        function values() {
            return {
                user_id:uid,
                full_name:name,
                age:$("ectAge").value
                    ?Number($("ectAge").value):null,

                ...Object.fromEntries(fields.map(([key])=>[
                    key,$("ect-"+key).value.trim()
                ])),

                published:$("ectPublished").checked,
                photo_path:$("ectRemovePhoto")?.checked
                    ?null:p.photo_path || null
            };
        }

        function selectedFile() {
            const file = $("ectPhoto").files[0];

            if(!file) return null;

            if(!["image/jpeg","image/png","image/webp"]
                .includes(file.type)) {
                throw new Error("Geçerli bir resim seç.");
            }

            if(file.size>3145728) {
                throw new Error("Fotoğraf en fazla 3 MB olabilir.");
            }

            return file;
        }

        $("ectPreview").onclick = () => {
            if(!form.reportValidity()) return;

            try {
                void openProfile(values(),true,selectedFile());
            } catch(err) {
                showToast(err.message);
            }
        };

        form.onsubmit = async e => {
            e.preventDefault();

            if(!form.reportValidity()) return;
            if(DB.currentUser?.id!==uid) return;

            const button = form.querySelector("[type=submit]");
            button.disabled = true;
            button.textContent = "Kaydediliyor...";

            try {
                const row = values();
                const file = selectedFile();

                if(row.published && !row.biography) {
                    throw new Error(
                        "Profilini yayınlamadan önce kendini tanıt."
                    );
                }

                if(file) {
                    const ext = {
                        "image/jpeg":"jpg",
                        "image/png":"png",
                        "image/webp":"webp"
                    }[file.type];

                    const path =
                        `${uid}/${crypto.randomUUID()}.${ext}`;

                    const result = await supabaseClient
                        .storage.from(bucket)
                        .upload(path,file,{
                            contentType:file.type,
                            upsert:false
                        });

                    if(result.error) throw result.error;

                    row.photo_path = path;
                }

                if(DB.currentUser?.id!==uid) return;

                const result = await supabaseClient
                    .from(table)
                    .upsert(row,{onConflict:"user_id"});

                if(result.error) throw result.error;

                if(p.photo_path &&
                   p.photo_path!==row.photo_path) {

                    const removed = await supabaseClient
                        .storage.from(bucket)
                        .remove([p.photo_path]);

                    if(removed.error) {
                        console.warn(
                            "Eski fotoğraf kaldırılamadı",
                            removed.error
                        );
                    }
                }

                if(DB.currentUser?.id!==uid) return;

                showToast(row.published?
                    "Profilin yayında!":
                    "Profil taslağın kaydedildi.");

                renderApp();

            } catch(err) {
                showToast("Kaydedilemedi: "+err.message);
            } finally {
                button.disabled = false;
                button.textContent = "Profilimi kaydet";
            }
        };
    }

    function addProfileButtons() {
        if(state.page!=="tutoring") return;
        if(!["student","parent","tutor_seeker"]
            .includes(state.role)) return;

        const buttons = content.querySelectorAll(
            "#tutoringCardsContainer [data-chat-with]," +
            ".tutor-card [data-chat-with]," +
            "[data-contact-tutor-id]"
        );

        buttons.forEach(original=>{
            if(original.dataset.ectLinked) return;

            const uid =
                original.dataset.chatWith ||
                original.dataset.contactTutorId;

            if(!uid) return;

            original.dataset.ectLinked = "1";

            const button = document.createElement("button");

            button.type = "button";
            button.className = "ect-btn";
            button.textContent = "Profili incele";

            button.onclick = async () => {
                button.disabled = true;

                try {
                    const {data,error} = await supabaseClient
                        .from(table)
                        .select("*")
                        .eq("user_id",uid)
                        .eq("published",true)
                        .maybeSingle();

                    if(error) throw error;

                    if(!data) {
                        return showToast(
                            "Eğitmen henüz profilini yayınlamamış."
                        );
                    }

                    if(button.isConnected) {
                        await openProfile(data);
                    }

                } catch(err) {
                    showToast(err.message);
                } finally {
                    button.disabled = false;
                }
            };

            original.before(button);
        });
    }

    let observer;

    const previous = renderApp;

    renderApp = function(...args) {
        observer?.disconnect();

        const result = previous.apply(this,args);

        if(state.role==="tutor" &&
           state.page==="notifications" &&
           DB.currentUser?.id) {

            const section = document.createElement("section");

            section.className = "ect-profile";
            section.textContent = "Profilin yükleniyor...";

            const academic = document
                .getElementById("ecAcademicSettings")
                ?.closest("article");

            if(academic) {
                academic.before(section);

                const details = document.createElement("details");
                details.className = "ect-profile ect-panel";
                details.innerHTML =
                    "<summary>Branşlarım ve sınıflarım</summary>";

                academic.before(details);
                details.append(academic);
            } else {
                content.prepend(section);
            }

            void mountEditor(section,DB.currentUser.id);
        }

        if(state.page==="tutoring" &&
           ["student","parent","tutor_seeker"]
               .includes(state.role)) {

            addProfileButtons();

            observer = new MutationObserver(addProfileButtons);

            observer.observe(content,{
                childList:true,
                subtree:true
            });
        }

        if(state.page==="tutoring") {
            pageTitle.textContent = "Özel Ders";
        }

        return result;
    };

    pageRegistry.tutoring.title = "Özel Ders";

})();
