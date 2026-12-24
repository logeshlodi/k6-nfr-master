# Security policy

This is a learning repository; it has no deployed service. Still, please
report problems privately:

- a secret (token, password, key) committed to the repository
- a script or workflow that could load test a system without permission
- a vulnerable dependency that Dependabot has not caught

Use GitHub's **Report a vulnerability** button (Security tab) to open a
private advisory. Please do not open a public issue for these.

## Known history

An `env.sh` file with a local Moodle admin password and web-service token
was committed in 2022 and removed in the 2026 modernization. It remains in
the Git history. See [docs/migration-notes.md](docs/migration-notes.md).
