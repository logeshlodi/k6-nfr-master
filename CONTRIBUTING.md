# Contributing

Thanks for helping improve this learning repository.

## Ground rules

- **Test only systems you are allowed to test.** New lessons use QuickPizza
  on localhost (`docker compose up -d`) through `url()` from `env.js`. Never
  add a public website as a load target.
- **Keep the learning flow.** One concept per lesson file, numbered in order.
  Start each file with a comment: what the lesson teaches, how to run it, and
  (for changes) why it changed.
- **No secrets.** No tokens, passwords or keys in code, comments or commits.
- **Keep examples simple.** Show the enterprise pattern only where it helps.

## Workflow

1. Create a branch from `master`.
2. Make the change and run it: `./scripts/smoke.sh path/to/your-script.js`
3. Run the whole suite: `./scripts/smoke.sh`
4. Update the README roadmap table and `CHANGELOG.md` if you add a lesson.
5. Open a pull request using the template; CI must be green.

## Style

- ES modules, `const` / `let` (no `var`), 2-space indentation (`.editorconfig`).
- Name requests that contain ids with a `name` tag.
- Metric names without spaces.
- Use checks for every request you assert on, and thresholds for pass/fail.
