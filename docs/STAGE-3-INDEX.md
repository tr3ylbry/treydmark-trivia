# Stage 3: You vs. the Index

2026-12-21 | Browser only | Solar implemented locally. Custom opponent not enabled.

## What changed

Choose the clue pack and the Index separately. All modes search the same
13 original notes. Quick uses the first two distinct searchable terms;
Focused (new-game default) uses four. Full keeps the original algorithm:
all terms and a 0.35-weight hint even when closed. The limits apply after
folding, stop-word removal, suffix handling and deduplication. No adaptive
handicap, randomness or access to the grading key. A weak score (<3) or
close lead (<0.6) means a pass, explained after scoring. A guess is still
graded independently for 100 or zero points. Actual retrieval and the
author's support stay separate. No passage is attributed to a pass.

| Mode | Warm-up | Standard | Effect on these particular clues |
| --- | ---: | ---: | --- |
| Quick | 1/5 | 3/5 | 6 passes |
| Focused | 4/5 | 4/5 | 2 passes |
| Full | 5/5 | 5/5 | No passes |

All non-passes here were right. Quick and Focused permit wins on both
packs; Full remains tie-only here. Differences depend on phrasing and pack,
not calibrated player skill. Order shuffles, not the policy. Reloading an
open clue deterministically recommits; finished answers are not recalculated.
The selected policy follows history, replay and JSON export. Legacy Solar
states without a mode use Full; existing custom quizzes are still solo.

## Independent wording, not verified facts

