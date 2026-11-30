/* =========================================================
   Theme, Language & Mobile Navbar Collapse Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.ThemeLanguage = (() => {
  "use strict";

  const { Config, Store, UI, Modules } = window.StudentHub;
  const { STORAGE_KEYS, CDN } = Config;
  const { t } = UI;

  function applyTheme(theme) {
    Store.state.theme = theme;
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    document.documentElement.setAttribute("data-bs-theme", theme);

    const cls = theme === "dark" ? "bi bi-sun-fill text-warning" : "bi bi-moon-stars-fill";
    const icon = document.getElementById("theme-toggle-icon");
    if (icon) icon.className = cls;
    document.querySelectorAll(".sh-theme-icon-mirror").forEach((el) => {
      el.className = `${cls} sh-theme-icon-mirror`;
    });

    if (Modules.Stories && document.getElementById("storyViewerModal")?.classList.contains("show")) {
      Modules.Stories.refreshCurrentStoryUI();
    }
  }

  function applyLanguage(lang, onAfterApply) {
    Store.state.lang = lang;
    localStorage.setItem(STORAGE_KEYS.LANG, lang);

    const toastContainer = document.getElementById("toast-container");
    if (toastContainer) toastContainer.innerHTML = "";

    const html = document.documentElement;
    const isRtl = lang === "ar";
    html.setAttribute("lang", lang);
    html.setAttribute("dir", isRtl ? "rtl" : "ltr");

    const bsLink = document.getElementById("bootstrap-css");
    const targetHref = isRtl ? CDN.BOOTSTRAP_RTL : CDN.BOOTSTRAP_LTR;
    const targetSri = isRtl ? CDN.BOOTSTRAP_RTL_SRI : CDN.BOOTSTRAP_LTR_SRI;
    if (bsLink && bsLink.getAttribute("href") !== targetHref) {
      if (targetSri) bsLink.setAttribute("integrity", targetSri);
      bsLink.setAttribute("crossorigin", "anonymous");
      bsLink.setAttribute("href", targetHref);
    }

    document.title = t("pageTitle");
    const nextLangText = isRtl ? "English" : "العربية";
    const langLabel = document.getElementById("lang-toggle-label");
    if (langLabel) langLabel.textContent = nextLangText;
    document.querySelectorAll(".sh-lang-label-mirror").forEach((el) => {
      el.textContent = nextLangText;
    });

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.dataset.i18nTitle));
    });

    if (typeof onAfterApply === "function") onAfterApply();
  }

  function closeMobileNavbarCollapse() {
    const navCollapse = document.getElementById("navbarContent");
    if (!navCollapse || !navCollapse.classList.contains("show")) return;
    if (window.bootstrap?.Collapse) {
      bootstrap.Collapse.getOrCreateInstance(navCollapse, { toggle: false }).hide();
    } else {
      navCollapse.classList.remove("show");
    }
  }

  return {
    applyTheme,
    applyLanguage,
    closeMobileNavbarCollapse
  };
})();
