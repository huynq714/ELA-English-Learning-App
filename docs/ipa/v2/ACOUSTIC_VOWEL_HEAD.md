# Acoustic ship/sheep feedback head

Subsequent user-authorized demo: [word recognition + conditional hints](WORD_OBSERVATION_DEMO.md).
That separate CTC observation mode does not enable this failed classifier or
relax its acceptance gates. The experimental result below is retained.

This experiment replaces target-conditioned 0–2 regression with supervised
recognition of the **heard** vowel: IH (/ɪ/), IY (/iː/), or OTHER. Expected
word/phoneme and spelling are not classifier features. It is not a 0–100
pronunciation grade and cannot record official completion or streak.

## Frozen design before final evaluation

- Reuse the existing pinned E2E-GOP checkpoint's WavLM acoustic encoder/CTC
  backbone. Do not train that backbone or download another model. Its old
  canonical-phone embeddings/BiLSTM/regression output are not used as evidence.
- Use audio-only vowel-peak pooling, fixed random projection of hidden-state
  features (64 dimensions) plus 39 phone acoustic probabilities. Probabilities
  are internal features, never percentage pronunciation grades.
- Expert-perceived labels come from pinned L2-ARCTIC manual TextGrids. Select
  stressed, single-vowel lexical words; exclude weak function words, ambiguous
  annotations, deletions and other consonant errors. Word boundaries are manual;
  the vowel window itself is selected automatically from the audio.
- Train on 12 speakers, choose between two fixed small heads (linear ridge and
  RBF kernel ridge, lambda1, gamma1/d) and a rejection margin on six calibration
  speakers. These 18 speakers were used in earlier research; they are development
  now, not independent test data.
- Freeze head, threshold, source policy, feature-code hash and input manifest
  before evaluating EBVS, ERMS, HKK, LXC, RRBI and SKA. These six speakers have
  not previously been used for project model selection or evaluation.
- Require accepted-category precision >=95%, coverage >=80% for each vowel,
  correct-category false error <=10%, and OTHER false acceptance <=5%. Final
  category counts must be >=40 each, across >=4 speakers. To release corrective
  feedback also require >=20 natural IH/IY substitutions from >=4 speakers,
  missed-error rate <=10%, withholding on those errors <=20%, on both calibration
  and final evaluation. Do not move thresholds after final evaluation.
- A native lexical screen must identify ship/sheep in both target directions,
  and withhold feedback for real day/they audio. The lexical clips are real
  Commons recordings, not expert-labelled error productions. Require SH-vowel-P
  acoustic context; don't accept arbitrary words just because they contain /ɪ/.
- Silence/noise/corrupt controls must be rejected before inference. Generated
  negative controls are not presented as real-human accuracy evidence.

The data selection, fixed digital padding (200ms each side of human word crops),
and absence of wholly independent isolated-word/device expert ratings are
limitations. The final tier remains **experimental target-phone feedback**;
passing these checks would not establish holistic pronunciation quality, all
44 sounds, all UK accents, or the application's official >=80 grade rule.

## Data prepared

1,107 labelled word crops, 24 speakers:

| Group | Speakers | IH | IY | OTHER | Natural IH/IY swaps |
|---|---:|---:|---:|---:|---:|
| Training | 12 | 161 | 209 | 192 | 44 |
| Calibration | 6 | 85 | 97 | 96 | 26 (5 speakers) |
| Untouched final group | 6 | 70 | 101 | 96 | 24 (4 speakers) |

Only required ZIP byte ranges/audio were fetched, with HTTPS validation, member
CRC and local SHA-256 checks. Existing cache was reused. New ZIP range cache:
about 342 MiB, bounded to 512 MiB; free-disk guard 2GiB. No full corpus/model
download. Audio/annotations/features stay in ignored `.artifacts`, outside Expo.

## Run / resume

```powershell
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/phoneme_head_data.py
.artifacts/e2e-gop-venv/Scripts/python.exe -X faulthandler -u scripts/ipa/train_phoneme_head.py --follow
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/vowel_head_release.py
```

