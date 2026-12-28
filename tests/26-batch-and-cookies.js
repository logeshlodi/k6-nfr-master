/*
Lesson 26 - Load a page like a browser: values from HTML, parallel requests, cookies

A browser does more than one request. It gets the page, reads which files
the page needs, downloads them side by side, and sends its cookies back.
This lesson does the same three things:

1. Read the HTML  - response.html().find("link") works like jQuery. Taking a
                    value from one answer to use in the next request is
                    called correlation.
2. http.batch()   - sends several requests at the same time. The whole batch
                    takes about as long as its slowest request, not the sum.
3. Cookies        - k6 keeps a cookie jar per VU and sends cookies back by
                    itself. The jar is emptied at the start of each iteration.

Run it:
  k6 run --vus 1 --iterations 1 tests/26-batch-and-cookies.js

Good to know:
- options.batch (default 20) limits parallel requests per VU, and
  options.batchPerHost (default 6) limits them per server, like a browser.
- Use batch() for files a page loads together. Steps a user does one after
  the other (log in, search, pay) stay separate requests with sleep between.
*/

import http from "k6/http";
import { check, group, sleep } from "k6";
import { Trend } from "k6/metrics";
import { BASE_URL, url } from "../env.js";

const pageLoad = new Trend("page_load", true); // the page and all its files

export const options = {
  vus: 2,
  duration: "10s",
  batchPerHost: 6,
  thresholds: {
    checks: ["rate==1"],
    page_load: ["p(95)<3000"],
  },
};

export default function () {
  group("open the page like a browser", function () {
    const start = Date.now();
    const page = http.get(url("/"));

    // 1. Correlation: which files does this page need? Never hard-code them,
    //    their names change with every release of the app.
    const files = [];
    page
      .html()
      .find('link[rel="modulepreload"]')
      .each((index, link) => files.push(link.getAttribute("href").replace(/^\.\//, "/")));

    check(page, {
      "page is 200": (r) => r.status === 200,
      "page has the right title": (r) => r.html().find("title").text() === "QuickPizza",
      "page lists its files": () => files.length > 0,
    });

    // 2. Parallel: one tag name for all files keeps the results readable.
    const answers = http.batch(
      files.map((file) => ["GET", url(file), null, { tags: { name: "page files" } }])
    );
    check(answers, {
      "every file is 200": (all) => all.every((r) => r.status === 200),
    });
    pageLoad.add(Date.now() - start);
  });

  group("cookies", function () {
    // 3. The server sets a cookie ...
    const first = http.post(url("/api/csrf-token"));
    const token = first.cookies.csrf_token[0].value;

    // ... k6 stored it in this VU's jar ...
    const jar = http.cookieJar();
    check(jar.cookiesForURL(BASE_URL), {
      "the jar holds the cookie": (cookies) => cookies.csrf_token[0] === token,
    });

    // ... and sends it back without any code. This API answers with the cookies it got.
    const echo = http.get(url("/api/cookies"));
    check(echo, {
      "the server got the cookie back": (r) => r.json("cookies.csrf_token") === token,
    });

    // You can also set a cookie yourself, for example to skip a cookie banner.
    jar.set(BASE_URL, "banner", "closed");
    check(http.get(url("/api/cookies")), {
      "my own cookie was sent": (r) => r.json("cookies.banner") === "closed",
    });
  });

  sleep(1);
}
