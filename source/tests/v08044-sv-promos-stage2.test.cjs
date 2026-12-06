'use strict';
// Adapted existing gameplay fixtures, using the actual promo print IDs.

{
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-obsidian-flames'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),decks=require('../app/src/main/assets/tcg-classic-decks');
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(16).padStart(8,'0');}
const types={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',C:'Colorless',N:'Dragon'};
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,attacker){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fire','Grass','Water','Lightning','Fighting'],opponentEnergyTypes:['Fire','Grass','Water','Lightning','Fighting']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?attacker:'sv1-86',1,who+'a');b.active.energy={Fire:4,Grass:4,Water:4,Lightning:4,Fighting:4,Psychic:4};b.bench=['sv1-32','sv1-225','sv1-33'].map((id,i)=>({...core.makePokemonSlot(id,1,who+'b'+i),benchSlot:i}));}return {s,us:s.sides[side],them:s.sides[foe],foe};}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
for(const side of ['player','opponent']){
 test(side+' Precious Gift is optional after attack, draws to eight, and does not recur',()=>{for(const take of [true,false]){const {s,us}=scene(side,'sv3-162');us.bench[2]={...core.makePokemonSlot('svp-38',1,'gift'),benchSlot:2};us.hand=[];act(s,side,a=>a.type==='attack');assert.equal(s.choiceSide,side);act(s,side,a=>a.choiceOption===(take?0:1));assert.equal(us.hand.length,take?8:0);assert.notEqual(s.choiceSide,side);}});
}
}

{
const test=require('node:test'),assert=require('node:assert/strict');
const set=require('../app/src/main/assets/tcg-classic-temporal-forces'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects');
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id){const deck=data.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:123,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const p=s.sides[side],o=s.sides[side==='player'?'opponent':'player'];for(const [b,key] of [[p,'p'],[o,'o']]){b.turnCount=4;b.active=core.makePokemonSlot('sv5-1',0,key);b.active.energy={Colorless:3,Fighting:3,Grass:1,Metal:2,Psychic:2,Darkness:2};b.bench=[{...core.makePokemonSlot('sv5-2',0,key+'b'),benchSlot:0}];b.hand=[];b.deck=Array.from({length:10},(_,i)=>ref('sv5-153',key+'d'+i));b.discard=[];}p.active=core.makePokemonSlot(id,0,'p');p.active.energy={Colorless:3,Fighting:3,Grass:1,Metal:2,Psychic:2,Darkness:2};return {s,p,o};}
function act(s,side,predicate){const opts=core.legalActions(s,side),a=opts.find(predicate);assert.ok(a,JSON.stringify(opts));core.applyAction(s,side,a);}
const attack=(s,side,i=0)=>act(s,side,a=>a.type==='attack'&&a.attackIndex===i);
const ability=(s,side,id)=>act(s,side,a=>a.type==='ability'&&a.cardId===id);
for(const side of ['player','opponent']){
 test(side+' Midnight Fluttering suppresses only opposing Active and respects locks',()=>{const {s,p,o}=scene(side,'svp-97');const foe=side==='player'?'opponent':'player';o.active=core.makePokemonSlot('sv5-81',0,'crown');o.bench=[{...core.makePokemonSlot('sv5-81',0,'bench-crown'),benchSlot:0}];assert.equal(fx.abilitiesSuppressed(s,foe,o.active,data.cardById),true);assert.equal(fx.abilitiesSuppressed(s,foe,o.bench[0],data.cardById),false);p.active.sm10AbilityLockUntil=s.turnNumber;assert.equal(fx.abilitiesSuppressed(s,foe,o.active,data.cardById),false);delete p.active.sm10AbilityLockUntil;const flutter=p.active;p.active=p.bench[0];p.bench=[flutter];assert.equal(fx.abilitiesSuppressed(s,foe,o.active,data.cardById),false);});
 test(side+' opposing Flutter Mane do not suppress one another',()=>{const {s,p,o}=scene(side,'svp-97');o.active=core.makePokemonSlot('svp-97',0,'mirror');assert.equal(fx.abilitiesSuppressed(s,side,p.active,data.cardById),false);assert.equal(fx.abilitiesSuppressed(s,side==='player'?'opponent':'player',o.active,data.cardById),false);});
}
}

