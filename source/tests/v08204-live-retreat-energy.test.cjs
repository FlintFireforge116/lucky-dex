'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core');
const ref=(cardId,uid='pay')=>({cardId,uid});
const slot=(id,uid,benchSlot)=>({...core.makePokemonSlot(id,1,uid),...(benchSlot===undefined?{}:{benchSlot})});
function scene(side,id='sv5-5'){
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:204,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who];b.turnCount=4;b.active=slot(who===side?id:'sm4-1',who+'a');b.active.energy={};b.bench=[slot('sm4-1',who+'b',0)];b.hand=[];b.discard=[];b.energyDiscard={};b.deck=Array.from({length:10},(_,i)=>ref('sm4-1',who+'d'+i));b.energyUsed=true;b.handEnergyUsed=true;b.prizes=Array.from({length:who===side?3:1},(_,i)=>ref('sm4-1',who+'p'+i));}
 return {s,us:s.sides[side],them:s.sides[side==='player'?'opponent':'player']};
}
const total=x=>Object.entries(x).filter(([k])=>!k.startsWith('__')).reduce((n,[,v])=>n+Number(v||0),0);
function expectPayment(s,side,ids){const before=JSON.stringify(s),p=core.retreatPaymentPreview(s,side);assert.equal(JSON.stringify(s),before,'preview must be pure');assert.ok(p);assert.deepEqual(p.special.map(x=>x.uid),ids);const a=core.legalActions(s,side).find(a=>a.type==='retreat');assert.ok(a);core.applyAction(s,side,a);const b=s.sides[side];assert.ok(b.retreated);assert.ok(ids.every(uid=>[...b.discard,...b.lostZone].some(r=>r.uid===uid)));return p;}
function noPayment(s,side){assert.equal(core.retreatPaymentPreview(s,side),null);assert.ok(!core.legalActions(s,side).some(a=>a.type==='retreat'));}
for(const side of ['player','opponent']){
 for(const [id,units] of [['sm4-100',2],['sm4-122',2],['ex8-95',3],['ex15-89',3],['pop4-10',3],['pl2-102',2],['sv2-192',3],['sv4-266',3],['sv5-162',2]])test(`${side} ${id}: live value, actual retreat, one physical discard`,()=>{
  const {s,us}=scene(side);us.active.specialEnergy=[ref(id)];assert.equal(total(core.effectiveEnergy(s,side,us.active)),units);assert.equal(core.retreatCost(s,side),2);expectPayment(s,side,['pay']);
 });
 test(side+' Super Boost: three Stage 2s and four-cost retreat',()=>{const {s,us}=scene(side,'sv2-162');us.bench=[slot('sv5-5','b1',0),slot('sv2-162','b2',1)];us.active.specialEnergy=[ref('sm5-136')];assert.equal(total(core.effectiveEnergy(s,side,us.active)),4);expectPayment(s,side,['pay']);assert.ok(us.lostZone.some(r=>r.uid==='pay'));});
 test(side+' Super Boost loses bonus without three Stage 2s',()=>{const {s,us}=scene(side,'sv2-162');us.active.specialEnergy=[ref('sm5-136')];noPayment(s,side);});
 for(const id of ['sm4-100','ex8-95','pl2-102','sv2-192','sv5-162','base1-96'])test(`${side} ${id}: Crystal Beach limits multi-unit retreat`,()=>{const {s,us}=scene(side);us.active.specialEnergy=[ref(id)];s.stadium=ref('ex14-75','stadium');assert.equal(total(core.effectiveEnergy(s,side,us.active)),1);noPayment(s,side);us.active.energy={Grass:1};const p=expectPayment(s,side,['pay']);assert.deepEqual(p.basic,[{type:'Grass',count:1}]);});
 for(const id of ['sm4-100','ex8-95','pl2-102','sv2-192'])test(`${side} ${id}: no bonus at equal Prizes`,()=>{const {s,us,them}=scene(side);us.prizes=them.prizes.slice();us.active.specialEnergy=[ref(id)];noPayment(s,side);});
 test(side+' suppression removes extra units',()=>{const {s,us}=scene(side);us.active.specialEnergy=[ref('sm4-100')];s.stadium=ref('swsh10-155','stadium');noPayment(s,side);});
 test(side+' zero-unit invalid attachment is never spent',()=>{const {s,us}=scene(side);us.active.specialEnergy=[ref('swsh8-244','invalid'),ref('base1-96','valid')];expectPayment(s,side,['valid']);// Illegal attachments are independently removed by board-state enforcement; not counted as payment.
 assert.ok(us.discard.some(r=>r.uid==='invalid')); });
 test(side+' two distinct physical payments remain distinct',()=>{const {s,us}=scene(side);us.active.specialEnergy=[ref('pl2-102','first'),ref('pl2-102','second')];expectPayment(s,side,['first']);assert.ok(us.bench.some(p=>p.specialEnergy?.some(r=>r.uid==='second')));});
}
