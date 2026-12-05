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
const ids=[3,7,12,14,17,19,20,22,23,24,25,26,27,28,31,36,37,40,45,52];
test('Wizards promo registry retains numbered identities and gates unfinished prints',()=>{const set=data.SETS.find(x=>x.id==='basep');assert.equal(set.cardCount,53);assert.equal(set.printedTotal,53);assert.equal(set.complete,true);assert.equal(set.mixedOnly,true);assert.deepEqual(data.coverage().wizardsPromos,{total:53,enabled:53});assert.deepEqual(data.CARDS.filter(x=>x.setId==='basep').map(x=>Number(x.number)),[...ids,4,6,18,21,29,33,41,43,47,48,49,50,51,13,35,39,44,53,1,2,5,8,9,10,30,15,16,32,38,11,34,42,46].sort((a,b)=>a-b));assert.ok(ids.every(n=>data.cardById('basep-'+n).battleEnabled));assert.ok(data.cardById('basep-11').battleEnabled);assert.deepEqual(data.projectOwnedCards([{id:'library:basep:003',quantity:2},{setId:'basep',number:'3/53',quantity:1},{id:'basep-14',quantity:1}]).map(x=>[x.gameplayId,x.quantity]),[['basep-3',3],['basep-14',1]]);assert.ok(require('../app/src/main/assets/tcg-classic-deck-builder').SET_IDS.includes('basep'));assert.deepEqual(data.cardById('basep-3').attacks,data.cardById('basep-14').attacks);assert.equal(data.cardById('basep-25').resistanceValue,'-30');assert.equal(data.cardById('basep-28').deckMeta.energyTypes[0],'Water');});
for(const side of ['player','opponent']){
 test(side+' movie Mewtwo recovers two chosen basic Energy from discard',()=>{const {s,us}=scene(side,'basep-3');us.active.energy={Psychic:1};us.energyDiscard={Psychic:2};attack(s,side,0);assert.equal(us.active.energy.Psychic,3);assert.equal(us.energyDiscard.Psychic,0);});
 test(side+' Jigglypuff heals and Double-edge recoils',()=>{for(const index of [0,1]){const {s,us,them}=scene(side,'basep-7');us.active.energy={Fire:3};us.active.damage=20;const target=them.active;attack(s,side,index);assert.equal(us.active.damage,index?40:10);assert.equal(target.damage,index?40:0);}});
 test(side+' Dark Persian poison depends on coin',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'basep-17');us.active.energy={Fire:2};flip(s,us,heads);const target=them.active;attack(s,side,1);assert.equal(target.damage,heads?20:10);}});
 test(side+' Pikachu Thunderbolt consumes all attached basic Energy',()=>{const {s,us,them}=scene(side,'basep-26');us.active.energy={Lightning:2,Fire:1};const target=them.active;attack(s,side,1);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),0);assert.equal(target.damage,40);});
 test(side+' Eek draws two rather than shuffling the hand',()=>{const {s,us}=scene(side,'basep-31');us.active.energy={Fire:1};us.hand=[ref('sv1-30','kept')];attack(s,side,0);assert.equal(us.hand.length,3);assert.ok(us.hand.some(x=>x.uid==='kept'));});
 test(side+' Ho-oh deals 60 or 20 with Sacred Wing',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'basep-52');us.active.energy={Fire:2,Water:2};flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,heads?60:20);}});
 test(side+' Articuno Diamond Dust spreads only on heads',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'basep-22');us.active.energy={Water:3};flip(s,us,heads);const target=them.active;attack(s,side,0);assert.equal(target.damage,20);assert.ok(them.bench.every(x=>x.damage===(heads?10:0)));}});
 test(side+' Birthday Pikachu bonus needs declared birthday',()=>{for(const birthday of [false,true]){const {s,us,them}=scene(side,'basep-24');us.active.energy={Lightning:2};us.birthdayDeclared=birthday;flip(s,us,true);const target=them.active;attack(s,side,0);assert.equal(target.damage,birthday?80:30);}});
}
