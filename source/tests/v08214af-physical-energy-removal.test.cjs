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
function dormant(owner,r){const p=owner.bench.find(x=>x.uid===r.sourceUid);p.conditions={sleep:true};return ()=>{p.conditions={};};}
function verify(h,owner,slot,r,type,where,count=1){
 assert.equal(slot.energy[type],0);
 if(where==='discard')assert.equal(owner.energyDiscard[type],count);
 else {assert.equal(owner[where].length,count);for(const ref of owner[where])assert.equal(C.cardById(ref.cardId)?.subtype,type,ref.cardId);}
 assert.equal(r.targetUid,null);slot.energy[type]=1;assert.equal(fx.neoBasicUnits(h.s,slot,C.cardById)[0].type,type);
}
for(const side of ['player','opponent'])for(const asleep of [false,true]){
 const tag=side+' '+(asleep?'suppressed':'live');
 function setup(h,owner,slot,type='Fire',count=1){const r=setConversion(h,owner,slot,type);slot.energy[type]=count;const restore=asleep?dormant(owner,r):()=>{};return {r,restore};}
 test(tag+' Dragon Intimidation returns opposing Fairy',()=>{const h=scene(side,'pl3-5');const p=h.them.active;const {r,restore}=setup(h,h.them,p,'Fairy');effect(h,'pl3:5:dragonIntimidation');restore();verify(h,h.them,p,r,'Fairy','hand');});
 test(tag+' Hyper Beam removes opposing Basic Energy',()=>{const h=scene(side,'hgss1-4');const p=h.them.active;const {r,restore}=setup(h,h.them,p);effect(h,'hgss1:4:hyperBeam',{stage:'pick'});restore();verify(h,h.them,p,r,'Fire','discard');});
 test(tag+' Lava Flow removes selected physical Fire',()=>{const h=scene(side,'hgss3-6');const p=h.us.active;const {r,restore}=setup(h,h.us,p);effect(h,'hgss3:6:lavaFlow',{stage:'choose'});restore();verify(h,h.us,p,r,'Fire','discard');});
 test(tag+' Destructive Jaw removes opponent Basic Energy',()=>{const h=scene(side,'hgss3-56');const p=h.them.active;const {r,restore}=setup(h,h.them,p);effect(h,'hgss3:56:destructiveJaw',{stage:'energy'});restore();verify(h,h.them,p,r,'Fire','discard');});
 test(tag+' Plow Over sends Fairy to opposing Lost Zone',()=>{const h=scene(side,'col1-34');const p=h.them.active;const {r,restore}=setup(h,h.them,p,'Fairy');effect(h,'col1:34:plowOver',{stage:'energy'});restore();verify(h,h.them,p,r,'Fairy','lostZone');});
 test(tag+' Shocking Bolt consumes whole Basic stack',()=>{const h=scene(side,'col1-18');const p=h.us.active;const {r,restore}=setup(h,h.us,p,'Fire',2);effect(h,'col1:18:shockingBolt');restore();verify(h,h.us,p,r,'Fire','lostZone',2);});
 test(tag+' Pearl Blast returns opposing Fairy to hand',()=>{const h=scene(side,'dp5-11');const p=h.them.active;const {r,restore}=setup(h,h.them,p,'Fairy');effect(h,'dp5:11:pearlBlast',{stage:'foe'});restore();verify(h,h.them,p,r,'Fairy','hand');});
 test(tag+' Lunar Dance consumes selected Basic Energy',()=>{const h=scene(side,'dp4-2');const p=h.us.active;const {r,restore}=setup(h,h.us,p);effect(h,'dp4:2:lunarDance',{stage:'discard',remaining:1},{choiceTarget:'active',effectEnergyType:'Fire'});restore();verify(h,h.us,p,r,'Fire','discard');});
 test(tag+' Blast Burn clears conversion when paying multiple Energy',()=>{const h=scene(side,'dp3-3');const p=h.us.active;const {r,restore}=setup(h,h.us,p,'Fire',4);effect(h,'dp3:3:blastBurn',{}, {}, {resolvingChoice:false,random:()=>0.9});restore();verify(h,h.us,p,r,'Fire','discard',4);});
}
