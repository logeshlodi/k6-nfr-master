# Choosing the machine that generates the load (the "runner")

On which machine should the k6 test run, and how big must it be? If the load
generator is too small, you see higher response times, more failures and
out-of-memory errors - and you blame the system under test for problems
that are really on your side.

## Rules of thumb

- **Avoid Windows for real load tests.** Windows uses more resources for
  itself than a minimal Linux machine and has lower default limits for open
  connections. Writing and debugging scripts on Windows is fine; generate
  serious load from Linux.
- **Start small and scale up.** Begin with a small VM (for example 1 vCPU,
  1-2 GB RAM, such as an AWS EC2 or Azure VM), install k6, run 20-50 VUs, and
  check that it copes. Then increase the VUs or the machine size step by step.
- **Plain scripts are cheap.** A script with simple ES2015+ code and little
  data generation at run time can run around 100 VUs on 1 vCPU / 2 GB RAM.
  Heavy data generation, big libraries (lesson 16) and browser VUs (lesson 21)
  need much more.
- **Watch the runner while the test runs.** Use the cloud console (EC2 /
  Azure monitoring) or `top` / `htop`:
  - CPU should stay below ~80% (never near 100%)
  - at least ~20% of memory should stay free
  - k6 prints out-of-memory and "insufficient VUs" warnings on the console
- **Network matters.** The runner's bandwidth and its distance to the system
  under test are part of the measured response time. Run close to where real
  users are, or use several load zones (lesson 14).

## Checklist before a test

- [ ] I have permission to test this system, in this environment, at this time
- [ ] The runner is Linux, sized for the planned VUs, with headroom
- [ ] OS limits raised for high load (`ulimit -n` for open files, port range)
- [ ] Smoke test passed with 1-2 VUs
- [ ] CPU / memory monitoring of the runner is open during the run
- [ ] The test data will not run out halfway through (unique users, ids)
- [ ] Monitoring of the system under test is ready (APM, logs, database)
- [ ] The team knows the test is running

## When one machine is not enough

- Split the test with `k6 run --execution-segment` on several machines, or
- use Grafana Cloud k6 (lesson 14), or
- run distributed on Kubernetes with the k6 Operator.

Reference: [Running large tests](https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/)
