# LuckyDex v0.69.1214ld — Psychic Bubble observation and retreat audit

The reported three-Mew board was reproduced with three Supersonic Magnemite and three ordinary Mew. Actual committed retreat and attack actions show the original broken bubble stays broken on the Bench and after moving Active again; the third attack against the original Mew deals 90 damage. This passes on either side. No card mechanic or artwork is changed: fresh Mew still starts intact and Lost Bubble still restores on heads. The Android report of same-card regeneration has not been reproduced; if that occurs again, capture the battle log (including Lost Bubble coin results).

The actual confirmed defect is that the Expert public observation allowlist previously rejected the broken-bubble flag and attack-packet marker. It now preserves the public boolean on each physical in-play Mew, and discards the settled attack marker rather than leaking its embedded live UID. New attacks increment the serial before resolving; pending effects still fail closed. Invalid bubble metadata still rejected.

27 focused tests passed (5 new); 83 related CPU and Mew regression tests passed. Actual Android retest and broader CI remain outstanding. No balancing/retreat-cost change was made.
