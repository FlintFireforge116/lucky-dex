# v0.69.1111 — Neo Revelation Parasect

Incremental source patch from 0.69.1110. Parasect (neo3-35) is battle and deck eligible; Neo Revelation is 65/66. Unown [K] remains gated, as do the two Fossil Ditto prints. Recovery count 174/177.

## Implementation

- The existing Allergic Pollen operation policy protects both discard piles (physical card UIDs and Basic Energy ledger) against Pokémon attacks and Powers/Abilities while an unsuppressed Parasect is in play. Sleep, confusion and paralysis disable it; poison and burn do not. Trainers/Stadiums, read-only counts and new discards are unaffected.
- Expanded the explicit named recovery-payload guard (125 rule names) and generic Diamond Gift effect. This avoids changing the independent attack damage or unrelated components of a sequence. Existing coin/choice-aware cases retain their separate guards; mixed branches are handled at the discard operation.
- Additional explicit guards for discard-zone Pokémon abilities in legalActions, Scrap Short's Tool payment, Upstream Spirits, Trash Cyclone, Ghostly Cries, Cast-off Shell, Hearsay, and other mixed handlers. Dragon Vortex, Energy Typhoon and Luna Turn retain damage but cannot recycle protected discard cards. Stormy Winds and Flaming Honk may still mill new cards. Sleep Pinchers uses the existing coin/status resolver.
- Classic uses modern Abilities as the equivalent of printed Pokémon Powers for this cross-era interaction. This is a project adaptation; do not treat it as a claim about official modern tournament legality.

## Validation scope

21 new tests cover both sides, passive metadata, Sleep Pinchers, the old and modern discard-zone ability actions, Trainer exemption, suppression, read-only damage, discard-ledger and physical-card preservation, stale selections, and mixed-source choices. Existing interception and recovery regression tests retained. The card is enabled with targeted regression coverage; a complete exhaustive audit of all custom effect handlers and all possible interactions in the historical catalogue has not been performed. Further unusual legacy interactions may need additional operation guards. Android APK/device testing remains outstanding.
