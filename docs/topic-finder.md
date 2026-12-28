# Find a topic

Every topic in this repository, and where it is.

## Write a test

| I want to... | Look at |
| --- | --- |
| a first script, users and duration | [01](../tests/01-first-script.js), [02](../tests/02-options.js) |
| ramp users up and down | [03](../tests/03-ramp-up-down.js) |
| POST, DELETE, JSON and form bodies | [04](../tests/04-post-and-delete.js), [10](../tests/10-post-json-body.js) |
| check an answer, read JSON | [05](../tests/05-checks.js), [07](../tests/07-http-get-simple-json.js), [08](../tests/08-http-get-parse-array.js) |
| test data from CSV or JSON files | [09](../tests/09-data-driven.js) |
| send requests at the same time (`http.batch`) | [29](../tests/29-http-params.js), [32](../tests/32-page-load.js) |
| load a page with all its files | [32](../tests/32-page-load.js) |
| take a value from one answer and use it in the next (correlation) | [27](../tests/27-correlation.js) |
| cookies and sessions | [26](../tests/26-cookies-and-sessions.js) |
| log in: Basic auth, tokens, once or per user | [28](../tests/28-authentication.js), [13](../tests/13-test-life-cycle.js) |
| uploads, downloads, timeouts, every method | [29](../tests/29-http-params.js) |

## Measure and decide

| I want to... | Look at |
| --- | --- |
| my own metrics | [06](../tests/06-rate-and-trend.js), [17](../tests/17-counter.js), [31](../tests/31-custom-metrics.js) |
| pass or fail with thresholds | [05b](../tests/05b-rate-threshold.js), [11](../tests/11-threshold.js) |
| groups and tags | [15b](../tests/15b-groups-and-tags.js) |

## Shape the load

| I want to... | Look at |
| --- | --- |
| scenarios and executors | [12](../tests/12-scenarios-executors.js) |
| a fixed number of requests per second | [15](../tests/15-fixed-rps.js) |
| change the load by hand while the test runs | [30](../tests/30-externally-controlled.js) |
| smoke, load, stress, spike, soak | [19](../tests/19-test-types.js) |
| run several scripts one after the other | [smoke.sh](../scripts/smoke.sh) |
| run several flows at the same time | [12](../tests/12-scenarios-executors.js): one scenario per flow, each with its own `exec` |

## Beyond HTTP

| I want to... | Look at |
| --- | --- |
| a real browser | [21](../tests/21-browser.js) |
| WebSockets, gRPC | [23](../tests/23-websockets.js), [24](../tests/24-grpc.js) |
| TypeScript | [22](../tests/22-typescript.ts) |
| a Postman collection as a k6 test | [postman](../postman/README.md) |

## Report and run elsewhere

| I want to... | Look at |
| --- | --- |
| HTML, JSON and JUnit reports | [20](../tests/20-reports.js) |
| Grafana with Prometheus or InfluxDB | [25](../tests/25-prometheus.js), [99](../tests/99-influxdb.js) |
| GitHub, GitLab, Jenkins | [ci-cd.md](ci-cd.md) |
| run from another region: Grafana Cloud | [14](../tests/14-cloud-load-zones.js) |
| run from another region: a container on AWS | [ci-cd.md](ci-cd.md#from-another-region-a-container-in-the-cloud) |
| choose the machine that makes the load | [runner-sizing.md](runner-sizing.md) |
| build a framework | [framework](../framework/tests/rating.js) |
