# FWES v1.0 · 2026-12-27 static source coverage expansion

**This is a provisional evaluation of 14% of the FWES standard only.** It is not a full quality, security, accessibility, performance or operational certification. A 10/10 here means the source passed the indicators defined below, not that the project is flawless. The other 86% is unverified. The existing 2026-12-23 provisional scores are retained unchanged; they are historical reviews, not reassessed scores.

## Scope and evidence

The active Hub catalog had 73 records, of which 26 already had a score. This review adds all 47 missing active records, bringing the current catalog to 73/73. Grid was evaluated only after the SIGNAL RUN feature overhaul at f63206058ad97ca32c5687b0d2629a24098e0400. Its generated maze module and UI module are included. Separately, the Grid implementation tests verified 30 solutions and desktop/mobile clear/fail/reset/reload and legacy record preservation; this source score remains on the same 14% basis as the other cards. Merged/retired entries are not separately scored. No application implementation or Firebase operating rules were changed. Scores affect the existing bounded FormRank quality adjustment; the independent 4 PICK algorithm remains unchanged.

[Machine-readable per-project evidence](FWES-SOURCE-AUDIT-2026-12-27.json): exact GitHub repository and revision, entry route, audited source file paths and SHA-256, six criterion points, individual check points and examples of matching source. The audit is of source, not copied marketing descriptions. Four redirection-only entries were reviewed at their actual feature destination: TIME CAPSULE → about.html#time-capsule; PLAY PASSPORT → profile.html#play-passport; DAILY CHALLENGE → random-lab.html#daily-challenge; Game Festival → party.html#game-festival. Embedded srcdoc contents and the scoped destination section were read rather than assigning scores to redirect wrappers. Wheel Battle's actual source-rendered HTML templates were included. Dynamic templates were not executed for the project scores.

## FWES v1.0 weights

| Domain | Full FWES weight | Source subset |
| --- | ---: | ---: |
| UI | 10 | 4 (hierarchy 2, feedback/status 2) |
| UX | 18 | 3.6 (onboarding) |
| Functionality | 12 | 2.4 (feature structure) |
| Integration | 10 | 2 (navigation/integration) |
| Code quality | 7 | 0 |
| Performance | 8 | 0 |
| Security/privacy | 5 | 0 |
| Accessibility | 10 | 2 (source structure) |
| Originality | 10 | 0 |
| Operational stability | 10 | 0 |
| **Total** | **100** | **14** |

Each source criterion is scored on a 0–10 scale. Five positive source indicators × 2 points = 10; unavailable indicators get no points in this specific source-only criterion. For authored native control naming, 85–99% presence earns 1 instead of 2, 100% earns 2, below 85% earns 0. This is a source-name/label inventory (not an accessibility tree audit). Missing evidence for the remaining 86% is N/V, not scored as zero.

* **UI hierarchy:** title and heading; section/main structure; native primary control; layout styling; responsive intent in viewport and styles.
* **UI feedback/status:** status output node; status/result vocabulary; dynamic DOM update; explicit error/empty/retry text; ARIA live/status/alert structure.
* **UX onboarding:** descriptive copy; operating instruction; start/action control; secondary recovery action; input/setting guidance.
* **Functionality source structure:** project-specific feature source anchors and implementation function; interaction binding; state/data operation; output update; input/error guard. These only establish implementation evidence; they do not show successful real gameplay.
* **Integration/navigation:** Hub link; other project/page link; navigation structure; shared Formwheel integration asset; canonical route metadata. Presence only, not a guarantee an external link is currently reachable.
* **Accessibility:** language metadata; zoom-compatible viewport; native control; heading/landmark; source control naming coverage.

Normalized partial score: round-to-hundredths of (2×hierarchy + 2×status + 3.6×onboarding + 2.4×scope + 2×navigation + 2×accessibility) / 14. A score of 8.34/10 means 8.34 among these six source criteria, not an 83.4% verified overall quality rating. New checks are an explicit reproducible source-indicator rubric, and older provisional values are not retroactively recalculated.

## Limits

No production database reads or writes were made for this assessment, no actual multiplayer permission or account/transaction validation, no full project playthrough, no score fairness or security claim, no measured performance/CWV, no real-device or assistive-technology evaluation, and no independent released-quality certification. Retain Firebase status warnings according to their independent validation results.

## 2026-12-28 follow-up: PREDICT

PREDICT joins the active catalog as project 74. Its unchanged source at db7acfe14571befa1fe428ec9f4817bdc64d7147 was reviewed against the same six-indicator rubric: hierarchy 10, status 10, onboarding 10, scope 10, navigation 8, accessibility 8. The navigation landmark and full dynamic-control naming inventory were not credited. **9.43/10 provisional, 14% of the standard only.** The appended evidence record identifies the exact revision and files. No full FWES result or live account verification is implied.

## 2026-12-31 follow-up: FORM GROUP

FORM GROUP is still a common system, not an independent project bundle entry. The source review of `group.html` and `shared/group-beta.js` covers UI hierarchy 10 (title/headings, sections, create/join inputs, layout, viewport), status 10 (status nodes, explicit connection states, DOM updates, error guidance, live regions), onboarding 10 (code and invite explanation, create/join, reconnect/return, code constraints), functionality 10 (group creation/join and dispatch functions, click bindings, database operations, room state updates, input and error guards), navigation 6 (Hub link, ID CENTER link, shared group module; no explicit navigation landmark or canonical metadata), accessibility 8 (language, viewport, native controls, headings/main; full dynamic-control label inventory not credited). The same weighted 14% source rubric yields **9.14/10 provisional**. This is not a full FWES score. Real visits will accrue under the exact `group` route, with the existing five-visitor public privacy threshold; no historical counts are invented.
