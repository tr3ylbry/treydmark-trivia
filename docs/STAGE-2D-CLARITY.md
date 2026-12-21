# Stage 2D: clarity across difficulty levels

2026-12-21 | Browser edition | **Partial result. Do not start Stage 3 yet.**

On the final 16-page comparison, Easy had one fewer ambiguous prompt. Medium
showed clearer time context, even when played first. Short-page coverage held
and no repeats were detected. Hard subject flags increased from one to four
in both orders. Overall ambiguity stayed at 60/165. These are **assistant
editorial judgments**, not player observations or difficulty calibration.

## What changed

- Easy prefers named events and dates to unspecified places and incomplete
  titles. Medium favors a visible year or an identifiable event whose date
  is requested. Reject floating time references and undated survey statistics.
- Filter pronouns behind introductory dates, fragmented endings and clipped
  percentage ranges. Favor identifiable subjects on Hard. With 15+ eligible
  sentences, lower the priority on earlier levels of the passages selected by
  a trial Hard game, without forbidding their use.
- Allow complete numbered road names, compact durations and classified counts.
  Reject evidence similar to that article's recent completed games (word-set
  Jaccard at least 0.72). Retain exact answer, numeric-template and passage
  checks, five-clue minimum and intentional replay. No changes to grading,
  saved formats, Solar, opponent, attribution or Java.

## Three closed comparisons

Each compared a different frozen generator with the same [2C baseline](STAGE-2C-CONTEXT.md).
Each had 16 preselected English Wikipedia pages, including six small places
and one ambiguous title. No substitutions. All 150 page IDs including the
102 prior ones were distinct. Each candidate was frozen before reading that
panel's extracts or generated questions. Do not pool editions. After
inspection each panel is regression material only.

| Protocol | Independent starts /48 | Sequential games /48 | Short sequential | Easy ambiguity | Medium time | Hard subject |
| --- | --- | --- | --- | --- | --- | --- |
| [Anchors](../browser/quality/anchors/PROTOCOL.md) | 42 to 42 | 38 to 39 | 5 to 6 /12 | 33 to 17 /70 | 3 to 4 /65 | 3 to 6 /55 |
| [Balance](../browser/quality/balance/PROTOCOL.md) | 45 to 45 | 40 to 42 | 8 to 10 /12 | 34 to 27 /75 | 1 to 0 /70 | 4 to 2 /55 |
| [History, final](../browser/quality/history/PROTOCOL.md) | 39 to 39 | 33 to 33 | 8 to 8 /12 | 23 to 22 /65 | 4 to 0 /55 | 1 to 4 /45 |

The first panel exposed weaker later games and prompted the reservation
change. In the second, Medium-first still had one floating measurement on
each side. An extra cross-level check found one similar pair in Taloga:
different census years and blanks, but near-identical prose. That prompted
the history guard. On a **development replay** of the preceding 134 pages
with the final generator, sequential availability matched 2C except for
Dover gaining Hard. The two extra Balance games did not survive that stricter
check. No post-inspection tuning on History.

### Final comparison

| Sample | Clues each | Ambiguous | Missing subject | Missing time | Awkward or clipped |
| --- | ---: | ---: | ---: | ---: | ---: |
| Easy | 65 | 23 to 22 | 4 to 3 | 2 to 2 | 7 to 4 |
| Medium after Easy | 55 | 23 to 22 | 4 to 4 | 4 to 0 | 2 to 5 |
| Hard after earlier games | 45 | 14 to 16 | 1 to 4 | 1 to 0 | 1 to 2 |
| Medium first | 65 | 28 to 25 | 4 to 4 | 5 to 1 | 2 to 5 |
| Hard first | 65 | 16 to 16 | 1 to 4 | 2 to 0 | 2 to 3 |

