# Initial Public Release Scope

> 2026-12-21: [Browser-first roadmap](BROWSER-ROADMAP.md) now governs the primary game.
> The following Java release plans and decisions are historical. Dedicated hosting,
> proxy, operations and backups are deferred to an optional server edition.
> Credits/media sharing and conditional licensing preferences stand; no publication approval.

Current named local candidate: **Treydmark Trivia**, formerly ClueLab. The
[rename release guide](TREYDMARK-TRIVIA-LOCAL-RELEASE.md) pins unchanged pack 1.0.3 /
sources 1.0.2 and the new matching assets/runtime. Scope and earlier C1/content
versions below are historical checkpoints; Solar Standard remains the only
initial release selection, with public requests/operator routes disabled.

Step 2, assessed 2026-11-10. This is an implementation plan, **not launch
approval**. Keep the existing local product and historical evidence intact.
The intended delivery is a playable Labs game, case study and new recording;
the [ordered release plan](PUBLIC-RELEASE-PLAN.md) remains the parent roadmap.

## Release Boundary

Start with **Solar System and Space Exploration**, source/pack **1.0.2**, five
provisional **Standard** clues over eight saved Wikipedia sources. Publish no
Easy/Hard availability claim. Retain data-driven topic/difficulty selection, but
advertise only selections actually included and eligible in the release catalog;
one valid choice is acceptable. Replaying intentionally repeats these five clues.

The earlier isolated catalog remains 1.0.1 and also contains starter/demo topics.
The new C1 catalog at `data/releases/solar-standard/catalog.json` is a separate
release wrapper 1.0.0 containing only Solar Standard. Its source/pack bytes and
versions remain 1.0.2. See [the release-only profile](PLAYER-RELEASE.md).
The normal catalog stays 1.0.0.
Kanye versions, sources, recordings and results remain optional-topic candidates,
not part of this initial public scope. Neither source-checked status nor the tiny
5/5 development retrieval result establishes human approval or calibrated difficulty.

## Included Features and Completion Checks

"Implemented locally" means inspected code/current targeted tests or separately
identified earlier evidence, not a public-host verification.

| Included Feature | Current Status | Completion Condition | Check |
| --- | --- | --- | --- |
| Honest topic/difficulty selection | Implemented locally, including C1 release-only catalog | Solar Standard has five eligible clues; no hidden fallback or copied-topic exposure; selection pins version/scope | Release catalog/index, safe API, keyboard picker and excluded-choice checks passed; actual public host verification remains |
| Complete five-clue game and independent opponent | Implemented locally | Exactly five finalized clues, progress and separate game/session totals; opponent gets only public clue/category/hint and pinned sources; failure permits completion | FiveClueGameTest plus release HTTP/browser game; inspect pre-reveal responses and failure case |
| Accepted aliases, optional hints and server scoring | Implemented locally | Supported aliases score 100, wrong answers 0; hints are disclosed on demand in UI, remain public retrieval inputs regardless of opening; retries never change commitments or award twice | Alias/negative, hidden-hint, duplicate/concurrent/late-answer tests and browser check; no fuzzy grading changes |
| Evidence and source credits | Implemented locally | Reveal actual retrieved evidence separately from curated answer support only after scoring; readable source/history/revision/license/change references; unknown provenance stays explicit | Pre/post-reveal API checks, safe-link tests, keyboard/mobile evidence review and source-ledger audit |
| Results, missed-clue review and explicit replay | Implemented locally | Stable five-row summary, missed filter, previous receipts and explicit exhausted/reset action; new game does not change old totals/receipts | Completion/replay/receipt tests and browser flow; downloads are review copies, not importable saves |
| Interrupted-request and process-restart recovery | Implemented locally on one POSIX process | Same cookie/target restores committed result within absolute two hours; lost start/answer/advance/replay responses are safe; expiry requires confirmed new identity without transferring history | Persistence/cookie tests, deliberately lost responses and actual restart on final release storage; backup restore is a separate launch check |
| Keyboard and phone play | Implemented locally; external checks pending | Labeled custom pickers, hint/review disclosures, answer/Next/Replay/Recovery controls reachable with visible focus; no essential clipping at narrow widths/zoom | Keyboard/focus and 320/390px/landscape checks, actual phone, spoken screen-reader pass and contrast review on final candidate |

