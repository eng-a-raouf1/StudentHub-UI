/* =========================================================
   Admin Moderation & Announcements API Service
   Endpoints:
   - GET    /admin/dashboard
   - POST   /admin/verifications/:vid/approve
   - POST   /admin/verifications/:vid/reject
   - POST   /admin/reports/:rid/resolve-delete
   - POST   /admin/reports/:rid/suspend-author
   - POST   /admin/reports/:rid/dismiss
   - POST   /admin/announcements
   - DELETE /admin/announcements/:aid
   - PATCH  /admin/users/:uid/status
   ---------------------------------------------------------
   ⚠️ SECURITY & BACKEND HANDOFF NOTICE:
   Frontend role verification is purely for UI/UX gating.
   The backend API MUST enforce strict authentication and admin role authorization
   (e.g., verifying user.role === 'admin' in JWT/Session) on every /admin/* endpoint.
   If unauthorized, return HTTP 403 Forbidden or 401 Unauthorized.
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Admin = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  async function approveVerification(vid) {
    if (!cfg().USE_MOCK_API) await http().post(`/admin/verifications/${vid}/approve`);
    const d = store().data;
    const item = d.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return null;
    item.status = "approved";
    item.rejectionReason = "";

    const existing = d.managedUsers.find((u) => u.user_id === item.user_id);
    if (existing) {
      existing.status = "active";
    } else {
      d.managedUsers.unshift({
        user_id: item.user_id,
        name: item.studentName,
        email: item.email,
        role: "student",
        status: "active"
      });
    }
    if (item.user_id === d.currentUser.user_id) {
      d.currentUser.verification_status = "approved";
      d.currentUser.rejection_reason = "";
    }
    persist();
    return item;
  }

  async function rejectVerification(vid, reason) {
    if (!cfg().USE_MOCK_API) await http().post(`/admin/verifications/${vid}/reject`, { reason });
    const d = store().data;
    const item = d.verificationsQueue.find((v) => v.verification_id === vid);
    if (!item) return null;
    item.status = "rejected";
    item.rejectionReason = reason;
    if (item.user_id === d.currentUser.user_id) {
      d.currentUser.verification_status = "rejected";
      d.currentUser.rejection_reason = reason;
    }
    persist();
    return item;
  }

  async function resolveReportDeletePost(rid) {
    if (!cfg().USE_MOCK_API) await http().post(`/admin/reports/${rid}/resolve-delete`);
    const d = store().data;
    const rep = d.reportsQueue.find((r) => r.report_id === rid);
    if (rep) {
      rep.status = "resolved";
      d.posts = d.posts.filter((p) => p.post_id !== rep.post_id);
      persist();
    }
    return rep;
  }

  async function suspendReportAuthor(rid) {
    if (!cfg().USE_MOCK_API) await http().post(`/admin/reports/${rid}/suspend-author`);
    const d = store().data;
    const rep = d.reportsQueue.find((r) => r.report_id === rid);
    if (rep) {
      rep.status = "resolved";
      const authorId = rep.postAuthorId;
      if (authorId) {
        const existing = d.managedUsers.find((u) => u.user_id === authorId);
        if (existing) existing.status = "suspended";
        else {
          d.managedUsers.unshift({
            user_id: authorId,
            name: rep.postAuthorName || { ar: "طالب", en: "Student" },
            email: `user${authorId}@cu.edu.eg`,
            role: "student",
            status: "suspended"
          });
        }
      }
      d.posts = d.posts.filter((p) => p.post_id !== rep.post_id);
      persist();
    }
    return rep;
  }

  async function dismissReport(rid) {
    if (!cfg().USE_MOCK_API) await http().post(`/admin/reports/${rid}/dismiss`);
    const rep = store().data.reportsQueue.find((r) => r.report_id === rid);
    if (rep) {
      rep.status = "dismissed";
      persist();
    }
    return rep;
  }

  async function publishAnnouncement({ title, dept, body }) {
    if (!cfg().USE_MOCK_API) {
      return http().post("/admin/announcements", { title, dept, body });
    }
    const d = store().data;
    d.officialAnnouncements.unshift({
      id: Date.now(),
      title: { ar: title, en: title },
      dept: { ar: dept, en: dept },
      date: { ar: "اليوم", en: "Today" },
      body: { ar: body, en: body }
    });
    d.posts.unshift({
      post_id: Date.now() + 1,
      user_id: 1,
      author: { ar: dept, en: dept },
      initials: { ar: "إد", en: "AD" },
      avatarColor: "#b91c1c",
      faculty: { ar: "إعلان إداري رسمي موثق", en: "Verified Official Administration" },
      verified: true,
      isOfficial: true,
      post_type: "announcement",
      visibility: "public",
      group_id: null,
      createdAt: { ar: "الآن", en: "Just now" },
      content: { ar: `${title} — ${body}`, en: `${title} — ${body}` },
      attachment: null,
      likesCount: 0,
      reactionCounts: {},
      sharesCount: 0,
      savesCount: 0,
      likedByMe: false,
      myReaction: null,
      savedByMe: false,
      comments: []
    });
    persist();
    return { ok: true };
  }

  async function deleteAnnouncement(aid) {
    if (!cfg().USE_MOCK_API) await http().delete(`/admin/announcements/${aid}`);
    store().data.officialAnnouncements = store().data.officialAnnouncements.filter((a) => a.id !== aid);
    persist();
    return { ok: true };
  }

  async function toggleUserStatus(uid) {
    const usr = store().data.managedUsers.find((u) => u.user_id === uid);
    if (!usr) return null;
    const next = usr.status === "active" ? "suspended" : "active";
    if (!cfg().USE_MOCK_API) await http().patch(`/admin/users/${uid}/status`, { status: next });
    usr.status = next;
    persist();
    return usr;
  }

  return {
    approveVerification,
    rejectVerification,
    resolveReportDeletePost,
    suspendReportAuthor,
    dismissReport,
    publishAnnouncement,
    deleteAnnouncement,
    toggleUserStatus
  };
})();
