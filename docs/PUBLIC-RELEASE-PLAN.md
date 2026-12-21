# Treydmark Trivia Public Release Plan

> 2026-12-21: [Browser-first roadmap](BROWSER-ROADMAP.md) now governs the primary game.
> The following Java release plans and decisions are historical. Dedicated hosting,
> proxy, operations and backups are deferred to an optional server edition.
> Credits/media sharing and conditional licensing preferences stand; no publication approval.

2026-11-10 follow-up: the authorized display-name update is implemented locally.
See [the new candidate/launch guide](TREYDMARK-TRIVIA-LOCAL-RELEASE.md) and
[actual verification](TREYDMARK-TRIVIA-VERIFICATION.md). Earlier ClueLab checkpoints
remain historical; no deployment or publication is authorized by the rename.

Started 2026-11-10. The goal is a playable Labs game with an accompanying case
study and a new recording. This plan supersedes media-only delivery as the
preferred outcome; earlier packets and verification remain historical evidence.
The [accepted credits/sharing approach](RELEASE-DECISIONS.md) is recorded separately.

## 1. Prepare the new featured topic

Implementation default: **Solar System and Space Exploration**. Prepare five
original article-title clues at provisional Standard difficulty, with a broader
source collection rather than an answer-only index. Preserve the Kanye candidate,
normal catalog, coursework, restricted benchmarks and historical measurements.

Use the existing bounded Wikipedia intake, manual authoring, source/editorial
review, immutable candidate and isolated activation tools. Keep exact passages,
attribution, capture fingerprints and provenance limitations. Check facts against
authoritative references; record assistant checks as assistant work. Human
review, first-exposure testing and calibration remain separate.

Completion evidence: reproducible export/validation; explicit review decisions;
an isolated launchable five-clue game; alias/negative-answer, evidence, replay and
recovery checks; actual unchanged-opponent measurements with the source scope
and small development-set limitation. Record misses without tuning the content
or grader after observing scores. A new pack does not itself satisfy public
release requirements.

## 2. Set the initial feature list

Step 2 scope/planning completed 2026-11-10. The
[initial-release feature matrix and ordered batches](INITIAL-PUBLIC-RELEASE.md)
define current status, concrete completion conditions and verification for every
included feature. This is a bounded implementation recommendation, not a launch
or human-content approval. The initial player experience includes:

- Available reviewed topic/difficulty choices, with unavailable options honestly
  represented; no claim of calibrated Easy/Standard/Hard coverage.
- Five-clue games against the independent retrieval engine, server-owned scores,
  supported answer aliases and optional hints.
- Separately labeled retrieved evidence and curated support after scoring.
- Progress, completed results, missed-clue review, explicit replay and receipts.
- Bounded recovery after reload, lost responses and process restarts, with clear
  expiry/error messages.
- Source credits, keyboard operation and usable phone layouts.

Start with Solar System Standard only (five clues/eight sources), not all copied
starter/demo topics or all difficulty levels. Keep Kanye as an optional-topic
candidate. Private
workshop/review/activation tools stay private. Live assistance, automatic topic
generation, arbitrary-fact answers, multiplayer and leaderboards are deferred.
Public topic requests are deferred initially: omit both player UI and backend
request/ledger attachment in the future public profile. Private/local request
functionality is preserved.

Astronauts versus Aliens' current browser continuation is the TowerDefense
`modernization` worktree, not the historical JavaFX checkout. Its matching scope
is `web/docs/INITIAL-PUBLIC-RELEASE.md`: retain the existing Expedition six-mission
Normal campaign, three standalone destinations, complete roster, local progress
and accessible controls; keep Original comparison out of the public build.
Its existing First Contact Hard remains optional/prototype, not broad difficulty
coverage. Its roadmap records separate rights/device/human-validation gates.
Do not infer its readiness from ClueLab checks or begin a port.

## 3. Make the player suitable for public access

Apply the still-open public-player findings from
[the readiness assessment](SHOWCASE-READINESS.md), especially R3–R6/R9–R10:

- Prepare a minimal release catalog and source/index/key closure; include only
  intended content and keep answer keys/admin data out of browser assets.
- Resolve source, code/model/dependency license obligations for the actual release.
- Add fair admission, resource limits, backpressure and request/search deadlines.
  The historical cookie-free 32-session exhaustion finding led to C2's bounded
  admission/deadlines and C3's proxy/private-operations boundary. C4 rechecks
  representative rejection/recovery; selected-host workload verification remains.
- Configure one public HTTPS origin, proxy trust, secure cookies and private
  administration without weakening origin/ownership checks.
- Choose persistent hosting, backup/restore and health/error monitoring; preserve
  bounded expiry and single-writer assumptions unless a measured need changes them.
- Verify release behavior, abuse/recovery scenarios, keyboard/zoom/screen-reader
  interaction, browsers and a real phone. Record actual coverage and omissions.

Hosting/cost choices and actual publication remain explicit later decisions.
The old loopback launch command is not a production deployment recipe.

