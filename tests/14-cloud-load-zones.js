/*
Lesson 14 - Distribute traffic across regions (Grafana Cloud k6)

Real users call your API from many places: some from the US, some from
Japan, some from India. Grafana Cloud k6 (the service that used to be
called Load Impact / k6 Cloud) can start VUs in several load zones and
split the traffic between them.

Run it locally (no load zones, the cloud options are ignored):
  k6 run tests/14-cloud-load-zones.js

Run it in Grafana Cloud k6 (needs your own free account):
  k6 cloud login --token <your token>
  K6_CLOUD_PROJECT_ID=<your project id> k6 cloud run -e BASE_URL=https://quickpizza.grafana.com tests/14-cloud-load-zones.js
Cloud load generators cannot reach "localhost" on your laptop, so in the
cloud point BASE_URL at a target that is public AND that you may test.
quickpizza.grafana.com is Grafana's hosted demo, published for k6 tests.

Why this changed (2026):
- options.ext.loadimpact is deprecated; k6 v1 uses options.cloud.
- The project ID is no longer hard-coded: k6 reads K6_CLOUD_PROJECT_ID.
- Load zone fixes: Dublin is amazon:ie:dublin and Mumbai amazon:in:mumbai;
  the old thresholds said amazon:us:dublin / amazon:us:mumbai, which never
  match, so those thresholds could never fail.
- Group thresholds now use the built-in group_duration metric
  ("group_duration{group:::Login}"); the old file referenced a
  groupDuration metric it never created (k6 v1 rejects that).
- tags were written inside the check map (k6 then treats "tags" as a check
  name). Tags are the third argument: check(response, checks, tags).
- mocky.io replaced by local QuickPizza.
*/

import http from "k6/http";
import { check, group, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";
import { url } from "../env.js";

export const errorRate = new Rate("errors");
const myTrend = new Trend("my_trend", true);

export const options = {
  vus: 30,
  duration: "50s",
  thresholds: {
    errors: ["rate<0.1"], // less than 10% errors
    "http_req_duration{type:API}": ["p(95)<500"],
    "http_req_duration{type:GETAPI}": ["p(95)<500"],
    "group_duration{group:::Login}": ["avg<200"],
    "group_duration{group:::GetUsers}": ["avg<200"],

    // Thresholds per region: 95% of requests from that load zone below N ms
    "http_req_duration{load_zone:amazon:us:ashburn}": ["p(95)<500"],
    "http_req_duration{load_zone:amazon:ie:dublin}": ["p(95)<200"],
    "http_req_duration{load_zone:amazon:in:mumbai}": ["p(95)<100"],
    "http_req_duration{load_zone:amazon:jp:tokyo}": ["p(95)<300"],
    "http_req_duration{load_zone:amazon:sg:singapore}": ["p(95)<400"],
  },
  cloud: {
    // Test runs with the same name are grouped together in the cloud app.
    name: "LOADIMPACT BASICS",
    // The labels (ashburnDistribution ...) are free text; percentages must add up to 100.
    distribution: {
      ashburnDistribution: { loadZone: "amazon:us:ashburn", percent: 10 },
      dublinDistribution: { loadZone: "amazon:ie:dublin", percent: 10 },
      mumbaiDistribution: { loadZone: "amazon:in:mumbai", percent: 10 },
      tokyoDistribution: { loadZone: "amazon:jp:tokyo", percent: 20 },
      singaporeDistribution: { loadZone: "amazon:sg:singapore", percent: 50 },
    },
  },
};

export default function () {
  group("Login", function () {
    const response = http.get(url("/api/get"), { tags: { type: "API" } });
    const passed = check(response, { "Login status is 200": (r) => r.status === 200 }, { type: "API" });
    errorRate.add(!passed);
    myTrend.add(response.timings.connecting, { type: "API" });
    myTrend.add(response.timings.duration, { type: "API" });
  });

  group("GetUsers", function () {
    const response = http.get(url("/api/names"), { tags: { type: "GETAPI" } });
    const passed = check(response, { "GetUsers status is 200": (r) => r.status === 200 }, { type: "GETAPI" });
    errorRate.add(!passed);
    myTrend.add(response.timings.connecting, { type: "GETAPI" });
    myTrend.add(response.timings.duration, { type: "GETAPI" });
  });

  sleep(1);
}
