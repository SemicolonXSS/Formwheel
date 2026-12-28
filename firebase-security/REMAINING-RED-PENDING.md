# Remaining red projects: production Rules candidate (2026-12-28)

Status: **tested candidate, not published to production**. No existing data or live Rules were changed.

The additive fragment `remaining-red-v2.rules-fragment.json` contains only these three new roots:
- `privateChatV2`: 128-bit capability invitation, authenticated UID membership, immutable author-validated messages and author deletion. Public chat, moderation, membership revocation and reliable server-side rate limits are not restored. The V2 page is staged separately; the legacy Chat index is unchanged.
- `fateRoomsV2`: six-seat casual UID rooms, immutable round choices and scores derived locally; no global rankings or statistical writes. Public determinism is not trusted competitive randomness.
- `battleClassicV2`: authenticated Classic Battle slots (1v1 and up to 4v4), immutable answers, derived scores and server-time phase/answer-window rules. Shared question answers are visible to participants; casual play only, no verified ranking.

Prior live baseline: SHA-256 `e228af61552872cf57d6abcad35bf4d91c196a537c6f5936c1920cc035c90598`. Exact baseline + the three additive roots, preserving every existing rule, produces SHA-256 `6a0f17b4f559c992b25c7e57de97eb4a22e2668ae5cb0e698f705b5815efec1d` (456777 bytes, UTF-8 JSON, 2-space indent and final newline).

**Separate scope:** `database.rules.json` already stages SYNC/PREDICT changes and must not be published as a substitute for the three-root candidate. Obtain the latest operational rules before any approval-gated publication; refuse a changed baseline until the new additive merge has been reviewed and re-tested. Spy remains blocked by missing trusted backend/App Check; no billing upgrade.

## Integration verification
Actual isolated Firebase RTDB REST emulator against the exact three-root integrated candidate: Chat 23/23, Fate 43/43, Classic Battle 45/45 (111/111 total). Re-run with the respective project tests using an exact full candidate, a demo project and the configured emulator ports; no production writes. Project main commits:
- Chat `e76ea70af4d7aea0f50618f843cf26298194b6b7`, separate /privacy-v2.html.
- Fate `279b68a70c4f462004861515e89818f13b37f5e8`.
- Classic Battle `48b5cd93060bfe9a0af17f9172595794d44e822f`.
- Spy offline-only improvement `5b57d443495787001731117bf5413e40a12c86d0`; online warning stays.

Actual two-device production gameplay and production permission checks are not yet verified. The red warning remains until operational authorization, deployment and practical verification.
