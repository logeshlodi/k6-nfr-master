/*
Environment configuration - one place for URLs and runtime settings.

Lesson: never hard-code URLs, users or tokens inside a test script.
The same script must run against every environment (local, CI, int ...)
without a code change. You only change environment variables:

  k6 run -e ENVIRONMENT=ci tests/01-first-script.js
  k6 run -e BASE_URL=http://my-test-server:3333 tests/01-first-script.js

Why this changed (2026 modernization):
- The old file pointed at a local Moodle (127.0.0.1:83/84) and at
  www.moodle.com as "prod". Load testing a real production site you do not
  own is never OK, so every environment now points at QuickPizza, Grafana's
  official k6 demo application, which you run on your own machine:

    docker compose up -d        (see docker-compose.yml)

- BASE_URL always wins, so CI or a teammate can point the suite anywhere
  they are allowed to test without editing this file.
*/

// Known environments. Add your own team's TEST environments here.
// Production is deliberately missing: run load tests only where you have permission.
// GRPC_ADDR is QuickPizza's gRPC service (lesson 24): host:port, no scheme.
export const environments = {
  // QuickPizza on your laptop (docker compose up -d)
  local: { BASE_URL: "http://localhost:3333", GRPC_ADDR: "localhost:3334" },
  // QuickPizza as a service container in GitHub Actions / GitLab CI
  ci: { BASE_URL: "http://localhost:3333", GRPC_ADDR: "localhost:3334" },
  // Example of a shared test environment - replace with your own URL
  int: { BASE_URL: "http://quickpizza-int.example.test:3333", GRPC_ADDR: "quickpizza-int.example.test:3334" },
};

// Which environment to use: -e ENVIRONMENT=int (default: local)
export const ENVIRONMENT = __ENV.ENVIRONMENT || "local";

if (!environments[ENVIRONMENT] && !__ENV.BASE_URL) {
  throw new Error(
    `Unknown ENVIRONMENT "${ENVIRONMENT}". Use one of: ${Object.keys(environments).join(", ")} or set BASE_URL.`
  );
}

// -e BASE_URL=... overrides the environment table (handy in CI and Docker).
export const BASE_URL = (__ENV.BASE_URL || environments[ENVIRONMENT].BASE_URL).replace(/\/$/, "");

// QuickPizza's public demo token, the same one Grafana uses in its own k6 examples.
// It is NOT a secret. Real tokens come from environment variables or a secret store,
// never from a committed file: -e QUICKPIZZA_TOKEN=...
export const DEMO_TOKEN = __ENV.QUICKPIZZA_TOKEN || "abcdef0123456789";

// Build a full URL from a path: url("/api/names") -> http://localhost:3333/api/names
export const url = (path) => `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;

// The same host for WebSockets (lesson 23): http -> ws, https -> wss.
// wsUrl("/ws") -> ws://localhost:3333/ws
export const wsUrl = (path) => url(path).replace(/^http/, "ws");

// -e GRPC_ADDR=host:port overrides the table, like BASE_URL.
export const GRPC_ADDR = __ENV.GRPC_ADDR || (environments[ENVIRONMENT] || environments.local).GRPC_ADDR;
