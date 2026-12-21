# Stage 5: Field Guide

2026-12-21 | Browser edition, verified locally. Not published.

## Play

Run `node browser/build.mjs` from the repository root. Open `browser/dist/Treydmark Trivia.html`, or serve only `browser/dist/site/` using the [development guide](DEVELOPMENT.md). The standalone build needs no server for built-in matches. Wikipedia lookups and opening optional reference links require connectivity.

1. Choose an illustrated topic or Daily Five. Solar offers Warm-up and Standard. Pick a supported length and Quick, Focused or Full; read the opponent's actual search budget and tie warning before starting. Choose Custom Topic for English Wikipedia solo.
2. Use Show hint, then lock in an answer. Progress marks scored clues. The score strip names the Index mode or shows the solo maximum. Open the separate retrieved and support panels, or the attributed Wikipedia passage. A pass does not invent retrieved evidence.
3. Exit match returns home. Resume reopens the current clue or scored reveal. Opening an old result does not replace it. Starting another match or replay requires confirmation if one is unfinished. Reload restores the saved game directly, not the navigation screen. No unsubmitted guess, open hint or disclosure is persisted. Help can be dismissed without losing typing.
4. Filter the review to misses, expand any question, download JSON or replay. History and the home streak reflect real completions only, within the ten-game limit. Unavailable storage displays an in-tab warning.

## Boundaries

[Field Guide templates](../browser/src/field-guide.js) and [original artwork](../browser/src/art.js) are part of both local builds. The approved [visual study](../browser/design/field-guide/index.html) remains separate. No sample scores, fake streak, scripts from the study, remote fonts, analytics or extra dependencies. Solar, Wildlife, World Landmarks, Orchestra, Mixed Topics and Daily Five retain the [Stage 4](STAGE-4-GAMEPLAY.md) catalog, outcomes and limitations. Wikipedia remains solo. No changes to retrieval, evaluation, grading, question generation, clues, storage keys, receipt format or Java.

## Verification

Node 24.14.1, assistance disabled. All commands below ran locally from the repository root.

| Command | Result |
| --- | --- |
| `npm --prefix browser test` | 75/75 before and after. Existing pack, mode, save, generator, scoring and deterministic build checks. |
| `npm --prefix browser run build` | Portable file and relative-path static site built. Checked the three-file inventory and portable file for sample-only markers and local paths. |
| `npm --prefix browser run test:browser` | Passed Chromium and WebKit on standalone and nested static. Automated desktop and mobile-width runs, not physical devices. |
| `npm --prefix browser run test:live` | Chromium standalone: Apollo 11 / Easy, Saturn / Medium, Jazz / Hard. Five rounds, revision links and final reload on each. Live questions vary. |
| `npm --prefix browser run quality:index` | Frozen Solar and 54-question comparison reproduced. No new evaluation or tuning. |

- The existing curated matrix ran 11 games / 69 clues per browser and build (44 games / 276 scored clues), including all three modes on each non-Solar topic, mixed and daily, exports and replay. Solar checked keyboard order, hints, scoring, recovery and evidence. Mocked article tests exercised ambiguity, sparse material, cancellation, failures, history and attribution.
- [Field Guide scenarios](../browser/tests/field-guide-browser.mjs) in isolated contexts: Chromium 1440 and touch-enabled WebKit 390. Reproduced the Wildlife mockup with scripted shuffle and guesses, not scripted scores: 200:100 before Forest stripes, 200:200 after Zebra vs Okapi, 400:300 final. Verified missed-only review, source link, help focus, draft retention through Help, history while paused, confirmed/cancelled replacement, denied storage and a synthetic legacy five-clue save without mode/length (Full, 500:500 finish). Checked horizontal fit at 320, simulated 150% root text and 844×390 landscape. Existing suites also cover 1280, 390 and 320.
- Initial runs caught a hint test targeting its text instead of the interactive summary, a Daily Five check targeting the group rather than disabled choice, uppercase custom instructions, a broken article-list loading selector and WebKit focus restoration after help. Corrected these and reran the full suite. No Java, remote CI, spoken-reader or human tests performed here.

Portable HTML: 186,722 bytes, SHA-256 `d9cd25dba4d9e0deb69d2db41253e7e78726814320280605a7a55160651a921c`. Static game.js: `419b5d27a589483c0aa501246132371964f562fdc1d22f429a55046f93a0f2df`. The loopback fixture closes after the tests.

## Before release

On an actual phone, try portrait/landscape, system text enlargement and the on-screen keyboard on both short and long clues. With VoiceOver or NVDA confirm navigation, group selection, hint state, validation, help/replace dialog return, article loading, reveals, source links and missed-only review. Repeat at native 200% and 400% browser zoom. Automation above does not substitute for these checks.

Independent content/play review, rights, attribution, privacy, compatibility and production integration remain open. Scores remain local and inspectable. No launch, hosting, publication, or new licensing decision. Sound deferred. See [roadmap](BROWSER-ROADMAP.md).
