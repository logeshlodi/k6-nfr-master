# Learning roadmap

Each step has a goal, the files to read and run, and an exercise. Do the
exercise before moving on: changing a script and predicting the result is
how the concepts stick. Start QuickPizza first: `docker compose up -d`.

## Stage 1 - Foundations

**1. Installation and first script** - `tests/01-first-script.js`
Goal: install k6, run a script, read the summary.
Exercise: run with `--vus 10 --duration 10s`. How many iterations did you get?
Run it again - why is the number different?

**2. Options** - `tests/02-options.js`
Goal: configuration in the script; built-in metrics.
Exercise: override the options with `--vus 2`. Which wins, the flag or the script?

**3. Stages** - `tests/03-ramp-up-down.js`
Goal: ramp up and down; think time.
Exercise: remove `sleep(1)` and compare `http_reqs`. What does that tell you
about tests without think time?

**4. Requests with bodies** - `tests/04-post-and-delete.js`, `tests/10-post-json-body.js`
Goal: POST/DELETE, headers, JSON bodies, argument order.
Exercise: swap the body and params arguments and see what the server echoes.

## Stage 2 - Measuring

**5. Checks** - `tests/05-checks.js`
Exercise: make a check fail on purpose. Does the run fail? Why not?

**6. Rate and Trend** - `tests/05b-rate-threshold.js`, `tests/06-rate-and-trend.js`
Exercise: change the byte count in lesson 05b to 13 and watch the threshold
cross and the exit code (`echo $?`).

**7. Parsing responses** - `tests/07-http-get-simple-json.js`, `tests/08-http-get-parse-array.js`
Exercise: count the vegetarian ingredients and add a check on that number.

**8. Thresholds** - `tests/11-threshold.js`
Exercise: set `p(95)<1` and see the red run; then add a threshold only for
one URL using a `name` tag.

## Stage 3 - Modelling load

**9. Test data** - `tests/09-data-driven.js`
Exercise: add a row to `tests/data/ratings.csv` and pick rows at random instead.

**10. Scenarios and executors** - `tests/12-scenarios-executors.js`
Exercise: run every `-e EXECUTOR=...` and write one sentence about when you
would use each.

**11. Fixed request rate** - `tests/15-fixed-rps.js`
Exercise: compare `--rps 5` with `-e MODE=rate`. Explain coordinated omission
in your own words.

**12. Test types** - `tests/19-test-types.js`
Exercise: run `TYPE=spike` with the web dashboard open
(`K6_WEB_DASHBOARD=true`) and describe the shape of the response-time graph.

## Stage 4 - Structure and tooling

**13. Life cycle and overhead** - `tests/13-test-life-cycle.js`, `tests/16-overhead.js`
Exercise: move the login from `setup()` to the default function. What changes
in the number of requests?

**14. Groups and tags** - `tests/15b-groups-and-tags.js`, `tests/14-cloud-load-zones.js`
Exercise: add a third group with its own threshold.

**15. Counter vs Trend, retries** - `tests/17-counter.js`, `tests/18-counter-retry.js`
Exercise: make the API need up to 6 attempts and read the Trend's max.

**16. Framework** - `framework/`
Exercise: add `updateRating()` (PUT `/api/ratings/{id}`) to the service with
its own Trend and threshold.

**17. Postman** - `postman/`
Exercise: add a "GET ALL RATINGS" request to the collection, convert, run.

## Stage 5 - Results and delivery

**18. Reports** - `tests/20-reports.js`
Exercise: open `results/junit.xml` and break a threshold to see a failure entry.

**19. Dashboards** - `tests/99-influxdb.js`
Exercise: `docker compose --profile monitoring up -d`, import Grafana
dashboard 2587, run lesson 19 with `TYPE=load` and `--out influxdb=...`.

**20. CI/CD** - `.github/workflows/ci.yml`, `.gitlab-ci.yml`, [ci-cd.md](ci-cd.md)
Exercise: fork the repo, break a lesson, open a pull request, watch CI fail.

**21. Cloud** - `tests/14-cloud-load-zones.js`
Exercise (optional, free account): run it in Grafana Cloud k6 against
`https://quickpizza.grafana.com` and compare the load zones.

**21b. Prometheus** - `tests/25-prometheus.js`
Goal: put the load test's numbers next to the service's own metrics.
Exercise: run it with `-o experimental-prometheus-rw` (see the file), then in
Prometheus graph `rate(k6_http_reqs_total[1m])` and `go_goroutines{job="quickpizza"}`
together. Add a tag with a new value per request and count the series it creates.

## Stage 6 - Beyond HTTP

**22. Browser** - `tests/21-browser.js`
Exercise: add a check on the LCP value and run with `K6_BROWSER_HEADLESS=false`.

**23. TypeScript** - `tests/22-typescript.ts`
Exercise: add a typed `getRating()` and break a field name on purpose.

**23b. WebSockets** - `tests/23-websockets.js`
Goal: test a connection that stays open, with events instead of answers.
Exercise: raise `MESSAGES` to 20 and `--vus` to 50, and watch `ws_round_trip`
grow with the broadcast. Then lower `WS_TIMEOUT_MS` to 1 and see the safety net.

**23c. gRPC** - `tests/24-grpc.js`
Goal: call a service by its contract and read gRPC status codes.
Exercise: run it with `-e PROTO=file`, then rename a field in
`tests/data/quickpizza.proto` and see what the server does with it.

## Stage 6b - Everything else a load test needs (added December 2026)

**23d. Cookies and sessions** - `tests/26-cookies-and-sessions.js`
Goal: keep a session the way a browser does.
Exercise: set `noCookiesReset: true` in the options and explain why the second
iteration of a VU no longer needs to log in.

**23e. Correlation** - `tests/27-correlation.js`
Goal: read ids, tokens and addresses from one answer and send them in the next.
Exercise: hard-code the rating id instead of extracting it and run with `--vus 2`.
Why do the checks fail?

**23f. Authentication** - `tests/28-authentication.js`
Goal: Basic auth, tokens, and where the login belongs.
Exercise: move the login into the default function and compare `http_reqs` and
`http_req_duration{name:login}`.

**23g. Request options** - `tests/29-http-params.js`
Goal: every method, uploads, binary answers, timeouts, expected statuses and `http.batch`.
Exercise: remove `responseCallback` from the 404 request and read `http_req_failed`.

**23h. Externally-controlled executor** - `tests/30-externally-controlled.js`
Goal: change the load by hand while the test runs.
Exercise: start it with `--address localhost:6565`, then `k6 scale --vus 5` and
watch `active_vus_seen` in the summary.

**23i. Custom metrics** - `tests/31-custom-metrics.js`
Goal: choose between Counter, Gauge, Rate and Trend.
Exercise: add a Counter for vegetarian pizzas only, with a threshold `count>0`.

**23j. Load a page** - `tests/32-page-load.js`
Goal: measure what a visitor waits for, the page and all its files.
Exercise: set `batchPerHost` to 1 and explain why the two trends are now alike.

## Stage 7 - Career

**24. Runner sizing** - [runner-sizing.md](runner-sizing.md)
**25. Enterprise trade-offs** - [enterprise-notes.md](enterprise-notes.md)
**26. Interview questions** - [interview-prep.md](interview-prep.md)
**27. Real-world project**: pick an API you are allowed to test at work, write
the NFRs with the product owner, and build a smoke, load and stress test with
this repository's structure.
