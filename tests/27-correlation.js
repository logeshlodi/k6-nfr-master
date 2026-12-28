/*
Lesson 27 - Correlation: take a value from one answer, send it in the next

A real user journey is a chain: log in -> get a token -> ask for a pizza ->
rate THAT pizza -> read the rating -> delete it. The ids and tokens change
on every run, so a script must read them from the answers ("extract" or
"correlate") instead of hard-coding them.

  JSON      r.json("pizza.id") or JSON.parse(r.body)
  header    r.headers["Content-Type"], r.cookies.name[0].value
  HTML      r.html().find("css selector").attr("href")      (k6/html)
  text      a regular expression, or a "find between" helper (the
            k6-utils jslib has findBetween; a few lines of JavaScript do it too)

Run it:
  k6 run tests/27-correlation.js

New in December 2026 (coverage round).
*/

import http from "k6/http";
import { check, fail, group } from "k6";
import { url } from "../env.js";

export const options = {
  vus: 2,
  iterations: 4,
  thresholds: {
    checks: ["rate==1.0"],
  },
};

const json = { headers: { "Content-Type": "application/json" } };

// The text between two markers, like findBetween() in the k6-utils jslib.
function findBetween(text, left, right) {
  const start = text.indexOf(left);
  if (start < 0) return null;
  const end = text.indexOf(right, start + left.length);
  return end < 0 ? null : text.substring(start + left.length, end);
}

export function setup() {
  const username = `correlate-${Date.now()}`;
  const password = `practice-${Math.random().toString(36).slice(2, 12)}`;
  const signUp = http.post(url("/api/users"), JSON.stringify({ username, password }), json);
  if (!check(signUp, { "sign up 201": (r) => r.status === 201 })) {
    fail(`sign up failed: ${signUp.status}`);
  }
  return { username, password };
}

export default function (user) {
  group("JSON: a token, a pizza id, a rating id", () => {
    const login = http.post(url("/api/users/token/login"), JSON.stringify(user), json);
    const token = login.json("token"); // extract
    check(login, { "a token came back": () => typeof token === "string" && token.length > 0 });
    const auth = { headers: { "Content-Type": "application/json", Authorization: `token ${token}` } };

    const pizza = http.post(
      url("/api/pizza"),
      JSON.stringify({ maxCaloriesPerSlice: 1000, mustBeVegetarian: false, excludedIngredients: [], excludedTools: [], maxNumberOfToppings: 5, minNumberOfToppings: 2 }),
      auth
    );
    const pizzaId = pizza.json("pizza.id"); // extract
    check(pizza, { "a pizza id": () => Number.isInteger(pizzaId) });

    const rating = http.post(url("/api/ratings"), JSON.stringify({ pizza_id: pizzaId, stars: 5 }), auth); // send it on
    const ratingId = rating.json("id"); // extract the next one
    check(rating, { "rating created": (r) => r.status === 201 && Number.isInteger(ratingId) });

    // A name tag keeps every /api/ratings/<id> in one row of the results (lesson 15b).
    const read = http.get(url(`/api/ratings/${ratingId}`), { ...auth, tags: { name: "/api/ratings/{id}" } });
    check(read, {
      "read back the same rating": (r) => r.json("id") === ratingId,
      "for the same pizza": (r) => r.json("pizza_id") === pizzaId,
    });

    const del = http.del(url(`/api/ratings/${ratingId}`), null, { ...auth, tags: { name: "/api/ratings/{id}" } });
    check(del, { "deleted": (r) => r.status === 204 });
  });

  group("a header and a cookie", () => {
    const login = http.post(url("/api/users/token/login?set_cookie=true"), JSON.stringify(user), json);
    const fromCookie = login.cookies.qp_user_token[0].value; // extract from Set-Cookie
    check(login, {
      "Content-Type header says JSON": (r) => r.headers["Content-Type"].startsWith("application/json"),
      "the cookie holds the same token as the body": (r) => fromCookie === r.json("token"),
    });
  });

  group("HTML and text: find an address in the page, then request it", () => {
    const page = http.get(url("/"));
    // k6/html: CSS selectors on the page, like jQuery.
    const icon = page.html().find('link[rel="icon"]').attr("href");
    const preload = page.html().find('link[rel="modulepreload"]').first().attr("href");
    // The same value with plain text tools.
    const byText = findBetween(page.body, '<link href="', '" rel="modulepreload"');
    const byRegex = (page.body.match(/<link href="([^"]+)" rel="modulepreload"/) || [])[1];
    check(page, {
      "the page has an icon link": () => icon === "./images/pizza.png",
      "selector, findBetween and regex agree": () => preload && preload === byText && preload === byRegex,
    });

    const script = http.get(url(preload.replace(/^\.\//, "/")), { tags: { name: "first preloaded script" } });
    check(script, {
      "the extracted address works": (r) => r.status === 200,
      "and is JavaScript": (r) => String(r.headers["Content-Type"]).includes("javascript"),
    });
  });
}
