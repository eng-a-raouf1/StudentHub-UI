/* =========================================================
   WhatsApp-Style Floating Emoji Picker Module
   Supports Categories, Search, Recent History, RTL/LTR & Light/Dark
   Targets: Create Post Composer, Comments, Split Chat & Mini Chat
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.EmojiPicker = (() => {
  "use strict";

  const { STORAGE_KEYS } = window.StudentHub.Config;
  const { t, escapeHtml, insertTextAtCursor } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  const CATEGORIES = [
    { id: "recent", icon: "bi-clock-history", labelKey: "emojiCatRecent" },
    { id: "faces", icon: "bi-emoji-smile", labelKey: "emojiCatFaces" },
    { id: "hands", icon: "bi-hand-thumbs-up", labelKey: "emojiCatHands" },
    { id: "study", icon: "bi-mortarboard", labelKey: "emojiCatStudy" },
    { id: "hearts", icon: "bi-heart", labelKey: "emojiCatHearts" },
    { id: "events", icon: "bi-stars", labelKey: "emojiCatEvents" }
  ];

  const EMOJI_BANK = [
    // Faces
    { g: "😀", c: "faces", k: "grin happy smile سعيد مبتسم فرح" },
    { g: "😄", c: "faces", k: "laugh joy ضحك مبسوط" },
    { g: "😅", c: "faces", k: "sweat nervous relief توتر محرج" },
    { g: "😂", c: "faces", k: "lol tears laugh ضحك دموع" },
    { g: "🤣", c: "faces", k: "rofl funny مضحك جدا" },
    { g: "😊", c: "faces", k: "blush warm لطيف ابتسامة" },
    { g: "😇", c: "faces", k: "angel good بريء ملاك" },
    { g: "🙂", c: "faces", k: "slight smile لطيف هادئ" },
    { g: "😉", c: "faces", k: "wink غمزة" },
    { g: "😌", c: "faces", k: "relieved calm راحة هدوء" },
    { g: "😍", c: "faces", k: "heart eyes love حب اعجاب" },
    { g: "🥰", c: "faces", k: "hearts care مودة حب" },
    { g: "😘", c: "faces", k: "kiss قبلة" },
    { g: "😜", c: "faces", k: "crazy playful مرح" },
    { g: "🤔", c: "faces", k: "think question تفكير سؤال" },
    { g: "🤨", c: "faces", k: "raised eyebrow شك استغراب" },
    { g: "😮", c: "faces", k: "wow surprised مفاجأة" },
    { g: "😢", c: "faces", k: "sad cry حزين دمعة" },
    { g: "😭", c: "faces", k: "sob امتحان صعب بكاء" },
    { g: "😤", c: "faces", k: "determined حماس اصرار" },
    { g: "🤯", c: "faces", k: "mindblown صدمة مخ" },
    { g: "🥳", c: "faces", k: "party celebrate احتفال نجاح" },
    { g: "🤩", c: "faces", k: "star eyes انبهار ممتاز" },
    { g: "😎", c: "faces", k: "cool sunglasses جامد ثقة" },
    { g: "🤓", c: "faces", k: "nerd study geek دحيح مذاكرة" },
    { g: "😴", c: "faces", k: "sleep tired تعب نوم سهر" },
    { g: "🥺", c: "faces", k: "pleading لطيف رجاء" },
    { g: "😬", c: "faces", k: "awkward محرج قلق" },

    // Hands
    { g: "👍", c: "hands", k: "thumbs up ok موافق اعجاب تمام" },
    { g: "👎", c: "hands", k: "thumbs down رفض" },
    { g: "👌", c: "hands", k: "ok perfect ممتاز تمام" },
    { g: "✌️", c: "hands", k: "peace victory نجاح نصر" },
    { g: "🤞", c: "hands", k: "fingers crossed حظ تمني" },
    { g: "👏", c: "hands", k: "clap bravo تصفيق تشجيع" },
    { g: "🙌", c: "hands", k: "celebrate raise hands يارب نجاح" },
    { g: "🫶", c: "hands", k: "heart hands شكر تقدير" },
    { g: "🤝", c: "hands", k: "handshake deal اتفاق تعاون" },
    { g: "🙏", c: "hands", k: "thanks please شكرا من فضلك" },
    { g: "💪", c: "hands", k: "strong effort قوة تشجيع شد حيلك" },
    { g: "✍️", c: "hands", k: "write notes كتابة ملخص" },
    { g: "👀", c: "hands", k: "eyes look انتباه شوف" },
    { g: "🧠", c: "hands", k: "brain smart ذكاء عقل" },
    { g: "💯", c: "hands", k: "hundred full mark درجة كاملة مية" },
    { g: "✅", c: "hands", k: "check done صح تم" },
    { g: "❌", c: "hands", k: "cross wrong خطأ" },
    { g: "⭐", c: "hands", k: "star favorite نجمة مميز" },

    // Study & Campus
    { g: "🎓", c: "study", k: "grad cap university تخرج جامعة طالب" },
    { g: "📚", c: "study", k: "books study كتب مذاكرة مواد" },
    { g: "📖", c: "study", k: "open book read قراءة كتاب" },
    { g: "📝", c: "study", k: "memo notes exam ملخص شيت امتحان" },
    { g: "📓", c: "study", k: "notebook كراسة محاضرة" },
    { g: "📑", c: "study", k: "bookmark tabs pdf ملف" },
    { g: "📌", c: "study", k: "pin important مهم تثبيت" },
    { g: "📎", c: "study", k: "paperclip attach مرفق" },
    { g: "📏", c: "study", k: "ruler engineering هندسة" },
    { g: "📐", c: "study", k: "triangle math هندسة رياضيات" },
    { g: "✏️", c: "study", k: "pencil قلم كتابة" },
    { g: "🖊️", c: "study", k: "pen قلم" },
    { g: "💻", c: "study", k: "laptop code cs لابتوب برمجة حاسبات" },
    { g: "🖥️", c: "study", k: "desktop pc كمبيوتر" },
    { g: "🔬", c: "study", k: "microscope lab معمل علوم" },
    { g: "🧪", c: "study", k: "chemistry lab تجربة كيمياء" },
    { g: "📊", c: "study", k: "chart graph إحصاء بيانات" },
    { g: "📅", c: "study", k: "calendar schedule جدول موعد" },
    { g: "⏰", c: "study", k: "alarm deadline وقت محاضرة" },
    { g: "☕", c: "study", k: "coffee study قهوة تركيز" },

    // Hearts & Symbols
    { g: "❤️", c: "hearts", k: "red heart love قلب حب" },
    { g: "🧡", c: "hearts", k: "orange heart قلب" },
    { g: "💛", c: "hearts", k: "yellow gold heart قلب ذهبي" },
    { g: "💚", c: "hearts", k: "green heart قلب" },
    { g: "💙", c: "hearts", k: "blue heart قلب" },
    { g: "💜", c: "hearts", k: "purple heart قلب" },
    { g: "🤍", c: "hearts", k: "white heart قلب ابيض" },
    { g: "💖", c: "hearts", k: "sparkle heart قلب" },
    { g: "✨", c: "hearts", k: "sparkles shine لمعان رائع" },
    { g: "⚡", c: "hearts", k: "lightning fast طاقة سريع" },
    { g: "🔥", c: "hearts", k: "fire hot نار حماس جامد" },
    { g: "💡", c: "hearts", k: "idea bulb فكرة مفيد" },
    { g: "🎯", c: "hearts", k: "target goal هدف" },
    { g: "🏆", c: "hearts", k: "trophy win جائزة تفوق" },
    { g: "🛡️", c: "hearts", k: "shield security أمان حماية" },
    { g: "🔔", c: "hearts", k: "bell alert تنبيه إشعار" },

    // Celebrations & Activities
    { g: "🎉", c: "events", k: "party popper احتفال تهنئة" },
    { g: "🎊", c: "events", k: "confetti مبروك" },
    { g: "🎈", c: "events", k: "balloon مناسبة" },
    { g: "🏅", c: "events", k: "medal وسام تفوق" },
    { g: "🥇", c: "events", k: "first place المركز الأول" },
    { g: "🚀", c: "events", k: "rocket launch انطلاق مشروع" },
    { g: "🌟", c: "events", k: "glowing star نجم" },
    { g: "☀️", c: "events", k: "sun morning صباح" },
    { g: "🌙", c: "events", k: "moon night مساء" },
    { g: "🎵", c: "events", k: "music صوت" },
    { g: "📷", c: "events", k: "camera photo صورة" },
    { g: "🎥", c: "events", k: "video فيديو" },
    { g: "⚽", c: "events", k: "football sport نشاط كرة" },
    { g: "🍕", c: "events", k: "pizza break بريك أكل" },
    { g: "🧃", c: "events", k: "drink عصير" }
  ];

  let activeCat = "faces";
  let searchQuery = "";
  let currentTargetId = null;
  let activeTriggerEl = null;

  function getPopoverEl() {
    let pop = document.getElementById("sh-emoji-picker-popover");
    if (!pop) {
      pop = document.createElement("div");
      pop.id = "sh-emoji-picker-popover";
      pop.className = "sh-wa-emoji-popover d-none shadow-lg";
      pop.setAttribute("role", "dialog");
      pop.setAttribute("aria-label", "Emoji Picker");
      document.body.appendChild(pop);
    }
    return pop;
  }

  function resolveInputByTarget(targetKey) {
    if (!targetKey) return null;
    if (targetKey === "composer") return document.getElementById("new-post-content");
    if (targetKey === "split") return document.getElementById("split-chat-text-input");
    if (targetKey.startsWith("comment:")) {
      const pid = targetKey.split(":")[1];
      return document.querySelector(`[data-comment-input="${pid}"]`);
    }
    if (targetKey.startsWith("mini:")) {
      const pid = targetKey.split(":")[1];
      return document.querySelector(`[data-mini-input="${pid}"]`);
    }
    return null;
  }

  function recordRecentEmoji(glyph) {
    const s = store();
    const list = [glyph, ...(s.recentEmojis || []).filter((e) => e !== glyph)].slice(0, 18);
    s.recentEmojis = list;
    try {
      localStorage.setItem(STORAGE_KEYS.RECENT_EMOJIS, JSON.stringify(list));
    } catch (_) {}
  }

  function positionPopover() {
    const pop = getPopoverEl();
    if (!activeTriggerEl || !document.body.contains(activeTriggerEl)) {
      close();
      return;
    }
    const rect = activeTriggerEl.getBoundingClientRect();
    const popW = Math.min(316, window.innerWidth - 16);
    const popH = 330;
    pop.style.width = `${popW}px`;

    let top = rect.top - popH - 8;
    if (top < 8) {
      top = Math.min(window.innerHeight - popH - 8, rect.bottom + 8);
    }
    const isRtl = document.documentElement.dir === "rtl";
    let left = isRtl ? rect.left : rect.right - popW;
    if (left + popW > window.innerWidth - 8) left = window.innerWidth - popW - 8;
    if (left < 8) left = 8;

    pop.style.top = `${Math.max(8, top)}px`;
    pop.style.left = `${left}px`;
  }

  function renderPopoverContent() {
    const pop = getPopoverEl();
    const q = searchQuery.trim().toLowerCase();
    const recents = store().recentEmojis || [];

    const tabsHtml = CATEGORIES.map(
      (cat) => `
      <button
        type="button"
        class="btn btn-sm sh-wa-cat-btn ${!q && activeCat === cat.id ? "active" : ""}"
        data-emoji-cat="${cat.id}"
        title="${escapeHtml(t(cat.labelKey))}"
      >
        <i class="bi ${cat.icon}"></i>
      </button>`
    ).join("");

    let items = [];
    if (q) {
      items = EMOJI_BANK.filter((e) => e.k.toLowerCase().includes(q) || e.g.includes(q)).map((e) => e.g);
    } else if (activeCat === "recent") {
      items = recents;
    } else {
      items = EMOJI_BANK.filter((e) => e.c === activeCat).map((e) => e.g);
    }

    const activeCatMeta = CATEGORIES.find((c) => c.id === activeCat);
    const headingText = q ? `${t("emojiCatSearchResults") || "Search"}` : t(activeCatMeta?.labelKey || "emojiCatFaces");

    const gridHtml = items.length
      ? `<div class="sh-wa-emoji-grid">
           ${items
             .map(
               (g) => `
             <button type="button" class="sh-wa-emoji-item" data-pick-emoji="${escapeHtml(g)}">${g}</button>`
             )
             .join("")}
         </div>`
      : `<div class="text-center text-body-secondary x-small py-4">${escapeHtml(t("emojiNoResults"))}</div>`;

    pop.innerHTML = `
      <div class="p-2 border-bottom">
        <div class="input-group input-group-sm">
          <span class="input-group-text bg-transparent border-end-0"><i class="bi bi-search"></i></span>
          <input
            type="search"
            id="sh-emoji-search-input"
            class="form-control border-start-0"
            value="${escapeHtml(searchQuery)}"
            placeholder="${escapeHtml(t("emojiSearchPlaceholder"))}"
          />
        </div>
      </div>
      <div class="d-flex justify-content-between px-2 py-1 border-bottom bg-body-tertiary">
        ${tabsHtml}
      </div>
      <div class="px-2 pt-2 pb-1 x-small fw-bold text-body-secondary">${escapeHtml(headingText)}</div>
      <div class="sh-wa-emoji-scroll px-2 pb-2">${gridHtml}</div>`;
  }

  function open(targetKey, triggerEl) {
    const pop = getPopoverEl();
    if (currentTargetId === targetKey && !pop.classList.contains("d-none")) {
      close();
      return;
    }
    currentTargetId = targetKey;
    activeTriggerEl = triggerEl;
    searchQuery = "";
    pop.classList.remove("d-none");
    renderPopoverContent();
    positionPopover();
  }

  function close() {
    const pop = document.getElementById("sh-emoji-picker-popover");
    if (pop) pop.classList.add("d-none");
    currentTargetId = null;
    activeTriggerEl = null;
    searchQuery = "";
  }

  function bindEvents() {
    document.addEventListener("click", (e) => {
      const trigger = e.target.closest("[data-emoji-trigger]");
      if (trigger) {
        e.stopPropagation();
        open(trigger.dataset.emojiTrigger, trigger);
        return;
      }

      const pop = document.getElementById("sh-emoji-picker-popover");
      if (!pop || pop.classList.contains("d-none")) return;

      const catBtn = e.target.closest("[data-emoji-cat]");
      if (catBtn) {
        activeCat = catBtn.dataset.emojiCat;
        searchQuery = "";
        renderPopoverContent();
        return;
      }

      const pickBtn = e.target.closest("[data-pick-emoji]");
      if (pickBtn) {
        const glyph = pickBtn.dataset.pickEmoji;
        const inputEl = resolveInputByTarget(currentTargetId);
        if (inputEl) {
          insertTextAtCursor(inputEl, glyph);
        }
        recordRecentEmoji(glyph);
        if (!searchQuery && activeCat === "recent") {
          renderPopoverContent();
        }
        return;
      }

      if (!e.target.closest("#sh-emoji-picker-popover")) {
        close();
      }
    });

    document.addEventListener("input", (e) => {
      if (e.target.id === "sh-emoji-search-input") {
        searchQuery = e.target.value;
        const scrollWrap = document.querySelector("#sh-emoji-picker-popover .sh-wa-emoji-scroll");
        renderPopoverContent();
        const freshInput = document.getElementById("sh-emoji-search-input");
        if (freshInput) {
          freshInput.focus();
          freshInput.setSelectionRange(searchQuery.length, searchQuery.length);
        }
        if (scrollWrap) scrollWrap.scrollTop = 0;
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") close();
    });

    window.addEventListener("resize", () => {
      const pop = document.getElementById("sh-emoji-picker-popover");
      if (pop && !pop.classList.contains("d-none")) positionPopover();
    });
  }

  return { open, close, bindEvents };
})();
