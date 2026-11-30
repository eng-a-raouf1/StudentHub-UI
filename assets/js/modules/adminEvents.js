/* =========================================================
   Admin Dashboard Event Handlers Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.AdminEvents = (() => {
  "use strict";

  const { UI, Services, Modules } = window.StudentHub;
  const { t, showToast, setButtonLoading, setFieldInvalid, clearFormValidation } = UI;

  function bind(ctx) {
    const { renderAll } = ctx;

    document.addEventListener("click", async (e) => {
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
        if (
          await Modules.Admin.rejectVerification(Number(modalRejectBtn.dataset.modalRejectVerif), reasonVal)
        ) {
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

    const handleAnnouncementForm = async (e, titleId, deptId, bodyId, modalId = null) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const titleEl = document.getElementById(titleId);
      const deptEl = document.getElementById(deptId);
      const bodyEl = document.getElementById(bodyId);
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
        if (modalId) bootstrap.Modal.getInstance(document.getElementById(modalId))?.hide();
        await Modules.Admin.publishOfficialAnnouncement(title, dept, body, renderAll);
      } finally {
        setButtonLoading(submitBtn, false);
      }
    };

    document
      .getElementById("admin-inline-announcement-form")
      ?.addEventListener("submit", (e) =>
        handleAnnouncementForm(e, "inline-ann-title", "inline-ann-dept", "inline-ann-body")
      );

    document
      .getElementById("admin-announcement-form")
      ?.addEventListener("submit", (e) =>
        handleAnnouncementForm(e, "ann-title-input", "ann-dept-input", "ann-body-input", "announcementModal")
      );
  }

  return { bind };
})();
