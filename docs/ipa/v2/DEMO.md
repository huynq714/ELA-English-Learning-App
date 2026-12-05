# V2 word-based pronunciation demo — not accepted scoring

All 44 existing IPA lessons now use the prepared V2 word examples. There are
88 slots: 25 Human and 63 Kokoro Neural UK, 65 distinct packaged WAV files,
1,977,118 WAV bytes. They are explicitly pending listening approval. The sound
is demonstrated through a word, not labelled PURE_PHONEME. General phonetic
reference recordings are not bundled or substituted for British isolated sounds.

Only WAV assets and attribution are under `assets/ipa-v2`. No Kokoro runtime,
model, virtual environment or dataset is included in Expo. The generated
`src/features/ipa/demo-audio.ts` has static Metro asset requires and provenance;
`scripts/ipa/bundle_v2_demo.py` checks source hashes/rights before packaging.
The old catalogue and audio source files remain for rollback. Demo overrides
are applied only in the IPA lesson screen. Speaker buttons play locally with
existing loading/error/cleanup behavior; there is no device TTS fallback on
these screens. Attribution, transformations and pending status are under ⓘ.

## Assessment boundary

The existing loopback adapter uses OpenPronounce 1.1.0 Full, AGPL-3.0-or-later:
https://github.com/OpenPronounce/OpenPronounce . It analyzes speech and a target
word using its acoustic/phoneme models; there is no waveform/timbre comparison
against the example voice. No new model or paid service is used.

Existing results do **not** validate isolated-word grades: sheep→ship scored
80.4 while marked reliable; correct day was unreliable. The sentence benchmark
(MAE 8.94, Pearson .762) is not a word-score calibration. The V2 demo therefore
never displays engine numeric scores, even when the engine says reliable=true.
Only experimental REFERENCE feedback when recognized text matches the target,
and tentative phoneme differences are shown; otherwise UNASSESSABLE/error.
No missing recognition is replaced with the expected word. No PASS/FAIL,
progress/streak or pronunciation_attempts persistence is activated. The official
>=80 rule remains reserved for validated future assessment.

Target IPA and articulation guidance remain educational context. Engine phone
differences are not a verified diagnosis of the selected target phoneme.
Human-labelled thin/tin and rice/lice fixtures and speaker-disjoint validation
are missing; no TTS recordings are used as scoring evidence.

## Run and check

From the project root, reuse the cached engine:

```powershell
.artifacts/openpronounce-venv/Scripts/python.exe scripts/ipa/openpronounce_service.py
```

In separate terminals use the existing backend/Expo launchers, providing your
existing DB credentials/JWT settings locally (do not commit secrets):

```powershell
powershell -File scripts/start-backend-week5.ps1
powershell -File scripts/start-expo-week5.ps1
```

Adapter URL is loopback http://127.0.0.1:8090/assess. Expo must point to the
backend's actual LAN IP for iPhone, never localhost. The backend is not running
in this agent session; DB_PASSWORD and AUTH_JWT_SECRET were absent, so no secret was
guessed, account created or database touched. Real JWT/iPhone upload E2E is
NOT TESTED. Health UP is not proof of successful model inference or E2E.

On iPhone: select any IPA sound → listen to both examples → record in quiet
surroundings → replay → submit → verify REFERENCE/UNASSESSABLE or network error,
no numeric grade and no completion/streak changes → retry. Check rapid speaker
taps, navigating away, silent mode, denied microphone, network loss/recovery.
Listen-review all examples for word, British realization, IPA and naturalness;
the preview bundle is not automatically approved for production.

Tests distinguish packaged-file checks, mocked adapter/controller tests and
actual HTTP checks. `scripts/ipa/check_demo_live.py` reads four cached human
clips and synthetic silence/noise/corrupt controls; it does not download audio,
prove population accuracy, authenticate through Spring or write DB. Results
are stored in `.artifacts/ipa-v2-audio/live-demo-checks.json`. Consult the actual
run output; do not assume success merely because this script exists.

Actual run on 2026-11-26: adapter health UP; 11 HTTP cases executed using cached
human day/they/ship/sheep plus negative controls. Silence, noise and corrupt all
returned UNASSESSABLE. Raw engine incorrectly returned REFERENCE for several
wrong-target recordings; the display gate blocks them using the actual recognized
word (THEY vs day, SHIP vs sheep, SHEEP vs ship). Correct day remains unreliable.
First cold request took 65.33 seconds, subsequent speech requests 4.89–10.78
seconds. This is not a speaker-disjoint accuracy benchmark. thin/tin and rice/lice
are NOT TESTED. No new dataset or model was downloaded. Local display checks
against these real HTTP responses do not constitute full JWT/iPhone E2E.

Focused results: TypeScript, lint, iOS export; packaged WAV/hash/catalogue tests;
six adapter tests (mocks/validation), four Spring controller tests (local stub
engine). Controller tests needed unsandboxed loopback after socket-permission
errors in the first run. No assertion failure was hidden by that rerun.

If distributing the engine/adapter or offering the service to other users,
retain AGPL notices and provide corresponding modified source as required.
Audio CC BY attribution and model/runtime licenses are distinct; see bundled
ATTRIBUTION.json and the per-word information links.
