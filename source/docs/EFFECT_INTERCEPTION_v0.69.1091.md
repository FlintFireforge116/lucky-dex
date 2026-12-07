# Effect interception — stage 2 (0.69.1091)

Migrates Neo Destiny discard recovery (Spatial Distortion, WANT, Searchlight, Call Back, Mysterious Wing) to guarded physical-card removal. Choice generation skips protected discard piles; resumed choices re-check the live permission. A denied Stadium retrieval cannot displace the existing Stadium, and a denied revival cannot create or damage a new Benched Pokémon.

Additional direct attached-Energy discards in EX and modern Trainer handlers use shared operations. Energy Removal 2 and Flannery now filter Keep-protected targets; Flannery still discards a Stadium independently. No rollback or blanket cancellation. The existing card eligibility gates remain unchanged: this is a migration batch, not a declaration of global coverage. No new global count assertions.

Supplemental diagnostic: the historical v069138 Neo Destiny first-pass suite was also run. Two tests fail identically on 1090 and 1091 (obsolete deck editor source-string assertion and missing attack action for neo4-63). That extra historical suite is not added to the release preparation chain; its source and all existing release/CI tests are unchanged. The remaining targeted historical suites are included in full preparation.
