/*
Lesson 99 - Store results in InfluxDB and watch them live in Grafana

The end-of-test summary is fine for you, but stakeholders want graphs.
k6 can stream every metric to a time-series database while the test runs:

  k6 run tests/99-influxdb.js --out influxdb=http://localhost:8086/myk6database

InfluxDB stores the data, Grafana draws the dashboard. With CI/CD this
becomes a live view: developers push code -> unit tests pass -> the k6
test runs -> stakeholders watch the results in Grafana.

Local setup (Docker):
  docker compose --profile monitoring up -d
  - InfluxDB 1.8 on http://localhost:8086 (a 404 on "/" is normal - it has no web page)
  - Grafana on http://localhost:3000, add the InfluxDB data source
    URL http://influxdb:8086, database myk6database
  The database is created on the first k6 run if it does not exist yet.

Why this changed (2026):
- The file had only comments; it is now a small runnable script.
- k6's built-in --out influxdb supports InfluxDB 1.x. For InfluxDB 2.x use
  the xk6-output-influxdb extension, or send to Prometheus with
  --out experimental-prometheus-rw. The docker compose profile and a
  ready-made dashboard are covered in the reporting lesson.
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
  const res = http.get(url("/api/quotes"));
  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
