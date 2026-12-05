'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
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
function flip(s,us,result){us.sm12WillTurn=s.turnNumber;us.sm12WillResult=result;}
test('Southern Islands is complete with legal effects',()=>{const cards=data.CARDS.filter(c=>c.setId==='si1');assert.equal(cards.length,18);assert.ok(cards.every(c=>c.battleEnabled&&c.deckEligible&&c.attacks.every(a=>fx.validateEffect(a.effect).length===0)));assert.equal(data.SETS.find(x=>x.id==='si1').complete,true);});
for(const side of ['player','opponent']){
 test(side+' Mew chooses attached type and hits only matching targets',()=>{const {s,us,them}=scene(side,'si1-1');us.active.energy={Psychic:1,Water:1,Colorless:1};them.active=slot('si1-12','fa');them.bench=[slot('si1-10','fb',0),slot('si1-3','fc',1)];const [b,c]=them.bench;act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.phase,'effectChoice');assert.deepEqual(new Set(s.pendingChoice.options),new Set(['Psychic','Water']));finish(s,choices=>choices.find(x=>x.choiceLabel==='Water'));assert.equal(them.active.damage,20);assert.equal(b.damage,20);assert.equal(c.damage,0);});
 test(side+' Ivysaur both players choose their own three counters',()=>{const {s,us,them}=scene(side,'si1-5');us.active.energy={Grass:1};us.active.damage=10;us.bench[0].damage=30;them.active.damage=20;them.bench[1].damage=20;flip(s,us,true);flip(s,them,true);act(s,side,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.choiceSide,side);act(s,side,a=>a.choiceTarget==='active');act(s,side,a=>a.choiceBenchIndex===0);act(s,side,a=>a.choiceBenchIndex===0);assert.equal(s.choiceSide,side==='player'?'opponent':'player');finish(s,cs=>cs.find(x=>x.choiceBenchIndex===1)||cs[0]);assert.equal(us.active.damage,0);assert.equal(us.bench[0].damage,10);assert.equal(them.active.damage,10);assert.equal(them.bench[1].damage,0);});
 test(side+' Ivysaur tails does not heal while other player heads does',()=>{const {s,us,them}=scene(side,'si1-5');us.active.energy={Grass:1};us.active.damage=30;them.active.damage=10;flip(s,us,false);flip(s,them,true);attack(s,side,0);assert.equal(us.active.damage,30);assert.equal(them.active.damage,0);});
 test(side+' Tentacruel uses only Water for coin draw',()=>{for(const result of [true,false]){const {s,us}=scene(side,'si1-10');us.active.energy={Water:1,Grass:3};flip(s,us,result);attack(s,side,0);assert.equal(us.hand.length,result?2:0);}});
 test(side+' Exeggutor targets chosen bench and uses only Grass coins',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-13');us.active.energy={Grass:1,Water:3};flip(s,us,result);const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s);assert.equal(target.damage,result?10:0);assert.equal(them.active.damage,0);}});
 test(side+' Lickitung can heal opposing bench or fail on tails',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-16');us.active.energy={Water:1};us.active.damage=30;them.bench[1].damage=30;flip(s,us,result);attack(s,side,0,cs=>cs.find(x=>String(x.choiceLabel).includes('Opponent')));assert.equal(us.active.damage,30);assert.equal(them.bench[1].damage,result?10:30);}});
 test(side+' Lickitung Tongue Stretch heads or tails',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'si1-16');us.active.energy={Water:2};flip(s,us,result);const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s);assert.equal(target.damage,result?20:0);assert.equal(them.active.damage,0);}});
 test(side+' Vileplume heals itself and one chosen bench on heads',()=>{for(const result of [true,false]){const {s,us}=scene(side,'si1-17');us.active.energy={Grass:1};us.active.damage=30;us.bench[0].damage=20;us.bench[1].damage=30;flip(s,us,result);attack(s,side,0,cs=>cs.find(x=>x.choiceBenchIndex===1));assert.equal(us.active.damage,result?10:30);assert.equal(us.bench[0].damage,20);assert.equal(us.bench[1].damage,result?10:30);}});
}
