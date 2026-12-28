# Migration notes - 2026 modernization

The repository was written in 2020-2022 while following a k6 course, for k6
v0.2x, with a local Moodle as the system under test. This page lists what
changed and what you need to do if you have an old copy.

## Breaking changes

| Before | After | Why |
| --- | --- | --- |
| Scripts called google.com, wikipedia.com and run.mocky.io | All scripts call QuickPizza on `localhost:3333` | Load testing sites you do not own is not allowed; the mocky.io mocks no longer respond |
| `env.js` had int/dev (Moodle on 127.0.0.1:83/84) and prod (moodle.com) | `env.js` has `local`, `ci`, `int`; `BASE_URL` overrides; no production | One source of URLs, safe by default |
| `env.sh` committed with a password and a token | `env.example.sh` / `.env.example` with placeholders; `env.sh` is git-ignored | Secrets do not belong in Git |
| `framework/tests/course.js`, `framework/utility/courseService.js` (Moodle courses) | `framework/tests/rating.js`, `framework/utility/rating-service.js` (QuickPizza ratings) | Moodle ran only on the course author's machine |
| `postman/01-Course...json`, generated `script.js` and `libs/` committed | `postman/01-ratings...json`, `package.json`, output in `postman/generated/` (ignored) | Generated code is build output; the converter package is now `@apideck/postman-to-k6` |
| `options.ext.loadimpact` | `options.cloud` | Deprecated in k6 v1 |
| `.gitlab-ci.yml` with `loadimpact/k6`, `only:` | `grafana/k6:1.8.3`, `rules:`, QuickPizza service | Current image name and syntax |
| README "Change user details" told readers to set `git config` to the course's name and e-mail | Removed | Each person commits with their own identity |

## Bugs fixed

- `tests/10-post-json-body.js`: `http.post(url, params, payload)` sent the headers as the body.
- `tests/06-rate-and-trend.js`: `googleResponse.duration.waiting` threw a TypeError.
- `tests/15b-groups-and-tags.js`: `Trend()` without `new` throws in k6 v1.
- `tests/18-counter-retry.js`: `retries == 0` did nothing, so the loop never
  stopped on success; the Trend recorded every attempt number instead of one
  value per iteration.
- `tests/17-counter.js`: retried on "not 404" while logging "not 200".
- `tests/11-threshold.js`: thresholds were 1 ms (`p(95)<001`) while the text
  promised 200 / 400 ms.
- `tests/14-cloud-load-zones.js`: thresholds used `amazon:us:dublin` and
  `amazon:us:mumbai` (they never match), and a `groupDuration` metric that
  did not exist; tags were written inside the check map.
- `tests/03-ramp-up-down.js`: `vus` + `duration` next to `stages`.
- `tests/promo.js`: `distribution` at the top level of options (ignored).
- `tests/05-checks.js`: read `body.data` from a response without it.
- Framework: `setUp()` was never called (k6 calls `setup()`); random strings
  started with `"undefined"`; the logger had a `JSOn` typo and printed the
  token; an empty `catch` hid every failure; options became `"undefined"` when
  `VUS` was not set.

## New

Lessons 09 (data-driven), 12 (scenarios and executors), 19 (test types),
20 (reports), 21 (browser), 22 (TypeScript); `docker-compose.yml`;
`scripts/smoke.sh`; GitHub Actions; Dependabot; Grafana provisioning; the
`docs/` folder; community files.

## Restored from the old version (Dec 28 audit)

A check of every old file against the modernized lessons found two small examples that had been
dropped; they are back, running against QuickPizza like the rest:

| Old | Now |
| --- | --- |
| `tests/08-http-get-parse-array.js`: `JSON.parse(response.body)` on a response that is an array, and a `data` array with nested number arrays (two mocky.io mocks) | Part 3 of the same lesson; QuickPizza's `/api/post` echoes the same two shapes (made-up names, no e-mail addresses) |
| `framework/utility/courseService.js`: Moodle calls sent as `application/x-www-form-urlencoded` | Part 2 of `tests/10-post-json-body.js`: a form body |

Everything else from the old version is in the table above or in the lessons (see
`docs/validation-report.md`). Deliberately not restored: the Moodle URLs, password and token,
the mocky.io and google/wikipedia URLs, the committed Postman converter output, and the
`git config` lines with the course author's name and e-mail.

## What you need to do

1. Install k6 v1 (`k6 version` should print v1.x) and Docker.
2. `docker compose up -d` before running tests.
3. If you used `env.sh`, copy `env.example.sh` to `env.sh` and fill in your values.
4. The old `env.sh` (a Moodle admin password and a web-service token) is still
   in the Git history of this public repository. If that Moodle instance
   still exists, change the password and revoke the token. Rewriting the
   history is optional and is the owner's decision.
