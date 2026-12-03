'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-black-bolt');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/zsv10pt5-print-compact.json');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless'].includes(t));
const ref=(cardId,uid)=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:types,opponentEnergyTypes:types});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sv10-104',who+'a');b.active.energy={};b.bench=[slot('sv10-104',who+'b',0),slot('sv10-104',who+'c',1)];b.hand=[];b.discard=[];b.energySupply=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sv1-30',who+'d'+i));}
 return {s,us:s.sides[side],them:s.sides[foe]};
}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s,choose){for(let i=0;i<30&&s.phase==='effectChoice';i++){const who=s.choiceSide;const choices=core.legalActions(s,who);const a=choose?.(choices)||choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip)||choices.find(x=>x.type==='effectChoice'&&x.choiceSkip);assert.ok(a,JSON.stringify(choices));core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,index,choose){act(s,side,a=>a.type==='attack'&&a.attackIndex===index);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}
const slotId=(n,uid,b)=>slot('zsv10pt5-'+n,uid,b);
const ids=[9,12,22,23,28,44,60,63,80,81,86,94,106,107,138,141,157,159,165,167,171];
test('21 new prints registered and supported, correct fossil number',()=>{assert.equal(pre.coverage().registered,163);assert.equal(pre.coverage().battleEnabled,163);for(const n of ids){const c=pre.cardById('zsv10pt5-'+n);assert.ok(c?.battleEnabled);assert.equal(c.number,String(n));assert.ok([...c.attacks,...c.abilities].every(a=>fx.supportsEffect(a.effect)));}assert.equal(pre.cardById('zsv10pt5-80').effect.type,'playFossil');assert.equal(pre.cardById('zsv10pt5-60').name,'Escavalier');});
for(const side of ['player','opponent']){
 test(side+' Meloetta can attack on first turn only while ability active',()=>{const {s,us}=scene(side,'zsv10pt5-167');s.turnNumber=1;s.firstSide=side;us.turnCount=1;us.active.energy={Psychic:1};assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'));us.active.abilitySuppressed=true;assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));});
 test(side+' Prism provides one rainbow on Basic, Colorless on evolved',()=>{const {s,us}=scene(side,'zsv10pt5-1');us.active.specialEnergy=[{cardId:'zsv10pt5-86',uid:'prism',provides:{Colorless:1}}];let e=core.effectiveEnergy(s,side,us.active);assert.ok(fx.canPayCost(e,'G'));assert.ok(fx.canPayCost(e,'R'));assert.ok(!fx.canPayCost(e,'GG'));us.active.cardId='zsv10pt5-2';e=core.effectiveEnergy(s,side,us.active);assert.ok(!fx.canPayCost(e,'G'));assert.ok(fx.canPayCost(e,'C'));});
 test(side+' Kyurem splash scales with opponent prizes',()=>{const {s,us,them}=scene(side,'zsv10pt5-28');us.active.energy={Water:3};them.active=slotId(49,'target');them.bench=[slotId(49,'a',0),slotId(49,'b',1)];them.prizesTaken=3;attack(s,side,1);assert.deepEqual(them.bench.map(p=>p.damage),[30,30]);});
 test(side+' Carracosta prevents damage from special Energy attacker',()=>{const {s,us,them}=scene(side,'zsv10pt5-43');us.active.energy={Psychic:5};us.active.specialEnergy=[{cardId:'zsv10pt5-86',uid:'prism',provides:{Colorless:1}}];them.active=slotId(23,'carr');attack(s,side,1);assert.equal(them.active.damage,0);});
 test(side+' Klinklang protects Metal-powered team, not unpowered targets',()=>{const {s,us}=scene(side,'zsv10pt5-63');us.bench=[slotId(49,'a',0),slotId(49,'b',1)];us.bench[0].energy={Metal:1};us.bench[1].energy={Water:1};assert.equal(fx.modifierAmount(s,side,us.bench[0],'damageReduction',data.cardById),20);assert.equal(fx.modifierAmount(s,side,us.bench[1],'damageReduction',data.cardById),0);});
 test(side+' Victini requires five Benched Pokemon',()=>{const {s,us}=scene(side,'zsv10pt5-12');us.active.energy={Fire:2};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));us.benchLimit=5;us.bench=Array.from({length:5},(_,i)=>slotId(1,'b'+i,i));assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'));});
 test(side+' Karrablast needs Shelmet in play for early evolution',()=>{const {s,us}=scene(side,'zsv10pt5-9');s.turnNumber=1;s.firstSide=side;us.turnCount=1;us.hand=[ref('zsv10pt5-60','esc')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'));const sh=data.CARDS.find(c=>c.name==='Shelmet'&&c.battleEnabled);assert.ok(sh);us.bench=[slot(sh.id,'shelmet',0)];assert.ok(core.legalActions(s,side).some(a=>a.type==='evolve'));});
}
for(const side of ['player','opponent']){
 test(side+' Fossil is an Item in hand and evolves into Tirtouga in play',()=>{const {s,us}=scene(side,'zsv10pt5-1');us.hand=[ref('zsv10pt5-80','fossil')];act(s,side,a=>a.type==='trainer'&&a.cardId==='zsv10pt5-80');const fossil=us.bench.find(p=>p.cardId==='zsv10pt5-80');assert.ok(fossil);fossil.playedOnSideTurn=us.turnCount-1;us.hand=[ref('zsv10pt5-22','tirtouga')];act(s,side,a=>a.type==='evolve'&&a.cardId==='zsv10pt5-22');assert.ok(us.bench.some(p=>p.cardId==='zsv10pt5-22'));});
 test(side+' Gear Coating recognizes Prism Energy on a Basic only',()=>{const {s,us}=scene(side,'zsv10pt5-63');us.bench=[slotId(1,'a',0),slotId(2,'b',1)];for(const p of us.bench)p.specialEnergy=[{cardId:'zsv10pt5-86',uid:p.uid+'prism',provides:{Colorless:1}}];assert.equal(fx.modifierAmount(s,side,us.bench[0],'damageReduction',data.cardById),20);assert.equal(fx.modifierAmount(s,side,us.bench[1],'damageReduction',data.cardById),0);});
}
