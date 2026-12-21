# Stage 3 | Solar Index v1

Local evaluation, before changing retrieval. Use OpenTriviaQA's science-technology,
for-kids, general, geography, world, newest and rated categories at
dcc1cdf36c2985ed5c849d1f2265c5041ffcdfb9. Keep the first normalized question
for each exact normalized single-body label in the predefined Solar vocabulary.
Before measuring, exclude non-astronomy meanings, malformed or multiple-choice
fragments with no standalone question and direct giveaways by ID. No omissions
based on difficulty, support or prediction. No correction of provider labels.
Group by normalized answer, sort by prompt hash, every third starting with
the first to development; if only one, test. No tuning on test results.
Only original prompt, empty hint, fixed 13 notes, no choices.
Report coverage, correct / total, incorrect and abstained, and positive-score
title ranks (ties at worst rank) with Hit@5 and MRR@5. Keep uncovered cases.
Report both built-in packs separately with original public hints.

Compare unchanged full search with restricted evidence budgets (first sentence
and shorter lead, no hints). Same scorer and abstention thresholds. Use built-ins
and dev only to settle budgets. Require reproducible differences in both built-in
packs with no forced losses; no accuracy target on external questions. Test only
after freeze. No external text in builds. This is a convenience sample, not
independent source validation or player calibration.

## Decision before candidate test

Original full picks recorded first (including aggregate test baseline).
Lead-sentence trials were uneven, including identical Warm-up scores with
short and complete leads. Exploratory development used both passage and
query limits. Freeze **first two / four distinct searchable prompt terms**
instead, no hints, same full notes, score and margin. Full retains hints
and all terms. Use four by default for new games. Check external test once
for these policies. This is an amended development plan, not a blind study:
questions were inspected for scope, baseline totals known, and similar
wording and target titles can cross splits.

## Custom feasibility (exploratory, not a game mode)

Take every sequential prompt from the final 2I confirmation panel. Search
only pages from the earlier 342 IDs through 2H, excluding disambiguations.
Use the first 70 eligible sentences per page (45-360 characters, first 15k
characters), never the source article. Skip near copies (>= 0.70 of the
visible prompt's unique words). Use visible article title, section, prompt
and requested type only. Rank by shared informative words with a bonus for
the topic, at least three distinct non-topic terms and a unique best score.
Offer a year only if the best sentence contains exactly one distinct four-digit
year not already in the prompt. No other extraction. Measure literal answer
presence separately from grading. A small reused corpus cannot establish
live viability. Do not enable this as a playable opponent on this pilot.

Follow-up after seeing sparse retrieval: same 275, same scorer, separate
descriptive comparison only. Request up to six English Wikipedia results
for each played article title, keeping up to five other non-disambiguation
article introductions (same sentence and length caps). Exclude every
target ID and title, not just the current title. No clue or answer sent.
Search only the associated introductions for that topic. No tuning.
