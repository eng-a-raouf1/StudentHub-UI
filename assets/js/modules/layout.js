/* =========================================================
   StudentHub Shared Multi-Page Layout Module
   - Renders Unified Mobile & Desktop Header (Search, Notifs, Messages, Profile, Menu)
   - Zero HTML duplication across all 5 HTML routes
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Layout = (() => {
  "use strict";

  const { ROUTES } = window.StudentHub.Config;
  const { t, escapeHtml } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function renderSharedChrome() {
    const mount = document.getElementById("sh-shared-navbar");
    if (mount) {
      const s = store();
      const page = s.pageName || document.documentElement.getAttribute("data-sh-page") || "student";
      const u = s.data.currentUser;
      const isAuth = s.isAuthenticated;
      const isAdmin = isAuth && u.role === "admin";
      const isApproved = isAuth && (isAdmin || u.verification_status === "approved");
      const homeHref = isAdmin ? ROUTES.ADMIN : isApproved ? ROUTES.STUDENT : isAuth ? ROUTES.VERIFICATION : ROUTES.LOGIN;

      mount.innerHTML = `
      <nav id="main-navbar" class="navbar navbar-expand-lg sticky-top border-bottom sh-navbar py-2">
        <div class="container-xxl flex-wrap gap-2">
          <!-- Brand / Logo -->
          <a class="navbar-brand d-flex align-items-center gap-2 fw-bold m-0 py-0" href="${escapeHtml(homeHref)}" id="brand-home-link">
            <span class="sh-logo-mark d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0">
              <i class="bi bi-mortarboard-fill"></i>
            </span>
            <span class="d-flex flex-column lh-1">
              <span class="fs-5 tracking-tight sh-brand-title">Student<span class="text-primary">Hub</span></span>
              <small class="text-body-secondary fw-normal sh-brand-sub d-none d-sm-block" data-i18n="brandSubtitle">
                ${escapeHtml(t("brandSubtitle"))}
              </small>
            </span>
          </a>

          <!-- Always-Visible Header Controls Row (Mobile + Desktop) -->
          <div class="d-flex align-items-center gap-1 gap-sm-2 flex-nowrap ms-auto order-lg-3">
            ${
              page === "student"
                ? `<button
                     type="button"
                     id="mobile-search-toggle-btn"
                     class="btn sh-icon-btn d-lg-none sh-auth-only sh-verified-only"
                     data-i18n-title="searchToggleTitle"
                     title="${escapeHtml(t("searchToggleTitle"))}"
                     aria-label="Search"
                   >
                     <i class="bi bi-search"></i>
                   </button>`
                : ""
            }

            <!-- Notifications Dropdown (Visible directly on Mobile & Desktop) -->
            <div id="nav-notif-wrap" class="dropdown sh-auth-only sh-verified-only">
              <button
                class="btn sh-icon-btn position-relative"
                type="button"
                id="notificationsDropdownBtn"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                data-i18n-title="notificationsTitle"
                title="${escapeHtml(t("notificationsTitle"))}"
              >
                <i class="bi bi-bell-fill"></i>
                <span
                  id="notif-badge"
                  class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger sh-badge-dot"
                >0</span>
              </button>
              <div class="dropdown-menu dropdown-menu-end sh-dropdown-menu p-0 shadow-lg" aria-labelledby="notificationsDropdownBtn">
                <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
                  <h6 class="mb-0 fw-bold" data-i18n="notificationsTitle">${escapeHtml(t("notificationsTitle"))}</h6>
                  <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" id="mark-all-read-btn" data-i18n="markAllRead">
                    ${escapeHtml(t("markAllRead"))}
                  </button>
                </div>
                <div id="notifications-list" class="sh-dropdown-scroll"></div>
              </div>
            </div>

            <!-- Messages Dropdown (Visible directly on Mobile & Desktop) -->
            <div id="nav-msg-wrap" class="dropdown sh-auth-only sh-verified-only">
              <button
                class="btn sh-icon-btn position-relative"
                type="button"
                id="messagesDropdownBtn"
                data-bs-toggle="dropdown"
                aria-expanded="false"
                data-i18n-title="messagesTitle"
                title="${escapeHtml(t("messagesTitle"))}"
              >
                <i class="bi bi-chat-dots-fill"></i>
                <span
                  id="msg-badge"
                  class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-primary sh-badge-dot"
                >0</span>
              </button>
              <div class="dropdown-menu dropdown-menu-end sh-dropdown-menu p-0 shadow-lg" aria-labelledby="messagesDropdownBtn">
                <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
                  <h6 class="mb-0 fw-bold" data-i18n="messagesTitle">${escapeHtml(t("messagesTitle"))}</h6>
                  <a class="btn btn-link btn-sm p-0 text-decoration-none" href="${ROUTES.STUDENT}?tab=chat" id="open-full-chat-btn" data-i18n="openFullChat">
                    ${escapeHtml(t("openFullChat"))}
                  </a>
                </div>
                <div id="messages-dropdown-list" class="sh-dropdown-scroll"></div>
              </div>
            </div>

            <div class="vr d-none d-lg-block mx-1 opacity-25"></div>

            <!-- Desktop Language & Theme Controls -->
            <button
              type="button"
              id="lang-toggle-btn"
              class="btn btn-outline-primary btn-sm d-none d-lg-inline-flex align-items-center gap-1 fw-semibold px-3"
              data-action="toggle-lang"
            >
              <i class="bi bi-translate"></i>
              <span id="lang-toggle-label">${s.lang === "ar" ? "English" : "العربية"}</span>
            </button>

            <button
              type="button"
              id="theme-toggle-btn"
              class="btn sh-icon-btn d-none d-lg-inline-flex"
              aria-label="Toggle theme"
              data-action="toggle-theme"
              data-i18n-title="toggleTheme"
              title="${escapeHtml(t("toggleTheme"))}"
            >
              <i class="bi ${s.theme === "dark" ? "bi-sun-fill text-warning" : "bi-moon-stars-fill"}" id="theme-toggle-icon"></i>
            </button>

            ${
              !isAuth
                ? `<a href="${ROUTES.LOGIN}" class="btn ${
                    page === "login" ? "btn-primary" : "btn-outline-primary"
                  } btn-sm fw-semibold px-2 px-sm-3">
                     <i class="bi bi-box-arrow-in-right me-1 d-none d-sm-inline"></i>
                     <span data-i18n="loginBtn">${escapeHtml(t("loginBtn"))}</span>
                   </a>
                   <a href="${ROUTES.REGISTER}" class="btn ${
                    page === "register" ? "btn-primary" : "btn-outline-secondary"
                  } btn-sm fw-semibold px-2 px-sm-3 d-none d-sm-inline-flex">
                     <span data-i18n="navCreateAccountLink">${escapeHtml(t("navCreateAccountLink"))}</span>
                   </a>`
                : ""
            }

            <!-- User Profile & Quick Menu Dropdown -->
            <div id="nav-profile-wrap" class="dropdown sh-auth-only">
              <button
                class="btn sh-profile-pill d-flex align-items-center gap-1 gap-xl-2 dropdown-toggle"
                type="button"
                id="profileDropdownBtn"
                data-bs-toggle="dropdown"
                aria-expanded="false"
              >
                <span class="sh-avatar sh-avatar-sm bg-primary text-white fw-bold" id="nav-user-avatar"></span>
                <span class="d-none d-xl-inline fw-semibold small" id="nav-user-name"></span>
              </button>
              <ul class="dropdown-menu dropdown-menu-end shadow-lg" aria-labelledby="profileDropdownBtn">
                <li class="px-3 py-2 border-bottom">
                  <div class="fw-bold small" id="dropdown-user-name"></div>
                  <div class="text-body-secondary x-small" id="dropdown-user-meta"></div>
                </li>
                <li class="sh-verified-only">
                  <a class="dropdown-item d-flex align-items-center gap-2 py-2" href="${ROUTES.STUDENT}?tab=profile" data-nav-student-tab="profile">
                    <i class="bi bi-person-circle text-primary"></i>
                    <span data-i18n="viewMyProfile">${escapeHtml(t("viewMyProfile"))}</span>
                  </a>
                </li>
                ${
                  page === "student"
                    ? `<li class="sh-verified-only">
                        <button class="dropdown-item d-flex align-items-center gap-2 py-2" type="button" id="open-profile-modal-btn">
                          <i class="bi bi-person-gear text-primary"></i>
                          <span data-i18n="editProfile">${escapeHtml(t("editProfile"))}</span>
                        </button>
                      </li>`
                    : ""
                }
                <li class="sh-verified-only">
                  <a class="dropdown-item d-flex align-items-center gap-2 py-2" href="${ROUTES.STUDENT}?tab=settings" data-nav-student-tab="settings">
                    <i class="bi bi-gear-fill text-primary"></i>
                    <span data-i18n="tabSettings">${escapeHtml(t("tabSettings"))}</span>
                  </a>
                </li>
                <li class="sh-admin-only">
                  <a class="dropdown-item d-flex align-items-center gap-2 py-2 fw-semibold" href="${ROUTES.ADMIN}">
                    <i class="bi bi-shield-lock-fill text-sh-gold"></i>
                    <span data-i18n="adminPanelNav">${escapeHtml(t("adminPanelNav"))}</span>
                  </a>
                </li>
                <li>
                  <a class="dropdown-item d-flex align-items-center gap-2 py-2" href="${ROUTES.VERIFICATION}">
                    <i class="bi bi-patch-check text-success"></i>
                    <span data-i18n="idCardStatusNav">${escapeHtml(t("idCardStatusNav"))}</span>
                  </a>
                </li>
                <li class="d-lg-none"><hr class="dropdown-divider my-1" /></li>
                <li class="d-lg-none">
                  <button class="dropdown-item d-flex align-items-center justify-content-between py-2" type="button" data-action="toggle-theme">
                    <span class="d-flex align-items-center gap-2">
                      <i class="bi bi-moon-stars-fill text-primary"></i>
                      <span data-i18n="toggleTheme">${escapeHtml(t("toggleTheme"))}</span>
                    </span>
                  </button>
                </li>
                <li class="d-lg-none">
                  <button class="dropdown-item d-flex align-items-center justify-content-between py-2" type="button" data-action="toggle-lang">
                    <span class="d-flex align-items-center gap-2">
                      <i class="bi bi-translate text-primary"></i>
                      <span class="sh-lang-label-mirror">${s.lang === "ar" ? "English" : "العربية"}</span>
                    </span>
                  </button>
                </li>
                <li><hr class="dropdown-divider my-1" /></li>
                <li>
                  <button class="dropdown-item d-flex align-items-center gap-2 py-2 text-danger fw-semibold" type="button" id="logout-btn">
                    <i class="bi bi-box-arrow-right"></i>
                    <span data-i18n="logoutBtn">${escapeHtml(t("logoutBtn"))}</span>
                  </button>
                </li>
              </ul>
            </div>

            <!-- Mobile Toggler (Quick Menu / Auth Nav Links + Theme/Lang) -->
            <button
              class="navbar-toggler border-0 p-1 d-lg-none"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarContent"
              aria-controls="navbarContent"
              aria-expanded="false"
              data-i18n-title="navMenuTitle"
              title="${escapeHtml(t("navMenuTitle"))}"
            >
              <i class="bi bi-list fs-4"></i>
            </button>
          </div>

          <!-- Collapsible Search (Desktop inline / Mobile toggle) + Mobile Quick Links Drawer -->
          <div class="collapse navbar-collapse order-lg-2 gap-2" id="navbarContent">
            ${
              page === "student"
                ? `<form id="sh-global-search-form" class="flex-grow-1 mx-lg-4 my-2 my-lg-0 sh-search-form sh-verified-only" role="search" onsubmit="return false;">
                    <div class="input-group">
                      <span class="input-group-text bg-body-tertiary border-end-0">
                        <i class="bi bi-search text-body-secondary"></i>
                      </span>
                      <input
                        id="global-search-input"
                        type="search"
                        class="form-control bg-body-tertiary border-start-0"
                        data-i18n-placeholder="searchPlaceholder"
                        placeholder="${escapeHtml(t("searchPlaceholder"))}"
                        aria-label="Search"
                      />
                      <button
                        type="button"
                        id="clear-search-btn"
                        class="btn btn-outline-secondary d-none"
                        title="Clear"
                      >
                        <i class="bi bi-x-lg"></i>
                      </button>
                    </div>
                  </form>`
                : `<div class="flex-grow-1"></div>`
            }

            <!-- Mobile-Only Drawer Extras: Theme, Language & Direct Route Shortcuts -->
            <div class="d-lg-none border-top pt-2 mt-1 d-flex flex-wrap align-items-center justify-content-between gap-2 w-100">
              <div class="d-flex flex-wrap gap-2">
                ${
                  isApproved && page !== "student"
                    ? `<a href="${ROUTES.STUDENT}" class="btn btn-outline-primary btn-sm fw-semibold">
                         <i class="bi bi-house-door-fill me-1"></i><span data-i18n="tabFeed">${escapeHtml(t("tabFeed"))}</span>
                       </a>`
                    : ""
                }
                ${
                  isAdmin && page !== "admin"
                    ? `<a href="${ROUTES.ADMIN}" class="btn btn-outline-warning btn-sm fw-semibold">
                         <i class="bi bi-shield-lock-fill me-1"></i><span data-i18n="adminPanelNav">${escapeHtml(t("adminPanelNav"))}</span>
                       </a>`
                    : ""
                }
                ${
                  !isAuth
                    ? `<a href="${ROUTES.REGISTER}" class="btn btn-outline-secondary btn-sm fw-semibold d-sm-none">
                         <span data-i18n="navCreateAccountLink">${escapeHtml(t("navCreateAccountLink"))}</span>
                       </a>`
                    : ""
                }
              </div>
              <div class="d-flex align-items-center gap-2 ms-auto">
                <button type="button" class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1 fw-semibold" data-action="toggle-lang">
                  <i class="bi bi-translate"></i>
                  <span class="sh-lang-label-mirror">${s.lang === "ar" ? "English" : "العربية"}</span>
                </button>
                <button type="button" class="btn sh-icon-btn" data-action="toggle-theme" aria-label="Toggle theme">
                  <i class="bi ${s.theme === "dark" ? "bi-sun-fill text-warning" : "bi-moon-stars-fill"} sh-theme-icon-mirror"></i>
                </button>
              </div>
            </div>
          </div>

          ${
            page === "student"
              ? `<div id="sh-mobile-search-bar" class="d-none d-lg-none w-100 pt-2 border-top order-4">
                   <div class="input-group input-group-sm sh-mobile-search-box">
                     <span class="input-group-text bg-body-tertiary border-end-0"><i class="bi bi-search text-body-secondary"></i></span>
                     <input
                       id="mobile-global-search-input"
                       type="search"
                       class="form-control bg-body-tertiary border-start-0"
                       data-i18n-placeholder="searchPlaceholder"
                       placeholder="${escapeHtml(t("searchPlaceholder"))}"
                       aria-label="Mobile Search"
                     />
                   </div>
                 </div>`
              : ""
          }
        </div>
      </nav>`;
    }

    if (!document.getElementById("toast-container")) {
      const tc = document.createElement("div");
      tc.id = "toast-container";
      tc.className = "toast-container position-fixed bottom-0 end-0 p-3";
      document.body.appendChild(tc);
    }
  }

  return { renderSharedChrome };
})();
