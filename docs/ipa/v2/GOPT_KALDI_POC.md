# GOPT + Kaldi GOP — bounded CPU PoC

No application scoring or DB changes. Do not claim raw-WAV E2E from a benchmark
using the author's cached GOP features.

## Preflight before acoustic/data downloads

- Windows physical RAM 7.34 GiB, existing commit limit 23.06 GiB; free physical
  memory ~0.74 GiB and available commit ~4.00 GiB with old services running.
  Existing Ubuntu WSL2 exposes 3.49 GiB RAM / 1 GiB swap; no WSL configuration,
  pagefile, Docker volume or other system setting is changed.
- D free **19.37 GiB**, C free **46.85 GiB**. Workspace archive download budget:
  M13 chain 214,046,656 bytes, extractor 19,121,926 bytes, author feature archive
  167,376,599 bytes. Inspect uncompressed sizes before selective extraction.
  No full datasets, language models or Kaldi training data downloads.
- GOPT checkpoint only 121,411 bytes; source/model files in its repository use
  BSD-3-Clause. Pin `YuanGongND/gopt` commit
  `bed909daf8eca035095871e51642525acc5b9b55` and verify Git blob identities.
- Kaldi source Apache-2.0. Official model page explicitly permits downloading
  and using listed models for any purpose: https://kaldi-asr.org/models.html.
  M13 acoustic model/extractor: https://kaldi-asr.org/models/m13.
- Derived SpeechOcean762 features come from the author's linked data archive:
  https://github.com/YuanGongND/gopt/blob/master/data/README.md.
  SpeechOcean762 expert labels/audio are CC BY 4.0; preserve author attribution
  and distinguish the three feature frontends. Only LibriSpeech features used.
- Native Windows has no Kaldi binaries. Existing Ubuntu 26.04 WSL2 has no
  compiler/make/Kaldi and no passwordless sudo. Use an isolated user prefix,
  not a system install or a full source build.
- Verified micromamba 2.10.0 bootstrap 7,317,886 bytes, SHA256
  `9a97976244929bbae28fb1fae504e74a3e7e6d1932870e3a03321f01b7fbd07b`.
  CPU Kaldi 5.5.1172 `cpu_h5f874f2_5`, 15 pinned packages, total download
  **56.74 MiB**. Explicit URLs/SHA256 retained. No CUDA packages.
  Prefix: `~/.local/share/ela-gopt-poc-20261128/`, ownership marker required.
  `compute-gop --help` actually runs in WSL; full raw-audio inference is still
  NOT TESTED at this preflight stage. Stop only our old model helper if needed.

## Known correctness hazards

The upstream own-audio tutorial has an acknowledged canonical-phone mapping
bug: https://github.com/YuanGongND/gopt/issues/15. Reuse the training-set
first-occurrence phone dictionary, never regenerate from selected/new words.
Keep actual phone identities and their order with every output.

Use the published LibriSpeech normalization (3.203, 4.045), normalizing only
nonpadded rows and keeping 50-token padding. Published word outputs are trained
on expert 0–10 grades divided by 5; multiplying those by 50 only restores that
defined scale, not a probability or an automatic proof of validity. No clamping
to hide out-of-range regressions. No grading from random/synthetic GOP features.

The linked M13 model is a TDNN-F chain model, whereas the current Kaldi GOP
recipe prefers a non-chain TDNN. Compatibility with the released GOPT frontend
must be verified; using a different frontend silently invalidates its calibration.

## Frozen acceptance before inference

Separate (1) head reproduction on authentic author GOP features + expert labels
from (2) actual WAV -> Kaldi features -> GOPT assessment. The official test was
observed by the model publisher and is not independent validation for our app.
Use existing cached SpeechOcean audio/labels and human minimal-pair fixtures;
never TTS. Silence/noise/corrupt controls must produce UNASSESSABLE, no grade.

For numeric benchmark screening: word-grade MAE <=10/100, Pearson >=.70,
false acceptance <=5% for expert grade <80, false rejection <=20% for >=80.
For external expert phoneme screening: AUROC >=.80, false acceptance <=5%,
false rejection <=20%, with adequate independent-speaker label coverage.
These point criteria do not replace evaluation of minimal pairs, accent variants,
phone mapping, audio quality, new speakers and valid continuous-grade calibration.
PASS >=80 remains unchanged; no official scores/progress until all gates pass.

All artifacts remain ignored under `.artifacts/gopt-kaldi-review/` plus the
isolated WSL dependency prefix. No commit/push, module rewrites or fake results.

