# Phonoryx Windows CPU PoC — protocol and preflight

No application integration or accepted grades. Preserve all prior changes.

## Reviewed source and rights

- https://github.com/zhihz/Phonoryx pinned at
  `e875968163e20fd411415ae31d90afed6c31f143`, default `context-v1` head only.
- Source MIT; base and research heads use **FunASR Model Open Source License
  Agreement 1.1**, not MIT/OSI model licensing. Research/learning use here, no API
  fees. Keep source, authors, names and full model terms with artifacts.
- Original terms: https://github.com/modelscope/FunASR/blob/main/MODEL_LICENSE
  pinned upstream `01e822be1584ecb51e306c12f53b2dd47dcb96db`; license SHA256
  `7dba975a2069691db4992b0592d70828b330d2f8a30a71450f4e152a554e84f8`.
- Base: https://huggingface.co/FunAudioLLM/SenseVoiceSmall revision
  `3847d57b6bdf2dd8875cb1508d2af43d80a16bf7`.
- Base weights 936,291,369 bytes (893 MiB), SHA256
  `833ca2dcfdf8ec91bd4f31cfac36d6124e0c459074d5e909aec9cabe6204a3ea`.
- Default scoring/phone heads total 223,226 bytes; publisher hashes retained.
  No temporal head selection from test outcomes. No new dataset downloads.

## Before weights download

Windows physical memory 7.34 GiB, free ~1.09 GiB with the old engine running;
commit limit ~23.06 GiB, available commit ~3.81 GiB. Existing pagefile allocation
16,093 MiB. D free 24.11 GiB; reserve 6 GiB for isolated runtime/model/download
overhead. No pagefile changes, app termination or rigid free-RAM gate.

The publisher tested Apple M3/16GB, so Windows/8GB support is **unverified until
actual load/inference**. Source has a CPU path; pinned dependencies support a
Python 3.10 Windows runtime (torch/torchaudio 2.8 CPU, FunASR 1.2.7). A separate
`.artifacts/phonoryx-venv` avoids modifying existing environments.

Audited source uses `hashlib.file_digest`, unavailable on Python 3.10 despite
declared support. The PoC supplies a streamed equivalent at runtime. Only the
base `torch.load` uses `mmap=True`; all loads use `weights_only=True`. No changes
to model arithmetic, tensor precision, weights or scoring formula.

TLS: Python 3.10 urllib does not trust the current issuer; use Windows curl
Schannel with full TLS verification, pinned revisions, size and SHA256 checks.
Never disable certificate checks. Existing partial downloads are resumed.

## Bounded quality screen

One CPU model, two threads, batch one, eval/inference mode. First run original
human Commons fixtures for ship/sheep, day/they and rice/lice hypotheses. These
have word/source labels, not expert phonetic grades. Thin/tin and spoken lice
remain NOT TESTED unless suitable real recordings already exist.

Silence, seeded noise and corrupt bytes are synthetic **invalid-input controls**,
not evidence of pronunciation accuracy. Save raw publisher outputs and all
errors; a model score on invalid audio is a failed safety gate, not a valid grade.

Then run the cached 96 L2-ARCTIC expert-labelled word crops from six speakers,
record exact supplied canonical phones, complete model output, timing, source
hashes and manual labels. These speakers were already used by other engines;
this is development screening, never claimed to be a fresh project holdout.
L2-ARCTIC is CC BY-NC 4.0; noncommercial research only, never bundled into Expo.

Necessary gates fixed before inference: invalid controls yield no assessable
score; erroneous minimal-pair hypotheses must not get approved word grades
>=80; external expert phone AUROC >=.80, wrong-phone acceptance <=5%, correct
phone rejection <=20% at the unmodified published phone score cutoff 80.
Failed inference/withheld results remain counted, never silently dropped.

Only if screening passes: reserve the remaining unused L2-ARCTIC speakers
EBVS/ERMS/HKK/LXC/RRBI/SKA for a frozen independent-speaker check, and verify
expert-grade scale and isolated-word validity before any 0–100 integration.
No tuning on the screen then calling it independent. Publisher sentence-context
SpeechOcean benchmarks are not proof for isolated British IPA practice.

## Reproduction

With the isolated pinned environment and reviewed source metadata available:
`scripts/ipa/poc_phonoryx.py download`, then `scripts/ipa/poc_phonoryx.py run`.
Stop only the old experimental model helper before load to avoid two simultaneous
models; restore it after the PoC. Never start the Phonoryx web server publicly.
All model/source/data/results stay in ignored `.artifacts/phonoryx-review/`.
No FE/BE/DB modifications, production scoring, commit or push.

## Executed result — Windows load PASS, quality NO-GO

**Default context-v1 completed real CPU inference on this Windows 8GB machine.**
No quantization, fine-tuning, threshold changes, alternate-head selection or
changes to released score arithmetic were made. The complete word scorer learns
the experts' word-accuracy label divided by 10; multiplying its normalized output
by 100 is its published grade scale, not an ASR confidence percentage. Having
that numeric output does not establish reliability for the app.

### Runtime and resource evidence

- Python 3.10; torch/torchaudio **2.8.0+cpu**, FunASR **1.2.7**, NumPy **1.26.4**.
  Full actual dependency freeze and pip reports are retained under artifacts.
- Separate runtime installed successfully; `pip check`: **PASS**. Existing
  E2E-GOP/OpenPronounce environments and all caches were left unchanged.
