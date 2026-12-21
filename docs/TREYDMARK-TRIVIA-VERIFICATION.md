# Treydmark Trivia: Local Rename Verification

2026-11-10 assistant software verification, not human approval, legal clearance or
publication authorization. Branch `feat/public-showcase`, unchanged HEAD
`9470f51b76684aa646f530525607ac5e4c682f41` plus preserved uncommitted work.
The [release guide](TREYDMARK-TRIVIA-LOCAL-RELEASE.md) pins every release/runtime
hash and provides the tested launch/rollback commands. Private raw QA records,
copies of saved state, browser scripts and logs stay in the ignored rename packet.

**2026-11-11 follow-up:** [native Chrome zoom verification](TREYDMARK-TRIVIA-NATIVE-ZOOM.md)
completed actual 200%/400% checks on the exact renamed assets/content, two five-clue
games, real server restart/reconnect and completed-game reload. Native zoom was
restored to 100%; owned listeners stopped. No application changes or full-suite
rerun. The original rename-run results and incomplete native attempts below remain
dated evidence; their native-zoom status is superseded by this separate follow-up.

## Actual Checks

| Check | Newly Observed Result |
| --- | --- |
| Pre-change toolchain | Temurin 21.0.13, Maven 3.9.16; retained matching pre-change jar before `clean` |
| Baseline Java / package | 474 tests, zero failures/errors/skips with local test networking permitted; package built |
| Baseline Node | 28 passed, zero failed/skipped |
| Final Java / package | 474 tests, zero failures/errors/skips; package built |
| Final Node | 31 passed, zero failed/skipped, including three new branding/export/compatibility cases |
| Script syntax | Player/admin client and both existing browser QA scripts passed `node --check` |
| Release inventory | 13 server-only files, five allowlisted classpath assets; exact jar/source asset hashes match |
| Pack/index | Five Standard clues / eight documents validated; all five copied index files byte-identical to preceding candidate |
| Normal catalog / authoring fixtures | `PackTool validate data/game.json` and both tracked Jovian `SourceIntake validate` commands passed read-only; no normal index build |
| Dependencies / engine | All 24 production jar hashes unchanged; 92 compiled classes unchanged, only GameServer/Watson banner/log classes changed |
| Retrieval comparison | Five queries under each matching runtime/bundle yielded identical queries, candidate order/scores, provenance and retrieved evidence except timing |
| Stable deployment | Game config bytes, origin, deployment ID, cookie namespace and operational limits unchanged; separate QA saves |
| Real HTTP/S game | One clue scored before rename; recovered after update and finished all five: scripted player 400, actual computer 500 |
| Scoring | Voyager I and The Red Planet accepted; bare Apollo rejected; different duplicate guesses retained original receipt/points |
| Lost delivery | Responses aborted after server commit for answer/advancement/completion, then Reconnect recovered state; separate full responsive game covered lost start and replay too |
| Restart | Actual JVM stop/start recovered completed receipt semantically unchanged and save files byte-identical across startup |
| Replay / rollback | Lost replay recovered a new zero-score game, original receipt unchanged; actual pre-change rollback and renamed roll-forward retained completed receipt and active replay |
| Evidence / downloads | Retrieved/curated labels and source credits remained separate; five summary rows / 40 source links, missed-only filter; actual download used new prefix with unchanged receipt format |
| Keyboard / focus | Skip link, custom pickers, hint, required-answer validation, submit/next, outcome/reconnect focus, summary and replay passed automated checks |
| Responsive / enlarged text | Full game at emulated 320px with 200% text; no horizontal overflow; 390px portrait, 844px landscape and 1280px checks also passed; second scripted result 400-500 |
| Public/private boundary | Request and standalone-round APIs, builder script, private pack, catalog, credits JSON and inventory paths returned 404 on release player |
| Native process lock | Second process rejected with `Private runtime is already in use`; no replacement writer started |

