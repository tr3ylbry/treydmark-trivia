# C3: HTTPS proxy and private player operations

**Current candidate:** see [C4 readiness and launch](C4-READINESS.md). C3 below is
a preserved dated checkpoint. Its frozen inventory/launch examples require the
matching pre-C4 runtime/assets; current assets deliberately require the separate
`solar-standard-c4` bundle. Do not edit or bypass an old inventory to launch it.

Implemented for local verification on 2026-11-10. This is a single-host release
configuration and an operational rehearsal, **not a deployed service**. C1/C2
bundles, the normal catalog, source/pack 1.0.2, grading and public assets remain
unchanged. Live assistance stays disabled. Human content review, real-phone and
spoken screen-reader checks, rights clearance and final publication remain open.

## Configuration and trust boundary

`data/releases/solar-standard-c3/game.json` is immutable config/inventory 1.2.0,
with five Solar Standard clues/eight sources. It preserves C2's limits and adds
`playerOperations` schema 1. The prepared candidate uses the **rehearsal** origin
`https://127.0.0.1:8844`, deployment ID `solar-standard-rehearsal`, and trusted proxy
peer `127.0.0.1`. It does not select the eventual public hostname or hosting vendor.

To select a real origin, copy `data/player-operations.example.json`, choose a
stable deployment ID, and prepare a **new bundle** with `PlayerRelease prepare-c3`.
Do not edit an existing inventory/config to turn the rehearsal into production.
The origin must be canonical HTTPS with no path, trailing slash, credentials,
query or explicit default port. The player currently mounts at the origin root;
a Labs case-study page can link to it. Subpath mounting, iframe permission and a
multi-hop/CDN proxy topology are not implemented by this milestone.

The Java listener remains `127.0.0.1:8814`. An HTTPS reverse proxy on the same host
must validate the public Host and **strip/overwrite**, rather than append:

| Backend header | Required value |
| --- | --- |
| Host | Exact backend authority, e.g. `127.0.0.1:8814` |
| X-Forwarded-Proto | `https` |
| X-Forwarded-Host | Exact configured public authority, including a non-default port |
| X-Forwarded-For | One literal address from the proxy's actual client connection; no chain, port, hostname or zone ID |
| Forwarded | Absent |

Only the declared literal loopback proxy peer is trusted. Missing, duplicated,
comma-separated or mismatched trusted headers reject with 403 before admission.
Other forwarding headers confer no trust. Anyone who can connect locally can
impersonate that proxy: use a dedicated OS account/host and keep the backend
inaccessible to untrusted local users or containers. This is not mutual TLS.

The public Origin is checked instead of the backend URL; POST requires it plus
the existing request header. Foreign-origin/API cross-site requests reject.
An origin-free, cross-site top-level GET navigation to `/` is allowed so links
from Labs work; it allocates no session itself. Assets and API stay on the same
origin; there is no CORS access or public health/admin endpoint.

Cookies use a target-specific `__Host-` name, `Secure`, `HttpOnly`, `SameSite=Strict`,
`Path=/`, no Domain, and the remaining original two-hour lifetime. Old local/C2
cookies cannot import games. Recovery targets derive from the deployment ID and
public origin, not the checkout/config/data-root path. Restoring the same target
at another path preserves ownership and absolute expiry. Changing origin/ID
deliberately starts another namespace. Rate windows/counters reset on restart;
saved admission hashes and game receipts retain C2 behavior.

## Persistent storage

C3 requires an absolute `CLUELAB_DATA_ROOT`; there is no temporary/default fallback.
Remove `CLUELAB_GAME_STORE_ROOT` when running C3. The latter still configures
unchanged local/C1/C2 workflows. C3 resolves `indexBase: "@data/indexes"` beneath
the selected data root. In-checkout rehearsal roots must be below ignored
`drafts/local`; production roots must be on an operator-selected persistent volume,
outside build/public/repository internals. Create its parent first.

The root and descendants must belong to the server user, with POSIX directories
0700 and files 0600; symlinks/nonregular files fail. Existing unsafe permissions
are rejected, not silently repaired. The offline indexing command seals newly
created Lucene files while holding the runtime lock. Do not copy private trees
with a tool that changes permissions. Protect ancestor directories and the host.

The data root holds `indexes/`, `games/<target>/state.json`, private lock files and
`health.json`. A restored root additionally holds `release/`. One root-wide OS
lock prevents concurrent launches/indexing/backups; the existing target writer
lock remains. C3's PackTool index command also uses this lock. In-place C3
`--rebuild` is rejected; prepare new versioned content separately.

