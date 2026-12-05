# Monkey Math

A math-practice app for Amazon Fire tablets that replaces flash cards. Monkeys learn math, and bananas show children how a problem works when they miss it. Progress and usage metrics sync to an AWS API and appear on a CloudWatch dashboard.

**Status:** backend and dashboard deployed to AWS (us-east-1). The app is built and tested in software but **not yet run on a tablet.** See [docs/design.md](docs/design.md) section 8 and [docs/device-test-checklist.md](docs/device-test-checklist.md).

## What it does

- 21 levels: addition and subtraction (0-9, 0-19), story problems for all four operations, counting by X, multiplication, division, prime factors, and larger multiplication and division.
- Number-pad answers, read aloud, no timer. 11 correct answers complete a level.
- A wrong answer plays a teaching animation (bananas, hops, factor tree, or an easier equal problem), then moves on.
- Profiles live on the tablet. No login. Works offline and uploads later.
- An AWS backend (API Gateway, Lambda, DynamoDB) feeds a CloudWatch dashboard with time per day, success rate, accuracy and time per level, and most-missed problems.

## Layout

```
app/        Expo / React Native app (TypeScript) and its Jest tests
backend/    CloudFormation template, Lambda (Python), pytest tests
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
python scripts/deploy.py --alarm-email you@example.com   # AWS backend, profile botthouse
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
