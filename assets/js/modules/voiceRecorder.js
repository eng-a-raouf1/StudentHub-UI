/* =========================================================
   Voice Recorder & Audio Playback Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.VoiceRecorder = (() => {
  "use strict";

  const { t, escapeHtml, sanitizeUrl, showToast } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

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
      view.setUint32(16, 16, true);
      view.setUint16(20, 1, true);
      view.setUint16(22, 1, true);
      view.setUint32(24, sampleRate, true);
      view.setUint32(28, sampleRate, true);
      view.setUint16(32, 1, true);
      view.setUint16(34, 8, true);
      writeStr(36, "data");
      view.setUint32(40, numSamples, true);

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

  function stopVoiceRecording(commit, sendChatMessageFn) {
    const s = store();
    const rec = s.voiceRecState;
    if (!rec) return;
    if (rec.timerId) clearInterval(rec.timerId);
    const durationSec = Math.max(1, rec.seconds);
    const sizeLabel = formatMmSs(durationSec);
    const targetKey = rec.targetKey;
    const peerId = rec.peerId;
    const sendFn =
      typeof sendChatMessageFn === "function"
        ? sendChatMessageFn
        : window.StudentHub.Modules.Messenger?.sendChatMessage;

    const finalizeRec = (audioUrl = null, blob = null) => {
      s.voiceRecState = null;
      updateVoiceBarDOM(targetKey);
      const voiceBtn =
        targetKey === "split"
          ? document.getElementById("split-chat-voice-btn")
          : document.querySelector(`[data-mini-win="${peerId}"] [data-start-voice-rec]`);
      if (voiceBtn) voiceBtn.classList.remove("btn-danger", "text-white");

      if (commit && peerId && sendFn) {
        const usableAudioUrl = audioUrl || createPlayableToneWavDataUrl(durationSec);
        sendFn(peerId, null, {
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

  function startVoiceRecording(mode, peerId, sendChatMessageFn) {
    const s = store();
    const targetKey = mode === "split" ? "split" : String(peerId);
    if (s.voiceRecState) {
      const sameTarget = String(s.voiceRecState.targetKey) === targetKey;
      stopVoiceRecording(sameTarget, sendChatMessageFn);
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

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      typeof MediaRecorder !== "undefined"
    ) {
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
    updateVoiceBarDOM,
    stopVoicePlaybackUI,
    toggleVoicePlayback,
    stopVoiceRecording,
    startVoiceRecording
  };
})();
