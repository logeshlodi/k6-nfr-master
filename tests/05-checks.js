/*
Lesson 05 - Checks

How do you decide whether a request passed? A check is k6's assertion:
  check(response, { "name": (r) => condition })

Checks are NOT like asserts in JUnit/TestNG: a failed check does not stop
the test. k6 counts passes and fails and prints them at the end:

  checks.........................: 100.00% 30 out of 30
  ✓ status is 200
  ✓ body is not empty

Try it: change 200 to 404 below and run again - the check turns red (0%)
but the test keeps running. To FAIL the whole run on bad checks you need
a Rate + threshold (lesson 05-1) or a threshold on "checks" (lesson 11).

=== compares value AND type: 200 === 200 is true, "200" === 200 is false.

__VU is the number of the current virtual user (1..N),
__ITER is how many times that VU already ran the default function (0..).

Why this changed (2026): the mocky.io mocks are gone; QuickPizza serves the
same kinds of responses locally. The old script read body.data from a mock
that returned no such field, so it crashed with a TypeError.
*/

import http from "k6/http";
import { check } from "k6";
import { url } from "../env.js";

export default function () {
  const response = http.get(url("/api/names"));

  console.log(`response body length ${response.body.length} for VU=${__VU} ITER=${__ITER}`);

  check(response, {
    "status is 200": (r) => r.status === 200,
    "body is not empty": (r) => r.body.length > 0,
    "content type is JSON": (r) => (r.headers["Content-Type"] || "").includes("application/json"),
  });

  // An endpoint that answers 404 on purpose: here 404 is the EXPECTED result.
  const notFound = http.get(url("/api/status/404"));
  check(notFound, { "status is 404 as expected": (r) => r.status === 404 });

  // Read the JSON body. r.json() parses it for you (same as JSON.parse(r.body)).
  const body = response.json();
  body.names.forEach((name) => console.log(name));
}
