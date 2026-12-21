# Stage 2: custom question quality | 2026-12-21

**Local candidate verified; not a release or difficulty calibration.** Shorter, less fragmented prompts and improved date and numeric grading without losing games on the selected pages. Open-ended blanks remain a problem. Recommend one targeted follow-up before opponent work.

## Method

[Preselected pairs](../browser/quality/topics.json) cover planets, spaceflight, science, biographies, cities, music, sports, history, technology, ambiguous titles and small places. Purposive stress sample, not representative of Wikipedia traffic. For each pair the first article is development and the second held out. The three previously seen live examples belong to development. All 22 were captured before running the baseline, once per title, via English Wikipedia's [TextExtracts](https://www.mediawiki.org/wiki/Extension:TextExtracts) interface. [Manifest](../browser/quality/manifest.json) records page IDs, observed revisions, history links, timestamps and hashes. Revisions do not certify exact historical renders. Text from Wikipedia contributors under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), plain text only, capped at 90,000 UTF-16 units; citation markers and whitespace cleaned and one span blanked. Keep raw text and generated prompts private.

[Protocol](../browser/quality/PROTOCOL.md) and page membership fixed before scoring. Ran baseline on both splits; only development prompts and measurements inspected while editing. Retained frozen app, code, tests and evaluator before opening the holdout. No post-holdout tuning. All 66 article-level combinations included per version. **60/66 games per version**, ten per split per level, five clues each. Mercury and Phoenix disambiguations refused at all levels. Both small-place articles playable. No invalid packs, missing citations or reconstruction failures. No duplicate normalized answers within a game.

## Measurements

Each row compares Stage 1 → Stage 2 on **50 clues per level** or **150 per split**. Values count flagged clues, except mean character length and cross-level reused evidence occurrences. The indicators are mechanical proxies, not reviewed defect rates. The short-answer cap directly affects the long-answer measure.

| Split / level | Pronoun or joined answer | Dense | Long answer | Mean chars | No visible topic word | Reuse |
|---|---:|---:|---:|---:|---:|---:|
| Dev Easy | 9→0 | 21→3 | 0→0 | 6.34→6.78 | 24→4 | 0→0 |
| Dev Medium | 5→0 | 16→2 | 2→0 | 12.98→9.38 | 28→7 | 0→3 |
| Dev Hard | 21→0 | 27→2 | 30→0 | 26.20→8.00 | 37→10 | 6→5 |
| **Dev all** | **35→0** | **64→7** | **32→0** | **15.17→8.05** | **89→21** | **6→8** |
| Holdout Easy | 6→0 | 19→3 | 0→0 | 5.02→6.10 | 18→2 | 0→0 |
| Holdout Medium | 8→0 | 23→3 | 1→0 | 12.36→7.78 | 26→2 | 0→0 |
| Holdout Hard | 24→0 | 27→1 | 26→0 | 24.38→7.32 | 31→11 | 5→0 |
| **Holdout all** | **38→0** | **69→7** | **27→0** | **13.92→7.07** | **75→15** | **5→0** |

Maximum answer length: 60→18 dev and 61→22 holdout. No within-game near-duplicate pairs or literal answer exposures detected by either version. This is not proof of semantic uniqueness. All eight new development repeats came from Zzyzx; its Hard game reused five passages from earlier levels. Sparse articles can reuse facts **between**, never intentionally within, games. See the [per-topic and level reports](../browser/quality/results/) for all denominators and refusals.

**Grading.** In each version 300/300 canonical answers accepted and 0/300 with an extra alternative accepted. Compact grouped integer variants passed 8/8 before and 2/2 after. ISO date equivalents went from 0/29 to 9/9 dev and 0/20 to 5/5 holdout. Sign-reversed positive quantities or years wrongly accepted went from 31/31 to 0/30 dev and 44/44 to 0/36 holdout. Different generated questions mean different denominators. An additional paired check of the same 75 original numeric strings against both engines rejected 0/75 then 75/75 negatives, retaining 75/75 positives. No fuzzy names, guessed slash dates or surname expansion.

## Editorial checks, not human observations

