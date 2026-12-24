# Runtime settings for the k6 lessons - copy, then load into your shell:
#
#   cp env.example.sh env.sh      (env.sh is in .gitignore, so it never gets committed)
#   source env.sh                 (Git Bash / macOS / Linux)
#   k6 run framework/tests/course.js
#
# Why: k6 reads operating-system environment variables through __ENV, so
# the same script runs on every machine and in CI. In CI you declare these
# as pipeline variables (GitHub Actions "env:" or GitLab CI/CD variables)
# instead of using this file.
#
# Never put a real password, token or key in a committed file. The old env.sh
# in this repo did that; it was removed in the 2026 modernization.

export ENVIRONMENT="local"                 # local | ci | int (see env.js)
# export BASE_URL="http://localhost:3333"  # overrides the environment table
export VUS=5                               # virtual users for the framework test
export DURATION="15s"                      # how long the framework test runs
# export QUICKPIZZA_TOKEN="..."            # only if your QuickPizza is not the public demo
