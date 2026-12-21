# Initial Release Review: Solar 1.0.3

Subsequent authorized branding stage: **Treydmark Trivia**, formerly ClueLab.
Use the [new local release guide](TREYDMARK-TRIVIA-LOCAL-RELEASE.md) and
[verification report](TREYDMARK-TRIVIA-VERIFICATION.md) for the matching renamed
runtime/inventory. The pinned review runtime, dated results and old media below
remain the earlier checkpoint; unchanged content conclusions transfer only within
their recorded pack/source scope. The display-name choice is settled for local
implementation, not comprehensive legal clearance.

2026-11-10 assistant review with limited actual owner observations, not independent
human approval, legal clearance, or publication authorization. Worktree remains
`feat/public-showcase` at `9470f51b76684aa646f530525607ac5e4c682f41` plus preserved
uncommitted work. No concurrent Maven builds, commits, pushes or deployment.

## Exact Candidate

The separately authorized alias-only **pack 1.0.3** and **source collection 1.0.2**
are unchanged by this review. The phone-discovered asset fix requires the NEW
bundle `data/releases/solar-standard-accessibility-r1/game.json`, catalog
`cluelab-solar-release-catalog@1.0.2`, config/inventory format 1.3.0. C1-C4,
alias bundle/catalog 1.0.1, normal catalog, source bytes and old receipts remain
untouched. Never launch an old frozen inventory with the newly changed assets.

| Pinned Item | SHA-256 |
| --- | --- |
| Pack 1.0.3 | `d45146e1e7b0b10cbcd87977593f84b2c749f679fe4c4ea5be2a22432d7cc336` |
| Collection 1.0.2 | `c410000171a3fc0f45c0a7f0e4af3d38dc0f13379fc08aef1dd03b0f5af4955d` |
| Source-scope digest | `3d7c0cd6188355db3411e364d24bd0aa29d720359b775533b168bdba72d410c6` |
| New inventory | `b645bdc28851c2f474ca317112af96163d76bb0949ec56131a08b7cdaf329a42` |
| New runtime jar | `97e9468c949a19a0f80193a6c0ba8201a1549dd9693624200a33d46898a070e9` |
| New app.js | `ede9dc32154853dd1cfefba6b5695b92e05c1f718cf4aa47047edf338ee1015e` |
| New presentation.mjs | `934c69d9fb8f0ea013593c8ea3a37a3d9dd4c28a6cbe93b1248a10f9f71f470a` |

HTML/CSS/SVG are byte-identical to the alias/C4 assets. Runtime stays JDK 21.0.13,
Lucene 10.6.0 / CoreNLP 4.6.0 / index schema 3 / plain-text + JM. All 24 production
dependency hashes match C4's inventory. No preprocessing change, new source
intake, clue tuning or historical benchmark/evaluation rerun occurred.

## Editorial Review

All five full saved lead contexts, clues, categories, hints, aliases and supporting
ranges were checked; NASA references revisited on this date. The new
[five-row assistant ledger](review/solar-c4/assistant-review-1.0.3.json) pins exact
source hashes and keeps the original 1.0.2 ledger intact.

