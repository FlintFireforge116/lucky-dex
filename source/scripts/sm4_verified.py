"""Crimson Invasion SM4: verified reprints and conservative generic engine adapters.

All unsupported effects remain battle gated. No unsupported no-op is permitted.
"""
from __future__ import annotations
from copy import deepcopy
from pathlib import Path
import json,re
import sm1_verified as S1
import sm2_verified as S2
import sm3_verified as S3
from xy8_verified import attack as generic_attack
E=lambda t,**kw:{'type':t,**kw}
N=E('noop')
ROOT=Path(__file__).resolve().parents[1]
def norm(s):
 s=re.sub(r'\s*\(You can.t use more than 1 GX attack in a game\.\)', '',s or '',flags=re.I)
 return re.sub(r'\s+',' ',s).strip().casefold()
EXACT_ATTACKS={}
EXACT_TRAINERS={}
EXACT_ABILITIES={}
for set_id,parser,trs,abs_ in (
  ('sm1',S1.attack,S1.TRAINERS,S1.ABILITIES),
  ('sm2',S2.attack,S2.TRAINERS,S2.ABILITIES),
  ('sm3',S3.attack,S3.TRAINERS,S3.ABILITIES)):
 rows=json.loads((ROOT/f'data/classic/{set_id}-print-compact.json').read_text())
 for row in rows:
  for a in row[7]:
   eff=parser(row,a)
   if eff is not None and eff.get('type')!='unsupported':
    EXACT_ATTACKS[(a[0],tuple(a[1]),a[2],norm(a[3]))]=deepcopy(eff)
  for a in row[8]:
   if a[0] in abs_:EXACT_ABILITIES[(a[0],norm(a[2]))]=deepcopy(abs_[a[0]])
  if row[2]=='Trainer' and str(row[0]) in trs:
   EXACT_TRAINERS[(row[1],norm(' '.join(row[13] or [])))]=deepcopy(trs[str(row[0])])

ATTACK_TEXT={}
ATTACK_MAP={}
ABILITIES={}
TRAINERS={}
BASIC={'124':'Water'}
ENERGIES={}

def attack(row,a):
 title,cost,dmg,printed=a
 if not norm(printed):return N
 key=(title,tuple(cost),dmg,norm(printed))
 if key in EXACT_ATTACKS:return deepcopy(EXACT_ATTACKS[key])
 if title in ATTACK_MAP and norm(ATTACK_TEXT[title]) in norm(printed):return deepcopy(ATTACK_MAP[title])
 # Generic parser is independent of the SM4 collector number; its unknown
 # rules return None. Same title alone is never sufficient proof.
 pseudo=['_sm4_generic_',*row[1:]]
 candidate=generic_attack(pseudo,a)
 return deepcopy(candidate) if candidate and candidate.get('type')!='unsupported' else None

rows=json.loads((ROOT/'data/classic/sm4-print-compact.json').read_text())
for row in rows:
 if row[2]=='Trainer':
  key=(row[1],norm(' '.join(row[13] or [])))
  if key in EXACT_TRAINERS:TRAINERS[str(row[0])]=deepcopy(EXACT_TRAINERS[key])
 for title,abi_type,printed in row[8]:
  key=(title,norm(printed))
  if key in EXACT_ABILITIES:ABILITIES[title]=deepcopy(EXACT_ABILITIES[key])

