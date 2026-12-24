/*
Lesson 13 - Test life cycle

1. init     - runs once per VU (plus once to read options). Imports,
              options, variables, open() of files. No HTTP calls here.
2. setup    - runs ONCE before the load starts. Good for log in, create
              test data. Whatever it returns is passed to default/teardown.
3. default  - the VU code, called again and again for the whole test.
              When it reaches its last line the iteration ends and the VU
              starts again. k6 clears the VU's cookies between iterations
              unless you set the option noCookiesReset: true.
4. teardown - runs ONCE after the load ends. Clean up test data.

Watch the counter in the output: every VU has its OWN copy of "counter"
(VUs do not share memory), so you see the same numbers in several VUs,
and teardown prints 1 because it runs in its own VU.

Why this changed (2026): setup() now does real work (log in once and share
the token) to show why the stage exists; data is returned as an object.
*/

import http from "k6/http";
import { check } from "k6";
import { url } from "../env.js";

// 1 - init
let counter = 1;

export const options = {
  vus: 3,
  duration: "3s",
};

// 2 - setup
export function setup() {
  console.log(`Inside setup - counter=${counter}`);
  const login = http.post(
    url("/api/users/token/login"),
    JSON.stringify({ username: "default", password: "12345678" }), // QuickPizza's public demo user
    { headers: { "Content-Type": "application/json" } }
  );
  check(login, { "login status is 200": (r) => r.status === 200 });
  return { token: login.json("token"), startedAt: new Date().toISOString() };
}

// 3 - default (VU code)
export default function (data) {
  console.log(`Inside default - counter=${counter} VU=${__VU} ITER=${__ITER} token received=${Boolean(data.token)}`);
  counter = counter + 1;
}

// 4 - teardown
export function teardown(data) {
  console.log(`Inside teardown - counter=${counter} test started at ${data.startedAt}`);
}

/*
Debugging k6 scripts:
1. console.log() - print values (keep it out of big load tests, logs cost CPU)
2. k6 run --http-debug=full script.js - print every request and response
*/
