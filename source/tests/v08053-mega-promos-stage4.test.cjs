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
function attack(s,side,index,choose){const actions=core.legalActions(s,side).filter(a=>a.type==='attack'&&a.attackIndex===index);const selected=choose?.(actions)||actions[0];assert.ok(selected);core.applyAction(s,side,selected);finish(s,choose);}
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}


const ai=require('../app/src/main/assets/tcgp-battle-ai');
const stadium=(s)=>{s.stadium={cardId:'mep-28',uid:'fanfare',ownerSide:s.activeSide};};
const fanfare=a=>a.type==='stadiumAction'&&a.cardId==='mep-28';
test('83 indexed Mega promos: Fanfare ownership and mixed pool',()=>{const c=data.cardById('mep-28');assert.deepEqual(data.coverage().megaPromos,{total:117,enabled:83,indexed:83});assert.equal(c.trainerType,'Stadium');assert.equal(c.effect.endTurnIfHealed,true);assert.deepEqual(fx.validateEffect(c.effect),[]);assert.ok(B.allowedInSetPool(c,['mep','me1']));for(const id of ['mep-28','mebsp-028','library:mep:28'])assert.equal(data.projectOwnedCards([{id,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
for(const side of ['player','opponent']){
 test(side+' can play Fanfare without automatically healing or ending the turn',()=>{const {s,us}=scene(side,'mep-42');us.active.damage=20;play(s,side,us,'mep-28');assert.equal(s.activeSide,side);assert.equal(us.active.damage,20);assert.equal(s.stadium.cardId,'mep-28');});
 test(side+' Fanfare heals each friendly slot and ends the turn',()=>{const {s,us,them}=scene(side,'mep-42');stadium(s);us.active.damage=20;us.bench[0].damage=10;us.bench[1].damage=30;them.active.damage=30;act(s,side,fanfare);assert.deepEqual([us.active.damage,...us.bench.map(p=>p.damage)],[10,0,20]);assert.equal(them.active.damage,30);assert.notEqual(s.activeSide,side);assert.ok(s.log.some(e=>e.type==='stadiumAction'&&e.cardId==='mep-28'));assert.ok(core.legalActions(s,s.activeSide).some(fanfare));});
 test(side+' all undamaged: no action offered',()=>{const {s}=scene(side,'mep-42');stadium(s);assert.ok(!core.legalActions(s,side).some(fanfare));});
 test(side+' healing blocked: no actual healing means no turn end; once only',()=>{const {s,us}=scene(side,'mep-42');stadium(s);us.active.damage=20;us.active.healingBlockedUntil=s.turnNumber;act(s,side,fanfare);assert.equal(us.active.damage,20);assert.equal(s.activeSide,side);assert.ok(!core.legalActions(s,side).some(fanfare));});
 test(side+' one blocked Pokémon does not prevent another healing or turn end',()=>{const {s,us}=scene(side,'mep-42');stadium(s);us.active.damage=20;us.active.healingBlockedUntil=s.turnNumber;us.bench[0].damage=20;act(s,side,fanfare);assert.equal(us.active.damage,20);assert.equal(us.bench[0].damage,10);assert.notEqual(s.activeSide,side);});
}
test('Beginner CPU attacks rather than prematurely ending its turn for Fanfare',()=>{const {s,us}=scene('opponent','mep-42');stadium(s);us.active.damage=10;us.active.energy={Water:2};us.energyAvailable=false;assert.ok(core.legalActions(s,'opponent').some(a=>a.type==='attack'));assert.equal(ai.chooseAction(s,'opponent','Beginner',0).type,'attack');});
