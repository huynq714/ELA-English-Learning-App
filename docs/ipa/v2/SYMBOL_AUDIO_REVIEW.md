# Symbol audio continuation — PARTIAL

Actual coverage: 10/44 sound slots have general-phonetics reference files;
0/44 have verified British English isolated recordings. All 88 word slots still
have candidate audio: 25 Human and 63 Neural. APPROVED remains 0/132.
PURE_PHONEME: 0 confirmed; CONTEXTUAL_DEMONSTRATION: 0 confirmed;
UNCLASSIFIED: 10. Never infer these classes from a filename or file duration.

The 10 references are retained under `referenceCandidate`, never `candidate`.
Metadata declares GENERAL_PHONETICS and britishVerified=false. The review page
prevents approving these as British examples, even with a completed listen.
General [ɛ], [ʌ] and [ɹ] illustrations must not be confused with exact traditional
British /e/, /ʌ/ or pedagogical /r/ realizations. Consonant demonstrations may
include carrier vowels or multiple releases. No segments have been extracted;
no guessed timestamps or isolated-symbol TTS have been used.

Commons sources were queried through the API with per-file metadata retained in
`.artifacts/ipa-v2-audio/symbol-sources.json`. Sources with missing explicit
recorder credit, unsupported rights or failed media were excluded; failures are
in `symbol-failures.json`. Remaining 34 sound slots have no reference file.
The lookup intentionally does not substitute short cardinal vowels for the five
long vowels, or unrelated generic recordings for eight British diphthongs.

## Licenses and modifications

General reference clips use CC BY-SA 3.0 with explicit recorder credit from
metadata/description or the source caption. For example:
[Peter Isotalo, voiceless bilabial plosive](https://commons.wikimedia.org/wiki/File:Voiceless_bilabial_plosive.ogg).
No assumption is made about British accent. See individual source links in the
prepared manifest. All clips are whole-file conversions to mono 24kHz PCM WAV,
with loudnorm -20LUFS/-2dBTP; no cropping. Attribution includes author, source,
license link and modifications. Distributing adapted CC BY-SA clips requires
the same/compatible license and preserved attribution; do not blanket-relicense
these files as application-owned audio. Human word recordings retain CC BY 3.0
US; Neural files remain explicitly distinct from those licensed recordings.

## Review

Open `.artifacts/ipa-v2-audio/review.html`. Filter by sound; play the filtered
queue or individual files. For a general reference, listen and choose
PURE_PHONEME / CONTEXTUAL_DEMONSTRATION only when supported by what you hear.
Save the classification with notes, leaving it unapproved for British use.
For word candidates, verify word, IPA/target position, accent, speed, naturalness,
level and silence. Approval requires a completed listen and explicit confirmation;
group approval affects only heard, eligible files. Rejection requires a reason.
Export the manifest before closing; import it to resume with hash binding.
Group actions apply only to the current sound filter. Changing filter resets
the group-quality confirmation. No review decision activates app assets.

## Export and verification

Run `python scripts/ipa/prepare_v2_symbols.py` to reuse cached source/audio,
then `python scripts/ipa/export_v2_audio.py` to regenerate the listening package.
No model install/download occurs in either command.

`.artifacts/ipa-v2-listening-export` contains 75 unique WAVs, candidate manifest
and ATTRIBUTION.json. WAV payload: 2,681,992 bytes; package total: 2,880,508 bytes.
This is a candidate listening package, **not an approved Expo bundle**. Models,
runtime, original recordings and datasets are excluded. Approval and any later
format/asset integration can change the final production bundle size.

Signal audit checks decoded mono/24kHz/16-bit PCM, SHA-256, duration, RMS and peak
for all 98 slots with files, including all 63 Neural slots: 0 signal warnings.
This does not verify spoken word, accent, transcription, pace or naturalness.
`audio-signal-audit.json` retains engine phonemes and mandatory listening flags.
Human listening, browser queue/group interaction and iPhone playback: NOT TESTED.
No scoring, backend, database or application audio routing changed in this step.
Existing Git changes, IPA implementation, Kokoro cache and all old files retained.
