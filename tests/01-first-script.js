/*
Lesson 01 - Your first k6 script

What happens when thousands of users open the same page at once?
A k6 script answers that. It is plain JavaScript (ES modules), and every
virtual user (VU) runs the default function again and again.

Run it:
  k6 run tests/01-first-script.js                          # 1 VU, 1 iteration
  k6 run --vus 10 --duration 10s tests/01-first-script.js  # 10 VUs for 10 seconds

"k6: command not found"? k6 is not on your PATH yet - restart the terminal
or your IDE after installing (see Installation in the README).

Why this changed (2026): the old script called https://www.google.com/.
Never load test a site you do not own - it can break their terms of service
and get your IP blocked. We use QuickPizza on localhost instead.
*/

import http from "k6/http";
import { url } from "../env.js";

// INIT code: runs once per VU before the test starts.
// Use it for imports, options and variables - not for HTTP calls.

// VU code: the entry point for every virtual user, called in a loop.
export default function () {
  http.get(url("/"));
}

/*
Think of 10 VUs as 10 parallel while-loops, each calling the page as fast as
it can for the whole duration. Next lesson: put VUs and duration in the
script itself with "options".
*/
