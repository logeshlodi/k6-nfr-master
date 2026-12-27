/*
Lesson 15b - Groups, tags and thresholds on them

Groups (optional) - put related requests together, for example "Login"
  may be two API calls. Groups can be nested. k6 measures each group in
  the built-in metric group_duration.

Tags - labels on requests, checks and metrics. Use them to filter results
  (in the summary, in Grafana, in Grafana Cloud k6) and to put thresholds
  on part of the traffic only.

Thresholds on groups and tags - pass/fail one part of the test:
  "http_req_duration{type:GETAPITAG}": ["p(95)<100"]
  -> 95% of the requests tagged type=GETAPITAG must take less than 100 ms.

The end-of-test summary shows each threshold sub-metric:
  http_req_duration...............: avg=3.1ms ...
    ✓ { type:GETAPITAG }..........: avg=3.0ms ...
    ✓ { type:GETGROUPSTAG }.......: avg=3.2ms ...

Why this changed (2026):
- Bug fix: Trend("groupDuration") without "new" throws in k6 v1
  ("Class constructor ... cannot be invoked without 'new'").
- The hand-made groupDuration Trend is kept as an exercise, but k6 already
  records group_duration{group:::groupGetUsers} for you - both are shown.
- tags moved out of the check map into check()'s third argument.
- options.ext.loadimpact replaced by options.cloud (see lesson 14).
- mocky.io replaced by local QuickPizza.
*/

import http from "k6/http";
import { check, group, sleep } from "k6";
import { Rate, Trend } from "k6/metrics";
import { url } from "../env.js";

export const errorRate = new Rate("errors");

const groupDuration = new Trend("groupDuration", true);
const getUserApiTrend = new Trend("getUserApiTrend", true);
const getGroupApiTrend = new Trend("getGroupApiTrend", true);

export const options = {
  vus: 20,
  duration: "60s", // also valid: "1m" or "1m10s"
  thresholds: {
    errors: ["rate<0.1"], // less than 10% errors

    // our own Trend, filtered by the groupName tag we add below
    "groupDuration{groupName:groupGetUsers}": ["avg<200", "p(90)<400"],
    "groupDuration{groupName:groupGetGroups}": ["avg<300"],

    // the same idea with k6's built-in metric (no extra code needed)
    "group_duration{group:::groupGetUsers}": ["avg<200"],

    // thresholds on tags
    "http_req_duration{type:GETAPITAG}": ["p(95)<100"],
    "http_req_duration{type:GETGROUPSTAG}": ["p(95)<100"],
  },
  cloud: {
    name: "Learn Loadimpact Basics", // project ID comes from K6_CLOUD_PROJECT_ID
  },
};

// Measure a group ourselves (an exercise - group_duration does the same).
function groupWithMetrics(nameOfGroup, groupFunction) {
  const start = Date.now();
  group(nameOfGroup, groupFunction);
  groupDuration.add(Date.now() - start, { groupName: nameOfGroup });
}

export default function () {
  // API 1 - pretend this returns the list of users
  groupWithMetrics("groupGetUsers", function () {
    const responseGetUsers = http.get(url("/api/names"), { tags: { type: "GETAPITAG" } });
    const passed = check(
      responseGetUsers,
      { "Get Users status is 200": (r) => r.status === 200 },
      { type: "GETAPITAG" } // tags for this check
    );
    errorRate.add(!passed);
    // Keep tag names simple: the point is to filter results easily later.
    getUserApiTrend.add(responseGetUsers.timings.duration, { type: "GETAPITAG" });
  });

  // API 2 - pretend this returns the list of groups
  groupWithMetrics("groupGetGroups", function () {
    const responseGetGroups = http.get(url("/api/quotes"), { tags: { type: "GETGROUPSTAG" } });
    const passed = check(
      responseGetGroups,
      { "Get Groups status is 200": (r) => r.status === 200 },
      { type: "GETGROUPSTAG" }
    );
    errorRate.add(!passed);
    getGroupApiTrend.add(responseGetGroups.timings.duration, { type: "GETGROUPSTAG" });
  });

  sleep(1);
}
