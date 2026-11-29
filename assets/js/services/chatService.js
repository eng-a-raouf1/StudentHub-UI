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

  function connectRealtime(onEvent) {
    if (cfg().USE_MOCK_API || !window.WebSocket) return null;
    try {
      const token = http().getToken();
      const wsUrl = token ? `${cfg().WS_URL}?token=${encodeURIComponent(token)}` : cfg().WS_URL;
      socket = new WebSocket(wsUrl);
      socket.onmessage = (ev) => {
        try {
          onEvent?.(JSON.parse(ev.data));
        } catch (_) {}
      };
      return socket;
    } catch (_) {
      return null;
    }
  }

  return { markConversationRead, dispatchMessage, connectRealtime };
})();
