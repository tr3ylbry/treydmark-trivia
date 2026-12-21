# Solar System and Space Exploration: local candidate

Step 1 completed 2026-11-10. New source/pack **1.0.2**, five provisional Standard
clues over eight saved Wikipedia leads. The topic is the assistant-recommended
implementation default announced in the chat. The owner accepted the
[credits and sharing approach](RELEASE-DECISIONS.md); no new video or public
deployment is claimed. The old Kanye candidate remains preserved separately.

## Launch the retained local game

Use this working tree, JDK 21 and Maven 3.9.x. From the repository root:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false CLUELAB_GAME_STORE_ROOT=drafts/local/solar-system-showcase-2026-11-10/player-saves mvn -o -q compile exec:java -Dexec.mainClass=main.GameServer -Dexec.args='drafts/local/solar-system-showcase-2026-11-10/player/game.json'
```

Open <http://127.0.0.1:8811/>. Choose **Solar System and Space Exploration**, then
**Standard**. This isolated catalog also contains copied local starter/demo packs;
it is not the intended public release-only content bundle. The normal catalog,
default topics and existing servers were not changed. Verification server stopped;
catalog, indexes and private saves retained. Stop the owned process with Ctrl+C.

Restart with the same path/configuration and browser cookies to recover an
unexpired game. Sessions expire two hours after creation. Review downloads are
not restorable saves. The per-target limits and single-process/POSIX assumptions
from [durable games](DURABLE-GAMES.md) remain unchanged.

## Content and attribution

Five original questions cover planetary landscapes, a gas giant, planetary
discovery, a lunar milestone and an interstellar probe. Hints remain optional for
players and public to both participants. The author-reviewed answer support is
separate from the computer's retrieved passage.

Ten leads were captured successfully. Before evaluation, two background articles
were set aside for further context review; the final eight-source selection was
explicitly recaptured from cache with unchanged fingerprints. Earth, Sun and Venus
provide context beyond the five answer articles. See the
[selection record](../drafts/solar-system-v1/README.md),
[eight-source credits](../drafts/solar-system-v1/credits.json), and
[private review](../drafts/solar-system-v2/README.md) (answer spoilers).

NASA contexts corroborate the selected factual premises. Full incidental leads
and historical contributor/import conditions were not exhaustively audited.
Sources are latest-render lead extracts with observed revisions, not guaranteed
immutable full-article archives. Source text remains unchanged. Standard remains
provisional, with human reviewed/playtested/calibrated coverage each **0/5**.

## Actual checks and measurement

- Fresh starting build: 355 Java tests, no failures/errors/skips, packaged jar.
  Existing three-file Node command: 14 tests passed. Assistance disabled.
- Both draft exports validate and reconstruct; all nine review flags have explicit
  decisions; reviewed candidate has exactly five Standard / zero Easy / zero Hard.
- Inspected the fingerprinted activation plan, activated only the isolated target,
  and verified all six source indexes and the new eight-document scope.
- Unchanged plain-text/Jelinek–Mercer baseline: **5/5 first, 5/5 Hit@10,
  MRR@10 1.00**. Five inspected development clues; not held out or general accuracy.
- Two scripted browser games completed (Player 400 / Computer 500, then 500 / 500).
  Covered a wrong answer, Red Planet nickname and compact spacecraft aliases,
  pre-reveal private-field absence, hint/submit/advance keyboard controls, lost
  committed-answer response and Reconnect focus, duplicate scoring, missed-only
  review, explicit replay and immutable earlier receipts.
- A real process stop/restart recovered the same game with its complete scored
  JSON state, commitments and scores equal (object-key order ignored).
- Browser layouts at 320/390/768/1280px had no horizontal page overflow. Five
  review rows and 40 source links were present; results downloaded privately.
  Six direct private/admin paths returned 404. No screen-reader, physical-device,
  independent human playtest or exhaustive browser/security audit performed.

The browser harness initially assumed an exact difficulty label, a request base
URL, persistent tool globals, Node dynamic imports and an active-round result at
game completion. Those harness assumptions were corrected against the actual
UI/API; they were not application defects or reasons to change game behavior.
Deliberately aborted response requests account for the two expected browser
network errors. Existing Lucene vector and CoreNLP sentence-split diagnostics
remain visible; no new scorer/runtime change was made to suppress them.

Private logs, receipts and the exact local plan live under
`drafts/local/solar-system-showcase-2026-11-10/` and must stay out of public assets.
The tracked verification summary records final outcomes and fingerprints.

## Reproduce in a fresh isolated target

Reconstruct the [draft and reviewed candidate](../drafts/solar-system-v2/README.md)
first, then use new output names/port/index root with the existing
[activation runbook](PACK-ACTIVATION.md). The original target was prepared using:

```sh
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='sandbox data/game.json drafts/local/solar-system-showcase-2026-11-10/player indexes/solar-system-showcase-2026-11-10 8811'
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='index drafts/local/solar-system-showcase-2026-11-10/player/game.json'
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='activation-plan drafts/local/solar-system-showcase-2026-11-10/player/game.json drafts/solar-system-v2/export drafts/solar-system-v2/review.json 1.0.1 drafts/local/solar-system-showcase-2026-11-10/plan'
```

Inspect the exact plan, then explicitly activate its isolated target. Do not run
activation preparation blindly against the already-activated retained target.

To roll back this retained isolated activation, first stop its owned server:

```sh
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='rollback drafts/local/solar-system-showcase-2026-11-10/player/game.json drafts/local/solar-system-showcase-2026-11-10/plan'
```

Rollback is documented, not performed in this pass; the launchable candidate is
retained. Existing automated activation/rollback regressions remain applicable.

## Next step

The initial ClueLab feature proposal is written in
[the public-release plan](PUBLIC-RELEASE-PLAN.md). Next is implementing the minimal
public release bundle and fair admission/resource/deadline controls, followed by
HTTPS/hosting/backup/accessibility work. The current 32-session exhaustion finding
remains open. Record the replacement walkthrough after release behavior is stable.
Live assistance remains disabled; zero live/paid model calls. Nothing deployed,
published, committed or pushed by this step.