[OpenTriviaQA](https://github.com/uberspot/OpenTriviaQA/tree/dcc1cdf36c2985ed5c849d1f2265c5041ffcdfb9)
by uberspot and contributors is an external compilation. Individual authors
and item provenance are uncertain. See the [upstream description](https://github.com/uberspot/OpenTriviaQA/blob/dcc1cdf36c2985ed5c849d1f2265c5041ffcdfb9/README.md)
and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
Local evaluation only: select, deduplicate, strip choices, retain original
prompt text, normalize supplied labels and split. No rewriting or generated
questions. Do not use as an approved content pack. Some entries are dated,
dubious or depend on distractors, notably moon-count and life claims.
**Results measure agreement with the supplied labels, not scientific truth.**

[Protocol and development amendment](../browser/quality/index/PROTOCOL.md)
and [preparer](../browser/quality/index/prepare.mjs): seven categories,
first occurrence of each normalized prompt with a listed object as its
label. 67 matches, [13 exclusions](../browser/quality/index/exclusions.json),
54 retained. Per answer, sort by prompt digest and assign every third to
development starting with the first, singletons to test. Labels never enter
the query. Same 13 notes, no hints for external prompts. A covered label
means a matching **title**, not necessarily an answerable fact.

Original search measured before code changes (61 tests passed). Full pick
hashes match the original across both packs and splits. Explored shorter
passages on built-ins and dev, then fixed two/four query limits before
testing them. The original aggregate baseline and wording were already
seen; similar prompts and target names cross splits. Not a blind benchmark.
Do not tune on or reuse this test as unseen. No transfer to Java/Lucene.

| Set | Mode | Correct | Wrong | Weak / close passes | Hit@5 | MRR@5 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Dev, 18/22 covered | Quick | 1/22 | 4 | 17 / 0 | 4/22 | .1591 |
| | Focused | 2/22 | 9 | 11 / 0 | 5/22 | .1742 |
| | Full | 4/22 | 8 | 6 / 4 | 8/22 | .2879 |
| Test, 26/32 covered | Quick | 6/32 | 5 | 21 / 0 | 8/32 | .2109 |
| | Focused | 7/32 | 8 | 16 / 1 | 8/32 | .2500 |
| | Full | 9/32 | 11 | 8 / 4 | 13/32 | .3464 |

Correct counts actual commitments; ranking measures positive scores before
abstention, worst rank for ties. Missing, zero-score or below-cutoff answers
contribute zero reciprocal rank. All denominators retain uncovered cases.
Full on test: six unavailable titles (two wrong, four passes), 26 covered
(nine right, nine wrong, eight passes). Seven of those nine wrong guesses
were Jupiter. For example science-technology:405 mentions red and the solar
system; generic word overlap can outweigh a better answer. A valid title is
not proof of factual support. These small samples cannot establish fairness.

## Why custom remains solo

Two offline probes used the same 275 sequential prompts (including 73 years)
from [2I confirmation](STAGE-2I-DETECTION.md). Reused data, not fresh test
evidence. Search sees only title, section, prompt and type. Exclude all
24 quiz pages by title and ID, skip sentences matching at least 70% of
distinct visible prompt words. This screen cannot exclude every paraphrase.
Require three non-topic terms and a unique top score. Try only four-digit
years with one distinct unseen year in that sentence. Score afterward.
No quiz evidence, guesses, answer labels or generated options in search.

| Research pool | Sentences | Unique result | Literal key present in result | Year guesses | Correct |
| --- | ---: | ---: | ---: | ---: | ---: |
| 324 older pages through 2H | 20,183 | 93/275 | 3/93 | 12/73 | 1/275 |
| 88 related introductions | 687 | 37/275 | 4/37 | 3/73 | 1/275 |

The second probe followed the first, using separate title-only Wikipedia
searches for 21 played topics, up to five retained pages each. An initial
busy response stopped capture. Resumed more slowly from saved inputs;
History of video games and Chimpanzee still returned busy and stayed in
the denominator. No such traffic in the player. Literal occurrence is
not support; a matched year might be coincidence. Sparse results and
narrow extraction do not justify competition. Future work needs better
independent passage coverage, extraction by answer type and new test
topics with evidence review, not access to the generation sentence.

Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
[Related metadata and histories](../browser/quality/index/related.json);
older histories in the manifests indexed via [studies](../browser/quality/studies.mjs).
Extracts truncated and segmented for local comparison only. Revision IDs
observed during capture do not prove exact rendered text. No external
questions, answers, research code or extracts added to browser assets.

## Reproduce

Node 24.14.1, from repository root. No new dependencies. Set
`CLUELAB_ASSISTANCE_ENABLED=false`. See [development](DEVELOPMENT.md)
for browser installation and the optional public question download.

```sh
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality:index
npm --prefix browser run quality:custom
npm --prefix browser run quality:detection
```

The two Stage 3 quality commands replay [Solar results](../browser/quality/index/results.json)
and [older](../browser/quality/index/custom.json) and [related](../browser/quality/index/custom-related.json)
research outputs. Solar replay needs the pinned files in private/index-v1;
custom replay also requires the matching private Stage 2 snapshots, 2I
prompt ledger and related captures. The research-only related.mjs capture
uses live Wikipedia; recapture cannot guarantee the same bytes. Files
stay ignored. Routine tests check the frozen ledger offline without them.

Local verification: 67/67 tests, both builds, ten Chromium/WebKit scenarios
on file and nested site at 1280/320/390 CSS pixels, keyboard, all three
policies, recovery, history, replay, full-mode download, evidence and
passes, outage fallback. Live Apollo 11 Easy, Saturn Medium and Jazz Hard
completed with reloads and revision links. Both research replays matched;
2I consistency check preserved original HOLD and confirmation PASS.
A two-document unit fixture scored below threshold; added a neutral third
document, no scorer change. A test observer was reset by reload; reinstalled
it after navigation and checked subsequent searches. No Java rerun,
remote CI, physical phone, spoken-reader check, human calibration or launch.

SHA-256 (see also [question manifest](../browser/quality/index/manifest.json)):

```text
2271cc90dad24eff0d0763e10cb25cbc830e4e9616af5c8503675ab0d575d266  original retrieval.js
800fc068ce323bc07782a09eba2968fe5a2783817d0876ba9056660885f3a330  Stage 3 retrieval.js
cd3416b9d44c5c396cbf07adf2e5a5c737981379c2b48bc4eb9a7dae7180ef32  index/manifest.json
8268007aeab21e13550106e96403998f17d5a16365f2bbb2710a29d356b2dd68  Treydmark Trivia.html
6eab721e40cb1ab7ecdb4fd82e5e75c5eb7294bb5e7c925a4c9bd3e49939a700  site/game.js
```
