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
const ui=require('../app/src/main/assets/tcgp-battle-ui')._test;
function retreat(x,side){act(x.s,side,a=>a.type==='retreat'&&a.benchIndex===0);finish(x.s);}
for(const side of ['player','opponent']){
 test(side+' retreat spends converted unit and records original type without reviving conversion',()=>{
   const x=converter(side),p=x.us.active;p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');
   retreat(x,side);assert.equal(x.us.bench[0],p);assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water,undefined);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);p.energy.Fire=1;assert.equal(core.effectiveEnergy(x.s,side,p).Water,undefined);
 });
 test(side+' retained converted unit survives retreat while unconverted units are spent',()=>{
   const x=converter(side),p=x.us.active;p.energy={Fire:3};convert(x,side,p.uid,'Fire','Water');
   retreat(x,side);assert.equal(p.energy.Fire,2);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(core.effectiveEnergy(x.s,side,p).Water,1);assert.equal(x.us.neoEnergyConversions[0].targetUid,p.uid);
 });
 test(side+' converted Fire benefits from Burn Brightly during retreat and pays one original unit',()=>{
   const x=converter(side),p=slot('sv1-30','growlithe');x.us.active=p;p.energy={Water:1};x.us.bench=[slot('neo3-12','source',0),slot('pgo-10','charizard',1)];
   const ability=core.legalActions(x.s,side).find(a=>a.type==='ability'&&a.cardId==='neo3-12');assert.ok(ability);core.applyAction(x.s,side,ability);finish(x.s,cs=>cs.find(a=>a.choiceLabel?.includes('Water → Fire')));
   assert.equal(core.retreatCost(x.s,side,p),2);assert.equal(core.effectiveEnergy(x.s,side,p).Fire,2);retreat(x,side);assert.equal(p.energy.Water,0);assert.equal(x.us.energyDiscard.Water,1);assert.equal(x.us.energyDiscard.Fire,undefined);
 });
 test(side+' no-cost retreat preserves conversion and Special Energy',()=>{
   const x=converter(side),p=slot('sv10-104','free');x.us.active=p;p.energy={Fire:1};p.specialEnergy=[ref('base1-96','dce')];x.us.bench=[slot('neo3-12','source',0)];
   const ability=core.legalActions(x.s,side).find(a=>a.type==='ability'&&a.cardId==='neo3-12');assert.ok(ability);core.applyAction(x.s,side,ability);finish(x.s,cs=>cs.find(a=>a.choiceLabel?.includes('Fire → Water')));retreat(x,side);assert.equal(p.energy.Fire,1);assert.equal(p.specialEnergy.length,1);assert.equal(core.effectiveEnergy(x.s,side,p).Water,1);assert.deepEqual(x.us.energyDiscard,{});
 });
 test(side+' battle UI shows temporary Basic type without displaying extra Energy',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');ui.setCurrentBattleForTests(x.s,[]);
   const info=ui.hpInfo(p,side);assert.equal(info.energy,2);assert.deepEqual(info.energyPool,{Fire:1,Water:1});assert.deepEqual(info.conversions,['Fire → Water']);assert.match(ui.liveAttachedEnergyHtml(info),/Temporary: Fire → Water/);assert.equal(info.specialEnergy.length,1);
   x.s.turnNumber++;const restored=ui.hpInfo(p,side);assert.deepEqual(restored.energyPool,{Fire:2});assert.deepEqual(restored.conversions,[]);ui.setCurrentBattleForTests(null,[]);
 });
}
