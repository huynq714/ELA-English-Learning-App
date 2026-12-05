# Chivox backend trial — 2026-12-05

Historical trial at threshold80. The later user-requested development demo uses
[threshold90 with an Expo result screen](CHIVOX_DEMO_90.md). The original
measurements and accuracy limitations below remain unchanged.

## Result and product boundary

Backend adapter implemented; real provider transport works. **Ship/sheep
pronunciation acceptance is NO-GO at the unchanged >=80 threshold.**

| Actual human lexical audio | Reference word | Provider correction score | Vowel flagged |
|---|---|---:|---|
| ship | ship | 98 | No |
| sheep | sheep | 94 | No |
| ship | sheep | 87 | No |
| sheep | ship | 89 | No |

Both cross-readings falsely meet 80; neither has a provider phoneme-error flag.
The alternate `en_word_eval` on ship-as-sheep also returned overall92 and target
/iː/ score84. Changing aggregation/threshold is not a defensible fix. Two reused
human lexical clips are a smoke test, not an independent expert-labelled
validation set, but their failure is sufficient not to enable official scoring.

The endpoint exposes **unvalidated provider estimates for development inspection**,
not learner correctness. It is default OFF, dev-only, requires the existing JWT,
and always returns officialPassEnabled=false. No production profile, Expo score
integration, database write, completion or streak change. The previous word-
observation demo remains intact. Do not present this trial as completed IPA.

## API and normalization

`POST /api/v1/ipa/reference?mode=chivox`

Reuse the existing authenticated IPA path, since the current security allowlist
does not admit a new /assessment route. No Auth/security matcher is changed.
The legacy handler requires !mode and the old contrast handler requires
mode=contrast, so a disabled Chivox flag cannot fall back to another engine.

Existing JWT Bearer token; multipart `audio`, `targetText` and `soundId`.
Only ship/kit and sheep/fleece are allowed. Audio <=8MiB, .35–8s. A single request
at a time avoids parallel chargeable calls; there are no automatic charged
retries. Multipart request limits still apply before the IPA handler.

`REFERENCE` returns provider `score` unchanged on 0–100, expected/observed IPA
where the provider actually supplies it, provider flags and original Vietnamese
articulation suggestions for flagged vowels. This correction tool does not
return numeric per-phone grades; missing grades are **omitted**, never generated.
No claim that a returned canonical phone proves the user said it correctly.
`scoreKind` is PROVIDER_ESTIMATE_UNVALIDATED. There is no official PASS/FAIL.

Silence/noise/corrupt/invalid-length/heavily clipped audio is rejected locally
without consuming a provider call. The voice check is conservative waveform
periodicity, not a universally validated speech/music discriminator. FFmpeg is
required on PATH. It normalizes audio to mono16kHz MP3 using existing libmp3lame;
temporary source/PCM/MP3 files are deleted after processing, including failures.
No model or large dataset is installed/downloaded.

Initial raw WAV upload returned HTTP200 but provider `wavetime=0`, `forceout=4`,
`tipId=10000` / `rec failed` and all-zero grades. These are UNASSESSABLE, **not**
a real score of zero. The current hosted MCP labels inline audio as MP3; explicit
MP3 normalization fixed this failure. This is a transport fix, not a change to
the speaker's pronunciation or to the scoring threshold.

The valid sheep recording has `forceout=0`, `tipId=0` and positive speech duration
but `trunc=1`. An initial client wrongly treated every nonzero diagnostic flag
as a rejection. It now preserves clip/trunc warnings rather than inventing
undocumented rejection codes; hard local signal checks and provider failure
codes still reject invalid audio. Both initial and fixed reports are retained.

Upstream errors/timeouts/bad schemas return safe CHIVOX_* codes with no secret
or raw provider signatures. Provider401/403 is a provider-auth503, not a user
JWT401. No redirects; runtime URL is fixed HTTPS on the official MCP host.
Responses are bound to requested word, British accent1, rank100 and expected
canonical phone sequence. init/session header is preserved on tools/call.

## Configuration / private key

Only Backend reads `CHIVOX_API_KEY`. No EXPO_PUBLIC key, plaintext .env, command-
line secret, source secret or Git addition. The user supplied the key privately
in PowerShell and confirmed 600 trial points; authenticated tool discovery was
HTTP200. Discovered live schema confirms accent1=British and rank100.

