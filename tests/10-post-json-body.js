/*
Lesson 10 - POST a JSON body to a REST API

POST an email and password in JSON format; the API returns 200 and echoes
the body back.

Why this changed (2026):
- Bug fix: the old call was http.post(url, param, payload). The order is
  http.post(url, BODY, PARAMS), so the headers were sent as the body.
- mocky.io replaced by QuickPizza's echo endpoint /api/post.
- A check now proves the server received what we sent.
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
}
