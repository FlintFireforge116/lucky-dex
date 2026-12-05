'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}
const added=[4,6,18,21,29,33,41,43,47,48,49,50,51];
test('stage 2 metadata preserves numbered prints and original stages',()=>{assert.equal(data.coverage().wizardsPromos.enabled,49);assert.ok(added.every(n=>data.cardById('basep-'+n)?.battleEnabled));assert.equal(data.cardById('basep-43').stage,'Stage 2');assert.equal(data.cardById('basep-51').retreat,0);assert.equal(data.cardById('basep-33').resistanceValue,'-30');});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Recharge accelerates Lightning from the Zone, Thunderbolt discards all',()=>{let {s,us}=scene(side,'basep-4');us.active.energy={Lightning:1};us.energySupply=['Fire','Lightning'];attack(s,side,0);assert.equal(us.active.energy.Lightning,2);assert.deepEqual(us.energySupply,['Fire']);({s,us}=scene(side,'basep-4'));us.active.energy={Lightning:3,Fire:1};const target=s.sides[foe].active;attack(s,side,1);assert.equal(target.damage,50);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);});
 test(side+' Flames of Rage requires two Fire and scales with damage counters',()=>{const {s,us,them}=scene(side,'basep-6');us.active.energy={Fire:2,Lightning:1};us.active.damage=20;const target=them.active;attack(s,side,1);assert.equal(target.damage,60);assert.equal(us.active.energy.Fire,0);assert.equal(us.active.energy.Lightning,1);});
 test(side+' Miraculous Comeback flips for both boards and recoils per tails',()=>{const {s,us,them}=scene(side,'basep-18');us.bench=[];them.bench=[];us.active.energy={Fire:1};const a=us.active,d=them.active;attack(s,side,0);assert.equal(a.damage+d.damage,20);assert.ok(a.damage%10===0&&d.damage%10===0);});
 test(side+' Hyper Flame discards one Fire on heads, all energy on tails',()=>{for(const h of [true,false]){const {s,us,them}=scene(side,'basep-21');us.active.energy={Fire:3,Water:1};flip(s,us,h);const target=them.active;attack(s,side,0);assert.equal(target.damage,60);assert.equal(us.active.energy.Fire,h?2:0);assert.equal(us.active.energy.Water,h?1:0);}});
 test(side+' Water Gun counts other Energy types and caps bonus',()=>{for(const [extra,expected] of [[0,20],[1,30],[3,40]]){const {s,us,them}=scene(side,'basep-29');us.active.energy={Water:2,Fire:extra};const target=them.active;attack(s,side,0);assert.equal(target.damage,expected);}});
 test(side+' Metal Pincer retains base damage when first coin is tails',()=>{const {s,us,them}=scene(side,'basep-33');us.active.energy={Metal:1,Fire:2};flip(s,us,false);const target=them.active;attack(s,side,1);assert.equal(target.damage,30);});
 test(side+' Lucky Stadium grants one action per turn',()=>{const {s,us}=scene(side,'basep-50');s.stadium={cardId:'basep-41',uid:'lucky',ownerSide:side};const start=us.hand.length;act(s,side,a=>a.type==='stadiumAction');finish(s);assert.ok(us.hand.length===start||us.hand.length===start+1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));});
 test(side+' Machamp Fling lets defender choose switch after damage',()=>{const {s,us,them}=scene(side,'basep-43');us.active.energy={Fighting:2,Fire:2};const target=them.active,chosen=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.choiceSide,foe);finish(s,choices=>choices.find(a=>a.choiceBenchIndex===1));assert.equal(target.damage,50);assert.equal(them.active.uid,chosen.uid);});
 test(side+' Neutral Shield blocks evolution attacks except when incapacitated',()=>{const {s,us,them}=scene(side,'basep-47');const ev=slot('basep-43','ev');them.active=ev;assert.ok(fx.attackIsPrevented(s,side,us.active,ev,data.cardById));us.active.conditions={poison:true};assert.ok(fx.attackIsPrevented(s,side,us.active,ev,data.cardById));us.active.conditions={confusion:true};assert.ok(!fx.attackIsPrevented(s,side,us.active,ev,data.cardById));us.active.conditions={};them.active=slot('basep-50','basic');assert.ok(!fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));});
 test(side+' Aurora Veil protects Bench only while Active and healthy',()=>{const {s,us,them}=scene(side,'basep-48');assert.ok(fx.attackIsPrevented(s,side,us.bench[0],them.active,data.cardById));assert.ok(!fx.attackIsPrevented(s,side,us.active,them.active,data.cardById));us.active.conditions={poison:true};assert.ok(!fx.attackIsPrevented(s,side,us.bench[0],them.active,data.cardById));});
 test(side+' Guard prevents retreat unless Snorlax is affected by a condition',()=>{const {s,us,them}=scene(side,'basep-50');us.active.energy={Fire:4};them.active=slot('basep-49','guard');assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));them.active.conditions={burn:true};assert.ok(core.legalActions(s,side).some(a=>a.type==='retreat'));});
 test(side+' Leaf Slice deals 20 damage per heads before weakness',()=>{const {s,us,them}=scene(side,'basep-50');us.active.energy={Grass:1,Fire:1};const target=them.active;attack(s,side,0);const log=s.log.findLast(x=>x.type==='coin');assert.equal(target.damage,40*Number(log.heads));assert.equal(log.coins,2);});
 test(side+' Jump Over hits only the chosen Bench on heads',()=>{const {s,us,them}=scene(side,'basep-51');us.active.energy={Fire:2};flip(s,us,true);const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&(a.effectBenchIndex===1||a.benchIndex===1));finish(s,choices=>choices.find(a=>a.choiceBenchIndex===1));assert.equal(target.damage,20);assert.equal(them.bench[0].damage,0);assert.equal(them.active.damage,0);});
}

for(const side of ['player','opponent']){
 test(side+' Dark Persian Tempt lets the attacker select the opposing Bench',()=>{const {s,us,them}=scene(side,'basep-17');us.active.energy={Fire:1};flip(s,us,true);const chosen=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.choiceSide,side);finish(s,choices=>choices.find(a=>a.choiceBenchIndex===1));assert.equal(them.active.uid,chosen.uid);});
 test(side+' Jump Over on tails hits no Pokémon',()=>{const {s,us,them}=scene(side,'basep-51');us.active.energy={Fire:2};flip(s,us,false);act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.benchIndex===1);finish(s);assert.ok([them.active,...them.bench].every(p=>p.damage===0));});
}
