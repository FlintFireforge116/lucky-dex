# Classic unified register — Audit 07

This is a static index of the six initial Classic audits, not a new rules authority or evidence of passing battles. All six original audits are included unchanged. The source-audit catalogue from the earlier Source Rule Audit is required for full catalogue lookups. Paths in catalogue references are relative to docs/luckydex-handbook; audit files are relative to this directory. All row offsets are zero-based; for wrapped JSON use records or entries as appropriate.

## Lookup workflow
1. Find exact print ID in unified-card-index.json (names are not unique).
2. Read the catalogue row for printed text and runtime descriptors; these may differ from original physical card wording.
3. Follow auditRows to the original records using unified-summary.json. Read the associated Markdown rule document for explicit exceptions and source references. An empty auditRows object means no match in these six inventories, not verified correctness.
4. Preserve original status and assessment. Engine support FULL is not an outcome test. Never infer an intentional conversion from a keyword candidate. Consult source/docs/LUCKYDEX_MASTER_RULES.txt and current engine before modifying a rule; flag conflicts rather than silently resolving them.
5. Record new outcome evidence with exact card ID, scenario, expected and observed result, test path, source revision and date. Test legality, resolution, CPU selection and deck-builder eligibility separately where relevant.

## Remaining work
Individual outcome tests, cross-era interactions, source drift checks and unresolved design decisions remain open. The hand audit contains explicit assessments; the other audits also contain named exceptions in their Markdown narratives, which are not automatically assigned to individual print IDs by this index. No gameplay changes or tests in this consolidation.
