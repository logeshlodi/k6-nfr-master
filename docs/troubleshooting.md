# Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `k6: command not found` | PATH not refreshed after install | Restart the terminal or IDE; check `k6 version` |
| `dial tcp 127.0.0.1:3333: connect: connection refused` | QuickPizza not running | `docker compose up -d`; `docker compose ps` |
| `Unknown ENVIRONMENT "xyz"` | Typo or new environment | Use `local`, `ci`, `int`, add it to `env.js`, or pass `BASE_URL` |
| `GoError: cannot parse json` | The response is not JSON (HTML error page, empty body) | Log `res.status` and `res.body`; check the URL and headers |
| `TypeError: Cannot read property 'x' of undefined` | A field is missing in the response | Check the status first, then read fields; use `res.json("path")` |
| `Class constructor Trend cannot be invoked without 'new'` | k6 v1 needs `new` for metrics | `new Trend("name")` |
| Exit code 99 | A threshold was crossed | Read the ✗ lines in the summary; check the generator's CPU first |
| `Insufficient VUs, reached N active VUs` | Arrival-rate test needs more VUs | Raise `maxVUs`, or the system is slower than planned |
| `could not open 'results/...'` | Not running from the repo root | `cd` to the repo root (`results/` lives there) |
| No HTML report written | Test shorter than `K6_WEB_DASHBOARD_PERIOD` (10s default) | Set `K6_WEB_DASHBOARD_PERIOD=2s` |
| `couldn't detect google chrome` | No browser installed | Install Chrome/Chromium or set `K6_BROWSER_EXECUTABLE_PATH` |
| Chrome `signal: aborted (core dumped)` in CI/Docker | Sandbox blocked by the OS | `K6_BROWSER_ARGS=no-sandbox` on throw-away CI machines only |
| `request timeout` under load | System saturated or generator overloaded | Check server metrics and generator CPU/memory |
| Too many connections / `too many open files` | OS limits on the generator | Raise `ulimit -n`; see [runner-sizing.md](runner-sizing.md) |
| Every URL with an id is its own metric | No `name` tag | `http.get(url, { tags: { name: "GET /api/ratings/{id}" } })` |

## Debugging tips

- Run with **1 VU and 1 iteration** first: `k6 run --vus 1 --iterations 1 script.js`
- See every request and response: `k6 run --http-debug=full script.js`
- Framework calls in detail: `k6 run -e DEBUG=true --vus 1 --iterations 1 framework/tests/rating.js`
- Check options without running: `k6 inspect script.js`
- Show the browser: `K6_BROWSER_HEADLESS=false k6 run tests/21-browser.js`
