# Treydmark Trivia consolidation

[Canonical source](https://github.com/tr3ylbry/treydmark-trivia) (formerly tr3ylbry/IBMWatson, same GitHub ID 319536072). Independent coursework continuation, not endorsed by IBM. No deployment or release authorization.

## Lineage and ownership

- master 9470f51b76684aa646f530525607ac5e4c682f41 is an ancestor of the shared feat/browser-first checkpoint d53c26ba3ffcb69ae5804c2590d5c6fdb5b3e02b. New main starts there. Review feat/trivia-consolidation into main, then switch the default from master only after approval, merge and green checks. Leave master and both historical feature refs intact.
- The private Labs Trivia source at e815c35dc07a28fc03df7b4c262a8cf8efd303f0 plus its working changes through RC.9 took precedence. Selective file transfer avoids importing unrelated private history. First two commits after the fork supplied return navigation, styling and release version changes. Three subsequent commits concerned paired previews, responsive media checks and portfolio integrity, not gameplay. Keep those, the recovery kit, review media and inputs private. Preserve RC.1 through RC.9. RC.9 manifest: 53dc28a9d09765cf6033e29150c899fd5bbb26cdb2ba40aa9eb4c68928c1cde5.
- Labs main c8890bbc4c280459955da5dfc9c1f003b838d2d0 plus local RC.9 pins still requires the private launcher. Do not archive until its verification moves to Labs and the paired rollback works. New features belong only here. No copied portfolio app or protected assets. Stage 7 launcher files are historical, not build inputs.
- Original reports, Java sources, data, experiments and tests stay in place. Only Java change is the source intake contact URL. Java uses Lucene/CoreNLP; browser scores and benchmark figures are not interchangeable with those results.

## Game evolution

8A added Inside the Index. 8B-D added eight topics to the original four. 8E-F expanded replay variety, UTC rotation and mode guidance. 8G added 239 revision-linked introductions to 177 notes and versioned Full retrieval. See [protocol](../browser/quality/index/PROTOCOL-v3.md) and [prior aggregate results](../browser/quality/index/comparison-v3.json), not a fresh evaluation. Preserve old pools and search versions for saves. No grading changes. Only field-guide.js and wiki.js differ from RC.9 under browser/src.

## Verification

Node 24 from root:

```sh
npm --prefix browser ci --ignore-scripts --no-audit --no-fund
npm --prefix browser run build
node browser/release.mjs check
npm --prefix browser test
browser/node_modules/.bin/playwright install chromium webkit
npm --prefix browser run test:browser
node browser/tests/play.mjs --readiness
node browser/release.mjs create
node browser/release.mjs verify
```

Create once; verify rebuilds without replacing an archive. Integration candidate 1.0.0-rc.10, manifest SHA-256 c7468fca34ae7d2165ba730b9fbd34ef56355ec03084666a96427660c295b0ec:

- Treydmark Trivia.html: 347216 bytes, `4777e498eaa3360a1c5bb3f2fda5ca3183c7df1121c5b61a34eaf4be8256ff5a`
- site/game.js: 307672 bytes, `bed859a775d3c22fff2d5621eb129773b236494df0e12583998b9bc5d89566ee`
- site/index.html: 5506 bytes, `419e6e1f7f6b747fe540497026441a06b230ad19a0d7ef68a81c470d4501a578`
- site/style.css: 34081 bytes, `37f0697a778db0f531766702898cf9621a5ca7b024d16c9b0472d9b5c6be036c`

108 browser unit tests. Chromium and WebKit portable and nested site: 59 curated matches per engine per surface, plus keyboard, reload, replay, downloads, Field Guide, solo Wikipedia fixtures and outages. Readiness including Chromium 200/400% zoom; no optional axe, real phone, spoken reader, live Wikipedia or human approval. Java 21: CLUELAB_ASSISTANCE_ENABLED=false mvn -B -ntp clean verify; 31 historical Node tooling tests. Paired RC.9 preview passed; Labs type checking initially picked up an ignored incomplete review fixture. Isolated app build and four boundary tests passed without that fixture. Not paired RC.10 evidence.

## Integration contract

Labs owns cards, case study, launch links and private verification. Consume only verified site files pinned by revision and manifest. The /labs/trivia/ prefix opts into the fixed HTTPS www.treydmarktech.com/labs#trivia-title destination (loopback stays local); standalone and independent root installs have no return. No redirect parameters. Keep direct access one-way; no studio discovery links. Roll back by restoring the whole prior approved pin, never mixing files.

Inventory and path/credential-pattern checks found no new protected media, credentials or private datasets. No game backend or model. Keep Wikipedia revision, authors, changes and CC BY-SA 4.0 notices with adapted text; see Privacy & credits. Preserve separate application ownership and licensing review. Before publication verify paired pins, devices, rights and exact presentation, then obtain explicit approval.
