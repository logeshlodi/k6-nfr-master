/*
Lesson 15 - Control the request rate

  k6 run --vus 5 --duration 5s tests/15-fixed-rps.js

How many requests will that make? You cannot know: it depends on how fast
the API answers and how fast your machine is. Run it twice and the
"iterations" count changes (for example 122, then 144).

Often you need a fixed load instead, for example "5 requests per second":

  k6 run --vus 5 --duration 5s --rps 5 tests/15-fixed-rps.js
  -> about 5 x 5 = 25 requests, every time

--rps is a global cap and still works, but the modern way is an
arrival-rate executor (shown below with -e MODE=rate):

  k6 run -e MODE=rate tests/15-fixed-rps.js

constant-arrival-rate starts a new iteration at a fixed rate, no matter how
slow the responses are. If the API slows down, k6 starts more VUs (up to
maxVUs) to keep the rate - and warns you when it cannot. With --rps or
plain VUs, a slow API silently lowers your load (the "coordinated
omission" problem), which hides exactly the slowdown you want to find.

Why this changed (2026): mocky.io replaced by local QuickPizza, and the
arrival-rate scenario added as the recommended approach.
*/

import http from "k6/http";
import { url } from "../env.js";

const rateScenario = {
  scenarios: {
    fixed_rate: {
      executor: "constant-arrival-rate",
      rate: 5, // 5 iterations ...
      timeUnit: "1s", // ... per second
      duration: "5s",
      preAllocatedVUs: 5,
      maxVUs: 20,
    },
  },
};

export const options = __ENV.MODE === "rate" ? rateScenario : {};

export default function () {
  http.get(url("/api/get"));
}
