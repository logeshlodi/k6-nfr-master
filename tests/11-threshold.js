/*
Lesson 11 - Thresholds: pass/fail criteria for the whole test

Typical non-functional requirements (NFRs):
  - The system produces less than 1% errors
  - 95% of requests finish below 200 ms
  - 99% of requests finish below 400 ms

Thresholds turn those sentences into code. k6 evaluates them at the end
(and during the run), marks each one ✓ or ✗, and exits with code 99 when
any of them is crossed - so CI can block a release.

Why this changed (2026):
- Bug fix: the old thresholds were "p(95)<001" and "p(99)<001" (1 ms) while
  the comment promised 200 ms / 400 ms. They now match the requirement.
  Want to see a red run? Set p(95)<1 and run again.
- New: http_req_failed and checks are built-in metrics, so you no longer
  need a custom Rate for the common case.
- Metric names should not contain spaces: "failed requests" became
  "failed_requests" (easier to filter in Grafana/Prometheus).
- abortOnFail stops a long test early once the error budget is gone.
- mocky.io replaced by local QuickPizza.

Debug tip: k6 run --http-debug=full tests/11-threshold.js prints every
request and response (headers and body).
*/

import http from "k6/http";
import { check } from "k6";
import { Rate } from "k6/metrics";
import { url } from "../env.js";

const failureRate = new Rate("failed_requests");

export const options = {
  thresholds: {
    failed_requests: ["rate<0.01"], // custom Rate - less than 1% failed
    http_req_failed: ["rate<0.01"], // built-in equivalent
    http_req_duration: ["p(95)<200", "p(99)<400"],
    checks: [{ threshold: "rate>0.99", abortOnFail: true, delayAbortEval: "5s" }],
  },
};

export default function () {
  const response = http.get(url("/api/names"));

  failureRate.add(response.status !== 200); // true (1) when the status is not 200
  check(response, { "status is 200": (r) => r.status === 200 });
}
