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




const cards=data.CARDS.filter(c=>c.setId==='pop9');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop9-'+c.number);for(const a of [...(c.attacks||[]),...(c.abilities||[]),...(c.effect?[{effect:c.effect}]:[])])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop9',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop9').mixedOnly);assert.ok(B.SET_IDS.includes('pop9'));assert.equal(O.generate({sets:['pop9'],type:'Water',seed:42}).ok,false);});







for(const side of ['player','opponent']){
 test(side+' partner attacks recognize other prints and require partner',()=>{for(const partner of [false,true]){const {s,us,them}=scene(side,'pop9-10');us.active.energy={Lightning:1,Water:1};them.active=slot('me1-100','neutral');const t=them.active;if(partner)us.bench[0]=slot('dp2-78','partner',0);attack(s,side,1);assert.equal(t.damage,partner?50:20);}});
 test(side+' Wavelet spreads only with Buizel',()=>{const {s,us,them}=scene(side,'pop9-16');us.active.energy={Water:3};us.bench[0]=slot('pop9-6','partner',0);attack(s,side,1);assert.deepEqual(them.bench.map(p=>p.damage),[10,10]);});
 test(side+' Distorted Wave heals before damage',()=>{const {s,us,them}=scene(side,'pop9-8');us.active.energy={Water:3};them.active=slot('me1-100','neutral');const t=them.active;t.damage=30;attack(s,side,1);assert.equal(t.damage,70);});
 test(side+' High Volt requires immediate evolution',()=>{const {s,us,them}=scene(side,'pop9-3');us.active.energy={Lightning:3};us.active.stack=['pop9-15','pop9-3'];us.active.evolvedOnTurn=s.turnNumber;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,100);});
 test(side+' Type Shift is Psychic for this turn',()=>{const {s,us}=scene(side,'pop9-5');act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.typeOverride.type,'Psychic');assert.equal(us.active.typeOverride.expiresTurn,s.turnNumber);});
 test(side+' Dive chooses among top seven and keeps deck size',()=>{const {s,us}=scene(side,'pop9-2');us.active.energy={Water:1};us.deck[2]=ref('pop9-1','dive-target');attack(s,side,0,cs=>cs.find(a=>a.choiceDeckIndex===2));assert.ok(us.hand.some(r=>r.uid==='dive-target'));assert.equal(us.deck.length,9);});
 test(side+' Water Glow chooses bench and heals actual damage',()=>{const {s,us,them}=scene(side,'pop9-2');us.active.energy={Water:1};us.active.damage=40;const t=them.bench[1];attack(s,side,1,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(t.damage,20);assert.equal(us.active.damage,20);});
 test(side+' Poltergeist counts Trainers not Pokemon',()=>{const {s,us,them}=scene(side,'pop9-5');us.active.energy={Psychic:1,Water:1};them.active=slot('me1-100','neutral');them.hand=[ref('dp3-125','t'),ref('sv1-188','t2'),ref('pop9-1','p')];const t=them.active;attack(s,side,0);assert.equal(t.damage,50);});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop9');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);});
for(const side of ['player','opponent']){
 test(side+' Garchomp Jet Sword pays two and hits every bench',()=>{const {s,us,them}=scene(side,'pop9-1');us.active.energy={Water:3};them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,100);assert.equal(us.active.energy.Water,1);assert.deepEqual(them.bench.map(p=>p.damage),[10,10]);});
 test(side+' Croagunk heals only with Turtwig',()=>{for(const paired of [false,true]){const {s,us,them}=scene(side,'pop9-7');us.active.energy={Psychic:2};us.active.damage=40;them.active=slot('me1-100','neutral');if(paired)us.bench[0]=slot('pop9-17','partner',0);attack(s,side,1);assert.equal(us.active.damage,paired?10:40);}});
 test(side+' Turtwig Parboil adds damage and burn only with Chimchar',()=>{for(const paired of [false,true]){const {s,us,them}=scene(side,'pop9-17');us.active.energy={Grass:3};them.active=slot('me1-100','neutral');const t=them.active;if(paired)us.bench[0]=slot('pop9-13','partner',0);attack(s,side,1);assert.ok(t.damage>=(paired?60:40));assert.equal(s.log.some(e=>e.type==='status'&&e.status==='burn'&&e.affectedCount>0),paired);if(!paired)assert.equal(t.damage,40);}});
 test(side+' Chimchar Sleepy has conditional damage bonus',()=>{for(const paired of [false,true]){const {s,us,them}=scene(side,'pop9-13');us.active.energy={Fire:3};them.active=slot('me1-100','neutral');const t=them.active;if(paired)us.bench[0]=slot('pop9-16','partner',0);attack(s,side,1);assert.equal(t.damage,paired?60:40);assert.equal(s.log.some(e=>e.type==='status'&&e.status==='sleep'&&e.affectedCount>0),paired);}});
 test(side+' Pichu Baby Evolution enables Numb',()=>{const {s,us,them}=scene(side,'pop9-11');us.active.damage=20;us.active.energy={Lightning:3};us.hand=[ref('pop9-15','evolution')];act(s,side,a=>a.type==='ability');finish(s);assert.equal(us.active.cardId,'pop9-15');assert.equal(us.active.damage,0);assert.equal(us.active.evolvedOnTurn,s.turnNumber);them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1);assert.equal(t.damage,30);assert.ok(t.conditions?.paralysis);});
 test(side+' Water Glow may hit the Active',()=>{const {s,us,them}=scene(side,'pop9-2');us.active.energy={Water:1};us.active.damage=40;them.active=slot('me1-100','neutral');const t=them.active;attack(s,side,1,cs=>cs.find(a=>a.choiceTarget==='active'));assert.equal(t.damage,20);assert.equal(us.active.damage,20);});
}

for(const side of ['player','opponent']){
 test(side+' Buizel partner enables guard on heads',()=>{for(const paired of [false,true]){const {s,us,them}=scene(side,'pop9-6');us.active.energy={Water:2};if(paired)us.bench[0]=slot('dp1-35','partner',0);us.forceFirstCoinHeadTurn=s.turnNumber;attack(s,side,1);assert.equal(!!us.active.attackGuard,paired);if(paired)assert.ok(us.active.attackGuard.preventEffects);}});
 test(side+' Lopunny Jazzed heals on evolution turn',()=>{const {s,us,them}=scene(side,'pop9-9');us.active.energy={Water:3};us.active.stack=['pop9-12','pop9-9'];us.active.evolvedOnTurn=s.turnNumber;us.active.damage=30;attack(s,side,1);assert.equal(us.active.damage,0);});
 test(side+' Gible Push Down gives defending side switch choice',()=>{const {s,us,them}=scene(side,'pop9-14');us.active.energy={Water:1};const t=them.bench[1];attack(s,side,0,cs=>cs.find(a=>a.choiceBenchIndex===1));assert.equal(them.active.uid,t.uid);});
}
