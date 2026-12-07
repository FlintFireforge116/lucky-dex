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
// Controlled fixtures for the now battle-enabled Porygon2.
const power={type:'neoRule',rule:'revelation:energyconverter'};
function converter(side){const x=scene(side,'neo3-12');x.us.active.energy={Water:2};x.us.bench[0].energy={Fire:2};x.us.bench[0].specialEnergy=[ref('base1-96','dce')];return x;}
function ctx(x,side,extra={}){return {state:x.s,side,foeSide:side==='player'?'opponent':'player',attacker:x.us.active,defender:x.them.active,cardById:data.cardById,isAbility:true,action:{},random:()=>0.1,...extra};}
function convert(x,side,uid,from,to){let prompt;fx.applyEffect(power,ctx(x,side,{requestChoice:q=>prompt=q}));assert.ok(prompt);const i=prompt.effect.keys.indexOf([uid,from,to].join('|'));assert.ok(i>=0);fx.applyEffect(prompt.effect,ctx(x,side,{resolvingChoice:true,action:{choiceOption:i}}));return prompt;}
for(const side of ['player','opponent']){
 test(side+' Energy Flow presents converted type and returns original Basic card',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');
   x.us.hand.push(ref('gym1-122','flow'));act(x.s,side,a=>a.type==='trainer'&&a.cardId==='gym1-122');
   const choice=core.legalActions(x.s,side).find(a=>a.type==='effectChoice'&&a.choiceBenchIndex===0&&a.effectEnergyType==='Water');assert.ok(choice);core.applyAction(x.s,side,choice);finish(x.s,cs=>cs.find(a=>a.choiceSkip));
   assert.equal(p.energy.Fire,1);assert.equal(x.us.hand.filter(r=>data.cardById(r.cardId)?.subtype==='Fire').length,1);assert.equal(core.effectiveEnergy(x.s,side,p).Water,undefined);assert.equal(p.specialEnergy.length,1);p.energy.Fire++;assert.equal(core.effectiveEnergy(x.s,side,p).Water,undefined);
 });
 test(side+' Aquapolis Energy Return offers projected type and preserves original hand identity',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');const e={type:'neoRule',rule:'aquapolis:energyReturn'};let prompt;
   fx.applyEffect(e,ctx(x,side,{requestChoice:q=>prompt=q}));assert.ok(prompt);const i=prompt.effect.available.findIndex(o=>o.sourceUid===p.uid&&o.energyType==='Water');assert.ok(i>=0);fx.applyEffect(prompt.effect,ctx(x,side,{resolvingChoice:true,action:{choiceOption:i}}));
   assert.equal(p.energy.Fire,1);assert.equal(x.us.hand.length,1);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);assert.deepEqual(x.us.energyDiscard,{});
 });
 test(side+' Aquapolis returns ordinary Energy while retaining a different converted unit',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');const e={type:'neoRule',rule:'aquapolis:energyReturn',sourceUid:p.uid,energyType:'Fire'};
   fx.applyEffect(e,ctx(x,side,{resolvingChoice:true}));assert.equal(p.energy.Fire,1);assert.equal(core.effectiveEnergy(x.s,side,p).Water,1);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');
 });
 test(side+' opposing Trick Cape returns original type without counting it as a discard',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');const foe=side==='player'?'opponent':'player';
   // Use a converted Active target and a direct effect context; this checks the mutation boundary.
   x.us.bench[0]=x.us.active;x.us.active=p;
   fx.applyEffect({type:'lentalRule',rule:'sv1:trickCape'},ctx(x,foe,{attacker:x.them.active,defender:p,isAbility:false,isAttack:true,action:{effectSelection:'Water'}}));
   assert.equal(p.energy.Fire,1);assert.equal(data.cardById(x.us.hand[0].cardId).subtype,'Fire');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);assert.deepEqual(x.us.energyDiscard,{});
 });
 test(side+' returning converted Fairy uses a valid physical Basic Energy card',()=>{
   const x=converter(side),p=x.us.bench[0];p.energy={Fairy:1};convert(x,side,p.uid,'Fairy','Water');
   fx.applyEffect({type:'neoRule',rule:'aquapolis:energyReturn',sourceUid:p.uid,energyType:'Water'},ctx(x,side,{resolvingChoice:true}));
   assert.equal(p.energy.Fairy,0);assert.equal(x.us.hand.length,1);const c=data.cardById(x.us.hand[0].cardId);assert.ok(c?.basicEnergy);assert.equal(c.subtype,'Fairy');assert.equal(x.us.neoEnergyConversions[0].targetUid,null);
 });
 test(side+' invalid or expired converted selection does not remove another unit',()=>{
   const x=converter(side),p=x.us.bench[0];convert(x,side,p.uid,'Fire','Water');x.s.turnNumber++;
   fx.applyEffect({type:'neoRule',rule:'aquapolis:energyReturn',sourceUid:p.uid,energyType:'Water'},ctx(x,side,{resolvingChoice:true}));assert.equal(p.energy.Fire,2);assert.equal(x.us.hand.length,0);
 });
}
