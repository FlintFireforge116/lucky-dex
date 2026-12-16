# LuckyDex v0.69.1214kv — SNAP99 final Trainer rules

- Snap Camera (final print 087) chooses an owned Pokémon in play, then optionally searches the physical deck for a Pokémon of that exact live card name, reveals the card and shuffles. The opponent's Pokémon and unrelated names are excluded. CPU chooses a matching board name and avoids playing the Item without a match. Final name migration remains separate.
- Pokémon Album (088) optionally returns up to three differently named physical Pokémon from discard to deck; no hand recovery. Each choice excludes already selected names and forbidden recovery prints. It works through Slime Mold Colony because it returns to the deck, not hand. Public bottom-insert evidence and final shuffle are recorded through the shared knowledge hooks.
- Fighting Magmar (091) and Professor Oak's Evaluation (113) are Rare, independently limited to one per name, not ACE SPEC; their existing battle resolution is unchanged. Snap Camera and Pokémon Album use independent one-copy limits too (assumption: the final export does not specify a shared Diamond pool). Full validation, draft/manual editor and both auto-builder room paths enforce these limits. Ordinary ACE SPEC rules remain intact.
- Superseded tests for the old search modes and ACE SPEC designation updated to the printed rules; obsolete Album mode mapping removed. Stable development IDs/numbering, artwork and booster economy unchanged. Existing print formatting retained. Full higher-tier decision quality, additional builder seeds, APK and GitHub CI not verified.

## Host evidence
- Final focused run: 86/86 passed, including 25 new tests; version guard passed. Competitive and Random SNAP99-only Fire build at seed 91 both returned legal decks with one Camera and one Album.
- Broad SNAP99 run timed out after 879 completed passing tests, no failures observed in that partial output. This is not a full regression pass. Run the entire suite in CI before considering release verified.
