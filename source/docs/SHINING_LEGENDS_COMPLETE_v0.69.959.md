# LuckyDex v0.69.959 — Shining Legends complete

Baseline v0.69.958 (73/81). Adds the remaining eight prints: Croconaw (19), Shining Jirachi (42), Marshadow (45), Zoroark-GX (53, 77, 77a), Shining Arceus (57), Damage Mover (58). The set now has 81 distinct enabled prints and the complete flag is true.

Reference: individual card pages at https://limitlesstcg.com/cards/SLG (19, 42, 45, 53, 57, 58, 77, 77a). Compact fixture is a paraphrased implementation record, not a raw source dump.

- Plunge transfers all attached basic and Special Energy and switches the Benched Croconaw into the Active Spot, without a coin flip. No legal ability when the Active has no Energy.
- Stellar Reign returns all evolution layers, preserving damage and attachments. Existing hand-cap overflow behavior applies.
- Let Loose optionally resets both hands to four on entry from hand; Shadow Punch ignores Resistance.
- Trade discards one hand card to draw two; Riotous Beating counts every friendly Pokémon, including the Active. Trickster-GX copies opposing Active or Benched attacks without paying their printed Energy cost, with the game's single GX use consumed. Recursive copy-of-copy attacks are excluded by design; arbitrary cross-era interactions have not been exhaustively tested.
- Fabled Defense protects the friendly Bench from opposing attack damage while Arceus is Active, not from effect-based damage counters. Ultimate Arrow damages the opposing Active and Bench.
- Damage Mover requires a source with at least three counters and another Pokémon; allows a receiving Pokémon to be Knocked Out. Existing counter-movement restrictions remain in force.
- Marshadow is included in the app's unrestricted historical format even though the real Expanded format bans it.

Validation: `sh scripts/prepare-shining-legends.sh` passed: 450/450 focused tests (17 new), 268/268 strict synthetic attack/Trainer scenarios, no skips, errors, warnings or review flags; 149 effect definitions accepted. No full historical regression suite, autonomous CPU strategy, APK build or device test performed. Run `sh scripts/prepare-release.sh` for fast integrity verification, and `sh scripts/prepare-release.sh --full` for the complete focused preparation chain.
