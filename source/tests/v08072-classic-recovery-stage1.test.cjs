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
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}






const ids=['base3-59','base5-1','base5-18','base5-9','base5-26','base5-11','base5-28','base5-15','base5-71','base5-17','base5-80'];
for(const id of ids)test(id+' is genuinely battle enabled',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])if(a.effect)assert.deepEqual(fx.validateEffect(a.effect),[]);assert.equal(data.projectOwnedCards([{id,setId:"library:"+(c.setId==="base3"?"FO":"RO"),number:c.number,quantity:1,source:"tcg"}])[0]?.gameplayId,id);});
for(const side of ['player','opponent']){
 test(side+' Energy Search coin gated, no invented Energy on tails',()=>{for(const [seed,expected] of [[1,1],[8192,0]]){const {s,us}=scene(side,'base1-2');us.energySupply=['Water'];us.hand=[ref('base3-59','search')];s.rngState=seed;act(s,side,a=>a.type==='trainer'&&a.cardId==='base3-59');finish(s);assert.equal(us.hand.length,expected);assert.equal(us.energySupply.length,1-expected);assert.equal(s.log.filter(e=>e.type==='coin'&&e.reason==='Hybrid Basic Energy deck search').length,1);}});
 test(side+' Energy Search cannot search Rainbow Energy',()=>{const {s,us}=scene(side,'base1-2');us.deck=[ref('base5-17','rainbow')];us.energySupply=['Water'];s.rngState=1;play(s,side,us,'base3-59');assert.equal(us.deck[0].uid,'rainbow');assert.ok(us.hand.every(r=>r.cardId!=='base5-17'));});
 for(const id of ['base5-1','base5-18'])test(side+' '+id+' Teleport Blast deals damage then optionally switches',()=>{for(const skip of [false,true]){const {s,us,them}=scene(side,id);us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const t=them.active,original=us.active,target=us.bench[0];attack(s,side,0,choices=>skip?choices.find(x=>x.choiceSkip):choices.find(x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===0));assert.equal(t.damage,30);assert.equal(us.active.uid,(skip?original:target).uid);}});
 for(const id of ['base5-9','base5-26'])test(side+' '+id+' Bench Manipulation uses opposing tails without Weakness',()=>{for(const seed of [1,8192,33]){const {s,us,them}=scene(side,id);us.active.energy={Psychic:3};them.active=slot('base1-2','weak');const t=them.active;s.rngState=seed;attack(s,side,1);const f=s.log.filter(e=>e.type==='coin').at(-1);assert.equal(f.side,side==='player'?'opponent':'player');assert.equal(f.coins,2);assert.equal(t.damage,20*(2-Number(f.heads)));}});
 for(const id of ['base5-11','base5-28'])test(side+' '+id+' Magnetic Lines moves only Basic Energy to a chosen opponent Bench',()=>{const {s,us,them}=scene(side,id);us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');them.active.energy={Water:1};them.active.specialEnergy=[ref('base5-17','rainbow')];const t=them.active,b=them.bench[1];attack(s,side,1,choices=>choices.find(x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===1));assert.equal(t.damage,30);assert.equal(t.energy.Water,0);assert.equal(t.specialEnergy[0].uid,'rainbow');assert.equal(b.energy.Water,1);});
 for(const id of ['base5-15','base5-71'])test(side+' '+id+' reveals both sides prizes without using Supporter slot',()=>{const {s,us,them}=scene(side,'base1-2');us.prizes=[ref('base1-1','ourprize')];them.prizes=[ref('base1-2','theirprize')];us.supporterUsed=true;play(s,side,us,id);assert.equal(s.cel25cOpenPrizes,true);assert.equal(us.prizes[0].faceUp,true);assert.equal(them.prizes[0].faceUp,true);});
 for(const id of ['base5-17','base5-80'])test(side+' '+id+' gives only one flexible unit and damages on hand attachment',()=>{const {s,us}=scene(side,'base5-1');us.active.energy={Psychic:1};us.hand=[ref(id,'rainbow')];act(s,side,a=>a.type==='attachSpecial'&&a.cardId===id&&a.target==='active');finish(s);assert.equal(us.active.damage,10);assert.equal(us.active.specialEnergy.length,1);assert.equal(core.legalActions(s,side).filter(a=>a.type==='attack').length,0);us.active.energy.Psychic++;assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));});
}