- Source review found Python 3.10 `hashlib.file_digest` incompatibility; a
  byte-equivalent streaming fallback is confined to the PoC process.
- Model constructor/load: **23.219 seconds**, excluding initial imports and
  whole-file integrity hashing. Median scoring call on expert word crops:
  **0.5395 seconds**, not HTTP/iPhone latency.
- Peak process working set **1.896 GiB**, peak process commit **2.290 GiB**.
  Minimum system available RAM briefly **5.8 MiB**; minimum commit headroom
  **4.64 GiB**. No OOM; the existing Windows pagefile remained unchanged. This is
  a constrained-memory success, not evidence of generous multitasking headroom.
- Downloaded base/metadata: **893.31 MiB**; isolated environment **3.57 GiB**.
  Disk D after setup: **19.37 GiB free**. No duplicate model download.

### Actual human-word hypotheses

These are five distinct original human clips, each scored against two targets,
not ten independent recordings or expert-graded pronunciation samples.

| Actual spoken word | Matching target score | Opposing target score |
|---|---:|---:|
| ship | 99.10 | sheep: 53.47 |
| sheep | 99.21 | ship: 64.95 |
| day | 98.87 | they: 71.82 |
| they | 98.90 | day: 47.33 |
| rice | 99.67 | lice: 76.83 |

No false high >=80 or matching-word rejection among these ten hypotheses.
This small screening result does not prove population accuracy or all-pair
coverage. Spoken lice and thin/tin remain **NOT TESTED**.

Retained sources/attribution from existing fixtures:
- Dvortygirl, CC BY-SA 3.0:
  https://commons.wikimedia.org/wiki/File:En-us-ship.ogg,
  https://commons.wikimedia.org/wiki/File:En-us-sheep.ogg,
  https://commons.wikimedia.org/wiki/File:En-us-rice.ogg.
- Aren Elliott, CC BY-SA 4.0:
  https://commons.wikimedia.org/wiki/File:En-day.ogg,
  https://commons.wikimedia.org/wiki/File:En-they.ogg.
WAV conversions and reused source hashes are recorded; no new speech was
synthesized and no dictionary word labels were represented as expert grades.

### Invalid-input controls

Silence: rejected with ValueError; corrupt audio: rejected with LibsndfileError.
Seeded white noise: upstream returns **36.43**, an assessable numeric output,
instead of UNASSESSABLE. This is a safety-gate failure, **not** a false PASS at
80. Raw upstream behavior was retained; no result was disguised or fabricated.
Noise rejection needs a separate real validated speech/quality gate if this
engine is revisited; fixing that alone would not resolve the phoneme failures.

### Expert-labelled external-corpus screen

All **96 human word crops / 6 speakers** completed without inference error or
withheld word scores. Canonical phone order and output lengths matched every
manual label sequence. Full outputs, coarse alignment, free-phone decoding,
scores, source/manual labels and timings are retained.

| Metric | Result |
|---|---:|
| Expert-correct / expert-error phones | 309 / 62 |
| Assessed-phone AUROC | 0.6636 |
| Expert-error phones accepted at fixed phone score >=80 | 52/62 (83.87%) |
| Expert-correct phones rejected | 18/309 (5.83%) |
| Inference failures / withheld words | 0 / 0 |

Example: expert-labelled IH->IY in “it” scored **99.03**. This shows why good
matching-native-word results cannot establish reliable error detection. The
screen fails the frozen AUROC >=.80 and error acceptance <=5% requirements.
No cutoff was lowered/raised to force a pass; no second head was tried.

The data are L2-ARCTIC original manual annotations, Zhao et al. (2018),
**CC BY-NC 4.0**, used only for noncommercial evaluation. Source and label rules:
https://psi.engr.tamu.edu/l2-arctic-corpus-docs/ and
https://psi.engr.tamu.edu/l2-arctic-corpus/.
The pinned raw mirror revision and per-asset hashes are reused from
`.artifacts/ipa-calibration-v2/manifest.json`. These six speakers were previously
examined for other models; this is disclosed development screening, not an
untouched project holdout. The unused six-speaker final group was **not consumed**
because screening already failed. Binary error tags do not establish continuous
expert word-grade MAE or full British IPA validity.

### Outcome, tests, scope

- Hardware/load/inference: **PASS**; acoustic-quality screen: **FAIL**;
  numerical app integration: **BLOCKED**.
- PoC safety/validation/digest/reuse tests: **6/6 PASS** (synthetic unit tests,
  explicitly separate from actual human-audio quality evidence).
- TypeScript and lint: **PASS**; environment `pip check`: **PASS**.
- Fresh six-speaker final validation, independent continuous expert word-grade
  validation, PostgreSQL/API integration and iPhone E2E: **NOT TESTED**.
- No app code, audio V2, BE, DB, official PASS >=80, attempts, progress or streak
  changes. No Phonoryx HTTP service or numerical UI was enabled.
- The previous experimental E2E-GOP helper was restarted and its health is UP.
  No unrelated user application was closed and no system setting was changed.
- No commit/push. All existing Git work and earlier models/results remain intact.

Research files added: `scripts/ipa/poc_phonoryx.py`,
`scripts/ipa/test_phonoryx_poc.py`, this report. Actual complete raw outputs:
`.artifacts/phonoryx-review/poc-results.json`; summary: `poc-summary.json`;
resource evidence: `memory-telemetry.json`. These artifacts are ignored by Git.
