/*
Lesson 02 - Options

Instead of typing  k6 run --vus 10 --duration 10s tests/02-options.js
put the configuration inside the script with "export const options".
Command-line flags still win over options, which is handy in CI:
  k6 run --vus 2 --duration 3s tests/02-options.js

After the run, read the built-in metrics k6 prints:
  http_req_duration  - total time of each request (the one you report)
  http_req_failed    - share of failed requests
  iterations         - how many times the default function finished
  vus / vus_max      - active virtual users

Why this changed (2026): google.com and wikipedia.com were replaced by two
QuickPizza pages on localhost (never load test sites you do not own).
`export let` became `export const` because options never change at run time.
*/

import http from "k6/http";
import { url } from "../env.js";

export const options = {
  vus: 10,
  duration: "10s", // also valid: "1m2s", "500ms"
};

export default function () {
  http.get(url("/"));
  http.get(url("/api/quotes"));
}

/*
Ramp-up and ramp-down: 10 users for 20 seconds, then 20 users for a minute,
then back to 0. That is lesson 03 - "stages".
*/
