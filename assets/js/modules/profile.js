/* =========================================================
   Student Profile, Friends Grid & Quick Classmate Preview
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Modules = window.StudentHub.Modules || {};

window.StudentHub.Modules.Profile = (() => {
  "use strict";

  const { t, loc, escapeHtml } = window.StudentHub.UI;
  const store = () => window.StudentHub.Store.state;

  function renderProfileView() {
    const container = document.getElementById("profile-page-container");
    if (!container) return;

    const s = store();
    const u = s.data.currentUser;
    const myPosts = s.data.posts.filter((p) => p.user_id === u.user_id);
    const friends = s.data.friends;
    const reqs = s.data.friendRequests;
    const tab = s.profileSubTab;
    const { renderPostCard } = window.StudentHub.Modules.Feed;

    container.innerHTML = `
      <div class="card sh-card overflow-hidden mb-4">
        <div class="sh-profile-hero-cover" style="${
          u.cover_picture ? `background-image:url('${escapeHtml(u.cover_picture)}')` : ""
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
                  u.profile_picture
                    ? `<img src="${escapeHtml(u.profile_picture)}" alt="Profile" loading="lazy" decoding="async" />`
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
              <div class="border-start border-end px-3">
                <div class="fw-bold text-primary fs-5">${friends.length}</div>
                <div class="x-small text-body-secondary">${escapeHtml(t("friendsCountLabel"))}</div>
              </div>
              <div>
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
                <i class="bi bi-person-plus-fill me-1"></i>${escapeHtml(t("profileTabRequests"))}
                <span class="badge rounded-pill text-bg-danger ms-1">${reqs.length}</span>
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
                          <span class="sh-avatar sh-avatar-md text-white fw-bold mx-auto mb-1" style="background:${
                            f.avatarColor
                          }">
                            ${escapeHtml(loc(f.initials))}
                          </span>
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
                    : `<div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                        t("noPostsFound")
                      )}</div>`
                }
              </div>
            </div>`
          : tab === "friends"
          ? `<div class="row g-3">
              ${
                friends.length
                  ? friends
                      .map(
                        (f) => `
                    <div class="col-md-6 col-lg-4">
                      <div class="card sh-card p-3 h-100">
                        <div class="d-flex align-items-center gap-3 mb-3">
                          <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${f.avatarColor}">
                            ${escapeHtml(loc(f.initials))}
                          </span>
                          <div>
                            <div class="fw-bold small">${escapeHtml(loc(f.name))}</div>
                            <div class="x-small text-body-secondary">${escapeHtml(loc(f.faculty))}</div>
                          </div>
                        </div>
                        <div class="d-flex gap-2 mt-auto">
                          <button type="button" class="btn btn-primary btn-sm flex-grow-1 fw-semibold" data-open-chat="${
                            f.user_id
                          }">
                            <i class="bi bi-chat-dots-fill me-1"></i>${escapeHtml(t("messageFriendBtn"))}
                          </button>
                          <button type="button" class="btn btn-outline-danger btn-sm" data-unfriend="${f.user_id}">
                            ${escapeHtml(t("unfriendBtn"))}
                          </button>
                        </div>
                      </div>
                    </div>`
                      )
                      .join("")
                  : `<div class="col-12"><div class="card sh-card p-4 text-center text-body-secondary">${escapeHtml(
                      t("noFriendsYet")
                    )}</div></div>`
              }
            </div>`
          : `<div class="row g-3">
              ${
                reqs.length
                  ? reqs
                      .map(
                        (r) => `
                    <div class="col-md-6">
                      <div class="card sh-card p-3">
                        <div class="d-flex align-items-center justify-content-between gap-3">
                          <div class="d-flex align-items-center gap-3">
                            <span class="sh-avatar sh-avatar-md text-white fw-bold" style="background:${r.avatarColor}">
                              ${escapeHtml(loc(r.initials))}
                            </span>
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
            </div>`
      }
    `;
  }

  function openStudentQuickProfile(userId, switchTabFn) {
    const s = store();
    const u = s.data.currentUser;
    if (userId === u.user_id) {
      switchTabFn?.("profile");
      return;
    }
    const friend = s.data.friends.find((f) => f.user_id === userId);
    const postMatch = s.data.posts.find((p) => p.user_id === userId);
    const name = friend ? loc(friend.name) : postMatch ? loc(postMatch.author) : "Student";
    const initials = friend ? loc(friend.initials) : postMatch ? loc(postMatch.initials) : "S";
    const color = friend ? friend.avatarColor : postMatch ? postMatch.avatarColor : "#0f766e";
    const faculty = friend ? loc(friend.faculty) : postMatch ? loc(postMatch.faculty) : "";
    const userPostsCount = s.data.posts.filter((p) => p.user_id === userId).length;

    document.getElementById("student-quick-profile-body").innerHTML = `
      <div class="sh-modal-cover-preview position-relative">
        <button type="button" class="btn-close btn-close-white position-absolute top-0 end-0 m-3" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="p-4 pt-0 text-center">
        <div class="sh-avatar sh-profile-hero-avatar text-white fw-bold mx-auto mb-2" style="width:84px;height:84px;font-size:1.65rem;margin-top:-42px;background:${color}">
          ${escapeHtml(initials)}
        </div>
        <h5 class="fw-bold mb-1">
          ${escapeHtml(name)}
          <i class="bi bi-patch-check-fill text-primary ms-1"></i>
        </h5>
        <div class="small text-body-secondary mb-3">${escapeHtml(faculty)}</div>
        <div class="d-flex justify-content-center gap-4 border-top border-bottom py-2 mb-3 small">
          <div><strong class="text-primary">${userPostsCount}</strong> <span class="text-body-secondary">${escapeHtml(
      t("postsCountLabel")
    )}</span></div>
          <div><span class="badge ${friend?.online ? "text-bg-success" : "text-bg-secondary"}">${escapeHtml(
      friend?.online ? t("onlineNow") : t("verifiedStudent")
    )}</span></div>
        </div>
        ${
          friend
            ? `<button type="button" class="btn btn-primary w-100 fw-semibold" data-quick-prof-chat="${friend.user_id}">
                 <i class="bi bi-chat-dots-fill me-1"></i>${escapeHtml(t("sendFriendMsgBtn"))}
               </button>`
            : ""
        }
      </div>`;

    bootstrap.Modal.getOrCreateInstance(document.getElementById("studentQuickProfileModal")).show();
  }

  return { renderProfileView, openStudentQuickProfile };
})();
