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




const cards=data.CARDS.filter(c=>c.setId==='ru1');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'ru1-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'ru1',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only Rumble set',()=>{assert.equal(cards.length,16);assert.ok(data.SETS.find(s=>s.id==='ru1').mixedOnly);assert.ok(B.SET_IDS.includes('ru1'));assert.equal(O.generate({sets:['ru1'],type:'Water',seed:42}).ok,false);});








for(const side of ['player','opponent']){
 test(side+' Venusaur Giga Drain heals damage dealt',()=>{const {s,us,them}=scene(side,'ru1-1');us.active.energy={Grass:4};us.active.damage=70;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,50);assert.equal(us.active.damage,20);});
 test(side+' Heat Boiler bonus only against Water',()=>{for(const water of [true,false]){const {s,us,them}=scene(side,'ru1-4');us.active.energy={Fire:4};them.active=slot(water?'ru1-6':'me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,water?100:60);}});
 test(side+' Starmie heals 10',()=>{const {s,us,them}=scene(side,'ru1-5');us.active.energy={Water:3};us.active.damage=30;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,50);assert.equal(us.active.damage,20);});
 test(side+' Gyarados and Pikachu take correct recoil',()=>{for(const [id,type,expected,recoil] of [['ru1-6','Water',80,20],['ru1-7','Lightning',60,10]]){const {s,us,them}=scene(side,id);us.active.energy={[type]:4};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,expected);assert.equal(us.active.damage,recoil);}});
 test(side+' Rage scales with damage on Skuntank',()=>{const {s,us,them}=scene(side,'ru1-13');us.active.energy={Darkness:3};us.active.damage=40;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,0);assert.equal(t.damage,60);});
 test(side+' Pulse Blast requires Metal as well as Fighting',()=>{const {s,us,them}=scene(side,'ru1-12');us.active.energy={Fighting:4};assert.ok(!core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));us.active.energy={Fighting:3,Metal:1};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,80);});
 test(side+' Mew has free retreat and Will-o-the-Wisp does not burn',()=>{const {s,us,them}=scene(side,'ru1-10');assert.equal(data.cardById('ru1-10').retreat,0);us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,60);assert.ok(!t.conditions?.burn);});
}
test('Rumble is a fixed collection acquired through Promo Vault, never a booster',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343'),acq=require('../app/src/main/assets/card-acquisition-v0246');const set=data.SETS.find(s=>s.id==='ru1');assert.equal(policy.resolve(set).purchasable,false);assert.equal(acq.promoCatalogSetEligible(set),true);assert.equal(acq.setBoosterCatalogEligible(set),false);for(const c of cards){assert.equal(acq.promoVaultEligible(c,set),true);assert.equal(acq.boosterEligible(c,set),false);}});
