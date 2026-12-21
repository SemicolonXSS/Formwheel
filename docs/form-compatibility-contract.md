# FORM COMPATIBILITY CONTRACT (#098)
Run `node --test tests/compatibility-contract.test.mjs` on Node 22+.
The dedicated GitHub Actions workflow also runs existing FormRank and Parking regression suites and Playback tests. No credentials, live Firebase reads, writes or rules changes are needed.

| Producer → consumer | Contract |
| --- | --- |
| Visitor sync → Rewind | Execute the actual analytics producer on synthetic records. Schema 1, KST date, small-cohort suppression, calendar totals and unknown schema fallback. |
| Hub history bridge → Rewind | Execute the actual visit event handler in an isolated VM. Preserve `visits[id].count/last`, aliases, guest fallback and no duplicate merge. |
| Project tracker core → rank aggregation → daily picks | Use production route IDs and visit writer, privacy threshold, public rank schema 2, four unique picks and same-day idempotence. |
| Daily pick producer → Hub rank UI | Existing form-rank suite executes actual Hub declarations and checks scoring, catalog, rank and pick history. |

Add a producer/consumer fixture when another integration is introduced. Update both ends and the fixture if a schema must change. Named tests identify which link failed. The tests do not certify production permissions, network delivery, accessibility or every project. EDU→Code and shared settings are future coverage.

# FORM PLAYBACK (#099)
Parking records position, angle, speed, gear, collision and success at ~10 Hz. Automatic collision retry and stage progression remain intact; the latest completed attempt is viewable below the game. Optical Chaos records actual displayed ray segments and mirror angles (never reveals hidden beam segments). The replay timeline is independent of game state and cannot grant scores or rewards. Maze records actual board changes and visited positions. All recording is page-memory only, bounded to recent frames, with seek/play/pause/delete; no video, account, Firebase or storage. Older completed attempts are replaced by the next completed attempt. Long recordings retain the recent portion; there is no historical backfill.
