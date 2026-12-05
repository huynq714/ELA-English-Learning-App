# TonePerfect LIVE-key PoC — 2026-12-05

## Checkpoint and scope

Pre-experiment checkpoint: **618af1d**, master, local only. This preserved IPA V2
and Chivox work without secrets, .artifacts, model/cache or dataset files. The
checkpoint's TypeScript and lint passed. No further commit/push is authorized
for this experiment. Current application/Backend/DB behavior is unchanged.

The user created a real account, confirmed50 free credits without a card, and
entered a **tp_live_** key privately. The ignored DPAPI copy is bound to the same
Windows user. Credentials go to curl through stdin, not command-line arguments,
source, logs, client code or plaintext config files. No paid plan/top-up occurs.

## Actual provider calls

Four requests reused the same two human lexical WAV recordings as Chivox, with
source paths/SHA-256 in the frozen request plan. Three additional requests used
generated silence/noise and corrupt bytes; these are controls, not human speech
or accuracy evidence. No TTS/model/dataset download. Locale=en-US: TonePerfect
explicitly does not offer a separate en-GB pack.

All scored replies used primary engine, fallback=false, model_version
`multilingual-native-v1-en-6605a72ce19a+scoremap-5`. Test/example keys/results and
fallback/unverified-engine grades are rejected. `TonePerfect-Fallback: off` was
sent. Each case has a unique persisted Idempotency-Key bound to audio SHA,
reference and locale. No automatic retry or duplicate charge.

| Human audio | Reference | Overall | Target vowel score | Raw heard IPA |
|---|---|---:|---:|---|
| ship | ship | 99.9 | /ɪ/99.8 | /ʃɪp/ |
| sheep | sheep | 99.6 | /iː/97.6 | /ʃiːp/ |
| ship | sheep | 84.9 | /iː/82.4 | /ʃɪp/ |
| sheep | ship | 84.8 | /ɪ/93.7 | /ʃiːp/ |

Both cross-readings exceed80 overall **and** on the target vowel, and word/phone
decisions say no_correction with no content warning. False PASS2/2; false reject
0/2 on these lexical examples. **Score quality smoke FAIL at the unchanged80.**
No score correction, multiplication, clamping or threshold change is applied.

There is useful but conflicting evidence: root `heard.phonetic_transcription`
matches the known spoken word on all four combinations. The per-phone `heard`
and scores instead follow the requested vowel on the two cross-readings. The
report preserves both; it does not silently replace a grade or claim an error
was flagged. A narrowly scoped contradiction veto/conditional observation may
be worth testing later, but has not been validated or integrated here. Raw IPA
agreement on two reused clips does not establish learner-error accuracy.

Silence/noise: assessable=false, no displayed score. Corrupt audio: HTTP422.
Four human requests were charged1 credit each; the last returned free-credit
header was **46**. Controls did not yield a pronunciation grade. This is not
independent expert/speaker-disjoint validation, UK44-phone acceptance, Backend
JWT/iPhone E2E or official >=80 completion. OfficialPassEnabled remains false.

## Reproduce / inspect without spending again

From any directory, privately prepare the LIVE key if needed:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File 'D:\My Project\Project 6 - Mobile\English Learning App\scripts\ipa\configure-toneperfect-key.ps1'
```

Run live PoC (at most7 requests; completed200 replies are cached and the same
request tokens are kept for incomplete retries):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File 'D:\My Project\Project 6 - Mobile\English Learning App\scripts\ipa\test-toneperfect.ps1'
```

Exit2 means quality failed/blocked, not a fabricated success. To re-analyze the
saved replies **with no network or charge**, from project root:

```powershell
.artifacts/e2e-gop-venv/Scripts/python.exe scripts/ipa/poc_toneperfect.py --analyze-only
```

Evidence is in ignored `.artifacts/toneperfect-local/report.json`, frozen
request-plan.json and per-case raw response JSON. Grades are omitted when
assessable=false; all computed diagnostics remain private evidence. Source
fixture attribution/licenses stay in the original IPA PoC manifests.

PASS: five synthetic response-policy unit tests (not acoustic evidence), two
PowerShell parse checks. Real calls completed7/7; pronunciation scoring FAIL,
invalid-control rejection PASS. No application integration or progress writes.

## Sources

- [Official pricing](https://api.toneperfect.app/pricing/):50 once-per-account
  free credits, no card/subscription; <=15s is1 credit, failed/unassessable0.
- [Official API docs](https://api.toneperfect.app/docs): tp_live_ vs fixed-sample
  tp_test_, multipart /v1/assess, assessable, phone rows, idempotency and fallback.
- [English pack](https://api.toneperfect.app/languages/english/): en-US scoring,
  no en-GB pack. All observed scores above came from actual LIVE responses;
  documentation examples and unit fixtures were not counted as experimental data.
