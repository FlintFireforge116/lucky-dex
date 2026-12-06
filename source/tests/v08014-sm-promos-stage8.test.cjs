'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder');
const picker=require('../app/src/main/assets/tcg-classic-set-picker');
const opponent=require('../app/src/main/assets/tcg-classic-opponents');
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


const id=n=>'smp-SM'+n;
const copies=[[208,'sm10-59'],[209,'sm10-106'],[211,'sm115-9'],[212,'sm115-16'],[213,'sm115-20'],[214,'sm10-75'],[215,'sm10-76'],[223,'sm11-122']];
const prints=[196,208,209,211,212,213,214,215,222,223,237,238];
test('stage 8 retains print identity and exact reprint rules',()=>{
 assert.ok(data.coverage().smPromos.enabled>=184);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,prints.length);
 for(const [n,src] of copies){const c=data.cardById(id(n)),b=data.cardById(src);for(const k of ['attacks','abilities','hp','stage','evolvesFrom','retreat','weakness','resistance','prizeCards'])assert.deepEqual(c[k],b[k],id(n)+': '+k);}
 assert.equal(data.cardById(id(196)).hp,190);assert.equal(data.cardById(id(196)).prizeCards,2);
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Mew promo blocks bench attack damage',()=>{const {s,us,them}=scene(side,id(238));them.bench[0]=slot(id(215),'mew',0);assert.ok(fx.attackIsPrevented(s,foe,them.bench[1],us.active,data.cardById));us.active.energy={Water:3};attack(s,side,1);assert.equal(them.bench[1].damage,0);});
 test(side+' Mismagius Psywave counts opposing Energy',()=>{const {s,us,them}=scene(side,id(222));us.active.energy={Psychic:1};them.active=slot('sv1-32','neutral');them.active.energy={Water:2,Fire:1};attack(s,side,0);assert.equal(them.active.damage,60);});
 test(side+' Leafeon fully heals only chosen bench',()=>{const {s,us}=scene(side,id(237));us.active.energy={Grass:1};us.bench[0].damage=70;us.bench[1].damage=40;attack(s,side,0,a=>a.find(x=>x.choiceBenchIndex===0));assert.equal(us.bench[0].damage,0);assert.equal(us.bench[1].damage,40);});
 test(side+' Glaceon spreads damage to all opposing bench',()=>{const {s,us,them}=scene(side,id(238));us.active.energy={Water:3};them.active=slot('sv10-104','neutral');attack(s,side,1);assert.equal(them.active.damage,90);assert.deepEqual(them.bench.map(b=>b.damage),[20,20]);});
 test(side+' Mewtwo Telekinesis selects target and ignores weakness',()=>{const {s,us,them}=scene(side,id(196));us.active.energy={Psychic:2};them.bench[0]=slot(id(214),'target',0);act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target==='opponentBench'&&a.benchIndex===0);finish(s);assert.equal(them.bench[0].damage,50);assert.equal(them.active.damage,0);});
 test(side+' Mewtwo GX damage and one-use allowance',()=>{const {s,us,them}=scene(side,id(196));us.active.energy={Psychic:4};them.active=slot('sv10-104','neutral');attack(s,side,2);assert.equal(them.active.damage,180);assert.equal(us.gxAttackUsed,true);});
}
