# Expansion filter cancellation verification

Stage 3G: Classic and Pocket simulated editor harnesses exercise an in-flight asynchronous builder promise. The test changes the category preference, checks the cancellation callback, then resolves the old promise with a synthetic successful result. The original draft count, dirty state and saved deck remain unchanged.

Validation: `node --test source/tests/v08214fm-tcg-deck-workspace-ui.test.cjs` — 17 passed, 0 failed, 0 skipped. No runtime changes. The synthetic result deliberately need not be a legal deck: the cancellation guard must discard it before application. This does not verify multi-candidate optimiser cancellation, actual browser rendering or Android behaviour.
