# Candidate Rules: SYNC V2 and expanded FormRank activity
These source-controlled changes are **not a claim that production Rules were published**.
- FormRank activity: 15 exact existing catalog identifiers added to the owner-only daily activity write allowlist. Existing scoring model, data, privacy thresholds and IDs are unchanged.
- SYNC V2: additive `syncRoomsV2` root; existing `syncRooms` remains legacy and unchanged. The new client is staged separately at https://github.com/SemicolonXSS/Formwheel_Sync/commit/476757e4adaa7e518ce5f3ceb36676676417e0ab. Publish the compatible Rules to the intended Firebase project before activating the staged standalone client's main entry. Do not overwrite live Rules with a stale copy; merge only these verified deltas against the latest authoritative live version.
- The two changes were tested together in an isolated demo Firebase Database Emulator, including the legacy SYNC rematch test. No live user data was written during validation.
- V2 answers are UID-private until a server-validated timed reveal. Old room data is preserved, not retroactively converted. Ranking counts only new actual visits, not guessed historical activity.

2026-12-28 14:38 KST: the separate three-root production publication changed the live baseline. The earlier SYNC/PREDICT proposed rules must be rebased onto the exact new operational rules in `live-database.rules.json` and revalidated before their own approval; do not publish the earlier full candidate.

2026-12-28 15:56 KST: separate authorized Spy root added; the exact operating baseline is now SHA-256 `511c5a86d5849bb3e978fbeaddfc025c5f3ea7dea6da935829d33144d519df3c`. Earlier pending candidates remain unapproved and must preserve the new root.
