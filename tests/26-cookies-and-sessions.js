/*
Lesson 26 - Cookies and sessions

Browsers keep a session in a cookie. k6 does the same: every VU has its own
cookie jar, so a cookie the server sets with Set-Cookie is sent back on the
next requests of that VU - nothing to code.

  automatic    log in with ?set_cookie=true, then the jar sends qp_user_token
  by hand      params.cookies sends a cookie for one request only
  the jar      http.cookieJar(): set(), cookiesForURL(), delete(), clear()
  per test     k6 empties every jar at the start of each iteration, so each
               iteration starts as a new visitor (options.noCookiesReset keeps them)

QuickPizza's /api/cookies answers with the cookies it received, so each
check can see what was really sent.

Run it:
  k6 run tests/26-cookies-and-sessions.js

New in December 2026 (coverage round): the earlier lessons sent tokens in a
header only; this one shows the cookie-based session most web apps use.
*/

import http from "k6/http";
import { check, group } from "k6";
import { url } from "../env.js";

export const options = {
  vus: 2,
  iterations: 4,
  thresholds: {
    checks: ["rate==1.0"],
  },
};

const json = { headers: { "Content-Type": "application/json" } };

// One throw-away local user for the whole test (lesson 13: setup runs once).
export function setup() {
  const username = `cookie-${Date.now()}`;
  const password = `practice-${Math.random().toString(36).slice(2, 12)}`;
  const signUp = http.post(url("/api/users"), JSON.stringify({ username, password }), json);
  check(signUp, { "sign up 201": (r) => r.status === 201 });
  return { username, password };
}

export default function (user) {
  group("the server sets a cookie, the jar sends it back", () => {
    const login = http.post(url("/api/users/token/login?set_cookie=true"), JSON.stringify(user), json);
    const sessionCookie = login.cookies.qp_user_token ? login.cookies.qp_user_token[0] : null;
    check(login, {
      "login 200": (r) => r.status === 200,
      "Set-Cookie: qp_user_token": () => sessionCookie !== null && sessionCookie.value.length > 0,
    });

    const echo = http.get(url("/api/cookies"));
    check(echo, {
      "the jar sent the session cookie": (r) => sessionCookie !== null && r.json("cookies.qp_user_token") === sessionCookie.value,
    });
  });

  group("a cookie for one request only", () => {
    const res = http.get(url("/api/cookies"), { cookies: { flavour: "oat" } });
    check(res, { "flavour=oat was sent": (r) => r.json("cookies.flavour") === "oat" });

    const next = http.get(url("/api/cookies"));
    check(next, { "and is not kept in the jar": (r) => r.json("cookies.flavour") === undefined });
  });

  group("the cookie jar by hand", () => {
    const jar = http.cookieJar();
    jar.set(url("/"), "size", "large");
    check(jar.cookiesForURL(url("/")), { "the jar holds size=large": (c) => c.size && c.size[0] === "large" });

    const sent = http.get(url("/api/cookies"));
    check(sent, { "size=large was sent": (r) => r.json("cookies.size") === "large" });

    // replace: true overrides the jar's value for this request only.
    const replaced = http.get(url("/api/cookies"), { cookies: { size: { value: "small", replace: true } } });
    check(replaced, { "replace: true sent size=small": (r) => r.json("cookies.size") === "small" });

    jar.delete(url("/"), "size");
    const deleted = http.get(url("/api/cookies"));
    check(deleted, { "after delete() size is gone": (r) => r.json("cookies.size") === undefined });

    jar.clear(url("/"));
    const cleared = http.get(url("/api/cookies"));
    check(cleared, { "after clear() no cookies are left": (r) => Object.keys(r.json("cookies")).length === 0 });
  });
}
