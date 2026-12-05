# Double Crisis complete — v0.69.970

34/34 numbered cards playable. Adds Team Aqua's Walrein and Team Magma's Aggron. Power Blow scales with attached Energy units. Dual Blizzard pays two Water Energy from the attacker before selecting distinct opposing targets, applying Active weakness/resistance and ordinary Bench damage rules. Rock Stomp permits repeated optional Fighting Energy payments from across the friendly board; double faction Energy counts as two units. Boulder Storm damages only already-damaged opposing Bench Pokémon. CPU Rock Stomp payment prioritizes Bench energy and stops at an estimated knockout. Existing stage tests now verify completion dynamically rather than asserting an incomplete historical state.

Printed source: https://limitlesstcg.com/cards/DCR?display=full

Validation: 434/434 focused tests including 14 new tests; 86/86 strict smoke scenarios, 0 errors/warnings/skips, 3 review flags. Mixed-set deck eligibility retained. Full historical regression, cross-era corner cases, full autonomous CPU games and APK compilation/rendering not verified. Energy payments reuse the existing selected-payment framework; unusual cross-era energy conversion interactions have not been exhaustively tested.
