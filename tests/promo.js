/*
Promo - a quick 100-user demo run (local by default, cloud if you want)

  k6 run tests/promo.js
  K6_CLOUD_PROJECT_ID=<id> k6 cloud run -e BASE_URL=https://quickpizza.grafana.com tests/promo.js

Why this changed (2026):
- "distribution" sat at the top level of options, where k6 ignores it.
  It belongs in options.cloud (lesson 14).
- mocky.io replaced by local QuickPizza; sleep(1) adds think time so 100
  VUs behave like people, not like a loop.
*/

import http from "k6/http";
import { sleep } from "k6";
import { url } from "../env.js";

export const options = {
  vus: 100,
  duration: "2m20s",
  cloud: {
    name: "Promo",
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
  http.get(url("/"));
  sleep(1);
}
