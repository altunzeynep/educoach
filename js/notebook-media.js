(() => {
    "use strict";

    const bucket="educoach-notebook-media";
    const maxSize=15*1024*1024;

    let ctx=null;
    let recording=null;

    const style=document.createElement("style");

    style.textContent=`
        .npm-toolbar {
            display:flex;
            flex-wrap:wrap;
            gap:10px;
            padding:16px;
            background:var(--surface);
            border:1px solid var(--line);
            border-radius:14px;
        }

        .npm-toolbar button {
            flex:1 1 140px;
        }

        .npm-status {
            flex:1 1 100%;
            color:var(--muted);
            font-size:13px;
        }

        .npm-image {
            position:absolute;
            z-index:1;
            min-width:100px;
            overflow:hidden;
            border-radius:8px;
            background:var(--surface);
            border:1px solid var(--line);
            box-shadow:0 4px 12px #0002;
        }

        .npm-image img {
            display:block;
            width:100%;
            max-height:250px;
            object-fit:contain;
        }

        .npm-image-tools {
            display:flex;
            justify-content:space-between;
            background:var(--surface);
            gap:2px;
            padding:4px;
        }

        .npm-image-tools button {
            min-height:38px;
            min-width:30px;
            background:var(--surface);
            color:var(--text);
            border:0;
            border-radius:5px;
            cursor:pointer;
        }

        .npm-handle {
            flex:1;
            touch-action:none;
            cursor:grab!important;
        }

        .np-sticky {
            z-index:2;
        }

        .npm-audio {
            display:grid;
            gap:12px;
        }

        .npm-audio audio {
            width:100%;
            margin:12px 0;
        }

        .npm-audio-row {
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:12px;
        }

        @media(max-width:600px) {
            .npm-image img {
                max-height:180px;
            }
        }
    `;

    document.head.append(style);

    function live(c=ctx) {
        return !!c &&
            c===ctx &&
            c.host.isConnected &&
            DB.currentUser?.id===c.user;
    }

    function message(c,text) {
        if(live(c)) {
            c.toolbar.querySelector(".npm-status")
                .textContent=text;
        }
    }

    const extensions={
        "image/png":"png",
        "image/jpeg":"jpg",
        "image/webp":"webp",
        "audio/webm":"webm",
        "audio/ogg":"ogg",
        "audio/mp4":"m4a",
        "audio/mpeg":"mp3",
        "audio/wav":"wav"
    };

    async function upload(c,file,kind) {
        if(!live(c)||!c.writable||!c.page||c.uploading) return;

        let type=String(file.type||"").split(";")[0];

        if(type==="audio/x-wav") type="audio/wav";
        if(type==="audio/x-m4a") type="audio/mp4";
        if(type==="audio/mp3") type="audio/mpeg";

        if(!extensions[type] || !type.startsWith(kind+"/")) {
            return message(c,"Desteklenmeyen dosya türü.");
        }

        if(!file.size || file.size>maxSize) {
            return message(c,"Dosya 15 MB sınırını aşamaz.");
        }

        c.uploading=true;
        message(c,"Dosya yükleniyor...");

        const random=crypto.randomUUID();

        const path=[
            c.bookId,
            c.page.id,
            c.user,
            random+"."+extensions[type]
        ].join("/");

        let uploaded=false;

        try {
            const result=await supabaseClient.storage
                .from(bucket)
                .upload(path,file,{
                    contentType:type,
                    upsert:false
                });

            if(result.error) throw result.error;

            uploaded=true;

            if(DB.currentUser?.id!==c.user) {
                throw new Error("Hesap değişti.");
            }

            const {error}=await supabaseClient
                .from("notebook_page_media")
                .insert({
                    page_id:c.page.id,
                    uploader_id:c.user,
                    object_path:path,
                    media_type:kind,
                    label:String(
                        file.name ||
                        (kind==="image"?"Görsel":"Ses kaydı")
                    ).slice(0,200),
                    position_x:5,
                    position_y:5,
                    width_percent:40
                });

            if(error) throw error;

            uploaded=false;
            message(c,"Dosya sayfaya kaydedildi.");

            await refresh(c);

        } catch(err) {
            if(uploaded && DB.currentUser?.id===c.user) {
                try {
                    await supabaseClient.storage
                        .from(bucket)
                        .remove([path]);
                } catch {}
            }

            message(c,"Dosya eklenemedi: "+err.message);

        } finally {
            c.uploading=false;
        }
    }

    async function remove(c,item) {
        if(!live(c)||!c.writable) return;

        if(!confirm("Bu dosya sayfadan kaldırılsın mı?")) return;

        try {
            const removed=await supabaseClient.storage
                .from(bucket)
                .remove([item.object_path]);

            if(removed.error) throw removed.error;

            const {data,error}=await supabaseClient
                .from("notebook_page_media")
                .delete()
                .eq("id",item.id)
                .eq("uploader_id",c.user)
                .select("id");

            if(error||!data?.length) {
                throw new Error(error?.message||"Dosya kaldırılamadı.");
            }

            await refresh(c);

        } catch(err) {
            message(c,err.message);
        }
    }

    async function savePosition(c,item) {
        if(!live(c)||!c.writable) return;

        const {data,error}=await supabaseClient
            .from("notebook_page_media")
            .update({
                position_x:item.position_x,
                position_y:item.position_y,
                width_percent:item.width_percent
            })
            .eq("id",item.id)
            .eq("uploader_id",c.user)
            .select("id");

        if(error||!data?.length) {
            message(c,error?.message||"Konum kaydedilemedi.");
            await refresh(c);
        } else {
            message(c,"Görselin konumu kaydedildi.");
        }
    }

    function imageCard(c,item,url) {
        const el=document.createElement("div");
        el.className="npm-image";

        const tools=document.createElement("div");
        tools.className="npm-image-tools";

        const handle=document.createElement("button");
        handle.type="button";
        handle.className="npm-handle";
        handle.textContent="⠿";
        handle.setAttribute("aria-label","Görseli taşı");

        const img=new Image();
        img.src=url;
        img.alt=item.label||"Ders görseli";
        img.draggable=false;

        tools.append(handle);

        function position() {
            el.style.width=item.width_percent+"%";

            const maxX=Math.max(0,
                100-el.offsetWidth/c.board.clientWidth*100
            );

            const maxY=Math.max(0,
                100-el.offsetHeight/c.board.clientHeight*100
            );

            item.position_x=Math.max(0,Math.min(
                maxX,Number(item.position_x)||0
            ));

            item.position_y=Math.max(0,Math.min(
                maxY,Number(item.position_y)||0
            ));

            el.style.left=item.position_x+"%";
            el.style.top=item.position_y+"%";
        }

        if(c.writable && item.uploader_id===c.user) {
            [
                ["−","Görseli küçült",-10],
                ["+","Görseli büyüt",10]
            ].forEach(([label,aria,step])=>{
                const b=document.createElement("button");

                b.type="button";
                b.textContent=label;
                b.setAttribute("aria-label",aria);

                b.onclick=()=>{
                    item.width_percent=Math.max(15,Math.min(
                        90,Number(item.width_percent)+step
                    ));

                    position();

                    void savePosition(c,item);
                };

                tools.append(b);
            });

            const del=document.createElement("button");

            del.textContent="×";
            del.setAttribute("aria-label","Görseli kaldır");
            del.onclick=()=>remove(c,item);

            tools.append(del);

            let drag=null;

            handle.onpointerdown=e=>{
                drag={
                    x:e.clientX,
                    y:e.clientY,
                    left:Number(item.position_x),
                    top:Number(item.position_y)
                };

                handle.setPointerCapture(e.pointerId);
            };

            handle.onpointermove=e=>{
                if(!drag) return;

                item.position_x=drag.left+
                    (e.clientX-drag.x)/c.board.clientWidth*100;

                item.position_y=drag.top+
                    (e.clientY-drag.y)/c.board.clientHeight*100;

                position();
            };

            const finish=()=>{
                if(!drag) return;
                drag=null;
                void savePosition(c,item);
            };

            handle.onpointerup=finish;
            handle.onpointercancel=finish;

        } else {
            handle.disabled=true;
        }

        el.append(tools,img);
        c.board.append(el);

        img.onload=position;
        position();
    }

    function audioCard(c,item,url) {
        const card=document.createElement("article");
        card.className="card";

        const top=document.createElement("div");
        top.className="npm-audio-row";

        const label=document.createElement("strong");
        label.textContent=item.label||"Sesli not";

        top.append(label);

        if(c.writable && item.uploader_id===c.user) {
            const b=document.createElement("button");

            b.className="btn btn-light";
            b.textContent="Sil";
            b.onclick=()=>remove(c,item);

            top.append(b);
        }

        const audio=document.createElement("audio");
        audio.controls=true;
        audio.preload="metadata";
        audio.src=url;

        card.append(top,audio);

        c.audioPanel.append(card);
    }

    async function refresh(c) {
        if(!live(c)||!c.page) return;

        const token=++c.generation;

        const {data,error}=await supabaseClient
            .from("notebook_page_media")
            .select("*")
            .eq("page_id",c.page.id)
            .order("created_at");

        if(!live(c)||token!==c.generation) return;

        if(error) {
            message(c,error.message);
            return;
        }

        c.board.querySelectorAll(".npm-image")
            .forEach(el=>el.remove());

        c.audioPanel.replaceChildren();

        for(const item of data||[]) {
            const result=await supabaseClient.storage
                .from(bucket)
                .createSignedUrl(item.object_path,3600);

            if(!live(c)||token!==c.generation) return;

            if(result.error||!result.data?.signedUrl) {
                message(c,"Bir dosya görüntülenemedi.");
                continue;
            }

            if(item.media_type==="image") {
                imageCard(c,item,result.data.signedUrl);
            } else {
                audioCard(c,item,result.data.signedUrl);
            }
        }
    }

    async function record(c) {
        if(!live(c)||!c.page||!c.writable||c.uploading) return;

        if(recording) {
            recording.recorder.stop();
            return;
        }

        if(!navigator.mediaDevices?.getUserMedia ||
            !window.MediaRecorder) {
            return message(c,
                "Bu cihazda doğrudan ses kaydı desteklenmiyor."
            );
        }

        let stream;

        try {
            stream=await navigator.mediaDevices
                .getUserMedia({audio:true});

            if(!live(c)) {
                stream.getTracks().forEach(t=>t.stop());
                return;
            }

            const supported=[
                "audio/webm;codecs=opus",
                "audio/mp4",
                "audio/ogg"
            ].find(t=>MediaRecorder.isTypeSupported(t));

            const recorder=supported
                ?new MediaRecorder(stream,{mimeType:supported})
                :new MediaRecorder(stream);

            const chunks=[];
            const session={c,recorder,stream,cancelled:false};

            recording=session;

            recorder.ondataavailable=e=>{
                if(e.data.size) chunks.push(e.data);
            };

            recorder.onstop=()=>{
                clearTimeout(session.timer);
                stream.getTracks().forEach(t=>t.stop());

                if(recording===session) recording=null;

                if(!live(c)||session.cancelled) return;

                c.recordButton.textContent="● Ses kaydet";

                const type=(recorder.mimeType||chunks[0]?.type||
                    "audio/webm").split(";")[0];

                const blob=new Blob(chunks,{type});

                const file=new File(
                    [blob],
                    "Sesli-not-"+Date.now()+"."+
                    (extensions[type]||"webm"),
                    {type}
                );

                void upload(c,file,"audio");
            };

            recorder.onerror=()=>{
                session.cancelled=true;

                if(recorder.state!=="inactive") recorder.stop();

                message(c,"Ses kaydı sırasında hata oluştu.");
            };

            recorder.start(1000);

            c.recordButton.textContent="■ Kaydı bitir";

            message(c,"Mikrofon kaydediyor...");

            session.timer=setTimeout(()=>{
                if(recorder.state==="recording") recorder.stop();
            },300000);

        } catch(err) {
            stream?.getTracks().forEach(t=>t.stop());
            message(c,"Mikrofon açılamadı: "+err.message);
        }
    }

    function reset() {
        if(recording) {
            recording.cancelled=true;

            if(recording.recorder.state!=="inactive") {
                recording.recorder.stop();
            }

            recording.stream.getTracks().forEach(t=>t.stop());
            recording=null;
        }

        if(ctx) {
            ctx.toolbar.remove();
            ctx.audioPanel.remove();
        }

        ctx=null;
    }

    document.addEventListener("edu:notebook-reset",reset);

    document.addEventListener("edu:notebook-page",e=>{
        const host=e.target;
        const {row,bookId,writable}=e.detail;

        if(ctx && ctx.host===host &&
            ctx.page?.id && ctx.page.id===row?.id) return;

        reset();

        const toolbar=document.createElement("div");
        toolbar.className="npm-toolbar";

        toolbar.innerHTML=`
            <button type="button" class="btn btn-light"
                id="npmAddImage">+ Görsel ekle</button>

            <button type="button" class="btn btn-light"
                id="npmRecord">● Ses kaydet</button>

            <button type="button" class="btn btn-light"
                id="npmAddAudio">+ Ses dosyası</button>

            <input type="file" id="npmImageInput"
                accept="image/png,image/jpeg,image/webp" hidden>

            <input type="file" id="npmAudioInput"
                accept="audio/*" hidden>

            <span class="npm-status"></span>
        `;

        host.querySelector(".np-paper")
            .insertAdjacentElement("beforebegin",toolbar);

        const audioPanel=document.createElement("section");
        audioPanel.className="npm-audio";

        host.querySelector(".np-paper")
            .insertAdjacentElement("afterend",audioPanel);

        const c={
            host,
            toolbar,
            audioPanel,
            board:host.querySelector("#npBoard"),
            recordButton:toolbar.querySelector("#npmRecord"),
            page:row,
            bookId,
            writable,
            user:DB.currentUser.id,
            generation:0,
            uploading:false
        };

        ctx=c;

        const imageInput=toolbar.querySelector("#npmImageInput");
        const audioInput=toolbar.querySelector("#npmAudioInput");

        toolbar.querySelector("#npmAddImage").onclick=()=>
            imageInput.click();

        toolbar.querySelector("#npmAddAudio").onclick=()=>
            audioInput.click();

        c.recordButton.onclick=()=>record(c);

        imageInput.onchange=()=>{
            const file=imageInput.files[0];
            if(file) void upload(c,file,"image");
            imageInput.value="";
        };

        audioInput.onchange=()=>{
            const file=audioInput.files[0];
            if(file) void upload(c,file,"audio");
            audioInput.value="";
        };

        toolbar.querySelectorAll("button").forEach(b=>{
            b.disabled=!row||!writable;
        });

        if(!row) {
            message(c,"Görsel veya ses eklemek için önce sayfayı kaydet.");
        } else {
            void refresh(c);
        }
    });

    document.addEventListener("click",e=>{
        if(recording &&
            e.target.closest("#npPrev,#npNext,#np200Back,#npPage")) {
            e.preventDefault();
            e.stopImmediatePropagation();
            showToast("Önce ses kaydını bitir.");
        }
    },true);

    setInterval(()=>{
        if(ctx&&!live(ctx)) reset();
    },500);

    window.addEventListener("pagehide",reset);
})();
