'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}

const id=n=>'smp-SM'+n;
test('Stage 20 identities and schema',()=>{assert.ok(data.coverage().smPromos.enabled>=246);for(const n of [70,164,195,216]){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Power Suction directs Energy to Deoxys only, once per turn',()=>{const {s,us}=scene(side,id(164));us.bench[0].energy={Fire:1};us.bench[1].energy={Water:1};act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.energy.Fire,1);assert.equal(us.bench[0].energy.Fire,0);assert.equal(us.bench[1].energy.Water,1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Power Suction can move Special Energy to a different Deoxys',()=>{const {s,us}=scene(side,id(164));us.active.specialEnergy=[ref('xy1-130','special')];us.bench[1]=slot(id(164),'dest',1);act(s,side,a=>a.type==='ability'&&a.source!=='bench');finish(s);assert.equal(us.active.specialEnergy.length,0);assert.equal(us.bench[1].specialEnergy[0]?.uid,'special');});
 test(side+' Psycho Boost reduces only next own turn base damage',()=>{const {s,us,them}=scene(side,id(164));us.active.energy={Psychic:3};attack(s,side,0);assert.equal(them.active.damage,100);act(s,foe,a=>a.type==='endTurn');attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Troubleshooting discards a Special Energy and heals 80',()=>{const {s,us}=scene(side,id(216));us.active.damage=100;us.active.energy={Fire:1};us.active.specialEnergy=[ref('xy1-130','special')];act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.damage,20);assert.equal(us.active.energy.Fire,1);assert.equal(us.active.specialEnergy.length,0);assert.ok(us.discard.some(x=>x.uid==='special'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Troubleshooting unavailable with only basic Energy',()=>{const {s,us}=scene(side,id(216));us.active.damage=100;us.active.energy={Fire:3};assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Critical Error discards up to ten selected physical cards',()=>{const {s,us}=scene(side,id(216));us.active.energy={Fire:1};us.deck=Array.from({length:12},(_,i)=>ref('sv1-30','d'+i));attack(s,side,1);assert.equal(us.discard.length,10);assert.equal(us.deck.length,2);});
 test(side+' Critical Error can stop early',()=>{const {s,us}=scene(side,id(216));us.active.energy={Fire:1};attack(s,side,1,c=>c.find(x=>x.choiceSkip));assert.equal(us.discard.length,0);});
}

for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Raging Destruction conserves cards and finite Fire supply',()=>{const {s,us}=scene(side,id(195));us.active.energy={Fire:1};us.energySupply=['Fire','Fire','Water','Fire','Fire','Fire','Fire','Fire','Fire'];const before=us.deck.length;flip(s,us,true);attack(s,side,0);const e=s.log.find(x=>x.reason==='Raging Destruction');assert.equal(e.results.length,8);assert.equal(us.active.energy.Fire,1+e.heads);assert.equal(us.deck.length,before-(8-e.heads));assert.equal(us.energySupply.length,9-e.heads);assert.ok(us.energySupply.includes('Water'));});
 test(side+' Raging Destruction does not create Energy from an empty Zone',()=>{const {s,us}=scene(side,id(195));us.active.energy={Fire:1};us.energySupply=[];attack(s,side,0);assert.equal(us.active.energy.Fire,1);assert.equal(us.discard.length,8);});
 test(side+' Dreadful Flames discards one from each opponent including Special Energy',()=>{const {s,us,them}=scene(side,id(195));us.active.energy={Fire:5};them.active=slot(id(195),'tank');them.active.energy={Fire:2};them.bench[0].energy={Water:2};them.bench[1].specialEnergy=[ref('xy1-130','special')];attack(s,side,2);assert.equal(them.bench.find(p=>p.uid===foe+'b')?.energy.Water??them.active.energy.Water,1);assert.ok(them.discard.some(x=>x.uid==='special'));});
 test(side+' Golden Wing splits two Energy before knockout',()=>{const {s,us,them}=scene(side,id(195));us.active.energy={Fire:5};them.active=slot(id(70),'golden');them.active.energy={Fire:2,Water:1};them.active.specialEnergy=[ref('xy1-130','special')];act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.phase,'effectChoice');let picked=0;finish(s,choices=>{const count=choices.find(x=>x.choiceOption===2);if(count&&picked===0)return count;const target=choices.find(x=>x.choiceBenchIndex===picked);if(target){picked++;return target;}return choices.find(x=>x.choiceOption===0);});assert.equal(picked,2);assert.equal([them.active,...them.bench].reduce((n,p)=>n+Number(p?.energy?.Fire||0),0),2);assert.ok(them.discard.some(x=>x.uid==='special'));});
}
