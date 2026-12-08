# Classic CPU GX history, Trainer modifiers and Energy attack choices — v0.69.1152

## Scope and reuse

The v1151 generated Fairy benchmark exposed `neoTrainerModifier` and `sm10GXAttack` observation rejections and an unclassified attack root. Inspection of that exact deck's legal attack menus shows Wonder Bomb (`xyp-XY103`, attack 1) and Twin Grapple (`xyp-XY104`, attack 0) both emit `effectEnergyType` for Basic Energy choices. Those are plausible causes of the earlier unclassified root, not a confirmed replay of its exact action.

- Preserve the printed, resolved Trainer identity on supported finite modifier descriptors when it matches the direct printed effect's stat, amount, scope and duration, is non-Stadium and is not attack-originated. The existing modifier handler uses this identity for Neo Revelation Legendary Body immunity (`neo3-17`, `neo3-22`, `neo3-27`, only while Active); the real BW PlusPower (`bw1-96`) is an example. Unclassified nested/filter/source shapes still reject. No new damage rules.
- Force Canceler (`sm10-163`, `sm10-208`, `sm10-228`) checks `sm10GXAttack` only when its turn equals the current global turn. Drop expired markers without reading their UID; future markers reject; current markers remap only the active observer side's known public slot reference. Preserve the existing side-wide `gxAttackUsed` flag. No new GX usage policy.
- Match the two audited Mawile attack roots with exact public Basic Energy type, attack ID/index and a unique real legal menu entry. UID-dependent Special Energy choices, copied attacks with this selector, unknown modes and ambiguous entries still reject. Existing engine resolves coin flips and discard effects.

Ten new tests in `v08152-cpu-gx-modifiers.test.cjs` use actual PlusPower play and Wigglytuff-GX attack against Celesteela-GX on both sides, verifying detached damage and Active-only immunity, expired marker removal, persistent GX usage, exact Mawile choice menus, unknown/future references and invalid Trainer provenance. Existing direct effect suites `v07997-xy-promos-stage3`, `v08083-neo-revelation-recovery-stage6`, `v07296-black-white` passed 55/55. No production tactics or deck-generation changes.

## Validation and repeat match

Full preparation: 624/624 focused and 195/195 historical; additional directly affected suites 55/55, total 874 test executions. Version, Gradle and 30 expansion parity contracts passed. GitHub #1459–1461 in progress when checked; v1152 APK/device validation pending.

Same generated Fairy deck, deck seed 1234, battle seed 122, fixture 2: identical settings to v1151. Beginner wins by Prizes in 25 turns again. Expert 17/24 selections (15 four-turn, two one-turn boundaries, no five-turn); Beginner 36/36 (33 one-turn, three zero-turn boundaries). Both tiers have zero observation, hypothesis and unmapped-action errors. All seven fallbacks were Expert timeouts. Prior Expert 21/24 and Beginner 32/38; reduced compatibility failures do not imply improved strength or better Expert timing. Deadline-sensitive replay was run concurrently with regressions, so performance comparisons are not controlled. See adjacent JSON. Next priorities: reduce Expert timeouts, broader mirrored deck/seed tests, safe off-thread planning, and Competitive strategic reuse without homogenizing Random. Special Energy UID choices and broader nested modifier shapes remain unclassified.