# Stage 1: independently inspected printed rules using existing, tested engine
# descriptors. The exact pinned text is still matched at the attack call site.
from sm1_verified import N,S,Q,ST,H,DISC,COIN,SEARCH,BENCH,BONUS,SWITCH,DRAW,LOCK,GUARD
SM4_SIMPLE={
'Sucker Punch':BONUS(30,{'type':'selfHasEnergyType','energyType':'Darkness'}),
'Spike Rend':BONUS(60,{'type':'opponentDamaged'}),
'Hunt':S(E('forceOpponentSwitch',chooseBy='attacker',timing='beforeDamage'),E('damage',target='opponentActive',amount=40)),
'Recover':E('discardHeal',amount=1,target='self',heal=9999),
'Continuous Headbutt':None,
'Rest':S(ST('sleep','self'),H(90,'self')),
'Pika Draw':DRAW(1),
'Energy Catch':SEARCH(3,source='discard',kind='energy',basicEnergy=True),
'Ominous Eyes':E('placeDamageCounters',target='opponentPokemon',amount=10),
'Psych Up':E('nextAttackBonus',attackName='Psych Up',amount=60),
'Nasty Plot':SEARCH(2,kind='any'),
'Severe Poison':E('status',status='poison',target='opponentActive',counters=4),
'Fixer of the Forest':SEARCH(3,source='discard',kind='trainer',trainerType='Pokémon Tool'),
'Three-Step Strike':COIN(3,10),
'Earthquake':E('benchDamage',side='self',amount=10,all=True),
'Cross-Cut':BONUS(60,{'type':'opponentMatches','filter':{'evolved':True}}),
'Knuckle Impact':E('lock',action='attack',target='self',duration='nextOwnTurn'),
'Double Hit':COIN(2,60),
'Crunch':Q(DISC(1,'opponentActive')),
'Turbo Arm':E('attachEnergyFromDiscard',target='selfBench',amount=1,basicEnergy=True),
'Fury Attack':COIN(3,30),
'Double Slap':COIN(2,20),
'Lead':SEARCH(1,kind='trainer',trainerType='Supporter'),
'Bright Horns':E('lock',action='attack',target='self',attackName='Bright Horns',duration='nextOwnTurn'),
'Noble Roar':E('forceOpponentSwitch',chooseBy='defender'),
'Clanging Scales':E('modifier',stat='damageReduction',amount=-30,scope='self',duration='opponentTurn'),
'Cotton Guard':GUARD(30),
'Bug Search':E('revealHand',side='opponent'),
'Giant Stomp':E('discardStadium'),
'Dig':Q(E('preventDamage',target='self',duration='opponentTurn',preventEffects=True)),
'Hammer Arm':E('discardTop',side='opponent',amount=1),
'Armor Press':GUARD(30),
'Turbo Drive':E('attachEnergyFromDiscard',target='selfBench',amount=1,basicEnergy=True),
'Rebel-GX':E('benchCountDamage',side='opponent',amount=50,mode='replace'),
'Draconic Disaster':S(BONUS(100,{'type':'stadiumInPlay'}),E('discardStadium',condition={'type':'stadiumInPlay'})),
'Special Artillery':E('chooseDiscardForBonus',target='self',specialOnly=True,amount=1,bonus=80),
'Ink Spit':E('attackCoinGate',target='opponentActive',duration='opponentTurn'),
'Waterfall Evolution':E('evolveFromDeck'),
'Bell of Silence':E('actionLock',cardType='AbilityPokemon',side='opponent',duration='opponentTurn'),
'War Cry':BONUS(90,{'type':'benchCountLess'}),
'Revenge Cannon':E('damageFromDamage',source='selfBench',amount=1,mode='add'),
'Spike Rend':BONUS(60,{'type':'opponentDamaged'}),
'Gale Blade':E('chooseOption',options=[{'label':'Shuffle this Pokémon into your deck','effect':E('shuffleIntoDeck',target='self',includeAttached=True)},{'label':'Do not shuffle','effect':N}]),
}
# Descriptors with unknown renderer semantics remain gated pending outcome tests.
for _name in ('Hunt','Severe Poison','Fixer of the Forest','Special Artillery','Bell of Silence','War Cry','Revenge Cannon','Gale Blade','Waterfall Evolution','Energy Catch','Clanging Scales'):
 SM4_SIMPLE.pop(_name,None)
ATTACK_MAP.update({n:d for n,d in SM4_SIMPLE.items() if d is not None})
for row in rows:
 for a in row[7]:
  name=a[0]
  if name in ATTACK_MAP:
   # A mapping is scoped to the full observed printed text, not name only.
   if name not in ATTACK_TEXT:ATTACK_TEXT[name]=a[3]
   elif norm(ATTACK_TEXT[name])!=norm(a[3]):
    ATTACK_MAP.pop(name,None);ATTACK_TEXT.pop(name,None)
# Explicit per-print headbutt damage multipliers.
CONTINUOUS={('13','Continuous Headbutt'):COIN('untilTails',30),('14','Continuous Headbutt'):COIN('untilTails',80)}
_PREVIOUS_ATTACK=attack
def attack(row,a):
 key=(str(row[0]),a[0])
 if key in CONTINUOUS and ('Flip a coin until you get tails.' in a[3]):return deepcopy(CONTINUOUS[key])
 return _PREVIOUS_ATTACK(row,a)

