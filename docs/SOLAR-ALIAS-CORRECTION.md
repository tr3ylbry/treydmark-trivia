# Solar Alias-Only Correction: Pack 1.0.3

Implemented locally on 2026-11-10, on `feat/public-showcase` at unchanged base
`9470f51b76684aa646f530525607ac5e4c682f41` plus preserved uncommitted work.
Owner authorization is the explicit request for this correction, **not** an
independent human factual review or public-release decision.

## Exact Scope

Only pack `solar-system-showcase-clues` advances **1.0.2 -> 1.0.3**. Clue
`solar-voyager-interstellar-01` adds **`Voyager I`** after `Voyager 1`, `Voyager1`.
Collection `solar-system-showcase-sources` stays **1.0.2**, byte-identical, eight
saved sources. All other answers, clue wording, hints, support, difficulty,
attribution and review metadata are unchanged. No global Roman conversion,
fuzzy grading, source intake, retrieval tuning or historical evaluation rerun.

The private prior recommendation/source notes remain untouched at
`drafts/local/solar-alias-review-2026-11-10/DECISION.md`. The new authorization,
before/after preview, actual receipts and verification are separate in
`drafts/local/solar-alias-implementation-2026-11-10/README.md`. That ignored packet
does not exist in a clean clone and must never be statically served.

## New Identities

Separate bundle: `data/releases/solar-standard-alias-v1-0-3/game.json`.

| Identity | Value |
| --- | --- |
| Release catalog | `cluelab-solar-release-catalog@1.0.1` |
| Candidate input catalog | `solar-system-alias-candidate@1.0.3` |
| Pack | `solar-system-showcase-clues@1.0.3` |
| Source scope | `solar-system-showcase-sources@1.0.2` |
| Config/inventory format | `1.3.0` (unchanged format, not content version) |
| Private deployment / loopback | `solar-standard-alias-103` / `https://127.0.0.1:8847` |
| Backend | `127.0.0.1:8817` |
| Runtime | JDK 21.0.13, Lucene 10.6.0, CoreNLP 4.6.0, index schema 3 |

| Exact bytes | SHA-256 |
| --- | --- |
| New pack | `d45146e1e7b0b10cbcd87977593f84b2c749f679fe4c4ea5be2a22432d7cc336` |
| New catalog | `2d270f7cc33395fa465b1ba102561f00cff3c970589f7b96dd86ee0ef995ca60` |
| New inventory | `1d1d146c362bd22d9966379411d35512f4c4d2c753e079e87d617d3aba70ae70` |
| Unchanged collection file | `c410000171a3fc0f45c0a7f0e4af3d38dc0f13379fc08aef1dd03b0f5af4955d` |
| Unchanged source scope digest | `3d7c0cd6188355db3411e364d24bd0aa29d720359b775533b168bdba72d410c6` |
| Retained new runtime jar | `ec270d835936e5ecaef4ee28b8a4f9659d5a38a57743a4072f9ea221126adf80` |

The release exporter now accepts trailing `--catalog <id> <version>` on preparation
commands. Existing defaults/overloads remain byte-compatible. Shared slug/version
validation runs before publication; immutable output, inventory membership/hash,
asset, content and format-version guards remain strict. This is deliberately not
a global catalog registry: choose a new ID/version pair after checking retained
exports. No normal-catalog activation or existing release overwrite occurred.

## Checks Actually Performed

- Starting baseline: **441 Java tests**, packaging, **23 Node tests** passed.
- New coverage: **33 Java cases** (10 catalog, 23 alias/retrieval/recovery).
  Twenty complete real-HTTP fixture games cover six accepted spellings/spacing
  variants and fourteen rejected guesses; duplicate changed guesses are stable.
  Bare `Apollo` is rejected in every case; unrelated clues retain correct scores.
  A private computer spy verifies exact old category/clue/hint inputs and scope;
  the fixture's answers are test-only, never part of the normal UI/runtime.
- Final full `clean verify`: **474 Java, zero failures/errors/skips**, packaging
  passed; all **23 Node tests** passed. The first full attempt had one transport
  EOF in existing `PlayerLimitsHttpTest` after restart, before replay. That unchanged
  six-test class passed separately, then the complete suite passed unchanged.
  Logs preserve both attempts; no retries were added to tests to hide this.
