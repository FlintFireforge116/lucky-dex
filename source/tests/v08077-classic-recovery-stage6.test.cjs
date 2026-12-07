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











const ids=['base5-6','base5-23','base5-13','base5-30','base5-43','base5-66','base5-78'];
for(const id of ids)test(id+' enabled',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of c.attacks||[])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const a of c.abilities||[])assert.deepEqual(fx.validateEffect(a.effect),[]);if(c.effect)assert.deepEqual(fx.validateEffect(c.effect),[]);});
test('Team Rocket 83/83',()=>assert.equal(data.CARDS.filter(c=>c.setId==='base5'&&data.isBattleEnabled(c)).length,83));
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Hay Fever prevents both sides playing any Trainer class; status lifts lock',()=>{const {s,us,them}=scene(side,'base5-13');for(const who of [side,foe])assert.ok(fx.isActionLocked(s,who,'Trainer',data.cardById));us.active.conditions={confusion:true};for(const who of [side,foe])assert.ok(!fx.isActionLocked(s,who,'Trainer',data.cardById));});
 test(side+' Goop Gas suppresses old Powers on both sides, not modern abilities; expires',()=>{const {s,us,them}=scene(side,'base5-43');them.bench=[slot('base5-66','r',0),slot('sv1-208','modern',1)];play(s,side,us,'base5-78');assert.ok(fx.abilitiesSuppressed(s,side,us.active,data.cardById));assert.ok(fx.abilitiesSuppressed(s,foe,them.bench[0],data.cardById));assert.ok(!fx.abilitiesSuppressed(s,foe,them.bench[1],data.cardById));s.turnNumber++;assert.ok(fx.abilitiesSuppressed(s,side,us.active,data.cardById));s.turnNumber++;assert.ok(!fx.abilitiesSuppressed(s,side,us.active,data.cardById));});
 test(side+' Trickery swaps selected Prize with top deck without changing counts',()=>{const {s,us}=scene(side,'base5-66');us.prizes=[ref('base5-6','p0'),ref('base5-43','p1')];const top=us.deck[0];act(s,side,x=>x.type==='ability');finish(s,cs=>cs.find(x=>x.choiceOption===1));assert.equal(us.prizes[1].uid,top.uid);assert.equal(us.deck[0].uid,'p1');assert.equal(us.prizes[0].uid,'p0');});
 test(side+' Trickery optional skip',()=>{const {s,us}=scene(side,'base5-66');us.prizes=[ref('base5-6','p0')];const top=us.deck[0];act(s,side,x=>x.type==='ability');finish(s,cs=>cs.find(x=>x.choiceSkip));assert.equal(us.prizes[0].uid,'p0');assert.equal(us.deck[0].uid,top.uid);});
 test(side+' Petal Whirlwind counts same three coins for damage and self confusion',()=>{const seen=new Set();for(let seed=1;seed<=80&&seen.size<4;seed++){const {s,us,them}=scene(side,'base5-13');s.rngState=seed*1234567;us.active.energy={Grass:3};them.active=slot('base1-2',foe+'a');attack(s,side,0);const heads=s.log.find(x=>x.type==='coin'&&Array.isArray(x.results)&&x.results.length===3)?.heads;assert.ok(Number.isInteger(heads));assert.equal(them.active.damage,heads*30);assert.equal(!!us.active.conditions.confusion,heads>=2);assert.ok(!them.active.conditions.confusion);seen.add(heads);}assert.equal(seen.size,4);});
 test(side+' Knock Down credits opponent flip and 20 extra on tails',()=>{const seen=new Set();for(let seed=1;seed<=30&&seen.size<2;seed++){const {s,us,them}=scene(side,'base5-6');s.rngState=seed*1234567;us.active.energy={Fighting:2};attack(s,side,0);const entry=s.log.find(x=>x.type==='coin'&&x.side===foe);assert.ok(entry);assert.equal(them.active.damage,entry.heads?20:40);seen.add(entry.heads);}assert.equal(seen.size,2);});
 test(side+' Sinkhole applies only to retreating Pokémon on tails',()=>{const seen=new Set();for(let seed=1;seed<=30&&seen.size<2;seed++){const {s,us,them}=scene(side,'base5-66');s.rngState=seed*1234567;them.bench=[slot('base5-6','dug',0)];const outgoing=us.active;act(s,side,x=>x.type==='retreat');const entry=s.log.find(x=>x.reason==='Sinkhole');assert.ok(entry);assert.equal(entry.side,side);assert.equal(outgoing.damage,entry.heads?0:20);assert.equal(us.active.damage,0);seen.add(entry.heads);}assert.equal(seen.size,2);});
 test(side+' Frenzy increases successful confusion attack or failed self hit',()=>{const seen=new Set();for(let seed=1;seed<=30&&seen.size<2;seed++){const {s,us,them}=scene(side,'base5-43');s.rngState=seed*1234567;us.active.energy={Fighting:2};us.active.conditions={confusion:true};const attacker=us.active;attack(s,side,0);const entry=s.log.find(x=>x.status==='confusion'&&x.type==='coin');assert.ok(entry);assert.equal(them.active.damage,entry.heads?70:0);if(!entry.heads)assert.equal(attacker.damage,60);seen.add(entry.heads);}assert.equal(seen.size,2);});
}
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Hay Fever on bench blocks actual Item and Supporter actions, including Goop Gas',()=>{const {s,us,them}=scene(side,'base5-66');them.bench=[slot('base5-30','vile',0)];us.hand=[ref('sv1-194','switch'),ref('sv1-180','nemona'),ref('base5-78','goop'),ref('base5-80','rainbow')];assert.ok(!core.legalActions(s,side).some(x=>x.type==='trainer'));assert.ok(core.legalActions(s,side).some(x=>x.cardId==='base5-80'));them.bench=[];assert.ok(core.legalActions(s,side).some(x=>x.type==='trainer'&&x.cardId==='sv1-180'));});
 test(side+' Goop Gas also suppresses a Power arriving after play and releases Hay Fever',()=>{const {s,us,them}=scene(side,'base5-66');play(s,side,us,'base5-78');them.bench=[slot('base5-30','latevile',0)];assert.ok(fx.abilitiesSuppressed(s,foe,them.bench[0],data.cardById));assert.ok(!fx.isActionLocked(s,side,'Trainer',data.cardById));s.turnNumber+=2;assert.ok(fx.isActionLocked(s,side,'Trainer',data.cardById));});
 test(side+' Trickery respects permanent open Prize rule',()=>{const {s,us}=scene(side,'base5-66');s.cel25cOpenPrizes=true;us.prizes=[{...ref('base5-6','p0'),faceUp:true}];const top=us.deck[0];act(s,side,x=>x.type==='ability');finish(s);assert.equal(us.prizes[0].uid,top.uid);assert.equal(us.prizes[0].faceUp,true);assert.equal(us.deck[0].faceUp,false);});
 test(side+' Sinkhole suppressed by Goop Gas or status',()=>{for(const gas of [true,false]){const {s,us,them}=scene(side,'base5-66');them.bench=[slot('base5-23','dug',0)];if(gas)s.base5GoopGasUntil=s.turnNumber;else them.bench[0].conditions={sleep:true};const outgoing=us.active;act(s,side,x=>x.type==='retreat');assert.ok(!s.log.some(x=>x.reason==='Sinkhole'));assert.equal(outgoing.damage,0);}});
 test(side+' Sinkhole knockout is of outgoing Pokémon, never incoming',()=>{let found=false;for(let seed=1;seed<=30&&!found;seed++){const {s,us,them}=scene(side,'base5-66');s.rngState=seed*1234567;them.bench=[slot('base5-6','dug',0)];us.active.damage=30;const outgoing=us.active;act(s,side,x=>x.type==='retreat');if(s.log.find(x=>x.reason==='Sinkhole')?.heads===false){assert.ok(!us.bench.includes(outgoing));assert.equal(us.active.damage,0);assert.ok(us.discard.some(x=>x.cardId==='base5-66'));found=true;}}assert.ok(found);});
}
