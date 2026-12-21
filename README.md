# Treydmark Trivia

**You vs. the Index.** Challenge a local search engine across 40 offline clues in four topics, or turn an English Wikipedia article into a solo quiz. The **browser edition** is the primary game. No account, dedicated game server, Java installation, AI service or API key is needed.

**Local release candidate 1.0.0-rc.1** · [Stage 6 verification and Stage 7 gates](docs/STAGE-6-READINESS.md) · [40-clue editorial ledger](docs/STAGE-6-CONTENT.md). [Stage 7 private Labs preview and engineering case study](docs/STAGE-7-LABS.md) verified locally, not published. Use **Privacy & credits** in the footer to see how data is used or clear this browser's Trivia history. Close other game tabs first. Downloaded guesses remain in your files.

## Play locally

With Node 24, run from the repository root:

```sh
node browser/build.mjs
```

Open **`browser/dist/Treydmark Trivia.html`** in a modern browser. You can move this single file to another computer without installing Node there. There is no published game URL yet.

The [Field Guide edition](docs/STAGE-5-FIELD-GUIDE.md) opens on illustrated topics. Use **How to play** for instructions. Tab moves between groups, arrows change choices and Enter submits an answer.

- **Start match:** choose Solar System (Warm-up or Standard), World Landmarks, Wildlife, Orchestra or Mixed Topics. Play 3 or 5 clues, or 10 outside Solar. New matches favor clues you haven't seen recently. Pick Quick, Focused or Full Index. Hints are free, and each correct answer earns 100 points. Compare the Index's retrieval with the separate answer support and source links.
- **Daily Five:** everyone on the same build gets the same five clues across four topics for each UTC date, on an eight-day rotation. Choose any Index mode. Finishing counts toward a local streak, not a leaderboard.
- **Custom Topic (Wikipedia solo):** enter public search terms and pick Easy, Medium or Hard. A unique exact first match can start automatically. For ambiguous results, select the right article. You can request manual selection up front or change sources before answering the first clue. If five usable facts aren't available, try another article or play Solar instead.
- **Exit match:** return home and select **Resume** to continue. Scored clues are retained; unfinished typing is not saved. Starting or replaying a different match asks before replacing an unfinished one.
- **Review:** filter misses, save the results as JSON, replay the same draw (reshuffled except Daily Five) or revisit **History** for local stats over your last ten finishes. A download is a review copy, not a restorable save.

Custom games blank terms in five sentences from **one article**. Each heading identifies the answer type. Easy favors specific events over open-ended blanks and normally hints the first character. Medium prefers visible dates and gives format hints. Hard favors specific events and measurements. Look for the article section above a clue: a census heading, for example, can give the year without opening a hint. These are heuristics, not calibrated levels. New quizzes skip prompts, answers and similar passages used for that article in the last ten completed games on this device. If there aren't five fresh clues, choose another page or use Play again in History. For full dates try a month name or YYYY-MM-DD; answers still need the specific name, number or date. There is no custom opponent: searching the answer-bearing sentences would give the computer the solution.

## How the Index works

Choose the opponent independently of the built-in topic. **Quick** searches with the first two distinct keywords and **Focused** (default) uses four. Both ignore hints. **Full** uses all keywords plus a lower-weight hint, even if you leave it closed. Each searches the current clue's topic notes (13 Solar, 12 for each other topic), even in mixed matches. Rare matches count more. When evidence is weak or the top two are too close, the Index passes for zero points and explains why. Opening your hint never changes its choice. No random mistakes or access to your guess or the answer key.

On the current Warm-up / Standard packs, Quick gets **1/5 and 3/5**, Focused **4/5 and 4/5**, and Full **5/5 and 5/5**. Across the 30 new clues Quick got 15, Focused 27 and Full 30 correct. Full can only be tied; so can Focused on World Landmarks and Wildlife. Try Quick for a chance to win, though some short draws can still be perfect for the Index. See [Stage 4 gameplay and checks](docs/STAGE-4-GAMEPLAY.md). Older games retain Full. [Stage 3 evaluation](docs/STAGE-3-INDEX.md) separates these authored examples from externally collected questions and the custom-topic experiment.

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

Original notes link to [NASA](browser/src/content.js), [UNESCO World Heritage Centre](browser/src/landmarks.js), [San Diego Zoo Wildlife Alliance](browser/src/wildlife.js) and [Philharmonia Orchestra](browser/src/orchestra.js). Custom searches send normalized search terms and page requests to English Wikipedia; do not enter sensitive information. Wikipedia contributors supply the excerpts. Each custom quiz shows the source, contributor history, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) and the blanking change. Revision links refer to IDs observed during retrieval, not guaranteed permanent renders. Public distribution still needs review.

Independent project, not affiliated with or endorsed by IBM, NASA, Wikimedia or the university. Prior [sharing decisions](docs/RELEASE-DECISIONS.md) do not grant blanket code, content, dependency or trademark clearance. No launch or publication is implied.
