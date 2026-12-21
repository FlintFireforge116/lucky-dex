# Pocket independent expansion filters — manual browsing

The editor accepts optional `host.expansionFilters` with canonical `pokemon` and `trainer` expansion arrays. Omitted scopes are unrestricted; empty arrays exclude that category. The workspace query applies the shared compiler before pagination, independently of the existing collectible-print search filter. Positive manual edits enforce the same scope; removals and saving existing drafts remain unrestricted by these preferences. Review retains existing cards and disables their add controls if excluded. Loaner cards are subject to the same scope.

This is an internal integration only: controls, persistence, automatic editor build wiring, recipe handling and Cup integration remain outstanding. No version change. Four new workspace tests and thirteen existing targeted tests passed; browser/device testing not performed.
