/* =========================================================
   Messenger Split View, Mobile Fullscreen Chat, Floating Popups,
   Voice Recorder/Player & Audio/Video Study Calls Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Messenger = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor, showToast, getUnreadCountForPeer, getLastMsgPreview } =
    window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();
  const chatService = () => window.StudentHub.Services.Chat;

  function formatMmSs(totalSeconds) {
    const clean = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const mm = Math.floor(clean / 60);
    const ss = String(clean % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function parseDurationSeconds(sizeLabel, fallback = 4) {
    const m = String(sizeLabel || "").match(/(\d+):(\d+)/);
    if (!m) return fallback;
    return Math.max(1, Number(m[1]) * 60 + Number(m[2]));
  }

  function pickSupportedAudioMime() {
    if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
      return "";
    }
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/ogg"
    ];
    return candidates.find((m) => MediaRecorder.isTypeSupported(m)) || "";
  }

  function createPlayableToneWavDataUrl(durationSec = 2) {
    try {
      const sampleRate = 4000;
      const clampedSec = Math.max(1, Math.min(12, Math.round(durationSec)));
      const numSamples = sampleRate * clampedSec;
      const buffer = new ArrayBuffer(44 + numSamples);
      const view = new DataView(buffer);

      const writeStr = (offset, str) => {
        for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
      };

      writeStr(0, "RIFF");
      view.setUint32(4, 36 + numSamples, true);
      writeStr(8, "WAVE");
      writeStr(12, "fmt ");
      view.setUint32(16, 16, true); // PCM
      view.setUint16(20, 1, true); // Linear PCM
      view.setUint16(22, 1, true); // Mono
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate, true);
      view.setUint16(32, 1, true);
      view.setUint16(34, 8, true); // 8-bit unsigned
      writeStr(36, "data");
      view.setUint32(40, numSamples, true);

      // Gentle soft notification chime at start followed by quiet waveform frame
      const toneSamples = Math.min(numSamples, Math.floor(sampleRate * 0.25));
      for (let i = 0; i < numSamples; i += 1) {
        let sample = 128;
        if (i < toneSamples) {
          const env = 1 - i / toneSamples;
          sample = Math.round(128 + Math.sin((2 * Math.PI * 520 * i) / sampleRate) * 18 * env);
        }
        view.setUint8(44 + i, sample);
      }

      const bytes = new Uint8Array(buffer);
      let bin = "";
      for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
      if (typeof btoa === "function") {
        return `data:audio/wav;base64,${btoa(bin)}`;
      }
      return null;
    } catch (_) {
      return null;
    }
  }

  function blobToAudioDataUrl(blob, callback) {
    if (!blob) {
      callback(null);
      return;
    }
    if (blob.size <= 1200 * 1024 && typeof FileReader !== "undefined") {
      const reader = new FileReader();
      reader.onload = () => callback(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => {
        try {
          callback(URL.createObjectURL(blob));
        } catch (_) {
          callback(null);
        }
      };
      reader.readAsDataURL(blob);
    } else {
      try {
        callback(URL.createObjectURL(blob));
      } catch (_) {
        callback(null);
      }
    }
  }

  function renderSharedMediaHtml(peerId) {
    const msgs = store().data.conversations[peerId] || [];
    const withAtt = msgs.filter((m) => m.attachment);
    if (!withAtt.length) {
      return `<div class="x-small text-body-secondary py-2">${escapeHtml(t("noSharedMediaYet"))}</div>`;
    }
    return `
      <div class="d-flex flex-column gap-2">
        ${withAtt
          .slice(-6)
          .reverse()
          .map((m) => {
            const att = m.attachment;
            const icon =
              att.type === "voice"
                ? "bi-mic-fill text-primary"
                : att.type === "video"
                ? "bi-camera-video-fill text-info"
                : att.type === "image"
                ? "bi-image-fill text-success"
                : "bi-file-earmark-text-fill text-danger";
            return `
            <div class="d-flex align-items-center gap-2 p-2 rounded-3 bg-body-tertiary border sh-attach-card">
              <i class="bi ${icon} flex-shrink-0"></i>
              <div class="overflow-hidden flex-grow-1 min-w-0">
                <div class="x-small fw-semibold sh-break-filename">${escapeHtml(att.name)}</div>
                <div class="x-small text-body-secondary" dir="ltr">${escapeHtml(att.size || "")}</div>
              </div>
            </div>`;
          })
          .join("")}
      </div>`;
  }

  function renderChatMessagesHtml(peerId, messages, peerObj) {
    const s = store();
    const isTyping = s.typingPeerIds.has(peerId);

    let lastReadMyIdx = -1;
    messages.forEach((m, i) => {
      if (m.sender === "me" && m.is_read) lastReadMyIdx = i;
    });

    const html = messages
      .map((m, idx) => {
        const isMe = m.sender === "me";
        const voiceKey = `${peerId}:${idx}`;
        const isPlayingVoice = s.playingVoiceKey === voiceKey;

        let bodyHtml = "";
        if (m.attachment) {
          const att = m.attachment;
          if (att.type === "voice") {
            const durText = att.size || "0:04";
            const bars = [9, 15, 7, 17, 11, 18, 9, 15, 11, 16, 12, 8]
              .map((h) => `<span style="height:${h}px"></span>`)
              .join("");
            bodyHtml += `
              <div class="sh-voice-player ${isPlayingVoice ? "playing" : ""}" data-voice-wrap="${voiceKey}">
                <button type="button" class="sh-voice-play-btn" data-toggle-voice="${voiceKey}" aria-label="${escapeHtml(
              t("voiceNoteLabel")
            )}">
                  <i class="bi ${isPlayingVoice ? "bi-pause-fill" : "bi-play-fill"}"></i>
                </button>
                <div class="sh-voice-wave-bars">${bars}</div>
                <span class="sh-voice-timer x-small font-monospace fw-semibold opacity-90" dir="ltr" data-voice-timer="${voiceKey}" data-orig-duration="${escapeHtml(
              durText
            )}">${escapeHtml(durText)}</span>
              </div>`;
          } else if (att.type === "video") {
            const safeAttUrl = sanitizeUrl(att.url);
            if (safeAttUrl) {
              bodyHtml += `<video src="${escapeHtml(safeAttUrl)}" class="sh-chat-video-thumb mb-1 bg-black" controls></video>`;
            } else {
              bodyHtml += `
                <div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 d-flex flex-wrap align-items-center gap-2 x-small sh-attach-card">
                  <i class="bi bi-camera-video-fill fs-6 flex-shrink-0"></i>
                  <span class="fw-semibold sh-break-filename min-w-0" style="flex:1 1 130px">${escapeHtml(att.name)}</span>
                  <span class="opacity-75 flex-shrink-0">(${escapeHtml(att.size)})</span>
                </div>`;
            }
          } else if (att.type === "image" && sanitizeUrl(att.url)) {
            bodyHtml += `<img src="${escapeHtml(sanitizeUrl(att.url))}" class="sh-chat-video-thumb mb-1" loading="lazy" decoding="async" alt="attachment" />`;
          } else {
            bodyHtml += `
              <div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 d-flex flex-wrap align-items-center gap-2 x-small sh-attach-card">
                <i class="bi bi-paperclip fs-6 flex-shrink-0"></i>
                <span class="fw-semibold sh-break-filename min-w-0" style="flex:1 1 130px">${escapeHtml(att.name)}</span>
                <span class="opacity-75 flex-shrink-0">(${escapeHtml(att.size)})</span>
              </div>`;
          }
        }

        if (m.sharedPost) {
          bodyHtml += `
            <div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 x-small">
              <div class="fw-bold mb-1"><i class="bi bi-share-fill me-1"></i>${escapeHtml(loc(m.sharedPost.author))}</div>
              <div class="opacity-90">${escapeHtml(loc(m.sharedPost.content).slice(0, 100))}…</div>
            </div>`;
        }

        if (m.storyReply) {
          bodyHtml += `
            <div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 x-small">
              <div class="fw-bold mb-1"><i class="bi bi-reply-fill me-1"></i>${escapeHtml(t("storyReplyTag"))} ${escapeHtml(
            loc(m.storyReply.author)
          )}</div>
              <div class="opacity-90 text-truncate">${escapeHtml(loc(m.storyReply.caption) || "")}</div>
            </div>`;
        }

        if (loc(m.text)) {
          bodyHtml += `<div>${escapeHtml(loc(m.text))}</div>`;
        }

        const reactPill = m.reaction ? `<span class="sh-msg-react-chip">${escapeHtml(m.reaction)}</span>` : "";

        const hoverReacts = `
          <div class="sh-msg-hover-actions">
            ${["👍", "❤️", "😂", "💡"]
              .map(
                (em) =>
                  `<button type="button" class="btn btn-sm p-0 px-1 border-0 bg-transparent x-small" data-react-msg="${peerId}:${idx}:${em}">${em}</button>`
              )
              .join("")}
          </div>`;

        const peerTinyAvatar =
          !isMe && peerObj
            ? `<span class="sh-avatar sh-avatar-xs text-white fw-bold" style="background:${sanitizeColor(
                peerObj.avatarColor
              )}">
                 ${escapeHtml(loc(peerObj.initials))}
               </span>`
            : "";

        const readReceiptHtml = isMe
          ? idx === lastReadMyIdx && peerObj
            ? `<span class="sh-avatar sh-avatar-xs text-white fw-bold ms-1" style="width:15px;height:15px;font-size:0.5rem;background:${sanitizeColor(
                peerObj.avatarColor
              )}" title="${escapeHtml(t("readReceiptRead"))}">${escapeHtml(loc(peerObj.initials))}</span>`
            : `<i class="bi ${m.is_read ? "bi-check2-all text-info" : "bi-check2"} fs-6" title="${escapeHtml(
                m.is_read ? t("readReceiptRead") : t("readReceiptSent")
              )}"></i>`
          : "";

        return `
          <div class="sh-chat-msg-row ${isMe ? "me" : "peer"}">
            ${peerTinyAvatar}
            <div class="sh-chat-msg ${isMe ? "me" : "peer"} ${m.reaction ? "mb-2" : ""}">
              ${bodyHtml}
              <div class="x-small opacity-75 mt-1 d-flex align-items-center justify-content-end gap-1">
                <span>${escapeHtml(loc(m.time))}</span>
                ${readReceiptHtml}
              </div>
              ${reactPill}
            </div>
            ${hoverReacts}
          </div>`;
      })
      .join("");

    const typingHtml =
      isTyping && peerObj
        ? `<div class="sh-chat-msg-row peer">
             <span class="sh-avatar sh-avatar-xs text-white fw-bold" style="background:${sanitizeColor(
               peerObj.avatarColor
             )}">
               ${escapeHtml(loc(peerObj.initials))}
             </span>
             <div class="sh-chat-msg peer" title="${escapeHtml(t("typingStatusLabel"))}">
               <div class="sh-typing-dots"><span></span><span></span><span></span></div>
             </div>
           </div>`
        : "";

    const emptyChatHtml =
      !messages.length && !typingHtml
        ? `<div class="text-center text-body-secondary small my-auto py-4 px-3">
             <i class="bi bi-chat-heart fs-2 d-block mb-2 opacity-50 text-primary"></i>
             <div>${escapeHtml(t("startChatEmptyHint"))}</div>
           </div>`
        : "";

    return emptyChatHtml + html + typingHtml;
  }

  function renderAttachmentPreviewChip(att, targetAttr) {
    if (!att) return "";
    return `
      <div class="d-inline-flex align-items-center gap-2 badge text-bg-primary-soft mb-2 px-2 py-1 sh-attach-card">
        <i class="bi ${
          att.type === "video" ? "bi-camera-video-fill" : att.type === "image" ? "bi-image-fill" : "bi-paperclip"
        } flex-shrink-0"></i>
        <span class="text-truncate" style="max-width:185px">${escapeHtml(att.name)}</span>
        <button type="button" class="btn-close btn-close-sm flex-shrink-0" data-clear-chat-att="${escapeHtml(
          targetAttr
        )}" title="${escapeHtml(t("removeAttachmentTitle"))}"></button>
      </div>`;
  }

  function updateAttachmentPreviewDOM(targetKey) {
    const s = store();
    const att = targetKey === "split" ? s.pendingChatAttachment : s.floatingPendingAttachments[targetKey];
    const el = document.querySelector(`[data-chat-att-preview="${targetKey}"]`);
    if (el) el.innerHTML = renderAttachmentPreviewChip(att, targetKey);
  }

  function syncVoiceRecElapsedDOM(targetKey, seconds) {
    const timeEl = document.querySelector(`[data-voice-elapsed="${targetKey}"]`);
    if (timeEl) timeEl.textContent = formatMmSs(seconds);
  }

  function updateVoiceBarDOM(targetKey) {
    const el = document.querySelector(`[data-chat-voice-bar="${targetKey}"]`);
    if (!el) return;
    const rec = store().voiceRecState;
    if (!rec || String(rec.targetKey) !== String(targetKey)) {
      el.classList.add("d-none");
      el.innerHTML = "";
      return;
    }

    const durStr = formatMmSs(rec.seconds);
    el.classList.remove("d-none");
    // Only build bar markup once per recording session; tick seconds via syncVoiceRecElapsedDOM to prevent flicker
    if (!el.querySelector(`[data-voice-elapsed="${targetKey}"]`)) {
      el.innerHTML = `
        <div class="sh-voice-rec-banner d-flex align-items-center justify-content-between gap-2 px-3 py-2 mb-2 rounded-3 border">
          <div class="d-flex align-items-center gap-2 min-w-0">
            <span class="spinner-grow spinner-grow-sm text-danger flex-shrink-0" role="status"></span>
            <span class="small fw-semibold text-truncate">${escapeHtml(t("recordingLabel"))}</span>
            <span class="badge text-bg-danger font-monospace flex-shrink-0" dir="ltr" data-voice-elapsed="${escapeHtml(
              targetKey
            )}">${durStr}</span>
          </div>
          <div class="d-flex align-items-center gap-1 flex-shrink-0">
            <button type="button" class="btn btn-sm btn-outline-secondary py-1 px-2 rounded-pill x-small fw-semibold" data-cancel-voice-rec="1" title="${escapeHtml(
              t("cancelRecTitle")
            )}">
              <i class="bi bi-trash-fill me-1"></i><span>${escapeHtml(t("voiceCancelLabel"))}</span>
            </button>
            <button type="button" class="btn btn-sm btn-danger py-1 px-2 rounded-pill x-small fw-semibold" data-send-voice-rec="1" title="${escapeHtml(
              t("sendRecTitle")
            )}">
              <i class="bi bi-send-fill me-1"></i><span>${escapeHtml(t("voiceSendLabel"))}</span>
            </button>
          </div>
        </div>`;
    } else {
      syncVoiceRecElapsedDOM(targetKey, rec.seconds);
    }
  }

  function updateChatPanesForPeer(peerId) {
    const s = store();
    const peerObj = s.data.friends.find((f) => f.user_id === peerId) || null;
    const msgs = s.data.conversations[peerId] || [];
    const html = renderChatMessagesHtml(peerId, msgs, peerObj);

    if (s.activeChatPeerId === peerId) {
      const splitPane = document.getElementById("split-chat-messages-pane");
      if (splitPane) {
        splitPane.innerHTML = html;
        splitPane.scrollTop = splitPane.scrollHeight;
      }
      const infoMedia = document.getElementById("split-chat-shared-media");
      if (infoMedia) infoMedia.innerHTML = renderSharedMediaHtml(peerId);
    }

    const miniPane = document.querySelector(`[data-mini-msgs="${peerId}"]`);
    if (miniPane) {
      miniPane.innerHTML = html;
      miniPane.scrollTop = miniPane.scrollHeight;
    }

    const last = msgs[msgs.length - 1];
    document.querySelectorAll(`[data-chat-snippet="${peerId}"]`).forEach((snip) => {
      snip.textContent = last ? getLastMsgPreview(last) : peerObj ? loc(peerObj.faculty) : "";
    });
    document.querySelectorAll(`[data-chat-time="${peerId}"]`).forEach((tm) => {
      tm.textContent = last ? loc(last.time) : "";
    });
    document.querySelectorAll(`[data-chat-unread="${peerId}"]`).forEach((b) => {
      const cnt = getUnreadCountForPeer(peerId);
      b.textContent = cnt;
      b.classList.toggle("d-none", cnt === 0);
    });

    window.StudentHub.Modules.Navbar?.renderMessagesDropdown();
  }

  function generateContextualReply(text, attachment, sharedPost) {
    if (attachment?.type === "voice") {
      return { ar: "سمعت الفويس! تمام جداً هبص عليه دلوقتي 👍", en: "Got your voice note! Sounds great 👍" };
    }
    if (attachment?.type === "video") {
      return { ar: "شكراً على الفيديو، واضح جداً! 🎥", en: "Thanks for the video clip, super clear! 🎥" };
    }
    if (attachment?.type === "image") {
      return { ar: "الصورة واضحة جداً، تسلم إيدك! ✨", en: "Image is super clear, thank you! ✨" };
    }
    if (attachment || sharedPost) {
      return { ar: "وصلني تمام، هراجعه وأرد عليك فوراً 📄", en: "Received! Checking it right away 📄" };
    }
    if (text && (text.includes("?") || text.includes("؟") || /شيت|امتحان|محاضر|exam|sheet/i.test(text))) {
      return {
        ar: "أيوة طبعاً، نقدر نراجعها سوا بعد المحاضرة النهارده 💡",
        en: "Sure thing! We can review it together after today's lecture 💡"
      };
    }
    if (text === "👍") {
      return { ar: "بالتوفيق يا بطل! 💪🎓", en: "Best of luck! 💪🎓" };
    }
    const pool = [
      { ar: "تمام جداً، خلينا متابعين على جروب القسم 👍", en: "Sounds good! Let's stay synced on the dept group 👍" },
      { ar: "ممتاز، هخلص اللي في إيدي وأكلمك فوراً 📚", en: "Awesome, wrapping up my notes and I'll ping you 📚" },
      { ar: "اتفقنا! بالتوفيق في المذاكرة ✨", en: "Deal! Good luck studying ✨" }
    ];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function sendChatMessage(peerId, text, attachment, { extraProps = {} } = {}) {
    if (!peerId) return;
    const s = store();
    const cleanText = (text || "").trim();
    if (!cleanText && !attachment && !extraProps.sharedPost && !extraProps.storyReply) return;

    chatService().markConversationRead(peerId);
    const peerObj = s.data.friends.find((f) => f.user_id === peerId);

    const msgObj = {
      sender: "me",
      text: cleanText ? { ar: cleanText, en: cleanText } : null,
      attachment: attachment || null,
      is_read: Boolean(peerObj?.online),
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      ...extraProps
    };

    chatService().dispatchMessage(peerId, msgObj);
    updateChatPanesForPeer(peerId);

    if (window.StudentHub.Config.USE_MOCK_API && peerObj && peerObj.online) {
      setTimeout(() => {
        s.typingPeerIds.add(peerId);
        updateChatPanesForPeer(peerId);
      }, 320);

      setTimeout(() => {
        s.typingPeerIds.delete(peerId);
        const isViewingSplit =
          (s.pageName === "student" || s.roleView === "student") &&
          s.studentTab === "chat" &&
          s.activeChatPeerId === peerId &&
          (window.innerWidth >= 768 || s.mobileShowChat);
        const isViewingMini = s.openFloatingChats.includes(peerId) && s.studentTab !== "chat";

        s.data.conversations[peerId].push({
          sender: "peer",
          text: generateContextualReply(cleanText, attachment, extraProps.sharedPost),
          attachment: null,
          is_read: isViewingSplit || isViewingMini,
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        });
        persist();
        updateChatPanesForPeer(peerId);
        if (s.minimizedChatHeads.includes(peerId)) {
          renderFloatingChatDock();
        }
      }, 1350);
    }
  }

  function openFloatingChat(peerId, switchTabFn) {
    if (!peerId) return;
    chatService().markConversationRead(peerId);
    const s = store();

    if (window.innerWidth < 768 || s.studentTab === "chat") {
      s.activeChatPeerId = peerId;
      s.mobileShowChat = true;
      switchTabFn?.("chat");
      return;
    }

    s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== peerId);
    if (!s.openFloatingChats.includes(peerId)) {
      s.openFloatingChats.push(peerId);
      if (s.openFloatingChats.length > 2) {
        const moved = s.openFloatingChats.shift();
        if (moved && !s.minimizedChatHeads.includes(moved)) {
          s.minimizedChatHeads.push(moved);
        }
      }
    }
    window.StudentHub.Modules.Navbar?.renderMessagesDropdown();
    renderFloatingChatDock();

    setTimeout(() => {
      document.querySelector(`[data-mini-input="${peerId}"]`)?.focus();
    }, 30);
  }

  function renderFloatingChatDock() {
    const dock = document.getElementById("floating-chat-dock");
    if (!dock) return;
    const s = store();

    if (!s.isAuthenticated || (s.pageName !== "student" && s.roleView !== "student") || s.studentTab === "chat") {
      dock.innerHTML = "";
      return;
    }

    const headsHtml = s.minimizedChatHeads.length
      ? `<div class="sh-chat-head-stack">
          ${s.minimizedChatHeads
            .map((pid) => {
              const peer = s.data.friends.find((f) => f.user_id === pid);
              if (!peer) return "";
              const unread = getUnreadCountForPeer(pid);
              return `
              <div class="position-relative">
                <button type="button" class="sh-chat-head-bubble border-0" style="background:${sanitizeColor(
                  peer.avatarColor
                )}" data-restore-mini="${pid}" title="${escapeHtml(loc(peer.name))}">
                  ${escapeHtml(loc(peer.initials))}
                  <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
                    peer.online ? "bg-success sh-online-pulse" : "bg-secondary"
                  }"></span>
                </button>
                ${
                  unread
                    ? `<span class="position-absolute top-0 start-0 badge rounded-pill bg-danger sh-badge-pulse" style="font-size:0.65rem">${unread}</span>`
                    : ""
                }
              </div>`;
            })
            .join("")}
        </div>`
      : "";

    const windowsHtml = s.openFloatingChats
      .map((pid) => {
        const peer = s.data.friends.find((f) => f.user_id === pid);
        if (!peer) return "";
        const msgs = s.data.conversations[pid] || [];
        const pendingAtt = s.floatingPendingAttachments[pid] || null;
        const isRecThis = s.voiceRecState && String(s.voiceRecState.targetKey) === String(pid);

        return `
        <div class="sh-mini-chat-win" data-mini-win="${pid}">
          <div class="sh-mini-chat-header">
            <div class="d-flex align-items-center gap-2 overflow-hidden sh-clickable-author" data-view-peer-profile="${pid}">
              <span class="position-relative">
                <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${sanitizeColor(
                  peer.avatarColor
                )};border:2px solid rgba(255,255,255,0.45)">
                  ${escapeHtml(loc(peer.initials))}
                </span>
                <span class="position-absolute bottom-0 end-0 p-1 border border-white rounded-circle ${
                  peer.online ? "bg-success" : "bg-secondary"
                }"></span>
              </span>
              <div class="overflow-hidden">
                <div class="small fw-bold text-truncate">${escapeHtml(loc(peer.name))}</div>
                <div class="x-small opacity-75 text-truncate">${escapeHtml(
                  peer.online ? t("onlineNow") : t("offlineNow")
                )}</div>
              </div>
            </div>
            <div class="d-flex align-items-center gap-1 flex-shrink-0">
              <button type="button" class="btn btn-sm text-white p-1" data-start-call="${pid}:audio" title="${escapeHtml(
          t("audioCallTitle")
        )}">
                <i class="bi bi-telephone-fill"></i>
              </button>
              <button type="button" class="btn btn-sm text-white p-1" data-expand-mini="${pid}" title="${escapeHtml(
          t("expandChatTitle")
        )}">
                <i class="bi bi-arrows-angle-expand"></i>
              </button>
              <button type="button" class="btn btn-sm text-white p-1" data-minimize-mini="${pid}" title="${escapeHtml(
          t("minimizeChatTitle")
        )}">
                <i class="bi bi-dash-lg"></i>
              </button>
              <button type="button" class="btn btn-sm text-white p-1" data-close-mini="${pid}" title="${escapeHtml(
          t("closeChatTitle")
        )}">
                <i class="bi bi-x-lg"></i>
              </button>
            </div>
          </div>

          <div class="sh-mini-chat-messages" data-mini-msgs="${pid}">
            ${renderChatMessagesHtml(pid, msgs, peer)}
          </div>

          <div class="p-2 border-top bg-body-tertiary">
            <div data-chat-att-preview="${pid}">${renderAttachmentPreviewChip(pendingAtt, pid)}</div>
            <div data-chat-voice-bar="${pid}" class="${isRecThis ? "" : "d-none"}"></div>
            <form class="sh-chat-composer-bar d-flex align-items-center gap-1" data-mini-chat-form="${pid}">
              <label class="btn btn-sm text-body-secondary p-1 mb-0 flex-shrink-0" for="mini-attach-${pid}" title="${escapeHtml(
          t("attachFileTitle")
        )}">
                <i class="bi bi-paperclip"></i>
              </label>
              <input type="file" id="mini-attach-${pid}" data-mini-attach-input="${pid}" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif,video/*,application/pdf,.doc,.docx" />

              <button type="button" class="btn btn-sm p-1 flex-shrink-0 ${
                isRecThis ? "btn-danger text-white rounded-circle" : "text-body-secondary"
              }" data-start-voice-rec="mini:${pid}" title="${escapeHtml(t("recordVoiceTitle"))}">
                <i class="bi bi-mic-fill"></i>
              </button>
              <button type="button" class="btn btn-sm text-body-secondary p-1 flex-shrink-0" data-emoji-trigger="mini:${pid}" title="${escapeHtml(
          t("emojiPickerTitle")
        )}">
                <i class="bi bi-emoji-smile"></i>
              </button>
              <input
                type="text"
                data-mini-input="${pid}"
                class="form-control form-control-sm rounded-pill min-w-0 flex-grow-1"
                placeholder="${escapeHtml(t("chatPlaceholder"))}"
              />
              <button type="submit" class="btn btn-primary btn-sm rounded-circle flex-shrink-0" style="width:30px;height:30px;padding:0" title="${escapeHtml(
                t("sendThumbsUpTitle")
              )}">
                <i class="bi bi-hand-thumbs-up-fill" data-mini-submit-icon="${pid}"></i>
              </button>
            </form>
          </div>
        </div>`;
      })
      .join("");

    dock.innerHTML = headsHtml + windowsHtml;
    s.openFloatingChats.forEach((pid) => {
      if (s.voiceRecState && String(s.voiceRecState.targetKey) === String(pid)) {
        updateVoiceBarDOM(String(pid));
      }
      const mp = document.querySelector(`[data-mini-msgs="${pid}"]`);
      if (mp) mp.scrollTop = mp.scrollHeight;
    });
  }

  function renderSplitChatView() {
    const container = document.getElementById("split-chat-container");
    if (!container) return;

    const s = store();
    const friends = s.data.friends;
    const q = s.chatSearchQuery.trim().toLowerCase();
    let filteredFriends = q ? friends.filter((f) => loc(f.name).toLowerCase().includes(q)) : friends;

    if (s.chatFilter === "unread") {
      filteredFriends = filteredFriends.filter((f) => getUnreadCountForPeer(f.user_id) > 0);
    }

    let activePeer = friends.find((f) => f.user_id === s.activeChatPeerId) || friends[0] || null;
    if (activePeer) s.activeChatPeerId = activePeer.user_id;

    const activeMsgs = activePeer ? s.data.conversations[activePeer.user_id] || [] : [];
    const isMobile = window.innerWidth < 768;
    const showFullscreen = isMobile && s.mobileShowChat && activePeer;
    const onlineFriends = friends.filter((f) => f.online);
    const isMuted = activePeer && s.mutedPeerIds.has(activePeer.user_id);
    const isRecSplit = s.voiceRecState && String(s.voiceRecState.targetKey) === "split";

    const chatThreadHtml = activePeer
      ? `
      <div class="p-2 px-3 border-bottom d-flex align-items-center justify-content-between gap-2">
        <div class="d-flex align-items-center gap-2 min-w-0">
          ${
            showFullscreen
              ? `<button type="button" class="btn btn-sm btn-outline-secondary flex-shrink-0" id="mobile-chat-back-btn" title="${escapeHtml(
                  t("backToChatsTitle")
                )}">
                  <i class="bi bi-arrow-${s.lang === "ar" ? "right" : "left"}"></i>
                </button>`
              : ""
          }
          <span class="position-relative sh-clickable-author flex-shrink-0" data-view-peer-profile="${activePeer.user_id}">
            <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${sanitizeColor(
              activePeer.avatarColor
            )}">
              ${escapeHtml(loc(activePeer.initials))}
            </span>
            <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
              activePeer.online ? "bg-success sh-online-pulse" : "bg-secondary"
            }"></span>
          </span>
          <div class="min-w-0">
            <div class="fw-bold d-flex align-items-center gap-1 text-truncate">
              <span class="sh-clickable-author text-truncate" data-view-peer-profile="${activePeer.user_id}">${escapeHtml(
          loc(activePeer.name)
        )}</span>
              ${isMuted ? `<span class="badge text-bg-secondary x-small">${escapeHtml(t("mutedBadge"))}</span>` : ""}
            </div>
            <div class="x-small text-truncate ${activePeer.online ? "text-success" : "text-body-secondary"}">
              ${escapeHtml(activePeer.online ? t("onlineNow") : t("offlineNow"))} • ${escapeHtml(
          loc(activePeer.faculty)
        )}
            </div>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1 flex-shrink-0">
          <button type="button" class="btn sh-icon-btn" style="width:34px;height:34px" data-start-call="${
            activePeer.user_id
          }:audio" title="${escapeHtml(t("audioCallTitle"))}">
            <i class="bi bi-telephone-fill text-primary"></i>
          </button>
          <button type="button" class="btn sh-icon-btn" style="width:34px;height:34px" data-start-call="${
            activePeer.user_id
          }:video" title="${escapeHtml(t("videoCallTitle"))}">
            <i class="bi bi-camera-video-fill text-primary"></i>
          </button>
          ${
            !isMobile
              ? `<button type="button" class="btn sh-icon-btn d-none d-lg-inline-flex" style="width:34px;height:34px" id="toggle-chat-info-btn" title="${escapeHtml(
                  t("chatInfoTitle")
                )}">
                  <i class="bi bi-info-circle-fill text-primary"></i>
                </button>`
              : ""
          }
        </div>
      </div>

      <div class="p-3 sh-chat-messages-pane" id="split-chat-messages-pane">
        ${renderChatMessagesHtml(activePeer.user_id, activeMsgs, activePeer)}
      </div>

      <div class="p-2 p-sm-3 border-top bg-body-tertiary sh-chat-composer-wrap">
        <div data-chat-att-preview="split">${renderAttachmentPreviewChip(s.pendingChatAttachment, "split")}</div>
        <div data-chat-voice-bar="split" class="${isRecSplit ? "" : "d-none"}"></div>
        <form id="split-chat-form" class="sh-chat-composer-bar d-flex align-items-center gap-1 gap-sm-2">
          <div class="d-flex align-items-center gap-1 flex-shrink-0 sh-chat-composer-tools">
            <label class="btn btn-outline-secondary btn-sm rounded-circle mb-0 sh-chat-tool-btn" for="split-chat-attach-input" title="${escapeHtml(
              t("attachFileTitle")
            )}">
              <i class="bi bi-paperclip"></i>
            </label>
            <input type="file" id="split-chat-attach-input" class="d-none" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />

            <label class="btn btn-outline-secondary btn-sm rounded-circle mb-0 sh-chat-tool-btn" for="split-chat-video-input" title="${escapeHtml(
              t("attachVideoTitle")
            )}">
              <i class="bi bi-camera-video-fill"></i>
            </label>
            <input type="file" id="split-chat-video-input" class="d-none" accept="video/mp4,video/webm,video/ogg,video/quicktime" />

            <button id="split-chat-voice-btn" type="button" class="btn ${
              isRecSplit ? "btn-danger text-white" : "btn-outline-secondary"
            } btn-sm rounded-circle sh-chat-tool-btn" data-start-voice-rec="split:${
        activePeer.user_id
      }" title="${escapeHtml(t("recordVoiceTitle"))}">
              <i class="bi bi-mic-fill"></i>
            </button>

            <button type="button" class="btn btn-outline-secondary btn-sm rounded-circle sh-chat-tool-btn" data-emoji-trigger="split" title="${escapeHtml(
              t("emojiPickerTitle")
            )}">
              <i class="bi bi-emoji-smile"></i>
            </button>
          </div>

          <input
            type="text"
            id="split-chat-text-input"
            class="form-control rounded-pill px-3 min-w-0 flex-grow-1"
            placeholder="${escapeHtml(t("chatPlaceholder"))}"
            autocomplete="off"
          />
          <button type="submit" class="btn btn-primary rounded-circle fw-semibold flex-shrink-0 sh-chat-send-btn" title="${escapeHtml(
            t("sendThumbsUpTitle")
          )}">
            <i class="bi bi-hand-thumbs-up-fill" id="split-chat-submit-icon"></i>
          </button>
        </form>
      </div>`
      : `<div class="h-100 d-flex align-items-center justify-content-center text-body-secondary">
           ${escapeHtml(t("selectChatHint"))}
         </div>`;

    const activeNowHtml = onlineFriends.length
      ? `<div class="mb-2">
           <div class="x-small fw-semibold text-body-secondary mb-1">${escapeHtml(t("activeNowTitle"))}</div>
           <div class="sh-active-now-scroll">
             ${onlineFriends
               .map(
                 (f) => `
               <button type="button" class="sh-active-now-pill" data-select-chat-peer="${f.user_id}">
                 <span class="position-relative d-inline-block">
                   <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${sanitizeColor(
                     f.avatarColor
                   )}">
                     ${escapeHtml(loc(f.initials))}
                   </span>
                   <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle bg-success sh-online-pulse"></span>
                 </span>
                 <div class="x-small fw-semibold text-body text-truncate mt-1">${escapeHtml(
                   loc(f.name).split(" ")[0]
                 )}</div>
               </button>`
               )
               .join("")}
           </div>
         </div>`
      : "";

    const listPaneHtml = `
      <div class="d-flex justify-content-between align-items-center mb-2">
        <h6 class="fw-bold mb-0">
          <i class="bi bi-chat-left-dots-fill text-primary me-1"></i>
          ${escapeHtml(t("chatListTitle"))}
        </h6>
        <div class="btn-group btn-group-sm">
          <button type="button" class="btn ${
            s.chatFilter === "all" ? "btn-primary" : "btn-outline-secondary"
          } py-0 px-2 x-small" data-chat-filter="all">${escapeHtml(t("chatFilterAll"))}</button>
          <button type="button" class="btn ${
            s.chatFilter === "unread" ? "btn-primary" : "btn-outline-secondary"
          } py-0 px-2 x-small" data-chat-filter="unread">${escapeHtml(t("chatFilterUnread"))}</button>
        </div>
      </div>
      <input
        type="search"
        id="split-chat-search"
        class="form-control form-control-sm rounded-pill px-3 mb-2"
        value="${escapeHtml(s.chatSearchQuery)}"
        placeholder="${escapeHtml(t("chatSearchPlaceholder"))}"
      />
      ${activeNowHtml}
      <div class="d-flex flex-column gap-1">
        ${
          filteredFriends.length
            ? filteredFriends
                .map((f) => {
                  const msgs = s.data.conversations[f.user_id] || [];
                  const last = msgs[msgs.length - 1];
                  const isActive = activePeer && activePeer.user_id === f.user_id;
                  const unread = getUnreadCountForPeer(f.user_id);
                  return `
            <button type="button" class="btn btn-link text-decoration-none text-start p-2 sh-chat-thread-item ${
              isActive ? "active" : ""
            } d-flex align-items-center gap-2" data-select-chat-peer="${f.user_id}">
              <span class="position-relative">
                <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${sanitizeColor(
                  f.avatarColor
                )}">
                  ${escapeHtml(loc(f.initials))}
                </span>
                <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
                  f.online ? "bg-success sh-online-pulse" : "bg-secondary"
                }"></span>
              </span>
              <div class="flex-grow-1 overflow-hidden">
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-bold small text-body text-truncate">${escapeHtml(loc(f.name))}</span>
                  <span class="x-small text-body-secondary" data-chat-time="${f.user_id}">${
                    last ? escapeHtml(loc(last.time)) : ""
                  }</span>
                </div>
                <div class="d-flex justify-content-between align-items-center gap-1">
                  <div class="x-small ${unread ? "fw-bold text-body" : "text-body-secondary"} text-truncate" data-chat-snippet="${
                    f.user_id
                  }">
                    ${last ? escapeHtml(getLastMsgPreview(last)) : escapeHtml(loc(f.faculty))}
                  </div>
                  <span class="badge rounded-pill bg-primary ${unread ? "" : "d-none"}" style="font-size:0.62rem" data-chat-unread="${
                    f.user_id
                  }">${unread}</span>
                </div>
              </div>
            </button>`;
                })
                .join("")
            : `<div class="text-center text-body-secondary py-4 px-2 small">
                 <i class="bi bi-chat-square-dots fs-3 d-block mb-2 opacity-50"></i>
                 <div class="mb-2">${escapeHtml(t("noConversationsFound"))}</div>
                 <button type="button" class="btn btn-outline-primary btn-xs py-1 px-2 rounded-pill" data-reset-chat-filter="1">
                   ${escapeHtml(t("showAllChatsBtn"))}
                 </button>
               </div>`
        }
      </div>`;

    const infoPaneHtml =
      activePeer && s.showChatInfoPanel
        ? `<div class="col-lg-3 border-start sh-chat-info-pane p-3 d-none d-lg-block">
             <div class="text-center mb-3 pb-3 border-bottom">
               <div class="sh-avatar sh-avatar-lg text-white fw-bold mx-auto mt-0 mb-2" style="background:${sanitizeColor(
                 activePeer.avatarColor
               )}">
                 ${escapeHtml(loc(activePeer.initials))}
               </div>
               <div class="fw-bold">${escapeHtml(loc(activePeer.name))}</div>
               <div class="x-small text-body-secondary mb-3">${escapeHtml(loc(activePeer.faculty))}</div>
               <div class="d-flex justify-content-center gap-3">
                 <button type="button" class="btn sh-icon-btn" style="width:36px;height:36px" data-view-peer-profile="${
                   activePeer.user_id
                 }" title="${escapeHtml(t("viewStudentProfileTitle"))}">
                   <i class="bi bi-person-fill text-primary"></i>
                 </button>
                 <button type="button" class="btn sh-icon-btn" style="width:36px;height:36px" data-toggle-mute-peer="${
                   activePeer.user_id
                 }" title="${escapeHtml(isMuted ? t("unmuteChatBtn") : t("muteChatBtn"))}">
                   <i class="bi ${isMuted ? "bi-bell-slash-fill text-danger" : "bi-bell-fill text-primary"}"></i>
                 </button>
               </div>
             </div>
             <div class="small fw-bold mb-2">
               <i class="bi bi-folder2-open text-primary me-1"></i>
               ${escapeHtml(t("chatSharedMediaTitle"))}
             </div>
             <div id="split-chat-shared-media">${renderSharedMediaHtml(activePeer.user_id)}</div>
           </div>`
        : "";

    if (showFullscreen) {
      container.innerHTML = `
        <div class="card sh-card sh-split-chat-card sh-mobile-chat-fullscreen">
          ${chatThreadHtml}
        </div>`;
    } else if (isMobile) {
      container.innerHTML = `
        <div class="card sh-card sh-split-chat-card">
          <div class="p-3 h-100 sh-chat-sidebar">
            ${listPaneHtml}
          </div>
        </div>`;
    } else {
      const mainColCls = s.showChatInfoPanel && activePeer ? "col-md-8 col-lg-6" : "col-md-8 col-lg-9";
      container.innerHTML = `
        <div class="card sh-card sh-split-chat-card">
          <div class="row g-0 h-100">
            <div class="col-md-4 col-lg-3 border-end sh-chat-sidebar p-3">
              ${listPaneHtml}
            </div>
            <div class="${mainColCls} sh-chat-main">
              ${chatThreadHtml}
            </div>
            ${infoPaneHtml}
          </div>
        </div>`;
    }

    if (isRecSplit) updateVoiceBarDOM("split");
    const msgPane = document.getElementById("split-chat-messages-pane");
    if (msgPane) msgPane.scrollTop = msgPane.scrollHeight;
  }

  function openCallModal(peerId, type = "audio") {
    const s = store();
    const peer = s.data.friends.find((f) => f.user_id === peerId);
    if (!peer) return;
    if (s.activeCallState?.timerId) clearInterval(s.activeCallState.timerId);

    s.activeCallState = {
      peerId,
      type,
      seconds: 0,
      connected: false,
      muted: false,
      timerId: null
    };

    const renderCallBody = () => {
      const c = s.activeCallState;
      if (!c) return;
      const mm = String(Math.floor(c.seconds / 60)).padStart(2, "0");
      const ss = String(c.seconds % 60).padStart(2, "0");
      const statusTxt = c.connected ? `${t("callConnectedLabel")} • ${mm}:${ss}` : t("callingLabel");
      document.getElementById("call-modal-body").innerHTML = `
        <div class="mb-3">
          <span class="badge bg-white bg-opacity-25 text-white mb-3">
            <i class="bi ${c.type === "video" ? "bi-camera-video-fill" : "bi-telephone-fill"} me-1"></i>
            ${escapeHtml(c.type === "video" ? t("videoCallTitle") : t("audioCallTitle"))}
          </span>
          <div class="sh-avatar sh-avatar-lg text-white fw-bold mx-auto mt-1 mb-2 sh-call-ring-pulse" style="width:82px;height:82px;font-size:1.7rem;background:${sanitizeColor(
            peer.avatarColor
          )};border:3px solid rgba(255,255,255,0.45)">
            ${escapeHtml(loc(peer.initials))}
          </div>
          <h5 class="fw-bold mb-1">${escapeHtml(loc(peer.name))}</h5>
          <div class="x-small opacity-75 mb-2">${escapeHtml(loc(peer.faculty))}</div>
          <div class="small fw-semibold font-monospace" dir="ltr">${escapeHtml(statusTxt)}</div>
        </div>
        <div class="d-flex justify-content-center gap-3 mt-4">
          <button type="button" class="btn ${
            c.muted ? "btn-warning" : "btn-light bg-opacity-25 text-white border-0"
          } rounded-circle" style="width:44px;height:44px" data-call-toggle="mute">
            <i class="bi ${c.muted ? "bi-mic-mute-fill" : "bi-mic-fill"}"></i>
          </button>
          <button type="button" class="btn btn-danger rounded-circle" style="width:48px;height:48px" data-call-end="1" title="${escapeHtml(
            t("endCallBtn")
          )}">
            <i class="bi bi-telephone-x-fill fs-5"></i>
          </button>
        </div>`;
    };

    renderCallBody();
    bootstrap.Modal.getOrCreateInstance(document.getElementById("callModal")).show();

    s.activeCallState.timerId = setInterval(() => {
      if (!s.activeCallState) return;
      if (!s.activeCallState.connected) s.activeCallState.connected = true;
      else s.activeCallState.seconds += 1;
      renderCallBody();
    }, 1000);
  }

  function stopVoicePlaybackUI() {
    const s = store();
    if (s.playingVoiceAudio) {
      try {
        s.playingVoiceAudio.pause();
        s.playingVoiceAudio.currentTime = 0;
      } catch (_) {}
      s.playingVoiceAudio = null;
    }
    if (s.playingVoiceTimeout) {
      clearTimeout(s.playingVoiceTimeout);
      s.playingVoiceTimeout = null;
    }
    if (s.playingVoiceInterval) {
      clearInterval(s.playingVoiceInterval);
      s.playingVoiceInterval = null;
    }
    s.playingVoiceKey = null;
    document.querySelectorAll(".sh-voice-player.playing").forEach((el) => {
      el.classList.remove("playing");
      const icon = el.querySelector("[data-toggle-voice] i");
      if (icon) icon.className = "bi bi-play-fill";
      const timerEl = el.querySelector(".sh-voice-timer");
      if (timerEl && timerEl.dataset.origDuration) {
        timerEl.textContent = timerEl.dataset.origDuration;
      }
    });
  }

  function updateVoiceTimerDisplay(voiceKey, elapsedSec) {
    const formatted = formatMmSs(elapsedSec);
    document.querySelectorAll(`[data-voice-timer="${voiceKey}"]`).forEach((el) => {
      el.textContent = formatted;
    });
  }

  function toggleVoicePlayback(voiceKey) {
    const s = store();
    const [pidStr, idxStr] = voiceKey.split(":");
    const peerId = Number(pidStr);
    const idx = Number(idxStr);
    const msg = (s.data.conversations[peerId] || [])[idx];
    if (!msg?.attachment) return;

    const wasSame = s.playingVoiceKey === voiceKey;
    stopVoicePlaybackUI();
    if (wasSame) return;

    s.playingVoiceKey = voiceKey;
    document.querySelectorAll(`[data-voice-wrap="${voiceKey}"]`).forEach((el) => {
      el.classList.add("playing");
      const icon = el.querySelector("[data-toggle-voice] i");
      if (icon) icon.className = "bi bi-pause-fill";
    });

    const totalSec = parseDurationSeconds(msg.attachment.size, 4);
    const safeAudioUrl = sanitizeUrl(msg.attachment.audioUrl);
    let elapsed = 0;

    if (safeAudioUrl && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(safeAudioUrl);
        s.playingVoiceAudio = audio;
        audio.ontimeupdate = () => {
          if (s.playingVoiceKey !== voiceKey) return;
          updateVoiceTimerDisplay(voiceKey, Math.min(totalSec, Math.floor(audio.currentTime)));
        };
        audio.onended = () => stopVoicePlaybackUI();
        audio.onerror = () => stopVoicePlaybackUI();
        audio.play().catch(() => {
          // Graceful fallback timer when audio autoplay/decode isn't allowed
          updateVoiceTimerDisplay(voiceKey, 0);
          s.playingVoiceInterval = setInterval(() => {
            if (s.playingVoiceKey !== voiceKey) return;
            elapsed += 1;
            updateVoiceTimerDisplay(voiceKey, elapsed);
            if (elapsed >= totalSec) stopVoicePlaybackUI();
          }, 1000);
        });
        return;
      } catch (_) {}
    }

    updateVoiceTimerDisplay(voiceKey, 0);
    s.playingVoiceInterval = setInterval(() => {
      if (s.playingVoiceKey !== voiceKey) return;
      elapsed += 1;
      updateVoiceTimerDisplay(voiceKey, elapsed);
      if (elapsed >= totalSec) stopVoicePlaybackUI();
    }, 1000);
  }

  function stopVoiceRecording(commit) {
    const s = store();
    const rec = s.voiceRecState;
    if (!rec) return;
    if (rec.timerId) clearInterval(rec.timerId);
    const durationSec = Math.max(1, rec.seconds);
    const sizeLabel = formatMmSs(durationSec);
    const targetKey = rec.targetKey;
    const peerId = rec.peerId;

    const finalizeRec = (audioUrl = null, blob = null) => {
      s.voiceRecState = null;
      updateVoiceBarDOM(targetKey);
      const voiceBtn =
        targetKey === "split"
          ? document.getElementById("split-chat-voice-btn")
          : document.querySelector(`[data-mini-win="${peerId}"] [data-start-voice-rec]`);
      if (voiceBtn) voiceBtn.classList.remove("btn-danger", "text-white");

      if (commit && peerId) {
        const usableAudioUrl = audioUrl || createPlayableToneWavDataUrl(durationSec);
        sendChatMessage(peerId, null, {
          name: t("voiceNoteLabel"),
          size: sizeLabel,
          type: "voice",
          audioUrl: usableAudioUrl,
          blob
        });
      }
    };

    if (rec.mediaRecorder && rec.mediaRecorder.state !== "inactive") {
      rec.mediaRecorder.onstop = () => {
        if (rec.stream) rec.stream.getTracks().forEach((tr) => tr.stop());
        if (commit && rec.chunks?.length) {
          const mimeType = rec.mediaRecorder.mimeType || "audio/webm";
          const blob = new Blob(rec.chunks, { type: mimeType });
          blobToAudioDataUrl(blob, (encodedUrl) => finalizeRec(encodedUrl, blob));
        } else {
          finalizeRec(null, null);
        }
      };
      try {
        rec.mediaRecorder.stop();
      } catch (_) {
        if (rec.stream) rec.stream.getTracks().forEach((tr) => tr.stop());
        finalizeRec(null, null);
      }
    } else {
      if (rec.stream) rec.stream.getTracks().forEach((tr) => tr.stop());
      finalizeRec(null, null);
    }
  }

  function startVoiceRecording(mode, peerId) {
    const s = store();
    const targetKey = mode === "split" ? "split" : String(peerId);
    if (s.voiceRecState) {
      const sameTarget = String(s.voiceRecState.targetKey) === targetKey;
      stopVoiceRecording(sameTarget);
      if (sameTarget) return;
    }

    const rec = {
      targetKey,
      peerId,
      seconds: 0,
      timerId: null,
      mediaRecorder: null,
      stream: null,
      chunks: []
    };
    s.voiceRecState = rec;

    const voiceBtn =
      targetKey === "split"
        ? document.getElementById("split-chat-voice-btn")
        : document.querySelector(`[data-mini-win="${peerId}"] [data-start-voice-rec]`);
    if (voiceBtn) voiceBtn.classList.add("btn-danger", "text-white");

    updateVoiceBarDOM(targetKey);
    rec.timerId = setInterval(() => {
      if (s.voiceRecState !== rec) return;
      rec.seconds += 1;
      syncVoiceRecElapsedDOM(targetKey, rec.seconds);
    }, 1000);

    if (typeof navigator !== "undefined" && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== "undefined") {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (s.voiceRecState !== rec) {
            stream.getTracks().forEach((tr) => tr.stop());
            return;
          }
          rec.stream = stream;
          const preferredMime = pickSupportedAudioMime();
          const recorder = preferredMime
            ? new MediaRecorder(stream, { mimeType: preferredMime })
            : new MediaRecorder(stream);
          rec.mediaRecorder = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) rec.chunks.push(ev.data);
          };
          recorder.start(250);
        })
        .catch(() => showToast(t("voiceRecFallbackHint"), "info"));
    } else {
      showToast(t("voiceRecFallbackHint"), "info");
    }
  }

  return {
    renderChatMessagesHtml,
    updateAttachmentPreviewDOM,
    updateVoiceBarDOM,
    updateChatPanesForPeer,
    sendChatMessage,
    openFloatingChat,
    renderFloatingChatDock,
    renderSplitChatView,
    openCallModal,
    stopVoicePlaybackUI,
    toggleVoicePlayback,
    stopVoiceRecording,
    startVoiceRecording
  };
})();
