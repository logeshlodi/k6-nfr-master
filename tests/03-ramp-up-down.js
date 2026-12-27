/*
Lesson 03 - Ramp up and ramp down with stages

Real traffic does not jump from 0 to 1000 users in one second. Stages move
the number of VUs gradually towards each "target".

Run it:  k6 run tests/03-ramp-up-down.js   (total 50 seconds)

Why this changed (2026):
- The old file also set vus: 10 and duration: "1m3s" next to stages.
  stages already define both, and mixing them is confusing (k6 uses stages
  and ignores duration). Use either vus+duration OR stages.
- google.com / wikipedia.com replaced with local QuickPizza pages.
- sleep(1) added: real users pause between actions ("think time").
  Without it each VU hammers the server in a tight loop, which measures
  your laptop more than the system under test.
*/

import http from "k6/http";
import { sleep } from "k6";
import { url } from "../env.js";

export const options = {
  stages: [
    { duration: "10s", target: 5 }, // ramp up from 0 to 5 VUs in 10 seconds
    { duration: "20s", target: 3 }, // move down to 3 VUs over the next 20 seconds
    { duration: "20s", target: 0 }, // ramp down to 0 VUs in 20 seconds
  ],
};

export default function () {
  http.get(url("/"));
  http.get(url("/api/quotes"));
  sleep(1);
}
