# SNAP99 Beach: first live mechanics reconciliation — v0.69.1214jq

Baseline: jp print/metadata staging. Keep original development IDs, collector numbering, artwork exposure and set availability unchanged until the full final roster migration. The authoritative final exports are still staged separately.

## Changes to the existing Classic battle catalogue
- Meowth: Jump Out now moves one selected opposing attachment to the owner's deck and shuffles. Shared Corrosive Grab Lost Zone branch and the old default handler contract are unchanged. Basic ledger units are materialized through the existing original-type consumption and deck supplemental-card hooks; physical Special Energy and Tools retain their ref identity. A missing choice does not shuffle.
- Doduo: Squawk C and Trample CC, damage stays 20 to opposing Active and each opposing Bench; printed damage field blank. Preserve the runtime base damage of 20 so Active Weakness/Resistance and evaluation are handled by the existing attack resolver.
- Stump Pikachu: Nature’s Spark now flips for Paralysis; the Poké Flute +30 remains independent of the coin.

## Review of the other Beach prints
001 Butterfree, 002 Pidgey, 003 Pikachu, 004 Surfing Pikachu, 008 Chansey, 009 Ball Chansey, 010 Kangaskhan, 011 Scyther, 012 Lapras, 013 Eevee and 014 Snorlax: existing handlers reviewed against print text, no blanket effect re-generation. Need targeted follow-up: Scyther’s second discard with typed Special Energy; exact converted Basic provenance during Submerge/Pikachu Dash; Chansey's protection against non-Active attackers; all final printed names/rarity/number/weakness changes (including Ball Chansey) at roster migration. 015 Sleeping Snorlax is a new print: Yawn, Headbutt and bilateral active-only Stadium-from-hand lock still pending; must not prevent effect-driven Stadium placement. Do not enable it from metadata alone. No claim of exhaustive parity.

## Validation
Installer verifies legacy catalogue and effect source Git blob hashes, stages writes, checks syntax and version markers, and runs actual repo regression tests with rollback on failure. Historical Stage 8 Jump Out assertions are updated to reflect the new destination; direct no-shuffle handler and Corrosive Grab tests remain valid. Existing jp audit now expects Doduo's revised costs in the live catalogue. Full engine/CI testing must run in the user's checkout; local package validation is not an APK build.
