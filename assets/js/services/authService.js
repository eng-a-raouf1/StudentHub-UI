/* =========================================================
   Auth & Verification API Service
   Endpoints:
   - POST /auth/login
   - POST /auth/register (multipart/form-data)
   - POST /auth/logout
   - POST /auth/verification/resubmit (multipart/form-data)
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Auth = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  // Secure client-side SHA-256 password hasher for mock accounts
  async function hashMockPassword(str) {
    if (typeof crypto !== "undefined" && crypto.subtle) {
      try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
      } catch (_) {}
    }
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
    }
    return "h_" + Math.abs(h);
  }

  async function login({ email, password, remember = true }) {
    if (!cfg().USE_MOCK_API) {
      const res = await http().post("/auth/login", { email, password });
      // In cookie mode, session cookie is set via HttpOnly Set-Cookie header.
      // If server returns a token string, store it; otherwise session is cookie-managed.
      if (res && res.token) {
        http().setToken(res.token, remember);
      }
      return res; // Expected: { token?: string, user: object, verification_status: string }
    }

    const cleanEmail = (email || "").trim().toLowerCase();
    const inputHash = await hashMockPassword(password);
    const account = store().data.authAccounts.find((a) => {
      if (a.email.toLowerCase() !== cleanEmail) return false;
      return a.passwordHash === inputHash || a.password === password;
    });
    if (!account) return { ok: false, reason: "invalid" };

    const managed = store().data.managedUsers.find((u) => u.user_id === account.user_id);
    if (managed && managed.status === "suspended") {
      return { ok: false, reason: "suspended" };
    }
    return { ok: true, account };
  }

  async function register({ full_name, email, password, faculty, idCardFile, previewImg }) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      fd.append("full_name", full_name);
      fd.append("email", email);
      fd.append("password", password);
      fd.append("faculty", faculty);
      if (idCardFile) fd.append("id_card_image", idCardFile);
      return http().upload("/auth/register", fd);
    }

    const s = store();
    const u = s.data.currentUser;
    const parts = full_name.split(/\s+/);
    const initials = (parts[0]?.[0] || "S") + (parts[1]?.[0] || "");
    const newUserId = Date.now();

    u.user_id = newUserId;
    u.full_name = { ar: full_name, en: full_name };
    u.email = email;
    u.faculty = { ar: faculty, en: faculty };
    u.initials = { ar: initials, en: initials.toUpperCase() };
    u.verification_status = "pending";
    u.rejection_reason = "";
    u.uploadedIdPreviewUrl = previewImg;

    const pwdHash = await hashMockPassword(password);
    s.data.authAccounts.unshift({
      user_id: newUserId,
      email,
      passwordHash: pwdHash,
      role: "student",
      full_name: u.full_name,
      initials: u.initials,
      faculty: u.faculty,
      avatarColor: u.avatarColor
    });

    s.data.verificationsQueue.unshift({
      verification_id: Date.now(),
      user_id: u.user_id,
      studentName: { ar: full_name, en: full_name },
      email,
      university: { ar: faculty, en: faculty },
      academic_id: String(Math.floor(202400000 + Math.random() * 90000)),
      submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
      status: "pending",
      rejectionReason: "",
      uploadedImageUrl: previewImg
    });
    persist();

    return { ok: true, user: u };
  }

  async function logout() {
    if (!cfg().USE_MOCK_API) {
      try {
        await http().post("/auth/logout");
      } finally {
        http().setToken(null);
      }
    }
    return { ok: true };
  }

  async function resubmitIdCard(file, previewUrl = "") {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      if (file) fd.append("id_card_image", file);
      return http().upload("/auth/verification/resubmit", fd);
    }
    const d = store().data;
    const u = d.currentUser;
    u.verification_status = "pending";
    u.rejection_reason = "";
    if (previewUrl) u.uploadedIdPreviewUrl = previewUrl;
    const existing = d.verificationsQueue.find((v) => v.user_id === u.user_id);
    if (existing) {
      existing.status = "pending";
      existing.rejectionReason = "";
      if (previewUrl) existing.uploadedImageUrl = previewUrl;
      existing.submittedAt = new Date().toISOString().slice(0, 16).replace("T", " ");
    } else {
      d.verificationsQueue.unshift({
        verification_id: Date.now(),
        user_id: u.user_id,
        studentName: u.full_name,
        email: u.email,
        university: u.faculty,
        academic_id: u.academic_id,
        submittedAt: new Date().toISOString().slice(0, 16).replace("T", " "),
        status: "pending",
        rejectionReason: "",
        uploadedImageUrl: previewUrl
      });
    }
    persist();
    return { ok: true };
  }

  async function changePassword({ currentPassword, newPassword }) {
    if (!cfg().USE_MOCK_API) {
      return http().post("/auth/change-password", { currentPassword, newPassword });
    }
    const d = store().data;
    const u = d.currentUser;
    const acc = (d.authAccounts || []).find(
      (a) => a.user_id === u.user_id || a.email.toLowerCase() === String(u.email || "").toLowerCase()
    );
    if (!acc) return { ok: false, errorKey: "errWrongCurrentPassword" };

    const curHash = await hashMockPassword(currentPassword);
    const matches = acc.passwordHash ? acc.passwordHash === curHash : acc.password === currentPassword;
    if (!matches) {
      return { ok: false, errorKey: "errWrongCurrentPassword" };
    }

    acc.passwordHash = await hashMockPassword(newPassword);
    delete acc.password;
    persist();
    return { ok: true };
  }

  return { login, register, logout, resubmitIdCard, changePassword };
})();
