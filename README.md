# k6 NFR - performance testing with Grafana k6, from first script to framework

[![k6 lessons](https://github.com/logeshlodi/learn-k6-performance/actions/workflows/ci.yml/badge.svg)](https://github.com/logeshlodi/learn-k6-performance/actions/workflows/ci.yml)
![k6](https://img.shields.io/badge/k6-v1.8-7d64ff)
![target](https://img.shields.io/badge/target-QuickPizza%20(local)-orange)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

A learning repository for non-functional (performance) testing with
[Grafana k6](https://grafana.com/docs/k6/latest/). It goes step by step from
a five-line script to thresholds, custom metrics, scenarios, test types,
reports, CI/CD, browser tests and a small reusable framework, with interview
questions for every topic.

Every example runs against **QuickPizza**, Grafana's official k6 demo
application, on your own machine. Nothing on the internet is load tested.

## Contents

- [Learning objectives](#learning-objectives)
- [Technology stack](#technology-stack)
- [Quick start](#quick-start)
- [Folder structure](#folder-structure)
- [Architecture](#architecture)
- [Learning roadmap](#learning-roadmap)
- [Running tests](#running-tests)
- [Configuration and environments](#configuration-and-environments)
- [Reports and dashboards](#reports-and-dashboards)
- [CI/CD](#cicd)
- [IDE setup](#ide-setup)
- [Troubleshooting](#troubleshooting)
- [Best practices](#best-practices)
- [Interview preparation](#interview-preparation)
- [Future enhancements](#future-enhancements)
- [Acknowledgements](#acknowledgements)
- [License](#license)

## Learning objectives

After working through the lessons you can:

- write k6 scripts in JavaScript (and TypeScript) and read k6's results
- turn NFRs ("95% of requests under 200 ms, under 1% errors") into thresholds
- measure single APIs with checks, Rate, Trend and Counter metrics, tags and groups
- model real traffic with scenarios, executors and the open vs closed model
- choose and run smoke, load, stress, spike, soak and breakpoint tests
- drive tests with data files, build a service-layer framework, convert Postman collections
- test WebSocket and gRPC services, not only REST APIs
- produce HTML, JSON and JUnit reports and live Grafana dashboards (InfluxDB or Prometheus)
- run the suite in GitHub Actions, GitLab CI, Docker and Grafana Cloud k6
- explain the trade-offs in an interview

## Technology stack

| Tool | Version | Why |
| --- | --- | --- |
| [k6](https://grafana.com/docs/k6/latest/) | 1.8.3 | Load testing tool, scripts in JavaScript / TypeScript |
| [QuickPizza](https://github.com/grafana/quickpizza) | 0.15.32 (Docker) | System under test: REST API, web UI, WebSockets, gRPC, test endpoints |
| Docker + Docker Compose | current | Runs QuickPizza, InfluxDB, Prometheus and Grafana locally |
| InfluxDB | 2.10 | Time-series storage for `--out influxdb` (lesson 99), through its InfluxDB 1 API |
| Prometheus | 3.17 | Time-series storage for `-o experimental-prometheus-rw` (lesson 25), next to QuickPizza's own metrics |
| Grafana | 13.4 | Live dashboards |
| Node.js + [@apideck/postman-to-k6](https://www.npmjs.com/package/@apideck/postman-to-k6) | Node 22+ / 1.14.5 | Postman collection to k6 converter (postman lesson only) |
| GitHub Actions / GitLab CI | - | CI pipelines |

## Quick start

Prerequisites: [install k6](https://grafana.com/docs/k6/latest/set-up/install-k6/)
(`winget install k6`, `brew install k6`, or the Linux packages) and Docker.

```bash
git clone https://github.com/logeshlodi/learn-k6-performance.git
cd learn-k6-performance
docker compose up -d                 # QuickPizza on http://localhost:3333
k6 version                           # k6 v1.x
k6 run tests/01-first-script.js      # your first test
./scripts/smoke.sh                   # every script for 3 seconds - what CI runs
```

Open <http://localhost:3333> to see the app you are testing.
Run every command from the repository root.

## Folder structure

```text
learn-k6-performance/
├── tests/                      # numbered lessons, one concept per file
│   ├── 01-first-script.js ... 22-typescript.ts
│   ├── 23-websockets.js, 24-grpc.js   # beyond HTTP: WebSockets and gRPC
│   ├── 25-prometheus.js        # stream results to Prometheus
│   ├── 26-...31-*.js           # cookies, correlation, auth, request options, externally-controlled executor, custom metrics
│   ├── 32-page-load.js         # a page and its files, one by one and in parallel
│   ├── 99-influxdb.js          # stream results to InfluxDB / Grafana
│   ├── promo.js                # 100-user demo run (local or cloud)
│   └── data/                   # test data for lesson 09 (JSON, CSV), the gRPC contract (.proto)
├── framework/                  # a small reusable framework
│   ├── test-data/test-data.js     # load settings and test data
│   ├── utility/rating-service.js  # one function per API: request + check + metrics
│   └── tests/rating.js         # the workflow test (create, get, delete)
├── postman/                    # Postman collection -> k6 script lesson
├── env.js                      # environments and URLs (no secrets)
├── env.example.sh, .env.example# runtime settings template (copy to env.sh / .env)
├── docker-compose.yml          # QuickPizza (+ InfluxDB and Grafana profile)
├── monitoring/                 # Grafana data sources and Prometheus config (as code)
├── scripts/smoke.sh            # runs every script briefly, fails on any error
├── results/                    # reports land here (not committed)
├── docs/                       # guides, interview prep, validation report
├── .github/                    # CI workflow, Dependabot, templates
└── .gitlab-ci.yml              # the same pipeline idea for GitLab
```

## Architecture

```mermaid
flowchart LR
  subgraph Test code
    L[tests/NN-*.js lessons]
    F[framework/tests/rating.js]
    S[framework/utility/rating-service.js]
    E[env.js + test-data.js]
  end
  F --> S
  L --> E
  S --> E
  K[k6 engine<br/>VUs, scenarios, metrics] -->|HTTP / browser| Q[(QuickPizza<br/>localhost:3333)]
  L --> K
  F --> K
  K -->|end-of-test summary, handleSummary| R[results/ JSON, JUnit, HTML]
  K -->|--out influxdb| I[(InfluxDB)] --> G[Grafana]
  CI[GitHub Actions / GitLab CI] --> K
```

How a test is built, from the inside out:

1. **env.js** decides *where* (base URL per environment, overridable with `BASE_URL`).
2. **test-data.js** decides *how much* (VUs, duration) and *with what* (data).
3. **rating-service.js** knows *how to call each API* and records a check, the
   error rate and a Trend for every call.
4. **rating.js** describes *what a user does* and the pass/fail thresholds.

See [docs/enterprise-notes.md](docs/enterprise-notes.md) for why
this layering scales and when it is overkill.

## Learning roadmap

Work through the files in order. Each one starts with a comment that explains
the concept, how to run it, and what changed in the 2026 update.

| Step | File | You learn |
| --- | --- | --- |
| 1 | `tests/01-first-script.js` | First script, VUs, iterations, `k6 run --vus --duration` |
| 2 | `tests/02-options.js` | `options`, built-in metrics |
| 3 | `tests/03-ramp-up-down.js` | Stages: ramp up and down, think time |
| 4 | `tests/04-post-and-delete.js`, `tests/10-post-json-body.js` | POST / DELETE with JSON bodies and headers, a form (urlencoded) body |
| 5 | `tests/05-checks.js` | Checks (assertions that do not stop the test) |
| 6 | `tests/05b-rate-threshold.js`, `tests/06-rate-and-trend.js` | Rate and Trend metrics, failing a test on errors |
| 7 | `tests/07-*.js`, `tests/08-*.js` | Parse JSON objects and arrays (nested, and an array at the root with `JSON.parse`) |
| 8 | `tests/09-data-driven.js` | Test data from JSON / CSV with `SharedArray` |
| 9 | `tests/11-threshold.js` | Thresholds as NFRs, `abortOnFail` |
| 10 | `tests/12-scenarios-executors.js` | Scenarios, all executors, workload models |
| 11 | `tests/13-test-life-cycle.js`, `tests/16-overhead.js` | init / setup / default / teardown, VU overhead |
| 12 | `tests/14-cloud-load-zones.js`, `tests/15b-groups-and-tags.js`, `tests/promo.js` | Groups, tags, thresholds on them, Grafana Cloud k6 load zones |
| 13 | `tests/15-fixed-rps.js` | Fixed request rate, coordinated omission |
| 14 | `tests/17-counter.js`, `tests/18-counter-retry.js` | Counter vs Trend, retry logic |
| 15 | `tests/19-test-types.js` | Smoke, load, stress, spike, soak, breakpoint |
| 16 | `tests/20-reports.js`, `tests/99-influxdb.js` | Reports, web dashboard, InfluxDB + Grafana |
| 17 | `framework/` | Service layer, environments, setup data, thresholds per API |
| 18 | `postman/` | Converting Postman collections, and their limits |
| 19 | `tests/21-browser.js` | Browser tests and Web Vitals |
| 20 | `tests/22-typescript.ts` | TypeScript tests |
| 21 | `tests/23-websockets.js` | WebSockets: events, timers instead of sleep, a round-trip Trend |
| 22 | `tests/24-grpc.js` | gRPC: a .proto contract or server reflection, gRPC status codes |
| 23 | `tests/25-prometheus.js` | Prometheus remote write, labels from tags, trend statistics |
| 23a | `tests/26-cookies-and-sessions.js` | Cookie sessions: the per-VU jar, a cookie for one request, `http.cookieJar()` set, delete and clear |
| 23b | `tests/27-correlation.js` | Correlation: extract a token, ids, a cookie and a header, and an address from HTML (`k6/html`, find-between, regex) |
| 23c | `tests/28-authentication.js` | Basic auth (URL and header), tokens, logging in once in `setup()`, per VU or per iteration, an expected 401 |
| 23d | `tests/29-http-params.js` | Every method incl. HEAD and OPTIONS, query encoding, headers, multipart upload, binary download, timeouts, expected statuses, name tags, `http.batch` |
| 23e | `tests/30-externally-controlled.js` | The seventh executor: change VUs, pause and resume a running test with `k6 scale`, `k6 pause`, `k6 resume` |
| 23f | `tests/31-custom-metrics.js` | Counter, Gauge, Rate and Trend side by side, thresholds on each and on a tagged part |
| 23g | `tests/32-page-load.js` | Load a page like a browser: file names from its HTML, then one by one against `http.batch` |
| 24 | `.github/workflows/ci.yml`, `.gitlab-ci.yml` | Performance tests in CI/CD |
| 25 | [docs/runner-sizing.md](docs/runner-sizing.md) | Choosing the machine that generates load |
| 26 | [docs/interview-prep.md](docs/interview-prep.md) | Interview preparation |

The longer version with goals and exercises per step:
[docs/learning-roadmap.md](docs/learning-roadmap.md). Looking for one thing?
[docs/topic-finder.md](docs/topic-finder.md) lists every topic and where it is.

## Running tests

```bash
# one lesson
k6 run tests/02-options.js

# change the load from the command line (flags beat options in the script)
k6 run --vus 10 --duration 30s tests/01-first-script.js

# pick a test type or an executor
k6 run -e TYPE=load tests/19-test-types.js
k6 run -e EXECUTOR=constant-arrival-rate tests/12-scenarios-executors.js

# the framework test
k6 run framework/tests/rating.js
VUS=10 DURATION=1m k6 run framework/tests/rating.js
k6 run -e DEBUG=true --vus 1 --iterations 1 framework/tests/rating.js

# the Postman lesson
cd postman && npm ci && npm run convert && k6 run --vus 1 --iterations 1 generated/script.js

# the whole suite, a few seconds per script (same as CI)
./scripts/smoke.sh
./scripts/smoke.sh tests/09-data-driven.js tests/11-threshold.js

# inside Docker, without installing k6
docker run --rm --network host -v "$PWD:/scripts" -w /scripts grafana/k6:1.8.3 run tests/02-options.js
```

Exit codes: `0` passed, `99` a threshold was crossed, anything else is a
script or setup error. CI relies on this.

## Configuration and environments

| Setting | How to set it | Default |
| --- | --- | --- |
| `ENVIRONMENT` | `-e ENVIRONMENT=ci` or an environment variable | `local` |
| `BASE_URL` | `-e BASE_URL=http://host:3333` (wins over `ENVIRONMENT`) | from `env.js` |
| `VUS`, `DURATION` | framework test load | `5`, `15s` |
| `QUICKPIZZA_TOKEN` | only for a non-demo QuickPizza | QuickPizza's public demo token |
| `DEBUG` | `-e DEBUG=true` logs every framework call | off |
| `TYPE`, `EXECUTOR`, `MODE` | lesson-specific switches (19, 12, 15) | see each file |

k6 reads both `-e KEY=value` and operating-system environment variables
through `__ENV`. For your own machine:

```bash
cp env.example.sh env.sh   # env.sh is git-ignored
source env.sh
```

Never commit passwords, tokens or keys. In CI they belong in masked pipeline
variables or a secret store; see [docs/ci-cd.md](docs/ci-cd.md).

## Reports and dashboards

| What | Command |
| --- | --- |
| Console summary | every `k6 run` |
| JSON summary + JUnit XML | `k6 run tests/20-reports.js` -> `results/` |
| Live web dashboard | `K6_WEB_DASHBOARD=true k6 run ...` -> <http://localhost:5665> |
| HTML report file | `K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=2s K6_WEB_DASHBOARD_EXPORT=results/report.html k6 run tests/20-reports.js` |
| InfluxDB + Grafana | `docker compose --profile monitoring up -d`, then `k6 run --out influxdb=http://k6:k6-local-pass@localhost:8086/myk6database tests/99-influxdb.js`, Grafana on <http://localhost:3000> (import dashboard 2587) |
| Prometheus + Grafana | `docker compose --profile monitoring up -d`, then `K6_PROMETHEUS_RW_SERVER_URL=http://localhost:9090/api/v1/write k6 run -o experimental-prometheus-rw tests/25-prometheus.js`, Prometheus on <http://localhost:9090> |
| Grafana Cloud k6 | `k6 cloud login`, then `k6 cloud run -e BASE_URL=https://quickpizza.grafana.com tests/14-cloud-load-zones.js` |

## CI/CD

`.github/workflows/ci.yml` runs on every push, pull request and every Monday:

- **smoke**: QuickPizza as a service container, every lesson, the framework,
  the browser lesson and the converted Postman script for a few seconds each
- **docker**: the same kind of test inside the official `grafana/k6` image
- **monitoring**: lesson 99 streams to InfluxDB and lesson 25 to Prometheus, then the job
  checks the data arrived in both and that Grafana has both data sources

`.gitlab-ci.yml` shows the same pipeline in GitLab syntax. Details, secrets
handling and how to gate a release on thresholds: [docs/ci-cd.md](docs/ci-cd.md).

## IDE setup

**VS Code** (recommended): open the folder and accept the recommended
extensions (`.vscode/extensions.json`): ESLint, Prettier and EditorConfig.
Format with `Shift+Alt+F`. For k6 autocompletion install the type
definitions once: `npm install --no-save @types/k6` (VS Code picks them up
from `node_modules`).

**IntelliJ IDEA / WebStorm**: open the folder, enable *JavaScript > ES6+*,
and add `@types/k6` (Settings > Languages & Frameworks > JavaScript >
Libraries > Download) for autocompletion. Run scripts from the terminal
tool window with `k6 run`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `k6: command not found` | Restart the terminal / IDE after installing so the new PATH is loaded |
| `connection refused` on localhost:3333 | QuickPizza is not running: `docker compose up -d`, then open <http://localhost:3333> |
| `Unknown ENVIRONMENT` | Use `local`, `ci` or `int`, or pass `BASE_URL` |
| Thresholds crossed (exit code 99) on your laptop | Other programs share the CPU; close them or lower the VUs. See [docs/runner-sizing.md](docs/runner-sizing.md) |
| `could not open 'results/...'` | Run from the repository root, where `results/` exists |
| No HTML report written | The test was shorter than `K6_WEB_DASHBOARD_PERIOD` (default 10s) |
| Browser lesson: `couldn't detect google chrome` | Install Chrome/Chromium or set `K6_BROWSER_EXECUTABLE_PATH` |
| Browser lesson aborts in CI/Docker | `K6_BROWSER_ARGS=no-sandbox` on throw-away CI machines only |
| Need every request and response | `k6 run --http-debug=full script.js` |

More: [docs/troubleshooting.md](docs/troubleshooting.md).

## Best practices

- Test only systems you own or have written permission to test.
- Start with a smoke test (1-2 VUs); add load only when the script is green.
- Express NFRs as thresholds so CI can fail the build, not just print numbers.
- Use realistic think time (`sleep`) and realistic data; avoid caching the same request.
- Use an arrival-rate executor when the requirement is "N requests per second".
- Tag requests with a `name` when URLs contain ids, to keep metrics readable.
- Keep the load generator below ~80% CPU, or you measure k6 instead of the system.
- Keep secrets out of scripts and the repository.
- Keep logs out of the hot path: `console.log` costs CPU at high load.

## Interview preparation

[docs/interview-prep.md](docs/interview-prep.md) has beginner,
intermediate and advanced questions with answers for every topic, plus real
enterprise scenarios, common mistakes, trade-offs and official references.
[docs/enterprise-notes.md](docs/enterprise-notes.md) explains why
companies use each approach and when not to.
Start with [How to explain this repo in an interview](docs/interview-prep.md#how-to-explain-this-repo-in-an-interview):
a two-minute answer, design choices, one problem solved and follow-up questions.

## Future enhancements

- A Grafana dashboard provisioned as code for the Prometheus data (lesson 25)
- xk6 extensions (for example SQL, Kafka) built with `xk6`
- Distributed runs with the k6 Operator on Kubernetes
- Comparing results between runs to catch performance regressions automatically

## Acknowledgements

The original lessons (2022) were written while following the **CtrlAltSkills**
k6 performance testing course. The course's teaching order, examples and
explanations shaped `tests/01` to `tests/18`, the Moodle-based framework and
the Postman lesson. The 2026 modernization rewrote them for k6 v1 and a local
QuickPizza target and added new lessons; any mistakes are this repository's,
not the course's.

QuickPizza, the system under test, is Grafana Labs' open-source demo
application: <https://github.com/grafana/quickpizza>. Its WebSocket and gRPC
examples gave the idea for lessons 23 and 24, and `tests/data/quickpizza.proto`
follows its service contract (Apache License 2.0).

The bookmarked [isItObservable/k6](https://github.com/isItObservable/k6) project
(k6 with Prometheus and Grafana) gave the idea for lesson 25. Its code was not copied.

## License

[MIT](LICENSE). The licence covers this repository's own code and
documentation, not third-party tools or the course it credits.

## Reference

- [Migration notes](docs/migration-notes.md) - what changed in the 2026 modernization and why
- [Validation report](docs/validation-report.md) - what was run, scores, risks
- [CHANGELOG](CHANGELOG.md)
