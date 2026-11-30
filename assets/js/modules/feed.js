/* =========================================================
   News Feed, Sidebars, Post Cards & Share Modal Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Feed = (() => {
  "use strict";

  const { REACTION_MAP } = window.StudentHub.Config;
  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor, getPostAvatarHtml, renderEmptyState } =
    window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  const FEED_PAGE_SIZE = 6;
  let feedVisibleLimit = FEED_PAGE_SIZE;
  let lastFilterSignature = "";
  let infiniteObserver = null;

  function setupInfiniteScrollObserver(totalFiltered) {
    if (infiniteObserver) {
      infiniteObserver.disconnect();
      infiniteObserver = null;
    }
    const sentinel = document.getElementById("feed-infinite-sentinel");
    if (!sentinel || feedVisibleLimit >= totalFiltered) return;

    if (typeof IntersectionObserver !== "undefined") {
      infiniteObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            infiniteObserver.disconnect();
            feedVisibleLimit += FEED_PAGE_SIZE;
            renderNewsFeed();
          }
        },
        { rootMargin: "200px" }
      );
      infiniteObserver.observe(sentinel);
    }
  }

  function getPostBadge(type) {
    const map = {
      summary: { cls: "text-bg-success", label: t("typeSummary"), icon: "bi-file-earmark-text-fill" },
      question: { cls: "text-bg-warning", label: t("typeQuestion"), icon: "bi-question-circle-fill" },
      academic: { cls: "text-bg-primary-soft", label: t("typeAcademic"), icon: "bi-mortarboard-fill" },
      social: { cls: "text-bg-info", label: t("typeSocial"), icon: "bi-calendar-event-fill" },
      announcement: { cls: "text-bg-danger", label: t("typeAnnouncement"), icon: "bi-megaphone-fill" }
    };
    return map[type] || map.academic;
  }

  function canViewPostStats(post) {
    const s = store();
    const u = s.data.currentUser;
    if (post.user_id === u.user_id) return true;
    const map = s.data.authorStatsPrivacy || {};
    if (Object.prototype.hasOwnProperty.call(map, post.user_id)) {
      return map[post.user_id] !== false;
    }
    return true;
  }

  function renderPostReactionStackHtml(post) {
    const counts = post.reactionCounts && typeof post.reactionCounts === "object" ? post.reactionCounts : {};
    const activeEntries = Object.entries(counts)
      .filter(([k, count]) => Number(count) > 0 && Boolean(REACTION_MAP[k]))
      .sort((a, b) => Number(b[1]) - Number(a[1]));

    let emojis = activeEntries.map(([k]) => REACTION_MAP[k].emoji);

    if (!emojis.length && (post.myReaction || post.likedByMe)) {
      const k = post.myReaction || "like";
      if (REACTION_MAP[k]?.emoji) emojis = [REACTION_MAP[k].emoji];
    }

    if (!emojis.length) {
      return `<span class="sh-reaction-emoji-stack"><span class="sh-reaction-emoji-chip"><i class="bi bi-hand-thumbs-up x-small"></i></span></span>`;
    }

    const uniqueEmojis = [...new Set(emojis)].slice(0, 5);
    return `<span class="sh-reaction-emoji-stack">${uniqueEmojis
      .map((em) => `<span class="sh-reaction-emoji-chip">${em}</span>`)
      .join("")}</span>`;
  }

  function renderPostCard(post, { allowModeratorDelete = false } = {}) {
    const s = store();
    const badge = getPostBadge(post.post_type);
    const groupObj = post.group_id ? s.data.groups.find((g) => g.group_id === post.group_id) : null;
    const commentsOpen = s.openCommentPostIds.has(post.post_id);
    const myReaction = post.myReaction || (post.likedByMe ? "like" : null);
    const reactMeta = myReaction ? REACTION_MAP[myReaction] || REACTION_MAP.like : null;

    const safeMediaUrl = post.media ? sanitizeUrl(post.media.url) : "";
    const mediaHtml =
      post.media && safeMediaUrl
        ? post.media.type === "video"
          ? `<div class="mb-3"><video src="${escapeHtml(safeMediaUrl)}" class="sh-post-media bg-dark" controls></video></div>`
          : `<div class="mb-3"><img src="${escapeHtml(safeMediaUrl)}" class="sh-post-media" loading="lazy" decoding="async" alt="Post Media" /></div>`
        : "";

    const repostHtml = post.repostedFrom
      ? `<div class="p-3 rounded-3 border bg-body-tertiary mb-3">
           <div class="x-small fw-bold text-primary mb-1">
             <i class="bi bi-repeat me-1"></i>${escapeHtml(t("sharedPostTag"))} • ${escapeHtml(
               loc(post.repostedFrom.author)
             )}
           </div>
           <div class="small text-body-secondary">${escapeHtml(loc(post.repostedFrom.content))}</div>
         </div>`
      : "";

    const attachHtml = post.attachment
      ? `<div class="p-2 px-3 rounded-3 bg-body-tertiary border d-flex align-items-center justify-content-between gap-2 mb-3 sh-attach-card">
           <div class="d-flex align-items-center gap-2 flex-grow-1 min-w-0">
             <i class="bi bi-file-earmark-pdf-fill text-danger fs-4 flex-shrink-0"></i>
             <div class="min-w-0 flex-grow-1">
               <div class="small fw-semibold sh-break-filename">${escapeHtml(post.attachment.name)}</div>
               <div class="x-small text-body-secondary">${escapeHtml(post.attachment.size)}</div>
             </div>
           </div>
           <span class="badge text-bg-primary-soft flex-shrink-0">PDF</span>
         </div>`
      : "";

    const authorAttr = post.user_id !== 1 ? `data-view-peer-profile="${post.user_id}"` : "";

    return `
      <article class="card sh-card sh-post-card ${post.isOfficial ? "border-danger-subtle" : ""}" data-post-id="${
        post.post_id
      }">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
            <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
              <span class="sh-avatar sh-avatar-md text-white fw-bold flex-shrink-0 ${
                post.user_id !== 1 ? "sh-clickable-author" : ""
              }" style="background:${sanitizeColor(post.avatarColor)}" ${authorAttr}>
                ${getPostAvatarHtml(post.user_id, loc(post.initials))}
              </span>
              <div class="min-w-0 flex-grow-1">
                <div class="d-flex align-items-center gap-2 flex-wrap">
                  <span class="fw-bold ${post.user_id !== 1 ? "sh-clickable-author" : ""}" ${authorAttr}>${escapeHtml(
                    loc(post.author)
                  )}</span>
                  ${
                    post.verified
                      ? `<i class="bi bi-patch-check-fill text-primary small" title="${escapeHtml(
                          t("verifiedStudent")
                        )}"></i>`
                      : ""
                  }
                  <span class="x-small text-body-secondary">• ${escapeHtml(loc(post.createdAt))}</span>
                </div>
                <div class="x-small text-body-secondary mt-1">
                  <span>${escapeHtml(loc(post.faculty))}</span>
                  ${
                    groupObj
                      ? ` • <span class="text-primary fw-semibold sh-clickable-author" data-open-group-detail="${
                          groupObj.group_id
                        }">${escapeHtml(loc(groupObj.name))}</span>`
                      : ""
                  }
                </div>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1">
              ${
                allowModeratorDelete
                  ? `<button type="button" class="btn btn-sm btn-outline-danger py-0 px-2 x-small fw-semibold" data-mod-delete-post="${
                      post.post_id
                    }">
                      <i class="bi bi-shield-x me-1"></i>${escapeHtml(t("modDeletePostBtn"))}
                    </button>`
                  : ""
              }
              <div class="dropdown">
                <button class="btn btn-sm btn-link text-body-secondary p-1" type="button" data-bs-toggle="dropdown" aria-expanded="false">
                  <i class="bi bi-three-dots"></i>
                </button>
                <ul class="dropdown-menu dropdown-menu-end">
                  <li>
                    <button type="button" class="dropdown-item d-flex align-items-center gap-2" data-open-share="${
                      post.post_id
                    }">
                      <i class="bi bi-share-fill text-primary"></i>
                      <span>${escapeHtml(t("shareBtn"))}</span>
                    </button>
                  </li>
                  ${
                    post.user_id !== s.data.currentUser.user_id
                      ? `<li>
                          <button type="button" class="dropdown-item d-flex align-items-center gap-2" data-mute-user="${
                            post.user_id
                          }">
                            <i class="bi bi-volume-mute-fill text-warning"></i>
                            <span>${escapeHtml(t("muteUserBtn"))}</span>
                          </button>
                        </li>
                        <li>
                          <button type="button" class="dropdown-item d-flex align-items-center gap-2 text-danger" data-block-user="${
                            post.user_id
                          }">
                            <i class="bi bi-slash-circle-fill"></i>
                            <span>${escapeHtml(t("blockUserBtn"))}</span>
                          </button>
                        </li>`
                      : ""
                  }
                  <li>
                    <button type="button" class="dropdown-item d-flex align-items-center gap-2 text-danger" data-open-report="${
                      post.post_id
                    }">
                      <i class="bi bi-flag-fill"></i>
                      <span>${escapeHtml(t("reportBtn"))}</span>
                    </button>
                  </li>
                  ${
                    post.user_id === s.data.currentUser.user_id
                      ? `<li>
                          <button type="button" class="dropdown-item d-flex align-items-center gap-2" data-delete-post="${
                            post.post_id
                          }">
                            <i class="bi bi-trash"></i>
                            <span>${escapeHtml(t("deleteBtn"))}</span>
                          </button>
                        </li>`
                      : ""
                  }
                </ul>
              </div>
            </div>
          </div>

          <!-- A2: Post Type Chip (Above Content) -->
          <div class="mb-2">
            <span class="badge ${badge.cls} x-small sh-post-chip">
              <i class="bi ${badge.icon} me-1"></i>${escapeHtml(badge.label)}
            </span>
          </div>
          <p class="mb-3 lh-base">${escapeHtml(loc(post.content))}</p>
          ${repostHtml}
          ${mediaHtml}
          ${attachHtml}

          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 x-small text-body-secondary pb-2 mb-2 border-bottom">
            <div class="d-flex align-items-center gap-1 flex-wrap">
              ${
                canViewPostStats(post)
                  ? `<span class="sh-reaction-stack-badge d-inline-flex align-items-center gap-1">
                       ${renderPostReactionStackHtml(post)}
                       <span class="fw-semibold">${Number(post.likesCount || 0)}</span>
                     </span>
                     ${
                       post.user_id === s.data.currentUser.user_id &&
                       s.data.currentUser.preferences?.privacyShowPostStats === false
                         ? `<span class="badge text-bg-secondary bg-opacity-25 text-body-secondary border ms-1 x-small">
                              <i class="bi bi-lock-fill me-1"></i>${escapeHtml(t("statsOnlyYouBadge"))}
                            </span>`
                         : ""
                     }`
                  : renderPostReactionStackHtml(post)
              }
            </div>
            <div class="d-flex align-items-center gap-3 flex-wrap">
              <button type="button" class="btn btn-link p-0 x-small text-body-secondary text-decoration-none" data-toggle-comments="${
                post.post_id
              }">
                ${post.comments.length} ${escapeHtml(t("commentsLabel"))}
              </button>
              ${
                canViewPostStats(post)
                  ? `<span class="d-inline-flex align-items-center gap-1">
                       <i class="bi bi-share"></i>
                       <span>${Number(post.sharesCount || 0)} ${escapeHtml(t("sharesWord"))}</span>
                     </span>
                     <span class="d-inline-flex align-items-center gap-1">
                       <i class="bi bi-bookmark"></i>
                       <span>${Number(post.savesCount || 0)} ${escapeHtml(t("savesWord"))}</span>
                     </span>`
                  : ""
              }
            </div>
          </div>

          <div class="row g-1 text-center">
            <div class="col-3">
              <div class="sh-reaction-wrap">
                <div class="sh-reaction-tray">
                  ${Object.entries(REACTION_MAP)
                    .map(
                      ([key, r]) => `
                    <button type="button" class="sh-reaction-emoji-btn" data-set-reaction="${
                      post.post_id
                    }:${key}" title="${escapeHtml(t(r.labelKey))}">
                      ${r.emoji}
                    </button>`
                    )
                    .join("")}
                </div>
                <button type="button" class="btn sh-post-action-btn w-100 ${
                  reactMeta ? reactMeta.cls : ""
                }" data-toggle-like="${post.post_id}">
                  <span class="me-1">${reactMeta ? reactMeta.emoji : '<i class="bi bi-hand-thumbs-up"></i>'}</span>
                  <span class="d-none d-sm-inline">${escapeHtml(
                    reactMeta ? t(reactMeta.labelKey) : t("likeBtn")
                  )}</span>
                </button>
              </div>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100" data-toggle-comments="${post.post_id}">
                <i class="bi bi-chat-dots me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(t("commentBtn"))}</span>
              </button>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100 ${
                post.savedByMe ? "saved" : ""
              }" data-toggle-save="${post.post_id}">
                <i class="bi ${post.savedByMe ? "bi-bookmark-fill" : "bi-bookmark"} me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(post.savedByMe ? t("savedBtn") : t("saveBtn"))}</span>
              </button>
            </div>
            <div class="col-3">
              <button type="button" class="btn sh-post-action-btn w-100" data-open-share="${post.post_id}">
                <i class="bi bi-share me-1"></i>
                <span class="d-none d-sm-inline">${escapeHtml(t("shareBtn"))}</span>
              </button>
            </div>
          </div>

          <div class="mt-3 pt-3 border-top ${commentsOpen ? "" : "d-none"}" id="comments-box-${post.post_id}">
            <div class="d-flex flex-column gap-2 mb-3">
              ${post.comments
                .map(
                  (c) => `
                <div class="d-flex gap-2 align-items-start">
                  <span class="sh-avatar sh-avatar-sm text-white fw-bold ${
                    c.user_id && c.user_id !== 1 ? "sh-clickable-author" : ""
                  }" style="background:${sanitizeColor(c.avatarColor)}" ${
                    c.user_id && c.user_id !== 1 ? `data-view-peer-profile="${c.user_id}"` : ""
                  }>
                    ${escapeHtml(loc(c.initials))}
                  </span>
                  <div class="flex-grow-1">
                    <div class="sh-comment-bubble">
                      <div class="d-flex justify-content-between align-items-center">
                        <span class="fw-bold x-small ${
                          c.user_id && c.user_id !== 1 ? "sh-clickable-author" : ""
                        }" ${c.user_id && c.user_id !== 1 ? `data-view-peer-profile="${c.user_id}"` : ""}>${escapeHtml(
                          loc(c.author)
                        )}</span>
                        <span class="x-small text-body-secondary">${escapeHtml(loc(c.createdAt))}</span>
                      </div>
                      <div class="small mt-1">${escapeHtml(loc(c.content))}</div>
                    </div>
                    <div class="d-flex align-items-center gap-3 px-2 mt-1 x-small text-body-secondary">
                      <button type="button" class="btn btn-link p-0 x-small text-decoration-none fw-semibold ${
                        c.likedByMe ? "text-primary" : "text-body-secondary"
                      }" data-like-comment="${post.post_id}:${c.comment_id}">
                        ${escapeHtml(c.likedByMe ? t("likedBtn") : t("likeBtn"))}
                        ${c.likesCount ? ` (${c.likesCount})` : ""}
                      </button>
                    </div>
                  </div>
                </div>`
                )
                .join("")}
            </div>

            <form class="d-flex align-items-center gap-2" data-comment-form="${post.post_id}">
              <button
                type="button"
                class="btn btn-sm btn-outline-secondary rounded-circle flex-shrink-0"
                style="width:32px;height:32px;padding:0;display:inline-flex;align-items:center;justify-content:center"
                data-emoji-trigger="comment:${post.post_id}"
                title="${escapeHtml(t("emojiPickerTitle"))}"
              >
                <i class="bi bi-emoji-smile"></i>
              </button>
              <input
                type="text"
                data-comment-input="${post.post_id}"
                class="form-control form-control-sm rounded-pill px-3"
                placeholder="${escapeHtml(t("addCommentPlaceholder"))}"
                required
              />
              <button type="submit" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold flex-shrink-0">
                ${escapeHtml(t("sendCommentBtn"))}
              </button>
            </form>
          </div>
        </div>
      </article>`;
  }

  function renderGroupsSidebar() {
    const container = document.getElementById("groups-sidebar-list");
    const select = document.getElementById("new-post-group");
    if (!container || !select) return;

    const s = store();
    const groups = s.data.groups;
    const badge = document.getElementById("joined-groups-badge");
    if (badge) badge.textContent = groups.filter((g) => g.joined).length;

    container.innerHTML = groups
      .map(
        (g) => `
      <div class="sh-group-item p-2 d-flex align-items-start justify-content-between gap-2 ${
        s.selectedGroupId === g.group_id ? "bg-primary-subtle" : ""
      }">
        <button type="button" class="btn btn-link text-start p-0 text-decoration-none flex-grow-1" data-open-group-detail="${
          g.group_id
        }">
          <div class="d-flex align-items-center gap-2">
            <span class="sh-avatar sh-avatar-sm text-bg-primary-soft rounded-3">
              <i class="bi ${g.icon}"></i>
            </span>
            <div>
              <div class="small fw-bold text-body">${escapeHtml(loc(g.name))}</div>
              <div class="x-small text-body-secondary">
                ${escapeHtml(loc(g.type))} • ${g.membersCount} ${escapeHtml(t("membersWord"))}
                ${
                  g.isModerator
                    ? `<span class="badge text-bg-amber-soft ms-1">${escapeHtml(t("groupModBadge"))}</span>`
                    : ""
                }
              </div>
            </div>
          </div>
        </button>
        <button type="button" class="btn btn-sm ${
          g.joined ? "btn-outline-secondary" : "btn-outline-primary"
        } py-0 px-2 x-small flex-shrink-0" data-toggle-join-group="${g.group_id}">
          ${escapeHtml(g.joined ? t("joinedGroup") : t("joinGroup"))}
        </button>
      </div>`
      )
      .join("");

    select.innerHTML = groups
      .filter((g) => g.joined)
      .map((g) => `<option value="${g.group_id}">${escapeHtml(loc(g.name))}</option>`)
      .join("");
  }

  function renderNewsFeed() {
    const container = document.getElementById("news-feed-container");
    const banner = document.getElementById("feed-context-banner");
    const bannerText = document.getElementById("feed-context-text");
    if (!container) return;

    const s = store();
    if (s.previewState === "loading") {
      container.innerHTML = Array.from({ length: 3 })
        .map(
          () => `
        <article class="card sh-card p-3 placeholder-glow" aria-busy="true">
          <div class="d-flex align-items-center gap-2 mb-3">
            <span class="placeholder rounded-circle" style="width:40px;height:40px"></span>
            <div class="flex-grow-1">
              <span class="placeholder col-4 d-block mb-1 rounded"></span>
              <span class="placeholder col-6 d-block rounded" style="height:10px"></span>
            </div>
          </div>
          <span class="placeholder col-11 d-block mb-2 rounded"></span>
          <span class="placeholder col-9 d-block mb-3 rounded"></span>
          <span class="placeholder col-12 d-block rounded-3" style="height:110px"></span>
        </article>`
        )
        .join("");
      return;
    }

    if (s.previewState === "error") {
      container.innerHTML = `
        <div class="card sh-card p-4 text-center border-danger-subtle" role="alert">
          <i class="bi bi-wifi-off fs-1 text-danger mb-2"></i>
          <h6 class="fw-bold mb-1">${escapeHtml(t("previewErrorTitle"))}</h6>
          <p class="small text-body-secondary mb-3">${escapeHtml(t("previewErrorDesc"))}</p>
          <div>
            <button type="button" class="btn btn-primary btn-sm px-4 fw-semibold" id="preview-retry-feed-btn">
              <i class="bi bi-arrow-clockwise me-1"></i>${escapeHtml(t("retryBtn"))}
            </button>
          </div>
        </div>`;
      return;
    }

    if (s.previewState === "empty") {
      container.innerHTML = renderEmptyState({
        icon: "bi-journal-x",
        title: t("noPostsFound"),
        subtitle: t("noPostsFoundSub"),
        actionHtml: `<button type="button" class="btn btn-outline-primary btn-sm fw-semibold" id="preview-retry-feed-btn">
          <i class="bi bi-arrow-counterclockwise me-1"></i>${escapeHtml(t("resetFiltersBtn"))}
        </button>`
      });
      return;
    }

    const allPosts = s.data.posts;
    const allCount = document.getElementById("nav-all-count");
    if (allCount) allCount.textContent = allPosts.length;
    const savedCount = document.getElementById("nav-saved-count");
    if (savedCount) savedCount.textContent = allPosts.filter((p) => p.savedByMe).length;

    const profSvc = window.StudentHub.Services.Profile;
    let filtered = [...allPosts].filter(
      (p) => !profSvc?.isUserBlocked(p.user_id) && !profSvc?.isUserMuted(p.user_id)
    );
    if (s.feedScope === "saved") {
      filtered = filtered.filter((p) => p.savedByMe);
    } else if (s.feedScope === "mine") {
      filtered = filtered.filter((p) => p.user_id === s.data.currentUser.user_id);
    }
    if (s.postTypeFilter !== "all") {
      filtered = filtered.filter((p) => p.post_type === s.postTypeFilter);
    }
    if (s.selectedGroupId !== null) {
      filtered = filtered.filter((p) => p.group_id === s.selectedGroupId);
    }

    const q = s.searchQuery.trim().toLowerCase();
    if (q) {
      filtered = filtered.filter(
        (p) =>
          loc(p.content).toLowerCase().includes(q) ||
          loc(p.author).toLowerCase().includes(q) ||
          loc(p.faculty).toLowerCase().includes(q)
      );
    }

    const contextMessages = [];
    if (s.selectedGroupId !== null) {
      const grp = s.data.groups.find((g) => g.group_id === s.selectedGroupId);
      if (grp) contextMessages.push(`${t("filteringByGroup")} ${loc(grp.name)}`);
    }
    if (q) contextMessages.push(`${t("filteringBySearch")} "${s.searchQuery}"`);
    if (s.feedScope === "saved") contextMessages.push(t("filteringBySaved"));
    if (s.feedScope === "mine") contextMessages.push(t("filteringByMine"));

    if (banner && bannerText) {
      if (contextMessages.length) {
        banner.classList.remove("d-none");
        banner.classList.add("d-flex");
        bannerText.textContent = contextMessages.join(" • ");
      } else {
        banner.classList.add("d-none");
        banner.classList.remove("d-flex");
      }
    }

    const filterSig = `${s.feedScope}|${s.postTypeFilter}|${s.selectedGroupId}|${q}`;
    if (filterSig !== lastFilterSignature) {
      feedVisibleLimit = FEED_PAGE_SIZE;
      lastFilterSignature = filterSig;
    }

    if (!filtered.length) {
      const hasActiveFilters =
        s.selectedGroupId !== null || Boolean(q) || s.feedScope !== "all" || s.postTypeFilter !== "all";
      container.innerHTML = renderEmptyState({
        icon: "bi-journal-x",
        title: t("noPostsFound"),
        subtitle: t("noPostsFoundSub"),
        actionHtml: hasActiveFilters
          ? `<button type="button" class="btn btn-outline-primary btn-sm fw-semibold" data-empty-reset-feed="1">
               <i class="bi bi-arrow-counterclockwise me-1"></i>${escapeHtml(t("resetFiltersBtn"))}
             </button>`
          : ""
      });
    } else {
      const visibleSlice = filtered.slice(0, feedVisibleLimit);
      const postCards = visibleSlice.map((post) => renderPostCard(post));
      const pymkHtml = renderPeopleYouMayKnowInline();
      if (pymkHtml) {
        if (postCards.length >= 3) {
          postCards.splice(3, 0, pymkHtml);
        } else {
          postCards.push(pymkHtml);
        }
      }
      if (filtered.length > feedVisibleLimit) {
        postCards.push(`
          <div id="feed-infinite-sentinel" class="text-center py-3 text-body-secondary small">
            <span class="spinner-border spinner-border-sm text-primary me-2" role="status" aria-hidden="true"></span>
            <span>${escapeHtml(s.lang === "en" ? "Loading more posts..." : "جاري تحميل المزيد من المنشورات...")}</span>
          </div>`);
      }
      container.innerHTML = postCards.join("");
      setupInfiniteScrollObserver(filtered.length);
    }

    window.StudentHub.Modules.Stories.renderStoriesStrip();
    renderPeopleYouMayKnowWidgets();
  }

  function renderPeopleYouMayKnowInline() {
    const profMod = window.StudentHub.Modules.Profile;
    if (!profMod || !profMod.getPeopleYouMayKnow) return "";
    const suggestions = profMod.getPeopleYouMayKnow();
    if (!suggestions.length) return "";

    return `
      <div class="card sh-card p-3 sh-feed-pymk-card my-1" id="feed-people-may-know-card">
        <div class="d-flex align-items-center justify-content-between mb-2">
          <h6 class="mb-0 fw-bold small">
            <i class="bi bi-person-plus-fill text-primary me-1"></i>${escapeHtml(t("peopleMayKnowTitle"))}
          </h6>
          <button type="button" class="btn btn-link btn-sm p-0 x-small text-decoration-none fw-semibold" data-open-discover-people="1">
            ${escapeHtml(t("seeAllFriendsBtn"))}
          </button>
        </div>
        <div class="sh-pymk-scroll">
          ${suggestions
            .slice(0, 6)
            .map((p) => {
              const mutualStr = profMod.renderMutualText(p.mutualCount);
              const sent = p.status === "sent";
              return `
              <div class="sh-pymk-mini-card border rounded-3 p-2 bg-body-tertiary d-flex flex-column justify-content-between">
                <div class="text-center sh-clickable-author" data-view-peer-profile="${p.user_id}">
                  <span class="sh-avatar sh-avatar-md text-white fw-bold mx-auto mb-1" style="background:${sanitizeColor(
                    p.avatarColor
                  )}">
                    ${escapeHtml(loc(p.initials))}
                  </span>
                  <div class="x-small fw-bold text-truncate">${escapeHtml(loc(p.full_name))}</div>
                  <div class="text-body-secondary text-truncate" style="font-size:0.68rem">${escapeHtml(
                    mutualStr || loc(p.faculty)
                  )}</div>
                </div>
                <div class="mt-2">
                  ${
                    sent
                      ? `<button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-cancel-friend-req="${p.user_id}">
                           ${escapeHtml(t("cancelRequestBtn"))}
                         </button>`
                      : `<button type="button" class="btn btn-primary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-send-friend-req="${p.user_id}">
                           ${escapeHtml(t("addFriendBtn"))}
                         </button>`
                  }
                </div>
              </div>`;
            })
            .join("")}
        </div>
      </div>`;
  }

  function renderPeopleYouMayKnowWidgets() {
    const profMod = window.StudentHub.Modules.Profile;
    if (!profMod || !profMod.getPeopleYouMayKnow) return;
    const suggestions = profMod.getPeopleYouMayKnow();

    const sidebarEl = document.getElementById("people-may-know-sidebar-list");
    if (sidebarEl) {
      if (!suggestions.length) {
        sidebarEl.innerHTML = `<div class="small text-body-secondary text-center py-2">${escapeHtml(
          t("noDiscoverPeople")
        )}</div>`;
      } else {
        sidebarEl.innerHTML = suggestions
          .slice(0, 4)
          .map((p) => {
            const mutualStr = profMod.renderMutualText(p.mutualCount);
            const sent = p.status === "sent";
            return `
            <div class="d-flex align-items-start gap-2">
              <span class="sh-avatar sh-avatar-md text-white fw-bold sh-clickable-author flex-shrink-0" data-view-peer-profile="${
                p.user_id
              }" style="background:${sanitizeColor(p.avatarColor)}">
                ${escapeHtml(loc(p.initials))}
              </span>
              <div class="flex-grow-1 min-w-0">
                <div class="small fw-bold text-truncate sh-clickable-author" data-view-peer-profile="${
                  p.user_id
                }">${escapeHtml(loc(p.full_name))}</div>
                <div class="x-small text-body-secondary text-truncate">${escapeHtml(loc(p.faculty))}</div>
                ${mutualStr ? `<div class="x-small text-primary mb-1">${escapeHtml(mutualStr)}</div>` : ""}
                <div class="mt-1">
                  ${
                    sent
                      ? `<button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-cancel-friend-req="${p.user_id}">
                           <i class="bi bi-x-circle me-1"></i>${escapeHtml(t("cancelRequestBtn"))}
                         </button>`
                      : `<button type="button" class="btn btn-primary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-send-friend-req="${p.user_id}">
                           <i class="bi bi-person-plus-fill me-1"></i>${escapeHtml(t("addFriendBtn"))}
                         </button>`
                  }
                </div>
              </div>
            </div>`;
          })
          .join("");
      }
    }

    const mobileCard = document.getElementById("mobile-people-may-know-card");
    if (mobileCard) {
      if (!suggestions.length) {
        mobileCard.innerHTML = "";
        return;
      }
      mobileCard.innerHTML = `
        <div class="card sh-card p-3">
          <div class="d-flex align-items-center justify-content-between mb-2">
            <h6 class="mb-0 fw-bold small">
              <i class="bi bi-person-plus-fill text-primary me-1"></i>${escapeHtml(t("peopleMayKnowTitle"))}
            </h6>
            <button type="button" class="btn btn-link btn-sm p-0 x-small text-decoration-none fw-semibold" data-open-discover-people="1">
              ${escapeHtml(t("seeAllFriendsBtn"))}
            </button>
          </div>
          <div class="sh-pymk-scroll">
            ${suggestions
              .slice(0, 6)
              .map((p) => {
                const mutualStr = profMod.renderMutualText(p.mutualCount);
                const sent = p.status === "sent";
                return `
                <div class="sh-pymk-mini-card border rounded-3 p-2 bg-body-tertiary d-flex flex-column justify-content-between">
                  <div class="text-center sh-clickable-author" data-view-peer-profile="${p.user_id}">
                    <span class="sh-avatar sh-avatar-md text-white fw-bold mx-auto mb-1" style="background:${sanitizeColor(
                      p.avatarColor
                    )}">
                      ${escapeHtml(loc(p.initials))}
                    </span>
                    <div class="x-small fw-bold text-truncate">${escapeHtml(loc(p.full_name))}</div>
                    <div class="text-body-secondary text-truncate" style="font-size:0.68rem">${escapeHtml(
                      mutualStr || loc(p.faculty)
                    )}</div>
                  </div>
                  <div class="mt-2">
                    ${
                      sent
                        ? `<button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-cancel-friend-req="${p.user_id}">
                             ${escapeHtml(t("cancelRequestBtn"))}
                           </button>`
                        : `<button type="button" class="btn btn-primary btn-sm py-0 px-2 w-100 x-small fw-semibold" data-send-friend-req="${p.user_id}">
                             ${escapeHtml(t("addFriendBtn"))}
                           </button>`
                    }
                  </div>
                </div>`;
              })
              .join("")}
          </div>
        </div>`;
    }
  }

  function renderRightSidebar() {
    const s = store();
    const annEl = document.getElementById("official-announcements-list");
    if (annEl) {
      annEl.innerHTML = s.data.officialAnnouncements
        .map(
          (ann) => `
        <div class="p-2 rounded-3 bg-body-tertiary border">
          <div class="d-flex justify-content-between align-items-center mb-1">
            <span class="x-small fw-bold text-primary">${escapeHtml(loc(ann.dept))}</span>
            <span class="x-small text-body-secondary">${escapeHtml(loc(ann.date))}</span>
          </div>
          <div class="small fw-bold mb-1">${escapeHtml(loc(ann.title))}</div>
          <div class="x-small text-body-secondary lh-sm">${escapeHtml(loc(ann.body))}</div>
        </div>`
        )
        .join("");
    }

    const reqContainer = document.getElementById("friend-requests-list");
    const reqs = s.data.friendRequests;
    const reqCount = document.getElementById("friend-requests-count");
    if (reqCount) reqCount.textContent = reqs.length;

    if (reqContainer) {
      if (!reqs.length) {
        reqContainer.innerHTML = `<div class="small text-body-secondary text-center py-2">${escapeHtml(
          t("noFriendRequests")
        )}</div>`;
      } else {
        reqContainer.innerHTML = reqs
          .map(
            (r) => `
          <div class="d-flex align-items-start gap-2">
            <span class="sh-avatar sh-avatar-md text-white fw-bold sh-clickable-author" data-view-peer-profile="${
              r.user_id
            }" style="background:${sanitizeColor(r.avatarColor)}">
              ${escapeHtml(loc(r.initials))}
            </span>
            <div class="flex-grow-1 min-w-0">
              <div class="small fw-bold text-truncate sh-clickable-author" data-view-peer-profile="${r.user_id}">${escapeHtml(
                loc(r.name)
              )}</div>
              <div class="x-small text-body-secondary mb-2 text-truncate">${escapeHtml(loc(r.faculty))}</div>
              <div class="d-flex gap-2">
                <button type="button" class="btn btn-primary btn-sm py-0 px-2 flex-grow-1 x-small fw-semibold" data-accept-friend="${
                  r.user_id
                }">
                  ${escapeHtml(t("acceptBtn"))}
                </button>
                <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 flex-grow-1 x-small" data-decline-friend="${
                  r.user_id
                }">
                  ${escapeHtml(t("declineBtn"))}
                </button>
              </div>
            </div>
          </div>`
          )
          .join("");
      }
    }

    renderPeopleYouMayKnowWidgets();

    const onlineEl = document.getElementById("online-friends-list");
    if (onlineEl) {
      onlineEl.innerHTML = s.data.friends
        .filter((f) => f.user_id !== s.data.currentUser.user_id)
        .map(
          (f) => `
        <div class="sh-group-item p-2 d-flex align-items-center justify-content-between gap-2">
          <button type="button" class="btn btn-link text-decoration-none p-0 text-start flex-grow-1 min-w-0 d-flex align-items-center gap-2" data-view-peer-profile="${
            f.user_id
          }">
            <span class="position-relative flex-shrink-0">
              <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${sanitizeColor(f.avatarColor)}">
                ${escapeHtml(loc(f.initials))}
              </span>
              <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
                f.online ? "bg-success sh-online-pulse" : "bg-secondary"
              }"></span>
            </span>
            <span class="min-w-0">
              <span class="d-block small fw-semibold text-body text-truncate">${escapeHtml(loc(f.name))}</span>
              <span class="d-block x-small text-body-secondary text-truncate">${escapeHtml(loc(f.faculty))}</span>
            </span>
          </button>
          <button type="button" class="btn btn-sm btn-link p-1 text-primary flex-shrink-0" data-open-chat="${
            f.user_id
          }" title="${escapeHtml(t("messageFriendBtn"))}">
            <i class="bi bi-chat-dots-fill"></i>
          </button>
        </div>`
        )
        .join("");
    }
  }

  function renderComposerAttachmentPreview() {
    const box = document.getElementById("composer-attachment-preview");
    if (!box) return;
    const att = store().composerAttachment;
    if (!att) {
      box.classList.add("d-none");
      box.innerHTML = "";
      return;
    }
    box.classList.remove("d-none");
    const safeUrl = sanitizeUrl(att.url);
    const previewInner =
      att.type === "image" && safeUrl
        ? `<img src="${escapeHtml(safeUrl)}" class="rounded-2" style="max-height:110px;max-width:160px;object-fit:cover" loading="lazy" alt="preview" />`
        : att.type === "video" && safeUrl
          ? `<video src="${escapeHtml(safeUrl)}" class="rounded-2 bg-dark" style="max-height:110px;max-width:180px" muted controls></video>`
          : `<i class="bi bi-file-earmark-pdf-fill text-danger fs-3 flex-shrink-0"></i>`;

    box.innerHTML = `
      <div class="d-flex align-items-center justify-content-between gap-2 sh-attach-card">
        <div class="d-flex align-items-center gap-2 min-w-0 flex-grow-1">
          ${previewInner}
          <div class="min-w-0 flex-grow-1">
            <div class="small fw-semibold sh-break-filename">${escapeHtml(att.name)}</div>
            <div class="x-small text-body-secondary">${escapeHtml(att.size)}</div>
          </div>
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger rounded-circle flex-shrink-0" id="clear-composer-att-btn" title="${escapeHtml(
          t("removeAttachmentTitle")
        )}">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>`;
  }

  function openSharePostModal(postId) {
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (!post) return;

    document.getElementById("share-post-body").innerHTML = `
      <div class="p-3 rounded-3 bg-body-tertiary border mb-3 small">
        <div class="fw-bold mb-1">${escapeHtml(loc(post.author))}</div>
        <div class="text-body-secondary">${escapeHtml(loc(post.content).slice(0, 140))}${
          loc(post.content).length > 140 ? "…" : ""
        }</div>
      </div>

      <div class="d-grid gap-2 mb-3">
        <button type="button" class="btn btn-primary fw-semibold" data-repost-feed="${post.post_id}">
          <i class="bi bi-repeat me-1"></i>${escapeHtml(t("repostToFeedBtn"))}
        </button>
        <button type="button" class="btn btn-outline-secondary fw-semibold" data-copy-post-link="${post.post_id}">
          <i class="bi bi-link-45deg me-1"></i>${escapeHtml(t("copyLinkBtn"))}
        </button>
      </div>

      <div class="small fw-bold mb-2">${escapeHtml(t("shareToChatTitle"))}</div>
      <div class="d-flex flex-column gap-2">
        ${store()
          .data.friends.map(
            (f) => `
          <div class="d-flex align-items-center justify-content-between p-2 rounded-3 border">
            <div class="d-flex align-items-center gap-2">
              <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${f.avatarColor}">
                ${escapeHtml(loc(f.initials))}
              </span>
              <span class="small fw-semibold">${escapeHtml(loc(f.name))}</span>
            </div>
            <button type="button" class="btn btn-sm btn-outline-primary fw-semibold" data-share-to-friend="${
              post.post_id
            }:${f.user_id}">
              <i class="bi bi-send-fill me-1"></i>${escapeHtml(t("sendCommentBtn"))}
            </button>
          </div>`
          )
          .join("")}
      </div>`;

    bootstrap.Modal.getOrCreateInstance(document.getElementById("sharePostModal")).show();
  }

  return {
    getPostBadge,
    renderPostCard,
    renderGroupsSidebar,
    renderNewsFeed,
    renderRightSidebar,
    renderComposerAttachmentPreview,
    openSharePostModal
  };
})();
