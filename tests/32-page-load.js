/*
Lesson 32 - Load a page like a browser: the page, then its files side by side

A browser gets the page, reads which files it needs, and downloads them
together. This lesson puts lessons 27 (correlation) and 29 (http.batch)
together to measure what a visitor waits for: the page and all its files.

- one by one: the total is the sum of all files.
- http.batch: files share the wait, so the total is much closer to the
  slowest file.

Run it:
  k6 run tests/32-page-load.js

Good to know:
- options.batch (default 20) limits parallel requests per VU, and
  options.batchPerHost (default 6) limits them per server, like a browser.
- Use batch() for files a page loads together. Steps a user does one after
  the other (log in, search, pay) stay separate requests with sleep between.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";
import { url } from "../env.js";

const oneByOne = new Trend("page_one_by_one", true);
const together = new Trend("page_together", true);

export const options = {
  vus: 2,
  duration: "10s",
  batchPerHost: 6,
  thresholds: {
    checks: ["rate==1"],
    page_together: ["p(95)<3000"],
  },
};

const params = { tags: { name: "page files" } }; // one name keeps the results readable

export default function () {
  let start = Date.now();
  const page = http.get(url("/"));
  const pageTime = Date.now() - start;

  // Which files does the page need? Never hard-code them: their names change
  // with every release of the app.
  const files = page
    .html()
    .find('link[rel="modulepreload"]')
    .toArray()
    .map((link) => url(link.attr("href").replace(/^\.\//, "/")));

  start = Date.now();
  const slow = files.map((file) => http.get(file, params));
  oneByOne.add(pageTime + Date.now() - start);

  start = Date.now();
  const fast = http.batch(files.map((file) => ["GET", file, null, params]));
  together.add(pageTime + Date.now() - start);

  check(page, {
    "page is 200": (r) => r.status === 200,
    "page lists its files": () => files.length > 0,
  });
  check([...slow, ...fast], {
    "every file is 200, both ways": (all) => all.every((r) => r.status === 200),
  });

  sleep(1);
}
