# Classic CPU intelligence handbook

Baseline: inspected repository archive lucky-dex-main-1.zip (pre-1214ll); 1214lm match evidence supplied by player. Do not treat historical preview-only notes as current production configuration. Existing master rules remain authoritative for locked mechanics.

## Difficulty and fairness
[CURRENT] Calibrated Beginner uses direct legal policy without speculative search; Intermediate searches own-turn combinations; Advanced up to three alternating turns; Expert up to five alternating turns with shared turn time/node budget and bounded extra attempts. Tactical difficulty and generated deck difficulty are separate. Auto uses calibrated tactics; explicit Lab overrides may use Standard or Calibrated; Off uses direct policy; shadow mode compares without executing proposals. Cups retain round difficulty. Source: tcgp-battle-ui.js:661–708, 1812, 2047–2049; tcgp-battle-planning.js:3496–3501.

[LOCKED design] Never inspect opponent unrevealed hand, deck order, hidden Prize identities or future RNG. Use own legitimate information, public board and history, and legally remembered reveals. Sample hypothetical worlds independently; they are not actual hidden state. Do not leak hypothetical identities in diagnostics. A plausible response is not knowledge of a player's actual hand. No rigged outcomes or privileged cards. Preserve same-tier legal fallback.

## Architecture
[CURRENT] Assets under source/app/src/main/assets:
- tcgp-battle-ai.js: direct tactical policy and safety integration.
- tcgp-battle-planning.js: observe, trackedObservation, knowledge ledger, sampleScenario, publicHypotheses, evaluatePosition, planCurrentTurn, planTwoTurns, planThreeTurns, planExpert, planAdaptiveExpert, mapLiveRoot and session factories.
- tcgp-battle-planning-worker.js: dedicated worker using shared catalogue/engine; only issued observation, own deck IDs, independent seed, bounded configuration cross the boundary. Return classified proposal and aggregate diagnostics.
- tcgp-battle-ui.js: profile selection, worker lifecycle, live legality mapping, diagnostics. Revalidate against fresh legal menu; stale proposals must not execute.

Decision sequence (planning.js:3438–3494): eligibility and budget checks; trackedObservation; classified forced root if applicable; hypothesis/search; map proposal to unique live legal action; otherwise return null for direct fallback. Replan after real actions, never execute a speculative sequence blindly. Mandatory choices and unsupported states remain legal direct decisions. Budget/cap skips are separate from attempted-search failures. A forced root is a selection but not a simulated search.

## Investigation CPU-OBS-001 [CHECK]
Player report v0.69.1214lm: Expert EX Cup champion 4/4, final 5–4 over 22 turns. 12/32 selected, zero forced, 20 unsupported-observation fallbacks, 6142 simulated actions, max attempt 574 ms, mean 188 ms, max turn planning 1642 ms, total 6001 ms, zero worker failures, 8 cap skips, 10 budget skips, all 12 selected searches five turns. 62.5% of attempted selections fell back; not 62.5% of all CPU actions. This is one match, not a controlled benchmark. Timing includes worker waits, excludes animations.

Player used Warp Point and Balloon Berry to expose Wailord ex and return a 20 HP Electrode to attack with its self-KO move. CPU initially left 40 HP Kingdra Active. Player reports only needing such tactics against Expert. This is positive playability evidence, not proof of CPU error: the CPU cannot know the two hidden Trainers. Exact card IDs and board snapshot unavailable. Do not invent Prize trade or attack damage details.

[PROPOSED] First reproduce unsupported observations with sanitized field/category diagnostics. Existing catch calls countHypothesisFailure(stats,reason,error); inspect its classification and UI allowlist before adding telemetry. Never log raw state or hidden identities. Identify first rejected public field, effect and lifecycle; audit semantics before projecting it; reject unknown payloads rather than blanket allowlisting. Add observer round-trip and actual outcome fixtures, hidden-state/RNG trap tests, stale-worker and fallback tests. Compare same pinned decks/seeds and seat/start combinations; report selected/attempted, forced, skips, reasons, achieved depth, work and timing separately. Keep current horizons, budgets and evaluation unless evidence supports a separate change. Test on Android; host timing is not device latency.

## Acceptance and maintenance
Historical acceptance source: source/docs/CLASSIC_CPU_ACCEPTANCE_v0.69.1214gq.md. 144 default matches: six tier pairs × three mirrored decks × two seeds × four seat/start combinations. Descriptive targets 65% adjacent, 80% two apart, 90% Beginner vs Expert; draws in denominator, unresolved not wins. No claim targets met. Run from root:
```sh
mkdir -p ~/lucky-dex-benchmarks
node source/scripts/validate-classic-cpu.cjs --checkpoint="$HOME/lucky-dex-benchmarks/cpu-audit.json" --limit=4 > "$HOME/lucky-dex-benchmarks/cpu-report.json"
```
Repeat with same source/configuration; incomplete samples can exit nonzero. Never reuse checkpoint across changed source or run concurrent writers. See original acceptance notes for retry/report-only options.

[PROPOSED maintenance rule] Every gameplay change updates relevant handbook section, source references, tests and verification status in same commit. Do not silently change locked rules. Record unresolved issues and distinguish device, CI and host evidence. This documentation patch changes no runtime code and executes no gameplay tests.
