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





const cards=data.CARDS.filter(c=>c.setId==='clv');
for(const c of cards)test(c.id+' metadata, ownership and effects',()=>{assert.equal(c.id,'clv-'+c.number);assert.equal(c.battleEnabled,!c.basicEnergy);assert.equal(c.deckEligible,!c.basicEnergy);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);if(!c.basicEnergy)for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'clv',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only collection',()=>{assert.equal(cards.length,34);assert.ok(data.SETS.find(s=>s.id==='clv').mixedOnly);assert.ok(B.SET_IDS.includes('clv'));assert.equal(O.generate({sets:['clv'],type:'Grass',seed:42}).ok,false);});
for(const side of ['player','opponent']){
 test(side+' Sun Seed boosts only Venusaur, including other prints',()=>{for(const id of ['clv-3','base1-15','ru1-1','clv-2']){const {s,us,them}=scene(side,id);us.active.energy={Grass:5};us.active.tool=ref('clv-27','sun');them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,id==='clv-2'?30:id==='ru1-1'?150:160);}});
 test(side+' Lugia Aero Break requires four Energy and recoils',()=>{const {s,us,them}=scene(side,'clv-17');us.active.energy={Grass:3};assert.ok(!core.legalActions(s,side).some(x=>x.type==='attack'&&x.attackIndex===1));us.active.energy={Grass:4};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,200);assert.equal(us.active.damage,30);assert.ok(fx.matchesFilter(data.cardById('clv-17'),{modernEx:true}));});
 test(side+' Rising Wind attaches actual Basic Energy from deck',()=>{const {s,us,them}=scene(side,'clv-17');us.active.energy={Grass:2};us.deck.unshift(ref('base1-97','energy'));them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,30);assert.equal(us.active.energy.Fighting,1);assert.ok(!us.deck.some(r=>r.uid==='energy'));});
 test(side+' Oak Supporter discards hand and draws seven',()=>{const {s,us}=scene(side,'clv-17');us.hand=[ref('clv-24','oak'),ref('clv-18','bill')];act(s,side,x=>x.type==='trainer'&&x.cardId==='clv-24');finish(s);assert.equal(us.hand.length,7);assert.ok(us.discard.some(r=>r.uid==='bill'));assert.equal(data.cardById('clv-24').trainerType,'Supporter');});
 test(side+' Bulbasaur heals 10',()=>{const {s,us,them}=scene(side,'clv-1');us.active.energy={Grass:2};us.active.damage=20;them.active=slot('me1-100','neutral');attack(s,side,0);assert.equal(us.active.damage,10);});
 test(side+' Nurse discards Energy only if healing occurs',()=>{for(const damage of [0,20]){const {s,us}=scene(side,'clv-17');us.active.damage=damage;us.active.energy={Grass:2};play(s,side,us,'clv-23');assert.equal(us.active.damage,0);assert.equal(Number(us.active.energy.Grass||0),damage?0:2);}});
}
test('all 34 Classic Venusaur prints use the Promo Vault',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343'),acq=require('../app/src/main/assets/card-acquisition-v0246');const set=data.SETS.find(s=>s.id==='clv');assert.equal(policy.resolve(set).purchasable,false);assert.equal(acq.promoCatalogSetEligible(set),true);assert.equal(acq.setBoosterCatalogEligible(set),false);for(const c of cards){assert.equal(acq.promoVaultEligible(c,set),true);assert.equal(acq.boosterEligible(c,set),false);}});
test('offline index provides all 34 Classic Venusaur artwork references',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');const window={},context={window,navigator:{onLine:false},localStorage:{getItem:()=>null,setItem:()=>{}},console,Promise,Map,Set,Object,Array,Number,String,RegExp,JSON,Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8'),context);const index=await window.LuckyDexCardArt.getIndex();const set=index.sets.find(s=>s.k==='clv');assert.equal(set.c.length,34);for(const row of set.c){const card=data.cardById(row[0]);assert.equal(row[4],card.image);assert.equal(row[2],card.name);}});
for(const side of ['player','opponent'])test(side+' Rising Wind applies coin gate to Energy Zone only',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'clv-17');us.active.energy={Grass:2};us.energySupply=['Fighting'];them.active=slot('me1-100','neutral');const t=them.active;if(heads)us.forceFirstCoinHeadTurn=s.turnNumber;else for(let seed=1;seed<100000;seed+=101){if(core.random({rngState:seed})>=.5){s.rngState=seed;break;}}attack(s,side,0);assert.equal(t.damage,30);assert.equal(Number(us.active.energy.Fighting||0),heads?1:0);assert.equal(us.energySupply.length,heads?0:1);}});
