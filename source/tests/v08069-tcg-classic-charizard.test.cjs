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





const cards=data.CARDS.filter(c=>c.setId==='clc');
for(const c of cards)test(c.id+' metadata, ownership and effects',()=>{assert.equal(c.id,'clc-'+c.number);assert.equal(c.battleEnabled,!c.basicEnergy);assert.equal(c.deckEligible,!c.basicEnergy);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);if(!c.basicEnergy)for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'clc',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only collection',()=>{assert.equal(cards.length,34);assert.ok(data.SETS.find(s=>s.id==='clc').mixedOnly);assert.ok(B.SET_IDS.includes('clc'));assert.equal(O.generate({sets:['clc'],type:'Fire',seed:42}).ok,false);});

for(const side of ['player','opponent']){
 test(side+' Scorching Charcoal only boosts Charizard',()=>{for(const id of ['clc-3','base1-4','clc-2']){const {s,us,them}=scene(side,id);us.active.energy={Fire:4};us.active.tool=ref('clc-26','charcoal');them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,id==='clc-2'?30:200);}});
 test(side+' Energy Burn is continuous and can be suppressed',()=>{for(const condition of [null,'confusion']){const {s,us}=scene(side,'clc-3');us.active.energy={Water:4};if(condition)us.active.conditions={[condition]:true};assert.equal(core.legalActions(s,side).some(a=>a.type==='attack'),!condition);}});
 test(side+' Phoenix Breath recovers two flexible Basic Energy choices from discard',()=>{const {s,us}=scene(side,'clc-7');us.active.energy={Fire:1};us.energyDiscard={Fire:1,Water:1};attack(s,side,0);assert.equal((us.energyDiscard.Fire||0)+(us.energyDiscard.Water||0),0);assert.equal([us.active,...us.bench].reduce((n,p)=>n+Object.values(p.energy).reduce((a,b)=>a+b,0),0),3);});
 test(side+' Eternal Blaze requires RRCC and locks next attack',()=>{const {s,us,them}=scene(side,'clc-7');us.active.energy={Fire:3};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));us.active.energy={Fire:2,Water:2};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,180);assert.ok(us.active.locks.some(l=>l.action==='attack'));assert.ok(fx.matchesFilter(data.cardById('clc-7'),{modernEx:true}));});
 test(side+' Buzzap attaches two rainbow units, not fixed type',()=>{const {s,us}=scene(side,'clc-1');us.bench[0]=slot('clc-11','electrode',0);act(s,side,x=>x.type==='ability');finish(s);const attached=[us.active,...us.bench].flatMap(p=>p.specialEnergy||[]).find(r=>r.cardId==='clc-11');assert.deepEqual(attached?.provides,{Miracle:2});});
}
test('all 34 Classic Charizard prints use the Promo Vault',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343'),acq=require('../app/src/main/assets/card-acquisition-v0246');const set=data.SETS.find(s=>s.id==='clc');assert.equal(policy.resolve(set).purchasable,false);assert.equal(acq.promoCatalogSetEligible(set),true);assert.equal(acq.setBoosterCatalogEligible(set),false);for(const c of cards){assert.equal(acq.promoVaultEligible(c,set),true);assert.equal(acq.boosterEligible(c,set),false);}});
test('offline index provides all 34 Classic Charizard artwork references',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');const window={},context={window,navigator:{onLine:false},localStorage:{getItem:()=>null,setItem:()=>{}},console,Promise,Map,Set,Object,Array,Number,String,RegExp,JSON,Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8'),context);const index=await window.LuckyDexCardArt.getIndex();const set=index.sets.find(s=>s.k==='clc');assert.equal(set.c.length,34);for(const row of set.c){const card=data.cardById(row[0]);assert.equal(row[4],card.image);assert.equal(row[2],card.name);}});
