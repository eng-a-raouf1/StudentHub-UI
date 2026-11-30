/* =========================================================
   StudentHub HTTP Client (Fetch Wrapper for Backend REST APIs)
   Handles JWT Bearer / httpOnly Cookie Auth, FormData uploads,
   Timeout, Retry with Backoff, Language header, and Friendly Errors.
   ========================================================= */

window.StudentHub = window.StudentHub || {};

window.StudentHub.Http = (() => {
  "use strict";

  const DEFAULT_TIMEOUT_MS = 12000;
  const DEFAULT_GET_RETRIES = 2;

  const getToken = () => {
    const key = window.StudentHub.Config.STORAGE_KEYS.TOKEN;
    return localStorage.getItem(key) || sessionStorage.getItem(key) || null;
  };

  const setToken = (token, remember = true) => {
    const key = window.StudentHub.Config.STORAGE_KEYS.TOKEN;
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
    if (token) {
      (remember ? localStorage : sessionStorage).setItem(key, token);
    }
  };

  function getFriendlyErrorMessage(err, lang = "ar") {
    const isEn = lang === "en";
    if (!err) return isEn ? "An unexpected error occurred." : "حدث خطأ غير متوقع.";

    if (err.name === "AbortError" || err.isTimeout) {
      return isEn
        ? "Request timed out. Please check your connection and try again."
        : "انتهت مهلة الاتصال بالخادم، يرجى التحقق من الإنترنت والمحاولة مرة أخرى.";
    }

    if (err.name === "TypeError" && !err.status) {
      return isEn
        ? "Network error. Please verify your internet connection."
        : "تعذر الاتصال بالشبكة، يرجى التأكد من اتصالك بالإنترنت.";
    }

    const status = err.status;
    if (status === 401) {
      return isEn ? "Session expired. Please sign in again." : "انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.";
    }
    if (status === 403) {
      return isEn ? "You do not have permission to perform this action." : "ليس لديك صلاحية للقيام بهذا الإجراء.";
    }
    if (status === 404) {
      return isEn ? "Requested resource was not found." : "المحتوى المطلوب غير موجود.";
    }
    if (status === 429) {
      return isEn ? "Too many requests. Please wait a moment." : "تم إرسال طلبات كثيرة جداً، يرجى الانتظار قليلاً.";
    }
    if (status >= 500) {
      return isEn ? "Server error occurred. Please try again later." : "حدث خطأ مؤقت في الخادم، يرجى المحاولة لاحقاً.";
    }

    return err.payload?.message || err.message || (isEn ? "Request failed." : "فشل تنفيذ الطلب.");
  }

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  async function request(
    endpoint,
    {
      method = "GET",
      body = null,
      headers = {},
      isFormData = false,
      credentials = null,
      timeoutMs = DEFAULT_TIMEOUT_MS,
      retries = method === "GET" ? DEFAULT_GET_RETRIES : 0
    } = {}
  ) {
    const cfg = window.StudentHub.Config;
    const url = endpoint.startsWith("http") ? endpoint : `${cfg.API_BASE_URL}${endpoint}`;
    const token = getToken();
    const lang = window.StudentHub.Store?.state?.lang || "ar";

    const reqHeaders = {
      Accept: "application/json",
      "Accept-Language": lang,
      ...headers
    };

    const authMode = cfg.AUTH_MODE || "cookie";
    if (token && (authMode === "bearer" || !authMode)) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }

    if (!isFormData && body && !(body instanceof FormData)) {
      reqHeaders["Content-Type"] = "application/json";
    }

    const effectiveCredentials = credentials || cfg.CREDENTIALS_MODE || "include";
    let lastError = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timerId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

      try {
        const res = await fetch(url, {
          method,
          headers: reqHeaders,
          credentials: effectiveCredentials,
          signal: controller ? controller.signal : undefined,
          body: isFormData || body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
        });

        if (timerId) clearTimeout(timerId);

        if (res.status === 401 && typeof window.StudentHub.onUnauthorized === "function") {
          setToken(null);
          window.StudentHub.onUnauthorized();
        }

        const contentType = res.headers.get("content-type") || "";
        const payload = contentType.includes("application/json") ? await res.json() : await res.text();

        if (!res.ok) {
          const err = new Error(payload?.message || `HTTP ${res.status}`);
          err.status = res.status;
          err.payload = payload;
          err.userMessage = getFriendlyErrorMessage(err, lang);
          throw err;
        }

        return payload;
      } catch (err) {
        if (timerId) clearTimeout(timerId);
        if (err.name === "AbortError") err.isTimeout = true;
        err.userMessage = err.userMessage || getFriendlyErrorMessage(err, lang);
        lastError = err;

        // Only retry on network error, timeout, or 5xx server error (never retry 4xx client errors)
        const isRetryable = !err.status || err.status >= 500 || err.isTimeout;
        if (attempt < retries && isRetryable) {
          const backoffMs = 500 * Math.pow(2, attempt);
          await sleep(backoffMs);
          continue;
        }
        throw lastError;
      }
    }
  }

  return {
    getToken,
    setToken,
    getFriendlyErrorMessage,
    request,
    get: (endpoint, options = {}) => request(endpoint, { method: "GET", ...options }),
    post: (endpoint, body, options = {}) => request(endpoint, { method: "POST", body, ...options }),
    patch: (endpoint, body, options = {}) => request(endpoint, { method: "PATCH", body, ...options }),
    put: (endpoint, body, options = {}) => request(endpoint, { method: "PUT", body, ...options }),
    delete: (endpoint, options = {}) => request(endpoint, { method: "DELETE", ...options }),
    upload: (endpoint, formData, method = "POST", options = {}) =>
      request(endpoint, { method, body: formData, isFormData: true, ...options })
  };
})();
