# Actual Windows 8GB CPU experiment — LOAD PASS, inference PASS

This supersedes the earlier available-RAM preflight refusal for the low-memory
experiment. The old runner and resource gate are preserved for rollback; the
new runner has **no >=4GB available-RAM gate**. No system settings were changed
and no apps were closed by the agent in this task.

## Environment and integrity

Physical memory: 7.34 GiB visible. Initial available RAM approximately 1.05 GiB;
Windows commit used 12.28 GiB / limit 24.15 GiB. D initially had about 34 GiB
free. Existing pagefile: `C:\pagefile.sys`, 17,215 MiB allocated. Before run:
897 MiB currently used; afterwards: 607 MiB. Historical OS pagefile peak was
5,859 MiB before and after this run, not attributable solely to this experiment.
Registry policy remains system-managed; no pagefile was added to D.

Pinned model revision, source/license audit and official SHA-256 are unchanged.
Weights downloaded once with resume support: 1,302,710,896 bytes. The complete
streamed SHA-256 matched
`b3df0e271d72acb2afd49f3004b16c0f69bb3585ad79d3826a0e651f1606baa3`.
No dataset downloaded. Audio V2/UI/BE/DB/CTC files untouched in this task.

Python environment: `.artifacts/e2e-gop-venv`, separate sys.prefix/site-packages.
It reuses the existing PyTorch/support packages through a `.pth` reference;
dependencies in the old environment were not upgraded or removed. New environment
only: Transformers 4.57.3 and Accelerate 1.15.0. Shared packages: torch
2.14.1+cpu, safetensors 0.8.0, soundfile 0.14.0, numpy 2.2.6, scipy 1.15.3.
This is a read-only dependency overlay, not a duplicated PyTorch installation.
Removing the old environment would break that reference. These versions actually
completed checkpoint loading and inference; equivalence with upstream's complete
requirements stack was not benchmarked.

## Loading and memory

The runner verifies reviewed local source/config hashes, imports those local
classes, and loads safetensors offline with `low_cpu_mem_usage=True`. It uses
FP32 throughout, no quantization, CPU batch 1, one model instance, no gradients,
eval mode and torch.inference_mode. Two intra-op threads, one inter-op thread;
only one sequential inference call at a time. A file lock prevents concurrent
runner instances. Tensor references are released and garbage-collected between
cases. No alternative numerical approximation was introduced.

Peak process working set, from Windows peak-working-set counter: **1.521 GiB**.
Peak process commit: **2.892 GiB**. Maximum sampled system commit: **12.583 GiB**
out of 24.150 GiB. Sampling interval: 0.25s. The monitor is a telemetry thread,
not an inference worker. No OOM or paging-configuration failure occurred.

Model loader call took 0.516s with memory-mapped/lazy loading; this is not full
cold-start time. First forward includes demand paging. Complete process run,
including checksum, imports, load and all four cases: **62.984s**.
Checkpoint loading reported no missing, mismatched or unexpected keys.

## Actual raw phoneme output (0–2, not percent)

Human Commons ship/sheep recordings already cached, spoken-word labels known;
not a new independent speaker-disjoint phoneme-rated evaluation.

| Spoken → expected | Expected ARPAbet | Raw scores | Forward seconds |
| --- | --- | --- | --- |
| ship → ship | SH IH P | 1.990644, 1.987711, 1.977589 | 3.688 |
| ship → sheep | SH IY P | 1.986188, 1.843138, 1.978102 | 2.140 |
| sheep → sheep | SH IY P | 1.987833, 1.988336, 1.970827 | 2.266 |
| sheep → ship | SH IH P | 1.986450, 1.956677, 1.975471 | 1.938 |

The incorrect target-vowel scores remain high, especially sheep→ship. This
experiment proves execution, **not reliable pronunciation acceptance**. No
threshold tuned, no 0–100 conversion, PASS>=80 or production integration enabled.
Further labelled development and speaker-disjoint holdout validation would be
needed before interpreting these values as learner correctness.

## Warnings and reproducibility

Observed nonfatal warnings: deprecated torch_dtype parameter and mismatched
attention/key-padding mask types inside dependencies. Neither was suppressed by
changing the trained model. No exception/OOM was recorded. Full raw output,
loading info, telemetry and version manifest are in
`.artifacts/e2e-gop-review/lowmem-result.json`, `lowmem-telemetry.json`,
`lowmem-history-*.json`, `environment-lowmem.json`, and `lowmem-run1.log`.

```powershell
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/run_e2e_gop_lowmem.py
python -m unittest discover -s scripts/ipa -p test_e2e_gop_lowmem.py
```

The command reuses complete weights; it does not redownload them or run the CTC
benchmark. Two evidence/telemetry tests executed and passed after the real run.
The run does not justify changing the existing pagefile. No commit/push performed.
