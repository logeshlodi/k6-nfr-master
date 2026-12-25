# Changelog

## Unreleased

### Changed
- Lesson 99 runs on InfluxDB 2.10 (was 1.8) through InfluxDB 2's 1.x API: a first-start script
  maps database `myk6database` to the bucket and adds the local login `k6`, so k6's built-in
  `--out influxdb` and Grafana's InfluxQL data source work without a custom k6 build.
- Grafana 13.4.0.

## 2.0.0 - 2026-12-24 - modernization

### Changed
- k6 v1 (tested with 1.8.3); `loadimpact/k6` image replaced by `grafana/k6`.
- Every lesson, the framework and the Postman lesson test QuickPizza on
  localhost instead of third-party sites, dead mocks and a local Moodle.
- Framework: Moodle course workflow became a QuickPizza rating workflow.
- Postman lesson uses `@apideck/postman-to-k6`; generated output is no longer committed.
- `options.ext.loadimpact` replaced by `options.cloud`.
- GitLab CI modernized.

### Added
- MIT licence and an acknowledgement of the CtrlAltSkills k6 course.
- Lessons 09 (data-driven), 12 (scenarios and executors), 19 (test types),
  20 (reports), 21 (browser), 22 (TypeScript).
- GitHub Actions (smoke, Docker image, InfluxDB/Grafana), Dependabot,
  docker-compose with a monitoring profile, `scripts/smoke.sh`.
- Documentation: README, learning roadmap, interview questions, enterprise
  perspective, CI/CD, runner sizing, troubleshooting, migration notes,
  validation report; community files.

### Fixed
- Many script bugs; see [docs/migration-notes.md](docs/migration-notes.md).

### Removed
- `env.sh` with a password and a token; 4.7 MB of vendored Postman libraries.

## 1.0.0 - 2022-10-27

- Original course lessons, Moodle framework and Postman conversion.
