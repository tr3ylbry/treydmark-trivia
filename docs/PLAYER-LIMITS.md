# C2 Visitor Limits and Deadlines

Implemented 2026-11-10 for **local verification**, not public deployment. C2 is
the separate `data/releases/solar-standard-c2` output: configuration/inventory
version **1.1.0**, unchanged source/pack **1.0.2**, five provisional Standard
clues/eight sources. The C1 bundle at `data/releases/solar-standard` is preserved.
No new dependencies, provider calls, scoring rules or public assets were added.

## Policy and Tradeoffs

Limits are explicit `playerLimits` schema-1 configuration, validated before
startup and pinned by the release inventory. `prepare-c2` uses these defaults;
an optional final JSON settings argument requires every setting and a new output.
Unknown/missing/noninteger/out-of-range settings fail, never become unlimited.
Normal local/workshop and retained C1 configurations omit this policy and retain
their old behavior; they are not substitutes for a public-access configuration.

| Resource | C2 Default | Behavior |
| --- | --- | --- |
| Active identity admission | 24 total, 6 per actual peer address | Leaves the existing hard store cap at 32, not an increased cap. No unexpired owner is evicted. Every existing session counts toward the soft total. Recovery allocates no new identity. |
| New identity rate | 3 per peer / 12 globally per 60-second fixed window | Both anonymous GET creation and explicitly confirmed new-identity POST use the same admission path. Attempts reaching admission consume rate budget even when active capacity is full. |
| Rate bookkeeping | At most 128 peer entries | Expired windows pruned on admission. Full table rejects new peers rather than evicting live buckets. Windows are in memory and reset on restart. |
| Durable admission binding | One target-specific address hash per new session, at most 32 sessions | Binding/absolute creation time saved before acknowledgement, surviving restart. No raw IP or cookie is persisted in this field; hashes are pseudonymous, not anonymous. Never sent to clients/retrieval. |
| HTTP work | 4 fixed workers, 16 queued dispatches, 48 total JDK connections | No caller-runs policy, unbounded queue, virtual-thread fallback or replacement pool. JDK closes dispatches rejected before headers are parsed. |
| Dispatch-to-handler budget | 1,000 ms | Includes waiting and header parsing. When a parsed request reaches the handler late, return 503 with Retry-After: 2 and recovery guidance before any mutation. |
| Request headers and body | 5 seconds together, 8 KiB header section / 40 fields, existing 4 KiB JSON body | JDK timers close slow/incomplete connections; no new identity or game action is acknowledged. No drain of an unread body after rejection. |
| Response / idle transport | 10-second response phase, 5-second idle, 8 idle connections; 1-second timer ticks | JDK deadlines have timer granularity, not exact millisecond cutoffs. A timed-out or saturated unparsed connection can close without JSON; client Reconnect remains necessary. |
| Search scheduling | 1 fixed worker / 8 queued searches | Separate 2-second queued and 5-second running deadlines. Queue overflow commits engine-unavailable; elapsed deadlines commit timeout/no-answer. |
| Search cancellation | Interrupt and purge expired queued tasks; remove canceled timer entries | A non-cooperative engine can occupy the one worker until it returns or the process restarts. No replacement worker is spawned. Later queued clues expire without invoking it. |

Six shared-address identities are intentional, rather than one person per IP.
This is not protection against distributed addresses, IPv6 rotation or every
denial of service. The current loopback peer is normally 127.0.0.1, so all local
browsers share that allowance. `Forwarded` and `X-Forwarded-For` do not affect
admission. A future reverse proxy would also appear as one peer until **C3**
defines and verifies its trusted-proxy boundary; do not expose this launcher by
tunneling or by trusting arbitrary forwarded headers.

Valid recovery credentials authenticate through the existing game service before
receiving recovery treatment. Unknown/malformed/expired cookies still follow
410, not a new identity or admission preference. Explicit confirmed replacement
creates a separate identity subject to all new-visitor limits; it cannot transfer
history or bypass a full store. Limits do not renew the absolute two-hour expiry.

