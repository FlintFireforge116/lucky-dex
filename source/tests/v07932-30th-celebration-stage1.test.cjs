'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const pre=require('../app/src/main/assets/tcg-classic-30th-celebration');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const rows=require('../data/classic/me55-print-compact.json');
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
test('30th Celebration independent print identity, ownership, metadata and partial set gating',()=>{
 assert.equal(pre.SET.printedTotal,161);assert.equal(pre.SET.complete,rows.length===161);assert.equal(pre.CARDS.length,rows.length);assert.equal(new Set(rows.map(c=>c.id)).size,rows.length);
 for(const r of rows){const c=data.cardById(r.id);assert.equal(c,pre.cardById(r.id));assert.equal(c.setId,'me55');assert.equal(c.name,r.name);assert.equal(c.rarity,r.rarity);assert.equal(c.image,r.image);assert.ok(c.battleEnabled&&c.deckEligible,r.id);if(c.kind==='pokemon'){assert.equal(c.hp,r.hp);assert.equal(c.retreat,r.retreat);assert.equal(c.weakness,r.weakness);assert.equal(c.resistance,r.resistance);assert.deepEqual(c.attacks.map(a=>[a.name,a.cost,a.text]),r.attacks.map(a=>[a.name,a.cost.map(x=>codes[x]).join(''),a.text]));for(const a of [...c.attacks,...c.abilities])assert.ok(fx.supportsEffect(a.effect),r.id);}else assert.ok(fx.supportsEffect(c.effect),r.id);}
 assert.equal(data.prizeValue(pre.cardById('me55-15')),2);assert.equal(data.prizeValue(pre.cardById('me55-23')),1);
 const owned=data.projectOwnedCards([{id:'library:30th:023',quantity:1},{setId:'me55',number:'023/128',quantity:2},{id:'library:me55:R',quantity:1},{setId:'30th',number:'G',quantity:1},{id:'30th-B',quantity:1}]);assert.equal(owned.find(c=>c.gameplayId==='me55-23').quantity,3);for(const n of ['R','G','B'])assert.equal(owned.find(c=>c.gameplayId==='me55-'+n).quantity,1);
 assert.notEqual(pre.cardById('me55-23').attacks[0].name,pre.cardById('me55-24').attacks[0].name);assert.ok(builder.SET_IDS.includes('me55'));assert.ok(opponents.SETS.includes('me55'));assert.match(picker.html({ids:builder.SET_IDS,selected:['me55']}),/data-set-choice="me55"/);assert.equal(opponents.generate({sets:['me55'],type:'Fire',seed:23}).ok,pre.SET.complete);
});
for(const side of ['player','opponent']){
 test(side+' Fuecoco uses own prizes taken',()=>{const {s,us,them}=scene(side,'me55-15');us.active.energy={Fire:2,Grass:1};us.prizesTaken=2;them.prizesTaken=1;them.active=slot('me5-16','target');attack(s,side,1);assert.equal(them.active.damage,140);});
 test(side+' Kyogre counts Water not other Energy',()=>{const {s,us,them}=scene(side,'me55-19');us.active.energy={Water:3,Grass:1};them.active=slot('me5-16','target');attack(s,side,0);assert.equal(them.active.damage,150);});
 test(side+' Reshiram Lightning bonus',()=>{for(const on of [true,false]){const {s,us,them}=scene(side,'me55-14');us.active.energy={Fire:1,Grass:1,[on?'Lightning':'Water']:1};them.active=slot('me5-16','target');attack(s,side,1);assert.equal(them.active.damage,on?160:80);}});
 test(side+' Zekrom Fire bonus',()=>{for(const on of [true,false]){const {s,us,them}=scene(side,'me55-56');us.active.energy={Lightning:1,Grass:1,[on?'Fire':'Water']:1};them.active=slot('me1-100','target');attack(s,side,1);assert.equal(them.active.damage,on?160:80);}});
 test(side+' lettered Mew uses opposing Energy',()=>{for(const id of ['me55-65','me55-R','me55-G','me55-B']){const {s,us,them}=scene(side,id);us.active.energy={Psychic:2};them.active=slot('me5-16','target');them.active.energy={Water:2,Fire:1};attack(s,side,0);assert.equal(them.active.damage,130);}});
 test(side+' Espeon counts friendly active and Bench',()=>{const {s,us,them}=scene(side,'me55-70');us.active.energy={Psychic:1,Grass:1};them.active=slot('me5-16','target');attack(s,side,0);assert.equal(them.active.damage,90);});
 test(side+' Pikachu ex fills available Bench slots',()=>{const {s,us}=scene(side,'me55-53');us.active.energy={Lightning:1};us.bench=[];us.deck=Array.from({length:10},(_,i)=>ref('me55-23','d'+i));attack(s,side,0);assert.ok(us.bench.length===us.benchLimit);assert.ok(us.bench.every(x=>x.cardId==='me55-23'));});
 test(side+' Scraggy resets opposing hand only',()=>{const {s,us,them}=scene(side,'me55-94');us.active.energy={Darkness:1};us.hand=[ref('me55-23','ours')];them.hand=[ref('me55-24','theirs')];attack(s,side,0);assert.equal(them.hand.length,5);assert.equal(us.hand.length,1);});
 test(side+' Umbreon bonus needs existing counters',()=>{for(const on of [true,false]){const {s,us,them}=scene(side,'me55-92');us.active.energy={Darkness:1,Grass:1};them.active=slot('me5-16','target');them.active.damage=on?10:0;attack(s,side,0);assert.equal(them.active.damage,on?250:100);}});
 test(side+' Pikachu Fighting Lightning distinguishes modern ex from historical EX',()=>{for(const [id,expected] of [['me5-55',100],['bw4-22',20]]){const {s,us,them}=scene(side,'me55-49');us.active.energy={Lightning:1,Grass:2};them.active=slot(id,'target');attack(s,side,0);assert.equal(them.active.damage,expected);}});
}
