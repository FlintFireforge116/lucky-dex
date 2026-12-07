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



const cards=data.CARDS.filter(c=>c.setId==='pop1');
for(const c of cards)test(c.id+' metadata, ownership and valid effects',()=>{assert.ok(c.battleEnabled&&c.deckEligible);assert.equal(c.id,'pop1-'+c.number);for(const a of [...c.attacks,...c.abilities])assert.deepEqual(fx.validateEffect(a.effect),[]);for(const row of [{id:c.id},{id:'library:'+c.id},{_librarySetKey:'pop1',localId:c.number,name:c.name}])assert.equal(data.projectOwnedCards([{...row,quantity:1}])[0]?.gameplayId,c.id);assert.deepEqual(O.expertPoolRows([{gameplayId:c.id,quantity:4}],true),[]);});
test('complete mixed-only POP set',()=>{assert.equal(cards.length,17);assert.ok(data.SETS.find(s=>s.id==='pop1').mixedOnly);assert.ok(B.SET_IDS.includes('pop1'));assert.equal(O.generate({sets:['pop1'],type:'Water',seed:42}).ok,false);});
for(const side of ['player','opponent']){
 test(side+' Critical Crush pays two basic energy',()=>{const {s,us,them}=scene(side,'pop1-17');us.active.energy={Fighting:4};const target=them.active;attack(s,side,1);assert.equal(us.active.energy.Fighting,2);assert.equal(target.damage,80);});
 test(side+' Cling heals damage dealt',()=>{const {s,us,them}=scene(side,'pop1-4');us.active.energy={Grass:1};us.active.damage=40;them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(target.damage,20);assert.equal(us.active.damage,20);});
 test(side+' Blot heals 10',()=>{const {s,us}=scene(side,'pop1-6');us.active.energy={Grass:2};us.active.damage=30;attack(s,side,0);assert.equal(us.active.damage,20);});
}
test('two-card POP pack',()=>{const policy=require('../app/src/main/assets/pack-policy-v0343');const set=data.SETS.find(s=>s.id==='pop1');assert.equal(policy.resolve(set).cardCount,2);assert.equal(policy.resolve(set).price,150);assert.equal(policy.slotPlan(set).length,2);});
for(const side of ['player','opponent']){
 test(side+' Murkrow resists sleep only',()=>{const {s,us}=scene(side,'pop1-8');assert.equal(fx.statusIsPrevented(s,us.active,data.cardById,'sleep'),true);assert.equal(fx.statusIsPrevented(s,us.active,data.cardById,'paralysis'),false);});
 test(side+' Mud Splash targets selected bench on heads',()=>{const {s,us,them}=scene(side,'pop1-5');us.active.energy={Water:3};them.active=slot('me1-100','neutral');s.rngState=1;const target=them.bench[1];act(s,side,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.choiceSide,side);finish(s,as=>as.find(a=>a.choiceBenchIndex===1));assert.equal(target.damage,20);assert.equal(them.bench[0].damage,0);});
 test(side+' Minun Spark hits distinct bench targets',()=>{const {s,us,them}=scene(side,'pop1-12');us.active.energy={Lightning:2};them.active=slot('me1-100','neutral');const targets=[...them.bench];attack(s,side,1);assert.deepEqual(targets.map(p=>p.damage),[10,10]);});
 test(side+' Fly heads deals damage and tails misses',()=>{for(const [seed,expected] of [[1,10],[8192,0]]){const {s,us,them}=scene(side,'pop1-3');us.active.energy={Fire:1};them.active=slot('me1-100','neutral');const target=them.active;s.rngState=seed;attack(s,side,0);assert.equal(target.damage,expected);}});
 test(side+' Critical Crush fails with only special Energy',()=>{const {s,us,them}=scene(side,'pop1-17');us.active.energy={Fighting:1};us.active.specialEnergy=[ref('base1-96','dce')];const target=them.active;const ctx={state:s,side,foeSide:side==='player'?'opponent':'player',attacker:us.active,defender:target,cardById:data.cardById,random:()=>0.1};const result=fx.resolveAttack(data.cardById('pop1-17').attacks[1],ctx);assert.equal(result.damage,0);assert.equal(result.pendingEffects.length,0);});
}
test('POP pack rare odds and no foil guarantees',()=>{const p=require('../app/src/main/assets/pack-policy-v0343'),set=data.SETS.find(s=>s.id==='pop1'),slots=p.slotPlan(set);assert.deepEqual(p.targetClassesFor(set,slots[1],'tcg',()=>0.2),['common']);assert.deepEqual(p.targetClassesFor(set,slots[1],'tcg',()=>0.8),['uncommon']);assert.deepEqual(p.targetClassesFor(set,slots[1],'tcg',()=>0.99),['rare']);assert.ok(slots.every(s=>s.finish==='normal'));});
test('POP artwork overlay and ownership from stale catalogue',async()=>{const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),window={};const source=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/card-art-library-v0165.js'),'utf8');vm.runInNewContext(source,{window,navigator:{onLine:true},localStorage:{getItem:()=>null},console,fetch:async()=>({ok:true,json:async()=>({schema:1,sets:[{k:'pop1',n:'POP Series 1',c:[['old','1','Old','Common','https://example.test/old.png']]}]})})});const lib=window.LuckyDexCardArt;const set=(await lib.catalog()).find(s=>s._libraryKey==='pop1');assert.ok(set);const hydrated=await lib.prepareSet(set);assert.equal(hydrated.cards.length,17);for(const c of hydrated.cards)assert.equal(data.projectOwnedCards([{...c,quantity:1}])[0]?.gameplayId,c.id);});
for(const side of ['player','opponent']){
 test(side+' Double Kick counts two independent heads',()=>{const {s,us,them}=scene(side,'pop1-1');us.active.energy={Fire:3};them.active=slot('me1-100','neutral');const target=them.active;s.rngState=1;attack(s,side,1);assert.equal(target.damage,100);});
 test(side+' Metagross can choose which opposing Energy to discard',()=>{const {s,us,them}=scene(side,'pop1-2');us.active.energy={Metal:4};them.active=slot('me1-100','neutral');them.active.energy={Fire:1,Water:1};const target=them.active;s.rngState=1;attack(s,side,1,as=>as.find(a=>a.choiceOption===1));assert.equal(target.energy.Fire,1);assert.equal(target.energy.Water,0);assert.equal(target.damage,50);});
 test(side+' Swellow Focus Energy boosts next Agility only',()=>{const {s,us,them}=scene(side,'pop1-15');us.active.energy={Fire:2};them.active=slot('me1-100','neutral');const target=them.active;attack(s,side,0);assert.equal(us.active.nextAttackBonuses[0].amount,40);s.activeSide=side;s.turnNumber=10;s.phase='battle';s.rngState=1;attack(s,side,1);assert.equal(target.damage,70);});
 test(side+' Torkoal can lock a chosen attack',()=>{const {s,us,them}=scene(side,'pop1-10');us.active.energy={Fire:1};them.active=slot('pop1-1','blaziken');attack(s,side,0,as=>as.find(a=>a.choiceAttackIndex===1));assert.ok(them.active.locks.some(l=>l.attackName==='Double Kick'));assert.ok(!them.active.locks.some(l=>l.attackName==='Fire Punch'));});
 test(side+' Feint Attack bypasses resistance on chosen Active',()=>{const {s,us,them}=scene(side,'pop1-8');us.active.energy={Darkness:2};them.active=slot('pop1-2','metagross');them.active.resistanceOverride='Darkness';const target=them.active;attack(s,side,0,as=>as.find(a=>a.choiceTarget==='active'));assert.equal(target.damage,20);});
}