Admission refusals return **429 / Retry-After** with instructions to retain cookies
and reconnect. They issue no Set-Cookie and do not modify unexpired saved games.
Rate windows are not a reservation: capacity may still be occupied at retry time.
Authenticated reads/play bypass new-visitor budgets, **not** the shared transport
queue or ownership/origin checks. Availability under arbitrary network attack is
not claimed.

## Real Deadlines, Not Client Timeouts

Use a **dedicated JDK 21 process**, with the JDK HTTP properties installed at JVM
startup. C2 refuses missing/mismatching settings before creating its durable
store/listener; it does not set them late or weaken a failure into local mode.
Embedding in a shared JVM that previously initialized HttpServer is unsupported.
The [JDK HTTP settings](https://docs.oracle.com/en/java/javase/21/docs/api/jdk.httpserver/module-summary.html)
are process-wide implementation settings, not per-exchange API controls.

Important unit discrepancy: that module page describes maxReqTime/maxRspTime in
milliseconds, but the installed **Temurin 21.0.13** `ServerImpl.getTimeMillis`
converts those property values **from seconds**. The shipped `lib/src.zip` was
inspected and real slow-socket tests verify `2` closes in seconds, not `2000`.
The defaults therefore set `5` and `10`. See the
[OpenJDK 21 implementation](https://github.com/openjdk/jdk21u/blob/master/src/jdk.httpserver/share/classes/sun/net/httpserver/ServerImpl.java).
Clock/timer intervals are separately pinned to 1,000 ms; reverify on a JDK change.

An interrupted request may have committed before the connection closes. Never
replace its intention or guess automatically: Reconnect reads the original
durable result. Search deadlines are checked at worker start and result commit,
not only by a scheduled callback. A stale queued-timeout callback cannot seal a
search after its running deadline was selected. Late results cannot replace a
sealed commitment/evidence/receipt or award again. Restarted THINKING remains an
honest interrupted no-answer; recovery never reruns a committed search.

Fixed worker counts bound concurrency, not disk or CPU execution time. Atomic
save I/O remains under the game lock; a stuck filesystem or non-cooperative engine
can require an operator restart. This stage does not claim hard-killed searches,
power-loss durability, distributed storage, throughput guarantees or a public
load/security audit. C3 must add operational health/monitoring/restore practice.

## Prepare, Validate and Launch

From the repository root, JDK 21/Maven 3.9.x with cached dependencies:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp clean verify
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='prepare-c2 drafts/solar-system-v2/preview/candidate/catalog.json drafts/solar-system-v1/credits.json data/releases/solar-standard-c2 indexes/player-release/solar-standard-c2 solar-system-exploration standard 8813'
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='verify data/releases/solar-standard-c2/game.json'
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='index data/releases/solar-standard-c2/game.json'
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='validate data/releases/solar-standard-c2/game.json --indexes'
```

The retained bundle already exists; preparation is an identical immutable retry,
not an overwrite. Indexing reuses a matching source-only index; it does not rebuild
historical indexes. `PlayerRelease jvm-options <game.json>` prints the exact
required settings. Launch with these **process-scoped** options:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false \
  CLUELAB_GAME_STORE_ROOT=drafts/local/solar-release-c2-games \
  MAVEN_OPTS='-Djdk.httpserver.maxConnections=48 -Dsun.net.httpserver.clockTick=1000 -Dsun.net.httpserver.drainAmount=0 -Dsun.net.httpserver.idleInterval=5 -Dsun.net.httpserver.maxIdleConnections=8 -Dsun.net.httpserver.maxReqHeaderSize=8192 -Dsun.net.httpserver.maxReqHeaders=40 -Dsun.net.httpserver.maxReqTime=5 -Dsun.net.httpserver.maxRspTime=10 -Dsun.net.httpserver.timerMillis=1000' \
  mvn -o -q exec:java -Dexec.mainClass=main.GameServer -Dexec.args='data/releases/solar-standard-c2/game.json'
```

Open <http://127.0.0.1:8813/>. Stop only that owned process with Ctrl+C. No
operator/request routes or ledger, source intake, assistance or paid call is used.

## Recovery, Privacy and Rollback

The new configuration path has a **new target/cookie namespace**, not migrated C1
saves. Keep the same C2 config path, inventory, index path, private save root and
browser cookies on restart. The save codec reads old sessions without an admission
field; no provenance is retroactively assigned. New sessions' optional private
`admissionPeer` hash is discarded with their expired session during existing
maintenance, not on a new secure-erasure schedule.

The old C1 runtime need not understand that new private field. Roll back by
stopping C2 and starting the retained C1 bundle at **its own** original path/store;
never feed C2 saves into an older runtime or merge/edit stores. Current runtime
still verifies C1's unchanged inventory and public-asset hashes. No C1/normal
catalog, pack, index or receipt is overwritten. Backups, actual proxy/TLS/Secure
cookies, production storage paths and public-origin support remain C3 work.

## Verification and Measured Bounds

See [dated evidence](engineering/2026-11-10-player-limits-c2-verification.json)
for preserved fingerprints and exact scope. Final clean verification passed
**406 Java tests (28 new), 14 Node tests and packaging**, with no failures,
errors or skips. New focused tests:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -B -ntp -Dtest=PlayerLimitsTest,PlayerLimitsHttpTest test
env CLUELAB_ASSISTANCE_ENABLED=false node --test tools/prepare-external-challenge.test.mjs tools/review-external-challenge.test.mjs tools/player-presentation.test.mjs
```

Run HTTP tests with local bind permission. Baseline first attempted without it
and failed on socket permission; the permitted baseline passed 378 Java/14 Node
and packaging. Test fixture assumptions about temporary canonical paths and
active/completed response shapes were corrected before successful verification.

Measured bounds are intentionally small: unit checks admit six same-peer owners
over rate windows and 24 total across peers; rejected floods retain bounded
bookkeeping. Real JDK child servers with two workers/two queued slots close slow
headers/bodies under a two-second deadline plus timer granularity (asserted below
six seconds), close overflow connections and send parsed expired work 503/retry
guidance. Real HTTP checks retain saves byte-for-byte on rejected admission,
verify forged forwarding is ignored, preserve owner separation/restart and finish
five engine-failed clues with duplicate/replay receipts. Non-cooperative search
tests use a latch-controlled **test-only** engine, prove one invocation/worker,
queued expiry, zero retained canceled timers and stable late-result receipts.

Browser checks use the real launcher/engine and fresh private stores: supported
aliases/wrong grading, optional hints, lost committed start/answer/advance/fifth
answer/replay delivery, exact same-game process restart, keyboard/phone recovery,
five-row/40-link review, missed filter and 320/390/768/1280px layouts. Actual
cookie-free responses were 200/200/200/429, with a real 60-second retry message;
the blocked phone visitor later entered a separate empty session after the window.
The main game finished **400-500**. Replay finished **500-100** with its first
computer commitment retained and four later unavailable-index no-answers; only
the new owned C2 index was temporarily moved and restored byte-for-byte.
These are scripted regression games, **not** new retrieval accuracy or human
playtests. No real phone/spoken-screen-reader or human content approval inferred.
A final post-build recovery/replay completed **0-500** against the restored index,
preserved both earlier receipts and verified all eight excluded/private routes
returned 404. Owned verification servers/browser contexts were stopped; the
separate C2 configuration, index and private QA saves remain recoverable.

Next: **C3**, explicit public origin/proxy/Secure-cookie configuration, supported
private persistent storage, backup/restore, monitoring and recovery operations.
Rights/naming, human review, actual devices/speech and final Labs publication
remain separate gates. The credits/media-sharing approach is already accepted.
