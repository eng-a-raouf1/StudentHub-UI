/* =========================================================
   Messenger Split View, Mobile Fullscreen Chat, Floating Popups,
   Voice Recorder/Player & Audio/Video Study Calls Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Messenger = (() => {
  "use strict";

  const { CHAT_EMOJIS } = window.StudentHub.Config;
  const { t, loc, escapeHtml, showToast, getUnreadCountForPeer, getLastMsgPreview } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;
  const chatService = () => window.StudentHub.Services.Chat;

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
                <div class="x-small text-body-secondary">${escapeHtml(att.size || "")}</div>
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
            const bars = [10, 16, 8, 18, 12, 19, 9, 15, 11, 17, 13, 8]
              .map((h) => `<span style="height:${h}px"></span>`)
              .join("");
            bodyHtml += `
              <div class="sh-voice-player ${isPlayingVoice ? "playing" : ""}" data-voice-wrap="${voiceKey}">
                <button type="button" class="sh-voice-play-btn" data-toggle-voice="${voiceKey}">
                  <i class="bi ${isPlayingVoice ? "bi-pause-fill" : "bi-play-fill"}"></i>
                </button>
                <div class="sh-voice-wave-bars">${bars}</div>
                <span class="x-small fw-semibold opacity-90">${escapeHtml(att.size || "0:05")}</span>
              </div>`;
          } else if (att.type === "video") {
            if (att.url) {
              bodyHtml += `<video src="${escapeHtml(att.url)}" class="sh-chat-video-thumb mb-1 bg-black" controls></video>`;
            } else {
              bodyHtml += `
                <div class="p-2 rounded bg-dark bg-opacity-10 border border-white border-opacity-25 mb-1 d-flex flex-wrap align-items-center gap-2 x-small sh-attach-card">
                  <i class="bi bi-camera-video-fill fs-6 flex-shrink-0"></i>
                  <span class="fw-semibold sh-break-filename min-w-0" style="flex:1 1 130px">${escapeHtml(att.name)}</span>
                  <span class="opacity-75 flex-shrink-0">(${escapeHtml(att.size)})</span>
                </div>`;
            }
          } else if (att.type === "image" && att.url) {
            bodyHtml += `<img src="${escapeHtml(att.url)}" class="sh-chat-video-thumb mb-1" loading="lazy" decoding="async" alt="attachment" />`;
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
            ? `<span class="sh-avatar sh-avatar-xs text-white fw-bold" style="background:${peerObj.avatarColor}">
                 ${escapeHtml(loc(peerObj.initials))}
               </span>`
            : "";

        const readReceiptHtml = isMe
          ? idx === lastReadMyIdx && peerObj
            ? `<span class="sh-avatar sh-avatar-xs text-white fw-bold ms-1" style="width:15px;height:15px;font-size:0.5rem;background:${
                peerObj.avatarColor
              }" title="${escapeHtml(t("readReceiptRead"))}">${escapeHtml(loc(peerObj.initials))}</span>`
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
             <span class="sh-avatar sh-avatar-xs text-white fw-bold" style="background:${peerObj.avatarColor}">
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

  function updateVoiceBarDOM(targetKey) {
    const el = document.querySelector(`[data-chat-voice-bar="${targetKey}"]`);
    if (!el) return;
    const rec = store().voiceRecState;
    if (!rec || String(rec.targetKey) !== String(targetKey)) {
      el.classList.add("d-none");
      el.innerHTML = "";
      return;
    }
    const mm = Math.floor(rec.seconds / 60);
    const ss = String(rec.seconds % 60).padStart(2, "0");
    el.classList.remove("d-none");
    el.innerHTML = `
      <div class="d-flex align-items-center justify-content-between gap-2 px-3 py-1 mb-2 rounded-pill bg-danger bg-opacity-10 border border-danger-subtle small">
        <div class="d-flex align-items-center gap-2 text-danger fw-semibold">
          <span class="spinner-grow spinner-grow-sm text-danger" role="status"></span>
          <span>${escapeHtml(t("recordingLabel"))}</span>
          <span class="font-monospace">${mm}:${ss}</span>
        </div>
        <div class="d-flex gap-1">
          <button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2 rounded-pill" data-cancel-voice-rec="1" title="${escapeHtml(
            t("cancelRecTitle")
          )}">
            <i class="bi bi-x-lg"></i>
          </button>
          <button type="button" class="btn btn-sm btn-danger py-0 px-2 rounded-pill fw-semibold" data-send-voice-rec="1" title="${escapeHtml(
            t("sendRecTitle")
          )}">
            <i class="bi bi-send-fill"></i>
          </button>
        </div>
      </div>`;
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

    window.StudentHub.Modules.Navbar.renderMessagesDropdown();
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
    if (!cleanText && !attachment && !extraProps.sharedPost) return;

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
          s.roleView === "student" &&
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
    window.StudentHub.Modules.Navbar.renderMessagesDropdown();
    renderFloatingChatDock();

    setTimeout(() => {
      document.querySelector(`[data-mini-input="${peerId}"]`)?.focus();
    }, 30);
  }

  function renderFloatingChatDock() {
    const dock = document.getElementById("floating-chat-dock");
    if (!dock) return;
    const s = store();

    if (!s.isAuthenticated || s.roleView !== "student" || s.studentTab === "chat") {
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
                <button type="button" class="sh-chat-head-bubble border-0" style="background:${
                  peer.avatarColor
                }" data-restore-mini="${pid}" title="${escapeHtml(loc(peer.name))}">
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
        const showEmoji = s.activeEmojiTarget === pid;

        return `
        <div class="sh-mini-chat-win" data-mini-win="${pid}">
          <div class="sh-mini-chat-header">
            <div class="d-flex align-items-center gap-2 overflow-hidden sh-clickable-author" data-view-peer-profile="${pid}">
              <span class="position-relative">
                <span class="sh-avatar sh-avatar-sm text-white fw-bold" style="background:${
                  peer.avatarColor
                };border:2px solid rgba(255,255,255,0.45)">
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
            <div data-chat-voice-bar="${pid}" class="d-none"></div>
            ${
              showEmoji
                ? `<div class="sh-emoji-tray">
                    ${CHAT_EMOJIS.map(
                      (em) => `<button type="button" class="sh-emoji-btn" data-insert-emoji="${pid}:${em}">${em}</button>`
                    ).join("")}
                   </div>`
                : ""
            }
            <form class="d-flex align-items-center gap-1" data-mini-chat-form="${pid}">
              <label class="btn btn-sm text-body-secondary p-1 mb-0" for="mini-attach-${pid}" title="${escapeHtml(
          t("attachFileTitle")
        )}">
                <i class="bi bi-paperclip"></i>
              </label>
              <input type="file" id="mini-attach-${pid}" data-mini-attach-input="${pid}" class="d-none" accept="image/*,video/*,application/pdf,.doc,.docx" />

              <button type="button" class="btn btn-sm text-body-secondary p-1" data-start-voice-rec="mini:${pid}" title="${escapeHtml(
          t("recordVoiceTitle")
        )}">
                <i class="bi bi-mic-fill"></i>
              </button>
              <button type="button" class="btn btn-sm text-body-secondary p-1" data-toggle-emoji="${pid}" title="${escapeHtml(
          t("emojiPickerTitle")
        )}">
                <i class="bi bi-emoji-smile"></i>
              </button>
              <input
                type="text"
                data-mini-input="${pid}"
                class="form-control form-control-sm rounded-pill"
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
    const showEmoji = s.activeEmojiTarget === "split";
    const isMuted = activePeer && s.mutedPeerIds.has(activePeer.user_id);

    const chatThreadHtml = activePeer
      ? `
      <div class="p-3 border-bottom d-flex align-items-center justify-content-between">
        <div class="d-flex align-items-center gap-2">
          ${
            showFullscreen
              ? `<button type="button" class="btn btn-sm btn-outline-secondary me-1" id="mobile-chat-back-btn" title="${escapeHtml(
                  t("backToChatsTitle")
                )}">
                  <i class="bi bi-arrow-${s.lang === "ar" ? "right" : "left"}"></i>
                </button>`
              : ""
          }
          <span class="position-relative sh-clickable-author" data-view-peer-profile="${activePeer.user_id}">
            <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${activePeer.avatarColor}">
              ${escapeHtml(loc(activePeer.initials))}
            </span>
            <span class="position-absolute bottom-0 end-0 p-1 border border-2 border-white rounded-circle ${
              activePeer.online ? "bg-success sh-online-pulse" : "bg-secondary"
            }"></span>
          </span>
          <div>
            <div class="fw-bold d-flex align-items-center gap-1">
              <span class="sh-clickable-author" data-view-peer-profile="${activePeer.user_id}">${escapeHtml(
          loc(activePeer.name)
        )}</span>
              ${isMuted ? `<span class="badge text-bg-secondary x-small">${escapeHtml(t("mutedBadge"))}</span>` : ""}
            </div>
            <div class="x-small ${activePeer.online ? "text-success" : "text-body-secondary"}">
              ${escapeHtml(activePeer.online ? t("onlineNow") : t("offlineNow"))} • ${escapeHtml(
          loc(activePeer.faculty)
        )}
            </div>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1">
          <button type="button" class="btn sh-icon-btn" style="width:36px;height:36px" data-start-call="${
            activePeer.user_id
          }:audio" title="${escapeHtml(t("audioCallTitle"))}">
            <i class="bi bi-telephone-fill text-primary"></i>
          </button>
          <button type="button" class="btn sh-icon-btn" style="width:36px;height:36px" data-start-call="${
            activePeer.user_id
          }:video" title="${escapeHtml(t("videoCallTitle"))}">
            <i class="bi bi-camera-video-fill text-primary"></i>
          </button>
          ${
            !isMobile
              ? `<button type="button" class="btn sh-icon-btn d-none d-lg-inline-flex" style="width:36px;height:36px" id="toggle-chat-info-btn" title="${escapeHtml(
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

      <div class="p-2 p-sm-3 border-top bg-body-tertiary">
        <div data-chat-att-preview="split">${renderAttachmentPreviewChip(s.pendingChatAttachment, "split")}</div>
        <div data-chat-voice-bar="split" class="d-none"></div>
        ${
          showEmoji
            ? `<div class="sh-emoji-tray">
                ${CHAT_EMOJIS.map(
                  (em) => `<button type="button" class="sh-emoji-btn" data-insert-emoji="split:${em}">${em}</button>`
                ).join("")}
               </div>`
            : ""
        }
        <form id="split-chat-form" class="d-flex align-items-center gap-1 gap-sm-2">
          <label class="btn btn-outline-secondary btn-sm rounded-circle mb-0" style="width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center" for="split-chat-attach-input" title="${escapeHtml(
            t("attachFileTitle")
          )}">
            <i class="bi bi-paperclip"></i>
          </label>
          <input type="file" id="split-chat-attach-input" class="d-none" accept="image/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" />

          <label class="btn btn-outline-secondary btn-sm rounded-circle mb-0" style="width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center" for="split-chat-video-input" title="${escapeHtml(
            t("attachVideoTitle")
          )}">
            <i class="bi bi-camera-video-fill"></i>
          </label>
          <input type="file" id="split-chat-video-input" class="d-none" accept="video/*" />

          <button id="split-chat-voice-btn" type="button" class="btn btn-outline-secondary btn-sm rounded-circle" style="width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center" data-start-voice-rec="split:${
            activePeer.user_id
          }" title="${escapeHtml(t("recordVoiceTitle"))}">
            <i class="bi bi-mic-fill"></i>
          </button>

          <button type="button" class="btn btn-outline-secondary btn-sm rounded-circle d-none d-sm-inline-flex align-items-center justify-content-center" style="width:34px;height:34px" data-toggle-emoji="split" title="${escapeHtml(
            t("emojiPickerTitle")
          )}">
            <i class="bi bi-emoji-smile"></i>
          </button>

          <input
            type="text"
            id="split-chat-text-input"
            class="form-control rounded-pill px-3"
            placeholder="${escapeHtml(t("chatPlaceholder"))}"
            autocomplete="off"
          />
          <button type="submit" class="btn btn-primary rounded-circle fw-semibold flex-shrink-0" style="width:38px;height:38px;padding:0" title="${escapeHtml(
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
                   <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${f.avatarColor}">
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
                <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${f.avatarColor}">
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
               <div class="sh-avatar sh-avatar-lg text-white fw-bold mx-auto mt-0 mb-2" style="background:${
                 activePeer.avatarColor
               }">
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
          <div class="sh-avatar sh-avatar-lg text-white fw-bold mx-auto mt-1 mb-2 sh-call-ring-pulse" style="width:82px;height:82px;font-size:1.7rem;background:${
            peer.avatarColor
          };border:3px solid rgba(255,255,255,0.45)">
            ${escapeHtml(loc(peer.initials))}
          </div>
          <h5 class="fw-bold mb-1">${escapeHtml(loc(peer.name))}</h5>
          <div class="x-small opacity-75 mb-2">${escapeHtml(loc(peer.faculty))}</div>
          <div class="small fw-semibold font-monospace">${escapeHtml(statusTxt)}</div>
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
      } catch (_) {}
      s.playingVoiceAudio = null;
    }
    if (s.playingVoiceTimeout) {
      clearTimeout(s.playingVoiceTimeout);
      s.playingVoiceTimeout = null;
    }
    s.playingVoiceKey = null;
    document.querySelectorAll(".sh-voice-player.playing").forEach((el) => {
      el.classList.remove("playing");
      const icon = el.querySelector("[data-toggle-voice] i");
      if (icon) icon.className = "bi bi-play-fill";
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

    if (msg.attachment.audioUrl) {
      const audio = new Audio(msg.attachment.audioUrl);
      s.playingVoiceAudio = audio;
      audio.onended = () => stopVoicePlaybackUI();
      audio.onerror = () => stopVoicePlaybackUI();
      audio.play().catch(() => {
        s.playingVoiceTimeout = setTimeout(stopVoicePlaybackUI, 3000);
      });
    } else {
      const secMatch = String(msg.attachment.size || "0:04").match(/(\d+):(\d+)/);
      const ms = secMatch ? Math.max(1500, (Number(secMatch[1]) * 60 + Number(secMatch[2])) * 1000) : 3500;
      s.playingVoiceTimeout = setTimeout(stopVoicePlaybackUI, ms);
    }
  }

  function stopVoiceRecording(commit) {
    const s = store();
    const rec = s.voiceRecState;
    if (!rec) return;
    if (rec.timerId) clearInterval(rec.timerId);
    const durationSec = Math.max(1, rec.seconds);
    const mm = Math.floor(durationSec / 60);
    const ss = String(durationSec % 60).padStart(2, "0");
    const sizeLabel = `${mm}:${ss}`;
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
        sendChatMessage(peerId, null, {
          name: t("voiceNoteLabel"),
          size: sizeLabel,
          type: "voice",
          audioUrl,
          blob
        });
      }
    };

    if (rec.mediaRecorder && rec.mediaRecorder.state !== "inactive") {
      rec.mediaRecorder.onstop = () => {
        if (rec.stream) rec.stream.getTracks().forEach((tr) => tr.stop());
        if (commit && rec.chunks?.length) {
          const blob = new Blob(rec.chunks, { type: rec.mediaRecorder.mimeType || "audio/webm" });
          finalizeRec(URL.createObjectURL(blob), blob);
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
      updateVoiceBarDOM(targetKey);
    }, 1000);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          if (s.voiceRecState !== rec) {
            stream.getTracks().forEach((tr) => tr.stop());
            return;
          }
          rec.stream = stream;
          const recorder = new MediaRecorder(stream);
          rec.mediaRecorder = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) rec.chunks.push(ev.data);
          };
          recorder.start();
        })
        .catch(() => showToast(t("toastMicDemoNote"), "secondary"));
    } else {
      showToast(t("toastMicDemoNote"), "secondary");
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
