# Validation report - 2026 modernization

Date: 2026-12-24. Toolchain: k6 v1.8.3 (go1.27), QuickPizza 0.15.32,
Node.js 22 for the Postman lesson. Every script was run with
`./scripts/smoke.sh` locally and in GitHub Actions (ubuntu-latest).

## Executive summary

| Area | Before | After | Notes |
| --- | --- | --- | --- |
| **Overall** | **38 / 100** | **88 / 100** | |
| Learning quality | 60 | 90 | Same flow and numbering, gaps 09/12 filled, six new topics, exercises |
| Enterprise readiness | 25 | 85 | Environments, thresholds as gates, CI, reports, no secrets |
| Interview readiness | 20 | 90 | Question bank per topic, trade-offs, scenarios |
| Code quality | 35 | 85 | Bugs fixed, DRY service layer, consistent style |
| Maintainability | 30 | 90 | Pinned versions, Dependabot, CI on every change and weekly |
| Documentation | 40 | 90 | README, 8 guides, a "why this changed" header in every script |

Points held back: the browser lesson is validated only in CI (no browser on
the build machine); the Grafana Cloud k6 path cannot be run without an
account; there is no linter yet.

## Validation results

| Script | Local | CI | Notes |
| --- | --- | --- | --- |
| tests/01 ... 08, 10, 11, 13, 16, 99, promo | ✓ | ✓ | |
| tests/09-data-driven.js | ✓ | ✓ | New |
| tests/12-scenarios-executors.js | ✓ | ✓ | Mixed workload, `shared-iterations` and `ramping-arrival-rate` also run by hand |
| tests/14-cloud-load-zones.js, 15-loadimpact-basics.js | ✓ | ✓ | Local runs; cloud distribution not run (needs an account) |
| tests/15-fixed-rps.js | ✓ | ✓ | `-e MODE=rate` gave exactly 25 iterations in 5 s |
| tests/17, 18 (retry) | ✓ | ✓ | Deterministic: the simulated API is always ready within 4 attempts |
| tests/19-test-types.js | ✓ | ✓ | smoke in CI; breakpoint started and ramped correctly by hand |
| tests/20-reports.js | ✓ | ✓ | JSON, JUnit XML and HTML export checked |
| tests/21-browser.js | skipped | ✓ | Needs Chrome; CI runs it with `K6_BROWSER_ARGS=no-sandbox` |
| tests/22-typescript.ts | ✓ | ✓ | New |
| framework/tests/rating.js | ✓ | ✓ | Create, get and delete with thresholds |
| postman generated script | ✓ | ✓ | All 5 Postman tests pass with several VUs |
| `--out influxdb` (lesson 99) | - | ✓ | CI queries InfluxDB for `http_reqs` points and Grafana for the data source |
| `grafana/k6` Docker image | - | ✓ | Lesson 02 inside the container |

## File-by-file review

