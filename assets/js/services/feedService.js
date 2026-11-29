/* =========================================================
   News Feed & Stories API Service
   Endpoints:
   - GET    /posts
   - POST   /posts (JSON or multipart FormData)
   - DELETE /posts/:postId
   - POST   /posts/:postId/react
   - POST   /posts/:postId/save
   - POST   /posts/:postId/comments
   - POST   /posts/:postId/comments/:commentId/like
   - POST   /posts/:postId/report
   - POST   /stories (multipart FormData)
   - DELETE /stories/:storyId
   ========================================================= */

window.StudentHub = window.StudentHub || {};
window.StudentHub.Services = window.StudentHub.Services || {};

window.StudentHub.Services.Feed = (() => {
  "use strict";

  const cfg = () => window.StudentHub.Config;
  const http = () => window.StudentHub.Http;
  const store = () => window.StudentHub.Store.state;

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
    store().data.posts.unshift(postObj);
    return { ok: true, post: postObj };
  }

  async function deletePost(postId) {
    if (!cfg().USE_MOCK_API) return http().delete(`/posts/${postId}`);
    store().data.posts = store().data.posts.filter((p) => p.post_id !== postId);
    return { ok: true };
  }

  async function reactToPost(postId, reactionKey) {
    if (!cfg().USE_MOCK_API) return http().post(`/posts/${postId}/react`, { reaction: reactionKey });
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (!post) return null;
    const prev = post.myReaction || (post.likedByMe ? "like" : null);
    if (prev === reactionKey) {
      post.myReaction = null;
      post.likedByMe = false;
      post.likesCount = Math.max(0, post.likesCount - 1);
    } else {
      if (!prev) post.likesCount += 1;
      post.myReaction = reactionKey;
      post.likedByMe = true;
    }
    return post;
  }

  async function toggleSave(postId) {
    if (!cfg().USE_MOCK_API) return http().post(`/posts/${postId}/save`);
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (post) post.savedByMe = !post.savedByMe;
    return post;
  }

  async function addComment(postId, commentObj) {
    if (!cfg().USE_MOCK_API) {
      return http().post(`/posts/${postId}/comments`, { content: commentObj.content.ar });
    }
    const post = store().data.posts.find((p) => p.post_id === postId);
    if (post) post.comments.push(commentObj);
    return post;
  }

  async function toggleCommentLike(postId, commentId) {
    if (!cfg().USE_MOCK_API) return http().post(`/posts/${postId}/comments/${commentId}/like`);
    const post = store().data.posts.find((p) => p.post_id === postId);
    const cmt = post?.comments.find((c) => c.comment_id === commentId);
    if (cmt) {
      cmt.likedByMe = !cmt.likedByMe;
      cmt.likesCount = Math.max(0, (cmt.likesCount || 0) + (cmt.likedByMe ? 1 : -1));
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
    return { ok: true };
  }

  async function createStory(storyObj, mediaFile) {
    if (!cfg().USE_MOCK_API) {
      const fd = new FormData();
      fd.append("caption", storyObj.caption?.ar || "");
      fd.append("bg", storyObj.bg || "");
      if (mediaFile) fd.append("media", mediaFile);
      return http().upload("/stories", fd);
    }
    store().data.stories.unshift(storyObj);
    return { ok: true, story: storyObj };
  }

  async function deleteStory(idx) {
    const story = store().data.stories[idx];
    if (!cfg().USE_MOCK_API && story) {
      return http().delete(`/stories/${story.story_id}`);
    }
    store().data.stories.splice(idx, 1);
    return { ok: true };
  }

  return {
    createPost,
    deletePost,
    reactToPost,
    toggleSave,
    addComment,
    toggleCommentLike,
    reportPost,
    createStory,
    deleteStory
  };
})();
