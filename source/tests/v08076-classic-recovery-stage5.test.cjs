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










const ids=['base5-35','base5-44','base5-49','base5-50','base5-60','base5-67'];
for(const id of ids)test(id+' enabled',()=>{const c=data.cardById(id);assert.ok(data.isBattleEnabled(c));assert.equal(c.support.status,'FULL');for(const a of c.attacks)assert.deepEqual(fx.validateEffect(a.effect),[]);for(const a of c.abilities||[])assert.deepEqual(fx.validateEffect(a.effect),[]);});
for(const side of ['player','opponent']){
 test(side+' Magnetism counts only three exact names on own bench',()=>{const {s,us,them}=scene(side,'base5-60');us.active.energy={Lightning:2};us.bench=[slot('base5-60','mag',0),slot('base5-11','darkmag',1),slot('sv1-30','wrong',2)];them.bench=[slot('base5-60','foemag',0)];attack(s,side,1);assert.equal(them.active.damage,30);});
 test(side+' Vanish returns Abra and discards Energy without Prize',()=>{const {s,us,them}=scene(side,'base5-49');us.active.energy={Psychic:1};us.active.specialEnergy=[ref('base5-80','rainbow')];const prizes=them.prizes.length;attack(s,side,0);assert.ok(us.deck.some(x=>x.cardId==='base5-49'));assert.ok(us.discard.some(x=>x.uid==='rainbow'));assert.equal(us.energyDiscard.Psychic,1);assert.equal(them.prizes.length,prizes);});
 test(side+' Gather Fire moves from other Pokemon to Charmander',()=>{const {s,us}=scene(side,'base5-50');us.bench[0].energy={Fire:1};us.bench[1].energy={Water:1};act(s,side,x=>x.type==='ability');finish(s);assert.equal(us.active.energy.Fire,1);assert.equal(us.bench[0].energy.Fire,0);assert.equal(us.bench[1].energy.Water,1);assert.ok(!core.legalActions(s,side).some(x=>x.type==='ability'));});
 test(side+' Flame Pillar optional payment and selected bench damage',()=>{const {s,us,them}=scene(side,'base5-44');us.active.energy={Fire:2};attack(s,side,1,cs=>cs.find(x=>x.choiceBenchIndex===1)||cs.find(x=>x.choiceOption===0));assert.equal(them.active.damage,30);assert.deepEqual(them.bench.map(x=>x.damage),[0,10]);assert.equal(us.active.energy.Fire,1);});
 test(side+' Flame Pillar can decline payment',()=>{const {s,us,them}=scene(side,'base5-44');us.active.energy={Fire:2};attack(s,side,1,cs=>cs.find(x=>x.choiceSkip));assert.equal(us.active.energy.Fire,2);assert.deepEqual(them.bench.map(x=>x.damage),[0,0]);});
 test(side+' Afternoon Nap searches a physical Psychic Energy',()=>{const {s,us}=scene(side,'base5-67');us.active.energy={Colorless:1};const id=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Psychic').id;us.deck.unshift(ref(id,'psychic'));attack(s,side,0);assert.equal(us.active.energy.Psychic,1);assert.ok(!us.deck.some(x=>x.uid==='psychic'));});
 test(side+' Playing with Fire heads and tails damage and payment',()=>{const seen=new Set();for(let seed=1;seed<=30&&seen.size<2;seed++){const {s,us,them}=scene(side,'base5-35');s.rngState=seed*1234567;us.active.energy={Fire:2};attack(s,side,1);const damage=them.active.damage;assert.ok([30,50].includes(damage),String(damage));assert.equal(us.active.energy.Fire,damage===50?1:2);seen.add(damage);}assert.equal(seen.size,2);});
 test(side+' Afternoon Nap Zone heads and tails',()=>{const seen=new Set();for(let seed=1;seed<=30&&seen.size<2;seed++){const {s,us}=scene(side,'base5-67');s.rngState=seed*1234567;us.active.energy={Colorless:1};us.energySupply=['Psychic'];attack(s,side,0);const n=us.active.energy.Psychic||0;assert.equal(us.energySupply.length,1-n);seen.add(n);}assert.equal(seen.size,2);});
}

test('recovered prints stay available in narrow Expert and player pools; broad automatic pool is temporarily pinned',()=>{const rows=ids.map(gameplayId=>({gameplayId,quantity:4}));assert.deepEqual(O.expertPoolRows(rows,true),[]);assert.equal(O.expertPoolRows(rows,false),rows);assert.ok(!O.useStableExpertPool({sets:['base5']},O.deckPolicy('Expert')));for(const id of ids)assert.ok(B.allowedInSetPool(data.cardById(id),['base5']));});
