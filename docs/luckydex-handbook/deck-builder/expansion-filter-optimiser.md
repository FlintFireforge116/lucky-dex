# Independent expansion filters: optimiser verification

Stage 3H: fixed seed 42, four candidate attempts, actual catalogue and asynchronous builders. Classic Competitive (Base Set Lightning Pokémon, Scarlet & Violet Trainers, no Special Energy); Pocket Random (Genetic Apex Grass Pokémon, Space-Time Smackdown Trainers). Each attempt receives identical category restrictions. Every successful candidate and the selected result are checked for full deck size and allowed card categories. At least two distinct candidates are ranked in each case.

Initial Pocket Competitive fixture returned only one distinct candidate after deduplication; this is not a restriction violation. Random is used to exercise genuine multi-candidate comparison. No runtime changes. Workspace suite: 19 passed, zero failures/skips. Fixed candidate count bypasses the normal time budget for this test. CPU playtests, optimiser-specific cancellation and real browser/device checks remain outstanding.
