/*
Lesson 05-1 - Fail the test with a Rate and a threshold

Checks alone never fail a load test. Combine them with a custom Rate metric
and a threshold to define the pass/fail rule:

  "Fail the load test if 10% or more of the checks fail."
  1000 VUs call the API once = 1000 requests; at most 99 may fail.

When the rule is broken, k6 prints
  ERRO[...] thresholds on metrics 'errors' have been crossed
and exits with code 99 - that is what makes a CI pipeline go red.

Why we add !check: check() returns true when every condition passed, so
errorRate.add(!passed) adds 1 (an error) when the check failed.

Why this changed (2026): mocky.io replaced by /api/bytes/12 on local
QuickPizza (it returns exactly 12 bytes), and the unused Trend import
was removed.
*/

import http from "k6/http";
import { check } from "k6";
import { Rate } from "k6/metrics";
import { url } from "../env.js";

export const errorRate = new Rate("errors");

export const options = {
  thresholds: {
    errors: ["rate<0.1"], // less than 10% errors
  },
};

export default function () {
  const response = http.get(url("/api/bytes/12"));
  console.log(`response body length ${response.body.length} for VU=${__VU} ITER=${__ITER}`);

  const statusOk = check(response, { "status is 200": (r) => r.status === 200 });
  errorRate.add(!statusOk);

  // response.body is a string for text; /api/bytes returns binary, so ask k6
  // for the raw bytes to count them correctly.
  const raw = http.get(url("/api/bytes/12"), { responseType: "binary" });
  const sizeOk = check(raw, { "body is 12 bytes": (r) => r.body.byteLength === 12 });
  errorRate.add(!sizeOk);

  // Try it: change 12 to 13 above. Half of the checks fail (50% errors),
  // the threshold is crossed and k6 exits with code 99.
}
