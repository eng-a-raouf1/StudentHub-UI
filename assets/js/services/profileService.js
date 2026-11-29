/* =========================================================
   Student Profile & Friends API Service
   Endpoints:
   - PATCH  /profile (multipart FormData for avatar/cover)
   - POST   /friend-requests/:userId/accept
   - POST   /friend-requests/:userId/decline
   - DELETE /friends/:userId
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Profile = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  async function updateProfile({ full_name, faculty, bio, birth_date, avatarData, coverData, avatarFile, coverFile }) {
    const s = store();
    const u = s.data.currentUser;

    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      if (full_name) fd.append("full_name", full_name);
      if (faculty) fd.append("faculty", faculty);
      fd.append("bio", bio || "");
      if (birth_date) fd.append("birth_date", birth_date);
      if (avatarFile) fd.append("profile_picture", avatarFile);
      if (coverFile) fd.append("cover_picture", coverFile);
      if (!avatarData) fd.append("reset_avatar", "1");
      if (!coverData) fd.append("reset_cover", "1");
      return http().upload("/profile", fd, "POST");
    }

    if (full_name) u.full_name[s.lang] = full_name;
    if (faculty) u.faculty[s.lang] = faculty;
    u.bio[s.lang] = bio;
    u.birth_date = birth_date;
    u.profile_picture = avatarData;
    u.cover_picture = coverData;
    persist();
    return u;
  }

  function updateGraphLink(s, uidA, uidB, connect) {
    s.data.friendshipsGraph = s.data.friendshipsGraph || {};
    const listA = Array.isArray(s.data.friendshipsGraph[uidA]) ? [...s.data.friendshipsGraph[uidA]] : [];
    const listB = Array.isArray(s.data.friendshipsGraph[uidB]) ? [...s.data.friendshipsGraph[uidB]] : [];
    if (connect) {
      if (!listA.includes(uidB)) listA.push(uidB);
      if (!listB.includes(uidA)) listB.push(uidA);
    } else {
      const idxA = listA.indexOf(uidB);
      if (idxA >= 0) listA.splice(idxA, 1);
      const idxB = listB.indexOf(uidA);
      if (idxB >= 0) listB.splice(idxB, 1);
    }
    s.data.friendshipsGraph[uidA] = listA;
    s.data.friendshipsGraph[uidB] = listB;
  }

  async function acceptFriendRequest(userId) {
    if (!cfg().USE_MOCK_API) await http().post(`/friend-requests/${userId}/accept`);
    const s = store();
    const meId = s.data.currentUser.user_id;
    const req = s.data.friendRequests.find((r) => r.user_id === userId);
    if (!req) return null;
    s.data.friendRequests = s.data.friendRequests.filter((r) => r.user_id !== userId);
    s.data.sentFriendRequests = (s.data.sentFriendRequests || []).filter((id) => id !== userId);
    if (!s.data.friends.some((f) => f.user_id === userId)) {
      s.data.friends.unshift({
        user_id: req.user_id,
        name: req.name,
        initials: req.initials,
        avatarColor: req.avatarColor,
        faculty: req.faculty,
        online: true
      });
    }
    updateGraphLink(s, meId, userId, true);
    if (!s.data.conversations[req.user_id]) s.data.conversations[req.user_id] = [];
    persist();
    return req;
  }

  async function declineFriendRequest(userId) {
    if (!cfg().USE_MOCK_API) await http().post(`/friend-requests/${userId}/decline`);
    const s = store();
    s.data.friendRequests = s.data.friendRequests.filter((r) => r.user_id !== userId);
    persist();
    return { ok: true };
  }

  async function sendFriendRequest(userId) {
    if (!cfg().USE_MOCK_API) await http().post(`/friend-requests/${userId}`);
    const s = store();
    const meId = s.data.currentUser.user_id;
    if (!userId || userId === meId) return { ok: false };
    if (s.data.friends.some((f) => f.user_id === userId)) return { ok: false };
    if (s.data.friendRequests.some((r) => r.user_id === userId)) {
      return acceptFriendRequest(userId);
    }
    s.data.sentFriendRequests = s.data.sentFriendRequests || [];
    if (!s.data.sentFriendRequests.includes(userId)) {
      s.data.sentFriendRequests.push(userId);
    }
    persist();
    return { ok: true };
  }

  async function cancelFriendRequest(userId) {
    if (!cfg().USE_MOCK_API) await http().delete(`/friend-requests/${userId}`);
    const s = store();
    s.data.sentFriendRequests = (s.data.sentFriendRequests || []).filter((id) => id !== userId);
    persist();
    return { ok: true };
  }

  async function unfriend(userId) {
    if (!cfg().USE_MOCK_API) await http().delete(`/friends/${userId}`);
    const s = store();
    const meId = s.data.currentUser.user_id;
    s.data.friends = s.data.friends.filter((f) => f.user_id !== userId);
    s.data.sentFriendRequests = (s.data.sentFriendRequests || []).filter((id) => id !== userId);
    updateGraphLink(s, meId, userId, false);
    s.openFloatingChats = s.openFloatingChats.filter((id) => id !== userId);
    s.minimizedChatHeads = s.minimizedChatHeads.filter((id) => id !== userId);
    persist();
    return { ok: true };
  }

  return { updateProfile, acceptFriendRequest, declineFriendRequest, sendFriendRequest, cancelFriendRequest, unfriend };
})();
