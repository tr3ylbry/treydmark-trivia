# Treydmark Trivia browser-first roadmap

**Current: [RC.10 integration review](REPOSITORY_CONSOLIDATION.md).** Earlier statuses refer to their own checkpoints.

2026-12-21. The primary release is a local-first browser game with a portable file and a static site. No dedicated game server, paid API or account. Java hosting, proxy operations, supervision, database or filesystem provisioning, backups and restore planning are deferred unless a future server edition is justified. Preserve those [runbooks](PLAYER-OPERATIONS.md). [Stage 3](STAGE-3-INDEX.md) implemented locally for Solar. Custom retrieval investigated, not enabled. [Stage 4](STAGE-4-GAMEPLAY.md) playable locally across four curated topics. [Stage 5 Field Guide](STAGE-5-FIELD-GUIDE.md) implemented and browser-tested locally.

[Stage 6 report](STAGE-6-READINESS.md): local browser RC 1.0.0-rc.1 checked. [Stage 7 private proof](STAGE-7-LABS.md) verified locally. Public gates remain open.

[Stage 7A preservation](STAGE-7A-PRESERVATION.md): paired local feature branches for the browser game and private Labs. No change to release scope, RC or production access.

[Stage 7B source handoff](STAGE-7B-SOURCE.md): the browser feature branch and private Labs have different destinations. The website integration stays local pending a verified private repository. A source branch is not a playable deployment.

## Stage 1: Consolidation and browser-first transition

**P0 | Complete locally | Foundation.** Depends on verified previews, the IBM Watson merge and the release worktree. Establish one maintainable source tree without losing history. Deliver browser modules, standalone and static builds, reproducible tests, CI configuration, Java reference and migration notes. Accept when both builds play full games in Chromium and WebKit, offline and mocked failure paths work, a live sample is recorded and Java passes without private inputs. Remote CI and publication are separate.

## Stage 2: Question generation and content quality

**P0 | First comparison and clarity follow-up implemented; quality gate open | Release scope.** Depends on Stage 1 parity. Improve readability, article relevance and difficulty without fabricating facts. Deliver a diverse revision-identified topic matrix, quality rubric, passage selection and rejection rules, duplicate and near-duplicate checks, reviewed aliases and normalization, and distinct difficulty policies. Reject trivial, ambiguous, excessively obscure or long answers; explain insufficient material. Accept when a predefined comparison reports before/after counts by level and topic including refusals, each accepted game has five distinct reconstructable clues with attribution, and unsuitable inputs show useful alternatives. No difficulty calibration claim from heuristics.

### Stage 2B: Clarity and repeated evidence

**P0 | Implemented locally; mixed evidence | Stage 3 held at that checkpoint.** Builds on the [Stage 2 baseline](STAGE-2-QUALITY.md). Preserve first games, reduce ambiguity on matched prompts and prevent repeated evidence in sequential play. Two comparisons completed; see [report](STAGE-2B-CLARITY.md). First-game coverage held in the final set and no passages repeated, but Hard ambiguity increased and follow-up availability fell. Before advancing, address unanchored Hard facts and missing referents, then require a fresh comparison with lower ambiguity overall, no Hard regression and explicit coverage and repeat counts.

### Stage 2C: Subject, time and short articles

**P0 | Implemented and evaluated locally | Depends on 2B.** Show article sections, prefer anchored Hard events and accept concise facts without reusing answers. On the [final fresh panel](STAGE-2C-CONTEXT.md), first starts held, short sequential coverage improved, matched overall and Hard ambiguity fell, and no normalized answers, prompts or passages repeated. Easy ambiguity and Medium time flags worsened slightly. Keep the broader quality gate open; these are assistant checks, not human approval.

### Stage 2D: Clarity across levels

**P0 | Implemented locally, partial result | Depends on 2C.** Prefer specific Easy events, retain dates on Medium statistics, reserve strong Hard candidates and block similar evidence across recent games. [Final comparison](STAGE-2D-CLARITY.md): Easy ambiguity 23 to 22/65, Medium time gaps 4 to 0/55, Hard subject gaps 1 to 4/45. Short sequential games held at 8/12 with no detected repeats. Hard failed its target in both orders. Assistant judgments only.

### Stage 2E: Identify the object, event or place

**P0 | Implemented locally, partial result | Depends on 2D.** Screen the visible Hard clue for missing context, prefer distinct answers on scarce pages. [Final comparison](STAGE-2E-REFERENTS.md): 45/48 starts, 44/48 sequential, short 8/9 sequential, all unchanged. No detected repeats. Hard ambiguity fell 20 to 19/70 and 23 to 22/75 Hard-first. Missing context held at 6/70 and 5/75. Assistant judgments only.

### Stage 2F: Complete clauses and subject relationships

**P0 | Implemented locally, partial result | Depends on 2E.** Check the main clause and visible antecedents. [Final comparison](STAGE-2F-CLAUSES.md): unchanged 69/72 starts and 57/72 sequential, short 7/12 sequential, no detected repeats. Hard ambiguity 16 to 15/75 and 28 to 27/115 Hard-first. Hard-first subject gaps fell 10 to 9/115 but sequential held at 6/75. Assistant review only. Stage 3 held.