| Clue | Assistant Conclusion and Scope |
| --- | --- |
| Mars landforms | Named volcano/canyon, fourth-planet hint and Red Planet aliases supported. Saved support includes unused measurements with different datum/rounding context; do not turn those numbers into claims or silently rewrite the frozen passage. [NASA](https://science.nasa.gov/mars/facts/) |
| Saturn position | Sixth **planet**, second largest, gas giant and icy-ring hint supported. The wording does not say sixth gas giant or claim other planets lack rings. [NASA](https://science.nasa.gov/saturn/facts/) |
| Neptune discovery | Recognized 1846 discovery after prediction supported; earlier unrecognized observations do not make 1846 the first-ever sighting. Outermost of the eight planets is appropriate shorthand. Some broader saved lead wording oversimplifies this history; the clue/support do not assert first-ever observation. [NASA](https://science.nasa.gov/neptune/neptune-facts/) |
| Apollo 11 | Numbered first human-landing mission and Eagle hint supported. Compact Apollo11 identifies the mission; bare Apollo is a program, Eagle a component, other missions are not interchangeable. No automatic Roman/spelled-out-number grading added. [NASA](https://www.nasa.gov/mission/apollo-11/) |
| Voyager 1 | 2012 heliopause crossing and September 1977 launch supported. Explicit Voyager I now accepted by the separate correction; bare Voyager and Voyager 2/II remain ambiguous/different. Interstellar space is not departure from the entire Solar System. [NASA mission](https://science.nasa.gov/mission/voyager/voyager-1/), [same-entity Roman spelling](https://science.nasa.gov/photojournal/dione-circular-impact-craters/) |

No further established editorial defect requires a new content version in this
pass. This is not a claim that every sentence of all eight leads is fact-checked
or that the alias set covers every imaginable paraphrase. Existing strict grading
and provisional **Standard** stay unchanged. Lead-only/latest-render provenance
limits and observed-versus-guaranteed revision caveats remain. Review references
and private answer-support selections are not added to opponent inputs.

Original participant observations cover five clues in **1.0.2 only**. Current
independent human factual/editorial coverage and calibration remain **0/5**.
Subsequent guided owner review has received **5/5 clue conclusions**: the owner
believes the Mars sources support its clue/hint, wording is clear and listed
aliases appropriate; the owner also agrees that Saturn's sources support its
clue/hint, wording including sixth planet is clear and Saturn is appropriate.
The owner also agrees Neptune's sources support its clue/hint, wording including
discovered in 1846 is clear and Neptune is an appropriate accepted answer.
For Apollo 11, the owner agrees the sources support the clue/hint, wording clearly
asks for a specific mission and the numbered answers Apollo 11/Apollo11 are
appropriate rather than bare Apollo.
For Voyager 1, the owner agrees the sources support the clue/hint, wording
including heliopause/interstellar space is clear and Voyager 1/Voyager1/Voyager I
are appropriate accepted spellings while rejecting bare Voyager and Voyager 2.
These are limited, prompted self-reports, not independent approval or confirmation
of attribution/unused numerical claims. The five guided source checks are complete;
no independent approval or difficulty calibration is inferred.
Exact statement/date/version/scope are private in
`reviews/local/solar-release-103-2026-11-10/editorial-review.json`; the assistant
ledger and earlier review checkpoint remain unchanged.
Actual source-reading/conclusions must be recorded using the [existing packet and
schema](review/solar-c4/README.md), not inferred from a successful game or this
assistant review. New physical-phone **usability replay coverage is 5/5, one
participant**, based on one grouped report covering the five requested flow groups,
not five separate factual judgments. Full spoken-reader flow coverage remains
unspecified. Private notes/screenshot/receipts stay under
`reviews/local/solar-release-103-2026-11-10/`; unobserved fields remain empty.

## Accessibility and Targeted Fix

The owner reported an actual iPhone 17 Pro start error and supplied a screenshot:
`crypto.randomUUID is not a function`. This occurred on the explicitly approved
temporary private-Wi-Fi **HTTP** fixture, not the HTTPS public-origin candidate.
The start failed before a game mutation; it is not evidence of ownership bypass.
[randomUUID requires a secure context](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/randomUUID),
whereas [getRandomValues is available on insecure contexts](https://developer.mozilla.org/en-US/docs/Web/API/Crypto/getRandomValues).

Minimal fix: shared request-ID helper keeps native randomUUID when available,
otherwise uses 16 cryptographically secure bytes and UUIDv4 version/variant bits.
If no secure generator exists it fails explicitly; no Math.random, timestamps,
weak identity, cookie replacement or security-policy relaxation. Both game and
topic-request retry-ID call sites use it; public topic requests stay disabled.
This does **not** make HTTP appropriate for public deployment or secrets.

New checks: five deterministic Node regressions cover native delegation, secure
byte fallback, version/variant preservation, fail-closed behavior and both callers.
The owner confirmed the phone game now opens after the fix. This is a real device
start check. The owner subsequently reported the five selected flow groups
(keyboard/rotation, hint/validation, evidence, reload and completion/review/replay)
looked fine on the physical phone. This is actual grouped self-report, not
automated/device-lab observation. **Larger system text was explicitly not tested.**

New **actual native Chrome zoom**, not viewport emulation: 200% and 400%, complete
five-clue games with hint, native empty-answer warning, correct/incorrect scoring,
retrieved/curated evidence, missed filter, reload and replay. Repeated after the
fix on the private HTTP origin with the new assets. Layout widths/scroll widths
matched at 785/785 and 392/392; keyboard zoom restored to 100%. Chrome
157.0.8103.39, macOS 27.0.1. Scripted QA results 400-500, not new human difficulty
or retrieval-accuracy measurements. The initial pre-fix zoom games are retained
as separate earlier checks, not relabeled as fixed-runtime checks.

Actual human VoiceOver feedback reports successful spoken reading. Exact spoken
announcements, error/outcome focus, five-clue reader completion and recovery scope
were not supplied; do not convert that report or AX snapshots into a complete
screen-reader pass. Phone browser/OS version remains unreported, larger system
text explicitly untested; landscape/keyboard and the selected flow groups now
have the owner's grouped report. The existing steps were
provided; no physical device or screen-reader result is simulated.

## Licensing and Name

The [decision brief](legal/RELEASE-LICENSING-DECISION.md) distinguishes hosted
backend, browser delivery, binary distribution and media. Owner preference is
now **conditionally GPLv3-or-later for controlled code**, with no teammates
confirmed but possible instructor starter code unresolved. No blanket project
license applied. Exact English-model/transitive distribution and corresponding-
source/notice questions remain specific gates, not cleared by a POM/model card.
Keep backend downloads deferred. The accepted credits/CC BY-SA media approach
remains accepted; no repeat approval requested. No library/preprocessing swap.

The [name review](legal/NAME-REVIEW.md) found identical/nearby educational-game
uses and a historical official mark record. Recommend a more distinctive name
before final media freeze. The owner selected exploring a distinctive replacement,
not a final name or asset rename. No comprehensive trademark clearance. Retain
independent-project/non-endorsement language.

## Verification and Handoff

Prior alias verification **474 Java / 23 Node + packaging**, earlier C4 **441/23**,
five private media-preview tests and 104 diagnostic alias probes remain earlier
evidence. This pass newly ran **474 Java / 28 Node, packaging passed**, zero
failures/errors/skips. Existing full Java checks cover runtime compatibility,
round ownership, durable recovery, idempotence and failure states. New release
inventory and pack/index validation passed. No full-corpus/restricted-data run.

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp clean verify
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs tools/review-runtime-dependencies.test.mjs tools/player-operations-config.test.mjs
```

The ignored `drafts/local/solar-release-review-2026-11-10/` packet holds runtime,
exact artifacts, local fixtures, source-license inspection evidence and logs.
The private HTTP fixtures use a test-inclusive classpath with nine extra testing
jars; those are not public-distribution clearance. A separately generated
runtime-only classpath contains the exact 24 reviewed production jars. No Maven
dependencies or existing classpath files were changed.

The old **C4/pack 1.0.2** silent rough cut remains unchanged: MP4
`e316babacd90543791a8aaab230e5de1188034224031ba3c8024779d5442f13d`, manifest
`7c407434446da81941d07651c402cc618e0ecc2d504f379f41b415bed1faf3e0`.
No recapture, relabeling or publication. All 15 retained media/feedback pins,
original rejected receipt and C4/alias runtimes verified unchanged.

| Gate | Concrete Remaining Work |
| --- | --- |
| Final recording/cut freeze | Guided owner source checks are complete for all five clues in pack 1.0.3, limited to the supplied criteria. Treydmark Trivia is locally implemented in a new matching bundle/runtime. Settle exact final notices and unresolved rights/naming judgment; finish remaining device/reader/renamed-asset native-zoom checks and any supported corrections, then freeze a new matching cut/manifest. Private rehearsal remains possible, not publication approval. |
| Code/model rights | Trace possible instructor starter files and permission; then apply the conditional chosen license to controlled work with explicit exclusions/notices. Resolve exact model/combined-binary distribution questions before any backend download. |
| Accessibility claim | Retain the owner's grouped physical-phone flow report; larger system text and specific spoken-reader focus/announcements/recovery checks remain untested or unspecified. Record those observations and retest supported fixes. Native zoom is now actually checked. |
| Public player | Host/origin/budget, Linux supervision/TLS/private-volume/load checks, retention/backup/restore/alerts and privacy policy; no public workshop or topic requests. No infrastructure configured. |
| Publication | Separate exact-cut, integration and publication approval. Content review, licensing, naming, hosting and deployment decisions are not interchangeable. |

Live assistance stays disabled, zero live/paid model calls. No commits, pushes,
infrastructure purchase, deployment or publication. After the reported phone
checks, all three owned local/LAN servers were stopped; ports 8819/8820/8821
confirmed not listening. The temporary phone fixture was not a public host or
a production HTTPS test. A new fresh-asset HTTPS browser run was not performed;
native-generator regressions and unchanged full Java transport/recovery checks
passed. No real-phone larger-text or complete spoken-reader claim is made.
