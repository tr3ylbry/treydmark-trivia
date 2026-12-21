# Stage 2E: identifying what a Hard clue refers to

2026-12-21 | Browser custom games | **Partial result. Stage 3 remains on hold.**

The final build removed the previously identified Hard examples on replay
without losing games. On unseen pages it improved broader ambiguity by just
one prompt in each play order. **Missing context did not decrease.** These
are assistant judgments, not playtesting or calibration.

## Implementation

- Check the text left after blanking the answer. A date or a named person
  does not by itself identify a work, event, district or destination. Reject
  several unresolved pronouns, incomplete credits, relative locations and
  generic references. A title, specific visible section or local mention
  can identify an object. For example, "the district" can work under
  "North Mining District", but not simply "History".
- Apply checks to the actual Hard pool, not the earlier levels' trial
  reservations. Allow a narrow class of origin-place questions. If a shared
  year crowds out another fact, try one more selection in order of answer
  scarcity. No relaxed repeat, history or five-question rules. No changes
  to grading, hints, evidence, storage, Solar, opponent or Java.
- Development checks caught overly broad filters for named bridges and
  recording credits. A later comparison filter cost Funk, Nebraska its
  sequential Hard game because a census mentioned other races. Narrowed
  that check, added a census regression and retained the distinctness tests.
  Replayed 182 prior page IDs (skip disambiguations) with final versus 2D:
  no lost games; Intercourse, Pennsylvania gained Hard. Easy and Medium
  packs matched in both orders. None of the 18 flagged Hard occurrences
  across the final 2D and first two 2E panels recurred verbatim. This is
  regression evidence only: it does not clear the replacements.

## Frozen comparisons

Each panel had 16 preselected English Wikipedia pages, including six small
places and one disambiguation. No substitutions. All 198 page IDs including
150 earlier ones were distinct. Compare each version with [2D](STAGE-2D-CLARITY.md)
on identical captures. The exploratory second panel used the same initial
candidate after the first neutral result. Both panels were then closed.
A second version checked additional unnamed works, comparisons, events and
lone surnames. It was frozen before opening the final panel. No pooling or
post-final tuning. All three panels are now inspected.

| Panel (protocol) | Starts /48 | Sequential /48 | Short starts; sequential | Hard missing context | Hard-first missing context | Hard ambiguity; Hard-first |
| --- | --- | --- | --- | --- | --- | --- |
| [Referents](../browser/quality/referents/PROTOCOL.md) | 42 | 37 | 9; 7 /12 | 2/55 | 1/70 | 8/55; 11/70 |
| [Objects](../browser/quality/objects/PROTOCOL.md) | 42 | 41 | 6; 6 /9 | 3/65 | 4/70 | 11/65; 16/70 |
| [Specificity, final](../browser/quality/specificity/PROTOCOL.md) | 45 | 44 | 9; 8 /9 | 6/70 | 5/75 | 20 to 19/70; 23 to 22/75 |

Single numbers are unchanged from 2D. No page/level losses or gains within
any paired panel. Starts are independent; sequential means Easy, Medium,
Hard carrying only completed games. Short means under 10,000 UTF-16 units,
excluding disambiguations. Small-place sequential games: 13, 15, 17 of 18.
In the final set Hamilton was ambiguous and Luling lacked a fifth eligible
Hard fact after both earlier games. No repeated normalized keys, blanks,
passages or near pairs detected within games or across sequential levels
on the same page (evaluation word-set Jaccard >= 0.75). No measured exposure,
citation, reconstruction or grading probe failures. This does not exclude
semantic repetition or missing aliases.

Read 206, 219 and 233 distinct prompts respectively across all levels,
mixed by hash with title, type and shown section before checking answers.
Objects expanded the planned Hard reading to all levels for consistency.
Count occurrences per order. A = ambiguous scope, alternatives, boundaries
or missing context; S (subject) and T (time) are subsets. C = awkward or
fragmentary. Easy and both Medium orders retained identical prompt IDs.
Final sequential A: 66 to 65/220, C: 10 to 9. Only **one** sequential Hard
selection and **two** independent Hard selections changed. A photography
fragment disappeared, but the same six unresolved cases survived: an unnamed
musical style, a clipped curling history, an unexplained reference in a
pyramid description, an unidentified use of a technology, an unspecified
ban and an unnamed war. A small, correlated sample, not a general improvement.

**Next:** test for a complete main clause and an identifiable subject for
each action (including possessives and relative time). Distinguish pronouns
from clause connectors such as "discovered that". Prefer fully specified
alternatives over expanding a word blacklist. On new pages require fewer
Hard S flags in both orders (or hold zero), no increase in A, no lost games
and no repeats before starting opponent work.

## Verification and reproduction

Node 24.14.1 / ICU 78.2. Before 41/41, first candidate 44/44, final 46/46.
Both candidates passed the 10 standalone/static Chromium and WebKit checks
(1280/320/390 CSS pixels; offline, keyboard, scoring, history, recovery,
attribution, review, replay and lookup failures) and live five-clue Apollo 11
Easy, Saturn Medium and Jazz Hard games with revision links and reload.
No physical device, spoken reader, human study, Java or remote CI rerun.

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
npm --prefix browser run quality:referents
```

All five offline quality reports passed consistency checks, not editorial
approval. See final [manifest](../browser/quality/specificity/manifest.json),
[ledger](../browser/quality/specificity/editorial.csv), [baseline](../browser/quality/specificity/baseline-holdout.json)
and [candidate](../browser/quality/specificity/candidate-holdout.json).
[Study pins](../browser/quality/studies.mjs) bind scripts and manifests.
The network capture command was `node browser/quality/capture.mjs --specificity`
(also --referents, --objects). Recapture is not byte reproducible. With
frozen private inputs in an isolated copy run
`node browser/quality/evaluate.mjs baseline holdout --specificity` then
repeat with candidate; this writes private reports. Raw captures, scripts
and prompts stay under ignored private/stage2e, stage2e-objects and stage2e-final.
Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
histories in each manifest. TextExtracts capped at 90,000 UTF-16 units;
whitespace normalized, spans blanked. Observed revision IDs are not proof
of exact revision rendering.

Final SHA-256:

```text
309b24ad609a8a7eec5f93c97b5540e564f9e83260d5b109abde85521f38b940  2D questions.js
928b9b9911ebe33c777d6c901a4a28c90b94c9de026db7bd2880cd3b93868348  initial 2E questions.js
317b82bff9edc77f53da9d87112efb6f8ad3c965f6b63b06426e727820b12f48  final questions.js
8fe40dc33f7ab6f2241fa16899b6cacf746a5c6b1b60fa71415361eae1ff4fe8  specificity/manifest.json
cc986129c24440777dd431d03edef104763b7dd80ac2a7dd32b285f7a8003390  Treydmark Trivia.html
2140d1280969da3561d54f4adc31191699c09c7ee237fbafbd4d188893f25696  site/game.js
```
