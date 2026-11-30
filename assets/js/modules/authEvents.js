/* =========================================================
   Auth & Verification Event Handlers Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.AuthEvents = (() => {
  "use strict";

  const { Config, Store, UI, Services, Modules } = window.StudentHub;
  const { ROUTES } = Config;
  const {
    t,
    sanitizeText,
    validateUploadFile,
    showToast,
    readImageFileAsDataUrl,
    setButtonLoading,
    isValidEmail,
    setFieldInvalid,
    clearFieldValidation,
    clearFormValidation
  } = UI;

  function bind(ctx) {
    const s = Store.state;
    const { router } = ctx;

    // Login Form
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
        await Services.Auth.register({
          full_name: name,
          email,
          password,
          faculty,
          idCardFile: idFile,
          previewImg
        });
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

    // Verification View Actions
    document.addEventListener("click", (e) => {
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
      }
    });

    document.addEventListener("change", (e) => {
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
      }
    });

    document.addEventListener("submit", (e) => {
      if (e.target.id !== "verif-resubmit-form") return;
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
    });

    // C5: Forgot & Reset Password Forms
    document.getElementById("forgot-request-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const emailEl = document.getElementById("forgot-email");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const email = emailEl?.value.trim() || "";
      if (!isValidEmail(email)) {
        setFieldInvalid(emailEl, t("errInvalidEmail"));
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        const res = await Services.Reset.requestPasswordReset(email);
        document.getElementById("reset-target-email").value = email;
        document.getElementById("reset-token-input").value = res?.resetToken || "";
        e.target.classList.add("d-none");
        document.getElementById("forgot-sent-card")?.classList.remove("d-none");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("open-mock-reset-btn")?.addEventListener("click", () => {
      document.getElementById("forgot-sent-card")?.classList.add("d-none");
      document.getElementById("reset-password-form")?.classList.remove("d-none");
    });

    document.getElementById("reset-password-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const passEl = document.getElementById("reset-new-password");
      const confirmEl = document.getElementById("reset-confirm-password");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const newPassword = passEl?.value || "";
      const confirmPassword = confirmEl?.value || "";

      let valid = true;
      if (!newPassword || newPassword.length < 6) {
        setFieldInvalid(passEl, t("errShortPassword"));
        valid = false;
      }
      if (newPassword !== confirmPassword) {
        setFieldInvalid(confirmEl, t("errPasswordMismatch"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        await Services.Reset.confirmPasswordReset({
          email: document.getElementById("reset-target-email")?.value || "",
          token: document.getElementById("reset-token-input")?.value || "",
          newPassword
        });
        showToast(t("toastPasswordResetSuccess"), "success");
        setTimeout(() => {
          window.location.href = ROUTES.LOGIN;
        }, 700);
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  return { bind };
})();
