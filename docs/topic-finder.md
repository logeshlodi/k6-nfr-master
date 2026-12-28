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
| send requests at the same time (`http.batch`) | [26](../tests/26-batch-and-cookies.js) |
| read a value from HTML and use it (correlation) | [26](../tests/26-batch-and-cookies.js) |
| cookies | [26](../tests/26-batch-and-cookies.js) |
| log in once and share the token | [13](../tests/13-test-life-cycle.js) |

## Measure and decide

| I want to... | Look at |
| --- | --- |
| my own metrics | [06](../tests/06-rate-and-trend.js), [17](../tests/17-counter.js) |
| pass or fail with thresholds | [05b](../tests/05b-rate-threshold.js), [11](../tests/11-threshold.js) |
| groups and tags | [15b](../tests/15b-groups-and-tags.js) |

## Shape the load

| I want to... | Look at |
| --- | --- |
| scenarios and executors | [12](../tests/12-scenarios-executors.js) |
| a fixed number of requests per second | [15](../tests/15-fixed-rps.js) |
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
