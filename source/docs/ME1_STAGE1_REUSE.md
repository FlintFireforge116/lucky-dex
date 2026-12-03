# Mega Evolution Stage 1 — v0.69.896

78 of 188 prints, 62 distinct Pokémon and 16 alternate artwork prints. Upstream metadata checksum verified against the pinned source (see ME1_CANONICAL_SOURCE.json).

- Shared compiler and existing handlers for damage, coin flips, status, retreat locks, search, healing, switch, Energy discard, discard acceleration and evolution-triggered effects.
- Modern Mega ex uses explicit three-Prize metadata and does not end the turn on evolution. The legacy XY Mega end-turn rule remains unchanged. Actual evolutions and three-Prize KOs are tested for both battle sides.
- Ownership mapping, set picker, CPU and builder registration added. Standalone generation is gated while incomplete. Broader Expert generation keeps the existing comparison acceptance rule and extends the diversified fallback to a mature comparison pool when partial expansions are present.

Validation: 15 focused tests; 219 recent-expansion tests (includes the 15 focused tests); 12 Expert opening/battle tests; strict smoke 232/232, no skipped scenarios; 78/78 engine-compatible prints. No APK compilation or full historical regeneration performed locally. The original build gates remain in place.
