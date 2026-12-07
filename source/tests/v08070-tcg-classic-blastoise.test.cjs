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





const cards=data.CARDS.filter(c=>c.setId==='clb');
for(const c of cards)test(c.id+' metadata, ownership and effects',()=>{assert.equal(c.id,'clb-'+c.number);assert.equal(c.battleEnabled,!c.basicEnergy);assert.equal(c.deckEligible,!c.basicEnergy);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);if(!c.basicEnergy)for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'clb',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only collection',()=>{assert.equal(cards.length,34);assert.ok(data.SETS.find(s=>s.id==='clb').mixedOnly);assert.ok(B.SET_IDS.includes('clb'));assert.equal(O.generate({sets:['clb'],type:'Water',seed:42}).ok,false);});


for(const side of ['player','opponent']){
 test(side+' Drops in the Ocean only boosts Blastoise',()=>{for(const id of ['clb-3','base1-2','clb-2']){const {s,us,them}=scene(side,id);us.active.energy={Water:4};us.active.tool=ref('clb-21','drops');them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,id==='clb-2'?1:0);assert.equal(t.damage,id==='clb-2'?40:150);}});
 test(side+' Crystal Blast counts Water rather than other Energy',()=>{const {s,us,them}=scene(side,'clb-10');us.active.energy={Water:2,Fire:1};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,120);assert.ok(fx.matchesFilter(data.cardById('clb-10'),{modernEx:true}));});
 test(side+' Aqua Lift retreat cost depends on attached Water',()=>{for(const type of ['Water','Fire']){const {s,us}=scene(side,'clb-10');us.active.energy={[type]:1};assert.equal(core.legalActions(s,side).some(a=>a.type==='retreat'),type==='Water');}});
 test(side+' Dampening Shield prevents Weakness from either Bench, not Active',()=>{for(const owner of ['us','them','none']){const {s,us,them}=scene(side,'clb-1');us.active.energy={Water:1};them.active=slot('base1-4','weak');if(owner==='us')us.bench[0]=slot('clb-13','mime',0);if(owner==='them')them.bench[0]=slot('clb-13','mime',0);assert.equal(fx.attackDamageWithState(s,side,us.active,side==='player'?'opponent':'player',them.active,20,data.cardById),owner==='none'?40:20);}});
 test(side+' Dampening Shield also prevents Resistance',()=>{const {s,us,them}=scene(side,'clb-13');them.active=slot('base1-21','target');them.active.resistanceOverride='Psychic';const foe=side==='player'?'opponent':'player';assert.equal(fx.attackDamageWithState(s,side,us.active,foe,them.active,50,data.cardById),20);us.bench[0]=slot('clb-13','mime',0);assert.equal(fx.attackDamageWithState(s,side,us.active,foe,them.active,50,data.cardById),50);});
 test(side+' Fisherman recovers discarded Basic Energy, not fresh Zone Energy',()=>{const {s,us}=scene(side,'clb-1');us.energyDiscard={Water:3,Psychic:1};play(s,side,us,'clb-22');assert.equal(us.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy).length,4);assert.equal((us.energyDiscard.Water||0)+(us.energyDiscard.Psychic||0),0);});
}
test('all 34 Classic Blastoise prints use the Promo Vault',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343'),acq=require('../app/src/main/assets/card-acquisition-v0246');const set=data.SETS.find(s=>s.id==='clb');assert.equal(policy.resolve(set).purchasable,false);assert.equal(acq.promoCatalogSetEligible(set),true);assert.equal(acq.setBoosterCatalogEligible(set),false);for(const c of cards){assert.equal(acq.promoVaultEligible(c,set),true);assert.equal(acq.boosterEligible(c,set),false);}});
test('offline index provides all 34 Classic Blastoise artwork references',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');const window={},context={window,navigator:{onLine:false},localStorage:{getItem:()=>null,setItem:()=>{}},console,Promise,Map,Set,Object,Array,Number,String,RegExp,JSON,Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8'),context);const index=await window.LuckyDexCardArt.getIndex();const set=index.sets.find(s=>s.k==='clb');assert.equal(set.c.length,34);for(const row of set.c){const card=data.cardById(row[0]);assert.equal(row[4],card.image);assert.equal(row[2],card.name);}});
for(const side of ['player','opponent']){
 test(side+' real attack respects Dampening Shield and ability suppression',()=>{for(const suppressed of [false,true]){const {s,us,them}=scene(side,'clb-1');us.active.energy={Water:1};them.active=slot('base1-4','weak');them.bench[0]=slot('clb-13','mime',0);if(suppressed)them.bench[0].abilitySuppressed={duration:'whileInPlay'};const t=them.active;attack(s,side,0);assert.equal(t.damage,suppressed?20:10);}});
 test(side+' Rain Dance requires physical Water Energy and can repeat',()=>{const {s,us}=scene(side,'clb-3');us.hand=[ref('clb-33','water1'),ref('clb-33','water2')];act(s,side,a=>a.type==='ability');finish(s);act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.energy.Water,2);assert.equal(us.hand.length,0);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Juggling uses four coin flips',()=>{const {s,us,them}=scene(side,'clb-13');us.active.energy={Psychic:1,Water:1};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);const flip=s.log.filter(x=>x.type==='coin').at(-1);assert.equal(flip.results.length,4);assert.equal(t.damage,10*flip.heads);});
}
test('all three TCG Classic deck catalogues are complete',()=>{for(const id of ['clv','clc','clb']){const set=data.SETS.find(s=>s.id===id);assert.ok(set.complete);assert.equal(data.CARDS.filter(c=>c.setId===id).length,34);assert.equal(data.CARDS.filter(c=>c.setId===id&&c.battleEnabled&&c.deckEligible).length,32);}});
for(const side of ['player','opponent']){
 test(side+' Super Fang halves remaining HP with counters, ignoring Resistance',()=>{const {s,us,them}=scene(side,'clb-16');us.active.energy={Water:1};them.active=slot('base1-4','target');const t=them.active;t.damage=90;t.resistanceOverride='Colorless';attack(s,side,0);assert.equal(t.damage,110);assert.ok(s.log.some(x=>x.type==='damageCounters'&&x.amount===20));});
 test(side+' Fisherman can stop after one of four Energy',()=>{const {s,us}=scene(side,'clb-1');us.energyDiscard={Water:4};us.hand=[ref('clb-22','trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId==='clb-22');let n=0;finish(s,choices=>++n===1?choices.find(x=>x.type==='effectChoice'&&!x.choiceSkip):choices.find(x=>x.choiceSkip));assert.equal(us.energyDiscard.Water,3);assert.equal(us.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy).length,1);});
}
for(const side of ['player','opponent'])test(side+' Lapras Ice Blade applies Weakness only to Active targets',()=>{for(const target of ['opponentActive','opponentBench']){const {s,us,them}=scene(side,'clb-8');us.active.energy={Water:2};them.active=slot('base1-4','weak');them.bench[0]=slot('base1-4','weakbench',0);const t=target==='opponentActive'?them.active:them.bench[0];act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.target===target&&(target!=='opponentBench'||a.benchIndex===0));finish(s);assert.equal(t.damage,target==='opponentActive'?60:30);}});
