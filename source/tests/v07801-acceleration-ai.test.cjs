'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
function fixture(side,id,type,targets){
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:801,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active=core.makePokemonSlot(id,1,'source');p.bench=targets.map(([c,energy],i)=>({...core.makePokemonSlot(c,1,'b'+i),energy,benchSlot:i}));p.hand=[];p.deck=[];p.discard=[];p.energyDiscard={[type]:3};p.energyUsed=true;p.energyAvailable=false;p.handEnergyUsed=true;f.active=core.makePokemonSlot('base1-4',1,'foe');f.bench=[];f.hand=[];return s;
}
function hand(s,side,type,n){const c=C.CARDS.find(c=>c.basicEnergy&&c.subtype===type&&c.battleEnabled);s.sides[side].hand=Array.from({length:n},(_,i)=>({cardId:c.id,uid:'e'+i}));}
function step(s,side){const a=ai.chooseAction(s,side,'Expert',0);assert.ok(a);assert.ok(core.legalActions(s,side).some(x=>ai.sameAction(x,a)),JSON.stringify(a));core.applyAction(s,side,a);return a;}
function ability(s,side){const a=step(s,side);assert.equal(a.type,'ability',JSON.stringify(a));let n=0;while(s.phase==='effectChoice'&&n++<8){const c=step(s,side);assert.ok(!c.choiceSkip);}assert.equal(s.phase,'battle');return a;}
for(const side of ['player','opponent']){
 test(side+' repeatedly uses Ice Dance to charge Wailord rather than a fully charged Squirtle',()=>{
  const s=fixture(side,'swsh1-64','Water',[['base1-63',{Water:2}],['sm9-160',{Water:3}]]),p=s.sides[side];hand(s,side,'Water',3);p.active.energy={Water:2};
  ability(s,side);assert.equal(p.bench[1].energy.Water,4);ability(s,side);assert.equal(p.bench[1].energy.Water,5);assert.equal(p.hand.length,1);assert.notEqual(step(s,side).type,'ability');assert.equal(p.bench[0].energy.Water,2);
 });
 test(side+' Dynamotor accepts discard source and powers Zapdos instead of a charged Bench slot',()=>{
  const s=fixture(side,'swsh7-55','Lightning',[['base1-63',{Water:2}],['base1-16',{Lightning:3}]]),p=s.sides[side];p.active.energy={Lightning:2};ability(s,side);assert.equal(p.bench[1].energy.Lightning,4);assert.equal(p.energyDiscard.Lightning,2);assert.equal(p.bench[0].energy.Lightning,undefined);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));
 });
}
test('direct target acceleration chooses the meaningful recipient',()=>{
 const s=fixture('player','sm6-36','Lightning',[['base1-63',{Water:2}],['base1-16',{Lightning:3}]]),p=s.sides.player;p.active.energy={Lightning:5};hand(s,'player','Lightning',1);const a=ability(s,'player');assert.equal(a.effectTarget,'bench');assert.equal(a.effectBenchIndex,1);assert.equal(p.bench[1].energy.Lightning,4);
});
test('Ice Dance retains printed Water Bench restriction even with an uncharged off-type attacker',()=>{
 const s=fixture('player','swsh1-64','Water',[['base1-63',{Water:0}],['base1-16',{}]]),p=s.sides.player;hand(s,'player','Water',1);ability(s,'player');assert.equal(p.bench[0].energy.Water,1);assert.equal(p.bench[1].energy.Water,undefined);assert.equal(p.active.energy.Water,undefined);
});
test('Baxcalibur can power the Active Pokémon',()=>{
 const s=fixture('player','sv2-60','Water',[['base1-63',{Water:2}]]),p=s.sides.player;const source=p.active;p.active=core.makePokemonSlot('sm9-160',1,'wailord');p.active.energy={Water:4};source.benchSlot=1;source.energy={Water:5};p.bench.push(source);hand(s,'player','Water',1);ability(s,'player');assert.equal(p.active.energy.Water,5);
});
test('Malamar resolves an optional Psychic Recharge rather than skipping it',()=>{
 const s=fixture('player','sm6-51','Psychic',[['base1-63',{Water:2}],['base1-10',{Psychic:1}]]),p=s.sides.player;p.active.energy={Psychic:5};ability(s,'player');assert.equal(p.bench[1].energy.Psychic,2);assert.equal(p.energyDiscard.Psychic,2);
});
test('alternate Dynamotor direct target uses the same scoring',()=>{
 const s=fixture('opponent','swsh8-280','Lightning',[['base1-63',{Water:2}],['base1-16',{Lightning:3}]]),p=s.sides.opponent;p.active.energy={Lightning:3};const a=ability(s,'opponent');assert.equal(a.effectTarget,'bench');assert.equal(a.effectBenchIndex,1);assert.equal(p.bench[1].energy.Lightning,4);assert.equal(p.energyDiscard.Lightning,2);
});