{
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-twilight-masquerade'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:'sv3pt5-6',1,who+'a');b.active.energy={Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Metal:4};b.bench=[{...core.makePokemonSlot('sv3pt5-6',1,who+'b'),benchSlot:0}];}return {s,us:s.sides[side],them:s.sides[foe]};}
function attack(s,side,i=0){const a=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const refs=ids=>ids.map((cardId,i)=>({cardId,uid:'r'+i}));
for(const side of ['player','opponent']){
 test(side+' Freezing Shroud stacks, affects both boards and excludes Froslass and cards without Abilities',()=>{const {s,us,them}=scene(side,'sv6-111');us.bench=[slot('svp-117','f1',0),slot('sv6-174','f2',1),slot('sv6-1','normal',2)];them.active=slot('sv6-111','dog');them.bench=[slot('svp-117','f3',0),slot('sv6-25','teal',1)];const own=us.active;core.endTurn(s);assert.equal(own.damage,30);assert.equal(them.active.damage,30);assert.equal(them.bench[1].damage,30);assert.equal(us.bench[2].damage,0);for(const p of [...us.bench.slice(0,2),them.bench[0]])assert.equal(p.damage,0);});
 test(side+' suppressed Froslass contributes no counters, suppressed Pokémon with no live Ability are exempt',()=>{const {s,us,them}=scene(side,'sv6-111');us.bench=[slot('svp-117','f1',0),slot('sv6-174','f2',1)];us.bench[0].abilitySuppressed=true;them.active=slot('sv6-111','dog');them.active.abilitySuppressed=true;const own=us.active;core.endTurn(s);assert.equal(own.damage,10);assert.equal(them.active.damage,0);});
}
}

{
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-twilight-masquerade'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:'sv3pt5-6',1,who+'a');b.active.energy={Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Metal:4};b.bench=[{...core.makePokemonSlot('sv3pt5-6',1,who+'b'),benchSlot:0}];}return {s,us:s.sides[side],them:s.sides[foe]};}
function attack(s,side,i=0){const a=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
const refs=ids=>ids.map((cardId,i)=>({cardId,uid:'r'+i}));
function perform(s,side,type,id){const a=core.legalActions(s,side).find(x=>x.type===type&&x.cardId===id);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function choose(s,fn){assert.equal(s.phase,'effectChoice');const opts=core.legalActions(s,s.choiceSide),a=opts.find(fn);assert.ok(a,JSON.stringify(opts));core.applyAction(s,s.choiceSide,a);}
function finish(s){for(let i=0;i<20&&s.phase==='effectChoice';i++)choose(s,a=>!a.choiceSkip);assert.notEqual(s.phase,'effectChoice');}
for(const side of ['player','opponent']){
 test(side+' Zero to Hero swaps top of stack and retains attachments and damage',()=>{const {s,us}=scene(side,'sv6-60');const p=us.active;p.stack=['sv6-59','sv6-60'];p.damage=30;p.tool={cardId:'sv6-158',uid:'hat'};us.deck=refs(['svp-126','sv6-193']);const action=core.legalActions(s,side).find(x=>x.type==='retreat');assert.ok(action);core.applyAction(s,side,action);choose(s,a=>a.choiceCardId==='svp-126');assert.equal(us.bench[0],p);assert.deepEqual(p.stack,['sv6-59','svp-126']);assert.equal(p.damage,30);assert.equal(p.tool.uid,'hat');assert.ok(us.deck.some(x=>x.cardId==='sv6-60'));assert.ok(Object.values(p.energy).reduce((a,b)=>a+b,0)>0);});
 test(side+' Hero can decline and cannot normally evolve from hand',()=>{const {s,us}=scene(side,'sv6-60');us.deck=refs(['svp-126']);us.hand=refs(['svp-126','sv6-193']);us.bench[0]=slot('sv6-59','finizen',0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'&&['svp-126','sv6-193'].includes(a.cardId)));core.applyAction(s,side,core.legalActions(s,side).find(x=>x.type==='retreat'));choose(s,a=>a.choiceSkip);assert.equal(us.bench[0].cardId,'sv6-60');assert.equal(us.deck[0].cardId,'svp-126');});
 test(side+' Switch Item triggers Zero to Hero without retreat payment',()=>{const {s,us}=scene(side,'sv6-60');const p=us.active;const before={...p.energy};us.hand=refs(['sv1-194']);us.deck=refs(['svp-126']);perform(s,side,'trainer','sv1-194');if(s.phase==='effectChoice'&&s.pendingChoice.kind!=='deckCard')choose(s,a=>a.choiceTarget==='bench');choose(s,a=>a.choiceCardId==='svp-126');assert.equal(p.cardId,'svp-126');assert.deepEqual(p.energy,before);});
 test(side+' Giga Impact prevents a second consecutive turn attack',()=>{const {s,us}=scene(side,'svp-126');attack(s,side);finish(s);if(s.phase==='promote')core.applyAction(s,s.promotionSide,core.legalActions(s,s.promotionSide)[0]);while(s.phase==='effectChoice')choose(s,a=>!a.choiceSkip);if(s.phase==='battle'&&s.activeSide!==side)core.endTurn(s);assert.equal(s.activeSide,side);assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));});
}
}

{
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const sv=require('../app/src/main/assets/tcg-classic-stellar-crown'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),builder=require('../app/src/main/assets/tcg-classic-deck-builder'),opp=require('../app/src/main/assets/tcg-classic-opponents'),picker=require('../app/src/main/assets/tcg-classic-set-picker');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N'};
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
function scene(side,id){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic'],opponentEnergyTypes:['Grass','Fire','Water','Lightning','Fighting','Psychic']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:'sv6-61',1,who+'a');b.active.energy={Grass:4,Fire:4,Water:4,Lightning:4,Psychic:4,Fighting:4,Darkness:4,Metal:4};b.bench=[{...core.makePokemonSlot('sv3pt5-6',1,who+'b'),benchSlot:0}];}return {s,us:s.sides[side],them:s.sides[foe]};}
function attack(s,side,i=0){const a=core.legalActions(s,side).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<20&&s.phase==='effectChoice';i++){const a=core.legalActions(s,s.choiceSide).find(a=>!a.choiceSkip);assert.ok(a);core.applyAction(s,s.choiceSide,a);}assert.notEqual(s.phase,'effectChoice');}
const refs=ids=>ids.map((cardId,i)=>({cardId,uid:'ref'+i}));
function perform(s,side,type,id){const a=core.legalActions(s,side).find(a=>a.type===type&&a.cardId===id);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
for(const side of ['player','opponent']){
 test(side+' Food Prep counts Kofu prints and only removes Colorless',()=>{for(const [id,type] of [['svp-134','Water'],['sv7-45','Colorless']]){const {s,us}=scene(side,id);us.active.energy=type==='Water'?{Water:1}:{};us.discard=refs(['sv7-138','sv7-165','sv7-138','sv7-165']);assert.equal(fx.modifierAmount(s,side,us.active,'attackCost',data.cardById),-4);assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'));if(type==='Water'){us.active.energy={};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'));}}});
}
}

{
const {test}=require('node:test'),assert=require('node:assert/strict'),data=require('../app/src/main/assets/tcg-classic-battle-data'),fx=require('../app/src/main/assets/tcgp-battle-effects');
const pairs={"38": "sv3-85", "74": "sv4pt5-54", "97": "sv5-78", "117": "sv6-53", "126": "sv6-61", "134": "sv7-42"}, ids=["svp-1", "svp-2", "svp-3", "svp-9", "svp-10", "svp-11", "svp-15", "svp-17", "svp-25", "svp-40", "svp-41", "svp-43", "svp-46", "svp-47", "svp-48", "svp-63", "svp-87", "svp-96", "svp-99", "svp-100", "svp-101", "svp-102", "svp-105", "svp-106", "svp-107", "svp-108", "svp-109", "svp-110", "svp-111", "svp-112", "svp-113", "svp-122", "svp-140", "svp-148", "svp-157", "svp-162"];
test('Stage 2 42 distinct promo identities, ownership and supported effects',()=>{
  assert.ok(data.coverage().svPromos.enabled>=142);
  for(const id of [...ids,...Object.keys(pairs).map(n=>'svp-'+n)]){const c=data.cardById(id);assert.ok(c?.battleEnabled&&c.deckEligible,id);assert.equal(c.image,'https://images.pokemontcg.io/svp/'+c.number+'.png');assert.equal(data.projectOwnedCards([{id:'library:svp:'+c.number.padStart(3,'0'),quantity:2}])[0]?.gameplayId,id);for(const a of c.attacks){assert.equal(a.effect.type==='noop',!a.text,id+' '+a.name);assert.deepEqual(fx.validateEffect(a.effect),[],id+' '+a.name);}}
  const strip=c=>Object.fromEntries(Object.entries(c).filter(([k])=>!['id','setId','number','rarity','image','imageLarge','reprintOf'].includes(k)));
  for(const [n,source] of Object.entries(pairs))assert.deepEqual(strip(data.cardById('svp-'+n)),strip(data.cardById(source)));
});
}
