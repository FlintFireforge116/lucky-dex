'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-chaos-rising');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me4-print-compact.json');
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


test('stage 6 coverage',()=>{for(const n of [68,74,75])assert.ok(pre.cardById('me4-'+n).battleEnabled);assert.ok(pre.coverage().battleEnabled>=116);});
for(const side of ['player','opponent']){
 const other=side==='player'?'opponent':'player';
 test(side+' Slimy Sliding flips once with two Goodra and preserves Energy on tails',()=>{let outcomes=new Set();for(let seed=1;seed<=30&&outcomes.size<2;seed++){const {s,us,them}=scene(side,'me4-5');them.bench=[slot('me4-68','g1',0),slot('me4-68','g2',1)];us.active.energy={Grass:3};s.rngState=(seed*123456789)>>>0;const old=us.active.uid;act(s,side,a=>a.type==='retreat');finish(s);const logs=s.log.filter(x=>x.reason==='Slimy Sliding'&&x.type==='coin');assert.equal(logs.length,1);const heads=logs[0].heads;outcomes.add(heads);if(!heads){assert.equal(us.active.uid,old);assert.equal(us.active.energy.Grass,3);}else{assert.notEqual(us.active.uid,old);assert.equal(us.bench.find(p=>p.uid===old).energy.Grass,1);}}assert.equal(outcomes.size,2);});
 test(side+' Adversity Policy draws three only on damaging weakness-type attack including KO',()=>{for(const [victim,expected] of [['me4-1',3],['me4-16',0]]){const {s,us,them}=scene(side,'me4-12');us.active.energy={Fire:2};them.active=slot(victim,'victim');them.active.tool=ref('me4-74','policy');const before=them.hand.length;attack(s,side,0);assert.equal(them.hand.length,before+expected);}});
 test(side+' Ange Floette requires Prism Tower, allows same turn, adds HP to both sides and all prints',()=>{const {s,us,them}=scene(side,'me4-35');them.active=slot('me4-117','floette');us.bench[0]=slot('me4-101','floetteb',0);us.hand=[ref('me4-75','ange'),ref('me4-111','prism')];assert.ok(!core.legalActions(s,side).some(a=>a.cardId==='me4-75'));act(s,side,a=>a.type==='trainer'&&a.cardId==='me4-111');assert.equal(s.stadium.cardId,'me4-111');act(s,side,a=>a.type==='trainer'&&a.cardId==='me4-75');assert.equal(s.stadium.cardId,'me4-75');assert.ok(us.discard.some(r=>r.uid==='prism'));assert.equal(core.maxHp(s,side,us.active),400);assert.equal(core.maxHp(s,side,us.bench[0]),400);assert.equal(core.maxHp(s,other,them.active),400);s.stadium=null;assert.equal(core.maxHp(s,side,us.active),250);});
}
