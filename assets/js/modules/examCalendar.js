/* =========================================================
   C4: Shared Exam Calendar Module
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.ExamCalendar = (() => {
  "use strict";

  const { Store, UI } = window.StudentHub;
  const {
    t,
    loc,
    escapeHtml,
    sanitizeText,
    renderEmptyState,
    showToast,
    setFieldInvalid,
    clearFormValidation
  } = UI;

  function getExamTypeBadge(type) {
    if (type === "final") return { cls: "text-bg-danger", label: t("examTypeFinal") };
    if (type === "quiz") return { cls: "text-bg-info", label: t("examTypeQuiz") };
    return { cls: "text-bg-warning text-dark", label: t("examTypeMidterm") };
  }

  function getDaysDiffText(dateStr) {
    if (!dateStr) return "";
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const target = new Date(`${dateStr}T00:00:00`);
    const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
    if (Number.isNaN(diffDays)) return "";
    if (diffDays === 0) return t("examTodayLabel");
    if (diffDays > 0) return `${t("examDaysLeft")} ${diffDays} ${t("examDaysWord")}`;
    return "";
  }

  function renderExamCalendar() {
    const container = document.getElementById("exams-section-container");
    if (!container) return;
    const s = Store.state;
    const filter = s.examTypeFilter || "all";
    const q = (s.searchQuery || "").trim().toLowerCase();

    let exams = [...(s.data.exams || [])];
    if (filter !== "all") {
      exams = exams.filter((ex) => ex.type === filter);
    }
    if (q) {
      exams = exams.filter(
        (ex) =>
          String(ex.courseCode || "")
            .toLowerCase()
            .includes(q) ||
          loc(ex.courseName || "")
            .toLowerCase()
            .includes(q) ||
          loc(ex.hall || "")
            .toLowerCase()
            .includes(q)
      );
    }
    exams.sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));

    const filters = [
      { id: "all", label: t("examFilterAll") },
      { id: "midterm", label: t("examTypeMidterm") },
      { id: "final", label: t("examTypeFinal") },
      { id: "quiz", label: t("examTypeQuiz") }
    ];

    container.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3">
        <div>
          <h5 class="fw-bold mb-1">
            <i class="bi bi-calendar-event-fill text-primary me-2"></i>${escapeHtml(t("examCalendarTitle"))}
          </h5>
          <p class="small text-body-secondary mb-0">${escapeHtml(t("examCalendarSubtitle"))}</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm rounded-pill px-3 fw-semibold" id="toggle-add-exam-btn">
          <i class="bi bi-plus-lg me-1"></i>${escapeHtml(t("addExamBtn"))}
        </button>
      </div>

      <form id="add-exam-form" class="card sh-card p-3 mb-3 ${s.showAddExamForm ? "" : "d-none"}" novalidate>
        <div class="row g-2">
          <div class="col-md-4">
            <label for="exam-course-input" class="form-label x-small fw-semibold">${escapeHtml(
              t("examCourseLabel")
            )}</label>
            <input type="text" id="exam-course-input" class="form-control form-control-sm" placeholder="CS305 - Operating Systems" required />
          </div>
          <div class="col-6 col-md-2">
            <label for="exam-date-input" class="form-label x-small fw-semibold">${escapeHtml(
              t("examDateLabel")
            )}</label>
            <input type="date" id="exam-date-input" class="form-control form-control-sm" required />
          </div>
          <div class="col-6 col-md-2">
            <label for="exam-time-input" class="form-label x-small fw-semibold">${escapeHtml(
              t("examTimeLabel")
            )}</label>
            <input type="text" id="exam-time-input" class="form-control form-control-sm" placeholder="10:00 AM" value="10:00 AM" />
          </div>
          <div class="col-6 col-md-2">
            <label for="exam-hall-input" class="form-label x-small fw-semibold">${escapeHtml(
              t("examHallLabel")
            )}</label>
            <input type="text" id="exam-hall-input" class="form-control form-control-sm" placeholder="Hall 2" required />
          </div>
          <div class="col-6 col-md-2">
            <label for="exam-type-select" class="form-label x-small fw-semibold">${escapeHtml(
              t("examTypeLabel")
            )}</label>
            <select id="exam-type-select" class="form-select form-select-sm">
              <option value="midterm">${escapeHtml(t("examTypeMidterm"))}</option>
              <option value="final">${escapeHtml(t("examTypeFinal"))}</option>
              <option value="quiz">${escapeHtml(t("examTypeQuiz"))}</option>
            </select>
          </div>
        </div>
        <div class="mt-3 text-end">
          <button type="submit" class="btn btn-primary btn-sm px-4 fw-semibold">
            <i class="bi bi-check2-circle me-1"></i>${escapeHtml(t("addExamBtn"))}
          </button>
        </div>
      </form>

      <div class="d-flex flex-wrap gap-2 mb-3">
        ${filters
          .map(
            (f) => `
          <button type="button" class="btn btn-sm sh-pill ${filter === f.id ? "active" : ""}" data-exam-filter="${
            f.id
          }">
            ${escapeHtml(f.label)}
          </button>`
          )
          .join("")}
      </div>

      <div class="row g-3">
        ${
          exams.length
            ? exams
                .map((ex) => {
                  const badge = getExamTypeBadge(ex.type);
                  const countdown = getDaysDiffText(ex.date);
                  const canDelete = ex.user_id === s.data.currentUser.user_id;
                  return `
                  <div class="col-md-6 col-lg-4">
                    <div class="card sh-card h-100 p-3 d-flex flex-column justify-content-between">
                      <div>
                        <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                          <span class="badge ${badge.cls} x-small fw-bold">${escapeHtml(badge.label)}</span>
                          <div class="d-flex align-items-center gap-2">
                            ${
                              countdown
                                ? `<span class="badge text-bg-primary-soft x-small">${escapeHtml(countdown)}</span>`
                                : ""
                            }
                            ${
                              canDelete
                                ? `<button type="button" class="btn btn-link text-danger p-0 btn-sm" data-delete-exam="${
                                    ex.exam_id
                                  }" aria-label="${escapeHtml(t("deleteBtn"))}"><i class="bi bi-trash"></i></button>`
                                : ""
                            }
                          </div>
                        </div>
                        <h6 class="fw-bold mb-1">${escapeHtml(loc(ex.courseName))}</h6>
                        <div class="x-small text-primary fw-semibold mb-2">${escapeHtml(ex.courseCode || "")}</div>
                      </div>
                      <div class="border-top pt-2 mt-2 d-flex flex-column gap-1 x-small text-body-secondary">
                        <div><i class="bi bi-calendar3 me-1 text-primary"></i><span dir="ltr">${escapeHtml(
                          ex.date
                        )} • ${escapeHtml(ex.time || "")}</span></div>
                        <div><i class="bi bi-geo-alt-fill me-1 text-primary"></i>${escapeHtml(loc(ex.hall))}</div>
                      </div>
                    </div>
                  </div>`;
                })
                .join("")
            : `<div class="col-12">${renderEmptyState({
                icon: "bi-calendar-x",
                title: t("noExamsScheduled")
              })}</div>`
        }
      </div>`;
  }

  function bindEvents() {
    const s = Store.state;

    document.addEventListener("click", (e) => {
      if (e.target.closest("#toggle-add-exam-btn")) {
        s.showAddExamForm = !s.showAddExamForm;
        renderExamCalendar();
        return;
      }

      const filterBtn = e.target.closest("[data-exam-filter]");
      if (filterBtn) {
        s.examTypeFilter = filterBtn.dataset.examFilter;
        renderExamCalendar();
        return;
      }

      const delBtn = e.target.closest("[data-delete-exam]");
      if (delBtn) {
        const id = Number(delBtn.dataset.deleteExam);
        s.data.exams = (s.data.exams || []).filter((ex) => ex.exam_id !== id);
        Store.saveState?.();
        renderExamCalendar();
        showToast(t("toastExamDeleted"), "secondary");
      }
    });

    document.addEventListener("submit", (e) => {
      if (e.target.id !== "add-exam-form") return;
      e.preventDefault();
      clearFormValidation(e.target);

      const courseEl = document.getElementById("exam-course-input");
      const dateEl = document.getElementById("exam-date-input");
      const timeEl = document.getElementById("exam-time-input");
      const hallEl = document.getElementById("exam-hall-input");
      const typeEl = document.getElementById("exam-type-select");

      const courseName = sanitizeText(courseEl?.value, 120);
      const date = dateEl?.value || "";
      const time = sanitizeText(timeEl?.value, 30) || "10:00 AM";
      const hall = sanitizeText(hallEl?.value, 80);
      const type = typeEl?.value || "midterm";

      let valid = true;
      if (!courseName) {
        setFieldInvalid(courseEl, t("errRequiredField"));
        valid = false;
      }
      if (!date) {
        setFieldInvalid(dateEl, t("errRequiredField"));
        valid = false;
      }
      if (!hall) {
        setFieldInvalid(hallEl, t("errRequiredField"));
        valid = false;
      }
      if (!valid) {
        showToast(t("errFormValidationToast"), "warning");
        return;
      }

      const codeMatch = courseName.match(/^[A-Za-z]{2,6}\s*\d{2,4}/);
      s.data.exams = s.data.exams || [];
      s.data.exams.push({
        exam_id: Date.now(),
        courseCode: codeMatch ? codeMatch[0].toUpperCase() : "COURSE",
        courseName: { ar: courseName, en: courseName },
        faculty: s.data.currentUser.faculty,
        date,
        time,
        hall: { ar: hall, en: hall },
        type,
        user_id: s.data.currentUser.user_id
      });
      s.showAddExamForm = false;
      Store.saveState?.();
      renderExamCalendar();
      showToast(t("toastExamAdded"), "success");
    });
  }

  return {
    renderExamCalendar,
    bindEvents
  };
})();