## Completed PoC — 2026-12-02

**Execution PASS on Windows 8GB via WSL2 CPU; quality NO-GO.** This is not a
native Windows Kaldi build. All weights, archives and prior experiments remain
cached; the continuation did not download or install them again. No GPU, root
package installation, model training, Docker change or system memory setting
was used. The full local WAV pipeline ran, separately from the cached-feature
benchmark. Application scoring remains disabled.

### Author-feature benchmark (head only)

Authentic LibriSpeech/Kaldi GOP features from the author's linked archive were
selectively extracted (87.88 MiB initially, not the entire 722.95 MiB archive).
Checkpoint source/Git identity and strict CPU tensor loading were verified.
The original training first-occurrence dictionary has 39 embeddings; every
training pure-phone ID was cross-checked against original SpeechOcean canonical
phones. All 2,500 test row IDs and phone/word label identities matched the
official cached test split and expert annotations, including zero grades.

No input was generated from ASR confidence, random features, TTS or guessed
phonemes. Normalization uses the original 3.203/4.045 constants and leaves padded
rows zero. Word-head outputs are averaged over the actual reference word phones
and multiplied by 50 to restore the expert-grade scale used for training.

| Metric | Actual result |
|---|---:|
| Utterances / speakers | 2,500 / 125 |
| Expert-labelled words / phones | 15,967 / 47,369 |
| Word-grade MAE, 0–100 scale | 8.0212 |
| Word Pearson / phone Pearson | 0.5377 / 0.6183 |
| Expert-below-80 words predicted >=80 | 685/1,323 (51.78%) |
| Expert-at-least-80 words predicted <80 | 774/14,644 (5.29%) |
| Raw word regressions outside 0–100 | 1,297 |

Raw out-of-range regressions were retained, not clamped to hide failures and
never exposed as accepted learner scores. Correlation is not accuracy percent.
The frozen Pearson >=.70 and false-acceptance <=5% criteria fail. MAE alone
cannot establish valid PASS/FAIL decisions on an imbalanced corpus.

The publisher already observed this official test in checkpoint selection; this
is reproduction/diagnostic evidence, not an entirely independent evaluation.
Historical head-only timing used a coarse monotonic clock, yielding a zero
median; **do not interpret that as zero inference latency**. The runner now uses
`perf_counter` for future timings; no quality benchmark was rerun solely for it.

### Raw WAV pipeline actually executed

The pinned CPU Kaldi binaries ran MFCC, online i-vector, M13 network inference,
graph compilation, mapped forced alignment, phone extraction and `compute-gop`.
The fixed GOPT head then consumed those real 84-dimensional vectors.

Input: five original human-word clips, five expert-labelled SpeechOcean
sentences, synthetic silence/noise controls; **12 source clips, 17 target
hypotheses**. Matching/opposing hypotheses share identical cached acoustic
network evidence. Corrupt bytes were rejected by SoundFile before Kaldi.
No synthetic speech was used. The human word clips have source word labels;
they are not represented as expert phonetic ratings.

| Spoken word | Correct target | Incorrect target |
|---|---:|---:|
| ship | 98.95 | sheep: 98.65 |
| sheep | 99.65 | ship: 97.28 |
| day | 97.42 | they: 96.09 |
| they | 96.66 | day: 95.87 |
| rice | 99.68 | lice: 96.20 |

All **5/5 incorrect target hypotheses score >=80**. These are actual research
model outputs, not valid pronunciation assessments or app PASS decisions. The
five matching-word results do not establish reliable error detection.
Silence and noise still produce numeric head outputs (39.99 and 42.06) instead
of UNASSESSABLE. Neither is a PASS at 80, but both fail the no-speech safety rule.
No speech/quality gateway was represented as validated.

Sources retained from earlier verified assets: Dvortygirl, CC BY-SA 3.0,
https://commons.wikimedia.org/wiki/File:En-us-ship.ogg,
https://commons.wikimedia.org/wiki/File:En-us-sheep.ogg,
https://commons.wikimedia.org/wiki/File:En-us-rice.ogg;
Aren Elliott, CC BY-SA 4.0,
https://commons.wikimedia.org/wiki/File:En-day.ogg and
https://commons.wikimedia.org/wiki/File:En-they.ogg.
SpeechOcean762 audio/expert annotations: https://www.openslr.org/101/, CC BY 4.0.
Source/prepared WAV hashes, original expert references and canonical phones
are retained in `raw-wav/manifest.json` and `raw-wav-results.json`.

