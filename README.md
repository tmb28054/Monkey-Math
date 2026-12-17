# Oban Learns Math

A math-practice app for Amazon Fire tablets that replaces flash cards. Monkeys learn math, and bananas show children how a problem works when they miss it. Everything stays on the tablet: the app collects nothing and does not use the internet ([privacy policy](docs/privacy-policy.md)).

**Status:** built, tested in software, and built as an APK. **Not yet checked on a tablet.** See [docs/device-test-checklist.md](docs/device-test-checklist.md).

## What it does

- 21 levels: addition and subtraction (0-9, 0-19), story problems for all four operations, counting by X, multiplication, division, prime factors, and larger multiplication and division.
- Number-pad answers, read aloud, no timer. 11 correct answers complete a level.
- A wrong answer plays a teaching animation (bananas, hops, factor tree, or an easier equal problem), then moves on.
- Profiles and progress live only on the tablet. No login, no ads, no internet permission.

## Layout

```
app/        Expo / React Native app (TypeScript) and its Jest tests
scripts/    build_apk.py, fetch_voice.py, release_key.py, make_icons.py, make_sounds.py (Python)
tests/      pytest tests for the scripts
docs/       requirements, design, guides
```

## Installation

```bash
source /Users/topazb/python/py314/bin/activate
pip install -e ".[test]"
cd app && npm install
```

## Usage

```bash
python scripts/build_apk.py --install                    # debug build for sideloading (JDK + Android SDK)
python scripts/build_apk.py --release                    # signed AAB + APK for the Amazon Appstore
cd app && npx expo start                                 # develop with Expo Go
```

The build downloads the Kokoro reading voice and its engine (about 180 MB, cached in `~/.cache/oban-learns-math`) with `scripts/fetch_voice.py`.

See [docs/building.md](docs/building.md) for details and [docs/user-guide.md](docs/user-guide.md) for how children and grown-ups use it.

## Running tests

```bash
cd app && npm test                     # type check + all app tests, 100% coverage
python -m pytest                       # coverage must be 100% (see .kiro/steering/coverage.md)
pylint scripts/*.py tests/*.py && bandit -r scripts
```

## License

MIT. See [LICENSE](LICENSE).
