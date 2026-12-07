# v0.69.1112 — Neo Revelation complete (Unown [K])

Incremental patch from 0.69.1111. Neo Revelation is 66/66 battle/deck eligible. Recovery 175/177; two Fossil Ditto prints remain.

## Keep

The existing shared discardAttachedEnergy policy checks the live opposing board before discarding attached Energy. Unown [K] (neo3-58) is enabled. Its passive Pokémon Power works for all friendly Pokémon with Unown in their names, including itself, regardless of Sleep, Confusion or Paralysis. Normal ability suppression still applies. Basic and Special Energy, including converted Basic Energy, retain their identity. Owner attack and retreat payments, moving or returning Energy, damage, Special Conditions and Pokémon departure are unaffected. Modern Pokémon Abilities are treated as Powers for cross-era play; retain the existing Stadium exemption as a project adaptation, not a statement of a historical official ruling.

Migrated additional discard mutation boundaries in EX Crystal Guardians, Arceus, Emerging Powers, XY2, XY3 and XY8, including Continuous Crush, Deleting Glare, Crushing Hammer, Black Eyes, Whiplash and Thorough Crunch. The custom Florio Friendship Surge and Charged Roast discard paths also respect Keep. Preserve independent coin flips and damage; recheck protection at resolution of stale choices. Hidden Power remains a plain 10 damage attack for one Psychic Energy.

## Verification scope

The new tests include full catalogue eligibility, actual Hidden Power actions on both sides, repeated coin discards, legal/stale target selections, suppression and multiple Keep sources. Earlier shared Energy conversion and interception tests remain. This is targeted coverage of migrated handlers, not an exhaustive audit of every possible interaction across the entire catalogue. Android Gradle APK build and device testing remain outstanding.

Main recovery preparation passed all 476 tests. Supplemental historical suites reported 49 passes, 11 skips, and three failures in the old Florio move audit (Predator Plunge GX, Garden Flourish, and the all-attacks fixture). Re-running the Florio file with the v1111 effects and Neo Revelation assets reproduced the exact three failures; they are not introduced by this patch and remain outside this recovery release.
