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
const prints=[66,133,134,137,139,141,173,188,232];
test('Stage 11 GX prints retain separate ownership and rules',()=>{
 assert.ok(data.coverage().smPromos.enabled>=211);const images=new Set();
 for(const n of prints){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));images.add(c.image);assert.equal(c.rarity,'Promo');assert.equal(c.prizeCards,2);assert.equal(c.pokemonGX,true);assert.equal(c.attacks.filter(a=>a.gxAttack).length,1);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[],c.id);assert.equal(data.projectOwnedCards([{id:c.id.toUpperCase(),quantity:2}])[0]?.gameplayId,c.id);}
 assert.equal(images.size,prints.length);for(const [n,base] of [[66,'sm5-140'],[137,'sm75-11'],[139,'sm75-44'],[141,'sm75-48']])assert.deepEqual(data.cardById(id(n)).attacks,data.cardById(base).attacks);
});
for(const side of ['player','opponent']){
 test(side+' Thundurus Charge attaches Lightning',()=>{const {s,us}=scene(side,id(133));us.active.energy={Lightning:1};us.energySupply=['Lightning'];attack(s,side,0);assert.equal(us.active.energy.Lightning,2);});
 test(side+' Tornadus GX discards all opposing Active Energy only',()=>{const {s,us,them}=scene(side,id(134));us.active.energy={Water:3};them.active.energy={Fire:2,Water:1};them.bench[0].energy={Fire:1};attack(s,side,2);assert.equal(them.active.damage,130);assert.equal(fx.totalEnergy(them.active.energy),0);assert.equal(them.bench[0].energy.Fire,1);});
 test(side+' Jolteon Electrobullet damages Active and exactly one Bench',()=>{const {s,us,them}=scene(side,id(173));us.active.energy={Lightning:1};attack(s,side,0);assert.equal(them.active.damage,30);assert.equal(them.bench.reduce((a,p)=>a+p.damage,0),30);});
 test(side+' Kangaskhan bonus requires confusion',()=>{for(const conf of [false,true]){const {s,us,them}=scene(side,id(188));us.active.energy={Water:3};if(conf)them.active.conditions={confusion:true};attack(s,side,1);assert.equal(them.active.damage,conf?160:80);}});
 test(side+' Kangaskhan GX draws five',()=>{const {s,us,them}=scene(side,id(188));us.active.energy={Water:3};attack(s,side,2);assert.equal(us.hand.length,5);assert.equal(them.active.damage,150);});
 test(side+' Pikachu Volt Tackle recoils',()=>{const {s,us,them}=scene(side,id(232));us.active.energy={Lightning:2,Water:1};attack(s,side,1);assert.equal(us.active.damage,30);assert.equal(them.active.damage,150);});
 test(side+' White Kyurem Raging Blade doubles when damaged',()=>{for(const dmg of [0,10]){const {s,us,them}=scene(side,id(141));us.active.energy={Fire:1,Water:2};us.active.damage=dmg;attack(s,side,1);assert.equal(them.active.damage,dmg?160:80);}});
}
