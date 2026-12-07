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




const cards=data.CARDS.filter(c=>c.setId==='pop5');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop5-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop5',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop5').mixedOnly);assert.ok(B.SET_IDS.includes('pop5'));assert.equal(O.generate({sets:['pop5'],type:'Water',seed:42}).ok,false);});



for(const side of ['player','opponent']){
 test(side+' Aerowing guaranteed damage',()=>{const {s,us,them}=scene(side,'pop5-2');us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const target=them.active;act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.effectSelection==='keep');finish(s);assert.equal(target.damage,30);});
 test(side+' Aerowing optional coin',()=>{const {s,us,them}=scene(side,'pop5-2');us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const target=them.active;us.forceFirstCoinHeadTurn=s.turnNumber;act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.effectSelection==='flip');finish(s);assert.equal(target.damage,60);});
 test(side+' Pikachu Thunderbolt discards all Energy',()=>{const {s,us,them}=scene(side,'pop5-12');us.active.energy={Lightning:3};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,50);assert.equal(fx.totalEnergy(us.active.energy),0);});
 test(side+' Double Rainbow supplies flexible pair',()=>{const {s,us}=scene(side,'pop5-5');us.active.specialEnergy=[ref('pop5-4','double')];assert.equal(core.effectiveEnergy(s,side,us.active).Miracle,2);});
 test(side+' Delta Rainbow flexible only for Delta',()=>{const {s,us}=scene(side,'pop5-10');us.active.specialEnergy=[ref('pop5-9','delta')];assert.equal(core.effectiveEnergy(s,side,us.active).Miracle,1);us.active.cardId='pop5-12';assert.equal(core.effectiveEnergy(s,side,us.active).Colorless,1);});
 test(side+' Boost Energy prevents retreat and expires',()=>{const {s,us}=scene(side,'pop5-5');us.active.specialEnergy=[ref('pop5-8','boost')];assert.equal(core.effectiveEnergy(s,side,us.active).Colorless,3);assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));act(s,side,a=>a.type==='endTurn');assert.equal(us.active.specialEnergy.length,0);});
 test(side+' Espeon Psychic Boom scales with opponent Energy',()=>{const {s,us,them}=scene(side,'pop5-16');us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');them.active.energy={Water:2};const target=them.active;attack(s,side,0);assert.equal(target.damage,50);});
 test(side+' Umbreon Feint Attack can target Bench',()=>{const {s,us,them}=scene(side,'pop5-17');us.active.energy={Darkness:2};act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.target==='opponentBench'&&a.benchIndex===1);finish(s);assert.equal(them.bench.reduce((n,p)=>n+p.damage,0),30);});
}
test('Gold Stars are one-per-deck cards',()=>{for(const id of ['pop5-16','pop5-17']){const c=data.cardById(id);assert.equal(c.pokemonStar,true);assert.equal(c.maxDeckCopies,1);}});
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop5');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent']){
 test(side+' Purple Ray optional and affects both Actives only',()=>{for(const decline of [true,false]){const {s,us,them}=scene(side,'pop5-12');us.hand=[ref('pop5-16','espeon')];act(s,side,a=>a.type==='bench'&&a.cardId==='pop5-16');assert.equal(s.phase,'effectChoice');finish(s,choices=>choices.find(a=>decline?a.choiceSkip:a.choiceOption===0));assert.equal(!!us.active.conditions.confusion,!decline);assert.equal(!!them.active.conditions.confusion,!decline);assert.ok(!us.bench.find(x=>x.cardId==='pop5-16').conditions.confusion);}});
 test(side+' Dark Ray blind discard and optional skip',()=>{for(const decline of [true,false]){const {s,us,them}=scene(side,'pop5-12');us.hand=[ref('pop5-17','umbreon')];them.hand=[ref('pop5-1','secret1'),ref('pop5-2','secret2')];act(s,side,a=>a.type==='bench'&&a.cardId==='pop5-17');assert.equal(s.phase,'effectChoice');assert.ok(!core.legalActions(s,side).some(a=>JSON.stringify(a).includes('pop5-2')));finish(s,choices=>choices.find(a=>decline?a.choiceSkip:a.choiceOption===1));assert.equal(them.hand.length,decline?2:1);if(!decline)assert.equal(them.discard[0].uid,'secret2');}});
 test(side+' Heavy Metal flips once per Metal Energy, not other types',()=>{const {s,us,them}=scene(side,'pop5-13');us.active.energy={Metal:1,Water:2};us.forceFirstCoinHeadTurn=s.turnNumber;them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,30);assert.equal(s.log.filter(x=>x.type==='coin').at(-1).results.length,1);});
 test(side+' Extra Draw requires historical ex, searches finite zone with at most two attempts',()=>{for(const id of ['pop4-17','sv10-104','sv1-30']){const {s,us,them}=scene(side,'pop5-3');us.active.energy={Fire:1};us.energySupply=['Water','Lightning','Grass'];them.active=slot(id,'foe');them.bench=[slot('pop5-12','normal',0)];us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,1);const logs=s.log.filter(x=>x.reason==='Hybrid Basic Energy deck search');assert.equal(logs.length,id==='pop4-17'?2:0);assert.equal(us.energySupply.length,3-logs.filter(x=>x.heads).length);}});
 test(side+' Double Rainbow damage penalty and no Basic attachment',()=>{const {s,us,them}=scene(side,'pop5-5');us.active.specialEnergy=[ref('pop5-4','double')];them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,10);const h=scene(side,'pop5-12');h.us.hand=[ref('pop5-4','double')];assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='attachSpecial'&&a.target==='active'));});
 test(side+' Pelipper Mist reduces Stage 2 damage',()=>{const {s,us,them}=scene(side,'pop5-14');them.active=slot('pop4-3','flygon');them.active.energy={Fighting:4};const target=us.active,foe=side==='player'?'opponent':'player';s.activeSide=foe;attack(s,foe,0);assert.equal(target.damage,0);});
 test(side+' Star deck cap applies across original and reprint',()=>{const d=['pop5-16','cel25c-17_A',...Array(28).fill('pop5-1')];assert.ok(data.validateDeck(d).errors.some(e=>e.includes('Only one Pokémon ★')));});
}
for(const side of ['player','opponent']){
 test(side+' Rare Candy evolves Delta Charmander into Stage 1',()=>{const {s,us}=scene(side,'pop5-10');us.hand=[ref('pop5-7','candy'),ref('pop5-5','charmeleon')];act(s,side,a=>a.type==='trainer'&&a.cardId==='pop5-7');finish(s,choices=>choices.find(a=>a.choiceTarget==='active')||choices.find(a=>a.choiceOption===0));assert.equal(us.active.cardId,'pop5-5');});
 test(side+' Bill Maintenance shuffles a hand card and draws 3',()=>{const {s,us}=scene(side,'pop5-12');us.hand=[ref('pop5-6','bill'),ref('pop5-1','return')];act(s,side,a=>a.type==='trainer'&&a.cardId==='pop5-6');finish(s);assert.equal(us.hand.length,3);});
 test(side+' Ho-Oh Fire Blast discards one Fire',()=>{const {s,us,them}=scene(side,'pop5-1');us.active.energy={Fire:3,Water:1};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,60);assert.equal(us.active.energy.Fire,2);assert.equal(us.active.energy.Water,1);});
 test(side+' Charmeleon Slash uses its printed 20 damage',()=>{for(const id of ['pop5-5','ex14-30']){const {s,us,them}=scene(side,id);us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,20);}});
}
for(const side of ['player','opponent']){
 test(side+' Aerowing tails does zero damage',()=>{const {s,us,them}=scene(side,'pop5-2');us.active.energy={Psychic:3};them.active=slot('me1-100','neutral');const target=them.active;for(let seed=1;seed<100000;seed+=101){if(core.random({rngState:seed})>=.5){s.rngState=seed;break;}}act(s,side,a=>a.type==='attack'&&a.attackIndex===1&&a.effectSelection==='flip');finish(s);assert.equal(target.damage,0);});
 test(side+' Detect protects against damage and conditions on heads',()=>{const {s,us,them}=scene(side,'pop5-15');us.active.energy={Metal:1};us.forceFirstCoinHeadTurn=s.turnNumber;them.active=slot('pop4-11','mudkip');them.active.energy={Water:2};const target=us.active,foe=side==='player'?'opponent':'player';attack(s,side,0);attack(s,foe,0);assert.equal(target.damage,0);assert.ok(!target.conditions.sleep);});
 test(side+' Pelipper Lightning Wing damages chosen friendly bench',()=>{const {s,us,them}=scene(side,'pop5-14');us.active.energy={Lightning:3};them.active=slot('me1-100','neutral');const target=them.active;act(s,side,a=>a.type==='attack'&&a.target==='bench'&&a.benchIndex===1);finish(s);assert.equal(target.damage,50);assert.equal(us.bench[1].damage,10);assert.equal(us.bench[0].damage,0);});
 test(side+' Meowth Feint Attack bypasses weakness and targets Bench',()=>{const {s,us,them}=scene(side,'pop5-11');us.active.energy={Darkness:1};act(s,side,a=>a.type==='attack'&&a.target==='opponentBench'&&a.benchIndex===0);finish(s);assert.equal(them.bench[0].damage,10);});
 test(side+' Extra Draw can attach physical Basic Energy without a flip',()=>{const {s,us,them}=scene(side,'pop5-3');us.active.energy={Fire:1};them.active=slot('pop4-17','ex');const basic=data.CARDS.find(c=>c.basicEnergy&&c.subtype==='Water');us.deck=[ref(basic.id,'water'),ref(basic.id,'water2'),...us.deck];attack(s,side,1);assert.equal(us.active.energy.Water,2);assert.equal(s.log.filter(x=>x.reason==='Hybrid Basic Energy deck search').length,0);});
}
