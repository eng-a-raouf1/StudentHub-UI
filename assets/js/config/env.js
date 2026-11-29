/* =========================================================
   StudentHub Environment & Backend Integration Configuration
   ---------------------------------------------------------
   BACKEND HANDOFF INSTRUCTIONS:
   1. Set USE_MOCK_API = false when connecting live REST API.
   2. Point API_BASE_URL to your backend base path (Laravel/Node/Django/etc.).
   3. Point WS_URL to your WebSocket / Socket.io endpoint for real-time Messenger.
   ========================================================= */

window.StudentHub = window.StudentHub || {};

window.StudentHub.Config = {
  APP_NAME: "StudentHub",
  USE_MOCK_API: true, // Flip to `false` to route all Services through live HTTP API
  API_BASE_URL: "http://localhost:8000/api/v1",
  WS_URL: "ws://localhost:8000/ws",

  /* Auth & Security Configuration */
  // AUTH_MODE: "cookie" (transfers JWT via secure httpOnly cookies with credentials: 'include')
  //         or "bearer" (transfers JWT via Authorization: Bearer <token> header)
  AUTH_MODE: "cookie",
  // CREDENTIALS_MODE: Fetch credentials policy ('include' | 'same-origin' | 'omit')
  CREDENTIALS_MODE: "include",

  STORAGE_KEYS: {
    LANG: "sh_lang",
    THEME: "sh_theme",
    TOKEN: "sh_access_token",
    SESSION: "sh_session",
    MOCK_DB: "sh_mock_db_v4",
    RECENT_EMOJIS: "sh_recent_emojis",
    USER_PREFS: "sh_user_prefs"
  },
  ROUTES: {
    LOGIN: "login.html",
    REGISTER: "register.html",
    VERIFICATION: "verification-status.html",
    STUDENT: "index.html",
    ADMIN: "admin.html"
  },
  CDN: {
    BOOTSTRAP_RTL: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css",
    BOOTSTRAP_LTR: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css"
  },
  REACTION_MAP: {
    like: { emoji: "👍", labelKey: "reactLike", cls: "liked" },
    love: { emoji: "❤️", labelKey: "reactLove", cls: "reaction-love" },
    haha: { emoji: "😂", labelKey: "reactHaha", cls: "reaction-haha" },
    insightful: { emoji: "💡", labelKey: "reactInsightful", cls: "reaction-insightful" },
    clap: { emoji: "👏", labelKey: "reactClap", cls: "liked" },
    fire: { emoji: "🔥", labelKey: "reactFire", cls: "reaction-fire" }
  }
};
