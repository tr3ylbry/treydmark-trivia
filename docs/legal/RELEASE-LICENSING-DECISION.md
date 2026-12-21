# Initial Release: Licensing Decision Brief

Assistant assessment, 2026-11-10; not legal advice or a rightsholder's permission.
Reviewed pack **1.0.3**, source **1.0.2**, retained runtime jar
`ec270d835936e5ecaef4ee28b8a4f9659d5a38a57743a4072f9ea221126adf80`.
The exact dependency hashes/notices are in [the C4 inventory](c4-runtime-review.json);
reuse is conditional on the new hash comparison, not just matching version names.

## Recommended Practical Route

Initially host the Java player on private server storage, **no backend/model
download**, and keep workshop/operator tooling private. If the owner confirms
rights, choose **GPL-3.0-or-later for application code they control**, preserving
third-party notices and separately identified CC BY-SA source/media terms.
Do not claim to relicense the entire repository, assignment PDFs, models, third-
party libraries or restricted benchmark data. GPL permits commercial use; it is
not a noncommercial license. No LICENSE has been applied by this assessment.

| Release Act | Concrete Obligations / Boundary |
| --- | --- |
| Run the backend as a service | GPLv3 distinguishes network interaction from conveying copies. Ordinary hosted use is not itself a source-offer obligation for an undistributed GPL backend. This does not resolve ownership, model-use terms, or copies provided to an independent host/operator. Keep dependencies/models/notices private and review the selected host's arrangement. |
| Send HTML/CSS/JS/SVG to browsers | These files are actually delivered. Establish their ownership/license, retain notices, and provide the preferred editable source/build instructions required by the chosen terms. Current JS/CSS is unminified; do not assume backend-only hosting makes browser code private. Add an accurate public code-license/source notice only after the decision, with a NEW asset inventory. |
| Offer a jar/container/backend download later | Defer. Prepare corresponding source for the exact combined binary, build/install scripts, dependency source versions, full licenses/notices, modification notices and an appropriate GPLv3 section 6 delivery method. A generic link to upstream HEAD or only the project's source is insufficient. Review model-specific preferred-source/permission obligations before bundling. |
| Reveal evidence and share source snapshots | Preserve Wikipedia author/history/source/license links, excerpt/change notices, and applicable CC BY-SA treatment. Server-only storage does not exempt excerpts sent in API responses. Do not apply the software license to this text. |
| Publish recording/captions/transcript/diagram/copy | The specific credits/CC BY-SA approach is ALREADY ACCEPTED. Keep its scope explicit, retain attribution/change notices, and separately approve the exact final cut. Do not infer software/model ownership or endorsement from that acceptance. |

Basis: [GPLv3 section 0 and sections 4-6](https://www.gnu.org/licenses/gpl-3.0.html),
[FSF hosted versus delivered-program explanation](https://www.gnu.org/licenses/gpl-faq.html.en#UnreleasedMods),
[Stanford CoreNLP licensing](https://stanfordnlp.github.io/CoreNLP/#license),
[CC BY-SA section 3](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en#s3),
[Wikimedia reuse terms](https://foundation.wikimedia.org/wiki/Policy:Terms_of_Use#7._Licensing_of_Content).
This is an application of those sources to the proposed distribution, not a
comprehensive jurisdiction-specific legal opinion.

## Exact Component Work

The [existing notices](THIRD-PARTY-NOTICES.md) remain the component inventory;
do not replace them with a blanket project license.

- **CoreNLP 4.6.0 code:** official overview says full composite GPLv3-or-later,
  Stanford code GPLv2+ with Apache dependencies; tagged GPLv3 text is retained.
  Keep the GPLv3-compatible route rather than inferring GPLv2 compatibility by
  trimming libraries. No dependency/preprocessing replacement was attempted.
- **Exact English models classifier:** full jar is on the runtime classpath even
  though Solar plain-text processing uses tokenization, not lemma/POS weights.
  It contains POS, NER, parser/coreference and other resources, not just the one
  tagger. No LICENSE/README was found in that installed models jar. The bundled
  English tagger properties identify WSJ, EWT, OntoNotes, CRAFT, hand-parsed and
  QuestionBank training inputs. These filenames are provenance clues, NOT proof
  of rights, nor a reason to copy the training corpora into a release.
- Stanford's [POS page](https://nlp.stanford.edu/software/tagger.html) states code
  licensing; it does not by itself document every file of this 4.6.0 models jar.
  The [official auto-generated model card](https://huggingface.co/stanfordnlp/CoreNLP)
  labels GPL-2.0, whereas the composite's official overview says v3+. That card
  is not an exact-artifact or complete training-data permission statement.
  Tagged [RESOURCE-LICENSES](https://github.com/stanfordnlp/CoreNLP/blob/v4.6.0/RESOURCE-LICENSES)
  only identifies a Spanish embedding input; it does not close the English-model
  question. Seek clarification from Stanford before model redistribution if
  exact release documentation cannot establish the scope. No message was sent.
- **Lucene 10.6.0, Commons Lang 3.20.0, Joda-Time 2.14.0, EJML 0.39,
  jsr305 3.0.2:** retain Apache-2.0 text, applicable attribution/copyright and NOTICE
  material, and mark changes as required. Empty jar notices are not a waiver.
  EJML's exact v0.39 tree/license were inspected; jsr305's exact POM points to the
  historical jsr-305 project, not a random modern fork. Remaining exact source-
  header/notice collection must precede a backend binary download.
- **protobuf-java 3.25.8 / SLF4J 2.0.17:** retain BSD-3-Clause / MIT notices and
  disclaimers respectively, using retained exact tagged/embedded material.
- **Jakarta JSON 2.1.3 / Parsson 1.1.9:** retain embedded EPL-2.0 and secondary
  GPL/ClassPath texts, copyright and third-party notices. Do not rewrite the
  exact `GPL-2.0 WITH Classpath-exception-2.0` declaration as automatically "or
  later". Confirm the actual compatibility/compliance route for a combined
  distribution; the Classpath exception and EPL secondary-license conditions
  matter. Backend downloads remain deferred rather than asserting clearance.

[Apache license](https://www.apache.org/licenses/LICENSE-2.0),
[SLF4J terms](https://www.slf4j.org/license.html),
[Parsson official license description](https://projects.eclipse.org/projects/ee4j.parsson).
Build/test tools, the eventual JDK/Linux/proxy/backup distribution and undisclosed
or shaded components are outside a complete legal/advisory audit. C4's OSV zero-
match result is earlier, exact-runtime advisory evidence, not legal clearance or
a fresh comprehensive security scan.

## Decisions and Missing Facts

The owner confirmed no teammates and selected the recommended **GPLv3-or-later
preference for controlled code**, but cannot yet rule out instructor starter
code. Exact answers/date/scope are retained privately. This is a conditional
licensing choice, not established permission for uncertain source. Assignment/
report extraction did not itself supply a starter-code license or complete
ownership chain. Identify any such files and permission before applying a blanket
license; guidance alone is different from copied implementation. Employer/other
copied-code details were not supplied. Commit identities alone are not a chain of
title. No automatic license file,
copyright assignment, consent or third-party permission was created.

Before applying a license: identify controlled files/exclusions; confirm facts
or obtain contributor/rightsholder permission; record the actual owner choice;
then add accurate LICENSE/copyright/SPDX/notices without relicensing third-party
material. If public assets change for notice/source links, export a fresh immutable
release inventory and reverify. Models/transitive distribution questions do not
disappear merely because the owner chooses GPL for their code.
