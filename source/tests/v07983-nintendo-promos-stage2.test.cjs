'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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

const nums=[1,2,31,32,33,37,38,39];
test('all eight legendary ex have separate ownership and two prizes',()=>{assert.equal(data.coverage().nintendoPromos.enabled,23);for(const n of nums){const c=data.cardById('np-'+n);assert.ok(c.battleEnabled&&c.pokemonEx&&c.prizeCards===2);assert.equal(data.projectOwnedCards([{setId:'np',number:String(n),quantity:1}])[0].gameplayId,c.id);}});
for(const side of ['player','opponent']){
 for(const [id,t,amount,otherDamage] of [['np-1','Water',60,10],['np-2','Fighting',80,0]])test(side+' '+id+' typed discard and spread',()=>{const {s,us,them}=scene(side,id);us.active.energy={[t]:4};const target=them.active,a=us.active,ownBench=us.bench.slice(),foeBench=them.bench.slice();attack(s,side,0);assert.equal(a.energy[t],3);assert.equal(target.damage,amount);assert.deepEqual(ownBench.map(x=>x.damage),[10,10]);assert.deepEqual(foeBench.map(x=>x.damage),[otherDamage,otherDamage]);});
 for(const [id,t,partners] of [['np-31','Fire',['np-32','np-33']],['np-32','Water',['np-31','np-33']],['np-33','Lightning',['np-31','np-32']]]){
 test(side+' '+id+' Gift moves one matching Energy and can be skipped',()=>{for(const skip of [true,false]){const {s,us,them}=scene(side,id);us.active.energy={[t]:2,Psychic:1};const a=us.active,b=us.bench[0];attack(s,side,0,choices=>skip?choices.find(x=>x.choiceSkip):choices.find(x=>!x.choiceSkip));assert.equal(a.energy[t],skip?2:1);assert.equal(a.energy.Psychic,1);assert.equal(b.energy[t]||0,skip?0:1);}});
 test(side+' '+id+' Lift requires both friendly partners',()=>{const {s,us,them}=scene(side,id);const has=()=>core.legalActions(s,side).some(x=>x.type==='retreat');assert.equal(has(),false);us.bench[0]=slot(partners[0],side+'bird1',0);them.bench[0]=slot(partners[1],side+'foebird',0);assert.equal(has(),false);us.bench[1]=slot(partners[1],side+'bird2',1);assert.equal(has(),true);});
 }
 for(const [id,otherId] of [['np-37','np-38'],['np-38','np-39'],['np-39','np-37']])test(side+' '+id+' Frenzy counts opposing named rivals, not allies',()=>{const {s,us,them}=scene(side,id);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);us.bench[0]=slot(otherId,side+'friend',0);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),0);them.bench[0]=slot(otherId,side+'rival',0);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),40);them.bench[1]=slot(otherId,side+'rival2',1);assert.equal(fx.modifierAmount(s,side,us.active,'attackDamage',data.cardById),40);});
 test(side+' Kyogre Tsunami Frenzy affects Active, not Bench',()=>{const {s,us,them}=scene(side,'np-37');us.active.energy={Water:1,Fire:2};them.bench[0]=slot('np-38','rival',0);const target=them.active,benches=them.bench.slice();attack(s,side,1);assert.equal(target.damage,80);assert.deepEqual(benches.map(x=>x.damage),[10,10]);});
 test(side+' Zapdos chooses exactly one friendly Bench target',()=>{const {s,us}=scene(side,'np-33');us.active.energy={Lightning:3};const b=us.bench.slice();attack(s,side,1,choices=>choices.find(x=>x.choiceBenchIndex===1));assert.deepEqual(b.map(x=>x.damage),[0,10]);});
 test(side+' Moltres discards all and only Fire Energy',()=>{const {s,us}=scene(side,'np-31');us.active.energy={Fire:3,Water:1};const a=us.active;attack(s,side,1);assert.equal(a.energy.Fire||0,0);assert.equal(a.energy.Water,1);});
}
