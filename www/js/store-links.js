(() => {
    if (window.Capacitor?.isNativePlatform?.()) return;

    const stores = [
        {name:"App Store",url:""},
        {name:"Google Play",url:""}
    ];

    const landing = document.getElementById("landing");

    if (!landing || document.getElementById("ecStoreLinks")) return;

    const section = document.createElement("section");
    section.id = "ecStoreLinks";

    section.innerHTML = `
        <p style="font-size:15px;font-weight:600;margin-bottom:14px">
            EduCoach telefonunda ve tabletinde.
        </p>

        <div class="ec-store-buttons">
            ${stores.map(store => {
                const tag = store.url ? "a" : "div";

                return `
                    <${tag} class="ec-store-button"
                        ${store.url ? `href="${store.url}"` : ""}>
                        <small>${store.url ? "Şimdi indir" : "Yakında"}</small>
                        <strong>${store.name}</strong>
                    </${tag}>
                `;
            }).join("")}
        </div>
    `;

    const style = document.createElement("style");

    style.textContent = `
        #ecStoreLinks {
            margin-top:26px;
        }

        .ec-store-buttons {
            display:flex;
            gap:12px;
            flex-wrap:wrap;
        }

        .ec-store-button {
            display:flex;
            flex-direction:column;
            justify-content:center;
            background:#17191E;
            color:white;
            border-radius:12px;
            padding:11px 23px;
            min-width:145px;
            min-height:60px;
            text-decoration:none;
            transition:transform .2s ease;
        }

        a.ec-store-button:hover {
            transform:translateY(-3px);
        }

        .ec-store-button small {
            color:#C9CCD2;
            font-size:12px;
        }

        .ec-store-button strong {
            color:white;
            font-size:20px;
            font-weight:650;
        }

        @media(max-width:480px) {
            .ec-store-buttons {
                gap:8px;
            }

            .ec-store-button {
                flex:1;
                min-width:120px;
                padding:12px;
            }
        }
    `;

    document.head.append(style);

    const actions = landing.querySelector(
        ".ec-hero-actions,.hero-actions"
    );

    if (actions) {
        actions.after(section);
    } else {
        landing.prepend(section);
    }
})();
