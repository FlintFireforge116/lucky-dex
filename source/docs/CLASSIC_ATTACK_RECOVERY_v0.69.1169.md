# Classic attack damage and secondary recovery — v0.69.1169

User reports Klinklang (bw2-76) Charge Beam deals no damage when discard has no Energy, recalling Lycanroc Crunch. Current source neutral-board reproduction already deals 30 on either side; actual device board effects/build unknown. Prior Crunch fix was scoped to opposing Active Energy discard, not all recovery effects.

Confirmed shared defect: untyped attachEnergyFromDiscard returned no root choices when no matching Energy/recipient or insufficient same-type Energy existed. Post-hit recovery is not a declaration cost: empty choices now fall back to a plain attack, and one or more available units qualify for partial recovery. Explicit required/useCost and non-attack checks unchanged. This does not implement mixed-type multi-card recovery or globally relax arbitrary attack requirements.

43 targeted outcome and legality tests passed, covering 18 damaging prints on both sides, Klinklang with actual recovery, Turbo Storm partial recovery, Turbo Arm absent Bench and cost/Trainer/Ability negative controls. The neutral fixture excludes weakness/resistance and unrelated prevention. Device exact board needs reproduction if symptoms persist.

Final combined release gate: 841 focused + 195 historical = 1,036 passed. Additional historical Emerging Powers and Guardians Rising: 57 passed. No Android build/device verification yet.
