# Chivox demo: threshold 90

Historical policy. The current user-requested rule and UI are documented in
[Chivox demo85](CHIVOX_DEMO_85.md); the measurements below remain historical.

Updated 2026-12-05 at the user's request. This replaces the demo's previous
decision threshold; it does not validate the provider's pronunciation accuracy.

- Valid provider score >=90: PASS; below90: FAIL. Compare the original number,
  without rounding or rescaling.
- Invalid audio / UNASSESSABLE: no score or PASS/FAIL.
- Development only, existing JWT required. Supported exercises: ship (/ɪ/, kit)
  and sheep (/iː/, fleece) were the initial scope. The catalogue extension now
  accepts all88 existing word exercises across44 lessons (see below).
- No official completion, streak, or pronunciation_attempts writes.
- Feedback only identifies phoneme errors when supplied by the provider.

## Start

From the project directory in separate PowerShell terminals (reuse existing
DB/JWT environment; never put credentials in Git):

```powershell
& '.\scripts\start-ipa-demo.ps1' -Mode Backend -Chivox
& '.\scripts\start-ipa-demo.ps1' -Mode Expo -Chivox -LanIp '192.168.1.22'
```

Replace LAN IP with the computer's current address. Restart both processes to
load the new response contract and Expo flag. The launcher can reuse the
Windows-user DPAPI encrypted Chivox key in Git-ignored artifacts. No Python
engine is required for this provider.

## Evidence and remaining acceptance

Focused backend tests: 42 passed. Frontend policy/regression tests: 24 passed.
TypeScript and lint passed. These tests validate application behavior, not model
accuracy. PowerShell scripts parse without errors.
Expo iOS export passed to ignored .artifacts/chivox-local/expo-ios-catalogue;
this is a bundle check, not a native build or physical-device acceptance.

Reclassifying the previously saved real JWT/API results, without new provider
requests: ship→ship98 PASS, sheep→sheep94 PASS, ship→sheep87 FAIL,
sheep→ship89 FAIL. Only two reused human recordings; no independent speaker
validation. Historical provider failures and sources remain in
[the trial report](CHIVOX_BACKEND_TRIAL.md).

New iPhone UI and restarted live JWT/API flow: NOT TESTED in this change.
Run scripts/ipa/test-chivox-api.ps1 after restarting Backend; it asks for the
existing ELA login privately and consumes four provider assessments. On iPhone,
open Expo Go on the same Wi-Fi, log in, practice ship/sheep, record/listen/send,
then verify score/verdict, silence without score, and retry after network loss.
Do not claim all44 sounds or learner correctness have been accepted on-device.

## Catalogue extension

All44 lessons (12 monophthongs, 8 diphthongs, 24 consonants), with two existing
audio examples each, now share the same Chivox workflow. Audio illustrates a
phoneme in a word; it is not advertised as an isolated phoneme recording.
The generated frontend/backend allowlists include word, British IPA, target
phoneme and concise Vietnamese guidance. Run
`node scripts/ipa/sync-chivox-targets.mjs --check` to check for drift.

The provider's overall **word score** drives the demo90 verdict; it is not a
separate numeric grade of the target phoneme. Responses bind the actual exercise
to soundId/targetPhoneme/targetIpa. Phoneme counts vary by word; unknown provider
labels remain explicitly provider notation, never fabricated IPA. Source
recordings and licensing are unchanged in assets/ipa-v2/ATTRIBUTION.json and ⓘ.
Audio is bundled offline; recording upload requires Internet to reach Chivox.

Source inspection counts88 example slots as20 Human +68 Neural UK, using69
unique WAV files (some words recur across lessons), 2,097,206 bytes total.
All slots have bundled files with matching SHA256/attribution and target IPA;
all69 WAVs pass duration/RMS/PCM readability checks. These technical checks do
not replace listening approval or prove accent/pronunciation quality.

Real provider catalogue smoke: 7 existing human clips, 7 valid responses, scores
92–98, latency1.23–2.38s (no TTS used). This is a transport/schema smoke with
lexical reference clips, not expert-labelled learner-error validation, and
does not establish precision/recall for44 sounds. Results are in ignored
.artifacts/chivox-local/catalogue-human-results.json. The test uses a unit JWT
in direct controller invocation, not a live authenticated iPhone HTTP request.
Rerun explicitly with scripts/ipa/test-chivox-catalogue.ps1; consumes7 provider
calls without automatic retry/top-up. The free allocation is finite.

Device acceptance: restart Backend and Expo with -Chivox; on the same Wi-Fi,
log in on iPhone, open each vowel/consonant lesson, play both words, record a
fresh word, replay and submit. Check original score (>=90 PASS, <90 FAIL),
feedback and retry. Try silence, microphone denied, and network loss: no score
or fabricated verdict. Audio remains NEEDS_LISTENING until actually reviewed;
no progress/streak/history write or database migration was added.
