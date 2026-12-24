/*
Lesson 17 - Counter

A Counter adds up numbers:  my_counter.add(1); my_counter.add(2) -> 3

Real-life example - retry an API that is not ready yet:
  Requirement: GET /users must return 200. It may need a moment, so
  call it, and if the status is not 200 wait 1 second and try again,
  at most 5 times. Count every retry so you can report "how often did
  the API need a retry?".

The API here is simulated: /api/status/{code} returns whatever status we
ask for. Each iteration picks the attempt on which the API is "ready"
(1 to 4); before that it answers 503 (Service Unavailable).

Why this changed (2026):
- The old loop retried when the status was NOT 404 while its message said
  "not 200" - the logic and the log disagreed. It now retries on non-200.
- break replaces "retries = 0" to leave the loop (clearer intent).
- mocky.io replaced by local QuickPizza.
*/

import http from "k6/http";
import { sleep } from "k6";
import { Counter } from "k6/metrics";
import { url } from "../env.js";

const retryCounter = new Counter("my_counter");

export const options = {
  vus: 2,
  iterations: 6,
};

// Simulate an API that needs a moment: 503 until the "ready" attempt, then 200.
const slowToStartApi = (attempt, readyOnAttempt) => url(`/api/status/${attempt < readyOnAttempt ? 503 : 200}`);

export default function () {
  const readyOnAttempt = 1 + Math.floor(Math.random() * 4); // 1, 2, 3 or 4
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = http.get(slowToStartApi(attempt, readyOnAttempt), { tags: { name: "GET flaky users" } });
    if (response.status === 200) {
      break; // success - stop retrying
    }
    console.log(`status ${response.status}, not 200 - sleeping 1 second, attempt ${attempt} of 5`);
    retryCounter.add(1);
    sleep(1);
  }
}

/*
Note the "name" tag above: every URL we build is different, and without a
name tag each one would become its own entry in the results.

Problem with a Counter here: it is the TOTAL over all VUs and iterations
(my_counter...: 7). It cannot tell you "the worst iteration needed 5
attempts". For that use a Trend - see lesson 18.
*/
