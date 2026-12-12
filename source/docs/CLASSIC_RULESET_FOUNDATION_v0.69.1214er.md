# Classic30 shared ruleset foundation (ER)

Opt-in schema 1; normal generation and saved-deck behaviour are unchanged. Both `LuckyDexClassicTCGDeckBuilder.buildDeck(rows, options)` and `LuckyDexClassicTCGOpponents.generate(options)` accept `options.ruleset`. Use `LuckyDexClassicTCGRulesets.validate(cardIds, ruleset)` to validate a complete deck for a challenge; it adds restrictions to the existing core legality validator, not ownership/Energy Zone validation. Existing generator ownership and Energy checks remain in place. The browser asset is loaded before the builder.

Example (not a UI preset):
```js
const ruleset = {
  schema: 1,
  allowedSets: ['base1'],
  pokemonTypes: ['Grass', 'Colorless'],
  maxHP: 100,
  maxPrizeValue: 1,
  bannedMechanics: ['Rule Box'],
  maxTrainers: 26
};
```

Other supported keys: `pokemonStages`, `bannedCardIds` (specific prints), `minHP`, `minPokemon`, `maxPokemon`, `minTrainers`, `minSpecialEnergy`, `maxSpecialEnergy`. See module MECHANICS for supported names. Set restrictions apply to the exact printed set of every card (no automatic reprint or Trainer exceptions). Type restrictions apply to all printed Pokémon types, with no automatic Colorless exemption. They do not restrict the Energy Zone or conditional in-battle type changes. Rule Box uses catalogue flags and known rule-bearing Pokémon families, not an exhaustive historical printed-rule parser. Slot limits count physical copies, including individual special Pokémon pieces, not unique names; Basic Energy lives outside the 30 slots in Classic. Unknown/malformed fields and contradictory bounds are rejected rather than ignored.

Generation filters eligible inventory, runs an optimistic capacity check (passing it does not prove feasibility), uses the existing construction engine, and rejects candidates that fail the shared validator. The CPU's existing candidate selection and tier restrictions stay intact; the direct legacy BW10/BW11 rescue is bypassed for custom rulesets because it does not go through the common wrapper. Composition ranges are currently postconditions, not target-driven allocation, so a failed generation is not proof that no legal deck exists. A low Trainer limit or all-Pokémon deck may be feasible but unsupported by current construction heuristics. No restrictions are relaxed on failure.

ER does not add filter controls, preset persistence, tournament enforcement, rarity/generation mapping or custom battle rules. These remain separate work. The 12 smoke-test builds cover both player styles and all four CPU tiers in two restricted Base Set types, with all results independently revalidated through the shared API; see the JSON report. The eight new tests and 17 targeted compatibility tests passed, as did 30 shared expansion release contracts and copy-generator parity. No full regression, APK/device or tournament match test performed.
