# Contrastive phoneme scoring — NO-GO for single-word assessment integration

Bounded experiment on the existing pinned E2E-GOP model/environment. No download,
new model, CTC baseline benchmark, threshold search, UI/API/DB change or cleanup.
Only four earlier ship/sheep hypotheses were repeated to measure numerical
stability; other hypotheses are new for this model.

## Mapping, index and alignment checks

Ship/sheep are SH IH P / SH IY P: changed phone index **1**. Day/they are D EY /
DH EY: changed phone index **0**, not the EY index used in a different lesson
target. Rice/lice are R AY S / L AY S: index **0**. The script computes the single
changed position from equal-length canonical sequences, rejecting ambiguous or
multiple substitutions. ARPAbet token IDs round-trip exactly; no unknown token,
stress digit, boundary token or extra BOS/EOS is inserted. Target index refers
to canonical phone position in output.logits, never a CTC frame number.

Whole clips: finite float32 mono, 16kHz; only rice needed resample_poly. One
preprocessed waveform is reused for both hypotheses; no cropping, normalization
adjustment between hypotheses, or waveform/voice matching. Standard processor
normalization and attention masks match the successful low-memory run. Expected
phone masks are all active. Score vector lengths match canonical sequence length.

A read-only hook captures the exact CTC head output during the scoring forward
pass; no extra encoder inference or trained-model modification. CTC Viterbi
paths are finite, monotonic and nonempty for all phones in all ten hypotheses.
Target phone emission frame spans: ship 14:15, sheep 17:18, day 35:37, they
49:52 (competing day 50:51), rice 8:9. These are **peaky CTC emission paths**,
not expert phone boundaries or complete vowel durations. A feasible forced
canonical path cannot prove a correct phonetic realization. Model scoring itself
marginalizes CTC sequences; it does not use these diagnostic Viterbi boundaries.

## Actual results

Margin = score at correct target position − score at competing target position.
Numbers are raw learned 0–2 regressions and differences, not percent correctness.

| Human recording | Correct/competing phone | Correct | Competing | Margin |
| --- | --- | ---: | ---: | ---: |
| ship | IH / IY | 1.987711 | 1.843138 | +0.144572 |
| sheep | IY / IH | 1.988336 | 1.956677 | +0.031659 |
| day | D / DH | 1.984218 | 1.828030 | +0.156189 |
| they | DH / D | 1.978424 | 1.588859 | +0.389565 |
| rice | R / L | 1.982214 | 1.761021 | +0.221194 |

All five rank the correct hypothesis higher in this diagnostic set. The sheep
margin is small and the competing IH score remains near the top of the scale.
No ranking reversal or tie was observed here; that does not establish an
acceptable rejection threshold or population accuracy. No margins were used to
select a threshold. False PASS/reject at >=80 remains undefined.

Ten forward passes: 0.656–1.860s each on this run, excluding loading, preprocessing,
garbage collection and diagnostic alignment. The four repeated ship/sheep output
vectors match the earlier run exactly: maximum absolute difference **0.0** over
12 scores. This is one inter-run numerical check, not an estimate of recording,
speaker, noise or hardware robustness.

Five distinct human clips, two credited readers; no untouched speaker-disjoint
holdout. Words are labelled by source dictionary files, not expert phone-quality
annotations. Thin/tin and an actual lice production are NOT TESTED. All samples
were already inspected in development; none are represented as independent eval.

## Provenance and artifacts

Model: [anonym-coling2027/E2E-GOP-SpeechOcean762](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762),
MIT, pinned revision `2062306816c2a14022a26bc63937999160bd42d8`; unchanged official
weights SHA-256 retained in result. No paid services, no network inference.

Human sources (US or undocumented accent; not relabelled British):

- [ship](https://commons.wikimedia.org/wiki/File:En-us-ship.ogg),
  [sheep](https://commons.wikimedia.org/wiki/File:En-us-sheep.ogg),
  [rice](https://commons.wikimedia.org/wiki/File:En-us-rice.ogg): Dvortygirl, CC BY-SA 3.0.
- [day](https://commons.wikimedia.org/wiki/File:En-day.ogg),
  [they](https://commons.wikimedia.org/wiki/File:En-they.ogg): Aren Elliott, CC BY-SA 4.0.

Local audio paths/checksums, hypotheses, token IDs, full scores, frame spans,
latency and stability comparison are in `.artifacts/e2e-gop-review/contrast-result.json`.
Execution log: `contrast-run.log`. Script: `scripts/ipa/contrast_e2e_gop.py`.
Three unit tests passed for contrast position and CTC alignment mechanics;
synthetic posterior arrays in those unit tests are not speech-quality evidence.

Decision: **NO-GO for calibrated single-word scoring/integration** because the
evidence is insufficient, not because every observed ranking failed. Keep
scores/margins diagnostic only. A new multi-speaker, expert-labelled development
set and untouched speaker-disjoint holdout are required to evaluate discrimination,
choose any calibration, and verify false acceptance/rejection before integration.
No further tuning or alternative model trial is started by this task.
