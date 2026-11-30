/* =========================================================
   StudentHub Application Bootstrapper & Event Router
   Coordinates Config, Store, Services, and UI Feature Modules
   ========================================================= */

(() => {
  "use strict";

  const { Config, Store, UI, Services, Modules } = window.StudentHub;
  const { ROUTES, STORAGE_KEYS, CDN } = Config;
  const {
    t,
    loc,
    escapeHtml,
    sanitizeText,
    validateUploadFile,
    showToast,
    animatePop,
    readImageFileAsDataUrl,
    applyAvatarElement,
    applyCoverElement,
    formatFileAttachmentMeta,
    setButtonLoading,
    isValidEmail,
    setFieldInvalid,
    clearFieldValidation,
    clearFormValidation
  } = UI;

  // Hook 401 unauthorized globally for Backend JWT integration
  window.StudentHub.onUnauthorized = () => {
    Modules.AuthVerification?.performLogout();
  };

  function getCurrentPageName() {
    return document.documentElement.getAttribute("data-sh-page") || Store.state.pageName || "student";
  }

  function canAccessRoleView(viewName) {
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

  function applyLanguage(lang) {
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

    renderAll();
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

  function closeMobileNavbarCollapse() {
    const navCollapse = document.getElementById("navbarContent");
    if (!navCollapse || !navCollapse.classList.contains("show")) return;
    if (window.bootstrap?.Collapse) {
      bootstrap.Collapse.getOrCreateInstance(navCollapse, { toggle: false }).hide();
    } else {
      navCollapse.classList.remove("show");
    }
  }

  function bindEvents() {
    const s = Store.state;
    Modules.EmojiPicker?.bindEvents();

    document.addEventListener("click", (e) => {
      // Auto-close mobile collapsible navbar menu when tapping outside #main-navbar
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

      // Close mobile collapsible menu after choosing any action item (keep open on search input or dropdown toggles)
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

    const resetFeedFilters = () => {
      s.feedScope = "all";
      s.postTypeFilter = "all";
      s.selectedGroupId = null;
      s.searchQuery = "";
      if (searchInput) searchInput.value = "";
      clearSearchBtn?.classList.add("d-none");
      document.querySelectorAll("[data-feed-scope]").forEach((b) =>
        b.classList.toggle("active", b.dataset.feedScope === "all")
      );
      document.querySelectorAll("[data-post-filter]").forEach((b) =>
        b.classList.toggle("active", b.dataset.postFilter === "all")
      );
      Modules.Feed.renderGroupsSidebar();
      Modules.Feed.renderNewsFeed();
    };

    // Clear inline invalid markers automatically when typing/changing inputs
    document.addEventListener("input", (e) => {
      if (e.target.classList?.contains("is-invalid")) clearFieldValidation(e.target);
    });
    document.addEventListener("change", (e) => {
      if (e.target.classList?.contains("is-invalid")) clearFieldValidation(e.target);
    });

    // Global Search
    const searchInput = document.getElementById("global-search-input");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    const mobileSearchInput = document.getElementById("mobile-search-input");
    const mobileClearSearchBtn = document.getElementById("mobile-search-clear");

    const updateSearchQuery = (val) => {
      s.searchQuery = val;
      const hasText = Boolean(val.trim());
      clearSearchBtn?.classList.toggle("d-none", !hasText);
      mobileClearSearchBtn?.classList.toggle("d-none", !hasText);
      if (searchInput && searchInput.value !== val) searchInput.value = val;
      if (mobileSearchInput && mobileSearchInput.value !== val) mobileSearchInput.value = val;
      renderAll();
    };

    searchInput?.addEventListener("input", (e) => updateSearchQuery(e.target.value));
    mobileSearchInput?.addEventListener("input", (e) => updateSearchQuery(e.target.value));

    clearSearchBtn?.addEventListener("click", () => updateSearchQuery(""));
    mobileClearSearchBtn?.addEventListener("click", () => updateSearchQuery(""));

    document.getElementById("reset-feed-filter-btn")?.addEventListener("click", resetFeedFilters);

    document.getElementById("left-nav-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-feed-scope]");
      if (!btn) return;
      s.feedScope = btn.dataset.feedScope;
      document.querySelectorAll("[data-feed-scope]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      Modules.Feed.renderNewsFeed();
    });

    document.getElementById("feed-type-pills")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-post-filter]");
      if (!btn) return;
      s.postTypeFilter = btn.dataset.postFilter;
      document.querySelectorAll("[data-post-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      Modules.Feed.renderNewsFeed();
    });

    document.getElementById("new-post-visibility")?.addEventListener("change", (e) => {
      document
        .getElementById("composer-group-select-wrap")
        ?.classList.toggle("d-none", e.target.value !== "group");
    });

    document.getElementById("new-post-media-input")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = validateUploadFile(file, "media");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      s.composerAttachment = formatFileAttachmentMeta(file);
      e.target.value = "";
      Modules.Feed.renderComposerAttachmentPreview();
    });

    document.getElementById("new-post-pdf-input")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = validateUploadFile(file, "pdf");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      s.composerAttachment = formatFileAttachmentMeta(file, "file");
      e.target.value = "";
      Modules.Feed.renderComposerAttachmentPreview();
    });

    document.getElementById("publish-post-btn")?.addEventListener("click", async () => {
      const publishBtn = document.getElementById("publish-post-btn");
      const contentEl = document.getElementById("new-post-content");
      const text = sanitizeText(contentEl?.value, 3000);
      const compAtt = s.composerAttachment;
      if (!text && !compAtt) {
        setFieldInvalid(contentEl, t("toastPostEmpty"));
        showToast(t("toastPostEmpty"), "warning");
        contentEl?.focus();
        return;
      }

      const postType = document.getElementById("new-post-type").value;
      const visibility = document.getElementById("new-post-visibility").value;
      const groupId =
        visibility === "group" ? Number(document.getElementById("new-post-group").value) : null;
      const u = s.data.currentUser;

      setButtonLoading(publishBtn, true);
      try {
        await Services.Feed.createPost(
          {
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: postType,
            visibility,
            group_id: groupId,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: text, en: text },
            attachment: compAtt && compAtt.type === "file" ? { name: compAtt.name, size: compAtt.size } : null,
            media:
              compAtt && (compAtt.type === "image" || compAtt.type === "video")
                ? { type: compAtt.type, url: compAtt.url }
                : null,
            likesCount: 0,
            reactionCounts: {},
            sharesCount: 0,
            savesCount: 0,
            likedByMe: false,
            myReaction: null,
            savedByMe: false,
            comments: []
          },
          compAtt
        );

        if (contentEl) {
          contentEl.value = "";
          clearFieldValidation(contentEl);
        }
        s.composerAttachment = null;
        Modules.Feed.renderComposerAttachmentPreview();
        Modules.Navbar.renderNavbarUser();
        Modules.Feed.renderNewsFeed();
        showToast(t("toastPostPublished"), "success");
      } finally {
        setButtonLoading(publishBtn, false);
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

    // Auth & Login
    document.getElementById("student-login-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const emailEl = document.getElementById("login-email");
      const passEl = document.getElementById("login-password");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const email = emailEl.value.trim();
      const password = passEl.value;

      let valid = true;
      if (!isValidEmail(email)) {
        setFieldInvalid(emailEl, t("errInvalidEmail"));
        valid = false;
      }
      if (!password || password.length < 6) {
        setFieldInvalid(passEl, t("errShortPassword"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        if (await Modules.AuthVerification.performLogin(email, password, router)) {
          e.target.reset();
        }
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("toggle-login-password")?.addEventListener("click", () => {
      const input = document.getElementById("login-password");
      const icon = document.querySelector("#toggle-login-password i");
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      if (icon) icon.className = isHidden ? "bi bi-eye-slash" : "bi bi-eye";
    });

    document.getElementById("switch-to-register-link")?.addEventListener("click", () => {
      bootstrap.Tab.getOrCreateInstance(document.getElementById("tab-auth-register-btn")).show();
    });

    document.querySelectorAll("[data-quick-login]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.quickLogin;
        const emailMap = {
          admin: "admin@cu.edu.eg",
          pending: "ziad.tarek@cis.asu.edu.eg",
          rejected: "layla.hassan@eng.cu.edu.eg",
          mariam: "mariam.tarek@cis.asu.edu.eg",
          student: "ahmed.alaa@eng.cu.edu.eg"
        };
        Modules.AuthVerification.performLogin(emailMap[mode] || emailMap.student, "123456");
      });
    });

    // Registration ID Preview & Submit
    document.getElementById("reg-id-upload")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = validateUploadFile(file, "image");
      if (!check.ok) {
        setFieldInvalid(e.target, t(check.errorKey));
        e.target.value = "";
        return;
      }
      clearFieldValidation(e.target);
      readImageFileAsDataUrl(file, (dataUrl) => {
        const img = document.getElementById("reg-id-preview-img");
        const ph = document.getElementById("reg-id-preview-placeholder");
        img.src = dataUrl;
        img.classList.remove("d-none");
        ph.classList.add("d-none");
      });
    });

    document.getElementById("student-register-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const nameEl = document.getElementById("reg-fullname");
      const emailEl = document.getElementById("reg-email");
      const passEl = document.getElementById("reg-password");
      const facEl = document.getElementById("reg-faculty");
      const fileEl = document.getElementById("reg-id-upload");
      const submitBtn = e.target.querySelector('button[type="submit"]');

      const name = sanitizeText(nameEl.value, 80);
      const email = sanitizeText(emailEl.value, 120);
      const password = passEl.value;
      const faculty = sanitizeText(facEl.value, 120);
      const idFile = fileEl.files?.[0] || null;
      const previewImg = document.getElementById("reg-id-preview-img").getAttribute("src") || "";

      let valid = true;
      if (name.length < 4) {
        setFieldInvalid(nameEl, t("errMinNameLength"));
        valid = false;
      }
      if (!isValidEmail(email)) {
        setFieldInvalid(emailEl, t("errInvalidEmail"));
        valid = false;
      }
      if (!password || password.length < 6) {
        setFieldInvalid(passEl, t("errShortPassword"));
        valid = false;
      }
      if (!faculty) {
        setFieldInvalid(facEl, t("errRequiredField"));
        valid = false;
      }
      const fileCheck = validateUploadFile(idFile, "image");
      if (!fileCheck.ok) {
        setFieldInvalid(fileEl, t(fileCheck.errorKey));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        s.isAuthenticated = true;
        await Services.Auth.register({ full_name: name, email, password, faculty, idCardFile: idFile, previewImg });
        Store.saveState?.();

        e.target.reset();
        const regImg = document.getElementById("reg-id-preview-img");
        const regPh = document.getElementById("reg-id-preview-placeholder");
        if (regImg) regImg.classList.add("d-none");
        if (regPh) regPh.classList.remove("d-none");

        Modules.AuthVerification.syncAuthUI();
        showToast(t("toastRegSubmitted"), "success");
        window.location.href = ROUTES.VERIFICATION;
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    // Global Delegated Clicks
    document.addEventListener("click", async (e) => {
      const tabBtn = e.target.closest("[data-student-tab]");
      if (tabBtn) {
        const nextTab = tabBtn.dataset.studentTab;
        if (nextTab === "groups") s.activeGroupId = null;
        else if (nextTab === "chat") s.mobileShowChat = false;
        else if (nextTab === "profile") s.viewingProfileUserId = null;
        router.switchStudentTab(nextTab);
        return;
      }

      if (e.target.closest("[data-open-discover-people]")) {
        s.viewingProfileUserId = null;
        s.profileSubTab = "discover";
        router.switchStudentTab("profile");
        return;
      }

      if (e.target.closest("[data-back-feed]")) {
        s.viewingProfileUserId = null;
        router.switchStudentTab("feed");
        return;
      }

      if (e.target.closest("[data-back-my-profile]")) {
        s.viewingProfileUserId = null;
        s.profileSubTab = "posts";
        Modules.Profile.renderProfileView();
        return;
      }

      if (e.target.closest("#clear-composer-att-btn")) {
        s.composerAttachment = null;
        Modules.Feed.renderComposerAttachmentPreview();
        return;
      }

      const openGrpBtn = e.target.closest("[data-open-group-detail]");
      if (openGrpBtn) {
        s.activeGroupId = Number(openGrpBtn.dataset.openGroupDetail);
        s.activeGroupSubTab = "posts";
        const grp = s.data.groups.find((g) => g.group_id === s.activeGroupId);
        s.groupModPreview = Boolean(grp && grp.isModerator);
        router.switchStudentTab("groups");
        return;
      }

      if (e.target.closest("#back-to-groups-btn")) {
        s.activeGroupId = null;
        Modules.Groups.renderGroupsView();
        return;
      }

      if (e.target.closest("[data-empty-reset-feed]")) {
        resetFeedFilters();
        return;
      }

      if (e.target.closest("[data-reset-group-filters]")) {
        s.groupCategoryFilter = "all";
        s.searchQuery = "";
        if (searchInput) searchInput.value = "";
        clearSearchBtn?.classList.add("d-none");
        Modules.Groups.renderGroupsView();
        return;
      }

      if (e.target.closest("[data-reset-chat-filter]")) {
        s.chatFilter = "all";
        s.chatSearchQuery = "";
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const grpCatBtn = e.target.closest("[data-group-cat]");
      if (grpCatBtn) {
        s.groupCategoryFilter = grpCatBtn.dataset.groupCat;
        Modules.Groups.renderGroupsView();
        return;
      }

      const grpSubTab = e.target.closest("[data-group-subtab]");
      if (grpSubTab) {
        s.activeGroupSubTab = grpSubTab.dataset.groupSubtab;
        Modules.Groups.renderGroupsView();
        return;
      }

      const pdfBtn = e.target.closest("[data-download-pdf]");
      if (pdfBtn) {
        showToast(`${t("downloadPdfBtn")}: ${pdfBtn.dataset.downloadPdf}`, "info");
        return;
      }

      const modDelBtn = e.target.closest("[data-mod-delete-post]");
      if (modDelBtn) {
        await Services.Feed.deletePost(Number(modDelBtn.dataset.modDeletePost));
        Modules.Groups.renderGroupsView();
        showToast(t("toastGroupPostDeleted"), "warning");
        return;
      }

      const modRoleBtn = e.target.closest("[data-toggle-member-role]");
      if (modRoleBtn) {
        await Services.Groups.toggleMemberRole(s.activeGroupId, Number(modRoleBtn.dataset.toggleMemberRole));
        Modules.Groups.renderGroupsView();
        showToast(t("toastMemberRoleUpdated"), "success");
        return;
      }

      const removeMemBtn = e.target.closest("[data-remove-member]");
      if (removeMemBtn) {
        await Services.Groups.removeMember(s.activeGroupId, Number(removeMemBtn.dataset.removeMember));
        Modules.Groups.renderGroupsView();
        showToast(t("toastMemberRemoved"), "warning");
        return;
      }

      const profSubTab = e.target.closest("[data-profile-subtab]");
      if (profSubTab) {
        s.viewingProfileUserId = null;
        s.profileSubTab = profSubTab.dataset.profileSubtab;
        Modules.Profile.renderProfileView();
        return;
      }

      const peerSubTab = e.target.closest("[data-peer-profile-subtab]");
      if (peerSubTab) {
        s.peerProfileSubTab = peerSubTab.dataset.peerProfileSubtab;
        Modules.Profile.renderProfileView();
        return;
      }

      const sendFriendBtn = e.target.closest("[data-send-friend-req]");
      if (sendFriendBtn) {
        await Services.Profile.sendFriendRequest(Number(sendFriendBtn.dataset.sendFriendReq));
        renderAll();
        showToast(t("toastFriendReqSent"), "success");
        return;
      }

      const cancelFriendBtn = e.target.closest("[data-cancel-friend-req]");
      if (cancelFriendBtn) {
        await Services.Profile.cancelFriendRequest(Number(cancelFriendBtn.dataset.cancelFriendReq));
        renderAll();
        showToast(t("toastFriendReqCanceled"), "secondary");
        return;
      }

      if (e.target.closest("#profile-page-edit-btn") || e.target.closest("#profile-intro-edit-btn")) {
        document.getElementById("open-profile-modal-btn")?.click();
        return;
      }

      const peerProfBtn = e.target.closest("[data-view-peer-profile]");
      if (peerProfBtn) {
        Modules.Profile.openStudentQuickProfile(Number(peerProfBtn.dataset.viewPeerProfile), router.switchStudentTab);
        return;
      }

      const quickProfChatBtn = e.target.closest("[data-quick-prof-chat]");
      if (quickProfChatBtn) {
        const pid = Number(quickProfChatBtn.dataset.quickProfChat);
        bootstrap.Modal.getInstance(document.getElementById("studentQuickProfileModal"))?.hide();
        Modules.Messenger.openFloatingChat(pid, router.switchStudentTab);
        return;
      }

      const unfriendBtn = e.target.closest("[data-unfriend]");
      if (unfriendBtn) {
        await Services.Profile.unfriend(Number(unfriendBtn.dataset.unfriend));
        renderAll();
        showToast(t("toastUnfriended"), "secondary");
        return;
      }

      // Chat & Messenger Actions
      const chatFilterBtn = e.target.closest("[data-chat-filter]");
      if (chatFilterBtn) {
        s.chatFilter = chatFilterBtn.dataset.chatFilter;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      if (e.target.closest("#toggle-chat-info-btn")) {
        s.showChatInfoPanel = !s.showChatInfoPanel;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const selectPeerBtn = e.target.closest("[data-select-chat-peer]");
      if (selectPeerBtn) {
        if (s.voiceRecState) Modules.Messenger.stopVoiceRecording(false);
        const pid = Number(selectPeerBtn.dataset.selectChatPeer);
        s.activeChatPeerId = pid;
        s.mobileShowChat = true;
        Services.Chat.markConversationRead(pid);
        Modules.Messenger.renderSplitChatView();
        Modules.Navbar.renderMessagesDropdown();
        return;
      }

      if (e.target.closest("#mobile-chat-back-btn")) {
        if (s.voiceRecState) Modules.Messenger.stopVoiceRecording(false);
        s.mobileShowChat = false;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const minMiniBtn = e.target.closest("[data-minimize-mini]");
      if (minMiniBtn) {
        const pid = Number(minMiniBtn.dataset.minimizeMini);
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        if (!s.minimizedChatHeads.includes(pid)) s.minimizedChatHeads.push(pid);
        Modules.Messenger.renderFloatingChatDock();
        return;
      }

      const restoreMiniBtn = e.target.closest("[data-restore-mini]");
      if (restoreMiniBtn) {
        Modules.Messenger.openFloatingChat(Number(restoreMiniBtn.dataset.restoreMini), router.switchStudentTab);
        return;
      }

      const closeMiniBtn = e.target.closest("[data-close-mini]");
      if (closeMiniBtn) {
        const pid = Number(closeMiniBtn.dataset.closeMini);
        if (s.voiceRecState && String(s.voiceRecState.targetKey) === String(pid)) {
          Modules.Messenger.stopVoiceRecording(false);
        }
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== pid);
        Modules.Messenger.renderFloatingChatDock();
        return;
      }

      const expandMiniBtn = e.target.closest("[data-expand-mini]");
      if (expandMiniBtn) {
        const pid = Number(expandMiniBtn.dataset.expandMini);
        s.activeChatPeerId = pid;
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== pid);
        router.switchStudentTab("chat");
        return;
      }

      const mutePeerBtn = e.target.closest("[data-toggle-mute-peer]");
      if (mutePeerBtn) {
        const pid = Number(mutePeerBtn.dataset.toggleMutePeer);
        if (s.mutedPeerIds.has(pid)) s.mutedPeerIds.delete(pid);
        else s.mutedPeerIds.add(pid);
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const callBtn = e.target.closest("[data-start-call]");
      if (callBtn) {
        const [pidStr, type] = callBtn.dataset.startCall.split(":");
        Modules.Messenger.openCallModal(Number(pidStr), type || "audio");
        return;
      }

      if (e.target.closest("[data-call-toggle='mute']") && s.activeCallState) {
        s.activeCallState.muted = !s.activeCallState.muted;
        const btn = e.target.closest("[data-call-toggle='mute']");
        btn.className = `btn ${
          s.activeCallState.muted ? "btn-warning" : "btn-light bg-opacity-25 text-white border-0"
        } rounded-circle`;
        const icon = btn.querySelector("i");
        if (icon) icon.className = `bi ${s.activeCallState.muted ? "bi-mic-mute-fill" : "bi-mic-fill"}`;
        return;
      }

      if (e.target.closest("[data-call-end]")) {
        if (s.activeCallState?.timerId) clearInterval(s.activeCallState.timerId);
        s.activeCallState = null;
        bootstrap.Modal.getInstance(document.getElementById("callModal"))?.hide();
        return;
      }

      const msgReactBtn = e.target.closest("[data-react-msg]");
      if (msgReactBtn) {
        const [pidStr, idxStr, em] = msgReactBtn.dataset.reactMsg.split(":");
        const peerId = Number(pidStr);
        const msg = (s.data.conversations[peerId] || [])[Number(idxStr)];
        if (msg) {
          msg.reaction = msg.reaction === em ? null : em;
          Modules.Messenger.updateChatPanesForPeer(peerId);
        }
        return;
      }

      const voicePlayBtn = e.target.closest("[data-toggle-voice]");
      if (voicePlayBtn) {
        Modules.Messenger.toggleVoicePlayback(voicePlayBtn.dataset.toggleVoice);
        return;
      }

      // Settings Navigation & Instant Theme / Language Actions
      const settingsTabBtn = e.target.closest("[data-settings-subtab]");
      if (settingsTabBtn) {
        s.settingsSubTab = settingsTabBtn.dataset.settingsSubtab;
        Modules.Settings.renderSettingsView();
        return;
      }

      const settingsThemeBtn = e.target.closest("[data-settings-theme]");
      if (settingsThemeBtn) {
        applyTheme(settingsThemeBtn.dataset.settingsTheme);
        Modules.Settings.renderSettingsView();
        return;
      }

      const settingsLangBtn = e.target.closest("[data-settings-lang]");
      if (settingsLangBtn) {
        applyLanguage(settingsLangBtn.dataset.settingsLang);
        return;
      }

      if (e.target.closest("[data-settings-logout]")) {
        Modules.AuthVerification.performLogout(router);
        return;
      }

      if (e.target.closest("#settings-avatar-reset-btn")) {
        const inp = document.getElementById("settings-avatar-input");
        if (inp) inp.value = "";
        Modules.Settings.setAvatarDraft("");
        return;
      }

      if (e.target.closest("#settings-cover-reset-btn")) {
        const inp = document.getElementById("settings-cover-input");
        if (inp) inp.value = "";
        Modules.Settings.setCoverDraft("");
        return;
      }

      // Verification View Natural Actions
      if (e.target.closest("[data-verif-go-campus]")) {
        router.switchRoleView("student");
        router.switchStudentTab("feed");
        return;
      }

      if (e.target.closest("[data-verif-switch-account]")) {
        Modules.AuthVerification.performLogout(router);
        return;
      }

      if (e.target.closest("[data-verif-open-login]")) {
        const loginTabBtn = document.getElementById("tab-auth-login-btn");
        if (loginTabBtn) bootstrap.Tab.getOrCreateInstance(loginTabBtn).show();
        return;
      }

      const startVoiceBtn = e.target.closest("[data-start-voice-rec]");
      if (startVoiceBtn) {
        const [mode, pidStr] = startVoiceBtn.dataset.startVoiceRec.split(":");
        Modules.Messenger.startVoiceRecording(mode, Number(pidStr));
        return;
      }

      if (e.target.closest("[data-cancel-voice-rec]")) {
        Modules.Messenger.stopVoiceRecording(false);
        return;
      }

      if (e.target.closest("[data-send-voice-rec]")) {
        Modules.Messenger.stopVoiceRecording(true);
        return;
      }

      const clearChatAttBtn = e.target.closest("[data-clear-chat-att]");
      if (clearChatAttBtn) {
        const tgt = clearChatAttBtn.dataset.clearChatAtt;
        if (tgt === "split") s.pendingChatAttachment = null;
        else delete s.floatingPendingAttachments[tgt];
        Modules.Messenger.updateAttachmentPreviewDOM(tgt);
        return;
      }

      // Stories
      const openStoryBtn = e.target.closest("[data-open-story]");
      if (openStoryBtn) {
        Modules.Stories.openStoryViewer(Number(openStoryBtn.dataset.openStory));
        return;
      }

      const storyNavBtn = e.target.closest("[data-story-nav]");
      if (storyNavBtn) {
        Modules.Stories.stepStory(Number(storyNavBtn.dataset.storyNav));
        return;
      }

      if (e.target.closest("[data-toggle-story-all-comments]")) {
        Modules.Stories.toggleAllCommentsDrawer();
        return;
      }

      if (e.target.closest("[data-toggle-story-viewers]")) {
        Modules.Stories.toggleViewersDrawer();
        return;
      }

      const storyReactBtn = e.target.closest("[data-story-react]");
      if (storyReactBtn) {
        const em = storyReactBtn.dataset.storyReact;
        await Services.Feed.reactToStory(s.activeStoryIndex, em);
        Modules.Stories.refreshCurrentStoryUI();
        animatePop(document.querySelector(`[data-story-react="${em}"]`));
        return;
      }

      if (e.target.closest("[data-toggle-story-pause]")) {
        Modules.Stories.toggleManualPause();
        return;
      }

      if (e.target.closest("[data-toggle-story-chat-reply]")) {
        Modules.Stories.toggleReplyBar();
        return;
      }

      const repostStoryBtn = e.target.closest("[data-repost-story]");
      if (repostStoryBtn) {
        const idx = Number(repostStoryBtn.dataset.repostStory);
        const reposted = await Services.Feed.repostStory(idx);
        if (reposted) {
          Modules.Stories.renderStoriesStrip();
          showToast(t("toastStoryReposted"), "success");
          Modules.Stories.openStoryViewer(0);
        }
        return;
      }

      const delStoryBtn = e.target.closest("[data-delete-story]");
      if (delStoryBtn) {
        Modules.Stories.stopStoryTimer();
        await Services.Feed.deleteStory(Number(delStoryBtn.dataset.deleteStory));
        bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
        Modules.Stories.renderStoriesStrip();
        showToast(t("toastStoryDeleted"), "secondary");
        return;
      }

      const storySwatch = e.target.closest(".sh-story-swatch");
      if (storySwatch) {
        document.querySelectorAll(".sh-story-swatch").forEach((sw) => sw.classList.remove("active"));
        storySwatch.classList.add("active");
        return;
      }

      // Posts Interactions & Reactions
      const setReactionBtn = e.target.closest("[data-set-reaction]");
      if (setReactionBtn) {
        const [pidStr, rKey] = setReactionBtn.dataset.setReaction.split(":");
        const pid = Number(pidStr);
        await Services.Feed.reactToPost(pid, rKey);
        renderAll();
        animatePop(document.querySelector(`[data-toggle-like="${pid}"]`));
        return;
      }

      const likeCmtBtn = e.target.closest("[data-like-comment]");
      if (likeCmtBtn) {
        const [pidStr, cidStr] = likeCmtBtn.dataset.likeComment.split(":");
        await Services.Feed.toggleCommentLike(Number(pidStr), Number(cidStr));
        renderAll();
        return;
      }

      const openShareBtn = e.target.closest("[data-open-share]");
      if (openShareBtn) {
        Modules.Feed.openSharePostModal(Number(openShareBtn.dataset.openShare));
        return;
      }

      const shareToFriendBtn = e.target.closest("[data-share-to-friend]");
      if (shareToFriendBtn) {
        const [pidStr, fidStr] = shareToFriendBtn.dataset.shareToFriend.split(":");
        const pid = Number(pidStr);
        const post = s.data.posts.find((p) => p.post_id === pid);
        const fid = Number(fidStr);
        if (post) {
          await Services.Feed.recordShare(pid);
          Modules.Messenger.sendChatMessage(fid, "", null, {
            extraProps: { sharedPost: { author: post.author, content: post.content } }
          });
          bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
          renderAll();
          showToast(t("toastPostSharedChat"), "success");
          Modules.Messenger.openFloatingChat(fid, router.switchStudentTab);
        }
        return;
      }

      const repostBtn = e.target.closest("[data-repost-feed]");
      if (repostBtn) {
        const origPid = Number(repostBtn.dataset.repostFeed);
        const orig = s.data.posts.find((p) => p.post_id === origPid);
        if (orig) {
          await Services.Feed.recordShare(origPid);
          const u = s.data.currentUser;
          await Services.Feed.createPost({
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: orig.post_type || "academic",
            visibility: "public",
            group_id: null,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: "", en: "" },
            repostedFrom: { author: orig.author, content: orig.content },
            attachment: null,
            likesCount: 0,
            reactionCounts: {},
            sharesCount: 0,
            savesCount: 0,
            likedByMe: false,
            myReaction: null,
            savedByMe: false,
            comments: []
          });
          bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
          renderAll();
          showToast(t("toastPostReposted"), "success");
        }
        return;
      }

      const copyLinkBtn = e.target.closest("[data-copy-post-link]");
      if (copyLinkBtn) {
        const pid = Number(copyLinkBtn.dataset.copyPostLink);
        const url = `${location.origin}${location.pathname}#post-${pid}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        await Services.Feed.recordShare(pid);
        bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
        renderAll();
        showToast(t("toastLinkCopied"), "info");
        return;
      }

      const joinBtn = e.target.closest("[data-toggle-join-group]");
      if (joinBtn) {
        await Services.Groups.toggleJoin(Number(joinBtn.dataset.toggleJoinGroup));
        renderAll();
        return;
      }

      const likeBtn = e.target.closest("[data-toggle-like]");
      if (likeBtn) {
        const pid = Number(likeBtn.dataset.toggleLike);
        await Services.Feed.reactToPost(pid, "like");
        renderAll();
        animatePop(document.querySelector(`[data-toggle-like="${pid}"]`));
        return;
      }

      const saveBtn = e.target.closest("[data-toggle-save]");
      if (saveBtn) {
        const pid = Number(saveBtn.dataset.toggleSave);
        await Services.Feed.toggleSave(pid);
        renderAll();
        animatePop(document.querySelector(`[data-toggle-save="${pid}"]`));
        return;
      }

      const commentToggle = e.target.closest("[data-toggle-comments]");
      if (commentToggle) {
        const pid = Number(commentToggle.dataset.toggleComments);
        if (s.openCommentPostIds.has(pid)) s.openCommentPostIds.delete(pid);
        else s.openCommentPostIds.add(pid);
        renderAll();
        return;
      }

      const delPostBtn = e.target.closest("[data-delete-post]");
      if (delPostBtn) {
        await Services.Feed.deletePost(Number(delPostBtn.dataset.deletePost));
        renderAll();
        return;
      }

      const reportBtn = e.target.closest("[data-open-report]");
      if (reportBtn) {
        const pid = Number(reportBtn.dataset.openReport);
        const post = s.data.posts.find((p) => p.post_id === pid);
        if (post) {
          document.getElementById("report-post-id").value = pid;
          document.getElementById("report-post-preview").textContent = loc(post.content);
          document.getElementById("report-details-input").value = "";
          bootstrap.Modal.getOrCreateInstance(document.getElementById("reportModal")).show();
        }
        return;
      }

      // Friend Requests & Chat Quick Links
      const acceptBtn = e.target.closest("[data-accept-friend]");
      if (acceptBtn) {
        await Services.Profile.acceptFriendRequest(Number(acceptBtn.dataset.acceptFriend));
        renderAll();
        showToast(t("toastFriendAccepted"), "success");
        return;
      }

      const declineBtn = e.target.closest("[data-decline-friend]");
      if (declineBtn) {
        await Services.Profile.declineFriendRequest(Number(declineBtn.dataset.declineFriend));
        renderAll();
        showToast(t("toastFriendDeclined"), "secondary");
        return;
      }

      const chatBtn = e.target.closest("[data-open-chat]");
      if (chatBtn) {
        const pid = Number(chatBtn.dataset.openChat);
        if (Modules.Messenger && getCurrentPageName() === "student") {
          Modules.Messenger.openFloatingChat(pid, router.switchStudentTab);
        } else {
          window.location.href = `${ROUTES.STUDENT}?tab=chat&peer=${encodeURIComponent(pid)}`;
        }
        return;
      }

      // Admin Dashboard Actions
      if (e.target.closest("#admin-jump-announcements-btn")) {
        bootstrap.Tab.getOrCreateInstance(document.getElementById("admin-tab-announcements")).show();
        return;
      }

      const inspectBtn = e.target.closest("[data-inspect-verif]");
      if (inspectBtn) {
        Modules.Admin.openIdInspectModal(Number(inspectBtn.dataset.inspectVerif), false);
        return;
      }

      const openRejectBtn = e.target.closest("[data-open-reject-verif]");
      if (openRejectBtn) {
        Modules.Admin.openIdInspectModal(Number(openRejectBtn.dataset.openRejectVerif), true);
        return;
      }

      const approveVerifBtn = e.target.closest("[data-approve-verif]");
      if (approveVerifBtn) {
        await Modules.Admin.approveVerification(Number(approveVerifBtn.dataset.approveVerif));
        return;
      }

      const modalApproveBtn = e.target.closest("[data-modal-approve-verif]");
      if (modalApproveBtn) {
        await Modules.Admin.approveVerification(Number(modalApproveBtn.dataset.modalApproveVerif));
        bootstrap.Modal.getInstance(document.getElementById("idInspectModal"))?.hide();
        return;
      }

      const modalRejectBtn = e.target.closest("[data-modal-reject-verif]");
      if (modalRejectBtn) {
        const reasonVal = document.getElementById("inspect-rejection-reason")?.value;
        if (await Modules.Admin.rejectVerification(Number(modalRejectBtn.dataset.modalRejectVerif), reasonVal)) {
          bootstrap.Modal.getInstance(document.getElementById("idInspectModal"))?.hide();
        }
        return;
      }

      const resolveRepBtn = e.target.closest("[data-resolve-report]");
      if (resolveRepBtn) {
        await Services.Admin.resolveReportDeletePost(Number(resolveRepBtn.dataset.resolveReport));
        Modules.Admin.renderAdminView();
        showToast(t("toastReportResolved"), "success");
        return;
      }

      const suspendRepBtn = e.target.closest("[data-suspend-report-author]");
      if (suspendRepBtn) {
        await Services.Admin.suspendReportAuthor(Number(suspendRepBtn.dataset.suspendReportAuthor));
        Modules.Admin.renderAdminView();
        showToast(t("toastAuthorSuspended"), "warning");
        return;
      }

      const dismissRepBtn = e.target.closest("[data-dismiss-report]");
      if (dismissRepBtn) {
        await Services.Admin.dismissReport(Number(dismissRepBtn.dataset.dismissReport));
        Modules.Admin.renderAdminView();
        showToast(t("toastReportDismissed"), "secondary");
        return;
      }

      const delAnnBtn = e.target.closest("[data-delete-announcement]");
      if (delAnnBtn) {
        await Services.Admin.deleteAnnouncement(Number(delAnnBtn.dataset.deleteAnnouncement));
        renderAll();
        showToast(t("toastAnnDeleted"), "secondary");
        return;
      }

      const toggleUserBtn = e.target.closest("[data-toggle-user-status]");
      if (toggleUserBtn) {
        await Services.Admin.toggleUserStatus(Number(toggleUserBtn.dataset.toggleUserStatus));
        Modules.Admin.renderAdminView();
        showToast(t("toastUserToggled"), "primary");
      }
    });

    // Delegated File Input Changes
    document.addEventListener("change", (e) => {
      if (e.target.id === "group-mod-preview-toggle") {
        s.groupModPreview = e.target.checked;
        Modules.Groups.renderGroupsView();
        return;
      }

      if (e.target.id === "split-chat-attach-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        s.pendingChatAttachment = formatFileAttachmentMeta(file);
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        e.target.value = "";
        return;
      }

      if (e.target.id === "split-chat-video-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        s.pendingChatAttachment = formatFileAttachmentMeta(file, "video");
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        e.target.value = "";
        return;
      }

      const miniAttInput = e.target.closest("[data-mini-attach-input]");
      if (miniAttInput) {
        const file = miniAttInput.files?.[0];
        const pid = miniAttInput.dataset.miniAttachInput;
        if (!file || !pid) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          miniAttInput.value = "";
          return;
        }
        s.floatingPendingAttachments[pid] = formatFileAttachmentMeta(file);
        Modules.Messenger.updateAttachmentPreviewDOM(pid);
        miniAttInput.value = "";
        return;
      }

      if (e.target.id === "story-media-input") {
        const file = e.target.files?.[0];
        const preview = document.getElementById("story-media-preview");
        const videoCapWrap = document.getElementById("story-video-caption-wrap");
        if (!file || !preview) {
          videoCapWrap?.classList.add("d-none");
          return;
        }
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          preview.innerHTML = "";
          preview.classList.add("d-none");
          videoCapWrap?.classList.add("d-none");
          return;
        }
        preview.classList.remove("d-none");
        if (file.type.startsWith("video/")) {
          videoCapWrap?.classList.remove("d-none");
          preview.innerHTML = `<video src="${escapeHtml(
            URL.createObjectURL(file)
          )}" class="img-fluid rounded" style="max-height:160px" controls muted></video>`;
        } else {
          videoCapWrap?.classList.add("d-none");
          readImageFileAsDataUrl(file, (dataUrl) => {
            preview.innerHTML = `<img src="${escapeHtml(
              dataUrl
            )}" class="img-fluid rounded" style="max-height:160px" alt="preview" />`;
          });
        }
        return;
      }

      if (e.target.id === "verif-file-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          setFieldInvalid(e.target, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        readImageFileAsDataUrl(file, (dataUrl) => {
          s.data.currentUser.uploadedIdPreviewUrl = dataUrl;
          Modules.AuthVerification.renderVerificationView();
        });
        return;
      }

      if (e.target.id === "settings-avatar-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        readImageFileAsDataUrl(file, (dataUrl) => Modules.Settings.setAvatarDraft(dataUrl));
        return;
      }

      if (e.target.id === "settings-cover-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        readImageFileAsDataUrl(file, (dataUrl) => Modules.Settings.setCoverDraft(dataUrl));
        return;
      }

      if (e.target.id === "settings-verif-file-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          setFieldInvalid(e.target, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
        }
      }
    });

    // Preserve mobile keyboard focus when clicking chat submit
    document.addEventListener("mousedown", (e) => {
      if (e.target.closest("#split-chat-form button[type='submit'], [data-mini-chat-form] button[type='submit']")) {
        e.preventDefault();
      }
    });

    // Chat Search & Dynamic Submit Icon
    document.addEventListener("input", (e) => {
      if (e.target.id === "split-chat-search") {
        s.chatSearchQuery = e.target.value;
        Modules.Messenger.renderSplitChatView();
        const input = document.getElementById("split-chat-search");
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
        return;
      }

      if (e.target.id === "split-chat-text-input") {
        const icon = document.getElementById("split-chat-submit-icon");
        if (icon) icon.className = e.target.value.trim() ? "bi bi-send-fill" : "bi bi-hand-thumbs-up-fill";
        return;
      }

      const miniInp = e.target.closest("[data-mini-input]");
      if (miniInp) {
        const pid = miniInp.dataset.miniInput;
        const icon = document.querySelector(`[data-mini-submit-icon="${pid}"]`);
        if (icon) icon.className = miniInp.value.trim() ? "bi bi-send-fill" : "bi bi-hand-thumbs-up-fill";
      }
    });

    // Delegated Form Submissions
    document.addEventListener("submit", async (e) => {
      const commentForm = e.target.closest("[data-comment-form]");
      if (commentForm) {
        e.preventDefault();
        const pid = Number(commentForm.dataset.commentForm);
        const input = commentForm.querySelector("input");
        const val = sanitizeText(input?.value, 1500);
        if (!val) {
          setFieldInvalid(input, t("errRequiredField"));
          return;
        }
        const u = s.data.currentUser;
        await Services.Feed.addComment(pid, {
          comment_id: Date.now(),
          user_id: u.user_id,
          author: u.full_name,
          initials: u.initials,
          avatarColor: u.avatarColor,
          createdAt: { ar: "الآن", en: "Just now" },
          content: { ar: val, en: val },
          likesCount: 0,
          likedByMe: false
        });
        s.openCommentPostIds.add(pid);
        renderAll();
        showToast(t("toastCommentAdded"), "success");
        return;
      }

      if (e.target.id === "story-comment-form") {
        e.preventDefault();
        const idx = Number(e.target.dataset.storyCommentIdx ?? s.activeStoryIndex);
        const inp = document.getElementById("story-comment-input");
        const val = sanitizeText(inp?.value, 500);
        if (!val) {
          setFieldInvalid(inp, t("errRequiredField"));
          return;
        }
        const u = s.data.currentUser;
        await Services.Feed.addStoryComment(idx, {
          id: Date.now(),
          user_id: u.user_id,
          author: u.full_name,
          text: { ar: val, en: val },
          time: { ar: "الآن", en: "Just now" }
        });
        Modules.Stories.refreshCurrentStoryUI({ showLastComment: true });
        showToast(t("toastStoryCommentAdded"), "success");
        return;
      }

      if (e.target.id === "story-chat-reply-form") {
        e.preventDefault();
        const idx = Number(e.target.dataset.storyReplyIdx ?? s.activeStoryIndex);
        const story = (s.data.stories || [])[idx];
        const inp = document.getElementById("story-chat-reply-input");
        const val = sanitizeText(inp?.value, 1500);
        if (!val || !story) {
          setFieldInvalid(inp, t("errRequiredField"));
          return;
        }
        const peerId = story.user_id;
        let peerObj = s.data.friends.find((f) => f.user_id === peerId);
        if (!peerObj) {
          peerObj = {
            user_id: peerId,
            name: story.author,
            initials: story.initials || { ar: "ط", en: "S" },
            avatarColor: story.avatarColor || "#2e4e63",
            faculty: { ar: "زميل جامعي", en: "Campus Classmate" },
            online: true
          };
          s.data.friends.unshift(peerObj);
          if (!s.data.conversations[peerId]) s.data.conversations[peerId] = [];
        }

        const capTxt = loc(story.videoCaption) || loc(story.caption) || t("videoClipLabel");
        Modules.Messenger.sendChatMessage(peerId, val, null, {
          extraProps: {
            storyReply: {
              author: story.author,
              caption: { ar: capTxt.slice(0, 90), en: capTxt.slice(0, 90) }
            }
          }
        });
        bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
        Modules.Messenger.openFloatingChat(peerId, router.switchStudentTab);
        showToast(t("toastStoryReplySent"), "success");
        return;
      }

      if (e.target.id === "group-post-form") {
        e.preventDefault();
        const input = document.getElementById("group-post-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const text = sanitizeText(input?.value, 3000);
        if (!text || s.activeGroupId === null) {
          setFieldInvalid(input, t("toastPostEmpty"));
          input?.focus();
          return;
        }
        const u = s.data.currentUser;

        setButtonLoading(submitBtn, true);
        try {
          await Services.Feed.createPost({
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: "academic",
            visibility: "group",
            group_id: s.activeGroupId,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: text, en: text },
            attachment: null,
            likesCount: 0,
            reactionCounts: {},
            sharesCount: 0,
            savesCount: 0,
            likedByMe: false,
            myReaction: null,
            savedByMe: false,
            comments: []
          });
          Modules.Groups.renderGroupsView();
          showToast(t("toastPostPublished"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "group-pdf-upload-form") {
        e.preventDefault();
        const fileEl = document.getElementById("group-pdf-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const file = fileEl?.files?.[0];
        if (!file || s.activeGroupId === null) {
          setFieldInvalid(fileEl, t("errPdfFileInvalid"));
          return;
        }
        const check = validateUploadFile(file, "pdf");
        if (!check.ok) {
          setFieldInvalid(fileEl, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          return;
        }
        const kb = Math.max(1, Math.round(file.size / 1024));
        setButtonLoading(submitBtn, true);
        try {
          await Services.Groups.uploadPdf(
            s.activeGroupId,
            {
              id: Date.now(),
              title: sanitizeText(file.name, 160),
              size: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
              uploader: s.data.currentUser.full_name,
              date: new Date().toISOString().slice(0, 10)
            },
            file
          );
          Modules.Groups.renderGroupsView();
          showToast(t("toastPdfUploaded"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "split-chat-form") {
        e.preventDefault();
        const peerId = s.activeChatPeerId;
        const textInput = document.getElementById("split-chat-text-input");
        const rawText = sanitizeText(textInput?.value, 2000);
        const attachment = s.pendingChatAttachment;
        const text = !rawText && !attachment ? "👍" : rawText;

        if (!peerId) return;
        s.pendingChatAttachment = null;
        if (textInput) {
          textInput.value = "";
          textInput.focus();
        }
        const icon = document.getElementById("split-chat-submit-icon");
        if (icon) icon.className = "bi bi-hand-thumbs-up-fill";
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        Modules.Messenger.sendChatMessage(peerId, text, attachment);
        return;
      }

      const miniForm = e.target.closest("[data-mini-chat-form]");
      if (miniForm) {
        e.preventDefault();
        const pidStr = miniForm.dataset.miniChatForm;
        const peerId = Number(pidStr);
        const textInput = miniForm.querySelector(`[data-mini-input="${pidStr}"]`);
        const rawText = sanitizeText(textInput?.value, 2000);
        const attachment = s.floatingPendingAttachments[pidStr] || null;
        const text = !rawText && !attachment ? "👍" : rawText;

        delete s.floatingPendingAttachments[pidStr];
        if (textInput) {
          textInput.value = "";
          textInput.focus();
        }
        const icon = document.querySelector(`[data-mini-submit-icon="${pidStr}"]`);
        if (icon) icon.className = "bi bi-hand-thumbs-up-fill";
        Modules.Messenger.updateAttachmentPreviewDOM(pidStr);
        Modules.Messenger.sendChatMessage(peerId, text, attachment);
        return;
      }

      if (e.target.id === "verif-resubmit-form") {
        e.preventDefault();
        const fileInput = document.getElementById("verif-file-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const file = fileInput?.files?.[0] || null;
        if (!file) {
          setFieldInvalid(fileInput, t("errVerifFileRequired"));
          showToast(t("errVerifFileRequired"), "warning");
          return;
        }
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          setFieldInvalid(fileInput, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          return;
        }

        setButtonLoading(submitBtn, true);
        readImageFileAsDataUrl(file, async (dataUrl) => {
          try {
            await Services.Auth.resubmitIdCard(file, dataUrl);
            Modules.AuthVerification.renderVerificationView();
            showToast(t("toastVerifResubmitted"), "success");
          } finally {
            setButtonLoading(submitBtn, false);
          }
        });
        return;
      }

      if (e.target.id === "settings-profile-form") {
        e.preventDefault();
        clearFormValidation(e.target);
        const nameEl = document.getElementById("settings-name-input");
        const facEl = document.getElementById("settings-faculty-input");
        const bioEl = document.getElementById("settings-bio-input");
        const bdEl = document.getElementById("settings-birthdate-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');

        const fullName = sanitizeText(nameEl?.value, 80);
        const faculty = sanitizeText(facEl?.value, 120);
        const bio = sanitizeText(bioEl?.value, 400);

        let valid = true;
        if (fullName.length < 3) {
          setFieldInvalid(nameEl, t("errMinNameLength"));
          valid = false;
        }
        if (!faculty) {
          setFieldInvalid(facEl, t("errRequiredField"));
          valid = false;
        }
        if (!valid) {
          showToast(t("errFormValidationToast"), "warning");
          return;
        }

        const drafts = Modules.Settings.getDrafts();
        setButtonLoading(submitBtn, true);
        try {
          await Services.Profile.updateProfile({
            full_name: fullName,
            faculty,
            bio,
            birth_date: bdEl?.value || "",
            avatarData: drafts.avatarData ?? s.data.currentUser.profile_picture,
            coverData: drafts.coverData ?? s.data.currentUser.cover_picture,
            avatarFile: document.getElementById("settings-avatar-input")?.files?.[0] || null,
            coverFile: document.getElementById("settings-cover-input")?.files?.[0] || null
          });
          Modules.Settings.resetDrafts();
          renderAll();
          showToast(t("toastProfileUpdated"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "settings-verif-upload-form") {
        e.preventDefault();
        const fileInput = document.getElementById("settings-verif-file-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const file = fileInput?.files?.[0] || null;
        if (!file) {
          setFieldInvalid(fileInput, t("errVerifFileRequired"));
          showToast(t("errVerifFileRequired"), "warning");
          return;
        }
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          setFieldInvalid(fileInput, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          return;
        }
        setButtonLoading(submitBtn, true);
        readImageFileAsDataUrl(file, async (dataUrl) => {
          try {
            await Services.Auth.resubmitIdCard(file, dataUrl);
            Modules.Settings.renderSettingsView();
            showToast(t("toastVerifResubmitted"), "success");
          } finally {
            setButtonLoading(submitBtn, false);
          }
        });
        return;
      }

      if (e.target.id === "settings-privacy-form") {
        e.preventDefault();
        const prefs = {
          notifyComments: Boolean(document.getElementById("pref-notify-comments")?.checked),
          notifyReactions: Boolean(document.getElementById("pref-notify-reactions")?.checked),
          notifyMessages: Boolean(document.getElementById("pref-notify-messages")?.checked),
          notifyOfficial: Boolean(document.getElementById("pref-notify-official")?.checked),
          privacyProfileScope: document.getElementById("pref-profile-scope")?.value || "campus",
          privacyShowOnline: Boolean(document.getElementById("pref-show-online")?.checked),
          privacyAllowMessages: Boolean(document.getElementById("pref-allow-messages")?.checked),
          privacyShowPostStats: Boolean(document.getElementById("pref-show-post-stats")?.checked)
        };
        s.data.currentUser.preferences = prefs;
        s.data.authorStatsPrivacy = s.data.authorStatsPrivacy || {};
        s.data.authorStatsPrivacy[s.data.currentUser.user_id] = prefs.privacyShowPostStats;
        try {
          localStorage.setItem(STORAGE_KEYS.USER_PREFS, JSON.stringify(prefs));
        } catch (_) {}
        Store.saveState?.();
        showToast(t("toastPrefsSaved"), "success");
      }
    });

    // Modals & Admin Forms
    document.getElementById("report-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = Number(document.getElementById("report-post-id").value);
      const reason = document.getElementById("report-reason-select").value;
      const details = document.getElementById("report-details-input").value.trim();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const post = s.data.posts.find((p) => p.post_id === pid);

      setButtonLoading(submitBtn, true);
      try {
        if (post) {
          await Services.Feed.reportPost({
            report_id: Date.now(),
            post_id: pid,
            postAuthorId: post.user_id,
            postAuthorName: post.author,
            reporterName: s.data.currentUser.full_name,
            postPreview: post.content,
            reason,
            details: details ? { ar: details, en: details } : null,
            status: "pending",
            createdAt: new Date().toISOString().slice(0, 16).replace("T", " ")
          });
        }
        bootstrap.Modal.getInstance(document.getElementById("reportModal"))?.hide();
        showToast(t("toastReportSubmitted"), "success");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("open-profile-modal-btn")?.addEventListener("click", () => {
      const u = s.data.currentUser;
      s.profileAvatarDraft = u.profile_picture || "";
      s.profileCoverDraft = u.cover_picture || "";

      document.getElementById("profile-name-input").value = loc(u.full_name);
      document.getElementById("profile-faculty-input").value = loc(u.faculty);
      document.getElementById("profile-bio-input").value = loc(u.bio);
      document.getElementById("profile-birthdate-input").value = u.birth_date;
      document.getElementById("profile-avatar-input").value = "";
      document.getElementById("profile-cover-input").value = "";
      clearFormValidation(document.getElementById("profile-edit-form"));

      applyAvatarElement(document.getElementById("profile-avatar-preview"), loc(u.initials), s.profileAvatarDraft);
      applyCoverElement(document.getElementById("profile-cover-preview"), s.profileCoverDraft);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("profileModal")).show();
    });

    document.getElementById("profile-avatar-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const check = validateUploadFile(file, "image");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      readImageFileAsDataUrl(file, (dataUrl) => {
        s.profileAvatarDraft = dataUrl;
        applyAvatarElement(document.getElementById("profile-avatar-preview"), loc(s.data.currentUser.initials), dataUrl);
      });
    });

    document.getElementById("profile-avatar-reset-btn")?.addEventListener("click", () => {
      s.profileAvatarDraft = "";
      document.getElementById("profile-avatar-input").value = "";
      applyAvatarElement(document.getElementById("profile-avatar-preview"), loc(s.data.currentUser.initials), "");
    });

    document.getElementById("profile-cover-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const check = validateUploadFile(file, "image");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      readImageFileAsDataUrl(file, (dataUrl) => {
        s.profileCoverDraft = dataUrl;
        applyCoverElement(document.getElementById("profile-cover-preview"), dataUrl);
      });
    });

    document.getElementById("profile-cover-reset-btn")?.addEventListener("click", () => {
      s.profileCoverDraft = "";
      document.getElementById("profile-cover-input").value = "";
      applyCoverElement(document.getElementById("profile-cover-preview"), "");
    });

    document.getElementById("profile-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const nameEl = document.getElementById("profile-name-input");
      const facEl = document.getElementById("profile-faculty-input");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const fullName = sanitizeText(nameEl.value, 80);
      const faculty = sanitizeText(facEl.value, 120);

      let valid = true;
      if (fullName.length < 3) {
        setFieldInvalid(nameEl, t("errMinNameLength"));
        valid = false;
      }
      if (!faculty) {
        setFieldInvalid(facEl, t("errRequiredField"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        await Services.Profile.updateProfile({
          full_name: fullName,
          faculty,
          bio: sanitizeText(document.getElementById("profile-bio-input").value, 400),
          birth_date: document.getElementById("profile-birthdate-input").value,
          avatarData: s.profileAvatarDraft,
          coverData: s.profileCoverDraft,
          avatarFile: document.getElementById("profile-avatar-input").files?.[0] || null,
          coverFile: document.getElementById("profile-cover-input").files?.[0] || null
        });
        bootstrap.Modal.getInstance(document.getElementById("profileModal"))?.hide();
        renderAll();
        showToast(t("toastProfileUpdated"), "success");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("admin-inline-announcement-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const titleEl = document.getElementById("inline-ann-title");
      const deptEl = document.getElementById("inline-ann-dept");
      const bodyEl = document.getElementById("inline-ann-body");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const title = titleEl.value.trim();
      const dept = deptEl.value.trim();
      const body = bodyEl.value.trim();

      let valid = true;
      if (!title) {
        setFieldInvalid(titleEl, t("errRequiredField"));
        valid = false;
      }
      if (!dept) {
        setFieldInvalid(deptEl, t("errRequiredField"));
        valid = false;
      }
      if (!body) {
        setFieldInvalid(bodyEl, t("errRequiredField"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        e.target.reset();
        await Modules.Admin.publishOfficialAnnouncement(title, dept, body, renderAll);
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("admin-announcement-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const titleEl = document.getElementById("ann-title-input");
      const deptEl = document.getElementById("ann-dept-input");
      const bodyEl = document.getElementById("ann-body-input");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const title = titleEl.value.trim();
      const dept = deptEl.value.trim();
      const body = bodyEl.value.trim();

      let valid = true;
      if (!title) {
        setFieldInvalid(titleEl, t("errRequiredField"));
        valid = false;
      }
      if (!dept) {
        setFieldInvalid(deptEl, t("errRequiredField"));
        valid = false;
      }
      if (!body) {
        setFieldInvalid(bodyEl, t("errRequiredField"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        e.target.reset();
        bootstrap.Modal.getInstance(document.getElementById("announcementModal"))?.hide();
        await Modules.Admin.publishOfficialAnnouncement(title, dept, body, renderAll);
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("add-story-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const mediaInput = document.getElementById("story-media-input");
      const caption = sanitizeText(document.getElementById("story-caption-input")?.value, 500);
      const videoCaption = sanitizeText(document.getElementById("story-video-caption-input")?.value, 300);
      const allowRepost = document.getElementById("story-allow-repost-check")?.checked ?? true;
      const activeSwatch = document.querySelector(".sh-story-swatch.active");
      const bg = activeSwatch ? activeSwatch.dataset.storyBg : "linear-gradient(135deg,#233c4d,#3d6884)";
      const file = mediaInput?.files?.[0];

      if (!file && !caption && !videoCaption) {
        showToast(t("storyEmptyErr"), "warning");
        return;
      }

      const finalize = async (mediaUrl, mediaType) => {
        const u = s.data.currentUser;
        const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const finalCap = mediaType === "video" ? videoCaption || caption : caption || videoCaption;
        await Services.Feed.createStory(
          {
            story_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            mediaUrl: mediaUrl || null,
            mediaType: mediaType || null,
            caption: { ar: finalCap, en: finalCap },
            videoCaption: mediaType === "video" && videoCaption ? { ar: videoCaption, en: videoCaption } : null,
            allowRepost,
            repostedFrom: null,
            reactions: {},
            myReaction: null,
            comments: [],
            bg,
            createdAt: { ar: nowTime, en: nowTime },
            viewed: false
          },
          file || null
        );
        bootstrap.Modal.getInstance(document.getElementById("addStoryModal"))?.hide();
        e.target.reset();
        const allowChk = document.getElementById("story-allow-repost-check");
        if (allowChk) allowChk.checked = true;
        document.getElementById("story-video-caption-wrap")?.classList.add("d-none");
        const preview = document.getElementById("story-media-preview");
        if (preview) {
          preview.innerHTML = "";
          preview.classList.add("d-none");
        }
        Modules.Stories.renderStoriesStrip();
        showToast(t("toastStoryPublished"), "success");
      };

      if (file) {
        if (file.type.startsWith("video/")) {
          await finalize(URL.createObjectURL(file), "video");
        } else {
          readImageFileAsDataUrl(file, (dataUrl) => finalize(dataUrl, "image"));
        }
      } else {
        await finalize(null, null);
      }
    });

    document.getElementById("callModal")?.addEventListener("hidden.bs.modal", () => {
      if (s.activeCallState?.timerId) clearInterval(s.activeCallState.timerId);
      s.activeCallState = null;
    });

    let lastWasMobile = window.innerWidth < 768;
    window.addEventListener("resize", () => {
      const nowMobile = window.innerWidth < 768;
      if (nowMobile !== lastWasMobile) {
        lastWasMobile = nowMobile;
        if (getCurrentPageName() === "student" && s.studentTab === "chat") {
          Modules.Messenger?.renderSplitChatView();
        }
        Modules.Messenger?.renderFloatingChatDock();
      }
    });
  }

  // Application Boot
  document.addEventListener("DOMContentLoaded", () => {
    const page = getCurrentPageName();
    const s = Store.state;
    const u = s.data.currentUser;

    // Enforce route & role guard cleanly on multi-page entry
    const verdict = window.StudentHub.Guard?.evaluateRouteAccess(page, {
      isAuthenticated: s.isAuthenticated,
      role: u.role,
      verification_status: u.verification_status
    });
    if (verdict && !verdict.allow && verdict.redirect) {
      window.location.replace(verdict.redirect);
      return;
    }

    document.documentElement.classList.remove("sh-guard-pending");
    Modules.Layout?.renderSharedChrome();
    bindEvents();
    applyTheme(s.theme);
    applyLanguage(s.lang);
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
