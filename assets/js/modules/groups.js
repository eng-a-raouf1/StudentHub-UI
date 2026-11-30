/* =========================================================
   University Groups Directory, Detail & Moderator Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Groups = (() => {
  "use strict";

  const { t, loc, escapeHtml, renderEmptyState } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function renderGroupDetail(groupId) {
    const detailEl = document.getElementById("group-detail-container");
    const s = store();
    const group = s.data.groups.find((g) => g.group_id === groupId);
    if (!detailEl || !group) return;

    const groupPosts = s.data.posts.filter((p) => p.group_id === group.group_id);
    const subTab = s.activeGroupSubTab;
    const isMod = s.groupModPreview;
    const { renderPostCard } = window.StudentHub.Modules.Feed;

    detailEl.innerHTML = `
      <div class="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-outline-secondary btn-sm" id="back-to-groups-btn">
          <i class="bi bi-arrow-${s.lang === "ar" ? "right" : "left"} me-1"></i>
          ${escapeHtml(t("backToGroupsBtn"))}
        </button>

        <div class="form-check form-switch d-flex align-items-center gap-2 bg-body-tertiary px-3 py-2 rounded-pill border">
          <input class="form-check-input m-0" type="checkbox" role="switch" id="group-mod-preview-toggle" ${
            isMod ? "checked" : ""
          } />
          <label class="form-check-label small fw-semibold" for="group-mod-preview-toggle">
            <i class="bi bi-shield-fill-check text-primary me-1"></i>
            ${escapeHtml(t("modPreviewSwitch"))}
          </label>
        </div>
      </div>

      ${
        isMod
          ? `<div class="alert alert-info py-2 px-3 small fw-semibold mb-3">
              <i class="bi bi-shield-lock-fill me-1"></i>
              ${escapeHtml(t("modModeActiveHint"))}
            </div>`
          : ""
      }

      <div class="card sh-card overflow-hidden mb-3">
        <div class="sh-group-cover p-4 text-white d-flex flex-column justify-content-end">
          <div class="d-flex flex-wrap justify-content-between align-items-end gap-2">
            <div>
              <span class="badge bg-white text-primary fw-bold mb-2">${escapeHtml(loc(group.type))}</span>
              <h4 class="fw-bold mb-1">${escapeHtml(loc(group.name))}</h4>
              <p class="small mb-0 opacity-75">${escapeHtml(loc(group.description))}</p>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-dark bg-opacity-50 fs-6">${group.membersCount} ${escapeHtml(
                t("membersWord")
              )}</span>
              <button type="button" class="btn btn-sm ${
                group.joined ? "btn-light" : "btn-warning fw-semibold"
              }" data-toggle-join-group="${group.group_id}">
                ${escapeHtml(group.joined ? t("joinedGroup") : t("joinGroup"))}
              </button>
            </div>
          </div>
        </div>

        <div class="card-body p-2">
          <ul class="nav nav-pills gap-2">
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "posts" ? "active" : ""
              } fw-semibold" data-group-subtab="posts">
                <i class="bi bi-chat-square-text me-1"></i>
                ${escapeHtml(t("groupPostsTab"))} (${groupPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "files" ? "active" : ""
              } fw-semibold" data-group-subtab="files">
                <i class="bi bi-file-earmark-pdf me-1"></i>
                ${escapeHtml(t("groupFilesTab"))} (${group.pdfs.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "members" ? "active" : ""
              } fw-semibold" data-group-subtab="members">
                <i class="bi bi-people me-1"></i>
                ${escapeHtml(t("groupMembersTab"))} (${group.members.length})
              </button>
            </li>
          </ul>
        </div>
      </div>

      ${
        subTab === "posts"
          ? `
          <div class="card sh-card mb-3">
            <div class="card-body">
              <form id="group-post-form" class="d-flex flex-column gap-2">
                <textarea id="group-post-input" class="form-control sh-composer-input" rows="2" placeholder="${escapeHtml(
                  t("groupComposerPlaceholder")
                )}" required></textarea>
                <div class="text-end">
                  <button type="submit" class="btn btn-primary btn-sm fw-semibold">
                    <i class="bi bi-send-fill me-1"></i>${escapeHtml(t("publishPostBtn"))}
                  </button>
                </div>
              </form>
            </div>
          </div>
          <div class="d-flex flex-column gap-3">
            ${
              groupPosts.length
                ? groupPosts.map((p) => renderPostCard(p, { allowModeratorDelete: isMod })).join("")
                : renderEmptyState({ icon: "bi-chat-square-text", title: t("noGroupPosts") })
            }
          </div>
          `
          : subTab === "files"
            ? `
          <div class="card sh-card">
            <div class="card-header bg-transparent d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
              <h6 class="mb-0 fw-bold"><i class="bi bi-file-earmark-pdf-fill text-danger me-2"></i>${escapeHtml(
                t("groupFilesTab")
              )}</h6>
              <form id="group-pdf-upload-form" class="d-flex flex-wrap align-items-center gap-2 w-100 w-md-auto" novalidate>
                <input type="file" id="group-pdf-input" class="form-control form-control-sm flex-grow-1 min-w-0" accept=".pdf" required />
                <button type="submit" class="btn btn-primary btn-sm text-nowrap fw-semibold flex-shrink-0">
                  <i class="bi bi-upload me-1"></i>${escapeHtml(t("uploadPdfBtn"))}
                </button>
              </form>
            </div>
            <div class="card-body p-0">
              ${
                group.pdfs.length
                  ? `<div class="list-group list-group-flush">
                      ${group.pdfs
                        .map(
                          (pdf) => `
                        <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-3 sh-attach-card">
                          <div class="d-flex align-items-center gap-3 min-w-0 flex-grow-1">
                            <span class="sh-avatar sh-avatar-md bg-danger-subtle text-danger rounded-3 flex-shrink-0">
                              <i class="bi bi-file-earmark-pdf-fill fs-4"></i>
                            </span>
                            <div class="min-w-0 flex-grow-1">
                              <div class="fw-bold small sh-break-filename">${escapeHtml(pdf.title)}</div>
                              <div class="x-small text-body-secondary">
                                ${escapeHtml(pdf.size)} • ${escapeHtml(t("pdfUploadedBy"))} ${escapeHtml(
                                  loc(pdf.uploader)
                                )} • ${escapeHtml(pdf.date)}
                              </div>
                            </div>
                          </div>
                          <button type="button" class="btn btn-outline-primary btn-sm flex-shrink-0" data-download-pdf="${escapeHtml(
                            pdf.title
                          )}">
                            <i class="bi bi-download me-1"></i>${escapeHtml(t("downloadPdfBtn"))}
                          </button>
                        </div>`
                        )
                        .join("")}
                    </div>`
                  : `<div class="p-4 text-center text-body-secondary small">
                       <i class="bi bi-file-earmark-pdf fs-2 d-block mb-2 opacity-50"></i>${escapeHtml(t("noGroupPdfs"))}
                     </div>`
              }
            </div>
          </div>
          `
            : `
          <div class="card sh-card">
            <div class="card-body p-0">
              ${
                group.members.length
                  ? `<div class="list-group list-group-flush">
                ${group.members
                  .map(
                    (m) => `
                  <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                    <div class="d-flex align-items-center gap-3 ${m.user_id ? "sh-clickable-author" : ""}" ${
                      m.user_id ? `data-view-peer-profile="${m.user_id}"` : ""
                    }>
                      <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${m.avatarColor}">
                        ${escapeHtml(loc(m.initials))}
                      </span>
                      <div>
                        <div class="fw-bold small">
                          ${escapeHtml(loc(m.name))}
                          <span class="badge ${m.role === "moderator" ? "text-bg-amber-soft" : "text-bg-secondary"} ms-1">
                            ${escapeHtml(m.role === "moderator" ? t("memberRoleMod") : t("memberRoleMember"))}
                          </span>
                        </div>
                        <div class="x-small text-body-secondary">${escapeHtml(loc(m.faculty))}</div>
                      </div>
                    </div>
                    ${
                      isMod && m.user_id !== s.data.currentUser.user_id
                        ? `<div class="btn-group btn-group-sm">
                            <button type="button" class="btn btn-outline-primary" data-toggle-member-role="${
                              m.user_id
                            }">
                              ${escapeHtml(m.role === "moderator" ? t("demoteModBtn") : t("promoteModBtn"))}
                            </button>
                            <button type="button" class="btn btn-outline-danger" data-remove-member="${m.user_id}">
                              ${escapeHtml(t("removeMemberBtn"))}
                            </button>
                          </div>`
                        : ""
                    }
                  </div>`
                  )
                  .join("")}
              </div>`
                  : `<div class="p-4 text-center text-body-secondary small">${escapeHtml(t("noGroupMembersYet"))}</div>`
              }
            </div>
          </div>
          `
      }
    `;
  }

  function renderGroupsView() {
    const dirEl = document.getElementById("groups-directory-container");
    const detailEl = document.getElementById("group-detail-container");
    if (!dirEl || !detailEl) return;

    const s = store();
    if (s.groupsHubMode === "exams" && s.activeGroupId === null) {
      detailEl.classList.add("d-none");
      dirEl.classList.remove("d-none");
      dirEl.innerHTML = `
        <div class="d-flex flex-wrap gap-2 mb-3">
          <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="groups">
            <i class="bi bi-collection-fill me-1"></i>${escapeHtml(t("groupsTabLabel"))}
          </button>
          <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="courses">
            <i class="bi bi-journal-bookmark-fill me-1"></i>${escapeHtml(t("coursesTabLabel"))}
          </button>
          <button type="button" class="btn btn-sm sh-pill active" data-groups-hub-mode="exams">
            <i class="bi bi-calendar-event-fill me-1"></i>${escapeHtml(t("examsTabLabel"))}
          </button>
        </div>
        <div id="exams-section-container"></div>`;
      window.StudentHub.Modules.ExamCalendar?.renderExamCalendar();
      return;
    }

    if (s.groupsHubMode === "courses" && s.activeGroupId === null) {
      detailEl.classList.add("d-none");
      dirEl.classList.remove("d-none");
      dirEl.innerHTML = `
        <div class="d-flex flex-wrap gap-2 mb-3">
          <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="groups">
            <i class="bi bi-collection-fill me-1"></i>${escapeHtml(t("groupsTabLabel"))}
          </button>
          <button type="button" class="btn btn-sm sh-pill active" data-groups-hub-mode="courses">
            <i class="bi bi-journal-bookmark-fill me-1"></i>${escapeHtml(t("coursesTabLabel"))}
          </button>
          <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="exams">
            <i class="bi bi-calendar-event-fill me-1"></i>${escapeHtml(t("examsTabLabel"))}
          </button>
        </div>
        <div id="courses-section-container"></div>`;
      window.StudentHub.Modules.Courses?.renderCoursesDirectory();
      return;
    }

    if (s.activeGroupId !== null) {
      dirEl.classList.add("d-none");
      detailEl.classList.remove("d-none");
      renderGroupDetail(s.activeGroupId);
      return;
    }

    detailEl.classList.add("d-none");
    dirEl.classList.remove("d-none");

    const cat = s.groupCategoryFilter;
    const q = s.searchQuery.trim().toLowerCase();
    let groups = s.data.groups.filter((g) => (cat === "all" ? true : g.category === cat));
    if (q) {
      groups = groups.filter(
        (g) => loc(g.name).toLowerCase().includes(q) || loc(g.description).toLowerCase().includes(q)
      );
    }

    dirEl.innerHTML = `
      <div class="d-flex flex-wrap gap-2 mb-3">
        <button type="button" class="btn btn-sm sh-pill active" data-groups-hub-mode="groups">
          <i class="bi bi-collection-fill me-1"></i>${escapeHtml(t("groupsTabLabel"))}
        </button>
        <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="courses">
          <i class="bi bi-journal-bookmark-fill me-1"></i>${escapeHtml(t("coursesTabLabel"))}
        </button>
        <button type="button" class="btn btn-sm sh-pill" data-groups-hub-mode="exams">
          <i class="bi bi-calendar-event-fill me-1"></i>${escapeHtml(t("examsTabLabel"))}
        </button>
      </div>
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h4 class="fw-bold mb-1">
            <i class="bi bi-collection-fill text-primary me-2"></i>
            ${escapeHtml(t("groupsDirTitle"))}
          </h4>
          <p class="text-body-secondary small mb-0">${escapeHtml(t("groupsDirSubtitle"))}</p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          ${[
            { id: "all", label: t("groupFilterAll") },
            { id: "faculty", label: t("groupFilterFaculty") },
            { id: "year", label: t("groupFilterYear") },
            { id: "department", label: t("groupFilterDept") }
          ]
            .map(
              (f) => `
            <button type="button" class="btn btn-sm sh-pill ${cat === f.id ? "active" : ""}" data-group-cat="${f.id}">
              ${escapeHtml(f.label)}
            </button>`
            )
            .join("")}
        </div>
      </div>

      <div class="row g-3">
        ${
          groups.length
            ? groups
                .map(
                  (g) => `
          <div class="col-md-6">
            <div class="card sh-card h-100 overflow-hidden">
              <div class="p-3 bg-primary-subtle bg-opacity-50 d-flex justify-content-between align-items-center">
                <div class="d-flex align-items-center gap-2">
                  <span class="sh-avatar sh-avatar-md bg-primary text-white rounded-3">
                    <i class="bi ${g.icon} fs-5"></i>
                  </span>
                  <div>
                    <span class="badge text-bg-primary mb-1">${escapeHtml(loc(g.type))}</span>
                    <div class="x-small text-body-secondary">${g.membersCount} ${escapeHtml(
                      t("membersWord")
                    )} • ${g.pdfs.length} PDF</div>
                  </div>
                </div>
                ${
                  g.isModerator
                    ? `<span class="badge text-bg-amber-soft"><i class="bi bi-shield-check me-1"></i>${escapeHtml(
                        t("groupModBadge")
                      )}</span>`
                    : ""
                }
              </div>
              <div class="card-body d-flex flex-column justify-content-between">
                <div>
                  <h6 class="fw-bold mb-2">${escapeHtml(loc(g.name))}</h6>
                  <p class="small text-body-secondary mb-3">${escapeHtml(loc(g.description))}</p>
                </div>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-primary btn-sm flex-grow-1 fw-semibold" data-open-group-detail="${
                    g.group_id
                  }">
                    <i class="bi bi-box-arrow-in-right me-1"></i>
                    ${escapeHtml(t("openGroupBtn"))}
                  </button>
                  <button type="button" class="btn btn-sm ${
                    g.joined ? "btn-outline-secondary" : "btn-outline-primary"
                  }" data-toggle-join-group="${g.group_id}">
                    ${escapeHtml(g.joined ? t("joinedGroup") : t("joinGroup"))}
                  </button>
                </div>
              </div>
            </div>
          </div>`
                )
                .join("")
            : `<div class="col-12">${renderEmptyState({
                icon: "bi-collection",
                title: t("noGroupsFound"),
                actionHtml: `<button type="button" class="btn btn-outline-primary btn-sm fw-semibold" data-reset-group-filters="1">
                               <i class="bi bi-arrow-counterclockwise me-1"></i>${escapeHtml(t("showAllGroupsBtn"))}
                             </button>`
              })}</div>`
        }
      </div>`;
  }

  return { renderGroupsView, renderGroupDetail };
})();
