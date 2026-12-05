# IPA learning and ship/sheep feedback — 2026-12-04

Latest user-selected mode: [word observation + conditional hints](WORD_OBSERVATION_DEMO.md).
Ship/sheep now uses audio-only CTC recognition and a separate OBSERVATION result;
it does not claim phoneme grading. The preceding experiments below are history.

## Latest UX / recording fix

The main lesson now shows only the IPA symbol/type, **Cách phát âm**, two
examples with audio, and the practice button. Longer teaching notes remain
in source for future use, but are not rendered as extra lesson cards. Sources
stay under ⓘ. Recording has no long tutorial; the result gives one short
reference notice and a compact ship/sheep comparison.

During user testing Safari on iPhone reached the LAN backend health UP, while
recording playback on the result initially failed. Native URIs were being sent
through Router params, whose local-param reader decodes percent escapes. The
recording now passes an opaque ID; an in-memory bounded store keeps the URI
verbatim (including Expo Go encoded folder names). A fresh recording is needed
after this update. The user then confirmed playback worked, but upload still
failed; this was **not yet an accepted E2E result**.

IPA upload now uses Expo SDK58's documented `File` + `expo/fetch` multipart
path, checks file presence/size, and distinguishes network failures from invalid
JSON responses. FileSystem is an explicit SDK-compatible dependency. JWT and
API URL are unchanged; multipart boundary is set by the transport. Concurrent
requests for the same token/recording/word share one promise; canceled initial
effect replays do not send another request. Errors are short and actionable,
with distinct auth, disabled route, busy, offline, timeout, missing file and
protocol cases. No token or recording URI is printed in diagnostic UI.

Backend error codes are scoped to the IPA controller. Restart the existing
backend terminal to load these changes. No auth rules, database or scoring
acceptance flags were changed. Tests of mocked transport/lifecycle behavior
are not proof of real iPhone upload or acoustic accuracy.

Runtime follow-up: native human audio transcoded to AAC/M4A returned HTTP200
REFERENCE from the real Python service (15.08s); this verifies engine codec
support, not JWT/iPhone upload. Seven request/store tests, 18 Java controller/
transport tests, four Python feedback tests, TypeScript and lint passed. Maven
initially could not allocate a forked JVM; the focused tests passed with a
384MiB Maven heap and forkCount=0, without changing system memory settings.

Metro now excludes `.artifacts` and the start helper uses one worker. A regex
flag mismatch introduced in this follow-up was fixed and is covered using
Expo's actual blockList composition function. A preceding iOS Hermes export
failed with compiler exit code 2147483651; export is not accepted for this
update. No device upload success has yet been verified after the File/fetch
change. Automated stop/start of Expo was rejected by tool policy; the user
must restart their Expo terminal to apply the corrected configuration.

**Subsequent manual iPhone happy-path confirmation (user-reported):** after
restarting Expo with the corrected config, the user recorded a new ship take,
could replay it, submitted it, and received “Chưa xác định chắc âm đã đọc.
Nghe mẫu và thử lại theo gợi ý bên dưới”. This display requires a valid
REFERENCE response bound to the requested word. The existing signed-session
flow through Spring to the engine therefore completed for that real recording;
no token was shared or authentication bypassed. This accepts the functional
demo happy path on the user's phone, **not pronunciation accuracy**, official
0–100 grading, all device error cases or a production export. The developer
did not directly operate/observe the device. Silence/noise/offline retry on the
updated iPhone flow still requires separate manual checks. Official grading,
completion, database scoring persistence and streak remain disabled.

