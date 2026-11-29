/* =========================================================
   Navbar, Notifications & Direct Messages Dropdown Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Navbar = (() => {
  "use strict";

  const {
    t,
    loc,
    escapeHtml,
    sanitizeColor,
    applyAvatarElement,
    applyCoverElement,
    getTotalUnreadMessages,
    getUnreadCountForPeer,
    getLastMsgPreview
  } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function renderNavbarUser() {
    const d = store().data;
    const u = d.currentUser;
    const initials = loc(u.initials);
    const fullName = loc(u.full_name);
    const shortName = fullName.split(" ").slice(0, 2).join(" ");

    applyAvatarElement(document.getElementById("nav-user-avatar"), initials, u.profile_picture);
    const navName = document.getElementById("nav-user-name");
    if (navName) navName.textContent = shortName;
    const ddName = document.getElementById("dropdown-user-name");
    if (ddName) ddName.textContent = fullName;
    const ddMeta = document.getElementById("dropdown-user-meta");
    if (ddMeta) ddMeta.textContent = loc(u.faculty);

    applyAvatarElement(document.getElementById("sidebar-avatar"), initials, u.profile_picture);
    applyAvatarElement(document.getElementById("composer-avatar"), initials, u.profile_picture);
    applyCoverElement(document.querySelector(".sh-profile-cover"), u.cover_picture);

    const sbName = document.getElementById("sidebar-user-name");
    if (sbName) sbName.textContent = fullName;
    const sbFac = document.getElementById("sidebar-user-faculty");
    if (sbFac) sbFac.textContent = loc(u.faculty);
    const sbBio = document.getElementById("sidebar-user-bio");
    if (sbBio) sbBio.textContent = loc(u.bio);

    const myPostsCount = d.posts.filter((p) => p.user_id === u.user_id).length;
    const joinedGroupsCount = d.groups.filter((g) => g.joined).length;
    const pcEl = document.getElementById("stat-posts-count");
    if (pcEl) pcEl.textContent = myPostsCount;
    const fcEl = document.getElementById("stat-friends-count");
    if (fcEl) fcEl.textContent = d.friends.length;
    const gcEl = document.getElementById("stat-groups-count");
    if (gcEl) gcEl.textContent = joinedGroupsCount;
  }

  function renderNotifications() {
    const list = document.getElementById("notifications-list");
    const badge = document.getElementById("notif-badge");
    if (!list || !badge) return;

    const notifs = store().data.notifications;
    const unreadCount = notifs.filter((n) => n.unread).length;

    badge.textContent = unreadCount;
    badge.classList.toggle("d-none", unreadCount === 0);
    badge.classList.toggle("sh-badge-pulse", unreadCount > 0);

    if (!notifs.length) {
      list.innerHTML = `<div class="p-3 text-center text-body-secondary small">${escapeHtml(t("noNotifs"))}</div>`;
      return;
    }

    const iconMap = {
      comment: "bi-chat-left-text-fill text-primary",
      like: "bi-heart-fill text-danger",
      official: "bi-megaphone-fill text-warning"
    };

    list.innerHTML = notifs
      .map(
        (n) => `
      <div class="p-3 border-bottom sh-notif-item ${n.unread ? "unread" : ""}" data-notif-id="${n.id}">
        <div class="d-flex gap-2 align-items-start">
          <i class="bi ${iconMap[n.type] || "bi-bell-fill text-primary"} mt-1"></i>
          <div class="flex-grow-1">
            <div class="small fw-semibold">${escapeHtml(loc(n.text))}</div>
            <div class="x-small text-body-secondary mt-1">${escapeHtml(loc(n.time))}</div>
          </div>
          ${n.unread ? '<span class="badge rounded-pill bg-primary p-1"></span>' : ""}
        </div>
      </div>`
      )
      .join("");
  }

  function renderMessagesDropdown() {
    const list = document.getElementById("messages-dropdown-list");
    const badge = document.getElementById("msg-badge");
    if (!list || !badge) return;

    const u = store().data.currentUser;
    const friends = (store().data.friends || []).filter((f) => f.user_id !== u.user_id);
    const totalUnread = getTotalUnreadMessages();
    const displayCount = totalUnread > 0 ? totalUnread : friends.filter((f) => f.online).length;

    badge.textContent = displayCount;
    badge.classList.toggle("d-none", displayCount === 0);
    badge.classList.toggle("sh-badge-pulse", totalUnread > 0);

    const tabBadge = document.getElementById("chat-tab-unread-badge");
    if (tabBadge) {
      tabBadge.textContent = totalUnread;
      tabBadge.classList.toggle("d-none", totalUnread === 0);
      tabBadge.classList.toggle("sh-badge-pulse", totalUnread > 0);
    }

    const bottomBadge = document.getElementById("chat-bottom-badge");
    if (bottomBadge) {
      bottomBadge.textContent = totalUnread;
      bottomBadge.classList.toggle("d-none", totalUnread === 0);
      bottomBadge.classList.toggle("sh-badge-pulse", totalUnread > 0);
    }

    list.innerHTML = friends
      .map((f) => {
        const msgs = store().data.conversations[f.user_id] || [];
        const lastMsg = msgs[msgs.length - 1];
        const preview = lastMsg ? getLastMsgPreview(lastMsg) : loc(f.faculty);
        const unread = getUnreadCountForPeer(f.user_id);
        return `
        <button type="button" class="dropdown-item p-3 border-bottom d-flex align-items-center gap-2 text-wrap ${
          unread ? "bg-primary-subtle bg-opacity-25" : ""
        }" data-open-chat="${f.user_id}">
          <span class="position-relative">
            <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${sanitizeColor(f.avatarColor)}">
              ${escapeHtml(loc(f.initials))}
            </span>
            <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
              f.online ? "bg-success sh-online-pulse" : "bg-secondary"
            }"></span>
          </span>
          <div class="flex-grow-1 overflow-hidden">
            <div class="d-flex justify-content-between align-items-center">
              <span class="fw-semibold small text-truncate">${escapeHtml(loc(f.name))}</span>
              ${
                unread
                  ? `<span class="badge rounded-pill bg-primary" style="font-size:0.65rem">${unread}</span>`
                  : `<span class="x-small text-body-secondary">${lastMsg ? escapeHtml(loc(lastMsg.time)) : ""}</span>`
              }
            </div>
            <div class="x-small ${unread ? "fw-bold text-body" : "text-body-secondary"} text-truncate">${escapeHtml(
          preview
        )}</div>
          </div>
        </button>`;
      })
      .join("");
  }

  return { renderNavbarUser, renderNotifications, renderMessagesDropdown };
})();
