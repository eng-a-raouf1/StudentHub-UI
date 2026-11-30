/* =========================================================
   Feed, Search, Posts & Stories Event Handlers Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.FeedEvents = (() => {
  "use strict";

  const { Store, UI, Services, Modules } = window.StudentHub;
  const {
    t,
    loc,
    escapeHtml,
    sanitizeText,
    validateUploadFile,
    showToast,
    animatePop,
    readImageFileAsDataUrl,
    formatFileAttachmentMeta,
    setButtonLoading,
    setFieldInvalid,
    clearFieldValidation
  } = UI;

  function resetFeedFilters(renderAll) {
    const s = Store.state;
    const searchInput = document.getElementById("global-search-input");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    s.feedScope = "all";
    s.postTypeFilter = "all";
    s.selectedGroupId = null;
    s.searchQuery = "";
    if (searchInput) searchInput.value = "";
    clearSearchBtn?.classList.add("d-none");
    document
      .querySelectorAll("[data-feed-scope]")
      .forEach((b) => b.classList.toggle("active", b.dataset.feedScope === "all"));
    document
      .querySelectorAll("[data-post-filter]")
      .forEach((b) => b.classList.toggle("active", b.dataset.postFilter === "all"));
    Modules.Feed.renderGroupsSidebar();
    Modules.Feed.renderNewsFeed();
    Modules.Search?.renderUI("");
    if (typeof renderAll === "function") renderAll();
  }

  function bind(ctx) {
    const s = Store.state;
    const { renderAll, router } = ctx;

    // Global Search
    const searchInput = document.getElementById("global-search-input");
    const clearSearchBtn = document.getElementById("clear-search-btn");
    const mobileSearchInput = document.getElementById("mobile-search-input");
    const mobileClearSearchBtn = document.getElementById("mobile-search-clear");

    const updateSearchQuery = (val) => {
      s.searchQuery = val;
      const hasText = Boolean(val.trim());
      clearSearchBtn?.classList.toggle("d-none", !hasText);
      mobileClearSearchBtn?.classList.toggle("d-none", !hasText);
      if (searchInput && searchInput.value !== val) searchInput.value = val;
      if (mobileSearchInput && mobileSearchInput.value !== val) mobileSearchInput.value = val;
      Modules.Search?.renderUI(val);
      renderAll();
    };

    searchInput?.addEventListener("input", (e) => updateSearchQuery(e.target.value));
    mobileSearchInput?.addEventListener("input", (e) => updateSearchQuery(e.target.value));
    clearSearchBtn?.addEventListener("click", () => updateSearchQuery(""));
    mobileClearSearchBtn?.addEventListener("click", () => updateSearchQuery(""));

    document.getElementById("reset-feed-filter-btn")?.addEventListener("click", () => resetFeedFilters());

    document.getElementById("left-nav-list")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-feed-scope]");
      if (!btn) return;
      s.feedScope = btn.dataset.feedScope;
      document.querySelectorAll("[data-feed-scope]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      Modules.Feed.renderNewsFeed();
    });

    document.getElementById("feed-type-pills")?.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-post-filter]");
      if (!btn) return;
      s.postTypeFilter = btn.dataset.postFilter;
      document.querySelectorAll("[data-post-filter]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      Modules.Feed.renderNewsFeed();
    });

    document.getElementById("new-post-visibility")?.addEventListener("change", (e) => {
      document
        .getElementById("composer-group-select-wrap")
        ?.classList.toggle("d-none", e.target.value !== "group");
    });

    document.getElementById("new-post-media-input")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = validateUploadFile(file, "media");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      s.composerAttachment = formatFileAttachmentMeta(file);
      e.target.value = "";
      Modules.Feed.renderComposerAttachmentPreview();
    });

    document.getElementById("new-post-pdf-input")?.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const check = validateUploadFile(file, "pdf");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      s.composerAttachment = formatFileAttachmentMeta(file, "file");
      e.target.value = "";
      Modules.Feed.renderComposerAttachmentPreview();
    });

    document.getElementById("publish-post-btn")?.addEventListener("click", async () => {
      const publishBtn = document.getElementById("publish-post-btn");
      const contentEl = document.getElementById("new-post-content");
      const text = sanitizeText(contentEl?.value, 3000);
      const compAtt = s.composerAttachment;
      if (!text && !compAtt) {
        setFieldInvalid(contentEl, t("toastPostEmpty"));
        showToast(t("toastPostEmpty"), "warning");
        contentEl?.focus();
        return;
      }

      const postType = document.getElementById("new-post-type").value;
      const visibility = document.getElementById("new-post-visibility").value;
      const groupId = visibility === "group" ? Number(document.getElementById("new-post-group").value) : null;
      const u = s.data.currentUser;

      setButtonLoading(publishBtn, true);
      try {
        await Services.Feed.createPost(
          {
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: postType,
            visibility,
            group_id: groupId,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: text, en: text },
            attachment:
              compAtt && compAtt.type === "file" ? { name: compAtt.name, size: compAtt.size } : null,
            media:
              compAtt && (compAtt.type === "image" || compAtt.type === "video")
                ? { type: compAtt.type, url: compAtt.url }
                : null,
            likesCount: 0,
            reactionCounts: {},
            sharesCount: 0,
            savesCount: 0,
            likedByMe: false,
            myReaction: null,
            savedByMe: false,
            comments: []
          },
          compAtt
        );

        if (contentEl) {
          contentEl.value = "";
          clearFieldValidation(contentEl);
        }
        s.composerAttachment = null;
        Modules.Feed.renderComposerAttachmentPreview();
        Modules.Navbar.renderNavbarUser();
        Modules.Feed.renderNewsFeed();
        showToast(t("toastPostPublished"), "success");
      } finally {
        setButtonLoading(publishBtn, false);
      }
    });

    // Delegated Feed, Post & Story Clicks
    document.addEventListener("click", async (e) => {
      if (e.target.closest("[data-back-feed]")) {
        s.viewingProfileUserId = null;
        router.switchStudentTab("feed");
        return;
      }

      if (e.target.closest("#clear-composer-att-btn")) {
        s.composerAttachment = null;
        Modules.Feed.renderComposerAttachmentPreview();
        return;
      }

      if (e.target.closest("[data-empty-reset-feed]")) {
        resetFeedFilters();
        return;
      }

      if (e.target.closest("#preview-retry-feed-btn")) {
        s.previewState = null;
        Modules.Feed.renderNewsFeed();
        return;
      }

      const pdfBtn = e.target.closest("[data-download-pdf]");
      if (pdfBtn) {
        showToast(`${t("downloadPdfBtn")}: ${pdfBtn.dataset.downloadPdf}`, "info");
        return;
      }

      // Stories
      const openStoryBtn = e.target.closest("[data-open-story]");
      if (openStoryBtn) {
        Modules.Stories.openStoryViewer(Number(openStoryBtn.dataset.openStory));
        return;
      }

      const storyNavBtn = e.target.closest("[data-story-nav]");
      if (storyNavBtn) {
        Modules.Stories.stepStory(Number(storyNavBtn.dataset.storyNav));
        return;
      }

      if (e.target.closest("[data-toggle-story-all-comments]")) {
        Modules.Stories.toggleAllCommentsDrawer();
        return;
      }

      if (e.target.closest("[data-toggle-story-viewers]")) {
        Modules.Stories.toggleViewersDrawer();
        return;
      }

      const storyReactBtn = e.target.closest("[data-story-react]");
      if (storyReactBtn) {
        const em = storyReactBtn.dataset.storyReact;
        await Services.Feed.reactToStory(s.activeStoryIndex, em);
        Modules.Stories.refreshCurrentStoryUI();
        animatePop(document.querySelector(`[data-story-react="${em}"]`));
        return;
      }

      if (e.target.closest("[data-toggle-story-pause]")) {
        Modules.Stories.toggleManualPause();
        return;
      }

      if (e.target.closest("[data-toggle-story-chat-reply]")) {
        Modules.Stories.toggleReplyBar();
        return;
      }

      const repostStoryBtn = e.target.closest("[data-repost-story]");
      if (repostStoryBtn) {
        const idx = Number(repostStoryBtn.dataset.repostStory);
        const reposted = await Services.Feed.repostStory(idx);
        if (reposted) {
          Modules.Stories.renderStoriesStrip();
          showToast(t("toastStoryReposted"), "success");
          Modules.Stories.openStoryViewer(0);
        }
        return;
      }

      const delStoryBtn = e.target.closest("[data-delete-story]");
      if (delStoryBtn) {
        Modules.Stories.stopStoryTimer();
        await Services.Feed.deleteStory(Number(delStoryBtn.dataset.deleteStory));
        bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
        Modules.Stories.renderStoriesStrip();
        showToast(t("toastStoryDeleted"), "secondary");
        return;
      }

      const storySwatch = e.target.closest(".sh-story-swatch");
      if (storySwatch) {
        document.querySelectorAll(".sh-story-swatch").forEach((sw) => sw.classList.remove("active"));
        storySwatch.classList.add("active");
        return;
      }

      // Posts Interactions & Reactions
      const setReactionBtn = e.target.closest("[data-set-reaction]");
      if (setReactionBtn) {
        const [pidStr, rKey] = setReactionBtn.dataset.setReaction.split(":");
        const pid = Number(pidStr);
        await Services.Feed.reactToPost(pid, rKey);
        renderAll();
        animatePop(document.querySelector(`[data-toggle-like="${pid}"]`));
        return;
      }

      const likeCmtBtn = e.target.closest("[data-like-comment]");
      if (likeCmtBtn) {
        const [pidStr, cidStr] = likeCmtBtn.dataset.likeComment.split(":");
        await Services.Feed.toggleCommentLike(Number(pidStr), Number(cidStr));
        renderAll();
        return;
      }

      const openShareBtn = e.target.closest("[data-open-share]");
      if (openShareBtn) {
        Modules.Feed.openSharePostModal(Number(openShareBtn.dataset.openShare));
        return;
      }

      const shareToFriendBtn = e.target.closest("[data-share-to-friend]");
      if (shareToFriendBtn) {
        const [pidStr, fidStr] = shareToFriendBtn.dataset.shareToFriend.split(":");
        const pid = Number(pidStr);
        const post = s.data.posts.find((p) => p.post_id === pid);
        const fid = Number(fidStr);
        if (post) {
          await Services.Feed.recordShare(pid);
          Modules.Messenger.sendChatMessage(fid, "", null, {
            extraProps: { sharedPost: { author: post.author, content: post.content } }
          });
          bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
          renderAll();
          showToast(t("toastPostSharedChat"), "success");
          Modules.Messenger.openFloatingChat(fid, router.switchStudentTab);
        }
        return;
      }

      const repostBtn = e.target.closest("[data-repost-feed]");
      if (repostBtn) {
        const origPid = Number(repostBtn.dataset.repostFeed);
        const orig = s.data.posts.find((p) => p.post_id === origPid);
        if (orig) {
          await Services.Feed.recordShare(origPid);
          const u = s.data.currentUser;
          await Services.Feed.createPost({
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: orig.post_type || "academic",
            visibility: "public",
            group_id: null,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: "", en: "" },
            repostedFrom: { author: orig.author, content: orig.content },
            attachment: null,
            likesCount: 0,
            reactionCounts: {},
            sharesCount: 0,
            savesCount: 0,
            likedByMe: false,
            myReaction: null,
            savedByMe: false,
            comments: []
          });
          bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
          renderAll();
          showToast(t("toastPostReposted"), "success");
        }
        return;
      }

      const copyLinkBtn = e.target.closest("[data-copy-post-link]");
      if (copyLinkBtn) {
        const pid = Number(copyLinkBtn.dataset.copyPostLink);
        const url = `${location.origin}${location.pathname}#post-${pid}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        await Services.Feed.recordShare(pid);
        bootstrap.Modal.getInstance(document.getElementById("sharePostModal"))?.hide();
        renderAll();
        showToast(t("toastLinkCopied"), "info");
        return;
      }

      const likeBtn = e.target.closest("[data-toggle-like]");
      if (likeBtn) {
        const pid = Number(likeBtn.dataset.toggleLike);
        await Services.Feed.reactToPost(pid, "like");
        renderAll();
        animatePop(document.querySelector(`[data-toggle-like="${pid}"]`));
        return;
      }

      const saveBtn = e.target.closest("[data-toggle-save]");
      if (saveBtn) {
        const pid = Number(saveBtn.dataset.toggleSave);
        await Services.Feed.toggleSave(pid);
        renderAll();
        animatePop(document.querySelector(`[data-toggle-save="${pid}"]`));
        return;
      }

      const commentToggle = e.target.closest("[data-toggle-comments]");
      if (commentToggle) {
        const pid = Number(commentToggle.dataset.toggleComments);
        if (s.openCommentPostIds.has(pid)) s.openCommentPostIds.delete(pid);
        else s.openCommentPostIds.add(pid);
        renderAll();
        return;
      }

      const delPostBtn = e.target.closest("[data-delete-post]");
      if (delPostBtn) {
        await Services.Feed.deletePost(Number(delPostBtn.dataset.deletePost));
        renderAll();
        return;
      }

      const reportBtn = e.target.closest("[data-open-report]");
      if (reportBtn) {
        const pid = Number(reportBtn.dataset.openReport);
        const post = s.data.posts.find((p) => p.post_id === pid);
        if (post) {
          document.getElementById("report-post-id").value = pid;
          document.getElementById("report-post-preview").textContent = loc(post.content);
          document.getElementById("report-details-input").value = "";
          bootstrap.Modal.getOrCreateInstance(document.getElementById("reportModal")).show();
        }
      }
    });

    // Story Media Preview
    document.addEventListener("change", (e) => {
      if (e.target.id !== "story-media-input") return;
      const file = e.target.files?.[0];
      const preview = document.getElementById("story-media-preview");
      const videoCapWrap = document.getElementById("story-video-caption-wrap");
      if (!file || !preview) {
        videoCapWrap?.classList.add("d-none");
        return;
      }
      const check = validateUploadFile(file, "media");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        preview.innerHTML = "";
        preview.classList.add("d-none");
        videoCapWrap?.classList.add("d-none");
        return;
      }
      preview.classList.remove("d-none");
      if (file.type.startsWith("video/")) {
        videoCapWrap?.classList.remove("d-none");
        preview.innerHTML = `<video src="${escapeHtml(
          URL.createObjectURL(file)
        )}" class="img-fluid rounded" style="max-height:160px" controls muted></video>`;
      } else {
        videoCapWrap?.classList.add("d-none");
        readImageFileAsDataUrl(file, (dataUrl) => {
          preview.innerHTML = `<img src="${escapeHtml(
            dataUrl
          )}" class="img-fluid rounded" style="max-height:160px" alt="preview" />`;
        });
      }
    });

    // Comments, Story Comments, Story Chat Reply
    document.addEventListener("submit", async (e) => {
      const commentForm = e.target.closest("[data-comment-form]");
      if (commentForm) {
        e.preventDefault();
        const pid = Number(commentForm.dataset.commentForm);
        const input = commentForm.querySelector("input");
        const val = sanitizeText(input?.value, 1500);
        if (!val) {
          setFieldInvalid(input, t("errRequiredField"));
          return;
        }
        const u = s.data.currentUser;
        await Services.Feed.addComment(pid, {
          comment_id: Date.now(),
          user_id: u.user_id,
          author: u.full_name,
          initials: u.initials,
          avatarColor: u.avatarColor,
          createdAt: { ar: "الآن", en: "Just now" },
          content: { ar: val, en: val },
          likesCount: 0,
          likedByMe: false
        });
        s.openCommentPostIds.add(pid);
        renderAll();
        showToast(t("toastCommentAdded"), "success");
        return;
      }

      if (e.target.id === "story-comment-form") {
        e.preventDefault();
        const idx = Number(e.target.dataset.storyCommentIdx ?? s.activeStoryIndex);
        const inp = document.getElementById("story-comment-input");
        const val = sanitizeText(inp?.value, 500);
        if (!val) {
          setFieldInvalid(inp, t("errRequiredField"));
          return;
        }
        const u = s.data.currentUser;
        await Services.Feed.addStoryComment(idx, {
          id: Date.now(),
          user_id: u.user_id,
          author: u.full_name,
          text: { ar: val, en: val },
          time: { ar: "الآن", en: "Just now" }
        });
        Modules.Stories.refreshCurrentStoryUI({ showLastComment: true });
        showToast(t("toastStoryCommentAdded"), "success");
        return;
      }

      if (e.target.id === "story-chat-reply-form") {
        e.preventDefault();
        const idx = Number(e.target.dataset.storyReplyIdx ?? s.activeStoryIndex);
        const story = (s.data.stories || [])[idx];
        const inp = document.getElementById("story-chat-reply-input");
        const val = sanitizeText(inp?.value, 1500);
        if (!val || !story) {
          setFieldInvalid(inp, t("errRequiredField"));
          return;
        }
        const peerId = story.user_id;
        let peerObj = s.data.friends.find((f) => f.user_id === peerId);
        if (!peerObj) {
          peerObj = {
            user_id: peerId,
            name: story.author,
            initials: story.initials || { ar: "ط", en: "S" },
            avatarColor: story.avatarColor || "#2e4e63",
            faculty: { ar: "زميل جامعي", en: "Campus Classmate" },
            online: true
          };
          s.data.friends.unshift(peerObj);
          if (!s.data.conversations[peerId]) s.data.conversations[peerId] = [];
        }

        const capTxt = loc(story.videoCaption) || loc(story.caption) || t("videoClipLabel");
        Modules.Messenger.sendChatMessage(peerId, val, null, {
          extraProps: {
            storyReply: {
              author: story.author,
              caption: { ar: capTxt.slice(0, 90), en: capTxt.slice(0, 90) }
            }
          }
        });
        bootstrap.Modal.getInstance(document.getElementById("storyViewerModal"))?.hide();
        Modules.Messenger.openFloatingChat(peerId, router.switchStudentTab);
        showToast(t("toastStoryReplySent"), "success");
      }
    });

    // Report & Add Story Modals
    document.getElementById("report-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pid = Number(document.getElementById("report-post-id").value);
      const reason = document.getElementById("report-reason-select").value;
      const details = document.getElementById("report-details-input").value.trim();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const post = s.data.posts.find((p) => p.post_id === pid);

      setButtonLoading(submitBtn, true);
      try {
        if (post) {
          await Services.Feed.reportPost({
            report_id: Date.now(),
            post_id: pid,
            postAuthorId: post.user_id,
            postAuthorName: post.author,
            reporterName: s.data.currentUser.full_name,
            postPreview: post.content,
            reason,
            details: details ? { ar: details, en: details } : null,
            status: "pending",
            createdAt: new Date().toISOString().slice(0, 16).replace("T", " ")
          });
        }
        bootstrap.Modal.getInstance(document.getElementById("reportModal"))?.hide();
        showToast(t("toastReportSubmitted"), "success");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });

    document.getElementById("add-story-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const mediaInput = document.getElementById("story-media-input");
      const caption = sanitizeText(document.getElementById("story-caption-input")?.value, 500);
      const videoCaption = sanitizeText(document.getElementById("story-video-caption-input")?.value, 300);
      const allowRepost = document.getElementById("story-allow-repost-check")?.checked ?? true;
      const activeSwatch = document.querySelector(".sh-story-swatch.active");
      const bg = activeSwatch ? activeSwatch.dataset.storyBg : "linear-gradient(135deg,#233c4d,#3d6884)";
      const file = mediaInput?.files?.[0];

      if (!file && !caption && !videoCaption) {
        showToast(t("storyEmptyErr"), "warning");
        return;
      }

      const finalize = async (mediaUrl, mediaType) => {
        const u = s.data.currentUser;
        const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        const finalCap = mediaType === "video" ? videoCaption || caption : caption || videoCaption;
        await Services.Feed.createStory(
          {
            story_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            mediaUrl: mediaUrl || null,
            mediaType: mediaType || null,
            caption: { ar: finalCap, en: finalCap },
            videoCaption:
              mediaType === "video" && videoCaption ? { ar: videoCaption, en: videoCaption } : null,
            allowRepost,
            repostedFrom: null,
            reactions: {},
            myReaction: null,
            comments: [],
            bg,
            createdAt: { ar: nowTime, en: nowTime },
            viewed: false
          },
          file || null
        );
        bootstrap.Modal.getInstance(document.getElementById("addStoryModal"))?.hide();
        e.target.reset();
        const allowChk = document.getElementById("story-allow-repost-check");
        if (allowChk) allowChk.checked = true;
        document.getElementById("story-video-caption-wrap")?.classList.add("d-none");
        const preview = document.getElementById("story-media-preview");
        if (preview) {
          preview.innerHTML = "";
          preview.classList.add("d-none");
        }
        Modules.Stories.renderStoriesStrip();
        showToast(t("toastStoryPublished"), "success");
      };

      if (file) {
        if (file.type.startsWith("video/")) {
          await finalize(URL.createObjectURL(file), "video");
        } else {
          readImageFileAsDataUrl(file, (dataUrl) => finalize(dataUrl, "image"));
        }
      } else {
        await finalize(null, null);
      }
    });
  }

  return { bind, resetFeedFilters };
})();
