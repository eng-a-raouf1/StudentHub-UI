/* =========================================================
   StudentHub Synchronous Head Boot & Route/Role Guard
   - Eliminates Light/Dark & RTL/LTR FOUC before first paint
   - Enforces route & role guards across multi-page HTML routes
   ========================================================= */

(function () {
  "use strict";

  window.StudentHub = window.StudentHub || {};

  function evaluateRouteAccess(pageName, session) {
    var loggedIn = Boolean(session && session.isAuthenticated);
    if (!loggedIn) {
      if (pageName === "login" || pageName === "register") {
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
    evaluateRouteAccess: evaluateRouteAccess
  };

  if (typeof document === "undefined" || typeof window === "undefined" || !window.location) return;

  // 1. Theme & Language Pre-Paint Sync
  try {
    var th = localStorage.getItem("sh_theme");
    if (th === "dark" || th === "light") {
      document.documentElement.setAttribute("data-bs-theme", th);
    }
    var lg = localStorage.getItem("sh_lang");
    if (lg === "en" || lg === "ar") {
      document.documentElement.lang = lg;
      document.documentElement.dir = lg === "ar" ? "rtl" : "ltr";
    }
    if (localStorage.getItem("sh_lang") === "en") {
      var bsCss = document.getElementById("bootstrap-css");
      if (bsCss) {
        bsCss.href = "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css";
      }
    }
  } catch (e) {}

  // 2. Synchronous Route & Role Guard
  var pageName = document.documentElement.getAttribute("data-sh-page") || "student";
  if (pageName === "student" || pageName === "verification" || pageName === "admin") {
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
