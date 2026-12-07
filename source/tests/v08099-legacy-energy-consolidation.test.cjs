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
 const foeSide=side==='player'?'opponent':'player';
 for(const rule of ['ex8:49:0','ex7:12:0','ex5:31:0','ex4:55:1','ex13:8:0','ex12:25:1']){
  test(side+' '+rule+' protects opposing converted Energy then discards its original type',()=>{
   const x=converter(side),p=x.us.bench[0];p.cardId='neo3-39';p.energy={Fire:1};p.specialEnergy=[];convert(x,side,p.uid,'Fire','Water');x.us.bench[0]=x.us.active;x.us.active=p;x.us.bench[1]=slot('neo3-58','keep',1);
   const c=ctx(x,foeSide,{attacker:x.them.active,defender:p,isAbility:false,isAttack:true});
   const e={type:'neoRule',rule};fx.applyEffect(e,c);assert.equal(p.energy.Fire,1);assert.deepEqual(x.us.energyDiscard,{});
   x.us.bench.pop();fx.applyEffect(e,c);assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water,undefined);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
  });
 }
 test(side+' EX Hidden Legends protects Special Energy independently',()=>{
  const x=converter(side),p=x.them.active;p.cardId='neo3-39';p.energy={};p.specialEnergy=[ref('base1-96','dce')];x.them.bench[0]=slot('neo3-58','keep',0);
  const e={type:'neoRule',rule:'ex5:31:0'},c=ctx(x,side,{isAttack:true,isAbility:false});fx.applyEffect(e,c);assert.equal(p.specialEnergy.length,1);x.them.bench.shift();fx.applyEffect(e,c);assert.equal(p.specialEnergy.length,0);assert.equal(x.them.discard[0].uid,'dce');
 });
 test(side+' EX Magma Aqua recovery respects Allergic Pollen without preventing Trainer recovery',()=>{
  const x=converter(side);x.them.bench[0]=slot('neo3-35','pollen',0);x.us.energyDiscard.Lightning=1;const e={type:'neoRule',rule:'ex4:27:1'};
  fx.applyEffect(e,ctx(x,side,{isAttack:true,isAbility:false}));assert.equal(x.us.energyDiscard.Lightning,1);assert.equal(x.us.active.energy.Lightning,undefined);
  fx.applyEffect(e,ctx(x,side,{isAttack:false,isAbility:false,isTrainer:true}));assert.equal(x.us.energyDiscard.Lightning,0);assert.equal(x.us.active.energy.Lightning,1);
 });
 test(side+' EX Unseen Forces typed Fire payment respects conversion',()=>{
  const x=converter(side),p=x.us.active;p.energy={Water:1};convert(x,side,p.uid,'Water','Fire');fx.applyEffect({type:'neoRule',rule:'ex10:7:1'},ctx(x,side,{isAttack:true,isAbility:false}));assert.equal(p.energy.Water,0);assert.equal(x.us.energyDiscard.Water,1);assert.equal(x.us.energyDiscard.Fire,undefined);
 });
}
