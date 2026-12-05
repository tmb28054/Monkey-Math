# Monkey Math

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
backend/    Former reporting API (CloudFormation, Lambda). No longer used by the app.
scripts/    deploy.py, build_apk.py, make_sounds.py
docs/       requirements, design, guides
```

## Installation

```bash
source /Users/topazb/python/py314/bin/activate
pip install -e "backend[test]"
cd app && npm install
```

## Usage

```bash
python scripts/build_apk.py --install                    # needs JDK + Android SDK
cd app && npx expo start                                 # develop with Expo Go
```

See [docs/building.md](docs/building.md) for details and [docs/user-guide.md](docs/user-guide.md) for how children and grown-ups use it.

## Running tests

```bash
cd app && npm test && npx tsc --noEmit
cd backend && python -m pytest
cd backend && pylint src/*.py ../scripts/*.py tests/*.py && bandit -r src ../scripts
cd backend && cfn-lint template.yaml && yamllint template.yaml
```

## License

MIT. See [LICENSE](LICENSE).
