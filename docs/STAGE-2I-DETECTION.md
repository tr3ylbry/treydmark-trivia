# Stage 2I: Detecting missing subjects before replacing questions

2026-12-21 | Browser edition | **First panel HOLD. Fresh confirmation PASS.**
The [existing rule](../browser/quality/clauses/PROTOCOL.md) for starting
Stage 3 passed locally. This is a small assistant editorial comparison,
not human review, factual validation, difficulty calibration or release approval.

## How it works

Start with the same five Hard prompts as [2H](STAGE-2H-REPLACEMENTS.md).
Check the visible title, shown section and sentence for unintroduced
people, couples, possessive owners, unnamed works, objects and previous
events. A speaker's full name need not identify someone else's surname.
One identified partner need not identify the couple. No hidden answers
are used to diagnose a reference. Labels are heuristic, not entity linking.

For each original slot, the optional evaluation callback reports:

1. **Detection:** does the wording look incomplete? Score against S,
   not against the number of swaps or the final questions.
2. **Availability:** could a different screened sentence fit the other
   four original slots and history? Search the existing ranked pool,
   then a limited fallback of named, relevant dated events. Screen both
   for visible gaps. A candidate is not guaranteed editorially better.
3. **Actual swap:** check again against the current four in slot order.
   Two slots can compete for one spare. Never drop a game to fix one clue.
   Keep all prior history, overlap, template and distinct-answer constraints.

The evaluator checks the original prompt IDs against 2H, changed positions
against actual output, and instrumented vs ordinary games for equality.
Aggregate traces contain IDs and decisions, not question text. No change
to saved games, replay, grading, Easy/Medium selection, Solar, Java or
opponent behavior. Custom games remain solo.

## Fresh comparisons

Two **separate** 24-page English Wikipedia panels, each against final 2H.
Six small places and an ambiguous title each. 390 distinct page IDs across
all studies. Preselected topics; frozen scripts before opening extracts or
prompts. No substitutions or pooling. Assistant reviewed 333 and 303 unique
prompts across all levels in hash order, then checked answer boundaries.
A = ambiguous scope, context, alternatives or boundary; S = missing subject
(including groups, objects, events and antecedents); T = missing time.
S/T are subsets of A. C marks awkward or incomplete wording. Orders overlap.
Both panels are now regression data. No tuning on confirmation.

| 2H to tested version | [First](../browser/quality/detection/PROTOCOL.md) | [Confirmation](../browser/quality/antecedents/PROTOCOL.md) |
| --- | --- | --- |
| Independent starts /72 | 69 unchanged | 63 unchanged |
| Sequential games /72 | 63 unchanged | 55 unchanged |
| Short, starts; sequential | 15; 15 /15 unchanged | 18; 14 /21 unchanged |
| Six small places, sequential /18 | 18 unchanged | 13 unchanged |
| Hard sequential S; A | 9; 27 /95 unchanged | 15 to 12; 30 to 27 /85 |
| Hard first S; A | 15; 40 /115 unchanged | 16 to 13; 34 to 31 /105 |
| Decision | HOLD: neither S count fell | PASS |

Independent means no history; sequential plays Easy, Medium, Hard carrying
completed games only. Short = under 10,000 UTF-16 units, excluding
disambiguations. Jefferson, then The School of Athens, Rico and Grant
produced no games. No individual losses, no Easy/Medium control changes.
No detected repeated passages, blanks, keys or near pairs (word-set
Jaccard >= 0.75) per page within games or across sequential levels.
No measured exposure, reconstruction, citation or grading-probe failures.
This does not rule out semantic duplicates or missing aliases. On confirmation
the weak title-overlap proxy increased by one in both Hard orders (31 to
32 and 36 to 37), not part of the rule.

