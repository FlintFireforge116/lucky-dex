'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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

const prints=[174,175,176,233,242,197];const id=n=>'smp-SM'+n;
test('Stage 18 identity and validation',()=>{assert.ok(data.coverage().smPromos.enabled>=240);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}});
for(const side of ['player','opponent']){
 for(const n of prints.slice(0,5))test(side+' '+n+' Ascension DNA heals and retains Energy',()=>{const {s,us}=scene(side,id(n));us.active.damage=60;us.active.energy={Water:2};us.hand=[ref('base2-12','evo')];act(s,side,a=>a.type==='evolve'&&a.target==='active');assert.equal(us.active.cardId,'base2-12');assert.equal(us.active.damage,0);assert.equal(us.active.energy.Water,2);assert.deepEqual(us.active.stack,[id(n),'base2-12']);});
 for(const timing of ['first','same'])test(side+' Ascension DNA blocks '+timing+' turn',()=>{const {s,us}=scene(side,id(174));us.hand=[ref('base2-12','evo')];if(timing==='first')us.turnCount=1;else us.active.playedOnSideTurn=us.turnCount;assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'));});
 test(side+' Joy Maker recovers three cards',()=>{const {s,us}=scene(side,id(174));us.active.energy={Water:1};us.discard=[ref('sv1-30','a'),ref('sv1-32','b'),ref('sv1-188','c')];attack(s,side,1);assert.ok(['a','b','c'].every(uid=>us.hand.some(r=>r.uid===uid)));assert.equal(us.discard.length,0);});
 test(side+' Elusive Master benches last card and draws three',()=>{const {s,us}=scene(side,'sv10-104');us.hand=[ref(id(197),'greninja')];act(s,side,a=>a.type==='bench'&&a.cardId===id(197));assert.ok(us.bench.some(p=>p.uid==='greninja'));assert.equal(us.hand.length,3);});
 test(side+' Elusive Master blocked with two cards or full Bench',()=>{const {s,us}=scene(side,'sv10-104');us.hand=[ref(id(197),'greninja'),ref('sv1-30','other')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='bench'&&a.cardId===id(197)));us.hand.pop();us.bench.push(slot('sv10-104','third',2));assert.ok(!core.legalActions(s,side).some(a=>a.type==='bench'&&a.cardId===id(197)));});
 test(side+' Mist Slash ignores Weakness',()=>{const {s,us,them}=scene(side,id(197));us.active.energy={Water:2};them.active=slot('sm3-20','foe');attack(s,side,0);assert.equal(them.active.damage,130);});
 test(side+' Dark Mist returns selected Bench and attachments',()=>{const {s,us,them}=scene(side,id(197));us.active.energy={Water:1};them.bench[0].energy={Water:1};attack(s,side,1);assert.equal(them.bench.length,1);assert.ok(them.hand.some(r=>r.cardId==='sv10-104'));assert.ok(them.hand.some(r=>r.zoneGenerated));});
}
