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
 const gym=rule=>({type:'gymRule',rule:'challenge:'+rule});
 test(side+' Super Removal discards original Energy identity and respects Keep',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');
   x.us.bench[1]=slot('neo3-39','unown',1);x.us.bench[1].energy={Psychic:1};x.us.active.energy={};x.us.bench.push(slot('neo3-58','keep',2));
   fx.applyEffect(gym('superRemoval'),ctx(x,otherSide,{attacker:x.them.active,defender:x.us.active,isAbility:false,isAttack:true}));
   assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water,undefined);assert.equal(x.us.bench[1].energy.Psychic,1);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' Soak Up moves converted Grass without changing its physical type',()=>{
   const x=converter(side),p=x.us.bench[0],dest=x.us.bench[1];convert(x,side,p.uid,'Fire','Grass');
   let q;const e=gym('soakUp');fx.applyEffect(e,ctx(x,side,{attacker:dest,requestChoice:z=>q=z}));assert.ok(q);assert.ok(!q.excludeUids.includes(p.uid));
   fx.applyEffect(e,ctx(x,side,{attacker:dest,resolvingChoice:true,action:{choiceTarget:'bench',choiceBenchIndex:0}}));
   assert.equal(p.energy.Fire,1);assert.equal(dest.energy.Fire,1);assert.equal(core.effectiveEnergy(x.s,side,dest).Grass,1);assert.equal(x.us.neoEnergyConversions[0].targetUid,dest.uid);
 });
 test(side+' Thought Wave returns original Energy and ends the turn',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');x.us.bench[0]=x.us.active;x.us.active=p;
   const flips=[0.1,0.9];let ended=false;fx.applyEffect({type:'neoRule',rule:'destiny:thoughtWave'},ctx(x,otherSide,{attacker:x.them.active,defender:p,isAbility:false,isTrainer:true,random:()=>flips.shift()??0.9,endTurn:()=>ended=true}));
   assert.equal(p.energy.Fire,0);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);assert.ok(ended);assert.deepEqual(x.us.energyDiscard,{});
 });
 test(side+' Dual Burn records the original discarded type',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fire:1};p.specialEnergy=[];convert(x,side,p.uid,'Fire','Water');
   fx.applyEffect({type:'neoRule',rule:'aquapolis:dualBurn'},ctx(x,side,{attacker:p,isAttack:true,isAbility:false,random:()=>0.9}));
   assert.equal(p.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,1);assert.equal(x.us.energyDiscard.Water,undefined);assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' Saffron Gym offers projected Energy and returns original identity',()=>{
   const x=converter(side),p=x.us.bench[0];p.cardId='gym2-16';p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');let q;const e=gym('saffronGym');fx.applyEffect(e,ctx(x,side,{isStadium:true,requestChoice:z=>q=z}));assert.ok(q?.projectBasicEnergy);
   fx.applyEffect(e,ctx(x,side,{isStadium:true,resolvingChoice:true,action:{choiceTarget:'bench',choiceBenchIndex:0,effectEnergyType:'Water'}}));assert.equal(p.energy.Fire,0);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' Fan Away offers converted Energy and returns its original type',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fire:1};convert(x,side,p.uid,'Fire','Water');x.us.bench[0]=x.us.active;x.us.active=p;
   let q;const e={type:'neoRule',rule:'ex2:fanAway'},c=ctx(x,otherSide,{attacker:x.them.active,defender:p,requestChoice:z=>q=z});fx.applyEffect(e,c);assert.ok(q);assert.ok(q.effect.tokens.includes('basic:Water'));assert.ok(!q.effect.tokens.includes('basic:Fire'));
   fx.applyEffect(q.effect,{...c,resolvingChoice:true,action:{choiceOption:q.effect.tokens.indexOf('basic:Water')}});assert.equal(p.energy.Fire,0);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
}
