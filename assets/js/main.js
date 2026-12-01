/* =========================================================
   StudentHub Application Bootstrapper & Event Router
   Coordinates Config, Store, Services, and UI Feature Modules
   ========================================================= */

(() => {
  "use strict";

  const { Config, Store, UI, Services, Modules } = window.StudentHub;
  const { ROUTES } = Config;
  const { t, showToast, clearFieldValidation } = UI;

  // Hook 401 unauthorized globally for Backend JWT integration
  window.StudentHub.onUnauthorized = () => {
    Modules.AuthVerification?.performLogout();
  };

  function getCurrentPageName() {
    return document.documentElement.getAttribute("data-sh-page") || Store.state.pageName || "student";
  }

  function canAccessRoleView(viewName) {
    if (window.StudentHub.Guard?.isPreviewMode?.()) {
      return true;
    }
    const s = Store.state;
    const u = s.data.currentUser;
    const verdict = window.StudentHub.Guard?.evaluateRouteAccess(viewName, {
      isAuthenticated: s.isAuthenticated,
      role: u.role,
      verification_status: u.verification_status
    });
    return verdict ? verdict.allow : true;
  }

  function applyTheme(theme) {
    Modules.ThemeLanguage?.applyTheme(theme);
  }

  function applyLanguage(lang) {
    Modules.ThemeLanguage?.applyLanguage(lang, renderAll);
  }

  function closeMobileNavbarCollapse() {
    Modules.ThemeLanguage?.closeMobileNavbarCollapse();
  }

  function renderAll() {
    const page = getCurrentPageName();
    Modules.Navbar?.renderNavbarUser();
    Modules.Navbar?.renderNotifications();
    Modules.Navbar?.renderMessagesDropdown();

    const s = Store.state;
    if (page === "student" && canAccessRoleView("student")) {
      if (s.studentTab === "feed") {
        Modules.Feed?.renderGroupsSidebar();
        Modules.Feed?.renderNewsFeed();
        Modules.Feed?.renderRightSidebar();
      } else if (s.studentTab === "groups") {
        Modules.Groups?.renderGroupsView();
      } else if (s.studentTab === "profile") {
        Modules.Profile?.renderProfileView();
      } else if (s.studentTab === "chat") {
        Modules.Messenger?.renderSplitChatView();
      } else if (s.studentTab === "settings") {
        Modules.Settings?.renderSettingsView();
      }
    } else if (page === "verification") {
      Modules.AuthVerification?.renderVerificationView();
    } else if (page === "admin" && canAccessRoleView("admin")) {
      Modules.Admin?.renderAdminView();
    } else if (page === "login" || page === "register") {
      Modules.AuthVerification?.renderSignedInNoticeOnAuthPages();
    }

    Modules.Messenger?.renderFloatingChatDock();
  }

  const router = {
    switchRoleView(viewName) {
      const routeMap = {
        student: ROUTES.STUDENT,
        verification: ROUTES.VERIFICATION,
        admin: ROUTES.ADMIN,
        login: ROUTES.LOGIN,
        register: ROUTES.REGISTER
      };
      const dest = routeMap[viewName] || ROUTES.STUDENT;
      window.location.href = dest;
    },

    switchStudentTab(tabName) {
      const s = Store.state;
      if (getCurrentPageName() !== "student") {
        window.location.href = `${ROUTES.STUDENT}?tab=${encodeURIComponent(tabName)}`;
        return;
      }
      if (!canAccessRoleView("student")) {
        window.location.replace(ROUTES.VERIFICATION);
        return;
      }
      s.roleView = "student";
      s.studentTab = tabName;
      Modules.EmojiPicker?.close();

      document.querySelectorAll(".student-subview").forEach((el) => el.classList.add("d-none"));
      document.getElementById(`student-subview-${tabName}`)?.classList.remove("d-none");

      document.querySelectorAll("[data-student-tab]").forEach((btn) => {
        if (
          btn.classList.contains("dropdown-item") ||
          btn.classList.contains("list-group-item") ||
          btn.id === "sidebar-user-name" ||
          btn.id === "sidebar-avatar"
        ) {
          return;
        }
        const isActive = btn.dataset.studentTab === tabName;
        btn.classList.toggle("active", isActive);
        if (btn.getAttribute("role") === "tab") {
          btn.setAttribute("aria-selected", isActive ? "true" : "false");
        }
        if (btn.classList.contains("sh-bottom-nav-item")) {
          if (isActive) {
            btn.setAttribute("aria-current", "page");
          } else {
            btn.removeAttribute("aria-current");
          }
        }
      });

      renderAll();
    }
  };

  function bindGlobalEvents() {
    const s = Store.state;
    Modules.EmojiPicker?.bindEvents();

    // Global Chrome: Theme, Language, Logout, Navbar Tabs, Notifications
    document.addEventListener("click", (e) => {
      const navCollapse = document.getElementById("navbarContent");
      if (navCollapse?.classList.contains("show") && !e.target.closest("#main-navbar")) {
        closeMobileNavbarCollapse();
      }

      if (e.target.closest("#lang-toggle-btn") || e.target.closest('[data-action="toggle-lang"]')) {
        applyLanguage(s.lang === "ar" ? "en" : "ar");
        closeMobileNavbarCollapse();
        return;
      }
      if (e.target.closest("#theme-toggle-btn") || e.target.closest('[data-action="toggle-theme"]')) {
        applyTheme(s.theme === "light" ? "dark" : "light");
        if (getCurrentPageName() === "student" && s.studentTab === "settings") {
          Modules.Settings?.renderSettingsView();
        }
        closeMobileNavbarCollapse();
        return;
      }
      if (e.target.closest("#logout-btn") || e.target.closest("#banner-logout-btn")) {
        if (s.voiceRecState) Modules.Messenger?.stopVoiceRecording(false);
        closeMobileNavbarCollapse();
        Modules.AuthVerification?.performLogout();
        return;
      }
      const navTabLink = e.target.closest("[data-nav-student-tab]");
      if (navTabLink && getCurrentPageName() === "student") {
        e.preventDefault();
        closeMobileNavbarCollapse();
        if (navTabLink.dataset.navStudentTab === "profile") {
          s.viewingProfileUserId = null;
        }
        router.switchStudentTab(navTabLink.dataset.navStudentTab);
        return;
      }
      if (e.target.closest("#open-full-chat-btn") && getCurrentPageName() === "student") {
        e.preventDefault();
        closeMobileNavbarCollapse();
        router.switchStudentTab("chat");
        return;
      }

      const tabBtn = e.target.closest("[data-student-tab]");
      if (tabBtn) {
        const nextTab = tabBtn.dataset.studentTab;
        if (nextTab === "groups") s.activeGroupId = null;
        else if (nextTab === "chat") s.mobileShowChat = false;
        else if (nextTab === "profile") s.viewingProfileUserId = null;
        router.switchStudentTab(nextTab);
        return;
      }

      if (
        navCollapse?.classList.contains("show") &&
        e.target.closest("#navbarContent") &&
        !e.target.closest('[data-bs-toggle="dropdown"]') &&
        e.target.closest(".sh-mobile-close-trigger, [data-open-chat], [data-notif-id]")
      ) {
        closeMobileNavbarCollapse();
      }
    });

    document.getElementById("brand-home-link")?.addEventListener("click", (e) => {
      closeMobileNavbarCollapse();
      if (getCurrentPageName() === "student" && canAccessRoleView("student")) {
        e.preventDefault();
        s.activeGroupId = null;
        router.switchStudentTab("feed");
      }
    });

    document.getElementById("mark-all-read-btn")?.addEventListener("click", () => {
      s.data.notifications.forEach((n) => (n.unread = false));
      Store.saveState?.();
      Modules.Navbar?.renderNotifications();
    });

    document.getElementById("notifications-list")?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-notif-id]");
      if (!item) return;
      const n = s.data.notifications.find((x) => x.id === Number(item.dataset.notifId));
      if (n) {
        n.unread = false;
        Store.saveState?.();
        Modules.Navbar?.renderNotifications();
      }
    });

    // Clear inline invalid markers automatically when typing/changing inputs
    document.addEventListener("input", (e) => {
      if (e.target.classList?.contains("is-invalid")) clearFieldValidation(e.target);
    });
    document.addEventListener("change", (e) => {
      if (e.target.classList?.contains("is-invalid")) clearFieldValidation(e.target);
    });

    const ctx = {
      router,
      renderAll,
      getCurrentPageName,
      applyTheme,
      applyLanguage
    };

    Modules.AuthEvents?.bind(ctx);
    Modules.FeedEvents?.bind(ctx);
    Modules.ChatEvents?.bind(ctx);
    Modules.ProfileSettingsEvents?.bind(ctx);
    Modules.AdminEvents?.bind(ctx);
    Modules.Search?.bind(ctx);
    Modules.Courses?.bindEvents(ctx);
    Modules.ExamCalendar?.bindEvents();
  }

  // Application Boot
  document.addEventListener("DOMContentLoaded", () => {
    const page = getCurrentPageName();
    const s = Store.state;
    const u = s.data.currentUser;

    // Enforce route & role guard cleanly on multi-page entry
    const previewParams = window.StudentHub.Guard?.getPreviewParams?.() || {
      isPreview: false,
      theme: null,
      lang: null,
      state: null
    };
    const isPreview = previewParams.isPreview;
    const verdict = window.StudentHub.Guard?.evaluateRouteAccess(page, {
      isAuthenticated: s.isAuthenticated,
      role: u.role,
      verification_status: u.verification_status
    });
    if (!isPreview && verdict && !verdict.allow && verdict.redirect) {
      window.location.replace(verdict.redirect);
      return;
    }

    if (isPreview) {
      s.isAuthenticated = true;
      s.previewState = previewParams.state || null;
      if (page === "admin") u.role = "admin";
      else if (page === "student") u.verification_status = "approved";
    }

    document.documentElement.classList.remove("sh-guard-pending");
    Modules.Layout?.renderSharedChrome();
    bindGlobalEvents();
    applyTheme(previewParams.theme || s.theme);
    applyLanguage(previewParams.lang || s.lang);
    Modules.AuthVerification.syncAuthUI();

    const params = new URLSearchParams(window.location.search);
    if (params.get("denied") === "admin") {
      showToast(t("errAccessDenied"), "danger");
    } else if (params.get("gate") === "blocked") {
      showToast(t("errVerifGateBlocked"), "warning");
    }

    if (page === "login") {
      const isDemoMode = params.get("demo") === "1";
      const demoSection = document.getElementById("demo-accounts-section");
      if (demoSection) {
        demoSection.classList.toggle("d-none", !isDemoMode);
      }
    }

    if (page === "student") {
      const requestedTab = params.get("tab") || "feed";
      const validTabs = ["feed", "groups", "profile", "chat", "settings"];
      const peerParam = Number(params.get("peer"));
      if (peerParam && s.data.friends.some((f) => f.user_id === peerParam)) {
        s.activeChatPeerId = peerParam;
        s.mobileShowChat = true;
      }
      router.switchStudentTab(validTabs.includes(requestedTab) ? requestedTab : "feed");
    } else {
      renderAll();
    }

    // Optional live WebSocket subscription when connected to live backend
    if (Services.Chat && canAccessRoleView("student")) {
      Services.Chat.connectRealtime((evt) => {
        if (evt?.type === "message.created" && evt.peerId) {
          Modules.Messenger?.updateChatPanesForPeer(evt.peerId);
        }
      });
    }
  });
})();
