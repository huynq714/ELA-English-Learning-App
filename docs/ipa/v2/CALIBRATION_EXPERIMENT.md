# Frozen IPA calibration experiment — 2026-11-28

Research only; the model weights and all application code remain unchanged.
No numeric application scores, official PASS/FAIL, history or streak updates.

## Scope, data, rights

The previous 192 clips / 12 speakers are now **development**, including the old
holdout. None of their results will be called independent validation again.
New holdout speakers, absent from all previous expert-label scoring:
**ABA, ASI, BWC, HJK, HQTV, PNV**. Selection is frozen before their inference:
first twelve sorted manual annotation utterances, first eight eligible correct
and eight error words with IH/IY/D/DH/TH/T/R/L, without reference to model outputs.
This remains an enriched error-detection benchmark, not a representative
probability sample of the app's population. Same parsing exclusions as the first
experiment; all source labels and crop boundaries remain available for audit.

Source: L2-ARCTIC v5.0, Zhao et al. (2018), **CC BY-NC 4.0**; noncommercial
evaluation only. No dataset/model/audio is bundled into Expo.
Original documentation and annotation semantics:
https://psi.engr.tamu.edu/l2-arctic-corpus-docs/
Original license and authors: https://psi.engr.tamu.edu/l2-arctic-corpus/
Licensed mirror pinned at `cc02fd37197966e5de11ad737f7affd577c61992`:
https://huggingface.co/datasets/chikingsley/l2-arctic-release-v5.0
Use existing selective HTTP Range/ZIP CRC reader; retain hashes and attribution.

## Bounded hypotheses and selection (before new inference)

1. Analyze previous errors by expected phone and first/last versus inner phone.
   Existing valid forced CTC paths are not proof of accurate phone alignment.
2. Paired development-only input experiment: exact manual word crop versus
   **200 ms digital silence on each side**. Padding is preprocessing, never a
   synthetic speaker or labelled pronunciation example. No neighboring speech
   is added. Mono/resample 16 kHz, unchanged normalization and cached CPU weights.
3. Exactly two calibration models for each input mode: global monotone logistic
   regression, or monotone logistic regression with shrunk expected-phone
   intercepts. Input is logit(raw_score/2), never ASR confidence. Slope >=0;
   fixed L2 penalties: slope 1, phone offsets 10, global intercept unpenalized.
   No duration/phone-boundary features from gold annotations are used to predict
   correctness. No model downloads, weight fine-tuning or new dependencies.
4. Leave-one-speaker-out predictions on the old twelve development speakers.
   For each of four candidates, choose the lowest OOF cutoff with <=5% error
   phone acceptance. Choose the candidate with lowest OOF false rejection;
   tie-break higher AUROC, then simpler global model. Refit on development only.
   OOF scores are model-selection evidence, not the final independent result.
5. Persist all coefficients, preprocessing choice, threshold and dataset hashes
   **before** any new-speaker inference. Run fresh holdout once, with that one
   choice. Do not tune after opening its results.

## Acceptance and limits

At least four fresh speakers, 200 correct phones and 50 error phones; AUROC
>=0.80, false acceptance <=5%, false rejection <=20%. Report Brier score and
10-bin ECE as descriptive benchmark-conditional probability diagnostics. These
are not numerical pronunciation grades or the business rule PASS >=80.

Even passing the binary screen does not validate a continuous 0–100 grade.
That still requires independent suitable graded expert labels and calibration
on representative data. L2-ARCTIC error tags do not supply those grades, and
the model trained on SpeechOcean762. No multiplying by 50, probability-as-grade,
arbitrary threshold changes or claims that a model output is absolute accuracy.
British IPA coverage, all minimal pairs, real microphone noise and iPhone E2E
also remain separate acceptance requirements.

## Reproduction

Use the existing `.artifacts/e2e-gop-venv/Scripts/python.exe` to run
`scripts/ipa/calibrate_expert_feedback.py` with stages in this order:
`prepare`, `padding`, `fit`, `holdout`, `report`.
Stop only the experimental model service before inference, then restart it.
`fit` refuses to overwrite a frozen calibration or fit after holdout is opened.
Artifacts remain in ignored `.artifacts/ipa-calibration-v2/`.

## Executed results — NO-GO

All stages ran with the existing offline CPU checkpoint; no model downloads,
new dependencies or weight updates. Every new audio member passed ZIP CRC;
96 unique new word clips have no audio-hash or speaker overlap with development.
New-speaker ground truth: **309 correct phones, 62 error phones, 6 speakers**.
The old 192-word set remains intact and is now explicitly development data.

### Error analysis and preprocessing

