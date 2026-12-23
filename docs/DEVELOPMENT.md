# Development guide

Use the root of the IBM Watson repository's **Treydmark-Trivia** worktree, branch `feat/browser-first`. Do not run release operations in the original preview directories. Keep live assistance off: `export CLUELAB_ASSISTANCE_ENABLED=false`.

## Browser (primary)

With Node 24, from the root:

```sh
cd browser
npm run build
npm test
```

No install is required for these steps. Open `dist/Treydmark Trivia.html` or serve **only** the static directory, for example:

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist/site
```

Visit http://127.0.0.1:8080/ and stop with Ctrl+C. The local file, localhost and a future Labs URL need not share storage. The static build needs files on first load; no offline website cache is promised. Use the portable file for all twelve offline topics.

Install development dependencies only for automation, still in browser/:

```sh
npm ci --ignore-scripts
npx playwright install chromium webkit
npm run test:browser
npm run test:live
```

Linux runners may need `npx playwright install --with-deps chromium webkit`. The browser suite runs the built standalone file first, then starts and closes a loopback-only nested static fixture. It uses synthetic Wikipedia responses and disposable contexts. Screenshots go to ignored `previews/`. The **last command only** opts into live English Wikipedia lookups for Apollo 11, Saturn and Jazz, not CI. A live failure is not evidence of a regression without checking service availability and source changes. Do not save private user topics as fixtures.

Edit `src/`, not `dist/`. Add dependencies in explicit order to `scripts.mjs` only when needed. Keep built-in logic independent of DOM and networking. Test new reference data and scoring separately from generated prompts. Never include authoring, server or QA directories in a static copy.

## Browser candidate

[Stage 6](STAGE-6-READINESS.md) has exact commands, hashes, observed failures and rollback. In browser/, run `node release.mjs check` after building; this compares dist against two clean outputs. Use `node release.mjs verify` to check an existing local RC. Create once per version only, never copy a whole checkout. The test server binds only ephemeral loopback and maps three files under the proposed versioned URL. `node tests/play.mjs --readiness` includes a temporary Chromium-only zoom extension. Set AXE_PATH for an optional trusted local axe 4.11.4 file. TRIVIA_FIREFOX=1 selects Firefox for readiness or --topic; FIREFOX_PATH can select an installed compatible build for those runs. No live Wikipedia on routine CI.

## Private Labs preview

Use the [canonical handoff](REPOSITORY_CONSOLIDATION.md); Stage 7 launchers are historical and not required for gameplay.

The committed offline library builds without network or private data. Do not refresh it in place. A new corpus requires a new indexVersion and old routes for replay. See the [8G protocol](../browser/quality/index/PROTOCOL-v3.md) and the [separate offline comparison](REPOSITORY_CONSOLIDATION.md#game-evolution).

When adding a playable pack or changing retrieval, update the pool scores in `browser/src/match-guide.js` and the selectable IDs in `browser/tests/catalog.test.mjs`. Test the whole pack, not a sampled draw. Never compute recommendations by peeking at the next questions.

## Opponent evaluation

The [Field Guide checks](STAGE-5-FIELD-GUIDE.md) run as part of `test:browser`. For a focused standalone run after building, use `node browser/tests/field-guide-browser.mjs` from the repository root. Its scripted shuffle and synthetic saves live only in disposable test contexts. Inspect `browser/previews/file/guide-*` or `browser/previews/site/guide-*` for game captures. The original artwork study in `browser/design/field-guide/` is not the app or a build input.

For the current catalog, run `node --test browser/tests/catalog.test.mjs` from the root. The regular browser suite includes the new pack/mode matrix, history, narrow widths, daily replay and receipt checks. [Stage 4](STAGE-4-GAMEPLAY.md) describes expansion rules and observed outcomes.

See [Stage 3](STAGE-3-INDEX.md). Ordinary `npm --prefix browser test` includes offline policy, commitment, save and recorded-report checks. Rebuild before running the browser suite. Evaluation data is never bundled. From the repository root, with network access only for the first command on a new checkout:

```sh
node browser/quality/index/prepare.mjs --fetch
npm --prefix browser run quality:index
```

The download uses the pinned public revision and exclusive file creation under ignored private/index-v1. Skip --fetch when the files exist. Do not overwrite a frozen panel. The separate `npm --prefix browser run quality:custom` is a local research replay requiring historical snapshots; not a clean-checkout test or a player dependency. Never include private/ in a static deployment.

## Question quality

Run `npm --prefix browser run quality:detection` from the root for [Stage 2I](STAGE-2I-DETECTION.md). It checks both frozen panels offline, binding detector rows to the original Hard slots and swaps to the final prompts. Compare counts, eligible replacements and actual swaps for true positives, false alarms and misses in each order. Expected decisions: initial HOLD, confirmation PASS. Use new pages for future unseen comparisons.

Run `npm --prefix browser run quality:replacements` from the root for [Stage 2H](STAGE-2H-REPLACEMENTS.md). Both panels report displaced and added prompts separately per matched Hard order. Read the printed decisions: consistent frozen files are not a passing editorial result.

Run `npm --prefix browser run quality:subjects` for both [Stage 2G comparisons](STAGE-2G-SUBJECTS.md). The command verifies the frozen results offline, not the working generator. For changes, rerun the unit and gameplay tests above and reserve new articles before editorial evaluation.

Run `npm --prefix browser run quality:clauses` for the two [Stage 2F comparisons](STAGE-2F-CLAUSES.md). Exit status checks report consistency. Read the printed study decisions separately: a valid report can show HOLD for missing context, ambiguity, lost games or repetition. These panels are no longer unseen.

Run `npm --prefix browser run quality:referents` for the three [Stage 2E reports](STAGE-2E-REFERENTS.md). The offline check validates study identities, editorial coverage and unchanged Easy/Medium prompt selection. Compare Hard and Hard-first separately; inspect individual losses, not just net games.

Run `npm --prefix browser run quality:anchors` for the three [Stage 2D comparisons](STAGE-2D-CLARITY.md). The offline command checks stored script and manifest identities, case ordering and editorial coverage. Read `Medium-first` and `Hard-first` separately from sequential totals. The `history` panel also reports cross-level evidence similarity. A passing report check verifies the evidence, not editorial success.

Run `npm --prefix browser run quality:context` for all three [Stage 2C comparisons](STAGE-2C-CONTEXT.md). It checks stored manifests, reports and prompt-level judgments offline. Test the live code separately with `npm --prefix browser test`, then rebuild before browser checks. Never replace a closed panel with newer extracts.

Run `npm --prefix browser run quality:clarity` to validate both recorded Stage 2B comparisons offline, including matched games and the separate hint regression. [Scope, interpretation and remeasurement](STAGE-2B-CLARITY.md). Do not use the inspected sets as fresh holdouts.

From the root run `npm --prefix browser run quality` for the offline [Stage 2 comparison](STAGE-2-QUALITY.md). This summarizes stored measurements, not new Wikipedia downloads. Use `npm --prefix browser test` to run the current generator on synthetic cases. Source text and generated prompt ledgers stay under ignored `private/stage2/`.

## Java (independent reference)

From the **repository root**, use JDK 21 and Maven 3.9.x. The first run downloads large Stanford model jars. Add `-o` only with a warm Maven cache.

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
mvn -B -ntp clean verify
node --test tools/*.test.mjs
mvn -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate data/game.json'
mvn -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='index data/game.json'
mvn -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate data/game.json --indexes'
mvn -q exec:java -Dexec.mainClass=main.GameServer
```

