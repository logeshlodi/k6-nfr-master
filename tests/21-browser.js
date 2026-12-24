/*
Lesson 21 - Browser testing with k6/browser

Protocol-level tests (every lesson so far) send HTTP requests directly.
They are cheap: one machine can simulate thousands of users. But they do
not measure what a person sees: page rendering, JavaScript, images.

k6/browser drives a real Chromium (Playwright-like API) and records Web
Vitals: browser_web_vital_lcp (largest contentful paint), ..._fcp, ..._cls,
..._inp. A browser VU costs far more CPU and memory than an HTTP VU.

The usual mix ("hybrid test"): put most of the load on the APIs with HTTP
scenarios, and run a FEW browser VUs at the same time to see how the UI
feels while the backend is busy.

Run it (needs Chrome or Chromium installed):
  k6 run tests/21-browser.js
  K6_BROWSER_HEADLESS=false k6 run tests/21-browser.js   # watch the browser
Set K6_BROWSER_EXECUTABLE_PATH if k6 cannot find your browser.
Chrome crashes at start in CI or Docker ("signal: aborted")? Ubuntu 24.04
and many containers block the sandbox Chrome uses. On a throw-away CI
machine run it without the sandbox: K6_BROWSER_ARGS=no-sandbox
(the GitHub Actions workflow does this). Keep the sandbox on your laptop.

New in the 2026 modernization. Uses QuickPizza's real web page, which the
QuickPizza Docker image serves on http://localhost:3333.
*/

import { browser } from "k6/browser";
import { check } from "k6";
import { url } from "../env.js";

export const options = {
  scenarios: {
    ui: {
      executor: "shared-iterations",
      vus: 1,
      iterations: 2,
      options: {
        browser: { type: "chromium" }, // marks this scenario as a browser scenario
      },
    },
  },
  thresholds: {
    checks: ["rate==1.0"],
    browser_web_vital_lcp: ["p(75)<2500"], // Google's "good" LCP limit
  },
};

export default async function () {
  const page = await browser.newPage();
  try {
    await page.goto(url("/"));

    const heading = await page.locator("h1").textContent();
    check(heading, { "home page heading is shown": (text) => Boolean(text && text.trim().length > 0) });

    // Click like a person would: find the button by its role and visible name.
    await page.getByRole("button", { name: "Pizza, Please!" }).click();

    // Wait for the result instead of sleeping a fixed time.
    const recommendation = page.locator("#recommendations");
    await recommendation.waitFor({ state: "visible" });
    const text = await recommendation.textContent();
    check(text, { "a pizza was recommended": (value) => Boolean(value && value.trim().length > 0) });
  } finally {
    await page.close(); // always close, even when a step fails
  }
}
