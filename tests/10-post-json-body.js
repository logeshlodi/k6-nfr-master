/*
Lesson 10 - POST a JSON body to a REST API

POST an email and password in JSON format; the API returns 200 and echoes
the body back.

Why this changed (2026):
- Bug fix: the old call was http.post(url, param, payload). The order is
  http.post(url, BODY, PARAMS), so the headers were sent as the body.
- mocky.io replaced by QuickPizza's echo endpoint /api/post.
- A check now proves the server received what we sent.

Restored from the old version: the old framework (Moodle web services)
sent its data as a FORM body (application/x-www-form-urlencoded), not JSON.
Part 2 shows that way: pass a plain object as the body and k6 encodes it as
key=value&key=value and sets the Content-Type for you.
*/

import http from "k6/http";
import { check } from "k6";
import { url } from "../env.js";

export default function () {
  const params = {
    headers: { "Content-Type": "application/json" },
  };

  const payload = JSON.stringify({
    email: "learner@example.test",
    password: "not-a-real-password",
  });

  // URL, BODY, PARAMS (headers, tags, timeout ...)
  const response = http.post(url("/api/post"), payload, params);

  check(response, {
    "status is 200": (r) => r.status === 200,
    "server received the email": (r) => r.json("email") === "learner@example.test",
  });

  // Part 2 - form body: an object (not a string) becomes key=value pairs
  const formResponse = http.post(url("/api/post"), {
    fullname: "k6-course",
    shortname: `course-${__VU}-${__ITER}`,
    visible: "1",
  });

  check(formResponse, {
    "form status is 200": (r) => r.status === 200,
    // /api/post answers with the Content-Type we sent, so this shows what k6 chose
    "form sent as urlencoded": (r) =>
      String(r.headers["Content-Type"]).startsWith("application/x-www-form-urlencoded"),
    "server received fullname": (r) => r.body.includes("fullname=k6-course"),
  });
}
