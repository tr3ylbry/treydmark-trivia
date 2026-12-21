# C4 Release Readiness

Later checkpoint: [the 1.0.3 content/accessibility/licensing/name follow-up](RELEASE-REVIEW.md)
records actual native zoom, limited real-device/VoiceOver observations, a targeted
request-ID fix and a new immutable asset inventory. This C4 report remains its
original 1.0.2 checkpoint; its old counts, runtime/media pins and limitations below
are not retroactively relabeled as new checks.

Assessed **2026-11-10**, `feat/public-showcase` at
`9470f51b76684aa646f530525607ac5e4c682f41` plus preserved uncommitted C1-C3 work
and this focused C4 patch. **Local engineering verification passed; public
release clearance remains conditional.** No commit, deployment or publication.
Live assistance remained disabled; zero live/paid model calls.

[Machine-readable verification](engineering/2026-11-10-player-readiness-c4-verification.json)
records exact identities/checks. Of 429 starting files, 419 remain byte-identical;
ten intentional code/test/doc/CI files changed, none removed. All 131 selected
frozen candidate/content/evidence files remain identical. Pre-existing work is
retained; the separate Astronauts versus Aliens project was not modified.

## Candidate and Fixes

New immutable `data/releases/solar-standard-c4/game.json`, config/inventory
**1.3.0**, retains source/pack **1.0.2**, five provisional Standard clues and
eight sources. Inventory SHA-256
`4c16b77d36f8a891ced7c4b1837eb7ff97c2a7344dbad8b1a69be254302932a2`.
Only Solar Standard is offered. Topic requests, standalone rounds and operator
routes remain unavailable; normal catalog and frozen packs are unchanged.

- Fixed reproduced horizontal overflow at 320px/200% enlarged text: the badge
  reached x=441px and the title x=325px before the fix. Header now wraps and the
  title can break safely. Complete scored/replay states pass the same check.
- Added a keyboard-operable privacy/source-credit disclosure. It explains the
  recovery cookie, saved answers/receipts, two-hour access versus file retention,
  backups still pending, source reuse and no endorsement. This is not the final
  selected host's privacy/retention policy or a blanket license declaration.
- Added explicit C4 inventory preparation/version validation and two Java tests.
  A pre-existing namespace test now prepares its own C2 fixture instead of trying
  to load a frozen C2 inventory with newly changed assets. Asset hashes remain
  strictly checked; **no compatibility bypass** was introduced.

C1-C3 bundles stay byte-identical. Their matching pre-C4 runtime was retained
privately at `drafts/local/player-readiness-c4-2026-11-10/baseline/IBM-Watson-c3.jar`
and used to reverify all three inventories. New runtime/assets correctly require
a new inventory; old launch examples require their old matching runtime.

## Content and Accessibility

[Short human packet](review/solar-c4/README.md) reuses the existing playtest
checklist/observation schema; [five-row assistant ledger](review/solar-c4/assistant-review.json)
pins clue/source IDs, versions, hashes, aliases, support ranges and fuller NASA
references. All five premises/hints were corroborated. No established defect
required changing content, aliases, grading or indexes. Mars support's unused
numerical context, Neptune's earlier unrecognized observations, and heliopause
versus the entire Solar System are explicitly noted, not hidden or rewritten.

**Human-reviewed 0/5, human-playtested 0/5, calibrated 0/5.** No human feedback
was received or invented; starter 0/60 remains separate. Difficulty is provisional,
not calibrated from the computer's performance. Any supported content correction
must create a new immutable pack/source/catalog identity and preserve results.

Browser verification used Chromium automation, keyboard actions and emulated
touch: custom picker names/expanded state/Home/End/Escape, skip link, required
answer validation, hidden optional hints, visible focus/recovery, labeled polite
status/alert regions, evidence and summary navigation. Full five-clue game at
320px with **200% text enlargement**, plus 390px portrait, 844px landscape and
1280px desktop, had no horizontal overflow. 320 CSS pixels also checks the reflow
width equivalent to 1280px at 400% zoom; it is **not an actual native-zoom test**.

