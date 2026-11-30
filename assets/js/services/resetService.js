/* =========================================================
   C5: Password Reset API Service
   Endpoints:
   - POST /auth/forgot-password
   - POST /auth/reset-password
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Reset = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  async function sha256Hex(value) {
    if (typeof window.crypto !== "undefined" && window.crypto.subtle && typeof TextEncoder !== "undefined") {
      const data = new TextEncoder().encode(String(value || ""));
      const buf = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    return String(value || "");
  }

  async function requestPasswordReset(email) {
    const cleanEmail = String(email || "")
      .trim()
      .toLowerCase();
    if (!cfg().USE_MOCK_API) {
      return http().post("/auth/forgot-password", { email: cleanEmail });
    }
    return {
      ok: true,
      email: cleanEmail,
      resetToken: `mock-reset-${Date.now()}`
    };
  }

  async function confirmPasswordReset({ email, token, newPassword }) {
    if (!cfg().USE_MOCK_API) {
      return http().post("/auth/reset-password", { token, password: newPassword });
    }
    const s = store();
    const cleanEmail = String(email || "")
      .trim()
      .toLowerCase();
    const acc = (s.data.authAccounts || []).find((a) => a.email.toLowerCase() === cleanEmail);
    if (acc) {
      acc.passwordHash = await sha256Hex(newPassword);
      delete acc.password;
      persist();
    }
    return { ok: true };
  }

  return {
    requestPasswordReset,
    confirmPasswordReset
  };
})();
