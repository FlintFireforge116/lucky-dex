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
test('Double Crisis stage 1 registers the original stage-one prints, maps ownership and preserves faction evolution names',()=>{const all=data.CARDS.filter(c=>c.setId==='dc1');assert.deepEqual(all.filter(c=>[1,3,4,7,9,10,12,13,16,17,19,20,21].includes(Number(c.number))).map(c=>c.id),[1,3,4,7,9,10,12,13,16,17,19,20,21].map(n=>'dc1-'+n));assert.ok(all.every(c=>c.battleEnabled&&c.deckEligible));assert.equal(data.SETS.find(s=>s.id==='dc1').complete,all.length===34&&all.every(c=>c.battleEnabled));assert.equal(data.cardById('dc1-19').evolvesFrom,"Team Magma's Poochyena");assert.equal(data.cardById('dc1-4').evolvesFrom,"Team Aqua's Spheal");assert.deepEqual(data.projectOwnedCards([{id:'library:dc1-003',count:2},{setId:'dc1',number:'3/34',count:1}]).map(x=>[x.gameplayId,x.quantity]),[['dc1-3',3]]);});
for(const side of ['player','opponent']){
 test(side+' Hail Storm recognises historical Team Magma but not Aqua or ordinary Pokémon',()=>{for(const [id,expected] of [['ex4-7',240],['dc1-7',60],['sv10-104',60]]){const {s,us,them}=scene(side,'dc1-4');us.active.energy={Water:1,Fire:2};them.active=slot(id,'foe');const target=them.active;attack(s,side,1);assert.equal(target.damage,expected);}});
 test(side+' Hostile Fang recognises historical Team Aqua only',()=>{for(const [id,expected] of [['ex4-6',120],['dc1-13',80],['sv10-104',80]]){const {s,us,them}=scene(side,'dc1-19');us.active.energy={Fighting:2,Fire:1};them.active=slot(id,'foe');const target=them.active;attack(s,side,1);assert.equal(target.damage,expected);}});
 test(side+' Venom Tail discards one Energy only for a real Special Condition',()=>{for(const status of [null,'poison','sleep','burn','paralysis','confusion']){const {s,us,them}=scene(side,'dc1-9');us.active.energy={Fire:2};them.active.energy={Water:2};if(status)them.active.conditions[status]=true;attack(s,side,1);assert.equal(them.active.energy.Water,status?1:2);}});
 test(side+' Baltoy ignores Weakness on chosen opposing Active and can target Bench',()=>{for(const bench of [false,true]){const {s,us,them}=scene(side,'dc1-10');us.active.energy={Psychic:1,Fire:1};them.active=slot('dc1-7','weak');them.bench[0]=slot('dc1-7','weakbench',0);const target=bench?them.bench[0]:them.active;act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&(bench?a.target==='opponentBench'&&a.benchIndex===0:a.target==='opponentActive'));finish(s);assert.equal(target.damage,20);}});
 test(side+' Aqua Search filters by faction and works from Bench',()=>{const {s,us}=scene(side,'dc1-20');us.bench[0]=slot('dc1-21','sharpedo',0);us.deck=[ref('dc1-7','aqua'),ref('ex4-6','old-aqua'),ref('dc1-13','magma'),ref('sv1-30','ordinary')];act(s,side,a=>a.type==='ability');finish(s);assert.ok(us.hand.some(r=>['aqua','old-aqua'].includes(r.uid)));assert.ok(us.deck.some(r=>r.uid==='magma'));assert.ok(us.deck.some(r=>r.uid==='ordinary'));});
 test(side+' Lairon Take Down deals recoil',()=>{const {s,us,them}=scene(side,'dc1-13');us.active.energy={Fighting:1,Fire:2};attack(s,side,1);assert.equal(us.active.damage,10);assert.equal(them.active.damage,60);});
 test(side+' Numel Ember discards one Energy',()=>{const {s,us,them}=scene(side,'dc1-1');us.active.energy={Fire:1,Water:1};attack(s,side,0);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),1);assert.equal(them.active.damage,30);});
}
