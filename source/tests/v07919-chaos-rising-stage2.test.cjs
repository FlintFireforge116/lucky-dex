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
test('Chaos Rising stage 2 coverage and alternate art identity',()=>{for(const n of [1,2,3,5,6,8,9,10,11,12,13,14,15,16,19,20,21,23,24,25,26,27,28,29,30,31,32,33,34,35,37,39,40,41,42,44,45,46,47,48,49,50,51,52,53,54,55,56,58,59,60,62,66,67,72,73,79,80,82,87,88,89,90,91,92,93,94,95,98,99,101,102,105,108,109,110,111,113,114,115,117,119])assert.ok(pre.cardById("me4-"+n)?.battleEnabled,"Stage 2 print missing: "+n);for(const [n,b] of [[93,51],[99,15],[101,35],[105,73],[117,35],[119,73]]){const a=pre.cardById('me4-'+n),c=pre.cardById('me4-'+b);assert.notEqual(a.id,c.id);assert.deepEqual(a.attacks,c.attacks);assert.deepEqual(a.abilities,c.abilities);}});
for(const side of ['player','opponent']){
 test(side+' Ninetales moves all counters from one damaged Benched Pokémon',()=>{const {s,us,them}=scene(side,'me4-9');us.active.energy={Fire:1};us.bench[0].damage=40;us.bench[1].damage=10;them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,40);assert.equal(us.bench[0].damage,0);assert.equal(us.bench[1].damage,10);});
 test(side+' Ho-Oh returns eligible Basics to Bench and excludes evolutions',()=>{const {s,us}=scene(side,'me4-10');us.active.energy={Fire:1};us.bench=[];us.discard=[ref('me4-1','weedle'),ref('me4-2','kakuna'),ref('me4-5','chespin'),ref('me4-14','litleo')];attack(s,side,0);assert.deepEqual(us.bench.map(p=>p.cardId).sort(),['me4-1','me4-14','me4-5']);assert.ok(us.discard.some(x=>x.cardId==='me4-2'));});
 test(side+' Mega Pyroar loses damage equal to its damage counters in HP',()=>{const {s,us,them}=scene(side,'me4-15');us.active.energy={Fire:3};us.active.damage=70;them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,220);});
 test(side+' Avalugg mills six and counts only Basic Water Energy',()=>{const {s,us,them}=scene(side,'me4-24');us.active.energy={Water:1};them.active=slot('me1-100','target');us.deck=['base1-102','base1-98','me4-1','base1-102','me4-5','me4-14','me4-20'].map((id,i)=>ref(id,'d'+i));attack(s,side,0);assert.equal(them.active.damage,120);assert.equal(us.deck.length,1);assert.equal(us.discard.filter(x=>x.cardId==='base1-102').length,2);assert.equal(us.discard.filter(x=>x.cardId==='base1-98').length,1);});
 test(side+' Deoxys extra Energy gates the Bench hit without blocking base attack',()=>{for(const n of [3,5]){const {s,us,them}=scene(side,'me4-32');us.active.energy={Psychic:n};them.active=slot('me1-100','target');them.bench[0]=slot('me1-100','b',0);attack(s,side,0);assert.equal(them.active.damage,120);assert.equal(them.bench[0].damage,n===5?120:0);}});
 test(side+' Mega Floette heals both boards',()=>{const {s,us,them}=scene(side,'me4-35');us.active.energy={Psychic:1};for(const p of [us.active,...us.bench,them.active,...them.bench])p.damage=40;attack(s,side,0);for(const p of [us.active,...us.bench,them.active,...them.bench])assert.equal(p.damage,10);});
 test(side+' Trevenant counts damage counters on opponent entire board',()=>{const {s,us,them}=scene(side,'me4-39');us.active.energy={Psychic:2};us.bench[0].damage=50;them.active=slot('me1-100','target');them.active.damage=20;them.bench[0].damage=30;them.bench[1].damage=10;attack(s,side,1);assert.equal(them.active.damage,140);});
 test(side+' Crobat searches to top only from Active',()=>{const {s,us}=scene(side,'me4-51');us.deck=[ref('me4-1','chosen'),ref('me4-5','other'),ref('me4-14','third')];act(s,side,a=>a.type==='ability');finish(s,choices=>choices.find(x=>x.choiceDeckIndex===0));assert.equal(us.deck[0].uid,'chosen');assert.equal(us.hand.length,0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));const other=scene(side,'me4-1');other.us.bench[0]=slot('me4-51','crobat',0);assert.ok(!core.legalActions(other.s,side).some(a=>a.type==='ability'));});
 test(side+' Jumbo Ice Cream requires 3 Energy and heals 80',()=>{const {s,us}=scene(side,'me4-35');us.active.damage=100;us.active.energy={Psychic:2};us.hand=[ref('me4-109','ice')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='me4-109'));us.active.energy.Psychic=3;play(s,side,us,'me4-109');assert.equal(us.active.damage,20);});
 test(side+' Tool Scrapper discards a Tool from either board',()=>{const {s,us,them}=scene(side,'me4-1');us.active.tool=ref('sv4-164','ourtool');them.active.tool=ref('sv4-164','theirtool');play(s,side,us,'me4-115');assert.ok(!us.active.tool);assert.ok(!them.active.tool);});
}
for(const side of ['player','opponent']){
 test(side+' Cinccino Smooth Coat prevents attack damage on heads only',()=>{const outcomes=new Set();for(let i=1;i<=32&&outcomes.size<2;i++){const {s,us,them}=scene(side,'me4-14');s.rngState=(i*123456789)>>>0;us.active.energy={Fire:1};them.active=slot('me4-73','cinccino');attack(s,side,0);const roll=s.log.find(x=>x.type==='coin'&&x.reason==='coinDamageGuard');assert.ok(roll);outcomes.add(!!roll.heads);assert.equal(them.active.damage,roll.heads?0:10);}assert.equal(outcomes.size,2);});
 test(side+' Golisopod receives guard only after an attack KO',()=>{for(const ko of [false,true]){const {s,us,them}=scene(side,'me4-26');us.active.energy={Water:1};them.active=slot('me4-14','target');them.active.damage=ko?50:0;attack(s,side,0);assert.equal(!!us.active.attackGuard,ko);if(ko)assert.ok(us.active.attackGuard.preventEffects||us.active.attackGuard.effects);}});
 test(side+' Ho-Oh Bright Wing discards Fire, not Water',()=>{const {s,us,them}=scene(side,'me4-10');us.active.energy={Fire:3,Water:2};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(us.active.energy.Fire,2);assert.equal(us.active.energy.Water,2);});
}
