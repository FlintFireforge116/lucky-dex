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




const cards=data.CARDS.filter(c=>c.setId==='pop3');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop3-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop3',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop3').mixedOnly);assert.ok(B.SET_IDS.includes('pop3'));assert.equal(O.generate({sets:['pop3'],type:'Water',seed:42}).ok,false);});

for(const side of ['player','opponent']){
 test(side+' Vaporeon Water Gun respects colorless cost and cap',()=>{for(const [energy,expected] of [[{Water:2},30],[{Water:3},50],[{Water:2,Fire:1},50],[{Water:5},70]]){const {s,us,them}=scene(side,'pop3-6');us.active.energy=energy;them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,expected);}});
 test(side+' Minun Cheer Up draws two with Plusle only',()=>{for(const [partner,count] of [['pop3-5',2],['pop3-4',1]]){const {s,us}=scene(side,'pop3-4');us.active.energy={Lightning:1};us.bench[0]=slot(partner,'partner',0);attack(s,side,0);assert.equal(us.hand.length,count);}});
 test(side+' Plusle Cheer Up draws two with Minun',()=>{const {s,us}=scene(side,'pop3-5');us.active.energy={Lightning:1};us.bench[0]=slot('pop3-4','partner',0);attack(s,side,0);assert.equal(us.hand.length,2);});
 test(side+' Flareon Fire Spin pays two basic energy',()=>{const {s,us,them}=scene(side,'pop3-2');us.active.energy={Fire:3};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,70);assert.equal(us.active.energy.Fire,1);});
 test(side+' Donphan recovers discarded card',()=>{const {s,us}=scene(side,'pop3-8');us.active.energy={Fighting:1};us.discard=[ref('sv1-188','recover')];attack(s,side,0);assert.ok(us.hand.some(r=>r.uid==='recover'));});
 test(side+' Ditto Duplicate switches with another Ditto and retains damage and energy',()=>{const {s,us}=scene(side,'pop3-12');us.active.damage=10;us.active.energy={Psychic:2};us.bench[0]=slot('ex11-35','other',0);us.deck[0]=ref('ex11-39','ditto');act(s,side,a=>a.type==='ability'&&a.cardId==='pop3-12');finish(s);assert.equal(us.active.cardId,'ex11-39');assert.equal(us.active.damage,10);assert.equal(us.active.energy.Psychic,2);assert.ok(us.deck.some(r=>r.cardId==='pop3-12'));assert.ok(!core.legalActions(s,side).some(a=>a.type==='ability'&&a.cardId==='ex11-35'));});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop3');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent']){
 test(side+' Power Bolt filters powers and hits chosen Bench',()=>{const {s,us,them}=scene(side,'pop3-4');us.active.energy={Lightning:2};them.active=slot('ex11-35','powerA');them.bench=[slot('ex11-39','powerB',0),slot('pop3-5','notPower',1)];const target=them.bench[0];act(s,side,a=>a.type==='attack'&&a.attackIndex===2);assert.equal(s.phase,'effectChoice');assert.ok(!core.legalActions(s,s.choiceSide).some(a=>a.choiceBenchIndex===1));finish(s,choices=>choices.find(a=>a.choiceBenchIndex===0));assert.equal(target.damage,30);assert.equal(them.active.damage,0);});
 test(side+' Body Bolt targets body and applies Active weakness',()=>{const {s,us,them}=scene(side,'pop3-5');us.active.energy={Lightning:2};them.active=slot('ecard3-33','bodyA');them.bench=[slot('ex11-35','notBody',0),slot('pop3-4','notBody2',1)];const target=them.active;attack(s,side,2);assert.equal(target.damage,60);});
 test(side+' pressure stadium reprints apply to both sides',()=>{const {s,us,them}=scene(side,'pop3-1');them.active=slot('pop3-2','fire');play(s,side,us,'pop3-10');assert.equal(core.retreatCost(s,side),1);assert.equal(core.retreatCost(s,side==='player'?'opponent':'player'),0);});
 test(side+' Low Pressure adds 10 HP to Grass and Lightning',()=>{const {s,us,them}=scene(side,'pop3-4');them.active=slot('pop3-9','grass');play(s,side,us,'pop3-11');assert.equal(core.maxHp(s,side,us.active),60);assert.equal(core.maxHp(s,side==='player'?'opponent':'player',them.active),80);});
 test(side+' Ho-Oh Rainbow Burn counts distinct Basic types',()=>{const {s,us,them}=scene(side,'pop3-17');us.active.energy={Fire:2,Water:1,Grass:1};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,70);});
 test(side+' Ho-Oh Golden Wing transfers two before knockout',()=>{const {s,us}=scene(side,'pop3-17');us.active.energy={Fire:2};us.bench[0].energy={};fx.applyEffect(us.active&&data.cardById(us.active.cardId).abilities[0].effect,{...core.effectContext(s,side,{},us.active),eventData:{source:{attack:true,side:side==='player'?'opponent':'player'}}});finish(s,choices=>choices.find(a=>a.choiceBenchIndex===0)||choices.find(a=>a.choiceOption===0));assert.equal(us.active.energy.Fire,0);assert.equal(us.bench[0].energy.Fire,2);});
}
for(const side of ['player','opponent']){
 test(side+' Pichu Bros. Bustle uses same coins for damage and confusion',()=>{for(const seed of [1,2,3,4,5,10,20,40]){const {s,us,them}=scene(side,'pop3-16');s.rngState=seed;us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);const result=s.log.find(e=>e.type==='coin'&&e.coins===2);assert.ok(result);assert.equal(target.damage,result.heads*20);assert.equal(!!target.conditions.confusion,result.heads>0);}});
 test(side+' Blastoise Smash Turn can decline or switch',()=>{for(const skip of [true,false]){const {s,us,them}=scene(side,'pop3-1');us.active.energy={Water:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0,choices=>skip?choices.find(a=>a.choiceSkip):choices.find(a=>a.choiceBenchIndex===1));assert.equal(target.damage,30);assert.equal(us.active.cardId,skip?'pop3-1':'sv10-104');}});
 test(side+' Blastoise Rocket Tackle recoils and heads guards attack damage',()=>{const {s,us,them}=scene(side,'pop3-1');us.active.energy={Water:4};us.forceFirstCoinHeadTurn=s.turnNumber;them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,1);assert.equal(target.damage,60);assert.equal(us.active.damage,10);assert.ok(us.active.attackGuard);const ownSlot=us.active;them.active.energy={Fire:1};attack(s,side==='player'?'opponent':'player',0);assert.equal(ownSlot.damage,10);});
 test(side+' Golden Wing triggers on a real knockout',()=>{const {s,us,them}=scene(side,'sv10-104');us.active.energy={Fighting:2};them.active=slot('pop3-17','golden');them.active.energy={Fire:2};for(const p of them.bench)p.energy={};attack(s,side,1,choices=>choices.find(a=>a.choiceBenchIndex===0)||choices.find(a=>a.choiceOption===0));assert.equal([them.active,...them.bench].reduce((n,p)=>n+Number(p?.energy?.Fire||0),0),2);assert.ok(them.discard.some(r=>r.cardId==='pop3-17'));});
}
