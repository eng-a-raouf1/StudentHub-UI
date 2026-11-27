/* =========================================================
   StudentHub Application Controller (ES6 Vanilla JS)
   ========================================================= */

(() => {
  "use strict";

  const BOOTSTRAP_RTL =
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css";
  const BOOTSTRAP_LTR =
    "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css";

  const appState = {
    lang: localStorage.getItem("sh_lang") || "ar",
    theme: localStorage.getItem("sh_theme") || "light",
    isAuthenticated: true,
    roleView: "student", // "student" | "verification" | "admin"
    studentTab: "feed", // "feed" | "groups" | "profile" | "chat"
    feedScope: "all", // "all" | "saved" | "mine"
    postTypeFilter: "all",
    selectedGroupId: null,
    groupCategoryFilter: "all", // "all" | "faculty" | "year" | "department"
    activeGroupId: null,
    activeGroupSubTab: "posts", // "posts" | "files" | "members"
    groupModPreview: false,
    profileSubTab: "posts", // "posts" | "friends" | "requests"
    activeChatPeerId: 102,
    mobileShowChat: false,
    chatSearchQuery: "",
    pendingChatAttachment: null,
    activeStoryIndex: 0,
    profileAvatarDraft: "",
    profileCoverDraft: "",
    searchQuery: "",
    openCommentPostIds: new Set([1001]),
    data: window.StudentHubInitialData()
  };

  // Helpers
  function applyAvatarElement(el, initialsText, avatarUrl) {
    if (!el) return;
    if (avatarUrl) {
      el.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="Avatar" />`;
    } else {
      el.textContent = initialsText;
    }
  }

  function applyCoverElement(el, coverUrl) {
    if (!el) return;
    el.style.backgroundImage = coverUrl ? `url("${coverUrl}")` : "";
  }

  function getPostAvatarHtml(userId, initialsText) {
    const u = appState.data.currentUser;
    if (userId === u.user_id && u.profile_picture) {
      return `<img src="${escapeHtml(u.profile_picture)}" alt="Avatar" />`;
    }
    return escapeHtml(initialsText);
  }
  const t = (key) => {
    const dict = window.StudentHubI18n[appState.lang] || window.StudentHubI18n.ar;
    return dict[key] ?? key;
  };

  const loc = (val) => {
    if (val == null) return "";
    if (typeof val === "string") return val;
    return val[appState.lang] ?? val.ar ?? val.en ?? "";
  };

  const escapeHtml = (str) =>
    String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  function showToast(message, variant = "primary") {
    const container = document.getElementById("toast-container");
    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center text-bg-${variant} border-0`;
    toastEl.setAttribute("role", "alert");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 3200 });
    toast.show();
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
  }

  function readImageFileAsDataUrl(file, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => callback(ev.target.result);
    reader.readAsDataURL(file);
  }

  // =========================================================
  // LANGUAGE (RTL/LTR) & THEME (LIGHT/DARK)
  // =========================================================
  function applyLanguage(lang) {
    appState.lang = lang;
    localStorage.setItem("sh_lang", lang);

    const toastContainer = document.getElementById("toast-container");
    if (toastContainer) toastContainer.innerHTML = "";

    const html = document.documentElement;
    const isRtl = lang === "ar";
    html.setAttribute("lang", lang);
    html.setAttribute("dir", isRtl ? "rtl" : "ltr");

    const bsLink = document.getElementById("bootstrap-css");
    const targetHref = isRtl ? BOOTSTRAP_RTL : BOOTSTRAP_LTR;
    if (bsLink.getAttribute("href") !== targetHref) {
      bsLink.setAttribute("href", targetHref);
    }

    document.title = t("pageTitle");
    document.getElementById("lang-toggle-label").textContent = isRtl ? "English" : "العربية";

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

  function applyTheme(theme) {
    appState.theme = theme;
    localStorage.setItem("sh_theme", theme);
    document.documentElement.setAttribute("data-bs-theme", theme);

    const icon = document.getElementById("theme-toggle-icon");
    if (icon) {
      icon.className = theme === "dark" ? "bi bi-sun-fill text-warning" : "bi bi-moon-stars-fill";
    }
  }

  // =========================================================
  // ROLE & SUB-VIEW SWITCHING
  // =========================================================
  function syncAuthUI() {
    const loggedIn = appState.isAuthenticated;
    document.querySelectorAll(".sh-auth-only").forEach((el) => {
      el.classList.toggle("d-none", !loggedIn);
    });
    const navLoginBtn = document.getElementById("nav-login-btn");
    if (navLoginBtn) navLoginBtn.classList.toggle("d-none", loggedIn);
  }

  function performLogin(email, password) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const alertEl = document.getElementById("login-error-alert");
    const account = appState.data.authAccounts.find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === password
    );

    if (!account) {
      if (alertEl) {
        alertEl.textContent = t("loginErrorInvalid");
        alertEl.classList.remove("d-none");
      }
      return false;
    }

    const managed = appState.data.managedUsers.find((u) => u.user_id === account.user_id);
    if (managed && managed.status === "suspended") {
      if (alertEl) {
        alertEl.textContent = t("loginErrorSuspended");
        alertEl.classList.remove("d-none");
      }
      return false;
    }

    if (alertEl) alertEl.classList.add("d-none");
    appState.isAuthenticated = true;

    if (account.role === "student") {
      const u = appState.data.currentUser;
      u.user_id = account.user_id;
      u.email = account.email;
      u.full_name = account.full_name;
      u.initials = account.initials;
      u.faculty = account.faculty;
      u.avatarColor = account.avatarColor;
    }

    syncAuthUI();
    switchRoleView(account.role === "admin" ? "admin" : "student");
    if (account.role !== "admin") switchStudentTab("feed");
    showToast(t("toastLoginSuccess"), "success");
    return true;
  }

  function performLogout() {
    appState.isAuthenticated = false;
    syncAuthUI();
    switchRoleView("verification");
    const loginTabBtn = document.getElementById("tab-auth-login-btn");
    if (loginTabBtn) bootstrap.Tab.getOrCreateInstance(loginTabBtn).show();
    document.getElementById("login-error-alert")?.classList.add("d-none");
    showToast(t("toastLogoutSuccess"), "info");
  }

  function switchRoleView(viewName) {
    if ((viewName === "student" || viewName === "admin") && !appState.isAuthenticated) {
      appState.isAuthenticated = true;
      syncAuthUI();
    }
    appState.roleView = viewName;
    document.querySelectorAll(".role-view").forEach((sec) => sec.classList.add("d-none"));
    const activeSec = document.getElementById(`view-${viewName}`);
    if (activeSec) activeSec.classList.remove("d-none");

    document.querySelectorAll("[data-role-view]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.roleView === viewName);
    });

    renderAll();
  }

  function switchStudentTab(tabName) {
    if (appState.roleView !== "student") {
      switchRoleView("student");
    }
    appState.studentTab = tabName;

    document.querySelectorAll(".student-subview").forEach((el) => el.classList.add("d-none"));
    const target = document.getElementById(`student-subview-${tabName}`);
    if (target) target.classList.remove("d-none");

    document.querySelectorAll("[data-student-tab]").forEach((btn) => {
      if (btn.classList.contains("dropdown-item") || btn.classList.contains("list-group-item") || btn.id === "sidebar-user-name") {
        return;
      }
      btn.classList.toggle("active", btn.dataset.studentTab === tabName);
    });

    renderAll();
  }

  // =========================================================
  // NAVBAR RENDERERS
  // =========================================================
  function renderNavbarUser() {
    const u = appState.data.currentUser;
    const initials = loc(u.initials);
    const fullName = loc(u.full_name);
    const shortName = fullName.split(" ").slice(0, 2).join(" ");

    applyAvatarElement(document.getElementById("nav-user-avatar"), initials, u.profile_picture);
    document.getElementById("nav-user-name").textContent = shortName;
    document.getElementById("dropdown-user-name").textContent = fullName;
    document.getElementById("dropdown-user-meta").textContent = loc(u.faculty);

    applyAvatarElement(document.getElementById("sidebar-avatar"), initials, u.profile_picture);
    applyAvatarElement(document.getElementById("composer-avatar"), initials, u.profile_picture);
    applyCoverElement(document.querySelector(".sh-profile-cover"), u.cover_picture);
    document.getElementById("sidebar-user-name").textContent = fullName;
    document.getElementById("sidebar-user-faculty").textContent = loc(u.faculty);
    document.getElementById("sidebar-user-bio").textContent = loc(u.bio);

    const myPostsCount = appState.data.posts.filter((p) => p.user_id === u.user_id).length;
    const joinedGroupsCount = appState.data.groups.filter((g) => g.joined).length;
    document.getElementById("stat-posts-count").textContent = myPostsCount;
    document.getElementById("stat-friends-count").textContent = appState.data.friends.length;
    document.getElementById("stat-groups-count").textContent = joinedGroupsCount;
  }

  function renderNotifications() {
    const list = document.getElementById("notifications-list");
    const badge = document.getElementById("notif-badge");
    const notifs = appState.data.notifications;
    const unreadCount = notifs.filter((n) => n.unread).length;

    badge.textContent = unreadCount;
    badge.classList.toggle("d-none", unreadCount === 0);

    if (!notifs.length) {
      list.innerHTML = `<div class="p-3 text-center text-body-secondary small">${escapeHtml(t("noNotifs"))}</div>`;
      return;
    }

    const iconMap = {
      comment: "bi-chat-left-text-fill text-primary",
      like: "bi-heart-fill text-danger",
      official: "bi-megaphone-fill text-warning"
    };

    list.innerHTML = notifs
      .map(
        (n) => `
      <div class="p-3 border-bottom sh-notif-item ${n.unread ? "unread" : ""}" data-notif-id="${n.id}">
        <div class="d-flex gap-2 align-items-start">
          <i class="bi ${iconMap[n.type] || "bi-bell-fill text-primary"} mt-1"></i>
          <div class="flex-grow-1">
            <div class="small fw-semibold">${escapeHtml(loc(n.text))}</div>
            <div class="x-small text-body-secondary mt-1">${escapeHtml(loc(n.time))}</div>
          </div>
          ${n.unread ? '<span class="badge rounded-pill bg-primary p-1"></span>' : ""}
        </div>
      </div>`
      )
      .join("");
  }

  function renderMessagesDropdown() {
    const list = document.getElementById("messages-dropdown-list");
    const friends = appState.data.friends;
    const badge = document.getElementById("msg-badge");
    badge.textContent = friends.filter((f) => f.online).length;

    list.innerHTML = friends
      .map((f) => {
        const msgs = appState.data.conversations[f.user_id] || [];
        const lastMsg = msgs[msgs.length - 1];
        const preview = lastMsg ? loc(lastMsg.text) : loc(f.faculty);
        return `
        <button type="button" class="dropdown-item p-3 border-bottom d-flex align-items-center gap-2 text-wrap" data-open-chat="${f.user_id}">
          <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${f.avatarColor}">
            ${escapeHtml(loc(f.initials))}
          </span>
          <div class="flex-grow-1 overflow-hidden">
            <div class="d-flex justify-content-between align-items-center">
              <span class="fw-semibold small text-truncate">${escapeHtml(loc(f.name))}</span>
              <span class="x-small ${f.online ? "text-success" : "text-body-secondary"}">
                ${f.online ? "●" : ""}
              </span>
            </div>
            <div class="x-small text-body-secondary text-truncate">${escapeHtml(preview)}</div>
          </div>
        </button>`;
      })
      .join("");
  }

  // =========================================================
  // SHARED POST CARD RENDERER (Used in Feed, Group, Profile)
  // =========================================================
  function getPostBadge(type) {
    const map = {
      summary: { cls: "text-bg-success", label: t("typeSummary"), icon: "bi-file-earmark-text-fill" },
      question: { cls: "text-bg-warning", label: t("typeQuestion"), icon: "bi-question-circle-fill" },
      academic: { cls: "text-bg-primary-soft", label: t("typeAcademic"), icon: "bi-mortarboard-fill" },
      social: { cls: "text-bg-info", label: t("typeSocial"), icon: "bi-calendar-event-fill" },
      announcement: { cls: "text-bg-danger", label: t("typeAnnouncement"), icon: "bi-megaphone-fill" }
    };
    return map[type] || map.academic;
  }

  function renderPostCard(post, { allowModeratorDelete = false } = {}) {
    const badge = getPostBadge(post.post_type);
    const groupObj = post.group_id
      ? appState.data.groups.find((g) => g.group_id === post.group_id)
      : null;
    const commentsOpen = appState.openCommentPostIds.has(post.post_id);

    return `
      <article class="card sh-card sh-post-card ${post.isOfficial ? "border-danger-subtle" : ""}" data-post-id="${
        post.post_id
      }">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
            <div class="d-flex align-items-center gap-2">
              <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${post.avatarColor}">
                ${getPostAvatarHtml(post.user_id, loc(post.initials))}
              </span>
              <div>
                <div class="d-flex align-items-center gap-1 flex-wrap">
                  <span class="fw-bold">${escapeHtml(loc(post.author))}</span>
                  ${
                    post.verified
                      ? `<i class="bi bi-patch-check-fill text-primary small" title="${escapeHtml(
                          t("verifiedStudent")
                        )}"></i>`
                      : ""
                  }
                  <span class="badge ${badge.cls} x-small ms-1">
                    <i class="bi ${badge.icon} me-1"></i>${escapeHtml(badge.label)}
                  </span>
                </div>
                <div class="x-small text-body-secondary">
                  ${escapeHtml(loc(post.faculty))} • ${escapeHtml(loc(post.createdAt))}
                  ${
                    groupObj
                      ? ` • <span class="text-primary fw-semibold">${escapeHtml(loc(groupObj.name))}</span>`
                      : ""
                  }
                </div>
              </div>
            </div>

            <div class="d-flex align-items-center gap-1">
              ${
                allowModeratorDelete
                  ? `<button type="button" class="btn btn-sm btn-outline-danger py-0 px-2 x-small fw-semibold" data-mod-delete-post="${
                      post.post_id
                    }">
                      <i class="bi bi-shield-x me-1"></i>${escapeHtml(t("modDeletePostBtn"))}
                    </button>`
                  : ""
              }
              <div class="dropdown">
                <button class="btn btn-sm btn-link text-body-secondary p-1" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <i class="bi bi-three-dots"></i>
                </button>
                <ul class="dropdown-menu dropdown-menu-end">
                  <li>
                    <button type="button" class="dropdown-item d-flex align-items-center gap-2 text-danger" data-open-report="${
                      post.post_id
                    }">
                      <i class="bi bi-flag-fill"></i>
                      <span>${escapeHtml(t("reportBtn"))}</span>
                    </button>
                  </li>
                  ${
                    post.user_id === appState.data.currentUser.user_id
                      ? `<li>
                          <button type="button" class="dropdown-item d-flex align-items-center gap-2" data-delete-post="${post.post_id}">
                            <i class="bi bi-trash"></i>
                            <span>${escapeHtml(t("deleteBtn"))}</span>
                          </button>
                        </li>`
                      : ""
                  }
                </ul>
              </div>
            </div>
          </div>

          <p class="mb-3 lh-base">${escapeHtml(loc(post.content))}</p>

          ${
            post.attachment
              ? `<div class="p-2 px-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between mb-3">
                  <div class="d-flex align-items-center gap-2">
                    <i class="bi bi-file-earmark-pdf-fill text-danger fs-4"></i>
                    <div>
                      <div class="small fw-semibold">${escapeHtml(post.attachment.name)}</div>
                      <div class="x-small text-body-secondary">${escapeHtml(post.attachment.size)}</div>
                    </div>
                  </div>
                  <span class="badge text-bg-primary-soft">PDF</span>
                </div>`
              : ""
          }

          <div class="d-flex justify-content-between align-items-center x-small text-body-secondary pb-2 mb-2 border-bottom">
            <span>
              <i class="bi bi-heart-fill text-danger me-1"></i>
              <span>${post.likesCount}</span>
            </span>
            <span>
              <button type="button" class="btn btn-link p-0 x-small text-body-secondary text-decoration-none" data-toggle-comments="${
                post.post_id
              }">
                ${post.comments.length} ${escapeHtml(t("commentsLabel"))}
              </button>
            </span>
          </div>

          <div class="row g-1 text-center">
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100 ${
                post.likedByMe ? "liked" : ""
              }" data-toggle-like="${post.post_id}">
                <i class="bi ${post.likedByMe ? "bi-heart-fill" : "bi-heart"} me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(
                  post.likedByMe ? t("likedBtn") : t("likeBtn")
                )}</span>
              </button>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100" data-toggle-comments="${
                post.post_id
              }">
                <i class="bi bi-chat-dots me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(t("commentBtn"))}</span>
              </button>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100 ${
                post.savedByMe ? "saved" : ""
              }" data-toggle-save="${post.post_id}">
                <i class="bi ${post.savedByMe ? "bi-bookmark-fill" : "bi-bookmark"} me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(
                  post.savedByMe ? t("savedBtn") : t("saveBtn")
                )}</span>
              </button>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100" data-open-report="${
                post.post_id
              }">
                <i class="bi bi-flag me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(t("reportBtn"))}</span>
              </button>
            </div>
          </div>

          <div class="mt-3 pt-3 border-top ${commentsOpen ? "" : "d-none"}" id="comments-box-${
        post.post_id
      }">
            <div class="d-flex flex-column gap-2 mb-3">
              ${post.comments
                .map(
                  (c) => `
                <div class="d-flex gap-2 align-items-start">
                  <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${c.avatarColor}">
                    ${escapeHtml(loc(c.initials))}
                  </span>
                  <div class="sh-comment-bubble flex-grow-1">
                    <div class="d-flex justify-content-between align-items-center">
                      <span class="fw-bold x-small">${escapeHtml(loc(c.author))}</span>
                      <span class="x-small text-body-secondary">${escapeHtml(loc(c.createdAt))}</span>
                    </div>
                    <div class="small mt-1">${escapeHtml(loc(c.content))}</div>
                  </div>
                </div>`
                )
                .join("")}
            </div>

            <form class="d-flex gap-2" data-comment-form="${post.post_id}">
              <input
                type="text"
                class="form-control form-control-sm"
                placeholder="${escapeHtml(t("addCommentPlaceholder"))}"
                required
              />
              <button type="submit" class="btn btn-primary btn-sm px-3 fw-semibold">
                ${escapeHtml(t("sendCommentBtn"))}
              </button>
            </form>
          </div>
        </div>
      </article>`;
  }

  // =========================================================
  // SUB-VIEW 1A: NEWS FEED RENDERERS
  // =========================================================
  function renderGroupsSidebar() {
    const container = document.getElementById("groups-sidebar-list");
    const select = document.getElementById("new-post-group");
    const groups = appState.data.groups;
    const joinedCount = groups.filter((g) => g.joined).length;
    document.getElementById("joined-groups-badge").textContent = joinedCount;

    container.innerHTML = groups
      .map(
        (g) => `
      <div class="sh-group-item p-2 d-flex align-items-start justify-content-between gap-2 ${
        appState.selectedGroupId === g.group_id ? "bg-primary-subtle" : ""
      }">
        <button type="button" class="btn btn-link text-start p-0 text-decoration-none flex-grow-1" data-open-group-detail="${
          g.group_id
        }">
          <div class="d-flex align-items-center gap-2">
            <span class="sh-avatar sh-avatar-sm text-bg-primary-soft rounded-3">
              <i class="bi ${g.icon}"></i>
            </span>
            <div>
              <div class="small fw-bold text-body">${escapeHtml(loc(g.name))}</div>
              <div class="x-small text-body-secondary">
                ${escapeHtml(loc(g.type))} • ${g.membersCount} ${escapeHtml(t("membersWord"))}
                ${
                  g.isModerator
                    ? `<span class="badge text-bg-info ms-1">${escapeHtml(t("groupModBadge"))}</span>`
                    : ""
                }
              </div>
            </div>
          </div>
        </button>
        <button type="button" class="btn btn-sm ${
          g.joined ? "btn-outline-secondary" : "btn-outline-primary"
        } py-0 px-2 x-small flex-shrink-0" data-toggle-join-group="${g.group_id}">
          ${escapeHtml(g.joined ? t("joinedGroup") : t("joinGroup"))}
        </button>
      </div>`
      )
      .join("");

    select.innerHTML = groups
      .filter((g) => g.joined)
      .map((g) => `<option value="${g.group_id}">${escapeHtml(loc(g.name))}</option>`)
      .join("");
  }

  function renderNewsFeed() {
    const container = document.getElementById("news-feed-container");
    const banner = document.getElementById("feed-context-banner");
    const bannerText = document.getElementById("feed-context-text");

    const allPosts = appState.data.posts;
    document.getElementById("nav-all-count").textContent = allPosts.length;
    document.getElementById("nav-saved-count").textContent = allPosts.filter((p) => p.savedByMe).length;

    let filtered = [...allPosts];
    if (appState.feedScope === "saved") {
      filtered = filtered.filter((p) => p.savedByMe);
    } else if (appState.feedScope === "mine") {
      filtered = filtered.filter((p) => p.user_id === appState.data.currentUser.user_id);
    }
    if (appState.postTypeFilter !== "all") {
      filtered = filtered.filter((p) => p.post_type === appState.postTypeFilter);
    }
    if (appState.selectedGroupId !== null) {
      filtered = filtered.filter((p) => p.group_id === appState.selectedGroupId);
    }

    const q = appState.searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (p) =>
          loc(p.content).toLowerCase().includes(q) ||
          loc(p.author).toLowerCase().includes(q) ||
          loc(p.faculty).toLowerCase().includes(q)
      );
    }

    const contextMessages = [];
    if (appState.selectedGroupId !== null) {
      const grp = appState.data.groups.find((g) => g.group_id === appState.selectedGroupId);
      if (grp) contextMessages.push(`${t("filteringByGroup")} ${loc(grp.name)}`);
    }
    if (q) contextMessages.push(`${t("filteringBySearch")} "${appState.searchQuery}"`);
    if (appState.feedScope === "saved") contextMessages.push(t("filteringBySaved"));
    if (appState.feedScope === "mine") contextMessages.push(t("filteringByMine"));

    if (contextMessages.length) {
      banner.classList.remove("d-none");
      banner.classList.add("d-flex");
      bannerText.textContent = contextMessages.join(" • ");
    } else {
      banner.classList.add("d-none");
      banner.classList.remove("d-flex");
    }

    if (!filtered.length) {
      container.innerHTML = `
        <div class="card sh-card p-5 text-center text-body-secondary">
          <i class="bi bi-journal-x fs-1 mb-2 opacity-50"></i>
          <p class="mb-0 fw-semibold">${escapeHtml(t("noPostsFound"))}</p>
        </div>`;
      return;
    }

    container.innerHTML = filtered.map((post) => renderPostCard(post)).join("");
    renderStoriesStrip();
  }

  // =========================================================
  // STORIES STRIP
  // =========================================================
  function renderStoriesStrip() {
    const card = document.getElementById("stories-strip-card");
    if (!card) return;
    const u = appState.data.currentUser;
    const stories = appState.data.stories || [];

    const addBtn = `
      <div class="sh-story-item" data-add-story-btn style="cursor:pointer;" data-bs-toggle="modal" data-bs-target="#addStoryModal">
        <div class="sh-story-ring" style="background:linear-gradient(135deg,#1d4ed8,#06b6d4)">
          <div class="sh-story-inner ${u.profile_picture ? "" : "d-flex align-items-center justify-content-center fw-bold text-white"}"
               style="${u.profile_picture ? `background-image:url('${escapeHtml(u.profile_picture)}');background-size:cover;background-position:center` : `background:${u.avatarColor}`}">
            ${u.profile_picture ? "" : escapeHtml(loc(u.initials))}
            <span class="sh-story-plus-badge"><i class="bi bi-plus-lg"></i></span>
          </div>
        </div>
        <div class="sh-story-label">${escapeHtml(t("addStoryLabel"))}</div>
      </div>`;

    const storyItems = stories.map((s, idx) => {
      const peer = appState.data.friends.find(f => f.user_id === s.user_id);
      const isMe = s.user_id === u.user_id;
      const name = isMe ? loc(u.full_name) : (peer ? loc(peer.name) : "Student");
      const initials = isMe ? loc(u.initials) : (peer ? loc(peer.initials) : "S");
      const color = isMe ? u.avatarColor : (peer ? peer.avatarColor : "#6366f1");
      const avatarUrl = isMe ? u.profile_picture : "";
      const viewed = s.viewed;
      return `
        <div class="sh-story-item" data-open-story="${idx}" style="cursor:pointer;">
          <div class="sh-story-ring" style="background:${viewed ? "#6b7280" : "linear-gradient(135deg,#f97316,#ec4899,#6366f1)"}">
            <div class="sh-story-inner ${avatarUrl ? "" : "d-flex align-items-center justify-content-center fw-bold text-white"}"
                 style="${avatarUrl ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center` : `background:${color}`}">
              ${avatarUrl ? "" : escapeHtml(initials)}
            </div>
          </div>
          <div class="sh-story-label">${escapeHtml(name.length > 8 ? name.slice(0, 8) + "…" : name)}</div>
        </div>`;
    }).join("");

    card.innerHTML = `<div class="sh-stories-scroll">${addBtn}${storyItems}</div>`;
  }

  function openStoryViewer(storyIdx) {
    const stories = appState.data.stories || [];
    if (!stories.length) return;
    const idx = Math.max(0, Math.min(storyIdx, stories.length - 1));
    appState.activeStoryIndex = idx;
    const s = stories[idx];
    const u = appState.data.currentUser;
    const isMe = s.user_id === u.user_id;
    const peer = appState.data.friends.find(f => f.user_id === s.user_id);
    const name = isMe ? loc(u.full_name) : (peer ? loc(peer.name) : "Student");
    const initials = isMe ? loc(u.initials) : (peer ? loc(peer.initials) : "S");
    const color = isMe ? u.avatarColor : (peer ? peer.avatarColor : "#6366f1");
    const avatarUrl = isMe ? u.profile_picture : "";

    const mediaHtml = s.mediaUrl
      ? (s.mediaType === "video"
          ? `<video src="${escapeHtml(s.mediaUrl)}" class="w-100 sh-story-viewer-stage" controls autoplay muted></video>`
          : `<img src="${escapeHtml(s.mediaUrl)}" class="w-100 sh-story-viewer-stage" alt="story" />`)
      : `<div class="sh-story-viewer-stage d-flex align-items-center justify-content-center p-4 text-white fs-4 fw-bold text-center" style="background:${escapeHtml(s.bg || "linear-gradient(135deg,#1d4ed8,#0284c7)")}">
           ${escapeHtml(s.caption || "")}
         </div>`;

    const captionHtml = (s.mediaUrl && s.caption)
      ? `<div class="p-3 pb-2 small text-white opacity-90">${escapeHtml(s.caption)}</div>` : "";

    const deleteBtn = isMe
      ? `<button class="btn btn-sm btn-danger ms-auto" data-delete-story="${idx}">
           <i class="bi bi-trash-fill me-1"></i>${escapeHtml(t("deleteStoryBtn"))}
         </button>` : "";

    const prevNext = `
      <div class="d-flex align-items-center justify-content-between px-3 pb-2">
        <button class="btn btn-sm btn-outline-light" data-story-nav="-1" ${idx === 0 ? "disabled" : ""}>
          <i class="bi bi-chevron-${appState.lang === "ar" ? "right" : "left"}"></i>
        </button>
        <span class="x-small opacity-75">${idx + 1} / ${stories.length}</span>
        <button class="btn btn-sm btn-outline-light" data-story-nav="1" ${idx === stories.length - 1 ? "disabled" : ""}>
          <i class="bi bi-chevron-${appState.lang === "ar" ? "left" : "right"}"></i>
        </button>
      </div>`;

    document.getElementById("story-viewer-body").innerHTML = `
      <div class="p-3 d-flex align-items-center gap-2 border-bottom border-white border-opacity-10">
        <div class="sh-avatar sh-avatar-sm text-white fw-bold" style="${avatarUrl ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center` : `background:${color}`}">
          ${avatarUrl ? "" : escapeHtml(initials)}
        </div>
        <div class="flex-grow-1">
          <div class="fw-bold small">${escapeHtml(name)}</div>
          <div class="x-small opacity-60">${escapeHtml(s.time || "")}</div>
        </div>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      ${mediaHtml}
      ${captionHtml}
      ${prevNext}
      <div class="px-3 pb-3 d-flex gap-2">${deleteBtn}</div>`;

    s.viewed = true;
    renderStoriesStrip();
    bootstrap.Modal.getOrCreateInstance(document.getElementById("storyViewerModal")).show();
  }

  function renderRightSidebar() {
    document.getElementById("official-announcements-list").innerHTML =
      appState.data.officialAnnouncements
        .map(
          (ann) => `
      <div class="p-2 rounded-3 bg-body-tertiary border">
        <div class="d-flex justify-content-between align-items-center mb-1">
          <span class="x-small fw-bold text-primary">${escapeHtml(loc(ann.dept))}</span>
          <span class="x-small text-body-secondary">${escapeHtml(loc(ann.date))}</span>
        </div>
        <div class="small fw-bold mb-1">${escapeHtml(loc(ann.title))}</div>
        <div class="x-small text-body-secondary lh-sm">${escapeHtml(loc(ann.body))}</div>
      </div>`
        )
        .join("");

    const reqContainer = document.getElementById("friend-requests-list");
    const reqs = appState.data.friendRequests;
    document.getElementById("friend-requests-count").textContent = reqs.length;

    if (!reqs.length) {
      reqContainer.innerHTML = `<div class="small text-body-secondary text-center py-2">${escapeHtml(
        t("noFriendRequests")
      )}</div>`;
    } else {
      reqContainer.innerHTML = reqs
        .map(
          (r) => `
        <div class="d-flex align-items-start gap-2">
          <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${r.avatarColor}">
            ${escapeHtml(loc(r.initials))}
          </span>
          <div class="flex-grow-1">
            <div class="small fw-bold">${escapeHtml(loc(r.name))}</div>
            <div class="x-small text-body-secondary mb-2">${escapeHtml(loc(r.faculty))}</div>
            <div class="d-flex gap-2">
              <button type="button" class="btn btn-primary btn-sm py-0 px-2 flex-grow-1 x-small fw-semibold" data-accept-friend="${
                r.user_id
              }">
                ${escapeHtml(t("acceptBtn"))}
              </button>
              <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 flex-grow-1 x-small" data-decline-friend="${
                r.user_id
              }">
                ${escapeHtml(t("declineBtn"))}
              </button>
            </div>
          </div>
        </div>`
        )
        .join("");
    }

    document.getElementById("online-friends-list").innerHTML = appState.data.friends
      .map(
        (f) => `
      <button type="button" class="btn btn-link text-decoration-none w-100 text-start sh-group-item p-2 d-flex align-items-center justify-content-between" data-open-chat="${
        f.user_id
      }">
        <span class="d-flex align-items-center gap-2">
          <span class="position-relative">
            <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${f.avatarColor}">
              ${escapeHtml(loc(f.initials))}
            </span>
            <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
              f.online ? "bg-success" : "bg-secondary"
            }"></span>
          </span>
          <span>
            <span class="d-block small fw-semibold text-body">${escapeHtml(loc(f.name))}</span>
            <span class="d-block x-small text-body-secondary">${escapeHtml(loc(f.faculty))}</span>
          </span>
        </span>
        <i class="bi bi-chat-dots text-primary"></i>
      </button>`
      )
      .join("");
  }

  // =========================================================
  // SUB-VIEW 1B: UNIVERSITY GROUPS (Directory + Group Detail)
  // =========================================================
  function renderGroupsView() {
    const dirEl = document.getElementById("groups-directory-container");
    const detailEl = document.getElementById("group-detail-container");

    if (appState.activeGroupId !== null) {
      dirEl.classList.add("d-none");
      detailEl.classList.remove("d-none");
      renderGroupDetail(appState.activeGroupId);
      return;
    }

    detailEl.classList.add("d-none");
    dirEl.classList.remove("d-none");

    const cat = appState.groupCategoryFilter;
    const q = appState.searchQuery.trim().toLowerCase();
    let groups = appState.data.groups.filter((g) => (cat === "all" ? true : g.category === cat));
    if (q) {
      groups = groups.filter(
        (g) => loc(g.name).toLowerCase().includes(q) || loc(g.description).toLowerCase().includes(q)
      );
    }

    dirEl.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h4 class="fw-bold mb-1">
            <i class="bi bi-collection-fill text-primary me-2"></i>
            ${escapeHtml(t("groupsDirTitle"))}
          </h4>
          <p class="text-body-secondary small mb-0">${escapeHtml(t("groupsDirSubtitle"))}</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          ${[
            { id: "all", label: t("groupFilterAll") },
            { id: "faculty", label: t("groupFilterFaculty") },
            { id: "year", label: t("groupFilterYear") },
            { id: "department", label: t("groupFilterDept") }
          ]
            .map(
              (f) => `
            <button type="button" class="btn btn-sm sh-pill ${
              cat === f.id ? "active" : ""
            }" data-group-cat="${f.id}">
              ${escapeHtml(f.label)}
            </button>`
            )
            .join("")}
        </div>
      </div>

      <div class="row g-3">
        ${groups
          .map(
            (g) => `
          <div class="col-md-6">
            <div class="card sh-card h-100 overflow-hidden">
              <div class="p-3 bg-primary-subtle d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-2">
                  <span class="sh-avatar sh-avatar-md bg-primary text-white rounded-3">
                    <i class="bi ${g.icon} fs-5"></i>
                  </span>
                  <div>
                    <span class="badge text-bg-primary mb-1">${escapeHtml(loc(g.type))}</span>
                    <div class="x-small text-body-secondary">${g.membersCount} ${escapeHtml(
                      t("membersWord")
                    )} • ${g.pdfs.length} PDF</div>
                  </div>
                </div>
                ${
                  g.isModerator
                    ? `<span class="badge text-bg-info"><i class="bi bi-shield-check me-1"></i>${escapeHtml(
                        t("groupModBadge")
                      )}</span>`
                    : ""
                }
              </div>
              <div class="card-body d-flex flex-column justify-content-between">
                <div>
                  <h6 class="fw-bold mb-2">${escapeHtml(loc(g.name))}</h6>
                  <p class="small text-body-secondary mb-3">${escapeHtml(loc(g.description))}</p>
                </div>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-primary btn-sm flex-grow-1 fw-semibold" data-open-group-detail="${
                    g.group_id
                  }">
                    <i class="bi bi-box-arrow-in-right me-1"></i>
                    ${escapeHtml(t("openGroupBtn"))}
                  </button>
                  <button type="button" class="btn btn-sm ${
                    g.joined ? "btn-outline-secondary" : "btn-outline-primary"
                  }" data-toggle-join-group="${g.group_id}">
                    ${escapeHtml(g.joined ? t("joinedGroup") : t("joinGroup"))}
                  </button>
                </div>
              </div>
            </div>
          </div>`
          )
          .join("")}
      </div>
    `;
  }

  function renderGroupDetail(groupId) {
    const detailEl = document.getElementById("group-detail-container");
    const group = appState.data.groups.find((g) => g.group_id === groupId);
    if (!group) return;

    const groupPosts = appState.data.posts.filter((p) => p.group_id === group.group_id);
    const subTab = appState.activeGroupSubTab;
    const isMod = appState.groupModPreview;

    detailEl.innerHTML = `
      <div class="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-outline-secondary btn-sm" id="back-to-groups-btn">
          <i class="bi bi-arrow-right me-1"></i>
          ${escapeHtml(t("backToGroupsBtn"))}
        </button>

        <div class="form-check form-switch d-flex align-items-center gap-2 bg-body-tertiary px-3 py-2 rounded-pill border">
          <input class="form-check-input m-0" type="checkbox" role="switch" id="group-mod-preview-toggle" ${
            isMod ? "checked" : ""
          } />
          <label class="form-check-label small fw-semibold" for="group-mod-preview-toggle">
            <i class="bi bi-shield-fill-check text-primary me-1"></i>
            ${escapeHtml(t("modPreviewSwitch"))}
          </label>
        </div>
      </div>

      ${
        isMod
          ? `<div class="alert alert-info py-2 px-3 small fw-semibold mb-3">
              <i class="bi bi-shield-lock-fill me-1"></i>
              ${escapeHtml(t("modModeActiveHint"))}
            </div>`
          : ""
      }

      <!-- Group Hero Card -->
      <div class="card sh-card overflow-hidden mb-3">
        <div class="sh-group-cover p-4 text-white d-flex flex-column justify-content-end">
          <div class="d-flex flex-wrap justify-content-between align-items-end gap-2">
            <div>
              <span class="badge bg-white text-primary fw-bold mb-2">${escapeHtml(loc(group.type))}</span>
              <h4 class="fw-bold mb-1">${escapeHtml(loc(group.name))}</h4>
              <p class="small mb-0 opacity-75">${escapeHtml(loc(group.description))}</p>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-dark bg-opacity-50 fs-6">${group.membersCount} ${escapeHtml(
                t("membersWord")
              )}</span>
              <button type="button" class="btn btn-sm ${
                group.joined ? "btn-light" : "btn-warning fw-semibold"
              }" data-toggle-join-group="${group.group_id}">
                ${escapeHtml(group.joined ? t("joinedGroup") : t("joinGroup"))}
              </button>
            </div>
          </div>
        </div>

        <div class="card-body p-2">
          <ul class="nav nav-pills gap-2">
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "posts" ? "active" : ""
              } fw-semibold" data-group-subtab="posts">
                <i class="bi bi-chat-square-text me-1"></i>
                ${escapeHtml(t("groupPostsTab"))} (${groupPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "files" ? "active" : ""
              } fw-semibold" data-group-subtab="files">
                <i class="bi bi-file-earmark-pdf me-1"></i>
                ${escapeHtml(t("groupFilesTab"))} (${group.pdfs.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "members" ? "active" : ""
              } fw-semibold" data-group-subtab="members">
                <i class="bi bi-people me-1"></i>
                ${escapeHtml(t("groupMembersTab"))} (${group.members.length})
              </button>
            </li>
          </ul>
        </div>
      </div>

      <!-- Group Tab Content -->
      ${
        subTab === "posts"
          ? `
          <div class="card sh-card mb-3">
            <div class="card-body">
              <form id="group-post-form" class="d-flex flex-column gap-2">
                <textarea id="group-post-input" class="form-control sh-composer-input" rows="2" placeholder="${escapeHtml(
                  t("groupComposerPlaceholder")
                )}" required></textarea>
                <div class="text-end">
                  <button type="submit" class="btn btn-primary btn-sm fw-semibold">
                    <i class="bi bi-send-fill me-1"></i>${escapeHtml(t("publishPostBtn"))}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <div class="d-flex flex-column gap-3">
            ${
              groupPosts.length
                ? groupPosts.map((p) => renderPostCard(p, { allowModeratorDelete: isMod })).join("")
                : `<div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                    t("noGroupPosts")
                  )}</div>`
            }
          </div>
          `
          : subTab === "files"
          ? `
          <div class="card sh-card">
            <div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
              <h6 class="mb-0 fw-bold"><i class="bi bi-file-earmark-pdf-fill text-danger me-2"></i>${escapeHtml(
                t("groupFilesTab")
              )}</h6>
              <form id="group-pdf-upload-form" class="d-flex align-items-center gap-2">
                <input type="file" id="group-pdf-input" class="form-control form-control-sm" accept=".pdf" required />
                <button type="submit" class="btn btn-primary btn-sm text-nowrap fw-semibold">
                  <i class="bi bi-upload me-1"></i>${escapeHtml(t("uploadPdfBtn"))}
                </button>
              </form>
            </div>
            <div class="card-body p-0">
              ${
                group.pdfs.length
                  ? `<div class="list-group list-group-flush">
                      ${group.pdfs
                        .map(
                          (pdf) => `
                        <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                          <div class="d-flex align-items-center gap-3">
                            <span class="sh-avatar sh-avatar-md bg-danger-subtle text-danger rounded-3">
                              <i class="bi bi-file-earmark-pdf-fill fs-4"></i>
                            </span>
                            <div>
                              <div class="fw-bold small">${escapeHtml(pdf.title)}</div>
                              <div class="x-small text-body-secondary">
                                ${escapeHtml(pdf.size)} • ${escapeHtml(t("pdfUploadedBy"))} ${escapeHtml(
                                  loc(pdf.uploader)
                                )} • ${escapeHtml(pdf.date)}
                              </div>
                            </div>
                          </div>
                          <button type="button" class="btn btn-outline-primary btn-sm" data-download-pdf="${escapeHtml(
                            pdf.title
                          )}">
                            <i class="bi bi-download me-1"></i>${escapeHtml(t("downloadPdfBtn"))}
                          </button>
                        </div>`
                        )
                        .join("")}
                    </div>`
                  : `<div class="p-4 text-center text-body-secondary small">${escapeHtml(
                      t("noGroupPdfs")
                    )}</div>`
              }
            </div>
          </div>
          `
          : `
          <div class="card sh-card">
            <div class="card-body p-0">
              <div class="list-group list-group-flush">
                ${group.members
                  .map(
                    (m) => `
                  <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                    <div class="d-flex align-items-center gap-3">
                      <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${m.avatarColor}">
                        ${escapeHtml(loc(m.initials))}
                      </span>
                      <div>
                        <div class="fw-bold small">
                          ${escapeHtml(loc(m.name))}
                          <span class="badge ${
                            m.role === "moderator" ? "text-bg-info" : "text-bg-secondary"
                          } ms-1">
                            ${escapeHtml(
                              m.role === "moderator" ? t("memberRoleMod") : t("memberRoleMember")
                            )}
                          </span>
                        </div>
                        <div class="x-small text-body-secondary">${escapeHtml(loc(m.faculty))}</div>
                      </div>
                    </div>
                    ${
                      isMod && m.user_id !== appState.data.currentUser.user_id
                        ? `<div class="btn-group btn-group-sm">
                            <button type="button" class="btn btn-outline-primary" data-toggle-member-role="${
                              m.user_id
                            }">
                              ${escapeHtml(
                                m.role === "moderator" ? t("demoteModBtn") : t("promoteModBtn")
                              )}
                            </button>
                            <button type="button" class="btn btn-outline-danger" data-remove-member="${
                              m.user_id
                            }">
                              ${escapeHtml(t("removeMemberBtn"))}
                            </button>
                          </div>`
                        : ""
                    }
                  </div>`
                  )
                  .join("")}
              </div>
            </div>
          </div>
          `
      }
    `;
  }

  // =========================================================
  // SUB-VIEW 1C: PROFILE & FRIENDS PAGE
  // =========================================================
  function renderProfileView() {
    const container = document.getElementById("profile-page-container");
    const u = appState.data.currentUser;
    const myPosts = appState.data.posts.filter((p) => p.user_id === u.user_id);
    const friends = appState.data.friends;
    const reqs = appState.data.friendRequests;
    const tab = appState.profileSubTab;

    container.innerHTML = `
      <!-- Profile Hero Card -->
      <div class="card sh-card overflow-hidden mb-4">
        <div class="sh-profile-hero-cover" style="${
          u.cover_picture ? `background-image:url('${escapeHtml(u.cover_picture)}')` : ""
        }">
          <button type="button" class="btn btn-light btn-sm position-absolute bottom-0 end-0 m-3 fw-semibold" id="profile-page-edit-btn">
            <i class="bi bi-pencil-square me-1"></i>${escapeHtml(t("editProfile"))}
          </button>
        </div>
        <div class="card-body pt-0 px-4 pb-4">
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
            <div class="d-flex align-items-end gap-3">
              <div class="sh-avatar sh-profile-hero-avatar bg-primary text-white fw-bold">
                ${
                  u.profile_picture
                    ? `<img src="${escapeHtml(u.profile_picture)}" alt="Profile" />`
                    : escapeHtml(loc(u.initials))
                }
              </div>
              <div class="pt-2">
                <h4 class="fw-bold mb-0">
                  ${escapeHtml(loc(u.full_name))}
                  <i class="bi bi-patch-check-fill text-primary fs-5 ms-1" title="${escapeHtml(
                    t("verifiedStudent")
                  )}"></i>
                </h4>
                <div class="text-body-secondary small">${escapeHtml(loc(u.faculty))}</div>
              </div>
            </div>
            <div class="d-flex gap-3 text-center">
              <div>
                <div class="fw-bold text-primary fs-5">${myPosts.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("postsCountLabel"))}</div>
              </div>
              <div class="border-start border-end px-3">
                <div class="fw-bold text-primary fs-5">${friends.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("friendsCountLabel"))}</div>
              </div>
              <div>
                <div class="fw-bold text-primary fs-5">${reqs.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("profileTabRequests"))}</div>
              </div>
            </div>
          </div>

          <p class="mb-2">${escapeHtml(loc(u.bio))}</p>
          <div class="d-flex flex-wrap gap-3 x-small text-body-secondary mb-3">
            <span><i class="bi bi-envelope me-1"></i>${escapeHtml(u.email)}</span>
            <span><i class="bi bi-cake2 me-1"></i>${escapeHtml(t("profileBirthLabel"))} ${escapeHtml(
              u.birth_date
            )}</span>
            <span><i class="bi bi-calendar-check me-1"></i>${escapeHtml(t("profileJoinedLabel"))}</span>
          </div>

          <ul class="nav nav-pills gap-2 border-top pt-3">
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "posts" ? "active" : ""
              } fw-semibold" data-profile-subtab="posts">
                <i class="bi bi-card-text me-1"></i>${escapeHtml(t("profileTabPosts"))} (${myPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "friends" ? "active" : ""
              } fw-semibold" data-profile-subtab="friends">
                <i class="bi bi-people-fill me-1"></i>${escapeHtml(t("profileTabFriends"))} (${friends.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "requests" ? "active" : ""
              } fw-semibold" data-profile-subtab="requests">
                <i class="bi bi-person-plus-fill me-1"></i>${escapeHtml(t("profileTabRequests"))}
                <span class="badge rounded-pill text-bg-danger ms-1">${reqs.length}</span>
              </button>
            </li>
          </ul>
        </div>
      </div>

      <!-- Profile Tab Content -->
      ${
        tab === "posts"
          ? `<div class="row justify-content-center">
              <div class="col-lg-8 d-flex flex-column gap-3">
                ${
                  myPosts.length
                    ? myPosts.map((p) => renderPostCard(p)).join("")
                    : `<div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                        t("noPostsFound")
                      )}</div>`
                }
              </div>
            </div>`
          : tab === "friends"
          ? `<div class="row g-3">
              ${
                friends.length
                  ? friends
                      .map(
                        (f) => `
                    <div class="col-md-6 col-lg-4">
                      <div class="card sh-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3 mb-3">
                          <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${f.avatarColor}">
                            ${escapeHtml(loc(f.initials))}
                          </span>
                          <div>
                            <div class="fw-bold small">${escapeHtml(loc(f.name))}</div>
                            <div class="x-small text-body-secondary">${escapeHtml(loc(f.faculty))}</div>
                          </div>
                        </div>
                        <div class="d-flex gap-2 mt-auto">
                          <button type="button" class="btn btn-primary btn-sm flex-grow-1 fw-semibold" data-open-chat="${
                            f.user_id
                          }">
                            <i class="bi bi-chat-dots-fill me-1"></i>${escapeHtml(t("messageFriendBtn"))}
                          </button>
                          <button type="button" class="btn btn-outline-danger btn-sm" data-unfriend="${
                            f.user_id
                          }">
                            ${escapeHtml(t("unfriendBtn"))}
                          </button>
                        </div>
                      </div>
                    </div>`
                      )
                      .join("")
                  : `<div class="col-12"><div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                      t("noFriendsYet")
                    )}</div></div>`
              }
            </div>`
          : `<div class="row g-3">
              ${
                reqs.length
                  ? reqs
                      .map(
                        (r) => `
                    <div class="col-md-6">
                      <div class="card sh-card p-3">
                        <div class="d-flex align-items-center justify-content-between gap-3">
                          <div class="d-flex align-items-center gap-3">
                            <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${r.avatarColor}">
                              ${escapeHtml(loc(r.initials))}
                            </span>
                            <div>
                              <div class="fw-bold">${escapeHtml(loc(r.name))}</div>
                              <div class="x-small text-body-secondary">${escapeHtml(loc(r.faculty))}</div>
                            </div>
                          </div>
                          <div class="d-flex gap-2">
                            <button type="button" class="btn btn-primary btn-sm fw-semibold" data-accept-friend="${
                              r.user_id
                            }">
                              ${escapeHtml(t("acceptBtn"))}
                            </button>
                            <button type="button" class="btn btn-outline-secondary btn-sm" data-decline-friend="${
                              r.user_id
                            }">
                              ${escapeHtml(t("declineBtn"))}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>`
                      )
                      .join("")
                  : `<div class="col-12"><div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                      t("noFriendRequests")
                    )}</div></div>`
              }
            </div>`
      }
    `;
  }

  // =========================================================
  // SUB-VIEW 1D: SPLIT 1-TO-1 CHAT PAGE
  // =========================================================
  function renderSplitChatView() {
    const container = document.getElementById("split-chat-container");
    const friends = appState.data.friends;
    const q = appState.chatSearchQuery.trim().toLowerCase();
    const filteredFriends = q
      ? friends.filter((f) => loc(f.name).toLowerCase().includes(q))
      : friends;

    let activePeer = friends.find((f) => f.user_id === appState.activeChatPeerId) || friends[0] || null;
    if (activePeer) {
      appState.activeChatPeerId = activePeer.user_id;
    }

    const activeMsgs = activePeer ? appState.data.conversations[activePeer.user_id] || [] : [];
    const isMobile = window.innerWidth < 768;
    const showFullscreen = isMobile && appState.mobileShowChat && activePeer;

    // ---- Helper: message bubble ----
    const renderMsgBubble = (m) => {
      let contentHtml = "";
      if (m.attachment) {
        const att = m.attachment;
        if (att.type === "voice") {
          contentHtml += `<div class="sh-voice-pill">
            <i class="bi bi-mic-fill text-primary"></i>
            <div class="sh-voice-pill-wave flex-grow-1"></div>
            <span class="x-small opacity-75">${escapeHtml(att.size || "0:05")}</span>
          </div>`;
        } else if (att.type === "video") {
          contentHtml += `<div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 d-flex align-items-center gap-2 x-small">
            <i class="bi bi-camera-video-fill fs-6 text-primary"></i>
            <span class="fw-semibold">${escapeHtml(att.name)}</span>
            <span class="opacity-75">(${escapeHtml(att.size)})</span>
          </div>`;
        } else {
          contentHtml += `<div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 d-flex align-items-center gap-2 x-small">
            <i class="bi bi-paperclip fs-6"></i>
            <span class="fw-semibold">${escapeHtml(att.name)}</span>
            <span class="opacity-75">(${escapeHtml(att.size)})</span>
          </div>`;
        }
      }
      if (loc(m.text)) contentHtml += `<div>${escapeHtml(loc(m.text))}</div>`;
      return `<div class="sh-chat-msg ${m.sender === "me" ? "me" : "peer"}">
        ${contentHtml}
        <div class="x-small opacity-75 mt-1 d-flex align-items-center justify-content-end gap-1">
          <span>${escapeHtml(loc(m.time))}</span>
          ${m.sender === "me"
            ? `<i class="bi ${m.is_read ? "bi-check2-all text-info" : "bi-check2"} fs-6" title="${escapeHtml(m.is_read ? t("readReceiptRead") : t("readReceiptSent"))}"></i>`
            : ""}
        </div>
      </div>`;
    };

    // ---- Chat thread pane ----
    const chatThreadHtml = activePeer ? `
      <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
        <div class="d-flex align-items-center gap-2">
          ${showFullscreen ? `<button class="btn btn-sm btn-outline-secondary me-1" id="mobile-chat-back-btn" title="${escapeHtml(t("backToChatsTitle"))}">
            <i class="bi bi-arrow-${appState.lang === "ar" ? "right" : "left"}"></i>
          </button>` : ""}
          <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${activePeer.avatarColor}">
            ${escapeHtml(loc(activePeer.initials))}
          </span>
          <div>
            <div class="fw-bold">${escapeHtml(loc(activePeer.name))}</div>
            <div class="x-small ${activePeer.online ? "text-success" : "text-body-secondary"}">
              <i class="bi bi-circle-fill me-1" style="font-size:0.55rem"></i>
              ${escapeHtml(activePeer.online ? t("onlineNow") : t("offlineNow"))} • ${escapeHtml(loc(activePeer.faculty))}
            </div>
          </div>
        </div>
        <span class="badge text-bg-primary-soft">${escapeHtml(t("realTimeTag"))}</span>
      </div>

      <div class="p-3 sh-chat-messages-pane" id="split-chat-messages-pane">
        ${activeMsgs.map(renderMsgBubble).join("")}
      </div>

      <div class="p-3 border-top bg-body-tertiary">
        ${appState.pendingChatAttachment
          ? `<div class="d-inline-flex align-items-center gap-2 badge text-bg-primary-soft mb-2 px-2 py-1">
              <i class="bi bi-paperclip"></i>
              <span>${escapeHtml(appState.pendingChatAttachment.name)}</span>
              <button type="button" class="btn-close btn-close-sm" id="remove-chat-attachment-btn" title="${escapeHtml(t("removeAttachmentTitle"))}"></button>
             </div>`
          : ""}
        <form id="split-chat-form" class="d-flex align-items-center gap-2">
          <label class="btn btn-outline-secondary btn-sm mb-0" for="split-chat-attach-input" title="${escapeHtml(t("attachFileTitle"))}">
            <i class="bi bi-paperclip fs-6"></i>
          </label>
          <input type="file" id="split-chat-attach-input" class="d-none" accept="image/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />
          <label class="btn btn-outline-secondary btn-sm mb-0" for="split-chat-video-input" title="${escapeHtml(t("attachVideoTitle"))}">
            <i class="bi bi-camera-video-fill fs-6"></i>
          </label>
          <input type="file" id="split-chat-video-input" class="d-none" accept="video/*" />
          <button id="split-chat-voice-btn" type="button" class="btn btn-outline-secondary btn-sm" title="${escapeHtml(t("recordVoiceTitle"))}">
            <i class="bi bi-mic-fill fs-6"></i>
          </button>
          <input
            type="text"
            id="split-chat-text-input"
            class="form-control"
            placeholder="${escapeHtml(t("chatPlaceholder"))}"
          />
          <button type="submit" class="btn btn-primary px-3 fw-semibold">
            <i class="bi bi-send-fill"></i>
          </button>
        </form>
      </div>
      ` : `<div class="h-100 d-flex align-items-center justify-content-center text-body-secondary">
              ${escapeHtml(t("selectChatHint"))}
            </div>`;

    // ---- Conversations list pane ----
    const listPaneHtml = `
      <h6 class="fw-bold mb-2">
        <i class="bi bi-chat-left-dots-fill text-primary me-1"></i>
        ${escapeHtml(t("chatListTitle"))}
      </h6>
      <input
        type="search"
        id="split-chat-search"
        class="form-control form-control-sm mb-3"
        value="${escapeHtml(appState.chatSearchQuery)}"
        placeholder="${escapeHtml(t("chatSearchPlaceholder"))}"
      />
      <div class="d-flex flex-column gap-1">
        ${filteredFriends
          .map((f) => {
            const msgs = appState.data.conversations[f.user_id] || [];
            const last = msgs[msgs.length - 1];
            const isActive = activePeer && activePeer.user_id === f.user_id;
            return `
            <button type="button" class="btn btn-link text-decoration-none text-start p-2 sh-chat-thread-item ${
              isActive ? "active" : ""
            } d-flex align-items-center gap-2" data-select-chat-peer="${f.user_id}">
              <span class="position-relative">
                <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${f.avatarColor}">
                  ${escapeHtml(loc(f.initials))}
                </span>
                <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
                  f.online ? "bg-success" : "bg-secondary"
                }"></span>
              </span>
              <div class="flex-grow-1 overflow-hidden">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-bold small text-body text-truncate">${escapeHtml(loc(f.name))}</span>
                  <span class="x-small text-body-secondary">${last ? escapeHtml(loc(last.time)) : ""}</span>
                </div>
                <div class="x-small text-body-secondary text-truncate">
                  ${last
                    ? escapeHtml(loc(last.text) || (last.attachment ? last.attachment.name : ""))
                    : escapeHtml(loc(f.faculty))
                  }
                </div>
              </div>
            </button>`;
          })
          .join("")}
      </div>`;

    if (showFullscreen) {
      // Mobile full-screen chat
      container.innerHTML = `
        <div class="card sh-card sh-split-chat-card sh-mobile-chat-fullscreen">
          ${chatThreadHtml}
        </div>`;
    } else {
      container.innerHTML = `
        <div class="card sh-card sh-split-chat-card">
          <div class="row g-0 h-100">
            <!-- Left Pane: Conversations List -->
            <div class="col-md-4 border-end sh-chat-sidebar p-3 ${isMobile && "d-none d-md-block"}">
              ${listPaneHtml}
            </div>
            <!-- Right Pane: Active Chat Thread -->
            <div class="col-md-8 sh-chat-main">
              ${chatThreadHtml}
            </div>
          </div>
        </div>`;
      // On mobile with no fullscreen: hide right pane, show only list
      if (isMobile) {
        container.innerHTML = `
          <div class="card sh-card sh-split-chat-card">
            <div class="p-3 h-100">
              ${listPaneHtml}
            </div>
          </div>`;
      }
    }

    const msgPane = document.getElementById("split-chat-messages-pane");
    if (msgPane) msgPane.scrollTop = msgPane.scrollHeight;
  }

  // =========================================================
  // VIEW 2: AUTH & ID VERIFICATION STATUS
  // =========================================================
  function renderVerificationView() {
    const u = appState.data.currentUser;
    const status = u.verification_status;
    const body = document.getElementById("verification-status-body");

    document.querySelectorAll("[data-verif-demo]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.verifDemo === status);
    });

    const config = {
      pending: {
        alertCls: "alert-warning",
        icon: "bi-hourglass-split",
        title: t("verifPendingTitle"),
        desc: t("verifPendingDesc"),
        step4Done: false
      },
      approved: {
        alertCls: "alert-success",
        icon: "bi-patch-check-fill",
        title: t("verifApprovedTitle"),
        desc: t("verifApprovedDesc"),
        step4Done: true
      },
      rejected: {
        alertCls: "alert-danger",
        icon: "bi-x-octagon-fill",
        title: t("verifRejectedTitle"),
        desc: t("verifRejectedDesc"),
        step4Done: false
      }
    }[status];

    const rejectionText = u.rejection_reason || t("verifRejectionSample");

    body.innerHTML = `
      <div class="alert ${config.alertCls} d-flex align-items-start gap-3 mb-4">
        <i class="bi ${config.icon} fs-3 mt-1"></i>
        <div>
          <h6 class="fw-bold mb-1">${escapeHtml(config.title)}</h6>
          <p class="mb-0 small">${escapeHtml(config.desc)}</p>
          ${
            status === "rejected"
              ? `<div class="mt-2 p-2 rounded bg-danger-subtle border border-danger-subtle small">
                  <strong>${escapeHtml(t("verifRejectionReasonLabel"))}</strong>
                  ${escapeHtml(rejectionText)}
                </div>`
              : ""
          }
        </div>
      </div>

      <div class="row g-2 mb-4 text-center">
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-3 border bg-body-tertiary h-100">
            <i class="bi bi-check-circle-fill text-success fs-4"></i>
            <div class="small fw-semibold mt-1">${escapeHtml(t("verifTimeline1"))}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-3 border bg-body-tertiary h-100">
            <i class="bi bi-check-circle-fill text-success fs-4"></i>
            <div class="small fw-semibold mt-1">${escapeHtml(t("verifTimeline2"))}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-3 border bg-body-tertiary h-100">
            <i class="bi ${
              status === "approved"
                ? "bi-check-circle-fill text-success"
                : status === "rejected"
                ? "bi-x-circle-fill text-danger"
                : "bi-clock-history text-warning"
            } fs-4"></i>
            <div class="small fw-semibold mt-1">${escapeHtml(t("verifTimeline3"))}</div>
          </div>
        </div>
        <div class="col-6 col-md-3">
          <div class="p-3 rounded-3 border bg-body-tertiary h-100">
            <i class="bi ${
              config.step4Done ? "bi-patch-check-fill text-primary" : "bi-circle text-body-secondary"
            } fs-4"></i>
            <div class="small fw-semibold mt-1">${escapeHtml(t("verifTimeline4"))}</div>
          </div>
        </div>
      </div>

      <div class="row g-4 align-items-center">
        <div class="col-md-6">
          ${
            u.uploadedIdPreviewUrl
              ? `<div class="border rounded-3 p-2 text-center bg-body-tertiary">
                  <img src="${u.uploadedIdPreviewUrl}" alt="Uploaded ID" class="img-fluid rounded-2 sh-preview-img" />
                </div>`
              : `<div class="sh-id-card-mockup">
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <span class="x-small fw-bold opacity-75">${escapeHtml(t("verifIdCardHeader"))}</span>
                    <i class="bi bi-mortarboard-fill fs-4"></i>
                  </div>
                  <div class="d-flex align-items-center gap-3 mb-3">
                    <span class="sh-avatar sh-avatar-md bg-white text-primary fw-bold">
                      ${escapeHtml(loc(u.initials))}
                    </span>
                    <div>
                      <div class="fw-bold">${escapeHtml(loc(u.full_name))}</div>
                      <div class="x-small opacity-75">${escapeHtml(loc(u.faculty))}</div>
                    </div>
                  </div>
                  <div class="d-flex justify-content-between x-small border-top border-white border-opacity-25 pt-2">
                    <span>${escapeHtml(t("verifStudentIdNum"))} <strong>${escapeHtml(u.academic_id)}</strong></span>
                    <span>${escapeHtml(t("verifAcademicYear"))}</span>
                  </div>
                </div>`
          }
        </div>

        <div class="col-md-6">
          <form id="verif-resubmit-form" class="p-3 rounded-3 border bg-body-tertiary">
            <h6 class="fw-bold mb-2">
              <i class="bi bi-cloud-arrow-up-fill text-primary me-1"></i>
              ${escapeHtml(t("verifUploadTitle"))}
            </h6>
            <input type="file" id="verif-file-input" class="form-control form-control-sm mb-3" accept="image/*" />
            <button type="submit" class="btn btn-primary btn-sm w-100 fw-semibold">
              <i class="bi bi-upload me-1"></i>
              ${escapeHtml(t("verifUploadBtn"))}
            </button>
          </form>
        </div>
      </div>
    `;
  }

  // =========================================================
  // ADMIN HELPER ACTIONS (Shared by Modal & Inline Forms)
  // =========================================================
  function openIdInspectModal(vid, focusReject = false) {
    const item = appState.data.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return;

    const previewHtml = item.uploadedImageUrl
      ? `<div class="border rounded-3 p-2 text-center bg-body-tertiary mb-3">
           <img src="${item.uploadedImageUrl}" alt="Student ID" class="img-fluid rounded-2 sh-preview-img" />
         </div>`
      : `<div class="sh-id-card-mockup mb-3">
           <div class="d-flex justify-content-between align-items-center mb-3">
             <span class="x-small fw-bold opacity-75">${escapeHtml(t("verifIdCardHeader"))}</span>
             <i class="bi bi-mortarboard-fill fs-4"></i>
           </div>
           <div class="fw-bold fs-5">${escapeHtml(loc(item.studentName))}</div>
           <div class="small opacity-75 mb-3">${escapeHtml(loc(item.university))}</div>
           <div class="d-flex justify-content-between x-small border-top border-white border-opacity-25 pt-2">
             <span>${escapeHtml(t("verifStudentIdNum"))} <strong>${escapeHtml(item.academic_id)}</strong></span>
             <span>${escapeHtml(t("verifAcademicYear"))}</span>
           </div>
         </div>`;

    const actionHtml =
      item.status === "pending"
        ? `<hr class="my-3" />
           <div class="mb-3">
             <label for="inspect-rejection-reason" class="form-label small fw-semibold text-danger">
               ${escapeHtml(t("rejectReasonFieldLabel"))}
             </label>
             <textarea
               id="inspect-rejection-reason"
               class="form-control form-control-sm"
               rows="2"
               placeholder="${escapeHtml(t("rejectReasonFieldPlaceholder"))}"
             ></textarea>
           </div>
           <div class="d-flex flex-wrap gap-2">
             <button type="button" class="btn btn-success flex-grow-1 fw-semibold" data-modal-approve-verif="${
               item.verification_id
             }">
               <i class="bi bi-check-circle-fill me-1"></i>${escapeHtml(t("approveAndActivateBtn"))}
             </button>
             <button type="button" class="btn btn-danger flex-grow-1 fw-semibold" data-modal-reject-verif="${
               item.verification_id
             }">
               <i class="bi bi-x-circle-fill me-1"></i>${escapeHtml(t("rejectBtn"))}
             </button>
           </div>`
        : item.status === "rejected" && item.rejectionReason
        ? `<div class="alert alert-danger py-2 px-3 small mt-3 mb-0">
             <strong>${escapeHtml(t("verifRejectionReasonLabel"))}</strong> ${escapeHtml(item.rejectionReason)}
           </div>`
        : "";

    document.getElementById("id-inspect-body").innerHTML = `
      ${previewHtml}
      <div class="small text-body-secondary">
        <div><strong>${escapeHtml(t("colStudent"))}:</strong> ${escapeHtml(loc(item.studentName))}</div>
        <div><strong>${escapeHtml(t("colEmail"))}:</strong> ${escapeHtml(item.email)}</div>
        <div><strong>${escapeHtml(t("colUniversity"))}:</strong> ${escapeHtml(loc(item.university))}</div>
      </div>
      ${actionHtml}
    `;

    const modalEl = document.getElementById("idInspectModal");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
    if (focusReject) {
      setTimeout(() => document.getElementById("inspect-rejection-reason")?.focus(), 200);
    }
  }

  function approveVerification(vid) {
    const item = appState.data.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return;
    item.status = "approved";
    item.rejectionReason = "";

    const existingUser = appState.data.managedUsers.find((u) => u.user_id === item.user_id);
    if (existingUser) {
      existingUser.status = "active";
    } else {
      appState.data.managedUsers.unshift({
        user_id: item.user_id,
        name: item.studentName,
        email: item.email,
        role: "student",
        status: "active"
      });
    }

    if (item.user_id === appState.data.currentUser.user_id) {
      appState.data.currentUser.verification_status = "approved";
      appState.data.currentUser.rejection_reason = "";
    }

    renderAdminView();
    showToast(t("toastVerifApproved"), "success");
  }

  function rejectVerification(vid, reason) {
    const item = appState.data.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return;
    const cleanReason = (reason || "").trim();
    if (!cleanReason) {
      showToast(t("rejectReasonRequiredToast"), "warning");
      document.getElementById("inspect-rejection-reason")?.focus();
      return false;
    }

    item.status = "rejected";
    item.rejectionReason = cleanReason;
    if (item.user_id === appState.data.currentUser.user_id) {
      appState.data.currentUser.verification_status = "rejected";
      appState.data.currentUser.rejection_reason = cleanReason;
    }

    renderAdminView();
    showToast(t("toastVerifRejected"), "warning");
    return true;
  }

  function publishOfficialAnnouncement(title, dept, body) {
    appState.data.officialAnnouncements.unshift({
      id: Date.now(),
      title: { ar: title, en: title },
      dept: { ar: dept, en: dept },
      date: { ar: "اليوم", en: "Today" },
      body: { ar: body, en: body }
    });

    appState.data.posts.unshift({
      post_id: Date.now() + 1,
      user_id: 1,
      author: { ar: dept, en: dept },
      initials: { ar: "إد", en: "AD" },
      avatarColor: "#b91c1c",
      faculty: { ar: "إعلان إداري رسمي موثق", en: "Verified Official Administration" },
      verified: true,
      isOfficial: true,
      post_type: "announcement",
      visibility: "public",
      group_id: null,
      createdAt: { ar: "الآن", en: "Just now" },
      content: { ar: `${title} — ${body}`, en: `${title} — ${body}` },
      attachment: null,
      likesCount: 0,
      likedByMe: false,
      savedByMe: false,
      comments: []
    });

    renderAll();
    showToast(t("toastAnnPublished"), "success");
  }

  // =========================================================
  // VIEW 3: ADMIN DASHBOARD
  // =========================================================
  function renderAdminView() {
    const d = appState.data;
    const pendingVerifs = d.verificationsQueue.filter((v) => v.status === "pending").length;
    const openReports = d.reportsQueue.filter((r) => r.status === "pending").length;

    document.getElementById("admin-verif-badge").textContent = pendingVerifs;
    document.getElementById("admin-reports-badge").textContent = openReports;
    document.getElementById("admin-ann-badge").textContent = d.officialAnnouncements.length;

    const kpis = [
      { label: t("kpiStudents"), val: d.managedUsers.length + 1240, icon: "bi-people-fill", cls: "text-primary" },
      { label: t("kpiPendingVerifs"), val: pendingVerifs, icon: "bi-person-vcard-fill", cls: "text-warning" },
      { label: t("kpiOpenReports"), val: openReports, icon: "bi-flag-fill", cls: "text-danger" },
      { label: t("kpiActiveGroups"), val: d.groups.length, icon: "bi-collection-fill", cls: "text-success" }
    ];

    document.getElementById("admin-kpi-row").innerHTML = kpis
      .map(
        (k) => `
      <div class="col-6 col-xl-3">
        <div class="card sh-card p-3">
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <div class="x-small text-body-secondary fw-semibold">${escapeHtml(k.label)}</div>
              <div class="fs-4 fw-bold mt-1">${k.val}</div>
            </div>
            <span class="sh-avatar sh-avatar-md bg-body-tertiary ${k.cls}">
              <i class="bi ${k.icon} fs-4"></i>
            </span>
          </div>
        </div>
      </div>`
      )
      .join("");

    const verifStatusBadge = (s) => {
      if (s === "approved") return `<span class="badge text-bg-success">${escapeHtml(t("verifStateApproved"))}</span>`;
      if (s === "rejected") return `<span class="badge text-bg-danger">${escapeHtml(t("verifStateRejected"))}</span>`;
      return `<span class="badge text-bg-warning">${escapeHtml(t("verifStatePending"))}</span>`;
    };

    document.getElementById("admin-verifications-tbody").innerHTML = d.verificationsQueue
      .map(
        (v) => `
      <tr>
        <td>
          <div class="fw-bold small">${escapeHtml(loc(v.studentName))}</div>
          <div class="x-small text-body-secondary">${escapeHtml(v.email)}</div>
        </td>
        <td class="small">${escapeHtml(loc(v.university))}</td>
        <td class="x-small text-body-secondary">${escapeHtml(v.submittedAt)}</td>
        <td>
          ${verifStatusBadge(v.status)}
          ${
            v.status === "rejected" && v.rejectionReason
              ? `<div class="x-small text-danger mt-1">${escapeHtml(v.rejectionReason)}</div>`
              : ""
          }
        </td>
        <td class="text-end">
          <div class="btn-group btn-group-sm">
            <button type="button" class="btn btn-outline-primary" data-inspect-verif="${v.verification_id}">
              <i class="bi bi-eye me-1"></i>${escapeHtml(t("inspectBtn"))}
            </button>
            ${
              v.status === "pending"
                ? `<button type="button" class="btn btn-success" data-approve-verif="${v.verification_id}">
                    ${escapeHtml(t("approveAndActivateBtn"))}
                  </button>
                  <button type="button" class="btn btn-danger" data-open-reject-verif="${v.verification_id}">
                    ${escapeHtml(t("rejectBtn"))}
                  </button>`
                : ""
            }
          </div>
        </td>
      </tr>`
      )
      .join("");

    const reasonLabelMap = {
      spam: t("reasonSpam"),
      misleading: t("reasonMisleading"),
      harassment: t("reasonHarassment"),
      inappropriate: t("reasonInappropriate")
    };

    document.getElementById("admin-reports-tbody").innerHTML = d.reportsQueue
      .map((r) => {
        const authorUsr = d.managedUsers.find((u) => u.user_id === r.postAuthorId);
        const isAuthorSuspended = authorUsr?.status === "suspended";
        return `
      <tr>
        <td class="small fw-semibold">${escapeHtml(loc(r.reporterName))}</td>
        <td class="small text-body-secondary" style="max-width:260px;">
          <div>${escapeHtml(loc(r.postPreview))}</div>
          ${
            r.postAuthorName
              ? `<div class="x-small mt-1">
                  <strong>${escapeHtml(t("reportedAuthorLabel"))}</strong> ${escapeHtml(loc(r.postAuthorName))}
                  ${
                    isAuthorSuspended
                      ? `<span class="badge text-bg-danger ms-1">${escapeHtml(t("statusSuspended"))}</span>`
                      : ""
                  }
                </div>`
              : ""
          }
        </td>
        <td>
          <span class="badge text-bg-danger-subtle text-danger-emphasis">${escapeHtml(
            reasonLabelMap[r.reason] || r.reason
          )}</span>
          ${r.details ? `<div class="x-small text-body-secondary mt-1">${escapeHtml(loc(r.details))}</div>` : ""}
        </td>
        <td>
          <span class="badge ${
            r.status === "resolved"
              ? "text-bg-success"
              : r.status === "dismissed"
              ? "text-bg-secondary"
              : "text-bg-warning"
          }">
            ${escapeHtml(
              r.status === "resolved"
                ? t("statusResolved")
                : r.status === "dismissed"
                ? t("statusDismissed")
                : t("statusPending")
            )}
          </span>
        </td>
        <td class="text-end">
          ${
            r.status === "pending"
              ? `<div class="d-flex flex-wrap justify-content-end gap-1">
                  <button type="button" class="btn btn-sm btn-danger" data-resolve-report="${r.report_id}">
                    <i class="bi bi-trash me-1"></i>${escapeHtml(t("deleteContentBtn"))}
                  </button>
                  <button type="button" class="btn btn-sm btn-warning fw-semibold" data-suspend-report-author="${
                    r.report_id
                  }">
                    <i class="bi bi-person-slash me-1"></i>${escapeHtml(t("suspendAccountActionBtn"))}
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-secondary" data-dismiss-report="${
                    r.report_id
                  }">
                    ${escapeHtml(t("dismissReportBtn"))}
                  </button>
                </div>`
              : "—"
          }
        </td>
      </tr>`;
      })
      .join("");

    // Section 3: Official Announcements List
    const annListEl = document.getElementById("admin-announcements-list");
    if (annListEl) {
      annListEl.innerHTML = d.officialAnnouncements.length
        ? d.officialAnnouncements
            .map(
              (ann) => `
            <div class="p-3 rounded-3 border bg-body-tertiary d-flex justify-content-between align-items-start gap-3">
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="badge text-bg-danger">${escapeHtml(t("officialBadge"))}</span>
                  <span class="x-small fw-bold text-primary">${escapeHtml(loc(ann.dept))}</span>
                  <span class="x-small text-body-secondary">• ${escapeHtml(loc(ann.date))}</span>
                </div>
                <h6 class="fw-bold mb-1">${escapeHtml(loc(ann.title))}</h6>
                <p class="small text-body-secondary mb-0">${escapeHtml(loc(ann.body))}</p>
              </div>
              <button type="button" class="btn btn-outline-danger btn-sm flex-shrink-0" data-delete-announcement="${
                ann.id
              }">
                <i class="bi bi-trash me-1"></i>${escapeHtml(t("deleteAnnBtn"))}
              </button>
            </div>`
            )
            .join("")
        : `<div class="text-center text-body-secondary small py-4">${escapeHtml(
            t("noAnnouncementsYet")
          )}</div>`;
    }

    document.getElementById("admin-users-tbody").innerHTML = d.managedUsers
      .map(
        (u) => `
      <tr>
        <td class="small fw-bold">${escapeHtml(loc(u.name))}</td>
        <td class="small text-body-secondary">${escapeHtml(u.email)}</td>
        <td>
          <span class="badge text-bg-primary-soft">
            ${escapeHtml(u.role === "mod" ? t("roleModLabel") : t("roleUserLabel"))}
          </span>
        </td>
        <td>
          <span class="badge ${u.status === "active" ? "text-bg-success" : "text-bg-danger"}">
            ${escapeHtml(u.status === "active" ? t("statusActive") : t("statusSuspended"))}
          </span>
        </td>
        <td class="text-end">
          <button type="button" class="btn btn-sm ${
            u.status === "active" ? "btn-outline-danger" : "btn-outline-success"
          }" data-toggle-user-status="${u.user_id}">
            ${escapeHtml(u.status === "active" ? t("suspendUserBtn") : t("activateUserBtn"))}
          </button>
        </td>
      </tr>`
      )
      .join("");
  }

  // =========================================================
  // MASTER RENDER
  // =========================================================
  function renderAll() {
    renderNavbarUser();
    renderNotifications();
    renderMessagesDropdown();

    if (appState.roleView === "student") {
      if (appState.studentTab === "feed") {
        renderGroupsSidebar();
        renderNewsFeed(); // already calls renderStoriesStrip() inside
        renderRightSidebar();
      } else if (appState.studentTab === "groups") {
        renderGroupsView();
      } else if (appState.studentTab === "profile") {
        renderProfileView();
      } else if (appState.studentTab === "chat") {
        renderSplitChatView();
      }
    } else if (appState.roleView === "verification") {
      renderVerificationView();
    } else if (appState.roleView === "admin") {
      renderAdminView();
    }
  }

  // =========================================================
  // EVENT BINDING
  // =========================================================
  function bindEvents() {
    document.querySelectorAll("[data-role-view]").forEach((btn) => {
      btn.addEventListener("click", () => switchRoleView(btn.dataset.roleView));
    });
    document.querySelectorAll("[data-role-jump]").forEach((btn) => {
      btn.addEventListener("click", () => switchRoleView(btn.dataset.roleJump));
    });
    document.getElementById("brand-home-link").addEventListener("click", (e) => {
      e.preventDefault();
      appState.activeGroupId = null;
      switchStudentTab("feed");
    });

    document.getElementById("open-full-chat-btn").addEventListener("click", () => {
      switchStudentTab("chat");
    });

    document.getElementById("lang-toggle-btn").addEventListener("click", () => {
      applyLanguage(appState.lang === "ar" ? "en" : "ar");
    });
    document.getElementById("theme-toggle-btn").addEventListener("click", () => {
      applyTheme(appState.theme === "light" ? "dark" : "light");
    });

    const searchInput = document.getElementById("global-search-input");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    searchInput.addEventListener("input", (e) => {
      appState.searchQuery = e.target.value;
      clearSearchBtn.classList.toggle("d-none", !appState.searchQuery.trim());
      renderAll();
    });
    clearSearchBtn.addEventListener("click", () => {
      appState.searchQuery = "";
      searchInput.value = "";
      clearSearchBtn.classList.add("d-none");
      renderAll();
    });

    document.getElementById("reset-feed-filter-btn").addEventListener("click", () => {
      appState.feedScope = "all";
      appState.postTypeFilter = "all";
      appState.selectedGroupId = null;
      appState.searchQuery = "";
      searchInput.value = "";
      clearSearchBtn.classList.add("d-none");
      document.querySelectorAll("[data-feed-scope]").forEach((b) =>
        b.classList.toggle("active", b.dataset.feedScope === "all")
      );
      document.querySelectorAll("[data-post-filter]").forEach((b) =>
        b.classList.toggle("active", b.dataset.postFilter === "all")
      );
      renderGroupsSidebar();
      renderNewsFeed();
    });

    document.getElementById("left-nav-list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-feed-scope]");
      if (!btn) return;
      appState.feedScope = btn.dataset.feedScope;
      document.querySelectorAll("[data-feed-scope]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderNewsFeed();
    });

    document.getElementById("feed-type-pills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-post-filter]");
      if (!btn) return;
      appState.postTypeFilter = btn.dataset.postFilter;
      document.querySelectorAll("[data-post-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderNewsFeed();
    });

    document.getElementById("new-post-visibility").addEventListener("change", (e) => {
      document
        .getElementById("composer-group-select-wrap")
        .classList.toggle("d-none", e.target.value !== "group");
    });

    document.getElementById("publish-post-btn").addEventListener("click", () => {
      const contentEl = document.getElementById("new-post-content");
      const text = contentEl.value.trim();
      if (!text) {
        showToast(t("toastPostEmpty"), "warning");
        contentEl.focus();
        return;
      }

      const postType = document.getElementById("new-post-type").value;
      const visibility = document.getElementById("new-post-visibility").value;
      const groupId =
        visibility === "group" ? Number(document.getElementById("new-post-group").value) : null;
      const u = appState.data.currentUser;

      appState.data.posts.unshift({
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
        attachment: null,
        likesCount: 0,
        likedByMe: false,
        savedByMe: false,
        comments: []
      });

      contentEl.value = "";
      renderNavbarUser();
      renderNewsFeed();
      showToast(t("toastPostPublished"), "success");
    });

    document.getElementById("mark-all-read-btn").addEventListener("click", () => {
      appState.data.notifications.forEach((n) => (n.unread = false));
      renderNotifications();
    });

    document.getElementById("notifications-list").addEventListener("click", (e) => {
      const item = e.target.closest("[data-notif-id]");
      if (!item) return;
      const id = Number(item.dataset.notifId);
      const n = appState.data.notifications.find((x) => x.id === id);
      if (n) {
        n.unread = false;
        renderNotifications();
      }
    });

    // Login Form, Quick Demo Login, Password Visibility & Logout
    document.getElementById("student-login-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = document.getElementById("login-email").value;
      const password = document.getElementById("login-password").value;
      if (performLogin(email, password)) {
        e.target.reset();
      }
    });

    document.getElementById("toggle-login-password").addEventListener("click", () => {
      const input = document.getElementById("login-password");
      const icon = document.querySelector("#toggle-login-password i");
      const isHidden = input.type === "password";
      input.type = isHidden ? "text" : "password";
      if (icon) icon.className = isHidden ? "bi bi-eye-slash" : "bi bi-eye";
    });

    document.getElementById("switch-to-register-link").addEventListener("click", () => {
      bootstrap.Tab.getOrCreateInstance(document.getElementById("tab-auth-register-btn")).show();
    });

    document.querySelectorAll("[data-quick-login]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const targetRole = btn.dataset.quickLogin;
        const email = targetRole === "admin" ? "admin@cu.edu.eg" : "ahmed.alaa@eng.cu.edu.eg";
        performLogin(email, "123456");
      });
    });

    document.getElementById("logout-btn").addEventListener("click", () => {
      performLogout();
    });

    document.getElementById("nav-login-btn").addEventListener("click", () => {
      switchRoleView("verification");
      bootstrap.Tab.getOrCreateInstance(document.getElementById("tab-auth-login-btn")).show();
    });

    // Registration ID Image Preview
    document.getElementById("reg-id-upload").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      readImageFileAsDataUrl(file, (dataUrl) => {
        const img = document.getElementById("reg-id-preview-img");
        const ph = document.getElementById("reg-id-preview-placeholder");
        img.src = dataUrl;
        img.classList.remove("d-none");
        ph.classList.add("d-none");
      });
    });

    // Registration Submit
    document.getElementById("student-register-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("reg-fullname").value.trim();
      const email = document.getElementById("reg-email").value.trim();
      const password = document.getElementById("reg-password").value;
      const faculty = document.getElementById("reg-faculty").value.trim();
      const previewImg = document.getElementById("reg-id-preview-img").getAttribute("src") || "";

      const u = appState.data.currentUser;
      const parts = name.split(/\s+/);
      const initials = (parts[0]?.[0] || "S") + (parts[1]?.[0] || "");
      const newUserId = Date.now();

      u.user_id = newUserId;
      u.full_name = { ar: name, en: name };
      u.email = email;
      u.faculty = { ar: faculty, en: faculty };
      u.initials = { ar: initials, en: initials.toUpperCase() };
      u.verification_status = "pending";
      u.rejection_reason = "";
      u.uploadedIdPreviewUrl = previewImg;

      appState.data.authAccounts.unshift({
        user_id: newUserId,
        email,
        password,
        role: "student",
        full_name: u.full_name,
        initials: u.initials,
        faculty: u.faculty,
        avatarColor: u.avatarColor
      });

      appState.data.verificationsQueue.unshift({
        verification_id: Date.now(),
        user_id: u.user_id,
        studentName: { ar: name, en: name },
        email,
        university: { ar: faculty, en: faculty },
        academic_id: String(Math.floor(202400000 + Math.random() * 90000)),
        submittedAt: "2026-11-27 11:15",
        status: "pending",
        rejectionReason: "",
        uploadedImageUrl: previewImg
      });

      e.target.reset();
      document.getElementById("reg-id-preview-img").classList.add("d-none");
      document.getElementById("reg-id-preview-placeholder").classList.remove("d-none");

      bootstrap.Tab.getOrCreateInstance(document.getElementById("tab-verif-status-btn")).show();
      renderNavbarUser();
      renderVerificationView();
      showToast(t("toastRegSubmitted"), "success");
    });

    // Delegated Clicks
    document.addEventListener("click", (e) => {
      // Student Sub-Tab Navigation
      const tabBtn = e.target.closest("[data-student-tab]");
      if (tabBtn) {
        if (tabBtn.dataset.studentTab === "groups") {
          appState.activeGroupId = null;
        }
        switchStudentTab(tabBtn.dataset.studentTab);
        return;
      }

      // Open Group Detail View
      const openGrpBtn = e.target.closest("[data-open-group-detail]");
      if (openGrpBtn) {
        appState.activeGroupId = Number(openGrpBtn.dataset.openGroupDetail);
        appState.activeGroupSubTab = "posts";
        const grp = appState.data.groups.find((g) => g.group_id === appState.activeGroupId);
        appState.groupModPreview = Boolean(grp && grp.isModerator);
        switchStudentTab("groups");
        return;
      }

      if (e.target.closest("#back-to-groups-btn")) {
        appState.activeGroupId = null;
        renderGroupsView();
        return;
      }

      // Group Category Filter
      const grpCatBtn = e.target.closest("[data-group-cat]");
      if (grpCatBtn) {
        appState.groupCategoryFilter = grpCatBtn.dataset.groupCat;
        renderGroupsView();
        return;
      }

      // Group Detail Sub-Tabs
      const grpSubTab = e.target.closest("[data-group-subtab]");
      if (grpSubTab) {
        appState.activeGroupSubTab = grpSubTab.dataset.groupSubtab;
        renderGroupsView();
        return;
      }

      // Download PDF Preview
      const pdfBtn = e.target.closest("[data-download-pdf]");
      if (pdfBtn) {
        showToast(`${t("downloadPdfBtn")}: ${pdfBtn.dataset.downloadPdf}`, "info");
        return;
      }

      // Moderator: Delete Group Post
      const modDelBtn = e.target.closest("[data-mod-delete-post]");
      if (modDelBtn) {
        const pid = Number(modDelBtn.dataset.modDeletePost);
        appState.data.posts = appState.data.posts.filter((p) => p.post_id !== pid);
        renderGroupsView();
        showToast(t("toastGroupPostDeleted"), "warning");
        return;
      }

      // Moderator: Toggle Member Role
      const modRoleBtn = e.target.closest("[data-toggle-member-role]");
      if (modRoleBtn) {
        const uid = Number(modRoleBtn.dataset.toggleMemberRole);
        const grp = appState.data.groups.find((g) => g.group_id === appState.activeGroupId);
        const mem = grp?.members.find((m) => m.user_id === uid);
        if (mem) {
          mem.role = mem.role === "moderator" ? "member" : "moderator";
          renderGroupsView();
          showToast(t("toastMemberRoleUpdated"), "success");
        }
        return;
      }

      // Moderator: Remove Member
      const removeMemBtn = e.target.closest("[data-remove-member]");
      if (removeMemBtn) {
        const uid = Number(removeMemBtn.dataset.removeMember);
        const grp = appState.data.groups.find((g) => g.group_id === appState.activeGroupId);
        if (grp) {
          grp.members = grp.members.filter((m) => m.user_id !== uid);
          grp.membersCount = Math.max(0, grp.membersCount - 1);
          renderGroupsView();
          showToast(t("toastMemberRemoved"), "warning");
        }
        return;
      }

      // Profile Sub-Tabs
      const profSubTab = e.target.closest("[data-profile-subtab]");
      if (profSubTab) {
        appState.profileSubTab = profSubTab.dataset.profileSubtab;
        renderProfileView();
        return;
      }

      // Profile Page Edit Button
      if (e.target.closest("#profile-page-edit-btn")) {
        document.getElementById("open-profile-modal-btn").click();
        return;
      }

      // Unfriend
      const unfriendBtn = e.target.closest("[data-unfriend]");
      if (unfriendBtn) {
        const uid = Number(unfriendBtn.dataset.unfriend);
        appState.data.friends = appState.data.friends.filter((f) => f.user_id !== uid);
        renderAll();
        showToast(t("toastUnfriended"), "secondary");
        return;
      }

      // Split Chat Select Peer
      const selectPeerBtn = e.target.closest("[data-select-chat-peer]");
      if (selectPeerBtn) {
        const pid = Number(selectPeerBtn.dataset.selectChatPeer);
        appState.activeChatPeerId = pid;
        appState.mobileShowChat = true;
        const msgs = appState.data.conversations[pid] || [];
        msgs.forEach((m) => {
          if (m.sender === "peer") m.is_read = true;
        });
        renderSplitChatView();
        return;
      }

      // Mobile: back to chat list
      if (e.target.closest("#mobile-chat-back-btn")) {
        appState.mobileShowChat = false;
        renderSplitChatView();
        return;
      }

      // Open Story Viewer
      const openStoryBtn = e.target.closest("[data-open-story]");
      if (openStoryBtn) {
        openStoryViewer(Number(openStoryBtn.dataset.openStory));
        return;
      }

      // Story Navigation in Viewer
      const storyNavBtn = e.target.closest("[data-story-nav]");
      if (storyNavBtn) {
        const delta = Number(storyNavBtn.dataset.storyNav);
        openStoryViewer(appState.activeStoryIndex + delta);
        return;
      }

      // Delete Story
      const delStoryBtn = e.target.closest("[data-delete-story]");
      if (delStoryBtn) {
        const idx = Number(delStoryBtn.dataset.deleteStory);
        appState.data.stories.splice(idx, 1);
        bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
        renderStoriesStrip();
        showToast(t("toastStoryDeleted"), "secondary");
        return;
      }

      // Story bg picker
      const storySwatch = e.target.closest(".sh-story-swatch");
      if (storySwatch) {
        document.querySelectorAll(".sh-story-swatch").forEach(s => s.classList.remove("active"));
        storySwatch.classList.add("active");
        return;
      }

      // Voice Note Recording
      if (e.target.closest("#split-chat-voice-btn")) {
        const peerId = appState.activeChatPeerId;
        if (!peerId) return;
        const sendVoiceDemo = () => {
          if (!appState.data.conversations[peerId]) appState.data.conversations[peerId] = [];
          const dur = `0:0${Math.floor(Math.random() * 8) + 2}`;
          appState.data.conversations[peerId].push({
            sender: "me",
            text: null,
            attachment: { name: t("voiceNoteLabel"), size: dur, type: "voice" },
            is_read: true,
            time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
          });
          renderSplitChatView();
          renderMessagesDropdown();
          const inp = document.getElementById("split-chat-text-input");
          if (inp) inp.focus();
        };

        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices.getUserMedia({ audio: true }).then((stream) => {
            const recorder = new MediaRecorder(stream);
            recorder.start();
            showToast(t("recordingLabel"), "primary");
            const btn = document.getElementById("split-chat-voice-btn");
            if (btn) { btn.classList.add("btn-danger"); btn.classList.remove("btn-outline-secondary"); }
            setTimeout(() => {
              recorder.stop();
              stream.getTracks().forEach(t => t.stop());
              sendVoiceDemo();
              if (btn) { btn.classList.remove("btn-danger"); btn.classList.add("btn-outline-secondary"); }
            }, 3000);
          }).catch(() => {
            showToast(t("toastMicDemoNote"), "secondary");
            sendVoiceDemo();
          });
        } else {
          showToast(t("toastMicDemoNote"), "secondary");
          sendVoiceDemo();
        }
        return;
      }

      // Remove Pending Chat Attachment
      if (e.target.closest("#remove-chat-attachment-btn")) {
        appState.pendingChatAttachment = null;
        renderSplitChatView();
        return;
      }

      // Join / Leave Group
      const joinBtn = e.target.closest("[data-toggle-join-group]");
      if (joinBtn) {
        const gid = Number(joinBtn.dataset.toggleJoinGroup);
        const grp = appState.data.groups.find((g) => g.group_id === gid);
        if (grp) {
          grp.joined = !grp.joined;
          grp.membersCount += grp.joined ? 1 : -1;
          renderAll();
        }
        return;
      }

      // Like Post
      const likeBtn = e.target.closest("[data-toggle-like]");
      if (likeBtn) {
        const pid = Number(likeBtn.dataset.toggleLike);
        const post = appState.data.posts.find((p) => p.post_id === pid);
        if (post) {
          post.likedByMe = !post.likedByMe;
          post.likesCount += post.likedByMe ? 1 : -1;
          renderAll();
        }
        return;
      }

      // Save Post
      const saveBtn = e.target.closest("[data-toggle-save]");
      if (saveBtn) {
        const pid = Number(saveBtn.dataset.toggleSave);
        const post = appState.data.posts.find((p) => p.post_id === pid);
        if (post) {
          post.savedByMe = !post.savedByMe;
          renderAll();
        }
        return;
      }

      // Toggle Comments Box
      const commentToggle = e.target.closest("[data-toggle-comments]");
      if (commentToggle) {
        const pid = Number(commentToggle.dataset.toggleComments);
        if (appState.openCommentPostIds.has(pid)) {
          appState.openCommentPostIds.delete(pid);
        } else {
          appState.openCommentPostIds.add(pid);
        }
        renderAll();
        return;
      }

      // Delete Own Post
      const delPostBtn = e.target.closest("[data-delete-post]");
      if (delPostBtn) {
        const pid = Number(delPostBtn.dataset.deletePost);
        appState.data.posts = appState.data.posts.filter((p) => p.post_id !== pid);
        renderAll();
        return;
      }

      // Open Report Modal
      const reportBtn = e.target.closest("[data-open-report]");
      if (reportBtn) {
        const pid = Number(reportBtn.dataset.openReport);
        const post = appState.data.posts.find((p) => p.post_id === pid);
        if (post) {
          document.getElementById("report-post-id").value = pid;
          document.getElementById("report-post-preview").textContent = loc(post.content);
          document.getElementById("report-details-input").value = "";
          bootstrap.Modal.getOrCreateInstance(document.getElementById("reportModal")).show();
        }
        return;
      }

      // Accept / Decline Friend Request
      const acceptBtn = e.target.closest("[data-accept-friend]");
      if (acceptBtn) {
        const uid = Number(acceptBtn.dataset.acceptFriend);
        const req = appState.data.friendRequests.find((r) => r.user_id === uid);
        if (req) {
          appState.data.friendRequests = appState.data.friendRequests.filter((r) => r.user_id !== uid);
          appState.data.friends.unshift({
            user_id: req.user_id,
            name: req.name,
            initials: req.initials,
            avatarColor: req.avatarColor,
            faculty: req.faculty,
            online: true
          });
          appState.data.conversations[req.user_id] = [];
          renderAll();
          showToast(t("toastFriendAccepted"), "success");
        }
        return;
      }

      const declineBtn = e.target.closest("[data-decline-friend]");
      if (declineBtn) {
        const uid = Number(declineBtn.dataset.declineFriend);
        appState.data.friendRequests = appState.data.friendRequests.filter((r) => r.user_id !== uid);
        renderAll();
        showToast(t("toastFriendDeclined"), "secondary");
        return;
      }

      // Open 1-to-1 Chat Page with Friend
      const chatBtn = e.target.closest("[data-open-chat]");
      if (chatBtn) {
        appState.activeChatPeerId = Number(chatBtn.dataset.openChat);
        switchStudentTab("chat");
        return;
      }

      // Verification Demo Toggle
      const verifDemoBtn = e.target.closest("[data-verif-demo]");
      if (verifDemoBtn) {
        appState.data.currentUser.verification_status = verifDemoBtn.dataset.verifDemo;
        renderVerificationView();
        return;
      }

      // Admin Actions
      if (e.target.closest("#admin-jump-announcements-btn")) {
        bootstrap.Tab.getOrCreateInstance(document.getElementById("admin-tab-announcements")).show();
        return;
      }

      const inspectBtn = e.target.closest("[data-inspect-verif]");
      if (inspectBtn) {
        openIdInspectModal(Number(inspectBtn.dataset.inspectVerif), false);
        return;
      }

      const openRejectBtn = e.target.closest("[data-open-reject-verif]");
      if (openRejectBtn) {
        openIdInspectModal(Number(openRejectBtn.dataset.openRejectVerif), true);
        return;
      }

      const approveVerifBtn = e.target.closest("[data-approve-verif]");
      if (approveVerifBtn) {
        approveVerification(Number(approveVerifBtn.dataset.approveVerif));
        return;
      }

      const modalApproveBtn = e.target.closest("[data-modal-approve-verif]");
      if (modalApproveBtn) {
        approveVerification(Number(modalApproveBtn.dataset.modalApproveVerif));
        bootstrap.Modal.getInstance(document.getElementById("idInspectModal"))?.hide();
        return;
      }

      const modalRejectBtn = e.target.closest("[data-modal-reject-verif]");
      if (modalRejectBtn) {
        const reasonVal = document.getElementById("inspect-rejection-reason")?.value;
        if (rejectVerification(Number(modalRejectBtn.dataset.modalRejectVerif), reasonVal)) {
          bootstrap.Modal.getInstance(document.getElementById("idInspectModal"))?.hide();
        }
        return;
      }

      const resolveRepBtn = e.target.closest("[data-resolve-report]");
      if (resolveRepBtn) {
        const rid = Number(resolveRepBtn.dataset.resolveReport);
        const rep = appState.data.reportsQueue.find((r) => r.report_id === rid);
        if (rep) {
          rep.status = "resolved";
          appState.data.posts = appState.data.posts.filter((p) => p.post_id !== rep.post_id);
          renderAdminView();
          showToast(t("toastReportResolved"), "success");
        }
        return;
      }

      const suspendRepBtn = e.target.closest("[data-suspend-report-author]");
      if (suspendRepBtn) {
        const rid = Number(suspendRepBtn.dataset.suspendReportAuthor);
        const rep = appState.data.reportsQueue.find((r) => r.report_id === rid);
        if (rep) {
          rep.status = "resolved";
          const authorId = rep.postAuthorId;
          if (authorId) {
            const existing = appState.data.managedUsers.find((u) => u.user_id === authorId);
            if (existing) {
              existing.status = "suspended";
            } else {
              appState.data.managedUsers.unshift({
                user_id: authorId,
                name: rep.postAuthorName || { ar: "طالب", en: "Student" },
                email: `user${authorId}@cu.edu.eg`,
                role: "student",
                status: "suspended"
              });
            }
          }
          appState.data.posts = appState.data.posts.filter((p) => p.post_id !== rep.post_id);
          renderAdminView();
          showToast(t("toastAuthorSuspended"), "warning");
        }
        return;
      }

      const dismissRepBtn = e.target.closest("[data-dismiss-report]");
      if (dismissRepBtn) {
        const rid = Number(dismissRepBtn.dataset.dismissReport);
        const rep = appState.data.reportsQueue.find((r) => r.report_id === rid);
        if (rep) {
          rep.status = "dismissed";
          renderAdminView();
          showToast(t("toastReportDismissed"), "secondary");
        }
        return;
      }

      const delAnnBtn = e.target.closest("[data-delete-announcement]");
      if (delAnnBtn) {
        const aid = Number(delAnnBtn.dataset.deleteAnnouncement);
        appState.data.officialAnnouncements = appState.data.officialAnnouncements.filter(
          (a) => a.id !== aid
        );
        renderAll();
        showToast(t("toastAnnDeleted"), "secondary");
        return;
      }

      const toggleUserBtn = e.target.closest("[data-toggle-user-status]");
      if (toggleUserBtn) {
        const uid = Number(toggleUserBtn.dataset.toggleUserStatus);
        const usr = appState.data.managedUsers.find((u) => u.user_id === uid);
        if (usr) {
          usr.status = usr.status === "active" ? "suspended" : "active";
          renderAdminView();
          showToast(t("toastUserToggled"), "primary");
        }
      }
    });

    // Delegated Change Events (Mod Preview Switch, Chat Attachment, Re-upload ID preview)
    document.addEventListener("change", (e) => {
      if (e.target.id === "group-mod-preview-toggle") {
        appState.groupModPreview = e.target.checked;
        renderGroupsView();
        return;
      }

      if (e.target.id === "split-chat-attach-input") {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const kb = Math.max(1, Math.round(file.size / 1024));
          appState.pendingChatAttachment = {
            name: file.name,
            size: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
            type: "file"
          };
          renderSplitChatView();
        }
        return;
      }

      if (e.target.id === "split-chat-video-input") {
        const file = e.target.files && e.target.files[0];
        if (file) {
          const kb = Math.max(1, Math.round(file.size / 1024));
          appState.pendingChatAttachment = {
            name: file.name,
            size: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
            type: "video"
          };
          renderSplitChatView();
        }
        return;
      }

      // Story media preview
      if (e.target.id === "story-media-input") {
        const file = e.target.files && e.target.files[0];
        const preview = document.getElementById("story-media-preview");
        if (!file || !preview) return;
        readImageFileAsDataUrl(file, (dataUrl) => {
          preview.classList.remove("d-none");
          if (file.type.startsWith("video/")) {
            preview.innerHTML = `<video src="${dataUrl}" class="img-fluid rounded" style="max-height:160px" controls muted></video>`;
          } else {
            preview.innerHTML = `<img src="${dataUrl}" class="img-fluid rounded" style="max-height:160px" alt="preview" />`;
          }
        });
        return;
      }

      if (e.target.id === "verif-file-input") {
        const file = e.target.files && e.target.files[0];
        if (file) {
          readImageFileAsDataUrl(file, (dataUrl) => {
            appState.data.currentUser.uploadedIdPreviewUrl = dataUrl;
            renderVerificationView();
          });
        }
      }
    });

    // Delegated Input Events (Split Chat Search)
    document.addEventListener("input", (e) => {
      if (e.target.id === "split-chat-search") {
        appState.chatSearchQuery = e.target.value;
        renderSplitChatView();
        const input = document.getElementById("split-chat-search");
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
      }
    });

    // Delegated Submit Events
    document.addEventListener("submit", (e) => {
      // Post Comment
      const commentForm = e.target.closest("[data-comment-form]");
      if (commentForm) {
        e.preventDefault();
        const pid = Number(commentForm.dataset.commentForm);
        const input = commentForm.querySelector("input");
        const val = input.value.trim();
        if (!val) return;

        const post = appState.data.posts.find((p) => p.post_id === pid);
        const u = appState.data.currentUser;
        if (post) {
          post.comments.push({
            comment_id: Date.now(),
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: val, en: val }
          });
          appState.openCommentPostIds.add(pid);
          renderAll();
          showToast(t("toastCommentAdded"), "success");
        }
        return;
      }

      // Group Post Form
      if (e.target.id === "group-post-form") {
        e.preventDefault();
        const input = document.getElementById("group-post-input");
        const text = input.value.trim();
        if (!text || appState.activeGroupId === null) return;
        const u = appState.data.currentUser;

        appState.data.posts.unshift({
          post_id: Date.now(),
          user_id: u.user_id,
          author: u.full_name,
          initials: u.initials,
          avatarColor: u.avatarColor,
          faculty: u.faculty,
          verified: true,
          post_type: "academic",
          visibility: "group",
          group_id: appState.activeGroupId,
          createdAt: { ar: "الآن", en: "Just now" },
          content: { ar: text, en: text },
          attachment: null,
          likesCount: 0,
          likedByMe: false,
          savedByMe: false,
          comments: []
        });

        renderGroupsView();
        showToast(t("toastPostPublished"), "success");
        return;
      }

      // Group PDF Upload Form
      if (e.target.id === "group-pdf-upload-form") {
        e.preventDefault();
        const fileInput = document.getElementById("group-pdf-input");
        const file = fileInput.files && fileInput.files[0];
        const grp = appState.data.groups.find((g) => g.group_id === appState.activeGroupId);
        if (!file || !grp) return;

        const kb = Math.max(1, Math.round(file.size / 1024));
        grp.pdfs.unshift({
          id: Date.now(),
          title: file.name,
          size: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
          uploader: appState.data.currentUser.full_name,
          date: "2026-11-27"
        });
        renderGroupsView();
        showToast(t("toastPdfUploaded"), "success");
        return;
      }

      // Split Chat Send Message
      if (e.target.id === "split-chat-form") {
        e.preventDefault();
        const peerId = appState.activeChatPeerId;
        const textInput = document.getElementById("split-chat-text-input");
        const text = textInput ? textInput.value.trim() : "";
        const attachment = appState.pendingChatAttachment;

        if (!peerId || (!text && !attachment)) return;
        if (!appState.data.conversations[peerId]) appState.data.conversations[peerId] = [];

        appState.data.conversations[peerId].push({
          sender: "me",
          text: text ? { ar: text, en: text } : null,
          attachment: attachment || null,
          is_read: true,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        });

        appState.pendingChatAttachment = null;
        renderSplitChatView();
        renderMessagesDropdown();
        // Keep keyboard / focus
        const inp = document.getElementById("split-chat-text-input");
        if (inp) { inp.value = ""; inp.focus(); }
        return;
      }

      // Verification Re-submit Form
      if (e.target.id === "verif-resubmit-form") {
        e.preventDefault();
        appState.data.currentUser.verification_status = "pending";
        appState.data.currentUser.rejection_reason = "";
        renderVerificationView();
        showToast(t("toastVerifResubmitted"), "success");
      }
    });

    // Report Modal Submit
    document.getElementById("report-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const pid = Number(document.getElementById("report-post-id").value);
      const reason = document.getElementById("report-reason-select").value;
      const details = document.getElementById("report-details-input").value.trim();
      const post = appState.data.posts.find((p) => p.post_id === pid);

      if (post) {
        appState.data.reportsQueue.unshift({
          report_id: Date.now(),
          post_id: pid,
          postAuthorId: post.user_id,
          postAuthorName: post.author,
          reporterName: appState.data.currentUser.full_name,
          postPreview: post.content,
          reason,
          details: details ? { ar: details, en: details } : null,
          status: "pending",
          createdAt: "2026-11-27 11:20"
        });
      }

      bootstrap.Modal.getInstance(document.getElementById("reportModal")).hide();
      showToast(t("toastReportSubmitted"), "success");
    });

    // Open Edit Profile Modal
    document.getElementById("open-profile-modal-btn").addEventListener("click", () => {
      const u = appState.data.currentUser;
      appState.profileAvatarDraft = u.profile_picture || "";
      appState.profileCoverDraft = u.cover_picture || "";

      document.getElementById("profile-name-input").value = loc(u.full_name);
      document.getElementById("profile-faculty-input").value = loc(u.faculty);
      document.getElementById("profile-bio-input").value = loc(u.bio);
      document.getElementById("profile-birthdate-input").value = u.birth_date;
      document.getElementById("profile-avatar-input").value = "";
      document.getElementById("profile-cover-input").value = "";

      applyAvatarElement(
        document.getElementById("profile-avatar-preview"),
        loc(u.initials),
        appState.profileAvatarDraft
      );
      applyCoverElement(document.getElementById("profile-cover-preview"), appState.profileCoverDraft);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("profileModal")).show();
    });

    // Profile Modal: Avatar & Cover Photo Upload / Reset
    document.getElementById("profile-avatar-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      readImageFileAsDataUrl(file, (dataUrl) => {
        appState.profileAvatarDraft = dataUrl;
        applyAvatarElement(
          document.getElementById("profile-avatar-preview"),
          loc(appState.data.currentUser.initials),
          dataUrl
        );
      });
    });

    document.getElementById("profile-avatar-reset-btn").addEventListener("click", () => {
      appState.profileAvatarDraft = "";
      document.getElementById("profile-avatar-input").value = "";
      applyAvatarElement(
        document.getElementById("profile-avatar-preview"),
        loc(appState.data.currentUser.initials),
        ""
      );
    });

    document.getElementById("profile-cover-input").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      readImageFileAsDataUrl(file, (dataUrl) => {
        appState.profileCoverDraft = dataUrl;
        applyCoverElement(document.getElementById("profile-cover-preview"), dataUrl);
      });
    });

    document.getElementById("profile-cover-reset-btn").addEventListener("click", () => {
      appState.profileCoverDraft = "";
      document.getElementById("profile-cover-input").value = "";
      applyCoverElement(document.getElementById("profile-cover-preview"), "");
    });

    // Save Profile Edits
    document.getElementById("profile-edit-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const u = appState.data.currentUser;
      const newName = document.getElementById("profile-name-input").value.trim();
      const newFaculty = document.getElementById("profile-faculty-input").value.trim();
      const newBio = document.getElementById("profile-bio-input").value.trim();
      const newBirth = document.getElementById("profile-birthdate-input").value;

      if (newName) u.full_name[appState.lang] = newName;
      if (newFaculty) u.faculty[appState.lang] = newFaculty;
      u.bio[appState.lang] = newBio;
      u.birth_date = newBirth;
      u.profile_picture = appState.profileAvatarDraft;
      u.cover_picture = appState.profileCoverDraft;

      bootstrap.Modal.getInstance(document.getElementById("profileModal")).hide();
      renderAll();
      showToast(t("toastProfileUpdated"), "success");
    });

    // Admin Publish Official Announcement (Inline Form + Modal Form)
    document.getElementById("admin-inline-announcement-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("inline-ann-title").value.trim();
      const dept = document.getElementById("inline-ann-dept").value.trim();
      const body = document.getElementById("inline-ann-body").value.trim();
      if (!title || !dept || !body) return;
      e.target.reset();
      publishOfficialAnnouncement(title, dept, body);
    });

    document.getElementById("admin-announcement-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = document.getElementById("ann-title-input").value.trim();
      const dept = document.getElementById("ann-dept-input").value.trim();
      const body = document.getElementById("ann-body-input").value.trim();
      if (!title || !dept || !body) return;
      e.target.reset();
      bootstrap.Modal.getInstance(document.getElementById("announcementModal")).hide();
      publishOfficialAnnouncement(title, dept, body);
    });

    // Add Story Form Submit
    document.getElementById("add-story-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const mediaInput = document.getElementById("story-media-input");
      const captionInput = document.getElementById("story-caption-input");
      const caption = captionInput ? captionInput.value.trim() : "";
      const activeSwatch = document.querySelector(".sh-story-swatch.active");
      const bg = activeSwatch ? activeSwatch.dataset.storyBg : "linear-gradient(135deg,#1d4ed8,#0284c7)";
      const file = mediaInput && mediaInput.files && mediaInput.files[0];

      if (!file && !caption) {
        showToast(t("storyEmptyErr"), "warning");
        return;
      }

      const finalize = (mediaUrl, mediaType) => {
        const u = appState.data.currentUser;
        appState.data.stories.unshift({
          story_id: Date.now(),
          user_id: u.user_id,
          mediaUrl: mediaUrl || null,
          mediaType: mediaType || null,
          caption,
          bg,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          viewed: false
        });
        bootstrap.Modal.getInstance(document.getElementById("addStoryModal"))?.hide();
        e.target.reset();
        const preview = document.getElementById("story-media-preview");
        if (preview) { preview.innerHTML = ""; preview.classList.add("d-none"); }
        renderStoriesStrip();
        showToast(t("toastStoryPublished"), "success");
      };

      if (file) {
        readImageFileAsDataUrl(file, (dataUrl) => finalize(dataUrl, file.type.startsWith("video/") ? "video" : "image"));
      } else {
        finalize(null, null);
      }
    });

    // Reset Demo Data
    document.getElementById("demo-reset-btn").addEventListener("click", () => {
      appState.data = window.StudentHubInitialData();
      appState.selectedGroupId = null;
      appState.activeGroupId = null;
      appState.feedScope = "all";
      appState.postTypeFilter = "all";
      appState.searchQuery = "";
      appState.pendingChatAttachment = null;
      document.getElementById("global-search-input").value = "";
      renderAll();
      showToast(t("toastResetDone"), "info");
    });
  }

  // =========================================================
  // INIT
  // =========================================================
  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    applyTheme(appState.theme);
    applyLanguage(appState.lang);
    syncAuthUI();
    switchRoleView("student");
    switchStudentTab("feed");
  });
})();
