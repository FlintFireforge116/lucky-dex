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
const prints=[64,65,87,106,107,123,124,244,245];
test('Stage 10 retains ownership, metadata and separate artwork',()=>{
 assert.ok(data.coverage().smPromos.enabled>=202);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);}
 assert.equal(images.size,prints.length);for(const [a,b] of [[106,123],[107,124]])assert.deepEqual(data.cardById(id(a)).attacks,data.cardById(id(b)).attacks);
});
for(const side of ['player','opponent']){
 test(side+' Silvally Gear Scan searches only Items',()=>{const {s,us}=scene(side,id(64));us.active.energy={Water:1};us.deck=[ref('sv1-30','pokemon'),ref('sv1-188','item')];assert.equal(data.cardById('sv1-188').trainerType,'Item');attack(s,side,0);assert.ok(us.hand.some(x=>x.cardId==='sv1-188'));assert.ok(!us.hand.some(x=>x.cardId==='sv1-30'));});
 test(side+' Alolan Raichu gains Quick Attack bonus only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(65));us.active.energy={Lightning:1};flip(s,us,heads);attack(s,side,0);assert.equal(them.active.damage,heads?40:10);}});
 test(side+' Latias heals all friendly Bench, not itself',()=>{const {s,us}=scene(side,id(87));us.active.energy={Psychic:1};us.active.damage=20;us.bench[0].damage=40;us.bench[1].damage=20;attack(s,side,0);assert.equal(us.active.damage,20);assert.deepEqual(us.bench.map(x=>x.damage),[10,0]);});
 test(side+' Latias Flight Support gives only Latios free retreat',()=>{for(const n of [136,135]){const {s,us}=scene(side,id(n));us.bench[0]=slot(id(87),'latias',0);assert.equal(core.legalActions(s,side).some(a=>a.type==='retreat'),n===136);}});
 for(const n of [106,123])test(side+' '+id(n)+' Gulf Stream works at five Prizes only',()=>{for(const count of [5,4]){const {s,us,them}=scene(side,id(n));us.active.energy={Psychic:1};us.active.damage=30;us.prizes=Array.from({length:count},(_,i)=>ref('sv1-30','p'+i));attack(s,side,0);assert.equal(them.active.damage,count===5?80:20);}});
 for(const n of [107,124])test(side+' '+id(n)+' Dusk Shot only targets GX and EX',()=>{const {s,us,them}=scene(side,id(n));us.active.energy={Metal:1};them.bench[0]=slot('smp-SM16','gx',0);assert.equal(data.cardById('smp-SM16').pokemonGX,true);attack(s,side,0);assert.equal(them.active.damage,0);assert.equal(them.bench[0].damage,60);assert.equal(them.bench[1].damage,0);});
 test(side+' Dusk Mane Rusty Claws gains bonus only against one Prize',()=>{for(const count of [1,2]){const {s,us,them}=scene(side,id(107));us.active.energy={Metal:2,Water:1};them.active=slot('smp-SM16','gx');them.prizes=Array.from({length:count},(_,i)=>ref('sv1-30','p'+i));attack(s,side,1);assert.equal(them.active.damage,count===1?200:100);}});
 test(side+' Aipom randomly trims opposing hand to five',()=>{const {s,us,them}=scene(side,id(244));us.active.energy={Water:1};them.hand=Array.from({length:8},(_,i)=>ref('sv1-30','h'+i));attack(s,side,0);assert.equal(them.hand.length,6);/* five after attack, plus next-turn draw */assert.equal(them.discard.length,3);});
 test(side+' Mismagius Nonahex knocks out only at exactly 90 damage',()=>{for(const n of [80,90,100]){const {s,us,them}=scene(side,id(245));us.active.energy={Psychic:1,Water:1};them.active=slot('smp-SM16','gx');them.active.damage=n;attack(s,side,1);assert.equal(them.discard.some(x=>x.cardId==='smp-SM16'),n===90);}});
}
