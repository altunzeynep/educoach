/* App49: attach a styling scope, without replacing pages or their events. */
(() => {
  "use strict";
  const pages = new Set(["tasks","student-homework","lessons","notebooks","notebook-legacy","notebook-studio","exams","exam-progress","exam-notes","mistake-book","curriculum","edu-stats","messages","questions","coach-notes"]);
  const sync = () => {
    if (typeof state === "undefined") return;
    const root = document.getElementById("app");
    if (!root) return;
    if (state.role === "student" && pages.has(state.page)) root.dataset.ec49Module = state.page;
    else delete root.dataset.ec49Module;
  };
  if (typeof renderApp === "function") {
    const old = renderApp;
    renderApp = function (...args) {
      sync();
      try { return old.apply(this, args); }
      finally { sync(); }
    };
  }
  sync();
})();
