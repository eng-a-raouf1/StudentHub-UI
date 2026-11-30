/* =========================================================
   Messenger & Real-Time Chat API Service
   Endpoints:
   - GET  /conversations
   - POST /conversations/:peerId/read
   - POST /conversations/:peerId/messages (multipart for voice/video/file)
   - POST /messages/:msgId/react
   - WS   ws://.../ws (Real-Time events: message.created, user.typing)
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Chat = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();
  let socket = null;
  let reconnectTimer = null;
  let reconnectAttempts = 0;
  let intentionalClose = false;
  let realtimeStatus = "disconnected"; // "connected" | "connecting" | "reconnecting" | "disconnected"
  const MAX_RECONNECT_DELAY_MS = 30000;
  const BASE_RECONNECT_DELAY_MS = 1000;

  async function fetchMessages(peerId, { cursor = null, limit = 20 } = {}) {
    if (!cfg().USE_MOCK_API) {
      const params = new URLSearchParams();
      if (cursor !== null && cursor !== undefined) params.set("cursor", String(cursor));
      params.set("limit", String(limit));
      return http().get(`/conversations/${peerId}/messages?${params.toString()}`);
    }
    const msgs = store().data.conversations[peerId] || [];
    let endIdx = msgs.length;
    if (cursor !== null && cursor !== undefined) {
      const idx = msgs.findIndex((m, i) => String(m.id || i) === String(cursor));
      if (idx !== -1) endIdx = idx;
    }
    const startIdx = Math.max(0, endIdx - limit);
    const items = msgs.slice(startIdx, endIdx);
    const hasMore = startIdx > 0;
    const nextCursor = hasMore && items.length ? String(items[0].id || startIdx) : null;
    return { items, nextCursor, hasMore };
  }

  function markConversationRead(peerId) {
    if (!cfg().USE_MOCK_API) {
      http().post(`/conversations/${peerId}/read`).catch(() => {});
    }
    const msgs = store().data.conversations[peerId] || [];
    let changed = false;
    msgs.forEach((m) => {
      if (m.sender === "peer" && !m.is_read) {
        m.is_read = true;
        changed = true;
      }
    });
    if (changed) persist();
  }

  async function dispatchMessage(peerId, messageObj) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      if (messageObj.text) fd.append("text", messageObj.text.ar || messageObj.text.en || "");
      if (messageObj.attachment?.file) fd.append("file", messageObj.attachment.file);
      if (messageObj.attachment?.blob) fd.append("voice", messageObj.attachment.blob, "voice.webm");
      if (messageObj.sharedPost) fd.append("shared_post", JSON.stringify(messageObj.sharedPost));
      return http().upload(`/conversations/${peerId}/messages`, fd);
    }

    const s = store();
    if (!s.data.conversations[peerId]) s.data.conversations[peerId] = [];
    s.data.conversations[peerId].push(messageObj);
    persist();
    return messageObj;
  }

  function getRealtimeStatus() {
    return realtimeStatus;
  }

  function disconnectRealtime() {
    intentionalClose = true;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (socket) {
      try {
        socket.close();
      } catch (_) {}
      socket = null;
    }
    realtimeStatus = "disconnected";
  }

  function connectRealtime(onEvent, onStatusChange) {
    if (cfg().USE_MOCK_API || !window.WebSocket) return null;
    intentionalClose = false;
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const setStatus = (st) => {
      realtimeStatus = st;
      onStatusChange?.(st);
    };

    try {
      setStatus(reconnectAttempts > 0 ? "reconnecting" : "connecting");
      const token = http().getToken();
      const wsUrl = token && cfg().AUTH_MODE === "bearer"
        ? `${cfg().WS_URL}?token=${encodeURIComponent(token)}`
        : cfg().WS_URL;

      socket = new WebSocket(wsUrl);

      socket.onopen = () => {
        reconnectAttempts = 0;
        setStatus("connected");
      };

      socket.onmessage = (ev) => {
        try {
          onEvent?.(JSON.parse(ev.data));
        } catch (_) {}
      };

      socket.onerror = () => {
        // Error will trigger onclose which handles backoff reconnection
      };

      socket.onclose = () => {
        socket = null;
        if (intentionalClose) {
          setStatus("disconnected");
          return;
        }
        // Exponential backoff with jitter: min(30s, 1s * 2^attempt) + random jitter
        const expDelay = Math.min(
          MAX_RECONNECT_DELAY_MS,
          BASE_RECONNECT_DELAY_MS * Math.pow(2, reconnectAttempts)
        );
        const jitter = Math.floor(Math.random() * 500);
        const delayMs = expDelay + jitter;
        reconnectAttempts += 1;
        setStatus("reconnecting");

        reconnectTimer = setTimeout(() => {
          if (!intentionalClose) connectRealtime(onEvent, onStatusChange);
        }, delayMs);
      };

      return socket;
    } catch (_) {
      setStatus("disconnected");
      return null;
    }
  }

  return {
    fetchMessages,
    markConversationRead,
    dispatchMessage,
    connectRealtime,
    disconnectRealtime,
    getRealtimeStatus
  };
})();
