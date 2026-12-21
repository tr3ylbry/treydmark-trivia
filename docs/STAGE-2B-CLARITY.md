# Stage 2B: clearer custom questions | 2026-12-21

**Local implementation, mixed results. Stage 3 remains on hold.** [Run the game](DEVELOPMENT.md). No Solar, Index, scoring, Java, paid service or hosting changes.

## What changed

The heading names the answer format. The blank still reconstructs the exact cleaned evidence. Prefer dated facts and identifiable events, and reject conflicting completions of the same normalized blank among eligible candidates. Filter list slots, unclear references, broken quotations, undated demographic numbers and partial names. Short dated population statements can now provide evidence. Easy does not give away single digits. Medium offers format guidance. Hard retains section hints.

A fresh search uses the last ten completed games already held by the player, not guesses or scores. For the same page ID, even across revisions, skip normalized previous prompts and sentences, including different blanks in the same sentence. Prefer different answers; a new fact can have the same answer. With no relevant history, prefer distinct levels but do not assume another level was played. If five eligible clues cannot be selected, offer another article or explicit replay via Previous games. Play again intentionally shuffles a saved quiz, not new material. Expired history, lost storage, a different browser or a rephrased sentence can reintroduce facts. No semantic uniqueness guarantee.

## Two experiments

Original [Stage 2](STAGE-2-QUALITY.md) generator versus each candidate, with a new set each time. Captured 32 new English Wikipedia pages with no page ID overlap across all 54 pages. Each 16-page set has nine subject examples, six small-place stress cases (not a size cutoff) and one ambiguous term. No substitutions. Each candidate, tests and evaluator were frozen before inspecting that set. No tuning the final selection on the second set. Both sets are now regression material only.

