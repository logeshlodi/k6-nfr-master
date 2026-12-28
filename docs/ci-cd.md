# Performance tests in CI/CD

## Why

Developers push code, unit tests run, and then a short k6 test checks that
the change did not make the system slower. Finding a regression on the day it
was written is far cheaper than finding it in a release test.

## What runs where

| When | Test | Where |
| --- | --- | --- |
| Every pull request / push | Smoke (every script a few seconds) | `.github/workflows/ci.yml` job `smoke` |
| Every pull request / push | The same test in the `grafana/k6` Docker image | job `docker` |
| Every pull request / push | Results reach InfluxDB, Prometheus and Grafana | job `monitoring` |
| Every Monday | All of the above, to catch new k6 or QuickPizza releases | `schedule:` |
| Before a release (your project) | Load / stress test on a production-like environment | dedicated runner or Grafana Cloud k6 |
| Nightly or weekly (your project) | Soak test | dedicated runner |

## How the GitHub Actions workflow works

1. QuickPizza starts as a **service container** next to the job, so the test
   target is local to the runner.
2. `grafana/setup-k6-action` installs a pinned k6 version.
3. `scripts/smoke.sh` runs every script with 2 VUs for 3 seconds and fails on
   a non-zero exit code, an error logged by the script, or a failed check.
   (k6 exits with 0 when a script throws inside the default function, so the
   wrapper is needed to catch broken lessons.)
4. The Postman collection is converted and the generated script is run too.

## Gating a release on thresholds

k6 exits with code **99** when a threshold is crossed. Any CI system treats a
non-zero exit code as a failed step, so thresholds are your quality gate:

```js
export const options = {
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<300"],
  },
};
```

`tests/20-reports.js` also writes `results/junit.xml` (one test case per
threshold) that Jenkins, Azure DevOps and GitLab display as test results.

## GitLab CI

`.gitlab-ci.yml` shows the same idea: the `grafana/k6` image, QuickPizza as a
`services:` container with the alias `quickpizza`, `BASE_URL` pointing at it,
`rules:` for the default branch, merge requests and schedules, and one job
template reused with `extends:`. Import the repository into GitLab to run it.

## Jenkins and Azure DevOps

The pattern is the same everywhere: start the system under test (or point
`BASE_URL` at a test environment), install or pull k6, run
`./scripts/smoke.sh` or `k6 run`, publish `results/junit.xml`.

```groovy
// Jenkinsfile (declarative) - sketch
pipeline {
  agent { docker { image 'grafana/k6:1.8.3'; args '--entrypoint=' } }
  environment { BASE_URL = 'http://quickpizza-test:3333' }
  stages {
    stage('k6') { steps { sh 'k6 run tests/20-reports.js' } }
  }
  post { always { junit 'results/junit.xml' } }
}
```

## From another region: a container in the cloud

To measure what users far away feel, run k6 near them. On AWS the usual steps are:

1. **Image:** `FROM grafana/k6:1.8.3` plus your scripts (`COPY . /scripts`), pushed to a registry (ECR).
2. **Task:** an ECS task on Fargate, in the region you want to test from, runs that image once.
3. **Secrets:** the task reads tokens from Secrets Manager into environment variables; k6 reads them with `__ENV`.
4. **Role:** the task's role may read that one secret and write logs, nothing more.
5. **Results:** write to CloudWatch logs, or stream to Prometheus (lesson 25). The container's disk is gone afterwards.

Never paste access keys into a script, an image or a document: they stay in the image's layers and in Git history.
Not run here, because it needs an AWS account. Grafana Cloud k6 (lesson 14) does the same without the setup.

## Secrets

- Never commit tokens or passwords (this repository once did - see
  [migration-notes.md](migration-notes.md)).
- GitHub: *Settings > Secrets and variables > Actions*, then
  `env: { API_TOKEN: ${{ secrets.API_TOKEN }} }` in the workflow.
- GitLab: *Settings > CI/CD > Variables*, marked masked and protected.
- Read them in k6 with `__ENV.API_TOKEN`. Do not print them in logs.

## Reliable numbers

Shared CI runners have unknown, noisy hardware. Treat their results as a
smoke signal. For numbers you report, use a dedicated runner sized as in
[runner-sizing.md](runner-sizing.md), or Grafana Cloud k6.
