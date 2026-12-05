'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const codes={Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M',Colorless:'C',Dragon:'N',Fairy:'Y'};
const types=Object.keys(codes).filter(t=>!['Dragon','Colorless','Fairy'].includes(t));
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


const id=n=>'bwp-BW'+String(n).padStart(n===4||n===5?3:2,'0');
const nums=[6,7,8,10,11,12,13,14,16,18,25,26,27,28,29,30,31,39,50];
test('19 new prints preserve independent identities and valid effects',()=>{
 assert.equal(data.coverage().bwPromos.enabled,68);
 for(const n of nums){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible,c?.id);assert.ok(c.image.includes(c.number));for(const e of [...(c.attacks||[]),...(c.effect?[c]:[])])assert.deepEqual(fx.validateEffect(e.effect),[],c.id);if(c.reprintOf){const orig=data.cardById(c.reprintOf);assert.notEqual(c.image,orig.image);assert.deepEqual(c.attacks,orig.attacks);assert.deepEqual(c.effect,orig.effect);}}
});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 function damage(n,index,seed,forced){const {s,us,them}=scene(side,id(n));us.active.energy={Grass:3,Fire:3,Water:3,Darkness:3,Psychic:3};them.active.weaknessOverride='None';them.active.resistanceOverride='None';s.rngState=seed;if(forced!==undefined)flip(s,us,forced);const target=them.active;attack(s,side,index);return target.damage;}
 test(side+' Dragon Rage requires both heads, on each print',()=>{for(const n of [10,16]){assert.equal(damage(n,0,1),50);assert.equal(damage(n,0,0x80000000),0);}});
 test(side+' Bullet Seed counts four flips',()=>{for(const n of [11,14]){let seed=1,heads=0;for(let i=0;i<4;i++){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;heads+=(seed>>>0)<0x80000000;}assert.equal(damage(n,0,1),10*heads);}});
 test(side+' Firebreathing and Jump On add damage only on heads',()=>{assert.equal(damage(7,1,1,true),30);assert.equal(damage(7,1,1,false),10);assert.equal(damage(12,0,1,true),30);assert.equal(damage(12,0,1,false),20);});
 test(side+' Surprise Attack gates damage',()=>{assert.equal(damage(8,1,1,true),30);assert.equal(damage(8,1,1,false),0);});
 test(side+' Call for Family benches a Basic from deck',()=>{const {s,us}=scene(side,id(27));us.active.energy={Psychic:1};const before=us.bench.filter(Boolean).length;attack(s,side,0);assert.equal(us.bench.filter(Boolean).length,before+1);});
 test(side+' Tropical Beach draws to seven and ends turn on both prints',()=>{for(const n of [28,50]){const {s,us}=scene(side,id(13));s.stadium={...ref(id(n),'beach'),ownerSide:foe};us.hand=[ref('sv1-30','h')];act(s,side,a=>a.type==='stadiumAction');finish(s);assert.equal(us.hand.length,7);assert.equal(s.activeSide,foe);}});
 test(side+' Battle City draws on heads and is limited to once a turn',()=>{const {s,us}=scene(side,id(13));s.stadium={...ref(id(39),'city'),ownerSide:foe};s.rngState=1;act(s,side,a=>a.type==='stadiumAction');assert.equal(us.hand.length,1);assert.ok(!core.legalActions(s,side).some(a=>a.type==='stadiumAction'));});
 test(side+' Victory Cup heads searches Pokémon, tails does not',()=>{for(const n of [29,30,31])for(const result of [true,false]){const {s,us}=scene(side,id(13));us.hand=[ref(id(n),'cup')];flip(s,us,result);act(s,side,a=>a.type==='trainer'&&a.cardId===id(n));finish(s);assert.equal(us.hand.length,result?1:0);if(result)assert.equal(data.cardById(us.hand[0].cardId).kind,'pokemon');}});
}
