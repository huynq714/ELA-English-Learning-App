# AI Conversation verification — 2026-12-05

No commit/push. No migration or test account was applied to the development DB.

| Check | Result / evidence |
|---|---|
| Backend rules | PASS:11 tests (provider contract fixtures, not AI quality evidence). |
| PostgreSQL persistence | PASS:11 tests against actual PostgreSQL18 on127.0.0.1:55439, private data_directory .artifacts/ai-conversation-test-pg/data. Covers ownership, idempotency, rollback after inserts, restoring a fresh repository, report failure, 4/5 turn boundary and concurrent session locks. Provider is a fixture in these tests. |
| Codec/security | PASS:1 actual FFmpeg test; synthetic tone is only a codec fixture. WAV normalization deterministic; playlist input rejected. Decoder protocols/formats are restricted. |
| Frontend contracts/keyboard geometry | PASS:5 tests, including safe-area overlap and avoiding double compensation after Android resize. Geometry tests do not substitute for a physical keyboard test. |
| Real API/Gemini/JWT | PASS:21 HTTP checks using actual ELA registration/login JWTs and a real Gemini key on the isolated test backend58091. Includes5 text turns,1 public human audio clip, report, restored session, duplicate request, ownership failures, invalid JWT and silence/corrupt audio.6 valid turns persisted, COMPLETED. |
| Additional real API controls | PASS:6 checks for latest transaction setup/history, >8MiB rejection, actual Gemini noise control rejection, unchanged counter and empty incomplete report. No fake points or learner feedback were substituted. |
| Existing IPA regression | PASS:20 Chivox/client/controller/normalizer tests in the focused combined run before the final chat-only UI edits. No live Chivox credit consumed by those unit tests. |
| TypeScript / lint | PASS after the chat corrections. |
| Expo export | PASS:iOS current continuous-chat version. iOS+web export also passed before the final chat-only UX corrections; no native binary/iPhone acceptance is implied by export. |
| Automated web UI | FAIL/BLOCKED by environment: first no Expo listener, later /login navigation timed out. No six-screen UI PASS is claimed from this run. Existing Expo web was inspected without replacing the user's server. |
| iPhone chat smoke | User reported “Tôi thấy oke rồi” after reloading and checking composer above keyboard, uninterrupted chat and typing indicator. This is user-confirmed smoke coverage, not agent-operated device automation. |
| iPhone voice/permission/TTS/network/restart | NOT TESTED by the agent; perform the README checklist. Real public audio HTTP test above is not a recording made on iPhone. |

Ignored evidence: .artifacts/ai-conversation-source/http-live.json,
http-controls.json, tests-backend.log, tests-frontend.log, ts.log, lint.log,
export-ios.log. No API keys/passwords/JWTs are included in these reports.
Live human input provenance and SHA256 are recorded with the audio case.

## Repeat focused tests

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\conversation\test-isolated.ps1'
```

The harness only touches its private PostgreSQL cluster on55439 and validates
data_directory before schema writes. It preserves files, never cleans/resets a
cluster, and never connects to5432. It uses an existing PostgreSQL18 installation;
override -PgBin if needed. It does not call Gemini or create fake application
answers: injected providers are confined to test classes. Existing private test
clusters are not stopped by the harness; a cluster it starts is stopped unless
-KeepPostgres is supplied.

scripts/conversation/test-live-api.py is opt-in real API evidence tooling for
the separately started isolated backend58091 only, with its existing baseline
and week4/week5 migrations applied exclusively in that private cluster. It
consumes Gemini quota and creates isolated fixture accounts. Do not point it at
development/production. scripts/conversation/test-browser.cjs additionally
requires Playwright in .artifacts/ai-playwright and Microsoft Edge; its test-only
HTTP bridge uses actual isolated JWT/Gemini, not a CORS/LAN acceptance test.

## Current scope and limitations

- Provider text/grammar feedback can be wrong; no pronunciation scoring or
  invented numeric AI score is displayed.
- Audio transcription is post-recording, not live full-duplex streaming.
- Device speech replaces the demo's Edge TTS; iPhone Silent Mode must be off.
- Raw microphone audio is transient; text/feedback are retained in PostgreSQL
  as requested, protected by active-user JWT ownership checks.
- Chat keyboard compensation uses actual window coordinates, and optional
  correction screens no longer replace the focused input after every turn.
- Source/attribution retained in SOURCE.md and THIRD_PARTY_NOTICES.md.
