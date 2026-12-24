/*
Lesson 04 - POST and DELETE requests

http.post(url, body, params) - order matters: body second, params third.
JSON bodies must be a string, so wrap objects in JSON.stringify().

Why this changed (2026): the mocky.io mock is gone; QuickPizza has the same
kind of echo endpoints (/api/post returns the body you sent, /api/delete
accepts DELETE). The test data no longer looks like a real login.
*/

import http from "k6/http";
import { check } from "k6";
import { url } from "../env.js";

export default function () {
  const payload = JSON.stringify({
    email: "learner@example.test",
    password: "not-a-real-password",
  });

  const params = {
    headers: { "Content-Type": "application/json" },
  };

  const postResponse = http.post(url("/api/post"), payload, params);
  check(postResponse, { "POST status is 200": (r) => r.status === 200 });

  // http.del(url, body, params) - DELETE usually has no body, so pass null.
  const deleteResponse = http.del(url("/api/delete"), null, params);
  check(deleteResponse, { "DELETE status is 200": (r) => r.status === 200 });
}
