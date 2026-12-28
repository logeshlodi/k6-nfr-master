/*
Lesson 29 - Every HTTP request option

  methods        http.get, post, put, patch, del, head, options, request(method, ...)
                 (OPTIONS is shown as a CORS preflight, the way a browser sends it)
  query          build it with URLSearchParams-style encodeURIComponent
  headers        params.headers
  multipart      http.file() in a body object sends multipart/form-data
  binary         params.responseType: "binary" gives an ArrayBuffer
  timeouts       params.timeout; a timed-out request has status 0 and an error_code
  expected       params.responseCallback / http.expectedStatuses decide what
  statuses       counts in http_req_failed (a planned 404 is not a failure)
  name tag       one results row for many URLs (/api/status/{code})
  in parallel    http.batch sends several requests at once, like a browser

QuickPizza has httpbin-style echo endpoints (/api/get, /api/post, /api/put,
/api/patch, /api/delete, /api/headers, /api/status/{code}, /api/delay/{s},
/api/bytes/{n}), so each check can see what really went out.

Run it:
  k6 run tests/29-http-params.js

New in December 2026 (coverage round).
*/

import http from "k6/http";
import { check, group } from "k6";
import { url } from "../env.js";

const upload = open("./data/ratings.csv"); // a small text file to upload (init stage only, lesson 09)

export const options = {
  vus: 2,
  iterations: 4,
  thresholds: {
    checks: ["rate==1.0"],
    // Planned 404s and the planned timeout are tagged, so the rest must not fail at all.
    "http_req_failed{planned:no}": ["rate==0"],
  },
};

const tags = (extra) => ({ planned: "no", ...extra });

export default function () {
  group("every method", () => {
    const body = JSON.stringify({ pizza: "margherita" });
    const params = { headers: { "Content-Type": "application/json" }, tags: tags() };
    check(http.get(url("/api/get"), params), { "GET 200": (r) => r.status === 200 });
    check(http.post(url("/api/post"), body, params), { "POST echoes the body": (r) => r.json("pizza") === "margherita" });
    check(http.put(url("/api/put"), body, params), { "PUT echoes the body": (r) => r.json("pizza") === "margherita" });
    check(http.patch(url("/api/patch"), body, params), { "PATCH echoes the body": (r) => r.json("pizza") === "margherita" });
    check(http.del(url("/api/delete"), null, params), { "DELETE 200": (r) => r.status === 200 });
    // HEAD: the headers of a GET without the body (QuickPizza's file server answers it for the home page).
    check(http.head(url("/"), { tags: tags() }), { "HEAD has headers but no body": (r) => r.status === 200 && !r.body && r.headers["Content-Type"] !== undefined });
    // OPTIONS: here a CORS preflight, the way a browser asks which methods another site allows.
    const preflight = http.options(url("/api/post"), null, {
      headers: { Origin: "http://localhost:5173", "Access-Control-Request-Method": "POST" },
      tags: tags(),
    });
    check(preflight, { "OPTIONS lists POST as allowed": (r) => String(r.headers["Access-Control-Allow-Methods"]).includes("POST") });
    check(http.request("GET", url("/api/json?pizza=funghi"), null, params), {
      "http.request with any method": (r) => r.json("pizza") === "funghi",
    });
  });

  group("query string and headers", () => {
    const query = `name=${encodeURIComponent("Quattro Formaggi")}&size=large`;
    const json = http.get(url(`/api/json?${query}`), { tags: tags() });
    check(json, { "the encoded value came back decoded": (r) => r.json("name") === "Quattro Formaggi" && r.json("size") === "large" });

    const headers = http.get(url("/api/headers"), { headers: { "X-Request-Id": `vu${__VU}-it${__ITER}` }, tags: tags() });
    check(headers, { "our header arrived": (r) => r.json("headers")["X-Request-Id"] === `vu${__VU}-it${__ITER}` });
  });

  group("multipart upload and binary download", () => {
    const res = http.post(url("/api/post"), { note: "December ratings", file: http.file(upload, "ratings.csv", "text/csv") }, { tags: tags() });
    check(res, {
      "sent as multipart/form-data": (r) => String(r.request.headers["Content-Type"]).includes("multipart/form-data"),
      "the file arrived": (r) => r.body.includes('filename="ratings.csv"') && r.body.includes("December ratings"),
    });

    const bytes = http.get(url("/api/bytes/12"), { responseType: "binary", tags: tags() });
    check(bytes, { "12 bytes as an ArrayBuffer": (r) => r.body.byteLength === 12 });
  });

  group("expected statuses and a name tag", () => {
    // Without the callback a 404 counts as failed; here it is the answer we expect.
    const notFound = http.get(url("/api/status/404"), {
      responseCallback: http.expectedStatuses(404),
      tags: { name: "/api/status/{code}", planned: "yes" },
    });
    check(notFound, { "a planned 404": (r) => r.status === 404 });
    check(http.get(url("/api/status/201"), { tags: tags({ name: "/api/status/{code}" }) }), { "201 Created": (r) => r.status === 201 });
  });

  group("a timeout", () => {
    const slow = http.get(url("/api/delay/2"), { timeout: "500ms", tags: { planned: "yes" } });
    check(slow, {
      "gave up: status 0": (r) => r.status === 0,
      "error_code 1050 means request timeout": (r) => r.error_code === 1050,
    });
  });

  group("in parallel with http.batch", () => {
    const responses = http.batch([
      ["GET", url("/api/names"), null, { tags: tags() }],
      ["GET", url("/api/quotes"), null, { tags: tags() }],
      ["GET", url("/api/json?part=batch"), null, { tags: tags() }],
    ]);
    check(responses, {
      "three answers": (r) => r.length === 3,
      "all 200": (r) => r.every((res) => res.status === 200),
    });
  });
}