Atomic, checksummed game commits retain the existing fail-closed semantics and
32 MiB save bound. This is local single-writer POSIX storage: network filesystem
lock/rename semantics, replicas, power-loss durability and cloud-volume behavior
have not been established. Restarts never extend sessions or create cloud saves.

## Rehearse locally

Use JDK 21 and Maven 3.9.x from the repository root. All commands below keep model
assistance off. The retained candidate needs only its indexes and private runtime:

```bash
export CLUELAB_ASSISTANCE_ENABLED=false
unset CLUELAB_GAME_STORE_ROOT
export CLUELAB_DATA_ROOT="$PWD/drafts/local/solar-release-c3-runtime"
mvn -o -q exec:java -Dexec.mainClass=main.PlayerAdmin \
  -Dexec.args='index data/releases/solar-standard-c3/game.json'
```

Set the exact C2 transport options **before starting the dedicated JVM**. Inspect
them with `PlayerRelease jvm-options data/releases/solar-standard-c3/game.json`:

```bash
export MAVEN_OPTS='-Djdk.httpserver.maxConnections=48 -Dsun.net.httpserver.clockTick=1000 -Dsun.net.httpserver.drainAmount=0 -Dsun.net.httpserver.idleInterval=5 -Dsun.net.httpserver.maxIdleConnections=8 -Dsun.net.httpserver.maxReqHeaderSize=8192 -Dsun.net.httpserver.maxReqHeaders=40 -Dsun.net.httpserver.maxReqTime=5 -Dsun.net.httpserver.maxRspTime=10 -Dsun.net.httpserver.timerMillis=1000'
mvn -o -q exec:java -Dexec.mainClass=main.GameServer \
  -Dexec.args='data/releases/solar-standard-c3/game.json'
```

Opening backend HTTP directly returns 403. For a **local-only** TLS check, create a
disposable one-day certificate in ignored owner-only storage, then in a second
terminal run the single-threaded rehearsal fixture:

```bash
mkdir -m 700 drafts/local/c3-tls
umask 077
openssl req -x509 -newkey rsa:2048 -nodes -subj '/CN=127.0.0.1' \
  -addext 'subjectAltName=IP:127.0.0.1' -days 1 \
  -keyout drafts/local/c3-tls/key.pem -out drafts/local/c3-tls/cert.pem
python3 tools/local-player-https.py \
  --cert drafts/local/c3-tls/cert.pem --key drafts/local/c3-tls/key.pem
```

Open `https://127.0.0.1:8844/`. The certificate is self-signed; a browser will need
an explicit local testing exception. Do not install it as a trusted public
certificate. This loopback fixture is **not a production proxy**; it serializes
requests and does not model public throughput. Stop both processes after testing.
No production certificate, DNS, external listener or hosting service is created.

Preparing another bundle uses the original reviewed candidate and accepted credits:

```bash
mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease \
  -Dexec.args='prepare-c3 drafts/solar-system-v2/preview/candidate/catalog.json drafts/solar-system-v1/credits.json data/releases/NEW-BUNDLE data/player-operations.example.json solar-system-exploration standard 8814'
```

Choose a new output and correct operations file; never overwrite previous bundles.

## Cold backup and restore

Stop the player first. Keep its matching application checkout/JDK and configuration.
Backups are **private**: they contain answer keys, source excerpts, pseudonymous
ownership/admission hashes and committed player guesses. They are not a public
release bundle. Keep them outside served folders; use protected storage and
operator-managed encryption if transferring them off-host.

```bash
mvn -o -q exec:java -Dexec.mainClass=main.PlayerAdmin \
  -Dexec.args='backup data/releases/solar-standard-c3/game.json drafts/local/c3-backup-001'
mvn -o -q exec:java -Dexec.mainClass=main.PlayerAdmin \
  -Dexec.args='restore drafts/local/c3-backup-001 drafts/local/c3-restored-001'
```

Backup refuses a running runtime/target writer. It copies the exact release,
indexes (including retained pinned-version indexes), and current target's committed
state; pending saves, locks, health and other target stores are excluded. It bounds
the snapshot to 2,048 files/128 MiB, with a 32 MiB per-file cap and bounded tree
entries. SHA-256 file membership, current Lucene/CoreNLP versions, release inventory,
index metadata, saved-state checksum and semantic/pinned-content validity are
checked. Copied bytes are validated before the immutable backup appears.

Restore requires a new, separate, nonexistent directory. It checks the complete
manifest, restores owner-only files into a private staging tree, validates it and
atomically publishes the new tree. Existing destinations are never overwritten;
bad, incompatible, oversized or symlinked inputs leave no restored destination.

Select the restored tree explicitly, keeping the same origin/ID:

```bash
export CLUELAB_DATA_ROOT="$PWD/drafts/local/c3-restored-001"
mvn -o -q exec:java -Dexec.mainClass=main.GameServer \
  -Dexec.args='drafts/local/c3-restored-001/release/game.json'
```

Use the same browser cookie; reload/Reconnect recovers the original receipt until
its original expiry. A restored old snapshot loses later commits: do not treat
that as successful lost-response recovery. No zero-loss disaster-recovery claim.

No retention/deletion/backup schedule is enabled automatically. Before hosting,
choose an acceptable backup interval/downtime and recovery objective, keep at
least a last-known-good backup off the live volume, and rehearse a fresh restore.
Record its timestamp and actual restore time. Backup frequency cannot extend
two-hour sessions. Never copy the live save manually as a consistency guarantee.

For rollback, stop the current player, preserve its root, and select a validated
matching prior C3 software/bundle/root (or restore into another new root). C1/C2
use their original independent launch/store; they cannot read a C3 target just by
changing an environment variable. Never downgrade a C3 store into C1 or rebuild
its indexes in place. Keep original roots/backups until the replacement is verified.

## Monitoring and response

A bounded single background worker writes private atomic `health.json` every five
seconds. `PlayerAdmin status <config>` prints bounded JSON and exits nonzero for
degraded/stale/stopped/missing/invalid status. It checks matching target/config,
timestamp age (15 seconds), and that the runtime lock is held. No public endpoint
exposes counters or session data. Counter labels are fixed, not URLs or player text.

| Signal | Operator response |
| --- | --- |
| Missing/stale/stopped heartbeat | Check the process, disk and supervisor; investigate before restart; a fresh timestamp alone is not a hard availability proof |
| Storage failure or save taking over five seconds | Stop new traffic; preserve files; inspect volume/permissions/capacity; restart and reconnect only after repair |
| Missing/mismatched index | Remove traffic/readiness; preserve data and restore a matching verified index; existing games still retain honest failure behavior |
| Search active beyond deadline plus one second | Noncooperative engine may require restart; no replacement worker is spawned |
| Sustained HTTP 429 / 5xx / search timeout or no-answer counters | Inspect saturation and error logs; retain visitor retry guidance; do not clear valid saves or blindly raise limits |

Metrics include bounded HTTP active/queue counts, handled requests/429/5xx,
search active/queue/longest duration/timeout/no-answer counts, storage failure and
save duration. They exclude cookies, addresses, questions, answers and individual
session IDs. Counters are process-local; crashes reset them. Unparsed connection
rejections are not counted by application HTTP counters. Stale heartbeat detection
also covers a stuck monitoring filesystem call; monitoring cannot repair disk hangs.

An external supervisor, alert receiver, bounded log rotation, real HTTPS proxy
health checks and persistent volume/off-host backup policy still need to be
configured for the selected host. They were not provisioned or simulated as live
services here. Use a direct single-hop proxy, frontend body/connection/deadline
limits and matching backend settings; set public TLS/HSTS policy at that proxy
after selecting/validating the actual hostname. Broader host/security/accessibility
and rights checks remain C4/release gates.

See `docs/engineering/2026-11-10-player-operations-c3-verification.json` for the
actual bounded local verification, preservation evidence and omissions.

The verified baseline was 406 Java tests; the final clean build passed **439 Java
tests** (33 new operations tests) plus **14 Node tests** and packaging. C1/C2/C3
inventories, the new private source index, and the normal catalog/index checks
passed. The normal ignored indexes were initially absent; five small source
collections were built without `--rebuild` before that compatibility check. No
historical index or benchmark measurement was changed.

Two HTTPS browser games covered desktop keyboard and emulated mobile touch,
aliases, deliberate incorrect answers, hints, evidence, replay and recovery.
A deliberately lost answer response and a real abrupt backend restart preserved
the original receipt. A stopped-player backup/fresh restore retained identical
save bytes and the same browser's scores/completed receipts, and gameplay continued
at the new data/config path. Backup plus restore took 2.128 seconds locally for
19 files; this is not a hosting recovery objective or performance guarantee.

The real CLI health rehearsal exposed a native POSIX lock issue that same-JVM
overlap checks had masked: reading/closing the process's own lock file dropped
the native lock. Traversal now checks attributes without reading lock bytes;
leases retain their FileLock and avoid reopening held files in the same process.
A separate OS-process regression and real live backup rejection verify the fix.
All 94 pre-existing selected release/Solar/web files match their starting hashes;
394 of 405 pre-existing files are unchanged, with 11 intentional code/guide edits.
Owned verification listeners were stopped. C4 remains next.