Open http://127.0.0.1:8765/ and stop with Ctrl+C. This is the Java demo catalog, **not** the primary browser game. Node is only for separate JS checks. Do not reuse, migrate or rebuild old coursework indexes for these commands. See [Java reference](../JAVA-REFERENCE.md), [modernization](MODERNIZATION.md) and [isolated historical CLI](../legacy-baseline/README.md).

The synthetic test-only catalogs under `data/test-fixtures/solar` exercise the private-pack directory convention, reviewed flag, credits, CLI path guards and alias change. The eight small documents, five prompts, review marker and example.invalid links are artificial. The port test retains the public-safe loopback configuration only. Never register these catalogs as game content or evidence. For local parity, point only the targeted tests at a read-only copy with the original draft candidate, credits, C4 and alias folders:

```sh
mvn -B -ntp test -Dtrivia.releaseRoot=/absolute/path/to/private-copy \
  -Dtest=PlayerReleaseTest,PlayerOperationsTest,PlayerLimitsHttpTest,PlayerLimitsTest,PlayerReleaseCatalogTest,SolarAliasTest
```

An explicit root does not fall back when data is absent. CLI preparation always uses the in-checkout test fixture because its path guard forbids outside inputs. Keep raw release work, histories and reviewer records outside Git. The old release runbooks require the retained checkout and matching jars. No Java host, system service or backup setup is needed for browser play.
