#!/usr/bin/env python3
"""Guard audited copy-cost definitions against regeneration restoring old flags."""
import runpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
for script, card_id, attack_name, source in (
    ('build-bw1.py', 'bw1-71', 'Foul Play', 'opponentActive'),
    ('build-bw4.py', 'bw4-102', 'Foul Play', 'opponentActive'),
    ('build-sm8.py', 'sm8-106', 'Nightcap', 'opponentPokemon'),
):
    module=runpy.run_path(str(ROOT/'scripts'/script))
    cards=module['generate'](module['get_source']()) if 'get_source' in module else module['generate']()
    card=next(c for c in cards if c['id']==card_id)
    attack=next(a for a in card['attacks'] if a['name']==attack_name)
    assert card['battleEnabled'] and attack['effect']=={'type':'copyAttack','source':source}, (card_id,attack)
print('Copy generator parity PASS: three regenerated source definitions preserve explicit copied use costs (BW09 inherits BW1).')
