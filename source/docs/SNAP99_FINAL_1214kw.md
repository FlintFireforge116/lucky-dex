# LuckyDex v0.69.1214kw — SNAP99 final catalogue

- All 120 registered prints now use their exact final collector number and name, in final print order. 114 regular prints and six secret Cosmic Stadiums. Remove provisional numbering flags and expose separate cardByNumber lookup (accepts padded numbers). Existing internal IDs and art keys remain unchanged. Never interpret a collector number as an internal ID: SNAP99-004 is still Charmander, print 028; collector number 004 is Surfing Pikachu δ.
- Finalize six delta names and five formerly prototype mystery names. All nine mystery names now use the printed question marks. Supersonic attack text refers to the final name. Ball Chansey now correctly counts as a Mystery Pokémon under the existing name-based rule.
- Align manual draft/editor copy grouping with the existing full validator and builder by stripping the trailing delta symbol for copy limits. Existing battle effects, art, preview registry and booster availability remain otherwise unchanged.
- Historical audit and Supersonic tests now expect final names/numbers; explicit legacy mystery-name tests use injected legacy names rather than accidentally testing the new names twice.
- Stable ID lookups and serialized card references checked on host. Actual on-device save restoration and Android/GitHub CI remain unverified. Printed names and numbers are final, but artwork/collection/shop/booster integration remains gated for later patches.

## Host evidence
- Final focused run: 89/89 passed, including nine new catalogue tests and legacy deck tests. Version guard passed. First broad run: 1664/1665 passed; single failure was the superseded Supersonic number assertion, subsequently corrected and passing in final focused tests.
- Final broad SNAP99 run: 1668/1668 passed.
