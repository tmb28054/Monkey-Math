# Custom read-aloud voice (saved for later)

Status: in progress (2026-12-16). The plan to use the daughter's voice was dropped and the recording tool removed. The owner is choosing between 16 voices (8 Piper ManyVoice, 8 Kokoro) with trash/voices/choose.py.

## Decision so far
- Engine: Piper voices run on the tablet through sherpa-onnx (offline; the app has no internet permission).
  Fall back to the tablet's own text-to-speech if the engine fails.
- Voice: warm US English male. Owner chose **Norman** over John and Bryce.
  - Source: https://brycebeattie.com/files/tts/ (Bryce Beattie). Licence: public domain. Trained from scratch, not on Lessac.
  - Files: https://sfo3.digitaloceanspaces.com/bkmdls/norman.onnx and norman.onnx.json (about 64 MB).
  - Samples were made with `python -m piper -m norman.onnx --length-scale 1.05` (in `trash/voices/`, not kept in git).
- App size growth of about 60-115 MB is acceptable.
- Avoid voices built on Lessac (research only) or with NC licences (for example Ryan, Joe, hfc_male).

## Open decisions
- Which voice (result in trash/voices/choice.txt).
- Phonemes: A = build-time word list from espeak-ng, no GPL in the app, nicknames use the tablet voice;
  B = bundle espeak-ng (sherpa-onnx 1.13.8), GPL-3 obligations for the distributed app.
- sherpa-onnx 2.0 removed espeak-ng; it takes phoneme codepoints through GenerationConfig.
