# Monkey Math

A math-practice app for Amazon Fire tablets that replaces flash cards. Monkeys learn math, and bananas show children how a problem works when they miss it. Progress and usage metrics sync to an AWS API and appear on a CloudWatch dashboard.

Status: requirements and design phase. No code yet.

## Installation

Not available yet. The plan (see `docs/design.md`) is a React Native (Expo) app built to an APK for sideloading, plus a CloudFormation-deployed backend (API Gateway, Lambda, DynamoDB, CloudWatch).

## Usage

Not available yet. Children pick a monkey profile, work through 17 levels from single-digit addition to prime decomposition, and see a banana lesson after a wrong answer.

## Running tests

Not available yet. Planned: Jest for the app and level engine, pytest for the backend.

## Documentation

See [docs/README.md](docs/README.md).

## License

MIT. See [LICENSE](LICENSE).