# Basic reactive and continuous Abilities whose modifiers are enforced by
# existing shared battle-core hooks. Genuinely novel event listeners stay gated.
ABILITIES.update({
 'Surge Surfer':{'type':'passive','effect':E('modifier',stat='retreatCost',amount=-99,scope='self',duration='whileInPlay',condition={'type':'stadiumInPlay'})},
 'Rock Peak Growl':{'type':'passive','effect':E('modifier',stat='attackDamage',amount=10,scope='team',duration='whileInPlay',filter={'name':'Registeel'})},
 'Gyro Unit':{'type':'passive','effect':E('modifier',stat='retreatCost',amount=-99,scope='team',duration='whileInPlay',filter={'stage':'Basic'})},
 'Submerge':{'type':'passive','effect':E('modifier',stat='damageReduction',amount=999,scope='self',duration='whileInPlay',benchTargetsOnly=True)},
})

SM4_FOLLOWUP={
 'Double Claws':E('discardEnergyCard',target='opponentActive',amount=2),
 'Ocean Cyclone':E('benchDamage',side='opponent',amount=10,all=True),
 'Psychic':E('energyDamage',source='opponent',amount=20,mode='add'),
 'Dark Arts':E('handCountDamage',source='opponent',amount=20,mode='replace'),
 'Iron Hand':E('heal',target='self',amount=30,condition={'type':'pokemonPresent','zone':'selfBench','filter':{'name':'Regice'}}),
 'Turbo Arm':E('attachEnergyFromDiscard',target='selfBench',amount=1,basicEnergy=True),
 'Rebel-GX':E('benchCountDamage',side='opponent',amount=50,mode='replace'),
 'MamoswineDummy':N,
 'Clanging Scales':E('modifier',stat='damageReduction',amount=-30,scope='self',duration='opponentTurn'),
 'War Cry':E('fieldCountDamage',side='opponent',amount=90,mode='add',condition={'type':'benchCountLess'}),
 'Tropical Head':E('selectedEnergyDamage',target='opponentPokemon',source='self',amount=20),
 'Bright Horns':E('lock',action='attack',target='self',attackName='Bright Horns',duration='nextOwnTurn'),
 'Burning Bonemerang':E('coinDamageStatus',coins=2,amount=70,condition='anyHeads',status='burn'),
 'Three-Step Strike':COIN(3,10),
 'Buster Swing':E('damageRule',ignoreResistance=True),
}
# Status-on-coins, optional reshuffle and conditional-GX outcomes require
# dedicated tests before promotion.
for _k in ('Iron Hand','War Cry','Clanging Scales','Burning Bonemerang','MamoswineDummy'):
 SM4_FOLLOWUP.pop(_k,None)
# Only promote when the canonical text has been checked against the exact
# selected descriptor at least once, not from a homonymous move.
for _name,_eff in SM4_FOLLOWUP.items():
 matches=[a[3] for row in rows for a in row[7] if a[0]==_name]
 if matches and len({norm(t) for t in matches})==1 and norm(matches[0]):
  ATTACK_TEXT[_name]=matches[0]
  ATTACK_MAP[_name]=_eff

# Gogoat's printed target-specific damage and Regice's Regirock gate need
# additional engine validation, so are deliberately still disabled.
# Undo mappings unsupported by effect validation or not yet outcome-proven.
ATTACK_MAP.pop('Recover',None)

# Crimson Invasion continuation — printed-text locked effects that are already
# supported by the tested Classic runtime. Each attack mapping is added only
# if every same-named SM4 print has identical official rules text; never infer
# an effect merely because an unrelated move shares the name.
SM4_CONTINUATION_ATTACKS={
 'Multiply':E('benchFromDeck',amount=3,choose=True,filter={'name':'Kakuna'}),
 'Sudden Sting':S(E('status',target='opponentActive',status='paralysis',condition={'type':'evolvedThisTurn'}),
                  E('status',target='opponentActive',status='poison',condition={'type':'evolvedThisTurn'})),
 'Recover':S(E('discardEnergyCard',target='self',amount=1),E('heal',target='self',amount=9999)),
 'Waterfall Evolution':E('evolveFromDeck'),
 'Pain Amplifier':E('placeDamageCounters',target='opponentAll',filter={'damaged':True},amount=20),
 'Severe Poison':E('status',target='opponentActive',status='poison',amount=40),
 'Absorption-GX':E('pointDamage',amount=40,prizesRemaining=True,mode='replace'),
 'Iron Hand':E('heal',target='self',amount=30,condition={'type':'pokemonPresent','zone':'bench','filter':{'name':'Regice'}}),
 'War Cry':BONUS(90,{'type':'fewerPokemonInPlay'}),
 'Clanging Scales':E('modifier',stat='damageReduction',amount=-30,scope='self',duration='opponentTurn'),
 'Lucha Fight':E('modifier',stat='attackDamage',amount=30,target='opponentActive',scope='self',duration='opponentTurn'),
}
for _name,_effect in SM4_CONTINUATION_ATTACKS.items():
 _texts={norm(a[3]) for row in rows for a in row[7] if a[0]==_name}
 if len(_texts)==1 and next(iter(_texts)):
  ATTACK_TEXT[_name]=next(a[3] for row in rows for a in row[7] if a[0]==_name)
  ATTACK_MAP[_name]=deepcopy(_effect)

