/*
Lesson 24 - gRPC: calling a service by its contract

gRPC is how many microservices talk to each other. It runs on HTTP/2 and
sends binary messages (Protocol Buffers) that a .proto file describes:
the service, its methods (RPCs) and the fields of each message.

What is different from a REST test:
- No URLs and verbs: you call "package.Service/Method" with an object.
- The client needs the contract. Two ways to get it:
    1. client.load() a .proto file (works everywhere, the file is in Git)
    2. server reflection: the server describes itself at connect time
       (handy for test services; production servers often turn it off)
- Success is a gRPC status code, not an HTTP one: grpc.StatusOK is 0,
  NotFound 5, Unavailable 14, and so on.
- connect() opens one HTTP/2 connection that many calls share, so connect
  once per VU, not once per call - just like a real client.
- k6 records grpc_req_duration for every call.

QuickPizza's gRPC service (port 3334) has two methods:
  quickpizza.GRPC/Status     -> { ready: true }
  quickpizza.GRPC/RatePizza  -> { starsRating: 0..5 } (0 for an empty pizza)
Note the field name: stars_rating in the .proto becomes starsRating in k6.

Run it:
  k6 run tests/24-grpc.js                     # contract from server reflection
  k6 run -e PROTO=file tests/24-grpc.js       # contract from tests/data/quickpizza.proto
  k6 run -e GRPC_ADDR=localhost:3334 tests/24-grpc.js

Things to try:
- Call a method name with a typo and read the error.
- Stop QuickPizza and see which status code the failed calls get.

New in this repository (2026), ideas from Grafana's QuickPizza examples and
the bookmarked isItObservable/k6 project, written fresh for this repo.
*/

import grpc from "k6/net/grpc";
import { check, group, sleep } from "k6";
import { Trend } from "k6/metrics";
import { GRPC_ADDR } from "../env.js";

const USE_PROTO_FILE = __ENV.PROTO === "file";

const client = new grpc.Client();

// load() must run in the init context (here, at the top of the file), once per VU.
if (USE_PROTO_FILE) {
  client.load(["data"], "quickpizza.proto");
}

const stars = new Trend("pizza_stars");

export const options = {
  vus: 2,
  duration: "10s",
  thresholds: {
    grpc_req_duration: ["p(95)<200"],
    checks: ["rate==1.0"],
  },
};

export default function () {
  // Connect on the first iteration only; later iterations reuse the connection.
  if (__ITER === 0) {
    client.connect(GRPC_ADDR, { plaintext: true, reflect: !USE_PROTO_FILE, timeout: "5s" });
  }

  group("service is ready", () => {
    const response = client.invoke("quickpizza.GRPC/Status", {});
    check(response, {
      "Status: gRPC status OK": (r) => r && r.status === grpc.StatusOK,
      "Status: ready is true": (r) => r && r.message.ready === true,
    });
  });

  group("rate a pizza", () => {
    const pizza = { ingredients: ["Mozzarella", "Basil", "Tomato"], dough: "Thin" };
    const response = client.invoke("quickpizza.GRPC/RatePizza", pizza, {
      // Metadata is gRPC's version of headers.
      metadata: { "x-test-name": "lesson-24" },
      tags: { rpc: "RatePizza" },
    });
    const ok = check(response, {
      "RatePizza: gRPC status OK": (r) => r && r.status === grpc.StatusOK,
      "RatePizza: 0 to 5 stars": (r) => r && r.message.starsRating >= 0 && r.message.starsRating <= 5,
    });
    if (ok) stars.add(response.message.starsRating);
  });

  group("an empty pizza gets no stars", () => {
    // A negative case: the server rules say no ingredients and no dough means 0 stars.
    const response = client.invoke("quickpizza.GRPC/RatePizza", { ingredients: [], dough: "" });
    check(response, {
      "empty pizza: 0 stars": (r) => r && r.status === grpc.StatusOK && r.message.starsRating === 0,
    });
  });

  sleep(1);
}

// No client.close() here: k6 closes each VU's connection when the test ends.
// Call client.close() yourself when a VU should reconnect, for example to test connection setup.
