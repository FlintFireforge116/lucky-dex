# SNAP99 Stage 35 — expiry and Pokémon departure continuations

Requires exact Stage 34 source. Catalogue unchanged: 95/103 battle-enabled, all 63 original species. Both Cubone Tree prints and Evaluation remain gated. No release version bump or master notebook changes.

- Own-turn Miracle Energy expiry now groups physical eligible cards across Active and Bench, using an explicit serialized continuation at the existing expiry block. Earlier turn-end effects are not replayed. Other existing own-turn expiry paths use the shared attached-discard handler; their timing and suppression checks remain intact. Checkup expiry remains separate.
- Generic direct discardPokemon, discardSelf, attachment-discard returnToHand and Pokémon-only shuffleIntoDeck effects use shared recovery handling. Recovery selection preserves original target UIDs and discard ordering. Direct printed Cowardice (both Tentacool prints and Wishiwashi), Balloon Burst, Shattering Speed and Entangled Dive have bilateral save/restore tests. Nested legacy discard calls explicitly use automatic recovery rather than opening a choice that the calling sequence cannot safely resume.
- Tapu Koko Prism Star Dance of the Ancients and Shedinja Vessel of Life store their selected recipients through recovery; the Pokémon itself goes to the Lost Zone or becomes a Tool, not to the discard pile. Energy actually discarded from it can be recovered. Two older single-unit discard helpers now use the attached-discard functions.
- Tests cover both sides, normal/cosmic fixture signs, exact physical identities, save/restore, once per turn, New Moon, Wicked Wind, Spectral Breach, non-Grass expiry, end-turn healing and Checkup, and ordinary discard order without the Stadium.

## Verification
62/62 new tests; 1036/1036 cumulative Snap tests passed. Wider historical suite attempted but timed out before a complete result. No full APK or Android UI verification.

## Boundaries
Nested legacy discard sequences and effects from another player's origin (including delayed departure effects) still need safe grouped choice continuations; some complex KO rescue paths and legacy payments remain unaudited. Generic Pokémon-only shuffle discard path is wired but not directly exercised by a printed-card test in this batch. Evaluation unchanged. Both Stadium prints remain gated.
