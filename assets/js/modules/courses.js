/* =========================================================
   C3: Course Pages Module (Syllabus, Materials & Course Posts)
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Courses = (() => {
  "use strict";

  const { Store, UI, Modules } = window.StudentHub;
  const { t, loc, escapeHtml, renderEmptyState, showToast } = UI;

  function renderCourseDetail(courseId) {
    const s = Store.state;
    const course = (s.data.courses || []).find((c) => c.course_id === courseId);
    const container = document.getElementById("courses-section-container");
    if (!container || !course) return;

    const subTab = s.activeCourseSubTab || "syllabus";
    const linkedPosts = (s.data.posts || []).filter((p) => {
      const profSvc = window.StudentHub.Services.Profile;
      if (profSvc?.isUserBlocked(p.user_id) || profSvc?.isUserMuted(p.user_id)) return false;
      return p.group_id === course.group_id || loc(p.content).includes(course.code);
    });

    const syllabusHtml = `
      <div class="card sh-card p-3">
        <div class="list-group list-group-flush">
          ${(course.syllabus || [])
            .map(
              (item) => `
            <div class="list-group-item bg-transparent px-0 py-3 d-flex align-items-center gap-3">
              <span class="badge rounded-pill text-bg-primary-soft px-3 py-2 fw-bold">W${item.week}</span>
              <span class="fw-semibold small">${escapeHtml(loc(item.topic))}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>`;

    const materialsHtml = `
      <div class="card sh-card p-3">
        ${
          (course.resources || []).length
            ? `<div class="d-flex flex-column gap-2">
                ${course.resources
                  .map(
                    (r) => `
                  <div class="p-3 rounded-3 border bg-body-tertiary d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <div class="d-flex align-items-center gap-2 min-w-0">
                      <i class="bi bi-file-earmark-pdf-fill text-danger fs-5 flex-shrink-0"></i>
                      <div class="min-w-0">
                        <div class="small fw-bold sh-break-filename">${escapeHtml(r.title)}</div>
                        <div class="x-small text-body-secondary">${escapeHtml(r.size)}</div>
                      </div>
                    </div>
                    <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3" data-download-pdf="${escapeHtml(
                      r.title
                    )}">
                      <i class="bi bi-download me-1"></i>${escapeHtml(t("downloadPdfBtn"))}
                    </button>
                  </div>`
                  )
                  .join("")}
              </div>`
            : renderEmptyState({ icon: "bi-folder2-open", title: t("noFilesUploaded") })
        }
      </div>`;

    const postsHtml = linkedPosts.length
      ? `<div class="d-flex flex-column gap-3">${linkedPosts
          .map((p) => Modules.Feed.renderPostCard(p))
          .join("")}</div>`
      : renderEmptyState({ icon: "bi-chat-square-text", title: t("courseNoPosts") });

    const bodyHtml = subTab === "posts" ? postsHtml : subTab === "materials" ? materialsHtml : syllabusHtml;

    container.innerHTML = `
      <div class="mb-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <button type="button" class="btn btn-outline-secondary btn-sm" id="back-to-courses-btn">
          <i class="bi bi-arrow-${s.lang === "ar" ? "right" : "left"} me-1"></i>
          ${escapeHtml(t("backToCoursesBtn"))}
        </button>
        ${
          course.group_id
            ? `<button type="button" class="btn btn-outline-primary btn-sm fw-semibold" data-open-group-detail="${
                course.group_id
              }">
                 <i class="bi bi-collection-fill me-1"></i>${escapeHtml(t("courseOpenGroupBtn"))}
               </button>`
            : ""
        }
      </div>

      <div class="card sh-card overflow-hidden mb-3">
        <div class="sh-group-cover p-4 text-white d-flex flex-column justify-content-end">
          <div class="d-flex flex-wrap justify-content-between align-items-end gap-3">
            <div>
              <span class="badge bg-warning text-dark fw-bold mb-2">${escapeHtml(course.code)} • ${
                course.credits
              } ${escapeHtml(t("courseCreditsLabel"))}</span>
              <h4 class="fw-bold mb-1">${escapeHtml(loc(course.name))}</h4>
              <p class="small mb-0 opacity-90">${escapeHtml(t("courseInstructorLabel"))} ${escapeHtml(
                loc(course.instructor)
              )} • ${escapeHtml(loc(course.faculty))}</p>
            </div>
            <button type="button" class="btn btn-sm ${
              course.enrolled ? "btn-light" : "btn-warning fw-semibold"
            }" data-toggle-enroll-course="${course.course_id}">
              <i class="bi ${course.enrolled ? "bi-check-circle-fill text-success" : "bi-plus-circle"} me-1"></i>
              ${escapeHtml(course.enrolled ? t("courseEnrolledBadge") : t("courseEnrollBtn"))}
            </button>
          </div>
        </div>

        <div class="card-body p-2">
          <ul class="nav nav-pills gap-2">
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "syllabus" ? "active" : ""
              } fw-semibold" data-course-subtab="syllabus">
                <i class="bi bi-list-check me-1"></i>${escapeHtml(t("courseSyllabusTab"))}
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "posts" ? "active" : ""
              } fw-semibold" data-course-subtab="posts">
                <i class="bi bi-chat-square-text me-1"></i>${escapeHtml(t("coursePostsTab"))} (${linkedPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                subTab === "materials" ? "active" : ""
              } fw-semibold" data-course-subtab="materials">
                <i class="bi bi-file-earmark-pdf me-1"></i>${escapeHtml(t("courseMaterialsTab"))} (${
                  (course.resources || []).length
                })
              </button>
            </li>
          </ul>
        </div>
      </div>

      ${bodyHtml}`;
  }

  function renderCoursesDirectory() {
    const container = document.getElementById("courses-section-container");
    if (!container) return;
    const s = Store.state;

    if (s.activeCourseId !== null && s.activeCourseId !== undefined) {
      renderCourseDetail(s.activeCourseId);
      return;
    }

    const courses = s.data.courses || [];
    const q = (s.searchQuery || "").trim().toLowerCase();
    const filtered = q
      ? courses.filter(
          (c) =>
            loc(c.name).toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            loc(c.instructor).toLowerCase().includes(q)
        )
      : courses;

    container.innerHTML = `
      <div class="mb-3">
        <h5 class="fw-bold mb-1">
          <i class="bi bi-journal-bookmark-fill text-primary me-2"></i>${escapeHtml(t("coursePagesTitle"))}
        </h5>
        <p class="small text-body-secondary mb-0">${escapeHtml(t("coursePagesSubtitle"))}</p>
      </div>
      <div class="row g-3">
        ${
          filtered.length
            ? filtered
                .map(
                  (c) => `
              <div class="col-md-6 col-lg-4">
                <div class="card sh-card h-100 overflow-hidden d-flex flex-column">
                  <div class="p-3 bg-primary-subtle border-bottom d-flex justify-content-between align-items-center">
                    <span class="badge text-bg-primary fw-bold">${escapeHtml(c.code)}</span>
                    <span class="x-small fw-semibold text-body-secondary">${c.credits} ${escapeHtml(
                      t("courseCreditsLabel")
                    )}</span>
                  </div>
                  <div class="card-body d-flex flex-column justify-content-between">
                    <div>
                      <h6 class="fw-bold mb-1">${escapeHtml(loc(c.name))}</h6>
                      <div class="x-small text-body-secondary mb-2">${escapeHtml(loc(c.faculty))}</div>
                      <div class="x-small text-body-secondary mb-3">
                        <i class="bi bi-person-video3 me-1 text-primary"></i>${escapeHtml(loc(c.instructor))}
                      </div>
                    </div>
                    <div class="d-flex gap-2">
                      <button type="button" class="btn btn-primary btn-sm flex-grow-1 fw-semibold" data-open-course-detail="${
                        c.course_id
                      }">
                        ${escapeHtml(t("openGroupBtn"))}
                      </button>
                      <button type="button" class="btn btn-sm ${
                        c.enrolled ? "btn-outline-success" : "btn-outline-primary"
                      }" data-toggle-enroll-course="${c.course_id}">
                        <i class="bi ${c.enrolled ? "bi-check2" : "bi-plus-lg"}"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>`
                )
                .join("")
            : `<div class="col-12">${renderEmptyState({ icon: "bi-journal-x", title: t("searchNoResults") })}</div>`
        }
      </div>`;
  }

  function bindEvents(ctx) {
    const s = Store.state;
    const { router } = ctx;

    document.addEventListener("click", (e) => {
      const modeBtn = e.target.closest("[data-groups-hub-mode]");
      if (modeBtn) {
        s.groupsHubMode = modeBtn.dataset.groupsHubMode;
        s.activeGroupId = null;
        s.activeCourseId = null;
        Modules.Groups?.renderGroupsView();
        return;
      }

      const openCourseBtn = e.target.closest("[data-open-course-detail]");
      if (openCourseBtn) {
        s.groupsHubMode = "courses";
        s.activeCourseId = Number(openCourseBtn.dataset.openCourseDetail);
        s.activeCourseSubTab = "syllabus";
        router.switchStudentTab("groups");
        return;
      }

      if (e.target.closest("#back-to-courses-btn")) {
        s.activeCourseId = null;
        renderCoursesDirectory();
        return;
      }

      const courseSubBtn = e.target.closest("[data-course-subtab]");
      if (courseSubBtn) {
        s.activeCourseSubTab = courseSubBtn.dataset.courseSubtab;
        renderCoursesDirectory();
        return;
      }

      const enrollBtn = e.target.closest("[data-toggle-enroll-course]");
      if (enrollBtn) {
        const cid = Number(enrollBtn.dataset.toggleEnrollCourse);
        const course = (s.data.courses || []).find((c) => c.course_id === cid);
        if (course) {
          course.enrolled = !course.enrolled;
          Store.saveState?.();
          renderCoursesDirectory();
          showToast(course.enrolled ? t("courseEnrolledBadge") : t("courseEnrollBtn"), "success");
        }
      }
    });
  }

  return {
    renderCoursesDirectory,
    bindEvents
  };
})();
