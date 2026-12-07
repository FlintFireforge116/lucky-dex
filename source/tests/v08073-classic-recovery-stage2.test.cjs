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







const ids=['base5-16','base5-72','base5-39','base5-40','base5-47','base5-75','base5-76','base5-77'];
for(const id of ids)test(id+' is battle enabled and maps to owned print',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])if(a.effect)assert.deepEqual(fx.validateEffect(a.effect),[]);assert.equal(data.projectOwnedCards([{id,setId:'library:RO',number:c.number,quantity:1,source:'tcg'}])[0]?.gameplayId,id);});
for(const side of ['player','opponent']){
 for(const id of ['base5-16','base5-72'])test(side+' '+id+' chooses opposing Trainer, not Pokémon',()=>{const {s,us,them}=scene(side,'base1-2');them.hand=[ref('base1-1','p'),ref('base1-91','t1'),ref('base1-93','t2')];us.hand=[ref(id,'trainer')];act(s,side,a=>a.type==='trainer'&&a.cardId===id);assert.equal(s.choiceSide,side);assert.ok(!core.legalActions(s,side).some(x=>x.choiceHandIndex===0));finish(s,c=>c.find(x=>x.choiceHandIndex===2));assert.deepEqual(them.hand.map(r=>r.uid),['p','t1']);assert.ok(them.deck.some(r=>r.uid==='t2'));});
 test(side+' Matter Exchange discards selected card and draws once',()=>{const {s,us}=scene(side,'base5-39');us.hand=[ref('base1-1','keep'),ref('base1-2','cost')];act(s,side,a=>a.type==='ability');finish(s,c=>c.find(x=>x.choiceHandIndex===1));assert.ok(us.discard.some(r=>r.uid==='cost'));assert.equal(us.hand.length,2);assert.ok(us.hand.some(r=>r.uid==='keep'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'));});
 test(side+' Drag Off must switch before damaging and requires Bench',()=>{const {s,us,them}=scene(side,'base5-40');us.active.energy={Fighting:3};them.active=slot('me1-100','old');them.bench=[slot('me1-100','new',0)];const before=them.active,target=them.bench[0];attack(s,side,0);assert.equal(them.active.uid,target.uid);assert.equal(target.damage,20);assert.equal(before.damage,0);const t=scene(side,'base5-40');t.us.active.energy={Fighting:3};t.them.bench=[];assert.ok(!core.legalActions(t.s,side).some(a=>a.type==='attack'&&a.attackIndex===0));});
 test(side+' Rapid Evolution chooses exact named evolution and preserves damage and Energy',()=>{const {s,us}=scene(side,'base5-47');us.active.energy={Water:3};us.active.damage=10;us.deck=[ref('base1-6','gyarados'),ref('base5-3','wrong'),...us.deck];attack(s,side,1,c=>c.find(x=>x.choiceCardId==='base1-6'));assert.equal(us.active.cardId,'base1-6');assert.equal(us.active.damage,10);assert.equal(us.active.energy.Water,3);assert.deepEqual(us.active.stack,['base5-47','base1-6']);});
 test(side+' Digger alternates until first tails',()=>{for(const seed of [1,8192,12345,98]){const {s,us,them}=scene(side,'base1-2');s.rngState=seed;play(s,side,us,'base5-75');const flips=s.log.filter(e=>e.type==='coin'&&e.reason==='Digger');assert.ok(flips.length);assert.equal(flips.at(-1).heads,false);assert.ok(flips.slice(0,-1).every(e=>e.heads));for(let i=0;i<flips.length;i++)assert.equal(flips[i].side,i%2?(side==='player'?'opponent':'player'):side);assert.equal(us.active.damage+them.active.damage,10);assert.equal(s.sides[flips.at(-1).side].active.damage,10);}});
 test(side+' Imposter Oak pays selected discard then opponent redraws four',()=>{const {s,us,them}=scene(side,'base1-2');us.hand=[ref('base5-76','trainer'),ref('base1-1','cost')];them.hand=[ref('base1-2','old')];act(s,side,a=>a.type==='trainer'&&a.cardId==='base5-76');finish(s);assert.ok(us.discard.some(r=>r.uid==='cost'));assert.equal(them.hand.length,4);const t=scene(side,'base1-2');t.us.hand=[ref('base5-76','trainer')];assert.ok(!core.legalActions(t.s,side).some(a=>a.type==='trainer'&&a.cardId==='base5-76'));});
 test(side+' Nightly Garbage Run recovers chosen Pokemon and ledger Basic Energy, not Special Energy',()=>{const {s,us}=scene(side,'base1-2');us.discard=[ref('base1-1','recover'),ref('base5-17','rainbow')];us.energyDiscard={Water:1};us.energySupply=['Water'];play(s,side,us,'base5-77');assert.ok(us.deck.some(r=>r.uid==='recover'));assert.ok(us.discard.some(r=>r.uid==='rainbow'));assert.equal(us.energyDiscard.Water,0);assert.equal(us.energySupply.length,1);});
}
