/*
Service layer - one function per API, reusable by every test script.

What to collect from developers / architects BEFORE you write code:
- Which APIs need testing, and the HTTP method of each (GET/POST/DELETE...)
- URL format and query parameters
- Headers: auth token, Content-Type (JSON, form, plain text ...)
- Request body (for example {"stars": 5, "pizza_id": 1})
- Response body (for example {"id": 12, "stars": 5, "pizza_id": 1})
Ask for the API documentation (here: QuickPizza's OpenAPI file) and review
it first. Do not start coding from an incomplete or wrong document.

What every service function measures:
- Check  - status code and one field of the response
- Rate   - failure rate over all API calls (failure_rate)
- Trend  - duration of THIS API only (Trend_CreateRating ...)

Why this changed (2026):
- The service tested Moodle course APIs on 127.0.0.1:83 with a real token
  in the URL. Moodle is no longer part of the setup; the same create / get /
  delete workflow now runs against QuickPizza's ratings API, with the
  token in the Authorization header (tokens in URLs end up in logs).
- Bug fixes: generateRandomString started every value with "undefined";
  the logger called JSOn.parse (typo) on headers that are already an object
  and printed the token; failed JSON parsing crashed the iteration.
- Each request has a "name" tag, so /api/ratings/12 and /api/ratings/13
  show up as one line in the results instead of one line per id.
*/

import http from "k6/http";
import { check, fail } from "k6";
import { Rate, Trend } from "k6/metrics";
import { url } from "../../env.js";

// Failure (error) rate over all APIs in this service
export const failureRate = new Rate("failure_rate");

// One Trend per API: create, get and delete
const createRatingTrend = new Trend("Trend_CreateRating", true);
const getRatingTrend = new Trend("Trend_GetRating", true);
const deleteRatingTrend = new Trend("Trend_DeleteRating", true);

// --- helpers --------------------------------------------------------------

// Verbose logs are off by default: logging costs CPU under load. Turn on with -e DEBUG=true
const debug = __ENV.DEBUG === "true";

// Log enough to find a failing call in thousands of log lines, but never the token.
export function logger(apiName, response) {
  console.log(`${apiName} VU=${__VU} ITER=${__ITER} status=${response.status} url=${response.request.url}`);
  console.log(`${apiName} body=${response.body}`);
  // A correlation id (if the API returns one) lets developers find the same request in their logs.
  const correlationId = response.headers["X-Correlation-Id"] || response.headers["Traceparent"];
  if (correlationId) {
    console.log(`${apiName} correlation id=${correlationId}`);
  }
}

const jsonHeaders = (token) => ({
  headers: {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `token ${token}` } : {}),
  },
});

// Random text for unique names (QuickPizza user names must be unique).
export function generateRandomString(length) {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// Safely read JSON: returns null instead of throwing on an HTML error page.
function safeJson(response) {
  try {
    return response.json();
  } catch (e) {
    return null;
  }
}

// --- routes ---------------------------------------------------------------

export const route_users = () => url("/api/users");
export const route_login = () => url("/api/users/token/login");
export const route_ratings = () => url("/api/ratings");
export const route_rating = (id) => url(`/api/ratings/${id}`);

// --- APIs -----------------------------------------------------------------

// Sign up a fresh user and log in. Called once from setup(), not per iteration.
export function signUpAndLogin(prefix) {
  const username = `${prefix}-${generateRandomString(10)}`;
  // Throw-away password for a throw-away local user - not a secret.
  const password = generateRandomString(16);

  const signUp = http.post(route_users(), JSON.stringify({ username, password }), {
    ...jsonHeaders(),
    tags: { name: "POST /api/users" },
  });
  if (!check(signUp, { "Sign up status is 201": (r) => r.status === 201 })) {
    fail(`sign up failed with status ${signUp.status}: ${signUp.body}`);
  }

  const login = http.post(route_login(), JSON.stringify({ username, password }), {
    ...jsonHeaders(),
    tags: { name: "POST /api/users/token/login" },
  });
  const token = safeJson(login)?.token;
  if (!check(login, { "Login returns a token": () => Boolean(token) })) {
    fail(`login failed with status ${login.status}`);
  }
  return token;
}

// Create a rating - POST, JSON body, returns the new rating with its id.
export function createRating(token, rating) {
  const response = http.post(route_ratings(), JSON.stringify(rating), {
    ...jsonHeaders(token),
    tags: { name: "POST /api/ratings" },
  });
  createRatingTrend.add(response.timings.duration);

  const body = safeJson(response);
  const passed = check(response, {
    "Create Rating status is 201": (r) => r.status === 201,
    "Create Rating returns an id": () => Boolean(body && body.id),
  });
  failureRate.add(!passed);
  if (debug || !passed) {
    logger("createRating", response);
  }
  return body;
}

// Get one rating by id - GET.
export function getRating(token, ratingId) {
  const response = http.get(route_rating(ratingId), {
    ...jsonHeaders(token),
    tags: { name: "GET /api/ratings/{id}" },
  });
  getRatingTrend.add(response.timings.duration);

  const body = safeJson(response);
  const passed = check(response, {
    "Get Rating status is 200": (r) => r.status === 200,
    "Get Rating returns the same id": () => Boolean(body) && body.id === ratingId,
  });
  failureRate.add(!passed);
  if (debug || !passed) {
    logger("getRating", response);
  }
  return body;
}

// Delete one rating by id - DELETE, no body.
export function deleteRating(token, ratingId) {
  const response = http.del(route_rating(ratingId), null, {
    ...jsonHeaders(token),
    tags: { name: "DELETE /api/ratings/{id}" },
  });
  deleteRatingTrend.add(response.timings.duration);

  const passed = check(response, {
    "Delete Rating status is 2xx": (r) => r.status >= 200 && r.status < 300,
  });
  failureRate.add(!passed);
  if (debug || !passed) {
    logger("deleteRating", response);
  }
  return response;
}

/*
Next APIs to add as an exercise:
- Update a rating (PUT /api/ratings/{id})
- Get all ratings (GET /api/ratings)
*/
