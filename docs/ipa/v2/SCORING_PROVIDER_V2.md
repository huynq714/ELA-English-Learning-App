# Independent CTC provider PoC — NOT VALIDATED

New files: `scripts/ipa/scoring_provider_v2.py`, `poc_scoring_v2.py`,
`fetch_v2_scoring_fixtures.py`, `test_scoring_provider_v2.py`.
No Audio V2, review tool, Expo screen, backend or database changes in this task.

The provider has independent inference/validation code: no OpenPronounce import,
score, calibration, DTW or GOP. **It shares Meta acoustic checkpoints with the old
stack; it is not a new independently trained acoustic model.** Cached weights
are loaded with local_files_only and offline flags; no models were downloaded.

## Source and limits

- Phone recognizer: [Meta wav2vec2-lv-60-espeak-cv-ft](https://huggingface.co/facebook/wav2vec2-lv-60-espeak-cv-ft),
  Apache-2.0. Multilingual phonetic-label recognizer, not a calibrated assessment
  model. Input 16kHz. No API fee/quota or voice upload. CPU inference, two threads.
- Word recognizer: [Meta wav2vec2-large-960h](https://huggingface.co/facebook/wav2vec2-large-960h),
  Apache-2.0. English ASR, not an English-accent correctness oracle. Same offline
  operation; existing two large cached checkpoints are reused, not duplicated.
- Transformers/PyTorch run in the existing local Python environment; preserve
  their and the model's license/NOTICE files if redistributed.
- Human clips: Commons day/they by Aren Elliott (CC BY-SA 4.0), ship/sheep by
  Dvortygirl (CC BY-SA 3.0), retained from the previous diagnostic. Additional
  rice clip has per-file source/author/license/checksum in
  `.artifacts/ipa-v2-scoring-fixtures/manifest.json`. Thin, tin and lice were not
  obtained with sufficient source/media evidence. No TTS was used as speech
  validation data. Digital silence/noise are synthetic negative controls only.
- Phonoryx was researched as a different model family: [model terms](https://github.com/zhihz/Phonoryx/blob/main/MODEL_LICENSE.md)
  distinguish MIT code from FunASR-licensed weights. Its documented sentence
  benchmark admits false-high word scores and does not validate isolated words.
  No large SenseVoice download was justified for this diagnostic.
- Pronunciada 1.1.0 was not rerun; its existing failed gate remains applicable.

## What is measured

Inputs: target_word, target_IPA, target_phoneme. The target must occur in the IPA.
Output: actual greedy CTC word transcript and phone tokens; exact recognized-word
match and target-token presence. Target phones tried: /eɪ ð ɪ iː ɹ l/; /ɹ/ is the
phonetic approximant corresponding to pedagogical English /r/, not a trill.

This does not align the target's position, verify allophones, estimate accepted
pronunciation probability or calibrate a 0–100 score. Presence of a token is not
proof of correct realization. `score` is always null; official PASS is disabled.
REFERENCE means diagnostic observations only; mismatch, invalid or uncertain
audio is UNASSESSABLE. No waveform/timbre comparison to example voices occurs.

Technical gates: 8MiB, local ffmpeg decode, 0.35–15s, finite waveform, RMS quiet
gate; temporary decoded files are removed. RMS is not a robust speech/noise VAD.
One passing noise control does not prove general noise rejection.

## Actual results (2026-11-26)

13 cases: 10 human-audio/target combinations plus silence/noise/corrupt.
Three of five correct-word combinations produce REFERENCE; correct day and
they remain UNASSESSABLE. Five of five wrong-word combinations are withheld.
All three negative controls are withheld. Diagnostic false acceptance: 0/5;
diagnostic false rejection: 2/5. These are tiny development-set observations,
**not** false PASS/reject at 80, and not independently measured accuracy.

Observed CTC phones explain two withholds: day decoded as /d eː/ against /deɪ/;
they as /z eɪ/ against /ðeɪ/. Without expert phonetic annotation and accent
controls, do not declare these learner errors or tune rules to accept them.
Word speech inference: 4.625–13.610s; first model startup 16.579s. Extra rice
cases took 7.719/7.844s. Word labels are dictionary filenames, not expert phone
ratings. Speakers/accent coverage is insufficient; no speaker-disjoint holdout.

JSON evidence: `.artifacts/ipa-v2-audio/scoring-v2-poc.json` and
`scoring-v2-extra.json`; logs retained. Run only new/unexecuted groups, not old
benchmarks:

```powershell
.artifacts/openpronounce-venv/Scripts/python.exe scripts/ipa/poc_scoring_v2.py
# Separate extra-only group; does not repeat the first eleven cases:
.artifacts/openpronounce-venv/Scripts/python.exe scripts/ipa/poc_scoring_v2.py --extra-only
python -m unittest discover -s scripts/ipa -p test_scoring_provider_v2.py
```

Result: V2 scoring UNAVAILABLE for app integration. No Python HTTP service,
Spring endpoint switch, numeric score, progress, streak or DB persistence was
enabled. Old >=80 business rule is unchanged. Existing old code remains; the
old adapter process started by the agent was stopped to free RAM for this PoC.

## What is needed next

Collect consented human recordings from multiple speakers: all eight words
ship/sheep/day/they/thin/tin/rice/lice, both correct productions and expert-labelled
phone substitutions, with speaker IDs, accent, expected IPA/target phone and
consent/license. Separate development and untouched evaluation speakers.
Record natural background-noise failures too. No synthetic speech can substitute
for this validation. A calibrated model/method with held-out evidence is still
needed; the current recognition baseline cannot legitimately supply grades.

## Local backend / iPhone preparation

Use existing pgAdmin server Properties → Connection to confirm your host/port,
database and username; enter the password you already use locally. Do not change
or recreate the database. Recover AUTH_JWT_SECRET from your own existing terminal or
local configuration without posting it. A lost secret cannot be recovered from
a JWT; rotating it requires a deliberate new local secret and logging in again.

Use existing launchers in separate terminals:

```powershell
powershell -File scripts/start-backend-week5.ps1
powershell -File scripts/start-expo-week5.ps1
```

The launcher may generate a local JWT secret if absent; that starts a new session
key, it does not restore the old key. iPhone and PC need the same Wi-Fi and the
actual backend LAN IP, not localhost. New provider integration stays disabled;
launching BE/Expo does not enable V2 scoring. JWT/PostgreSQL/iPhone V2 E2E:
NOT TESTED. No credentials were guessed and no database was touched.