## 4. Record and prepare the actual release

After the intended release behavior is stable, record a representative game using
the new topic. Retain actual computer outcomes and disclose scripted actions and
edits. Create matching captions, a descriptive transcript, source credits and a
case study. Apply the accepted sharing approach to the identified new materials.

Prepare a new exact manifest and integration against the then-current Labs site.
Review the public game and presentation together, receive actual final release
authorization, publish the approved subset and verify the production experience.
Do not reuse the old Kanye bundle's hashes or approval identity for new content.

## Current execution

- Credits/sharing approach: accepted by the owner; recorded in RELEASE-DECISIONS.md.
- Step 1: completed in a separate working tree based on merged revision
  `9470f51b76684aa646f530525607ac5e4c682f41`. Source/pack 1.0.2, five provisional
  Standard clues / eight saved sources; isolated catalog 1.0.1. See the
  [launch and verification guide](SOLAR-SYSTEM-SHOWCASE.md). Both baseline and
  final clean builds passed 355 Java tests; 14 existing Node tests passed.
  Two browser games, same-game restart, lost response, aliases, duplicates,
  replay, privacy and responsive checks passed. Tiny development result 5/5;
  no general-accuracy or human-calibration claim.
- Step 2: current implementations inspected; per-feature completion/check matrices,
  deferred scope and ordered launch work documented for both games. Existing
  Notion records updated, including the browser game's newer RC.2 baseline.
  This was documentation/planning only, not application changes or publication.
- C1 is implemented and locally verified: [release-only player profile/catalog](PLAYER-RELEASE.md),
  exact content/asset inventory, request/operator routes disabled, no request-ledger
  initialization, and separate release/local recovery namespaces. Normal local
  workflows, frozen sources/packs and prior evidence are preserved.
- C2 is implemented in a separate [bounded player candidate](PLAYER-LIMITS.md),
  preserving C1: actual-peer new-session admission, bounded bookkeeping and queues,
  explicit JVM transport deadlines and queued/running search no-answer deadlines.
  Local overload/slow-socket/ownership/restart/browser verification is recorded
  separately from earlier C1 evidence and public-launch readiness.
- C3 is implemented as a separate [HTTPS/private-operations candidate](PLAYER-OPERATIONS.md):
  explicit single-hop trust, Secure cookies, persistent-root configuration,
  private POSIX process locks, cold backup/fresh restore and bounded health checks.
  Its HTTPS origin is loopback-only for verification; no public host was selected
  or provisioned. C2 limits and frozen content remain intact.
- C4 local review/targeted fixes are verified in a new immutable 1.3.0
  [candidate/readiness report](C4-READINESS.md): text-resize overflow fixed,
  privacy/source disclosure, human review packet, exact runtime/notice inventory
  and bounded OSV assessment, plus review-only Linux hosting templates/runbook.
  Final 441 Java/23 Node/package, pack/index/inventory, keyboard/text resize,
  lost responses/replay, fresh restore, native lock and abuse checks passed.
  No frozen content, grading, historical results or normal catalog changed.
  Human review/playtest/calibration remain 0/5; phone/spoken screen reader,
  application/model licensing/naming and actual infrastructure are unverified.
- Private C5 preparation is ready: [Solar storyboard/copy/credits and capture plan](C5-PREPARATION.md),
  pinned to C4 with preparation-only hashes and an explicitly incomplete future
  release template. No video, final caption/transcript, Labs integration or
  participant observations were created. C4 software/content and prior evidence
  remain unchanged.
- Follow-on C5: [private silent rough cut and real-review handoff](C5-ROUGH-CUT.md)
  retains a complete primary take, actual computer results, real committed-response
  recovery, 2:30 edit/timed text/transcript/credits and nonpublishable manifest.
  One actual participant playtested five clues with some topic familiarity;
  source/editorial review and calibration remain 0/5. Specific observations remain
  private. No frozen content, grading, earlier evidence or site checkout changed.
- The owner-selected [narrow alias correction](SOLAR-ALIAS-CORRECTION.md) is now
  separate pack 1.0.3 over unchanged collection 1.0.2, with fresh catalog/release
  identity, focused/full checks and isolated recovery QA. Old human observations,
  rejected receipt and C4/1.0.2 media remain unchanged. New human observations: zero.
- Next: settle the wider candidate, then recapture only that exact candidate.
- The [content/accessibility/licensing/name follow-up](RELEASE-REVIEW.md) records
  five assistant editorial checks, physical-phone usability feedback, actual
  native 200%/400% zoom and a secure request-ID compatibility fix. A fresh asset
  inventory preserves C1-C4 and the alias bundle. Conditional GPL preference and
  replacement-name exploration are owner decisions, not legal clearance; larger
  phone text, full spoken-reader scope and independent source review stay pending.
  Collect independent source/editorial and phone/speech/zoom evidence; settle
  licensing and host/origin/retention decisions. Final media freeze/public
  integration and hosting still require the stated gates and separate decision.
  Accepted media credits need no repeat approval. No launch or paid/model calls.
