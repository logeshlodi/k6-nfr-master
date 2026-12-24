/*
Test data shared by the framework tests.

Why here and not in each test? Other tests need the same load settings and
data, so they live in one place (DRY). Values come from the environment
(see env.example.sh) with safe defaults, so `k6 run` works without setup:

  VUS=10 DURATION=30s k6 run framework/tests/rating.js

Why this changed (2026):
- The old file used `${__ENV.VUS}`. When VUS was not set that became the
  string "undefined" and k6 failed with an invalid-options error.
  Numbers are now parsed, with defaults.
*/

export const VUS = Number(__ENV.VUS || 5);

export const DURATION = __ENV.DURATION || "15s";

// A rating the tests create, read and delete. pizza_id 1 always exists in QuickPizza.
export const NEW_RATING = { stars: 5, pizza_id: 1 };

// Prefix for the throw-away users the test signs up (one per run, see setup()).
export const USER_PREFIX = "k6learner";
