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
const maps=require('../data/classic/ex-trainer-kit-reprint-map.json'),builder=require('../app/src/main/assets/tcg-classic-deck-builder');
for(const [id,rows] of Object.entries(maps))test(id+' numbered reprints, eligibility, energy and ownership',()=>{const set=data.SETS.find(s=>s.id===id);assert.ok(set?.complete&&set.mixedOnly);assert.ok(builder.SET_IDS.includes(id));assert.equal(data.CARDS.filter(c=>c.setId===id).length,rows.length);for(const [i,source] of rows.entries()){const c=data.cardById(id+'-'+(i+1));assert.ok(c.battleEnabled);assert.equal(c.deckEligible,!c.basicEnergy);if(!/^[A-Z]+$/.test(source)){const orig=data.cardById(source);assert.equal(c.reprintOf,source);assert.equal(c.name,orig.name);assert.deepEqual(c.attacks,orig.attacks);assert.deepEqual(c.abilities,orig.abilities);assert.deepEqual(c.effect,orig.effect);}else assert.equal(c.name.toUpperCase(),source);}assert.deepEqual(data.projectOwnedCards([{id:'library:'+id+':01',quantity:2},{setId:id,number:'1/'+rows.length,quantity:1}]).map(x=>[x.gameplayId,x.quantity]),[[id+'-1',3]]);assert.equal(data.cardById(id+'-99'),null);});
for(const side of ['player','opponent']){
 test(side+' Latias heals chosen friendly Pokemon and does damage',()=>{const {s,us,them}=scene(side,'tk1a-4');us.active.energy={Fire:1};us.active.damage=20;us.bench[1].damage=30;act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(us.bench[1].damage,20);assert.equal(us.active.damage,20);assert.equal(them.active.damage,10);});
 test(side+' Latios Gather Energy only on heads and targets friendly Pokemon',()=>{for(const heads of [true,false]){const {s,us,them}=scene(side,'tk1b-2');us.active.energy={Lightning:1,Fire:1};us.energySupply=['Fire'];flip(s,us,heads);attack(s,side,0,cs=>cs.find(a=>a.choiceBenchIndex===1)||cs.find(a=>!a.choiceSkip));assert.equal(them.active.damage,20);assert.equal(us.bench[1].energy.Fire||0,heads?1:0);}});
 for(const [id,active,bench] of [['tk2a-6',10,20],['tk2b-6',20,10]])test(side+' '+id+' targets one opposing Bench and damages Active',()=>{const {s,us,them}=scene(side,id);us.active.energy={Lightning:1,Fire:1};act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&Number(a.choiceBenchIndex??a.effectBenchIndex??a.benchIndex)===1);finish(s,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(them.active.damage,active);assert.equal(them.bench[0].damage,0);assert.equal(them.bench[1].damage,bench);});
 test(side+' Plusle retrieves Special Energy from discard',()=>{const {s,us}=scene(side,'tk2a-6');us.active.energy={Lightning:1};us.discard=[ref('ex9-87','special')];attack(s,side,0);assert.ok(us.hand.some(x=>x.uid==='special'));assert.equal(us.discard.length,0);});
 test(side+' Minun searches Special Energy from deck',()=>{const {s,us}=scene(side,'tk2b-6');us.active.energy={Lightning:1};us.deck.push(ref('ex9-87','special'));attack(s,side,0);assert.ok(us.hand.some(x=>x.uid==='special'));assert.ok(!us.deck.some(x=>x.uid==='special'));});
}
