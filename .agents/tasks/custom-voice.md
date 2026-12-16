# Custom read-aloud voice (saved for later)

Status: in progress (2026-12-16). Plan: the owner's daughter's voice, disguised, trained on this Mac for 2,000 epochs. Norman is the fallback public-domain voice. Details and steps: docs/voice/README.md.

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
- Use the daughter's voice, disguised (pitch and formant shift before training) so it does not match her real voice.
- Train on this Mac (M1 Pro GPU, PyTorch MPS): measured ~160 s per epoch per hour of audio. 2,000 epochs is fine (~3 days).
- Training setup from the test run: trash/voice-train/ (Python 3.11 venv, piper1-gpl, kristin-2000.ckpt as the public-domain base).

## Next
1. She records with scripts/record_voice.py (done: script and tool).
2. Write the disguise step and the similarity check.
3. Train, export, listen.
4. Bundle the voice and engine in the app.
