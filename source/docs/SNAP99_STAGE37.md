# SNAP99 Stage 37 — complete design roster / v0.69.878

Based on the user's successful v0.69.877 upload. All 108 planned prints enabled; six cosmic reprints retain their IDs, 102 numbered prints, and all 63 original species. Existing art keys preserved; new artwork remains for the user to capture. No Ekans bonus.

- 069 Flying Pikachu δ: Basic Water, 90 HP, free retreat, Lightning weakness. Frozen Friend borrows actual Benched Articuno Energy for attack costs, Dive Bomb payments and Jet Blast physical-card coin counts. Dive Bomb C 20, optional discard to Paralyze. Jet Blast W 20 per heads, independently assign each hit to either opposing Active or Bench.
- 070 ??? — Supersonic: Basic Metal, 60 HP, Sonic Barrier effect protection, MC 30 + 30 per other same-name Pokémon on either field, Confusion.
- 071 ??? — Poison Cloud: Basic Darkness, 130 HP, Thick Smog continuously poisons opposing Active, DDD Intense Fumes 20+80 if poisoned.
- 072 ??? — Camouflage: Basic Colorless, 80 HP, Adaptive Camouflage chooses a type once per turn and persists, CC Unknown Barrage 40.
- 075 Articuno's Egg: existing 40 HP Legendary Egg conventions. Hatch into Articuno, Burn and Paralyze; the affected Pokémon must flip two heads during eligible Checkup to recover from this Paralysis.
- 104 Todd Snap: Supporter, draw per opposing Benched Pokémon.
- 105 Fallen Logs: Stadium, both sides' Active Pokémon protected from opposing attack effects, not damage. Retains Bulbasaur's Hide Away synergy.
- 106 Reflecting Pool: Stadium, once each turn draw to match opposing hand size. Retains Weepinbell's Spit Up interaction.
- 107 Fighting Magmar: ACE SPEC Item, select two opposing Benched Pokémon then a payable attack. Attack resolver projects the selected Bench positions as virtual Actives without a movement event, restores physical positions before final KO/turn resolution. Attack costs, damage and discard effects resolve normally. Ends turn. Repeat-attack actions currently excluded; statuses do not remain on actual Bench Pokémon. Complex switch, targeting UI, legacy attack and CPU strategy interactions need real-device playtesting.
- 108 ??? — Transform: Basic Colorless, 60 HP, no attacks, Transforming can evolve into any Stage 1 or Stage 2 from hand with normal evolution timing. Preserve damage, physical attachments and stack.

Playtest boundaries: Sonic Barrier/Fallen Logs use shared effect prevention; card-specific bypasses and Jet Blast's per-hit modifiers/retaliation are not exhaustively audited. Fighting Magmar uses real attack resolution but unusual multi-step attacks and pending-choice presentation need further playtesting. APK compilation and mobile performance are not locally verified. No build gate intentionally bypassed. Fix concrete playtest findings rather than delaying the completed roster.
