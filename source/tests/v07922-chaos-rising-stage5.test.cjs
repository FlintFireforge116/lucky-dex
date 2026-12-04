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


test('stage 5 prints and aliases',()=>{assert.ok(pre.coverage().battleEnabled>=113);for(const [n,b] of [[97,71],[103,64]]){const a=pre.cardById('me4-'+n),c=pre.cardById('me4-'+b);assert.ok(a.battleEnabled);assert.deepEqual(a.attacks,c.attacks);assert.deepEqual(a.abilities,c.abilities);}});
for(const side of ['player','opponent']){
 test(side+' Spiteful Evolution allows same-turn Phantump evolution after the first turn only and adds 20 damage',()=>{const {s,us}=scene(side,'me4-38');us.hand=[ref('me4-39','trev'),ref('me4-61','unrelated')];us.turnCount=1;assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.turnCount=4;us.active.playedOnSideTurn=4;us.active.damage=10;us.active.energy={Psychic:1};act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.cardId,'me4-39');assert.equal(us.active.damage,30);assert.equal(us.active.energy.Psychic,1);assert.deepEqual(us.active.stack,['me4-38','me4-39']);assert.ok(us.hand.some(r=>r.uid==='unrelated'));});
 test(side+' Metal Road only after moving Active, moves chosen Metal providers including Special Energy, once per turn',()=>{const {s,us}=scene(side,'me4-64');us.bench[0].energy={Metal:2,Fire:1};us.bench[0].specialEnergy=[ref('me4-85','metal'),ref('me4-84','water')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));us.active.movedToActiveTurn=s.turnNumber;act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.energy.Metal,2);assert.equal(us.bench[0].energy.Fire,1);assert.ok(us.active.specialEnergy.some(r=>r.uid==='metal'));assert.ok(us.bench[0].specialEnergy.some(r=>r.uid==='water'));us.bench[0].energy.Metal=1;assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Snap Inspection flips three coins and shuffles exactly the selected cards, without discarding',()=>{let outcomes=new Set();for(let seed=1;seed<=20&&outcomes.size<2;seed++){const {s,us,them}=scene(side,'me4-71');us.active.energy={Fire:1};them.hand=[ref('me4-5','one'),ref('me4-77','two'),ref('me4-84','three')];s.rngState=(seed*123456789)>>>0;attack(s,side,0,choices=>choices.find(a=>a.choiceHandIndex===them.hand.length-1));const log=s.log.find(x=>x.reason==='Snap Inspection');assert.ok(log);assert.equal(log.results.length,3);assert.equal(them.hand.length,4-log.heads);assert.equal(them.discard.length,0);assert.ok(log.heads===0||them.deck.some(x=>x.uid==='three')||them.hand.at(-1)?.uid==='three');assert.equal(s.log.some(x=>x.type==='revealHand'&&x.revealedSide===(side==='player'?'opponent':'player')),log.heads>0);outcomes.add(log.heads===0?'tails':'heads');}assert.equal(outcomes.size,2);});
}
