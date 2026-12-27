/*
Lesson 20 - Reports: summary files, JUnit XML and the HTML dashboard

1. The end-of-test summary on the console (what you saw in every lesson).

2. handleSummary(data) - runs once at the end and receives every metric
   and threshold result. Whatever it returns is written out:
     "stdout"              -> printed to the console
     "results/xxx.json"    -> written to a file
   Here we write a JSON summary (for dashboards / trend tracking) and a
   JUnit XML file (one test case per threshold), which CI tools such as
   Jenkins, Azure DevOps and GitLab show as test results.

3. The built-in web dashboard (no code needed):
     K6_WEB_DASHBOARD=true k6 run tests/20-reports.js
       -> live charts on http://localhost:5665 while the test runs
     K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PERIOD=2s K6_WEB_DASHBOARD_EXPORT=results/report.html k6 run tests/20-reports.js
       -> a single HTML report file you can attach to a ticket or a CI run
   The dashboard takes a snapshot every K6_WEB_DASHBOARD_PERIOD (10s by
   default). A test shorter than one period has no snapshot, and then no
   report file is written - hence 2s for this 10-second lesson.

4. Results streamed to a database for Grafana: lesson 99.

Run it:
  k6 run tests/20-reports.js
(results/ is kept empty in git - reports are build output, not source.)

New in the 2026 modernization.
*/

import http from "k6/http";
import { check, sleep } from "k6";
import { url } from "../env.js";

export const options = {
  vus: 3,
  duration: "10s",
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<300"],
    checks: ["rate>0.99"],
  },
};

export default function () {
  const response = http.get(url("/api/quotes"));
  check(response, { "status is 200": (r) => r.status === 200 });
  sleep(1);
}

// --- reporting -------------------------------------------------------------

const escapeXml = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// One JUnit test case per threshold: passed thresholds pass, crossed ones fail.
function junit(data) {
  const cases = [];
  for (const [metricName, metric] of Object.entries(data.metrics)) {
    for (const [rule, result] of Object.entries(metric.thresholds || {})) {
      const name = escapeXml(`${metricName} ${rule}`);
      cases.push(
        result.ok
          ? `    <testcase classname="k6.thresholds" name="${name}"/>`
          : `    <testcase classname="k6.thresholds" name="${name}"><failure message="threshold crossed"/></testcase>`
      );
    }
  }
  const failures = cases.filter((testCase) => testCase.includes("<failure")).length;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<testsuites><testsuite name="k6 thresholds" tests="${cases.length}" failures="${failures}">`,
    ...cases,
    "</testsuite></testsuites>",
    "",
  ].join("\n");
}

// A short console summary: the numbers people ask for first.
function shortText(data) {
  const metrics = data.metrics;
  const formatMs = (value) => `${Number(value).toFixed(1)} ms`;
  return [
    "",
    "=== Summary ===",
    `requests:      ${metrics.http_reqs.values.count}`,
    `failed:        ${(metrics.http_req_failed.values.rate * 100).toFixed(2)}%`,
    `p(95) latency: ${formatMs(metrics.http_req_duration.values["p(95)"])}`,
    `checks passed: ${(metrics.checks.values.rate * 100).toFixed(2)}%`,
    "",
  ].join("\n");
}

export function handleSummary(data) {
  return {
    stdout: shortText(data),
    "results/summary.json": JSON.stringify(data, null, 2),
    "results/junit.xml": junit(data),
  };
}