Computed representative contrast: primary text/button 12.72:1; muted text on
paper 5.69:1; accent/category/focus on card 5.23:1; error text 9.45:1; input border
3.84:1. This is selected-state evidence, not a comprehensive WCAG certification
or every pixel of the decorative gradient. References:
[WCAG contrast/text resize](https://www.w3.org/TR/WCAG22/),
[reflow guidance](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).
**Not performed:** spoken screen-reader, physical phone, native browser zoom,
Safari/Firefox and independent human usability checks. The packet gives concise
steps for each; an ARIA snapshot/emulation is not a substitute.

## Rights, Dependencies and Distribution

[Exact runtime review and prepared notices](legal/THIRD-PARTY-NOTICES.md) covers
24 jars/23 package versions, actual jar hashes, embedded notices and supplemental
tagged CoreNLP/protobuf licenses. An actual public **OSV query matched zero
runtime advisories** on this date; six deterministic tests verify scan integrity.
No dependency/scorer upgrade or model call was made. Build/test/plugin/JDK/OS and
shaded/undisclosed issues are not comprehensively assessed; repeat on Linux.

Remaining rights gates: application has no chosen LICENSE; ownership and a
GPL-compatible distribution plan need confirmation, including the exact English
model/training-data scope and missing upstream EJML/jsr305 notice material.
POM metadata alone is not legal clearance. Naming/trademark judgment remains
open. The owner-accepted credits/CC BY-SA media approach is retained, **not asked
again** and not expanded to software or third-party rights.

Actual thin jar contains compiled operator classes/admin assets as well as five
player assets, but no packs, sources, saves, benchmark questions or media. Only
the explicit player allowlist is served. Runtime libraries, private content
closure, notices and POSIX data root belong outside the public web root. Do not
publish the repository, server jar, private review ledger, backup or filesystem.
This pass did not assemble or authorize a distributable public download.

## Hosting Recommendation and Gates

[Reviewable host proposal/configuration](../ops/README.md) is grounded in the
actual staged Next.js/Vercel Labs integration, not the older studio checkout.
Keep Labs as the case-study front door; link a separate root-mounted Java/POSIX
player. Recommend a small single Linux VM/direct Nginx hop, initially 2 vCPU /
4 GiB RAM, with dedicated private persistent storage. Suggested hostname remains
a recommendation, not configured DNS. Indicative official provider floor is
about $29/month (VM plus object storage), with explicit exclusions in the proposal.

Templates cover TLS/proxy header overwrite, firewall assumptions, dedicated
owner, JVM/systemd bounds, private health/alert hook, minimal logs/rotation,
encrypted off-host backups, retention and cold restore/rollback runbooks. Static
contract checks passed. **No Linux Nginx/systemd syntax/runtime check, TLS/DNS,
supervisor, alert sink, off-host repository/schedule, public workload test or
infrastructure purchase/configuration occurred.** Single-process/POSIX/single-hop
assumptions and cookie-only ownership remain. The proposed one-hour RPO / 15-minute
RTO are goals requiring a Linux restore drill, not achieved service guarantees.

## Checks Actually Run

JDK **21.0.13**, Maven **3.9.16**, Node **24.14.1**, macOS ARM64. Assistance false.

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp clean verify
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs tools/review-runtime-dependencies.test.mjs tools/player-operations-config.test.mjs
```

Starting build: **439 Java / packaging passed**. Final build: **441 Java, zero
failures/errors/skips; packaging passed**. Node: **23 passed**, including the
original 14, six dependency-tool and three hosting-contract tests. Focused
PlayerOperations/PlayerRelease: **58 passed**, including native separate-process
locking. Pack/index validation and release inventory C4 passed; C1/C2/C3 passed
with the retained matching runtime. Actual jar SHA-256
`44f92f36a9f586668ee91e6abaee6d79bc281ae27a52f5c0bdd1726d194e8e91`.
CI's existing read-only test job now includes the nine new deterministic Node
checks and browser-harness syntax check; those commands passed locally. No remote
workflow was triggered or claimed green during this no-push stage.

Actual local HTTPS browser/HTTP checks:

- Completed five clues: scripted keyboard player 400, computer 500; emulated
  touch game 500-500 (390px portrait/844px landscape). Picker/hint/answer/Next/
  review/filter/replay taps and unchanged reload receipt passed. Wrong answer and
  compact/nickname aliases, hint, missed filter, 40 summary evidence links,
  reload and replay. This is software QA, not a human playtest or new general
  accuracy result. No new formal retrieval evaluation; historical metrics intact.
- Deliberately lost start, answer, advance, completion and replay responses
  recovered the same commitment/receipt, with Reconnect/reveal focus; duplicate
  advancement did not skip a clue. Pre-reveal response checked for private fields.
- Real stop/cold backup/fresh-root restore/new process recovered the same scored
  game with the original browser cookie and outcome focus. Separate native probe
  returned locked after private status, then acquired only after shutdown.
- Actual isolated index temporarily unavailable during later rounds: four
  no-answer outcomes awarded the computer zero, player could finish; source-check
  support remained distinct from absent retrieved evidence. Index path restored
  and validated afterward. These are injected failures, not retrieval misses.
- Topic requests, operator/private pack/inventory/credits/round routes 404;
  forged Origin 403; one-quote recovery cookie 410 and new-session prompt/focus,
  existing owner's receipt unchanged. Seventh shared-peer visitor 429 with
  Retry-After and no Set-Cookie; existing owners retained access.
- `git diff --check` passed; jar entries inspected. Owned backends/proxies stopped,
  ports 8815/8845 confirmed not listening, QA browser contexts closed. No normal
  catalog/player data, historical index, restricted dataset or AVA project changed.

The focused run initially exposed the test's frozen-C2/current-asset mismatch;
it passed after replacing that test input with a fresh C2 fixture, without
changing the frozen C2 bundle or weakening checks. Initial harness checks also
incorrectly expected the hidden fifth-round panel to be visible and an engine
error before reveal; corrected harnesses check the authoritative summary and
post-score no-answer outcome. A missing dependency classpath probe was rerun with
the full classpath. During complete backend downtime a full page reload gets the
proxy's 502 rather than an already-loaded client's reconnect UI; after restart,
reload recovers. These failed harness/procedure attempts are not counted as passes.
Existing vector/sentence-splitter and deliberate fault-test diagnostics remain.

## Ordered Handoff

| Priority | Remaining Gate / Concrete Next Step | Acceptance |
| --- | --- | --- |
| Before final media freeze | One real first-exposure Solar game and independent editorial review using the packet | Traceable actual observations/review out of five; resolve supported ambiguities/aliases with a new version, or explicitly retain provisional labels; do not fabricate calibration |
| Before public distribution | Choose application licensing/ownership path and settle component/model/source/naming questions | Written owner/rightsholder decision, exact required notices/corresponding-source plan; no blanket third-party clearance |
| Before public player | Select host/origin/budget and retention/RPO tradeoff, then separately authorize infrastructure work | Linux TLS/proxy/volume/supervision/resource/workload/alerts/off-host restore evidence and final privacy policy; no exposed workshop/requests |
| Before accessibility claim / launch | Physical phone, spoken screen reader and native zoom on the final candidate | Actual device/tool/date observations, complete-game and reconnect coverage; fix any reproduced issues and rerun |
| C5 | Begin private walkthrough/case-study planning against C4 now; final cut/integration waits for the gates above | New Solar-only storyboard/captions/transcript/credits/manifest; preserve real computer outcomes, replace old featured Kanye story only in a new reviewed integration, then request separate exact-cut/deployment/publication authorization |

**Verdict:** ready for **private C5 preparation**, not yet an approved final cut,
public Labs integration or hosted launch. Few owner choices remain: a GPL-compatible
code/ownership route (recommended), a dedicated player origin/VM budget, and the
backup/retention tradeoff. Human/device observations are needed evidence, not a
decision to be inferred. Accepted media-sharing terms do not need reapproval.

## Local Rehearsal

The later [private C5 planning packet](C5-PREPARATION.md) is pinned to this C4
candidate. It contains draft storyboard/copy/credits only; it does not change
the verdict, human coverage, rights/hosting gates or recorded verification above.

Run from this checkout. Use a new ignored private root for human review, not the
six-session QA root. The config stays immutable; a different root does not change
its origin/deployment identity, so use a fresh browser profile for a fresh pilot.
Do not clear an existing player's cookie as a recovery technique.

```bash
export CLUELAB_ASSISTANCE_ENABLED=false
unset CLUELAB_GAME_STORE_ROOT
umask 077
mkdir -p drafts/local/c4-human-review
export CLUELAB_DATA_ROOT="$PWD/drafts/local/c4-human-review/runtime"
mvn -o -q compile exec:java -Dexec.mainClass=main.PlayerAdmin -Dexec.args='index data/releases/solar-standard-c4/game.json'
mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='verify data/releases/solar-standard-c4/game.json'
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate data/releases/solar-standard-c4/game.json --indexes'
export MAVEN_OPTS='-Djdk.httpserver.maxConnections=48 -Dsun.net.httpserver.clockTick=1000 -Dsun.net.httpserver.drainAmount=0 -Dsun.net.httpserver.idleInterval=5 -Dsun.net.httpserver.maxIdleConnections=8 -Dsun.net.httpserver.maxReqHeaderSize=8192 -Dsun.net.httpserver.maxReqHeaders=40 -Dsun.net.httpserver.maxReqTime=5 -Dsun.net.httpserver.maxRspTime=10 -Dsun.net.httpserver.timerMillis=1000'
mvn -o -q exec:java -Dexec.mainClass=main.GameServer -Dexec.args='data/releases/solar-standard-c4/game.json'
```

In a second terminal, create a disposable local certificate (private key stays
ignored) and start the **test-only** proxy; never install this as the public proxy:

```bash
umask 077
mkdir -p drafts/local/c4-human-review/tls
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1' -keyout drafts/local/c4-human-review/tls/key.pem -out drafts/local/c4-human-review/tls/cert.pem
python3 tools/local-player-https.py --port 8845 --backend-port 8815 --cert drafts/local/c4-human-review/tls/cert.pem --key drafts/local/c4-human-review/tls/key.pem
```

Open **https://127.0.0.1:8845/**. Stop both owned processes with Ctrl+C when done.
The first build may need online Maven dependency downloads; no provider key is
needed. The reusable browser-tool function is `tools/player-readiness.browser.js`;
it targets this fixture and disposable QA saves, not a participant study.

To prepare another matching C4 bundle after an explicitly chosen operations file,
use `PlayerRelease prepare-c4 <candidate-catalog> <credits.json> <NEW data/releases/output>
<operations.json> solar-system-exploration standard <port>` with the data-root env.
Never overwrite C1-C4 output. For production replace the example origin/identity
in a separate input first, prepare a new bundle and verify its own inventory.
