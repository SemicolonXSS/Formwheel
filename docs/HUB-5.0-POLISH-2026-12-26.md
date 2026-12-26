# FORM QUALITY 100 — HUB 5.0 POLISH (2026-12-26 KST)

Base main: `2de95dcea0893d3f7a8a20622e09b6c5cb436734`; index blob `b8e60fb5fcc86122a5d6aa68e5beb84f16ef74b1`.
Input: HUB_5.0_FWES_single.html (reported index blob `3acd1b59abc71d0a5bddbf6d7feb52def606be39`, older than this base). Scope: HUB only.

## Findings and corrections
- P2, source-confirmed: `#fw-live-presence small{display:none!important}` hides the live connection and cumulative-visitor status text, including failure/last-update information. Current stylesheet also overwrites the older narrow-screen counter layout. Remove legacy presentation, retain count IDs/ARIA and runtime bindings, display status text with a single responsive grid and a readable type size, and reserve space.
- P2, source-confirmed: horizontal bar clearance was a hard-coded 86px although the fixed bar can wrap, and vertical mode inherited stale clearance. Measure actual header and bar geometry, handle resize, layout and settings events; set scroll and body clearance from the measured height, preserve safe-area padding; keep the page-top button outside the bar. Geometry at real viewport sizes is not yet verified.
- P3: consolidate overlapping historical mobile counter and navigation geometry declarations in the current HUB-only stylesheet, keep unrelated rules (landscape header and card safeguards, theme/nav states, event routing, existing keyboard skip link). Raise mobile tab text to at least 12px and use scalable label sizes, restore language select focus, improve inside-rail focus outline, respect reduced-motion preference when hovering cards. No change to Firebase logic, data, individual projects, account authorization, REWIND routing or database Rules.
- Cache bust only the changed HUB CSS and JS. Existing visual hierarchy is kept; recommendation/event reprioritization awaits real rendering and user testing.

## Verification
- `node --test tests/hub-polish.test.cjs tests/hub-guest-loading.test.cjs tests/hub-home.test.cjs tests/rewind-plus-a21.test.cjs`: 12/12 passed (Node/VM and static assertions). Guest storage empty/denied: 71 cards and 4 picks; mock public-count valid/denied/invalid/existing responses; history and Rewind/A21 contracts; new status visibility, dynamic clearance and layout/resize regression. Expected simulated FormRank fallback warning is not a test failure.
- JS syntax checks on changed browser and unit scripts passed.
- Extended existing isolated `tests/hub-sticky-theme.browser.cjs` with 768/844 landscape/1440 viewport checks and counter/status/clearance assertions, retaining route/REWIND, theme, horizontal and vertical rail assertions.
- Browser run attempted, blocked before page load: installed Chromium wrapper could not locate /usr/lib/chromium/chromium (exit 127). Browser checks are **NOT PASSED**; no visual claim based on them. Full repository CI, Pages deployment, actual rendering, text zoom, contrast, keyboard navigation, screen reader, device Safari/Android, network timing, latency/LCP/INP/CLS and operating Firebase authentication/permission/transaction tests remain unverified at commit creation.

## FWES v1.0 — conservative provisional reassessment
Original report: 7.26 / 10, 55.6% weighted evidence, not a fully verified score. 5 provisional criteria per area, each 2 points. Do not treat unverified criteria as zero or as full points.
Only the test-quality criterion is newly rated, at 50% (1/2) because four targeted test files ran successfully but full CI/browser/device verification did not. Existing scores/criteria are carried forward for comparison, not independently revalidated on the new revision; CSS maintainability and accessibility are not raised until the browser checks pass.

| Area | Weight | Old reference | New comparison | Evaluated criteria |
|---|---:|---:|---:|---:|
| UI | 10% | 6.67 | 6.67 | 3/5 |
| UX | 18% | 7.50 | 7.50 | 4/5 |
| Functionality | 12% | 10.00 | 10.00 | 1/5 |
| Integration | 10% | 7.50 | 7.50 | 3/5 |
| Code quality | 7% | 5.83 | 5.63 | 4/5 |
| Performance | 8% | 7.50 | 7.50 | 1/5 |
| Security/privacy | 5% | 10.00 | 10.00 | 1/5 |
| Accessibility | 10% | 5.83 | 5.83 | 3/5 |
| Originality | 10% | 6.88 | 6.88 | 4/5 |
| Operations | 10% | 8.33 | 8.33 | 3/5 |

Weighted evidence 0.556 + 0.07/5 = 0.570; weighted points 4.035 + 0.07*(1/10) = 4.042. Comparison 4.042 / 0.570 = **7.09/10**, weighted evidence **57.0%**. This is a carry-forward comparison using the report's provisional methodology, not a fresh full FWES audit or proof of regression.

Release approval: **HOLD**. This change does not prove all release conditions or absence of P0/P1. Re-evaluate after isolated browser CI and physical-device/contrast/permission validation.
