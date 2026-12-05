'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const core=require('../app/src/main/assets/tcgp-battle-core');
const fx=require('../app/src/main/assets/tcgp-battle-effects');
const ai=require('../app/src/main/assets/tcgp-battle-ai');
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
test('Best of Game complete, all nine prints playable',()=>{assert.equal(data.SETS.find(x=>x.id==='bp').complete,true);assert.equal(data.CARDS.filter(c=>c.setId==='bp'&&c.battleEnabled).length,9);});
for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Fury Strikes defender chooses all markers, damage resolves together',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};const a=them.active,b=them.bench[0];a.weaknessOverride='Grass';b.resistanceOverride='Grass';act(s,side,x=>x.type==='attack');for(let i=0;i<3;i++){assert.equal(s.choiceSide,foe);assert.equal(core.legalActions(s,side).length,0);assert.ok(core.legalActions(s,foe).every(x=>!x.choiceSkip));assert.equal(a.damage,0);assert.equal(b.damage,0);act(s,foe,x=>i===0?x.choiceTarget==='active':x.choiceTarget==='bench'&&x.choiceBenchIndex===0);}assert.equal(a.damage,10);assert.equal(b.damage,20);assert.notEqual(s.phase,'effectChoice');});
 test(side+' Fury Strikes without opposing bench permits three markers on Active',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};them.bench=[];const a=them.active;attack(s,side,0);assert.equal(a.damage,30);});
 test(side+' Fury Strikes respects attack protection',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};them.active.attackGuard={expiresTurn:8,effects:true};const a=them.active;attack(s,side,0,x=>x.find(y=>y.choiceTarget==='active'));assert.equal(a.damage,0);});
 test(side+' Vine Pull paid retreat opens mandatory attacking player choice',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};const old=us.active,chosen=them.bench[1];act(s,side,x=>x.type==='retreat'&&x.benchIndex===0);assert.equal(s.choiceSide,side);assert.equal(s.phase,'effectChoice');assert.equal(us.bench[0],old);assert.equal(old.energy.Grass||0,0);assert.ok(core.legalActions(s,side).every(x=>x.choiceTarget==='bench'&&!x.choiceSkip));act(s,side,x=>x.choiceBenchIndex===1);assert.equal(them.active,chosen);assert.equal(s.activeSide,side);assert.equal(s.phase,'battle');});
 test(side+' Vine Pull does not trigger from ordinary switch',()=>{const {s,us,them}=scene(side,'bp-6');const old=them.active;fx.switchPokemon(us,0,s);assert.equal(s.phase,'battle');assert.equal(them.active,old);});
 test(side+' Vine Pull no opposing bench does not leave pending choice',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};them.bench=[];act(s,side,x=>x.type==='retreat'&&x.benchIndex===0);assert.equal(s.phase,'battle');});
 test(side+' Vine Pull suppressed by Garbotoxin',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};them.bench[0]=slot('bw6-54','garb',0);them.bench[0].tool=ref('swsh1-156','tool');assert.ok(fx.abilitiesSuppressed(s,side,us.active,data.cardById));act(s,side,x=>x.type==='retreat'&&x.benchIndex===0);assert.equal(s.phase,'battle');});
}

for(const side of ['player','opponent']){
 const foe=side==='player'?'opponent':'player';
 test(side+' Fury Strikes CPU defender avoids a needless knockout',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};them.active.damage=core.maxHp(s,foe,them.active)-10;const a=them.active,before=a.damage;act(s,side,x=>x.type==='attack');for(let i=0;i<3;i++){assert.equal(s.choiceSide,foe);const choice=ai.chooseAction(s,foe,'Expert',i);assert.equal(choice.choiceTarget,'bench');core.applyAction(s,foe,choice);}assert.equal(a.damage,before);assert.equal(them.bench.reduce((sum,p)=>sum+p.damage,0),30);});
 test(side+' Fury Strikes defers knockout until final marker',()=>{const {s,us,them}=scene(side,'bp-6');us.active.energy={Grass:2};const b=them.bench[0];b.damage=core.maxHp(s,foe,b)-10;act(s,side,x=>x.type==='attack');for(let i=0;i<2;i++){act(s,foe,x=>x.choiceTarget==='bench'&&x.choiceBenchIndex===0);assert.ok(them.bench.includes(b));assert.equal(s.choiceSide,foe);}act(s,foe,x=>x.choiceTarget==='active');assert.ok(!them.bench.includes(b));assert.equal(them.active.damage,10);});
}
