# SNAP99 development stage 3
Requires Stage 2 applied to v0.69.876. No release version bump, art, shop or APK changes.

Four new battle-enabled cards: Scyther, Vulpix, Pikachu, Poké Flute. Ten of 101 planned slots now battle-enabled (nine Pokémon, one Item). All other slots remain gated.

- Scyther: Lawn Scythe allows choice of one physical Energy; if a Basic Grass Energy was actually removed and another remains, choose whether to discard one additional Basic Grass Energy. Special Energy providing Grass does not count as a Basic Grass Energy. Double Slash uses existing two-coin damage resolution. Targets with no Energy remain legal.
- Vulpix: Playful Dance uses existing chosen deck search with a healingItem filter based on structured heal effects and explicit printed healing text. Potion and Fluffruit (including Zapped Fluffruit) qualify. All Items with custom legacy effects have not been individually audited. Run Away uses existing switching, preserving evolution stacks and attachments.
- Poké Flute: existing removeStatus effect for allied Active, legal even if there are no conditions. Only actual successful hand play records a per-card, per-side turn marker after Trainer cancellation checks. No marker on retrieval or opponent's play. Existing Trainer-lock rules remain.
- Pikachu: passive attackDamageActiveOnly modifier if own Snap Flute turn marker matches current turn. Multiple Flutes don't stack. Ability suppression applies.
- Zubat: explicit user clarification: **never devolve Pokémon**. Movement of cards/Pokémon is permissible according to the actual Carry Away design; never remove evolution cards from the stack as a devolution effect. Carry Away/Fast Flap still need exact agreed wording before gameplay is enabled. Add evolved-stack regression tests when implemented.

No change to Oak's Evaluation or final numbering/rarities. Charmander, Snorlax, and Kangaskhan remain pending their additional mechanics. The Stage 2 catalogue-gate test now verifies its six specific cards rather than freezing the total to six.
