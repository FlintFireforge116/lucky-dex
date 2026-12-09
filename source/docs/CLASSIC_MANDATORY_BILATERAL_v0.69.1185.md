# v0.69.1185 — mandatory bilateral Energy discard audit

The shared bilateral resolver now also supports mandatory post-hit discard without the optional Keep Energy option. Audited local card text and effects distinguish unconditional “and/then” removal from “if you do” conditional removal.

- Independent: ex3-70 Numel Kindle (Fire), ex10-110 Typhlosion ex Kindle, dp5-19 Flareon Kindle, pl2-36 Walrein Cold Crush, hgss1-110 and hgssp-HGSS09 Typhlosion Flare Destroy. Resolve opposing discard even when own secondary payment cannot be fulfilled.
- Conditional: sm2-14 Oricorio Kindle, sm12-29/237 Torkoal Kindle, swsh10-87 and swshp-SWSH248 Kleavor V Axe Slash, swshp-SWSH041 Flareon Kindle. Opposing discard only after actual own payment.

All 12 use attack-side choice ownership, the original defending UID, physical card and projected type eligibility, original Basic provenance, Special UID, artwork, and protection context. The two exact sequence descriptors for Numel/Walrein are resolved as one continuation instead of merging two declaration-time selection fields. Genuine symbol costs remain required; Gym Kindle additional use cost and optional Dark Destruction/Radiating Heat not migrated.

Initial new suite 78/168 unchanged 1184, 168/168 corrected. Expanded 194/194. Historical sweep 550/550 including previous bilateral suite. Catalogue diagnostic 20,022 attack records, 38 review flags, zero exceptions. No CPU policy changes; copied attacks, generated catalogue, APK and device validation remain open.

Full local source release gate: 2,666/2,666, clean exit.
