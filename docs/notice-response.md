# FORM NOTICE — RESPONSE

## Existing system
The hub loads assets/live-broadcast.js. Operators write the existing current and history records under formwheelV2/liveBroadcast. The hub toast is temporary; its history uses a stable push ID. The checked-in firebase-security/database.rules.json does not define liveBroadcast or noticeResponseV1. The live project's rules have not been read or changed; actual deployment may differ.

## Release gate
The live Hub broadcast shows Reaction and Comment buttons directly below its message. They open the matching archived notice by stable broadcast ID and focus its reaction choices or comment composer. The Hub and Events tabs expose a past-notice card list with per-notice actions rather than a selector. It initializes lazily only when opened and authenticated, and reports a clear permission/activation error with a retry button if the required Rules are missing. The browser cannot bypass server permissions. A checked optional box on global/Hub live broadcasts also publishes the saved broadcast to the comment archive; other targets cannot use it. A failed archive publication never retries or undoes an already successful broadcast. Production Rules must still be applied separately by the project owner.

## Workflow
1. Click a live notice’s reaction or comment button, or open "지난 공지" after signing in with the existing hub login.
2. An operator may publish a hub/global broadcast directly with the comment checkbox, or load and publish one of the last 30 existing broadcast history records. Its existing push ID, text, type and time are copied without editing the original. The proposal independently checks the copy against history. Other project-targeted broadcasts are excluded.
3. Signed-in nonanonymous users open the actions below the relevant notice card, post comments or one-level replies, choose one reaction, and report other users' comments. Operators can close/reopen discussion, post or edit pinned official answers and redact reported or inappropriate comments. Answer state is derived from the official answer record. Deleted root posts and their replies are not shown; redacted text is replaced. Report records are operator-only.
4. New official replies to one's root comments display an unread badge when that notice is opened. Read markers are local to the browser/account; no push, email, cross-device or all-notice alert yet.

## Security and limits
- Rules proposal restricts the new subtree only; does not change existing Rules or the original broadcast data. Existing identity/claim convention is reused. A comment has only UID/text/parent/server timestamp; no display names or emails are stored in discussion records. Signed-in readers can see comment author UIDs in RTDB data; comments are not private.
- One post per account per notice per 30-second server-time bucket (not a rolling 30-second cooldown); immutable post keys and redaction preserve the bucket. Near a bucket boundary a valid client may need to retry. Client length/link checks and server field/length/parent validation are separate; link filtering is client-side only. Reports are one per other user's comment per account. Multiple accounts/notices and all content moderation need additional controls. Posts and responses are read only for the selected notice; per-thread pagination is not yet implemented.
- Rules proposal is a **fragment for review, not a deployable replacement**. Never deploy this JSON as the complete database rules. To enable the feature, review the actual production rules, verify the existing history read permission/index for operators, confirm there are no inherited permissive grants, merge only the noticeResponseV1 child, run an isolated RTDB emulator authorization matrix, and obtain explicit deployment approval. The existing firebase.json and database.rules.json are untouched.
- Verify denied unauthenticated/anonymous reads and writes, non-admin archive/official/redaction attempts, cross-UID reactions and reports, forged metadata, wrong slot, duplicate slot, oversized texts, invalid parent, deleted parent, non-hub broadcast, and closed comments. Verify legitimate operator and participant actions, notifications, report privacy and redaction. These emulator tests are required before merging/deployment.

## Local checks
`node --check assets/notice-response.mjs`
`node --test tests/notice-response.test.mjs`

The isolated Realtime Database emulator matrix also verifies the combined user-provided Rules + broadcast + noticeResponseV1 fragments, and the real Hub browser test exercises login, permission denial, comment submission, and publication with mocked Firebase requests. No production data or Rules were touched.
