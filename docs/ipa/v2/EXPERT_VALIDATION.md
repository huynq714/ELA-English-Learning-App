# Public expert-label validation protocol

Status: protocol frozen before inference; not an approved scoring provider.

## Data and rights

Use L2-ARCTIC v5.0, manually corrected `annotation/` TextGrids and corresponding
human audio, not automatic `textgrid/` alignments. Original authors: Zhao,
Sonsaat, Silpachai, Lucic, Chukharev-Hudilainen, Levis, Gutierrez-Osuna (2018).
License: CC BY-NC 4.0. This is a noncommercial research evaluation; dataset audio
and derivatives remain ignored artifacts and are never bundled into Expo.

- Original source, annotation explanation and license:
  https://psi.engr.tamu.edu/l2-arctic-corpus/
- Detailed label semantics:
  https://psi.engr.tamu.edu/l2-arctic-corpus-docs/
- Licensed raw mirror: https://huggingface.co/datasets/chikingsley/l2-arctic-release-v5.0
- Published speaker partition:
  https://huggingface.co/datasets/chikingsley/l2-arctic-manual-v5.0-16k
- Model: https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762

The frozen manifest records immutable mirror revision, original ZIP members,
SHA256 of audio and manual annotations, speaker, word, manual boundaries,
canonical/perceived phones and expert error labels. HTTP Range and ZIP member
CRC avoid downloading whole speaker archives. Cached models remain unchanged.

## Frozen selection and interpretation

Development speakers: MBMPS, NCC, SVBI, THV, YBAA, YDCK.
Holdout speakers: NJS, TLV, TNI, TXHC, YKWK, ZHAA.
No speaker overlap; no model outputs are used for selection.
For each speaker take the first twelve sorted manually annotated utterances, then
the first eight eligible correct and first eight error words containing at least
one of IH/IY/D/DH/TH/T/R/L. Fewer eligible words remain fewer, without replacement.
Exclude insertions, ambiguous labels, unsupported phones and crossing boundaries.
Crop words at the supplied manual word boundaries, mono/resample to 16 kHz.
No TTS, synthetic mispronunciations, waveform matching or ASR confidence grades.

Primary endpoint: phone-level AUROC (higher raw score predicts expert-correct
phone); report raw score distributions, counts, speaker coverage and latency.
Phonemes from a speaker/word are correlated, so phone counts are not independent
sample counts. Selection is enriched for errors, not a population error-rate
estimate. These are word crops from sentences, not a complete British IPA test.

Minimum screening gate, fixed before inference: at least four holdout speakers,
50 expert error phones and 200 correct phones, AUROC >= 0.80. This is necessary,
not sufficient for integration. A candidate threshold may be selected on
development only and evaluated once on holdout; require false acceptance <=5%
and false rejection <=20%. These are experimental binary decisions, never the
application PASS>=80 rule. Do not tune after seeing holdout.

L2-ARCTIC supplies error labels, not continuous expert 0–100 grades. Even passing
this screen cannot justify multiplying raw 0–2 scores by 50. A further independent,
graded, representative dataset and validated calibration are required before
enabling numeric application scores. SpeechOcean762 expert grades are cached but
the model trained on that corpus; they cannot substitute for external validation.

## Reproduction

From the project root, use the existing E2E-GOP environment:

```powershell
& .artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/evaluate_expert_labels.py prepare
# Stop only the experimental scoring engine first; keep BE/Expo/PostgreSQL intact.
& .artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/evaluate_expert_labels.py infer
```

Both modes retain cached artifacts and refuse concurrent model ownership via
the existing lock. They never modify FE, BE, DB, official scores or Git history.

## Executed result — 2026-11-28

**NO-GO for numeric pronunciation grades.** Actual cached E2E-GOP CPU inference,
192 manually bounded human word clips, 12 speakers, 761 expert-labelled phones.
No TTS, ASR-confidence grades, synthesized mistakes or model downloads.
Raw mirror revision: `cc02fd37197966e5de11ad737f7affd577c61992`.
All member reads passed ZIP CRC; local hashes and labels are in the manifest.
The initial six-utterance preparation was expanded to twelve before any model
inference to meet label-count requirements; the unused initial manifest is
retained as an artifact. Selection was never changed after seeing model scores.

| Metric | Development | Untouched-speaker holdout |
|---|---:|---:|
| Words / speakers | 96 / 6 | 96 / 6 |
| Expert-correct / expert-error phones | 341 / 57 | 305 / 58 |
| Mean raw score, correct / error | 1.9281 / 1.7104 | 1.9425 / 1.7776 |
| Phone AUROC | 0.7387 | 0.8204 |
| Error phones accepted at development threshold | 2/57 (3.51%) | 0/58 (0%) |
| Correct phones rejected at development threshold | 304/341 (89.15%) | 249/305 (81.64%) |
| Median forward latency per word | 0.828 s | 0.781 s |
| Invalid diagnostic CTC paths | 0 | 0 |

The development-only raw threshold was `1.9893394708633423`. Holdout was never
used to change it. This threshold is only an experimental binary diagnostic,
not a proposed production cutoff or the application's PASS >=80 business rule.
The screen fails the predeclared <=20% false-rejection requirement despite
meeting overall AUROC and minimum label counts. Zero observed acceptances among
58 errors does not establish zero population risk; phones are correlated within
speaker and word, and the sample was deliberately enriched for errors.

Focus groups on holdout (not exact minimal-pair word accuracy): IH/IY AUROC
0.6845 (42 correct, 4 errors), D/DH 0.4769 (15 correct, 13 errors), TH/T 0.9524
(42 correct, 6 errors), R/L 0.8786 (20 correct, 7 errors). Counts are too small
for general claims. Post-hoc diagnostic examples: expert-labelled DH->D in
“that” scored 1.9784; IH->IY in “if” scored 1.9738. These are raw 0–2 values,
not percentages or approved grades. No new rule was fitted from these examples.

Additional limits: this is an external corpus relative to the scorer's disclosed
SpeechOcean762 training, not proof about every undisclosed pretraining source.
L2-ARCTIC annotations use an American English phone inventory; they do not
validate all 44 British IPA targets, isolated utterances, noise handling, or
exact ship/sheep and day/they word pairs. Word crops retain sentence coarticulation.
Binary labels cannot justify a continuous grade calibration or multiplying by 50.

Artifacts (ignored by Git): `.artifacts/ipa-expert-validation/manifest.json`,
`protocol-before-inference.md` (SHA256 recorded in results), `results.json`
(all raw phoneme scores, labels, quality summaries and forced alignment traces).
Total evaluation artifacts including byte-range cache: 54.78 MiB.

Validation code tests: **8/8 PASS** (synthetic parser/metric/split/gate tests;
not acoustic quality evidence). Actual model screen: **FAIL**. Numeric grading:
**BLOCKED**. FE/BE/DB were not changed; official PASS, attempts and streak remain
untouched. The experimental reference-feedback engine is restarted after this
offline evaluation. No new iPhone acceptance, FE export or DB test is claimed.
