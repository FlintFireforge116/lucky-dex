'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
const ref=(cardId,uid='energy')=>({cardId,uid});
function scene(side,actor='sm1-89',receiver='base1-58'){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;s.log=[];s.stadium=null;const foe=side==='player'?'opponent':'player';for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?actor:'base1-58',1,who+'a');b.bench=[{...core.makePokemonSlot(who===side?receiver:'base1-58',1,who+'b'),benchSlot:0}];b.hand=[];b.deck=Array.from({length:10},(_,i)=>ref('base1-58',who+'draw'+i));b.discard=[];b.energyDiscard={};b.energySupply=[];b.handEnergyUsed=false;b.energyUsed=false;}return {s,side,foe,us:s.sides[side],them:s.sides[foe],p:s.sides[side].bench[0]};}
function setConversion(h,owner,slot,type='Fire',to='Water'){
 const source=core.makePokemonSlot('neo3-12',1,owner.active.uid+'converter');source.benchSlot=1;owner.bench.push(source);slot.energy={[type]:1};const r={sourceUid:source.uid,targetUid:slot.uid,from:type,to,turn:h.s.turnNumber};owner.neoEnergyConversions=[r];assert.equal(fx.neoBasicUnits(h.s,slot,C.cardById)[0].type,to);return r;
}
function effect(h,rule,params={},action={choiceOption:0},extra={}){const requested=[];fx.applyEffect({type:'neoRule',rule,...params},{...core.effectContext(h.s,h.side,action,h.us.active),resolvingChoice:true,random:()=>0.9,requestChoice:x=>requested.push(x),...extra});return requested;}
function checkCard(zone,type){assert.equal(zone.length,1);const c=C.cardById(zone[0].cardId);assert.ok(c?.basicEnergy,zone[0].cardId);assert.equal(c.subtype,type);}
function checkRemoved(h,owner,slot,r,type){assert.equal(slot.energy[type],0);assert.equal(r.targetUid,null);slot.energy[type]=1;assert.equal(fx.neoBasicUnits(h.s,slot,C.cardById)[0].type,type);}
for(const side of ['player','opponent']){
 for(const type of ['Fire','Fairy']){
  test(`${side} Time Shard returns original ${type} and clears conversion`,()=>{const h=scene(side);const r=setConversion(h,h.us,h.us.active,type);effect(h,'aquapolis:timeShardRescue',{sourceUid:h.us.active.uid,remaining:1,energyTypes:[type]},{choiceOption:1});checkCard(h.us.hand,type);checkRemoved(h,h.us,h.us.active,r,type);});
  test(`${side} Return Trance returns original ${type} and clears conversion`,()=>{const h=scene(side,'ex12-40');const r=setConversion(h,h.us,h.us.active,type);effect(h,'ex12:40:0');checkCard(h.us.hand,type);checkRemoved(h,h.us,h.us.active,r,type);});
  test(`${side} Silver Sparkle returns original ${type} and clears conversion`,()=>{const h=scene(side,'ex10-105');const r=setConversion(h,h.them,h.them.active,type);effect(h,'ex10:power:105',{step:'energy'},{choiceOption:0},{eventData:{damage:20,source:{attack:true,side:h.foe,uid:h.them.active.uid}}});checkCard(h.them.hand,type);checkRemoved(h,h.them,h.them.active,r,type);});
  test(`${side} Tail Influence returns original ${type} to bottom of deck`,()=>{const h=scene(side,'dp2-3');h.them.deck=[];const r=setConversion(h,h.them,h.them.active,type);h.s.dp2TailInfluenceRemaining=1;effect(h,'dp2:3:tailInfluence',{stage:'energy'});checkCard(h.them.deck,type);checkRemoved(h,h.them,h.them.active,r,type);});
  test(`${side} Platinum Hyper Beam discards original ${type} and clears conversion`,()=>{const h=scene(side);const r=setConversion(h,h.them,h.them.active,type);effect(h,'pl1:hyperBeam',{stage:'discard'});assert.equal(h.them.energyDiscard[type],1);checkRemoved(h,h.them,h.them.active,r,type);});
  test(`${side} Platinum Remove Lost preserves original ${type} in Lost Zone`,()=>{const h=scene(side);h.them.lostZone=[];const r=setConversion(h,h.them,h.them.active,type);effect(h,'pl1:removeLost',{stage:'loss'});checkCard(h.them.lostZone,type);checkRemoved(h,h.them,h.them.active,r,type);});
 }
}
