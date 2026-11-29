/* =========================================================
   StudentHub Central State Store
   Single Source of Truth for UI & Domain State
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

  const createInitialData = () => {
    const data = window.StudentHub.MockData();
    const savedPrefs = loadJsonStorage(STORAGE_KEYS.USER_PREFS, null);
    if (savedPrefs && typeof savedPrefs === "object") {
      data.currentUser.preferences = { ...data.currentUser.preferences, ...savedPrefs };
    }
    return data;
  };

  const createInitialState = () => ({
    lang: localStorage.getItem(STORAGE_KEYS.LANG) || "ar",
    theme: localStorage.getItem(STORAGE_KEYS.THEME) || "light",
    isAuthenticated: true,
    roleView: "student", // "student" | "verification" | "admin"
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
    activeCallState: null,
    composerAttachment: null,
    activeStoryIndex: 0,
    profileAvatarDraft: "",
    profileCoverDraft: "",
    searchQuery: "",
    openCommentPostIds: new Set([1001]),
    data: createInitialData()
  });

  const state = createInitialState();

  function resetData() {
    state.data = createInitialData();
    state.selectedGroupId = null;
    state.activeGroupId = null;
    state.feedScope = "all";
    state.postTypeFilter = "all";
    state.settingsSubTab = "appearance";
    state.searchQuery = "";
    state.pendingChatAttachment = null;
    state.floatingPendingAttachments = {};
    state.openFloatingChats = [];
    state.minimizedChatHeads = [];
    state.composerAttachment = null;
  }

  return { state, resetData };
})();