Across all old development data, the old raw cutoff rejects 96.55% of correct
first/last phones versus 74.92% of correct inner phones. All token roundtrips
and score lengths match the expected stress-free ARPAbet sequence; all 192
diagnostic forced CTC paths are finite. No index-shift defect was established.
Finite paths alone are not proof of accurate phonetic alignment.

The paired 200-ms padding experiment actually ran on all 192 old clips / 761
phones. Median raw score change: +0.000492; maximum absolute change: 0.812607.
The wide difference in a few cases is not evidence that padding generally fixes
word cropping. It reduced overall discrimination in development compared with
the corresponding unpadded models; no production preprocessing was changed.

### Model selection (old speakers only)

| Candidate | OOF AUROC | Error acceptance | Correct rejection | Brier |
|---|---:|---:|---:|---:|
| Crop, global calibration | 0.7775 | 5/115 | 535/646 (82.82%) | 0.1066 |
| Crop, shrunk phone offsets | 0.8054 | 5/115 | 477/646 (73.84%) | 0.1017 |
| Padding, global calibration | 0.7468 | 5/115 | 516/646 (79.88%) | 0.1132 |
| Padding, shrunk phone offsets | 0.7855 | 5/115 | 472/646 (73.07%) | 0.1081 |

The prespecified lowest-rejection rule selects padding plus phone offsets,
even though its AUROC is below .80. This is a failing development candidate
tested once for a bounded external-speaker diagnostic, not a claimed solution.
The selected cutoff `0.937172637980613` is a research conditional-probability
cutoff, **not a pronunciation grade, a replacement for PASS >=80, or a production
threshold**. No hyperparameter or cutoff was changed after fresh inference.

Frozen calibration SHA256, recorded before any new-speaker inference:
`595dc310f4d92d54c4bd569715c889a391c2b3fb741cfe7d535e474f3f04a360`.

### Fresh speakers — one frozen candidate

| Metric | Result |
|---|---:|
| Words / speakers | 96 / 6 |
| Correct / erroneous expert phone labels | 309 / 62 |
| AUROC | 0.7663 |
| Incorrect phones accepted | 3/62 (4.84%) |
| Correct phones rejected | 227/309 (73.46%) |
| Brier / ECE | 0.1223 / 0.0309 |

On these same padded inputs, the **old raw cutoff** rejected 88.03% of correct
phones at the same observed 3/62 error acceptance. Calibration therefore reduces
rejection by 14.56 percentage points on this comparison but remains far above
the <=20% requirement. Do not compare this directly with the previous 81.64%
from different speakers and unpadded inputs.

Descriptive baseline added before fresh inference, not used for selection:
expected-phone prevalence alone, without any audio evidence, gives AUROC
0.7763 and Brier 0.1152 on the fresh set. Both are better than the selected
acoustic-score calibration. Constant development prevalence gives Brier 0.1394.
Thus lower Brier/ECE or phone-aware improvements alone do not prove better
acoustic pronunciation assessment; some gains can come from phone error priors.

**Screen FAIL:** AUROC and correct-rejection requirements fail. Observed 3/62
acceptance is a small-sample, correlated-phone point estimate, not a guarantee
of <=5% population risk. No further tuning was performed on these fresh speakers;
they are now consumed evaluation data, not a new future holdout.

**Numeric scoring remains BLOCKED.** No 0–100 grades, official PASS/FAIL,
attempt persistence or streak changes were enabled. The binary, deliberately
enriched benchmark cannot establish continuous expert-grade calibration or
all-44 British IPA acceptance. Shared ARCTIC prompts across speakers, American
annotation conventions, manual word crops, sparse phone-specific errors and
unverified real-microphone noise robustness remain limitations.

### Checks and artifacts

- Python parser/metric/calibration/leakage/refit safeguards: **15/15 PASS**.
- TypeScript `--noEmit`: **PASS**; Expo lint: **PASS**.
- Actual acoustic development experiment: 192 padded word inferences completed.
- Actual new-speaker evaluation: 96 word inferences completed; model quality **FAIL**.
- No FE/BE/DB changes; new Expo export, PostgreSQL integration and iPhone E2E:
  **NOT TESTED** in this research task. No application integration was enabled.
- Research scripts: `scripts/ipa/calibrate_expert_feedback.py`,
  `scripts/ipa/test_expert_calibration.py`.
- Full raw scores, alignments, labels, provenance, error analysis, fixed
  coefficients and probability diagnostics: ignored `.artifacts/ipa-calibration-v2/`.
- No commit/push; all pre-existing changes and audio/model caches retained.

The useful outcome is a reproducible negative result: output calibration alone
has not recovered sufficient word-level phonetic discrimination. A future
attempt needs new acoustic evidence and a fresh evaluation group, not a lower
acceptance bar or relabelling these probabilities as 0–100 pronunciation grades.
