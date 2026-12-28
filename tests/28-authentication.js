/*
Lesson 28 - Authentication: Basic, tokens, and when to log in

  Basic auth    user:password in the URL (k6 builds the header), or the
                Authorization header yourself with k6/encoding's b64encode
  Token         log in once, send "Authorization: token <t>" on each call
  Where to log in
                setup()     once for the whole test, shared by every VU
                per VU      the first iteration of each VU logs in and keeps
                            its own token in a module variable
                per iteration  every iteration logs in (only when the login
                            itself is what you are measuring)

QuickPizza's /api/basic-auth/{user}/{password} reports whether the Basic
header matched the user and password in its address (it answers 200 either
way, with authenticated true or false). Its practice user and password are
part of the address, so nothing here is secret.

k6 also supports params.auth = "digest" and "ntlm" with the same user:password
URL; QuickPizza has no Digest endpoint, so they are only mentioned here.

Run it:
  k6 run tests/28-authentication.js

New in December 2026 (coverage round).
*/

import http from "k6/http";
import { check, fail, group } from "k6";
import encoding from "k6/encoding";
import { BASE_URL, url } from "../env.js";

export const options = {
  vus: 2,
  iterations: 6,
  thresholds: {
    checks: ["rate==1.0"],
    // The login is a step of its own in the results, thanks to its name tag.
    "http_req_duration{name:login}": ["p(95)<500"],
  },
};

const PRACTICE_USER = "learner";
const PRACTICE_PASSWORD = "practice-only";
const json = { headers: { "Content-Type": "application/json" } };

function login(user) {
  const res = http.post(url("/api/users/token/login"), JSON.stringify(user), { ...json, tags: { name: "login" } });
  if (!check(res, { "login 200": (r) => r.status === 200 })) {
    fail(`login failed: ${res.status}`);
  }
  return res.json("token");
}

// Once for the whole test: sign up a throw-away local user and log in.
export function setup() {
  const user = { username: `auth-${Date.now()}`, password: `practice-${Math.random().toString(36).slice(2, 12)}` };
  const signUp = http.post(url("/api/users"), JSON.stringify(user), json);
  if (!check(signUp, { "sign up 201": (r) => r.status === 201 })) {
    fail(`sign up failed: ${signUp.status}`);
  }
  return { user, sharedToken: login(user) };
}

// Per VU: each VU has its own copy of this variable (lesson 16).
let vuToken = null;

export default function (data) {
  group("Basic auth in the URL", () => {
    const withCredentials = BASE_URL.replace("://", `://${PRACTICE_USER}:${PRACTICE_PASSWORD}@`);
    const res = http.get(`${withCredentials}/api/basic-auth/${PRACTICE_USER}/${PRACTICE_PASSWORD}`);
    check(res, { "authenticated with user:password@host": (r) => r.json("authenticated") === true });
  });

  group("Basic auth header by hand", () => {
    const header = `Basic ${encoding.b64encode(`${PRACTICE_USER}:${PRACTICE_PASSWORD}`)}`;
    const ok = http.get(url(`/api/basic-auth/${PRACTICE_USER}/${PRACTICE_PASSWORD}`), { headers: { Authorization: header } });
    check(ok, { "authenticated with the header": (r) => r.json("authenticated") === true });

    const wrong = http.get(url(`/api/basic-auth/${PRACTICE_USER}/${PRACTICE_PASSWORD}`), {
      headers: { Authorization: `Basic ${encoding.b64encode(`${PRACTICE_USER}:wrong`)}` },
    });
    check(wrong, { "a wrong password is not authenticated": (r) => r.json("authenticated") === false });
  });

  group("token from setup(), shared by every VU", () => {
    const res = http.get(url("/api/ratings"), { headers: { Authorization: `token ${data.sharedToken}` } });
    check(res, { "ratings open with the shared token": (r) => r.status === 200 });
  });

  group("token per VU, logged in on the first iteration", () => {
    if (vuToken === null) {
      vuToken = login(data.user);
    }
    const res = http.get(url("/api/ratings"), { headers: { Authorization: `token ${vuToken}` } });
    check(res, { "ratings open with this VU's token": (r) => r.status === 200 });
  });

  group("no token", () => {
    const res = http.get(url("/api/ratings"), { responseCallback: http.expectedStatuses(401) });
    check(res, { "without a token the API says 401": (r) => r.status === 401 });
  });
}
