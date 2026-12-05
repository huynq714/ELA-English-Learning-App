# AI Conversation — ELA integration

Six native Expo views preserve the supplied demo flow: modes, four roleplay
scenarios, text conversation, voice conversation, turn feedback, summary.
Chat stays open after each reply. Vietnamese feedback is optional through
“Xem góp ý”; there is no forced continue-conversation step. Actual pending
requests show a typing indicator. Learners can draft the next sentence while
waiting; incoming replies do not erase that draft. Exit/report actions ask
for confirmation once. Leaving keeps the active session resumable.
The existing ELA JWT/login is required on every conversation API. No mock AI
gateway or fallback answers exist in application code. A scenario's opening
is prewritten teaching content; subsequent replies/feedback/reports use Gemini.

## Run locally

Keep credentials out of chat/Git. Configure a Gemini key from Google AI Studio
https://aistudio.google.com/apikey without enabling billing. Free availability
and limits depend on the account/model; a quota error is reported, never
replaced with fake output. No automatic paid fallback or top-up is implemented.

```powershell
Set-Location 'D:\My Project\Project 6 - Mobile\English Learning App'
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\conversation\configure-gemini-key.ps1'
```

The hidden-input script saves only Windows-user DPAPI ciphertext in ignored
.artifacts/gemini-local/api-key.dpapi. Existing ciphertext is never overwritten.
The key is backend-only; default model is gemini-3.1-flash-lite, configurable
via GEMINI_MODEL. Direct Maven startup instead requires GEMINI_API_KEY in that
terminal's environment; .env files are not automatically read by Spring.

Restart Backend using existing DB credentials and AUTH_JWT_SECRET:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ai-conversation.ps1' -Mode Backend -Chivox
```

The launcher reuses the IPA launcher and existing Chivox encrypted key. Omit
-Chivox if that provider is not needed. PostgreSQL role/password are requested
privately if absent. If AUTH_JWT_SECRET is absent the existing launcher creates
a random local session key; sign in again. No database/user is created and no
development migration runs. FFmpeg must be available on Backend PATH for audio.

In a separate terminal, use the computer's current Wi-Fi IPv4:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File '.\scripts\start-ai-conversation.ps1' -Mode Expo -Chivox -LanIp '192.168.1.13'
```

Same Wi-Fi on iPhone; Safari http://192.168.1.13:8080/api/v1/health must be UP.
Scan the new Expo QR, sign in, open AI chat. No Python/OpenPronounce service is
needed for AI Conversation. Never use localhost as the iPhone backend address.

## PostgreSQL persistence

Reuses conversation_scenarios, conversation_sessions, conversation_messages,
conversation_turn_feedback from database/week3/schema.sql. No new schema or
migration was necessary. Do not run the baseline schema over an existing DB.
If those tables are missing, the API returns AI_DATABASE_UNAVAILABLE; review
the actual DB schema before any change.

New sessions carry elaConversationVersion1 metadata in report_json; legacy
rows are left untouched and are not silently reinterpreted as new-format data.
The scenario catalog is inserted idempotently as needed. Chat/feedback/history
are persisted; raw audio and provider credentials are not. Feedback JSON retains
requestId and a SHA256 input fingerprint to reject content reuse and deduplicate
successful retries across process restarts. GET history lists only30 lightweight
summaries; opening a session retrieves its actual messages and feedback.

Each update locks the owned session NOWAIT in a repeatable-read transaction.
At most2 AI requests run concurrently per process. Invalid output, provider
failures and unassessable turns roll back. Successful turns save USER+AI messages,
feedback and the counter atomically. Maximum100 valid turns per session and20
active sessions per user. At finish,5+ turns map to COMPLETED; fewer map to
ABANDONED in the existing DB and INCOMPLETE in the UI. Existing DB completion
triggers remain authoritative. Report counts are derived server-side, never
generated scores. No FSRS, Quiz, vocabulary progress or streak is modified.

## Audio and feedback

Native Expo recording: explicit microphone permission, max60 seconds, <=8MiB,
private cache files retained only for retry and cleaned on leaving the screen.
Server FFmpeg is bounded and converts to mono16kHz WAV, with corrupt/duration/
silence/clipping checks. Amplitude checks are not a universal speech/noise
classifier: Gemini must return validTurn=false for unintelligible input. Only
nonempty, schema-validated feedback is committed. Text originals and quoted
grammar error substrings must match learner text. Feedback can still be wrong;
there are no pronunciation scores or claims of perfect speech recognition.

Device TTS reads the actual AI reply; it is not a conversation-content fallback.
Expo Go/iPhone supports it without a second API key, but physical iPhone Silent
Mode must be off. The demo's Edge TTS dependency is not included in this port.
Voice transcription appears after stopping; no fake realtime transcript or
full-duplex streaming is shown. Audio is sent to Gemini; ELA does not store it.

## API

All paths below are under /api/v1/conversation and require an active ELA JWT.

- GET /health, /scenarios, /sessions, /sessions/{id}
- POST /sessions: requestId(UUID),mode,scenario(optional),level(A1–C2)
- POST /sessions/{id}/turns: requestId(UUID),text
- POST /sessions/{id}/audio: multipart audio + requestId(UUID)
- POST /sessions/{id}/finish

The real API key is never accepted from Expo or returned in responses. Provider
auth/quota errors map to502/503, not user401, so they do not log the learner out.
Ownership failures return404, missing/invalid JWT401. Responses use no-store.

## Verification / iPhone acceptance

See VALIDATION.md for executed checks and their limits. On a physical iPhone:

1. Free Talk: type a sentence; check actual AI reply and concise Vietnamese feedback.
   Keep typing a draft during the reply; it must remain after the answer arrives.
2. Roleplay: choose Ordering Food; try both correct and incorrect grammar.
3. Open voice, allow microphone, record, stop; check actual transcript and reply.
4. Tap the speaker with Silent Mode off; stop playback and start recording again.
5. Deny mic / silence / network loss: show error, retry without duplicate turns.
6. Continue5 valid turns, finish, inspect report; shorter sessions remain incomplete.
7. Leave/reopen AI chat, resume history; restart Backend with the same DB/key,
   sign in again if JWT key changed, verify history remains.
8. Switch users: no access to the first user's sessions. Check keyboard and
   small/large text layouts; no iPhone acceptance claim until actually performed.

Source and attribution: SOURCE.md, THIRD_PARTY_NOTICES.md.
