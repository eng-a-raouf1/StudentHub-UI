/* =========================================================
   StudentHub HTTP Client (Fetch Wrapper for Backend REST APIs)
   Handles JWT Bearer Auth, FormData uploads, Language header,
   and structured API error parsing.
   ========================================================= */

window.StudentHub = window.StudentHub || {};

window.StudentHub.Http = (() => {
  "use strict";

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

  async function request(endpoint, { method = "GET", body = null, headers = {}, isFormData = false, credentials = null } = {}) {
    const cfg = window.StudentHub.Config;
    const url = endpoint.startsWith("http") ? endpoint : `${cfg.API_BASE_URL}${endpoint}`;
    const token = getToken();
    const lang = window.StudentHub.Store?.state?.lang || "ar";

    const reqHeaders = {
      Accept: "application/json",
      "Accept-Language": lang,
      ...headers
    };

    // Attach Bearer token if bearer mode is configured (or if cookie mode is off and token exists)
    const authMode = cfg.AUTH_MODE || "cookie";
    if (token && (authMode === "bearer" || !authMode)) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }

    if (!isFormData && body && !(body instanceof FormData)) {
      reqHeaders["Content-Type"] = "application/json";
    }

    // Determine credentials mode: default to configured CREDENTIALS_MODE ('include' for httpOnly cookies)
    const effectiveCredentials = credentials || cfg.CREDENTIALS_MODE || "include";

    const res = await fetch(url, {
      method,
      headers: reqHeaders,
      credentials: effectiveCredentials,
      body: isFormData || body instanceof FormData ? body : body ? JSON.stringify(body) : undefined
    });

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
      throw err;
    }

    return payload;
  }

  return {
    getToken,
    setToken,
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
