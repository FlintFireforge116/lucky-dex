# LuckyDex v0.69.960 — Southern Islands Stage 1

Baseline v0.69.959. Registers all 18 prints and enables 12: Pidgeot, Onix, Togepi, Raticate, Ledyba, Jigglypuff, Butterfree, Marill, Lapras, Slowking, Wartortle, Primeape. Uses existing engine descriptors and preserves separate print IDs, art URLs, historical resistance and evolution names. Supports collection projection and mixed decks; the set does not provide full evolution families and is marked mixedOnly. No changes to battle engine code.

Source: individual cards 1–18 at https://limitlesstcg.com/cards/SI (card statistics, attacks and effect semantics; compact fixture contains paraphrased mechanics, not a verbatim source dump). Bulk data endpoint unavailable in this environment.

Six gated cards: Mew (Rainbow Wave type-selection spread), Ivysaur (each side distributes healing after independent coin flip), Tentacruel (typed Energy-scaled coin draw), Exeggutor (typed Energy coin damage to chosen target), Lickitung (cross-side chosen healing and coin-gated targeting), Vileplume (conditional damaged Bench healing). Gated attack descriptors are placeholders and not legal for battle; set remains incomplete.

Validation: 104/104 focused regression tests (17 new), 42/42 strict synthetic attack smoke scenarios, zero audit errors/warnings/review flags/skips, shared version and Gradle source checks passed. Full historical regression, autonomous CPU strategy, APK and device testing not performed. Run `sh scripts/prepare-release.sh` for fast integrity verification or `sh scripts/prepare-release.sh --full` for the focused preparation chain.
