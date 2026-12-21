# C4 Hosting Proposal, Not Installed Infrastructure

Reviewed 2026-11-10. Nothing here was deployed or provisioned. Placeholder
`cluelab.example.invalid` deliberately cannot be the approved public origin.
No secrets, provider credentials or spending configuration are present.

## Fit With Existing Labs

The studio is Next.js/Vercel at treydmarktech.com. The current staged Labs work
is a separate, unapproved **recorded Kanye case study**, not the Java player:
detached site baseline `fa6d51abc64f385e710e97e7408ae16b76fde66b`, local
`labs-publication-prep-2026-11-09/site/src/app/labs/cluelab/page.tsx` and Labs
layout. The older studio checkout `c49b941...` does not contain that route.
Neither checkout nor its media was changed. C5 must replace the feature story
with the new Solar recording and link the player separately, not present the old
case study as the new game. Intended case-study URL: `/labs/cluelab`.

Recommend keeping Labs on Vercel and hosting the **root-mounted Java player on a
single Linux/POSIX VM**, directly behind same-host Nginx. Suggested origin, not
yet chosen: `https://cluelab.treydmarktech.com`. Do not mount the player under
`/labs/cluelab`, iframe it, or put an unconfigured CDN/multihop proxy in front.
Its single-process writer locks, persistent volume and Java runtime do not fit
the existing [Vercel function runtime model](https://vercel.com/docs/functions/runtimes)
without an architectural change. No port/rewrite is proposed.

For a bounded small pilot, plan **2 vCPU, 4 GiB RAM, 80 GiB disk**, JDK 21 and one
Java process. Assume at most 24 retained active sessions, six per shared peer,
one search worker, C2's bounded queues/deadlines; these are policy limits, not a
measured throughput/SLO guarantee. First Linux acceptance load: six browser
sessions/one shared peer and 24 sessions/four peers over 30 minutes, randomized
think time 5-15 seconds, injected disconnects, then sustained rejected admission.
Measure warm/cold query latency, RSS/heap/GC, CPU/disk, queue saturation, 429/503,
lock continuity and recovery; do not raise limits just to hide overload.

Current official list prices checked on 2026-11-10:
[DigitalOcean Basic](https://www.digitalocean.com/pricing/droplets) 4 GiB/2 vCPU/
80 GiB/4 TB transfer is **$24/month**;
[Spaces Standard](https://docs.digitalocean.com/products/spaces/details/pricing/)
starts at **$5/month** (250 GiB and 1,024 GiB outbound included). Approximately
**$29/month floor**, excluding tax, overages, optional snapshots, alert service,
domain and operating labor. This is a concrete option, not a purchase or claim
that an existing VM exists. A different failure domain/provider for encrypted
backups is preferable if its cost/access is acceptable. Choose provider/region,
origin and budget only after reviewing the remaining rights/content gates.

## Reviewable Configuration

- `nginx/cluelab.conf.example`: TLS 1.2/1.3, exact public host, backend only
  127.0.0.1:8815; overwrite all three trusted headers from the actual socket peer,
  strip `Forwarded`, never use `$proxy_add_x_forwarded_for`. Preserve client
  Origin and fetch metadata. No forwarded chain, wildcard trust, public backend
  port, proxy retries, caching or operator web root. Disable request buffering so
  C2's absolute body deadline sees a trickle; Nginx inactivity timers alone are
  not absolute request deadlines. Restrict firewall to 80/443 and operator SSH.
- `player-operations.production.example.json`: template for a **new immutable
  release bundle**, not an edit to C4. Select exact origin/deployment ID before
  preparation, persist both across restore. A new origin changes cookie/target
  identity; never promise cookie transfer across hosts. Match port 8815 and JVM
  transport properties to the prepared limits. Never run normal/workshop mode.
- `systemd/cluelab.service.example`: explicit real versioned release directory
  (no `current` symlink), nonlogin dedicated owner, private persistent
  `/var/lib/cluelab/runtime`, 0700 directories/0600 files, 0077 umask, one
  process, resource bounds and bounded restart policy. `-Duser.home` names an
  existing directory **owned by cluelab**; C3 validates POSIX ownership against
  it. Do not share this volume with another writer or put it on NFS/object/FUSE
  storage. Root-owned read-only app.jar/lib/release outside web root; dependencies
  copied using Maven's runtime scope, not the entire repository/private drafts.
- `systemd/cluelab-health.*.example`: private local `PlayerAdmin status` checks
  config/target, freshness (15 seconds), held native lock and capacity state.
  The `cluelab-alert@` delivery unit is **not supplied/configured**: choose an
  operator/contact first. Wire and exercise it before enabling the timer.
  Independently probe HTTPS `/` from outside, without calling allocating
  `/api/session`. Alert on repeated freshness failures, 429/503 saturation,
  restarts, disk >80%, backup age >75 minutes and failed restores. Brief planned
  backup maintenance needs explicit suppression, not silent monitoring gaps.
- `logrotate/cluelab.example`: daily/10 MiB/seven rotations, private logs. Adapt
  distro ownership and run logrotate at least hourly to check size. Bound system
  journal to 100 MiB / seven days using a dedicated namespace or host policy.
  Access logs omit addresses, URLs, query strings, cookies and bodies; Nginx
  error logs can still include addresses/URLs, so restrict access/retention and
  disclose that accurately. No game-answer logging/analytics by default.

These examples were checked locally for their safety contract, **not** with
`nginx -t`, systemd, a Linux firewall, ACME renewal, restic or a real alert sink.
Those tools/services are not installed/configured in this macOS rehearsal.
References: [Nginx proxy directives](https://nginx.org/en/docs/http/ngx_http_proxy_module.html),
[systemd execution settings](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html),
[restic repository/encryption setup](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html).

## Backup, Restore and Rollback Runbook

Proposed initial recovery goals: **RPO one hour, RTO 15 minutes**, not achieved
infrastructure guarantees. Cold snapshots require a short player stop; measure
that interruption on Linux and disclose reconnect behavior. If uninterrupted
service is required, this cold-backup design needs a separate engineering batch.

1. Before enabling any timer, rehearse as the service owner: private-root index,
   start a game, save its browser cookie privately, score a clue, stop the unit.
   Root supervisor controls the stop; run the following Java operations as the
   dedicated owner with the same env/classpath/user.home. Never copy live saves.
2. `main.PlayerAdmin backup release/game.json /var/lib/cluelab/backups/NEW-ID`;
   backup parent must exist/0700 and be outside runtime/release. The command
   takes the native lock, validates indexes, state, hashes and limits. Always
   restart the player via a finally/trap path if backup fails; preserve a failed
   snapshot for investigation, never reset game storage as recovery.
3. Restart player **before uploading**. Encrypt and send that immutable cold
   snapshot off-host, e.g. restic to a private S3-compatible repository with
   password/credentials in root-restricted files, not command lines or source.
   Keep 24 hourly and seven daily backups provisionally; test retention/deletion,
   account permissions and recovery-key escrow. A successful local copy is not
   proof of off-host backup. Record last upload/check timestamp; failed upload
   must alert. No repository/password/bucket/timer was created here.
4. Restore an off-host snapshot to a private staging directory, verify its restic
   integrity, then `main.PlayerAdmin restore BACKUP NEW-NONEXISTENT-DATA-ROOT`.
   It fails closed on corruption, incompatible runtime or existing destination.
   Verify matching release inventory and actual lock with a second OS process;
   launch with the same deployment ID/origin and recovered data root. Existing
   browser must recover the same game/receipt; a second owner must not obtain it.
5. Roll back code/assets/config as a matching versioned unit, stopped, retaining
   previous real directories and a cold backup. Never relabel runtime metadata,
   overwrite a frozen bundle, rebuild historical indexes, change target IDs or
   read a C4 inventory using stale assets. C1/C2 are local-history configurations,
   not safe public rollback targets. A pre-C4 C3 rollback requires its retained
   matching runtime/assets and explicit operational/privacy tradeoff review.

Hourly backup automation and off-host restore/alert delivery are intentionally
not disguised as configured infrastructure. Before launch: Linux syntax/unit
verification; real TLS/renewal; direct backend blocked; forged forwarded headers
rejected; restart/second-process locking; 30-minute workload above; hourly cold
backup plus actual off-host restore and lost-response/browser recovery; release
notices/privacy/retention decision and real device/speech review. Public topic
requests, workshop and live assistance remain disabled throughout.
