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
// Keep identity on the original ledger when a converted unit moves or is spent.
const move={type:'moveEnergy',source:'selfBench',target:'selfActive',energyType:'Water',amount:1};
const discard={type:'discardEnergy',target:'selfBench',energyType:'Water',amount:1};
const chooseBench={effectTarget:'selfBench',effectBenchIndex:0};
for(const side of ['player','opponent']){
 test(side+' converted unit moves using effective type and original ledger, then expires at destination',()=>{
   const x=converter(side),p=x.us.bench[0],a=x.us.active;convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect(move,ctx(x,side,{resolvingChoice:true,action:chooseBench}));
   assert.equal(p.energy.Fire,1);assert.equal(a.energy.Fire,1);assert.equal(core.effectiveEnergy(x.s,side,a).Water,3);assert.equal(core.effectiveEnergy(x.s,side,p).Water,undefined);assert.equal(p.specialEnergy[0].uid,'dce');
   x.s.turnNumber++;assert.equal(core.effectiveEnergy(x.s,side,a).Fire,1);assert.equal(core.effectiveEnergy(x.s,side,a).Water,2);
 });
 test(side+' typed discard removes original Energy and cannot revive a consumed conversion when Energy is attached again',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect(discard,ctx(x,side,{resolvingChoice:true,action:chooseBench}));
   assert.equal(p.energy.Fire,1);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water,undefined);p.energy.Fire++;
   assert.equal(core.effectiveEnergy(x.s,side,p).Water,undefined);assert.equal(core.effectiveEnergy(x.s,side,p).Fire,2);
   let prompt;fx.applyEffect(power,ctx(x,side,{requestChoice:q=>prompt=q}));assert.equal(prompt,undefined);
 });
 test(side+' typed removal of unconverted Fire leaves the Water conversion intact',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect({...discard,energyType:'Fire'},ctx(x,side,{resolvingChoice:true,action:chooseBench}));
   assert.equal(p.energy.Fire,1);assert.equal(core.effectiveEnergy(x.s,side,p).Water,1);assert.equal(x.us.energyDiscard.Fire,1);
 });
 test(side+' move all Basic units and cancel at destination when the source is paralyzed',()=>{
   const x=converter(side),p=x.us.bench[0],a=x.us.active;convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect({...move,energyType:undefined,amount:'all'},ctx(x,side,{resolvingChoice:true,action:chooseBench}));
   assert.equal(p.energy.Fire,0);assert.equal(a.energy.Fire,2);assert.equal(core.effectiveEnergy(x.s,side,a).Water,3);
   fx.applyEffect({type:'status',target:'self',status:'paralysis'},ctx(x,side));assert.equal(core.effectiveEnergy(x.s,side,a).Water,2);assert.equal(core.effectiveEnergy(x.s,side,a).Fire,2);
 });
 test(side+' discard all records original type for both converted and ordinary units',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect({...discard,energyType:undefined,amount:'all'},ctx(x,side,{resolvingChoice:true,action:chooseBench}));
   assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,2);assert.equal(x.us.energyDiscard.Water,undefined);assert.equal(p.specialEnergy.length,1);
 });
}
