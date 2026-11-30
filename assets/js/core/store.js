/* =========================================================
   StudentHub Central State Store
   Single Source of Truth with Persistent Cross-Page Storage
   ========================================================= */

window.StudentHub = window.StudentHub || {};

window.StudentHub.Store = (() => {
  "use strict";

  const { STORAGE_KEYS } = window.StudentHub.Config;

  const loadJsonStorage = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  };

  const rebuildFriendsForUser = (data, userId) => {
    if (!data || !userId) return;
    const graph = data.friendshipsGraph || {};
    const dir = data.studentDirectory || [];
    const ids = Array.isArray(graph[userId]) ? graph[userId] : null;
    if (!ids) {
      data.friends = (data.friends || []).filter((f) => f.user_id !== userId);
      return;
    }
    const existingById = new Map((data.friends || []).map((f) => [f.user_id, f]));
    data.friends = ids
      .filter((id) => id !== userId)
      .map((id) => {
        const existing = existingById.get(id);
        const entry = dir.find((p) => p.user_id === id);
        if (!entry) return existing || null;
        return {
          user_id: entry.user_id,
          name: entry.full_name,
          initials: entry.initials,
          avatarColor: entry.avatarColor,
          faculty: entry.faculty,
          online: existing ? existing.online : Boolean(entry.online)
        };
      })
      .filter(Boolean);
  };

  const createInitialData = () => {
    const savedDb = loadJsonStorage(STORAGE_KEYS.MOCK_DB, null);
    const fresh = typeof window.StudentHub.MockData === "function"
      ? window.StudentHub.MockData()
      : {
          currentUser: { user_id: 0, full_name: { ar: "", en: "" }, preferences: { privacyShowPostStats: true } },
          posts: [],
          friends: [],
          conversations: {},
          authAccounts: [],
          verificationsQueue: [],
          reportsQueue: [],
          officialAnnouncements: [],
          managedUsers: [],
          studentDirectory: [],
          friendshipsGraph: {}
        };
    const data = savedDb && savedDb.currentUser && Array.isArray(savedDb.posts)
      ? savedDb
      : fresh;

    if (!Array.isArray(data.studentDirectory)) data.studentDirectory = fresh.studentDirectory || [];
    if (!data.friendshipsGraph || typeof data.friendshipsGraph !== "object") {
      data.friendshipsGraph = fresh.friendshipsGraph || {};
    }
    if (!Array.isArray(data.sentFriendRequests)) data.sentFriendRequests = [];
    if (!data.authorStatsPrivacy || typeof data.authorStatsPrivacy !== "object") {
      data.authorStatsPrivacy = {};
    }

    const savedPrefs = loadJsonStorage(STORAGE_KEYS.USER_PREFS, null);
    if (savedPrefs && typeof savedPrefs === "object") {
      data.currentUser.preferences = { ...data.currentUser.preferences, ...savedPrefs };
    }
    if (typeof data.currentUser.preferences.privacyShowPostStats !== "boolean") {
      data.currentUser.preferences.privacyShowPostStats = true;
    }
    data.authorStatsPrivacy[data.currentUser.user_id] =
      data.currentUser.preferences.privacyShowPostStats !== false;

    return data;
  };

  const hydrateUserFromSession = (data, sess) => {
    if (!sess || !sess.isAuthenticated || !sess.userId) return;
    if (data.currentUser.user_id === sess.userId) {
      if (sess.role) data.currentUser.role = sess.role;
      if (sess.verification_status) data.currentUser.verification_status = sess.verification_status;
      return;
    }
    const acct = (data.authAccounts || []).find((a) => a.user_id === sess.userId);
    if (!acct) return;
    const u = data.currentUser;
    u.user_id = acct.user_id;
    u.email = acct.email;
    u.role = acct.role || sess.role || "student";
    u.full_name = acct.full_name;
    u.initials = acct.initials;
    u.faculty = acct.faculty;
    if (acct.bio) u.bio = acct.bio;
    if (acct.birth_date) u.birth_date = acct.birth_date;
    u.avatarColor = acct.avatarColor || u.avatarColor;
    const verifRecord = (data.verificationsQueue || []).find((v) => v.user_id === acct.user_id);
    u.verification_status =
      verifRecord?.status || acct.verification_status || sess.verification_status || (u.role === "admin" ? "approved" : "pending");
    u.rejection_reason = verifRecord?.rejectionReason || acct.rejection_reason || "";
    rebuildFriendsForUser(data, acct.user_id);
  };

  const createInitialState = () => {
    const sess = loadJsonStorage(STORAGE_KEYS.SESSION, null);
    const data = createInitialData();
    hydrateUserFromSession(data, sess);
    const isAuth = Boolean(sess && sess.isAuthenticated);
    return {
      lang: localStorage.getItem(STORAGE_KEYS.LANG) || "ar",
      theme: localStorage.getItem(STORAGE_KEYS.THEME) || "light",
      isAuthenticated: isAuth,
      pageName: document?.documentElement?.getAttribute?.("data-sh-page") || "student",
      roleView: document?.documentElement?.getAttribute?.("data-sh-page") || "student",
      studentTab: "feed", // "feed" | "groups" | "profile" | "chat" | "settings"
      settingsSubTab: "appearance", // "appearance" | "account" | "privacy"
      feedScope: "all", // "all" | "saved" | "mine"
      postTypeFilter: "all",
      selectedGroupId: null,
      groupCategoryFilter: "all",
      activeGroupId: null,
      activeGroupSubTab: "posts",
      groupModPreview: false,
      profileSubTab: "posts",
      viewingProfileUserId: null,
      peerProfileSubTab: "posts",
      activeChatPeerId: 102,
      mobileShowChat: false,
      chatFilter: "all",
      showChatInfoPanel: true,
      chatSearchQuery: "",
      pendingChatAttachment: null,
      floatingPendingAttachments: {},
      openFloatingChats: [],
      minimizedChatHeads: [],
      mutedPeerIds: new Set(),
      typingPeerIds: new Set(),
      activeEmojiTarget: null,
      recentEmojis: loadJsonStorage(STORAGE_KEYS.RECENT_EMOJIS, ["👍", "❤️", "😂", "🎓", "📚", "🔥", "💡", "👏"]),
      voiceRecState: null,
      playingVoiceKey: null,
      playingVoiceAudio: null,
      playingVoiceTimeout: null,
      playingVoiceInterval: null,
      activeCallState: null,
      composerAttachment: null,
      activeStoryIndex: 0,
      profileAvatarDraft: "",
      profileCoverDraft: "",
      searchQuery: "",
      openCommentPostIds: new Set([1001]),
      data
    };
  };

  const state = createInitialState();

  function saveState() {
    try {
      const u = state.data.currentUser;
      const verifMatch = (state.data.verificationsQueue || []).find((v) => v.user_id === u.user_id);
      if (verifMatch && u.role !== "admin") {
        u.verification_status = verifMatch.status;
        u.rejection_reason = verifMatch.rejectionReason || u.rejection_reason || "";
      }
      state.data.authorStatsPrivacy = state.data.authorStatsPrivacy || {};
      state.data.authorStatsPrivacy[u.user_id] = u.preferences?.privacyShowPostStats !== false;

      localStorage.setItem(
        STORAGE_KEYS.SESSION,
        JSON.stringify({
          isAuthenticated: Boolean(state.isAuthenticated),
          userId: u.user_id,
          role: u.role || "student",
          verification_status: u.verification_status || "pending"
        })
      );

      // Strip transient File/Blob objects before serializing mock DB
      const dbCopy = JSON.parse(
        JSON.stringify(state.data, (k, v) => (k === "file" || k === "blob" ? undefined : v))
      );
      localStorage.setItem(STORAGE_KEYS.MOCK_DB, JSON.stringify(dbCopy));
    } catch (_) {}
  }

  function resetData() {
    try {
      localStorage.removeItem(STORAGE_KEYS.MOCK_DB);
      localStorage.removeItem(STORAGE_KEYS.USER_PREFS);
    } catch (_) {}
    state.data = window.StudentHub.MockData();
    state.selectedGroupId = null;
    state.activeGroupId = null;
    state.feedScope = "all";
    state.postTypeFilter = "all";
    state.settingsSubTab = "appearance";
    state.profileSubTab = "posts";
    state.viewingProfileUserId = null;
    state.peerProfileSubTab = "posts";
    state.searchQuery = "";
    state.pendingChatAttachment = null;
    state.floatingPendingAttachments = {};
    state.openFloatingChats = [];
    state.minimizedChatHeads = [];
    state.composerAttachment = null;
    saveState();
  }

  return { state, saveState, resetData, rebuildFriendsForUser };
})();
