# Interview preparation - performance testing with k6

Questions are grouped by the lessons they belong to, from beginner to
advanced. Answers are short on purpose: say the idea in two or three
sentences, then give an example from your own project. Each section ends
with real enterprise scenarios and common mistakes.

---

## How to explain this repo in an interview

**Two-minute answer**

"This is my k6 performance-testing repo. I wrote the first lessons in 2022
while following the CtrlAltSkills k6 course, and modernized the repo in
December 2026. It is a learning repo, not results from a real system. The
stack is k6 1.8.3, with Grafana's QuickPizza demo app 0.15.32 as the system
under test, running locally in Docker. InfluxDB, Prometheus and Grafana run
in the same compose file for dashboards. Nothing on the internet is load
tested. The layout has numbered lessons in `tests/`, one idea per file, from
a five-line script to scenarios, thresholds, custom metrics, WebSockets,
gRPC and a browser test. `framework/` is a small reusable framework, and
`postman/` converts a Postman collection to k6. Locally I run
`docker compose up -d` and then `k6 run` on a lesson. In GitHub Actions a smoke job
runs every lesson for a few seconds against QuickPizza as a service
container, a second job runs one lesson in the official `grafana/k6` image,
and a third checks that results reach InfluxDB and Prometheus. It shows that
I treat NFRs as pass/fail gates, not just graphs."

**Design choices and why**

- **A local target only** (`docker-compose.yml`, `env.js`): every lesson
  hits QuickPizza on localhost, so no one else's system is load tested. The
  trade-off is that the numbers say nothing about a real production system.
- **Layers in the framework** (`framework/test-data/test-data.js`,
  `framework/utility/rating-service.js`, `framework/tests/rating.js`):
  where, how much, how to call each API, and what a user does are separate
  files. For a two-request test this is overkill, as
  `docs/enterprise-notes.md` says.
- **Thresholds as gates** (`tests/11-threshold.js`): a breached threshold
  makes k6 exit with 99, so CI fails without anyone reading a graph.
- **A smoke wrapper** (`scripts/smoke.sh`): k6 exits with 0 even when a
  script throws inside the default function, so the wrapper also fails when
  k6 logs an error or a check fails.
- **No secrets in the repo** (`env.example.sh`, `.env.example`): runtime
  values come from a copied file or the environment, and the framework sends
  the token in a header, not the URL.

**One problem I solved**

- **Situation:** in the old `tests/11-threshold.js` the thresholds were 1 ms
  (`p(95)<001`) while the lesson promised 200 and 400 ms, and one metric
  name had a space in it.
- **Task:** make the lesson a real NFR gate that passes or fails for the
  right reason.
- **Action:** I set the thresholds to real values on k6's built-in metrics,
  renamed the metric and added `abortOnFail`.
- **Result:** the validation report lists the lesson passing locally and in
  CI. The same review fixed bugs such as `Trend()` without `new` and an
  empty `catch` that hid every failure (`docs/migration-notes.md`).

**Follow-up questions to expect**

- *Closed or open workload model?* VU-based executors wait for each
  iteration; arrival-rate executors start iterations at a fixed rate, which
  is closer to real traffic (`tests/12-scenarios-executors.js`,
  `tests/15-fixed-rps.js`).
- *How do you pass data from one request to the next?* Correlation: extract
  it from JSON, a cookie, a header or HTML (`tests/27-correlation.js`).
- *Does k6 fail the run when a script throws?* No, it logs the error and
  carries on with exit code 0. That is why `scripts/smoke.sh` also fails on
  logged errors and failed checks.
- *Can you trust load numbers from a CI runner?* No. Shared runners are
  noisy, so CI here is a smoke check, not a benchmark.
- *How do you see results live?* Stream with `--out influxdb` (lesson 99) or
  Prometheus remote write (lesson 25) and look at Grafana.

**If they ask what you would improve**

- Add ESLint and `@types/k6` type checks to CI.
- Compare results between runs to catch performance regressions
  automatically.
- Distributed runs with the k6 Operator on Kubernetes.

---

## 1. Performance testing basics (lessons 01-03)

**Beginner**

- **What is a virtual user (VU)?** A simulated user that runs the script's
  default function in a loop. Each VU has its own JavaScript runtime and
  cookie jar; VUs do not share memory.
- **What is an iteration?** One complete run of the default function by one VU.
- **What are functional vs non-functional requirements?** Functional: what the
  system does (a login works). Non-functional (NFR): how well it does it
  (login answers in under 300 ms for 500 concurrent users).
- **What do `--vus` and `--duration` do?** Start that many VUs and keep them
  looping for that long. Command-line flags override `options` in the script.