- Default and explicit catalog preparation, exact old default bytes, deterministic
  retries, conflicting immutable output, invalid/incomplete CLI pairs, catalog
  tampering and mismatched inventory versions passed.
- New release inventory and `PackTool validate ... --indexes` passed. The index is
  a byte-for-byte **copy of C4's eight-source index**, not a rebuild. A read-only
  probe compared all five old/new queries: constructed query, index metadata,
  candidate order/scores and evidence identical except response timing. All five
  index files including `segments_1` remained identical to the retained original.
  A separate automated test also checks fresh small-index byte stability.
- Real HTTPS browser game: private fields absent before all five reveals; scripted
  `Voyager I` earned 100, computer independently answered `Voyager 1`. An answer
  delivery was deliberately aborted **after commit**, Reconnect recovered identical
  JSON/points/focus. A changed duplicate preserved the guess and score.
- An actual Java process stop/restart at that scored first clue retained the same
  browser credentials and identical receipt; save bytes were identical across
  startup. The remaining clues completed normally, actual scripted QA result
  **500-500**. This small inspected pack is not a general retrieval measurement.
  Summary reload, zero-score replay, original completed receipt and a late answer
  against the old game all remained stable. Keyboard actions and a narrow replay
  layout passed; disabled/private routes returned 404. A second JVM was rejected
  by the native private-runtime lock. Both owned servers/QA context were stopped.
- A durable regression opens an old 1.0.2 rejected receipt under the new catalog:
  it remains zero, including a late corrected submission, without save-byte writes.
  Separately the **actual** old human receipt SHA stays
  `2521a72ef8fe23456624ad57e7a955b8f420f6af93b4dcaa9c8f2580821d10d1`,
  with original **200-500** scores and Voyager zero; it was never loaded for mutation.
  All 15 retained media/receipt/feedback hashes and C1-C4 bundles match their prior bytes.

Commands run from the checkout:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp clean verify
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs tools/review-runtime-dependencies.test.mjs tools/player-operations-config.test.mjs
```

For local validation/launch, use the packet's two launch scripts and the exact
private root; generic fresh preparation/reuse commands are in
[Player Release](PLAYER-RELEASE.md#explicit-catalog-identity). New release validation:

```sh
export CLUELAB_ASSISTANCE_ENABLED=false
unset CLUELAB_GAME_STORE_ROOT
export CLUELAB_DATA_ROOT="$PWD/drafts/local/solar-alias-implementation-2026-11-10/runtime"
mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='verify data/releases/solar-standard-alias-v1-0-3/game.json'
mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate data/releases/solar-standard-alias-v1-0-3/game.json --indexes'
bash drafts/local/solar-alias-implementation-2026-11-10/launch-player.sh
# Second terminal:
bash drafts/local/solar-alias-implementation-2026-11-10/launch-proxy.sh
```

The scripts use the retained new jar/classpath, bounded transport settings and
disposable local certificate. Stop both with Ctrl+C. Do not use this TLS fixture
for public hosting. Do not clear/reset the QA store or replace an old identity as
a recovery technique; a future participant run needs separately retained saves.

## Preserved Evidence and Remaining Gates

The old rough cut stays labeled **C4/pack 1.0.2**. Its MP4 SHA remains
`e316babacd90543791a8aaab230e5de1188034224031ba3c8024779d5442f13d`;
manifest SHA remains
`7c407434446da81941d07651c402cc618e0ecc2d504f379f41b415bed1faf3e0`.
No new video, relabeling, historical rescoring or old feedback edits.

Old **five human observations / one participant** belong only to 1.0.2; new-version
human observations are **zero**. Independent source review/calibration stay 0/5;
starter 0/60 unchanged. C4's 441/23, five private preview tests and 104 prior
read-only probes remain earlier evidence, not added to this stage's totals.
Physical phone, spoken screen reader, native zoom and broader device checks
remain pending. Lead-only/revision limitations remain. Accepted credits/media
sharing stays accepted; software/model ownership/licensing, naming, host/budget,
backup policy, exact-cut publication and public deployment are separate open gates.

Next: settle the wider candidate, collect the pending source/device review, then
recapture against the selected exact new pack/runtime rather than relabel old
footage. Live assistance stayed disabled; zero live/paid model calls, commits,
pushes, purchases, deployment or publication.