Implementation anchors: [player boundary](../src/main/GameServer.java),
[authoritative games](../src/main/GameService.java),
[durable storage](DURABLE-GAMES.md), [pack validation](PACK-AUTHORING.md) and
[browser client](../src/main/resources/web/app.js). Existing content and scoring
must not be changed just to improve a showcase result.

## Deferred Features

Public **Request a Topic** is deferred initially, both UI and backend routes.
The normal local launcher still attaches its private request ledger. C1's explicit
release profile omits ledger/readiness initialization, hides the request UI and
independently rejects request API paths. Keep existing local requests/workshop intact.
Workshop, source intake, authoring, review, activation and provider administration
are private operator tools, never public player routes or served directories.
Live assistance remains disabled. Additional topics/levels, automatic generation,
arbitrary-fact extraction, accounts/cloud saves, multiplayer, leaderboards and
new opponent algorithms are later backlog, not prerequisites for this release.

## Launch Gates, Not New Gameplay Features

| Gate | Remaining Work | Evidence Required Before Launch |
| --- | --- | --- |
| Content and provenance | Real review of all five premises, aliases, hints and source context; preserve lead-only/latest-render and observed-revision caveats | Traceable coverage out of five and fair-rejection/ambiguity observations; label Standard provisional without claiming statistical calibration; starter 0/60 is separate |
| Distribution and rights | Explicit player asset allowlist plus server-only pack/source/index closure; software, CoreNLP/models and dependency/source obligations for exact distribution; naming judgment | Inspect actual packaged/served files and notices; no restricted questions, corpora, old media, saves, credentials or workshop records; record unresolved rights decisions separately |
| Fair capacity and deadlines | C2 adds explicit bounded admission/queues and transport/search deadlines in a separate local candidate; normal/C1 behavior remains historical | [C2 policy/checks](PLAYER-LIMITS.md); final public proxy/workload verification remains C3, not a denial-of-service guarantee |
| Public transport and private operations | Explicit HTTPS origin, Host/Origin validation, documented trusted proxy boundary and Secure recovery cookies; operator process/access kept separate | Allowed/forged host/origin and cookie/recovery tests through proposed proxy; no wildcard trust, loopback tunnel or exposed workshop |
| Persistence and privacy | Single writer, POSIX atomic rename/lock and private store-path policy need explicit hosting support; recovery is cookie-bound, not an account | Durable mount/restart, isolated backup/restore and corruption/permission/expiry checks; retention/deletion and cookie notice; no answer/credential/guess telemetry by default |
| Operations and accessibility | Health/error/capacity visibility, bounded logs, restart/rollback runbook and final human/device checks | Exercise alert/recovery and rollback without changing pinned receipts; actual phone and spoken assistive-technology evidence, not emulation as a substitute |
| Presentation and authorization | New matching game/case study/video/captions/transcript/source ledger and exact manifest | Verify the same final candidate and approved files at Labs; separate final publication/deployment authorization |

The owner already accepted the described contributor/source credits and **CC
BY-SA media-sharing approach**; see [RELEASE-DECISIONS.md](RELEASE-DECISIONS.md).
Do not request that decision again. It does not grant software/model/third-party
rights, resolve naming or approve an uncreated exact-cut/public deployment.
[Readiness findings](SHOWCASE-READINESS.md) remain applicable public-access work;
their dated Kanye assessment and measurements are not rewritten by this scope.

## Ordered Implementation Plan

