# Double Crisis Stage 3 — v0.69.969

32 of 34 numbered prints implemented. This release adds Claydol (11), Aqua Diffuser (23), Magma Pointer (24), Aqua Grunt (26), Aqua Great Ball (27), Magma Grunt (30), Magma Great Ball (31), Magma Secret Base (32), Double Aqua Energy (33), Double Magma Energy (34). Walrein (5) and Aggron (14) are not yet registered.

Great Balls search actual draw-deck Basic Energy, not the Energy Zone; matching Pokémon and Energy searches are independent. Tools can be attached normally but only confer attacks on the matching faction. Double Energy is restricted to matching faction Pokémon and expires at turn end following the existing EX4 convention. Claydol transfers only basic Energy to a different friendly Magma Pokémon. Grunts require a separate hand card and grant an extra draw only for a matching faction Pokémon. Magma Secret Base deals 20 counters on ordinary hand-to-Bench placement, excluding Team Magma Pokémon.

Printed references: https://limitlesstcg.com/cards/DCR?display=full and the individual English card pages at Bulbapedia.

Validation: 420 focused regression tests, 78/78 smoke scenarios, 0 errors, 0 warnings, 3 review flags. Full historical regression, Android compilation and rendering, and autonomous CPU deck quality not verified. The set remains mixed-only and incomplete. Special Energy and Tool attack behavior is covered in direct tests rather than general card-placement smoke alone.
