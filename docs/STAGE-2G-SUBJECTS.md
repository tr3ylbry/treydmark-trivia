# Stage 2G: Sentence boundaries and specific subjects

2026-12-21 | Browser edition | **Implemented locally. Stage 3 held.**

The generator no longer clips several names at initials or abbreviations.
Every playable game in both comparisons remained available. But on the
final set one new Hard blank was less precise in both orders. An additional
Hard-first question needed background context. Do not infer general
improvement or start opponent work from these results.

## What changed

- Hard joins likely initials and titles such as St. and Dr. within a line
  for both sentence splitters. Keep the original fragments for comparison
  with completed games. Neither a joined sentence nor its previously
  playable suffix should be a new fact. Saved packs are not rewritten.
- Check the visible question for a specific individual, term or comparison
  subject, dangling references and broken parentheses. Prefer complete
  names to blanks that hide part of a name. The page title need not identify
  a particular member of a class. These are English heuristics, not a parser.
- The initial panel still selected an unnamed sibling, a list position and
  a comparison without its counterpart. After closing it, try a five-question
  selection without such dependencies before falling back to the screened
  set. A new test failed with a ranking penalty alone: section diversity
  and hypothetical earlier games could override it. The revised selection
  passes the same test, including the scarce-page case. No relaxed history,
  duplicate or grading checks. No change to Java, scoring, aliases, curated
  content or the opponent. Custom games remain solo.

## Fresh comparisons

Each panel used 24 preselected English Wikipedia titles, six small places
and one ambiguous title included. All 294 IDs across studies distinct.
Same [2F baseline](STAGE-2F-CLAUSES.md) and captured inputs within each pair.
Freeze before inspecting prompts or article text; no substitutions, pooling
or changes after inspecting the confirmation. Both panels are now regression
material. Assistant review only, not player testing or calibration.

| Measure, 2F to candidate | [Subjects, initial](../browser/quality/subjects/PROTOCOL.md) | [Identities, final](../browser/quality/identities/PROTOCOL.md) |
| --- | --- | --- |
| Independent starts /72 | 66 unchanged | 66 unchanged |
| Sequential games /72 | 59 unchanged | 57 unchanged |
| Short starts; sequential /15 | 9; 6 unchanged | 15; 12 unchanged |
| Six small places, sequential /18 | 12 unchanged | 15 unchanged |
| Sequential Hard subject gaps | 4 to 4 /80 | 0 to 0 /75 |
| Hard-first subject gaps | 7 to 6 /110 | 2 to 3 /110 |
| Sequential Hard ambiguity | 20 to 20 /80 | 13 to 14 /75 |
| Hard-first ambiguity | 30 to 30 /110 | 21 to 22 /110 |
| All sequential ambiguity | 97 to 97 /295 | 94 to 95 /285 |
| [Decision rule](../browser/quality/clauses/PROTOCOL.md) | HOLD: sequential subjects | HOLD: both ambiguity counts and Hard-first subjects |

Independent means no history. Sequential carries successful Easy, Medium,
then Hard games. No individual losses or gains. Short = under 10,000 UTF-16
units excluding disambiguations. Industry and Clinton, then Soul jazz and
Monroe, yielded no games. Easy, Medium and Medium-first prompt IDs matched.
No detected repeated passages, keys, blanks or near pairs (word-set Jaccard
at least 0.75) within games or across sequential levels for an article.
No measured exposure, reconstruction, citation or grading probe failures.
These checks do not establish semantic uniqueness or complete alias coverage.

Reviewed 332 and 322 distinct prompts respectively, mixed by hash across
versions with title, section and answer type, then checked keys. A = unclear
scope, alternatives, boundary or context; S/T = subject/time subsets;
C = awkward or incomplete. Counts are occurrences and orders overlap.
Only two final sequential Hard replacements and four Hard-first replacements.
The new Mangum sentence retained A. S. Mangum's initials, but the fossil
location did not specify the geographic scale. The bridge-name question
introduced a surname without identifying the official. Other Hard-first
gaps: unexplained LRO and unspecified rhythms. Treat differences of one
as diagnostic examples, not a statistical claim.

Development replay on the preceding 270 IDs (skip disambiguations) retained
724 independent and 631 sequential games including 160 and 111 short games.
Easy and Medium outputs matched in both orders. All six 2F sequential S
prompts and eight of nine Hard-first S occurrences were absent verbatim.
All ten initial 2G S occurrences across the two Hard orders were absent.
This does not mean the replacements were all good.

**Next: 2H.** Compare replacements with what they displace. Check location
scope and whether the actor is identified by the visible text. Retain the
same gate on new pages: fewer subject gaps or hold zero in both Hard orders,
no rise in ambiguity, identical controls, no coverage losses or repetition,
passing exposure, citation, grading and browser checks.

## Reproduction

Node 24.14.1. Unit tests 49/49 before, 52/52 initial, 53/53 final. Both
builds passed ten portable/static Chromium and WebKit scenarios each
(1280/320/390 CSS pixels, offline, keyboard, scoring, history, review,
replay, outage and attribution) and live Apollo 11 Easy, Saturn Medium and
Jazz Hard games with revision links and completed reloads. No Java rerun,
remote CI, human study, physical phone or spoken-reader check.

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
npm --prefix browser test
npm --prefix browser run build
npm --prefix browser run test:browser
npm --prefix browser run test:live
npm --prefix browser run quality:subjects
```

All seven offline report commands in [development](DEVELOPMENT.md) passed
consistency checks. The last command above prints both decisions separately.
See [script pins](../browser/quality/studies.mjs), [first ledger](../browser/quality/subjects/editorial.csv),
[final ledger](../browser/quality/identities/editorial.csv) and adjacent
baseline/candidate reports. Capture used `node browser/quality/capture.mjs
--subjects` and `--identities`. Live recapture is not byte reproducible.
In an isolated copy with matching private inputs run
`node browser/quality/evaluate.mjs baseline holdout --identities` and
repeat with candidate; use --subjects for the first comparison. Private
snapshots, scripts and raw prompts stay in ignored private/stage2g and
private/stage2g-final. English Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/);
history links in the [initial](../browser/quality/subjects/manifest.json)
and [final](../browser/quality/identities/manifest.json) manifests.
TextExtracts capped at 90,000 UTF-16 units, whitespace normalized and spans
blanked. Observed revision IDs do not guarantee exact rendering.

Final SHA-256:

```text
54516ae3d98985bf1b6faadb2221b26a9a87bb3a8af19fb48681934db254a935  questions.js
4cdf64ffc213597795c48ef4d5033e03e3379d89926fcc278aad39ddd3730ae5  identities/manifest.json
e4203897e6faa054200f3551aa2814a43962378a75260c9f2a95abd6ea20f428  Treydmark Trivia.html
e226a60b4a3033e91b6853bc04f87428420cd80bd004afe99d145bd73f2d26e0  site/game.js
```
