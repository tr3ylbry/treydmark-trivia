# Treydmark Trivia: Native Chrome Zoom Verification

Completed 2026-11-11 on the renamed local candidate. Actual Chrome page zoom at
**200% and 400% passed the bounded player-flow checks below**. This is assistant
software verification, not human usability testing or public-release approval.
No application or content change was needed.

## Candidate and Method

The retained runtime SHA-256 is
`1b0ba1c6d618cea3db91427b9e287f93c80f7227e334521546f742aa502d0346`.
The named release inventory is
`972c155dd8b4ff6646f16f0897c9b79bffb45af7b8e64af1cf25064fb30a7585`
for `data/releases/solar-standard-treydmark-r1/game.json`.
Pack 1.0.3, sources 1.0.2 and their recorded limitations are unchanged.

A separate, loopback-only C2 HTTP rendering fixture at port 8823 used that exact
runtime, the same five public asset declarations/bytes and content selection, and
byte-identical pack, collection and credits. All 13 named-release server files
were rechecked against the inventory. It used a fresh private QA store, not
participant saves. **This fixture does not verify production HTTPS, proxy or
Secure-cookie behavior.** No origin check, inventory guard or transport limit was
relaxed. Live assistance stayed disabled.

After the owner brought the owned test tab forward, Chrome's native application
shortcuts changed page zoom. The native toolbar/popup explicitly reported 200%,
400% and the restored 100%. CSS zoom remained `1`; no viewport override or CSS
text enlargement was used for these checks.

| Native Chrome Zoom | Inner Width | Client / Scroll Width | Device Pixel Ratio |
| --- | --- | --- | --- |
| 100% baseline / restored | 1586 | 1571 / 1571 | 2 |
| 200% | 793 | 785 / 785 | 4 |
| 400% | 396 | 392 / 392 | 8 |

The tested game, result, evidence, review and credits states had no document-level
horizontal overflow. At 400%, the player used the narrow single-column layout.
Vertical scrolling remains necessary and expected.

## Newly Observed Checks

- Completed one five-clue game at each zoom using keyboard-operated controls.
  Topic/difficulty menus, optional hints and native required-answer validation
  were usable. Result and summary headings received focus after scoring.
- Accepted `The Red Planet`, `Apollo11` and `Voyager I`. An intentional incorrect
  Saturn answer in each game exercised the missed-clue review. Both actual
  scripted results were **player 400 / computer 500**, with no rerolls. These tiny
  fixture results are not a new retrieval benchmark or human playtest.
- Inspected distinct retrieved and curated evidence, wrapped attribution text,
  keyboard focus on source links, source credits, summary and missed-only review.
  This follow-up did not recheck external destinations or activate downloads.
- Replay from the first completed game opened the second game at 400%. Both
  completed receipts remained in the same private QA session.
- Stopped the real owned Java server before the second game's first submission.
  The connection error focused a reachable **Reconnect** button at 400%. Restarting
  with the same configuration/store and reconnecting recovered the same game and
  pinned round. Submitting afterward scored it once. Private-state comparisons
  retained its original content, computer candidate and search timing; the first
  completed game remained fully equal. This was server-outage recovery, not a new
  lost-response-after-commit injection test.
- Native reload at 400% recovered the completed second game and its 400-500 score.
  Final QA storage held exactly two completed games, ten finalized rounds and
  session totals 800-1000.
- Restored native Chrome zoom to **100%**, verified DPR/widths, closed only the owned
  test tab, stopped both owned listeners and confirmed ports 8823/8824 closed.

## Retained Procedure Corrections

The earlier awaiting-focus record remains unchanged at
`engineering/2026-11-10-treydmark-trivia-native-zoom.json`; it describes the initial
incomplete attempt and is superseded for current status by the
[completed checkpoint](engineering/2026-11-11-treydmark-trivia-native-zoom.json).
The disposable HTTPS warning was not bypassed. Direct extension navigation was
rejected by the unchanged origin guard; a normal link from an owned static
same-site loopback page loaded the HTTP fixture. Tab-level zoom shortcuts did not
change DPR/widths and were not counted.

During the resumed run, the native-control stale-window guard stopped an action
after another tab became active. The latest state was read and only the owned tab
was selected before continuing. A hint locator was corrected to the actual HTML
summary element. A wait for the fifth round's result timed out because completion
correctly replaces it with the game summary; the summary and private receipt then
confirmed completion. No clue was replayed to repair these harness assumptions.
A private screenshot initially named `400-wordmark.jpg` actually captures the hint
area after keyboard scrolling; it is retained as a capture correction and is not
wordmark proof. The first offline asset-check script treated URL keys as jar paths;
the corrected check used the inventory's resource/hash/size declarations. Cleanup
also refused an absolute-path assumption for the relative navigation command until
its exact owned command was inspected. None required an application change.

## Evidence and Remaining Work

Private screenshots, visible UI observations, before/final QA state, cleanup and
hash checks remain in the ignored directory
`drafts/local/treydmark-trivia-native-zoom-2026-11-10/`. Its name preserves the
preparation date; completed evidence explicitly records 2026-11-11. No unrelated
browser-tab contents or full native-window screenshots were saved there.

All **548 starting nonignored files** were byte-identical before these documentation
updates. Only the two current release/verification guides are updated among that
starting set; new completion documents are separate. Earlier bundles, normal
catalog, application source, frozen content, participant records, media and the
initial in-progress checkpoint remain unchanged. The previous **474 Java / 31 Node
and packaging** results are prior rename evidence, not rerun or added to this
follow-up's counts.

Physical-phone larger-system-text and detailed spoken-screen-reader checks remain
open. No new participant, source-review or calibration coverage is claimed.
Rights/notices and naming judgment, hosting/budget, backup/alert operations, fresh
named footage and exact-cut/deployment/publication decisions remain separate.
No commit, push, purchase, deployment, publication or live/paid model call occurred.