The existing demo engine must be paused to release `lowmem.lock` first. Only one
CPU model instance is permitted. Feature extraction resumes completed examples;
training/selection uses no final-group predictions. A failed calibration/native
screen stops before final inference. A candidate file by itself does **not**
authorize enabling the app; release evidence must pass all gates.

## Sources / rights

- [E2E-GOP checkpoint](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762),
  MIT, anonymous authors, pinned
  `2062306816c2a14022a26bc63937999160bd42d8`. WavLM CTC trained for phoneme
  recognition on LibriSpeech; existing checkpoint reused, not its failed grade.
- [L2-ARCTIC](https://psi.engr.tamu.edu/l2-arctic-corpus/), Zhao et al. (2018),
  CC BY-NC 4.0. This is noncommercial research/demo work, not an unrestricted
  commercial dataset grant. Original license retained beside the artifacts.
- [Pinned mirror](https://huggingface.co/datasets/chikingsley/l2-arctic-release-v5.0),
  revision `cc02fd37197966e5de11ad737f7affd577c61992`. Each manifest record has
  source ZIP/member, word boundary, expert labels and hashes.
- Native lexical fixture credits remain in the previous IPA PoC manifests;
  existing Commons CC BY/CC BY-SA terms are retained. No TTS is used to prove
  recognition accuracy. Kokoro lesson audio remains unchanged by this experiment.

## Actual result — 2026-12-04

**NO-GO.** Extracted 840 real-human examples (562 train + 278 calibration).
All 764 source WAV files checked against manifest SHA-256, all 1,107 selected
cases unique, speaker lists disjoint. No invalid source crops. Median backbone
inference 1.91s/crop; observed worker working set about 1.2–1.4GiB. The worker
was resumed from 530 saved examples after interruption, without recomputing
saved features or changing the frozen protocol/model/features.

At zero rejection margin, on the six calibration speakers:

| Fixed head | IH precision | IY precision | OTHER falsely accepted | Natural swaps missed |
|---|---:|---:|---:|---:|
| Linear ridge | 78.26% | 86.81% | 6/96 | 10/26 |
| RBF ridge | 78.41% | 85.71% | 4/96 | 10/26 |

No tested calibration margin satisfied the predetermined precision, coverage
and OTHER gates simultaneously. These are development results, not final test
accuracy. The 267 examples from six fresh holdout speakers were **not inferred**,
because development failed; do not retune using that group.

Full feature/raw phone outputs and candidate diagnostics are retained in ignored
`.artifacts/ipa-phoneme-head/features.json` and `development.json`. Release verdict
is false. Generated silence, noise and corrupt-audio rejection controls passed;
these controls are not human pronunciation validation. Eight small head/release
contract tests passed; neither they nor source-integrity tests prove accuracy.

No new classifier is integrated into FE/BE. The existing ship/sheep demo now
returns UNASSESSABLE with an explicit **recognizer limitation**, not a suggestion
that repeated attempts prove the learner wrong. Existing playback, recording,
paired examples and articulation tips stay available. No official grade,
PASS/FAIL, database write, progress or streak is enabled. Real iPhone retest of
this message remains manual; no end-to-end accuracy acceptance is claimed.

Remaining blocker: a vowel recognizer that detects expert-labelled natural
errors at the required precision/coverage, then succeeds on untouched speakers
and isolated-word/device recordings. This experiment does not fix the earlier
sheep/ship failure. Do not commit/push or modify Auth/Quiz/FSRS.

Post-change checks: 13 Python contract tests, seven Node learning/policy tests,
TypeScript and scoped IPA screen lint passed. Restored the single offline demo
engine on loopback 8091: real HTTP health UP, six fail-closed requests passed
(human ship, sheep, sheep-as-ship, generated silence/noise, corrupt file).
All six return UNASSESSABLE without raw/percentage grades. These checks verify
honest unavailability and input handling, **not working phoneme correction**.
No new API/DB integration, migration or writes; iPhone acceptance NOT TESTED.
