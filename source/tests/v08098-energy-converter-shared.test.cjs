'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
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
// Test-only injection: the card remains gated while attachment identity is completed.
const power={type:'neoRule',rule:'revelation:energyconverter'};
function converter(side){const x=scene(side,'neo3-12');x.us.active.energy={Water:2};x.us.bench[0].energy={Fire:2};x.us.bench[0].specialEnergy=[ref('base1-96','dce')];return x;}
function ctx(x,side,extra={}){return {state:x.s,side,foeSide:side==='player'?'opponent':'player',attacker:x.us.active,defender:x.them.active,cardById:data.cardById,isAbility:true,action:{},random:()=>0.1,...extra};}
function convert(x,side,uid,from,to){let prompt;fx.applyEffect(power,ctx(x,side,{requestChoice:q=>prompt=q}));assert.ok(prompt);const i=prompt.effect.keys.indexOf([uid,from,to].join('|'));assert.ok(i>=0);fx.applyEffect(prompt.effect,ctx(x,side,{resolvingChoice:true,action:{choiceOption:i}}));return prompt;}
for(const side of ['player','opponent']){
 const otherSide=side==='player'?'opponent':'player';
 test(side+' shared Energy selection and transfer sees converted Fire for Gather Fire',()=>{
   const x=converter(side),p=x.us.bench[0],dest=x.us.bench[1];p.energy={Water:1};convert(x,side,p.uid,'Water','Fire');
   let q;const e={type:'neoRule',rule:'base5:gatherFire'},c=ctx(x,side,{attacker:dest,requestChoice:z=>q=z});fx.applyEffect(e,c);assert.ok(q);assert.equal(q.effect.options.length,1);assert.equal(q.effect.options[0].pick.type,'Fire');
   fx.applyEffect(q.effect,{...c,resolvingChoice:true,action:{choiceOption:0}});assert.equal(p.energy.Water,0);assert.equal(dest.energy.Water,1);assert.equal(core.effectiveEnergy(x.s,side,dest).Fire,1);assert.equal(x.us.neoEnergyConversions[0].targetUid,dest.uid);
 });
 test(side+' Electromagnetic Power moves the specific converted Basic unit',()=>{
   const x=converter(side),p=x.us.bench[0],dest=x.us.bench[1];p.cardId='base1-53';dest.cardId='neo3-10';p.energy={Water:2};convert(x,side,p.uid,'Water','Lightning');let q;
   const e={type:'neoRule',rule:'revelation:electromagneticpower'},c=ctx(x,side,{attacker:dest,requestChoice:z=>q=z});fx.applyEffect(e,c);assert.ok(q);const i=q.effect.keys.indexOf(p.uid+'|'+dest.uid+'|basic:Lightning:0');assert.ok(i>=0);fx.applyEffect(q.effect,{...c,resolvingChoice:true,action:{choiceOption:i}});assert.equal(p.energy.Water,1);assert.equal(dest.energy.Water,1);assert.equal(core.effectiveEnergy(x.s,side,dest).Lightning,1);
 });
 test(side+' strict discardEnergyCard selects converted type and not unrelated Special Energy',()=>{
   const x=converter(side),p=x.us.active;p.energy={Fire:1,Water:1};p.specialEnergy=[ref('base1-96','dce')];convert(x,side,p.uid,'Fire','Lightning');
   fx.applyEffect({type:'discardEnergyCard',target:'self',energyType:'Lightning',strictEnergyType:true,amount:'all'},ctx(x,side,{isAttack:true,isAbility:false}));assert.equal(p.energy.Fire,0);assert.equal(p.energy.Water,1);assert.equal(p.specialEnergy[0].uid,'dce');assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Lightning,undefined);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' chosen converted Energy cannot bypass Keep on an opposing discard',()=>{
   const x=converter(side),p=x.us.bench[0];p.cardId='neo3-39';p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');x.us.bench[1]=slot('neo3-58','keep',1);x.us.bench[0]=x.us.active;x.us.active=p;
   const e={type:'discardEnergyCard',target:'opponentActive',energyType:'Water',strictEnergyType:true,amount:1},c=ctx(x,otherSide,{attacker:x.them.active,defender:p,isAbility:false,isAttack:true});fx.applyEffect(e,c);assert.equal(p.energy.Fire,1);assert.deepEqual(x.us.energyDiscard,{});x.us.bench.pop();fx.applyEffect(e,c);assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' Ecogym returns original Basic type when converted Energy is removed',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');x.us.bench[0]=x.us.active;x.us.active=p;x.s.stadium={cardId:'neo1-84',ownerSide:side,uid:'ecogym'};
   fx.applyEffect({type:'discardEnergyCard',target:'opponentActive',energyType:'Water',strictEnergyType:true,amount:1},ctx(x,otherSide,{attacker:x.them.active,defender:p,isAbility:false,isAttack:true}));assert.equal(p.energy.Fire,0);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.deepEqual(x.us.energyDiscard,{});assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
}
