#!/usr/bin/env bash
# Run every lesson script for a few seconds and fail on any problem.
#
#   ./scripts/smoke.sh                   # all scripts, 2 VUs for 3 seconds each
#   ./scripts/smoke.sh tests/04-post.js  # only the scripts you name
#
# Why a wrapper: k6 exits with 0 even when a script throws inside the
# default function (it logs the error and carries on). In CI that hides
# broken lessons, so this script also fails when k6 logs an error, and
# when a check failed. Thresholds still make k6 itself exit with 99.
set -uo pipefail

cd "$(dirname "$0")/.."
export K6_NO_USAGE_REPORT=true

if [ "$#" -gt 0 ]; then
  scripts=("$@")
else
  mapfile -t scripts < <(ls tests/*.js framework/tests/*.js)
fi

failed=0
for script in "${scripts[@]}"; do
  echo "::group::k6 run ${script}"
  log=$(mktemp)
  k6 run --no-color --vus "${SMOKE_VUS:-2}" --duration "${SMOKE_DURATION:-3s}" "${script}" 2>&1 | tee "${log}"
  rc=${PIPESTATUS[0]}
  echo "::endgroup::"
  if [ "${rc}" -ne 0 ]; then
    echo "FAIL ${script}: k6 exited with ${rc}"
    failed=1
  elif grep -q 'level=error' "${log}"; then
    echo "FAIL ${script}: the script logged an error"
    failed=1
  elif grep -Eq '^\s+✗ ' "${log}"; then
    echo "FAIL ${script}: a check failed"
    failed=1
  else
    echo "PASS ${script}"
  fi
  rm -f "${log}"
done

exit "${failed}"
