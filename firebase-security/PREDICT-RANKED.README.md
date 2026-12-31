# PREDICT official season — server-verified virtual-chip leaderboard

The existing local PREDICT portfolio and loan mechanics are unchanged. The separate
opt-in official season begins with 100 virtual chips, awards +10 once per KST day
on a server-timestamped claim, uses the shared original rank-return and project
lifecycle rules, and permits up to 20 verified trades per KST day. No loans or
local balances can be imported into this season. No currency, real prizes, cash
out, Rapid or purchases are involved.

## Activation and privacy

- The only new RTDB branch is `formwheelV2/predictRankedV1`. Merge the checked
  fragment into the exact current production rules; never overwrite unrelated
  permissions with the repository's verification snapshot.
- A verified non-anonymous account can read its own account branch and create
  exactly one immutable request at the next sequence. No client can change a
  ledger, receipt, another account or the public ranking. A banned account
  cannot issue new commands except a public opt-out.
- An opt-in generated random alias (not a UID, email or hash of an email), optional
  user-chosen public nickname, and net virtual-chip value appear in the TOP 100.
  A registered user can change or reset the nickname using an immutable rename
  request. The stable alias remains visible and balances/positions are unchanged.
  The server validates 2–20 characters (or empty to reset), rejects obvious
  contact strings and reserved staff names; never use personal information.
  Leaving hides the alias after the server processes the request; prior official
  records remain so rejoining cannot reset the balance. Banned accounts are
  excluded by the worker. Incomplete/stale quotes never create a fake rank.
- The existing visitor synchronization workflow invokes the independent Admin
  worker after verified FormRank publication, with a separate two-minute
  timeout and failure-tolerant status. It uses the existing service account
  secret only on the runner. It processes at most 150 queued requests and 300
  total account updates per run, with bounded concurrency. It atomically
  removes each request and updates sequence, receipt and private ledger. One
  fresh trusted quote is used for the entire public board. No additional
  scheduled service or billing is required. GitHub Actions cron may be delayed;
  the UI displays snapshot and acknowledgment times. The displayed quote at
  server processing (not click time) is used for all trades.

Until the production Rules grant the exact branch and the worker publishes its
first snapshot, the official panel reports that it is unavailable; practice
mode remains functional. Do not claim live operation before checking both.

## Tests

- `node --test tests/predict-ranked.test.mjs tests/rank-market.test.mjs`
- `node tests/predict-leaderboard.browser.cjs` and `node tests/rank-market.browser.cjs`
- Firebase RTDB emulator: `firebase-security/tests/predict-ranked.test.mjs`
  (client Rules) and `firebase-security/tests/predict-ranked-admin.test.mjs`
  (actual Firebase Admin worker; explicitly refuses non-demo/remote endpoints).
- For the exact latest merged production-rule candidate, pass
  `FW_FULL_RULES_PATH` to both emulator tests. No tests should write to the live
  database. Real Google sign-in and production transactions require separate
  verification after the user authorizes and activates the Rules.

## Administrator-approved legacy wallet replacement

A verified operator may queue a one-time legacy replacement for an existing account after reviewing the exact private practice revision and official sequence. Only the Firebase Admin worker consumes the private approval; standard client Rules prohibit writing it. The server uses stored legacy positions and rewards to recompute cash and retains their original cost bases. The previous ledger, receipt and exact legacy source are archived privately under the migrated ledger marker. The prior official chip balance is replaced, never added. Stale revisions, pending commands, active auction bids, outstanding debt, bans and repeated migrations fail closed. The public leaderboard never includes the archives. A migrated account uses one visible wallet for stock and ownership auctions; legacy client storage is not authoritative afterward.
