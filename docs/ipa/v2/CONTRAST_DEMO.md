# DEMO_EXPERIMENTAL — implemented, default OFF, JWT/iPhone E2E not accepted

Latest learning follow-up (2026-12-04): see
[44-sound learning and ship/sheep validation](./LEARNING_AND_SHIP_SHEEP.md).
Ship/sheep now withholds numeric model output and automatic error conclusions
after the labelled contrast screen failed; it offers sample comparison and
explicit self-practice guidance instead. Earlier raw-output demo instructions
below describe the preceding implementation. Five incorrect example targets
were corrected; current audio coverage is 20 Human + 68 Neural TTS, pending
listening approval. Official scoring remains disabled.

This is experimental two-hypothesis feedback, not official pronunciation scoring.
No 0–100 grade, PASS/FAIL, pronunciation_attempts writes, progress or streak update.
Existing audio, catalogue, review tool and legacy feedback route are retained.

## Demo update — 2026-12-04

The experimental result screen now shows the **two original model regression
outputs on their native 0–2 scale**, plus their difference. These are not
percentages, calibrated confidence, or accepted pronunciation grades. A value
near 2 can still accompany a wrongly produced phone, as previous PoCs show.
No multiplication by 50, grade completion, or score persistence is enabled.
The API binds raw values to the requested word, validates finite 0–2 values and
their difference, and strips raw values from UNASSESSABLE responses. Expo also
checks the binding and numeric contract before displaying them. Restart the
engine/backend and reload Expo together after this contract update.

