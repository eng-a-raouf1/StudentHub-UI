/* =========================================================
   StudentHub UI Utilities & Shared Formatters
   ========================================================= */

window.StudentHub = window.StudentHub || {};

window.StudentHub.UI = (() => {
  "use strict";

  const getStore = () => window.StudentHub.Store.state;

  const t = (key) => {
    const lang = getStore().lang;
    const dict = window.StudentHub.I18n[lang] || window.StudentHub.I18n.ar;
    return dict[key] ?? key;
  };

  const loc = (val) => {
    if (val == null) return "";
    if (typeof val === "string") return val;
    const lang = getStore().lang;
    return val[lang] ?? val.ar ?? val.en ?? "";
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
    if (!container) return;
    const toastEl = document.createElement("div");
    toastEl.className = `toast align-items-center text-bg-${variant} border-0`;
    toastEl.setAttribute("role", "alert");
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>`;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 3200 });
    toast.show();
    toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
  }

  function animatePop(el) {
    if (!el) return;
    el.classList.remove("sh-pop-animate");
    void el.offsetWidth;
    el.classList.add("sh-pop-animate");
  }

  function readImageFileAsDataUrl(file, callback) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => callback(ev.target.result);
    reader.readAsDataURL(file);
  }

  function applyAvatarElement(el, initialsText, avatarUrl) {
    if (!el) return;
    const safeUrl = sanitizeUrl(avatarUrl);
    if (safeUrl) {
      el.innerHTML = `<img src="${escapeHtml(safeUrl)}" alt="Avatar" loading="lazy" decoding="async" />`;
    } else {
      el.textContent = initialsText;
    }
  }

  function applyCoverElement(el, coverUrl) {
    if (!el) return;
    const safeUrl = sanitizeUrl(coverUrl);
    el.style.backgroundImage = safeUrl ? `url("${safeUrl.replace(/"/g, "%22")}")` : "";
  }

  function getPostAvatarHtml(userId, initialsText) {
    const u = getStore().data.currentUser;
    const safeUrl = userId === u.user_id ? sanitizeUrl(u.profile_picture) : "";
    if (safeUrl) {
      return `<img src="${escapeHtml(safeUrl)}" alt="Avatar" loading="lazy" decoding="async" />`;
    }
    return escapeHtml(initialsText);
  }

  function formatFileAttachmentMeta(file, forcedType = null) {
    const kb = Math.max(1, Math.round(file.size / 1024));
    const size = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    let type = forcedType;
    if (!type) {
      if (file.type.startsWith("video/")) type = "video";
      else if (file.type.startsWith("image/")) type = "image";
      else type = "file";
    }
    const url = type === "image" || type === "video" ? URL.createObjectURL(file) : null;
    return { name: file.name, size, type, url, file };
  }

  function getUnreadCountForPeer(peerId) {
    const msgs = getStore().data.conversations[peerId] || [];
    return msgs.filter((m) => m.sender === "peer" && !m.is_read).length;
  }

  function getTotalUnreadMessages() {
    return getStore().data.friends.reduce((sum, f) => sum + getUnreadCountForPeer(f.user_id), 0);
  }

  function getLastMsgPreview(last) {
    if (!last) return "";
    const txt = loc(last.text);
    const prefix = last.sender === "me" ? `${t("youPrefix")} ` : "";
    if (txt) return `${prefix}${txt}`;
    if (last.sharedPost) return `${prefix}${t("sharedPostTag")}`;
    if (last.attachment) {
      if (last.attachment.type === "voice") return `${prefix}🎤 ${t("voiceNoteLabel")} (${last.attachment.size || "0:05"})`;
      if (last.attachment.type === "video") return `${prefix}🎥 ${last.attachment.name}`;
      if (last.attachment.type === "image") return `${prefix}🖼️ ${last.attachment.name}`;
      return `${prefix}📎 ${last.attachment.name}`;
    }
    return "";
  }

  function renderEmptyState({ icon = "bi-inbox", title = "", subtitle = "", actionHtml = "" }) {
    return `
      <div class="card sh-card sh-empty-state">
        <div class="sh-empty-icon">
          <i class="bi ${escapeHtml(icon)}"></i>
        </div>
        <h6 class="fw-bold mb-1">${escapeHtml(title)}</h6>
        ${subtitle ? `<p class="small text-body-secondary mb-3 mx-auto" style="max-width:420px">${escapeHtml(subtitle)}</p>` : ""}
        ${actionHtml ? `<div>${actionHtml}</div>` : ""}
      </div>`;
  }

  function renderSkeletonCards(count = 2) {
    return Array.from({ length: count })
      .map(
        () => `
      <div class="card sh-card p-3 sh-skeleton-card">
        <div class="d-flex align-items-center gap-3 mb-3">
          <div class="sh-skeleton-avatar" style="width:44px;height:44px"></div>
          <div class="flex-grow-1">
            <div class="sh-skeleton-line mb-2" style="width:38%;height:13px"></div>
            <div class="sh-skeleton-line" style="width:55%;height:10px"></div>
          </div>
        </div>
        <div class="sh-skeleton-line mb-2" style="width:94%;height:12px"></div>
        <div class="sh-skeleton-line mb-2" style="width:82%;height:12px"></div>
        <div class="sh-skeleton-line" style="width:48%;height:12px"></div>
      </div>`
      )
      .join("");
  }

  function setButtonLoading(btn, isLoading, loadingText = null) {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.origHtml) btn.dataset.origHtml = btn.innerHTML;
      btn.disabled = true;
      if (btn.dataset.iconOnly === "1" || loadingText === "") {
        btn.innerHTML = `<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>`;
      } else {
        btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1" role="status" aria-hidden="true"></span>${escapeHtml(
          loadingText || t("loadingLabel")
        )}`;
      }
    } else {
      btn.disabled = false;
      if (btn.dataset.origHtml) {
        btn.innerHTML = btn.dataset.origHtml;
        delete btn.dataset.origHtml;
      }
    }
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || "").trim());
  }

  function getFieldFeedbackHost(el) {
    const group = el?.closest(".input-group");
    return group ? group.parentElement : el?.parentElement;
  }

  function setFieldInvalid(el, message) {
    if (!el) return;
    el.classList.add("is-invalid");
    const host = getFieldFeedbackHost(el);
    if (!host) return;
    let fb = host.querySelector(":scope > .invalid-feedback[data-sh-feedback]");
    if (!fb) {
      fb = document.createElement("div");
      fb.className = "invalid-feedback d-block";
      fb.setAttribute("data-sh-feedback", "1");
      host.appendChild(fb);
    }
    fb.textContent = message;
  }

  function clearFieldValidation(el) {
    if (!el) return;
    el.classList.remove("is-invalid");
    const host = getFieldFeedbackHost(el);
    const fb = host?.querySelector(":scope > .invalid-feedback[data-sh-feedback]");
    if (fb) fb.remove();
  }

  function clearFormValidation(formEl) {
    if (!formEl) return;
    formEl.querySelectorAll(".is-invalid").forEach((el) => el.classList.remove("is-invalid"));
    formEl.querySelectorAll(".invalid-feedback[data-sh-feedback]").forEach((fb) => fb.remove());
  }

  function sanitizeText(str, maxLen = 4000) {
    return String(str ?? "")
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
      .trim()
      .slice(0, maxLen);
  }

  function sanitizeUrl(url) {
    const raw = String(url || "").trim();
    if (!raw) return "";
    if (/^(https?:|blob:)/i.test(raw)) return raw;
    if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(raw)) return raw;
    if (/^data:audio\/[a-z0-9.+-]+;base64,/i.test(raw)) return raw;
    if (/^assets\/[a-z0-9_./-]+$/i.test(raw) && !raw.includes("..")) return raw;
    return "";
  }

  function sanitizeColor(val, fallback = "#2e4e63") {
    const raw = String(val || "").trim();
    if (/^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
    if (/^linear-gradient\([a-z0-9#%,.\s-]+\)$/i.test(raw)) return raw;
    return fallback;
  }

  function validateUploadFile(file, kind = "image") {
    if (!file) return { ok: false, errorKey: "errRequiredField" };
    const name = String(file.name || "").toLowerCase();
    const type = String(file.type || "").toLowerCase();
    const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : "";

    const imageExts = [".jpg", ".jpeg", ".png", ".webp", ".gif"];
    const imageMimes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
    const docExts = [".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".zip"];
    const videoExts = [".mp4", ".webm", ".ogg", ".mov"];

    if (kind === "image") {
      if (file.size > 5 * 1024 * 1024) return { ok: false, errorKey: "errFileTooLarge" };
      if (!imageMimes.includes(type) && !imageExts.includes(ext)) {
        return { ok: false, errorKey: "errSelectImageFile" };
      }
      return { ok: true };
    }

    if (kind === "pdf") {
      if (file.size > 15 * 1024 * 1024) return { ok: false, errorKey: "errFileTooLarge" };
      if (type !== "application/pdf" && ext !== ".pdf") {
        return { ok: false, errorKey: "errPdfFileInvalid" };
      }
      return { ok: true };
    }

    // media / attachment
    const maxBytes = 15 * 1024 * 1024;
    if (file.size > maxBytes) return { ok: false, errorKey: "errFileTooLarge" };
    const validMedia =
      imageMimes.includes(type) ||
      imageExts.includes(ext) ||
      type.startsWith("video/") ||
      videoExts.includes(ext) ||
      type === "application/pdf" ||
      docExts.includes(ext);
    if (!validMedia) return { ok: false, errorKey: "errUnsupportedFile" };
    return { ok: true };
  }

  function insertTextAtCursor(inputEl, text) {
    if (!inputEl) return;
    const val = inputEl.value || "";
    const start = typeof inputEl.selectionStart === "number" ? inputEl.selectionStart : val.length;
    const end = typeof inputEl.selectionEnd === "number" ? inputEl.selectionEnd : val.length;
    inputEl.value = val.slice(0, start) + text + val.slice(end);
    const nextPos = start + text.length;
    inputEl.focus();
    if (typeof inputEl.setSelectionRange === "number" || inputEl.setSelectionRange) {
      try {
        inputEl.setSelectionRange(nextPos, nextPos);
      } catch (_) {}
    }
    inputEl.dispatchEvent(new Event("input", { bubbles: true }));
  }

  return {
    t,
    loc,
    escapeHtml,
    sanitizeText,
    sanitizeUrl,
    sanitizeColor,
    validateUploadFile,
    insertTextAtCursor,
    showToast,
    animatePop,
    readImageFileAsDataUrl,
    applyAvatarElement,
    applyCoverElement,
    getPostAvatarHtml,
    formatFileAttachmentMeta,
    getUnreadCountForPeer,
    getTotalUnreadMessages,
    getLastMsgPreview,
    renderEmptyState,
    renderSkeletonCards,
    setButtonLoading,
    isValidEmail,
    setFieldInvalid,
    clearFieldValidation,
    clearFormValidation
  };
})();
