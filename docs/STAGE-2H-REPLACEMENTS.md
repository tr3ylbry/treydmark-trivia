# Stage 2H: Replacement selection, geography and personal references

2026-12-21 | Browser edition | **Partial result. Stage 3 held.**

Hard keeps its five-question selection and attempts individual swaps.
No games were lost and no repeats were detected. Ambiguity dropped slightly
but missing subject references did not. These are assistant judgments,
not human playtests, factual verification or difficulty calibration.

## Changes

- Flag location blanks that leave the scale open (for example, the coast
  of an unspecified area). Keep clearer frames like "the state of ...".
  Check lone actors, possessives and incomplete personal credits against
  visible title and section context. These are heuristics, not entity linking.
- Only after selecting five Hard clues, take the first eligible
  replacement from the existing ranking. Prefer repairs to unidentified subjects over locations.
  The final revision requires a different sentence, not just a different
  blank. Check the other four clues, including previous swaps, for evidence
  overlap, templates, blanks and answers. Do not reuse played evidence or
  keys. If no alternative qualifies, preserve the original slot.
- First comparison closed before revising the detector to cover embedded
  subjects, passive credits and unspecified objects. Replayed the preceding
  318 IDs excluding disambiguations: 859 independent and 750 sequential
  games, including 187 and 133 short respectively, unchanged page by page.
  Hard differed on 23 pages. Easy and Medium outputs were identical.
  For example the 2G bridge surname and fossil coast prompts were replaced
  in development. This is not an unseen comparison.
- No opponent, Java, scoring, storage, alias or curated content changes.
  Custom games remain solo. Neither previous evaluations nor saves changed.

## Fresh Wikipedia comparisons

Each panel compared the same final [2G](STAGE-2G-SUBJECTS.md) baseline
to a candidate frozen before opening its 24 preselected English Wikipedia
extracts. Six small places and one ambiguous title per panel. All 342 IDs
across studies distinct. No substitution, pooling or confirmation tuning.
Both sets are now regression material.

| Metric, 2G to candidate | [Replacements, initial](../browser/quality/replacements/PROTOCOL.md) | [Actors, final](../browser/quality/actors/PROTOCOL.md) |
| --- | --- | --- |
| Independent starts /72 | 69 unchanged | 63 unchanged |
| Sequential games /72 | 62 unchanged | 54 unchanged |
| Short starts; sequential | 12; 10 /12 unchanged | 9; 6 /15 unchanged |
| Six small places, sequential /18 | 16 unchanged | 12 unchanged |
| Hard ambiguity, sequential | 20 to 19 /90 | 20 to 20 /75 |
| Hard ambiguity, first | 29 to 28 /115 | 31 to 30 /105 |
| Hard subject gaps, sequential | 8 to 8 /90 | 6 to 6 /75 |
| Hard subject gaps, first | 9 to 9 /115 | 10 to 10 /105 |
| Swaps, sequential; first | 1; 1 | 0; 1 |
| [Stage 3 rule](../browser/quality/clauses/PROTOCOL.md) | HOLD: both subject counts | HOLD: both subject counts |

Independent starts have no history. Sequential means Easy, Medium, Hard
carrying completed levels only. Short means under 10,000 UTF-16 units,
excluding disambiguations. Adams, then Taylor, Plymouth and Girl with a
Pearl Earring produced no games. All individual availability and Easy,
Medium and Medium-first prompt controls matched. No detected repeats of
passages, blanks or answer keys, or near pairs (word-set Jaccard at least
0.75) within games or across sequential levels per article. No measured
exposure, reconstruction, citation or grading probe failures. This cannot
rule out semantic duplicates or missing legitimate aliases.

Assistant reviewed 347 and 305 distinct prompts mixed by hash across
editions with visible article title, section and type before checking keys.
A = ambiguity in boundary, scope, context or alternatives; S/T = subject
and time subsets; C = fragment or awkward. Counts overlap across orders.

In the first set the same ambiguous Manchester location gave way to a
dated station closure in both orders. The final set replaced an abbreviated
film distributor with a named photographer in Hard-first only. Each swap
removed one A and introduced none. The final set therefore does **not**
demonstrate a general improvement in geographic or personal context.

A read-only diagnostic on the frozen confirmation rows found that none
of the 6 sequential or 10 Hard-first S occurrences even triggered the swap
detector. Examples include an unspecified marriage partner, a previously
mentioned landmark and a possessive surname within a clause. No conclusion
about alternative availability follows from that. The review also saw
sensitive historical wording and flattened scientific notation in the
initial panel. Do not assume arbitrary extracts are publication-ready.

**Next: 2I.** Evaluate detection separately from substitution: compare
visible antecedents against known good and incomplete examples, record
false positives, then measure how often a better unused fact exists.
Keep the same gate on fresh articles: fewer subject gaps or hold zero in
both orders without increased ambiguity, lost coverage or repeats, with
unchanged controls and passing checks.

## Verification and reproduction

Node 24.14.1. Baseline 53/53 unit tests. Two new fixture failures
(cross-realm array equality and a heading that changed section diversity)
were corrected by comparing host arrays and keeping section grouping
constant. Initial and final 56/56. Both revisions passed ten standalone
and static Chromium/WebKit scenarios (1280/320/390 CSS pixels, keyboard,
offline, scoring, reload, review, history, replay, attribution, failures)
and three live games (Apollo 11 Easy, Saturn Medium, Jazz Hard) including
revision links and completed reloads. No physical device, screen reader,
human study, Java rerun or remote CI. All eight offline report commands
passed consistency, not necessarily the editorial rule.

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality:replacements
```

[Script pins](../browser/quality/studies.mjs), [initial ledger](../browser/quality/replacements/editorial.csv),
[final ledger](../browser/quality/actors/editorial.csv) and adjacent baseline
and candidate reports support offline review. Capture used
`node browser/quality/capture.mjs --replacements` then separately
`--actors`. Live recapture changes bytes. With matching frozen inputs in
an isolated copy, run `node browser/quality/evaluate.mjs baseline holdout --actors`
and repeat with candidate; use --replacements for the first panel. Source
snapshots, scripts and full prompts stay ignored under private/stage2h
and private/stage2h-final. English Wikipedia contributors,
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/); history
links in [initial](../browser/quality/replacements/manifest.json) and
[final](../browser/quality/actors/manifest.json) manifests. TextExtracts
capped at 90,000 UTF-16 units, whitespace normalized and spans blanked.
Observed revision IDs are not proof of exact rendering.

Final SHA-256:

```text
8c9e14348a946458fc706d59ff5158f3346f809b44192ef4ebe1629bef9bd1c7  questions.js
c2ab994a1423708c316a68d22575d4c90b6ba10479d264c09db30c177d3087aa  actors/manifest.json
31b796381855ff8016c5b2fc23cd964a34a8c97c1f38d1fa5d09e3e0d9b52a32  Treydmark Trivia.html
cc2b5ad5d280bdc5d3131906cb1324e9a58a1b876673828674cb36f1cb4aca24  site/game.js
```
