# Developer and AI operating contract

Read this handbook and existing repository instructions before edits. Owner decisions override proposals. Never invent implementation details or claim tests ran when they did not. Inspect source and tests first; cite exact paths and symbols. Distinguish observed behaviour from intended behaviour.

For each change: establish baseline; select one bounded task; add regression tests; implement minimal coherent change; run relevant tests and build; update rulebook/card registry and changelog; report results and limitations. Preserve saves, card IDs, assets, format separation and existing workflows. Do not alter unrelated features or delete content to make tests pass. Never weaken tests to hide failures.

Autonomous sessions (proposed): use isolated branch/worktree, no direct main pushes, no force push, no credentials in logs, no external uploads, no destructive commands. Stop at configured deadline (e.g. 06:00 local), task budget or repeated failures. Checkpoint clean commits; leave failed experiments unmerged. Require owner approval for rule changes, economy changes, schema migrations, dependencies and large redesigns. Report commits, tests, failures, open decisions and APK status. Passing tests are necessary, not sufficient.

Mobile workflow: provide reproducible ZIP and Termux commands when requested; use dry-run checks, avoid overwriting unrelated files, stage only intended changes, and preserve the existing release process. Documentation-only updates need not change app version or trigger a release intentionally; existing CI may still run.
