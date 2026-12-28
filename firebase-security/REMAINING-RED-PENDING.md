# Remaining red projects: production Rules candidate (2026-12-28)

Status: **approved and published** on 2026-12-28 at 14:38 KST. Reloaded Console Rules exactly match the verified full candidate SHA-256. Existing rules and user data were preserved. The only operational Rules changes are the three additive roots below.

The additive fragment `remaining-red-v2.rules-fragment.json` contains only these three new roots:
- `privateChatV2`: 128-bit capability invitation, authenticated UID membership, immutable author-validated messages and author deletion. Public chat, moderation, membership revocation and reliable server-side rate limits are not restored. The V2 page is the default entry after verified live private-room tests; legacy public UI is preserved at legacy.html with a separate warning.
- `fateRoomsV2`: six-seat casual UID rooms, immutable round choices and scores derived locally; no global rankings or statistical writes. Public determinism is not trusted competitive randomness.
- `battleClassicV2`: authenticated Classic Battle slots (1v1 and up to 4v4), immutable answers, derived scores and server-time phase/answer-window rules. Shared question answers are visible to participants; casual play only, no verified ranking.

Prior live baseline: SHA-256 `e228af61552872cf57d6abcad35bf4d91c196a537c6f5936c1920cc035c90598`. Exact baseline + the three additive roots, preserving every existing rule, produces SHA-256 `6a0f17b4f559c992b25c7e57de97eb4a22e2668ae5cb0e698f705b5815efec1d` (456777 bytes, UTF-8 JSON, 2-space indent and final newline).

**Separate scope:** `database.rules.json` already stages SYNC/PREDICT changes and must not be published as a substitute for the three-root candidate. Obtain the latest operational rules before any approval-gated publication; refuse a changed baseline until the new additive merge has been reviewed and re-tested. The separate Spy trusted-host casual mode was subsequently approved and published; the original authoritative backend remains unavailable without Cloud Functions/App Check, and no billing upgrade occurred.

## Integration verification
Actual isolated Firebase RTDB REST emulator against the exact three-root integrated candidate: Chat 23/23, Fate 43/43, Classic Battle 45/45 (111/111 total). Re-run with the respective project tests using an exact full candidate, a demo project and the configured emulator ports; no production writes. Project main commits:
- Chat `e76ea70af4d7aea0f50618f843cf26298194b6b7`, separate /privacy-v2.html.
- Fate `279b68a70c4f462004861515e89818f13b37f5e8`.
- Classic Battle `48b5cd93060bfe9a0af17f9172595794d44e822f`.
- Spy offline-only improvement `5b57d443495787001731117bf5413e40a12c86d0` was superseded by verified casual room recovery below.

Live Rules exact copy: `live-database.rules.json` (this record is distinct from the earlier pending SYNC/PREDICT candidate). Production smoke-test outcomes are recorded separately after cleanup. Actual physical two-device gameplay is not fully verified; limitations remain visible.

## Production verification (14:43 KST)
Private Chat 13/13, Fate six rounds 32/32, Classic Battle 18/18 after calibrating server timestamp offset and REST transport latency. Initial Chat conditional create was refused because pre-members cannot read the meta; the actual nonconditional create-only write passed. Initial Battle countdown timing was refused; server-time calibrated retry passed. Four unique test-only rooms removed, six temporary anonymous identities deleted. No actual user records altered. Chat default private entry commit 3b30f980f26716dd8e518f6f56a3db17f7a3bfd3. Public Chat and trusted competitive ranking remain unavailable; Spy was subsequently restored as a friendly room.

## Spy production recovery (16:04 KST)
Owner approved the additive `spyCasualV3` root only. Console before SHA `6a0f17b4f559c992b25c7e57de97eb4a22e2668ae5cb0e698f705b5815efec1d`; verified after SHA `511c5a86d5849bb3e978fbeaddfc025c5f3ea7dea6da935829d33144d519df3c`. Emulator 20/20, production REST 20/20, and actual three-browser-tab creation/join/automatic roles/question/answer/voting/guess/result/reload/new round/close passed after isolating the named Firebase app and warming root subscription (`976006e3af720061b27df13466a34ab02733d00a`). Active default Spy `1a676769add5ace37214cf59813937e9e5c31584`. Existing mechanics/remote and local modes retained; no competitive proof, host remains trusted and must stay online. Both isolated QA rooms removed, four REST and three isolated browser accounts deleted; ambiguous shared-auth identities from the initial browser test were not deleted. No other live rules changed, and no paid upgrade.

## Remaining operational smoke tests (2026-12-28 17:12 KST)
- PVP: production RTDB 28/28 assertions, browser host with independent network peer verified room creation, ready/start, bidirectional movement and damage, a legacy weapon loadout and exit; rematch at API layer. Actual earned boss-unlock acquisition and two physical devices not tested. The existing casual/host-authoritative limitations are unchanged.
- Scribble: production RTDB 30/30 assertions, all six alternating rounds and final/rematch; real browser guest + independent host verified three typed answers, three canvas images, two albums showing all six decoded drawings and reload/exit. Stale standalone warning removed in `edc65378886a3697616f4a1b50ef3ce128ebc03b`.
- Music: production RTDB 10/10 assertions (song creation and reload, immutable ownership, score registration and readback plus denials). Actual browser completed an original one-note test chart and registered score. Stale standalone warning removed in `4ee053c09d8d990da5d826d076a4a64361f8e439`; Pages exact and 3/3 successful. No copyrighted music used.
All six isolated QA database paths were deleted and console showed null. Proven newly created anonymous REST identities were self-deleted; shared browser identities were not deleted. No existing records were modified. No PVP/Scribble/Music rule changes were required. Hub maintenance notices cleared; separate gameplay limitations remain.
