/*
Lesson 99 - Store results in InfluxDB and watch them live in Grafana

The end-of-test summary is fine for you, but stakeholders want graphs.
k6 can stream every metric to a time-series database while the test runs:

  k6 run tests/99-influxdb.js --out influxdb=http://k6:k6-local-pass@localhost:8086/myk6database

InfluxDB stores the data, Grafana draws the dashboard. With CI/CD this
becomes a live view: developers push code -> unit tests pass -> the k6
test runs -> stakeholders watch the results in Grafana.

Local setup (Docker):
  docker compose --profile monitoring up -d
  - InfluxDB 2 on http://localhost:8086 (its web UI: admin / k6-local-admin).
    k6's built-in --out influxdb speaks the InfluxDB 1 API, so the first start
    opens that API for database myk6database with the login k6 / k6-local-pass
    (monitoring/influxdb/01-v1-api.sh). The URL above carries that login.
  - Grafana on http://localhost:3000 with the InfluxDB data source already
    added (monitoring/grafana/provisioning). Import a ready-made k6
    dashboard: Dashboards > New > Import > ID 2587 ("k6 Load Testing Results").
  These logins are for a local learning machine only.

Why this changed (2026):
- The file had only comments; it is now a small runnable script.
- k6's built-in --out influxdb writes with the InfluxDB 1 API. InfluxDB 2
  still offers that API (a database-to-bucket mapping plus a 1.x login), so
  this lesson uses InfluxDB 2 without a custom k6 build. For the native
  InfluxDB 2 API use the xk6-output-influxdb extension, or send to
  Prometheus with --out experimental-prometheus-rw. File reports (HTML, JUnit, JSON) are
  in lesson 20.
- Grafana's default admin/admin login is for local learning only - change
  it before anyone else can reach the machine.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { url } from "../env.js";

export const options = {
  vus: 5,
  duration: "30s",
};

export default function () {
  const response = http.get(url("/api/quotes"));
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
