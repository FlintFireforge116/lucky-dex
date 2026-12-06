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

const prints=[217,239];const id=n=>'smp-SM'+n;
test('Stage 19 identity and validation',()=>{assert.ok(data.coverage().smPromos.enabled>=242);for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);}assert.equal(data.prizeValue(data.cardById(id(217))),3);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Night Watch returns exactly two random opposing cards',()=>{const {s,us,them}=scene(side,id(217));us.active.energy={Psychic:3};them.hand=['sv1-30','sv1-32','sv1-33'].map((x,i)=>ref(x,'h'+i));attack(s,side,0);const revealed=s.log.filter(e=>e.type==='revealHand'&&e.revealedSide==='opponent');assert.equal(revealed.length,2);assert.ok(revealed.every(e=>e.cards.length===1));assert.equal(new Set(revealed.flatMap(e=>e.cards)).size,2);assert.equal([...them.hand,...them.deck].filter(r=>/^h/.test(r.uid)).length,3);assert.equal(them.active.damage,150);});
 for(const extra of [false,true])test(side+' Pale Moon delayed KO and extra cost '+extra,()=>{const {s,us,them}=scene(side,id(217));us.active.energy={Psychic:extra?2:1,Water:1};them.active.energy={Fire:2};them.bench[0].energy={Fire:1};const uid=them.active.uid;attack(s,side,1);assert.equal(them.active.damage,0);assert.equal(them.active.energy.Fire,extra?0:2);assert.equal(them.bench[0].energy.Fire,1);assert.ok(s.delayedEffects.some(e=>e.targetUid===uid));act(s,foe,a=>a.type==='endTurn');assert.ok(![them.active,...them.bench].some(p=>p?.uid===uid));});
 test(side+' Pale Moon clears on retreat',()=>{const {s,us,them}=scene(side,id(217));us.active.energy={Psychic:2,Water:1};them.active.energy={};const uid=them.active.uid;attack(s,side,1);them.active.energy={Water:5};act(s,foe,a=>a.type==='retreat');assert.ok(!s.delayedEffects.some(e=>e.targetUid===uid));act(s,foe,a=>a.type==='endTurn');assert.ok([them.active,...them.bench].some(p=>p?.uid===uid));});
 test(side+' Night Watch still attacks an empty hand',()=>{const {s,us,them}=scene(side,id(217));us.active.energy={Psychic:3};attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Stone Age can attack with full Bench',()=>{const {s,us}=scene(side,id(239));us.active.energy={Fighting:1};us.bench.push(slot('sv10-104','third',2));us.discard=[ref('sm11-44','fossil')];attack(s,side,1);assert.equal(us.bench.length,3);assert.equal(us.discard.length,1);});
 test(side+' High Density Armor only at full health',()=>{const {s,us,them}=scene(side,'smp-SM89');us.active.energy={Water:3};them.active=slot(id(239),'armor');assert.equal(fx.modifierAmount(s,foe,them.active,'damageReduction',data.cardById),90);them.active.damage=10;assert.equal(fx.modifierAmount(s,foe,them.active,'damageReduction',data.cardById),0);});
 test(side+' Stone Age revives eligible fossils only and respects Bench cap',()=>{const {s,us}=scene(side,id(239));us.active.energy={Fighting:1};us.bench.pop();us.discard=[ref('sm11-44','fossil1'),ref('sm9-75','fossil2'),ref('sv1-30','basic'),ref('sv1-32','other')];attack(s,side,1);assert.equal(us.bench.length,3);assert.ok(['fossil1','fossil2'].every(uid=>us.bench.some(p=>p.uid===uid)));assert.ok(['basic','other'].every(uid=>us.discard.some(r=>r.uid===uid)));});
 test(side+' Stone Age can decline revival',()=>{const {s,us}=scene(side,id(239));us.active.energy={Fighting:1};us.discard=[ref('sm11-44','fossil')];attack(s,side,1,choices=>choices.find(x=>x.choiceSkip));assert.equal(us.bench.length,2);assert.equal(us.discard.length,1);});
}