| Order | Bounded Batch and Dependency | Acceptance / Exit |
| --- | --- | --- |
| C1 - Implemented, Local Verification | Release-only player profile/catalog and reproducible inventory; [guide](PLAYER-RELEASE.md) | Solar Standard only; no request ledger/lease, request/operator/standalone-round routes unavailable; server-only closure and five public assets inventoried; local workflow and release recovery checks pass; no public launch claim |
| C2 - Implemented, Local Verification | [Fair admission, resource limits and request/search deadlines](PLAYER-LIMITS.md); retained C1 unchanged | Bounded session/rate bookkeeping, real slow sockets/queue saturation, interrupt-ignoring search, ownership/idempotency/restart and browser recovery/replay checked; no public workload/availability claim |
| C3 - Implemented, Local Verification | [HTTPS/private-storage operations](PLAYER-OPERATIONS.md), separate config/inventory 1.2.0; retains C1/C2 | Explicit single-hop proxy/HTTPS/Secure-cookie contract; private persistent-root configuration, native process locking, cold backup/fresh restore, expiry and health/error checks; verified only through a local TLS fixture, not a purchased/deployed host |
| C4 - Local Review/Fixes Verified; Clearance Pending | [Readiness report](C4-READINESS.md), separate config/inventory 1.3.0 with unchanged source/pack 1.0.2 | 441 Java/23 Node/package, inventory/index, keyboard/text-resize/recovery/abuse/native-lock checks passed. Five-clue human packet and exact dependency/notice review prepared; human 0/5, physical phone/spoken screen reader, licensing/naming and actual Linux-host checks remain explicit gates |
| C5 - Private Rough Cut / Real Pilot; Release Pending | [Private Solar capture and review handoff](C5-ROUGH-CUT.md), preserving [earlier planning](C5-PREPARATION.md) and exact C4 | Actual primary take and silent 2:30 derivative, timed text/transcript/credits, private hash manifest and playback/recovery checks. One real participant playtested 5/5; factual/editorial source review/calibration 0/5. Specific alias feedback, device/rights/host and final exact-cut/integration/publication gates remain |

Avoid a framework rewrite or new game backend. Retain the Java engine and small
client; add explicit public configuration at the existing server composition
boundary. An unspecified hosting provider or budget does not block C1. Choose
hosting only after the storage/workload requirements are clear.

## C1 Implementation Verification

C1 adds an explicit optional `playerProfile`, immutable single-selection release
preparation/verification and startup inventory checks at the existing composition
boundary. Profile omitted/`local` preserves requests and standalone rounds; release
omits those services and uses a distinct recovery namespace. Candidate, source,
question, scoring, normal catalog and workshop files remain unchanged. See the
[guide](PLAYER-RELEASE.md) and
[new verification record](engineering/2026-11-10-player-release-c1-verification.json)
for actual fresh suite counts, packaging, reproducibility, HTTP/browser/private-
path, real process restart, lost-response/replay and missing-index completion
evidence. The previous scope-definition checks below remain dated earlier evidence.

## Checks Performed for the Scope Definition

Inspected `feat/public-showcase` at base
`9470f51b76684aa646f530525607ac5e4c682f41` **plus its pre-existing uncommitted
Solar work**. On 2026-11-10, with assistance disabled:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp -Dtest=FiveClueGameTest,GamePersistenceTest,RuntimeReadCompatibilityTest test
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q compile exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate drafts/local/solar-system-showcase-2026-11-10/player/game.json --indexes'
```

Results: **59 selected Java tests and 14 Node tests passed**; all six existing
isolated source indexes/catalog validate, including Solar 0 Easy / 5 Standard /
0 Hard over eight sources. No rebuild or new accuracy evaluation. An initial
`exec:java` without compilation failed because `target/classes` was not yet
available; the documented compile/validate command above then passed. Expected
injected engine/save failures and upstream vector/sentence-split warnings remain
visible in tests. JDK 21.0.13 was used.

The full 355-Java suite, two Solar browser games/restart/responsive checks and
5/5 retrieval measurement in [Step 1 evidence](SOLAR-SYSTEM-SHOWCASE.md) are
**earlier evidence**, not rerun here. This scope makes no new human, physical
device, spoken screen-reader, security-audit or launch-readiness claim.
