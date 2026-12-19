# Classic damage and Special Conditions — audit 05

Scope: static inspection of supplied lucky-dex-main.zip. References are snapshot-relative line numbers in `source/app/src/main/assets/tcgp-battle-core.js` (core), `tcgp-battle-effects.js` (effects), and `source/docs/LUCKYDEX_MASTER_RULES.txt` (master). Current implementation is not necessarily approved design. No gameplay changes.

## Resolution contract

- Core 5458: Confusion is checked before attack resolution; tails ends the turn and deals 30 self-damage by default in Classic (custom amount possible), plus 30 for unsuppressed base5-43. Pocket defaults to zero self-damage.
- Core 5783–5808: Bench attacks use the separate Wide Lens matchup path; normally no Weakness/Resistance. Strength Charm ecard1-150 adds 10 to nonzero direct Bench damage. Active attacks apply qualifying attack bonuses before matchup.
- Effects 35842 onward: qualifying Professor Kukui +20 against opposing Active on its player's turn, Jamming Net −20 before matchup, then outgoing penalties. Zero damage is clamped. Effects 36111–36120 use printed additive or multiplicative Weakness and printed Resistance magnitude, with explicit exceptions. Do not assume every attack uses the same helper path: core 5822–5843 has separate bypass branches.
- Effects 35842–35925: post-matchup reduction, threshold prevention and coin prevention are separate operations. Ignore-prevention is not equivalent to ignore-all-defender-effects. Ancient Trait Δ Wild survives Ability suppression.
- Effects 27846–27852: counter placement adds directly to stored damage, bypasses matchup, but checks counter-placement blocking and relevant effect protection. Do not treat counters as attack damage or assume damage immunity blocks counters.
- Core 1755 onward: preview must not consume actual RNG or demand unresolved choices; variable damage may show ranges. Master 530 requires named next-turn boosts to match actual damage and preview.

## Conditions

Effects 29273: ordinary status application targets Active Pokémon only, respects effect protection and status immunity. Sleep, Confusion and Paralysis replace one another; Poison and Burn can coexist with these. Poison stores its amount (default 10); reapplication replaces the stored record rather than creating independent Poison stacks. Separate bonus sources may stack.

Core 2858–2877: normal checkup processes each Active in order: Poison, Burn, Sleep, Paralysis. Other card-specific checkup triggers occur earlier (core 2696 onward); do not describe this as the entire checkup sequence.

- Poison: stored base plus applicable modifier; each unsuppressed dp4-31 adds 10; Virbank bw8-126 adds 20; opposing bonus sources are separately evaluated.
- Burn: normally 20 before recovery flip. Heads clears unless a blocking effect applies. Full Flame ex12-74, qualifying aura or Scorching Scales can raise base to 40; sm5-23 raises it to 60; Torrid damage is a floor, not an additive bonus. Heat Metal dp7-97/dpp-DP31 forces tails.
- Sleep: normally one coin, all heads required. Listed two-coin modifiers do not multiply each other. SNAP99-143 skips its own normal recovery while unsuppressed. A stored double-tails KO flag can KO after two tails.
- Paralysis: normally clears at the end of the affected side's later turn; Freeze Burn two-coin recovery requires both heads.
- Immunity: effects 36187 onward checks attached Energy, Tools, Stadiums, types and live Abilities. Immunity is not universally equivalent to clearing existing conditions; audit each source separately.

## Exact exceptions and regression obligations

| ID / mechanic | Source-backed rule | Evidence |
|---|---|---|
| neo/e-Card vs EX Darkness Energy | historical post- vs pre-matchup +10 distinction | master 332–347 |
| Double Rainbow | −10 before matchup, including Swift and Bench | master 333, 353–354 |
| pl1-13 Rampardos | ignore Resistance and defending effects while unsuppressed | core 5735 |
| xy2 Harden | blocks damage ≤60 after matchup during designated turn | effects 35917 vicinity |
| bw4-85 / bw11-105 / bw11-RC19 | Smooth Coat flips to prevent actual damage | effects 35919 onward |
| sm11-207 / SNAPFLORIO-109 | two heads to recover Sleep | core 2871 |
| SNAP99-143 | own normal Sleep recovery skipped while Ability functions | core 2871 |
| sv2-193 | immunity to Sleep, Confusion, Paralysis | effects 36191 |
| swsh6-157 / swsh6-159 | Single Strike Poison / Rapid Strike Paralysis immunity respectively | effects 36192 |
| ex9-78 / ex9-80 / ex10-91 | checkup berries clear conditions / heal 20 at ≥20 / heal 30 at ≥30; consumed | core 2728–2737 |
| Feebas Submerge / Swablu Feathery | protect only eligible Bench targets | master 561 |

## Open verification queue

1. Compare actual and preview damage for additive Weakness, multiplier Weakness, Resistance-only bypass, full bypass and zero base damage. Include Feint regression from prior project history; not reverified here.
2. Test protection against damage, secondary effects, counter placement and status separately; include suppressed Abilities and Bench targets.
3. Test Poison replacement versus additive bonuses, both sides, checkup KO timing, and simultaneous Burn/Sleep.
4. Test all two-coin recovery combinations, immunity acquired after status, evolution/switch clearing, and paralysis expiry.
5. Audit SNAP99 Poison Cloud Vileplume and Mew shield against current source and user-approved wording before changing balance; no new balance decision made here.
6. Candidate JSON is lexical inventory, not proof of support or exhaustive coverage. Inspect custom rule handlers, nested effects, and catalogue records with missing text. Do not auto-edit card text or stats.

Existing regression entry points include `v07159-ex-damage-counter-attacks.test.cjs`, `v07186-swords-dance-damage-preview.test.cjs`, `v08172-secondary-damage.test.cjs`, `v08214ay-cpu-public-damage.test.cjs`, `v08214lk-hidden-legends-damage.test.cjs`. Not executed for this audit.
