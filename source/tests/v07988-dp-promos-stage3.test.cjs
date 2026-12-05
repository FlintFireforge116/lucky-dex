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


const numbers=[24,33,42,49,51];
test('DP stage 3 registers five distinct playable promos',()=>{assert.ok(data.coverage().dpPromos.enabled>=49);for(const n of numbers){const c=data.cardById('dpp-DP'+n);assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.number,'DP'+n);assert.deepEqual(data.projectOwnedCards([{id:'library:dpp:dp'+n,quantity:2}]).map(x=>[x.gameplayId,x.quantity]),[[c.id,2]]);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);}});
for(const side of ['player','opponent']){
 test(side+' Darkrai Roar of Time requires three discarded Pokemon and recycles exactly three',()=>{for(const count of [2,4]){const {s,us,them}=scene(side,'dpp-DP24');us.active.energy={Metal:3};us.discard=Array.from({length:count},(_,i)=>ref('sv1-30','d'+i));attack(s,side,1);assert.equal(them.active.damage,count===2?0:80);assert.equal(us.discard.length,count===2?2:1);}});
 test(side+' Dusknoir Reaper Pulse moves selected counters without damaging own bench',()=>{const {s,us,them}=scene(side,'dpp-DP33');us.active.energy={Psychic:3};us.active.damage=30;attack(s,side,0,cs=>cs.find(x=>x.choiceOption===1)||cs.find(x=>x.choiceBenchIndex===1&&!x.choiceSkip));assert.equal(us.active.damage,10);assert.equal(them.bench[1].damage,20);assert.equal(them.active.damage,70);});
 test(side+' Dusknoir Dark Hide selects only opponent Pokemon and places on bottom',()=>{const {s,us,them}=scene(side,'dpp-DP33');them.hand=[ref('sv1-188','trainer'),ref('sv1-30','poke')];flip(s,us,true);act(s,side,a=>a.type==='ability');finish(s);assert.deepEqual(them.hand.map(r=>r.uid),['trainer']);assert.ok(them.deck.some(r=>r.uid==='poke'));assert.equal(them.deck.at(-1).uid,'poke');});
 test(side+' Carnivine Grass Knot uses current retreat and Power Whip chooses opposing bench',()=>{const {s,us,them}=scene(side,'dpp-DP42');us.active.energy={Grass:1,Fire:2};them.active=slot('sv1-32','neutral');const retreat=core.retreatCost(s,side==='player'?'opponent':'player');attack(s,side,0);assert.equal(them.active.damage,20+10*retreat);const b=scene(side,'dpp-DP42');b.us.active.energy={Grass:1,Fire:2};act(b.s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.target==='opponentBench');finish(b.s);assert.equal(b.them.active.damage,0);assert.equal(b.them.bench.reduce((n,p)=>n+p.damage,0),30);});
 test(side+' Dialga Time Call chooses an eligible friendly evolution',()=>{const {s,us}=scene(side,'dpp-DP49');us.active.energy={Metal:1};us.bench[0]=slot('sv1-30','target',0);const evo=data.CARDS.find(c=>c.battleEnabled&&c.evolvesFrom===data.cardById('sv1-30').name&&!c.isLevelX);assert.ok(evo);us.deck=[ref(evo.id,'evo'),...us.deck];attack(s,side,0);assert.equal(us.bench[0].cardId,evo.id);});
 test(side+' Dialga Time Wager needs two heads for 100',()=>{for(const heads of [false,true]){const {s,us,them}=scene(side,'dpp-DP49');us.active.energy={Metal:1,Fire:2};flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,heads?100:50);}});
 test(side+' Cresselia Lunar Flight subtracts own damage and Lunar Aura requires friendly Darkrai',()=>{const {s,us,them}=scene(side,'dpp-DP51');us.active.energy={Psychic:3};us.active.damage=30;them.bench[0]=slot('dpp-DP52','foe-darkrai',0);core.checkup(s);assert.equal(us.active.damage,30);us.bench[0]=slot('dpp-DP52','own-darkrai',0);core.checkup(s);assert.equal(us.active.damage,20);attack(s,side,0);assert.equal(them.active.damage,60);});
}

for(const side of ['player','opponent'])test(side+' Darkrai Enigma Berry only heals nonlethal Fighting attack damage at end of turn',()=>{for(const [id,energy,initial,expected] of [['dp2-43',{Fighting:1},10,10],['dp1-103',{},10,20],['dp2-43',{Fighting:1},50,null]]){const {s,us,them}=scene(side,id);us.active.energy=energy;them.active=slot('dpp-DP24','berry');them.active.damage=initial;attack(s,side,0);if(expected===null)assert.ok(them.active?.uid!=='berry');else assert.equal(them.active.damage,expected);}});
