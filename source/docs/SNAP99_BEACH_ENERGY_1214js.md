# Pokémon Island Beach — typed Energy and protection (1214js)

Requires 1214jr. The previous pass prepared Sleeping Snorlax and fixed attachment movement. This patch addresses the two remaining Beach follow-up issues listed in that release note.

- Lawn Scythe tracks the actual physical card removed and its live Energy type *before* the removal. It then offers a single optional choice among remaining eligible Grass providers, including Special Energy and converted Basics. No bonus for a non-Grass first discard or for no removal. Exact Special Energy UIDs are preserved. Stale follow-up choices do not remove a replacement card.
- Playful Partnership's live text now matches the final Chansey print (008); it reduces opposing attack damage to Chansey, including Bench attacks, not allied attack damage or placed damage counters. Its existing own-Bench Eevee condition, Ability suppression and per-head Rollout bonus are retained. This does not change the legacy IDs or numbering.
- No final roster activation, save migration, new artwork, or unrelated changes. The supplied Beach archive contains earlier duplicate exports; the final numbered Chansey 008 and Scyther 011 were used as wording references.
- The installer checks anchors against the jr source and runs jq, jr and new js Beach tests before committing. It restores touched source files if validation fails. CI also runs the new suite. The patch was authored against GitHub commit 397a52f9160ed625735814daba9c9d821cd1af42; full repository and APK tests must run on the user's checkout, not assumed passed here.
