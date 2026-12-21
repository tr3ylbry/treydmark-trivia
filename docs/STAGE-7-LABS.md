# Stage 7: private Treydmark Labs integration

2026-12-21 · **Local integration and case-study draft verified. No deployment or publication.**

## Open the preview on this Mac

**Stage 7A:** use [the paired local branches and private prerequisites](STAGE-7A-PRESERVATION.md). The detached checkout below describes the earlier Stage 7 baseline. Set `TRIVIA_LABS_PORT=3279` for an isolated second check if 3277 is in use.

From the Treydmark-Trivia repository root, with Node 24 and the existing local dependencies:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false node browser/labs/preview.mjs
```

Open [Labs](http://127.0.0.1:3277/labs) and choose **Play Trivia** or [Trivia case study](http://127.0.0.1:3277/labs/treydmark-trivia). The [direct game](http://127.0.0.1:3277/labs/trivia/v1.0.0-rc.1/index.html) opens in the current tab, not an iframe. Back returns to the referring page. The game's Home/Exit stays within the player. Ctrl+C stops the local review and removes the disposable website copy. Links require the launcher; do not bind to a LAN or expose it through a tunnel.

## What changed

- Integrated in the existing combined Labs preview worktree, `House Project/treydmark-labs-home-review`, detached base dc4d566 with existing uncommitted changes. Not the public website, separate server draft worktree or game repository's Git tip. No changes to studio navigation, sitemap, Astronauts or household functionality. This isolated launcher does not start the other games or household service.
- The portfolio card and `src/app/labs/treydmark-trivia/page.tsx` tell the story of the 2020 retrieval assignment, restored Java engine, server-owned rounds and lightweight, inspectable browser play. A genuine Quick miss illustrates Flute vs Harp. On this fixed set only, Quick scored 19/40 with 20 passes, Focused 35 with five passes and Full 40. The solo mode, source checks, offline and privacy limits are explicit. Historical Java links are labeled. The older `/labs/cluelab` draft and its scripted still remain separate, including fallback when only old media is available.
- [Stage 6](STAGE-6-READINESS.md) RC 1.0.0-rc.1 unchanged; manifest SHA-256 `a08aeee37d4492b0cd5e64a211d523083a2d84487b56210a18ebf746abc180bd`. The [launcher](../browser/labs/preview.mjs) validates the private manifest, site files and six media assets. It serves an in-memory allowlist from a loopback companion. Only the reviewed HTML, CSS and JS are mapped through Labs. Each request checks the development-only companion capability and the file hash before returning bytes. Private/no-store, noindex, nosniff, no-referrer and the Stage 6 CSP apply to those responses. No JS injection, public directory copy or backend account required. This is local isolation, **not** visitor authentication.
- No private material in the game source. Machine-local `private/stage7/paths.json` holds absolute paths: labs (combined review checkout with installed node_modules), battlefield and historical (the two December 17 media directories). Private field-guide.png and field-guide-mobile.png are pinned copies of earlier scripted 1440 and 390 Wildlife captures, not new playtests. Their SHA-256 pins are in the launcher. Do not substitute unverified files or rebuild over them. A clean clone alone cannot run this private review. The launcher uses a temporary site copy, installed Geist font fixtures and no Next development badge. It never edits the running site's build output. Restart it after edits.
- Keep both worktrees together for review. To roll back locally stop this launcher and use the historical preview capability without triviaManifest. No DNS or public route to roll back. Keep old saves; do not open new packs in an older writer. Use a test profile for gameplay.

## Verification performed

```sh
npm --prefix browser test
node browser/release.mjs verify
env CLUELAB_ASSISTANCE_ENABLED=false node browser/labs/preview.mjs --check
env CLUELAB_ASSISTANCE_ENABLED=false node browser/labs/preview.mjs --check --live
```

- 79/79 unit tests; RC compared with clean builds. Local Next 16.4.6 webpack production build, Labs ESLint and TypeScript passed. Production returned 404 for Labs, both studies and the three assets even with a valid companion. Studio root and sitemap did not link to Labs. Development returned 404 for unlisted game files or mismatched manifest, retained the older card and refused a wrong JS body with 503. All three successful response bodies matched the candidate and MIME types. No live credential or AI use.
- [Integrated browser tests](../browser/labs/verify.mjs): Chromium 1440 keyboard activation and WebKit 390 touch emulation followed the card, case study, hash link, game, Back, history draft and Labs return. Checked image dimensions, narrow overflow, hint, evidence, reload, one correct/two missed, missed filter, JSON results and replay at zero. Additional Chromium 1280 and WebKit 320 curated suite: 11 games / 69 clues per engine, including Daily, mixed, three modes and genuine mistakes. Mocked solo suite at 1280/390 included offline, retry, ambiguous, short and exhausted topics. Final opt-in Chromium live run completed Apollo 11, Saturn and Jazz, five clues each with first revision link and completed reload. No Wikipedia traffic required by default.
- First check reached the production 404s but flagged Next's intentional exit 143 as failure. The runner now recognizes its own requested shutdown. Default suite then passed. Initial mobile screenshot had a small desktop image and dev badge; final live-inclusive suite passed with narrow picture source and isolated badge setting. Tested standalone launcher and Ctrl+C, port 3277 no longer listening. No remote CI or general studio regression suite. No physical phone, spoken reader, native zoom recheck or new human playtest. Stage 6 zoom evidence applies only to the unchanged game.
- Local captures: `private/stage7/checks/{1440,390}-{labs,case,start,source,results}.png`. Disposable QA, not approved presentation material. Rechecks replace these QA captures, not the pinned study media or historical cut.

## Before any launch

1. Review the study and private screens; run the [device and VoiceOver checklist](STAGE-6-READINESS.md#accessibility-and-human-checks) and human content/play checks. Physical phone needs a separately approved private access method, not this loopback URL.
2. Confirm ownership, notices, attribution exceptions, naming, approved website branch, privacy/logs and production serving policy. Preserve the conditional code-license preference and accepted media terms. Keep the experimental preview closed.
3. Record the settled game with actual opponent outcomes and separate credits, captions and transcript. Review exact screenshots and media privately. No new recording made or old footage relabeled here.
4. Verify any proposed production package and rollback separately. Require explicit approval of exact assets, destination and release before publishing.
