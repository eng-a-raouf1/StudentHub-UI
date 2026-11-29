/* =========================================================
   Campus Stories Strip & Viewer Module
   - Grouped Multi-Story Per User (Sequential User Stories + Auto Next User)
   - Owner Story Always First (Right in RTL Arabic, Left in LTR English)
   - Sequential One-by-One Comments Playback + Timer Pause on Typing
   - Story Settings / View All Comments Drawer (Pauses Story While Open)
   - Full-Screen Mobile (100vw / 100dvh), Desktop-Only Arrows
   - Owner-Only Views & Reactions Insights (Zero Counts for Viewers)
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Stories = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  const STORY_DURATION_MS = 5500;
  let timerInterval = null;
  let elapsedMs = 0;
  let totalDurationMs = STORY_DURATION_MS;
  let isManualPaused = false;
  let isHoldPaused = false;
  let isInputPaused = false;
  let isDrawerPaused = false;
  let isViewersPaused = false;
  let isAllCommentsOpen = false;
  let isViewersOpen = false;
  let isReplyOpen = false;
  let holdStartedAt = 0;
  let lastRenderedCommentIdx = -1;
  let forcedCommentIdx = null;

  function buildOrderedStoryGroups() {
    const sState = store();
    const u = sState.data.currentUser;
    const rawStories = sState.data.stories || [];
    const groupsMap = new Map();

    rawStories.forEach((story, rawIdx) => {
      const uid = story.user_id;
      if (!groupsMap.has(uid)) {
        groupsMap.set(uid, { userId: uid, items: [] });
      }
      groupsMap.get(uid).items.push({ story, rawIdx });
    });

    const allGroups = Array.from(groupsMap.values());
    const ownerGroup = groupsMap.get(u.user_id) || null;
    const otherGroups = allGroups.filter((g) => g.userId !== u.user_id);

    // Owner group ALWAYS appears first (Right-most in dir="rtl", Left-most in dir="ltr")
    return ownerGroup ? [ownerGroup, ...otherGroups] : otherGroups;
  }

  function buildPlaybackQueue() {
    const groups = buildOrderedStoryGroups();
    const queue = [];
    groups.forEach((group, groupIdx) => {
      group.items.forEach((item, itemIdxInGroup) => {
        queue.push({
          rawIdx: item.rawIdx,
          story: item.story,
          userId: group.userId,
          groupIdx,
          itemIdxInGroup,
          groupItems: group.items
        });
      });
    });
    return queue;
  }

  function findQueueIndexByRawIdx(queue, rawIdx) {
    const idx = queue.findIndex((entry) => entry.rawIdx === rawIdx);
    return idx >= 0 ? idx : 0;
  }

  function computeActiveCommentIdx(commentsLen) {
    if (!commentsLen) return -1;
    if (forcedCommentIdx !== null && forcedCommentIdx < commentsLen) {
      return forcedCommentIdx;
    }
    if (commentsLen === 1) return 0;
    const ratio = Math.max(0, Math.min(0.9999, elapsedMs / Math.max(1, totalDurationMs)));
    return Math.min(commentsLen - 1, Math.floor(ratio * commentsLen));
  }

  function renderSingleSequentialCommentHtml(comments, idx) {
    if (!comments || !comments.length || idx < 0 || idx >= comments.length) return "";
    const c = comments[idx];
    const indexPill =
      comments.length > 1
        ? `<span class="badge bg-white bg-opacity-25 text-white ms-2" style="font-size:0.65rem" dir="ltr">${idx + 1}/${
            comments.length
          }</span>`
        : "";
    return `
      <div class="sh-story-ig-comment-pill sh-comment-step-in">
        <span class="fw-bold">${escapeHtml(loc(c.author))}</span>
        <span class="mx-1 opacity-75">•</span>
        <span>${escapeHtml(loc(c.text))}</span>
        ${indexPill}
      </div>`;
  }

  function stopStoryTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function isAnyPaused() {
    return isManualPaused || isHoldPaused || isInputPaused || isDrawerPaused || isViewersPaused;
  }

  function updatePauseButtonUI() {
    const btn = document.getElementById("story-pause-toggle-btn");
    if (!btn) return;
    const paused = isAnyPaused();
    const icon = btn.querySelector("i");
    if (icon) icon.className = `bi ${paused ? "bi-play-fill" : "bi-pause-fill"}`;
    btn.title = paused ? t("storyPlayTitle") : t("storyPauseTitle");
  }

  function syncVideoPlayback() {
    const vid = document.getElementById("story-active-video");
    if (!vid) return;
    if (isAnyPaused()) vid.pause();
    else vid.play().catch(() => {});
  }

  function setInputPaused(paused) {
    isInputPaused = paused;
    updatePauseButtonUI();
    syncVideoPlayback();
  }

  function toggleManualPause() {
    isManualPaused = !isManualPaused;
    updatePauseButtonUI();
    syncVideoPlayback();
  }

  function togglePanelDrawer(panelType, forceState = null) {
    if (panelType === "viewers") {
      isViewersOpen = typeof forceState === "boolean" ? forceState : !isViewersOpen;
      isViewersPaused = isViewersOpen;
      if (isViewersOpen) {
        isAllCommentsOpen = false;
        isDrawerPaused = false;
      }
    } else {
      isAllCommentsOpen = typeof forceState === "boolean" ? forceState : !isAllCommentsOpen;
      isDrawerPaused = isAllCommentsOpen;
      if (isAllCommentsOpen) {
        isViewersOpen = false;
        isViewersPaused = false;
      }
    }
    updatePauseButtonUI();
    syncVideoPlayback();

    const commentsDrawer = document.getElementById("story-all-comments-panel");
    const settingsBtn = document.getElementById("story-settings-btn");
    if (commentsDrawer) commentsDrawer.classList.toggle("d-none", !isAllCommentsOpen);
    if (settingsBtn) {
      settingsBtn.classList.toggle("active", isAllCommentsOpen);
      settingsBtn.classList.toggle("btn-primary", isAllCommentsOpen);
      settingsBtn.classList.toggle("btn-outline-secondary", !isAllCommentsOpen);
    }

    const viewersDrawer = document.getElementById("story-viewers-panel");
    const viewsBtn = document.getElementById("story-views-btn");
    if (viewersDrawer) viewersDrawer.classList.toggle("d-none", !isViewersOpen);
    if (viewsBtn) {
      viewsBtn.classList.toggle("active", isViewersOpen);
      viewsBtn.classList.toggle("btn-primary", isViewersOpen);
      viewsBtn.classList.toggle("btn-outline-primary", !isViewersOpen);
    }
  }

  function toggleAllCommentsDrawer(forceState = null) {
    togglePanelDrawer("comments", forceState);
  }

  function toggleViewersDrawer(forceState = null) {
    togglePanelDrawer("viewers", forceState);
  }

  function toggleReplyBar() {
    isReplyOpen = !isReplyOpen;
    const chatForm = document.getElementById("story-chat-reply-form");
    const commentForm = document.getElementById("story-comment-form");
    if (chatForm && commentForm) {
      chatForm.classList.toggle("d-none", !isReplyOpen);
      commentForm.classList.toggle("d-none", isReplyOpen);
      if (isReplyOpen) {
        setInputPaused(true);
        document.getElementById("story-chat-reply-input")?.focus();
      } else {
        setInputPaused(false);
        document.getElementById("story-comment-input")?.focus();
      }
    }
  }

  function stepStory(delta) {
    const queue = buildPlaybackQueue();
    if (!queue.length) return;
    const sState = store();
    const curQueueIdx = findQueueIndexByRawIdx(queue, sState.activeStoryIndex);
    const nextQueueIdx = curQueueIdx + Number(delta || 0);
    if (nextQueueIdx >= 0 && nextQueueIdx < queue.length) {
      openStoryViewer(queue[nextQueueIdx].rawIdx);
    } else if (nextQueueIdx >= queue.length) {
      bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
    }
  }

  function startStoryTimer(rawIdx, isVideo) {
    stopStoryTimer();
    elapsedMs = 0;
    totalDurationMs = isVideo ? 14000 : STORY_DURATION_MS;
    const queue = buildPlaybackQueue();
    const curPos = findQueueIndexByRawIdx(queue, rawIdx);
    const activeEntry = queue[curPos];
    if (!activeEntry) return;

    const fillEl = document.getElementById(`story-prog-fill-${activeEntry.itemIdxInGroup}`);
    const comments = activeEntry.story.comments || [];

    const advanceNext = () => {
      stopStoryTimer();
      stepStory(1);
    };

    const videoEl = document.getElementById("story-active-video");
    if (isVideo && videoEl) {
      videoEl.addEventListener("loadedmetadata", () => {
        if (videoEl.duration && isFinite(videoEl.duration)) {
          totalDurationMs = Math.max(3000, Math.round(videoEl.duration * 1000));
        }
      });
      videoEl.addEventListener("ended", advanceNext);
    }

    timerInterval = setInterval(() => {
      if (isAnyPaused()) return;
      if (isVideo && videoEl && !videoEl.paused && videoEl.duration && isFinite(videoEl.duration)) {
        elapsedMs = videoEl.currentTime * 1000;
        totalDurationMs = Math.max(3000, videoEl.duration * 1000);
      } else {
        elapsedMs += 60;
      }
      const pct = Math.min(100, (elapsedMs / totalDurationMs) * 100);
      if (fillEl) fillEl.style.width = `${pct}%`;

      // Advance sequential comment one-by-one during story playback
      if (comments.length > 1) {
        if (forcedCommentIdx !== null && elapsedMs > 1800) forcedCommentIdx = null;
        const nextCmtIdx = computeActiveCommentIdx(comments.length);
        if (nextCmtIdx !== lastRenderedCommentIdx) {
          lastRenderedCommentIdx = nextCmtIdx;
          const slot = document.getElementById("story-active-comment-slot");
          if (slot) slot.innerHTML = renderSingleSequentialCommentHtml(comments, nextCmtIdx);
        }
      }

      if (elapsedMs >= totalDurationMs) {
        advanceNext();
      }
    }, 60);
  }

  function getUserAvatarUrl(userId, currentUser, state) {
    if (userId === currentUser.user_id) return sanitizeUrl(currentUser.profile_picture);
    const peer = (state.data.studentDirectory || []).find((p) => p.user_id === userId)
      || (state.data.friends || []).find((f) => f.user_id === userId);
    return sanitizeUrl(peer?.profile_picture);
  }

  function renderStoriesStrip() {
    const card = document.getElementById("stories-strip-card");
    if (!card) return;
    const sState = store();
    const u = sState.data.currentUser;
    const mySafeAvatar = sanitizeUrl(u.profile_picture);

    const addAvatarStyle = mySafeAvatar
      ? `background-image:url('${escapeHtml(mySafeAvatar)}');background-size:cover;background-position:center`
      : `background:${sanitizeColor(u.avatarColor, "#2e4e63")}`;

    const addCard = `
      <div class="sh-story-circle-item sh-story-circle-add" data-bs-toggle="modal" data-bs-target="#addStoryModal" role="button" tabindex="0" title="${escapeHtml(t("createStoryText"))}">
        <div class="sh-story-ring sh-story-ring-add">
          <div class="sh-story-circle-avatar" style="${addAvatarStyle}">
            ${mySafeAvatar ? "" : escapeHtml(loc(u.initials))}
          </div>
          <span class="sh-story-circle-plus" aria-hidden="true"><i class="bi bi-plus-lg"></i></span>
        </div>
        <div class="sh-story-circle-name">${escapeHtml(t("createStoryText"))}</div>
      </div>`;

    const orderedGroups = buildOrderedStoryGroups();
    const storyCards = orderedGroups
      .map((group) => {
        // Start from first unviewed story inside user's group, or index 0 if all viewed
        const firstUnviewed = group.items.find((it) => !it.story.viewed) || group.items[0];
        const s = firstUnviewed.story;
        const openIdx = firstUnviewed.rawIdx;
        const allViewed = group.items.every((it) => Boolean(it.story.viewed));

        const peer = (sState.data.friends || []).find((f) => f.user_id === group.userId);
        const dirEntry = (sState.data.studentDirectory || []).find((d) => d.user_id === group.userId);
        const isMe = group.userId === u.user_id;
        const name = isMe
          ? loc(u.full_name)
          : loc(s.author) || (peer ? loc(peer.name) : dirEntry ? loc(dirEntry.full_name) : "Student");
        const initials = isMe
          ? loc(u.initials)
          : loc(s.initials) || (peer ? loc(peer.initials) : dirEntry ? loc(dirEntry.initials) : "S");
        const color = sanitizeColor(
          isMe ? u.avatarColor : s.avatarColor || (peer ? peer.avatarColor : dirEntry ? dirEntry.avatarColor : "#2e4e63")
        );
        const avatarUrl = getUserAvatarUrl(group.userId, u, sState);
        const displayName = isMe ? t("yourStoryShortLabel") : name.split(" ").slice(0, 2).join(" ");

        const circleAvatarStyle = avatarUrl
          ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center`
          : `background:${color}`;

        const badgeCornerHtml =
          group.items.length > 1
            ? `<span class="sh-story-circle-count badge rounded-pill" title="${group.items.length} ${escapeHtml(
                t("storyCountBadgeLabel")
              )}">${group.items.length}</span>`
            : s.mediaType === "video"
            ? `<span class="sh-story-circle-count badge rounded-pill"><i class="bi bi-play-fill"></i></span>`
            : s.repostedFrom
            ? `<span class="sh-story-circle-count badge rounded-pill"><i class="bi bi-repeat"></i></span>`
            : "";

        return `
        <div class="sh-story-circle-item ${isMe ? "sh-story-card-owner" : ""}" data-open-story="${openIdx}" data-story-owner-card="${
          isMe ? "1" : "0"
        }" role="button" tabindex="0" title="${escapeHtml(name)}">
          <div class="sh-story-ring ${allViewed ? "viewed" : "unviewed"}">
            <div class="sh-story-circle-avatar" style="${circleAvatarStyle}">
              ${avatarUrl ? "" : escapeHtml(initials)}
            </div>
            ${badgeCornerHtml}
          </div>
          <div class="sh-story-circle-name">${escapeHtml(displayName)}</div>
        </div>`;
      })
      .join("");

    // .sh-stories-scroll respects natural dir="rtl" / dir="ltr" so owner circle is first at Right (AR) or Left (EN)
    card.innerHTML = `<div class="sh-stories-scroll">${addCard}${storyCards}</div>`;
  }

  function renderStoryBodyOnly(rawIdx) {
    const sState = store();
    const queue = buildPlaybackQueue();
    if (!queue.length) return;
    const curPos = findQueueIndexByRawIdx(queue, rawIdx);
    const activeEntry = queue[curPos];
    const s = activeEntry.story;
    const groupItems = activeEntry.groupItems;
    const itemIdx = activeEntry.itemIdxInGroup;

    const u = sState.data.currentUser;
    const isMe = s.user_id === u.user_id;
    const isDark = sState.theme === "dark";
    const peer = sState.data.friends.find((f) => f.user_id === s.user_id);
    const name = isMe ? loc(u.full_name) : loc(s.author) || (peer ? loc(peer.name) : "Student");
    const initials = isMe ? loc(u.initials) : loc(s.initials) || (peer ? loc(peer.initials) : "S");
    const color = sanitizeColor(isMe ? u.avatarColor : s.avatarColor || (peer ? peer.avatarColor : "#2e4e63"));
    const avatarUrl = isMe ? sanitizeUrl(u.profile_picture) : "";
    const captionTxt = loc(s.videoCaption) || loc(s.caption) || "";
    const timeTxt = loc(s.createdAt) || loc(s.time) || "";
    const isRtl = sState.lang === "ar";
    const safeMediaUrl = sanitizeUrl(s.mediaUrl);

    // Progress bars for THIS user's sequential stories
    const progressBars = groupItems
      .map((_, i) => {
        const cls = i < itemIdx ? "done" : i === itemIdx ? "active" : "";
        const fillW =
          i < itemIdx ? "100%" : i === itemIdx ? `${Math.min(100, (elapsedMs / totalDurationMs) * 100)}%` : "0%";
        return `
        <div class="sh-story-progress-seg ${cls}">
          <div class="sh-story-progress-fill" id="story-prog-fill-${i}" style="width:${fillW}"></div>
        </div>`;
      })
      .join("");

    const mediaHtml = safeMediaUrl
      ? s.mediaType === "video"
        ? `<video id="story-active-video" src="${escapeHtml(safeMediaUrl)}" class="w-100 sh-story-viewer-stage bg-black" controls autoplay muted playsinline></video>`
        : `<img src="${escapeHtml(safeMediaUrl)}" class="w-100 sh-story-viewer-stage bg-black" loading="lazy" decoding="async" alt="story" />`
      : `<div class="sh-story-viewer-stage d-flex align-items-center justify-content-center p-4 px-5 text-white fs-5 fw-bold text-center" style="background:${escapeHtml(
          sanitizeColor(s.bg, "linear-gradient(135deg,#233c4d,#2e4e63,#c98e1e)")
        )}">
           ${escapeHtml(captionTxt)}
         </div>`;

    const videoCaptionBar =
      safeMediaUrl && captionTxt
        ? `<div class="sh-story-video-caption-bar">${escapeHtml(captionTxt)}</div>`
        : "";

    const navArrowsHtml = `
      <button
        type="button"
        class="sh-story-nav-arrow prev"
        data-story-nav="-1"
        ${curPos === 0 ? "disabled" : ""}
        title="${escapeHtml(t("storyPreviousTitle"))}"
      >
        <i class="bi bi-chevron-${isRtl ? "right" : "left"} fs-5"></i>
      </button>
      <button
        type="button"
        class="sh-story-nav-arrow next"
        data-story-nav="1"
        ${curPos === queue.length - 1 ? "disabled" : ""}
        title="${escapeHtml(t("storyNextTitle"))}"
      >
        <i class="bi bi-chevron-${isRtl ? "left" : "right"} fs-5"></i>
      </button>`;

    const tapVideoCls = s.mediaType === "video" ? "sh-story-tap-video" : "";
    const tapZonesHtml = `<div class="sh-story-tap-zone sh-story-tap-prev ${tapVideoCls}" data-story-tap="-1"></div>
                          <div class="sh-story-tap-zone sh-story-tap-next ${tapVideoCls}" data-story-tap="1"></div>`;

    // Sequential ONE-BY-ONE comment display during story playback
    const comments = s.comments || [];
    lastRenderedCommentIdx = computeActiveCommentIdx(comments.length);
    const activeCommentSlotHtml = comments.length
      ? `<div class="sh-story-ig-comments-overlay" id="story-active-comment-slot">
           ${renderSingleSequentialCommentHtml(comments, lastRenderedCommentIdx)}
         </div>`
      : `<div class="sh-story-ig-comments-overlay d-none" id="story-active-comment-slot"></div>`;

    // Settings Drawer: View All Comments at once (pauses story while open)
    const allCommentsListHtml = comments.length
      ? comments
          .map(
            (c) => `
          <div class="p-2 px-3 rounded-3 border bg-body-tertiary mb-2">
            <div class="d-flex justify-content-between align-items-center mb-1">
              <span class="fw-bold small">${escapeHtml(loc(c.author))}</span>
              <span class="x-small text-body-secondary">${escapeHtml(loc(c.time) || "")}</span>
            </div>
            <div class="small">${escapeHtml(loc(c.text))}</div>
          </div>`
          )
          .join("")
      : `<div class="text-center text-body-secondary py-4 small">
           <i class="bi bi-chat-square-text fs-3 d-block mb-2 opacity-50"></i>
           <div>${escapeHtml(t("storyNoCommentsYet"))}</div>
         </div>`;

    const allCommentsPanelHtml = `
      <div id="story-all-comments-panel" class="sh-story-all-comments-panel ${isAllCommentsOpen ? "" : "d-none"}">
        <div class="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom">
          <h6 class="mb-0 fw-bold small">
            <i class="bi bi-chat-left-quote-fill text-primary me-1"></i>
            ${escapeHtml(t("storyAllCommentsTitle"))} (${comments.length})
          </h6>
          <button type="button" class="btn btn-sm btn-outline-primary py-0 px-2 rounded-pill x-small fw-semibold" data-toggle-story-all-comments="1">
            <i class="bi bi-play-fill me-1"></i>${escapeHtml(t("storyResumeBackBtn"))}
          </button>
        </div>
        <div class="flex-grow-1 overflow-auto pe-1">${allCommentsListHtml}</div>
      </div>`;

    const repostedTagHtml = s.repostedFrom
      ? `<div class="x-small text-primary fw-semibold mt-1">
           <i class="bi bi-repeat me-1"></i>${escapeHtml(t("storyRepostedFrom"))} ${escapeHtml(
          loc(s.repostedFrom.author)
        )}
         </div>`
      : "";

    const deleteBtn = isMe
      ? `<button type="button" class="btn btn-sm btn-outline-danger py-1 px-2" data-delete-story="${rawIdx}" title="${escapeHtml(
          t("deleteStoryBtn")
        )}">
           <i class="bi bi-trash-fill"></i>
         </button>`
      : "";

    const settingsBtn = `
      <button type="button" id="story-settings-btn" class="btn btn-sm ${
        isAllCommentsOpen ? "btn-primary active" : "btn-outline-secondary"
      } py-1 px-2" data-toggle-story-all-comments="1" title="${escapeHtml(t("storySettingsBtnTitle"))}">
        <i class="bi bi-gear-fill"></i>
      </button>`;

    const pauseBtn = `
      <button type="button" id="story-pause-toggle-btn" class="btn btn-sm btn-outline-secondary py-1 px-2" data-toggle-story-pause="1" title="${escapeHtml(
        isAnyPaused() ? t("storyPlayTitle") : t("storyPauseTitle")
      )}">
        <i class="bi ${isAnyPaused() ? "bi-play-fill" : "bi-pause-fill"}"></i>
      </button>`;

    const reactionsMap = s.reactions || {};
    const viewersList = Array.isArray(s.viewers) ? s.viewers : [];
    const totalViewsDisplay = isMe ? Math.max(Number(s.viewsCount || 0), viewersList.length) : 0;

    // Owner-Only Views & Reactions Insights + Viewers List Drawer. Non-owners see ZERO counts!
    const totalReactionCount = Object.values(reactionsMap).reduce((sum, n) => sum + Number(n || 0), 0);
    const reactionBreakdownHtml = Object.entries(reactionsMap)
      .filter(([, count]) => count > 0)
      .map(([em, count]) => `<span class="badge rounded-pill text-bg-secondary bg-opacity-25 text-body fw-semibold">${em} ${count}</span>`)
      .join(" ");

    const ownerInsightsHtml = isMe
      ? `<div class="sh-story-owner-insights mb-2" title="${escapeHtml(t("storyOwnerInsightsTitle"))}">
           <div class="d-flex align-items-center gap-2 fw-semibold">
             <button type="button" id="story-views-btn" class="btn btn-sm ${
               isViewersOpen ? "btn-primary active" : "btn-outline-primary"
             } rounded-pill py-0 px-2 fw-semibold d-inline-flex align-items-center gap-1" data-toggle-story-viewers="1" title="${escapeHtml(
          t("storyViewersBtnTitle")
        )}">
               <i class="bi bi-eye-fill"></i>
               <span>${totalViewsDisplay} ${escapeHtml(t("storyViewsLabel"))}</span>
               <i class="bi bi-chevron-${isViewersOpen ? "down" : "up"} x-small"></i>
             </button>
             <span class="opacity-50">•</span>
             <span><i class="bi bi-hand-thumbs-up-fill text-primary me-1"></i>${totalReactionCount} ${escapeHtml(
          t("storyReactionsLabel")
        )}</span>
           </div>
           <div class="d-flex flex-wrap gap-1">${reactionBreakdownHtml}</div>
         </div>`
      : "";

    const viewersListHtml =
      isMe && viewersList.length
        ? viewersList
            .map((v) => {
              const vAvatarUrl = getUserAvatarUrl(v.user_id, u, sState);
              const vColor = sanitizeColor(v.avatarColor, "#2e4e63");
              return `
              <div class="p-2 px-3 rounded-3 border bg-body-tertiary mb-2 d-flex align-items-center justify-content-between gap-2 sh-clickable-author" data-view-peer-profile="${
                v.user_id
              }">
                <div class="d-flex align-items-center gap-2 min-w-0">
                  <span class="sh-avatar sh-avatar-sm text-white fw-bold flex-shrink-0" style="${
                    vAvatarUrl
                      ? `background-image:url('${escapeHtml(vAvatarUrl)}');background-size:cover;background-position:center`
                      : `background:${vColor}`
                  }">
                    ${vAvatarUrl ? "" : escapeHtml(loc(v.initials))}
                  </span>
                  <div class="min-w-0">
                    <div class="fw-bold small text-truncate">${escapeHtml(loc(v.name))}</div>
                    <div class="x-small text-body-secondary text-truncate">
                      ${escapeHtml(loc(v.faculty) || "")}${v.viewedAt ? ` • ${escapeHtml(loc(v.viewedAt))}` : ""}
                    </div>
                  </div>
                </div>
                ${
                  v.reaction
                    ? `<span class="badge rounded-pill text-bg-light border fs-6 flex-shrink-0">${escapeHtml(v.reaction)}</span>`
                    : ""
                }
              </div>`;
            })
            .join("")
        : `<div class="text-center text-body-secondary py-4 small">
             <i class="bi bi-eye-slash fs-3 d-block mb-2 opacity-50"></i>
             <div>${escapeHtml(t("storyNoViewersYet"))}</div>
           </div>`;

    const viewersPanelHtml = isMe
      ? `<div id="story-viewers-panel" class="sh-story-all-comments-panel ${isViewersOpen ? "" : "d-none"}">
           <div class="d-flex align-items-center justify-content-between pb-2 mb-3 border-bottom">
             <h6 class="mb-0 fw-bold small">
               <i class="bi bi-eye-fill text-primary me-1"></i>
               ${escapeHtml(t("storyViewersTitle"))} (${viewersList.length})
             </h6>
             <button type="button" class="btn btn-sm btn-outline-primary py-0 px-2 rounded-pill x-small fw-semibold" data-toggle-story-viewers="1">
               <i class="bi bi-play-fill me-1"></i>${escapeHtml(t("storyResumeBackBtn"))}
             </button>
           </div>
           <div class="flex-grow-1 overflow-auto pe-1">${viewersListHtml}</div>
         </div>`
      : "";

    const quickReactionsHtml = !isMe
      ? `<div class="d-flex align-items-center gap-1 flex-wrap">
           ${["👍", "❤️", "🔥", "💡", "👏"]
             .map((em) => {
               const active = s.myReaction === em;
               return `
                 <button
                   type="button"
                   class="btn btn-sm ${active ? "btn-primary" : "btn-outline-secondary"} rounded-pill px-2 py-0"
                   data-story-react="${em}"
                 >
                   <span>${em}</span>
                 </button>`;
             })
             .join("")}
         </div>`
      : "";

    // Repost button ONLY rendered if owner allowed it (allowRepost !== false)
    const repostControlHtml =
      !isMe && s.allowRepost !== false
        ? `<button type="button" class="btn btn-sm btn-outline-primary py-0 px-2 fw-semibold rounded-pill" data-repost-story="${rawIdx}">
             <i class="bi bi-repeat me-1"></i>${escapeHtml(t("storyRepostBtn"))}
           </button>`
        : "";

    const replyChatBtnHtml = !isMe
      ? `<button type="button" class="btn btn-sm ${
          isReplyOpen ? "btn-primary" : "btn-outline-primary"
        } py-0 px-2 fw-semibold rounded-pill" data-toggle-story-chat-reply="1">
           <i class="bi bi-chat-dots-fill me-1"></i>${escapeHtml(t("storyReplyChatBtn"))}
         </button>`
      : "";

    const topFooterActionsRow = !isMe
      ? `<div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
           ${quickReactionsHtml}
           <div class="d-flex align-items-center gap-1">
             ${repostControlHtml}
             ${replyChatBtnHtml}
           </div>
         </div>`
      : ownerInsightsHtml;

    const hasVideoCapClass = videoCaptionBar ? "has-video-caption" : "";

    document.getElementById("story-viewer-body").innerHTML = `
      <div class="sh-story-viewer-header border-bottom">
        <div class="sh-story-progress-row">${progressBars}</div>
        <div class="px-3 py-2 d-flex align-items-center gap-2">
          <div class="sh-avatar sh-avatar-sm text-white fw-bold sh-clickable-author flex-shrink-0" data-view-peer-profile="${
            s.user_id
          }" style="${
            avatarUrl
              ? `background-image:url('${escapeHtml(avatarUrl)}');background-size:cover;background-position:center`
              : `background:${color}`
          }">
            ${avatarUrl ? "" : escapeHtml(initials)}
          </div>
          <div class="flex-grow-1 min-w-0">
            <div class="fw-bold small text-truncate sh-clickable-author" data-view-peer-profile="${s.user_id}">${escapeHtml(name)}</div>
            <div class="x-small text-body-secondary">${escapeHtml(timeTxt)} • ${itemIdx + 1}/${groupItems.length}</div>
            ${repostedTagHtml}
          </div>
          <div class="d-flex align-items-center gap-1 flex-shrink-0">
            ${pauseBtn}
            ${settingsBtn}
            ${deleteBtn}
            <button type="button" class="btn-close ${isDark ? "btn-close-white" : ""}" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
        </div>
      </div>

      <div class="sh-story-stage-wrap ${hasVideoCapClass}" id="story-stage-hold-zone">
        ${tapZonesHtml}
        ${navArrowsHtml}
        ${mediaHtml}
        ${activeCommentSlotHtml}
        ${videoCaptionBar}
        ${allCommentsPanelHtml}
        ${viewersPanelHtml}
      </div>

      <div class="sh-story-viewer-footer p-2 px-3 border-top">
        ${topFooterActionsRow}

        <form id="story-chat-reply-form" class="${isReplyOpen ? "" : "d-none"}" data-story-reply-idx="${rawIdx}">
          <div id="story-chat-reply-wrap" class="input-group input-group-sm">
            <input
              type="text"
              id="story-chat-reply-input"
              class="form-control rounded-start-pill px-3"
              placeholder="${escapeHtml(t("storyReplyChatPlaceholder"))}"
              required
            />
            <button type="submit" class="btn btn-primary rounded-end-pill px-3 fw-semibold" title="${escapeHtml(
              t("storyReplyChatBtn")
            )}">
              <i class="bi bi-send-fill"></i>
            </button>
          </div>
        </form>

        <form id="story-comment-form" class="d-flex gap-2 ${isReplyOpen ? "d-none" : ""}" data-story-comment-idx="${rawIdx}">
          <input
            type="text"
            id="story-comment-input"
            class="form-control form-control-sm rounded-pill px-3"
            placeholder="${escapeHtml(t("storyAddCommentPlaceholder"))}"
            required
          />
          <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold flex-shrink-0" title="${escapeHtml(
            t("sendCommentBtn")
          )}">
            <i class="bi bi-send-fill"></i>
          </button>
        </form>
      </div>`;

    const stage = document.getElementById("story-stage-hold-zone");
    if (stage) {
      const startHold = (ev) => {
        if (
          ev.target.closest(
            "button, video, input, form, .sh-story-ig-comments-overlay, .sh-story-all-comments-panel"
          )
        ) {
          return;
        }
        holdStartedAt = Date.now();
        isHoldPaused = true;
        updatePauseButtonUI();
      };
      const endHold = (ev) => {
        if (!isHoldPaused) return;
        const heldDuration = Date.now() - holdStartedAt;
        isHoldPaused = false;
        updatePauseButtonUI();
        const zone = ev.target.closest("[data-story-tap]");
        if (zone && heldDuration < 260) {
          stepStory(Number(zone.dataset.storyTap));
        }
      };
      stage.addEventListener("pointerdown", startHold);
      stage.addEventListener("pointerup", endHold);
      stage.addEventListener("pointerleave", () => {
        if (isHoldPaused) {
          isHoldPaused = false;
          updatePauseButtonUI();
        }
      });
    }
  }

  function openStoryViewer(rawIdx = 0) {
    const sState = store();
    const queue = buildPlaybackQueue();
    if (!queue.length) return;
    const rawStories = sState.data.stories || [];
    const safeRawIdx = rawStories[rawIdx] ? rawIdx : queue[0].rawIdx;
    sState.activeStoryIndex = safeRawIdx;

    isManualPaused = false;
    isHoldPaused = false;
    isInputPaused = false;
    isDrawerPaused = false;
    isViewersPaused = false;
    isAllCommentsOpen = false;
    isViewersOpen = false;
    isReplyOpen = false;
    forcedCommentIdx = null;
    lastRenderedCommentIdx = -1;

    const s = rawStories[safeRawIdx];
    const u = sState.data.currentUser;
    if (s && s.user_id !== u.user_id) {
      s.viewers = s.viewers || [];
      const alreadyRecorded = s.viewers.some((v) => v.user_id === u.user_id);
      if (!alreadyRecorded) {
        s.viewers.unshift({
          user_id: u.user_id,
          name: u.full_name,
          initials: u.initials,
          avatarColor: u.avatarColor,
          faculty: u.faculty,
          viewedAt: { ar: "الآن", en: "Just now" },
          reaction: s.myReaction || null
        });
        s.viewsCount = Math.max(Number(s.viewsCount || 0) + 1, s.viewers.length);
      }
      if (!s.viewed) s.viewed = true;
      persist();
    } else if (s && !s.viewed) {
      s.viewed = true;
      persist();
    }
    renderStoriesStrip();
    elapsedMs = 0;
    totalDurationMs = s?.mediaType === "video" ? 14000 : STORY_DURATION_MS;
    renderStoryBodyOnly(safeRawIdx);

    const modalEl = document.getElementById("storyViewerModal");
    if (modalEl && !modalEl.dataset.shBoundHidden) {
      modalEl.dataset.shBoundHidden = "1";
      modalEl.addEventListener("hidden.bs.modal", () => {
        stopStoryTimer();
        isManualPaused = false;
        isHoldPaused = false;
        isInputPaused = false;
        isDrawerPaused = false;
        isViewersPaused = false;
        isAllCommentsOpen = false;
        isViewersOpen = false;
      });
      modalEl.addEventListener("focusin", (e) => {
        if (e.target.matches("input, textarea")) setInputPaused(true);
      });
      modalEl.addEventListener("input", (e) => {
        if (e.target.matches("input, textarea")) setInputPaused(true);
      });
      modalEl.addEventListener("focusout", (e) => {
        if (e.target.matches("input, textarea")) {
          setTimeout(() => {
            if (!modalEl.contains(document.activeElement) || !document.activeElement.matches("input, textarea")) {
              setInputPaused(false);
            }
          }, 120);
        }
      });
    }

    bootstrap.Modal.getOrCreateInstance(modalEl).show();
    startStoryTimer(safeRawIdx, s?.mediaType === "video");
  }

  function refreshCurrentStoryUI({ showLastComment = false } = {}) {
    const rawIdx = store().activeStoryIndex;
    if (showLastComment) {
      const s = (store().data.stories || [])[rawIdx];
      if (s?.comments?.length) forcedCommentIdx = s.comments.length - 1;
    }
    renderStoryBodyOnly(rawIdx);
  }

  return {
    buildOrderedStoryGroups,
    buildPlaybackQueue,
    renderStoriesStrip,
    openStoryViewer,
    stepStory,
    refreshCurrentStoryUI,
    toggleManualPause,
    toggleAllCommentsDrawer,
    toggleViewersDrawer,
    toggleReplyBar,
    stopStoryTimer
  };
})();
