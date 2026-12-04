'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-pitch-black');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me5-print-compact.json');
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
test('Stage 2 print identity and aliases',()=>{for(const [base,alt] of [[12,86],[20,88],[65,103],[81,112]]){const b=pre.cardById('me5-'+base),a=pre.cardById('me5-'+alt);assert.notEqual(b.id,a.id);assert.deepEqual(b.attacks,a.attacks);assert.deepEqual(b.abilities,a.abilities);assert.deepEqual(b.effect,a.effect);}assert.ok(pre.CARDS.length>=76);});
for(const side of ['player','opponent']){
 test(side+' Armarouge counts Fire-powered Benched Pokemon only',()=>{const {s,us,them}=scene(side,'me5-12');us.active.energy={Fire:1};us.bench[0].energy={Fire:3};us.bench[1].energy={Water:2};them.active=slot('me5-16','target');attack(s,side,0);assert.equal(them.active.damage,80);});
 test(side+' Seaking selects one target and counts only Water',()=>{const {s,us,them}=scene(side,'me5-14');us.active.energy={Water:2,Fire:2};them.active=slot('me5-16','target');const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target==='opponentBench'&&a.benchIndex===1);finish(s);assert.equal(target.damage,60);assert.equal(them.active.damage,0);});
 test(side+' Excadrill counts two extra Energy beyond cost',()=>{for(const n of [1,2]){const {s,us,them}=scene(side,'me5-65');us.active.energy={Metal:3,Water:n};them.active=slot('me5-16','target');attack(s,side,1);assert.equal(them.active.damage,n===2?330:200);}});
 test(side+' Chi-Yu damage threshold and ignores Weakness',()=>{for(const n of [10,20]){const {s,us,them}=scene(side,'me5-59');us.active.energy={Darkness:1};us.active.damage=n;them.active=slot('me5-31','target');attack(s,side,0);assert.equal(them.active.damage,n===20?110:20);}});
 test(side+' Jett draws only for opposing Mega Evolution ex',()=>{const {s,us,them}=scene(side,'me5-12');them.active=slot('me5-27','mega');them.bench=[slot('me5-38','mega2',0),slot('me5-16','ordinary-ex',1)];us.bench[0]=slot('me5-65','own-mega',0);play(s,side,us,'me5-79');assert.equal(us.hand.length,2);});
 test(side+' Rust Syndicate Grunt requires previous opposing-turn KO',()=>{const {s,us,them}=scene(side,'me5-12');us.hand=[ref('me5-81','trainer')];them.active.energy={Fire:1};assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'));us.lastKnockoutTurn=s.turnNumber-1;act(s,side,a=>a.type==='trainer');finish(s);assert.equal(them.active.energy.Fire||0,0);});
 test(side+' Annihilape places counters on one chosen bench target',()=>{const {s,us,them}=scene(side,'me5-41');us.active.energy={Psychic:2};them.active=slot('me5-16','target');const target=them.bench[0];attack(s,side,0);assert.equal(them.active.damage,100);assert.equal(target.damage,50);assert.equal(them.bench[1].damage,0);});
 test(side+' Mandibuzz can only target opposing Special Energy holders',()=>{const {s,us,them}=scene(side,'me5-50');us.active.energy={Darkness:1};them.active=slot('me5-16','target');them.bench[1].specialEnergy=[{cardId:'me4-84',uid:'special',provides:{Water:1}}];const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===0);assert.ok(actions.length);assert.ok(actions.every(a=>a.target==='opponentBench'&&a.benchIndex===1));attack(s,side,0);assert.equal(them.bench[1].damage,70);assert.equal(them.active.damage,0);});
 test(side+' Primarina on evolution heals a selected damaged Pokemon',()=>{const {s,us}=scene(side,'me5-19');us.active.damage=20;us.bench[0].damage=50;us.hand=[ref('me5-20','evo')];act(s,side,a=>a.type==='evolve'&&a.cardId==='me5-20');finish(s,choices=>choices.find(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===0));assert.equal(us.active.cardId,'me5-20');assert.equal(us.bench[0].damage,0);assert.equal(us.active.damage,20);});
 test(side+' Primarina returns its evolution stack and Energy after attack',()=>{const {s,us,them}=scene(side,'me5-20');us.active.stack=['me5-18','me5-19','me5-20'];us.active.energy={Water:1,Fire:1};them.active=slot('me5-16','target');attack(s,side,0);assert.equal(them.active.damage,120);assert.ok(us.deck.some(r=>r.cardId==='me5-20'));assert.ok(us.deck.some(r=>r.cardId==='me5-19'));assert.notEqual(us.active?.cardId,'me5-20');});
}
for(const side of ['player','opponent']){
 test(side+' Annihilape survives lethal attack only on heads',()=>{const outcomes=new Set();for(let seed=1;seed<=32&&outcomes.size<2;seed++){const {s,us,them}=scene(side,'me5-65');s.rngState=(seed*123456789)>>>0;us.active.energy={Metal:3};them.active=slot('me5-41','ape');const d=them.active;attack(s,side,1);const roll=s.log.find(x=>x.reason==='koGuard');assert.ok(roll);outcomes.add(roll.heads);if(roll.heads){assert.equal(d.damage,140);assert.equal(them.active,d);}else assert.notEqual(them.active,d);}assert.equal(outcomes.size,2);});
 test(side+' Bronzong reduces evolved attacks but not Basic attacks',()=>{for(const evolved of [true,false]){const {s,us,them}=scene(side,'me5-64');us.active.energy={Metal:2,Water:1};them.active=slot(evolved?'me5-65':'me5-27','target');them.active.energy=evolved?{Metal:3}:{Lightning:3};attack(s,side,1);const before=us.active;attack(s,s.activeSide,evolved?1:0);assert.equal(before.damage,evolved?100:180);}});
 test(side+' Trainer reprints preserve established effects',()=>{for(const [id,prior] of [[104,'rsv10pt5-80'],[105,'me3-71'],[107,'me1-115'],[110,'me1-118']])assert.deepEqual(pre.cardById('me5-'+id).effect,data.cardById(prior).effect);});
}
