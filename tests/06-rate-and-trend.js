/*
Lesson 06 - Rate and Trend (custom metrics)

Rate  - share of "true" values  -> error rate
Trend - statistics of numbers   -> min / avg / med / max / p(90) / p(95)

Why a Trend per API? http_req_duration mixes every request in the script.
When one workflow calls several APIs you want the timing of each one:

  TREND_Get_Api_Duration......: avg=4.1ms  ...  <- only /api/names
  TREND_Quotes_Api_Duration...: avg=3.2ms  ...  <- only /api/quotes
  http_req_duration...........: avg=3.6ms  ...  <- both together

(A modern alternative is a tag per request, see lesson 15b-groups-and-tags,
and the "name" tag k6 adds for you.)

timings.duration = total request time (sending + waiting + receiving)
timings.waiting  = time to first byte (TTFB) - how long the server "thinks"

Send the results to a time-series database for dashboards:
  k6 run tests/06-rate-and-trend.js --out influxdb=http://k6:k6-local-pass@localhost:8086/myk6database
(lesson 99-influxdb has the InfluxDB + Grafana setup.)

Why this changed (2026):
- google.com and mocky.io replaced by local QuickPizza endpoints.
- Bug fix: googleResponse.duration.waiting crashed with a TypeError;
  the waiting time lives in response.timings.waiting.
- Trend names are now unique per API (two Trends had confusing names).
*/

import http from "k6/http";
import { check } from "k6";
import { Rate, Trend } from "k6/metrics";
import { url } from "../env.js";

export const errorRate = new Rate("errors");

const getApiTrend = new Trend("TREND_Get_Api_Duration", true); // true = values are times (ms)
const getApiTrendWaiting = new Trend("TREND_Get_Api_Waiting", true);
const quotesApiTrend = new Trend("TREND_Quotes_Api_Duration", true);
const quotesApiTrendWaiting = new Trend("TREND_Quotes_Api_Waiting", true);

export const options = {
  thresholds: {
    errors: ["rate<0.1"], // less than 10% errors
  },
};

export default function () {
  const response = http.get(url("/api/names"));
  console.log(`response body length ${response.body.length} for VU=${__VU} ITER=${__ITER}`);

  const statusOk = check(response, { "status is 200": (r) => r.status === 200 });
  errorRate.add(!statusOk);

  const hasNames = check(response, { "body has names": (r) => r.json("names").length > 0 });
  errorRate.add(!hasNames);

  getApiTrend.add(response.timings.duration);
  getApiTrendWaiting.add(response.timings.waiting);

  // A second API in the same workflow, measured separately.
  const quotesResponse = http.get(url("/api/quotes"));
  quotesApiTrend.add(quotesResponse.timings.duration);
  quotesApiTrendWaiting.add(quotesResponse.timings.waiting);
}