**Intermediate**

- **Why add `sleep()`?** Real users pause between actions (think time).
  Without it each VU fires requests as fast as possible, which tells you how
  fast one loop can go, not how the system behaves with N people.
- **What are stages?** A list of `{duration, target}` steps that ramp the VU
  count up and down (a `ramping-vus` executor under the hood).
- **Which built-in metrics do you look at first?** `http_req_duration`
  (percentiles, not the average), `http_req_failed`, `http_reqs` (throughput),
  `iterations`, and `checks`.

**Advanced**

- **Why is the average a bad metric?** It hides the slow tail. 95% of users
  can be fast while 5% wait 10 seconds; p(95) and p(99) show that, the average
  does not. Report percentiles together with throughput and error rate.
- **How is `http_req_duration` made up?** `sending + waiting + receiving`.
  `waiting` is time to first byte (server think time). `blocked`,
  `connecting` and `tls_handshaking` happen before and are not included.

**Common mistakes**: load testing a site you do not own; no think time;
reporting averages; running 1000 VUs before 1 VU works.

---

## 2. Checks, thresholds and custom metrics (lessons 05-06, 11, 17-18)

**Beginner**

- **Check vs assert?** A check records pass/fail and the test continues. An
  assert in a unit-test framework stops the test. A failed check alone does
  not fail a k6 run.
- **What is a threshold?** A pass/fail rule on a metric, for example
  `http_req_duration: ["p(95)<200"]`. If crossed, k6 exits with code 99.

**Intermediate**

- **How do you fail a run when checks fail?** A threshold on the built-in
  `checks` metric (`checks: ["rate>0.99"]`), or a custom `Rate` that you add
  `!checkResult` to.
- **The four custom metric types?** Counter (sum), Gauge (last value), Rate
  (share of true), Trend (statistics: min/avg/med/max/percentiles).
- **When do you use a Trend per API?** When one script calls several APIs and
  you need each one's timing. A tag such as `name` is the lighter alternative.
- **What does `abortOnFail` do?** Stops the test as soon as the threshold is
  crossed, so a broken system does not get hammered for an hour.

**Advanced**

- **Why might a Counter mislead you for retries?** It is a global total over
  all VUs and iterations. "Worst case attempts per iteration" needs a Trend
  (lesson 18).
- **Thresholds on sub-metrics?** `"http_req_duration{name:GET /api/ratings/{id}}": ["p(95)<300"]`
  filters by tag. Tag values must match exactly, or the threshold silently
  has no data.

**Enterprise scenario**: product asks "is release 4.2 faster than 4.1?". You
run the same script and data against both, compare p(95)/p(99) per endpoint
and error rates at the same arrival rate, and store the JSON summaries so the
comparison is repeatable.

**Common mistakes**: thresholds that can never fail (wrong tag, wrong metric
name, `p(95)<001`); only checking status codes, not the body.

---

## 3. Scenarios, executors and workload models (lessons 12, 15, 19)

**Beginner**

- **What is a scenario?** A named block of load with its own executor, VUs or
  rate, timing, tags and function to run (`exec`).
- **Name the executors.** shared-iterations, per-vu-iterations, constant-vus,
  ramping-vus, constant-arrival-rate, ramping-arrival-rate (and
  externally-controlled).

**Intermediate**

- **Open vs closed model?** Closed (VU-based): a VU waits for its iteration
  to finish before starting the next, so a slow system automatically gets
  less load. Open (arrival rate): iterations start on a clock regardless of
  response time, like real users who do not wait for each other.
- **What is coordinated omission?** The load generator slowing down together
  with the system under test, so the slowdown hides itself in the results.
  Arrival-rate executors avoid it.
- **Smoke, load, stress, spike, soak, breakpoint - what is each for?** See
  lesson 19: works at all / meets NFRs at normal load / degrades how under
  peak / survives sudden jumps / leaks over hours / where is the limit.

**Advanced**

- **How do you build a workload model?** From production data: requests per
  endpoint per minute at peak, user journeys and their mix, think times, data
  variety. Turn each journey into a scenario with its own arrival rate, then
  scale by the forecast.
- **`preAllocatedVUs` vs `maxVUs`?** VUs created before the start vs the
  ceiling k6 may grow to. If k6 needs more than `maxVUs` to keep the rate it
  warns "insufficient VUs" - a sign the system (or your think time) is slower
  than planned.

**Enterprise scenario**: "Black Friday is 5x a normal day." Run a load test
at 1x, a stress test at 5x, a spike to 5x in 30 seconds, and a soak at 1.5x
for 4 hours, all with arrival-rate scenarios per journey.

