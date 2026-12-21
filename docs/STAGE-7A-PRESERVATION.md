# Stage 7A: paired local checkpoints

Treydmark Trivia is browser-first. Java/Lucene remains an independent engineering reference. No permission to publish, push, or make Labs public is implied.

- Game: `Treydmark-Trivia`, branch `feat/browser-first`, based on `9470f51b76684aa646f530525607ac5e4c682f41`. Java preservation `31f1793cc8597cf9624ee39d662027d3b4b135be`; standalone browser through Stage 6 `7f212529b72dc5d2a989a5b0253e780df86c990c`. Use the commit containing this document for private Labs.
- Labs: `House Project/treydmark-labs-home-review`, branch `feat/trivia-labs-preview`, commit `a1d0a3c8cf67f55b2533788d49aef9a0195e4f4a` on `dc4d566108c959693ab1099bb3e78f9fb637898c`. The delta is the card, gated game, case study and documentation. The existing parent includes the earlier site, Astronauts and server draft. It is **not** a clean public-site base. No household work is needed. Clone this branch rather than copying shared uncommitted work.
- The RC remains **1.0.0-rc.1**. [Stage 6](STAGE-6-READINESS.md) records the assets; the SHA-256 of the exact manifest must be `a08aeee37d4492b0cd5e64a211d523083a2d84487b56210a18ebf746abc180bd`.

## Reproduce from the two local repositories

Use new destinations outside both repositories. From their parent:

```sh
git clone --no-hardlinks --single-branch -b feat/browser-first Treydmark-Trivia /path/to/new/game
git clone --no-hardlinks --single-branch -b feat/trivia-labs-preview "House Project/treydmark-labs-home-review" /path/to/new/labs
```

From the fresh game checkout with Node 24, using the sibling Labs clone:

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser ci --ignore-scripts --no-audit --no-fund
npm --prefix browser run build
npm --prefix browser test
node browser/release.mjs check
node browser/release.mjs create
node browser/release.mjs verify
npm --prefix browser run test:browser
npm --prefix ../labs ci --ignore-scripts --no-audit --no-fund
```

Run `create` **only once in a fresh checkout**. On the original use only `verify`. See [development](DEVELOPMENT.md) for Playwright engine installation, historical quality summaries and Java checks (JDK 21, Maven). Browser and Java builds need no private inputs. Frozen retrieval replay (`quality:index`, `quality:custom`) separately requires the approved research inputs, not shipped with source. Do not re-freeze or distribute them.

## Private pairing

Supply the two original approved-for-review PNGs in ignored `private/stage7/` and an untracked `paths.json` there with three absolute **directory** paths:

```json
{"labs":"/path/to/new/labs","battlefield":"/private/battlefield-media","historical":"/private/java-media"}
```

The [launcher](../browser/labs/preview.mjs) lists all six exact filenames and hashes, including the two historical media pairs required by the shared preview. The private assets are not Git dependencies of the standalone game. Do not commit the paths, screenshots, recordings, raw player/research data, build output or generated mockup PNGs. Use authorized copies only. No private assets go into the site's public directory.

```sh
env CLUELAB_ASSISTANCE_ENABLED=false TRIVIA_LABS_PORT=3279 node browser/labs/preview.mjs --check
env CLUELAB_ASSISTANCE_ENABLED=false node browser/labs/preview.mjs
```

The check runs scoped Labs lint, a production build with local font fixtures, TypeScript, production route denial, development gameplay and disabled/mismatched companion checks. Open [Labs](http://127.0.0.1:3277/labs) or [the study](http://127.0.0.1:3277/labs/treydmark-trivia) on this Mac. Use a free port, never a tunnel. Stop with Ctrl+C. Verification replaces only disposable QA captures in the testing copy. Use the [Stage 7 gates](STAGE-7-LABS.md#before-any-launch) before any further release work.

Local recovery: retain the independent pre-staging archives outside Git. Restore into an empty directory and compare to the original base, never over a shared worktree. To return to an earlier revision use a separate clone, not a reset. The private handoff and existing project records identify the exact tested pair and run results.