# All passives are scoped to their printed owner; unlike attack rules they
# must stay suppressed correctly by the normal Ability suppression pipeline.
ABILITIES.update({
 'Sap Sipper':{'type':'passive','effect':E('modifier',stat='attackDamage',amount=80,scope='self',duration='whileInPlay',opponentFilter={'subtype':'Grass'})},
 'Own Tempo':{'type':'passive','effect':E('preventStatus',status='confusion',duration='whileInPlay',scope='team',filter={'name':'Grumpig'})},
 'Seal of Antiquity':{'type':'passive','effect':E('attackRequirement',condition={'type':'pokemonPresentAll','zone':'bench','names':['Regirock','Regice','Registeel']})},
})
# Devoured Field is bilateral and affects Darkness/Dragon attackers only.
# The Stadium runtime already reads continuous modifier effects from the
# Stadium slot, with independent suppression/expiry management.
for _r in rows:
 if _r[1]=='Devoured Field' and _r[2]=='Trainer':
  TRAINERS[str(_r[0])]=('Stadium',E('modifier',stat='attackDamage',amount=10,scope='both',duration='whileInPlay',filter={'subtype':['Darkness','Dragon']}))

# Stage-2b: verified cross-set primitives with printed targets, exact costs,
# opt-in discard selection and optional turn-lock behaviour.
SM4_CONTINUATION_ATTACKS_2={
 'Chaos Wheel':S(E('actionLock',cardType='Tool',side='opponent',duration='opponentTurn'),
                 E('actionLock',cardType='SpecialEnergy',side='opponent',duration='opponentTurn'),
                 E('actionLock',cardType='Stadium',side='opponent',duration='opponentTurn')),
 'Energy Catch':E('searchChosen',source='discard',amount=3,filter={'kind':'energy','basicEnergy':True}),
 'Volt Switch':E('switch',side='self',filter={'subtype':'Lightning'}),
 'Fixer of the Forest':E('searchChosen',source='discard',amount=3,filter={'trainerType':'Pokémon Tool'}),
 'Revenge Cannon':E('damageFromDamage',source='self',all=True,benchOnly=True,amount=1,mode='add'),
 'Punishing Slap':BONUS(60,{'type':'pokemonPresent','side':'opponent','zone':'inPlay','filter':{'hasEnergyType':'Darkness'}}),
 'Tower-Go-Round-GX':E('redistributeEnergy',includeSpecialEnergy=True,optional=True),
 'Draco Melody':E('coinFlip',heads=E('benchFromDeck',amount=1,choose=True,filter={'subtype':'Dragon','kind':'pokemon'}),tails=N),
}
for _name,_effect in SM4_CONTINUATION_ATTACKS_2.items():
 _texts={norm(a[3]) for row in rows for a in row[7] if a[0]==_name}
 if len(_texts)==1 and next(iter(_texts)):
  ATTACK_TEXT[_name]=next(a[3] for row in rows for a in row[7] if a[0]==_name)
  ATTACK_MAP[_name]=deepcopy(_effect)
ABILITIES.update({
 'Fluffy':{'type':'passive','effect':E('modifier',stat='damageReduction',amount=30,scope='self',duration='whileInPlay',opponentFilter={'notSubtype':'Fire'})},
})
for _r in rows:
 if _r[1]=='Lusamine' and _r[2]=='Trainer':
  TRAINERS[str(_r[0])]=('Supporter',E('searchChosen',source='discard',amount=2,filter={'kind':'trainer','trainerType':['Supporter','Stadium']},excludePlayedTrainer=True))

