# Release-only player configuration

Current named candidate: [Treydmark Trivia local release](TREYDMARK-TRIVIA-LOCAL-RELEASE.md).
The C1 instructions and measurements below are retained historical evidence,
not the matching runtime/inventory for the renamed assets.

C1 implementation, 2026-11-10. The separate [C2 limits/deadline candidate](PLAYER-LIMITS.md)
now adds fair admission and bounded transport/search work without changing this
retained bundle. Use that guide for the current local verification launch.
This original C1 is a **loopback verification candidate**, not
a public launch recipe. Capacity/deadline, HTTPS/proxy/cookie, storage/backup,
monitoring, rights/content and accessibility gates remain open in
[the initial scope](INITIAL-PUBLIC-RELEASE.md).

## Included surface

`data/releases/solar-standard/game.json` explicitly selects
`playerProfile: release`. Its separate catalog advertises only **Solar System
and Space Exploration / Standard**, five clues, source/pack **1.0.2**, eight
documents. It copies the reviewed collection, pack and snapshot bytes unchanged;
only the catalog wrapper/defaults/difficulty declarations are new. Normal
`data/game.json` and the copied multi-topic local rehearsal are unchanged.

The release launcher never constructs a topic-request ledger or readiness lease.
`topicRequestsEnabled: false` hides the request UI and prevents request loading.
The server independently restricts its API to sessions/confirmed replacement
identities and five-clue games/read/answer/advance. Request, operator, provider
and legacy standalone-round endpoints are unavailable. Disabled API paths are
rejected before reading a game cookie or body. Existing Host/Origin/mutation
header checks remain; network listening stays on 127.0.0.1.

The same five allowlisted player assets serve both local and release profiles.
The private workshop is a separate executable/origin, never a GameServer route.
The application jar still contains operator CLI/classes/resources; C1 does not
claim a trimmed executable distribution or resolve its dependency licenses.

## Exact inventory and private content

`release-inventory.json` pins **13 server-only files** (configuration, catalog,
collection, private pack, eight snapshots and source credits) and **five served
classpath assets**. The inventory itself is an additional server-only control
file. No catalog, pack, snapshot, credits JSON or inventory file is a public HTTP
asset. Players receive safe availability and, after scoring, labeled evidence
through the existing API.

Startup verifies file membership/hashes, exact single-topic/difficulty eligibility,
source-credit matching, baseline processing/scorer and packaged player-asset
hashes. Missing/extra files, changed content/settings or stale assets fail startup;
there is no fallback to the normal catalog or local request mode. Unknown/null/
non-string profile values also fail. Profile omitted or explicitly `local` retains
the existing local behavior, including requests and legacy round APIs.

Authoring proposals, previews, raw capture/response history, source/editorial
decision documents, requests, saves, old media, benchmarks and models are not
copied into this content bundle. The frozen pack's review metadata describes the
original candidate; its external review-decision hash is retained in inventory
provenance. The original decision remains in the draft candidate, not the runtime
directory. Source/pack versions and factual/difficulty review statuses are unchanged.

The inventory is a reproducibility/drift check under trusted local administration,
not a signature or protection against an administrator replacing all files and
hashes. It is not rights, security, human-content or publication approval.

## Prepare, verify and launch locally

Use JDK 21, Maven 3.9.x and the existing cached dependencies. From the repository
root, keep live assistance disabled:

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q compile exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='prepare drafts/solar-system-v2/preview/candidate/catalog.json drafts/solar-system-v1/credits.json data/releases/solar-standard indexes/player-release/solar-standard solar-system-exploration standard 8812'
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PlayerRelease -Dexec.args='verify data/releases/solar-standard/game.json'
env CLUELAB_ASSISTANCE_ENABLED=false mvn -o -q exec:java -Dexec.mainClass=main.PackTool -Dexec.args='index data/releases/solar-standard/game.json'
env CLUELAB_ASSISTANCE_ENABLED=false CLUELAB_GAME_STORE_ROOT=drafts/local/solar-release-games mvn -o -q exec:java -Dexec.mainClass=main.GameServer -Dexec.args='data/releases/solar-standard/game.json'
```

Open <http://127.0.0.1:8812/>. Only Solar Standard is available. Stop the owned
server with Ctrl+C. These commands perform no upload/deployment or provider call.
Maven `-o` controls dependency access; the release commands themselves perform no
source intake or generation. Existing real Wikipedia snapshots are used offline.

Preparation is atomic/immutable through the existing artifact publisher. An
identical retry preserves bytes. Changed inputs, settings or assets require a
new output/version and inventory; no blind overwrite. The CLI confines inputs to
this checkout and output to a separate release/local/target directory; generated
indexes must use the ignored indexes workspace outside the immutable bundle.

### Explicit Catalog Identity

All four preparation commands accept the optional trailing pair
`--catalog <id> <major.minor.patch>`. Omission retains the historical
`cluelab-release-catalog` / `1.0.0` defaults exactly. For a changed catalog, choose
a fresh ID/version pair deliberately and a separate output; do not reuse a
published pair for different bytes. Preparation validates the pair using the
shared catalog rules before publishing. Immutable retry, membership, version,
source/pack and public-asset checks are unchanged; this is not an inventory bypass.
There is no global registry of every exported private catalog, so the operator
must check retained identities before choosing the pair.

The [Solar alias-only correction](SOLAR-ALIAS-CORRECTION.md) demonstrates a new
pack pinned to an unchanged source collection, with an explicit new release
catalog. The release wrapper remains format `1.3.0`; it is not the content version.

## Recovery and rollback

Retain the same configuration path, content bundle, indexes, private store and
browser cookies across restarts. Games still expire absolutely two hours after
session creation; no account, cloud save or extended retention is added.

Release profiles have a separate recovery namespace/cookie from local profiles,
even if an operator later changes the mode at the same configuration path. Local
games are neither imported nor overwritten. Local namespace behavior is unchanged.
Moving a configuration changes its target identity; use stable paths in a future
hosting plan. Restore/backup and actual HTTPS cookie behavior remain C3 work.

To roll back a future release version, stop only its owned process and restart
the previous unchanged bundle at its retained path/private store. Do not rewrite
frozen inventory, catalog or content bytes in place. This candidate does not
activate or roll back the normal local catalog.

## Verification

See `docs/engineering/2026-11-10-player-release-c1-verification.json` for actual
suite counts, inventory identity, browser/restart checks and preserved-file scope.
Focused tests exercise deterministic preparation, immutable retries, inventory
drift, profile parsing, exact catalog/asset/credit scope, disabled routes without
identity/ledger creation, local workflow compatibility, mode-separated saved
games, real-engine five-clue scoring/restart/replay and failed-engine completion.

This stage adds no new content evaluation, human review, phone or spoken-screen-
reader approval. The earlier five-clue 5/5 development result is unchanged and is
not a general-accuracy claim. The accepted credits/media-sharing approach remains
accepted; no repeat approval is requested. C2's separate output and evidence are
linked above. Next is **C3: public-origin/private-storage/operational configuration**;
neither candidate is a public deployment recipe.
