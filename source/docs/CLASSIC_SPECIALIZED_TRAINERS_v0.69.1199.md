# Classic specialized Trainer recipients — v0.69.1199

## Reuse and reproduction
Extend the existing shared `trainerTargetRequirement` / `targetRequirementMet` contract used by Grant, Bea and other printed recipient Trainers in v1198. The deck builder and final selection report already consume these contracts. Reuse the battle engine `matchesFilter` for immutable Pokémon criteria. No new card definitions, battle legality or runtime healing behavior. In v1198, a single ordinary Basic Pokémon plus a compatible Zone incorrectly scored several recipient-specific cards as useful. Initial identical 21-case suite: 1/21 baseline, 21/21 corrected. Expanded suite 28/28.

| Card | Audited prints | Executable rule / criterion |
|---|---|---|
| Great Potion | sm11-198 | direct heal, Active Pokémon-GX |
| Dragon Elixir | sv8-172 | direct heal, Active Dragon |
| Wally's Compassion | me1-132, me1-176, me1-186 | chooseTarget heal, Mega Evolution ex |
| Jacinthe | me3-75, me3-110, me3-122 | chooseTarget heal, Psychic |
| Rosa's Encouragement | me3-84, me3-114, me3-123 | sm12DiscardAttach, Stage 2, Basic Energy access |
| Philippe | me4-79, me4-110 | sm12DiscardAttach, Metal, Basic Metal Energy access |

## Scope
The static recipient contract ignores only the live `damaged:true` condition for audited single-route chosen heals; it does not remove it from the battle engine. A temporary change of Pokémon type or unusual alternative Energy sourcing is not assumed in the automatic draft. The two discard-attachment Supporter contracts check potential Basic Energy via the Zone or selected physical Basic cards; this does not promise the Energy is already discarded or that Rosa's Prize requirement is currently satisfied. Attached-Energy healing (Lana, Gardenia), unrestricted heals and manual deck legality remain unchanged. Positive and negative seeded Random/Competitive generated decks are validated, and manually retained mismatches remain legal and flagged. No APK/device verification. Generated-catalogue CI is separate.

Full local release gate: 3,327/3,327; extra standalone full-pool sweep not completed or counted.
