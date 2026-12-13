# Classic CPU acceptance — 1214gq

Run from the repository root (Node 22 recommended):

```sh
mkdir -p ~/lucky-dex-benchmarks
node source/scripts/validate-classic-cpu.cjs --checkpoint="$HOME/lucky-dex-benchmarks/gq-full.json" --limit=4 > "$HOME/lucky-dex-benchmarks/gq-report.json"
```

Repeat the same command to advance by four matches; remove `--limit=4` to run all remaining games. Do not change the fixture selection, runtime, source or action cap for an existing checkpoint. Store checkpoint files outside the repo. A nonzero exit status is expected for incomplete samples or targets not met; read the JSON report. `--report-only=true` reads an existing checkpoint without playing games. `--retry-unresolved=true` explicitly reruns unfinished games; ordinary resumes do not silently replace them. If interrupted with a stale `.lock` file, remove it only after confirming that no writer is running. Do not run multiple writers on a checkpoint.

Default: all six difficulty pairs × three pinned mirrored decks × two seeds × four seat/start combinations = 144 matches. Existing targets: 65% adjacent tiers, 80% two tiers apart, 90% Beginner vs Expert. Draws count in the denominator. Results are descriptive; the minimum sample is not a statistical significance claim. Missing games and capped/unfinished games cannot count as victories. Search coverage distinguishes actual plans, forced choices, failed searches, and skips. Report host timing is not Android latency; this is the synchronous equivalent policy, not a WebView worker test. A completed match may still reveal search weaknesses; review diagnostics even if the win targets are met.

Verification: 10/10 selected tests (5 new acceptance tests, 5 checkpoint/evidence tests). Actual engine smoke capped at three actions and correctly reported unresolved. The 18-second full-budget pilot completed no fixtures; no difficulty win rates established. APK build not run locally. Numeric Android version, runtime CPU settings and gameplay unchanged.
