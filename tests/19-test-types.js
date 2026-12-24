/*
Lesson 19 - Types of performance tests, one script

The SCRIPT (what a user does) stays the same; the LOAD PROFILE changes:

  smoke      - 1-2 VUs, a minute. Does the script work at all? Run it first, always.
  load       - expected normal traffic (average day). Does it meet the NFRs?
  stress     - well above normal (peak day, sale, end of month). How does it degrade?
  spike      - a sudden jump (a push notification, a TV ad). Does it survive and recover?
  soak       - normal load for hours. Memory leaks, connection pools, log disks filling up.
  breakpoint - keep increasing until it breaks. Where is the limit? (capacity planning)

Run it:
  k6 run tests/19-test-types.js                    # smoke (default)
  k6 run -e TYPE=load tests/19-test-types.js
  k6 run -e TYPE=stress tests/19-test-types.js
  k6 run -e TYPE=spike tests/19-test-types.js
  k6 run -e TYPE=soak tests/19-test-types.js       # 1 hour - run it on purpose, not by accident
  k6 run -e TYPE=breakpoint tests/19-test-types.js # stops itself when errors or latency cross the limits

In the breakpoint profile maxVUs also limits the rate: each iteration
sleeps about 2 seconds, so 500 VUs can start at most ~250 iterations per
second. Raise maxVUs (and watch the load generator) to push further.

The numbers below are small so they run on a laptop. In a real project
they come from production traffic (analytics, access logs, APM) and the
business forecast - not from guessing.

New in the 2026 modernization.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { url } from "../env.js";

const profiles = {
  smoke: { vus: 2, duration: "30s" },
  load: {
    stages: [
      { duration: "1m", target: 20 }, // ramp up to normal traffic
      { duration: "3m", target: 20 }, // stay there
      { duration: "1m", target: 0 }, // ramp down
    ],
  },
  stress: {
    stages: [
      { duration: "1m", target: 20 },
      { duration: "2m", target: 60 }, // 3x normal
      { duration: "2m", target: 60 },
      { duration: "1m", target: 0 },
    ],
  },
  spike: {
    stages: [
      { duration: "10s", target: 5 },
      { duration: "10s", target: 100 }, // sudden jump
      { duration: "1m", target: 100 },
      { duration: "10s", target: 5 }, // does it recover?
      { duration: "1m", target: 5 },
      { duration: "10s", target: 0 },
    ],
  },
  soak: {
    stages: [
      { duration: "2m", target: 20 },
      { duration: "1h", target: 20 },
      { duration: "2m", target: 0 },
    ],
  },
  breakpoint: {
    scenarios: {
      breakpoint: {
        executor: "ramping-arrival-rate", // open model: keeps pushing even when the system slows down
        startRate: 10,
        timeUnit: "1s",
        preAllocatedVUs: 20,
        maxVUs: 500,
        stages: [{ duration: "10m", target: 2000 }],
      },
    },
  },
};

const type = __ENV.TYPE || "smoke";
if (!profiles[type]) {
  throw new Error(`Unknown TYPE "${type}". Use one of: ${Object.keys(profiles).join(", ")}`);
}

export const options = {
  ...profiles[type],
  tags: { test_type: type }, // every metric gets the tag - easy to compare runs in Grafana
  thresholds: {
    http_req_failed: [{ threshold: "rate<0.01", abortOnFail: type === "breakpoint" }],
    http_req_duration: [{ threshold: "p(95)<500", abortOnFail: type === "breakpoint" }],
  },
};

// The user journey: read quotes, then look at the pizza names.
export default function () {
  const quotes = http.get(url("/api/quotes"));
  check(quotes, { "quotes status is 200": (r) => r.status === 200 });
  sleep(1);

  const names = http.get(url("/api/names"));
  check(names, { "names status is 200": (r) => r.status === 200 });
  sleep(1);
}
