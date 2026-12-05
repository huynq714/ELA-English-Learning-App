# E2E-GOP: NO-GO on current machine state; inference NOT TESTED

Historical preflight decision. A later explicitly authorized low-memory run
loaded and inferred successfully; see [actual results](E2E_GOP_LOW_MEMORY_RESULT.md).
This document is retained as the original resource/source review.

Checkpoint: [anonym-coling2027/E2E-GOP-SpeechOcean762](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762),
revision `2062306816c2a14022a26bc63937999160bd42d8`.
Weights: 1,302,710,896 bytes, safetensors; official LFS SHA-256
`b3df0e271d72acb2afd49f3004b16c0f69bb3585ad79d3826a0e651f1606baa3`.
MIT license, copyright 2026 Anonymous authors; retain its copyright/license when
redistributing. Cost: no service fees, local compute/storage required. CPU
inference is described by the publisher; Windows inference is not verified here.

Only small source/config/license files were downloaded into
`.artifacts/e2e-gop-review`. No weights or datasets downloaded. No existing model,
Audio/UI, CTC code, DB or backend changed. No alternative model search follows.

## Why no weight download

Windows reports 7.34 GiB physical RAM total. Actual preflight: **0.71 GiB available
RAM, 34.36 GiB disk D free**. The experiment guard requires 4 GiB available RAM
and 6 GiB disk. This is a conservative local budget, not a measured/published
minimum. Loading a 1.3 GB checkpoint, constructing its network and processing
activations can exceed the remaining memory; disk space alone is insufficient.
No inference was attempted and no latency or raw phoneme score is available.

## Source review and execution boundary

Both Python files were read, along with config, processor and vocab. The model
constructs a WavLM CTC backbone and a learned recurrent regression head from the
saved config. Output is one learned 0–2 value per expected phone, not an ASR
confidence or a probability of correct pronunciation. No conversion to 0–100 or
PASS>=80 is implemented. Source/config hashes are retained in
`E2E_GOP_SOURCE_HASHES.json`.

Publisher instructions use trust_remote_code=True. That executes repository
Python with the user's permissions. The prepared runner instead verifies local
reviewed source/config hashes, imports the pinned local model class explicitly,
loads safetensors offline, and uses the standard Wav2Vec2 processor. This still
executes reviewed custom code; safetensors alone does not make Python harmless.
No shell/network execution was found in the reviewed model/config source. An
optional backbone-loading method can contact Hugging Face if explicitly enabled;
the runner does not enable it and sets offline flags.

Published requirements: torch 2.14.1, transformers 5.18.0, safetensors 0.8.0,
soundfile 0.14.0, numpy 2.5.3, scipy 1.18.1. Existing environment: torch
2.14.1+cpu, transformers 4.57.3, safetensors 0.8.0, soundfile 0.14.0, numpy 2.2.6,
scipy 1.15.3. Compatibility is **NOT TESTED**, not assumed. Do not upgrade the old
engine environment in place. Resolve compatibility in isolation before inference.

Static risks to test after resource readiness: no built-in speech/noise validity
or correct-word guarantee; expected phones condition the prediction. CTC's
zero_infinity handling and numeric substitutions should be checked on impossible
alignments. A valid-looking regression output does not certify valid speech.

## British IPA ↔ stress-free ARPAbet

The runner has explicit minimal-pair recipes for ship/sheep (IH/IY), day/they
(D/DH, EY), thin/tin (TH/T) and rice/lice (R/L, AY). These are request recipes,
not new acoustic test results. English pedagogical /r/ corresponds to the
approximant /ɹ/, not an alveolar trill. Avoid an automatic 44-phone substitution:
non-rhotic /ɜː/, centering diphthongs /ɪə eə ʊə/, LOT /ɒ/ and PALM /ɑː/ do not
have a lossless one-to-one mapping into this stress-free ARPAbet inventory.
Reject unsupported mappings rather than inventing equivalences or merging
British contrasts. Existing audio has not been relabelled.

## Tests and the next bounded experiment

Three preflight/target-mapping unit tests PASS. They test gates/recipes, not
pronunciation accuracy. Model inference, all minimal pairs, silence/noise/corrupt,
L2-ARCTIC and latency: **NOT TESTED** for this model. False PASS/reject at 80 is
undefined; no 0–100 calibration or development/holdout experiment exists.

Existing human clips remain available, with Commons attribution in earlier PoC
docs. They are small diagnostics, not a speaker-disjoint phoneme-rated holdout.
No L2-ARCTIC subset was downloaded: doing so cannot unblock insufficient RAM and
unverified runtime compatibility. Verify its source/license and speaker split
before any later download.

Close unused emulator/browser/heavy applications yourself, then recheck:

```powershell
python scripts/ipa/poc_e2e_gop.py
python -m unittest discover -s scripts/ipa -p test_e2e_gop_preflight.py
```

Only after a GO resource result and isolated package compatibility verification,
the prepared (unexecuted) single-word runner can be tested:

```powershell
.artifacts/openpronounce-venv/Scripts/python.exe scripts/ipa/poc_e2e_gop.py --run --audio .artifacts/openpronounce-tmp/ela-openpronounce-_saqr4r4/ship.wav --word ship
```

This command denotes the currently available Python executable, not permission
to overwrite its dependencies. Use a compatible isolated executable if required.
It verifies the 1.3 GB weight checksum, resumes partial downloads and emits raw
phone scores only. Its inference path remains NOT TESTED and is not an API adapter.
After that one model experiment, evaluate correct/swapped targets and invalid
audio without tuning on the holdout; stop if quality fails. App integration stays
disabled until suitable evidence exists. No commit/push performed.
