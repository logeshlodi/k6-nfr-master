# Enterprise perspective

For each important approach in this repository: why companies use it, when
not to, and what it costs.

## Scripted load tests with k6 (all lessons)

- **Why enterprises use it**: tests are code, so they live in Git, get code
  review, run in CI and change together with the application.
- **When not to**: one-off exploratory tests by people who do not write code
  (a recorder-based GUI tool may be faster), or protocols k6 does not support
  without extensions.
- **Advantages**: low resource use per VU, JavaScript/TypeScript, built-in
  thresholds, many outputs, open source with a cloud option.
- **Disadvantages**: not Node.js (npm packages that need Node APIs fail), no
  GUI recorder in the open-source tool, extensions need a custom binary.
- **Scalability**: one machine handles thousands of HTTP VUs; beyond that use
  execution segments, Grafana Cloud k6 or the k6 Operator.
- **Maintainability**: high when scripts follow a layered structure (below).
- **Security**: scripts must not contain secrets; load tests can look like a
  denial-of-service attack, so get permission and warn the operations team.

## Environment configuration (env.js, env.example.sh)

- **Why**: one script, many environments; no code change between local, CI
  and shared test environments.
- **When not to**: a throw-away script for a single run.
- **Trade-off**: an extra layer to read, but it removes the most common
  cause of "works on my machine".
- **Security**: production is not listed on purpose. Secrets come from the
  environment or a vault, never from the repository. The old `env.sh` in this
  repository is an example of what goes wrong: it was committed with a
  password and a token, and git history keeps them even after deletion.

## Service layer (framework/utility/rating-service.js)

- **Why**: every API call is written once, with its checks and metrics, and
  reused by many tests (DRY). A changed endpoint is fixed in one place.
- **When not to**: a handful of scripts, or a test that calls one URL.
- **Advantages**: consistent checks and metrics per API, readable tests.
- **Disadvantages**: indirection; over-abstracting makes simple scripts hard
  to follow for beginners.
- **Performance impact**: none worth measuring, unless the layer pulls in big
  libraries (loaded once per VU).

## Thresholds as quality gates (lessons 11, 19, framework)

- **Why**: NFRs become executable; CI fails the build on a regression
  instead of someone reading a report next week.
- **When not to**: exploratory or breakpoint tests where you want to see
  where things break (use `abortOnFail` there instead of a gate).
- **Trade-off**: thresholds that are too strict on noisy environments create
  flaky pipelines; agree on limits with the business and measure on stable
  hardware.

## Scenarios and arrival-rate executors (lessons 12, 15, 19)

- **Why**: model real traffic per journey, avoid coordinated omission, state
  requirements in requests per second like the business does.
- **When not to**: simple smoke tests, where `vus` + `duration` is clearer.
- **Scalability**: arrival-rate tests need enough `maxVUs`; plan generator
  capacity from expected response times.

## Postman conversion (postman/)

- **Why**: reuse what developers already maintain; quick first script.
- **When not to**: high-load or long tests (bundled libraries per VU), or
  when the collection is not maintained.
- **Maintainability**: generated code is regenerated, not edited; put fixes
  in the collection (pre-request scripts), as this repository does.

## Reporting and observability (lessons 20, 99)

- **Why**: stakeholders read dashboards, not console output; trends across
  releases show slow regressions.
- **Trade-off**: InfluxDB/Grafana are more infrastructure to run; the HTML
  export and JUnit files are enough for many teams.
- **Security**: dashboards may show internal URLs and data volumes; the
  anonymous-admin Grafana in `docker-compose.yml` is for a local laptop only.

## Performance tests in CI/CD

- **Why**: catch regressions when they are cheap to fix.
- **When not to**: full-scale stress or soak tests on shared CI runners -
  the hardware is unknown and noisy. Run those on dedicated runners or in the
  cloud, on a schedule.
- **Maintainability**: keep pipeline logic small (this repo: one script,
  `scripts/smoke.sh`, used by every CI system).

## Browser tests (lesson 21)

- **Why**: measure what users see (Web Vitals) while the backend is under load.
- **When not to**: as the main source of load - browser VUs are expensive.
- **Security**: running Chrome without its sandbox is acceptable only on
  throw-away CI machines.
