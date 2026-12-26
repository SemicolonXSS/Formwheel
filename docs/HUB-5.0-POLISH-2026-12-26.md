# FORM QUALITY 100 — HUB 5.0 POLISH (2026-12-26 KST)

Base main: `2de95dcea0893d3f7a8a20622e09b6c5cb436734`; index blob `b8e60fb5fcc86122a5d6aa68e5beb84f16ef74b1`.
Input: HUB_5.0_FWES_single.html (reported index blob `3acd1b59abc71d0a5bddbf6d7feb52def606be39`, older than this base). Scope: HUB only.

## Findings and corrections
- P2, source-confirmed: `#fw-live-presence small{display:none!important}` hides the live connection and cumulative-visitor status text, including failure/last-update information. Current stylesheet also overwrites the older narrow-screen counter layout. Remove legacy presentation, retain count IDs/ARIA and runtime bindings, display status text with a single responsive grid and a readable type size, and reserve space.
- P2, source-confirmed: horizontal bar clearance was a hard-coded 86px although the fixed bar can wrap, and vertical mode inherited stale clearance. Measure actual header and bar geometry, handle resize, layout and settings events; set scroll and body clearance from the measured height, preserve safe-area padding; keep the page-top button outside the bar. Geometry at emulated viewport sizes was subsequently verified in the remote Chromium step; physical devices remain unverified.
- P3: consolidate overlapping historical mobile counter and navigation geometry declarations in the current HUB-only stylesheet, keep unrelated rules (landscape header and card safeguards, theme/nav states, event routing, existing keyboard skip link). Raise mobile tab text to at least 12px and use scalable label sizes, restore language select focus, improve inside-rail focus outline, respect reduced-motion preference when hovering cards. No change to Firebase logic, data, individual projects, account authorization, REWIND routing or database Rules.
- Cache bust only the changed HUB CSS and JS. Existing visual hierarchy is kept; recommendation/event reprioritization awaits real rendering and user testing.

## Verification
- `node --test tests/hub-polish.test.cjs tests/hub-guest-loading.test.cjs tests/hub-home.test.cjs tests/rewind-plus-a21.test.cjs`: 12/12 passed (Node/VM and static assertions). Guest storage empty/denied: 71 cards and 4 picks; mock public-count valid/denied/invalid/existing responses; history and Rewind/A21 contracts; new status visibility, dynamic clearance and layout/resize regression. Expected simulated FormRank fallback warning is not a test failure.
- JS syntax checks on changed browser and unit scripts passed.
- Extended existing isolated `tests/hub-sticky-theme.browser.cjs` with 768/844 landscape/1440 viewport checks and counter/status/clearance assertions, retaining route/REWIND, theme, horizontal and vertical rail assertions.
- Browser run attempted, blocked before page load: installed Chromium wrapper could not locate /usr/lib/chromium/chromium (exit 127). Local browser checks could not start; no visual claim is based on them. Subsequent remote results are below. Pages deployment, physical devices, screen reader, full contrast and zoom, performance metrics and operating Firebase authentication/permission/transaction tests remain unverified.

## FWES v1.0 — conservative provisional reassessment
Original report: 7.26 / 10, 55.6% weighted evidence, not a fully verified score. 5 provisional criteria per area, each 2 points. Do not treat unverified criteria as zero or as full points.
Two criteria are newly rated: test quality at 50% (1/2) because targeted tests and remote CI passed but full device coverage remains unverified; responsive UI at 75% (1.5/2) based on successful isolated Chromium across the tested viewports, not full real-device validation. Other existing scores/criteria are carried forward for comparison, not independently revalidated on the new revision; CSS maintainability and accessibility scores are unchanged.

| Area | Weight | Old reference | New comparison | Evaluated criteria |
|---|---:|---:|---:|---:|
| UI | 10% | 6.67 | 6.88 | 4/5 |
| UX | 18% | 7.50 | 7.50 | 4/5 |
| Functionality | 12% | 10.00 | 10.00 | 1/5 |
| Integration | 10% | 7.50 | 7.50 | 3/5 |
| Code quality | 7% | 5.83 | 5.63 | 4/5 |
| Performance | 8% | 7.50 | 7.50 | 1/5 |
| Security/privacy | 5% | 10.00 | 10.00 | 1/5 |
| Accessibility | 10% | 5.83 | 5.83 | 3/5 |
| Originality | 10% | 6.88 | 6.88 | 4/5 |
| Operations | 10% | 8.33 | 8.33 | 3/5 |

Weighted evidence 0.556 + 0.07/5 + 0.10/5 = 0.590. Weighted points (0–10 scale) 4.035 + 0.07 × 1 + 0.10 × 1.5 = 4.255. Comparison 4.255 / 0.590 = **7.21/10**, weighted evidence **59.0%**. Before browser evidence, the corrected interim comparison was 4.105 / 0.570 = 7.20/10; the earlier 7.09 was an arithmetic scaling error. This is a carry-forward comparison using the report's provisional methodology, not a fresh full FWES audit or proof of regression.

Release approval: **HOLD**. This change does not prove all release conditions or absence of P0/P1. Re-evaluate after physical-device/contrast/permission validation.

## Remote CI evidence (code-equivalent SHA `0990f44cd77ac265eba10b532dafbc0978412f9e`)
- [Quality checks](https://github.com/SemicolonXSS/Formwheel/actions/runs/51919468132), [Compatibility](https://github.com/SemicolonXSS/Formwheel/actions/runs/51919468138), [SEO](https://github.com/SemicolonXSS/Formwheel/actions/runs/51919468144), [Budget](https://github.com/SemicolonXSS/Formwheel/actions/runs/51919468150): all four passed. Quality jobs source/assets/security, isolated social Rules emulator, and desktop/touch regression all succeeded.
- [Browser job](https://github.com/SemicolonXSS/Formwheel/actions/runs/51919468132/job/160523113063): new HUB regression step passed, including 320/390/768/844 landscape/1280/1440/1640 widths, sticky header, fixed horizontal bar, vertical preference persistence, visitor notes and REWIND routing. Logs show page scrollWidth equal to clientWidth at tested scroll positions. This is headless Chromium, not physical iOS/Android or a screenshot-by-screenshot visual review.
- A subsequent documentation-only commit corrects the provisional math and records evidence; its CI is separate. Release approval remains HOLD.
