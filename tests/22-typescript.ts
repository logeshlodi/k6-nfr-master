/*
Lesson 22 - Write k6 tests in TypeScript

k6 v1 runs .ts files directly - no build step, no bundler:
  k6 run tests/22-typescript.ts

k6 strips the types and runs the JavaScript. It does NOT type-check, so
for editor help and CI type checks install the type definitions:
  npm install --save-dev @types/k6 typescript
  npx tsc --noEmit
(This repo keeps the lessons in plain JavaScript; this file shows the option.)

Why TypeScript in a test project: typed request and response shapes catch
mistakes such as a misspelled field before the test runs, and the editor
autocompletes k6's API. Keep it optional for beginners.

New in the 2026 modernization.
*/

import http, { RefinedResponse } from "k6/http";
import { check } from "k6";
import { Options } from "k6/options";
import { url } from "../env.js";

interface Rating {
  id: number;
  stars: number;
  pizza_id: number;
}

export const options: Options = {
  vus: 2,
  iterations: 4,
  thresholds: {
    checks: ["rate==1.0"],
  },
};

const headers = {
  "Content-Type": "application/json",
  Authorization: `token ${__ENV.QUICKPIZZA_TOKEN || "abcdef0123456789"}`, // QuickPizza's public demo token
};

function createRating(stars: number, pizzaId: number): RefinedResponse<"text"> {
  return http.post(url("/api/ratings"), JSON.stringify({ stars, pizza_id: pizzaId }), { headers });
}

export default function (): void {
  const response = createRating(4, 1);
  const rating = response.json() as unknown as Rating;

  check(response, {
    "status is 201": (r) => r.status === 201,
    "stars saved": () => rating.stars === 4,
    "has an id": () => typeof rating.id === "number",
  });
}
