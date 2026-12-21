# Stage 4: Offline gameplay expansion

2026-12-21 | Local browser edition. No deployment, hosted service or new dependency.

## Try it

Build with `npm --prefix browser run build`. Open `browser/dist/Treydmark Trivia.html` or serve only `browser/dist/site/`. Try Orchestra, 10 clues, Quick Index for a full pack with a genuine retrieval miss. Open both evidence panels. Use **Play again** for the same questions or **New match** for another draw.

- Solar Warm-up and Standard retain their original five clues each; play three or five. World Landmarks, Wildlife and Orchestra have ten clues each; play three, five or ten. Mixed Topics samples the 40-clue pool, without a per-topic quota.
- New matches shuffle ties and favor unseen, then least recently completed clues across the ten retained games, including mixed and daily games. No duplicates within a draw. A full pool will repeat; ordinary replay reshuffles just the original set.
- Daily Five uses the local device's UTC date when starting. Eight fixed blocks of five span all 40 clues, each block containing all four topics. The challenge cycles after eight days. Reload and replay retain the original date and order, even after midnight. Mode is selectable, not synchronized across players.
- Previous games shows weighted answer counts, perfect games and competitive wins/ties/losses. Wikipedia stays five-clue solo and contributes to answers and perfect games, never Index wins. Milestones: beat the Index, perfect score, played all four topics. Streak counts consecutive distinct Daily Five dates ending today or yesterday, not replays. Everything is derived from the same ten finishes, so older achievements and streak days can disappear. No permanent profile or competitive integrity claim.

## Content and opponent

Original clues, hints, aliases and short notes. Each new pack links 12 source pages (ten answers plus two distractors). All 36 references opened for an assistant source check. Per-note URLs are in the files below, post-answer feedback and downloaded evidence where applicable. References are live pages, not immutable revisions or third-party approvals.

| File and ID | Reference collection (example) |
| --- | --- |
| [landmarks.js](../browser/src/landmarks.js) · landmarks-v1 | [UNESCO World Heritage Centre: Petra](https://whc.unesco.org/en/list/326/) |
| [wildlife.js](../browser/src/wildlife.js) · wildlife-v1 | [San Diego Zoo Wildlife Alliance: Okapi](https://animals.sandiegozoo.org/animals/okapi) |
| [orchestra.js](../browser/src/orchestra.js) · orchestra-v1 | [Philharmonia Orchestra: Harp](https://philharmonia.co.uk/resources/instruments/harp/) |

[Catalog](../browser/src/catalog.js) maps each clue to its source pool by object identity. Only the public prompt, hint, topic notes and mode enter retrieval. Mixed and daily rounds use the originating topic, not all notes or just the answer. The Index commits before input; a pass has no retrieved source. Each correct answer still earns 100. No mode retuning.

| Pool | Quick | Focused | Full |
| --- | ---: | ---: | ---: |
| Solar Warm-up | 1/5 | 4/5 | 5/5 |
| Solar Standard | 3/5 | 4/5 | 5/5 |
| World Landmarks | 8/10 | 10/10 | 10/10 |
| Wildlife | 3/10 | 10/10 | 10/10 |
| Orchestra | 4/10 | 7/10 | 10/10 |
| All distinct clues | 19/40 | 35/40 | 40/40 |

On the **30 new clues**, Quick passed 14 times and incorrectly chose Flute for Harp. Focused passed three times. All other decisions were correct. Full is tie-only; Focused is also tie-only on Landmarks and Wildlife. The setup screen explains this. These are same-author pack checks, not held-out accuracy, difficulty calibration or human validation.

## Verification

Node 24.14.1, assistance disabled. From repository root:

| Check | Observed |
| --- | --- |
| `npm --prefix browser test` | 67/67 before, 75/75 final. Includes 51 pack/length/mode combinations, round recovery, duplicate submission, evidence, bad saves, recency, UTC rollover, stats and milestones. |
| `npm --prefix browser run build` and `npm --prefix browser run test:browser` | Standalone and nested static passed. New suite: Chromium 1280 and WebKit 320 CSS px, each 11 matches / 69 clues per build (44 / 276 total). All three new packs vs all three modes, mixed, daily, hints, misses, reloads, downloads, history, streak and daily replay. No external game requests. Solar keyboard and mocked solo success/outage tests also passed. |
| `npm --prefix browser run test:live` | Apollo 11 Easy, Saturn Medium and Jazz Hard: all five rounds, revision link and finished reload passed. Live results can change. |
| `npm --prefix browser run quality:index` | Original 54-question Solar panel (22 dev / 32 test) and Solar packs reproduced. Comparator pins the Stage 4 engine hash for variable lengths while checking the frozen engine identity and every original outcome, content and retrieval digest. No frozen report rewritten. |
| `npm --prefix browser run quality:detection` and `npm --prefix browser run quality:custom` | Prior Stage 2I reports passed; both existing independent custom probes still 1/275. Rechecks of stored material, not new evaluation sets. |

The first expanded standalone suite timed out on download. A diagnostic run isolated Chromium's eleventh consecutive download in one tab. Opening a second tab on the same storage before Mixed Topics resolved the test and checked history across tabs. All 11 receipts per browser/build remain asserted. Same-tab bulk downloading is not verified beyond ten; no browser setting or app download behavior was changed.

Final SHA-256: portable HTML `680d71e6cfc1eb48c1feb1a2b9dabd617cdfc90db1a14cbbeff531e795118bdc`; static game.js `d85a7cd53a8a4a222a3236dc94da3f0943dedbbda45d74cf9252aa3c1bb35b34`.

## Maintenance and next steps

Keep existing pack keys and clue positions stable; version any pool that would reinterpret saved orders, including the mixed and daily compositions. Add a new source file to the build list, register its pack, verify the notes independently of the prompts and extend mode checks. Don't copy external articles into the build. Preserve old five-clue saves without a size or mode (legacy Full).

Next: human review of ambiguity, accepted variants and mode balance. Compare shorter draws, especially where Focused ties, before adjusting defaults. No physical-device, spoken-reader, human study, Java regression, remote CI or legal review in this browser pass. Keep permanent badges, alternate scoring and new formats optional. Release checks and Labs publication remain separate. See [roadmap](BROWSER-ROADMAP.md).
