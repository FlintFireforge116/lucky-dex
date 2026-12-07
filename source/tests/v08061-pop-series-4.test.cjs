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




const cards=data.CARDS.filter(c=>c.setId==='pop4');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop4-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop4',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop4').mixedOnly);assert.ok(B.SET_IDS.includes('pop4'));assert.equal(O.generate({sets:['pop4'],type:'Water',seed:42}).ok,false);});


for(const side of ['player','opponent']){
 test(side+' Flygon Levitate needs Energy',()=>{const {s,us}=scene(side,'pop4-3');assert.equal(core.retreatCost(s,side),2);us.active.energy={Fighting:1};assert.equal(core.retreatCost(s,side),0);});
 test(side+' Flygon Sand Pit prevents retreat',()=>{const {s,us,them}=scene(side,'pop4-3');us.active.energy={Fighting:4};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,70);assert.ok(target.locks.some(x=>x.action==='retreat'));});
 test(side+' Grovyle heals 20 with Blot',()=>{const {s,us,them}=scene(side,'pop4-7');us.active.energy={Grass:2};us.active.damage=30;them.active=slot('me1-100','neutral');attack(s,side,1);assert.equal(us.active.damage,10);assert.equal(them.active.damage,20);});
 test(side+' Squirtle Shell Retreat reduces damage only with Energy',()=>{for(const energy of [{},{Water:1}]){const {s,us,them}=scene(side,'pop4-14');us.active.energy=energy;them.active=slot('pop4-7','grove');const foe=side==='player'?'opponent':'player';them.active.energy={Grass:2};const target=us.active;s.activeSide=foe;attack(s,foe,1);assert.equal(target.damage,energy.Water?10:20);}});
 test(side+' Mew Reactive Barrier prevents effects but not damage',()=>{for(const react of [true,false]){const {s,us,them}=scene(side,'pop4-4');us.active.specialEnergy=react?[ref('ex12-82','react')]:[];them.active=slot('pop4-1','chime');them.active.energy={Metal:2};const foe=side==='player'?'opponent':'player';s.activeSide=foe;them.forceFirstCoinHeadTurn=s.turnNumber;const target=us.active;attack(s,foe,0);assert.equal(!!target.conditions.paralysis,!react);assert.equal(target.damage,0);}});
 test(side+' Heal Energy heals and clears conditions',()=>{const {s,us}=scene(side,'pop4-14');us.active.damage=20;us.active.conditions={poison:true};us.hand=[ref('pop4-8','energy')];act(s,side,a=>a.cardId==='pop4-8'&&a.type==='attachSpecial'&&a.target==='active');assert.equal(us.active.damage,10);assert.deepEqual(us.active.conditions,{});});
 test(side+' Deoxys delta transforms into ordinary Deoxys, not ex',()=>{const {s,us}=scene(side,'pop4-2');us.active.damage=10;us.active.energy={Psychic:2};us.deck[0]=ref('ex8-16','normal');us.deck[1]=ref('pop4-17','ex');act(s,side,a=>a.type==='ability'&&a.cardId==='pop4-2');finish(s);assert.equal(us.active.cardId,'ex8-16');assert.equal(us.active.damage,10);assert.equal(us.active.energy.Psychic,2);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId==='ex8-16'));});
 test(side+' Pikachu Spark damages one bench and active',()=>{const {s,us,them}=scene(side,'pop4-13');us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0,choices=>choices.find(a=>a.choiceBenchIndex===1));assert.equal(target.damage,20);assert.equal(them.bench.reduce((n,p)=>n+p.damage,0),10);});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop4');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent']){
 test(side+' Scramble is flexible triple only when behind and evolved',()=>{const {s,us,them}=scene(side,'pop4-7');us.prizes=[1,2,3];them.prizes=[1];us.active.specialEnergy=[ref('pop4-10','sc')];assert.equal(core.effectiveEnergy(s,side,us.active).Miracle,3);us.prizes=[1];assert.equal(core.effectiveEnergy(s,side,us.active).Colorless,1);us.active.cardId='pop4-15';us.prizes=[1,2,3];assert.equal(core.effectiveEnergy(s,side,us.active).Miracle||0,0);});
 test(side+' Scramble cannot attach to a Basic or historical ex',()=>{for(const id of ['pop4-15','pop4-17','ex10-104']){const {s,us}=scene(side,id);us.hand=[ref('pop4-10','sc')];assert.ok(!core.legalActions(s,side).some(a=>a.type==='attachSpecial'&&a.cardId==='pop4-10'&&a.target==='active'));}});
 test(side+' Heal Energy does not heal historical ex',()=>{const {s,us}=scene(side,'pop4-17');us.active.damage=20;us.active.conditions={poison:true};us.hand=[ref('pop4-8','energy')];act(s,side,a=>a.cardId==='pop4-8'&&a.type==='attachSpecial'&&a.target==='active');assert.equal(us.active.damage,20);assert.ok(us.active.conditions.poison);});
 test(side+' Deoxys ex transforms only into historical ex',()=>{const {s,us}=scene(side,'pop4-17');us.active.damage=10;us.deck[0]=ref('pop4-2','normal');us.deck[1]=ref('ex8-97','ex');act(s,side,a=>a.type==='ability'&&a.cardId==='pop4-17');finish(s);assert.equal(us.active.cardId,'ex8-97');assert.equal(us.active.damage,10);assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId==='ex8-97'));});
 test(side+' Pokémon Fan Club places Basic directly on bench',()=>{const {s,us}=scene(side,'pop4-11');us.bench=[];us.deck=[ref('pop4-7','evolved'),ref('pop4-15','first'),ref('pop4-13','second')];play(s,side,us,'pop4-9');assert.equal(us.bench.length,2);assert.ok(us.bench.some(p=>p.cardId==='pop4-15'));assert.ok(us.bench.some(p=>p.cardId==='pop4-13'));});
 test(side+' Chimecho Sonicboom bypasses weakness and resistance',()=>{const {s,us,them}=scene(side,'pop4-1');us.active.energy={Metal:2};them.active=slot('pop3-3','resist');const target=them.active;attack(s,side,1);assert.equal(target.damage,30);});
 test(side+' Mew barrier does not reduce direct damage',()=>{const {s,us,them}=scene(side,'pop4-4');us.active.specialEnergy=[ref('ex12-82','react')];them.active=slot('pop4-7','grove');them.active.energy={Grass:2};const target=us.active;const foe=side==='player'?'opponent':'player';s.activeSide=foe;attack(s,foe,1);assert.equal(target.damage,20);});
}
