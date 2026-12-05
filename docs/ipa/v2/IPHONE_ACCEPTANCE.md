# iPhone acceptance — runtime preparation 2026-11-28

Not yet an E2E acceptance report. No new model/dataset or benchmark run.

## Runtime variables verified from source

`backend/src/main/resources/application.properties` reads **DB_USERNAME**,
**DB_PASSWORD**, and **AUTH_JWT_SECRET** through `ela.auth.jwt-secret`.
`JWT_SECRET` is not an alias and is not consumed. The signing key must be at
least 32 random bytes encoded in base64, as checked by SecurityConfig. The
datasource default is localhost:5432/english_learning_db. SERVER_ADDRESS must be
0.0.0.0 for LAN; the application's stored default 127.0.0.1 is unchanged.

The old week5 backend launcher forcibly sets profile=default, so it must not be
used to enable the experimental dev-only controller. New IPA-only launcher:
`scripts/start-ipa-demo.ps1`. It writes no .env and prints no secrets. Existing
DB/JWT environment values are reused; missing DB credentials are entered only
via the user's terminal. If AUTH_JWT_SECRET is absent, it creates a genuine random
local session key, explicitly tells the user to sign in again, and retains it
only in that PowerShell process. That is key rotation, not recovery of an old key.
No database/account is created and no schema migration is performed.

## Prepared services (observed)

- PostgreSQL service postgresql-x64-18 running; TCP5432 listening.
- E2E-GOP experimental engine: 127.0.0.1:8091/health → UP,
  mode DEMO_EXPERIMENTAL. Existing cached model only.
- Expo: TCP8081, /status → packager-status:running. Public development flags
  and packager host use detected LAN 192.168.1.195 for this session only.
- Backend TCP8080 was not reachable; this agent session lacks DB_USERNAME,
  DB_PASSWORD and AUTH_JWT_SECRET. No guessed credentials or fake JWT are used.
- PowerShell launcher parsed with zero syntax errors; Engine/Expo/Status modes
  actually executed. Backend credential prompt/boot requires user interaction.

## User steps

1. In a local PowerShell terminal run the following from any directory:

```powershell
& 'D:\My Project\Project 6 - Mobile\English Learning App\scripts\start-ipa-demo.ps1' -Mode Backend
```

Enter the existing PostgreSQL username and hidden password directly there.
Never paste either credential or JWT into chat/screenshots. Wait for Tomcat8080
and successful application startup. This launcher sets dev profile, experimental
backend flag, correct AUTH_JWT_SECRET name and LAN bind together. If you have an
existing signing key, set it privately in that terminal beforehand; otherwise
the launcher generates a fresh session key and old Expo tokens will not work.

2. Engine and Metro were started by the agent; do not start duplicates. If they
have stopped, use two separate terminals in the project root:

```powershell
powershell -File scripts/start-ipa-demo.ps1 -Mode Engine
powershell -File scripts/start-ipa-demo.ps1 -Mode Expo
```

Expo mode detects the current LAN address or accepts -LanIp explicitly. A network
change requires restarting Expo with the new LAN address, not editing production.

3. Same Wi-Fi on PC/iPhone. Safari: first open
http://192.168.1.195:8080/api/v1/health and confirm a successful health response.
Then open exp://192.168.1.195:8081 in Safari/Expo Go. Allow local-network and
microphone permission when prompted. If needed, run Expo mode yourself to get
the interactive QR after stopping the previous Metro process; don't run two on
the same port. Sign in with your existing email/password, especially after a
new signing key. A browser health response proves reachability, not JWT validity.

4. Record pre-test streak/history. IPA → /ɪ/ → ship: hear sample, record roughly
1–2 seconds, replay, submit. Record exact displayed experimental feedback and
margin. Repeat /iː/ → sheep and try the opposite word. Never interpret preference
or margin as a correctness percentage or an official pass. Audio review remains
pending; only the speaker icon should appear, with no Human/TTS/provider label.

5. Silence for 1–2 seconds → UNASSESSABLE/no margin. Try actual background noise;
rejection is expected when speech cannot be assessed, but VAD is heuristic and
does not guarantee rejection of all noise. Turn Wi-Fi off → network error;
restore same Wi-Fi → retry. Stop engine → submission unavailable; restart Engine
mode → retry. Confirm no grade, PASS/FAIL, completion or streak change.

6. Missing/invalid JWT HTTP tests can be run against the real backend after boot;
both must be denied before engine inference. A real signed-JWT upload is tested
by the actual app session, never an unsigned unit-test fixture. Record outcomes
separately from Python HTTP/controller tests from the prior task.

## Acceptance record

| Check | Current evidence |
| --- | --- |
| PostgreSQL service | Running |
| Engine health / Expo status | PASS |
| Backend boot with DB credentials | BLOCKED awaiting local input |
| Real signed JWT upload via Spring | NOT TESTED |
| iPhone recorded audio → displayed feedback | NOT TESTED |
| iPhone silence/noise/network/engine recovery | NOT TESTED |
| iPhone natural audio/provider-label check | NOT TESTED |
| No grading/persistence path in contrast code | Confirmed by source inspection; no DB calls |
| Actual pronunciation_attempts/streak before-after | NOT TESTED |

No microphone, phone interaction, credential entry or device acceptance was
assumed. Historical model margins/HTTP tests are not relabelled as new iPhone
results. The controller/engine only return experimental feedback, never call a
repository for attempts or streak. No database changes, commit or push performed.
