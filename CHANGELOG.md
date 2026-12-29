# Changelog

## Unreleased

### Interview notes (December 29, 2026)

- Added "How to explain this repo in an interview" to `docs/interview-prep.md`: a two-minute
  answer, design choices with their trade-offs, one problem solved (STAR), follow-up questions and
  what to improve next. Linked from the README.

### Security
- Postman lesson: an `overrides` entry in `postman/package.json` lifts `uuid`, which `@apideck/postman-to-k6`
  1.14.5 (the newest) pulls in, to the patched 11.1.1.
  Five alerts have no compatible fix: `domutils` and `css-what` are fixed only in ESM-only releases that the
  converter's browserify bundle cannot load, `@faker-js/faker` is fixed only in 10.5, whose API the Postman
  runtime cannot use, and `elliptic` has no fixed version. All sit in a development-only converter that reads
  this repository's own collection.

### Added
- `tests/32-page-load.js`: load a page like a browser, its files one by one and with `http.batch`.
- `docs/topic-finder.md`, and how to run k6 from a container in another AWS region in `docs/ci-cd.md`.
  Topics follow the Udemy course "K6- Automate Performance &Load Testing of API& Microservices"; the code and text are new.
- Coverage round (December 2026): six lessons so the repo has an example of every common load-test feature,
  all against the local QuickPizza. `tests/26-cookies-and-sessions.js` (cookie jar and sessions),
  `tests/27-correlation.js` (extract from JSON, a cookie, a header and HTML with `k6/html`),
  `tests/28-authentication.js` (Basic auth, tokens, where to log in), `tests/29-http-params.js` (every method,
  multipart, binary, timeouts, expected statuses, `http.batch`), `tests/30-externally-controlled.js` (the seventh
  executor, driven in CI with `k6 scale`, `k6 pause` and `k6 resume`) and `tests/31-custom-metrics.js` (Counter,
  Gauge, Rate and Trend with thresholds).
- `tests/23-websockets.js`: WebSockets with `k6/websockets` on QuickPizza's `/ws` broadcast:
  events, a timer instead of `sleep()`, a safety-net timeout, and a Trend for each message's
  round trip.
- `tests/24-grpc.js`: gRPC with `k6/net/grpc` on QuickPizza's service (port 3334): the contract
  from server reflection or from `tests/data/quickpizza.proto` (`-e PROTO=file`), status codes,
  metadata and a negative case.
- `tests/25-prometheus.js`: results streamed with `-o experimental-prometheus-rw`, tags as labels,
  trend statistics. The `monitoring` profile now starts Prometheus 3.17 (remote-write receiver on,
  scraping QuickPizza's `/metrics`) and Grafana gets a Prometheus data source.
- `env.js`: `wsUrl()` and `GRPC_ADDR`. CI maps QuickPizza's gRPC port, runs lesson 24 both ways
  and checks that Prometheus received lesson 25's metrics.
- Interview questions on WebSockets, gRPC and Prometheus. Ideas from the bookmarked
  isItObservable/k6 project and QuickPizza's own examples (credited in the README).

### Restored from the old version
- `tests/08-http-get-parse-array.js` part 3: a response that is a JSON array at the root and a
  `data` array of objects with nested number arrays, read with `JSON.parse(response.body)`, as the
  two old mocky.io mocks did (now echoed by QuickPizza's `/api/post`, made-up names, no e-mails).
- `tests/10-post-json-body.js` part 2: a form body (`application/x-www-form-urlencoded`), the way
  the old Moodle framework sent its data.

### Changed
- Shared naming convention across the learning repos: lesson file names say their topic
  (`01-first-script.js`, `03-ramp-up-down.js`, `04-post-and-delete.js`, `05b-rate-threshold.js`,
  `06-rate-and-trend.js`, `10-post-json-body.js`, `14-cloud-load-zones.js`, `15b-groups-and-tags.js`);
  framework files are kebab-case (`framework/test-data/test-data.js`, `framework/utility/rating-service.js`);
  Postman files lowercase (`01-ratings.postman_collection.json`, `quickpizza.postman_environment.json`);
  `docs/interview-questions.md` -> `docs/interview-prep.md`, `docs/enterprise-perspective.md` -> `docs/enterprise-notes.md`;
  short variables (`res`, `m`, `ms`, `c`) renamed. Same scripts, checks and thresholds; CI runs the same set.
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
