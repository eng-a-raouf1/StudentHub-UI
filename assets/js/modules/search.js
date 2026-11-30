/* =========================================================
   C1: Global Search Module (People, Groups, Posts & Files)
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Search = (() => {
  "use strict";

  const { Store, UI, Modules } = window.StudentHub;
  const { t, loc, escapeHtml, sanitizeColor } = UI;

  let activeCategory = "all";

  function collectAllPeople() {
    const d = Store.state.data;
    const myId = d.currentUser?.user_id;
    const seen = new Set();
    const list = [];

    const add = (u) => {
      if (!u || !u.user_id || u.user_id === myId || seen.has(u.user_id)) return;
      seen.add(u.user_id);
      list.push(u);
    };

    (d.friends || []).forEach(add);
    (d.suggestedUsers || []).forEach(add);
    (d.studentDirectory || []).forEach(add);
    (d.pendingRequests || []).forEach(add);
    return list;
  }

  function searchAll(rawQuery) {
    const q = String(rawQuery || "")
      .trim()
      .toLowerCase();
    if (!q) {
      return { people: [], groups: [], posts: [], files: [] };
    }

    const d = Store.state.data;
    const profSvc = window.StudentHub.Services.Profile;

    const people = collectAllPeople().filter((u) => {
      if (profSvc?.isUserBlocked(u.user_id)) return false;
      const name = loc(u.name || u.full_name || "").toLowerCase();
      const faculty = loc(u.faculty || "").toLowerCase();
      return name.includes(q) || faculty.includes(q);
    });

    const groups = (d.groups || []).filter((g) => {
      const name = loc(g.name || "").toLowerCase();
      const desc = loc(g.description || "").toLowerCase();
      const fac = loc(g.faculty || "").toLowerCase();
      const cat = String(g.category || "").toLowerCase();
      return name.includes(q) || desc.includes(q) || fac.includes(q) || cat.includes(q);
    });

    const posts = (d.posts || []).filter((p) => {
      const content = loc(p.content || "").toLowerCase();
      const author = loc(p.author || "").toLowerCase();
      const fac = loc(p.faculty || "").toLowerCase();
      return content.includes(q) || author.includes(q) || fac.includes(q);
    });

    const files = [];
    (d.posts || []).forEach((p) => {
      if (p.attachment && p.attachment.name) {
        const fname = String(p.attachment.name).toLowerCase();
        const author = loc(p.author || "").toLowerCase();
        if (fname.includes(q) || author.includes(q)) {
          files.push({
            kind: "post",
            id: p.post_id,
            name: p.attachment.name,
            size: p.attachment.size || "",
            subtitle: loc(p.author || "")
          });
        }
      }
    });
    (d.groups || []).forEach((g) => {
      (g.pdfs || []).forEach((pdf) => {
        const title = String(pdf.title || "").toLowerCase();
        const uploader = loc(pdf.uploader || "").toLowerCase();
        const gName = loc(g.name || "").toLowerCase();
        if (title.includes(q) || uploader.includes(q) || gName.includes(q)) {
          files.push({
            kind: "group",
            groupId: g.group_id,
            name: pdf.title,
            size: pdf.size || "",
            subtitle: `${loc(g.name || "")} • ${loc(pdf.uploader || "")}`
          });
        }
      });
    });

    return { people, groups, posts, files };
  }

  function renderResultsMarkup(rawQuery) {
    const q = String(rawQuery || "").trim();
    if (!q) {
      return `<div class="small text-body-secondary text-center py-3">${escapeHtml(t("searchHint"))}</div>`;
    }

    const res = searchAll(q);
    const total = res.people.length + res.groups.length + res.posts.length + res.files.length;

    const cats = [
      { key: "all", label: t("searchCatAll"), count: total },
      { key: "people", label: t("searchCatPeople"), count: res.people.length },
      { key: "groups", label: t("searchCatGroups"), count: res.groups.length },
      { key: "posts", label: t("searchCatPosts"), count: res.posts.length },
      { key: "files", label: t("searchCatFiles"), count: res.files.length }
    ];

    const pillsHtml = `
      <div class="sh-search-cats d-flex gap-1 overflow-x-auto pb-2 mb-2 border-bottom">
        ${cats
          .map(
            (c) => `
          <button
            type="button"
            class="btn btn-sm rounded-pill sh-search-cat-btn ${
              activeCategory === c.key ? "btn-primary" : "btn-outline-secondary"
            }"
            data-search-cat="${c.key}"
          >
            ${escapeHtml(c.label)} <span class="opacity-75">(${c.count})</span>
          </button>`
          )
          .join("")}
      </div>`;

    if (total === 0) {
      return `
        ${pillsHtml}
        <div class="text-center text-body-secondary py-4 small">
          <i class="bi bi-search fs-3 d-block mb-2 opacity-50"></i>
          ${escapeHtml(t("searchNoResults"))}
        </div>`;
    }

    const showPeople = (activeCategory === "all" || activeCategory === "people") && res.people.length > 0;
    const showGroups = (activeCategory === "all" || activeCategory === "groups") && res.groups.length > 0;
    const showPosts = (activeCategory === "all" || activeCategory === "posts") && res.posts.length > 0;
    const showFiles = (activeCategory === "all" || activeCategory === "files") && res.files.length > 0;

    if (!showPeople && !showGroups && !showPosts && !showFiles) {
      return `
        ${pillsHtml}
        <div class="text-center text-body-secondary py-4 small">
          <i class="bi bi-search fs-3 d-block mb-2 opacity-50"></i>
          ${escapeHtml(t("searchNoResults"))}
        </div>`;
    }

    let sectionsHtml = "";

    if (showPeople) {
      sectionsHtml += `
        <div class="mb-2">
          <div class="x-small fw-bold text-body-secondary px-2 mb-1">${escapeHtml(t("searchCatPeople"))}</div>
          ${res.people
            .slice(0, 5)
            .map((u) => {
              const name = loc(u.name || u.full_name);
              const init = loc(u.initials || "؟");
              const fac = loc(u.faculty || "");
              return `
              <button type="button" class="sh-search-item btn btn-link text-decoration-none text-start w-100 d-flex align-items-center gap-2 p-2 rounded-3" data-search-nav-person="${
                u.user_id
              }">
                <span class="sh-avatar sh-avatar-sm text-white fw-bold flex-shrink-0" style="background:${sanitizeColor(
                  u.avatarColor
                )}">${escapeHtml(init)}</span>
                <span class="min-w-0 flex-grow-1">
                  <span class="d-block small fw-bold text-body text-truncate">${escapeHtml(name)}</span>
                  <span class="d-block x-small text-body-secondary text-truncate">${escapeHtml(fac)}</span>
                </span>
                <i class="bi bi-person-badge text-primary flex-shrink-0"></i>
              </button>`;
            })
            .join("")}
        </div>`;
    }

    if (showGroups) {
      sectionsHtml += `
        <div class="mb-2">
          <div class="x-small fw-bold text-body-secondary px-2 mb-1">${escapeHtml(t("searchCatGroups"))}</div>
          ${res.groups
            .slice(0, 5)
            .map(
              (g) => `
              <button type="button" class="sh-search-item btn btn-link text-decoration-none text-start w-100 d-flex align-items-center gap-2 p-2 rounded-3" data-search-nav-group="${
                g.group_id
              }">
                <span class="sh-avatar sh-avatar-sm bg-primary-subtle text-primary fw-bold flex-shrink-0">
                  <i class="bi bi-collection-fill"></i>
                </span>
                <span class="min-w-0 flex-grow-1">
                  <span class="d-block small fw-bold text-body text-truncate">${escapeHtml(loc(g.name))}</span>
                  <span class="d-block x-small text-body-secondary text-truncate">${escapeHtml(loc(g.faculty))}</span>
                </span>
                <i class="bi bi-chevron-${Store.state.lang === "ar" ? "left" : "right"} text-body-secondary flex-shrink-0"></i>
              </button>`
            )
            .join("")}
        </div>`;
    }

    if (showPosts) {
      sectionsHtml += `
        <div class="mb-2">
          <div class="x-small fw-bold text-body-secondary px-2 mb-1">${escapeHtml(t("searchCatPosts"))}</div>
          ${res.posts
            .slice(0, 5)
            .map(
              (p) => `
              <button type="button" class="sh-search-item btn btn-link text-decoration-none text-start w-100 d-flex align-items-center gap-2 p-2 rounded-3" data-search-nav-post="${
                p.post_id
              }">
                <span class="sh-avatar sh-avatar-sm text-white fw-bold flex-shrink-0" style="background:${sanitizeColor(
                  p.avatarColor
                )}">${escapeHtml(loc(p.initials))}</span>
                <span class="min-w-0 flex-grow-1">
                  <span class="d-block small fw-bold text-body text-truncate">${escapeHtml(loc(p.author))}</span>
                  <span class="d-block x-small text-body-secondary text-truncate">${escapeHtml(
                    loc(p.content).slice(0, 90)
                  )}</span>
                </span>
                <i class="bi bi-file-text text-primary flex-shrink-0"></i>
              </button>`
            )
            .join("")}
        </div>`;
    }

    if (showFiles) {
      sectionsHtml += `
        <div class="mb-1">
          <div class="x-small fw-bold text-body-secondary px-2 mb-1">${escapeHtml(t("searchCatFiles"))}</div>
          ${res.files
            .slice(0, 5)
            .map((f) => {
              const attr =
                f.kind === "group"
                  ? `data-search-nav-group-file="${f.groupId}"`
                  : `data-search-nav-post="${f.id}"`;
              return `
              <button type="button" class="sh-search-item btn btn-link text-decoration-none text-start w-100 d-flex align-items-center gap-2 p-2 rounded-3" ${attr}>
                <span class="sh-avatar sh-avatar-sm bg-danger-subtle text-danger fw-bold flex-shrink-0">
                  <i class="bi bi-file-earmark-pdf-fill"></i>
                </span>
                <span class="min-w-0 flex-grow-1">
                  <span class="d-block small fw-bold text-body text-truncate">${escapeHtml(f.name)}</span>
                  <span class="d-block x-small text-body-secondary text-truncate">${escapeHtml(
                    f.subtitle
                  )} ${f.size ? `• ${escapeHtml(f.size)}` : ""}</span>
                </span>
              </button>`;
            })
            .join("")}
        </div>`;
    }

    return `${pillsHtml}<div class="sh-search-results-scroll">${sectionsHtml}</div>`;
  }

  function renderUI(query) {
    const q = String(query ?? Store.state.searchQuery ?? "");
    const markup = renderResultsMarkup(q);

    const desktopBox = document.getElementById("desktop-search-results");
    if (desktopBox) {
      if (q.trim()) {
        desktopBox.innerHTML = markup;
        desktopBox.classList.remove("d-none");
      } else {
        desktopBox.innerHTML = "";
        desktopBox.classList.add("d-none");
      }
    }

    const mobileBox = document.getElementById("mobile-search-results");
    if (mobileBox) {
      mobileBox.innerHTML = markup;
    }
  }

  function closeSearchOverlays() {
    const desktopBox = document.getElementById("desktop-search-results");
    if (desktopBox) desktopBox.classList.add("d-none");
    const mobileSheet = document.getElementById("mobileSearchSheet");
    if (mobileSheet && mobileSheet.classList.contains("show") && window.bootstrap?.Offcanvas) {
      bootstrap.Offcanvas.getInstance(mobileSheet)?.hide();
    }
  }

  function bind(ctx) {
    const s = Store.state;
    const { router } = ctx;

    document.getElementById("global-search-input")?.addEventListener("focus", () => {
      if (s.searchQuery.trim()) renderUI(s.searchQuery);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        document.getElementById("desktop-search-results")?.classList.add("d-none");
      }
    });

    document.addEventListener("click", (e) => {
      const catBtn = e.target.closest("[data-search-cat]");
      if (catBtn) {
        activeCategory = catBtn.dataset.searchCat;
        renderUI(s.searchQuery);
        return;
      }

      const personBtn = e.target.closest("[data-search-nav-person]");
      if (personBtn) {
        const uid = Number(personBtn.dataset.searchNavPerson);
        closeSearchOverlays();
        Modules.Profile?.openStudentQuickProfile(uid, router.switchStudentTab);
        return;
      }

      const groupBtn = e.target.closest("[data-search-nav-group]");
      if (groupBtn) {
        s.activeGroupId = Number(groupBtn.dataset.searchNavGroup);
        s.activeGroupSubTab = "posts";
        closeSearchOverlays();
        router.switchStudentTab("groups");
        return;
      }

      const groupFileBtn = e.target.closest("[data-search-nav-group-file]");
      if (groupFileBtn) {
        s.activeGroupId = Number(groupFileBtn.dataset.searchNavGroupFile);
        s.activeGroupSubTab = "files";
        closeSearchOverlays();
        router.switchStudentTab("groups");
        return;
      }

      const postBtn = e.target.closest("[data-search-nav-post]");
      if (postBtn) {
        const pid = Number(postBtn.dataset.searchNavPost);
        closeSearchOverlays();
        router.switchStudentTab("feed");
        setTimeout(() => {
          const el =
            document.querySelector(`[data-post-id="${pid}"]`) || document.getElementById(`post-${pid}`);
          el?.scrollIntoView({ behavior: "smooth", block: "center" });
        }, 60);
        return;
      }

      if (!e.target.closest("#sh-global-search-form")) {
        document.getElementById("desktop-search-results")?.classList.add("d-none");
      }
    });
  }

  return {
    searchAll,
    renderUI,
    bind
  };
})();