PowerShell environments are process-local. The opt-in helper stores a Windows
user-bound DPAPI encrypted copy in ignored `.artifacts/chivox-local/api-key.dpapi`.
Only the same Windows user can decrypt it. The helper checks git-ignore, keeps
existing equal keys unchanged and refuses a different existing key. Closing the
terminal clears process variables; the encrypted copy remains until removed by
the user. Do not publish artifacts or screenshots of provider credentials.

In the user's terminal containing DB credentials and the key:

```powershell
Set-Location 'D:\My Project\Project 6 - Mobile\English Learning App'
& '.\scripts\start-ipa-demo.ps1' -Mode Backend -Chivox
```

This explicitly sets `ELA_IPA_CHIVOX_ENABLED=true`, uses the existing dev profile
and auth configuration, and prompts privately for missing credentials. No schema
migration. Existing JWT-signing-key behavior is unchanged; signing-key rotation
requires ordinary sign-in again. Python scoring engine is not needed for this
new cloud endpoint. Old contrast endpoint keeps its own setup.

Run provider/adapter tests (up to four chargeable requests, not 600):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File 'D:\My Project\Project 6 - Mobile\English Learning App\scripts\ipa\test-chivox.ps1'
```

It inherits the key, or decrypts the ignored DPAPI copy, runs focused Maven
tests with a 384MiB heap and restores its environment. Unit tests with synthetic
scores do not prove accuracy. Real calls use the two existing human Commons
fixtures, with source paths/SHA-256 recorded; generated silence/noise/corrupt
controls are not human pronunciation evidence.

## Real HTTP/JWT check

After Backend8080 is UP, run in a second terminal:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File 'D:\My Project\Project 6 - Mobile\English Learning App\scripts\ipa\test-chivox-api.ps1'
```

The script first requires401 for missing/wrong JWT. Enter an **existing ELA**
email and hidden password locally; it obtains a real JWT from the existing
login route without printing/saving it. It submits the four human cases and
saves only normalized API results/statuses, never the token/password/key.
This is four further chargeable calls. It does not register accounts or change
auth rules. No iPhone operation is implied by a CLI test.

## Evidence / tests

Ignored `.artifacts/chivox-local/` contains discovery, redacted raw probes,
`live-report-initial.json`, `live-report.json`, provider timings/hashes, and logs.
Initial transport failure: overly strict trunc diagnostic rejection. Fixed run:
zero transport failures, false PASS2/2 cross-readings, false reject0/2 correct
readings at80, no cross-reading phoneme flags. Silence/noise/corrupt returned
UNASSESSABLE without score. Focused unit/routing tests PASS18/18, existing IPA
controller regression PASS20/20: **38/38**. The one opt-in real-provider transport
test also completed; quality smoke remains **FAIL**. Four PowerShell scripts
parse without errors. Reusing the same encrypted key was verified to preserve
the existing file unchanged; no plaintext key found in adapter/helper sources.

**Actual-user JWT/HTTP transport PASS:** the user ran the CLI against the real
Backend. The saved report was inspected: missing JWT401, malformed JWT401,
then four authenticated HTTP200 responses with 98/94/87/89 respectively and
officialPassEnabled=false. Login used the existing ELA account, no fake JWT or
new account; the report contains no login password/token/key. This proves
Backend → Chivox HTTP transport/authentication, not pronunciation validity.

PostgreSQL before/after audit and iPhone acceptance NOT TESTED. No FE files
changed in this task. No Auth/FSRS/Quiz/Vocabulary or schema changes, no new
pronunciation_attempts/progress/streak persistence, commit or push.

## Sources and rights

- [Official Chivox API reference](https://github.com/chivox-developer/chivox-speech-eval-mcp/blob/main/docs/api-reference.md):
  MCP session, en_word_eval/en_word_correction, accent1 British, rank100.
- [Official hosted docs](https://api-portal.cloud.chivox.com/docs) and
  [free quota](https://api-portal.cloud.chivox.com/global): free credits are a
  limited trial, not perpetually free service. No card/top-up requested here.
- Existing human source attribution/licenses remain in the original IPA PoC
  fixture manifests. Transcoding is recorded; no TTS proves assessment quality.
- [Original learning sources](LEARNING_AND_SHIP_SHEEP.md) support educational
  tips; no publisher audio is newly copied or bundled. No LLM is used to invent
  phoneme errors or scores.
