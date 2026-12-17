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

## Decided 2026-12-16
- Voice: Kokoro `am_puck` (US male). Runner-up `af_bella`, then Piper ManyVoice Kara Shallenberg and Kokoro `am_fenrir`.
- Phonemes: option B, bundle espeak-ng (sherpa-onnx 1.13.8, which still includes it). The distributed app then
  carries GPL-3 obligations: licence notices, a source offer, no extra restrictions. Update LICENSE/README/docs.
- Model: sherpa's kokoro-int8-multi-lang-v1_0 (am_puck is a v1.0 voice; v0_19 does not have it).

## Decided 2026-12-17
- Speed: sherpa-onnx runs Kokoro about 3x slower than ONNX Runtime 1.32 directly (Mac: 0.68-0.87 vs 0.22 s per s of
  speech; emulator 0.9-1.0). The owner chose to keep it anyway (option 4): Kokoro only when a device measures
  <= 0.6, else the tablet voice. Likely only the fastest devices qualify.
- Built: scripts/fetch_voice.py, app/modules/kokoro-voice (Kotlin), src/audio/kokoro.ts, speech.ts initKokoro.

## Possible later
- Run Kokoro on onnxruntime-android directly (needs an espeak-ng Android build) for ~3x speed.
