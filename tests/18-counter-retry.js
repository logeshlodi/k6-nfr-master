/*
Lesson 18 - Counter vs Trend for retries

Counter = one global total. Trend = statistics over many values.
Record "attempts needed" for every iteration in a Trend and k6 tells you
the average and the worst case:

  GETAPI_MAX_RETRY_TREND.....: avg=2.4 min=1 med=2 max=4 p(90)=4 p(95)=4

max=4 means at least one iteration needed 4 attempts: the API did not
answer 200 for about 3 seconds. max=5 with a failed check would mean it
never answered 200 within the 5 attempts. That is data you can show developers
when you log a performance defect.

Why this changed (2026):
- Bug fix: "retries == 0" (a comparison) did nothing, so the loop never
  stopped on success. break leaves the loop.
- Bug fix: the attempt number was added to the Trend before every call,
  so one iteration added 1, 2, 3 ... Now each iteration adds one value:
  the number of attempts it needed.
- The retry logic is a reusable function (DRY) that other scripts can import.
- mocky.io replaced by a simulated API on local QuickPizza that answers 503
  until a random "ready" attempt (1 to 4), then 200.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { Counter, Trend } from "k6/metrics";
import { url } from "../env.js";

const retryCounter = new Counter("GetAPI_MAX_RETRY");
const attemptsTrend = new Trend("GETAPI_MAX_RETRY_TREND");

export const options = {
  vus: 2,
  iterations: 6,
};

// Retry a request until it returns the expected status, at most maxAttempts times.
// requestUrl is a function of the attempt number, so a test can change the URL per attempt.
export function getWithRetry(requestUrl, { expectedStatus = 200, maxAttempts = 5, waitSeconds = 1, name } = {}) {
  let response;
  let attempt = 1;
  for (; attempt <= maxAttempts; attempt++) {
    response = http.get(requestUrl(attempt), { tags: { name } });
    if (response.status === expectedStatus) {
      break;
    }
    retryCounter.add(1);
    console.log(`status ${response.status}, attempt ${attempt} of ${maxAttempts} VU=${__VU} ITER=${__ITER} - sleeping ${waitSeconds}s`);
    sleep(waitSeconds);
  }
  attemptsTrend.add(Math.min(attempt, maxAttempts));
  return response;
}

export default function () {
  const readyOnAttempt = 1 + Math.floor(Math.random() * 4); // 1, 2, 3 or 4
  const slowToStartApi = (attempt) => url(`/api/status/${attempt < readyOnAttempt ? 503 : 200}`);
  const response = getWithRetry(slowToStartApi, { name: "GET flaky users" });
  check(response, { "API returned 200 within 5 attempts": (r) => r.status === 200 });
}
