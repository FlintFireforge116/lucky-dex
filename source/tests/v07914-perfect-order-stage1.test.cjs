'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-perfect-order');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me3-print-compact.json');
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
test('Perfect Order independent Perfect Order prints preserve source metadata and collection mapping',()=>{
 assert.equal(pre.SET.printedTotal,124);assert.equal(pre.SET.complete,pre.CARDS.length===pre.SET.printedTotal);assert.equal(pre.CARDS.length,rows.length);for(const n of [1,2,4,5,7,8,10,11,13,14,15,16,18,20,21,22,26,28,30,33,34,35,36,37,38,39,40,41,42,43,46,48,49,51,52,54,56,58,60,64,65,71,72,74,75,76,80,81,82,83,85,89,90,91,94,95,96,97,101,102,108,109,110,113,115,116,117,118,122])assert.ok(pre.cardById("me3-"+n)?.battleEnabled,"Missing Stage 1 print "+n);assert.equal(new Set(rows.map(c=>c.id)).size,rows.length);
 for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.setId,'me3');assert.equal(c.name,r.name);assert.equal(c.rarity,r.rarity);assert.equal(c.image,r.image);assert.ok(c.battleEnabled);assert.ok(c.deckEligible);if(c.kind==='pokemon'){assert.equal(c.hp,r.hp);assert.equal(c.retreat,r.retreat);assert.equal(c.weakness,r.weakness);assert.equal(c.resistance,r.resistance);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.text]),r.attacks.map(a=>[a.name,a.cost.map(x=>codes[x]).join(''),a.text]));for(const a of [...c.attacks,...c.abilities])assert.ok(fx.supportsEffect(a.effect),r.id);}else assert.ok(fx.supportsEffect(c.effect),r.id);}
 assert.equal(data.prizeValue(pre.cardById('me3-21')),3);assert.equal(data.prizeValue(pre.cardById('me3-102')),3);assert.equal(data.prizeValue(pre.cardById('me3-22')),2);
 const owned=data.projectOwnedCards([{id:'library:me3:021',quantity:1},{setId:'me3',number:'021/088',quantity:2},{id:'library:me3:102',quantity:1}]);assert.equal(owned.find(c=>c.gameplayId==='me3-21').quantity,3);assert.equal(owned.find(c=>c.gameplayId==='me3-102').quantity,1);assert.ok(builder.SET_IDS.includes('me3'));assert.ok(opponents.SETS.includes('me3'));assert.match(picker.html({ids:builder.SET_IDS,selected:['me3']}),/data-set-choice="me3"/);if(!pre.SET.complete)assert.equal(opponents.generate({sets:['me3']}).ok,false);
});
for(const side of ['player','opponent']){
 test(side+' Ariados poison and retreat lock',()=>{const {s,us,them}=scene(side,'me3-2');us.active.energy={Grass:1};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,60);assert.ok(them.active.conditions.poison);assert.ok(them.active.locks.some(l=>l.action==='retreat'));});
 test(side+' Dartrix Feather Shot discards all energy and hits selected target',()=>{const {s,us,them}=scene(side,'me3-11');us.active.energy={Grass:1,Water:2};them.active=slot('me1-100','target');const source=us.active;attack(s,side,1);assert.equal(Object.values(source.energy).reduce((a,b)=>a+b,0),0);assert.equal(them.active.damage+them.bench.reduce((n,p)=>n+p.damage,0),90);});
 test(side+' Lapras Hydro Turn counts Water only and switches',()=>{const {s,us,them}=scene(side,'me3-22');const uid=us.active.uid;us.active.energy={Water:3,Fire:2};them.active=slot('me1-100','target');attack(s,side,0);assert.equal(them.active.damage,90);assert.notEqual(us.active.uid,uid);});
 test(side+' Hippowdon only mills after Tarragon was played',()=>{for(const played of [false,true]){const {s,us,them}=scene(side,'me3-40');us.active.energy={Fighting:2,Water:1};them.active=slot('me1-100','target');if(played){us.discard=[ref('me3-37','recovery')];play(s,side,us,'me3-85');assert.ok(us.hand.some(r=>r.uid==='recovery'));}const before=them.discard.length;attack(s,side,0);assert.equal(them.active.damage,80);assert.equal(them.discard.length-before,played?3:0);}});
 test(side+' Barbaracle attaches only Fighting Energy to Fighting Pokémon',()=>{const {s,us}=scene(side,'me3-43');us.bench[0]=slot('me3-30','psychic',0);us.bench[1]=slot('me3-37','fighting',1);us.hand=[ref('base1-97','fighting-energy'),ref('base1-98','fire-energy')];act(s,side,a=>a.type==='ability');finish(s);assert.ok(us.hand.some(r=>r.uid==='fire-energy'));assert.ok(!us.hand.some(r=>r.uid==='fighting-energy'));assert.equal(us.bench[0].energy.Fighting||0,0);assert.equal((us.active.energy.Fighting||0)+(us.bench[1].energy.Fighting||0),1);});
 test(side+' Jacinthe heals only Psychic Pokémon',()=>{const {s,us}=scene(side,'me3-34');us.active.damage=80;us.bench[0].damage=60;play(s,side,us,'me3-75');assert.equal(us.active.damage,0);assert.equal(us.bench[0].damage,60);});
 test(side+' Forest of Vitality allows same-turn Grass evolution',()=>{const {s,us}=scene(side,'me3-4');us.active.playedOnSideTurn=us.turnCount;us.hand=[ref('me3-109','forest'),ref('me3-5','evo')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='evolve'&&a.cardId==='me3-5'));act(s,side,a=>a.type==='trainer'&&a.cardId==='me3-109');finish(s);act(s,side,a=>a.type==='evolve'&&a.cardId==='me3-5');assert.equal(us.active.cardId,'me3-5');});
 test(side+' Poké Pad excludes rule-box Pokémon',()=>{const {s,us}=scene(side,'me3-1');us.deck=[ref('me3-21','mega'),ref('me3-20','basic')];play(s,side,us,'me3-113');assert.ok(us.hand.some(r=>r.uid==='basic'));assert.ok(us.deck.some(r=>r.uid==='mega'));});
}
