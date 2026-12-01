/* =========================================================
   StudentHub Synchronous Head Boot & Route/Role Guard
   - Eliminates Light/Dark & RTL/LTR FOUC before first paint
   - Client-side UX Route & Role routing
   ---------------------------------------------------------
   ⚠️ SECURITY & BACKEND HANDOFF NOTICE (CRITICAL):
   Front-end role checks (e.g. isAdmin, isApprovedStudent, session.role)
   are strictly for USER EXPERIENCE (UX) purposes only!
   They prevent layout flicker, guide navigation, and hide buttons.
   THE BACKEND REST API MUST INDEPENDENTLY ENFORCE AUTHENTICATION,
   ROLE VERIFICATION (e.g. role === 'admin'), AND ACCESS PERMISSIONS
   ON EVERY PROTECTED ENDPOINT (/admin/*, /moderation/*, mutating requests).
   NEVER rely on client-side state, localStorage, or cookies readable
   by JavaScript for security boundaries. Any privileged request without
   valid server-verified admin credentials MUST respond with HTTP 403 Forbidden.
   ========================================================= */

(function () {
  "use strict";

  window.StudentHub = window.StudentHub || {};

  function isDevOrGithubPages() {
    try {
      if (typeof window === "undefined" || !window.location) return false;
      var h = window.location.hostname || "";
      return (
        h === "localhost" ||
        h === "127.0.0.1" ||
        h.endsWith(".local") ||
        h.endsWith(".github.io") ||
        window.location.protocol === "file:"
      );
    } catch (e) {
      return false;
    }
  }

  function isPreviewMode() {
    try {
      if (!isDevOrGithubPages()) return false;
      return new URLSearchParams(window.location.search).get("preview") === "1";
    } catch (e) {
      return false;
    }
  }

  function getPreviewParams() {
    if (!isDevOrGithubPages()) return { isPreview: false, theme: null, lang: null, state: null };
    try {
      var p = new URLSearchParams(window.location.search);
      var active = p.get("preview") === "1";
      var th = p.get("theme");
      var lg = p.get("lang");
      var st = p.get("state");
      return {
        isPreview: active,
        theme: th === "dark" || th === "light" ? th : null,
        lang: lg === "en" || lg === "ar" ? lg : null,
        state: active && (st === "loading" || st === "empty" || st === "error") ? st : null
      };
    } catch (e) {
      return { isPreview: false, theme: null, lang: null, state: null };
    }
  }

  /**
   * Evaluates route access for UX navigation guidance.
   * Note: This is NOT an access control security boundary.
   * All actual access control is strictly enforced by the backend API.
   */
  function evaluateRouteAccess(pageName, session) {
    if (isPreviewMode()) {
      return { allow: true };
    }
    var loggedIn = Boolean(session && session.isAuthenticated);
    if (!loggedIn) {
      if (pageName === "login" || pageName === "register" || pageName === "forgot-password") {
        return { allow: true };
      }
      return { allow: false, redirect: "login.html" };
    }

    var role = session.role || "student";
    var verif = session.verification_status || "pending";
    var isAdmin = role === "admin";
    var isApprovedStudent = isAdmin || verif === "approved";

    if (pageName === "admin" && !isAdmin) {
      return {
        allow: false,
        redirect: isApprovedStudent ? "index.html?denied=admin" : "verification-status.html?denied=admin"
      };
    }

    if (pageName === "student" && !isApprovedStudent) {
      return {
        allow: false,
        redirect: "verification-status.html?gate=blocked"
      };
    }

    return { allow: true };
  }

  window.StudentHub.Guard = {
    evaluateRouteAccess: evaluateRouteAccess,
    isPreviewMode: isPreviewMode,
    getPreviewParams: getPreviewParams
  };

  if (typeof document === "undefined" || typeof window === "undefined" || !window.location) return;

  // 1. Theme & Language Pre-Paint Sync
  try {
    var previewInfo = getPreviewParams();
    var th = previewInfo.theme || localStorage.getItem("sh_theme");
    if (th === "dark" || th === "light") {
      document.documentElement.setAttribute("data-bs-theme", th);
    }
    var lg = previewInfo.lang || localStorage.getItem("sh_lang");
    if (lg === "en" || lg === "ar") {
      document.documentElement.lang = lg;
      document.documentElement.dir = lg === "ar" ? "rtl" : "ltr";
    }
    if (lg === "en") {
      var bsCss = document.getElementById("bootstrap-css");
      if (bsCss) {
        bsCss.integrity = "sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH";
        bsCss.crossOrigin = "anonymous";
        bsCss.href = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css";
      }
    }
  } catch (e) {}

  // 2. Synchronous Route & Role Guard
  var pageName = document.documentElement.getAttribute("data-sh-page") || "student";
  if (!isPreviewMode() && (pageName === "student" || pageName === "verification" || pageName === "admin")) {
    try {
      var rawSess = localStorage.getItem("sh_session");
      var sess = rawSess ? JSON.parse(rawSess) : null;
      var verdict = evaluateRouteAccess(pageName, sess);
      if (!verdict.allow && verdict.redirect) {
        document.documentElement.classList.add("sh-guard-pending");
        window.location.replace(verdict.redirect);
      }
    } catch (err) {
      document.documentElement.classList.add("sh-guard-pending");
      window.location.replace("login.html");
    }
  }
})();
