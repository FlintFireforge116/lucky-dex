'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const ref=(cardId,uid='energy')=>({cardId,uid});
function scene(side,actor='sm1-89',receiver='base1-58'){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;s.log=[];s.stadium=null;const foe=side==='player'?'opponent':'player';for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?actor:'base1-58',1,who+'a');b.bench=[{...core.makePokemonSlot(who===side?receiver:'base1-58',1,who+'b'),benchSlot:0}];b.hand=[];b.deck=Array.from({length:10},(_,i)=>ref('base1-58',who+'draw'+i));b.discard=[];b.energyDiscard={};b.energySupply=[];b.handEnergyUsed=false;b.energyUsed=false;}return {s,side,foe,us:s.sides[side],them:s.sides[foe],p:s.sides[side].bench[0]};}
function execute(h,index){
 const target=h.them.active;target.cardId='sv10-104';target.weaknessOverride='None';target.resistanceOverride='None';
 const attack=core.legalActions(h.s,h.side).find(a=>a.type==='attack'&&a.attackIndex===index);assert.ok(attack,'missing attack '+h.us.active.cardId);
 core.applyAction(h.s,h.side,attack);
 for(let i=0;i<20&&h.s.phase==='effectChoice';i++){const side=h.s.choiceSide,a=core.legalActions(h.s,side).find(x=>x.type==='effectChoice'&&!x.choiceSkip)||core.legalActions(h.s,side).find(x=>x.type==='effectChoice');assert.ok(a);core.applyAction(h.s,side,a);}
 assert.notEqual(h.s.phase,'effectChoice');return target.damage;
}
const prints=[['sm9-14',0,'Fire',50,30],['smp-SM158',0,'Fire',50,30],['smp-SM226',0,'Fire',50,30],['sm10-60',1,'Lightning',50,0],['sm11-65',0,'Lightning',30,0],['xyp-XY84',1,'Lightning',50,0],['xyp-XY124',1,'Lightning',50,0],['swsh9-79',0,'Fighting',60,10],['swshp-SWSH186',0,'Fighting',60,10],['sv6-123',0,'Metal',50,0],['rsv10pt5-34',0,'Lightning',50,0],['rsv10pt5-117',0,'Lightning',50,0]];
function converter(h,from,to){const source=core.makePokemonSlot('neo3-12',1,h.side+'converter');source.benchSlot=1;h.us.bench.push(source);const r={sourceUid:source.uid,targetUid:h.us.active.uid,from,to,turn:h.s.turnNumber};h.us.neoEnergyConversions=[r];return r;}
for(const side of ['player','opponent'])for(const [id,index,type,per,base] of prints){
 const label=side+' '+id;
 test(label+' counts Basic converted INTO required type and discards its original physical type',()=>{
  const h=scene(side,id),p=h.us.active;p.energy={[type]:2,Water:1};const r=converter(h,'Water',type);
  assert.equal(execute(h,index),base+3*per);assert.equal(p.energy[type],0);assert.equal(p.energy.Water,0);assert.equal(h.us.energyDiscard[type],2);assert.equal(h.us.energyDiscard.Water,1);assert.equal(r.targetUid,null);
 });
 test(label+' excludes Basic converted AWAY from required type',()=>{
  const h=scene(side,id),p=h.us.active;p.energy={[type]:3,Water:1};const r=converter(h,type,'Water');
  assert.equal(execute(h,index),base+2*per);assert.equal(p.energy[type],1);assert.equal(p.energy.Water,1);assert.equal(h.us.energyDiscard[type],2);assert.equal(h.us.energyDiscard.Water||0,0);
 });
}
for(const side of ['player','opponent']){
 test(side+' all-Energy override affects damage and discards original Basic types',()=>{const h=scene(side,'sm9-14'),p=h.us.active;p.energy={Water:2,Lightning:1};p.energyTypeOverride={type:'Fire',expiresTurn:h.s.turnNumber};assert.equal(execute(h,0),180);assert.equal(p.energy.Water,0);assert.equal(p.energy.Lightning,0);assert.equal(h.us.energyDiscard.Water,2);assert.equal(h.us.energyDiscard.Lightning,1);});
 test(side+' Basic-only Expedition conversion affects damage and leaves unrelated Special Energy',()=>{const h=scene(side,'sm9-14'),p=h.us.active;p.energy={Water:2};p.expeditionBasicFireUntil=h.s.turnNumber;p.specialEnergy=[ref('neo1-105','recycle')];assert.equal(execute(h,0),130);assert.equal(p.energy.Water,0);assert.equal(h.us.energyDiscard.Water,2);assert.deepEqual(p.specialEnergy.map(r=>r.uid),['recycle']);});
 test(side+' typed discard preserves Luminous Energy that was not eligible at the beginning',()=>{const h=scene(side,'sm9-14'),p=h.us.active;p.energy={Fire:2};p.specialEnergy=[ref('sm7-151','rainbow'),ref('sv2-191','luminous')];assert.equal(execute(h,0),180);assert.deepEqual(p.specialEnergy.map(r=>r.uid),['luminous']);assert.ok(h.us.discard.some(r=>r.uid==='rainbow'));});
 test(side+' suppression leaves converted-out Basic card count based on printed type',()=>{const h=scene(side,'sm9-14'),p=h.us.active;p.energy={Fire:2};const r=converter(h,'Fire','Water');h.us.bench[1].conditions={sleep:true};assert.equal(execute(h,0),130);assert.equal(p.energy.Fire,0);assert.equal(r.targetUid,null);});
}
