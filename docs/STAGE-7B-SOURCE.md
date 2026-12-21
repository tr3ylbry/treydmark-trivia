# Stage 7B: source handoff

2026-12-21. Browser-first development continues on [feat/browser-first](https://github.com/tr3ylbry/IBMWatson/tree/feat/browser-first) in the existing public game repository. This is a source checkpoint, not a release, hosted game, or authorization to publish the study or media.

## Game

- Base: `9470f51b76684aa646f530525607ac5e4c682f41` (master). Stage 7A tested game: `bd9110e6f1e3bc6570020df7229478ca82a5ede3`. Stage 7B changes documentation only. See [the paired build instructions](STAGE-7A-PRESERVATION.md) and [development guide](DEVELOPMENT.md).
- Rechecked 79 browser tests and the local release inventory. RC `1.0.0-rc.1` manifest SHA-256: `a08aeee37d4492b0cd5e64a211d523083a2d84487b56210a18ebf746abc180bd`. Java, retrieval, full browser and paired-site tests are Stage 7A evidence, not new runs. The verification workflow targets master pushes and pull requests to master, not this feature push.
- Git contains the browser sources, evaluation summaries, Java reference and local verification tools. The standalone and site builds, research inputs, private preview media, machine configuration, player data and unpublished recordings are not part of the transfer. The synthetic Java catalogs use test-only private directories.

## Private site decision

The independent Labs checkout has no remote. Its branch `feat/trivia-labs-preview` ends at `a1d0a3c8cf67f55b2533788d49aef9a0195e4f4a`. Its 54 commits include 50 site commits through `1efe48de006253966ef60f9e042471b818373fae`, then:

1. `e76b48e`: earlier game preview.
2. `40085ef`: shared portfolio, preview guards and fixtures.
3. `dc4d566`: historical server-edition draft.
4. `a1d0a3c`: browser card, case study and gated player.

The four commits touch 17 paths. The last seven-file change relies on its parents. A branch push includes reachable history, not just the final change. The separate website's public main was 15 commits ahead of the common base at review. A feature branch there is not private. No suitable existing private destination was identified. Do not use an unrelated repository or connect this branch to hosting.

**Next:** confirm a dedicated private archive under the owner's account and permission to store the site ancestry there. Verify owner, visibility, collaborator access and absence of deployment integrations before pushing only the Labs branch. If the full history should not transfer, review a smaller export separately. Keep the shared working tree and household changes untouched. A later site integration must reconcile the newer main separately.

[Release gates](STAGE-7-LABS.md#before-any-launch) remain open, including human and accessibility checks, rights, exact media and publication approval. No change to the Java history, gameplay, content, access restrictions or release artifacts.
