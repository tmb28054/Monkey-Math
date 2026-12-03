# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Backend (`backend/`): events Lambda, CloudFormation template (API Gateway, DynamoDB, CloudWatch metrics, dashboard, alarms), and `scripts/deploy.py`. Not yet deployed.
- Level engine (`app/src/engine`): question generators for all 17 levels, answer checking, and a question stream with replay of missed problems, with Jest tests.
- Requirements and design documents for Monkey Math (`docs/requirements.md`, `docs/design.md`).
- Project scaffolding: README, LICENSE, .gitignore, docs index.

### Changed
- Recorded decisions: levels 14/17 mix multiplication and division, levels 15-16 cap one factor at 20, no progress recovery after reinstall, deploy with the `botthouse` profile.