**Common mistakes**: using VU count as "users online" without think time;
stress testing before the load test passes; soak tests nobody watches.

---

## 4. Test life cycle, data and correlation (lessons 09, 13, 16)

**Beginner**

- **The four stages?** init (once per VU: imports, options, open files),
  setup (once: log in, create data), default (VU loop), teardown (once: clean up).
- **Where can you read files?** Only in the init stage with `open()`.

**Intermediate**

- **Why `SharedArray`?** One read-only copy of the data for all VUs instead
  of a copy per VU.
- **How do you give every iteration unique data?** `exec.scenario.iterationInTest`
  as an index, or unique values generated per iteration.
- **What is correlation?** Taking a dynamic value from one response (a token,
  an id, a CSRF value) and sending it in the next request.

- **`http.batch()` or several `http.get()` calls?** batch sends them at the same
  time, like the files of one page. Separate calls are steps a user does in turn.
- **How does k6 handle cookies?** Each VU has a cookie jar that stores and
  resends them; it is emptied before each iteration unless `noCookiesReset` is on.

**Advanced**

- **Why is setup data a copy?** setup's return value is serialized to JSON and
  given to every VU; functions and class instances do not survive.
- **How do you keep a big test from running out of data?** Size the data from
  the planned iterations, reuse data where the system allows it, or create
  it in setup; fail fast if the data runs out.

**Common mistakes**: HTTP calls in the init stage; one shared user for every
VU (session conflicts and unrealistic caching); hard-coded ids from a
recording.

---

## 5. Framework design (framework/, postman/)

**Beginner**

- **Why separate env, data, services and tests?** Each changes for a different
  reason. A URL change touches `env.js` only, a new API touches one service.

**Intermediate**

- **What does a service function do here?** Sends the request, records a
  check, the error rate and a Trend for that API, logs on failure, returns
  parsed data.
- **Why the `name` tag on requests with ids?** Without it every
  `/api/ratings/123` becomes its own metric series (high cardinality) and the
  summary is unreadable.
- **Postman to k6: when is it worth it?** For a quick start when developers
  already have collections. For large or long tests rewrite the flows in
  plain k6: the converter's bundled libraries cost memory per VU.

**Advanced**

- **How do you share code between many test repositories?** Publish modules
  (a small internal package or a git submodule), or use remote modules
  pinned by version; keep the dependency tree small because every VU loads it.
- **How do you keep tests environment independent?** No hard-coded hosts or
  secrets, everything through `__ENV`, environments listed in one file, and
  production deliberately excluded.

**Common mistakes**: logging every request (CPU cost at high load); swallowing
errors in empty `catch` blocks; tokens in URLs and in the repository.

---

## 6. Reports, observability and analysis (lessons 20, 25, 99)

**Beginner**

- **Where do results go?** Console summary by default; files with
  `handleSummary`; streams with `--out` (InfluxDB, Prometheus, JSON, CSV,
  Grafana Cloud).

**Intermediate**

- **Why stream to Grafana?** Live view during long tests, history across runs,
  and the chance to put load metrics next to server metrics (CPU, DB, GC).
- **Why JUnit XML?** CI systems display it as test results and can gate a
  pipeline on it.
- **InfluxDB or Prometheus for k6 results?** Use what the team already runs.
  Prometheus remote write (`-o experimental-prometheus-rw`) puts k6 metrics
  next to the services' own scraped metrics; trends arrive as chosen
  statistics (`K6_PROMETHEUS_RW_TREND_STATS`) or as native histograms.
- **Why do tags matter more with Prometheus?** Every tag becomes a label, and
  every new label value is a new time series. A user id or a raw URL with ids
  in it can create thousands of series; use the `name` tag instead.

**Advanced**

- **Response times rose - how do you find the cause?** Correlate the k6 time
  line with server metrics: CPU and memory, database slow queries and
  connection pools, thread pools, GC pauses, downstream latency, error logs
  (use a correlation id or trace id from the response). Check the load
  generator first, so you do not chase your own bottleneck.
- **How do you report a performance defect?** The scenario and load, the
  threshold that was crossed, percentiles over time, the point where it
  started, server evidence, and steps to reproduce.

---

## 7. CI/CD and environments (.github/workflows, .gitlab-ci.yml)

**Intermediate**

- **What runs in a pipeline?** A short smoke or load test on every merge to
  catch regressions early; longer stress and soak tests on a schedule or
  before releases on a production-like environment.
- **How does k6 fail a pipeline?** Exit code 99 when thresholds are crossed.
- **Where do secrets go?** Masked CI variables or a secret manager, read
  through `__ENV`; never in the repository.

