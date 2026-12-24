# Postman to k6

Developers often already have a Postman collection for their APIs. Instead of
writing k6 scripts by hand, take their collection and environment, convert
them, then fix the generated script for load (unique data, dependencies
between requests).

## What is in this folder

| File | Purpose |
| --- | --- |
| `01-Ratings.postman_collection.json` | Sign up, log in, then create, get and delete a QuickPizza rating |
| `QuickPizza.postman_environment.json` | `baseUrl` plus the variables the requests share (`token`, `ratingId` ...) |
| `package.json` | Pins the converter version, so everyone generates the same script |
| `generated/` | Output of the converter - not committed (see `.gitignore`) |

## Run it

```bash
docker compose up -d          # from the repo root: starts QuickPizza
cd postman
npm ci                        # installs the converter locally (no global install)
npm run convert               # writes generated/script.js and generated/libs/
k6 run --vus 1 --iterations 1 generated/script.js
k6 run --vus 10 --duration 30s generated/script.js
```

## Why this changed (2026)

- `postman-to-k6` (the Load Impact package) is deprecated on npm. The
  maintained fork is `@apideck/postman-to-k6`, pinned in `package.json`
  instead of `npm install -g`, so the version is reviewable and Dependabot
  can update it.
- The old collection called a local Moodle with a real web-service token in
  every URL, so it only worked on one machine and published the token. The
  new collection uses QuickPizza, keeps the token in a variable that the
  LOGIN request fills in, and sends it in the `Authorization` header.
- The generated script and its ~5 MB of bundled libraries (lodash, chai,
  ajv ...) are build output, so they are generated, not committed.
- The old hand edit `generateRandomString` started every value with
  `"undefined"`. Unique names now come from a Postman pre-request script,
  so the fix lives in the collection and survives the next conversion.

## Lessons from converting a real collection

**Unique data.** A collection that works for one user often fails for ten:
the first course was created with a fixed short name, and every other VU got
"Short name is already used". Always replace fixed values with unique ones
(here: the pre-request script on SIGN UP).

**Chain the requests.** GET and DELETE need the id that CREATE returned. The
test script of CREATE saves it with `pm.environment.set("ratingId", ...)`
and the next requests use `{{ratingId}}`.

**Wait or retry, do not sleep blindly.** If an API creates data
asynchronously, GET may run before the data exists. Do not add a fixed
2-second sleep. Retry the GET every second, at most 3 times (see
`tests/18-counter-retry.js`). If it still is not there after the retries,
that is a performance finding.

**One user first.** Always make the script pass with 1 VU and 1 iteration,
then add load.

**Is it a defect?** With many VUs the old Moodle test returned
`dml_write_exception: Error writing to database`. Think about the domain
before you log it: only admins create courses, so many admins creating
courses at the same second is unlikely. It is still a defect, but its
severity depends on the design: low if it only happens under unrealistic
load, high if it shows a concurrency flaw in how the database is written.
Domain knowledge about your product matters most.

**Overhead.** The converter bundles large libraries into every VU (see
`tests/16-overhead.js`). For big load tests, rewrite the important flows as
plain k6 scripts like `framework/tests/rating.js`.
