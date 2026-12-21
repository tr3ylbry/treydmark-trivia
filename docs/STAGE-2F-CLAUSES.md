# Stage 2F: complete clauses and subject relationships

2026-12-21 | Browser edition | **Partial result. Stage 3 not started.**

The final generator retained every available game on the fresh comparison
and reduced Hard ambiguity by one prompt in each order. Missing subject
context improved only when Hard was played first. The [predeclared rule](../browser/quality/clauses/PROTOCOL.md)
required improvement in both orders or holding zero. These are assistant
editorial judgments, not human feedback or calibration.

## Implementation and regressions

Hard checks the visible main clause separately from parentheticals, initial
subordinate clauses and trailing modifiers. A verb in a relative clause
alone cannot make a fragment complete. It distinguishes a connector such
as "discovered that" from a missing object, checks for local evidence of
what a possessive refers to and looks for events named in the sentence,
title or shown section. Uncertain subjects and partial names get a ranking
penalty, not a blanket ban. If preferences leave fewer than five facts,
retry the same screened pool in its previous order, retaining all history,
duplicate and answer constraints. This is a heuristic, not a full parser.

- Initial development rejected some complete compound subjects, "took place",
  a census aside and a fire identified by what it destroyed. Fixed those
  cases without changing earlier assertions. A new positive test caught an
  overstrict possessive check when the object was already named.
- The first fresh panel exposed broader ambiguity from aggressive reranking
  and a lost Gospel music first start. The rejected song-title fragment only
  had a verb inside parentheses. Retain that rejection. Instead, allow a
  named organization's founding sentence with a linked "which in turn"
  clause. Check the connector without altering the cited sentence. Narrow
  the ranking change. The first panel was closed before this revision.
- Development replay with the final revision across the preceding 222 IDs
  (skip disambiguations): no start or follow-up losses, Gospel music restored,
  Easy and Medium unchanged. All 11 previously flagged Hard occurrences
  from [2E](STAGE-2E-REFERENTS.md) were absent verbatim. This is regression
  evidence, not a new judgment on the replacements.
- No change to scoring, aliases, opponent, saved data, curated packs or Java.

## Two separate comparisons

Each panel: 24 preselected English Wikipedia titles, including six small
places and one ambiguous title. All 246 IDs across studies distinct. Same
2E baseline and snapshots within each pair, candidates frozen before
opening their panel. No substitution, pooling or tuning on the final panel.

| Measure (2E to candidate) | [Clauses, initial](../browser/quality/clauses/PROTOCOL.md) | [Relations, final](../browser/quality/relations/PROTOCOL.md) |
| --- | --- | --- |
| Independent starts /72 | 69 to 68 | 69 to 69 |
| Sequential games /72 | 57 to 57 | 57 to 57 |
| Short starts; sequential /12 | 12; 8 unchanged | 12; 7 unchanged |
| Six small places, sequential /18 | 14 unchanged | 13 unchanged |
| Hard subject gaps | 4 to 3 /80 | 6 to 6 /75 |
| Hard-first subject gaps, matched | 7 to 6 /110 | 10 to 9 /115 |
| Hard ambiguity | 18 to 21 /80 | 16 to 15 /75 |
| Hard-first ambiguity, matched | 26 to 30 /110 | 28 to 27 /115 |
| Sequential ambiguity, all levels | 94 to 97 /285 | 91 to 90 /285 |

Independent starts ignore history. Sequential means Easy, Medium, Hard,
carrying successful games only. Hard-first is the same first-start check
reported separately, not an additional lost game. Including the unmatched
initial Gospel music game, initial Hard-first ambiguity was 28/115 to
30/110 and subject gaps 7/115 to 6/110. Short means under 10,000 UTF-16 units
excluding disambiguations. In the final panel Hudson was disambiguation;
23 Easy, 19 Medium and 15 Hard sequential games played. No individual losses.
Easy, Medium and Medium-first prompt IDs matched across both comparisons.

No detected repeated normalized keys, blanks, passages, or near pairs
within games or across sequential levels per article (word-set Jaccard
at least 0.75). No measured answer exposure, evidence reconstruction,
citation or grading probe failures. This does not guarantee semantic
uniqueness, valid Wikipedia claims or coverage of legitimate answer aliases.

The assistant reviewed 348 and 326 distinct visible prompts respectively,
mixed by hash across both editions with title, section and answer type
before checking keys. A = ambiguous boundary, scope, context or alternative;
S/T = subject/time subsets; C = awkward or incomplete. Count occurrences
per order. Only four sequential Hard and eight Hard-first prompt IDs were
new in the final comparison. Sequential Hard C held at 6/75 and T fell
from 2 to 1/75. Small correlated differences are not broad quality claims.

## Remaining work

All six final sequential S cases persisted: an unstated collision scenario
(Moons of Jupiter), an unnamed word (History of mathematics), a missing
discipline (Speed skating), a clipped initial and an unidentified individual
(Gray whale), and a truncated institution name (Wrangell). Next, test
sentence splitting around initials and abbreviations, then require visible
identification of the individual or term, not just its class. Check
replacement quality on scarce pages. Keep custom play solo. Both panels
are now regression material. Require another independent comparison under
the same gate before opponent changes.

## Reproduction

Node 24.14.1. Unit tests 46/46 before, 48/48 initial, 49/49 final. Both
candidates passed 10 standalone/static Chromium and WebKit scenarios
(1280/320/390 CSS pixels, offline, keyboard, scoring, review, history,
replay, lookup errors and attribution) and live Apollo 11 Easy, Saturn
Medium and Jazz Hard games with revision links and completed reloads.
No physical phone, spoken reader, human study, remote CI or Java rerun.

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
npm --prefix browser run quality:clauses
```

All six offline checks passed report consistency. The last prints both
study decisions separately: HOLD and HOLD. See [pins](../browser/quality/studies.mjs),
final [manifest](../browser/quality/relations/manifest.json),
[ledger](../browser/quality/relations/editorial.csv),
[baseline](../browser/quality/relations/baseline-holdout.json) and
[candidate](../browser/quality/relations/candidate-holdout.json).
Network capture used `node browser/quality/capture.mjs --relations`
(and --clauses). Recapture cannot reproduce exact bytes. With frozen
private inputs in an isolated copy run
`node browser/quality/evaluate.mjs baseline holdout --relations` then
repeat with candidate. Snapshots, scripts and full prompts are ignored
under private/stage2f and private/stage2f-final. Wikipedia contributors,
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); history links
in manifests. TextExtracts capped at 90,000 UTF-16 units, normalized spaces,
spans blanked. Observed revision metadata does not prove exact rendering.

Final SHA-256:

```text
bced9ed2b780936123ab4316b3a2205560f20e8b037f5ff54318eb2a7bdd765f  questions.js
7aae5d9f032e23910cbb14baaddc3b2facb09e9b41252be56e0880202b5c23fa  relations/manifest.json
50382dd6130c39ee9d69f33ad80d19e33a5d552c9ac8c270a0675fe8f89bda3f  Treydmark Trivia.html
d8d4a23f838960340714edbe4a7024d564e869de3d785753041f3ee9699068f3  site/game.js
```
