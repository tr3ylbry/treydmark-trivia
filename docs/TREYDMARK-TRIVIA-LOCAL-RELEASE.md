# Treydmark Trivia: Verified Local Candidate

2026-11-10. Treydmark Trivia is the owner-selected display name, formerly
ClueLab. This is a locally verified, presentation-only update, not legal clearance,
hosting, publication approval or a new content evaluation. Tagline:
**You vs. the Index.**

## Exact Candidate

| Item | Identity / SHA-256 |
| --- | --- |
| Bundle | `data/releases/solar-standard-treydmark-r1/game.json` |
| Catalog | `cluelab-solar-release-catalog@1.0.3` |
| Configuration / inventory format | `1.3.0`, unchanged format |
| Runtime jar | `1b0ba1c6d618cea3db91427b9e287f93c80f7227e334521546f742aa502d0346` |
| Inventory | `972c155dd8b4ff6646f16f0897c9b79bffb45af7b8e64af1cf25064fb30a7585` |
| Catalog file | `657421901da7aa5503a77f739b5b8bbb69af698a3cec485d0cd6a23a48c41dae` |
| Pack | `solar-system-showcase-clues@1.0.3`, `d45146e1e7b0b10cbcd87977593f84b2c749f679fe4c4ea5be2a22432d7cc336` |
| Collection | `solar-system-showcase-sources@1.0.2`, `c410000171a3fc0f45c0a7f0e4af3d38dc0f13379fc08aef1dd03b0f5af4955d` |
| Source-scope digest | `3d7c0cd6188355db3411e364d24bd0aa29d720359b775533b168bdba72d410c6` |
| Retained pre-change runtime | `97e9468c949a19a0f80193a6c0ba8201a1549dd9693624200a33d46898a070e9` |

The separate ignored packet `drafts/local/treydmark-trivia-rename-2026-11-10/`
retains `runtime.jar`, its checksum, `pre-change-runtime.jar`, the exact 24-jar
production classpath, launchers, private QA receipts/stores and logs. It is local
material, not a public asset directory or part of a clean clone.
JDK 21.0.13 / Maven 3.9.16 / Lucene 10.6.0 / CoreNLP 4.6.0 / index schema 3;
plain-text processing and Jelinek-Mercer remain unchanged.

Only Solar System Standard is offered: five provisional clues and eight saved
sources. Browser title, wordmark, accessible game name, footer, receipt filename
prefix, private-workshop display headings and CLI banners use Treydmark Trivia.
The original SVG favicon now depicts a T using the existing palette. Small
wordmark wrapping rules accommodate the longer name; no design-system rewrite.

Internal `cluelab` events/storage keys, cookies, headers, API routes, receipt
format, repository paths, config/inventory IDs and deployment target are preserved.
Catalog ID is also preserved; its wrapper version advances for the new inventory.
The game config bytes, deployment ID `solar-standard-accessibility-r1`, HTTPS
origin `https://127.0.0.1:8848`, backend port 8818 and limits are byte-identical to
the preceding candidate. A **separate private QA root**, never participant saves,
was used to test that stable ownership target across both runtime/bundle pairs.
Never run two versions simultaneously on that target/root.

Pack, collection, snapshots, credits, answer aliases, support, hints and difficulty
are byte-identical. The five copied Lucene index files remain byte-identical;
no index rebuild or scoring/retrieval change occurred. Source provenance stays
lead-only/latest-render with the recorded revision caveats. The normal catalog,
C1-C4, alias/accessibility bundles, previous runtimes and media remain intact.

## Launch and Validate Locally