The result's information icon links to the original model (MIT) and
[SpeechOcean762](https://www.openslr.org/101/) (CC BY 4.0). Retain the model MIT
notice and each audio asset's separate attribution. Audio metadata and pending
human listening approval are unchanged. All analysis runs locally at no service
cost; the Expo bundle contains exported audio, not the model/runtime.

### One complete presentation flow

Use three terminals at the repository root:

```powershell
powershell -File scripts/start-ipa-demo.ps1 -Mode Engine
```

```powershell
powershell -File scripts/start-ipa-demo.ps1 -Mode Backend
```

```powershell
powershell -File scripts/start-ipa-demo.ps1 -Mode Expo
```

Backend prompts for the existing database username/password, with the password
hidden. It reuses AUTH_JWT_SECRET if present; otherwise it creates a local
process-only random signing key and requires a fresh sign-in. It does not print
the secret, write .env, create a database, or migrate schema. Confirm the correct
existing database with `-Database YOUR_EXISTING_DATABASE` when it differs from
the helper default. Expo uses LAN IPv4; supply `-LanIp YOUR_WIFI_IPV4` if multiple
network adapters are active. Keep iPhone and PC on the same Wi-Fi.

1. Scan Expo Go QR, log in using the existing account.
2. IPA → /ɪ/ → ship → listen → record roughly 1–3 seconds → stop → replay.
3. Tap “Gửi phân tích”. Show loading, the preferred hypothesis, both native
   regression values and their difference; open ⓘ to show sources/limitations.
4. Repeat /iː/ → sheep. Deliberately speaking the other word demonstrates an
   experimental model response, **not a guaranteed wrong-pronunciation test**.
5. Try silence: expect an input warning or UNASSESSABLE, with no numeric result.
   Noise gating is heuristic and not guaranteed for all real-world noise.
6. Disable Wi-Fi after recording: expect a connection error; restore Wi-Fi,
   “Thử gửi lại”. Stop the engine separately to demonstrate unavailable/retry.
7. Confirm no official PASS/FAIL, completion, streak or database score write.

All 44 lessons retain sample listening and record/replay. Only validated
word/target combinations in the allowlist can invoke the experimental endpoint;
the current UI examples expose ship/sheep. Other lessons explain this limit
before submission instead of sending an unsupported request.

This is a **complete experimental feedback demonstration**, not accepted 0–100
pronunciation scoring. Real iPhone acceptance still requires the steps above.
No cloud credentials, paid service, model download or benchmark rerun is needed.

### Checks executed for this update

2026-12-04: cached CPU engine health UP. Actual Python HTTP uploads of the
previously sourced human ship/sheep/day/they clips returned REFERENCE with raw
scores; silence, generated noise and corrupt controls returned UNASSESSABLE.
Unsupported target returned 422, oversize header 413, concurrent uploads 200/503.
Evidence: `.artifacts/e2e-gop-review/demo-http-results-dec04.json` (previous
evidence retained). Ship values: 1.987711 vs 1.843138, margin +0.144572;
sheep: 1.988336 vs 1.956677, margin +0.031659. These verify computation and
transport only, **not pronunciation accuracy or independent model validation**.

JavaScript policy/audio checks 6/6, Python feedback checks 4/4 and Spring
controller tests 11/11 passed; TypeScript, Expo lint and iOS export passed.
Controller tests use a stub upstream/JWT fixture; they are not signed-token
integration evidence. No model/benchmark was downloaded or rerun. The original
44 lessons/88 example slots and audio approval status remain unchanged.

The current agent process lacks DB_USERNAME, DB_PASSWORD and AUTH_JWT_SECRET.
Real signed-JWT Spring upload, PostgreSQL E2E and iPhone UI/recording are NOT
TESTED for this update. No migration, pronunciation_attempts write, completion
or streak operation was introduced. Git changes remain uncommitted/unpushed.

## Supported scope and meaning

Canonical server pairs: ship/sheep (IH/IY), day/they (D/DH), rice/lice (R/L).
These are the three contrasts examined in the preceding PoC; lice has not yet
had its own labelled production evaluated. Thin/tin and the remaining IPA
inventory are not enabled by this feature. Word/sound combinations are scoped:
ship/kit, sheep/fleece, day/d, they/dh, rice/r, lice/l. For example, ship in a
/ʃ/ lesson cannot be scored as though /ɪ/ were the selected phoneme.

Current V2 examples allow directly testing ship in /ɪ/ and sheep in /iː/ from
the UI. Other API pairs do not imply that new example audio/routes were added.
Unsupported lessons show an explicit message, not a legacy-scoring fallback.

One waveform is decoded and analyzed sequentially under both canonical phone
sequences. The changed canonical phone index is derived by the contrast helper.
Margin = expected-phone regression value − competing-phone value. Positive or
negative margin names the preferred phone; exact zero names neither. There is
**no arbitrary small-margin threshold**. All results have uncertain=true and
the same warning that no validated confidence threshold exists. Thus even a
preference is not presented as certain or a declaration that the user is correct.
Example real HTTP result: sheep → /iː/ preferred over /ɪ/, margin +0.0316586494.

Both hypotheses assume the given word context. The service does not independently
verify that an arbitrary spoken word is one of the pair; its preference must not
be used as a correct-word or pronunciation acceptance decision. It never compares
learner waveform/timbre against the sample voice.

## Flags and authentication

Python: ELA_IPA_CONTRAST_DEMO=1; loopback port 8091 only; startup refuses missing
flag. One cached CPU model, one inference at a time, shared process lock with
PoC runners. No downloads at startup; source/config and weight checksums verified.

Spring: active profile dev with neither prod nor production, AND
ELA_IPA_CONTRAST_ENABLED=true. Otherwise the experimental controller is absent.
Route: POST /api/v1/ipa/reference?mode=contrast, multipart audio/targetText/soundId.
The existing authenticated IPA path is reused; SecurityConfig is unchanged.
The normal reference method explicitly excludes mode queries, so disabled demo
requests cannot silently fall back to the old engine. No auth bypass or new
token/identity system. Controller also rejects missing Jwt. The existing
transport supplies a 110-second upstream deadline; new output filtering excludes
grade/PASS fields and validates finite margin and uncertainty.

Expo: __DEV__ AND EXPO_PUBLIC_IPA_CONTRAST_DEMO=1. Production exports cannot enable
the UI even if the environment flag is present. Existing session.authenticated
and multipart API client attach the current user JWT. Normal mode is unchanged.

## Run locally (separate terminals)

Check http://127.0.0.1:8091/health first; the agent has started the service in
this session. Start another instance only if it is no longer running:

```powershell
$env:ELA_IPA_CONTRAST_DEMO='1'
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/contrast_demo_service.py
```

Backend terminal, with your existing DB/JWT configuration already set locally:

```powershell
$env:SPRING_PROFILES_ACTIVE='dev'
$env:ELA_IPA_CONTRAST_ENABLED='true'
Set-Location backend
mvn spring-boot:run
```

Expo terminal in project root:

```powershell
$env:EXPO_PUBLIC_IPA_CONTRAST_DEMO='1'
powershell -File scripts/start-expo-week5.ps1
```

Use the actual LAN IP, same Wi-Fi and your existing account. Do not put secrets
in these docs or post tokens/passwords. This agent session lacks DB_PASSWORD and
AUTH_JWT_SECRET; it did not guess them or start a fake backend. Real Spring signed-JWT
upload and iPhone playback/recording E2E remain NOT TESTED.

Phone checklist: /ɪ/ → ship → hear sample → record → replay → submit → confirm
DEMO_EXPERIMENTAL and uncertainty warning; repeat /iː/ → sheep. Try silence,
noisy room and retry after network failure. Check no grade/completion/streak.
Unsupported word/phoneme must not call the experimental endpoint. Missing/wrong
JWT must be rejected by the running real backend; verify this manually once
credentials are restored. Existing controller unit JWT fixtures are not real
signed-token E2E evidence.

## Input, privacy and resource behavior

Max upload 8MiB; decode with ffmpeg deadline 20s, mono16kHz, duration 0.35–8s,
finite signal, quiet-audio gate. WebRTC VAD mode3 requires a short consecutive
speech run; a conservative spectral/noise check also withholds obvious noise.
These are experimental audio-validity heuristics, not a claim of reliable VAD
for all accents, fricatives or background conditions. False rejection is possible.

Malformed, silent/no-speech/invalid audio returns UNASSESSABLE without margin.
Unsupported target: 422; oversized request: 413; busy/memory/engine failure: 503;
decode/soft inference deadline: 504 internally, mapped by upstream transport to
an unavailable error. Torch calls cannot be forcibly interrupted mid-forward:
75s deadline is checked between/after hypotheses, while Spring has its own hard
request timeout. The single-inference lock remains held until the computation
ends, so timed-out clients cannot start simultaneous model calls. No extra workers
or models are created. Raw audio is in temporary directories removed on exit;
request/audio/JWT logging is disabled. Results are returned only, not persisted.

## Sources and license

- E2E-GOP: [official model](https://huggingface.co/anonym-coling2027/E2E-GOP-SpeechOcean762),
  MIT, Anonymous authors (2026), pinned revision
  2062306816c2a14022a26bc63937999160bd42d8. Existing weights and reviewed custom
  code reused; no API fee or new model/dataset. Retain MIT notices if distributed.
- [webrtcvad-wheels](https://pypi.org/project/webrtcvad-wheels/) 2.0.14.post1,
  MIT Python wrapper (John Wiseman / maintained by daanzu); native WebRTC code
  has the accompanying BSD notices. Preserve the complete distributed LICENSE.
  It is a small local library, not a downloaded speech model or cloud service.
- Existing model runtime/Audio V2 attribution remain in prior V2 source manifests.

## Actual checks

Actual Python HTTP: ship/sheep/day/they → REFERENCE with real margins;
silence/noise/corrupt → UNASSESSABLE; unsupported target →422; oversized length
→413; simultaneous requests →200 and503. Evidence:
`.artifacts/e2e-gop-review/demo-http-results.json`, `demo-http.log`.

Focused tests cover feature/profile guards, required JWT presence, loopback URI,
response filtering, disabled-mode routing, transport failures, margin policy and
word/phoneme allowlist. They include stub-engine and pure-policy unit tests,
not evidence of engine accuracy or production authentication acceptance.
TypeScript/lint/iOS export were executed. Real Spring+JWT+DB+iPhone E2E is blocked
by missing local credentials/device access; no E2E PASS claimed. No official
scoring is enabled and no files were committed/pushed.
