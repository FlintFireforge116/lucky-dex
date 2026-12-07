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












const ids=['neo3-2','neo3-24','neo3-32','neo3-41','neo3-60'];
for(const id of ids)test(id+' enabled',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of c.attacks||[])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const a of c.abilities||[])assert.deepEqual(fx.validateEffect(a.effect),[]);if(c.effect)assert.deepEqual(fx.validateEffect(c.effect),[]);});
test('Gym Basic Energy collectible, not unresolved and not deck legal',()=>{for(const set of ['gym1','gym2']){const cards=data.CARDS.filter(c=>c.setId===set);assert.equal(cards.length,132);assert.equal(cards.filter(c=>data.isBattleEnabled(c)).length,126);assert.equal(cards.filter(c=>c.support.status==='PARTIAL').length,0);for(const c of cards.filter(c=>c.basicEnergy)){assert.equal(c.support.status,'FULL');assert.equal(c.deckEligible,false);assert.equal(c.battleEnabled,false);}}});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Submerge changes type only this turn, not attack cost',()=>{const {s,us}=scene(side,'neo3-32');us.active.energy={Lightning:1,Fire:2};act(s,side,x=>x.type==='ability');assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Water']);assert.ok(core.legalActions(s,side).some(x=>x.type==='attack'));assert.ok(!core.legalActions(s,side).some(x=>x.type==='ability'));s.turnNumber++;assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Lightning']);});
 test(side+' Submerge disabled by status and reverts on status application',()=>{const {s,us,them}=scene(side,'neo3-32');us.active.conditions={confusion:true};assert.ok(!core.legalActions(s,side).some(x=>x.type==='ability'));us.active.conditions={};act(s,side,x=>x.type==='ability');fx.applyEffect({type:'status',status:'sleep',target:'opponentActive'},core.effectContext(s,foe,{},them.active));assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Lightning']);us.active.conditions={};assert.deepEqual(fx.effectiveTypes(s,side,us.active,data.cardById),['Lightning']);});
 test(side+' Swipe discards opposing Tools and attached Trainers only on heads',()=>{const seen=new Set();for(let seed=1;seed<=50&&seen.size<2;seed++){const {s,us,them}=scene(side,'neo3-24');s.rngState=seed*1234567;us.active.energy={Darkness:1};them.active.tool=ref('neo3-60','tool1');them.bench[0].temporaryTrainers=[ref('gym2-101','attached')];them.bench[0].tool=ref('sv1-189','tool2');us.active.tool=ref('neo3-60','mine');attack(s,side,0);const heads=s.log.find(x=>x.type==='coin')?.heads;assert.equal(typeof heads,'boolean');assert.equal(them.discard.some(r=>r.uid==='tool1'),heads);assert.equal(them.discard.some(r=>r.uid==='attached'),heads);assert.ok(us.active.tool);seen.add(heads);}assert.equal(seen.size,2);});
 test(side+' Grab chooses one opposing attachment and shuffles only it into deck',()=>{const {s,us,them}=scene(side,'neo3-41');us.active.energy={Water:1};them.active.tool=ref('neo3-60','tool1');them.bench[0].temporaryTrainers=[ref('gym2-101','attached')];attack(s,side,0,cs=>cs.find(x=>x.choiceOption===1));assert.ok(them.active.tool);assert.equal(them.bench[0].temporaryTrainers.length,0);assert.ok(them.deck.some(r=>r.uid==='attached'));assert.ok(!them.discard.some(r=>r.uid==='attached'));});
 test(side+' Balloon Berry attaches and pays retreat instead of Energy',()=>{const {s,us}=scene(side,'neo3-2');const outgoing=us.active;outgoing.energy={Water:2};us.hand=[ref('neo3-60','berry')];act(s,side,x=>x.type==='trainer'&&x.target==='active');assert.equal(outgoing.tool.uid,'berry');act(s,side,x=>x.type==='retreat');finish(s);assert.deepEqual(outgoing.energy,{Water:2});assert.equal(outgoing.tool,null);assert.ok(us.discard.some(r=>r.uid==='berry'));});
 test(side+' Softboiled optional flip heals 80 or 40 after hand evolution',()=>{const seen=new Set();for(let seed=1;seed<=50&&seen.size<2;seed++){const {s,us}=scene(side,'base1-3');s.rngState=seed*1234567;us.active.damage=90;us.hand=[ref('neo3-2','blissey')];act(s,side,x=>x.type==='evolve'&&x.cardId==='neo3-2');finish(s);const heads=s.log.find(x=>x.reason==='Softboiled')?.heads;assert.equal(typeof heads,'boolean');assert.equal(us.active.damage,heads?10:50);seen.add(heads);}assert.equal(seen.size,2);});
 test(side+' Softboiled may be declined',()=>{const {s,us}=scene(side,'base1-3');us.active.damage=70;us.hand=[ref('neo3-2','blissey')];act(s,side,x=>x.type==='evolve'&&x.cardId==='neo3-2');finish(s,cs=>cs.find(x=>x.choiceSkip));assert.equal(us.active.damage,70);assert.ok(!s.log.some(x=>x.reason==='Softboiled'));});
}

test('Balloon Berry cannot attach to a Pokémon with an existing Tool, even with expanded capacity',()=>{const {s,us}=scene('player','neo3-2');us.active.syntheticToolCapacity=2;us.active.tool=ref('sv1-189','existing');us.hand=[ref('neo3-60','berry')];assert.ok(!core.legalActions(s,'player').some(x=>x.type==='trainer'&&x.cardId==='neo3-60'&&x.target==='active'));assert.ok(core.legalActions(s,'player').some(x=>x.type==='trainer'&&x.cardId==='neo3-60'&&x.target==='bench'));});
