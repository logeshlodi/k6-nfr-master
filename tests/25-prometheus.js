/*
Lesson 25 - Send results to Prometheus and see them next to the server's own metrics

Lesson 99 streams results to InfluxDB. Many teams already run Prometheus
for their services, so the load test's numbers belong there too: then one
Grafana panel can show "k6 sent 200 requests per second" next to "the
service used 80% CPU" on the same time axis. That is how you find the cause
of a slow p(95), not just the symptom.

k6 has a built-in output for it, Prometheus remote write:

  K6_PROMETHEUS_RW_SERVER_URL=http://localhost:9090/api/v1/write \
  K6_PROMETHEUS_RW_TREND_STATS="p(95),p(99),avg,max" \
  k6 run -o experimental-prometheus-rw tests/25-prometheus.js

How the numbers arrive (and what to query in Grafana or Prometheus):
- Counters become *_total:   k6_http_reqs_total, k6_iterations_total
- Rates become *_rate:       k6_checks_rate, k6_http_req_failed_rate
- Gauges keep their name:    k6_vus
- Trends are summaries: one series per statistic in K6_PROMETHEUS_RW_TREND_STATS,
  e.g. k6_http_req_duration_p95. (Or set K6_PROMETHEUS_RW_TREND_AS_NATIVE_HISTOGRAM=true,
  which needs Prometheus started with native histograms on.)
- Every tag becomes a label. testid below is a tag on every metric, so one
  run can be told apart from the next: k6_http_reqs_total{testid="..."}.
- k6 pushes every 5 seconds (K6_PROMETHEUS_RW_PUSH_INTERVAL), so a very short
  run may only show one point.

Local setup (Docker):
  docker compose --profile monitoring up -d
  - Prometheus on http://localhost:9090, started with the remote-write receiver on.
    It also scrapes QuickPizza's own /metrics, so the server side is there too.
  - Grafana on http://localhost:3000 with a Prometheus data source already added.
  Try in Prometheus: rate(k6_http_reqs_total[1m]) and k6_http_req_duration_p95

Keep label values few: a tag with a new value per request (a user id, a full
URL with an id in it) makes a new time series each time and can overload
Prometheus. Use the name tag or URL grouping, as lesson 15b shows.

New in this repository (2026), idea from the bookmarked isItObservable/k6
project (k6 + Prometheus + Grafana), written fresh for this repo.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { url } from "../env.js";

// One id per run, so this run's series are easy to find among earlier ones.
const TEST_ID = __ENV.TEST_ID || `lesson25-${new Date().toISOString().slice(0, 19)}`;

export const options = {
  vus: 5,
  duration: "30s",
  // These tags go on every metric of the run, so they become Prometheus labels.
  tags: { testid: TEST_ID, team: "learning" },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{name:quotes}": ["p(95)<300"],
  },
};

export default function () {
  // The name tag keeps one label value per endpoint, however many ids a URL could have.
  const quotes = http.get(url("/api/quotes"), { tags: { name: "quotes" } });
  check(quotes, { "quotes: status is 200": (r) => r.status === 200 });

  const names = http.get(url("/api/names"), { tags: { name: "names" } });
  check(names, { "names: status is 200": (r) => r.status === 200 });

  sleep(1);
}
