# Treydmark Trivia

**You vs. the Index.** Challenge a local search engine across 160 offline clues in twelve topics, or turn an English Wikipedia article into a solo quiz. The **browser edition** is the primary game. No account, dedicated game server, Java installation, AI service or API key is needed.

**1.0.0-rc.10 integration candidate** · [Canonical repository](https://github.com/tr3ylbry/treydmark-trivia) · [Consolidation and verification](docs/REPOSITORY_CONSOLIDATION.md). Treydmark Labs owns presentation and launch links, not game logic. This candidate is not deployed. Use **Privacy & credits** to review sources or clear local data.

## Play locally

With Node 24, run from the repository root:

```sh
node browser/build.mjs
```

Open **`browser/dist/Treydmark Trivia.html`** in a modern browser. You can move this single file to another computer without installing Node there. This plays the new build locally, not the earlier hosted version.

The [Field Guide edition](docs/STAGE-5-FIELD-GUIDE.md) opens on illustrated topics. Use **How to play** for instructions. Tab moves between groups, arrows change choices and Enter submits an answer.

- **Browse:** filter by Science, Places & history or Arts & culture. Use All for Mixed Topics and Custom Topic. After playing, cards show how many clues were absent from your last ten finishes. Solar counts both packs together.
- **Start match:** choose Solar System (Warm-up or Standard), World Landmarks, Wildlife, Orchestra, Chemical Elements, Space Missions, U.S. History (documents), Geography (countries), Pop Culture (movies), Music (artists), Television (series), World History (leaders) or Mixed Topics. Play 3 or 5 clues, or 10 outside Solar. New matches favor clues you haven't seen recently. Pick Quick, Focused or Full Index. Hints are free, and each correct answer earns 100 points. Compare the Index's retrieval with the separate answer support and source links.
- **Daily Five:** everyone on the same build gets the same five clues across five distinct topics for each UTC date, on a 32-day rotation. Choose any Index mode. Finishing counts toward a local streak, not a leaderboard.
- **Custom Topic (Wikipedia solo):** enter public search terms and pick Easy, Medium or Hard. A unique exact first match can start automatically. For ambiguous results, select the right article. You can request manual selection up front or change sources before answering the first clue. If five usable facts aren't available, try another article or play Solar instead.
- **Exit match:** return home and select **Resume** to continue. Scored clues are retained; unfinished typing is not saved. Starting or replaying a different match asks before replacing an unfinished one.
- **Match guide:** compare each mode’s results on the whole topic before starting. After five distinct clues in this pack, the guide suggests the closest non-perfect opponent to your recent score. Your selection stays yours. The guide cannot predict a draw.
- **Fresh match:** keep your opponent or switch at the results screen. Play the same length if enough fresh clues remain, otherwise the largest shorter option (5 or 3). **Replay set** / **Play again** repeats the original questions against the original opponent. Daily Five and solo quizzes keep their own replay rules.
- **Review:** filter misses, save the results as JSON, replay the same draw (reshuffled except Daily Five) or revisit **History** for local stats over your last ten finishes. A download is a review copy, not a restorable save.

Custom games blank terms in five sentences from **one article**. Each heading identifies the answer type. Easy favors specific events over open-ended blanks and normally hints the first character. Medium prefers visible dates and gives format hints. Hard favors specific events and measurements. Look for the article section above a clue: a census heading, for example, can give the year without opening a hint. These are heuristics, not calibrated levels. New quizzes skip prompts, answers and similar passages used for that article in the last ten completed games on this device. If there aren't five fresh clues, choose another page or use Play again in History. For full dates try a month name or YYYY-MM-DD; answers still need the specific name, number or date. There is no custom opponent: searching the answer-bearing sentences would give the computer the solution.

## How the Index works

**Quick** (default) takes the first two terms present in the notes among the first three distinct keywords. **Focused** picks two matching terms from the whole clue, preferring those in the fewest notes. **Full** uses every keyword plus a lower-weight hint, even if closed. Each searches just the current topic's notes before you answer. Hints are free and opening them cannot change a pick.

New games use 416 offline notes across the twelve topics. On the Nirvana question, Quick matches “band” and “released” in Bruce Springsteen’s note. Focused finds “Nevermind” and “1991” together. Full also recognizes selected word variants and rewards adjacent keywords in the same order. [Compare old and new searches](docs/STAGE-8G-LIBRARY.md).

After scoring, open **Inside the Index** to see the words, ranked notes, search scores and unscored alternatives. Weak or close results earn zero without a guess. On these 160 authored clues only, Quick got 75 right, Focused 113 and Full 160. Full is a tie-only benchmark here; Quick also solved every World Landmarks clue. On a separate external title-matched sample, Full got just 37 of 305 right. Existing saves keep [their earlier policies](docs/STAGE-3-INDEX.md). No random mistakes or answer-key access.

The game is local self-play. Answers, scores and storage are inspectable and editable. Where available, browser storage retains an active game and up to ten completed games. Private browsing, storage limits, clearing data or changing file location/origin can lose access. There is no cross-device sync, leaderboard or server authority.

## Develop and test

```sh
cd browser
npm run build
npm test
npm ci --ignore-scripts
npx playwright install chromium webkit
npm run test:browser
```

Only browser automation needs the locked development packages. **`browser/dist/site/`** contains a separate static website build with relative paths. Serve just those three files, never this repository. See [development and Java launch](docs/DEVELOPMENT.md), [architecture](docs/ARCHITECTURE.md) and [Stage 1 verification](docs/STAGE-1-VERIFICATION.md).

## Engineering history

This repository began as a Fall 2020 University of Arizona CSC 483 retrieval project. The restored Java application uses Apache Lucene and Stanford CoreNLP, includes a server-authoritative game and retains its own evaluation, durable receipts and operator tools. The browser implementation is **not** a Lucene port. Packs, saves, scoring normalization and measurements do not transfer.

- [Java reference and commands](JAVA-REFERENCE.md) · [coursework results](docs/RESULTS.md) · [modernization](docs/MODERNIZATION.md)
- [Migration record](docs/BROWSER-MIGRATION.md) · [browser-first roadmap](docs/BROWSER-ROADMAP.md)

[Stage 2I: detecting missing subjects](docs/STAGE-2I-DETECTION.md) builds on [Stage 2H](docs/STAGE-2H-REPLACEMENTS.md), [Stage 2G](docs/STAGE-2G-SUBJECTS.md), [Stage 2F](docs/STAGE-2F-CLAUSES.md), [Stage 2E](docs/STAGE-2E-REFERENTS.md), [Stage 2D: clarity across levels](docs/STAGE-2D-CLARITY.md), [Stage 2C](docs/STAGE-2C-CONTEXT.md), [Stage 2B](docs/STAGE-2B-CLARITY.md) and the [original comparison](docs/STAGE-2-QUALITY.md). Short-page coverage held and no repeats were detected. On the fresh confirmation panel, three unclear Hard questions were replaced in both play orders. Most subject gaps still went undetected. The local criterion to start Stage 3 passed. [Stage 3](docs/STAGE-3-INDEX.md) adds Solar opponents; custom quizzes remain solo.

## Sources and sharing

[239 short English Wikipedia introductions](browser/src/library.js) supplement the original material offline. Credit: Wikipedia contributors, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), shortened with parenthetical text removed and spacing normalized. Open Privacy & credits for revision and contributor links. [Provenance and limitations](docs/STAGE-8G-LIBRARY.md).

Original notes link to NASA ([Solar](browser/src/content.js), [missions](browser/src/missions.js)), [Royal Society of Chemistry](browser/src/elements.js), [UNESCO World Heritage Centre](browser/src/landmarks.js), [San Diego Zoo Wildlife Alliance](browser/src/wildlife.js), [Philharmonia Orchestra](browser/src/orchestra.js), [U.S. National Archives](browser/src/history.js), [National Geographic Kids](browser/src/geography.js), the [Academy](browser/src/pop.js), [Rock & Roll Hall of Fame](browser/src/music.js), [Television Academy](browser/src/television.js) and [World History Encyclopedia](browser/src/world.js). Custom searches send normalized search terms and page requests to English Wikipedia; do not enter sensitive information. Wikipedia contributors supply the excerpts. Each custom quiz shows the source, contributor history, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and the blanking change. Revision links refer to IDs observed during retrieval, not guaranteed permanent renders. Public distribution still needs review.

Independent project, not affiliated with or endorsed by IBM, NASA, Wikimedia or the university. Prior [sharing decisions](docs/RELEASE-DECISIONS.md) do not grant blanket code, content, dependency or trademark clearance. No launch or publication is implied.
