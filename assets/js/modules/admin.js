/* =========================================================
   Admin Dashboard Console Module
   Sections: ID Verifications, Content Reports, Announcements, Accounts
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Admin = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, showToast } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;
  const adminService = () => window.StudentHub.Services.Admin;

  function openIdInspectModal(vid, focusReject = false) {
    const item = store().data.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return;

    const safeImgUrl = sanitizeUrl(item.uploadedImageUrl);
    const previewHtml = safeImgUrl
      ? `<div class="border rounded-3 p-2 text-center bg-body-tertiary mb-3">
           <img src="${escapeHtml(safeImgUrl)}" alt="Student ID" class="img-fluid rounded-2 sh-preview-img" />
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
      ${actionHtml}`;

    const modalEl = document.getElementById("idInspectModal");
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
    if (focusReject) {
      setTimeout(() => document.getElementById("inspect-rejection-reason")?.focus(), 200);
    }
  }

  async function approveVerification(vid) {
    await adminService().approveVerification(vid);
    renderAdminView();
    showToast(t("toastVerifApproved"), "success");
  }

  async function rejectVerification(vid, reason) {
    const cleanReason = (reason || "").trim();
    if (!cleanReason) {
      showToast(t("rejectReasonRequiredToast"), "warning");
      document.getElementById("inspect-rejection-reason")?.focus();
      return false;
    }
    await adminService().rejectVerification(vid, cleanReason);
    renderAdminView();
    showToast(t("toastVerifRejected"), "warning");
    return true;
  }

  async function publishOfficialAnnouncement(title, dept, body, onAfterPublish) {
    await adminService().publishAnnouncement({ title, dept, body });
    onAfterPublish?.();
    showToast(t("toastAnnPublished"), "success");
  }

  function renderAdminView() {
    const d = store().data;
    const pendingVerifs = d.verificationsQueue.filter((v) => v.status === "pending").length;
    const openReports = d.reportsQueue.filter((r) => r.status === "pending").length;

    const vBadge = document.getElementById("admin-verif-badge");
    const rBadge = document.getElementById("admin-reports-badge");
    const aBadge = document.getElementById("admin-ann-badge");
    if (vBadge) vBadge.textContent = pendingVerifs;
    if (rBadge) rBadge.textContent = openReports;
    if (aBadge) aBadge.textContent = d.officialAnnouncements.length;

    const kpis = [
      { label: t("kpiStudents"), val: d.managedUsers.length + 1240, icon: "bi-people-fill", cls: "text-primary" },
      { label: t("kpiPendingVerifs"), val: pendingVerifs, icon: "bi-person-vcard-fill", cls: "text-warning" },
      { label: t("kpiOpenReports"), val: openReports, icon: "bi-flag-fill", cls: "text-danger" },
      { label: t("kpiActiveGroups"), val: d.groups.length, icon: "bi-collection-fill", cls: "text-success" }
    ];

    const kpiRow = document.getElementById("admin-kpi-row");
    if (kpiRow) {
      kpiRow.innerHTML = kpis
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
    }

    const verifStatusBadge = (s) => {
      if (s === "approved") return `<span class="badge text-bg-success">${escapeHtml(t("verifStateApproved"))}</span>`;
      if (s === "rejected") return `<span class="badge text-bg-danger">${escapeHtml(t("verifStateRejected"))}</span>`;
      return `<span class="badge text-bg-warning">${escapeHtml(t("verifStatePending"))}</span>`;
    };

    const verifBody = document.getElementById("admin-verifications-tbody");
    if (verifBody) {
      verifBody.innerHTML = d.verificationsQueue.length
        ? d.verificationsQueue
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
            .join("")
        : `<tr><td colspan="5" class="text-center text-body-secondary py-4 small">
             <i class="bi bi-patch-check fs-4 d-block mb-1 opacity-50"></i>${escapeHtml(t("noPendingVerifs"))}
           </td></tr>`;
    }

    const reasonLabelMap = {
      spam: t("reasonSpam"),
      misleading: t("reasonMisleading"),
      harassment: t("reasonHarassment"),
      inappropriate: t("reasonInappropriate")
    };

    const reportsBody = document.getElementById("admin-reports-tbody");
    if (reportsBody) {
      reportsBody.innerHTML = d.reportsQueue.length
        ? d.reportsQueue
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
            .join("")
        : `<tr><td colspan="5" class="text-center text-body-secondary py-4 small">
             <i class="bi bi-shield-check fs-4 d-block mb-1 opacity-50"></i>${escapeHtml(t("noReportsQueue"))}
           </td></tr>`;
    }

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
        : `<div class="text-center text-body-secondary small py-4">${escapeHtml(t("noAnnouncementsYet"))}</div>`;
    }

    const usersBody = document.getElementById("admin-users-tbody");
    if (usersBody) {
      usersBody.innerHTML = d.managedUsers.length
        ? d.managedUsers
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
            .join("")
        : `<tr><td colspan="5" class="text-center text-body-secondary py-4 small">${escapeHtml(
            t("noManagedUsers")
          )}</td></tr>`;
    }
  }

  return {
    openIdInspectModal,
    approveVerification,
    rejectVerification,
    publishOfficialAnnouncement,
    renderAdminView
  };
})();
