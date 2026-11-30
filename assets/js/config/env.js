/* =========================================================
   StudentHub Environment & Backend Integration Configuration
   ---------------------------------------------------------
   BACKEND HANDOFF INSTRUCTIONS:
   1. In production, USE_MOCK_API defaults to false.
      - API_BASE_URL resolves to "/api/v1" (or your custom API gateway).
      - WS_URL resolves to the current host's secure WebSocket endpoint (wss://host/ws).
      - mockData.js is NEVER loaded in production, keeping test data completely out of runtime.
   2. In development (localhost/127.0.0.1 or ?env=dev), USE_MOCK_API defaults to true.
      - mockData.js is loaded dynamically/lazily only when USE_MOCK_API is true.
   ========================================================= */

(function () {
  "use strict";

  window.StudentHub = window.StudentHub || {};

  // Environment detection
  const isLocalhost = Boolean(
    typeof window !== "undefined" &&
      window.location &&
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1" ||
        window.location.hostname.endsWith(".local") ||
        window.location.hostname.endsWith(".github.io") ||
        window.location.protocol === "file:")
  );

  const urlParams =
    typeof window !== "undefined" && window.location && window.location.search
      ? new URLSearchParams(window.location.search)
      : null;

  const urlEnv = urlParams ? urlParams.get("env") : null;
  const storedEnv = typeof localStorage !== "undefined" ? localStorage.getItem("sh_env") : null;
  const forcedEnv = window.__SH_ENV__ || urlEnv || storedEnv;
  const currentEnv =
    forcedEnv === "prod" || forcedEnv === "production"
      ? "production"
      : forcedEnv === "dev" || forcedEnv === "development"
        ? "development"
        : isLocalhost
          ? "development"
          : "production";

  const host = typeof window !== "undefined" && window.location ? window.location.host : "localhost:8000";
  const isHttps = typeof window !== "undefined" && window.location && window.location.protocol === "https:";

  // Environment configurations
  const ENV_CONFIGS = {
    development: {
      USE_MOCK_API: true,
      API_BASE_URL: "http://localhost:8000/api/v1",
      WS_URL: "ws://localhost:8000/ws",
      AUTH_MODE: "cookie",
      CREDENTIALS_MODE: "include"
    },
    production: {
      USE_MOCK_API: false,
      API_BASE_URL: "/api/v1",
      WS_URL: isHttps ? `wss://${host}/ws` : `ws://${host}/ws`,
      AUTH_MODE: "cookie",
      CREDENTIALS_MODE: "include"
    }
  };

  const activeEnvConfig = ENV_CONFIGS[currentEnv] || ENV_CONFIGS.development;

  window.StudentHub.Config = {
    APP_NAME: "StudentHub",
    ENV: currentEnv,
    IS_DEV: currentEnv === "development",
    USE_MOCK_API: activeEnvConfig.USE_MOCK_API,
    API_BASE_URL: activeEnvConfig.API_BASE_URL,
    WS_URL: activeEnvConfig.WS_URL,
    AUTH_MODE: activeEnvConfig.AUTH_MODE,
    CREDENTIALS_MODE: activeEnvConfig.CREDENTIALS_MODE,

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
      FORGOT_PASSWORD: "forgot-password.html",
      VERIFICATION: "verification-status.html",
      STUDENT: "index.html",
      ADMIN: "admin.html"
    },
    CDN: {
      BOOTSTRAP_RTL: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.rtl.min.css",
      BOOTSTRAP_RTL_SRI: "sha384-dpuaG1suU0eT09tx5plTaGMLBsfDLzUCCUXOY2j/LSvXYuG6Bqs43ALlhIqAJVRb",
      BOOTSTRAP_LTR: "https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css",
      BOOTSTRAP_LTR_SRI: "sha384-QWTKZyjpPEjISv5WaRU9OFeRpok6YctnYmDr5pNlyT2bRjXh0JMhjY6hW+ALEwIH"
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

  // Lazy-load mockData.js ONLY if USE_MOCK_API is true
  if (window.StudentHub.Config.USE_MOCK_API && typeof document !== "undefined") {
    if (typeof window.StudentHub.MockData !== "function") {
      document.write('<script src="assets/js/data/mockData.js"><\/script>');
    }
  }
})();