### Confirmed runner compatibility fixes

1. Graph compilation initially omitted model disambiguation IDs. The upstream
   implementation calls `disambig_syms.back()` even though the CLI option is
   labelled optional, causing a segmentation fault for an empty vector. Passing
   the actual 17 model disambiguation IDs fixed it; all 17 graphs/alignments then
   succeeded. No Kaldi/model source or weights were patched.
2. The initial xent branch did not match the GOPT training frontend. The author's
   linked recipe uses the default M13 chain output. The discarded xent artifacts
   are retained separately and excluded from quality conclusions.
3. The original recipe also requires `--skip-phones-string=0:1:2`. Omitting it
   left the EPS/SIL/SPN LPP/LPR columns incompatible with the trained head.
   Providing that flag makes the reserved LPP columns -10 and computes LPR as
   canonical LPP minus candidate LPP, exactly as required by the source recipe.
   All 17 actual feature sequences passed identity/order/84-column contract
   checks. The five same-utterance feature comparisons with the author's archive
   have mean absolute difference **0.07977**. Reconstruction is not bit-identical
   to the author's run, and it is not claimed to be; no tuning of thresholds or
   weights was performed to improve results.

These fixes restore source-defined feature semantics. They do not rescue the
quality failures seen in the final, correctly masked outputs. Earlier low scores
from incompatible frontend attempts are preserved as diagnostics, not reported
as evidence against GOPT.

### Tests, resource limits, scope and reproduction

- **PASS:** six synthetic archive/feature-contract regression tests; these are
  code tests, not evidence of pronunciation quality.
- **PASS:** actual head benchmark execution; actual 17 raw-WAV hypotheses and
  feature-contract checks; TypeScript and Expo lint.
- **FAIL:** frozen numerical assessment gates and invalid-input score withholding.
- **NOT TESTED:** fresh independent-speaker acceptance, broad real-noise and
  British-44-IPA coverage, thin/tin, spoken lice, iPhone/JWT/API/PostgreSQL E2E.
  Screening already failed, so the unused final-speaker group was not consumed.
- Kaldi's NN log reports **5.29 seconds for 12 input clips** in the initial
  diagnostic branch; this is a component measurement, not end-to-end API latency.
  No measured peak RAM is claimed for Kaldi; execution completed within the
  existing 3.49 GiB WSL memory capacity with no observed OOM.
- Current artifact directory: **1,055.24 MiB**, including archives and retained
  diagnostic outputs; observed free disk C **46.09 GiB**, D **17.06 GiB**.
- No FE, BE, DB, audio V2, official PASS>=80, attempts, progress or streak changes.
  No GOPT API service or numerical UI was enabled. No commit/push; all old Git
  changes, cached models, partial-download history and research results retained.
- The previous experimental E2E-GOP helper was restored and health checked UP.

New research files: `scripts/ipa/poc_gopt_kaldi.py`,
`scripts/ipa/gopt_wav_cpu.sh`, `scripts/ipa/test_gopt_kaldi_poc.py`, this report.
Full evidence is ignored by Git under `.artifacts/gopt-kaldi-review/`:
`head-benchmark.json`, `frozen-phone-mapping.json`, `raw-wav-results.json`,
`poc-summary.json`, source/archive provenance, logs and binary GOP/alignment data.

Replay with the existing metadata/cache (no new downloads):

```powershell
# Head reproduction on genuine author features; stop the old model helper first.
& .artifacts/phonoryx-venv/Scripts/python.exe scripts/ipa/poc_gopt_kaldi.py head
# Prepare actual WAV references and checked acoustic files.
& .artifacts/phonoryx-venv/Scripts/python.exe scripts/ipa/poc_gopt_kaldi.py prepare-wav
wsl -d Ubuntu --exec bash '/mnt/d/My Project/Project 6 - Mobile/English Learning App/scripts/ipa/gopt_wav_cpu.sh' acoustic
& .artifacts/phonoryx-venv/Scripts/python.exe scripts/ipa/poc_gopt_kaldi.py alias
wsl -d Ubuntu --exec bash '/mnt/d/My Project/Project 6 - Mobile/English Learning App/scripts/ipa/gopt_wav_cpu.sh' align
& .artifacts/phonoryx-venv/Scripts/python.exe scripts/ipa/poc_gopt_kaldi.py raw-score
```

Replay writes the research outputs; preserve a separate evidence snapshot first
if comparing changes. The conclusion for this configuration is **NO-GO**, not
an invitation to lower the acceptance bar or relabel model output as proven scores.
