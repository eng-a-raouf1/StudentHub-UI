/* =========================================================
   Profile, Settings, Groups & Friends Event Handlers Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.ProfileSettingsEvents = (() => {
  "use strict";

  const { Config, Store, UI, Services, Modules } = window.StudentHub;
  const { STORAGE_KEYS } = Config;
  const {
    t,
    loc,
    sanitizeText,
    validateUploadFile,
    showToast,
    readImageFileAsDataUrl,
    applyAvatarElement,
    applyCoverElement,
    setButtonLoading,
    setFieldInvalid,
    clearFormValidation
  } = UI;

  function bind(ctx) {
    const s = Store.state;
    const { renderAll, router, applyTheme, applyLanguage } = ctx;

    document.addEventListener("click", async (e) => {
      if (e.target.closest("[data-open-discover-people]")) {
        s.viewingProfileUserId = null;
        s.profileSubTab = "discover";
        router.switchStudentTab("profile");
        return;
      }

      if (e.target.closest("[data-back-my-profile]")) {
        s.viewingProfileUserId = null;
        s.profileSubTab = "posts";
        Modules.Profile.renderProfileView();
        return;
      }

      const openGrpBtn = e.target.closest("[data-open-group-detail]");
      if (openGrpBtn) {
        s.groupsHubMode = "groups";
        s.activeGroupId = Number(openGrpBtn.dataset.openGroupDetail);
        s.activeGroupSubTab = "posts";
        const grp = s.data.groups.find((g) => g.group_id === s.activeGroupId);
        s.groupModPreview = Boolean(grp && grp.isModerator);
        router.switchStudentTab("groups");
        return;
      }

      if (e.target.closest("#back-to-groups-btn")) {
        s.activeGroupId = null;
        Modules.Groups.renderGroupsView();
        return;
      }

      if (e.target.closest("[data-reset-group-filters]")) {
        const searchInput = document.getElementById("global-search-input");
        const clearSearchBtn = document.getElementById("clear-search-btn");
        s.groupCategoryFilter = "all";
        s.searchQuery = "";
        if (searchInput) searchInput.value = "";
        clearSearchBtn?.classList.add("d-none");
        Modules.Groups.renderGroupsView();
        return;
      }

      const grpCatBtn = e.target.closest("[data-group-cat]");
      if (grpCatBtn) {
        s.groupCategoryFilter = grpCatBtn.dataset.groupCat;
        Modules.Groups.renderGroupsView();
        return;
      }

      const grpSubTab = e.target.closest("[data-group-subtab]");
      if (grpSubTab) {
        s.activeGroupSubTab = grpSubTab.dataset.groupSubtab;
        Modules.Groups.renderGroupsView();
        return;
      }

      const modDelBtn = e.target.closest("[data-mod-delete-post]");
      if (modDelBtn) {
        await Services.Feed.deletePost(Number(modDelBtn.dataset.modDeletePost));
        Modules.Groups.renderGroupsView();
        showToast(t("toastGroupPostDeleted"), "warning");
        return;
      }

      const modRoleBtn = e.target.closest("[data-toggle-member-role]");
      if (modRoleBtn) {
        await Services.Groups.toggleMemberRole(s.activeGroupId, Number(modRoleBtn.dataset.toggleMemberRole));
        Modules.Groups.renderGroupsView();
        showToast(t("toastMemberRoleUpdated"), "success");
        return;
      }

      const removeMemBtn = e.target.closest("[data-remove-member]");
      if (removeMemBtn) {
        await Services.Groups.removeMember(s.activeGroupId, Number(removeMemBtn.dataset.removeMember));
        Modules.Groups.renderGroupsView();
        showToast(t("toastMemberRemoved"), "warning");
        return;
      }

      const joinBtn = e.target.closest("[data-toggle-join-group]");
      if (joinBtn) {
        await Services.Groups.toggleJoin(Number(joinBtn.dataset.toggleJoinGroup));
        renderAll();
        return;
      }

      const profSubTab = e.target.closest("[data-profile-subtab]");
      if (profSubTab) {
        s.viewingProfileUserId = null;
        s.profileSubTab = profSubTab.dataset.profileSubtab;
        Modules.Profile.renderProfileView();
        return;
      }

      const peerSubTab = e.target.closest("[data-peer-profile-subtab]");
      if (peerSubTab) {
        s.peerProfileSubTab = peerSubTab.dataset.peerProfileSubtab;
        Modules.Profile.renderProfileView();
        return;
      }

      const sendFriendBtn = e.target.closest("[data-send-friend-req]");
      if (sendFriendBtn) {
        await Services.Profile.sendFriendRequest(Number(sendFriendBtn.dataset.sendFriendReq));
        renderAll();
        showToast(t("toastFriendReqSent"), "success");
        return;
      }

      const cancelFriendBtn = e.target.closest("[data-cancel-friend-req]");
      if (cancelFriendBtn) {
        await Services.Profile.cancelFriendRequest(Number(cancelFriendBtn.dataset.cancelFriendReq));
        renderAll();
        showToast(t("toastFriendReqCanceled"), "secondary");
        return;
      }

      if (e.target.closest("#profile-page-edit-btn") || e.target.closest("#profile-intro-edit-btn")) {
        document.getElementById("open-profile-modal-btn")?.click();
        return;
      }

      const peerProfBtn = e.target.closest("[data-view-peer-profile]");
      if (peerProfBtn) {
        Modules.Profile.openStudentQuickProfile(
          Number(peerProfBtn.dataset.viewPeerProfile),
          router.switchStudentTab
        );
        return;
      }

      const quickProfChatBtn = e.target.closest("[data-quick-prof-chat]");
      if (quickProfChatBtn) {
        const pid = Number(quickProfChatBtn.dataset.quickProfChat);
        bootstrap.Modal.getInstance(document.getElementById("studentQuickProfileModal"))?.hide();
        Modules.Messenger.openFloatingChat(pid, router.switchStudentTab);
        return;
      }

      const unfriendBtn = e.target.closest("[data-unfriend]");
      if (unfriendBtn) {
        await Services.Profile.unfriend(Number(unfriendBtn.dataset.unfriend));
        renderAll();
        showToast(t("toastUnfriended"), "secondary");
        return;
      }

      const blockUserBtn = e.target.closest("[data-block-user]");
      if (blockUserBtn) {
        await Services.Profile.blockUser(Number(blockUserBtn.dataset.blockUser));
        renderAll();
        showToast(t("toastUserBlocked"), "warning");
        return;
      }

      const unblockUserBtn = e.target.closest("[data-unblock-user]");
      if (unblockUserBtn) {
        await Services.Profile.unblockUser(Number(unblockUserBtn.dataset.unblockUser));
        renderAll();
        showToast(t("toastUserUnblocked"), "success");
        return;
      }

      const muteUserBtn = e.target.closest("[data-mute-user]");
      if (muteUserBtn) {
        await Services.Profile.muteUser(Number(muteUserBtn.dataset.muteUser));
        renderAll();
        showToast(t("toastUserMuted"), "info");
        return;
      }

      const unmuteUserBtn = e.target.closest("[data-unmute-user]");
      if (unmuteUserBtn) {
        await Services.Profile.unmuteUser(Number(unmuteUserBtn.dataset.unmuteUser));
        renderAll();
        showToast(t("toastUserUnmuted"), "success");
        return;
      }

      const acceptBtn = e.target.closest("[data-accept-friend]");
      if (acceptBtn) {
        await Services.Profile.acceptFriendRequest(Number(acceptBtn.dataset.acceptFriend));
        renderAll();
        showToast(t("toastFriendAccepted"), "success");
        return;
      }

      const declineBtn = e.target.closest("[data-decline-friend]");
      if (declineBtn) {
        await Services.Profile.declineFriendRequest(Number(declineBtn.dataset.declineFriend));
        renderAll();
        showToast(t("toastFriendDeclined"), "secondary");
        return;
      }

      // Settings Navigation & Instant Theme / Language Actions
      const settingsTabBtn = e.target.closest("[data-settings-subtab]");
      if (settingsTabBtn) {
        s.settingsSubTab = settingsTabBtn.dataset.settingsSubtab;
        Modules.Settings.renderSettingsView();
        return;
      }

      const settingsThemeBtn = e.target.closest("[data-settings-theme]");
      if (settingsThemeBtn) {
        applyTheme(settingsThemeBtn.dataset.settingsTheme);
        Modules.Settings.renderSettingsView();
        return;
      }

      const settingsLangBtn = e.target.closest("[data-settings-lang]");
      if (settingsLangBtn) {
        applyLanguage(settingsLangBtn.dataset.settingsLang);
        return;
      }

      if (e.target.closest("[data-settings-logout]")) {
        Modules.AuthVerification.performLogout(router);
        return;
      }

      if (e.target.closest("#settings-avatar-reset-btn")) {
        const inp = document.getElementById("settings-avatar-input");
        if (inp) inp.value = "";
        Modules.Settings.setAvatarDraft("");
        return;
      }

      if (e.target.closest("#settings-cover-reset-btn")) {
        const inp = document.getElementById("settings-cover-input");
        if (inp) inp.value = "";
        Modules.Settings.setCoverDraft("");
        return;
      }

      const pwdToggleBtn = e.target.closest("[data-toggle-pwd-vis]");
      if (pwdToggleBtn) {
        const input = document.getElementById(pwdToggleBtn.dataset.togglePwdVis);
        const icon = pwdToggleBtn.querySelector("i");
        if (input) {
          const isHidden = input.type === "password";
          input.type = isHidden ? "text" : "password";
          if (icon) icon.className = isHidden ? "bi bi-eye-slash" : "bi bi-eye";
        }
      }
    });

    document.addEventListener("change", (e) => {
      if (e.target.id === "group-mod-preview-toggle") {
        s.groupModPreview = e.target.checked;
        Modules.Groups.renderGroupsView();
        return;
      }

      if (e.target.id === "settings-avatar-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        readImageFileAsDataUrl(file, (dataUrl) => Modules.Settings.setAvatarDraft(dataUrl));
        return;
      }

      if (e.target.id === "settings-cover-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        readImageFileAsDataUrl(file, (dataUrl) => Modules.Settings.setCoverDraft(dataUrl));
        return;
      }

      if (e.target.id === "settings-verif-file-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "image");
        if (!check.ok) {
          setFieldInvalid(e.target, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
        }
      }
    });

    document.addEventListener("submit", async (e) => {
      if (e.target.id === "group-post-form") {
        e.preventDefault();
        const input = document.getElementById("group-post-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const text = sanitizeText(input?.value, 3000);
        if (!text || s.activeGroupId === null) {
          setFieldInvalid(input, t("toastPostEmpty"));
          input?.focus();
          return;
        }
        const u = s.data.currentUser;

        setButtonLoading(submitBtn, true);
        try {
          await Services.Feed.createPost({
            post_id: Date.now(),
            user_id: u.user_id,
            author: u.full_name,
            initials: u.initials,
            avatarColor: u.avatarColor,
            faculty: u.faculty,
            verified: true,
            post_type: "academic",
            visibility: "group",
            group_id: s.activeGroupId,
            createdAt: { ar: "الآن", en: "Just now" },
            content: { ar: text, en: text },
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
          Modules.Groups.renderGroupsView();
          showToast(t("toastPostPublished"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "group-pdf-upload-form") {
        e.preventDefault();
        const fileEl = document.getElementById("group-pdf-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const file = fileEl?.files?.[0];
        if (!file || s.activeGroupId === null) {
          setFieldInvalid(fileEl, t("errPdfFileInvalid"));
          return;
        }
        const check = validateUploadFile(file, "pdf");
        if (!check.ok) {
          setFieldInvalid(fileEl, t(check.errorKey));
          showToast(t(check.errorKey), "warning");
          return;
        }
        const kb = Math.max(1, Math.round(file.size / 1024));
        setButtonLoading(submitBtn, true);
        try {
          await Services.Groups.uploadPdf(
            s.activeGroupId,
            {
              id: Date.now(),
              title: sanitizeText(file.name, 160),
              size: kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`,
              uploader: s.data.currentUser.full_name,
              date: new Date().toISOString().slice(0, 10)
            },
            file
          );
          Modules.Groups.renderGroupsView();
          showToast(t("toastPdfUploaded"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "settings-profile-form") {
        e.preventDefault();
        clearFormValidation(e.target);
        const nameEl = document.getElementById("settings-name-input");
        const facEl = document.getElementById("settings-faculty-input");
        const bioEl = document.getElementById("settings-bio-input");
        const bdEl = document.getElementById("settings-birthdate-input");
        const submitBtn = e.target.querySelector('button[type="submit"]');

        const fullName = sanitizeText(nameEl?.value, 80);
        const faculty = sanitizeText(facEl?.value, 120);
        const bio = sanitizeText(bioEl?.value, 400);

        let valid = true;
        if (fullName.length < 3) {
          setFieldInvalid(nameEl, t("errMinNameLength"));
          valid = false;
        }
        if (!faculty) {
          setFieldInvalid(facEl, t("errRequiredField"));
          valid = false;
        }
        if (!valid) {
          showToast(t("errFormValidationToast"), "warning");
          return;
        }

        const drafts = Modules.Settings.getDrafts();
        setButtonLoading(submitBtn, true);
        try {
          await Services.Profile.updateProfile({
            full_name: fullName,
            faculty,
            bio,
            birth_date: bdEl?.value || "",
            avatarData: drafts.avatarData ?? s.data.currentUser.profile_picture,
            coverData: drafts.coverData ?? s.data.currentUser.cover_picture,
            avatarFile: document.getElementById("settings-avatar-input")?.files?.[0] || null,
            coverFile: document.getElementById("settings-cover-input")?.files?.[0] || null
          });
          Modules.Settings.resetDrafts();
          renderAll();
          showToast(t("toastProfileUpdated"), "success");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "settings-password-form") {
        e.preventDefault();
        clearFormValidation(e.target);
        const curEl = document.getElementById("settings-current-password");
        const newEl = document.getElementById("settings-new-password");
        const confEl = document.getElementById("settings-confirm-password");
        const submitBtn = e.target.querySelector('button[type="submit"]');

        const currentPassword = curEl?.value || "";
        const newPassword = newEl?.value || "";
        const confirmPassword = confEl?.value || "";

        let valid = true;
        if (!currentPassword) {
          setFieldInvalid(curEl, t("errRequiredField"));
          valid = false;
        }
        if (newPassword.length < 8) {
          setFieldInvalid(newEl, t("errPasswordMin8"));
          valid = false;
        } else if (newPassword === currentPassword) {
          setFieldInvalid(newEl, t("errPasswordSameAsCurrent"));
          valid = false;
        }
        if (confirmPassword !== newPassword || !confirmPassword) {
          setFieldInvalid(confEl, t("errPasswordMismatch"));
          valid = false;
        }
        if (!valid) {
          showToast(t("errFormValidationToast"), "warning");
          return;
        }

        setButtonLoading(submitBtn, true);
        try {
          const res = await Services.Auth.changePassword({ currentPassword, newPassword });
          if (res && res.ok === false) {
            setFieldInvalid(curEl, t(res.errorKey || "errWrongCurrentPassword"));
            showToast(t(res.errorKey || "errWrongCurrentPassword"), "danger");
            return;
          }
          e.target.reset();
          showToast(t("toastPasswordChanged"), "success");
        } catch (err) {
          const msg = window.StudentHub.Http?.getFriendlyErrorMessage?.(err, s.lang) || t("errWrongCurrentPassword");
          setFieldInvalid(curEl, msg);
          showToast(msg, "danger");
        } finally {
          setButtonLoading(submitBtn, false);
        }
        return;
      }

      if (e.target.id === "settings-verif-upload-form") {
        e.preventDefault();
        const fileInput = document.getElementById("settings-verif-file-input");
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
            Modules.Settings.renderSettingsView();
            showToast(t("toastVerifResubmitted"), "success");
          } finally {
            setButtonLoading(submitBtn, false);
          }
        });
        return;
      }

      if (e.target.id === "settings-privacy-form") {
        e.preventDefault();
        const prefs = {
          notifyComments: Boolean(document.getElementById("pref-notify-comments")?.checked),
          notifyReactions: Boolean(document.getElementById("pref-notify-reactions")?.checked),
          notifyMessages: Boolean(document.getElementById("pref-notify-messages")?.checked),
          notifyOfficial: Boolean(document.getElementById("pref-notify-official")?.checked),
          privacyProfileScope: document.getElementById("pref-profile-scope")?.value || "campus",
          privacyShowOnline: Boolean(document.getElementById("pref-show-online")?.checked),
          privacyAllowMessages: Boolean(document.getElementById("pref-allow-messages")?.checked),
          privacyShowPostStats: Boolean(document.getElementById("pref-show-post-stats")?.checked)
        };
        s.data.currentUser.preferences = prefs;
        s.data.authorStatsPrivacy = s.data.authorStatsPrivacy || {};
        s.data.authorStatsPrivacy[s.data.currentUser.user_id] = prefs.privacyShowPostStats;
        try {
          localStorage.setItem(STORAGE_KEYS.USER_PREFS, JSON.stringify(prefs));
        } catch (_) {}
        Store.saveState?.();
        showToast(t("toastPrefsSaved"), "success");
      }
    });

    // Profile Edit Modal
    document.getElementById("open-profile-modal-btn")?.addEventListener("click", () => {
      const u = s.data.currentUser;
      s.profileAvatarDraft = u.profile_picture || "";
      s.profileCoverDraft = u.cover_picture || "";

      document.getElementById("profile-name-input").value = loc(u.full_name);
      document.getElementById("profile-faculty-input").value = loc(u.faculty);
      document.getElementById("profile-bio-input").value = loc(u.bio);
      document.getElementById("profile-birthdate-input").value = u.birth_date;
      document.getElementById("profile-avatar-input").value = "";
      document.getElementById("profile-cover-input").value = "";
      clearFormValidation(document.getElementById("profile-edit-form"));

      applyAvatarElement(
        document.getElementById("profile-avatar-preview"),
        loc(u.initials),
        s.profileAvatarDraft
      );
      applyCoverElement(document.getElementById("profile-cover-preview"), s.profileCoverDraft);
      bootstrap.Modal.getOrCreateInstance(document.getElementById("profileModal")).show();
    });

    document.getElementById("profile-avatar-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const check = validateUploadFile(file, "image");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      readImageFileAsDataUrl(file, (dataUrl) => {
        s.profileAvatarDraft = dataUrl;
        applyAvatarElement(
          document.getElementById("profile-avatar-preview"),
          loc(s.data.currentUser.initials),
          dataUrl
        );
      });
    });

    document.getElementById("profile-avatar-reset-btn")?.addEventListener("click", () => {
      s.profileAvatarDraft = "";
      document.getElementById("profile-avatar-input").value = "";
      applyAvatarElement(
        document.getElementById("profile-avatar-preview"),
        loc(s.data.currentUser.initials),
        ""
      );
    });

    document.getElementById("profile-cover-input")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const check = validateUploadFile(file, "image");
      if (!check.ok) {
        showToast(t(check.errorKey), "warning");
        e.target.value = "";
        return;
      }
      readImageFileAsDataUrl(file, (dataUrl) => {
        s.profileCoverDraft = dataUrl;
        applyCoverElement(document.getElementById("profile-cover-preview"), dataUrl);
      });
    });

    document.getElementById("profile-cover-reset-btn")?.addEventListener("click", () => {
      s.profileCoverDraft = "";
      document.getElementById("profile-cover-input").value = "";
      applyCoverElement(document.getElementById("profile-cover-preview"), "");
    });

    document.getElementById("profile-edit-form")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearFormValidation(e.target);
      const nameEl = document.getElementById("profile-name-input");
      const facEl = document.getElementById("profile-faculty-input");
      const submitBtn = e.target.querySelector('button[type="submit"]');
      const fullName = sanitizeText(nameEl.value, 80);
      const faculty = sanitizeText(facEl.value, 120);

      let valid = true;
      if (fullName.length < 3) {
        setFieldInvalid(nameEl, t("errMinNameLength"));
        valid = false;
      }
      if (!faculty) {
        setFieldInvalid(facEl, t("errRequiredField"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      setButtonLoading(submitBtn, true);
      try {
        await Services.Profile.updateProfile({
          full_name: fullName,
          faculty,
          bio: sanitizeText(document.getElementById("profile-bio-input").value, 400),
          birth_date: document.getElementById("profile-birthdate-input").value,
          avatarData: s.profileAvatarDraft,
          coverData: s.profileCoverDraft,
          avatarFile: document.getElementById("profile-avatar-input").files?.[0] || null,
          coverFile: document.getElementById("profile-cover-input").files?.[0] || null
        });
        bootstrap.Modal.getInstance(document.getElementById("profileModal"))?.hide();
        renderAll();
        showToast(t("toastProfileUpdated"), "success");
      } finally {
        setButtonLoading(submitBtn, false);
      }
    });
  }

  return { bind };
})();
