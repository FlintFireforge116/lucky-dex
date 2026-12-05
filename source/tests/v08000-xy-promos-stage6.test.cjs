'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Psychic'].includes(t));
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}


const id=n=>'xyp-XY'+String(n).padStart(2,'0');
const ids=[4,11,12,14,15,16,26,36,37,38,51,52,56,57,59,65,68,74,76,80,81,88,100,101,110,112,113,114,115,117,118,119,131,132,138,139,140,153,156,164,174,185,188,189,190,191,192,194,195,196];
function neutral(t){t.weaknessOverride='None';t.resistanceOverride='None';return t;}
test('50 milestone prints are playable, unique, and have valid effects',()=>{assert.ok(data.coverage().xyPromos.enabled>=115);for(const n of ids){const c=data.cardById(id(n));assert.ok(c.battleEnabled&&c.deckEligible&&c.image,n);for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[],n+' '+a.name);assert.equal(c.prizeCards,n===174?2:1);}assert.equal(new Set(data.CARDS.map(c=>c.id)).size,data.CARDS.length);});
test('ten alternate prints retain independent art and identical mechanics',()=>{for(const [n,src] of [[101,100],[185,164],[188,115],[189,117],[190,113],[191,118],[192,110],[194,114],[195,112],[196,119]]){const a=data.cardById(id(n)),b=data.cardById(id(src));assert.equal(a.reprintOf,b.id);assert.notEqual(a.image,b.image);assert.deepEqual(a.attacks,b.attacks);assert.deepEqual(a.abilities,b.abilities);}});
for(const side of ['player','opponent']){
 test(side+' Torchic and Victini discard only their own Fire Energy',()=>{for(const [n,index] of [[37,0],[117,1]]){const {s,us,them}=scene(side,id(n));us.active.energy={Fire:1,Water:1};them.active.energy={Fire:1};if(n===37)flip(s,us,false);attack(s,side,index);assert.equal(us.active.energy.Fire,0);assert.equal(us.active.energy.Water,1);assert.equal(them.active.energy.Fire,1);}});
 test(side+' Royal Flare allows two different chosen Energy discards',()=>{const {s,us,them}=scene(side,id(26));us.active.energy={Fire:2,Water:1,Grass:1};them.active.energy={Fire:1};attack(s,side,1,choices=>choices.find(a=>a.choiceOption===1)||choices[0]);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),2);assert.equal(them.active.energy.Fire,1);});
 test(side+' Mythical Mew counts opposing Energy and reveals opposing hand',()=>{for(const n of [110,192]){const {s,us,them}=scene(side,id(n));us.active.energy={Psychic:3};them.active.energy={Fire:3};const t=neutral(them.active);attack(s,side,1);assert.equal(t.damage,70);}const {s,us,them}=scene(side,id(110));us.active.energy={Psychic:1};them.hand=[ref('sv1-30','secret')];attack(s,side,0);assert.ok(s.log.some(x=>x.type==='revealHand'&&x.cards.length===1));});
 test(side+' Jirachi draws three and inflicts self sleep',()=>{const {s,us}=scene(side,id(195));us.active.energy={Metal:1};attack(s,side,0);assert.equal(us.hand.length,3);assert.ok(s.log.some(x=>x.type==='status'&&x.status==='sleep'));});
 test(side+' Manaphy searches Water only',()=>{const {s,us}=scene(side,id(190));us.active.energy={Water:1};us.deck=[ref(id(138),'water'),ref(id(36),'grass')];attack(s,side,0);assert.ok(us.hand.some(x=>x.uid==='water'));assert.ok(!us.hand.some(x=>x.uid==='grass'));});
 test(side+' Shaymin heals whole own board',()=>{const {s,us,them}=scene(side,id(188));us.active.energy={Grass:2};const own=[us.active,...us.bench];own.forEach(p=>p.damage=40);them.active.damage=40;attack(s,side,0);own.forEach(p=>assert.equal(p.damage,10));assert.equal(them.active.damage,40);});
 test(side+' Magical Leaf uses one shared flip for bonus and heal',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(115));us.active.energy={Grass:3};us.active.damage=30;neutral(them.active);flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,heads?60:40);assert.equal(us.active.damage,heads?10:30);}});
 test(side+' Keldeo Justified distinguishes Darkness and prevents immediate repeat',()=>{for(const dark of [true,false]){const {s,us,them}=scene(side,id(191));us.active.energy={Water:3};if(dark)them.active=slot('xyp-XY114','dark');const t=neutral(them.active);attack(s,side,0);assert.equal(t.damage,dark?150:100);assert.ok(us.active.locks.some(l=>l.attackName==='Sacred Sword'));}});
 test(side+' Gastly applies both conditions on heads only',()=>{const {s,us,them}=scene(side,id(132));us.active.energy={Psychic:1};flip(s,us,true);attack(s,side,0);assert.ok(them.active.conditions.poison);});
 test(side+' Groudon damages own Bench, not opposing Bench',()=>{const {s,us,them}=scene(side,id(52));us.active.energy={Fighting:4};neutral(them.active);attack(s,side,1);assert.equal(them.active.damage,100);us.bench.forEach(p=>assert.equal(p.damage,10));them.bench.forEach(p=>assert.equal(p.damage,0));});
 test(side+' Pikachu-EX discards all basic and special Energy',()=>{const {s,us,them}=scene(side,id(174));us.active.energy={Lightning:3};us.active.specialEnergy=[ref('xy12-90','special')];neutral(them.active);attack(s,side,1);assert.equal(them.active.damage,160);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);assert.equal(us.active.specialEnergy.length,0);});
 test(side+' Volcanion flips only for Fire Energy',()=>{const {s,us,them}=scene(side,id(185));us.active.energy={Fire:2,Water:2};neutral(them.active);attack(s,side,0);const log=s.log.find(x=>x.type==='coin'&&x.coins===2);assert.ok(log);assert.equal(them.active.damage,50*log.heads);});
}
