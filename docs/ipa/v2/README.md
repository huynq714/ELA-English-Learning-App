# IPA V2 — Phase A, not accepted

Status on 2026-11-26: PARTIAL. Existing IPA remains the rollback/runtime path.
Only audio labels in the IPA screen changed; backend, database and scoring are unchanged. A separate ignored Python environment holds Neural TTS dependencies.
Do not present this preparation work as a working V2 feature.

## Inventory and actual evidence

`audio-manifest.json` inventories the existing 44 sounds and 88 example slots.
Target offsets refer to UTF-16 transcription positions, not audio alignment or
expert verification of the transcription. /r/ retains the existing pedagogical
notation; actual English realization and all examples require listening review.

The legacy 37 recorded slots are candidates only: just 7 declare en-GB, while
others declare en-US or unknown. Existing metadata and TTS must not silently
become approved British V2 audio. No word recording substitutes for an isolated
sound. All 44 isolated sounds are missing approved recordings.

Latest continuation: **0/44 isolated sounds; 88/88 example slots have real files,
25 human slots (7 distinct Commons recordings) + 63 Neural slots (58 distinct
Kokoro words). APPROVED: 0/132.** V2 replacement examples are in
prepared-audio-manifest.json; the legacy catalogue remains unchanged. Human
recordings were reused only where their existing British transcription contains
the target phoneme, with two distinct words per lesson. This is preparation,
not listening approval. Runtime still uses legacy IPA audio until V2 acceptance.

Files are mono 24 kHz PCM WAV, loudnorm -20 LUFS/-2 dBTP. Automatic file checks
cannot establish correct pronunciation, accent, naturalness or silence boundaries.
All 44 isolated sounds remain missing: no verified British isolated source was
obtained. Generic IPA recordings and ordinary symbol TTS are not substituted.
Commons queries were batched with exact UK/GB filename variants, cached and
retried at most twice. Failed/empty media is excluded and reported in
.artifacts/ipa-v2-audio/download-failures.json. Seven valid human clips remain.

Neural generation ran locally with Kokoro-82M v1.0 float32, British `bf_emma`,
kokoro-onnx 0.6.1, CPU, no paid API. Text-to-phoneme conversion uses en-gb;
actual engine phonemes are recorded for listening comparison. eSpeak is used
only as a phonemizer, never as the synthesized playback voice. Generation of
58 distinct word clips took 44.01 seconds, excluding download/model startup.
The official int8 model failed on Windows CPU ConvInteger; its file is retained.
The float32 model and voice both matched SHA-256 digests from the official
GitHub release API. No isolated symbols were synthesized.

Local review: .artifacts/ipa-v2-audio/review.html. Enter reviewer name, listen
to each complete clip, check the quality confirmation and choose APPROVED or
REJECTED (reason mandatory on rejection), then save. **Export the reviewed
manifest before closing.** Import it to continue; decisions are bound to file
SHA-256. The page pauses previous clips. Export does not activate application
assets, change DB or grant scoring acceptance. Keep exported evidence separately
for the later V2 promotion step. Browser interaction/iPhone listening: NOT TESTED.

Artifacts including model/voice/runtime/export occupy about 640 MiB. This
includes the unusable 114 MB int8 model, which has not been deleted. No old
models, datasets or files were removed. No scoring work was performed.

## Sources and permission register

| Resource | Verified facts | Limits / not verified |
| --- | --- | --- |
| [Shtooka fish source example](https://commons.wikimedia.org/wiki/File:En-uk-fish.ogg) | Association Shtooka, Judith Franck; source describes London speaker. [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) permits copying/adaptation and commercial reuse with credit, license link and indication of changes. Prepared seven files carry this license in their individual metadata. No service fee. | UK filename alone does not certify all speech. Per-file metadata retained; all seven still need listening. No guaranteed hosting availability or quota. CPU ffmpeg only; under 2 MiB per download. |
| [Commons reuse guidance](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia) | Licensing is per file. Attribution and any share-alike obligations must follow each file. | Do not assume one blanket license for all Commons audio. |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) / [voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) | Model v1.0, hexgrad, Apache-2.0 weights; British voices documented. Local deployment avoids paid API fees. | Used locally for words only, not scoring. Model Apache-2.0 and runtime MIT notices apply to software/weights; generated clips are explicitly labelled as local synthesis, not CC-licensed human recordings. No extra output restriction was identified on the model card. No cloud voice uploads or hosted quota. Naturalness and exact accent remain unapproved. |

## Reproduce Phase A safely

Run in the project root (Node 22, Python, curl.exe, ffmpeg/ffprobe on PATH):

```powershell
node --experimental-strip-types scripts/ipa/build-v2-manifest.mjs
python scripts/ipa/prepare_v2_audio.py --fetch
# Separate environment; never install into the old engine environment.
.artifacts/openpronounce-venv/Scripts/python.exe -m venv .artifacts/ipa-v2-venv
.artifacts/ipa-v2-venv/Scripts/python.exe -m pip install -r docs/ipa/v2/neural-requirements.txt
.artifacts/ipa-v2-venv/Scripts/python.exe scripts/ipa/prepare_v2_neural.py
Start-Process '.artifacts/ipa-v2-audio/review.html'
node --experimental-strip-types --test scripts/ipa/test-v2-manifest.mjs scripts/test-ipa.mjs
python -m unittest discover -s scripts/ipa -p test_v2_audio.py
```

Inventory generation writes only its generated JSON. Audio preparation writes
the ignored `.artifacts/ipa-v2-audio` directory; Neural preparation additionally
uses `.artifacts/ipa-v2-kokoro` and its separate environment. All reuse cached files.
A minimum 1 GiB free-space gate precedes downloads. Neither tool can approve
audio, activate scoring, call a paid service, or modify database state.

## Gate before proceeding

For each of 132 slots, a competent British English listener must verify exact
word/isolated sound, target phoneme, accent, naturalness, clipping and silence;
record reviewer/date against the normalized file SHA-256. Preserve the source,
license and modification notice when packaging assets and displaying attribution
under the app information icon. Recheck playback and cleanup on iPhone.

Phase A is incomplete; Phase B/C/D/E have not been passed. No new scoring model
is selected or validated, no official PASS/FAIL activated. Rule >=80 remains.
Future V2 scorer must be independent of OpenPronounce/Vienounce/GOP, and use
human-labelled, speaker-disjoint development/evaluation with predeclared criteria,
minimal pairs, silence/noise/corrupt tests and precision/recall/F1/error/latency
reports. Existing reference scores and synthetic speech do not prove acceptance.

Backend/JWT/PostgreSQL/iPhone V2 E2E: NOT TESTED. No migration or writes.
Old cache cleanup: not assessed or authorized; no deletion proposed before V2
acceptance and dependency review. No files removed, no commit or push.
