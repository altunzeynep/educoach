(() => {
    "use strict";

    const style = document.createElement("style");

    style.textContent = `
      #app[data-ec-signature="true"],
      #app[data-ec-signature="true"] #content {
        --bg:#FAF9FD !important;
        --surface:#FFFFFF !important;
        --surface-2:#F2EBFC !important;
        --text:#231533 !important;
        --muted:#6F647C !important;
        --line:#E7DFF0 !important;
        --primary:#7846DC !important;
        --primary-dark:#6036B8 !important;
        --primary-soft:#E9DDFF !important;
        --accent:#7846DC !important;

        color:var(--text);
        background:var(--bg)!important;
        font-family:"DM Sans",sans-serif;
      }

      #app[data-ec-signature="true"] .app-main {
        background:var(--bg)!important;
      }

      #app[data-ec-signature="true"] .topbar {
        background:var(--surface)!important;
        color:var(--text)!important;
        border-bottom:1px solid var(--line)!important;
      }

      #app[data-ec-signature="true"] #pageTitle {
        font-family:"Plus Jakarta Sans",sans-serif!important;
        font-size:24px!important;
        font-weight:800!important;
        color:var(--text)!important;
      }

      #app[data-ec-signature="true"] .avatar,
      #app[data-ec-signature="true"] .mini-avatar {
        background:#E9DDFF!important;
        color:#6036B8!important;
      }

      #app[data-ec-signature="true"] #content {
        width:100%;
        max-width:1260px;
        margin:auto;
        padding:24px 28px 110px!important;
      }

      #app[data-ec-signature="true"] .ecpt-stage {
        background:transparent!important;
        box-shadow:none!important;
        border:0!important;
      }

      #app[data-ec-signature="true"] #content h1,
      #app[data-ec-signature="true"] #content h2,
      #app[data-ec-signature="true"] #content h3 {
        font-family:"Plus Jakarta Sans",sans-serif!important;
        color:var(--text);
        font-weight:750!important;
        letter-spacing:-.7px;
      }

      #app[data-ec-signature="true"] #content h1 {
        font-size:clamp(28px,3vw,40px)!important;
      }

      #app[data-ec-signature="true"] .ecpt-tabs {
        display:grid!important;
        grid-template-columns:repeat(3,minmax(0,1fr))!important;
        gap:8px!important;
        padding:7px!important;
        margin:12px 0 24px!important;
        background:var(--surface-2)!important;
        border-radius:18px!important;
        border:1px solid var(--line)!important;
      }

      #app[data-ec-signature="true"] [data-ecpt-tab] {
        padding:15px 12px!important;
        min-height:52px!important;
        font-size:15px!important;
        font-weight:700!important;
        border:0!important;
        border-radius:13px!important;
        background:transparent!important;
        color:var(--muted)!important;
      }

      #app[data-ec-signature="true"]
      [data-ecpt-tab="active"] {
        background:#7846DC!important;
        color:white!important;
        box-shadow:0 5px 15px #7846DC30!important;
      }

      #app[data-ec-signature="true"] .ecpt-hero,
      #app[data-ec-signature="true"] .ect-hero {
        background:linear-gradient(
            120deg,#231533 0%,#41236C 70%,#6541A1 100%
        )!important;

        color:#FFFFFF!important;
        border:0!important;
        border-radius:28px!important;
        padding:32px!important;
        min-height:190px;
        box-shadow:0 14px 35px #2315331A!important;
      }

      #app[data-ec-signature="true"] .ecpt-hero h1,
      #app[data-ec-signature="true"] .ecpt-hero h2,
      #app[data-ec-signature="true"] .ecpt-hero h3,
      #app[data-ec-signature="true"] .ect-hero h1 {
        color:white!important;
        font-size:clamp(25px,3vw,36px)!important;
      }

      #app[data-ec-signature="true"] .ecpt-hero p,
      #app[data-ec-signature="true"] .ect-hero p {
        color:#E2D5F8!important;
        font-size:16px!important;
      }

      #app[data-ec-signature="true"] .ecpt-hero [class*="avatar"],
      #app[data-ec-signature="true"] .ect-hero .ect-avatar {
        background:#FFFFFF20!important;
        color:white!important;
        border:2px solid #FFFFFF40!important;
      }

      #app[data-ec-signature="true"] .card,
      #app[data-ec-signature="true"] .ect-panel,
      #app[data-ec-signature="true"] .ecpt-stat {
        border-radius:22px!important;
        border:1px solid var(--line)!important;
        background:var(--surface)!important;
        color:var(--text)!important;
        box-shadow:0 4px 18px #23153308!important;
      }

      #app[data-ec-signature="true"]
      .ecpt-stat[data-tone="purple"] {
        background:#F0E8FF!important;
        color:#56318F!important;
      }

      #app[data-ec-signature="true"]
      .ecpt-stat[data-tone="pink"] {
        background:#F9EDF7!important;
        color:#863978!important;
      }

      #app[data-ec-signature="true"] .ecpt-stat {
        padding:24px!important;
      }

      #app[data-ec-signature="true"]
      .ecpt-stat strong {
        font-size:34px!important;
        font-weight:800!important;
      }

      #app[data-ec-signature="true"] .btn,
      #app[data-ec-signature="true"] .ect-btn {
        min-height:48px!important;
        border-radius:14px!important;
        font-size:15px!important;
        font-weight:700!important;
        padding:12px 19px!important;
      }

      #app[data-ec-signature="true"] .btn-primary,
      #app[data-ec-signature="true"] .ect-primary,
      #app[data-ec-signature="true"] [data-action="new-tutoring"] {
        background:#7846DC!important;
        color:white!important;
        border:0!important;
        box-shadow:0 5px 15px #7846DC26!important;
      }

      #app[data-ec-signature="true"] .btn-light,
      #app[data-ec-signature="true"] .ect-btn:not(.ect-primary) {
        background:var(--surface-2)!important;
        color:var(--text)!important;
        border:1px solid var(--line)!important;
        box-shadow:none!important;
      }

      #app[data-ec-signature="true"] .btn-primary:hover,
      #app[data-ec-signature="true"]
      [data-action="new-tutoring"]:hover {
        background:#6036B8!important;
      }

      #app[data-ec-signature="true"] #content input:not([type="checkbox"]):not([type="radio"]),
      #app[data-ec-signature="true"] #content select,
      #app[data-ec-signature="true"] #content textarea {
        background:var(--surface-2)!important;
        color:var(--text)!important;
        border:1px solid var(--line)!important;
        border-radius:13px!important;
        font-size:16px!important;
        padding:14px!important;
      }

      #app[data-ec-signature="true"] .ect-profile {
        --ect-bg:var(--surface);
        --ect-soft:var(--surface-2);
        --ect-text:var(--text);
        --ect-muted:var(--muted);
        --ect-border:var(--line);
      }

      #app[data-ec-signature="true"]
      .ec-grade-checks label {
        background:var(--surface-2)!important;
        color:var(--text)!important;
        border:1px solid var(--line)!important;
        padding:12px!important;
        border-radius:12px!important;
        font-size:14px!important;
      }

      #app[data-ec-signature="true"] input[type="checkbox"] {
        accent-color:#7846DC!important;
      }

      #app[data-ec-signature="true"] .message-layout,
      #app[data-ec-signature="true"] .conversation-list {
        background:var(--surface)!important;
        color:var(--text)!important;
        border-color:var(--line)!important;
      }

      #app[data-ec-signature="true"] .chat-person.active {
        background:var(--primary-soft)!important;
        color:var(--text)!important;
      }

      html[data-ec-theme="dark"]
      #app[data-ec-signature="true"],
      html[data-ec-theme="dark"]
      #app[data-ec-signature="true"] #content {
        --bg:#141019!important;
        --surface:#211927!important;
        --surface-2:#2D2239!important;
        --text:#F6F0FF!important;
        --muted:#C8B9D8!important;
        --line:#42334F!important;
        --primary-soft:#382650!important;
        color-scheme:dark;
      }

      html[data-ec-theme="dark"]
      #app[data-ec-signature="true"] .ecpt-stat {
        background:#2D2239!important;
        color:#E9D8FF!important;
      }

      @media(max-width:650px) {
        #app[data-ec-signature="true"] #content {
          padding:14px 12px
            calc(90px + env(safe-area-inset-bottom))!important;
        }

        #app[data-ec-signature="true"] .ecpt-hero,
        #app[data-ec-signature="true"] .ect-hero {
          padding:23px!important;
          border-radius:24px!important;
        }

        #app[data-ec-signature="true"] [data-ecpt-tab] {
          padding:14px 5px!important;
          font-size:13px!important;
        }

        #app[data-ec-signature="true"] .ecpt-stat {
          padding:17px!important;
        }
      }
    `;

    document.head.append(style);

    function decorate() {
        const enabled = ["tutor","tutor_seeker"]
            .includes(state.role);

        app.dataset.ecSignature=String(enabled);

        if(!enabled) return;

        const root=content.firstElementChild;

        if(root) root.classList.add("ecpt-stage");

        const labels={
            "İlanlarım":"tutoring",
            "Eğitmenler":"tutoring",
            "Profilim":"notifications",
            "Mesajlar":"messages"
        };

        const tabs=[...content.querySelectorAll("button,a")]
            .filter(el=>labels[el.textContent.trim()]);

        if(tabs.length>=3) {
            let nav=tabs[0].parentElement;

            while(nav && nav!==content &&
                !tabs.slice(0,3).every(x=>nav.contains(x))) {
                nav=nav.parentElement;
            }

            if(nav && nav!==content) {
                nav.classList.add("ecpt-tabs");

                tabs.forEach(el=>{
                    const active=
                        labels[el.textContent.trim()]===state.page;

                    el.dataset.ecptTab=active?"active":"inactive";

                    if(active) {
                        el.setAttribute("aria-current","page");
                    } else {
                        el.removeAttribute("aria-current");
                    }
                });
            }
        }

        if(state.page==="tutoring") {
            const heading=[...content.querySelectorAll("h1,h2,h3")]
                .find(el=>el.textContent.trim().startsWith("Merhaba"));

            if(heading) {
                let hero=heading.closest(
                    '[class*="hero"],[class*="welcome"]'
                );

                if(!hero) {
                    const action=content.querySelector(
                        '[data-action="new-tutoring"]'
                    );

                    hero=heading.parentElement;

                    while(hero && hero!==content &&
                          action && !hero.contains(action)) {
                        hero=hero.parentElement;
                    }

                    if(hero && hero.parentElement!==content &&
                        hero.parentElement.children.length===2) {
                        hero=hero.parentElement;
                    }
                }

                if(hero && hero!==content && hero!==root) {
                    hero.classList.add("ecpt-hero");
                }
            }

            [...content.querySelectorAll("small,span,p,div")]
                .filter(el=>el.children.length===0)
                .forEach(el=>{
                    const label=el.textContent.trim();

                    if(!["İlanlarım","Bekleyen talepler"].includes(label)) {
                        return;
                    }

                    if(el.closest(".ecpt-tabs")) return;

                    const card=el.closest('[class*="stat"],article')
                        || el.parentElement;

                    if(card && card!==root &&
                       /^\d+/.test(card.textContent.trim())) {

                        card.classList.add("ecpt-stat");

                        card.dataset.tone=label==="İlanlarım"
                            ?"purple":"pink";
                    }
                });
        }
    }

    const previous=renderApp;

    renderApp=function(...args) {
        const result=previous.apply(this,args);
        queueMicrotask(decorate);
        return result;
    };

    decorate();

})();
