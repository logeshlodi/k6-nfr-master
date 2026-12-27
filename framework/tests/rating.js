/*
Framework test - a create / get / delete workflow on one API

A small framework keeps every part in its own place:
  env.js                            - environments and URLs (no secrets)
  framework/test-data/test-data.js  - load settings and test data
  framework/utility/*-service.js    - one reusable function per API
  framework/tests/*.js              - the test: options + life cycle + workflow

Run it:
  docker compose up -d                       # start QuickPizza
  k6 run framework/tests/rating.js
  VUS=10 DURATION=30s k6 run framework/tests/rating.js
  k6 run -e ENVIRONMENT=int framework/tests/rating.js
  k6 run -e DEBUG=true --vus 1 --iterations 1 framework/tests/rating.js   # verbose logs

Why this changed (2026):
- The workflow tested Moodle courses on 127.0.0.1:83, which only existed on
  the course author's machine, with tokens read from a committed env.sh.
  It now tests QuickPizza ratings, so anyone can run it.
- setup() (lowercase) - the old setUp() was never called by k6.
- The token is created once in setup() by signing up a throw-away user,
  instead of sharing one hard-coded token for int/dev/prod.
- If create fails, the iteration stops cleanly instead of crashing on
  responseBody[0].id, and the error is no longer swallowed by an empty
  catch that only printed "error occurs in execution".
- Thresholds make the run fail in CI when the APIs are slow or failing.
*/

// 1 - imports
import * as ratingService from "../utility/rating-service.js";
import * as testData from "../test-data/test-data.js";
import { BASE_URL, ENVIRONMENT } from "../../env.js";

// 2 - options: load comes from test data (shared by all tests), not hard-coded here
export const options = {
  vus: testData.VUS,
  duration: testData.DURATION,
  // If teardown hangs (a bug, a slow clean-up call), give up after 20 seconds.
  teardownTimeout: "20s",
  thresholds: {
    failure_rate: ["rate<0.01"],
    Trend_CreateRating: ["p(95)<500"],
    Trend_GetRating: ["p(95)<300"],
    Trend_DeleteRating: ["p(95)<300"],
  },
};

// 3 - init: runs once per VU. Each test runs on every environment without a code change.
console.log(`ENV=${ENVIRONMENT} BASE_URL=${BASE_URL}`);

// 4 - setup: once before the load. Get a token and share it with all VUs.
export function setup() {
  const token = ratingService.signUpAndLogin(testData.USER_PREFIX);
  return { token };
}

// 5 - default: the workflow every VU repeats
export default function (data) {
  const created = ratingService.createRating(data.token, testData.NEW_RATING);
  if (!created || !created.id) {
    return; // nothing to read or delete - the failed check is already recorded
  }

  ratingService.getRating(data.token, created.id);
  ratingService.deleteRating(data.token, created.id);
}

// 6 - teardown: clean-up after the load. Every rating was deleted in the
// workflow already, so there is nothing left to do here.
export function teardown() {}

/*
Tip: first make the script work with 1 VU and 1 iteration, THEN add load.
  k6 run --vus 1 --iterations 1 framework/tests/rating.js
*/