### Stage 2G: Sentence boundaries and specific subjects

**P0 | Implemented locally, quality gate not met | Depends on 2F.** Preserve complete names and favor identifiable individuals without losing short games. [Two comparisons](STAGE-2G-SUBJECTS.md): final coverage retained 66/72 starts and 57/72 sequential games with no detected repeats. Sequential Hard subject gaps held at zero; Hard-first gaps rose from 2 to 3/110. Ambiguity rose by one in each order. Assistant review only.

### Stage 2H: Replacement quality, locations and names

**P0 | Implemented locally, partial result | Depends on 2G.** Replace open geographic blanks and incomplete personal references only when a stronger question fits. [Two fresh panels](STAGE-2H-REPLACEMENTS.md): no lost games or detected repeats. Final 63/72 starts, 54/72 sequential, short 6/15 sequential. One Hard-first swap reduced ambiguity from 31 to 30/105. No sequential swap. Missing subjects held at 6/75 sequential and 10/105 Hard-first. Assistant review only. Stage 3 held.

### Stage 2I: Reference detection and replacement availability

**P0 | Implemented locally, confirmation passed | Depends on 2H.** [Two separate comparisons](STAGE-2I-DETECTION.md) distinguish detection, eligible alternatives and actual swaps. First HOLD; confirmation PASS. Hard subject gaps fell 15 to 12/85 sequential and 16 to 13/105 Hard-first. Ambiguity fell by three in both. Unchanged 63/72 starts and 55/72 sequential; short 14/21 sequential. No detected repeats. Assistant judgments only. Recall remains low and the confirmation had no possessive flags.

## Stage 3: Computer opponent and retrieval intelligence

**P1 | Solar implemented and tested locally; custom opponent deferred.** [Stage 3 report](STAGE-3-INDEX.md): original picks preserved, Quick / Focused / Full get 4 / 8 / 10 correct across ten built-ins. Frozen external test: 6 / 7 / 9 correct out of 32. Two separate non-source-page probes each answered just one of 275 prompts correctly. Not player calibration.

**Scope and acceptance.** Depends on stable question sets and independent sources. Address the unbeatable built-in Index through transparent retrieval budgets or evidence policies, not random wrong guesses. Deliver opponent levels, uncertainty and abstention behavior, separated commitments and an independently authored evaluation with frozen splits, coverage, ranks and misses. Accept when player guesses and keys cannot affect retrieval inputs, repeat runs reproduce commitments and documented difficulty differences, and unsupported queries can abstain. Keep custom play solo unless independent retrieval excluding source sentences and keys proves credible.

## Stage 4: Gameplay expansion

**P2 | Core expansion verified locally | Not a launch dependency.** [Stage 4 evidence](STAGE-4-GAMEPLAY.md): World Landmarks, Wildlife and Orchestra join Solar. All three Index modes, 3/5/10 where supported, mixed draws, Daily Five, recent-history stats, streaks and three milestones. Pending independent editorial/play review. Permanent achievements, alternate scoring and new formats remain exploratory.

**Scope and acceptance.** Depends on Stages 2 and 3 for new content and opponent formats. Improve replayability with varied curated packs and configurable lengths. Explore daily challenges, streaks, achievements, personal statistics, alternate formats and scoring. Accept a selected addition only with enough distinct content, accurate progress, score, recovery, review and replay tests, including old five-clue saves. No commitment to every experiment.

## Stage 5: Visual design and user experience

**P1 | Field Guide implemented locally | Real device and accessibility checks pending.** [Stage 5 report](STAGE-5-FIELD-GUIDE.md): illustrated home and setup, offline and Wikipedia flows, help, pause/resume, evidence, history, review and downloads verified in both builds. Sound stays optional and deferred.

**Scope and acceptance.** Depends on the core modes, not optional expansions. Establish a distinctive identity aligned with Labs. Deliver clearer discovery, onboarding, difficulty, feedback, animations and results. Refine keyboard, responsive and accessible flows, reduced motion and optional sound preferences. Accept when complete play is usable at narrow and enlarged sizes, focus and status changes are checked, and supported device/reader gaps are explicitly recorded. Older Java evidence is not browser testing.

## Stage 6: Public release readiness

**P0 | Software RC verified locally; human, rights and hosting gates open | Required before publication.** Depends on settled gameplay and UI. Validate a production static build, external text handling, attribution, licenses, ownership and third-party notices. Check privacy, data retention, network failure, unavailable storage, performance, loading and target browser compatibility. Accept a fingerprinted, allowlisted build with documented checks, resolved distribution decisions and no secrets, private assets or need for a dedicated paid game server. Confirm site policies allow the intended Wikipedia requests and downloads.

## Stage 7: Treydmark Labs integration and launch

