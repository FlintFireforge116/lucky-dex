'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),O=require('../app/src/main/assets/tcg-classic-opponents.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
for(const [type,seed] of [['Fire',45],['Metal',75],['Colorless',60]])test('Neo Revelation '+type+' recovery preserves scope, requested type and Energy legality',()=>{
 const r=O.generate({sets:['neo3'],type,seed,difficulty:'Advanced'});assert.ok(r.ok,r.error);assert.equal(r.cards.length,30);assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.every(id=>C.cardById(id).setId==='neo3'));assert.ok(r.cards.some(id=>C.cardById(id).types?.includes(type)));assert.deepEqual(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);assert.ok(r.energyTypes.length<=2);
});
function fixture(side='player',energy=1,damage=30){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:809,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active=core.makePokemonSlot('base1-46',1,'a');p.active.energy={Fire:energy};p.bench=[];p.hand=[{cardId:'base1-24',uid:'evo'}];p.energyAvailable=false;p.energyUsed=true;p.handEnergyUsed=true;f.active=core.makePokemonSlot('base1-58',1,'f');f.active.damage=damage;f.bench=[core.makePokemonSlot('base1-46',1,'backup')];f.hand=[];return s;}
function guard(s,side){const legal=core.legalActions(s,side),evo=legal.find(a=>a.type==='evolve');assert.ok(evo);return ai._test.preserveClassicKnockout(s,side,legal,evo,ai._test.publicPosition(s,side),3);}
for(const side of ['player','opponent'])test(side+' preserves immediate Scratch KO instead of unaffordable evolution',()=>{const s=fixture(side);const a=guard(s,side);assert.equal(a?.type,'attack');assert.equal(a.attackIndex,0);const selected=ai.chooseAction(s,side,'Expert',0);assert.equal(selected.type,'attack');core.applyAction(s,side,selected);assert.ok(s.log.some(e=>e.type==='ko'&&e.side!==side));});
test('does not block evolution if no immediate KO or evolved attack retains KO',()=>{assert.equal(guard(fixture('player',1,0),'player'),null);assert.equal(guard(fixture('player',3,30),'player'),null);});
test('Pocket does not use Classic KO preservation',()=>{const s=fixture();const legal=core.legalActions(s,'player'),evo=legal.find(a=>a.type==='evolve');s.format='pocket';assert.equal(ai._test.preserveClassicKnockout(s,'player',legal,evo,ai._test.publicPosition(s,'player'),3),null);});
test('coin-dependent KO is not treated as guaranteed; hidden Prize identities do not change the guard',()=>{
 const s=fixture('opponent',1,30),p=s.sides.opponent;
 p.prizes=p.prizes.map(r=>({...r,cardId:'xy11-102',faceUp:false}));assert.equal(guard(s,'opponent')?.type,'attack');
 p.active=core.makePokemonSlot('base1-58',1,'a');p.active.energy={Lightning:2};s.sides.player.active.damage=10;
 const a=core.legalActions(s,'opponent').find(x=>x.type==='attack'&&x.attackIndex===1);assert.ok(a);assert.equal(ai._test.projectedKnockout(ai._test.publicPosition(s,'opponent'),'opponent',a,3),0);
});
test('all twelve historical Neo Revelation generation fixtures remain legal',()=>{
 for(let seed=1;seed<=12;seed++){const type=['Grass','Water','Fighting','Fire','Colorless','Metal'][seed%6],r=O.generate({sets:['neo3'],type,seed:seed*15});assert.ok(r.ok,`${type}: ${r.error}`);assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.every(id=>C.cardById(id).setId==='neo3'));assert.ok(r.cards.some(id=>C.cardById(id).types?.includes(type)));assert.deepEqual(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);}
});
