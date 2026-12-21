# Stage 1 verification | 2026-12-21

Local assistant software QA, not user research, public launch or legal clearance. Branch `feat/browser-first` on master `9470f51b76684aa646f530525607ac5e4c682f41`. Tested on macOS with Node 24.14.1, Playwright 1.60.0, Temurin 21.0.13, Maven 3.9.16. Production assistance disabled. No keys or paid services.

## Baseline and transition

| Check | Before | After |
| --- | --- | --- |
| Browser Preview | Supplied checksums, 6 unit tests, 3 built-in runs passed | Preserved as original offline-only reference |
| Player-Led Preview | Supplied checksums, 11 unit tests, 3 built-in and 2 mocked custom runs passed | 14 unit/build tests; 3 built-in and 2 mocked custom runs **per output**, all passed |
| Live Wikipedia, Chromium desktop | Three article lookups, first reveal and revision links | Three full five-question quizzes, first citation and completed reload |
| Java release lineage | Isolated nonignored release copy: 474 Java tests and packaging, 31 Node tests | 474 Java tests and packaging, 31 Node tests with portable fixtures. Repeated successfully on a clean file-set copy. |
| Java release parity | Original inputs used in baseline | Focused 119 tests passed with historical root override; CLI preparation stays on checkout-local synthetic input. Not 119 extra unique tests. |

Source preview HTML SHA-256: Browser `0833d7f7a1ba33bd4716a9ab692085c7d5d9784c2df39d97a4e32f52ebfcf930`; Player-Led `f2afda12fd6864491ff14f4c06dd9b14c263b01ee9d269897801eba080820477`. Browser runs used temporary copies, not the original screenshots or profiles. A direct Node VM comparison against Player-Led found equal built-in data, 10 commitments, 31 grading outcomes and three generated fixture packs including evidence and hints. Unmodified content.js SHA-256: `81187c665c1f428b6973ad9bf9cd4d54f8e52c20a37dd58764c11647a1a51480`.

## Reproduction and coverage

Use [development commands](DEVELOPMENT.md). Ran the preview Node suites and their browser scripts, followed by the consolidated build, unit tests, locked development install, browser suite and opt-in live suite. Used cached Maven artifacts with `mvn -o -B -ntp clean verify`, the five tools/*.test.mjs files and a separate focused Java run. Repeated the build from a temporary tree selected via `git ls-files -co --exclude-standard`, without ignored files, installed browser packages, release data or old targets. This was a file-set check, not a remote clone. Validated the normal Java demo catalog, built and checked all five source indexes there and validated both Jovian exports. Launched main.GameServer from that temporary tree, fetched the expected Treydmark Trivia page title at 127.0.0.1:8765, stopped it and checked the listener was gone. The static harness closed its own ephemeral listener. The existing vector optimization and sentence splitter warnings did not fail checks.

- Portable Chromium explicitly offline at 1280 and 320 px, WebKit 390 px without external requests. Static loopback subdirectory at the same widths. Warm-up and Standard: keyboard, focus, overflow, blank validation, hints, alias and wrong inputs, escaped text, retrieved and support panels with NASA links, 400:500 scripted scores, reload, missed filter, download, history and replay. Link targets checked, not NASA uptime.
- Mocked custom play: Chromium 1280 and WebKit 390 on each build. Automatic and manual article selection, change source, Hard hint, restore, escaped input, revision, contributor and license links, 400/500 solo download, missed filter, history, replay without lookup, disambiguation, stub, empty results and outage fallback. Unit cases include timeout, cancellation, rate limit, denied/full storage and level selection.
- Live portable Chromium: Apollo 11 / Easy, Saturn / Medium, Jazz / Hard. Scripted wrong answers, no accuracy claim. The results vary with shuffling and article edits. A very long Jazz answer and specific Saturn date illustrate why Stage 2 needs editorial evaluation. No claim about all topics or similarity across levels.
- New read-only CI job uses pinned actions, locked test tooling, synthetic Wikipedia and no provider secrets or artifact uploads. Java workflow retained. No GitHub run initiated. No physical device, speech, native zoom, public host, broad security audit, full corpus, historical benchmark or human review run.

## Failures and corrections

The first consolidation Java run had one CLI path error in 474 tests: the test fixture was outside allowed release input roots under src/test. Moved it to data/test-fixtures and pinned the CLI test there, without relaxing production guards or assertions. The first offline npm install lacked accessible cache metadata. A permitted package install generated the lockfile; a fresh offline npm ci then succeeded. Initial restricted GitHub lookup failed DNS; the read-only remote check subsequently verified master. No retries changed grading, ranking or generation.

## Artifact boundary

Both source builds produced identical files (SHA-256):

| File under browser/dist | SHA-256 |
| --- | --- |
| Treydmark Trivia.html | `2c5ac2136cccc5c69e9355249c8d80c98edf77a940ffaa980f40714461a224b4` |
| site/index.html | `d26c3ef97e3cc32e3da177fb30cb6370c355ab70489b899fc8772d43f50bf648` |
| site/game.js | `bcb3feb0f167d33525604f2b4fb66869056985f045e44cf2a61eac6253298d06` |
| site/style.css | `7373ac03f56e04060fe2e2fbe69b95897524746ba0e4d382aef557a2728ef43c` |

Original checksums and nonignored release content compared without rewriting originals. Java runtime and inventory still match [their pins](TREYDMARK-TRIVIA-LOCAL-RELEASE.md); the old C4 rough cut and manifest match the [earlier handoff](C5-ROUGH-CUT.md). No changed tracked coursework, historical measurement, catalog, challenge or legacy CLI files. Checked ignore rules and candidate filenames and scanned new files for common key markers. No original stores, private bundles, restricted questions, recordings, raw review records or archives in either build. This is not exhaustive secret detection. No website, other game, master or remote edits.
