# SWSH Promos — Stage 11 (0.69.1041)

300/304 enabled; add Mewtwo V-UNION (159–162) and both Morpeko V-UNION art quartets (215–218, 287–290). Verified against pinned PokémonTCG data commit 90f27d0e14cefe48ccb2b8922a7a356b2fcf0072.

- Professor Oak (base1-88) discards all four pieces and draws seven, then assembly is legal on the same turn. Player and opponent regression tests cover all three new quartets.
- Mewtwo: typed Union Gain, heal 200, allocate 16 damage counters, 300 damage, passive Photon Barrier (prevents opposing attack effects, not damage).
- Morpeko: typed Union Gain, draw toward ten (locked Classic eight-card hand cap takes precedence), Burst Wheel counts physical Energy cards not Energy units (e.g. DCE counts once), discards all attachments, and Electric Ball. Both art quartets can assemble independently if complete; an incomplete first art cannot block the second. Once per game by name. Mixed-art quartets not enabled pending verification of corresponding physical piece positions.
- Automatic deck generation remains gated; manual decks and CPU assembly supported. Greninja's opposing Item immunity remains deferred for cross-era validation; its four prints are the last remaining. Full APK compilation and unusual cross-era interactions remain unverified.
- McDonald's regression gate, Lusamine TODO and previous assembly rules preserved.
