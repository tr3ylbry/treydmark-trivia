# C4 Third-Party Notice Preparation

Follow-up: [the current decision brief](RELEASE-LICENSING-DECISION.md) records
the owner's conditional GPLv3-or-later preference, unresolved starter-code facts,
exact model/notice questions and distinct hosting/download/browser/media scopes.
All 24 production jar hashes were rechecked unchanged during the
[1.0.3 release review](../RELEASE-REVIEW.md). This C4 inventory/advisory checkpoint
is reused as earlier evidence, not a newly queried or comprehensive clearance.

Assessed 2026-11-10 against the exact resolved runtime in
[c4-runtime-review.json](c4-runtime-review.json): **24 jars / 23 Maven package
versions**, including the CoreNLP `models` classifier. This is an operator-side
notice inventory, **not a declaration that redistribution is cleared**. Do not
add an application license or publish a binary package from this document alone.

## Software and Models

| Exact Runtime | Declared Terms / Evidence | Distribution Action |
| --- | --- | --- |
| Lucene core, queryparser, queries, sandbox, facet, analysis-common 10.6.0 | Apache-2.0; exact embedded LICENSE/NOTICE retained in `runtime-notices/` | Retain notices, license and modifications; do not imply Apache endorsement |
| Stanford CoreNLP 4.6.0 code and English `models` jar | Maven POM GPLv3; [official overview](https://stanfordnlp.github.io/CoreNLP/#license) distinguishes GPLv2+ Stanford code from full GPLv3+ composite | Full v4.6.0 GPL text saved in `supplemental/CoreNLP-4.6.0-LICENSE.txt`; establish corresponding-source/license compliance for the combined distribution. No embedded license in either installed jar. Exact model/training-data redistribution scope still needs confirmation; a POM or a different model card is not blanket clearance |
| Commons Lang 3.20.0, Joda-Time 2.14.0 | Apache-2.0; embedded LICENSE/NOTICE retained | Keep component notices |
| EJML core, simple, ddense, fdense, cdense, zdense, dsparse, fsparse 0.39 | Apache-2.0 POM declarations; no embedded notice files | Retain Apache license and establish exact upstream copyright/NOTICE requirements before a binary release; empty jar notices do not prove no obligations |
| jsr305 3.0.2 | Apache-2.0 POM; no embedded notices | Confirm upstream copyright/notice material for the release package |
| protobuf-java 3.25.8 | BSD-3-Clause POM; no embedded notice | Exact tagged upstream license retained in `supplemental/protobuf-3.25.8-LICENSE.txt` |
| jakarta.json-api 2.1.3, Parsson 1.1.9 | EPL-2.0 / GPL-2.0 with Classpath Exception as declared and explained by their embedded license/notice material | Preserve complete dual-license/exception texts and copyright notices; choose a compatible compliance path for the actual distribution |
| slf4j-api, slf4j-simple 2.0.17 | MIT; exact embedded license retained | Retain copyright and permission notice |

The application has **no project LICENSE file**. Recommend an owner-confirmed
GPLv3-compatible open-source distribution plan, after confirming ownership of
coursework/contributions and model obligations. Do not describe GPL as banning
commercial use. If a proprietary distribution is intended, obtain appropriate
advice/permissions or separately plan a library replacement; do not silently swap
NLP preprocessing and invalidate preserved indexes/results. Hosting a service,
shipping JavaScript, distributing the backend and sharing a recording are
different acts with different obligations; this assessment is not legal advice.

The supported JDK is 21 (tested 21.0.13). The eventual host's JDK vendor/build,
Linux packages, Nginx and backup agent are not selected or cleared by this jar
inventory. Legacy-baseline dependencies and restricted benchmark material are
not in the player runtime and are not a redistribution bundle.

## Content and Player Assets

- Solar source/pack **1.0.2**, eight Wikipedia plaintext leads, is unchanged.
  `data/releases/solar-standard-c4/credits.json` pins article/history/license
  references, snapshot hashes and changes; each revealed actual/curated evidence
  panel displays the respective attribution. Excerpt selection and formatting
  removal are identified. No Wikipedia images, NASA images, logos or audio were
  imported. Eight source snapshots are server-only, but revealed excerpts are
  still public reuse and need attribution/share-alike treatment.
- Wikimedia's [text reuse terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content)
  and [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) govern the
  identified text. Observed revision IDs are not guarantees of historical-render
  identity; the exact saved bytes are hashed. Review any separately marked
  third-party content; no blanket clearance of every Wikipedia contribution is
  asserted. NASA references in the review ledger corroborate facts, not source
  additions or an endorsement.
- The five served assets are app HTML, CSS, JavaScript, presentation helper and
  SVG favicon, inventoried by SHA-256. Fonts are references to installed OS fonts,
  not redistributed font files. No external analytics, CDN, model endpoint or
  font request is required by this release. Operator/workshop classes/assets
  remain in the thin jar, **not** in the public route allowlist; never expose the
  jar, repository or filesystem as a web root.
- The owner already accepted the specific credits and CC BY-SA media-sharing
  approach in [release decisions](../RELEASE-DECISIONS.md). That decision is not
  repeated, broadened to software/models, or converted into exact-cut approval.
  ClueLab/Treydmark naming/trademark judgment remains pending; NASA, Wikimedia,
  IBM and Jeopardy endorsement must not be implied.

## Advisory Assessment and Reproduction

An actual OSV batch query returned **zero matches for all 23 runtime package
versions** on 2026-11-10. Only public Maven names/versions were sent. The report
contains jar SHA-256/size, POM license evidence, extracted notice hashes and API
coverage. Six deterministic tool tests verify parsing and that truncated,
paginated, missing or failed OSV responses cannot masquerade as zero matches.

```sh
env CLUELAB_ASSISTANCE_ENABLED=false mvn -B -ntp dependency:list -DincludeScope=runtime -DoutputAbsoluteArtifactFilename=true -DoutputFile=target/runtime-dependencies.txt
env CLUELAB_ASSISTANCE_ENABLED=false node tools/review-runtime-dependencies.mjs target/runtime-dependencies.txt docs/legal/NEW-runtime-review.json docs/legal/runtime-notices --query-osv
node --test tools/review-runtime-dependencies.test.mjs
```

Use a new output identity; do not overwrite the C4 report. Omit `--query-osv` for
an explicitly **not queried** offline inventory. Querying OSV is not a model call.
No dependency upgrades were justified by a matched runtime advisory in this pass.
This does not assess every build-plugin/test dependency, embedded/shaded library,
JDK/OS advisory, undisclosed issue, exploitability or comprehensive source security.
Repeat on the exact Linux build before launch and on dependency updates.

Supplemental license provenance:
[CoreNLP v4.6.0](https://github.com/stanfordnlp/CoreNLP/blob/v4.6.0/LICENSE.txt),
[protobuf v3.25.8](https://github.com/protocolbuffers/protobuf/blob/v3.25.8/LICENSE),
[SLF4J](https://www.slf4j.org/license.html),
[Parsson](https://eclipse-ee4j.github.io/parsson/),
[OSV batch API](https://google.github.io/osv.dev/post-v1-querybatch/).
