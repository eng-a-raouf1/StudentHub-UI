/* =========================================================
   Chat, Messenger, Voice & Call Event Handlers Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.ChatEvents = (() => {
  "use strict";

  const { Config, Store, UI, Services, Modules } = window.StudentHub;
  const { ROUTES } = Config;
  const { t, sanitizeText, validateUploadFile, showToast, formatFileAttachmentMeta } = UI;

  function bind(ctx) {
    const s = Store.state;
    const { router, getCurrentPageName } = ctx;

    document.addEventListener("click", (e) => {
      const chatFilterBtn = e.target.closest("[data-chat-filter]");
      if (chatFilterBtn) {
        s.chatFilter = chatFilterBtn.dataset.chatFilter;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      if (e.target.closest("[data-reset-chat-filter]")) {
        s.chatFilter = "all";
        s.chatSearchQuery = "";
        Modules.Messenger.renderSplitChatView();
        return;
      }

      if (e.target.closest("#toggle-chat-info-btn")) {
        s.showChatInfoPanel = !s.showChatInfoPanel;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const selectPeerBtn = e.target.closest("[data-select-chat-peer]");
      if (selectPeerBtn) {
        if (s.voiceRecState) Modules.Messenger.stopVoiceRecording(false);
        const pid = Number(selectPeerBtn.dataset.selectChatPeer);
        s.activeChatPeerId = pid;
        s.mobileShowChat = true;
        Services.Chat.markConversationRead(pid);
        Modules.Messenger.renderSplitChatView();
        Modules.Navbar.renderMessagesDropdown();
        return;
      }

      if (e.target.closest("#mobile-chat-back-btn")) {
        if (s.voiceRecState) Modules.Messenger.stopVoiceRecording(false);
        s.mobileShowChat = false;
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const minMiniBtn = e.target.closest("[data-minimize-mini]");
      if (minMiniBtn) {
        const pid = Number(minMiniBtn.dataset.minimizeMini);
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        if (!s.minimizedChatHeads.includes(pid)) s.minimizedChatHeads.push(pid);
        Modules.Messenger.renderFloatingChatDock();
        return;
      }

      const restoreMiniBtn = e.target.closest("[data-restore-mini]");
      if (restoreMiniBtn) {
        Modules.Messenger.openFloatingChat(
          Number(restoreMiniBtn.dataset.restoreMini),
          router.switchStudentTab
        );
        return;
      }

      const closeMiniBtn = e.target.closest("[data-close-mini]");
      if (closeMiniBtn) {
        const pid = Number(closeMiniBtn.dataset.closeMini);
        if (s.voiceRecState && String(s.voiceRecState.targetKey) === String(pid)) {
          Modules.Messenger.stopVoiceRecording(false);
        }
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== pid);
        Modules.Messenger.renderFloatingChatDock();
        return;
      }

      const expandMiniBtn = e.target.closest("[data-expand-mini]");
      if (expandMiniBtn) {
        const pid = Number(expandMiniBtn.dataset.expandMini);
        s.activeChatPeerId = pid;
        s.openFloatingChats = s.openFloatingChats.filter((id) => id !== pid);
        s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== pid);
        router.switchStudentTab("chat");
        return;
      }

      const mutePeerBtn = e.target.closest("[data-toggle-mute-peer]");
      if (mutePeerBtn) {
        const pid = Number(mutePeerBtn.dataset.toggleMutePeer);
        if (s.mutedPeerIds.has(pid)) s.mutedPeerIds.delete(pid);
        else s.mutedPeerIds.add(pid);
        Modules.Messenger.renderSplitChatView();
        return;
      }

      const callBtn = e.target.closest("[data-start-call]");
      if (callBtn) {
        const [pidStr, type] = callBtn.dataset.startCall.split(":");
        Modules.Messenger.openCallModal(Number(pidStr), type || "audio");
        return;
      }

      if (e.target.closest("[data-call-toggle='mute']") && s.activeCallState) {
        s.activeCallState.muted = !s.activeCallState.muted;
        const btn = e.target.closest("[data-call-toggle='mute']");
        btn.className = `btn ${
          s.activeCallState.muted ? "btn-warning" : "btn-light bg-opacity-25 text-white border-0"
        } rounded-circle`;
        const icon = btn.querySelector("i");
        if (icon) icon.className = `bi ${s.activeCallState.muted ? "bi-mic-mute-fill" : "bi-mic-fill"}`;
        return;
      }

      if (e.target.closest("[data-call-end]")) {
        if (s.activeCallState?.timerId) clearInterval(s.activeCallState.timerId);
        s.activeCallState = null;
        bootstrap.Modal.getInstance(document.getElementById("callModal"))?.hide();
        return;
      }

      const msgReactBtn = e.target.closest("[data-react-msg]");
      if (msgReactBtn) {
        const [pidStr, idxStr, em] = msgReactBtn.dataset.reactMsg.split(":");
        const peerId = Number(pidStr);
        const msg = (s.data.conversations[peerId] || [])[Number(idxStr)];
        if (msg) {
          msg.reaction = msg.reaction === em ? null : em;
          Modules.Messenger.updateChatPanesForPeer(peerId);
        }
        return;
      }

      const voicePlayBtn = e.target.closest("[data-toggle-voice]");
      if (voicePlayBtn) {
        Modules.Messenger.toggleVoicePlayback(voicePlayBtn.dataset.toggleVoice);
        return;
      }

      const startVoiceBtn = e.target.closest("[data-start-voice-rec]");
      if (startVoiceBtn) {
        const [mode, pidStr] = startVoiceBtn.dataset.startVoiceRec.split(":");
        Modules.Messenger.startVoiceRecording(mode, Number(pidStr));
        return;
      }

      if (e.target.closest("[data-cancel-voice-rec]")) {
        Modules.Messenger.stopVoiceRecording(false);
        return;
      }

      if (e.target.closest("[data-send-voice-rec]")) {
        Modules.Messenger.stopVoiceRecording(true);
        return;
      }

      const clearChatAttBtn = e.target.closest("[data-clear-chat-att]");
      if (clearChatAttBtn) {
        const tgt = clearChatAttBtn.dataset.clearChatAtt;
        if (tgt === "split") s.pendingChatAttachment = null;
        else delete s.floatingPendingAttachments[tgt];
        Modules.Messenger.updateAttachmentPreviewDOM(tgt);
        return;
      }

      const chatBtn = e.target.closest("[data-open-chat]");
      if (chatBtn) {
        const pid = Number(chatBtn.dataset.openChat);
        if (Modules.Messenger && getCurrentPageName() === "student") {
          Modules.Messenger.openFloatingChat(pid, router.switchStudentTab);
        } else {
          window.location.href = `${ROUTES.STUDENT}?tab=chat&peer=${encodeURIComponent(pid)}`;
        }
      }
    });

    // Chat File Attachments
    document.addEventListener("change", (e) => {
      if (e.target.id === "split-chat-attach-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        s.pendingChatAttachment = formatFileAttachmentMeta(file);
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        e.target.value = "";
        return;
      }

      if (e.target.id === "split-chat-video-input") {
        const file = e.target.files?.[0];
        if (!file) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          e.target.value = "";
          return;
        }
        s.pendingChatAttachment = formatFileAttachmentMeta(file, "video");
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        e.target.value = "";
        return;
      }

      const miniAttInput = e.target.closest("[data-mini-attach-input]");
      if (miniAttInput) {
        const file = miniAttInput.files?.[0];
        const pid = miniAttInput.dataset.miniAttachInput;
        if (!file || !pid) return;
        const check = validateUploadFile(file, "media");
        if (!check.ok) {
          showToast(t(check.errorKey), "warning");
          miniAttInput.value = "";
          return;
        }
        s.floatingPendingAttachments[pid] = formatFileAttachmentMeta(file);
        Modules.Messenger.updateAttachmentPreviewDOM(pid);
        miniAttInput.value = "";
      }
    });

    // Preserve mobile keyboard focus when clicking chat submit
    document.addEventListener("mousedown", (e) => {
      if (
        e.target.closest(
          "#split-chat-form button[type='submit'], [data-mini-chat-form] button[type='submit']"
        )
      ) {
        e.preventDefault();
      }
    });

    // Chat Search & Dynamic Submit Icon
    document.addEventListener("input", (e) => {
      if (e.target.id === "split-chat-search") {
        s.chatSearchQuery = e.target.value;
        Modules.Messenger.renderSplitChatView();
        const input = document.getElementById("split-chat-search");
        if (input) {
          input.focus();
          input.setSelectionRange(input.value.length, input.value.length);
        }
        return;
      }

      if (e.target.id === "split-chat-text-input") {
        const icon = document.getElementById("split-chat-submit-icon");
        if (icon) icon.className = e.target.value.trim() ? "bi bi-send-fill" : "bi bi-hand-thumbs-up-fill";
        return;
      }

      const miniInp = e.target.closest("[data-mini-input]");
      if (miniInp) {
        const pid = miniInp.dataset.miniInput;
        const icon = document.querySelector(`[data-mini-submit-icon="${pid}"]`);
        if (icon) icon.className = miniInp.value.trim() ? "bi bi-send-fill" : "bi bi-hand-thumbs-up-fill";
      }
    });

    // Chat Form Submissions
    document.addEventListener("submit", (e) => {
      if (e.target.id === "split-chat-form") {
        e.preventDefault();
        const peerId = s.activeChatPeerId;
        const textInput = document.getElementById("split-chat-text-input");
        const rawText = sanitizeText(textInput?.value, 2000);
        const attachment = s.pendingChatAttachment;
        const text = !rawText && !attachment ? "👍" : rawText;

        if (!peerId) return;
        s.pendingChatAttachment = null;
        if (textInput) {
          textInput.value = "";
          textInput.focus();
        }
        const icon = document.getElementById("split-chat-submit-icon");
        if (icon) icon.className = "bi bi-hand-thumbs-up-fill";
        Modules.Messenger.updateAttachmentPreviewDOM("split");
        Modules.Messenger.sendChatMessage(peerId, text, attachment);
        return;
      }

      const miniForm = e.target.closest("[data-mini-chat-form]");
      if (miniForm) {
        e.preventDefault();
        const pidStr = miniForm.dataset.miniChatForm;
        const peerId = Number(pidStr);
        const textInput = miniForm.querySelector(`[data-mini-input="${pidStr}"]`);
        const rawText = sanitizeText(textInput?.value, 2000);
        const attachment = s.floatingPendingAttachments[pidStr] || null;
        const text = !rawText && !attachment ? "👍" : rawText;

        delete s.floatingPendingAttachments[pidStr];
        if (textInput) {
          textInput.value = "";
          textInput.focus();
        }
        const icon = document.querySelector(`[data-mini-submit-icon="${pidStr}"]`);
        if (icon) icon.className = "bi bi-hand-thumbs-up-fill";
        Modules.Messenger.updateAttachmentPreviewDOM(pidStr);
        Modules.Messenger.sendChatMessage(peerId, text, attachment);
      }
    });

    document.getElementById("callModal")?.addEventListener("hidden.bs.modal", () => {
      if (s.activeCallState?.timerId) clearInterval(s.activeCallState.timerId);
      s.activeCallState = null;
    });

    let lastWasMobile = window.innerWidth < 768;
    window.addEventListener("resize", () => {
      const nowMobile = window.innerWidth < 768;
      if (nowMobile !== lastWasMobile) {
        lastWasMobile = nowMobile;
        if (getCurrentPageName() === "student" && s.studentTab === "chat") {
          Modules.Messenger?.renderSplitChatView();
        }
        Modules.Messenger?.renderFloatingChatDock();
      }
    });
  }

  return { bind };
})();
