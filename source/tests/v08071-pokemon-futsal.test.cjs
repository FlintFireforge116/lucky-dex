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





const cards=data.CARDS.filter(c=>c.setId==='fut20');
for(const c of cards)test(c.id+' metadata, ownership and effects',()=>{assert.equal(c.id,'fut20-'+c.number);assert.equal(c.battleEnabled,!c.basicEnergy);assert.equal(c.deckEligible,!c.basicEnergy);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);if(!c.basicEnergy)for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'fut20',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only collection',()=>{assert.equal(cards.length,5);assert.ok(data.SETS.find(s=>s.id==='fut20').mixedOnly);assert.ok(B.SET_IDS.includes('fut20'));assert.equal(O.generate({sets:['fut20'],type:'Water',seed:42}).ok,false);});


test('all 5 Futsal prints use the Promo Vault',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343'),acq=require('../app/src/main/assets/card-acquisition-v0246');const set=data.SETS.find(s=>s.id==='fut20');assert.equal(policy.resolve(set).purchasable,false);assert.equal(acq.promoCatalogSetEligible(set),true);assert.equal(acq.setBoosterCatalogEligible(set),false);for(const c of cards){assert.equal(acq.promoVaultEligible(c,set),true);assert.equal(acq.boosterEligible(c,set),false);}});
test('offline index provides all 5 Futsal artwork references',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');const window={},context={window,navigator:{onLine:false},localStorage:{getItem:()=>null,setItem:()=>{}},console,Promise,Map,Set,Object,Array,Number,String,RegExp,JSON,Date};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8'),context);const index=await window.LuckyDexCardArt.getIndex();const set=index.sets.find(s=>s.k==='fut20');assert.equal(set.c.length,5);for(const row of set.c){const card=data.cardById(row[0]);assert.equal(row[4],card.image);assert.equal(row[2],card.name);}});

for(const side of ['player','opponent']){
 test(side+' Lightning Shot heads and tails',()=>{for(const [seed,expected] of [[1,120],[8192,0]]){const {s,us,them}=scene(side,'fut20-1');us.active.energy={Lightning:3};them.active=slot('me1-100','neutral');const t=them.active;s.rngState=seed;attack(s,side,1);assert.equal(t.damage,expected);}});
 test(side+' Make the Assist attaches a real Basic Energy to Bench',()=>{const {s,us}=scene(side,'fut20-2');us.active.energy={Water:1};us.hand=[ref('clb-33','water')];attack(s,side,0);assert.equal(us.hand.length,0);assert.equal(us.bench.reduce((n,p)=>n+Number(p.energy.Water||0),0),1);assert.equal(us.active.energy.Water,1);});
 test(side+' Make the Assist does not create free Zone Energy',()=>{const {s,us}=scene(side,'fut20-2');us.active.energy={Water:1};us.energySupply=['Water'];attack(s,side,0);assert.equal(us.bench.reduce((n,p)=>n+Number(p.energy.Water||0),0),0);});
 test(side+' Tenacious Defense prevents retreat',()=>{const {s,us,them}=scene(side,'fut20-3');us.active.energy={Grass:1};them.active.energy={Water:4};attack(s,side,0);const foe=side==='player'?'opponent':'player';assert.equal(s.activeSide,foe);assert.ok(!core.legalActions(s,foe).some(a=>a.type==='retreat'));});
 test(side+' Fiery Dribbling damage tracks heads',()=>{for(const seed of [1,8192]){const {s,us,them}=scene(side,'fut20-4');us.active.energy={Fire:1};them.active=slot('me1-100','neutral');const t=them.active;s.rngState=seed;attack(s,side,0);const f=s.log.filter(e=>e.type==='coin').at(-1);assert.ok(f);assert.equal(t.damage,20*f.heads);}});
 test(side+' Reckless Charge damages self',()=>{const {s,us,them}=scene(side,'fut20-4');us.active.energy={Fire:2};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,30);assert.equal(us.active.damage,10);});
 test(side+' Spectacular Save protects from next attack on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'fut20-5');us.active.energy={Water:1};them.active=slot('fut20-4','foe');them.active.energy={Fire:2};s.rngState=heads?1:8192;const t=us.active;attack(s,side,0);attack(s,side==='player'?'opponent':'player',1);assert.equal(t.damage,heads?0:30);}});
}
