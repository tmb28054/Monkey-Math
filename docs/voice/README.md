# Custom read-aloud voice

Plan: train an offline Piper voice from recordings of a child in the family, disguised so it does not match her real voice, and bundle it in the app. The tablet's own voice stays as the fallback. The fallback public-domain choice is "Norman" (Bryce Beattie's Piper voices).

## Privacy rules

- The recordings, the disguised copies and the trained model never go into this repository or any other public place. They live in `~/.monkeymath/voice/` (or `MONKEYMATH_VOICE_DIR`), like the signing key.
- The child's name never appears in the repo, the app, commit messages or file names.
- Only a disguised voice may ship in a store build. Before it ships, a speaker-recognition check and a family listening test must confirm that it no longer matches her voice.

## Steps

1. **Record** (this folder's script, about 50 minutes of speech).
2. **Disguise**: shift pitch and formants of every clip, then check the match. Tool still to be written.
3. **Train** on this Mac's GPU: fine-tune from a public-domain Piper checkpoint for 2,000 epochs, about 3 days. A test run on 2026-12-16 measured about 160 s per epoch per hour of audio on the M1 Pro.
4. **Bundle** the exported `.onnx` voice with the app's speech engine.

## Recording

One-time setup, from the repo root:

```
source /Users/topazb/python/py314/bin/activate
pip install -e ".[voice]"
```

Then for each session:

```
python scripts/record_voice.py
```

- The tool shows one sentence at a time. Press Enter to start, read the sentence, and press Enter to stop. Then press Enter to keep the take, `p` to play it back, or `r` to record it again. Press `s` to skip a sentence and `q` to stop for the day.
- The next session carries on where the last one stopped.
- macOS asks once for microphone permission for the Terminal app. Allow it.
- The tool warns when a take is very short, very quiet or distorted.

Tips for good recordings:

- Use a quiet room with soft furnishings (curtains, a sofa or a bed help). Turn off fans and the TV.
- Keep the same microphone, distance (about a hand's width to 30 cm) and room for every session.
- 15 to 20 minutes per session is plenty. Stop when she gets tired or her voice changes.
- Read in a normal, friendly voice, the way she would talk to a younger child. Mistakes are fine: press `r` and read it again.
- Leave a short pause after pressing Enter before speaking, and before pressing Enter at the end.

## The script

`recording-script.txt` holds 800 sentences: every fixed line the app says (the story, praise, encouragement, greetings, level-finished lines) and an even sample of questions, story problems and lesson lines, with numbers written as words.

It was built with `scripts/voice_script.py` from a list of lines the app generates (questions and lessons from the engine with seed 2026, 60 rounds of every level). To change the length, run `python scripts/voice_script.py LINES_FILE --count N`.
