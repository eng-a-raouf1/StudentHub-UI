/* =========================================================
   News Feed & Stories API Service
   Endpoints:
   - GET    /posts
   - POST   /posts (JSON or multipart FormData)
   - DELETE /posts/:postId
   - POST   /posts/:postId/react
   - POST   /posts/:postId/save
   - POST   /posts/:postId/share
   - POST   /posts/:postId/comments
   - POST   /posts/:postId/comments/:commentId/like
   - POST   /posts/:postId/report
   - POST   /stories (multipart FormData)
   - POST   /stories/:storyId/react
   - POST   /stories/:storyId/comments
   - POST   /stories/:storyId/repost
   - DELETE /stories/:storyId
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Feed = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;
  const persist = () => window.StudentHub.Store.saveState?.();

  async function fetchPosts({ scope = "all", type = "all", groupId = null, q = "", cursor = null, limit = 10 } = {}) {
    if (!cfg().USE_MOCK_API) {
      const params = new URLSearchParams();
      if (scope) params.set("scope", scope);
      if (type) params.set("type", type);
      if (groupId !== null && groupId !== undefined) params.set("group_id", String(groupId));
      if (q) params.set("q", q);
      if (cursor !== null && cursor !== undefined) params.set("cursor", String(cursor));
      params.set("limit", String(limit));
      return http().get(`/posts?${params.toString()}`);
    }

    const s = store();
    let list = s.data.posts || [];
    if (scope === "saved") list = list.filter((p) => p.savedByMe);
    else if (scope === "mine") list = list.filter((p) => p.user_id === s.data.currentUser.user_id);
    if (groupId !== null) list = list.filter((p) => p.group_id === groupId);
    if (type !== "all") list = list.filter((p) => p.post_type === type);

    let startIdx = 0;
    if (cursor !== null && cursor !== undefined) {
      const idx = list.findIndex((p) => String(p.post_id) === String(cursor));
      startIdx = idx !== -1 ? idx + 1 : 0;
    }

    const items = list.slice(startIdx, startIdx + limit);
    const hasMore = startIdx + limit < list.length;
    const nextCursor = hasMore && items.length ? String(items[items.length - 1].post_id) : null;
    return { items, nextCursor, hasMore };
  }

  async function fetchComments(postId, { cursor = null, limit = 10 } = {}) {
    if (!cfg().USE_MOCK_API) {
      const params = new URLSearchParams();
      if (cursor !== null && cursor !== undefined) params.set("cursor", String(cursor));
      params.set("limit", String(limit));
      return http().get(`/posts/${postId}/comments?${params.toString()}`);
    }

    const post = store().data.posts.find((p) => p.post_id === postId);
    const comments = post ? post.comments || [] : [];
    let startIdx = 0;
    if (cursor !== null && cursor !== undefined) {
      const idx = comments.findIndex((c) => String(c.comment_id) === String(cursor));
      startIdx = idx !== -1 ? idx + 1 : 0;
    }

    const items = comments.slice(startIdx, startIdx + limit);
    const hasMore = startIdx + limit < comments.length;
    const nextCursor = hasMore && items.length ? String(items[items.length - 1].comment_id) : null;
    return { items, nextCursor, hasMore };
  }

  async function createPost(postObj, rawAttachment) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      fd.append("content", postObj.content.ar || postObj.content.en || "");
      fd.append("post_type", postObj.post_type);
      fd.append("visibility", postObj.visibility);
      if (postObj.group_id) fd.append("group_id", postObj.group_id);
      if (rawAttachment?.file) fd.append("attachment", rawAttachment.file);
      return http().upload("/posts", fd);
    }
    const normalized = {
      reactionCounts: {},
      sharesCount: 0,
      savesCount: 0,
      ...postObj
    };
    store().data.posts.unshift(normalized);
    persist();
    return { ok: true, post: normalized };
  }

  async function deletePost(postId) {
    if (!cfg().USE_MOCK_API) return http().delete(`/posts/${postId}`);
    store().data.posts = store().data.posts.filter((p) => p.post_id !== postId);
    persist();
    return { ok: true };
  }

  async function reactToPost(postId, reactionKey) {
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (!post) return null;

    // Optimistic snapshot for rollback if network fails
    const prevSnapshot = {
      myReaction: post.myReaction,
      likedByMe: post.likedByMe,
      likesCount: post.likesCount,
      reactionCounts: post.reactionCounts ? { ...post.reactionCounts } : null
    };

    if (!post.reactionCounts || typeof post.reactionCounts !== "object") {
      post.reactionCounts = {};
      if (post.likesCount > 0) {
        post.reactionCounts[post.myReaction || "like"] = post.likesCount;
      }
    }

    const prev = post.myReaction || (post.likedByMe ? "like" : null);
    if (prev && post.reactionCounts[prev]) {
      post.reactionCounts[prev] = Math.max(0, post.reactionCounts[prev] - 1);
      if (post.reactionCounts[prev] === 0) delete post.reactionCounts[prev];
    }

    if (prev === reactionKey) {
      post.myReaction = null;
      post.likedByMe = false;
    } else {
      post.myReaction = reactionKey;
      post.likedByMe = true;
      post.reactionCounts[reactionKey] = (post.reactionCounts[reactionKey] || 0) + 1;
    }

    post.likesCount = Object.values(post.reactionCounts).reduce((sum, n) => sum + Number(n || 0), 0);
    persist();

    if (!cfg().USE_MOCK_API) {
      try {
        await http().post(`/posts/${postId}/react`, { reaction: reactionKey });
      } catch (err) {
        // Rollback optimistic update on failure
        post.myReaction = prevSnapshot.myReaction;
        post.likedByMe = prevSnapshot.likedByMe;
        post.likesCount = prevSnapshot.likesCount;
        post.reactionCounts = prevSnapshot.reactionCounts;
        persist();
        throw err;
      }
    }

    return post;
  }

  async function toggleSave(postId) {
    if (!cfg().USE_MOCK_API) return http().post(`/posts/${postId}/save`);
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (post) {
      if (typeof post.savesCount !== "number") post.savesCount = post.savedByMe ? 1 : 0;
      post.savedByMe = !post.savedByMe;
      post.savesCount = Math.max(0, post.savesCount + (post.savedByMe ? 1 : -1));
      persist();
    }
    return post;
  }

  async function recordShare(postId) {
    if (!cfg().USE_MOCK_API) return http().post(`/posts/${postId}/share`);
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (post) {
      post.sharesCount = (post.sharesCount || 0) + 1;
      persist();
    }
    return post;
  }

  async function addComment(postId, commentObj) {
    const post = store().data.posts.find((p) => p.post_id === postId);
    // Optimistic insertion
    if (post) {
      post.comments.push(commentObj);
      persist();
    }

    if (!cfg().USE_MOCK_API) {
      try {
        const res = await http().post(`/posts/${postId}/comments`, {
          content: commentObj.content?.ar || commentObj.content?.en || ""
        });
        if (res?.comment && post) {
          const idx = post.comments.indexOf(commentObj);
          if (idx !== -1) post.comments[idx] = res.comment;
          persist();
        }
      } catch (err) {
        // Rollback optimistic comment on failure
        if (post) {
          post.comments = post.comments.filter((c) => c !== commentObj);
          persist();
        }
        throw err;
      }
    }
    return post;
  }

  async function toggleCommentLike(postId, commentId) {
    const post = store().data.posts.find((p) => p.post_id === postId);
    const cmt = post?.comments.find((c) => c.comment_id === commentId);
    if (cmt) {
      cmt.likedByMe = !cmt.likedByMe;
      cmt.likesCount = Math.max(0, (cmt.likesCount || 0) + (cmt.likedByMe ? 1 : -1));
      persist();
    }
    if (!cfg().USE_MOCK_API) {
      try {
        await http().post(`/posts/${postId}/comments/${commentId}/like`);
      } catch (err) {
        if (cmt) {
          cmt.likedByMe = !cmt.likedByMe;
          cmt.likesCount = Math.max(0, (cmt.likesCount || 0) + (cmt.likedByMe ? 1 : -1));
          persist();
        }
        throw err;
      }
    }
    return cmt;
  }

  async function reportPost(reportObj) {
    if (!cfg().USE_MOCK_API) {
      return http().post(`/posts/${reportObj.post_id}/report`, {
        reason: reportObj.reason,
        details: reportObj.details?.ar || ""
      });
    }
    store().data.reportsQueue.unshift(reportObj);
    persist();
    return { ok: true };
  }

  async function createStory(storyObj, mediaFile) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      fd.append("caption", storyObj.caption?.ar || "");
      fd.append("bg", storyObj.bg || "");
      fd.append("allow_repost", String(storyObj.allowRepost !== false));
      if (mediaFile) fd.append("media", mediaFile);
      return http().upload("/stories", fd);
    }
    const normalized = { viewsCount: 0, ...storyObj };
    store().data.stories.unshift(normalized);
    persist();
    return { ok: true, story: normalized };
  }

  async function reactToStory(idx, emoji) {
    const story = store().data.stories[idx];
    if (!story) return null;
    if (!cfg().USE_MOCK_API) {
      await http().post(`/stories/${story.story_id}/react`, { emoji });
    }
    story.reactions = story.reactions || {};
    const prev = story.myReaction;
    if (prev && story.reactions[prev]) {
      story.reactions[prev] = Math.max(0, story.reactions[prev] - 1);
      if (story.reactions[prev] === 0) delete story.reactions[prev];
    }
    if (prev === emoji) {
      story.myReaction = null;
    } else {
      story.myReaction = emoji;
      story.reactions[emoji] = (story.reactions[emoji] || 0) + 1;
    }
    const me = store().data.currentUser;
    if (me && story.user_id !== me.user_id) {
      story.viewers = story.viewers || [];
      let vEntry = story.viewers.find((v) => v.user_id === me.user_id);
      if (!vEntry) {
        vEntry = {
          user_id: me.user_id,
          name: me.full_name,
          initials: me.initials,
          avatarColor: me.avatarColor,
          faculty: me.faculty,
          viewedAt: { ar: "الآن", en: "Just now" },
          reaction: story.myReaction || null
        };
        story.viewers.unshift(vEntry);
      } else {
        vEntry.reaction = story.myReaction || null;
      }
    }
    persist();
    return story;
  }

  async function addStoryComment(idx, commentObj) {
    const story = store().data.stories[idx];
    if (!story) return null;
    if (!cfg().USE_MOCK_API) {
      await http().post(`/stories/${story.story_id}/comments`, { text: commentObj.text?.ar || "" });
    }
    story.comments = story.comments || [];
    story.comments.push(commentObj);
    persist();
    return story;
  }

  async function repostStory(idx) {
    const orig = store().data.stories[idx];
    if (!orig || orig.allowRepost === false) return null;
    const u = store().data.currentUser;
    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const newStory = {
      story_id: Date.now(),
      user_id: u.user_id,
      author: u.full_name,
      initials: u.initials,
      avatarColor: u.avatarColor,
      mediaUrl: orig.mediaUrl || null,
      mediaType: orig.mediaType || "text",
      caption: orig.caption,
      videoCaption: orig.videoCaption || null,
      bg: orig.bg,
      allowRepost: true,
      repostedFrom: {
        user_id: orig.user_id,
        author: orig.author
      },
      viewsCount: 0,
      reactions: {},
      myReaction: null,
      comments: [],
      createdAt: { ar: nowTime, en: nowTime },
      viewed: false
    };
    if (!cfg().USE_MOCK_API) {
      await http().post(`/stories/${orig.story_id}/repost`);
    }
    store().data.stories.unshift(newStory);
    persist();
    return newStory;
  }

  async function deleteStory(idx) {
    const story = store().data.stories[idx];
    if (!cfg().USE_MOCK_API && story) {
      return http().delete(`/stories/${story.story_id}`);
    }
    store().data.stories.splice(idx, 1);
    persist();
    return { ok: true };
  }

  return {
    fetchPosts,
    fetchComments,
    createPost,
    deletePost,
    reactToPost,
    toggleSave,
    recordShare,
    addComment,
    toggleCommentLike,
    reportPost,
    createStory,
    reactToStory,
    addStoryComment,
    repostStory,
    deleteStory
  };
})();
