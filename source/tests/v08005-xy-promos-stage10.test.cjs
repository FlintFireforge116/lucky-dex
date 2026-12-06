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
const neutral=p=>{p.weaknessOverride='None';p.resistanceOverride='None';return p;};
test('XY stage 10 nine previously implemented prints and alternate identities',()=>{for(const n of [25,39,61,67,'67a',83,96,116,197]){const c=data.cardById(id(n));assert.ok(c?.battleEnabled&&c.deckEligible&&c.image,id(n));for(const a of [...c.attacks,...c.abilities||[]])assert.deepEqual(fx.validateEffect(a.effect),[]);}assert.equal(data.cardById(id('67a')).reprintOf,id(67));assert.equal(data.cardById(id(197)).reprintOf,id(116));});
for(const side of ['player','opponent']){
 test(side+' Judgment Blast counts distinct Basic Energy types',()=>{const {s,us,them}=scene(side,id(83));us.active.energy={Grass:2,Fire:1};neutral(them.active);attack(s,side,1);assert.equal(them.active.damage,70);});
 test(side+' Second Bite adds existing target damage',()=>{const {s,us,them}=scene(side,id(25));us.active.energy={Darkness:3};neutral(them.active);them.active.damage=20;attack(s,side,0);assert.equal(them.active.damage,80);});
 test(side+' Megaton Fang does nothing without payment',()=>{const {s,us,them}=scene(side,id(25));us.active.energy={Darkness:4};neutral(them.active);attack(s,side,1);assert.equal(them.active.damage,0);});
}
