# Stage 6: Treydmark Trivia release readiness

2026-12-21 · Browser **1.0.0-rc.1** · **Conditionally ready for Stage 7 private integration. Not cleared for public release.** Software can be tested privately now. No website changes, deployment, model requests, Java changes or publication. The separate server edition is not a prerequisite.

## Candidate and rollback

Inspected dirty feat/browser-first worktree based on 9470f51b76684aa646f530525607ac5e4c682f41. That commit alone does **not** reproduce the candidate. Preserve the local source changes; the artifact hashes, not the Git tip, identify this build. Local directory: `private/releases/1.0.0-rc.1/`, Git ignored. The packaging command refuses to replace it. SHA-256 of manifest.json: `a08aeee37d4492b0cd5e64a211d523083a2d84487b56210a18ebf746abc180bd`.

| Artifact | Bytes | Gzip estimate | SHA-256 |
|---|---:|---:|---|
| Treydmark Trivia.html | 192443 | 60417 | `464bf0f047019057da6c5ade045400b8f025b00dc6d1bfb0af395053a3964226` |
| site/game.js | 157860 | 51466 | `5afa4fb34aeac0cf9f1b10c9d1f3ceeff1ddacd73ac369c1b213572272e1a139` |
| site/index.html | 4247 | 1864 | `dbaa397ccbcf9dae869aa0f96f63e29e10a596372c208a0f2cb9dc1299e22409` |
| site/style.css | 30379 | 7301 | `c69053063e71b6788173b4677622628dbda489617b8c3606ebecf1d09bfa1775` |

