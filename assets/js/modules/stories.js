/* =========================================================
   Campus Stories Strip & Viewer Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Stories = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function renderStoriesStrip() {
    const card = document.getElementById("stories-strip-card");
    if (!card) return;
    const u = store().data.currentUser;
    const stories = store().data.stories || [];
    const mySafeAvatar = sanitizeUrl(u.profile_picture);

    const addTopStyle = mySafeAvatar
      ? `background-image:url('${escapeHtml(mySafeAvatar)}')`
      : `background:var(--sh-crest-gradient)`;

    const addCard = `
      <div class="sh-story-card sh-story-card-add" data-bs-toggle="modal" data-bs-target="#addStoryModal" role="button">
        <div class="sh-story-add-top" style="${addTopStyle}">
          ${mySafeAvatar ? "" : escapeHtml(loc(u.initials))}
        </div>
        <div class="sh-story-add-bottom">
          <span class="sh-story-add-plus"><i class="bi bi-plus-lg"></i></span>
          <span>${escapeHtml(t("createStoryText"))}</span>
        </div>
      </div>`;

    const storyCards = stories
      .map((s, idx) => {
        const peer = store().data.friends.find((f) => f.user_id === s.user_id);
        const isMe = s.user_id === u.user_id;
        const name = isMe ? loc(u.full_name) : loc(s.author) || (peer ? loc(peer.name) : "Student");
        const initials = isMe ? loc(u.initials) : loc(s.initials) || (peer ? loc(peer.initials) : "S");
        const color = sanitizeColor(isMe ? u.avatarColor : s.avatarColor || (peer ? peer.avatarColor : "#2e4e63"));
        const avatarUrl = isMe ? mySafeAvatar : "";
        const captionTxt = loc(s.caption);
        const safeStoryMedia = sanitizeUrl(s.mediaUrl);

        const bgStyle =
          safeStoryMedia && s.mediaType !== "video"
            ? `background-image:url('${escapeHtml(safeStoryMedia)}')`
            : `background:${escapeHtml(sanitizeColor(s.bg, "linear-gradient(135deg,#233c4d,#2e4e63,#c98e1e)"))}`;

        return `
        <div class="sh-story-card" data-open-story="${idx}" role="button">
          <div class="sh-story-card-bg" style="${bgStyle}">
            <div class="sh-story-card-avatar ${s.viewed ? "viewed" : ""}" style="${
              avatarUrl
                ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center`
                : `background:${color}`
            }">
              ${avatarUrl ? "" : escapeHtml(initials)}
            </div>
            ${
              !s.mediaUrl && captionTxt
                ? `<div class="sh-story-card-snippet my-auto">${escapeHtml(captionTxt)}</div>`
                : "<span></span>"
            }
            <div class="sh-story-card-name">${escapeHtml(name)}</div>
          </div>
        </div>`;
      })
      .join("");

    card.innerHTML = `<div class="sh-stories-scroll">${addCard}${storyCards}</div>`;
  }

  function openStoryViewer(storyIdx) {
    const sState = store();
    const stories = sState.data.stories || [];
    if (!stories.length) return;
    const idx = Math.max(0, Math.min(storyIdx, stories.length - 1));
    sState.activeStoryIndex = idx;

    const s = stories[idx];
    const u = sState.data.currentUser;
    const isMe = s.user_id === u.user_id;
    const peer = sState.data.friends.find((f) => f.user_id === s.user_id);
    const name = isMe ? loc(u.full_name) : loc(s.author) || (peer ? loc(peer.name) : "Student");
    const initials = isMe ? loc(u.initials) : loc(s.initials) || (peer ? loc(peer.initials) : "S");
    const color = isMe ? u.avatarColor : s.avatarColor || (peer ? peer.avatarColor : "#2e4e63");
    const avatarUrl = isMe ? u.profile_picture : "";
    const captionTxt = loc(s.caption);
    const timeTxt = loc(s.createdAt) || loc(s.time) || "";

    const progressBars = stories
      .map((_, i) => `<div class="sh-story-progress-seg ${i <= idx ? "active" : ""}"></div>`)
      .join("");

    const safeMediaUrl = sanitizeUrl(s.mediaUrl);
    const mediaHtml = safeMediaUrl
      ? s.mediaType === "video"
        ? `<video src="${escapeHtml(safeMediaUrl)}" class="w-100 sh-story-viewer-stage bg-black" controls autoplay muted></video>`
        : `<img src="${escapeHtml(safeMediaUrl)}" class="w-100 sh-story-viewer-stage bg-black" loading="lazy" decoding="async" alt="story" />`
      : `<div class="sh-story-viewer-stage d-flex align-items-center justify-content-center p-4 text-white fs-4 fw-bold text-center" style="background:${escapeHtml(
          sanitizeColor(s.bg, "linear-gradient(135deg,#233c4d,#2e4e63,#c98e1e)")
        )}">
           ${escapeHtml(captionTxt)}
         </div>`;

    const captionHtml =
      safeMediaUrl && captionTxt
        ? `<div class="p-3 pb-2 small text-white opacity-90 text-center">${escapeHtml(captionTxt)}</div>`
        : "";

    const deleteBtn = isMe
      ? `<button type="button" class="btn btn-sm btn-danger" data-delete-story="${idx}">
           <i class="bi bi-trash-fill me-1"></i>${escapeHtml(t("deleteStoryBtn"))}
         </button>`
      : "";

    const prevNext = `
      <div class="d-flex align-items-center justify-content-between px-3 py-2">
        <button type="button" class="btn btn-sm btn-outline-light" data-story-nav="-1" ${idx === 0 ? "disabled" : ""}>
          <i class="bi bi-chevron-${sState.lang === "ar" ? "right" : "left"}"></i>
        </button>
        <div class="d-flex gap-1">
          ${["👍", "❤️", "🔥", "💡", "👏"]
            .map(
              (em) =>
                `<button type="button" class="btn btn-sm btn-outline-light rounded-circle p-0" style="width:32px;height:32px" data-story-react="${em}">${em}</button>`
            )
            .join("")}
        </div>
        <button type="button" class="btn btn-sm btn-outline-light" data-story-nav="1" ${
          idx === stories.length - 1 ? "disabled" : ""
        }>
          <i class="bi bi-chevron-${sState.lang === "ar" ? "left" : "right"}"></i>
        </button>
      </div>`;

    document.getElementById("story-viewer-body").innerHTML = `
      <div class="sh-story-progress-row">${progressBars}</div>
      <div class="p-3 pt-2 d-flex align-items-center gap-2 border-bottom border-white border-opacity-10">
        <div class="sh-avatar sh-avatar-sm text-white fw-bold" style="${
          avatarUrl
            ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center`
            : `background:${color}`
        }">
          ${avatarUrl ? "" : escapeHtml(initials)}
        </div>
        <div class="flex-grow-1">
          <div class="fw-bold small">${escapeHtml(name)}</div>
          <div class="x-small opacity-75">${escapeHtml(timeTxt)} • ${idx + 1}/${stories.length}</div>
        </div>
        ${deleteBtn}
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      ${mediaHtml}
      ${captionHtml}
      ${prevNext}`;

    s.viewed = true;
    renderStoriesStrip();
    bootstrap.Modal.getOrCreateInstance(document.getElementById("storyViewerModal")).show();
  }

  return { renderStoriesStrip, openStoryViewer };
})();
