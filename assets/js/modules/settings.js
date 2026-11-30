/* =========================================================
   StudentHub Settings Console Module
   Tabs:
   1. Appearance & Language (Light/Dark + RTL Arabic/LTR English)
   2. Account & Profile (Edit Name/Bio/Avatar/Cover + ID Verification)
   3. Privacy, Notifications & Session Controls
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Settings = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor, applyAvatarElement, applyCoverElement } =
    window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  let settingsAvatarDraft = null;
  let settingsCoverDraft = null;

  function renderSettingsView() {
    const container = document.getElementById("settings-page-container");
    if (!container) return;

    const s = store();
    const u = s.data.currentUser;
    const prefs = u.preferences || {};
    const tab = s.settingsSubTab || "appearance";
    const status = u.verification_status;

    if (settingsAvatarDraft === null) settingsAvatarDraft = u.profile_picture || "";
    if (settingsCoverDraft === null) settingsCoverDraft = u.cover_picture || "";

    const statusBadge =
      status === "approved"
        ? `<span class="badge text-bg-success"><i class="bi bi-patch-check-fill me-1"></i>${escapeHtml(
            t("verifStateApproved")
          )}</span>`
        : status === "rejected"
          ? `<span class="badge text-bg-danger"><i class="bi bi-x-circle-fill me-1"></i>${escapeHtml(
              t("verifStateRejected")
            )}</span>`
          : `<span class="badge text-bg-warning"><i class="bi bi-clock-history me-1"></i>${escapeHtml(
              t("verifStatePending")
            )}</span>`;

    const safeAvatarColor = sanitizeColor(u.avatarColor);
    const safeCoverUrl = sanitizeUrl(settingsCoverDraft);
    const safeAvatarUrl = sanitizeUrl(settingsAvatarDraft);
    const safeIdPreview = sanitizeUrl(u.uploadedIdPreviewUrl);

    const navItems = [
      { id: "appearance", icon: "bi-palette-fill", label: t("settingsTabAppearance") },
      { id: "account", icon: "bi-person-badge-fill", label: t("settingsTabAccount") },
      { id: "privacy", icon: "bi-shield-lock-fill", label: t("settingsTabPrivacy") }
    ];

    const appearanceHtml = `
      <div class="card sh-card p-4 mb-3">
        <h6 class="fw-bold mb-1"><i class="bi bi-brightness-high-fill text-primary me-2"></i>${escapeHtml(
          t("themeModeLabel")
        )}</h6>
        <p class="small text-body-secondary mb-3">${escapeHtml(t("themeModeHint"))}</p>
        <div class="row g-3">
          <div class="col-sm-6">
            <button type="button" class="btn w-100 text-start p-3 sh-setting-choice ${
              s.theme === "light" ? "active" : ""
            }" data-settings-theme="light">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="fw-bold"><i class="bi bi-sun-fill text-warning me-2"></i>${escapeHtml(
                  t("themeLightCardTitle")
                )}</span>
                ${s.theme === "light" ? '<i class="bi bi-check-circle-fill text-primary"></i>' : ""}
              </div>
              <div class="x-small text-body-secondary">${escapeHtml(t("themeLightCardDesc"))}</div>
            </button>
          </div>
          <div class="col-sm-6">
            <button type="button" class="btn w-100 text-start p-3 sh-setting-choice ${
              s.theme === "dark" ? "active" : ""
            }" data-settings-theme="dark">
              <div class="d-flex align-items-center justify-content-between mb-2">
                <span class="fw-bold"><i class="bi bi-moon-stars-fill text-primary me-2"></i>${escapeHtml(
                  t("themeDarkCardTitle")
                )}</span>
                ${s.theme === "dark" ? '<i class="bi bi-check-circle-fill text-primary"></i>' : ""}
              </div>
              <div class="x-small text-body-secondary">${escapeHtml(t("themeDarkCardDesc"))}</div>
            </button>
          </div>
        </div>
      </div>

      <div class="card sh-card p-4">
        <h6 class="fw-bold mb-1"><i class="bi bi-translate text-primary me-2"></i>${escapeHtml(
          t("langSectionLabel")
        )}</h6>
        <p class="small text-body-secondary mb-3">${escapeHtml(t("langSectionHint"))}</p>
        <div class="row g-3">
          <div class="col-sm-6">
            <button type="button" class="btn w-100 text-start p-3 sh-setting-choice ${
              s.lang === "ar" ? "active" : ""
            }" data-settings-lang="ar">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fw-bold">العربية (RTL)</span>
                ${s.lang === "ar" ? '<i class="bi bi-check-circle-fill text-primary"></i>' : ""}
              </div>
              <div class="x-small text-body-secondary">${escapeHtml(t("langArCardDesc"))}</div>
            </button>
          </div>
          <div class="col-sm-6">
            <button type="button" class="btn w-100 text-start p-3 sh-setting-choice ${
              s.lang === "en" ? "active" : ""
            }" data-settings-lang="en">
              <div class="d-flex align-items-center justify-content-between mb-1">
                <span class="fw-bold">English (LTR)</span>
                ${s.lang === "en" ? '<i class="bi bi-check-circle-fill text-primary"></i>' : ""}
              </div>
              <div class="x-small text-body-secondary">${escapeHtml(t("langEnCardDesc"))}</div>
            </button>
          </div>
        </div>
      </div>`;

    const accountHtml = `
      <div class="card sh-card p-4 mb-4">
        <h6 class="fw-bold mb-3">
          <i class="bi bi-person-gear text-primary me-2"></i>${escapeHtml(t("editProfile"))}
        </h6>
        <form id="settings-profile-form" novalidate>
          <div class="mb-4">
            <label class="form-label fw-semibold small">${escapeHtml(t("coverPhotoLabel"))}</label>
            <div id="settings-cover-preview" class="sh-modal-cover-preview rounded-3 border position-relative overflow-hidden mb-2" style="${
              safeCoverUrl ? `background-image:url('${escapeHtml(safeCoverUrl)}')` : ""
            }">
              <div class="position-absolute bottom-0 end-0 m-2 d-flex gap-1">
                <label for="settings-cover-input" class="btn btn-light btn-sm py-0 px-2 x-small fw-semibold shadow-sm mb-0">
                  <i class="bi bi-camera-fill me-1"></i>${escapeHtml(t("changePhotoBtn"))}
                </label>
                <button type="button" id="settings-cover-reset-btn" class="btn btn-dark btn-sm py-0 px-2 x-small bg-opacity-75" title="${escapeHtml(
                  t("removePhotoTitle")
                )}">
                  <i class="bi bi-x-lg"></i>
                </button>
              </div>
            </div>
            <input type="file" id="settings-cover-input" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif" />

            <div class="d-flex align-items-center gap-3 mt-3">
              <div id="settings-avatar-preview" class="sh-avatar sh-avatar-md text-white fw-bold border flex-shrink-0" style="background:${safeAvatarColor}">
                ${
                  safeAvatarUrl
                    ? `<img src="${escapeHtml(safeAvatarUrl)}" alt="Avatar" />`
                    : escapeHtml(loc(u.initials))
                }
              </div>
              <div class="flex-grow-1">
                <label class="form-label fw-semibold small mb-1 d-block">${escapeHtml(t("profilePhotoLabel"))}</label>
                <div class="d-flex flex-wrap gap-2">
                  <label for="settings-avatar-input" class="btn btn-outline-primary btn-sm py-0 px-2 x-small fw-semibold mb-0">
                    <i class="bi bi-upload me-1"></i>${escapeHtml(t("uploadAvatarBtn"))}
                  </label>
                  <button type="button" id="settings-avatar-reset-btn" class="btn btn-outline-secondary btn-sm py-0 px-2 x-small">
                    ${escapeHtml(t("resetAvatarBtn"))}
                  </button>
                </div>
                <input type="file" id="settings-avatar-input" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif" />
              </div>
            </div>
          </div>

          <div class="row g-3">
            <div class="col-md-6">
              <label for="settings-name-input" class="form-label small fw-semibold">${escapeHtml(
                t("fullNameLabel")
              )}</label>
              <input type="text" id="settings-name-input" class="form-control" value="${escapeHtml(
                loc(u.full_name)
              )}" required />
            </div>
            <div class="col-md-6">
              <label for="settings-faculty-input" class="form-label small fw-semibold">${escapeHtml(
                t("facultyLabel")
              )}</label>
              <input type="text" id="settings-faculty-input" class="form-control" value="${escapeHtml(
                loc(u.faculty)
              )}" required />
            </div>
            <div class="col-md-8">
              <label for="settings-bio-input" class="form-label small fw-semibold">${escapeHtml(t("bioLabel"))}</label>
              <textarea id="settings-bio-input" class="form-control" rows="2">${escapeHtml(loc(u.bio))}</textarea>
            </div>
            <div class="col-md-4">
              <label for="settings-birthdate-input" class="form-label small fw-semibold">${escapeHtml(
                t("birthDateLabel")
              )}</label>
              <input type="date" id="settings-birthdate-input" class="form-control" value="${escapeHtml(
                u.birth_date || ""
              )}" />
            </div>
            <div class="col-12 text-end">
              <button type="submit" class="btn btn-primary btn-sm px-4 fw-semibold">
                <i class="bi bi-check2-circle me-1"></i>${escapeHtml(t("saveChangesBtn"))}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="card sh-card p-4 mb-3">
        <h6 class="fw-bold mb-3">
          <i class="bi bi-key-fill text-primary me-2"></i>${escapeHtml(t("changePasswordTitle"))}
        </h6>
        <form id="settings-password-form" novalidate>
          <div class="row g-3">
            <div class="col-md-4">
              <label for="settings-current-password" class="form-label small fw-semibold">${escapeHtml(
                t("currentPasswordLabel")
              )}</label>
              <div class="input-group">
                <input
                  type="password"
                  id="settings-current-password"
                  class="form-control"
                  autocomplete="current-password"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  data-toggle-pwd-vis="settings-current-password"
                  aria-label="${escapeHtml(t("togglePasswordVisibility"))}"
                >
                  <i class="bi bi-eye"></i>
                </button>
              </div>
            </div>
            <div class="col-md-4">
              <label for="settings-new-password" class="form-label small fw-semibold">${escapeHtml(
                t("newPasswordLabel")
              )}</label>
              <div class="input-group">
                <input
                  type="password"
                  id="settings-new-password"
                  class="form-control"
                  autocomplete="new-password"
                  placeholder="${escapeHtml(t("newPasswordMin8Hint"))}"
                  required
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  data-toggle-pwd-vis="settings-new-password"
                  aria-label="${escapeHtml(t("togglePasswordVisibility"))}"
                >
                  <i class="bi bi-eye"></i>
                </button>
              </div>
            </div>
            <div class="col-md-4">
              <label for="settings-confirm-password" class="form-label small fw-semibold">${escapeHtml(
                t("confirmPasswordLabel")
              )}</label>
              <div class="input-group">
                <input
                  type="password"
                  id="settings-confirm-password"
                  class="form-control"
                  autocomplete="new-password"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary"
                  data-toggle-pwd-vis="settings-confirm-password"
                  aria-label="${escapeHtml(t("togglePasswordVisibility"))}"
                >
                  <i class="bi bi-eye"></i>
                </button>
              </div>
            </div>
            <div class="col-12 text-end">
              <button type="submit" class="btn btn-primary btn-sm px-4 fw-semibold">
                <i class="bi bi-shield-lock-fill me-1"></i>${escapeHtml(t("saveBtn"))}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="card sh-card p-4">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
          <div>
            <h6 class="fw-bold mb-1">
              <i class="bi bi-person-vcard-fill text-primary me-2"></i>${escapeHtml(t("settingsVerifSectionTitle"))}
            </h6>
            <div class="x-small text-body-secondary">${escapeHtml(t("verifStudentIdNum"))} ${escapeHtml(
              u.academic_id
            )} • ${escapeHtml(u.email)}</div>
          </div>
          ${statusBadge}
        </div>

        ${
          status === "rejected"
            ? `<div class="alert alert-danger py-2 px-3 small mb-3">
                 <strong>${escapeHtml(t("verifRejectionReasonLabel"))}</strong> ${escapeHtml(
                   u.rejection_reason || t("verifRejectionSample")
                 )}
               </div>`
            : ""
        }

        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            ${
              safeIdPreview
                ? `<div class="border rounded-3 p-2 text-center bg-body-tertiary">
                     <img src="${escapeHtml(safeIdPreview)}" alt="Student ID" class="img-fluid rounded-2 sh-preview-img" />
                   </div>`
                : `<div class="sh-id-card-mockup">
                     <div class="d-flex justify-content-between align-items-center mb-2">
                       <span class="x-small fw-bold opacity-75">${escapeHtml(t("verifIdCardHeader"))}</span>
                       <i class="bi bi-mortarboard-fill fs-5"></i>
                     </div>
                     <div class="fw-bold">${escapeHtml(loc(u.full_name))}</div>
                     <div class="x-small opacity-75">${escapeHtml(loc(u.faculty))}</div>
                   </div>`
            }
          </div>
          <div class="col-md-7">
            <form id="settings-verif-upload-form" class="p-3 rounded-3 border bg-body-tertiary" novalidate>
              <label for="settings-verif-file-input" class="form-label small fw-semibold mb-2">
                ${escapeHtml(t("verifUploadTitle"))}
              </label>
              <input type="file" id="settings-verif-file-input" class="form-control form-control-sm mb-3" accept="image/jpeg,image/png,image/webp,image/gif" />
              <button type="submit" class="btn btn-outline-primary btn-sm fw-semibold w-100">
                <i class="bi bi-cloud-arrow-up-fill me-1"></i>${escapeHtml(t("verifUploadBtn"))}
              </button>
            </form>
          </div>
        </div>
      </div>`;

    const privacyHtml = `
      <form id="settings-privacy-form">
        <div class="card sh-card p-4 mb-3">
          <h6 class="fw-bold mb-3">
            <i class="bi bi-bell-fill text-primary me-2"></i>${escapeHtml(t("notifPrefsTitle"))}
          </h6>
          <div class="d-flex flex-column gap-3">
            <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0 border-bottom pb-2">
              <label class="form-check-label small fw-semibold" for="pref-notify-comments">${escapeHtml(
                t("prefNotifyComments")
              )}</label>
              <input class="form-check-input ms-0" type="checkbox" id="pref-notify-comments" ${
                prefs.notifyComments !== false ? "checked" : ""
              } />
            </div>
            <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0 border-bottom pb-2">
              <label class="form-check-label small fw-semibold" for="pref-notify-reactions">${escapeHtml(
                t("prefNotifyReactions")
              )}</label>
              <input class="form-check-input ms-0" type="checkbox" id="pref-notify-reactions" ${
                prefs.notifyReactions !== false ? "checked" : ""
              } />
            </div>
            <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0 border-bottom pb-2">
              <label class="form-check-label small fw-semibold" for="pref-notify-messages">${escapeHtml(
                t("prefNotifyMessages")
              )}</label>
              <input class="form-check-input ms-0" type="checkbox" id="pref-notify-messages" ${
                prefs.notifyMessages !== false ? "checked" : ""
              } />
            </div>
            <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0">
              <label class="form-check-label small fw-semibold" for="pref-notify-official">${escapeHtml(
                t("prefNotifyOfficial")
              )}</label>
              <input class="form-check-input ms-0" type="checkbox" id="pref-notify-official" ${
                prefs.notifyOfficial !== false ? "checked" : ""
              } />
            </div>
          </div>
        </div>

        <div class="card sh-card p-4 mb-3">
          <h6 class="fw-bold mb-3">
            <i class="bi bi-shield-check text-primary me-2"></i>${escapeHtml(t("privacyPrefsTitle"))}
          </h6>
          <div class="mb-3">
            <label for="pref-profile-scope" class="form-label small fw-semibold">${escapeHtml(
              t("prefProfileScope")
            )}</label>
            <select id="pref-profile-scope" class="form-select form-select-sm" style="max-width:300px">
              <option value="campus" ${prefs.privacyProfileScope === "campus" ? "selected" : ""}>${escapeHtml(
                t("scopeCampusOption")
              )}</option>
              <option value="friends" ${prefs.privacyProfileScope === "friends" ? "selected" : ""}>${escapeHtml(
                t("scopeFriendsOption")
              )}</option>
            </select>
          </div>
          <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0 border-bottom pb-2 mb-3">
            <label class="form-check-label small fw-semibold" for="pref-show-online">${escapeHtml(
              t("prefShowOnline")
            )}</label>
            <input class="form-check-input ms-0" type="checkbox" id="pref-show-online" ${
              prefs.privacyShowOnline !== false ? "checked" : ""
            } />
          </div>
          <div class="form-check form-switch d-flex justify-content-between align-items-center ps-0 border-bottom pb-2 mb-3">
            <label class="form-check-label small fw-semibold" for="pref-allow-messages">${escapeHtml(
              t("prefAllowMessages")
            )}</label>
            <input class="form-check-input ms-0" type="checkbox" id="pref-allow-messages" ${
              prefs.privacyAllowMessages !== false ? "checked" : ""
            } />
          </div>
          <div class="form-check form-switch d-flex justify-content-between align-items-start ps-0 mb-3 gap-3">
            <div>
              <label class="form-check-label small fw-semibold d-block" for="pref-show-post-stats">${escapeHtml(
                t("prefShowPostStats")
              )}</label>
              <div class="x-small text-body-secondary">${escapeHtml(t("prefShowPostStatsHint"))}</div>
            </div>
            <input class="form-check-input ms-0 flex-shrink-0" type="checkbox" id="pref-show-post-stats" ${
              prefs.privacyShowPostStats !== false ? "checked" : ""
            } />
          </div>
          <div class="text-end">
            <button type="submit" class="btn btn-primary btn-sm px-4 fw-semibold">
              <i class="bi bi-check2-circle me-1"></i>${escapeHtml(t("savePrefsBtn"))}
            </button>
          </div>
        </div>
      </form>

      <div class="card sh-card p-4 mb-3">
        <h6 class="fw-bold mb-3">
          <i class="bi bi-person-slash text-danger me-2"></i>${escapeHtml(t("blockedUsersTitle"))}
        </h6>
        ${(() => {
          const blocked = store().data.blockedUsers || [];
          const muted = store().data.mutedUsers || [];
          if (!blocked.length && !muted.length) {
            return `<div class="small text-body-secondary">${escapeHtml(t("noBlockedMutedUsers"))}</div>`;
          }
          const rows = [
            ...blocked.map((u) => {
              const uid = typeof u === "object" ? u.user_id : u;
              const name = typeof u === "object" ? loc(u.name) : `#${uid}`;
              return `
                <div class="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <span class="badge text-bg-danger x-small">${escapeHtml(t("blockedBadge"))}</span>
                    <span class="small fw-semibold text-truncate">${escapeHtml(name)}</span>
                  </div>
                  <button type="button" class="btn btn-outline-secondary btn-xs py-1 px-2 rounded-pill" data-unblock-user="${uid}">
                    ${escapeHtml(t("unblockUserBtn"))}
                  </button>
                </div>`;
            }),
            ...muted.map((u) => {
              const uid = typeof u === "object" ? u.user_id : u;
              const name = typeof u === "object" ? loc(u.name) : `#${uid}`;
              return `
                <div class="d-flex align-items-center justify-content-between gap-2 py-2 border-bottom">
                  <div class="d-flex align-items-center gap-2 min-w-0">
                    <span class="badge text-bg-warning x-small">${escapeHtml(t("mutedUserBadge"))}</span>
                    <span class="small fw-semibold text-truncate">${escapeHtml(name)}</span>
                  </div>
                  <button type="button" class="btn btn-outline-secondary btn-xs py-1 px-2 rounded-pill" data-unmute-user="${uid}">
                    ${escapeHtml(t("unmuteUserBtn"))}
                  </button>
                </div>`;
            })
          ];
          return `<div class="d-flex flex-column">${rows.join("")}</div>`;
        })()}
      </div>

      <div class="card sh-card p-4 border-danger-subtle">
        <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <h6 class="fw-bold mb-1 text-danger"><i class="bi bi-box-arrow-right me-1"></i>${escapeHtml(
              t("sessionControlTitle")
            )}</h6>
            <div class="x-small text-body-secondary">${escapeHtml(t("sessionControlHint"))}</div>
          </div>
          <button type="button" class="btn btn-outline-danger btn-sm fw-semibold" data-settings-logout="1">
            <i class="bi bi-box-arrow-right me-1"></i>${escapeHtml(t("logoutBtn"))}
          </button>
        </div>
      </div>`;

    container.innerHTML = `
      <div class="mb-4">
        <h4 class="fw-bold mb-1">
          <i class="bi bi-gear-fill text-primary me-2"></i>${escapeHtml(t("settingsTitle"))}
        </h4>
        <p class="small text-body-secondary mb-0">${escapeHtml(t("settingsSubtitle"))}</p>
      </div>

      <div class="row g-4 align-items-start">
        <div class="col-lg-3">
          <div class="card sh-card p-2">
            <div class="list-group list-group-flush sh-nav-list">
              ${navItems
                .map(
                  (item) => `
                <button
                  type="button"
                  class="list-group-item list-group-item-action ${tab === item.id ? "active" : ""}"
                  data-settings-subtab="${item.id}"
                >
                  <i class="bi ${item.icon} me-2"></i>${escapeHtml(item.label)}
                </button>`
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="col-lg-9">
          ${tab === "appearance" ? appearanceHtml : tab === "account" ? accountHtml : privacyHtml}
        </div>
      </div>`;
  }

  function resetDrafts() {
    settingsAvatarDraft = null;
    settingsCoverDraft = null;
  }

  function getDrafts() {
    return { avatarData: settingsAvatarDraft, coverData: settingsCoverDraft };
  }

  function setAvatarDraft(url) {
    settingsAvatarDraft = url;
    const u = store().data.currentUser;
    applyAvatarElement(document.getElementById("settings-avatar-preview"), loc(u.initials), url);
  }

  function setCoverDraft(url) {
    settingsCoverDraft = url;
    applyCoverElement(document.getElementById("settings-cover-preview"), url);
  }

  return {
    renderSettingsView,
    resetDrafts,
    getDrafts,
    setAvatarDraft,
    setCoverDraft
  };
})();
