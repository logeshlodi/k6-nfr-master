/*
Lesson 07 - Read a JSON response

The API returns:
  { "Message": "Data fetched successfully" }

Steps: call the API, check the status, parse the JSON, use a field
(in a check, in a log, or as input for the next API call).

Why this changed (2026): the mocky.io mock is gone. QuickPizza's /api/json
returns its query parameters as JSON, so it gives back exactly the body
the old mock returned. response.json() replaces JSON.parse(response.body).
*/

import http from "k6/http";
import { check } from "k6";
import { url } from "../env.js";

export default function () {
  const params = {
    headers: { Accept: "application/json" },
  };

  // encodeURIComponent turns spaces and special characters into a valid URL.
  const message = encodeURIComponent("Data fetched successfully");
  const response = http.get(url(`/api/json?Message=${message}`), params);

  check(response, { "status is 200": (r) => r.status === 200 });

  const body = response.json();
  console.log(`response body is ${JSON.stringify(body)}`);
  console.log(`Message is ${body.Message}`);

  // Check a value inside the body. r.json("Message") reads one field directly.
  check(response, {
    "Message is success": (r) => r.json("Message") === "Data fetched successfully",
  });
}
