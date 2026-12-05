# IPA demo: current threshold85

Supersedes the threshold90 demo at the user's request. Valid provider word score
>=85 is PASS; below85 is FAIL. The original number is compared without rounding
or rescaling. UNASSESSABLE has no score or PASS/FAIL. No completion, streak or DB
writes are enabled. This changes product classification, not provider accuracy.

All44 lessons /88 example exercises remain supported. User feedback says
“hệ thống”; ⓘ identifies the engine as Chivox — English Word Pronunciation
Correction, British English configuration, in plain text without a source link.
“Nghe bản ghi của tôi” is a full button and toggles to “Dừng phát bản ghi”.

Restart Backend and Expo in separate project-root PowerShell terminals:

```powershell
& '.\scripts\start-ipa-demo.ps1' -Mode Backend -Chivox
& '.\scripts\start-ipa-demo.ps1' -Mode Expo -Chivox -LanIp '192.168.1.13'
```

Use the computer's current Wi-Fi IP. Reuse existing local DB/JWT credentials;
no Python engine needed. Live test helpers now use demo85 report filenames so
old evidence is preserved. New provider calls are unnecessary for verifying
the decision threshold and have not been made for this UI/policy change.

Device checks: scores84.999/85 must classify below/at the inclusive boundary;
check ⓘ attribution, replay/stop button, retry and invalid audio without score.
Physical iPhone acceptance of this change remains NOT TESTED.

## Upload troubleshooting

The old “restart Backend” message also appeared for malformed response data;
it was not evidence that Backend was down. Errors now distinguish stale scoring
policy (IPA_SCORING_VERSION_MISMATCH), a frontend response contract mismatch
(IPA_SCORING_RESPONSE_INVALID), and provider normalization failure
(CHIVOX_INVALID_RESPONSE). The result's ⓘ shows only safe code/HTTP status,
without credentials, JWT, raw audio or arbitrary exception text. Backend logs
the same safe error code/HTTP status on rejected Chivox controller requests.

Latest diagnostic check: live Backend health UP, missing JWT401; direct real
provider/controller smoke7/7 valid human clips and all7 results accepted by
the frontend validator at85. Metro's IPA module contains the85 policy. This
does not reproduce or resolve an unknown iPhone upload failure: obtain its
exact ⓘ code before changing audio validation or declaring E2E success.
