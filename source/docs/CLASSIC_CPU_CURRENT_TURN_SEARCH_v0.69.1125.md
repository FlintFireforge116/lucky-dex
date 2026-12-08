# Classic CPU planning — current-turn tactical search (v0.69.1125)

## Scope
Offline developer search only. `planCurrentTurn(observation, scenario, seed, config)` accepts an issued public observation, explicit hypothetical hidden zones and an independent simulation seed. No live UI decision hook or existing CPU policy has changed. The current implementation explores a single sampled world; it can overvalue a lucky hypothetical draw/coin result or action contingent on unknown information. Do not route its decisions into live battles until uncertainty-aware action selection, legal remapping, fallback and device performance are validated.

## Algorithm
- Fork detached simulation sessions at legal actions. Branches retain their own synthetic state and step counts; siblings and live state are unchanged.
- Search only the observer's current turn. Default beam width 6, maximum action sequence depth 8, maximum 96 attempted branches; configurable bounded ranges 1–16, 1–24, 1–512 respectively. Prefer evaluating end-turn/attack branches early so a small budget can still discover a complete line.
- Evaluate completed turn and terminal win/loss using the shared approximate board evaluator. Preserve own mandatory pending choices for further expansion rather than inventing a skip; stop before executing any opposing decision. A clean opposing promotion after an attack may be valued as an explicit, incomplete turn-boundary result without selecting a replacement; other unresolved opposing choices are not scored as completed lines.
- Deduplicate exact synthetic positions (including independent RNG and pending effect progress; excluding log); retain top-scoring candidates at each level. This is a bounded heuristic, not a proof of optimal play. Report search statistics and best synthetic action sequence. Action references and hypothetical diagnostics are developer-only and not directly reusable as live actions.

## Validation
`tests/v08125-cpu-current-turn-search.test.cjs`: 10 targeted tests covering both perspectives, attach/attack, alternative attack and attachment selection, evolution/attachment/attack sequence, KO promotion boundary, terminal victory, strict budgets, fork isolation, deterministic search and inaccessible hidden-card/RNG invariance. Registered in the standalone Gradle CPU planning audit and both local preparation chains.

## Next work
Use multiple independent sampled worlds, expected/robust outcome scoring, and replan on legitimate new observations rather than committing a clairvoyant plan. Improve evaluation of resources, attack effects, uncertainty and unresolved choices; expand strict observation coverage. Add safe live-action remapping and fallback, and measure runtime on real devices before activation. Only after current-turn tactical acceptance, extend to adversarial 2/3/4–5 alternating turns for higher difficulties. Preserve all existing legality, reveal provenance, and CPU loop safety constraints.
