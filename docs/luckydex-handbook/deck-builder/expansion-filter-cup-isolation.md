# Expansion filters: Cup entry and exit audit

Classic editor harness now exercises normal → Cup → normal on the same editor instance, including category selection changes, requestLeave and close. Normal preferences and saved deck remain unchanged. Source assertions verify regular and Mystery Cup hosts supply rules, Back uses requestLeave, and home transition closes editors. These are not end-to-end browser navigation tests.

Pocket Cups admit a validated existing saved deck and lock the roster; no dedicated Cup editor exists in the inspected hub. Existing admission, resumption and reward tests retained. No new Cup editor added.

Validation: node --test source/tests/v08214fm-tcg-deck-workspace-ui.test.cjs source/tests/v08214gw-classic-cup-expansions.test.cjs source/tests/v08214jc-pocket-cups.test.cjs — 29 passed, zero failures or skips. Two new tests. No runtime or version changes. Actual browser navigation and Android verification remain pending.
