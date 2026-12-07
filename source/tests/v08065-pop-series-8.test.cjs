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




const cards=data.CARDS.filter(c=>c.setId==='pop8');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop8-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop8',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop8').mixedOnly);assert.ok(B.SET_IDS.includes('pop8'));assert.equal(O.generate({sets:['pop8'],type:'Water',seed:42}).ok,false);});






for(const side of ['player','opponent']){
 test(side+' Heatran pays two basic energy',()=>{const {s,us,them}=scene(side,'pop8-1');us.active.energy={Fire:3,Water:1};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,90);assert.equal(Object.values(us.active.energy).reduce((a,b)=>a+b,0),2);});
 test(side+' Lucario Blocking Punch grants damage reduction',()=>{const {s,us}=scene(side,'pop8-2');us.active.energy={Metal:1,Fire:1};attack(s,side,0);assert.equal(fx.modifierAmount(s,side,us.active,'damageReduction',data.cardById),20);});
 test(side+' Luxray reduces opposing attack damage before matchup',()=>{const {s,us,them}=scene(side,'pop8-3');const foe=side==='player'?'opponent':'player';assert.equal(fx.modifierAmount(s,foe,them.active,'attackDamage',data.cardById),-10);});
 test(side+' Probopass Rock Slide hits two bench targets',()=>{const {s,us,them}=scene(side,'pop8-4');us.active.energy={Fighting:1,Metal:1};attack(s,side,0);assert.deepEqual(them.bench.map(p=>p.damage),[10,10]);});
 test(side+' Cherrim Magical Leaf heals and adds damage',()=>{const {s,us,them}=scene(side,'pop8-6');us.active.energy={Grass:2};us.active.damage=40;us.forceFirstCoinHeadTurn=s.turnNumber;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(us.active.damage,10);assert.equal(t.damage,40);});
 test(side+' Riolu resists paralysis',()=>{const {s,us,them}=scene(side,'pop8-8');us.active.energy={Lightning:2};them.active=slot('pop8-16','riolu');us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,1);assert.ok(!them.active.conditions?.paralysis);});
 test(side+' Croagunk locks opposing Supporters',()=>{const {s,us,them}=scene(side,'pop8-13');us.active.energy={Psychic:1};us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,0);them.hand=[ref('dp3-125','trainer')];const foe=side==='player'?'opponent':'player';assert.ok(!core.legalActions(s,foe).some(a=>a.type==='trainer'&&a.cardId==='dp3-125'));});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop8');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent']){
 test(side+' historical Rare Candy allows Stage 1 evolution',()=>{const {s,us}=scene(side,'pop8-12');us.hand=[ref('pop8-10','candy'),ref('dp1-56','monferno')];act(s,side,a=>a.type==='trainer'&&a.cardId==='pop8-10'&&a.evolutionCardId==='dp1-56');finish(s);assert.equal(us.active.cardId,'dp1-56');});
 test(side+' Happiny Baby Evolution heals and evolves',()=>{const {s,us}=scene(side,'pop8-14');us.active.damage=30;us.hand=[ref('base1-3','chansey')];act(s,side,a=>a.type==='ability'&&a.cardId==='pop8-14');finish(s);assert.equal(us.active.cardId,'base1-3');assert.equal(us.active.damage,0);});
 test(side+' Striking Kick ignores resistance and defender reduction',()=>{const {s,us,them}=scene(side,'pop8-2');us.active.energy={Fighting:3};them.active=slot('pop8-5','yanmega');const target=them.active;attack(s,side,1);assert.equal(target.damage,60);});
 test(side+' Carnivine doubles damage against lower remaining HP',()=>{const {s,us,them}=scene(side,'pop8-7');us.active.energy={Grass:2};them.active=slot('me1-100','neutral');them.active.damage=data.cardById('me1-100').hp-50;const target=them.active,before=target.damage;attack(s,side,0);assert.equal(target.damage-before,60);});
 test(side+' Yanmega Supersonic confuses on heads',()=>{const {s,us,them}=scene(side,'pop8-5');us.active.energy={Grass:1};us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,0);assert.ok(them.active.conditions.confusion);});
}
