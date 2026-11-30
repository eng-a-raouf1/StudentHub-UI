/* =========================================================
   StudentHub Shared Multi-Page Layout Module
   - Desktop (>=992px): Full uniform inline Navbar (Brand, Search,
     Language, Theme, Profile Pill, Notifications, Messages)
   - Mobile (<992px): Clean single-row top bar (Brand + Notifications
     🔔 + Messages 💬 + Hamburger ☰); Search, Theme, Language &
     Profile controls open cleanly inside the collapsible menu.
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
      const homeHref = isAdmin
        ? ROUTES.ADMIN
        : isApproved
          ? ROUTES.STUDENT
          : isAuth
            ? ROUTES.VERIFICATION
            : ROUTES.LOGIN;

      mount.innerHTML = `
      <nav id="main-navbar" class="navbar navbar-expand-lg sticky-top border-bottom sh-navbar py-2">
        <div class="container-fluid px-3 px-lg-4 d-flex flex-wrap align-items-center justify-content-between gap-lg-3 sh-navbar-inner">
          <!-- 1. Brand / Logo (Order 1 on all screens) -->
          <a class="navbar-brand d-flex align-items-center gap-2 fw-bold m-0 py-0 order-1 flex-shrink-0" href="${escapeHtml(homeHref)}" id="brand-home-link">
            <span class="sh-logo-mark d-inline-flex align-items-center justify-content-center rounded-3 flex-shrink-0">
              <i class="bi bi-mortarboard-fill"></i>
            </span>
            <span class="d-flex flex-column lh-1">
              <span class="fs-5 tracking-tight sh-brand-title">Student<span class="text-primary">Hub</span></span>
              <small class="text-body-secondary fw-normal sh-brand-sub d-none d-sm-block text-truncate" data-i18n="brandSubtitle">
                ${escapeHtml(t("brandSubtitle"))}
              </small>
            </span>
          </a>

          <!-- 2. Always-Visible Comms Bar (Notifications + Chat) & Mobile ☰ Toggler -->
          <div id="nav-quick-comms" class="sh-nav-comms-bar d-flex align-items-center order-2 order-lg-3 flex-shrink-0 ms-auto ms-lg-0">
            <div class="sh-nav-comms-icons d-flex align-items-center">
              <!-- Mobile Search Icon (<576px only) -->
              <button
                class="btn sh-icon-btn d-sm-none"
                type="button"
                id="mobile-search-trigger-btn"
                data-bs-toggle="offcanvas"
                data-bs-target="#mobileSearchSheet"
                aria-controls="mobileSearchSheet"
                aria-label="${escapeHtml(t("searchLabel"))}"
                data-i18n-title="searchLabel"
                title="${escapeHtml(t("searchLabel"))}"
              >
                <i class="bi bi-search"></i>
              </button>

              <!-- Notifications Dropdown -->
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

              ${
                page === "student" || page === "admin" || page === "verification"
                  ? `<!-- Messages Dropdown (Hidden on <576px since it is in bottom bar) -->
              <div id="nav-msg-wrap" class="dropdown sh-auth-only sh-verified-only d-none d-sm-block">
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
                    <a class="btn btn-link btn-sm p-0 text-decoration-none sh-mobile-close-trigger" href="${ROUTES.STUDENT}?tab=chat" id="open-full-chat-btn" data-i18n="openFullChat">
                      ${escapeHtml(t("openFullChat"))}
                    </a>
                  </div>
                  <div id="messages-dropdown-list" class="sh-dropdown-scroll"></div>
                </div>
              </div>`
                  : ""
              }
            </div>

            <span class="sh-nav-divider d-lg-none sh-auth-only sh-verified-only" aria-hidden="true"></span>

            <!-- Mobile Hamburger Toggler (☰) -->
            <button
              class="navbar-toggler sh-navbar-toggler sh-icon-btn border-0 d-lg-none"
              type="button"
              id="navbar-toggler-btn"
              data-bs-toggle="collapse"
              data-bs-target="#navbarContent"
              aria-controls="navbarContent"
              aria-expanded="false"
              aria-label="Toggle navigation"
              data-i18n-title="navMenuTitle"
              title="${escapeHtml(t("navMenuTitle"))}"
            >
              <i class="bi bi-list fs-4"></i>
            </button>
          </div>

          <!-- 3. Collapsible Panel (Desktop inline / Mobile ☰ panel: Search, Language, Theme, Profile) -->
          <div class="collapse navbar-collapse order-3 order-lg-2 flex-lg-grow-1 justify-content-lg-between gap-2 gap-lg-3" id="navbarContent">
            ${
              page === "student"
                ? `<form id="sh-global-search-form" class="position-relative flex-grow-1 mx-lg-auto my-2 my-lg-0 sh-search-form sh-verified-only" role="search" onsubmit="return false;">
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
                        autocomplete="off"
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
                    <div id="desktop-search-results" class="sh-search-dropdown card shadow-lg border d-none" role="region" aria-label="${escapeHtml(
                      t("searchLabel")
                    )}"></div>
                  </form>`
                : `<div class="d-none d-lg-block"></div>`
            }

            <div class="sh-nav-actions-group ${
              !isAuth ? "sh-nav-actions-guest" : ""
            } d-flex align-items-center gap-2 justify-content-between justify-content-lg-end flex-nowrap">
              <!-- Language Switcher -->
              <button
                type="button"
                id="lang-toggle-btn"
                class="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1 fw-semibold px-2 px-md-3 sh-mobile-close-trigger flex-shrink-0"
                data-action="toggle-lang"
              >
                <i class="bi bi-translate"></i>
                <span id="lang-toggle-label">${s.lang === "ar" ? "English" : "العربية"}</span>
              </button>

              <!-- Theme Switcher -->
              <button
                type="button"
                id="theme-toggle-btn"
                class="btn sh-icon-btn sh-mobile-close-trigger flex-shrink-0"
                aria-label="Toggle theme"
                data-action="toggle-theme"
                data-i18n-title="toggleTheme"
                title="${escapeHtml(t("toggleTheme"))}"
              >
                <i class="bi ${s.theme === "dark" ? "bi-sun-fill text-warning" : "bi-moon-stars-fill"}" id="theme-toggle-icon"></i>
              </button>

              ${
                !isAuth
                  ? `<div class="d-flex align-items-center gap-2 flex-nowrap">
                       ${
                         page !== "login"
                           ? `<a href="${ROUTES.LOGIN}" class="btn btn-outline-primary btn-sm fw-semibold px-3 sh-mobile-close-trigger text-nowrap" id="nav-login-btn">
                                <i class="bi bi-box-arrow-in-right me-1"></i>
                                <span data-i18n="loginBtn">${escapeHtml(t("loginBtn"))}</span>
                              </a>`
                           : ""
                       }
                       ${
                         page !== "register"
                           ? `<a href="${ROUTES.REGISTER}" class="btn btn-primary btn-sm fw-semibold px-3 sh-mobile-close-trigger text-nowrap" id="nav-register-btn">
                                <i class="bi bi-person-plus-fill me-1"></i>
                                <span data-i18n="navCreateAccountLink">${escapeHtml(t("navCreateAccountLink"))}</span>
                              </a>`
                           : ""
                       }
                     </div>`
                  : ""
              }

              <!-- User Profile Dropdown (Uniform pill sizing across all accounts) -->
              <div id="nav-profile-wrap" class="dropdown sh-auth-only flex-shrink-0">
                <button
                  class="btn sh-profile-pill d-flex align-items-center gap-2 dropdown-toggle"
                  type="button"
                  id="profileDropdownBtn"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  <span class="sh-avatar sh-avatar-sm bg-primary text-white fw-bold flex-shrink-0" id="nav-user-avatar"></span>
                  <span class="d-lg-none d-xl-inline fw-semibold small text-truncate sh-nav-user-name" id="nav-user-name"></span>
                </button>
                <ul class="dropdown-menu dropdown-menu-end shadow-lg" aria-labelledby="profileDropdownBtn">
                  <li class="px-3 py-2 border-bottom">
                    <div class="fw-bold small text-truncate" id="dropdown-user-name"></div>
                    <div class="text-body-secondary x-small text-truncate" id="dropdown-user-meta"></div>
                  </li>
                  ${
                    isApproved && page !== "student"
                      ? `<li>
                           <a class="dropdown-item d-flex align-items-center gap-2 py-2 fw-semibold sh-mobile-close-trigger" href="${ROUTES.STUDENT}">
                             <i class="bi bi-house-door-fill text-primary"></i>
                             <span data-i18n="tabFeed">${escapeHtml(t("tabFeed"))}</span>
                           </a>
                         </li>`
                      : ""
                  }
                  <li class="sh-verified-only">
                    <a class="dropdown-item d-flex align-items-center gap-2 py-2 sh-mobile-close-trigger" href="${ROUTES.STUDENT}?tab=profile" data-nav-student-tab="profile">
                      <i class="bi bi-person-circle text-primary"></i>
                      <span data-i18n="viewMyProfile">${escapeHtml(t("viewMyProfile"))}</span>
                    </a>
                  </li>
                  ${
                    page === "student"
                      ? `<li class="sh-verified-only">
                          <button class="dropdown-item d-flex align-items-center gap-2 py-2 sh-mobile-close-trigger" type="button" id="open-profile-modal-btn">
                            <i class="bi bi-person-gear text-primary"></i>
                            <span data-i18n="editProfile">${escapeHtml(t("editProfile"))}</span>
                          </button>
                        </li>`
                      : ""
                  }
                  <li class="sh-verified-only">
                    <a class="dropdown-item d-flex align-items-center gap-2 py-2 sh-mobile-close-trigger" href="${ROUTES.STUDENT}?tab=settings" data-nav-student-tab="settings">
                      <i class="bi bi-gear-fill text-primary"></i>
                      <span data-i18n="tabSettings">${escapeHtml(t("tabSettings"))}</span>
                    </a>
                  </li>
                  <li class="sh-admin-only">
                    <a class="dropdown-item d-flex align-items-center gap-2 py-2 fw-semibold sh-mobile-close-trigger" href="${ROUTES.ADMIN}">
                      <i class="bi bi-shield-lock-fill text-sh-gold"></i>
                      <span data-i18n="adminPanelNav">${escapeHtml(t("adminPanelNav"))}</span>
                    </a>
                  </li>
                  <li>
                    <a class="dropdown-item d-flex align-items-center gap-2 py-2 sh-mobile-close-trigger" href="${ROUTES.VERIFICATION}">
                      <i class="bi bi-patch-check text-success"></i>
                      <span data-i18n="idCardStatusNav">${escapeHtml(t("idCardStatusNav"))}</span>
                    </a>
                  </li>
                  <li><hr class="dropdown-divider my-1" /></li>
                  <li>
                    <button class="dropdown-item d-flex align-items-center gap-2 py-2 text-danger fw-semibold sh-mobile-close-trigger" type="button" id="logout-btn">
                      <i class="bi bi-box-arrow-right"></i>
                      <span data-i18n="logoutBtn">${escapeHtml(t("logoutBtn"))}</span>
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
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
