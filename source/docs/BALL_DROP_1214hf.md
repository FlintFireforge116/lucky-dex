# 1214hf — Ball Drop polish

Live launches are uncharged; aiming and nudging remain. The complete static legend is in arcade help. Rare palettes and ball auras are presentation only. PERK is a weighted collectible; one per board at most, usable by a main ball before its last drop. It unlocks a three-way choice after all rewards settle, not after every drop. Ball Rain and Double Team remain unchanged.

New item sprites: Heavy and Sport from PokeAPI/sprites (https://github.com/PokeAPI/sprites/tree/master/sprites/items). Master, Dusk and Lure use matching locally redrawn pixel sprites because the retrieved PNGs failed decoding. Existing padded Poké, Great and Ultra Ball assets are reused. All use the same 30px padded sprite footprint.

The safe CI classifier will use full mode for this update because it changes shared arcade help and adds assets. No validation bypass is introduced.