**P0 | Private integration and case-study draft verified; media and publication pending | Required for launch.** Depends on Stage 6 and access to the intended Labs branch. Integrate the static game privately. Prepare an engineering case study tracing coursework, restoration, server and browser architectures, a new gameplay demonstration, captions, screenshots, credits and project documentation. Accept after private production-like navigation, asset path, privacy and gameplay checks against the exact proposed cut and build. Explicit owner approval is required before deployment or publication.

## Stage 8A: opponent intelligence and transparency

**P1 | Local candidate, not released.** Depends on the RC.2 player and private review shell. Compare genuine errors and passes, keep prior scores stable, explain all modes after reveal and exercise standalone, nested and paired gameplay. [Checks and limitations](REPOSITORY_CONSOLIDATION.md#game-evolution). Fairness for real players remains uncalibrated.

## Stage 8B: more competition in the source notes

**P1 | Local RC.4 verified; human review pending.** Depends on 8A. [Two new illustrated topics](REPOSITORY_CONSOLIDATION.md#game-evolution), 20 clues, 32 source notes, six-topic mixed play and a 12-day Daily Five. Require the original 40 results unchanged, all-mode measurements with and without extra notes, traceable evidence and compatible saves. Next gate: observe real players comparing Quick and Focused on unseen questions. Full remains a tie-only benchmark.

## Stage 8C: history, geography and popular culture

**P1 | Private RC.5 verified; player review pending.** Builds on 8B. [U.S. documents, countries and films](REPOSITORY_CONSOLIDATION.md#game-evolution) add 30 clues and 48 notes. Keep the original 60 intact. Exercise each new question with all three opponents, including picks, passes, citations and replay. Mixed and Daily v4 reach all nine topics. No release authorization.

## Stage 8D: artists, television series and world leaders

**P1 | Local RC.6; human review pending.** Depends on 8C. [Three new illustrated topics](REPOSITORY_CONSOLIDATION.md#game-evolution), 30 clues, 48 notes and a 24-day Daily Five rotation. Require stable prior results, separate aliases and sources, mode-by-mode receipt checks, mixed play and recovery. Quick outscored Focused in Music, but not overall. Full still only allows a tie.

## Stage 8E: fresh matches and discovery

**P1 | Local RC.7; player feedback pending.** Depends on 8D. [Add depth before breadth](REPOSITORY_CONSOLIDATION.md#game-evolution): 40 additional prompts using existing notes. Require three non-overlapping five-clue games per expanded topic, a 32-day cycle, keyboard-accessible topic filters and exact history replay. Preserve opponent inputs and earlier games. Human fairness observations remain separate.

## Stage 8F: match guidance and replay progression

**P1 | Local RC.8; real-player fairness evaluation pending.** Builds on 8E. [Match guide](REPOSITORY_CONSOLIDATION.md#game-evolution) compares topic-level performance and uses recent local scores for optional suggestions. Keep all three modes, committed answers, scoring and previous receipts intact. Verify choices against all pools, mode switching, shorter fresh draws and original replay. No opponent tuning from synthetic scores.

## Stage 8G: independent source expansion

**P1 | Private RC.9 verified; generalization unresolved.** Builds on 8F. [416-note library](REPOSITORY_CONSOLIDATION.md#game-evolution), separate 305-item external probe, Full word variants and ordered pairs. Require mode-by-mode results, preserved old search scope, source credits, recovery and private Labs checks. Do not ship the aggressive Focused experiment. Full remains tie-only on authored material.

## Later enhancements

**P3 | Exploratory | No release commitment.** Depends on evidence of demand and separate design approval. Consider multiplayer, cross-device progress, authoritative competitive leaderboards, additional sources, semantic or advanced retrieval, optional server-backed or AI-assisted features. Accept an experiment only with a clear benefit over the local baseline, cost and data boundaries, tests and a rollback path. Competitive results require trusted scoring. Any hosting, assistance or paid service requires a separate decision.

## Stage 2 evaluation plan (first run completed)

1. Preselect a small matrix across science, people, places, arts, sports and ambiguous or short pages. Record IDs, revisions, extraction caveats, credits and permission limits. Keep live checks optional and use redistributable fixtures for CI.
2. Freeze all three levels before editing. Record failures and score prompts for single-answer clarity, natural wording, overly long spans, clue leakage, relevance, duplicates and acceptable variants. Separate automated flags, editorial judgments and actual participant evidence.
3. Fix one measured failure class at a time, starting with passage suitability and answer boundaries. Compare on both development and untouched examples; protect dates, numbers and entity distinctions. Defer opponent and design changes.

## Next decision

Next: investigate source evidence coverage and false guesses on development data, then freeze a topic-balanced, unseen external test before evaluating another search policy. Collect Quick versus Focused observations in RC.9 using the fresh opponent selector, including rejected aliases and subject familiarity. Compare Music with Television and World History before considering opponent changes. Broader international series, contemporary history and music beyond the Hall remain ideas, not commitments. Retain solo Wikipedia until independent evidence is adequate. Revisit real devices, spoken accessibility, media, rights and production integration before a new release.
