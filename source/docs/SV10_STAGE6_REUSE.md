# Destined Rivals stage 6 — v0.69.879 development candidate

Baseline: corrected v0.69.878, GitHub `fde62ca8c19383d19c3a6b2dd48906ede194ffaa`. Pinned upstream print blob `750a1fa00f22e3df5633c470b24191ec3369b3c0` inspected via GitHub (244 prints). Current source: 104 registered, 140 unregistered. Proposed candidate: +10 prints, 114 registered, 130 unregistered. `SET.complete` stays false. No claim of complete coverage or APK success.

## Reuse ledger
- 11 Dwebble: `evolveFromDeck`, shared compiler; sv6-135/188 Ascension.
- 12/186 Crustle: sv9-121 Destructive Drill `damageRule.ignoreEffects`; sv8pt5-40 Safeguard `preventDamage` with opposing Pokémon ex filter. Distinct reprint identities. No new rule.
- 53 Cynthia's Milotic: swsh11-56 Splitting Beam `multiTargetDamage`, opposing Bench 30 × 2.
- 76 Manectric: shared compiler and sv4-66 Raging Thunder self Bench 40.
- 91 Primeape: existing `sm9DragOff` amount 30; selected opponent Bench, real switch and damage, no new resolver.
- 167/222 Judge: sv4pt5-228 both hands shuffle and draw four.
- 243 Jamming Tower: sv6-153 / sm6-111 existing Tool suppression. Exact-ID allowlist in `globallySuppressedTools` needs the new reprint; no new suppression mechanic. Reuse earlier board compatibility test.
- 244 Levincia: sv9-150 stadiumAction, up to two Basic Lightning from discard.

The live source and shared exact-text compiler were inspected, as were 3,313 enabled cards in 15 prior catalogue modules. No complete local source checkout was available, so the full engine regression suite could not be executed in the author environment. The installer runs the new and historical gates before recreating the manifest. CI remains independently required. The larger unregistered backlog includes Team Rocket named interactions, Energy identity/attachment rules, new triggered and passive effects, Trainer cards, and alternate arts; these remain unregistered rather than being falsely marked complete. Muk's attacks have exact prior matches (sv8-60 and sv7-6), but its named Grimer prerequisite is not yet registered and must be implemented before enabling the line. Full reuse sweep (all prior sets and Pocket/Snap), further outcome verification and whole-set gap ledger remain outstanding. No changes to tournament gameplay.

## Candidate retry — Tera test fixture correction
First Termux attempt: 307/311 tests passed, four failures in the two new Bench damage tests on both sides. Installer reported rollback before commit. The common fixture used sv8-133 (Alolan Exeggutor ex, Tera) as each Benched target. Inspection of corrected 878 battle-effects source confirms that Tera protects either side's Bench against attack damage. Change default Bench fixture to ordinary sv8-11 (Zarude), retain exact 30/30 and 0/40 outcome assertions, and add both-side regression checks for mixed ordinary/Tera opposing Bench and friendly Tera-only Bench. No engine or card mapping changes in this retry. Actual execution of corrected tests and remaining smoke/CI gates pending.