**Advanced**

- **Why not run full load tests on shared CI runners?** Unknown and noisy
  hardware makes the numbers unreliable. Use dedicated runners, the cloud
  service, or treat shared-runner results as smoke only.

---

## 8. WebSockets and gRPC (lessons 23, 24)

**Beginner**

- **How is a WebSocket test different from an HTTP test?** The connection
  stays open and either side sends messages at any time. You measure
  connection time (`ws_connecting`), session length, message counts and the
  round trip of your own messages, which needs an id in each message.
- **What is gRPC?** Remote calls over HTTP/2 with binary Protocol Buffers
  messages, described by a `.proto` file. Common between microservices.

**Intermediate**

- **Why not use sleep() in a WebSocket test?** k6/websockets is event driven;
  `sleep()` blocks the event loop, so messages are not handled. Use
  `setTimeout`, and always end with `close()`, or the iteration hangs.
- **Where does a gRPC test get the contract?** From a `.proto` file loaded in
  the init context, or from server reflection at connect time. Reflection is
  handy for test services; production servers often turn it off.
- **What does "success" mean in gRPC?** A gRPC status code (`OK` = 0), not an
  HTTP status: the HTTP status of a failed gRPC call is often still 200.

**Advanced**

- **How would you load test a chat or live-price feature?** Model connected
  users (long sessions), message rate per user and the fan-out (one message
  to N users); measure delivery latency end to end, and watch server
  connections and memory as sessions grow, not just messages per second.
- **Why connect once per VU in a gRPC test?** A real client keeps one HTTP/2
  connection and sends many calls over it; reconnecting every call measures
  TLS and connection setup instead of the service.

## 9. Cloud, distributed and browser testing (lessons 14, 21)

- **Why distribute load across regions?** To include real network distance
  and test CDNs / geo-routing; per-zone thresholds show regional problems.
- **How do you scale beyond one machine?** `--execution-segment` on several
  machines, Grafana Cloud k6, or the k6 Operator on Kubernetes.
- **Protocol vs browser tests?** Protocol: cheap, high load, server focus.
  Browser: expensive, few VUs, measures what users see (Web Vitals: LCP, CLS,
  INP). Combine them in a hybrid test.

---

## Frequently asked questions

- **k6 vs JMeter?** k6: scripts as code (JavaScript/TypeScript), small resource
  use per VU, easy CI and Git workflow. JMeter: GUI, huge plugin ecosystem,
  many protocols out of the box, heavier per thread. Choose by team skills
  and protocols.
- **k6 vs Gatling?** Both code-first. Gatling uses Scala/Java/Kotlin DSLs,
  k6 JavaScript. Both have open-model executors and good reports.
- **Is k6 running Node.js?** No. k6 is written in Go and runs JavaScript in
  its own engine (Sobek). Node.js modules that need Node APIs do not work.
- **Can k6 test databases or message queues?** Through xk6 extensions (SQL,
  Kafka, Redis ...) built into a custom k6 binary.

## Best practices

Start with a smoke test; express NFRs as thresholds; use percentiles; use
realistic data, think time and workload mix; prefer arrival-rate executors
for throughput requirements; tag requests; watch the load generator; keep
secrets out of code; store results so runs can be compared; test only with
permission.

## Trade-offs and performance considerations

- More VUs per machine means less cost but more risk that the generator, not
  the system, limits the result.
- Detailed logging and many tags help debugging but cost CPU and create many
  metric series.
- Browser VUs show user experience but cost ~10-100x the resources of HTTP VUs.
- Long soak tests find leaks but occupy environments for hours.

## Official documentation

- k6 documentation: <https://grafana.com/docs/k6/latest/>
- Scenarios and executors: <https://grafana.com/docs/k6/latest/using-k6/scenarios/>
- Thresholds: <https://grafana.com/docs/k6/latest/using-k6/thresholds/>
- Metrics reference: <https://grafana.com/docs/k6/latest/using-k6/metrics/reference/>
- Test types: <https://grafana.com/docs/k6/latest/testing-guides/test-types/>
- Browser module: <https://grafana.com/docs/k6/latest/using-k6-browser/>
- WebSockets module: <https://grafana.com/docs/k6/latest/javascript-api/k6-websockets/>
- gRPC module: <https://grafana.com/docs/k6/latest/javascript-api/k6-net-grpc/>
- Prometheus remote write output: <https://grafana.com/docs/k6/latest/results-output/real-time/prometheus-remote-write/>
- QuickPizza: <https://github.com/grafana/quickpizza>