Reference: [Expo SDK58 file uploads](https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/#uploading-files-using-expofetch).
The prior implementation/validation report below is retained as history.

## What changed

- All 44 existing routes retain their classification, Vietnamese placement
  guidance and two example words. New structured teaching notes cover airflow,
  voicing, possible confusions, adjustments, a three-step practice task and
  self-checks: 12 monophthongs, 8 traditional diphthongs, 24 consonants.
- Vietnamese teaching notes are original educational content, not a copied
  publisher lesson or a diagnosis from the learner's recording. Expert teaching
  review is still pending. Modern UK variation, non-rhotic /r/, contextual
  aspiration and weaker final-consonant voicing are acknowledged.
- /ɪ/ and /iː/ have a dedicated ship/sheep comparison, both existing local audio
  buttons, explicit tongue/lip adjustments and record/replay. The practice
  explanation is collapsible so it does not dominate the microphone screen.
  The result can replay the user's take and both reference words in place.
- **Automatic error diagnosis is NOT accepted.** For ship/sheep the main result
  withholds both a correctness claim and raw numeric values; it offers the
  educational comparison instead. No 0–100 grade, PASS/FAIL, DB attempt or streak
  is created. The development-only API remains experimental and authenticated.

## Confirmed example/audio bug fixed

The old replacement logic tested a substring instead of a complete English
phoneme. Five slots were wrong:

| Lesson | Incorrect example | Restored example |
|---|---|---|
| /ʊ/ | coat /kəʊt/ | good /ɡʊd/ |
| /e/ | chair /tʃeə/ | pen /pen/ |
| /ə/ | coat /kəʊt/ | about /əˈbaʊt/ |
| /ə/ | chair /tʃeə/ | banana /bəˈnɑːnə/ |
| /ʃ/ | chair /tʃeə/ | wash /wɒʃ/ |

The phoneme matcher now treats diphthongs and /tʃ, dʒ/ as complete units.
Both replacement and bundle generation reject component-only matches, and
regression tests cover the five observed cases. This limited parser targets
traditional English phonemic transcriptions, not arbitrary narrow IPA.

Pen reuses its existing V2 audio. Four missing word recordings were synthesized
using the existing, SHA-verified local Kokoro bf_emma/en-GB model, then normalized
to mono PCM24kHz (-20 LUFS/-2dBTP). No model was downloaded. They remain labelled
Neural TTS and NEEDS_LISTENING. Their generation is **not evaluation data**.
Old audio/provenance and before-repair manifest snapshots are retained. Only
the five affected review slots were synced; unrelated review edits were kept.

Current coverage: **88/88 slots, 20 Human + 68 Neural TTS, 0 APPROVED**. Word WAVs
in the Expo asset directory total 2,097,206 bytes (about 2 MiB); no runtime/model
is bundled. `assets/ipa-v2/ATTRIBUTION.json` now retains the word and filename so
each asset can be traced to its source/license. Hearing/UK-accent approval is
still required; technical WAV/hash checks do not establish pronunciation quality.

## Real labelled contrast validation

Offline runner: `scripts/ipa/validate_ship_sheep.py`. It reuses cached human
L2-ARCTIC audio and manual TextGrids, verifies audio/annotation SHA-256, freezes
selection before inference, and compares two hypotheses on the **same waveform**.
Only the target IH/IY position is changed. Other erroneous phones are excluded.
All unambiguous IH↔IY swaps are selected, with at most two otherwise-correct
controls per speaker/target. No TTS, fabricated mistakes, ASR confidence or
sample-voice waveform matching is used.

Eighty phone cases from 18 speakers, 160 real hypothesis inferences, cached
E2E-GOP CPU. Alignment/mapping traces, raw phone scores, quality summaries,
expert labels, sources and timings are in ignored local artifacts:

- `.artifacts/ipa-ship-sheep-validation/manifest.json` (frozen before inference)
- `.artifacts/ipa-ship-sheep-validation/results.json`

The 12 development speakers and 6 evaluation speakers are disjoint **in this
experiment**, but were already inspected in previous project PoCs. They are
not a fresh independent acceptance set. Annotation is American English and
audio is sentence word crops, not isolated British ship/sheep mistakes. Exact
ship/sheep expert-labelled error recordings in this selection: **0**.

No decision threshold was fitted. Diagnostic preference is the sign of
canonical-target raw score minus competing-target raw score; ties abstain.
False acceptance below means preferring the intended canonical phone despite
the expert's substitution label, **not an official application PASS**.

| Measurement | Development | Speaker-disjoint screen |
|---|---:|---:|
| Phone cases / speakers | 55 / 12 | 25 / 6 |
| Correct / substituted phones | 47 / 8 | 24 / 1 |
| Error speakers | 7 | 1 |
| Incorrectly preferred intended phone | 6/8 (75%) | 1/1 |
| Correct phone not preferred | 2/47 (4.26%) | 2/24 (8.33%) |
| Invalid forced alignments | 0 | 0 |
| Median time per two-hypothesis case | 3.22s | 4.42s |

**Observed discrimination FAIL; acceptance BLOCKED.** The predeclared error
acceptance limit was 5%, correct-rejection limit 20%, and evaluation coverage
required at least 40 correct cases, 20 substitutions and 4 error speakers.
Coverage is insufficient, errors are too often missed, and 1/1 errors in one
speaker is not a population estimate. No threshold changes were made to force
acceptance. Remaining untouched speakers were not consumed after this failure.

To resume/inspect without re-downloading or re-running inference:

```powershell
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/validate_ship_sheep.py --summarize
```

Running `--run` uses the existing model lock and requires the development engine
to be stopped first. It resumes completed frozen cases rather than duplicating
them. This validation does not write to PostgreSQL or enable production scoring.

## Sources and rights

- [British Council Sounds Right](https://learnenglish.britishcouncil.org/apps/learnenglish-sounds-right)
  and [BBC traditional sound chart](https://downloads.bbc.co.uk/worldservice/learningenglish/pronunciation/pdf/sounds/sounds_chart.pdf):
  inventory references. No publisher audio/images were copied.
- [Cambridge phonetic symbols](https://dictionary.cambridge.org/help/phonetics.html):
  UK symbol/example cross-reference. No dictionary audio was redistributed.
- [BBC Pronunciation Lounge /iː/–/ɪ/](https://downloads.bbc.co.uk/learningenglish/features/the_pronunciation_lounge/pron_lounge_episode_3_transcript_.pdf):
  listening/contrast teaching reference; Vietnamese exercises are newly authored.
- [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), Apache-2.0 model;
  [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx), MIT runtime.
  Local generated word audio has separate provenance; no human recording claim.
  Existing Commons recordings retain per-asset CC BY/CC BY-SA attribution.
- [L2-ARCTIC](https://psi.engr.tamu.edu/l2-arctic-corpus/), Zhao et al. (2018),
  CC BY-NC 4.0; noncommercial research evaluation, never bundled in Expo.
  Cached mirror revision: `cc02fd37197966e5de11ad737f7affd577c61992`;
  [mirror](https://huggingface.co/datasets/chikingsley/l2-arctic-release-v5.0).
- [E2E-GOP](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762), MIT,
  anonymous authors; existing pinned revision
  `2062306816c2a14022a26bc63937999160bd42d8`. Raw 0–2 outputs are not calibrated
  percentages. No weights/source were changed in this task.

## Demo / manual acceptance

Use the existing commands in [CONTRAST_DEMO.md](./CONTRAST_DEMO.md) to start
engine, development backend and Expo with existing local credentials and LAN IP.

1. Browse vowel/consonant tabs; open lessons and inspect placement, airflow,
   voicing, possible confusion, adjustment, practice and self-check.
2. /ɪ/ → ship: play both words, expand practice guidance, record 1–3s, replay,
   submit, replay the take and compare with both local samples on the result.
3. /iː/ → sheep: repeat, changing tongue/lip position as well as relative length.
4. Confirm the result offers **self-practice, not an identified pronunciation
   error or numerical score**. Try silence and retry after a network failure.
5. Open ⓘ for learning sources and each audio license. Open the review page with
   a local HTTP server at the repository root and listen/approve each asset:
   `.artifacts/ipa-v2-audio/review.html`. New files must not be auto-approved.

No iPhone/device acceptance has been performed in this update. Real DB/JWT API
E2E requires the user's existing credentials. This task changes no backend/DB,
Auth, FSRS, Quiz or official >=80 business rule; no commit/push was made.

## Executed checks

- 14 JavaScript tests PASS: catalogue/recording checks, full lesson support,
  phoneme-boundary regressions, V2 WAV hashes/attribution and demo policy.
- 9 Python tests PASS: real prepared WAV checks and replacement regressions (4),
  safe/idempotent repair (2), selection/metric rules (3). Synthetic unit cases
  test code contracts; they do not establish acoustic model accuracy.
- TypeScript, Expo lint and iOS Expo export PASS. Export used one Metro worker;
  no model/runtime was included. Real labelled inference is the separate FAIL
  described above, not a unit-test or E2E PASS.
- Backend/DB tests were not rerun because their source/schema was unchanged.
  iPhone layout, playback, microphone, live JWT upload and manual audio review
  remain NOT TESTED for this update.