The single HTML file is for portable play. Only the three **site/** files are for web integration. The allowlist rejects additional entries or symlinks within the generated tree. No server, account, paid service, AI subscription, runtime package, remote font, analytics, secrets, QA assets, source maps, saves, raw Wikipedia dataset, Java, model, coursework or workshop files found. The manifest stays outside the web root. Actual content comes from [explicit scripts](../browser/scripts.mjs), layout and CSS only. Candidate is private, not a signed release.

Rollback by reverting the private link and removing its route from the preview, or switching back to the last verified whole version directory, never swapping only JS. No earlier public build to restore. Keep RC files and original saves. Do not open new saves with an older writer: it may drop unknown v2 packs when saving. Stop play first; use a separate profile/origin for rollback QA. For another RC bump release, test URL and client identifier together, rebuild, retest, generate a fresh manifest and compare served bytes.

## Reproduction and results

Node 24.14.1, Playwright 1.60.0. From the repository root:

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
cd browser
# Clean workstation only: npm ci --ignore-scripts; npx playwright install chromium webkit firefox
npm run build
npm test
node release.mjs check
npm run test:browser
node tests/play.mjs --readiness
# Optional: AXE_PATH=/path/to/axe.min.js node tests/play.mjs --readiness
TRIVIA_FIREFOX=1 node tests/play.mjs --readiness
TRIVIA_FIREFOX=1 node tests/play.mjs --topic
# Explicit public Wikipedia network tests, not CI
node tests/play.mjs --live
node quality/release-sample.mjs
node quality/release-sample.mjs --confirm
# node release.mjs create   # once only; already done locally
node release.mjs verify
```

- Starting checkout rerun: 75/75 unit tests and both complete Chromium/WebKit suites passed. Portable SHA-256 `d9cd25dba4d9e0deb69d2db41253e7e78726814320280605a7a55160651a921c`. Existing local dev installation reused. No Java rebuild or remote CI run.
- Final: **79/79**; all legal combinations tested at state level (51 current and 18 historical combinations, including Daily). Setup, all three modes, 3/5/10 where offered, one-time scoring, replay, recency, streaks, pause, history and legacy restoration. New tests cover v2, deletion/denial, attribution binding and broken custom blanks. Check/create/verify compared two clean temporary builds with dist and the packaged files. Duplicate create deliberately failed EEXIST without changing the manifest. Added check to existing browser CI, no uploads or live dependency.
- Both formats: full Chromium 148.0.7778.96 and WebKit 26.4 suites passed. Per format: three Solar flows; 11 curated matches/69 clues per engine; scripted 400:300 Field Guide path; mocked chooser, all levels, missing, thin, disambiguation, exhausted, delayed/cancelled, outage, explicit retry and offline fallback. Checked correct and incorrect answers, pre-answer UI, hints, separate references, downloaded results and completed reloads. Firefox 162.0.1 ran the narrower readiness and mocked solo suites in both formats, **not** the full matrix.
- Chromium live Apollo 11/Easy, Saturn/Medium, Jazz/Hard: all six file/site games finished with revision links and successful completed reloads. [Editorial ledger](STAGE-6-CONTENT.md): 40 curated rows, 49 reference destinations, six development plus six separate confirmation articles, 60 resulting slots and a rejected disambiguation result. Wording and grading limitations remain. On the current 40 prompts Quick returned **19 correct / 20 passes / 1 wrong** (Flute for Harp), Focused 35/5/0, Full 40/0/0. Not held-out accuracy. No artificial errors, retrieval tuning or human calibration.
- Loading: individual navigation durations for 320px file/site readiness runs in ms were Chromium 17/36, WebKit 36/25 and Firefox 136/157. Single local samples with automation, not production percentiles or performance budgets. Three relative files, no API traffic on built-in play, no service worker. Portable works offline. Loaded static pages can continue local play; offline refresh or a cold visit is not guaranteed.

### Failures retained

- Playwright Firefox build 1522 stalled at launch with platform/graphics diagnostics. Stopped its process. Used the installed 1589 binary via FIREFOX_PATH pointing at its Nightly executable; this is compatibility evidence for that binary only.
- Native 400% returned 3.9999999999999996. Compare with 1e-10 tolerance plus independent pixel ratio and reflow checks. At 200% root text and 320px the title actually intercepted Exit. Moved it into header grid flow and verified the click through play and replay.
- The site CSP correctly blocked a test injecting an inline stylesheet. Test now changes the root font property via CSSOM and asserts computed 24px. Policy unchanged. New retry test initially waited for automatic start after opting into article selection. It now verifies that preference, explicitly picks the article, then tests a second failure. All affected runs passed afterward.
- Editorial issues and the non-exact Mercury search are recorded in the ledger, not omitted. The revised question and two custom filters preserve older saved questions. Earlier dated reports remain earlier evidence.

## Accessibility and human checks

[WCAG 2.2](https://www.w3.org/TR/WCAG22/) AA-oriented checks, **not a conformance claim**. Tested 320, 390, 1280 and 1440px widths, 844×390 rotation simulation, touch emulation, 120-character response, reduced motion, keyboard and validation, focus on new headings, help Escape/return, review and clear/cancel dialogs. Reviewed narrow setup and results captures. Native Chromium [tab zoom](https://developer.chrome.com/docs/extensions/reference/api/tabs) on loopback, temporary extension/profile only: 200% 720 CSS px and 400% 360 CSS px at DPR 2/4 respectively. Ran the three-clue readiness path at both, restored 100%. Separate double-size root text check on the file. Not iOS Dynamic Type.

- 1.3.1, 2.1, 2.4, 4.1.2–3: semantic headings, fieldsets and labels, native details/dialogs, logical order, focus outlines, error alert, busy status, prompt descriptions and score text. Synthetic input remained text. Axe 4.11.4 (external QA copy only) returned zero **violations** on 12 Chromium states per format using WCAG A/AA tags through 2.2 AA. Does not resolve manual/incomplete items, every background, spoken timing or reading order.
- 1.4.1/3/4/10/11, 2.5.8: selected options now underlined and borders brighter; score includes symbols and text. Sample contrast ratios: dim text on dialog 8.37:1, mint on selected 8.40:1, option boundary 4.44:1 against fill, gold focus on dialog 10.56:1. Common buttons, hints and choices have 44–50px targets; inline link/spacing exceptions and artwork overlays still need device review. Motion effects limited to no-preference. Not an exhaustive contrast, spacing or assistive technology audit.

**Real checks to record privately** (none newly performed). Record build, device, OS/browser, input, exact words or obstruction and step; no personal guesses needed.

1. On physical iPhone Safari use the protected private test URL once available, not a Files thumbnail. Try Wildlife/3/Quick in portrait, then larger system text and landscape. Open hint, submit empty, type a long answer with keyboard open, rotate, submit and open both sources. Confirm no hidden button, sideways scroll or unexpected zoom. Reload, finish, filter missed, replay, try custom failure and return. Restore settings.
2. On Mac open the portable file in Safari. Start VoiceOver (Command-F5 or accessibility settings), navigate with VO+arrows and VO+Space. Check topic/length/mode selection, Help close, prompt, hint state, invalid-answer error, next score and evidence, totals, missed switch, privacy and cancellation. Report actual announcements and focus after reload, lookup and replay, especially repeats or silence.
3. Human content and difficulty evidence remains separate. Use the ledger's blind playtest instructions. Earlier Java owner checks are not approval of these browser packs.

## Data and reliability

No sign-in or tracking in this candidate. Guesses never enter game network calls. A user-initiated lookup sends normalized search terms then a public article ID to English Wikipedia, plus browser/network identifiers including IP and possibly Origin. Requests omit credentials and referrer, reject redirects, ask for no-store, timeout at 8.5 seconds per request, allow cancellation and surface 429 without automatic retries. [Privacy policy](https://foundation.wikimedia.org/wiki/Policy:Privacy_policy). Top-level external visits have separate site policies. Review host logs, site cookies, analytics and retention before integration.

Plain text extracts only (90,000 characters after parsing; not a response byte cap), escaped display, checked page IDs, restricted source/history/revision link forms, noreferrer/noopener. Saved custom evidence must agree with the declared revision/page and pack ID/level; these are consistency checks, not authorship or trust. No competitive authority. Local storage is shared by origin, not path. Only allow trusted site scripts on this origin. No sensitive entries. Progress is one match, ten finishes, associated custom passages and guesses, no timed expiry. Denied, invalid JSON or quota failure permits in-tab play with warning. Last writer wins; close other tabs before clearing. Privacy & credits → Clear Trivia data → Clear now removes only the preview key and current in-memory progress, not other origins or downloaded JSON. Failure is reported. No import, sync or server backup. Downloads contain guesses; export maps known round fields only.

## Rights and credits

- [Wikimedia terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en): retain title, article/revision and contributor-history links, applicable notices, indication of excerpting/blanking and license link. Share adapted text under the same terms without added restrictions. Custom scored sources and JSON carry these credits. Revision IDs are those reported, not proof of atomic extract rendering. No photos, logos, Wikipedia dumps or bundled third-party quiz text. Check third-party exceptions and any externally sourced quotations in publication examples; a live feed is not blanket cleared.
- [API usage](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_API_Usage_Guidelines) and [client identification](https://foundation.wikimedia.org/wiki/Policy:Wikimedia_Foundation_User-Agent_Policy): browser client identifies version and project URL. Confirm a publicly reachable maintained contact before launch; respect throttling, no bulk pulls. Use descriptive links consistent with [Wikimedia trademark policy](https://foundation.wikimedia.org/wiki/Policy:Trademark_policy).
- [Fact vs expression](https://www.copyright.gov/help/faq/faq-protect.html): curated notes presented as original prose using public facts, linked to NASA, UNESCO, San Diego Zoo Wildlife Alliance and Philharmonia Orchestra. No automatic license to copy descriptions, media, logos or endorsements. Review source-specific wording and [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) before recording. Field Guide uses local path drawings, icons, Treydmark mark and system fonts, not font files. Confirm permission for the mark, drawings, notes and any borrowed paths; an “original” comment alone is not a rights chain.
- No npm runtime modules. [Playwright](https://github.com/microsoft/playwright/blob/v1.60.0/LICENSE) and core 1.60.0 (Apache-2.0), optional fsevents 2.3.2 (MIT), browsers, Node and axe are development tools, not shipped. Browser JS **is** distributed. Confirm browser source provenance including any carried-over coursework/starter code. [Prior decisions](RELEASE-DECISIONS.md): retain conditional [GPLv3-or-later](https://spdx.org/licenses/GPL-3.0-or-later.html) for controlled code only. Once ownership is established, supply scoped copyright/license notices, text and corresponding editable sources/build instructions if chosen. No new grant here. No Java, Lucene or CoreNLP terms assumed to cover this static output. Separate backend review if ever distributed.
- Treydmark Trivia remains the selected independent name, not endorsement or [comprehensive clearance](https://www.uspto.gov/trademarks/search/comprehensive-clearance-search-similar-trademarks). Keep [name review](legal/TREYDMARK-TRIVIA-CHECK.md) and accepted CC BY-SA approach for specified presentation media, captions, transcript and diagram. That is not application clearance or exact-cut authorization.

## Labs contract and Stage 7 order

1. **P0 before connecting the private preview:** identify the intended website worktree and gating. Local main c49b941 (Next 16.2.6) trails cached origin/main f078289 (Next 16.4.6, App Router, Geist, www.treydmarktech.com metadata); neither inspected tree contains the Labs route. Separate dirty preview dc4d566 has development-only Labs gating and older cluelab case-study content. Preserve historical footage. Use protected loopback routing for **all** files; a [Next public directory](https://nextjs.org/docs/app/api-reference/file-conventions/public-folder) bypasses a page-only guard. No website checkout edited.
2. **P0 private proof:** link a Labs card and accessible case study at proposed /labs/treydmark-trivia to a top-level /labs/trivia/v1.0.0-rc.1/index.html. No iframe, hydration, injected scripts or shared styles. Preserve Labs navigation on the surrounding page; label the standalone transition and test Back/return, deep links, storage isolation, JSON download, MIME, offline state and Wikipedia preflight. Protect against unauthenticated access and indexing. Compare hashes in the private preview. Prefer existing static infrastructure with no game backend. Only after authorization map the three assets to public/labs/trivia/v1.0.0-rc.1/.
3. **P0 before launch:** close applicable code, artwork, content, name and live-source decisions above. Check devices, spoken reader, independent play and unresolved access barriers. Verify host logs/privacy, actual HTTPS headers, caching, plan, allowed use, alerts and rollback. No host account or budget confirmed. At 10,000 uncached visits, 192,486 bytes per load ≈1.92 GB raw or 0.61 GB estimated gzip plus headers, site shell and separate Wikipedia traffic. Confirm current [provider limits](https://vercel.com/docs/limits) if using Vercel. Revalidate HTML; cache CSS/JS long only on immutable version paths. No infrastructure or DNS action taken.
4. **P1 production material:** document coursework → restored Lucene → server → local Index and solo generation, not transferable benchmarks. Capture fresh game screenshots, real misses and a new walkthrough on the settled approved build. Include captions, descriptive transcript, revision-specific credits and review exact cut. Keep older media labeled.
5. **P0 publication authorization:** rerun private smoke, present exact file list, target, rights, residual issues and rollback. Require separate explicit approval before any public change. Continue P1 editorial improvement on new pages and test across browsers, without tuning to this panel.

Tested local static response policy, not configured hosting ([CSP reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy)):

```text
Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src https://en.wikipedia.org; base-uri 'none'; frame-ancestors 'none'; form-action 'none'
Referrer-Policy: no-referrer
Cache-Control: public, max-age=0, must-revalidate
```

Use private/no-store for restricted previews. This static policy is not appropriate for the portable file’s inline scripts.