[First protocol](../browser/quality/clarity/PROTOCOL.md) and [manifest](../browser/quality/clarity/manifest.json); [second protocol](../browser/quality/confirm/PROTOCOL.md) and [manifest](../browser/quality/confirm/manifest.json). Contributors and history URLs per page; [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Same TextExtracts limits and observed-revision caveat as Stage 2. Captures and prompt text stay local.

Each article has three independent first-start checks. Separately generate Easy, Medium, Hard in sequence, passing each successful pack into local history (Stage 2 ignores history). All attempts count. Editorial flags are assistant judgments, not human validation. Sorted unique article/prompt hashes without edition labels, read all 255 first-set and 304 second-set prompts; source answers visible for the first 60 in set one, otherwise checked after prompt review. A = unclear referent, multiple plausible answers, scope or time missing, or uncertain boundary; C = awkward or clipped. Both possible. No hint assumed. Count each occurrence using [first ledger](../browser/quality/clarity/editorial.csv) and [second ledger](../browser/quality/confirm/editorial.csv). Not a double-blind study or difficulty calibration.

### First attempt (retired)

Stage 2 vs initial candidate: first-start availability 39 to 36 of 48; sequential games 39 to 33. Ambiguity 85/195 to 67/165 overall, **77 to 67 on 165 matched clues**. Repeated passages 24 to 4 overall but **1 to 4 matched**. The three-fresh-passage minimum still allowed two repeats. Dull lost its first quiz. No gains in coverage. This experiment closed before revising the rules; used these examples for development, not final validation.

### Fresh second comparison

| Measurement | Stage 2 | Stage 2B |
|---|---:|---:|
| First starts independently | 45/48 | 45/48 |
| Sequential games | 45/48 | 31/48 |
| Small-place sequential games | 18/18 | 7/18 |
| Ambiguity, all emitted questions | 109/225 | 56/155 |
| Repeated passages / blank prompts / answers across levels | 22 / 12 / 15 | 0 / 0 / 1 |
| Ambiguity, matched Easy | 32/75 | 25/75 |
| Ambiguity, matched Medium | 24/45 | 16/45 |
| Ambiguity, matched Hard | 12/35 | 15/35 |
| Ambiguity, all matched | 68/155 (43.9%) | 56/155 (36.1%) |
| Awkward/clipped, matched | 21/155 | 13/155 |
| Dense / missing visible title token, matched | 5 / 17 | 15 / 36 |

Matched means same article and level playable on both sides, not identical questions. No repeated passages or prompts **on either side** on matched games. All 22 baseline passage repeats were in the small-place group. Eliminating repeats primarily reflects declining follow-ups, not finding 22 replacement facts. Matched small-place ambiguity 14 to 11 of 35. Springfield declined on both. No new first-game losses or gains. Evolution, Hell, Accident, Nothing, Lost Springs and Humptulips lost Medium and Hard follow-ups; Volleyball and Truth or Consequences lost Hard. Some prompts still omit location granularity, refer to an unnamed mission or depend on a missing method. Dense sentences and weak literal topic overlap worsened on matched games. Hard requires more work.

All generated games passed structural, citation, reconstruction and within-game uniqueness checks. No flagged within-game near duplicates. Candidate accepted 155/155 canonical answers, 10/10 ISO dates and 3/3 ungrouped numbers; rejected 155/155 added alternatives and 50/50 changed signs. **Three Easy hints exposed single digits** in the frozen second comparison. After inspection only the hint was corrected; the regression replay preserved all 155 questions and answers and changed exactly three hints. Zero literal exposures on replay, not a third unseen test.

## Verification and reproduction

Node 24.14.1. Baseline 21/21, final 27/27. Development checks caught an overfiltered landmark, archive/organization fixtures and a household electricity date; corrected rules, retained distinct-passage assertions. Replaced the intermediate minimum-three test with strict rejection through four new passages. Restricted network and browser launches initially failed; permitted local checks completed. Both outputs passed 10 scenarios total: Chromium 1280/320 and WebKit 390 offline Solar, Chromium 1280 and WebKit 390 custom fixtures per output, covering replay, history, refusal, keyboard, recovery, attribution and failures. Three live standalone Chromium games completed with reload: Apollo 11, Saturn, Jazz. No Java, physical-device, speech, remote CI or human checks. Test servers stopped.

```sh
npm --prefix browser run build
npm --prefix browser test
npm --prefix browser run test:browser
npm --prefix browser run quality
npm --prefix browser run quality:clarity
npm --prefix browser run test:live
```

Only the last command needs Wikipedia. Summaries validate recorded reports offline. Exact remeasurement needs ignored local snapshots and frozen scripts under `private/stage2b/` and `private/stage2b-confirm/`. From root run `node browser/quality/evaluate.mjs baseline holdout --confirm` and substitute `candidate` (frozen) or `patched` (current source). Use `--clarity` for the retired pair. Do not overwrite archived evidence; compare generated private reports with their respective public JSON. For future studies use new paths, predeclared pages and manifest pins; do not refresh these snapshots.

SHA-256:
- Stage 2 generator: `344a2e06030bf5433906522c1b39f7c872dfa58f2a96c94b55d7a25a81b12907`
- Retired then confirmatory generator: `400c1745bbe78bf431b36451166e246e8a2fa572223f155efd8be0b91b2cd151`, `a75eb1aa3bf221b59182efacec5f73a16b84da5af34b7714bcf2cb771712962e`
- Final generator: `130f9125bcba794db83f9279d9e72caf4f0430e3449686d375eb0a1b1affa5df`
- Portable HTML: `6d8e57deaa6d2abaec8f535cd6cb59cf4a8b99c54cf9ca9a60701e71adef49bf`
- Static JS: `2b6260702400369fccf2153a994e658a39b922de04648b85e75b11a8474ec887`

**Next gate:** target missing subject/time/location context on Hard. Compare anchored dates and names with today's version on another untouched set. Keep first-start coverage, no repeated evidence, lower matched ambiguity overall and no Hard regression. Report lost follow-ups explicitly. No opponent changes yet.
