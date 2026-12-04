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
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const opponents=require('../app/src/main/assets/tcg-classic-opponents');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
test('Chaos Rising print metadata, ownership, effects and set-completion gating',()=>{
 assert.equal(pre.SET.printedTotal,122);assert.equal(pre.SET.complete,rows.length===122);assert.equal(pre.CARDS.length,rows.length);assert.equal(new Set(rows.map(c=>c.id)).size,rows.length);
 for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.setId,'me4');assert.equal(c.name,r.name);assert.equal(c.rarity,r.rarity);assert.equal(c.image,r.image);assert.ok(c.battleEnabled&&c.deckEligible,r.id);if(c.kind==='pokemon'){assert.equal(c.hp,r.hp);assert.equal(c.retreat,r.retreat);assert.equal(c.weakness,r.weakness);assert.equal(c.resistance,r.resistance);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.text]),r.attacks.map(a=>[a.name,a.cost.map(x=>codes[x]).join(''),a.text]));for(const a of [...c.attacks,...c.abilities])assert.ok(fx.supportsEffect(a.effect),r.id);}else assert.ok(fx.supportsEffect(c.effect),r.id);}
 assert.equal(data.prizeValue(pre.cardById('me4-48')),3);assert.equal(data.prizeValue(pre.cardById('me4-3')),2);
 const owned=data.projectOwnedCards([{id:'library:me4:003',quantity:1},{setId:'me4',number:'003/086',quantity:2},{id:'library:me4:098',quantity:1}]);assert.equal(owned.find(c=>c.gameplayId==='me4-3').quantity,3);assert.equal(owned.find(c=>c.gameplayId==='me4-98').quantity,1);assert.ok(builder.SET_IDS.includes('me4'));assert.ok(opponents.SETS.includes('me4'));assert.match(picker.html({ids:builder.SET_IDS,selected:['me4']}),/data-set-choice="me4"/);assert.equal(opponents.generate({sets:['me4'],type:'Fire',seed:23}).ok,pre.SET.complete);
});
for(const side of ['player','opponent']){
 test(side+' Beedrill counts both named forms only, including alternate art',()=>{const {s,us,them}=scene(side,'me4-3');us.active.energy={Grass:1};us.bench[0]=slot('me4-98','bee',0);them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,220);});
 test(side+' Delphox counts Energy on both boards',()=>{const {s,us,them}=scene(side,'me4-13');us.active.energy={Fire:2};us.bench[0].energy={Water:1};them.active=slot('me1-100','target');them.active.energy={Psychic:1};them.bench[0].energy={Grass:1};attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Delphox Flaring Magic pays a Fire Energy and draws to seven',()=>{const {s,us}=scene(side,'me4-13');us.hand=[ref('base1-98','fire'),ref('base1-102','water')];act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.hand.length,7);assert.ok(us.hand.some(x=>x.uid==='water'));assert.ok(!us.hand.some(x=>x.uid==='fire'));assert.equal(us.energyDiscard.Fire,1);});
 test(side+' Xerneas counts only own Psychic Energy including the Bench',()=>{const {s,us,them}=scene(side,'me4-42');us.active.energy={Psychic:3,Water:2};us.bench[0].energy={Psychic:2};them.active=slot('me1-100','target');them.active.energy={Psychic:4};attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Gourgeist counts damaged benched Pokémon, not damage counters',()=>{const {s,us,them}=scene(side,'me4-41');us.active.energy={Psychic:1};us.active.damage=70;us.bench[0].damage=80;us.bench[1].damage=20;them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,130);});
 test(side+' Gallade bonus only at full health',()=>{for(const damage of [0,10]){const {s,us,them}=scene(side,'me4-48');us.active.energy={Fighting:1};us.active.damage=damage;them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,damage?50:200);}});
 test(side+' Ampharos bonus requires equal hands',()=>{for(const equal of [true,false]){const {s,us,them}=scene(side,'me4-29');us.active.energy={Lightning:1,Water:1};them.active=slot('me1-100','target');us.hand=[ref('me4-1','one')];them.hand=equal?[ref('me4-5','two')]:[];attack(s,side,0);assert.equal(them.active.damage,equal?220:140);}});
 test(side+' Special Red Card requires three or fewer prizes and bottoms hand',()=>{const {s,us,them}=scene(side,'me4-1');us.hand=[ref('me4-82','red')];them.hand=[ref('me4-5','old')];them.prizes=Array.from({length:4},(_,i)=>ref('me4-1','p'+i));assert.ok(!core.legalActions(s,side).some(a=>a.type==='trainer'&&a.cardId==='me4-82'));them.prizes.pop();play(s,side,us,'me4-82');assert.equal(them.hand.length,3);assert.ok(them.deck.some(x=>x.uid==='old'));});
 test(side+' Philippe attaches Metal to one Metal Pokémon only',()=>{const {s,us}=scene(side,'me4-59');us.bench[0]=slot('me4-62','metal',0);us.bench[1]=slot('me4-5','grass',1);us.energyDiscard={Metal:2,Fire:2};play(s,side,us,'me4-79');assert.equal(us.energyDiscard.Metal,0);assert.equal(us.energyDiscard.Fire,2);assert.equal(us.bench[1].energy.Metal||0,0);assert.ok([us.active.energy.Metal,us.bench[0].energy.Metal].includes(2));});
}
