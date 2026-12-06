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
const prints=[25, 28, 61, 108, 109, 110, 111, 112, 113, 114, 163, 170, 177, 184, 190, 194, 225, 226, 227, 228, 234, 235];
test('stage 7 registers separate artwork and ownership, preserving attack distinctions',()=>{
 assert.ok(data.coverage().smPromos.enabled>=172);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);const own=data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}]);assert.equal(own[0]?.gameplayId,c.id);assert.equal(own[0].quantity,2);}
 assert.equal(images.size,prints.length);assert.equal(new Set(prints.filter(n=>n>=108&&n<=114).map(n=>JSON.stringify(data.cardById(id(n)).attacks))).size,7);
 for(const [n,src] of [[28,'sm1-52'],[170,'det1-10'],[225,'sm11-26'],[226,'sm9-14']]){const c=data.cardById(id(n)),b=data.cardById(src);assert.deepEqual(c.attacks,b.attacks);assert.deepEqual(c.abilities,b.abilities);assert.equal(c.hp,b.hp);}
 assert.equal(data.cardById(id(28)).name,'Vikavolt');assert.equal(data.cardById(id(28)).evolvesFrom,'Charjabug');assert.equal(data.cardById(id(25)).evolvesFrom,'Fomantis');
});
for(const side of ['player','opponent']){
 test(side+' Ash Thunder tails recoil and heads safe',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,id(109));us.active.energy={Lightning:3};flip(s,us,heads);attack(s,side,1);assert.equal(them.active.damage,80);assert.equal(us.active.damage,heads?0:20);}});
 test(side+' Ash Thunderbolt discards all attached energy',()=>{const {s,us,them}=scene(side,id(108));us.active.energy={Lightning:3,Water:2};attack(s,side,1);assert.equal(them.active.damage,100);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);});
 test(side+' Ash Quick Attack and Volt Tackle',()=>{let {s,us,them}=scene(side,id(111));us.active.energy={Lightning:3};flip(s,us,true);attack(s,side,0);assert.equal(them.active.damage,20);({s,us,them}=scene(side,id(111)));us.active.energy={Lightning:3};attack(s,side,1);assert.equal(them.active.damage,60);assert.equal(us.active.damage,10);});
 test(side+' Tapu Bulu Calm Strike checks own GX allowance',()=>{for(const used of [true,false]){const {s,us,them}=scene(side,id(61));us.active.energy={Grass:3};them.active=slot('sv1-32','neutral');us.gxAttackUsed=used;attack(s,side,1);assert.equal(them.active.damage,used?120:60);}});
 test(side+' Detective Coffee Break heals 30',()=>{const {s,us}=scene(side,id(190));us.active.energy={Lightning:1};us.active.damage=50;attack(s,side,0);assert.equal(us.active.damage,20);});
 test(side+' Detective deduction takes one of top four cards',()=>{const {s,us}=scene(side,id(194));us.active.energy={Lightning:1};const top=us.deck.slice(0,4).map(x=>x.uid);attack(s,side,0);assert.equal(us.hand.length,1);assert.ok(top.includes(us.hand[0].uid));});
 test(side+' Meltan Multiply benches only Meltan',()=>{const {s,us}=scene(side,id(177));us.active.energy={Metal:1};us.deck.splice(1,0,ref(id(177),'target'));attack(s,side,0);assert.equal(us.bench.length,3);assert.equal(us.bench[2].cardId,id(177));});
 test(side+' Lurantis Sunny Day adds 20 to Grass attacks',()=>{const {s,us,them}=scene(side,id(25));us.active.energy={Grass:3};them.active=slot('sv1-32','neutral');attack(s,side,0);assert.equal(them.active.damage,100);});
 test(side+' Armored Mewtwo locks its own next attack',()=>{const {s,us,them}=scene(side,id(228));us.active.energy={Psychic:3};attack(s,side,0);assert.equal(them.active.damage,130);s.phase='battle';s.activeSide=side;s.turnNumber=10;assert.ok(!core.legalActions(s,side).some(x=>x.type==='attack'));});
}
