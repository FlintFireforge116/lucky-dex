# LuckyDex v0.69.1214le — Professor Oak's Discovery deck-builder dependency

- Shared Classic synergy metadata now requires two distinct Pokémon Sign Stadium identities in the selected deck for Discovery to receive a finite automatic Trainer score. The battle engine's sign-number predicate treats the normal and Cosmic print of the same sign as one. Generic Stadiums do not qualify.
- The usual two-Stadium-copy cap remains; the ordinary builder can accept a second distinct Sign when Discovery is owned and eligible in the selected pool and there is room for Discovery, or when the two distinct signs were manually retained. No Stadium package is forced into otherwise unrelated decks.
- Explicitly retained manual Discovery copies remain legal and are preserved, but no extra dead copies are auto-added. Manual deck legality and battle resolution unchanged.
- 15 new targeted tests, 22 Mew compatibility tests and 19 phone-feedback/release tests passed. Broad multi-suite run timed out; Android and GitHub CI not verified.
