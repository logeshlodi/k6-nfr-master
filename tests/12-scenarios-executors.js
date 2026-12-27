/*
Lesson 12 - Scenarios and executors

vus + duration (lesson 02) and stages (lesson 03) are shortcuts. Under the
hood k6 always runs "scenarios", and each scenario has an "executor" that
decides HOW iterations are scheduled:

  Closed model (VU based - a VU waits for its iteration before the next):
    shared-iterations    N iterations shared by all VUs (fastest VUs do more)
    per-vu-iterations    every VU runs exactly N iterations
    constant-vus         fixed number of VUs for a duration (= vus + duration)
    ramping-vus          VUs follow stages (= stages)

  Open model (arrival rate - new iterations start on a clock):
    constant-arrival-rate  fixed iterations per second
    ramping-arrival-rate   iterations per second follow stages

Use the open model when you know the TRAFFIC ("200 orders per minute"),
the closed model when you know the USERS ("50 people logged in"). Only
the open model keeps the load when the system slows down (lesson 15).

Several scenarios can run at the same time with different scripts (exec),
tags and start times - a "workload model" close to production traffic.

Run it:
  k6 run tests/12-scenarios-executors.js                       # mixed workload
  k6 run -e EXECUTOR=ramping-arrival-rate tests/12-scenarios-executors.js
  (EXECUTOR = any name from the list above)

New in the 2026 modernization (the lesson number was free).
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { DEMO_TOKEN, url } from "../env.js";

const single = {
  "shared-iterations": { executor: "shared-iterations", vus: 5, iterations: 20, maxDuration: "30s" },
  "per-vu-iterations": { executor: "per-vu-iterations", vus: 5, iterations: 4, maxDuration: "30s" },
  "constant-vus": { executor: "constant-vus", vus: 5, duration: "10s" },
  "ramping-vus": {
    executor: "ramping-vus",
    startVUs: 0,
    stages: [
      { duration: "5s", target: 5 },
      { duration: "5s", target: 0 },
    ],
  },
  "constant-arrival-rate": {
    executor: "constant-arrival-rate",
    rate: 10,
    timeUnit: "1s",
    duration: "10s",
    preAllocatedVUs: 5,
    maxVUs: 20,
  },
  "ramping-arrival-rate": {
    executor: "ramping-arrival-rate",
    startRate: 1,
    timeUnit: "1s",
    preAllocatedVUs: 5,
    maxVUs: 20,
    stages: [
      { duration: "5s", target: 10 }, // from 1 to 10 iterations per second
      { duration: "5s", target: 0 },
    ],
  },
};

// Mixed workload: people browsing AND people asking for a recommendation, at the same time.
const mixedWorkload = {
  browsers: {
    executor: "constant-vus",
    exec: "browse", // runs the exported browse() instead of default
    vus: 3,
    duration: "10s",
    tags: { flow: "browse" },
  },
  recommendations: {
    executor: "constant-arrival-rate",
    exec: "recommend",
    rate: 2,
    timeUnit: "1s",
    duration: "8s",
    startTime: "2s", // starts 2 seconds after the browsers
    preAllocatedVUs: 2,
    maxVUs: 10,
    tags: { flow: "recommend" },
  },
};

const executor = __ENV.EXECUTOR;
if (executor && !single[executor]) {
  throw new Error(`Unknown EXECUTOR "${executor}". Use one of: ${Object.keys(single).join(", ")}`);
}

export const options = {
  scenarios: executor ? { [executor.replace(/-/g, "_")]: { ...single[executor], exec: "browse" } } : mixedWorkload,
  thresholds: {
    // one threshold per flow, thanks to the scenario tags
    "http_req_duration{flow:browse}": ["p(95)<300"],
    "http_req_duration{flow:recommend}": ["p(95)<500"],
    checks: ["rate>0.99"],
  },
};

export function browse() {
  const response = http.get(url("/api/quotes"));
  check(response, { "quotes status is 200": (r) => r.status === 200 });
  sleep(1);
}

export function recommend() {
  const response = http.post(url("/api/pizza"), JSON.stringify({ maxCaloriesPerSlice: 1000 }), {
    headers: { "Content-Type": "application/json", Authorization: `token ${DEMO_TOKEN}` },
  });
  check(response, { "recommendation status is 200": (r) => r.status === 200 });
}

// default is used when you override the scenarios from the command line (for example --vus 2 --duration 3s)
export default browse;
