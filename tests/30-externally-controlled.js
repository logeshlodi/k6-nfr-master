/*
Lesson 30 - The externally-controlled executor: change the load while the test runs

Lesson 12 showed six executors. The seventh, externally-controlled, starts
with a few VUs and then waits for YOU: while the test runs, k6's REST API
(and the k6 command line, which calls it) can add or remove VUs, pause and
resume the test. Use it to explore a system by hand ("what happens at 20
users? at 50?") before you write a fixed profile.

In one terminal:
  k6 run --address localhost:6565 tests/30-externally-controlled.js
In a second terminal, while it runs:
  k6 status                         # running, paused, current VUs
  k6 scale --vus 4                  # up to maxVUs
  k6 pause
  k6 resume
  k6 stop                           # end the test early

CI does exactly this in its own step (see .github/workflows/ci.yml).
smoke.sh runs this file with --vus/--duration like every lesson, which
replaces the scenario, so the script also works as a plain test.

New in December 2026 (coverage round).
*/

import http from "k6/http";
import { check, sleep } from "k6";
import exec from "k6/execution";
import { Gauge } from "k6/metrics";
import { url } from "../env.js";

// Gauge: the latest value, here how many VUs were active when an iteration ran.
const activeVUs = new Gauge("active_vus_seen");

export const options = {
  scenarios: {
    by_hand: {
      executor: "externally-controlled",
      vus: 1, // VUs at the start
      maxVUs: 5, // the most "k6 scale" may ask for
      duration: "20s", // the test ends after this even if nobody stops it
    },
  },
  thresholds: {
    checks: ["rate==1.0"],
    http_req_duration: ["p(95)<500"],
  },
};

export default function () {
  activeVUs.add(exec.instance.vusActive);
  const res = http.get(url("/api/quotes"));
  check(res, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}
