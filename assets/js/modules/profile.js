/* =========================================================
   Student Profile, Peer Profiles, Friends & People You May Know
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Profile = (() => {
  "use strict";

  const { t, loc, escapeHtml, sanitizeUrl, sanitizeColor, renderEmptyState } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function findStudentProfile(userId) {
    const s = store();
    const u = s.data.currentUser;
    if (userId === u.user_id) {
      return {
        user_id: u.user_id,
        full_name: u.full_name,
        initials: u.initials,
        avatarColor: u.avatarColor,
        faculty: u.faculty,
        bio: u.bio,
        birth_date: u.birth_date,
        email: u.email,
        profile_picture: u.profile_picture,
        cover_picture: u.cover_picture,
        online: true
      };
    }

    const dir = (s.data.studentDirectory || []).find((d) => d.user_id === userId);
    const friend = (s.data.friends || []).find((f) => f.user_id === userId);
    const req = (s.data.friendRequests || []).find((r) => r.user_id === userId);
    const auth = (s.data.authAccounts || []).find((a) => a.user_id === userId);
    const postMatch = (s.data.posts || []).find((p) => p.user_id === userId);
    const storyMatch = (s.data.stories || []).find((st) => st.user_id === userId);

    const base = dir || auth || {};
    return {
      user_id: userId,
      full_name: base.full_name ||
        (friend && friend.name) ||
        (req && req.name) ||
        (postMatch && postMatch.author) ||
        (storyMatch && storyMatch.author) || { ar: "طالب جامعي", en: "University Student" },
      initials:
        base.initials ||
        (friend && friend.initials) ||
        (req && req.initials) ||
        (postMatch && postMatch.initials) ||
        (storyMatch && storyMatch.initials) ||
        "S",
      avatarColor:
        base.avatarColor ||
        (friend && friend.avatarColor) ||
        (req && req.avatarColor) ||
        (postMatch && postMatch.avatarColor) ||
        "#2e4e63",
      faculty: base.faculty ||
        (friend && friend.faculty) ||
        (req && req.faculty) ||
        (postMatch && postMatch.faculty) || {
          ar: "طالب جامعي • StudentHub",
          en: "University Student • StudentHub"
        },
      bio: base.bio || {
        ar: "طالب موثق في شبكة StudentHub الأكاديمية.",
        en: "Verified university student on StudentHub."
      },
      birth_date: base.birth_date || "",
      email: base.email || "",
      profile_picture: base.profile_picture || "",
      cover_picture: base.cover_picture || "",
      online: friend ? Boolean(friend.online) : Boolean(base.online)
    };
  }

  function getFriendIdsForUser(userId) {
    const s = store();
    const u = s.data.currentUser;
    if (userId === u.user_id) {
      return (s.data.friends || []).map((f) => f.user_id).filter((id) => id !== u.user_id);
    }
    const graphIds = Array.isArray(s.data.friendshipsGraph?.[userId])
      ? [...s.data.friendshipsGraph[userId]]
      : [];
    const set = new Set(graphIds.filter((id) => id !== userId));
    if ((s.data.friends || []).some((f) => f.user_id === userId)) {
      set.add(u.user_id);
    }
    return Array.from(set);
  }

  function getStudentFriends(userId) {
    const s = store();
    const activeFriendsMap = new Map((s.data.friends || []).map((f) => [f.user_id, f]));
    return getFriendIdsForUser(userId).map((fid) => {
      const profile = findStudentProfile(fid);
      const liveFriend = activeFriendsMap.get(fid);
      return {
        user_id: fid,
        name: profile.full_name,
        initials: profile.initials,
        avatarColor: profile.avatarColor,
        faculty: profile.faculty,
        profile_picture: profile.profile_picture,
        online: liveFriend ? Boolean(liveFriend.online) : Boolean(profile.online)
      };
    });
  }

  function getMutualFriendsCount(userId) {
    const s = store();
    const meId = s.data.currentUser.user_id;
    if (!userId || userId === meId) return 0;
    const mySet = new Set(getFriendIdsForUser(meId));
    const peerIds = getFriendIdsForUser(userId);
    return peerIds.filter((id) => id !== meId && id !== userId && mySet.has(id)).length;
  }

  function getFriendshipStatus(userId) {
    const s = store();
    const meId = s.data.currentUser.user_id;
    if (userId === meId) return "self";
    if ((s.data.friends || []).some((f) => f.user_id === userId)) return "friend";
    if ((s.data.friendRequests || []).some((r) => r.user_id === userId)) return "incoming";
    if ((s.data.sentFriendRequests || []).includes(userId)) return "sent";
    return "none";
  }

  function getPeopleYouMayKnow() {
    const s = store();
    const meId = s.data.currentUser.user_id;
    const dir = s.data.studentDirectory || [];
    return dir
      .filter((person) => {
        if (person.user_id === meId) return false;
        if (window.StudentHub.Services.Profile?.isUserBlocked(person.user_id)) return false;
        const st = getFriendshipStatus(person.user_id);
        return st === "none" || st === "sent";
      })
      .map((person) => ({
        ...person,
        mutualCount: getMutualFriendsCount(person.user_id),
        status: getFriendshipStatus(person.user_id)
      }));
  }

  function renderMutualText(count) {
    if (!count) return "";
    return `${count} ${count === 1 ? t("mutualFriendsWord") : t("mutualFriendsPlural")}`;
  }

  function renderFriendActionButtons(userId, { compact = false, showViewProfile = false } = {}) {
    const status = getFriendshipStatus(userId);
    const viewBtn = showViewProfile
      ? `<button type="button" class="btn btn-outline-primary btn-sm fw-semibold" data-view-peer-profile="${userId}">
           <i class="bi bi-person-fill me-1"></i>${escapeHtml(t("viewProfileBtn"))}
         </button>`
      : "";

    if (status === "self") {
      return `<span class="badge text-bg-primary-soft px-3 py-2">${escapeHtml(t("verifiedStudent"))}</span>`;
    }
    const profSvc = window.StudentHub.Services.Profile;
    const isBlocked = profSvc?.isUserBlocked(userId);
    const isMuted = profSvc?.isUserMuted(userId);
    const safetyBtns = !compact
      ? `
        <button type="button" class="btn btn-outline-warning btn-sm fw-semibold" data-${
          isMuted ? "unmute" : "mute"
        }-user="${userId}">
          <i class="bi ${isMuted ? "bi-volume-up-fill" : "bi-volume-mute-fill"} me-1"></i>${escapeHtml(
            isMuted ? t("unmuteUserBtn") : t("muteUserBtn")
          )}
        </button>
        <button type="button" class="btn btn-outline-danger btn-sm fw-semibold" data-${
          isBlocked ? "unblock" : "block"
        }-user="${userId}">
          <i class="bi ${isBlocked ? "bi-check-circle" : "bi-slash-circle"} me-1"></i>${escapeHtml(
            isBlocked ? t("unblockUserBtn") : t("blockUserBtn")
          )}
        </button>`
      : "";

    if (status === "friend") {
      return `
        <div class="d-flex flex-wrap gap-2">
          ${
            isBlocked
              ? ""
              : `<button type="button" class="btn btn-primary btn-sm fw-semibold" data-open-chat="${userId}">
                   <i class="bi bi-chat-dots-fill me-1"></i>${escapeHtml(t("messageFriendBtn"))}
                 </button>`
          }
          ${
            compact
              ? viewBtn
              : `<button type="button" class="btn btn-outline-danger btn-sm fw-semibold" data-unfriend="${userId}">
                   <i class="bi bi-person-dash me-1"></i>${escapeHtml(t("unfriendBtn"))}
                 </button>${safetyBtns}`
          }
        </div>`;
    }
    if (status === "incoming") {
      return `
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-primary btn-sm fw-semibold" data-accept-friend="${userId}">
            <i class="bi bi-check2-circle me-1"></i>${escapeHtml(t("acceptBtn"))}
          </button>
          <button type="button" class="btn btn-outline-secondary btn-sm fw-semibold" data-decline-friend="${userId}">
            ${escapeHtml(t("declineBtn"))}
          </button>
          ${safetyBtns}
        </div>`;
    }
    if (status === "sent") {
      return `
        <div class="d-flex flex-wrap gap-2 align-items-center">
          <button type="button" class="btn btn-outline-secondary btn-sm fw-semibold" data-cancel-friend-req="${userId}">
            <i class="bi bi-x-circle me-1"></i>${escapeHtml(t("cancelRequestBtn"))}
          </button>
          ${viewBtn}${safetyBtns}
        </div>`;
    }
    return `
      <div class="d-flex flex-wrap gap-2">
        <button type="button" class="btn btn-primary btn-sm fw-semibold" data-send-friend-req="${userId}">
          <i class="bi bi-person-plus-fill me-1"></i>${escapeHtml(t("addFriendBtn"))}
        </button>
        ${viewBtn}${safetyBtns}
      </div>`;
  }

  function renderAvatarHtml(person, sizeCls = "sh-avatar-md") {
    const url = sanitizeUrl(person?.profile_picture);
    const color = sanitizeColor(person?.avatarColor, "#2e4e63");
    const initials = loc(person?.initials) || "S";
    return `<span class="sh-avatar ${sizeCls} text-white fw-bold flex-shrink-0" style="${
      url
        ? `background-image:url('${escapeHtml(url)}');background-size:cover;background-position:center`
        : `background:${color}`
    }">${url ? "" : escapeHtml(initials)}</span>`;
  }

  function renderFriendsGridCards(friendsList, { allowUnfriend = false } = {}) {
    if (!friendsList.length) {
      return `<div class="col-12">${renderEmptyState({ icon: "bi-people", title: t("noFriendsYet") })}</div>`;
    }
    return friendsList
      .map((f) => {
        const mutual = getMutualFriendsCount(f.user_id);
        const mutualStr = renderMutualText(mutual);
        const st = getFriendshipStatus(f.user_id);
        return `
        <div class="col-md-6 col-lg-4">
          <div class="card sh-card p-3 h-100 d-flex flex-column justify-content-between">
            <div class="d-flex align-items-center gap-3 mb-3 sh-clickable-author" data-view-peer-profile="${f.user_id}">
              ${renderAvatarHtml(f, "sh-avatar-md")}
              <div class="min-w-0 flex-grow-1">
                <div class="fw-bold small text-truncate">
                  ${escapeHtml(loc(f.name))}
                  ${st === "friend" ? `<span class="badge text-bg-primary-soft x-small ms-1">${escapeHtml(t("friendsStatusBadge"))}</span>` : ""}
                </div>
                <div class="x-small text-body-secondary text-truncate">${escapeHtml(loc(f.faculty))}</div>
                ${mutualStr ? `<div class="x-small text-primary mt-1">${escapeHtml(mutualStr)}</div>` : ""}
              </div>
            </div>
            <div class="mt-auto">
              ${
                allowUnfriend
                  ? renderFriendActionButtons(f.user_id, { compact: false })
                  : renderFriendActionButtons(f.user_id, { compact: true, showViewProfile: true })
              }
            </div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderDiscoverPeopleGrid() {
    const suggestions = getPeopleYouMayKnow();
    if (!suggestions.length) {
      return `<div class="col-12">${renderEmptyState({ icon: "bi-person-check", title: t("noDiscoverPeople") })}</div>`;
    }
    return suggestions
      .map((p) => {
        const mutualStr = renderMutualText(p.mutualCount);
        return `
        <div class="col-sm-6 col-lg-4">
          <div class="card sh-card p-3 h-100 d-flex flex-column justify-content-between sh-pymk-card">
            <div class="d-flex align-items-center gap-3 mb-3 sh-clickable-author" data-view-peer-profile="${p.user_id}">
              ${renderAvatarHtml(p, "sh-avatar-md")}
              <div class="min-w-0 flex-grow-1">
                <div class="fw-bold small text-truncate">
                  ${escapeHtml(loc(p.full_name))}
                  <i class="bi bi-patch-check-fill text-primary ms-1 x-small"></i>
                </div>
                <div class="x-small text-body-secondary text-truncate">${escapeHtml(loc(p.faculty))}</div>
                ${
                  mutualStr
                    ? `<div class="x-small text-primary fw-semibold mt-1"><i class="bi bi-people me-1"></i>${escapeHtml(mutualStr)}</div>`
                    : ""
                }
              </div>
            </div>
            <div class="pt-2 border-top d-flex flex-wrap gap-2 justify-content-between align-items-center">
              ${renderFriendActionButtons(p.user_id, { compact: true })}
              <button type="button" class="btn btn-sm btn-link p-0 x-small text-decoration-none fw-semibold" data-view-peer-profile="${
                p.user_id
              }">
                ${escapeHtml(t("viewProfileBtn"))}
              </button>
            </div>
          </div>
        </div>`;
      })
      .join("");
  }

  function renderPeerProfileView(container, targetUserId) {
    const s = store();
    const peer = findStudentProfile(targetUserId);
    const peerPosts = (s.data.posts || []).filter((p) => p.user_id === targetUserId);
    const peerFriends = getStudentFriends(targetUserId);
    const mutualCount = getMutualFriendsCount(targetUserId);
    const peerTab = s.peerProfileSubTab || "posts";
    const { renderPostCard } = window.StudentHub.Modules.Feed;
    const safeCover = sanitizeUrl(peer.cover_picture);
    const safeAvatar = sanitizeUrl(peer.profile_picture);
    const color = sanitizeColor(peer.avatarColor, "#2e4e63");

    container.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div class="d-flex flex-wrap gap-2">
          <button type="button" class="btn btn-outline-secondary btn-sm fw-semibold" data-back-feed="1">
            <i class="bi bi-arrow-${s.lang === "ar" ? "right" : "left"} me-1"></i>${escapeHtml(t("backToFeedBtn"))}
          </button>
          <button type="button" class="btn btn-outline-primary btn-sm fw-semibold" data-back-my-profile="1">
            <i class="bi bi-person-circle me-1"></i>${escapeHtml(t("backToMyProfileBtn"))}
          </button>
        </div>
      </div>

      <div class="card sh-card overflow-hidden mb-4">
        <div class="sh-profile-hero-cover" style="${
          safeCover ? `background-image:url('${escapeHtml(safeCover)}')` : ""
        }">
          <div class="position-absolute bottom-0 end-0 m-3 d-flex gap-2">
            ${renderFriendActionButtons(targetUserId)}
          </div>
        </div>
        <div class="card-body pt-0 px-4 pb-3">
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
            <div class="d-flex align-items-end gap-3">
              <div class="sh-avatar sh-profile-hero-avatar text-white fw-bold" style="${
                safeAvatar
                  ? `background-image:url('${escapeHtml(safeAvatar)}');background-size:cover;background-position:center`
                  : `background:${color}`
              }">
                ${safeAvatar ? "" : escapeHtml(loc(peer.initials))}
              </div>
              <div class="pt-2">
                <h4 class="fw-bold mb-0">
                  ${escapeHtml(loc(peer.full_name))}
                  <i class="bi bi-patch-check-fill text-primary fs-5 ms-1" title="${escapeHtml(t("verifiedStudent"))}"></i>
                </h4>
                <div class="text-body-secondary small">${escapeHtml(loc(peer.faculty))}</div>
                ${
                  mutualCount > 0
                    ? `<div class="x-small text-primary fw-semibold mt-1"><i class="bi bi-people-fill me-1"></i>${escapeHtml(
                        renderMutualText(mutualCount)
                      )}</div>`
                    : ""
                }
              </div>
            </div>
            <div class="d-flex gap-3 text-center">
              <div>
                <div class="fw-bold text-primary fs-5">${peerPosts.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("postsCountLabel"))}</div>
              </div>
              <div class="border-start border-end px-3 sh-clickable-author" data-peer-profile-subtab="friends">
                <div class="fw-bold text-primary fs-5">${peerFriends.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("friendsCountLabel"))}</div>
              </div>
              <div>
                <span class="badge ${peer.online ? "text-bg-success" : "text-bg-secondary"} mt-2">${escapeHtml(
                  peer.online ? t("onlineNow") : t("verifiedStudent")
                )}</span>
              </div>
            </div>
          </div>

          <ul class="nav nav-pills gap-2 border-top pt-3 sh-fb-tabs">
            <li class="nav-item">
              <button type="button" class="nav-link ${peerTab === "posts" ? "active" : ""} fw-semibold" data-peer-profile-subtab="posts">
                <i class="bi bi-card-text me-1"></i>${escapeHtml(t("profileTabPosts"))} (${peerPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${peerTab === "friends" ? "active" : ""} fw-semibold" data-peer-profile-subtab="friends">
                <i class="bi bi-people-fill me-1"></i>${escapeHtml(t("userFriendsSectionTitle"))} (${peerFriends.length})
              </button>
            </li>
          </ul>
        </div>
      </div>

      ${
        peerTab === "posts"
          ? `<div class="row g-4 align-items-start">
              <div class="col-lg-5 d-flex flex-column gap-3">
                <div class="card sh-card p-3">
                  <h6 class="fw-bold mb-2">${escapeHtml(t("profileIntroTitle"))}</h6>
                  <p class="small mb-3">${escapeHtml(loc(peer.bio))}</p>
                  <div class="d-flex flex-column gap-2 x-small text-body-secondary">
                    <div><i class="bi bi-mortarboard-fill text-primary me-2"></i>${escapeHtml(loc(peer.faculty))}</div>
                    ${
                      peer.birth_date
                        ? `<div><i class="bi bi-cake2-fill text-primary me-2"></i>${escapeHtml(t("profileBirthLabel"))} ${escapeHtml(
                            peer.birth_date
                          )}</div>`
                        : ""
                    }
                    <div><i class="bi bi-patch-check-fill text-success me-2"></i>${escapeHtml(t("verifiedStudent"))}</div>
                  </div>
                </div>

                <div class="card sh-card p-3">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <h6 class="fw-bold mb-0">${escapeHtml(t("userFriendsSectionTitle"))} (${peerFriends.length})</h6>
                    <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-peer-profile-subtab="friends">
                      ${escapeHtml(t("seeAllFriendsBtn"))}
                    </button>
                  </div>
                  <div class="row g-2">
                    ${
                      peerFriends.length
                        ? peerFriends
                            .slice(0, 6)
                            .map(
                              (f) => `
                            <div class="col-4">
                              <div class="p-2 rounded-3 bg-body-tertiary text-center sh-clickable-author h-100" data-view-peer-profile="${
                                f.user_id
                              }">
                                <div class="d-flex justify-content-center mb-1">${renderAvatarHtml(f, "sh-avatar-md")}</div>
                                <div class="x-small fw-semibold text-truncate">${escapeHtml(loc(f.name))}</div>
                              </div>
                            </div>`
                            )
                            .join("")
                        : `<div class="col-12 small text-body-secondary py-2 text-center">${escapeHtml(t("noFriendsYet"))}</div>`
                    }
                  </div>
                </div>
              </div>

              <div class="col-lg-7 d-flex flex-column gap-3">
                ${
                  peerPosts.length
                    ? peerPosts.map((p) => renderPostCard(p)).join("")
                    : renderEmptyState({ icon: "bi-journal-text", title: t("noPostsFound") })
                }
              </div>
            </div>`
          : `<div class="row g-3">${renderFriendsGridCards(peerFriends, { allowUnfriend: false })}</div>`
      }
    `;
  }

  function renderProfileView() {
    const container = document.getElementById("profile-page-container");
    if (!container) return;

    const s = store();
    const u = s.data.currentUser;
    if (s.viewingProfileUserId && s.viewingProfileUserId !== u.user_id) {
      renderPeerProfileView(container, s.viewingProfileUserId);
      return;
    }
    s.viewingProfileUserId = null;

    const myPosts = s.data.posts.filter((p) => p.user_id === u.user_id);
    const friends = getStudentFriends(u.user_id);
    const reqs = s.data.friendRequests || [];
    const suggestions = getPeopleYouMayKnow();
    const sentReqIds = s.data.sentFriendRequests || [];
    const tab = s.profileSubTab || "posts";
    const { renderPostCard } = window.StudentHub.Modules.Feed;
    const safeCover = sanitizeUrl(u.cover_picture);
    const safeAvatar = sanitizeUrl(u.profile_picture);

    container.innerHTML = `
      <div class="card sh-card overflow-hidden mb-4">
        <div class="sh-profile-hero-cover" style="${
          safeCover ? `background-image:url('${escapeHtml(safeCover)}')` : ""
        }">
          <div class="position-absolute bottom-0 end-0 m-3 d-flex gap-2">
            <button type="button" class="btn btn-primary btn-sm fw-semibold shadow-sm" data-bs-toggle="modal" data-bs-target="#addStoryModal">
              <i class="bi bi-plus-circle-fill me-1"></i>${escapeHtml(t("addStoryProfileBtn"))}
            </button>
            <button type="button" class="btn btn-light btn-sm fw-semibold shadow-sm" id="profile-page-edit-btn">
              <i class="bi bi-pencil-square me-1"></i>${escapeHtml(t("editProfile"))}
            </button>
          </div>
        </div>
        <div class="card-body pt-0 px-4 pb-3">
          <div class="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
            <div class="d-flex align-items-end gap-3">
              <div class="sh-avatar sh-profile-hero-avatar bg-primary text-white fw-bold">
                ${
                  safeAvatar
                    ? `<img src="${escapeHtml(safeAvatar)}" alt="Profile" loading="lazy" decoding="async" />`
                    : escapeHtml(loc(u.initials))
                }
              </div>
              <div class="pt-2">
                <h4 class="fw-bold mb-0">
                  ${escapeHtml(loc(u.full_name))}
                  <i class="bi bi-patch-check-fill text-primary fs-5 ms-1" title="${escapeHtml(
                    t("verifiedStudent")
                  )}"></i>
                </h4>
                <div class="text-body-secondary small">${escapeHtml(loc(u.faculty))}</div>
              </div>
            </div>
            <div class="d-flex gap-3 text-center">
              <div>
                <div class="fw-bold text-primary fs-5">${myPosts.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("postsCountLabel"))}</div>
              </div>
              <div class="border-start border-end px-3 sh-clickable-author" data-profile-subtab="friends">
                <div class="fw-bold text-primary fs-5">${friends.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("friendsCountLabel"))}</div>
              </div>
              <div class="sh-clickable-author" data-profile-subtab="requests">
                <div class="fw-bold text-primary fs-5">${reqs.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("profileTabRequests"))}</div>
              </div>
            </div>
          </div>

          <ul class="nav nav-pills gap-2 border-top pt-3 sh-fb-tabs">
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "posts" ? "active" : ""
              } fw-semibold" data-profile-subtab="posts">
                <i class="bi bi-card-text me-1"></i>${escapeHtml(t("profileTabPosts"))} (${myPosts.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "friends" ? "active" : ""
              } fw-semibold" data-profile-subtab="friends">
                <i class="bi bi-people-fill me-1"></i>${escapeHtml(t("profileTabFriends"))} (${friends.length})
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "requests" ? "active" : ""
              } fw-semibold" data-profile-subtab="requests">
                <i class="bi bi-person-check-fill me-1"></i>${escapeHtml(t("profileTabRequests"))}
                <span class="badge rounded-pill text-bg-danger ms-1">${reqs.length}</span>
              </button>
            </li>
            <li class="nav-item">
              <button type="button" class="nav-link ${
                tab === "discover" ? "active" : ""
              } fw-semibold" data-profile-subtab="discover">
                <i class="bi bi-person-plus-fill me-1"></i>${escapeHtml(t("profileTabDiscover"))} (${suggestions.length})
              </button>
            </li>
          </ul>
        </div>
      </div>

      ${
        tab === "posts"
          ? `<div class="row g-4 align-items-start">
              <div class="col-lg-5 d-flex flex-column gap-3">
                <div class="card sh-card p-3">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <h6 class="fw-bold mb-0">${escapeHtml(t("profileIntroTitle"))}</h6>
                    <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" id="profile-intro-edit-btn">
                      ${escapeHtml(t("editProfile"))}
                    </button>
                  </div>
                  <p class="small mb-3">${escapeHtml(loc(u.bio))}</p>
                  <div class="d-flex flex-column gap-2 x-small text-body-secondary">
                    <div><i class="bi bi-mortarboard-fill text-primary me-2"></i>${escapeHtml(loc(u.faculty))}</div>
                    <div><i class="bi bi-envelope-fill text-primary me-2"></i>${escapeHtml(u.email)}</div>
                    <div><i class="bi bi-cake2-fill text-primary me-2"></i>${escapeHtml(t("profileBirthLabel"))} ${escapeHtml(
                      u.birth_date
                    )}</div>
                    <div><i class="bi bi-patch-check-fill text-success me-2"></i>${escapeHtml(
                      t("profileJoinedLabel")
                    )}</div>
                  </div>
                </div>

                <div class="card sh-card p-3">
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <h6 class="fw-bold mb-0">${escapeHtml(t("profileFriendsGridTitle"))} (${friends.length})</h6>
                    <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-profile-subtab="friends">
                      ${escapeHtml(t("seeAllFriendsBtn"))}
                    </button>
                  </div>
                  <div class="row g-2">
                    ${friends
                      .slice(0, 6)
                      .map(
                        (f) => `
                      <div class="col-4">
                        <div class="p-2 rounded-3 bg-body-tertiary text-center sh-clickable-author h-100" data-view-peer-profile="${
                          f.user_id
                        }">
                          <div class="d-flex justify-content-center mb-1">${renderAvatarHtml(f, "sh-avatar-md")}</div>
                          <div class="x-small fw-semibold text-truncate">${escapeHtml(loc(f.name))}</div>
                        </div>
                      </div>`
                      )
                      .join("")}
                  </div>
                </div>
              </div>

              <div class="col-lg-7 d-flex flex-column gap-3">
                ${
                  myPosts.length
                    ? myPosts.map((p) => renderPostCard(p)).join("")
                    : renderEmptyState({ icon: "bi-journal-text", title: t("noPostsFound") })
                }
              </div>
            </div>`
          : tab === "friends"
            ? `<div class="row g-3 mb-4">${renderFriendsGridCards(friends, { allowUnfriend: true })}</div>
             <div class="card sh-card p-3">
               <div class="d-flex justify-content-between align-items-center mb-3">
                 <h6 class="fw-bold mb-0"><i class="bi bi-person-plus-fill text-primary me-2"></i>${escapeHtml(
                   t("peopleMayKnowTitle")
                 )}</h6>
                 <button type="button" class="btn btn-link btn-sm p-0 text-decoration-none" data-profile-subtab="discover">
                   ${escapeHtml(t("seeAllFriendsBtn"))}
                 </button>
               </div>
               <div class="row g-3">${renderDiscoverPeopleGrid()}</div>
             </div>`
            : tab === "discover"
              ? `<div class="row g-3">${renderDiscoverPeopleGrid()}</div>`
              : `<div class="row g-3">
              ${
                reqs.length
                  ? reqs
                      .map(
                        (r) => `
                    <div class="col-md-6">
                      <div class="card sh-card p-3">
                        <div class="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                          <div class="d-flex align-items-center gap-3 sh-clickable-author" data-view-peer-profile="${r.user_id}">
                            ${renderAvatarHtml(r, "sh-avatar-md")}
                            <div>
                              <div class="fw-bold">${escapeHtml(loc(r.name))}</div>
                              <div class="x-small text-body-secondary">${escapeHtml(loc(r.faculty))}</div>
                            </div>
                          </div>
                          <div class="d-flex gap-2">
                            <button type="button" class="btn btn-primary btn-sm fw-semibold" data-accept-friend="${
                              r.user_id
                            }">
                              ${escapeHtml(t("acceptBtn"))}
                            </button>
                            <button type="button" class="btn btn-outline-secondary btn-sm" data-decline-friend="${
                              r.user_id
                            }">
                              ${escapeHtml(t("declineBtn"))}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>`
                      )
                      .join("")
                  : `<div class="col-12"><div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                      t("noFriendRequests")
                    )}</div></div>`
              }
              ${
                sentReqIds.length
                  ? `<div class="col-12 mt-3">
                       <h6 class="fw-bold small text-body-secondary mb-2">${escapeHtml(t("requestSentBadge"))} (${
                         sentReqIds.length
                       })</h6>
                       <div class="row g-3">
                         ${sentReqIds
                           .map((sid) => {
                             const sp = findStudentProfile(sid);
                             return `
                             <div class="col-md-6">
                               <div class="card sh-card p-3 d-flex flex-row align-items-center justify-content-between gap-2">
                                 <div class="d-flex align-items-center gap-3 sh-clickable-author min-w-0" data-view-peer-profile="${sid}">
                                   ${renderAvatarHtml(sp, "sh-avatar-sm")}
                                   <div class="min-w-0">
                                     <div class="fw-bold small text-truncate">${escapeHtml(loc(sp.full_name))}</div>
                                     <div class="x-small text-body-secondary text-truncate">${escapeHtml(loc(sp.faculty))}</div>
                                   </div>
                                 </div>
                                 <button type="button" class="btn btn-outline-secondary btn-sm flex-shrink-0" data-cancel-friend-req="${sid}">
                                   ${escapeHtml(t("cancelRequestBtn"))}
                                 </button>
                               </div>
                             </div>`;
                           })
                           .join("")}
                       </div>
                     </div>`
                  : ""
              }
            </div>`
      }
    `;
  }

  function openStudentQuickProfile(userId, switchTabFn) {
    if (!userId || userId === 1) return;
    const s = store();
    const u = s.data.currentUser;

    // Close modals if currently inside Story Viewer or Quick Profile modal
    const storyModalEl = document.getElementById("storyViewerModal");
    if (storyModalEl && storyModalEl.classList.contains("show")) {
      bootstrap.Modal.getInstance(storyModalEl)?.hide();
    }
    const quickModalEl = document.getElementById("studentQuickProfileModal");
    if (quickModalEl && quickModalEl.classList.contains("show")) {
      bootstrap.Modal.getInstance(quickModalEl)?.hide();
    }

    if (userId === u.user_id) {
      s.viewingProfileUserId = null;
      s.profileSubTab = "posts";
    } else {
      s.viewingProfileUserId = userId;
      s.peerProfileSubTab = "posts";
    }

    if (switchTabFn) {
      switchTabFn("profile");
    } else {
      renderProfileView();
    }
  }

  return {
    findStudentProfile,
    getStudentFriends,
    getMutualFriendsCount,
    getFriendshipStatus,
    getPeopleYouMayKnow,
    renderMutualText,
    renderFriendActionButtons,
    renderProfileView,
    openStudentQuickProfile
  };
})();
