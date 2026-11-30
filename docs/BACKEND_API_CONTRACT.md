# StudentHub Backend API Contract (Handoff Specification)

This document defines the exact REST API endpoints, payloads, authentication headers, and WebSocket events consumed by the modular `assets/js/services/` layer in **StudentHub**.

---

## 1. Connecting the Live Backend

Open [`assets/js/config/env.js`](../assets/js/config/env.js):

```js
window.StudentHub.Config = {
  USE_MOCK_API: false, // <-- Flip from `true` to `false`
  API_BASE_URL: "https://api.your-domain.com/api/v1",
  WS_URL: "wss://api.your-domain.com/ws"
};
```

### Standard Request Headers (Sent automatically by `assets/js/core/http.js`)
- `Accept: application/json`
- `Accept-Language: ar | en`
- `Authorization: Bearer <jwt_token>` (if `AUTH_MODE === "bearer"`)
- `credentials: "include"` (if `AUTH_MODE === "cookie"` — recommended for production `httpOnly` JWT cookies)
- `Content-Type: application/json` (omitted automatically when uploading `FormData`)

If the backend responds with HTTP `401 Unauthorized`, the frontend clears the token/session and redirects automatically to the Login screen.
If the backend responds with HTTP `403 Forbidden`, access is denied (all role checks must be strictly enforced server-side).

---

### Standard Cursor Pagination Contract
Endpoints supporting infinite scroll and history loading use cursor-based pagination:
- **Query Params:** `?cursor=<opaque_cursor_or_id>&limit=<integer>`
- **Response Format:**
```json
{
  "items": [...],
  "nextCursor": "post_1045",
  "hasMore": true
}
```
When `hasMore` is `false` or `nextCursor` is `null`, the frontend stops requesting further pages.

---

## 2. Authentication & ID Verification (`authService.js`)

| Method | Endpoint | Request Body | Expected Response (`200/201`) |
|---|---|---|---|
| `POST` | `/auth/login` | `{ "email": string, "password": string }` | `{ "token": string, "user": UserObject }` |
| `POST` | `/auth/register` | `FormData`: `full_name`, `email`, `password`, `faculty`, `id_card_image` (File) | `{ "token": string, "user": UserObject }` |
| `POST` | `/auth/logout` | — | `{ "ok": true }` |
| `POST` | `/auth/verification/resubmit` | `FormData`: `id_card_image` (File) | `{ "verification_status": "pending" }` |

`UserObject` shape:
```json
{
  "user_id": 101,
  "role": "student | admin | mod",
  "full_name": { "ar": "أحمد علاء الدين", "en": "Ahmed Alaa" },
  "initials": { "ar": "أع", "en": "AA" },
  "email": "ahmed.alaa@eng.cu.edu.eg",
  "faculty": { "ar": "كلية الهندسة - جامعة القاهرة", "en": "Faculty of Engineering" },
  "academic_id": "202304189",
  "verification_status": "pending | approved | rejected",
  "rejection_reason": "",
  "profile_picture": "https://cdn.../avatar.jpg",
  "cover_picture": "https://cdn.../cover.jpg",
  "avatarColor": "#0f766e"
}
```

---

## 3. News Feed, Stories & Moderation Reports (`feedService.js`)

