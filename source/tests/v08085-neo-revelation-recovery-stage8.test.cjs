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
test('Magcargo is battle-enabled with validated effects',()=>{const c=data.cardById('neo3-33');assert.ok(data.isBattleEnabled(c));for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);});
for(const side of ['player','opponent']){
 test(side+' Lava Flow keeps Fire or discards chosen quantity',()=>{for(const n of [0,1,3,4]){const x=scene(side,'neo3-33');x.us.active.energy={Fire:4,Water:1};const key=n?Array.from({length:n},(_,i)=>'basic:Fire:'+i).join('|'):'keep';act(x.s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.effectSelection===key);finish(x.s);assert.equal(x.them.active.damage,40+n*20);assert.equal(x.us.active.energy.Fire,4-n);assert.equal(x.us.active.energy.Water,1);assert.equal(x.us.energyDiscard.Fire||0,n);}});
 test(side+' Magma Pool after voluntary retreat pays cost first',()=>{const x=scene(side,'neo3-33');const old=x.us.active;x.us.active.energy={Fire:4};act(x.s,side,a=>a.type==='retreat'&&a.benchIndex===0);finish(x.s);assert.equal(x.us.active.uid,side+'b');assert.equal(x.us.active.energy.Fire,1);assert.equal(old.energy.Fire,0);assert.equal(x.us.energyDiscard.Fire,3);});
 test(side+' Magma Pool also triggers on switch and not without Fire',()=>{for(const fire of [0,2]){const x=scene(side,'neo3-33');const old=x.us.active;old.energy={Fire:fire,Water:1};assert.ok(fx.switchPokemon(x.us,0,x.s));assert.equal(x.us.active.energy.Fire||0,fire?1:0);assert.equal(old.energy.Fire,fire?1:0);assert.equal(old.energy.Water,1);}});
}
for(const side of ['player','opponent']){
 test(side+' Lava Flow can choose a Rainbow Energy and preserve basic Fire',()=>{const x=scene(side,'neo3-33');x.us.active.energy={Fire:3};x.us.active.specialEnergy=[ref('base5-80','rainbow'),ref('base1-96','dce')];act(x.s,side,a=>a.type==='attack'&&a.effectSelection==='special:rainbow');finish(x.s);assert.equal(x.them.active.damage,60);assert.equal(x.us.active.energy.Fire,3);assert.deepEqual(x.us.active.specialEnergy.map(r=>r.uid),['dce']);assert.ok(x.us.discard.some(r=>r.uid==='rainbow'));});
 test(side+' Magma Pool transfers a Fire-providing Special Energy without attaching from hand',()=>{const x=scene(side,'neo3-33');const old=x.us.active;old.specialEnergy=[ref('base5-80','rainbow'),ref('base1-96','dce')];assert.ok(fx.switchPokemon(x.us,0,x.s));assert.equal(x.us.active.uid,side+'b');assert.deepEqual(x.us.active.specialEnergy.map(r=>r.uid),['rainbow']);assert.deepEqual(old.specialEnergy.map(r=>r.uid),['dce']);});
}
