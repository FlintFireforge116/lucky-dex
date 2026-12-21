# v0.69.1214lo — Android test release

Consolidated expansion filter series, based on 1214ln. Classic supports Pokémon, Trainer and Special Energy scopes under the existing global scope; Pocket supports Pokémon and Trainer scopes. Existing draft cards remain removable; filters do not alter saved deck legality. Cup restrictions take precedence. Canonical gameplay identity remains the basis for expansion selection. Benchmark opponents retain format/global restrictions but not category preferences.

Host targeted regression: 107 passed, zero failed/skipped before version bump. Shared editor sheets use bounded viewport height and scrolling; visual rendering remains unverified because Chromium could not load the test page. CI and Android acceptance pending. No numeric Android version or signer change. Existing full-suite historical failures remain unresolved.

Device acceptance: Classic Base Set Pokémon / Scarlet & Violet Trainers / no Special Energy; Pocket Genetic Apex Pokémon / Space-Time Smackdown Trainers; test Competitive, Random, Build Around and manual browsing, preference persistence, draft retention, Cup isolation, cancellation, narrow-screen scrolling.
