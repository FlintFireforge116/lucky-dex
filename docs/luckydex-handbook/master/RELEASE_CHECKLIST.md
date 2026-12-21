# Release and session checklist

## Before editing
- Read source/AGENTS.md, active roadmap, master rules and relevant handbook section.
- Verify actual HEAD, working tree, CI/device status and current version; never assume archive equals HEAD.
- Select a bounded issue; record intended behavior, source paths, affected formats and acceptance tests.
- Ask before changing approved rules, balance, save schema or visual direction.

## Implementation and testing
- Add regression fixtures including negative and boundary cases; preserve existing tests.
- Run targeted tests, then repository test command (`cd source && npm test`) when dependencies are available; inspect actual workflow for APK build steps.
- Preserve exact card identities, save compatibility, ownership, legal actions and hidden information.
- Report executed commands, counts, failures, skips, CI and device status separately. Never imply a build passed before CI completes.
- Update affected handbook and existing active roadmap/progress ledger; record source paths, commit/version and evidence status. Do not promote candidate records to verified without evidence.

## Delivery
- Provide bounded patch ZIP and Termux commands when requested; stage intended files only. Avoid destructive operations and force pushes.
- Documentation-only changes need no app version bump; existing CI may still trigger.
- Record unresolved issues, decisions and rollback approach. Device acceptance remains distinct from CI.
