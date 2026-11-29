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
    if (avatarUrl) {
      el.innerHTML = `<img src="${escapeHtml(avatarUrl)}" alt="Avatar" loading="lazy" decoding="async" />`;
    } else {
      el.textContent = initialsText;
    }
  }

  function applyCoverElement(el, coverUrl) {
    if (!el) return;
    el.style.backgroundImage = coverUrl ? `url("${coverUrl}")` : "";
  }

  function getPostAvatarHtml(userId, initialsText) {
    const u = getStore().data.currentUser;
    if (userId === u.user_id && u.profile_picture) {
      return `<img src="${escapeHtml(u.profile_picture)}" alt="Avatar" loading="lazy" decoding="async" />`;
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

  return {
    t,
    loc,
    escapeHtml,
    showToast,
    animatePop,
    readImageFileAsDataUrl,
    applyAvatarElement,
    applyCoverElement,
    getPostAvatarHtml,
    formatFileAttachmentMeta,
    getUnreadCountForPeer,
    getTotalUnreadMessages,
    getLastMsgPreview
  };
})();
