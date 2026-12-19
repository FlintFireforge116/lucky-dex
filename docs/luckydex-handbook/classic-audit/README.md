# Classic TCG audit 01 — compact board and hand rules

Source: uploaded lucky-dex-main.zip, 19 December 2026. This is an evidence supplement, not a replacement for source/docs/LUCKYDEX_MASTER_RULES.txt. No gameplay changes. Labels retain the master contract meaning. Runtime source paths below are relative to source/app/src/main/assets/.

## Shared rules

| Status | Rule | Evidence |
|---|---|---|
| CURRENT | 30-card deck, seven opening cards, five physical Prizes, three default Bench spaces, first-turn Energy enabled | tcgp-battle-core.js:295–296, 343 |
| CHECK | Historical five-Bench/four-point design conflicts with current three-Bench/five-Prize implementation; preserve current until user decides | Master rules, search `historical approved design` |
| LOCKED | Eight-card hand cap for both sides; ordinary draw at cap leaves deck untouched | core:240–266; master:2168 |
| LOCKED | Mandatory return-to-hand is not cancelled by full hand; oldest excess physical refs go to bottom of owner's deck; newest returned cards preserved | core:253–266; master:2168 |
| CURRENT | Empty deck does not cause normal deck-out loss; turn draw skipped and logged | core:480–486 |
| CURRENT | Opening hand is drawn then ensured to contain eligible opening Basic; automatic setup fills eligible Bench positions | core:270–293 |
| CURRENT | Dynamic Bench capacity bounded 0–8; card effects can expand or restrict it, Dust Field limits to two | core:197, 3995–4012 |
| CURRENT | LV.X requires matching Active previous level; BREAK can evolve Active or Bench with normal evolution timing; VMAX/VSTAR require matching V | core:508–550 |
| LOCKED | Damage counters are not attack damage; printed pre-damage switches precede Weakness/Resistance | master:1246 |

## Card-specific hand audit

23 print records, eight distinct named effects. See hand-exceptions.json for exact text, IDs, descriptors and status. These are static findings, not fresh gameplay tests.

| Card / effect | Prints | Classification | Expected handling |
|---|---:|---|---|
| Corsola / Coral Glow | 1 | Indirect | Printed ceiling ten, shared cap eight |
| Unown / HAND | 1 | Locked | Keep 35-card threshold; normally unreachable (master:5685; effects:885) |
| Eevee & Snorlax-GX / Megaton Friends-GX | 4 | Locked | Extra Energy condition remains; draw toward ten but stop at eight (master:5710) |
| Dragonite-GX / Mach Delivery-GX | 3 | Indirect | Optional discard, then draw toward ten subject to cap; verify Done and full-hand outcome (effects:24070) |
| Billy & O'Nare | 1 | Check | Draw two; second draw requires ten, unreachable with cap. Do not lower threshold automatically; even threshold eight would leave no draw space. |
| Gholdengo / Celebration | 2 | Check | Exact 30 condition remains in resolver (effects:21717); two-Prize reward is normally unreachable. Design decision needed. |
| Mega Golurk ex / Restricted Activation | 3 | Explicit conversion | Runtime descriptor requires eight, printed ten; preserve existing conversion pending approval provenance review. |
| Morpeko V-UNION / All You Can Eat | 8 | Indirect | Draw toward ten subject to cap; eight collectible pieces are not eight separate Pokémon. |

## Next audit gates

1. Verify outcomes on both sides: hand at 7/8, mandatory return, empty deck, physical UID preservation; test v07195-classic-hand-cap-and-tools.test.cjs and v07254-legends-awakened-batch3.test.cjs.
2. Verify Mega Golurk attack legality at 7/8, including suppression and copied attacks. Verify Gholdengo and Billy & O'Nare remain as documented before proposing changes.
3. Audit all printed Bench-size and Prize-count assumptions, including Unown DAMAGE, JOIN, and dynamic Stadiums; do not globally replace five with three.
4. Audit generated Basic Energy vs physical cards, deck search/discard/recovery, first-turn attack/Supporter rules, evolution exceptions, KO/Prize values, status timing, then card-specific exceptions by era.
5. Update this supplement and master contract together for approved changes. Catalogue support FULL is not proof of every interaction. No APK or gameplay test performed for this documentation patch.
