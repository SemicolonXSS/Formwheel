# FORM AWARDS 2026 — Guest voting

The candidate snapshot in `assets/awards-2026-model.mjs` is unchanged (84 unique project IDs).
Ballots remain plain project ID strings at `formwheelV2/awards/2026/ballots/{uid}`.
No migration/deletion/reset is necessary. The supplied Rules proposal is NOT a production deployment.

## Activation
1. Firebase Console → Authentication → Sign-in method: verify Google and Anonymous are enabled; do not enable anonymous account auto-cleanup during the vote/archive retention period if guest access must persist.
2. Export the *current* full RTDB Rules. Merge only `firebase-security/awards-2026.rules.proposal.json` under `rules.formwheelV2.awards`. Do not replace unrelated existing branches. If that branch already exists, review its exact contents and preserve any other award years. Publish only after review. The user received a full integration based on their Dec 26 Rules export.
3. Window: 2026-12-26 00:00 KST through, but not including, 2027-01-01 00:00 KST. Server `now` gates changes; client clock cannot authorize a late ballot.
4. Before close, authenticated users only read their own ballot. Even administrators cannot read the complete ballot collection or results. After close a non-anonymous authorized operator reads ballots and publishes the single immutable public results object. Admin must use actual tally; RTDB Rules validate its complete schema, not recompute counts. Ordinary users never see other UID ballots. No other user can write or delete a ballot.

## Account behavior
- Explicit guest choice persists Firebase authentication in browser local persistence; existing Google members should choose Google login first.
- Linking a new Google identity keeps the same anonymous UID/ballot; the app calls linkWithPopup, never signInWithPopup for an anonymous session.
- An already-linked credential is refused; no sign-out/credential fallback, no client-side merge or ballot deletion. Existing accounts and guest ballots stay intact. A trusted server-side identity transfer would need a separately designed atomic verified merge; it is not deployed.
- The UI prevents vote and auth actions overlapping. It prevents in-page logout of a member who has already voted during the campaign. This is a guard, not cross-account enforcement. Across browsers, cleared storage, anonymous UID regeneration, or sign-ins outside this page, UID-based Rules cannot establish that two accounts belong to the same human. No claim of one vote per human; the same UID has exactly one ballot.
- Anonymous identity depends on browser storage. If cleared, it cannot be recovered unless the account was linked. A server-side stronger anti-abuse design would require a trusted identity mechanism, not an IP/device fingerprint.

## Tests
`firebase-security/tests/awards-guest.test.mjs` uses Firebase Auth and RTDB emulators, actual mock Google ID credentials, ownership/aggregate/clock and conflict assertions.
Set `AWARDS_FULL_RULES` to the full integrated export for the same tests on that exact file. By default the test adds the proposal only to the repository's reference Rules for CI. During the live campaign the original time window is tested; after the event, test-only shifted timestamps make pre/open/closed checks repeatable. No production data or authentication is used.

`tests/awards-guest.browser.cjs` tests actual HTML/module with isolated Firebase stubs at 320,390,1280px: candidate search/filter, guest and Google paths, reload, vote change, account linking/conflict and closed-state UI. Real Google popup, production Rules activation, actual iOS/Android hardware and live votes are outside the isolated tests.
