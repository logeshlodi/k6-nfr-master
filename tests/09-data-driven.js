/*
Lesson 09 - Data-driven testing (JSON, CSV and SharedArray)

Real users do not all send the same request. Read test data from files and
give each iteration a different row.

open() reads a file - ONLY in the init stage (not inside default).
SharedArray keeps ONE read-only copy for all VUs. A plain array would be
copied into every VU (100 VUs = 100 copies in memory, see lesson 16).

Pick a row:
  - random:     data[Math.floor(Math.random() * data.length)]
  - round robin per VU:  data[(__VU - 1) % data.length]
  - unique per iteration across the whole test:  exec.scenario.iterationInTest

Run it:
  k6 run tests/09-data-driven.js
  k6 run --vus 3 --iterations 9 tests/09-data-driven.js

New in the 2026 modernization (the lesson number was free).
For big CSV files use the papaparse jslib or k6/experimental/csv; the tiny
parser below is enough for a simple comma-separated file without quotes.
*/

import http from "k6/http";
import { check } from "k6";
import exec from "k6/execution";
import { SharedArray } from "k6/data";
import { DEMO_TOKEN, url } from "../env.js";

// JSON: one object per user profile
const profiles = new SharedArray("profiles", () => JSON.parse(open("./data/users.json")));

// CSV: header line + rows -> array of objects
const ratings = new SharedArray("ratings", () => {
  const [header, ...lines] = open("./data/ratings.csv").trim().split(/\r?\n/);
  const columns = header.split(",");
  return lines.map((line) => {
    const values = line.split(",");
    return Object.fromEntries(columns.map((column, i) => [column, Number(values[i])]));
  });
});

export const options = {
  vus: 3,
  iterations: 9,
  thresholds: {
    checks: ["rate==1.0"],
  },
};

const headers = {
  "Content-Type": "application/json",
  Authorization: `token ${DEMO_TOKEN}`,
};

export default function () {
  // Round robin: VU 1 -> profile 0, VU 2 -> profile 1 ...
  const profile = profiles[(__VU - 1) % profiles.length];
  // Unique row per iteration across the whole test (wraps around at the end)
  const rating = ratings[exec.scenario.iterationInTest % ratings.length];

  const pizza = http.post(
    url("/api/pizza"),
    JSON.stringify({ maxCaloriesPerSlice: profile.maxCaloriesPerSlice, mustBeVegetarian: profile.mustBeVegetarian }),
    { headers, tags: { name: "POST /api/pizza", profile: profile.label } }
  );
  check(pizza, {
    "recommendation status is 200": (r) => r.status === 200,
    "vegetarian profile gets a vegetarian pizza": (r) => !profile.mustBeVegetarian || r.json("vegetarian") === true,
  });

  // The demo user can create ratings (it cannot delete them, which is fine here).
  const created = http.post(url("/api/ratings"), JSON.stringify(rating), { headers, tags: { name: "POST /api/ratings" } });
  check(created, { "rating from the CSV was created": (r) => r.status === 201 && r.json("stars") === rating.stars });
}
