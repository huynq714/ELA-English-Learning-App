# Ship/sheep word-observation demo — 2026-12-04

## Product boundary

User explicitly selected **word recognition + conditional practice hints**, not
accepted phoneme-error diagnosis. This is a separate observation mode; the
failed acoustic-head release remains false. Neither its accuracy gates nor the
official >=80 grade rule are weakened. No 0–100, PASS/FAIL, completion, database
attempt or streak write is enabled. Other modules and Audio V2 are unchanged.

The cached E2E-GOP checkpoint's WavLM CTC branch decodes audio **without expected
word/canonical phone IDs**. Exact decoded SH-IH-P / SH-IY-P produce ship/sheep;
CTC word separators are ignored, unknown/extra/unrelated phones withhold the
observation. No model download or second model instance is needed. This limited
vocabulary recognizer can be wrong; its observation is not a pronunciation grade.
No raw regression values or classifier margins are exposed for ship/sheep.

## Actual screen flow

IPA /ɪ/ or /iː/ → ship or sheep → hear sample → record → replay → submit:

- “Máy nghe thành **ship** /ʃɪp/” or “Máy nghe thành **sheep** /ʃiːp/”.
- If the recognized word differs: **“Nếu máy nghe đúng…”**, one brief tongue/lip
  and duration adjustment. These are conditional educational tips, not an
  inferred tongue position or a verified diagnosis of the person's voice.
- If the words match: listen to the recording and reference; recognizing the
  word does not prove every phoneme is correct.
- Always: **“Dự đoán có thể nhầm; chưa đánh giá phát âm đúng/sai.”**
- Invalid/unclear/unrelated audio → UNASSESSABLE, no word/score assertion.

New `OBSERVATION` / `WORD_OBSERVATION` response type is separate from old raw
`REFERENCE`. Spring and Expo verify requested-word binding, the two allowed
heard words and consistent IPA, uncertain=true, and absent/null margin. Spring
strips injected grades/raw values. Existing JWT, dev-only profile + opt-in flags,
8MiB limit, decoder/VAD controls, single-worker lock, timeouts and retry remain.

## Observed checks

- Real offline engine HTTP: two existing human lexical clips, four target/spoken
  combinations, recognized ship/sheep regardless of target. Unrelated day,
  generated silence/noise and corrupt audio withheld. Initial 8/8 smoke passed;
  native recognition initially 3.7–6.2s/request. A subsequent run, including
  real ship audio transcoded to AAC/M4A, passed **9/9**, with recognition
  1.4–2.1s/request (AAC 1.6s). This verifies codec handling, not a real iPhone.
  Detailed evidence is under
  ignored `.artifacts/ipa-phoneme-head/word-observation-http.json`.
- This is **not independent accuracy validation**: reused lexical recordings,
  only two in-vocabulary examples, no new people or expert error ratings. The
  prior failed expert-label experiments still apply. No claim of reliable
  detection of subtle errors, accent correctness or 44-phone support.
- Python/Node tests use synthetic protocol data; Java tests use stub engines
  and test Jwt objects, not real user authentication/device evidence.
- PASS: six Python feedback/observation tests, 15 Node policy/learning/recording/
  upload tests, 20 focused Java IPA controller/transport tests, TypeScript and
  scoped lint. No full benchmark, new model training or DB integration run.
- Real iPhone/JWT → Spring → engine → display must be tested manually after
  restarting backend/Expo. Do not claim this new device flow accepted yet.

Reproduce the real engine smoke test (engine must already be UP):

```powershell
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/check_word_observation_http.py
```

## Start and test on iPhone

Use PowerShell at `D:\My Project\Project 6 - Mobile\English Learning App`.
Engine8091 is already running in the current session. Do not start a duplicate.
If it has stopped, run in its own terminal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ipa-demo.ps1' -Mode Engine
```

Backend terminal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ipa-demo.ps1' -Mode Backend
```

Existing local DB credentials are entered privately if absent. Real config is
`DB_USERNAME`, `DB_PASSWORD`, `AUTH_JWT_SECRET`; no guessed secrets. If no signing
key is configured, the existing launcher explains local key rotation and creates
a random key; sign in again normally. No new database/migration is created.

Expo terminal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ipa-demo.ps1' -Mode Expo -LanIp '192.168.1.22'
```

Current LAN IPv4 was checked as 192.168.1.22; replace only if Wi-Fi changes.
Phone/PC same Wi-Fi, Safari `http://192.168.1.22:8080/api/v1/health` UP, scan
Expo's QR and log in. Record **new** takes after reload:

1. Target ship: say ship, inspect “Máy nghe thành…”, replay and compare.
2. Target ship: deliberately say sheep, expect a prediction plus **conditional**
   /ɪ/ adjustment if the recognizer hears sheep. Never display FAIL or a score.
3. Reverse target/sheep and spoken/ship, expect conditional /iː/ guidance.
4. Silence/noise: withhold; Wi-Fi off: error then retry on restoration.
5. No pronunciation_attempts/progress/streak writes from this path. This is a
   source/control-flow guarantee, not a new live DB before/after audit.

## Sources and rights

- [Pinned E2E-GOP checkpoint](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762),
  MIT, revision `2062306816c2a14022a26bc63937999160bd42d8`, already cached.
  Only its acoustic CTC recognizer is used here, not its failed 0–2 grade.
- Existing human Commons fixture URLs/authors/licenses remain in the original
  IPA PoC manifests; this test reuses those local files, never TTS as evidence.
- [British Council Sounds Right](https://learnenglish.britishcouncil.org/apps/learnenglish-sounds-right)
  and [BBC ship/sheep reference](https://downloads.bbc.co.uk/learningenglish/features/the_pronunciation_lounge/pron_lounge_episode_3_transcript_.pdf)
  are pedagogical references. Tips are original Vietnamese teaching text;
  publisher audio/images are not copied or newly bundled.
- [Acoustic head experiment](ACOUSTIC_VOWEL_HEAD.md) retains L2-ARCTIC CC BY-NC
  sources and failed calibration results; that classifier is not deployed here.

No commit/push; no secrets, cache/models or learner audio added to Git.
