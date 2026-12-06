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



const id=n=>'swshp-SWSH'+String(n).padStart(3,'0');
const ids=[1, 2, 3, 4, 5, 10, 11, 12, 13, 17, 20, 28, 29, 33, 39, 63, 65, 70, 71, 73, 74, 75, 94, 95, 100, 101, 102, 103, 106, 107, 119, 126, 127, 130, 131, 133, 134, 143, 174, 177, 191, 192, 193, 214, 234, 244, 247, 252, 285, 303, 304, 305, 145, 175, 190, 212, 291, 146, 302];
test('Stage 7 prints are independent, enabled and schema valid',()=>{
 assert.equal(data.coverage().swshPromos.total,304);assert.ok(data.coverage().swshPromos.enabled>=255);
 const cards=data.CARDS.filter(c=>c.setId==='swshp');assert.equal(cards.length,new Set(cards.map(c=>c.id)).size);
 for(const n of ids){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,id(n));assert.equal(c.image,`https://images.pokemontcg.io/swshp/${c.number}.png`);assert.equal(data.projectOwnedCards([{id:c.id,quantity:2}])[0]?.gameplayId,c.id);for(const a of [...(c.attacks||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(a.effect),[],c.id+' '+a.name);}
 for(const [a,b] of [[145,143],[175,127],[190,127],[212,127],[291,214]]){assert.deepEqual(data.cardById(id(a)).attacks,data.cardById(id(b)).attacks);assert.equal(data.cardById(id(a)).reprintOf,id(b));}
 assert.equal(data.cardById(id(5)).prizeCards,3);assert.equal(data.cardById(id(214)).prizeCards,2);assert.equal(data.cardById(id(106)).singleStrike,true);assert.equal(data.cardById(id(107)).rapidStrike,true);
});
for(const side of ['player','opponent']){
 test(side+' Special Delivery Charizard searches only Items',()=>{const {s,us}=scene(side,id(75));us.active.energy={Fire:1};us.deck=[ref('swsh2-164','item1'),ref('swsh2-164','item2'),ref('swsh6-145','supporter'),ref('swsh9-1','mon')];attack(s,side,0);assert.equal(us.hand.length,2);assert.ok(us.hand.every(x=>x.uid.startsWith('item')));});
 test(side+' Forest Storm counts Grass across own board, not other types or opponent',()=>{const {s,us,them}=scene(side,id(102));them.active=slot('swshp-SWSH223','neutral');us.active.energy={Grass:1,Fire:1};us.bench[0].energy={Grass:2};them.active.energy={Grass:4};attack(s,side,0);assert.equal(them.active.damage,90);});
 test(side+' Grand Falls targets friendly bench and only Water',()=>{const {s,us}=scene(side,id(103));us.active.energy={Water:3};us.deck=[ref('base1-102','water1'),ref('base1-102','water2'),ref('base1-102','water3'),ref('base1-98','fire')];attack(s,side,0);assert.equal(us.active.energy.Water,3);assert.equal(us.bench.reduce((n,p)=>n+Number(p.energy.Water||0),0),3);assert.ok(us.deck.some(x=>x.uid==='fire'));});
 test(side+' Aura Star counts opposing board Energy and uses VSTAR allowance',()=>{const {s,us,them}=scene(side,id(214));us.active.energy={Fighting:2};them.active.energy={Water:1};them.bench[0].energy={Fire:1};attack(s,side,1);assert.equal(them.active.damage,140);assert.equal(us.vstarPowerUsed,true);assert.ok(!them.vstarPowerUsed);});
 test(side+' Be Prepared attaches basic energy from hand to Eevee',()=>{const {s,us}=scene(side,id(127));us.active.energy={Fire:1};us.hand=[ref('base1-102','water')];attack(s,side,0);assert.equal(us.active.energy.Water,1);assert.equal(us.hand.length,0);});
}