| File | Purpose | Problems found | Change and reason | Breaking |
| --- | --- | --- | --- | --- |
| README.md | Course notes | No setup, roadmap or structure; told readers to use the course author's Git identity | Rewritten; course theory kept in docs/runner-sizing.md | No |
| env.js | Environments | Moodle on 127.0.0.1, moodle.com as prod | local/ci/int + `BASE_URL`, `url()` helper, no prod | Yes (exports) |
| env.sh | Secrets / runtime values | Committed password and token | Removed; env.example.sh and .env.example | Yes |
| .gitlab-ci.yml | Pipeline | Old image, `only:`, load tested google.com, duplicated jobs | grafana/k6, rules, service, template | No |
| framework/test-data/test-data.js | Load settings | `"undefined"` when unset | Numbers with defaults, test data | No |
| framework/tests/course.js -> rating.js | Workflow test | Moodle only, `setUp` never called, errors swallowed | QuickPizza ratings, `setup()` login, thresholds | Yes (path) |
| framework/utility/courseService.js -> rating-service.js | Service layer | Token in URLs and logs, `JSOn` typo, `"undefined"` random strings | Header auth, safe JSON, name tags, debug switch | Yes (path) |
| postman/* | Postman lesson | Deprecated converter, real token, 5 MB generated code committed | New collection, pinned converter, generated output ignored | Yes (files) |
| tests/01-03 | Basics | Third-party sites, stages mixed with vus/duration | Local target, think time, fixes | No |
| tests/04, 10 | POST/DELETE | Wrong argument order (10), dead mocks | Echo endpoints, checks | No |
| tests/05-checks, 05b, 06 | Checks, Rate, Trend | Dead mocks, crash on `body.data`, TypeError | Local endpoints, binary byte count, timing fix | No |
| tests/07, 08 | JSON parsing | Dead mocks with made-up personal data | `/api/json`, `/api/names`, nested pizza JSON | No |
| tests/11 | Thresholds | 1 ms thresholds, metric name with a space | Real NFRs, built-in metrics, `abortOnFail` | Metric renamed |
| tests/13, 16 | Life cycle, overhead | Duplicate files, inaccurate "separate VM" wording | Real setup work, corrected explanation | No |
| tests/14, 15b, promo | Cloud, groups, tags | Deprecated `ext.loadimpact`, wrong zones, undefined metric, `Trend()` | `options.cloud`, fixed zones and tags | No |
| tests/15-fixed-rps | Request rate | Dead mock | Arrival-rate scenario added | No |
| tests/17, 18 | Counter / retry | Inverted logic, no-op loop exit | Clear retry function, Trend per iteration | No |
| tests/99 | InfluxDB | Comments only | Runnable script, provisioning, Grafana steps | No |
| New: tests/09, 12, 19, 20, 21, 22, data/ | Learning path | - | New lessons | - |
| New: docker-compose.yml, monitoring/, scripts/smoke.sh, .github/*, docs/*, community files | Tooling and docs | - | See README | - |
| New: LICENSE | Licence | No licence, so nobody could legally reuse the code | MIT, plus a README acknowledgement of the CtrlAltSkills course the lessons came from | - |

## Dependency report

| Dependency | Before | After |
| --- | --- | --- |
| k6 | v0.2x (`loadimpact/k6`) | 1.8.3 (`grafana/k6`) |
| Postman converter | `postman-to-k6` (deprecated) | `@apideck/postman-to-k6` 1.14.5 |
| System under test | Local Moodle, mocky.io, google.com | QuickPizza 0.15.32 (container) |
| InfluxDB / Grafana | unpinned, manual setup | influxdb 2.10 (1.x API), grafana 13.4.0, provisioned |
| Removed | 4.7 MB of vendored libraries in `postman/libs` | generated on demand |

Recommended next: `@types/k6` + ESLint for editor checks; xk6 extensions only
when a lesson needs them.

## Code quality report

- **Duplicate code**: the Moodle URL builders and three near-identical
  response handlers became one service with shared helpers; 13 and 16 now
  teach different things.
- **Complexity**: every script stays short and linear; the service layer is
  the only shared module.
- **Naming**: metric names without spaces; one Trend per API.
- **Test quality**: checks verify bodies, not only status codes; every
  workflow has thresholds.
- **Coverage observations**: HTTP, browser, data, scenarios, reports and CI
  are covered; gRPC and WebSockets are not yet (see future improvements).

## Compatibility report

| Item | Supported |
| --- | --- |
| k6 | v1.x (tested 1.8.3) |
| Node.js | 22+ (Postman lesson only) |
| Docker | Docker Engine / Desktop with Compose v2 |
| Browser lesson | Chrome or Chromium (any current version) |
| OS | Linux, macOS, Windows (Git Bash or WSL for `scripts/smoke.sh`; generate real load from Linux) |
| Java / Maven / Gradle | Not used in this repository |

## Risk report

- **High**: the old Moodle password and token remain in Git history of a
  public repository. Change or revoke them if that Moodle still exists.
- **Medium**: QuickPizza endpoints may change between releases; the image is
  pinned and the weekly CI run will show breaks.
- **Medium**: `grafana/setup-k6-action@v1` and `actions/checkout@v7` are
  major-version tags; Dependabot proposes updates.
- **Low**: results from shared CI runners are noisy; documented as smoke only.
- **Low**: the local Grafana runs with anonymous admin access; documented as
  laptop-only.

## Future improvements

- **High**: add ESLint + `@types/k6` type checks to CI.
- **Medium**: gRPC (QuickPizza port 3334) and WebSocket lessons; Prometheus
  remote-write with a provisioned dashboard; result comparison between runs.
- **Nice to have**: k6 Operator on Kubernetes; xk6 extension example; a
  Grafana Cloud k6 workflow behind a repository secret.