First selected clue per available game, before shuffling, 30 per split per version. [Assistant ledger](../browser/quality/editorial.csv): A ambiguous/context missing, C wording or boundary, R tangential, S overly specific or obscure, - no flag, NA refusal. Multiple flags possible. One non-blinded assistant assessment, not independent fact-checking or participant feedback. The sample overrepresents high-ranked items.

| Sample | Any concern | A | C | R | S |
|---|---:|---:|---:|---:|---:|
| Dev before → after | 25→15 | 5→9 | 14→0 | 1→0 | 13→7 |
| Holdout before → after | 27→17 | 12→9 | 17→3 | 1→3 | 9→7 |

Development examples included multi-person lists in one blank, bibliographic fragments, a date with no identifiable event and a split organization name. Holdout concerns included an unspecified location in the reggae article, an empty pronunciation parenthesis, a vague age in plate tectonics and a tangential advertising detail in Monowi. **Ambiguity did not consistently improve.** Topic-word overlap also misses semantic drift. Do not use scores here as opponent accuracy or a claim that Hard is harder for people.

## Implementation and checks

- Exclude nested back matter, dangling context, unwieldy sentences, partial identifiers, ranges and name lists. Limit answers to 24 characters and four words. Favor topical cues, short spans and varied sections and types. Reject identical blank prompts and high evidence-set overlap (Jaccard ≥0.72); evaluator flags at ≥0.75. Easy prefers early facts; Medium favors names/dates; Hard weights later quantities and avoids section-hint leakage. Existing refusal choices retained.
- Add explicit dotted initials, apostrophe variants and equivalent month/date formats. Use literal numeric and ISO keys to preserve signs and decimals. Stored results are not rescored; new submissions use current grading. No change to Solar packs, Index, storage key, points, Java, media or operations.
- Node 24.14.1: 14/14 before, 21/21 after. One new organization test initially failed because the trailing name fragment was still eligible. Guarded both edges without weakening the test. Rebuilt both formats. Chromium 1280/320 and WebKit 390 built-in runs plus Chromium 1280 and WebKit 390 mocked custom flows passed on each output (10 scenarios). Three live Chromium games passed with citations and reload: Apollo 11, Saturn, Jazz. No new human, physical-device, speech, Java or remote CI run. No live model calls.

## Reproduction

From the repository root:

```sh
npm --prefix browser run quality
npm --prefix browser run build
npm --prefix browser test
npm --prefix browser run test:browser
npm --prefix browser run test:live
```

Only the final command above uses live Wikipedia. See [development](DEVELOPMENT.md) for Playwright setup. Summary reads recorded JSON and the ledger offline. For exact remeasurement on this machine, the ignored `private/stage2/` directory contains `articles/`, original `baseline/` scripts, the frozen candidate and prompt ledgers. Run `node browser/quality/evaluate.mjs baseline dev` or substitute `candidate` and/or `holdout`. The evaluator reads baseline from that directory and candidate from browser/src; it verifies every snapshot against the pinned manifest and writes local output only. Compare JSON with the archived reports and check their source hashes (engine, wiki, questions in order). Re-measurements of a changed candidate are regressions, not blind tests.

A fresh checkout can replay summaries and synthetic tests, not regenerate these exact extracts from live titles. For a **new** study in a separate clean workspace, preselect new topics, retain baseline scripts, then run `node browser/quality/capture.mjs` explicitly online. It resumes partial captures and won't overwrite a completed manifest. Assign a new manifest, protocol and hash pin before scoring; do not replace this record or claim this now-inspected set is unseen.

- Manifest SHA-256: `9cb385733c97d4b56f67b4f5e6783862d9a5583bdb543fc230568a338ae7baa6`
- Frozen evaluator: `33164cb1ff22221836f2e965e7dcca8c5e6905a0f4ed689b19bffc0de0f9f720`
- Standalone HTML: `63efd9416103a5b35d7f0f11c71789a85a79391acc6b34bd86fd85cb7f043e87`
- Static JS: `b8452207607334c35e4855b8f363b5d3acd9a2b6c9d8e08b38aaf39a3e2d41c2`
