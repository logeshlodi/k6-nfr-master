#!/usr/bin/env bash
# Run every lesson script for a few seconds and fail on any problem.
#
#   ./scripts/smoke.sh                   # all scripts, 2 VUs for 3 seconds each
#   ./scripts/smoke.sh tests/04-post-and-delete.js  # only the scripts you name
#
# Why a wrapper: k6 exits with 0 even when a script throws inside the
# default function (it logs the error and carries on). In CI that hides
# broken lessons, so this script also fails when k6 logs an error, and
# when a check failed. Thresholds still make k6 itself exit with 99.
#
# Browser lessons (they import k6/browser) run with their own options,
# because --vus/--duration would replace the browser scenario. They are
# skipped when no Chrome/Chromium is installed (set REQUIRE_BROWSER=true
# to fail instead, as CI does).
set -uo pipefail

cd "$(dirname "$0")/.."
export K6_NO_USAGE_REPORT=true

if [ "$#" -gt 0 ]; then
  scripts=("$@")
else
  mapfile -t scripts < <(ls tests/*.js tests/*.ts framework/tests/*.js)
fi

failed=0
have_browser() {
  [ -n "${K6_BROWSER_EXECUTABLE_PATH:-}" ] ||
    command -v google-chrome >/dev/null || command -v chromium >/dev/null || command -v chromium-browser >/dev/null
}

for script in "${scripts[@]}"; do
  load=(--vus "${SMOKE_VUS:-2}" --duration "${SMOKE_DURATION:-3s}")
  if grep -q '"k6/browser"' "${script}"; then
    load=()
    if ! have_browser; then
      if [ "${REQUIRE_BROWSER:-false}" = "true" ]; then
        echo "FAIL ${script}: no Chrome/Chromium found"
        failed=1
      else
        echo "SKIP ${script}: no Chrome/Chromium found"
      fi
      continue
    fi
  fi
  echo "::group::k6 run ${script}"
  log=$(mktemp)
  k6 run --no-color "${load[@]}" "${script}" 2>&1 | tee "${log}"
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
