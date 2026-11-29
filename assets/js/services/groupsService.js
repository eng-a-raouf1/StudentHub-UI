/* =========================================================
   University Groups API Service
   Endpoints:
   - GET    /groups
   - POST   /groups/:groupId/join
   - POST   /groups/:groupId/pdfs (multipart FormData)
   - DELETE /groups/:groupId/posts/:postId
   - PATCH  /groups/:groupId/members/:userId
   - DELETE /groups/:groupId/members/:userId
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Groups = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  async function toggleJoin(groupId) {
    if (!cfg().USE_MOCK_API) return http().post(`/groups/${groupId}/join`);
    const grp = store().data.groups.find((g) => g.group_id === groupId);
    if (grp) {
      grp.joined = !grp.joined;
      grp.membersCount += grp.joined ? 1 : -1;
      persist();
    }
    return grp;
  }

  async function uploadPdf(groupId, pdfRecord, rawFile) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      fd.append("file", rawFile);
      return http().upload(`/groups/${groupId}/pdfs`, fd);
    }
    const grp = store().data.groups.find((g) => g.group_id === groupId);
    if (grp) {
      grp.pdfs.unshift(pdfRecord);
      persist();
    }
    return grp;
  }

  async function toggleMemberRole(groupId, userId) {
    const grp = store().data.groups.find((g) => g.group_id === groupId);
    const mem = grp?.members.find((m) => m.user_id === userId);
    if (!mem) return null;
    const nextRole = mem.role === "moderator" ? "member" : "moderator";
    if (!cfg().USE_MOCK_API) {
      await http().patch(`/groups/${groupId}/members/${userId}`, { role: nextRole });
    }
    mem.role = nextRole;
    persist();
    return mem;
  }

  async function removeMember(groupId, userId) {
    if (!cfg().USE_MOCK_API) await http().delete(`/groups/${groupId}/members/${userId}`);
    const grp = store().data.groups.find((g) => g.group_id === groupId);
    if (grp) {
      grp.members = grp.members.filter((m) => m.user_id !== userId);
      grp.membersCount = Math.max(0, grp.membersCount - 1);
      persist();
    }
    return grp;
  }

  return { toggleJoin, uploadPdf, toggleMemberRole, removeMember };
})();
