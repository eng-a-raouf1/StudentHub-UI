/* =========================================================
   Auth (Sign In / Sign Out / Sign Up) & ID Verification Module
   Multi-Page Ready: coordinates login.html, register.html,
   verification-status.html, index.html, and admin.html
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.AuthVerification = (() => {
  "use strict";

  const { ROUTES } = window.StudentHub.Config;
  const { t, loc, escapeHtml, showToast } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();
  const authService = () => window.StudentHub.Services.Auth;

  function syncAuthUI() {
    const s = store();
    const loggedIn = s.isAuthenticated;
    const u = s.data.currentUser;
    const isAdmin = loggedIn && u.role === "admin";
    const isApprovedStudent = loggedIn && (u.role === "admin" || u.verification_status === "approved");

    document.querySelectorAll(".sh-auth-only").forEach((el) => {
      el.classList.toggle("d-none", !loggedIn);
    });
    document.querySelectorAll(".sh-admin-only").forEach((el) => {
      el.classList.toggle("d-none", !isAdmin);
    });
    document.querySelectorAll(".sh-verified-only").forEach((el) => {
      el.classList.toggle("d-none", !isApprovedStudent);
    });

    const navLoginBtn = document.getElementById("nav-login-btn");
    if (navLoginBtn) navLoginBtn.classList.toggle("d-none", loggedIn);
  }

  function renderSignedInNoticeOnAuthPages() {
    const banner = document.getElementById("auth-already-signed-in-banner");
    if (!banner) return;
    const s = store();
    if (!s.isAuthenticated) {
      banner.classList.add("d-none");
      banner.innerHTML = "";
      return;
    }
    const u = s.data.currentUser;
    const isAdmin = u.role === "admin";
    const isApproved = isAdmin || u.verification_status === "approved";
    const targetHref = isAdmin ? ROUTES.ADMIN : isApproved ? ROUTES.STUDENT : ROUTES.VERIFICATION;
    const targetLabel = isAdmin ? t("goToAdminConsoleBtn") : isApproved ? t("goToCampusBtn") : t("idCardStatusNav");

    banner.classList.remove("d-none");
    banner.innerHTML = `
      <div class="alert alert-info d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="small">
          <strong>${escapeHtml(t("alreadySignedInTitle"))}</strong>
          <span>${escapeHtml(loc(u.full_name))}</span>
          <span class="text-body-secondary">(${escapeHtml(u.email)})</span>
        </div>
        <div class="d-flex gap-2">
          <a href="${escapeHtml(targetHref)}" class="btn btn-primary btn-sm fw-semibold">${escapeHtml(targetLabel)}</a>
          <button type="button" class="btn btn-outline-danger btn-sm" id="banner-logout-btn">${escapeHtml(
            t("logoutBtn")
          )}</button>
        </div>
      </div>`;
  }

  function applyAccountToCurrentUser(account) {
    const s = store();
    const u = s.data.currentUser;
    u.user_id = account.user_id;
    u.email = account.email;
    u.role = account.role || "student";
    u.full_name = account.full_name;
    u.initials = account.initials;
    u.faculty = account.faculty;
    u.avatarColor = account.avatarColor || u.avatarColor;
    u.profile_picture = account.profile_picture || "";
    u.cover_picture = account.cover_picture || "";
    u.bio = account.bio || {
      ar: "طالب جامعي موثق في شبكة StudentHub الأكاديمية.",
      en: "University student on StudentHub Academic Network."
    };
    if (account.birth_date) u.birth_date = account.birth_date;

    const verifRecord = s.data.verificationsQueue.find((v) => v.user_id === account.user_id);
    u.verification_status =
      verifRecord?.status || account.verification_status || (u.role === "admin" ? "approved" : "pending");
    u.rejection_reason = verifRecord?.rejectionReason || account.rejection_reason || "";
    u.uploadedIdPreviewUrl = verifRecord?.uploadedImageUrl || "";
    if (verifRecord?.academic_id) u.academic_id = verifRecord.academic_id;

    window.StudentHub.Store.rebuildFriendsForUser?.(s.data, account.user_id);

    // Sync saved privacy preference per author
    const statsPrivacyMap = s.data.authorStatsPrivacy || {};
    u.preferences = u.preferences || {};
    u.preferences.privacyShowPostStats =
      Object.prototype.hasOwnProperty.call(statsPrivacyMap, u.user_id)
        ? statsPrivacyMap[u.user_id] !== false
        : true;
  }

  async function performLogin(email, password) {
    const alertEl = document.getElementById("login-error-alert");
    const remember = document.getElementById("login-remember")?.checked ?? true;
    const s = store();

    try {
      const result = await authService().login({ email, password, remember });
      if (!result || result.ok === false) {
        if (alertEl) {
          alertEl.textContent =
            result?.reason === "suspended" ? t("loginErrorSuspended") : t("loginErrorInvalid");
          alertEl.classList.remove("d-none");
        }
        return false;
      }

      if (alertEl) alertEl.classList.add("d-none");
      s.isAuthenticated = true;

      const account = result.account || result.user;
      if (account) applyAccountToCurrentUser(account);

      persist();
      syncAuthUI();

      const dest =
        s.data.currentUser.role === "admin"
          ? ROUTES.ADMIN
          : s.data.currentUser.verification_status === "approved"
          ? ROUTES.STUDENT
          : ROUTES.VERIFICATION;

      showToast(t("toastLoginSuccess"), "success");
      if (typeof window !== "undefined" && window.location) {
        window.location.href = dest;
      }
      return true;
    } catch (err) {
      if (alertEl) {
        alertEl.textContent = err.message || t("loginErrorInvalid");
        alertEl.classList.remove("d-none");
      }
      return false;
    }
  }

  async function performLogout() {
    await authService().logout();
    const s = store();
    s.isAuthenticated = false;
    s.openFloatingChats = [];
    s.minimizedChatHeads = [];
    s.mobileShowChat = false;
    s.activeEmojiTarget = null;
    persist();
    syncAuthUI();
    window.StudentHub.Modules.Messenger?.renderFloatingChatDock();
    showToast(t("toastLogoutSuccess"), "info");
    if (typeof window !== "undefined" && window.location) {
      window.location.href = ROUTES.LOGIN;
    }
  }

  function renderVerificationView() {
    const s = store();
    const u = s.data.currentUser;
    const status = u.verification_status;
    const body = document.getElementById("verification-status-body");
    if (!body) return;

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
    }[status] || {
      alertCls: "alert-warning",
      icon: "bi-hourglass-split",
      title: t("verifPendingTitle"),
      desc: t("verifPendingDesc"),
      step4Done: false
    };

    const rejectionText = u.rejection_reason || t("verifRejectionSample");
    const safeUploadPreview = window.StudentHub.UI.sanitizeUrl(u.uploadedIdPreviewUrl);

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
            safeUploadPreview
              ? `<div class="border rounded-3 p-2 text-center bg-body-tertiary">
                  <img src="${escapeHtml(safeUploadPreview)}" alt="Uploaded ID" class="img-fluid rounded-2 sh-preview-img" />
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
          <form id="verif-resubmit-form" class="p-3 rounded-3 border bg-body-tertiary" novalidate>
            <h6 class="fw-bold mb-2">
              <i class="bi bi-cloud-arrow-up-fill text-primary me-1"></i>
              ${escapeHtml(t("verifUploadTitle"))}
            </h6>
            <input type="file" id="verif-file-input" class="form-control form-control-sm mb-3" accept="image/jpeg,image/png,image/webp,image/gif" />
            <button type="submit" class="btn btn-primary btn-sm w-100 fw-semibold">
              <i class="bi bi-upload me-1"></i>
              ${escapeHtml(t("verifUploadBtn"))}
            </button>
          </form>
        </div>
      </div>

      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-4 pt-3 border-top">
        ${
          s.isAuthenticated && (u.role === "admin" || status === "approved")
            ? `<a href="${ROUTES.STUDENT}" class="btn btn-primary btn-sm fw-semibold">
                 <i class="bi bi-house-door-fill me-1"></i>${escapeHtml(t("goToCampusBtn"))}
               </a>`
            : `<span class="small text-body-secondary">
                 <i class="bi bi-shield-lock me-1"></i>${escapeHtml(t("verifGateHint"))}
               </span>`
        }
        ${
          s.isAuthenticated
            ? `<button type="button" class="btn btn-outline-secondary btn-sm" data-verif-switch-account="1">
                 <i class="bi bi-box-arrow-right me-1"></i>${escapeHtml(t("switchAccountBtn"))}
               </button>`
            : `<a href="${ROUTES.LOGIN}" class="btn btn-outline-primary btn-sm">
                 <i class="bi bi-box-arrow-in-right me-1"></i>${escapeHtml(t("loginBtn"))}
               </a>`
        }
      </div>`;
  }

  return {
    syncAuthUI,
    renderSignedInNoticeOnAuthPages,
    performLogin,
    performLogout,
    renderVerificationView
  };
})();
