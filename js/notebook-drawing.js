(() => {
    "use strict";

    let current=null;
    const palette=[
        "#252525",
        "#355EAA",
        "#BE4040",
        "#347B50",
        "#854BB3",
        "#E5BC38"
    ];

    const style=document.createElement("style");

    style.textContent=`
        #app .np-board {
            aspect-ratio:3/4;
            min-height:0;
            max-width:760px;
            width:100%;
            margin:auto;
        }

        .np-drawing-toolbar {
            display:flex;
            flex-wrap:wrap;
            gap:9px;
            padding:16px;
            background:var(--surface);
            border:1px solid var(--line);
            border-radius:12px;
        }

        .np-drawing-toolbar button.active {
            outline:2px solid #6484B3;
            background:var(--primary-soft)!important;
            color:var(--text)!important;
        }

        .np-drawing-colors {
            display:flex;
            flex-wrap:wrap;
            gap:12px;
            padding:10px 0;
            flex:1 1 100%;
        }

        .np-drawing-colors button {
            width:32px;
            height:32px;
            border-radius:50%;
            border:2px solid transparent;
            cursor:pointer;
        }

        .np-drawing-colors button.active {
            outline:2px solid var(--muted);
            outline-offset:3px;
        }

        #npDrawCanvas {
            position:absolute;
            inset:0;
            width:100%;
            height:100%;
            z-index:3;
            background:transparent;
            touch-action:none;
            pointer-events:none;
        }

        .np-drawing-width {
            display:flex;
            gap:12px;
            align-items:center;
            flex:1 1 100%;
            font-size:14px;
        }

        .np-drawing-width input {
            max-width:160px;
        }

        .np-video-field {
            width:100%;
            border:1px solid var(--line);
            border-radius:9px;
            padding:13px;
            color:var(--text);
            background:var(--surface);
        }

        #npExistingMedia img[alt="Kayıtlı el çizimi"] {
            display:none;
        }

        @media(max-width:600px) {
            .np-drawing-toolbar {
                padding:12px;
                gap:8px;
            }
        }
    `;

    document.head.append(style);

    function stopVoice() {
        if("speechSynthesis" in window) {
            speechSynthesis.cancel();
        }
    }

    function speak(c) {
        if(!("speechSynthesis" in window)) {
            return showToast("Cihaz seslendirmeyi desteklemiyor.");
        }

        const text=[
            c.host.querySelector("#np200Title").value,
            c.host.querySelector("#np200Text").value,
            ...[...c.host.querySelectorAll(".np-sticky textarea")]
                .map(t=>t.value)
        ].filter(Boolean).join(". ");

        if(!text.trim()) {
            return showToast("Seslendirilecek not bulunmuyor.");
        }

        const voice=speechSynthesis.getVoices().find(v=>
            v.lang.toLowerCase().startsWith("tr")
            && v.localService
        );

        if(!voice) {
            return showToast("Türkçe cihaz sesi bulunamadı.");
        }

        stopVoice();

        const chunks=text.match(/.{1,200}(\s|$)|.{1,200}/gs)||[];

        chunks.forEach(part=>{
            const speech=new SpeechSynthesisUtterance(part);

            speech.lang="tr-TR";
            speech.voice=voice;
            speech.rate=.95;

            speechSynthesis.speak(speech);
        });
    }

    function reset() {
        stopVoice();

        if(current) {
            current.toolbar.remove();
            current.canvas.remove();
        }

        current=null;
    }

    document.addEventListener("edu:notebook-reset",reset);

    document.addEventListener("edu:notebook-page",e=>{
        const host=e.target;
        const {row,number,writable}=e.detail;

        if(current &&
            current.host===host &&
            current.number===number) {

            current.changed=false;
            current.videoChanged=false;
            return;
        }

        reset();

        const board=host.querySelector("#npBoard");

        const toolbar=document.createElement("div");
        toolbar.className="np-drawing-toolbar";

        toolbar.innerHTML=`
            <button class="btn btn-light active"
                data-np-tool="move">Taşı</button>

            <button class="btn btn-light"
                data-np-tool="pen">Kalem</button>

            <button class="btn btn-light"
                data-np-tool="marker">Fosforlu</button>

            <button class="btn btn-light"
                data-np-tool="eraser">Silgi</button>

            <button class="btn btn-light"
                id="npUndo">Geri al</button>

            <button class="btn btn-light"
                id="npClear">Temizle</button>

            <div class="np-drawing-colors">
                ${palette.map((color,i)=>`
                    <button type="button"
                        data-np-ink="${color}"
                        aria-label="Kalem rengi ${i+1}"
                        style="background-color:${color}">
                    </button>
                `).join("")}
            </div>

            <label class="np-drawing-width">
                Kalınlık

                <input type="range" id="npBrush"
                    min="2" max="30" value="5">
            </label>

            <input type="url" id="npVideo"
                class="np-video-field"
                placeholder="YouTube video bağlantısı">

            <button class="btn btn-primary"
                id="npSpeak">Notumu seslendir</button>

            <button class="btn btn-light"
                id="npStopSpeech">Sesi durdur</button>
        `;

        host.querySelector(".np-paper")
            .insertAdjacentElement("beforebegin",toolbar);

        const canvas=document.createElement("canvas");

        canvas.id="npDrawCanvas";
        canvas.width=750;
        canvas.height=1000;

        board.append(canvas);

        const pen=canvas.getContext("2d");

        if(!pen) return;

        const undo=[];

        const video=toolbar.querySelector("#npVideo");
        video.value=row?.youtube_url||"";

        let tool="move";
        let ink=palette[0];
        let drawing=false;
        let last=null;

        const c={
            host,
            number,
            writable,
            toolbar,
            canvas,
            video,
            changed:false,
            videoChanged:false,
            ready:true
        };

        current=c;

        function dirty() {
            c.changed=true;

            host.dispatchEvent(new CustomEvent(
                "edu:notebook-dirty",{bubbles:true}
            ));
        }

        function snapshot() {
            undo.push(pen.getImageData(
                0,0,canvas.width,canvas.height
            ));

            if(undo.length>5) undo.shift();
        }

        function point(e) {
            const rect=canvas.getBoundingClientRect();

            return {
                x:(e.clientX-rect.left)*
                    canvas.width/rect.width,

                y:(e.clientY-rect.top)*
                    canvas.height/rect.height
            };
        }

        function stroke(a,b) {
            pen.lineWidth=Number(
                toolbar.querySelector("#npBrush").value
            );

            if(tool==="marker") pen.lineWidth*=3;
            if(tool==="eraser") pen.lineWidth*=3;

            pen.lineCap="round";
            pen.lineJoin="round";

            pen.globalAlpha=tool==="marker"?.3:1;

            pen.globalCompositeOperation=
                tool==="eraser"
                    ?"destination-out"
                    :"source-over";

            pen.strokeStyle=ink;

            pen.beginPath();
            pen.moveTo(a.x,a.y);
            pen.lineTo(b.x,b.y);
            pen.stroke();

            pen.globalAlpha=1;
            pen.globalCompositeOperation="source-over";
        }

        if(String(row?.sketch_image_url||"")
            .startsWith("data:image/png;base64,")) {

            c.ready=false;

            const image=new Image();

            image.onload=()=>{
                if(current!==c) return;

                const scale=Math.min(
                    canvas.width/image.width,
                    canvas.height/image.height
                );

                pen.drawImage(
                    image,0,0,
                    image.width*scale,
                    image.height*scale
                );

                c.ready=true;
            };

            image.onerror=()=>{
                c.ready=true;
                showToast("Önceki çizim görüntülenemedi.");
            };

            image.src=row.sketch_image_url;
        }

        toolbar.querySelectorAll("[data-np-tool]").forEach(b=>{
            b.disabled=!writable;

            b.onclick=()=>{
                tool=b.dataset.npTool;

                canvas.style.pointerEvents=
                    tool==="move"?"none":"auto";

                toolbar.querySelectorAll("[data-np-tool]")
                    .forEach(x=>x.classList.toggle(
                        "active",x===b
                    ));
            };
        });

        toolbar.querySelectorAll("[data-np-ink]").forEach(b=>{
            b.disabled=!writable;

            b.onclick=()=>{
                ink=b.dataset.npInk;

                toolbar.querySelectorAll("[data-np-ink]")
                    .forEach(x=>x.classList.toggle(
                        "active",x===b
                    ));
            };
        });

        canvas.onpointerdown=e=>{
            if(!writable || !c.ready || tool==="move" ||
                host.querySelector("#np200Save").disabled) return;

            e.preventDefault();

            snapshot();
            drawing=true;
            last=point(e);

            canvas.setPointerCapture(e.pointerId);

            stroke(last,{
                x:last.x+.1,
                y:last.y+.1
            });
        };

        canvas.onpointermove=e=>{
            if(!drawing) return;

            const next=point(e);

            stroke(last,next);
            last=next;
        };

        function finish() {
            if(drawing) dirty();
            drawing=false;
            last=null;
        }

        canvas.onpointerup=finish;
        canvas.onpointercancel=finish;

        const undoBtn=toolbar.querySelector("#npUndo");
        const clearBtn=toolbar.querySelector("#npClear");

        undoBtn.disabled=!writable;
        clearBtn.disabled=!writable;

        undoBtn.onclick=()=>{
            if(!undo.length) return;

            pen.putImageData(undo.pop(),0,0);
            dirty();
        };

        clearBtn.onclick=()=>{
            if(!confirm("Sayfadaki kalem çizimleri temizlensin mi?")) return;

            snapshot();
            pen.clearRect(0,0,canvas.width,canvas.height);
            dirty();
        };

        video.readOnly=!writable;

        video.oninput=()=>{
            c.videoChanged=true;

            host.dispatchEvent(new CustomEvent(
                "edu:notebook-dirty",{bubbles:true}
            ));
        };

        toolbar.querySelector("#npSpeak").onclick=()=>speak(c);

        toolbar.querySelector("#npStopSpeech").onclick=stopVoice;
    });

    document.addEventListener("edu:notebook-before-save",e=>{
        const c=current;

        if(!c||c.host!==e.target) return;

        const payload=e.detail.payload;

        if(c.changed) {
            const pen=c.canvas.getContext("2d");

            const pixels=pen.getImageData(
                0,0,c.canvas.width,c.canvas.height
            ).data;

            let hasInk=false;

            for(let i=3;i<pixels.length;i+=4) {
                if(pixels[i]) {
                    hasInk=true;
                    break;
                }
            }

            payload.sketch_image_url=hasInk
                ?c.canvas.toDataURL("image/png")
                :null;
        }

        if(c.videoChanged) {
            const value=c.video.value.trim();

            if(!value) {
                payload.youtube_url=null;
                return;
            }

            try {
                const url=new URL(value);

                const allowed=[
                    "youtube.com",
                    "www.youtube.com",
                    "m.youtube.com",
                    "youtu.be"
                ];

                if(url.protocol!=="https:"||
                    !allowed.includes(url.hostname)) {
                    throw new Error("Geçersiz video");
                }

                const id=extractYouTubeId(value);

                if(!id) throw new Error("Video bulunamadı");

                payload.youtube_url=
                    "https://www.youtube.com/watch?v="+id;

            } catch {
                showToast("Geçerli bir YouTube bağlantısı gir.");
                e.preventDefault();
            }
        }
    });

    setInterval(()=>{
        if(current&&!current.host.isConnected) reset();
    },500);

    window.addEventListener("pagehide",reset);
})();