| Method | Endpoint | Payload | Notes |
|---|---|---|---|
| `GET` | `/posts?scope=&type=&group_id=&q=&cursor=&limit=` | Query params | Returns `{ "items": [PostObject], "nextCursor": string \| null, "hasMore": boolean }` |
| `POST` | `/posts` | `FormData`: `content`, `post_type`, `visibility`, `group_id?`, `attachment?` (Image/Video/PDF) | Returns `{ "post": PostObject }` |
| `DELETE` | `/posts/:postId` | — | Allowed for post author, group mod, or admin |
| `POST` | `/posts/:postId/react` | `{ "reaction": "like \| love \| insightful \| clap \| fire" }` | Toggles/switches reaction (Optimistic UI) |
| `POST` | `/posts/:postId/save` | — | Toggles bookmark |
| `GET` | `/posts/:postId/comments?cursor=&limit=` | Query params | Returns `{ "items": [CommentObject], "nextCursor": string \| null, "hasMore": boolean }` |
| `POST` | `/posts/:postId/comments` | `{ "content": string }` | Returns `{ "comment": CommentObject }` (Optimistic UI) |
| `POST` | `/posts/:postId/comments/:commentId/like` | — | Toggles comment like |
| `POST` | `/posts/:postId/report` | `{ "reason": "spam \| misleading \| harassment \| inappropriate", "details": string }` | Queues report for Admin Console |
| `POST` | `/stories` | `FormData`: `caption`, `bg`, `media?` (Image/Video) | Returns `{ "story": StoryObject }` |
| `DELETE` | `/stories/:storyId` | — | Deletes own story |

---

## 4. University Groups (`groupsService.js`)

| Method | Endpoint | Payload | Notes |
|---|---|---|---|
| `GET` | `/groups?category=&q=` | Query params | `category`: `all \| faculty \| year \| department` |
| `POST` | `/groups/:groupId/join` | — | Toggles membership |
| `POST` | `/groups/:groupId/pdfs` | `FormData`: `file` (.pdf) | Adds lecture PDF to group library |
| `PATCH` | `/groups/:groupId/members/:userId` | `{ "role": "moderator \| member" }` | Group moderator action |
| `DELETE` | `/groups/:groupId/members/:userId` | — | Removes member from group |

---

## 5. Student Profile & Friendships (`profileService.js`)

| Method | Endpoint | Payload | Notes |
|---|---|---|---|
| `POST` | `/profile` | `FormData`: `full_name`, `faculty`, `bio`, `birth_date`, `profile_picture?`, `cover_picture?`, `reset_avatar?`, `reset_cover?` | Updates profile & photos |
| `POST` | `/friend-requests/:userId/accept` | — | Moves request to active friends list |
| `POST` | `/friend-requests/:userId/decline` | — | Removes request |
| `DELETE` | `/friends/:userId` | — | Unfriend user |

---

## 6. Real-Time Messenger Chat (`chatService.js`)

| Method | Endpoint | Payload | Notes |
|---|---|---|---|
| `GET` | `/conversations` | — | Returns peer conversations map |
| `GET` | `/conversations/:peerId/messages?cursor=&limit=` | Query params | Returns `{ "items": [MessageObject], "nextCursor": string \| null, "hasMore": boolean }` |
| `POST` | `/conversations/:peerId/read` | — | Marks incoming peer messages as read |
| `POST` | `/conversations/:peerId/messages` | `FormData`: `text?`, `file?`, `voice?` (`voice.webm`), `shared_post?` (JSON) | Supports text, PDF/file, photo, video & voice note |

### WebSocket Events (`Config.WS_URL?token=...`)
- Incoming JSON frame `{ "type": "message.created", "peerId": 102, "message": MessageObject }` triggers real-time pane update.

---

## 7. Admin Dashboard (`adminService.js`)

| Method | Endpoint | Payload | Notes |
|---|---|---|---|
| `POST` | `/admin/verifications/:vid/approve` | — | Verifies student account & activates badge |
| `POST` | `/admin/verifications/:vid/reject` | `{ "reason": string }` | Required rejection feedback |
| `POST` | `/admin/reports/:rid/resolve-delete` | — | Deletes reported post & marks resolved |
| `POST` | `/admin/reports/:rid/suspend-author` | — | Suspends author account & removes post |
| `POST` | `/admin/reports/:rid/dismiss` | — | Marks report dismissed |
| `POST` | `/admin/announcements` | `{ "title": string, "dept": string, "body": string }` | Publishes pinned campus notice + feed card |
| `DELETE` | `/admin/announcements/:aid` | — | Removes announcement |
| `PATCH` | `/admin/users/:uid/status` | `{ "status": "active \| suspended" }` | Toggles user account lock |