| Original Hard slots | TP / FP / FN / TN | Precision / recall | Eligible among TP / FP / FN | Swapped TP / FP |
| --- | --- | --- | --- | --- |
| First sequential | 0 / 1 / 9 / 85 | 0% / 0% | 0 / 1 / 4 | 0 / 1 |
| First Hard-first | 1 / 2 / 14 / 98 | 33.3% / 6.7% | 0 / 1 / 4 | 0 / 1 |
| Confirmation sequential | 6 / 2 / 9 / 68 | 75% / 40% | 3 / 1 / 5 | 3 / 1 |
| Confirmation Hard-first | 6 / 2 / 10 / 87 | 75% / 37.5% | 3 / 1 / 5 | 3 / 1 |

TP/FP are correct/incorrect flags; FN/TN missed gaps/correct non-flags.
The first version misread a country possessive and skipped a capitalized
personal role. After closing that panel, scoped possessives to personal
roles and works, broadened actor verbs and checked more unresolved events.
On previously seen unique Hard prompts the final detector found 14/15 S
with one false alarm on panel one, 8/10 with one false alarm on the final
2H panel. It caught the Smith and Schmitt possessives respectively; the
initial 2H panel had two possessive false alarms. Development only.
Confirmation had no possessive flags, so that subtype remains unconfirmed.

Confirmation removed the same three S prompts in both orders (Koffka,
Tufts, McCartney), not six independent successes. One neutral swap removed
a Nintendo clue. Blur also triggered a false alarm without a swap. No new
A or S in the four replacements per order. Three true detections per order
had no eligible swap; **five misses per order had one**. Remaining examples
include an unnamed musical and a king. A correct flag can have the wrong
reason: "One involved" and "Over-stringing" matched the actor pattern.
Review organizations vs people and evaluate reason accuracy separately
in later content work. Do not relax the repeat safeguards.

## Verification and replay

Node 24.14.1. Starting 56/56. A new positive control caught a false alarm
on an explicitly named pair joined by "met with"; corrected before freezing.
First version 60/60, final 61/61. Fixtures include no spare, two gaps
sharing a spare, and no persistent trace. Final vs 2H on the preceding
366 IDs excluding disambiguations: 991 starts, 867 sequential, including
211 and 154 short, unchanged page by page; identical Easy/Medium packs;
Hard changed on 13 pages. Regression evidence only.

Both builds passed ten Chromium/WebKit scenarios on standalone and nested
static outputs (1280/320/390 CSS pixels, keyboard, offline, reload, scoring,
review, history, replay, attribution and failures) plus live Apollo 11 Easy,
Saturn Medium and Jazz Hard games with revision links and completed reloads.
All nine offline quality commands passed consistency checks. No Java,
remote CI, physical device or spoken-reader rerun. No deployment.

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality:detection
```

The last command reads the stored reports and [initial](../browser/quality/detection/editorial.csv)
and [confirmation](../browser/quality/antecedents/editorial.csv) labels.
See [script pins](../browser/quality/studies.mjs). Capture used
`node browser/quality/capture.mjs --detection` and separately `--antecedents`.
Live recapture is not replay. With matching snapshots and scripts in
an isolated copy, run `node browser/quality/evaluate.mjs baseline holdout --detection`,
repeat for candidate, then both with --antecedents. Full prompts,
scripts and snapshots stay ignored in private/stage2i and private/stage2i-final.
English Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
history links in the [first](../browser/quality/detection/manifest.json)
and [final](../browser/quality/antecedents/manifest.json) manifests.
TextExtracts capped at 90,000 UTF-16 units, whitespace normalized, spans
blanked. Observed revision IDs do not establish exact rendering.

Final SHA-256:

```text
624300f51b5abe89e779f3b83c84c694823dbe7714ca7c798ff5bbbf05a9f0b6  questions.js
afe35fe913272df9c46699cdfb15587b6aa14112190f4c53629582e8b4e58fdc  antecedents/manifest.json
8201d290e2c05b4c3dba77bc6e5c3a9b196c01868ef186f51b2806c423b71168  Treydmark Trivia.html
e1863bd8b16e209345850e9b2a5c3cb660c5f8fa87508c1b627962c710aaca91  site/game.js
```
