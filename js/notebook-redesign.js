(() => {
    "use strict";

    const legacy = pageRegistry.notebooks.render;

    const palette = [
        "#415B79",
        "#846A91",
        "#527D70",
        "#B47872",
        "#AE8B58",
        "#65768D"
    ];

    const esc = value => escapeHtml(String(value ?? ""));

    function renderShelf() {

        const books = db.notebooks || [];

        const template = document.createElement("template");
        template.innerHTML = legacy();

        const form = template.content
            .querySelector("#createNotebookBtn")
            ?.closest("article");

        return `
            <section class="nb-shelf">

                <header class="nb-shelf-header">
                    <div>
                        <h1>Defterlerim</h1>
                        <p>${books.length} defter</p>
                    </div>
                </header>

                <details class="nb-create">
                    <summary>+ Yeni defter oluştur</summary>
                    ${form?.outerHTML || ""}
                </details>

                <div class="nb-shelf-grid">

                    ${books.map((book,i) => {

                        const color =
                            /^#[0-9a-f]{6}$/i.test(book.color || "")
                            ? book.color
                            : palette[i % palette.length];

                        return `
                            <article class="nb-shelf-item">

                                <button
                                    type="button"
                                    class="nb-cover"
                                    data-open-studio="${esc(book.id)}"
                                    style="--book-color:${color}">

                                    <span class="nb-spine"></span>

                                    <span class="nb-cover-brand">
                                        EDUCOACH
                                    </span>

                                    <span class="nb-cover-title">
                                        ${esc(book.title)}
                                    </span>

                                    <span class="nb-page-count">
                                        200 sayfa
                                    </span>

                                    <span class="nb-cover-footer">
                                        ${book.is_shared
                                            ? "Paylaşımlı"
                                            : "Kişisel defter"}
                                    </span>

                                </button>

                                <div class="nb-item-actions">

                                    <button
                                        type="button"
                                        data-open-studio="${esc(book.id)}">
                                        Defteri aç
                                    </button>

                                    ${book.owner_id === DB.currentUser?.id
                                        ? `<button
                                            type="button"
                                            data-delete-nb="${esc(book.id)}"
                                            aria-label="Defteri sil">
                                            Sil
                                        </button>`
                                        : ""}

                                </div>

                            </article>
                        `;
                    }).join("")}

                </div>

                ${books.length ? "" : `
                    <div class="nb-empty">
                        <h2>İlk defterini oluştur.</h2>
                        <p>Ders notların burada birikecek.</p>
                    </div>
                `}

                ${books.length ? `
                    <button class="nb-legacy-link"
                        data-page-go="notebook-legacy">
                        Önceki not görünümü
                    </button>
                ` : ""}

            </section>
        `;
    }

    pageRegistry.notebooks.render = renderShelf;

    pageRegistry["notebook-legacy"] = {
        title:"Kayıtlı notlar",
        render:() => `
            <button class="btn btn-light"
                data-page-go="notebooks">
                Defterlerime dön
            </button>
            ${legacy()}
        `
    };

    document.addEventListener("click", event => {

        const btn = event.target.closest(
            "[data-open-studio]"
        );

        if (!btn || state.page !== "notebooks") return;

        const id = btn.dataset.openStudio;

        const book = (db.notebooks || []).find(
            item => String(item.id) === id
        );

        if (!book) {
            showToast("Defter bulunamadı.");
            return;
        }

        if (!pageRegistry["notebook-studio"]) {
            showToast("Defter editörü yüklenemedi.");
            return;
        }

        state.activeNotebookId = book.id;
        state.page = "notebook-studio";

        renderApp();
        window.scrollTo(0,0);

    });

    document.addEventListener("click", event => {

        const btn = event.target.closest(
            ".nb-shelf [data-delete-nb]"
        );

        if (!btn) return;

        if (!confirm("Bu defteri silmek istediğine emin misin?")) {
            event.preventDefault();
            event.stopImmediatePropagation();
        }

    },true);

    const style = document.createElement("style");

    style.textContent = `
        .nb-shelf {
            max-width:1180px;
            margin:auto;
            display:grid;
            gap:25px;
        }

        .nb-shelf-header h1 {
            font-size:35px;
            letter-spacing:-1px;
            margin:0 0 8px;
        }

        .nb-shelf-header p {
            color:var(--muted);
            margin:0;
        }

        .nb-create {
            border:1px solid var(--line);
            border-radius:15px;
            overflow:hidden;
        }

        .nb-create summary {
            padding:19px;
            font-size:15px;
            font-weight:700;
            cursor:pointer;
        }

        .nb-create article {
            box-shadow:none!important;
            border:0!important;
        }

        .nb-shelf-grid {
            display:grid;
            grid-template-columns:repeat(
                auto-fill,minmax(170px,1fr)
            );
            gap:25px;
        }

        .nb-shelf-item {
            min-width:0;
            max-width:255px;
        }

        .nb-cover {
            width:100%;
            aspect-ratio:3/4;
            position:relative;
            display:flex;
            align-items:center;
            flex-direction:column;
            justify-content:center;
            gap:14px;
            padding:25px 18px 25px 28px;
            border:0;
            border-radius:5px 14px 14px 5px;
            color:#fff;
            background:var(--book-color);
            box-shadow:5px 7px 0 #AAADB4,
                       9px 12px 18px #00000018;
            overflow:hidden;
            cursor:pointer;
            transition:transform .2s ease;
            font-family:inherit;
        }

        .nb-cover:hover {
            transform:translateY(-5px);
        }

        .nb-cover:focus-visible {
            outline:3px solid currentColor;
            outline-offset:5px;
        }

        .nb-spine {
            position:absolute;
            inset:0 auto 0 0;
            width:15px;
            background:#00000020;
            border-right:1px solid #FFFFFF28;
        }

        .nb-cover-brand {
            position:absolute;
            top:22px;
            font-size:9px;
            letter-spacing:3px;
            color:#FFFFFFDD;
        }

        .nb-cover-title {
            font-family:Georgia,serif;
            font-size:clamp(17px,2vw,25px);
            overflow-wrap:anywhere;
            font-weight:600;
            text-align:center;
            border-bottom:1px solid #FFFFFF44;
            padding-bottom:12px;
        }

        .nb-page-count {
            font-size:12px;
            color:#FFFFFFDD;
        }

        .nb-cover-footer {
            position:absolute;
            bottom:20px;
            font-size:10px;
            letter-spacing:1px;
        }

        .nb-item-actions {
            display:flex;
            justify-content:space-between;
            align-items:center;
            padding-top:14px;
        }

        .nb-item-actions button,
        .nb-legacy-link {
            background:transparent;
            color:inherit;
            border:0;
            font:inherit;
            font-size:13px;
            font-weight:600;
            cursor:pointer;
            min-height:44px;
        }

        .nb-item-actions [data-delete-nb] {
            color:#BC6565;
        }

        .nb-empty {
            padding:25px 0;
        }

        .nb-empty p {
            color:var(--muted);
        }

        .nb-legacy-link {
            justify-self:start;
            color:var(--muted);
        }

        @media(max-width:600px) {
            .nb-shelf-grid {
                grid-template-columns:repeat(2,minmax(0,1fr));
                gap:16px;
            }

            .nb-shelf-header h1 {
                font-size:28px;
            }

            .nb-cover {
                padding:20px 10px 20px 20px;
            }

            .nb-cover-brand {
                font-size:8px;
                letter-spacing:2px;
            }

            .nb-cover-title {
                font-size:18px;
            }
        }

        @media(prefers-reduced-motion:reduce) {
            .nb-cover {
                transition:none;
            }

            .nb-cover:hover {
                transform:none;
            }
        }
    `;

    document.head.append(style);

})();
