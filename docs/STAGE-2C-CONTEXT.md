# Stage 2C: context and short articles

2026-12-21 | Browser only | Implemented locally; Stage 3 not started.

**Result:** Hard prompts needed less outside context on the final comparison. Short
articles provided two additional five-question games without repeated answer
keys, blanks or evidence. This is not a guarantee of unique facts or fully
self-contained questions. Easy and Medium still need attention before advancing.

## Changes

- Show a safe, non-answer section from the article before the hint, on reveal,
  in missed review and in downloads. Keep the blank reconstructable from its
  evidence and accept older saves without the extra field.
- Prefer named events and specific dates on Hard. Avoid orphan quotations,
  dangling subjects and clipped names. On larger pools (18+ distinct eligible
  sentences), softly reserve up to five deeper passages for harder play.
- Accept compact events and dated statistics. A census year may come from the
  enclosing census heading, not an adjacent paragraph or conflicting year.
- Block repeated number-substitution templates and recent answers for the same
  page, including grouped counts. This can exclude a different fact with the
  same answer. Refuse instead of padding. Explicit saved replay still works.
  No grading, scoring, Solar, Index, Java or storage key changes.

## Fresh comparisons

All three compare against the same patched [Stage 2B](STAGE-2B-CLARITY.md)
generator, not each other. Each panel used 16 preselected English Wikipedia
pages: nine broad topics, six small US places and one ambiguous title.
No substitutions; 102 distinct page IDs including 54 prior pages. Freeze the
candidate before inspecting new extracts or generated text. Each panel closed
after inspection; none is now unseen. Do not pool the three candidates.

| Panel and protocol | Independent starts /48 | Sequential games /48 | Short sequential | Matched ambiguity flags | Matched Hard flags |
| --- | --- | --- | --- | --- | --- |
| [Context](../browser/quality/context/PROTOCOL.md) | 33 to 33 | 25 to 29 | 2 to 6 /18 | 53 to 51 /125 | 15 to 13 /35 |
| [Subject](../browser/quality/subject/PROTOCOL.md) | 39 to 45 | 33 to 40 | 7 to 14 /18 | 53 to 49 /165 | 16 to 15 /45 |
| [Variety, final](../browser/quality/variety/PROTOCOL.md) | 42 to 42 | 33 to 35 | 7 to 9 /15 | 67 to 62 /165 | 18 to 12 /40 |

First pass: matched Hard missing subjects increased from 4 to 5, prompting
stricter filtering. Second: six cross-level answer repeats versus one, including
two duplicated census facts in different wording. That prompted the final
answer guard and an additional fresh comparison, not a rescore. No subsequent
generator tuning on the final data.

### Final panel

Each article was tried independently on each level and then in Easy, Medium,
Hard order with only successful prior games in history. Hard-first is separate,
not added to sequential totals. Matched means same page and level playable on
both sides, not identical clues. Short = non-disambiguation extract under
10,000 UTF-16 units (five pages here). First starts on short pages held at
12/15; sequential coverage for all six small places rose from 10 to 12/18.
Pawnee gained Hard and Cairo gained Medium. No games lost. Georgia (ambiguous)
and Walden (insufficient) refused all starts. Magnetism and Oatman stopped
after Easy; Disco, Bicycle and Cairo after Medium.

| Matched sample | Clues per version | Ambiguity | Missing subject | Missing time | Awkward/fragment |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 70 | 26 to 27 | 4 to 7 | 3 to 3 | 4 to 4 |
| Medium | 55 | 23 to 23 | 5 to 5 | 4 to 6 | 4 to 3 |
| Hard after earlier games | 40 | 18 to 12 | 5 to 0 | 4 to 2 | 3 to 3 |
| Hard first | 70 | 29 to 20 | 9 to 2 | 6 to 4 | 8 to 6 |

Across **all** sequential clues, ambiguity was 67/165 versus 63/175,
including 1/10 flags on newly playable questions. Within-page normalized
answer repeats fell from 3 to 0; no repeated normalized blanks or passages in
either run, no within-game near matches by the evaluator's 0.75 token Jaccard
rule. No invalid packs, sentence reconstruction, source link, literal answer
exposure, length or tested grading failures. The final 175 included 73 numeric
sign probes, two grouped numbers and ten full dates. Literal lack of topic
word overlap increased from 38/165 to 49/175 (38 to 40 matched); a section
can contextualize a statistic but cannot establish relevance by itself.

Assistant editorial review only: 270, 369 and 352 distinct visible prompts,
respectively, keyed by article and visible text, mixed across editions by hash.
Read title, type, section and prompt before keys; then check boundaries.
Section presence may disclose edition. Flags count occurrences: A includes
ambiguous completion/scope and S/T (missing subject/time); C denotes awkward
or clipped prose. These are judgments, not error probabilities, difficulty
calibration or independent human approval. Hard-first still had an unclear
pronoun in Disco and an unnamed prior advantage in Oatman. Two Bald eagle
statistics needed stronger time context. **Hold Stage 3** pending a targeted
check of those gaps and the Easy/Medium regressions on new pages. Keep custom
games solo. Do not infer opponent performance from question coverage.

## Verification and provenance

Node 24.14.1, ICU 78.2; assistance disabled. Baseline 27/27, final 33/33.
An early over-strict filter broke two existing cases; retained the tests and
made weak context a ranking penalty where appropriate. Fixed a report validator
that inadvertently required C. Initial restricted network capture required
network permission. No skipped pages.

From the repository root:

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality
npm --prefix browser run quality:clarity
npm --prefix browser run quality:context
```

Passed: portable and nested static builds, 10 browser scenarios (Chromium
1280/320 and WebKit 390 offline; Chromium 1280 and WebKit 390 fixture
topics on both builds), live Apollo 11 Easy, Saturn Medium and Jazz Hard
through five rounds with citation and completed reload. All offline
quality reports validated. No Java rerun, remote CI, human test, physical
device, or spoken-reader check. Local only.

The three panel folders contain topics, manifests with contributor links,
hashed game reports and editorial ledgers. [Final manifest](../browser/quality/variety/manifest.json)
and [ledger](../browser/quality/variety/editorial.csv). Wikipedia contributors,
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); English
TextExtracts capped at 90,000 UTF-16 units, normalized sentences with blanks.
Revision IDs observed alongside the extracts, not proof of exact revision
rendering. Live recapture is not reproduction. Extracts, full prompt text and
frozen scripts remain ignored under private/stage2c, stage2c-subject and
stage2c-variety. The offline summary validates stored evidence, not new
generation. With those inputs in an isolated copy, use
`node browser/quality/evaluate.mjs candidate holdout --variety` (or baseline;
--context and --subject for prior panels). This writes private reports.
Capture used `node browser/quality/capture.mjs --variety` or the matching
study flag; never overwrite old snapshots.

Final SHA-256 (source hashes also recorded in each report):

```text
130f9125bcba794db83f9279d9e72caf4f0430e3449686d375eb0a1b1affa5df  baseline questions.js
4c044c06a905253f9eacd192b04cd98dd1b2d91f301b22a192505f322d7406f6  final questions.js
8bc2d3d5ee6653efd6e019f7fa2ec9651a9d0796ccfbff811f04c9598944dda8  variety/manifest.json
19abdff6269cfd5d43f37cb83d2f0d940d4c1cf75b45f5a0c741a68de3cca927  Treydmark Trivia.html
da0f50a92b7c9be9ba8c22845539fb72392fc70ad25eca6c3fefd8b8adc346c5  site/game.js
```