From this checkout, with JDK 21 available:

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
unset CLUELAB_GAME_STORE_ROOT
export CLUELAB_DATA_ROOT="$PWD/drafts/local/treydmark-trivia-rename-2026-11-10/runtime"
PACKET="$PWD/drafts/local/treydmark-trivia-rename-2026-11-10"
CP="$PACKET/runtime.jar:$(cat "$PACKET/runtime-classpath.txt")"
java -cp "$CP" main.PlayerRelease verify data/releases/solar-standard-treydmark-r1/game.json
java -cp "$CP" main.PackTool validate data/releases/solar-standard-treydmark-r1/game.json --indexes
bash "$PACKET/launch-player.sh"
```

In a second terminal from the checkout:

```sh
bash drafts/local/treydmark-trivia-rename-2026-11-10/launch-proxy.sh
```

The test origin is <https://127.0.0.1:8848/>. The proxy reuses the retained
disposable local certificate; it is **not a publicly trusted certificate**.
Automated browser tests explicitly ignored that fixture certificate. Native
Chrome displayed a warning; it was not bypassed. A person must make any browser
warning decision, or use a separately approved trusted local setup. Do not install
this test key as a public certificate or expose either listener to the LAN/internet.
No workshop or public topic-request route is enabled. Stop both owned processes
with Ctrl+C after testing. No verification server is left running by this stage.

The runtime checksum is checked before launch; startup enforces the complete
inventory. Do not substitute freshly compiled assets into an old bundle. An
asset change requires another immutable output/catalog version and matching jar.
Preparation used the existing `prepare-c4 ... --catalog cluelab-solar-release-catalog
1.0.3` command, not a new exporter or weaker guard. The copied index is reusable
because its source digest and processing/runtime declarations match exactly.

## Recovery and Rollback

Retain the same private root, deployment ID, origin, browser cookies, source/index
closure and runtime/bundle pairing. Saves expire absolutely two hours after session
creation; downloads are review copies, not imported saves. No identity replacement
or storage reset is required for this display-only update.

For the **isolated QA root only**, stop the current player and run:

```sh
bash drafts/local/treydmark-trivia-rename-2026-11-10/launch-player.sh before
```

This uses the retained pre-change jar with
`data/releases/solar-standard-accessibility-r1/game.json` on the same private QA
root/origin. Keep the proxy running, or restart it separately. `launch-player.sh`
without `before` rolls forward. Actual rollback and roll-forward recovered the
completed receipt and active replay. Do not redirect this QA launcher at real
participant stores or change/reset their credentials. Older C1-C4 rollbacks still
require their own retained configuration, runtime and root, not this command.

## Verification and Remaining Gates

See the [verification report](TREYDMARK-TRIVIA-VERIFICATION.md) and
[machine-readable checkpoint](engineering/2026-11-10-treydmark-trivia-release.json).
New full checks: **474 Java, 31 Node, packaging**, zero failures/errors/skips in
the permitted full runs. Failed/rejected attempts are retained and explained.
Two scripted five-clue QA games finished 400-500; this is not a held-out test or
general-accuracy claim. Lost responses, independent commitments, private answers,
aliases, duplicates, evidence, actual restart, receipts/replay and rollback passed.

Owner source conclusions cover 5/5 clues in pack 1.0.3 within the prompted scope;
independent approval and calibration remain 0/5. Earlier 1.0.2 playtest observations
and earlier phone/zoom evidence retain their original identities. New layout and
doubled-text checks are automated emulation, **not** new physical-phone, spoken-
reader or native-zoom evidence. A separate [2026-11-11 native Chrome follow-up](TREYDMARK-TRIVIA-NATIVE-ZOOM.md)
now verifies actual 200%/400% zoom on byte-matched renamed assets, including two
five-clue games and real restart/reconnect recovery. Chrome was restored to 100%
and owned servers stopped. The loopback HTTP fixture does not verify the public
HTTPS/proxy/Secure-cookie boundary; the 474/31 suite results above were not rerun.

The owner [deferred the additional phone larger-system-text and detailed
spoken-reader checks for the initial release](RELEASE-DECISIONS.md) on 2026-11-11.
They remain unverified, rather than initial-release blockers; prior evidence is
unchanged. The old silent rough cut stays **C4 / pack-source 1.0.2**, with unchanged
media and manifest hashes. Do not relabel it. Next: settle exact notices/ownership
and hosting/backup choices, verify the actual host, and record this settled named
candidate with a fresh matching media manifest and Labs case study.
Naming clearance, possible instructor starter-code rights, component/model
obligations, hosting/budget/backups and final exact-cut/publication approvals
remain open. Accepted media sharing and conditional GPLv3-or-later preference for
controlled code are unchanged; no blanket license is newly applied.
