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
test('Best of Game: nine unique prints, original five reprint effects match',()=>{const all=data.CARDS.filter(c=>c.setId==='bp');assert.equal(all.length,9);assert.equal(new Set(all.map(c=>c.id)).size,9);assert.ok([1,2,3,4,5,7,8,9].every(n=>data.cardById('bp-'+n).battleEnabled));for(const [n,id] of [[1,'base1-20'],[2,'base1-7'],[3,'neo1-96'],[8,'gym2-14'],[9,'gym1-11']]){const c=data.cardById('bp-'+n),old=data.cardById(id);assert.equal(c.name,old.name);assert.deepEqual(JSON.parse(JSON.stringify((c.attacks||[]).map(a=>[a.cost,a.damage,a.effect?.type==='noop'?null:a.effect]))),JSON.parse(JSON.stringify((old.attacks||[]).map(a=>[a.cost,a.damage,a.effect]))));assert.deepEqual(c.effect,old.effect);}});
test('Best of Game ownership aliases resolve same print',()=>{assert.deepEqual(data.projectOwnedCards([{id:'library:bp-002',count:2},{setId:'bog',number:'2/9',count:1}]).map(x=>[x.gameplayId,x.quantity]),[['bp-2',3]]);});
for(const side of ['player','opponent']){
 test(side+' Electabuzz Thunderpunch branches',()=>{for(const result of [true,false]){const {s,us,them}=scene(side,'bp-1');us.active.energy={Lightning:1,Water:1};flip(s,us,result);attack(s,side,1);assert.equal(them.active.damage,result?40:30);assert.equal(us.active.damage,result?0:10);}});
 test(side+' Hitmonchan Special Punch',()=>{const {s,us,them}=scene(side,'bp-2');us.active.energy={Fighting:2,Water:1};attack(s,side,1);assert.equal(them.active.damage,40);});
 test(side+' Professor Elm draws seven and locks Trainers',()=>{const {s,us}=scene(side,'bp-1');us.hand=[ref('bp-3','elm'),ref('sv1-188','item')];act(s,side,a=>a.type==='trainer'&&a.cardId==='bp-3'||a.type==='playTrainer'&&(a.cardId==='bp-3'||a.uid==='elm'||a.handUid==='elm'));finish(s);assert.equal(us.hand.length,7);assert.equal(us.neoTrainerLockTurn,8);});
 test(side+' Scizor Focus boosts next-turn Agility only',()=>{const {s,us,them}=scene(side,'bp-4');us.active.energy={Metal:1,Water:2};attack(s,side,0);assert.ok(us.active.nextAttackBonuses.some(b=>b.attackName==='Agility'&&b.turn===10&&b.amount===20));s.activeSide=side;s.turnNumber=10;s.phase='battle';us.turnCount++;flip(s,us,true);attack(s,side,1);assert.equal(them.active.damage,40);assert.ok(us.active.attackGuard);});
 test(side+' Sneasel Entrap prevents retreat',()=>{const {s,us,them}=scene(side,'bp-5');us.active.energy={Darkness:1};attack(s,side,0);assert.ok(them.active.locks.some(l=>l.action==='retreat'&&l.expiresTurn===9));});
 test(side+' Sneasel Continuous Scratch flips four coins',()=>{const {s,us,them}=scene(side,'bp-5');us.active.energy={Water:2};attack(s,side,1);const log=s.log.findLast(x=>x.type==='coin'&&x.results?.length===4);assert.ok(log);assert.equal(them.active.damage,10*log.results.filter(Boolean).length);});
 test(side+' Dark Venusaur Horrid Pollen covers all three outcomes',()=>{const seen=new Set();for(let i=0;i<16&&seen.size<3;i++){const {s,us,them}=scene(side,'bp-7');s.rngState=(i+1)*987654321>>>0;us.active.energy={Grass:3};attack(s,side,0);const results=s.log.filter(x=>x.type==='coin').flatMap(x=>x.results||[]).slice(0,2);assert.equal(results.length,2);const status=['paralysis','sleep','confusion'][results.filter(Boolean).length];seen.add(status);assert.ok(them.active.conditions.poison);assert.ok(them.active.conditions[status]||s.log.some(x=>x.type==='status'&&x.status===status),JSON.stringify(s.log));assert.ok(['paralysis','sleep','confusion'].filter(x=>them.active.conditions[x]).length<=1);}assert.equal(seen.size,3);});
 test(side+' Rocket Mewtwo Juxtapose heads swaps damage',()=>{const {s,us,them}=scene(side,'bp-8');us.active.energy={Psychic:1};us.active.damage=20;them.active.damage=30;flip(s,us,true);attack(s,side,0);assert.equal(us.active.damage,30);assert.equal(them.active.damage,20);});
 test(side+' Rocket Hitmonchan Crosscounter registers defense',()=>{const {s,us}=scene(side,'bp-9');us.active.energy={Fighting:1};attack(s,side,0);assert.equal(us.active.gymCounterGuard.expiresTurn,9);});
}
