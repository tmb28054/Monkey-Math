# Third-party notices

Oban Learns Math's own source code is under the MIT License (see `LICENSE`). The Android app also bundles the parts below for its reading voice. They are fetched at build time by `scripts/fetch_voice.py` and are not stored in this repository.

| Part | Version | Licence | Source |
|------|---------|---------|--------|
| Kokoro-82M voice model (int8, multi-language v1.0), speaker `am_puck` | v1.0 | Apache License 2.0 | https://huggingface.co/hexgrad/Kokoro-82M, packaged by sherpa-onnx: https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models |
| sherpa-onnx (text-to-speech engine, Kotlin API and native library) | 1.13.8 | Apache License 2.0 | https://github.com/k2-fsa/sherpa-onnx/tree/v1.13.8 |
| ONNX Runtime (linked into the sherpa-onnx library) | as shipped with sherpa-onnx 1.13.8 | MIT License | https://github.com/microsoft/onnxruntime |
| espeak-ng (turns words into speech sounds; linked into the sherpa-onnx library, with its English data files) | as shipped with sherpa-onnx 1.13.8 | GNU General Public License v3.0 or later | https://github.com/espeak-ng/espeak-ng |

## GPL-3.0 and the app

Because the Android app includes espeak-ng, the app **as distributed** (the APK and AAB) is covered by the GNU GPL version 3. In practice:

- The complete source code for the app is this public repository. The exact espeak-ng and sherpa-onnx sources are at the links above, at the versions listed. `scripts/fetch_voice.py` records the exact release files and their SHA-256 checksums.
- Anyone who receives the app may copy, change and share it under the GPL-3.0. No extra restrictions apply. Do not turn on DRM or copy protection for this app in the Amazon Appstore.
- The app shows this notice in Settings.
- The name "Oban Learns Math", the artwork and the characters are not covered by the source licences beyond what the GPL requires for the code; see `docs/terms-of-service.md`.

The full licence texts:

- Apache License 2.0: https://www.apache.org/licenses/LICENSE-2.0
- GNU GPL v3.0: https://www.gnu.org/licenses/gpl-3.0.html
- MIT License (ONNX Runtime): https://github.com/microsoft/onnxruntime/blob/main/LICENSE
