'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),fx=require('../app/src/main/assets/tcgp-battle-effects'),O=require('../app/src/main/assets/tcg-classic-opponents'),B=require('../app/src/main/assets/tcg-classic-deck-builder');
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
function play(s,side,us,id){us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);finish(s);}








const ids=['base5-7','base5-24','base5-8','base5-25','base5-14','base5-31'];
for(const id of ids)test(id+' is enabled and maps to owned print',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);assert.equal(data.projectOwnedCards([{id,setId:'library:RO',number:c.number,quantity:1,source:'tcg'}])[0]?.gameplayId,id);});
for(const side of ['player','opponent']){
 for(const id of ['base5-7','base5-24']){
  test(side+' '+id+' Sneak Attack optional hand evolution applies matchup to bench',()=>{for(const skip of [false,true]){const {s,us,them}=scene(side,'base5-70');us.hand=[ref(id,'evo')];them.bench[0]=slot('base5-8','weak',0);us.active.playedOnSideTurn=1;act(s,side,a=>a.type==='evolve'&&a.cardId===id);assert.equal(s.phase,'effectChoice');finish(s,c=>c.find(x=>skip?x.choiceSkip:x.choiceTarget==='bench'&&x.choiceBenchIndex===0));assert.equal(them.bench[0].damage,skip?0:20);assert.equal(them.active.damage,0);assert.equal(us.active.cardId,id);if(!skip)assert.equal(them.bench[0].lastDamageSource.attack,false);}});
  test(side+' '+id+' Flitter ignores weakness and chooses any opposing Pokemon',()=>{for(const target of ['opponentActive','opponentBench']){const {s,us,them}=scene(side,id);us.active.energy={Grass:2};them.active=slot('base5-8','weak');them.bench[0]=slot('base5-8','weakbench',0);act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target===target&&(target==='opponentActive'||a.benchIndex===0));finish(s);assert.equal(them.active.damage,target==='opponentActive'?20:0);assert.equal(them.bench[0].damage,target==='opponentBench'?20:0);}});
 }
 for(const id of ['base5-8','base5-25'])test(side+' '+id+' Final Beam reacts once to attack KO, not when asleep',()=>{for(const mode of ['heads','tails','sleep','poison']){const {s,us,them}=scene(side,'cel25-17');us.active.energy={Fighting:3,Fire:3};them.active=slot(id,'gyarados');them.active.energy={Water:2};them.active.conditions=['sleep','poison'].includes(mode)?{[mode]:true}:{};for(let seed=1;seed<100000;seed+=101){if((core.random({rngState:seed})<.5)===(mode!=='tails')){s.rngState=seed;break;}}attack(s,side,1);assert.equal(us.active.damage,mode==='heads'||mode==='poison'?40:0,mode);assert.equal(s.log.filter(x=>x.reason==='Final Beam').length,mode==='sleep'?0:1);}});
 for(const id of ['base5-14','base5-31'])test(side+' '+id+' Mass Explosion counts both fields and damages only exact names',()=>{const {s,us,them}=scene(side,id);us.active.energy={Grass:2};us.bench[0]=slot('base5-58','koffing',0);them.active=slot('base5-8','weak');them.bench[0]=slot('base5-14','weezing',0);const defender=them.active;attack(s,side,0);assert.equal(defender.damage,120);assert.equal(us.active.damage,20);assert.equal(us.bench[0].damage,20);assert.equal(them.bench[0].damage,20);assert.equal(us.bench[1].damage,0);assert.equal(them.bench[1].damage,0);});
 test(side+' Mass Explosion also damages a named opposing Active separately',()=>{const {s,us,them}=scene(side,'base5-14');us.active.energy={Grass:2};them.active=slot('base5-14','otherweezing');const defender=them.active;attack(s,side,0);assert.equal(defender.damage,60);assert.equal(us.active.damage,20);});
}

for(const side of ['player','opponent']){
 test(side+' copied Mass Explosion does not damage a nonmatching attacker',()=>{const {s,us,them}=scene(side,'cel25c-88_A');us.active.energy={Grass:3,Water:3,Psychic:3};us.bench[0]=slot('base5-14','weezing',0);const choices=core.legalActions(s,side);const move=choices.find(a=>a.type==='attack'&&a.attackCardId==='base5-14'&&a.attackIndex===0);assert.ok(move,JSON.stringify(choices));core.applyAction(s,side,move);finish(s);assert.equal(us.active.damage,0);assert.equal(us.bench[0].damage,20);assert.equal(them.active.damage,20);});
 test(side+' Sneak Attack respects global Dampening Shield',()=>{const {s,us,them}=scene(side,'base5-70');us.hand=[ref('base5-7','evo')];us.active.playedOnSideTurn=1;them.active=slot('base5-8','weak');them.bench[0]=slot('clb-13','mime',0);act(s,side,a=>a.type==='evolve'&&a.cardId==='base5-7');finish(s,c=>c.find(x=>x.choiceTarget==='active'));assert.equal(them.active.damage,10);});
 test(side+' Final Beam does not react to a poison knockout',()=>{const {s,us,them}=scene(side,'cel25-17');them.active=slot('base5-8','gyarados');them.active.energy={Water:3};them.active.damage=60;them.active.conditions={poison:true};act(s,side,a=>a.type==='endTurn');finish(s);assert.equal(us.active.damage,0);assert.ok(!s.log.some(x=>x.reason==='Final Beam'));});
}