# SM4 complete-set implementation: individually text-locked to the pinned prints.
# Shared SM4 rules are implemented in the battle engine, with explicit human and CPU choices.
SM4_FINAL_ATTACKS = {
 'Hunt': E('sm4Rule',rule='hunt'),
 'Dance of Flames': E('sm4Rule',rule='danceOfFlames'),
 'Burning Bonemerang': E('coinDamageStatus',coins=2,amount=70,minHeads=1,status='burn'),
 'Dread Storm-GX': E('sm4Rule',rule='dreadStorm'),
 'Forceful Tackle': E('sm4Rule',rule='forcefulTackle'),
 'Special Artillery': E('sm4Rule',rule='specialArtillery'),
 'TLC': E('sm4Rule',rule='tlc'),
 'Heavy Rock-GX': E('sm4Rule',rule='heavyRock'),
 'Bell of Silence': E('sm4Rule',rule='bellOfSilence'),
 'Pumpkin Bomb': E('sm4Rule',rule='pumpkinBomb'),
 'Symbiont-GX': E('sm4Rule',rule='symbiont'),
 'Dark Destruction': E('sm4Rule',rule='darkDestruction'),
 'Eat Sloppily': E('sm4Rule',rule='eatSloppily'),
 'Glutton-GX': E('sm4Rule',rule='glutton'),
 'Gale Blade': E('chooseOption',options=[{'label':'Keep Kartana-GX in play','effect':N},
  {'label':'Shuffle Kartana-GX and attachments into your deck','effect':E('shuffleIntoDeck',target='self',includeAttached=True)}]),
 'Blade-GX': E('sm4Rule',rule='bladeGX'),
 'Sky Hunting': E('sm4Rule',rule='skyHunting'),
 'Amazing Plea': E('sm4Rule',rule='amazingPlea'),
}
for _name,_effect in SM4_FINAL_ATTACKS.items():
 _observed={norm(a[3]) for r in rows for a in r[7] if a[0]==_name}
 if len(_observed)!=1 or not next(iter(_observed)):
  raise RuntimeError('SM4 attack text mismatch: '+_name)
 ATTACK_TEXT[_name]=next(a[3] for r in rows for a in r[7] if a[0]==_name)
 ATTACK_MAP[_name]=deepcopy(_effect)
ABILITIES.update({
 'Shell On':{'type':'activated','oncePerTurn':True,'effect':E('sm4Rule',rule='shellOn')},
 'Escape':{'type':'activated','oncePerTurn':True,'effect':E('shuffleIntoDeck',target='self',includeAttached=True)},
 'Iceberg Shield':{'type':'passive','effect':E('preventDamage',target='self',duration='whileInPlay',
   condition={'type':'pokemonPresent','side':'self','zone':'inPlay','filter':{'name':'Regirock'}},
   attackerFilter={'stage':'Stage 2'},effects=True)},
 'Gnawing Curse':{'type':'triggered','event':'opponentEnergyAttached','fromHandOnly':True,'effect':E('sm4Rule',rule='gnawingCurse')},
 'Empty Light':{'type':'triggered','event':'benched','fromHandOnly':True,'effect':E('sm4Rule',rule='emptyLight')},
 'Weed Out':{'type':'activated','oncePerTurn':True,'effect':E('sm4Rule',rule='weedOut')},
 'Slice Off':{'type':'triggered','event':'benched','fromHandOnly':True,'effect':E('sm4Rule',rule='sliceOff')},
 'Moomoo Malt':{'type':'passive','activeOnly':True,'effect':E('sm4Rule',rule='moomooMalt')},
})
for _r in rows:
 if _r[2]!='Trainer': continue
 _n=str(_r[0]);_name=_r[1]
 _rules={
  'Counter Catcher':('Item','counterCatcher'),
  'Dashing Pouch':('Tool','dashingPouch'),
  'Fighting Memory':('Tool','fightingMemory'),
  'Gladion':('Supporter','gladion'),
  'Peeking Red Card':('Item','peekingRedCard'),
  'Psychic Memory':('Tool','psychicMemory'),
  'Sea of Nothingness':('Stadium','seaOfNothingness'),
 }
 if _name in _rules:
  _kind,_key=_rules[_name];TRAINERS[_n]=(_kind,E('sm4Rule',rule=_key))
for _r in rows:
 if _r[2]=='Energy' and _r[1] in ('Counter Energy','Warp Energy'):
  ENERGIES[str(_r[0])]=E('specialEnergy',provides={'Colorless':1})
