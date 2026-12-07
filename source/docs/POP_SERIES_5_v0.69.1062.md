# POP Series 5

17 English numbered prints. Source: https://raw.githubusercontent.com/PokemonTCG/pokemon-tcg-data/master/cards/en/pop5.json . Mixed-set only; two-card 150-coin boosters; remote artwork. Gold Star deck limit applies across prints.

## Validation and adaptations
- 68 focused tests; 1,489 release tests (13 + 1,244 + 232); 2,548 cross-set synthetic battle checks; no release test failures.
- 133/134 supplementary historical tests passed. Existing EX Delta Species Fire deck-selection assertion (missing ex11-58) also fails on 1061.
- Mew's Basic Energy deck search uses the finite hybrid Energy Zone with a coin flip per attempt when no physical Basic Energy remains in the draw deck. Its condition distinguishes historical Pokémon-ex from modern ex.
- Fixed the inherited Crystal Guardians Charmeleon Slash damage override (20, not 10). Original EX Emerald Rare Candy recognizes Delta suffixes on Basic Pokémon.
- Double Rainbow and Boost use existing evolved-only attachment rules; devolution cleanup is not independently certified here. Two auditor review flags (Bill's Maintenance and Mist) have passing outcome tests. No local Android build or artwork download verification performed.