Commands actually run from the checkout, always with assistance disabled:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp clean verify
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs tools/review-runtime-dependencies.test.mjs tools/player-operations-config.test.mjs
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/player-presentation.test.mjs
node --check src/main/resources/web/app.js
node --check src/main/resources/admin/builder.js
node --check tools/player-ui.browser.js
node --check tools/player-readiness.browser.js
```

Inventory/index validation used the retained renamed jar plus its exact production
classpath, not a stale Maven resource directory. The read-only comparison launched
each bundle with its own matching jar. No corpus rebuild, restricted-data
evaluation, live provider, opponent promotion or new retrieval-accuracy study.
The small QA results above describe software exercises, not general accuracy.

## Retained Failures and Procedure Corrections

- The first restricted Java baseline attempted all 474 tests and reported 18
  failures / 77 errors, principally local-socket permission denials and dependent
  assertions. Its full log and Surefire reports are retained. The unchanged suite
  then passed with local networking permitted; tests were not weakened/skipped.
- An initial browser check assumed tool-call globals persisted; they do not. The
  existing QA page/context was located instead, without replacing its identity.
- A whole-cookie comparison failed because the documented recovery response
  refreshes expiry. Credential values/security attributes were then compared
  separately; identity did not change. Save bytes and original game/round/points
  also matched across startup.
- A lost-advance check compared a committed THINKING response to a later READY
  response. The continuing asynchronous search legitimately changes that state.
  The same game resumed at clue two; checks then required identical game/round,
  immutable progress and scores while allowing documented readiness progression.
  No game was reset or rerolled. Finalized receipts still require full equality.
- The browser runner refused the document-tree script path outside its allowed
  file roots. A copy of the test script/download was placed in its allowed private
  QA workspace, then results were retained in the ignored rename packet.
- The new runtime correctly rejected the old asset inventory. The first two-config
  probe therefore failed before querying. Separate old/new runtime processes
  preserved strict guards and produced the successful read-only comparison.
- Native Chrome showed the disposable HTTPS certificate warning; it was not
  bypassed. A separate byte-matched HTTP fixture was prepared only for local zoom
  testing. Initial commands were rejected for an index outside the CLI's required
  workspace and missing mandatory JVM transport options. Corrected commands used
  a separate copied index and all limits; no application guard was relaxed.
- Native browser automation still could not complete local navigation: the
  extension's cross-site navigation was rejected, and native-control origin
  authorization would have expanded to an unrelated site. That access was not
  pursued. **New native zoom is unverified**, not converted into an emulation pass.
- The first layout screenshot captured the existing entry animation mid-fade.
  A separately labeled settled/reduced-motion screenshot was captured; the
  original was retained. This was a capture issue, not a contrast repair.

Other unchanged diagnostic warnings (JDK native/vector access and CoreNLP sentence
splitter messages during queries) remain in logs. No new correctness conclusion
or silent dependency/preprocessing change is inferred from those messages.

## Reused Evidence and Open Gates

Pack 1.0.3, collection 1.0.2 and source bytes remain exact. Five guided owner source
conclusions are reused only for that unchanged content and prompted scope;
independent approval/calibration remain 0/5. Original five 1.0.2 playtest observations
and the later grouped phone/basic VoiceOver report retain their original runtime/
asset scope. Earlier C4 441/23, alias 474/23, review 474/28, media preview and proposal
probe results are earlier evidence, not added to these new counts.

New physical-phone larger-system-text and detailed spoken-reader announcements/
focus remain unperformed. The original browser emulation explicitly reports
`physicalPhone:false`, `spokenScreenReader:false`, `nativeBrowserZoom:false`.
Actual 200%/400% native zoom was subsequently verified in the linked 2026-11-11
follow-up using a byte-matched loopback HTTP fixture, not the public TLS/proxy
boundary. No new participant or difficulty study is claimed.

Possible instructor starter-code rights, exact component/model distribution,
naming clearance, hosting/budget/backups and exact-cut/publication decisions remain
open. The selected display name is implemented, not another naming-choice gate.
Old C4/pack 1.0.2 media/manifest and real participant receipts are unchanged.
All owned QA listeners are stopped after verification; the local guide does not
authorize public exposure or certificate-warning bypass. No commit, push,
domain/DNS change, purchase, deployment, publication or live/paid model call.