Matched means same page and difficulty playable in both editions, not
identical questions. Try Easy, Medium then Hard using completed games only.
Separately try each level from empty history; do not add independent starts
to sequential counts. No availability changes on History. Short means under
10,000 UTF-16 units excluding disambiguations: four pages, 12/12 starts and
8/12 sequential games. All six small places: 18/18 and 14/18. Sound, Baseball5
and Lincoln (disambiguation) gave no games. Telephone and Benson stopped
after Easy; Tolar and Loco stopped after Medium.

Final sequential checks found zero repeated normalized answers, blanks or
passages per page and zero near matches within or across games at the
evaluation threshold (0.75). This does not guarantee semantic variety.
Sentence reconstruction, revision links, literal exposure and grading probes
passed, including 84 numeric sign checks, one grouped count and three dates.
Dense flags rose 10 to 14; missing literal title overlap fell 58 to 56.
These mechanical flags do not establish readability or factual accuracy.

**Remaining failure:** a named person may not identify the object described.
Hard used a dangling pronoun in Rings of Saturn, a clipped screen credit in
Billie Holiday, and vague district and settlement references in Georgetown.
Next: test whether the visible article and section actually resolve the
object, work or place, rather than just rewarding a capitalized name. Require
a fresh comparison in both orders before Stage 3, protecting short-page
availability and the other levels. Avoid adding more topic-specific rules.

## Audit and reproduction

The assistant read 255, 289 and 233 distinct visible prompts respectively,
mixed across editions by hash without edition labels, hints or answers, then
checked the keys for answer boundaries. A includes unresolved scope and
multiple completions; S and T are subsets for subject and time; C may overlap.
Occurrences count in each applicable game. This is a small, non-independent
sample. No human review, Java rerun, remote CI, phone or spoken-reader tests.

See the final [manifest](../browser/quality/history/manifest.json),
[editorial ledger](../browser/quality/history/editorial.csv) and
[comparison](../browser/quality/history/candidate-holdout.json). Wikipedia
contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
page histories in each manifest. English TextExtracts capped at 90,000 UTF-16
units, whitespace normalized and spans blanked. Revision IDs were observed
alongside extracts, not proof of exact revision rendering.

Node 24.14.1, ICU 78.2. Baseline 33/33; final 41/41. One new Easy test
initially failed: a named park was penalized as an unspecified region. Fixed
the ranking without changing the assertion. Narrowed an overbroad railroad
filter that cost Funk a game. Both builds passed 10 local Chromium/WebKit
scenarios (1280/320/390 widths, offline and fixture modes, reload, citations,
history, replay and failures). Live Apollo 11 Easy, Saturn Medium and Jazz Hard
completed with revision links and reload. All four quality commands passed.

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality
npm --prefix browser run quality:clarity
npm --prefix browser run quality:context
npm --prefix browser run quality:anchors
```

The last command checks stored evidence, not current gameplay. The studies
use --anchors, --balance and --history. Local captures used
`node browser/quality/capture.mjs --history` or the corresponding flag.
Recapture cannot reproduce exact bytes. With the frozen private inputs in an
isolated copy, run `node browser/quality/evaluate.mjs baseline holdout --history`
and repeat with candidate. These write private reports. Snapshots, scripts
and full prompts remain ignored under private/stage2d, stage2d-balance and
stage2d-history. Source and snapshot hashes checked for all six reports.

Final SHA-256:

```text
4c044c06a905253f9eacd192b04cd98dd1b2d91f301b22a192505f322d7406f6  baseline questions.js
309b24ad609a8a7eec5f93c97b5540e564f9e83260d5b109abde85521f38b940  final questions.js
9edeeac5b93f47bcee95a6d0a71727a2c242f7a44567bf8ef898e3a25647d446  history/manifest.json
98cb3219a592f428d521cbdbe1d0b71bd4dcaacc236e2423ec608a1b8a774933  Treydmark Trivia.html
cf888c854859ba12f736b11031f2e9ae33797ac466d77b1018856c2ff5e374c5  site/game.js
```
