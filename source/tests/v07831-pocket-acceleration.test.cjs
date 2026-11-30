'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const data=require('../app/src/main/assets/tcgp-battle-data.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),ai=require('../app/src/main/assets/tcgp-battle-ai.js');
const slot=(id,energy,uid)=>({...core.makePokemonSlot(id,1,uid),energy});
function fixture(side,id,energy,bench,hand=[]){
 const s=core.createBattle({playerDeck:data.BEGINNER_IVYSAUR_DECK,opponentDeck:data.BEGINNER_IVYSAUR_DECK,seed:831,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const p=s.sides[side],f=s.sides[side==='player'?'opponent':'player'];p.turnCount=4;p.active=slot(id,energy,'a');p.bench=bench.map(([id,en],i)=>({...slot(id,en,'b'+i),benchSlot:i}));p.hand=hand.map((cardId,i)=>({cardId,uid:'h'+i}));p.deck=[];p.discard=[];p.energyUsed=true;p.energyAvailable=false;f.active=slot('A1-003',{},'f');f.bench=[];f.hand=[];return s;
}
const legal=(s,side)=>core.legalActions(s,side);
function step(s,side,level='Expert'){const a=ai.chooseAction(s,side,level,0);assert.ok(a&&legal(s,side).some(x=>ai.sameAction(x,a)),JSON.stringify(a));core.applyAction(s,side,a);return a;}
for(const side of ['player','opponent']){
 test(`${side}: Psy Shadow powers Psydrive before attacking`,()=>{
  const s=fixture(side,'A1-129',{Psychic:2,Water:1},[['A1-132',{}]]),p=s.sides[side];const a=step(s,side);assert.equal(a.type,'ability');assert.equal(a.cardId,'A1-132');assert.equal(p.active.energy.Psychic,3);assert.equal(core.attackAvailability(s,side,1).usable,true);assert.ok(!legal(s,side).some(x=>x.type==='ability'));
 });
 test(`${side}: Forest Breath chooses a useful Grass recipient instead of a charged Active`,()=>{
  const s=fixture(side,'A2a-010',{Grass:3},[['A1-001',{Grass:1}],['A1-084',{}]]),p=s.sides[side];const a=step(s,side);assert.equal(a.type,'ability');assert.equal(a.effectTarget,'bench');assert.equal(a.effectBenchIndex,0);assert.equal(p.bench[0].energy.Grass,2);assert.equal(p.bench[1].energy.Grass,undefined);assert.equal(p.active.energy.Grass,3);
 });
 test(`${side}: Misty targets the uncharged Water attacker without predicting the coin`,()=>{
  const s=fixture(side,'A1-084',{Water:3},[['A1-056',{Water:2}],['A1-001',{}]],['A1-220']);const p=s.sides[side],choices=legal(s,side).filter(x=>x.type==='trainer');assert.equal(choices.length,2);
  const before=JSON.stringify(s),a=ai._test.pocketPreferAcceleration(s,side,choices,choices.find(x=>x.target==='active'));assert.equal(a.target,'bench');assert.equal(a.benchIndex,0);assert.equal(JSON.stringify(s),before);const rng=s.rngState; s.rngState=(rng+1)>>>0;assert.deepEqual(ai._test.pocketPreferAcceleration(s,side,choices,choices[0]),a);core.applyAction(s,side,a);assert.equal(p.active.energy.Water,3);assert.equal(p.bench[1].energy.Water,undefined);assert.ok(p.bench[0].energy.Water>=2);
 });
 test(`${side}: Inferno Dance allocates actual heads and re-scores each unit`,()=>{
  let exercised=false;
  for(let seed=1;seed<=20;seed++){
   const s=fixture(side,'A1-047',{Fire:1},[['A1-033',{Fire:4}],['A1-034',{Fire:1}],['A1-001',{}]]),p=s.sides[side];s.rngState=seed;const a=legal(s,side).find(x=>x.type==='attack'&&x.attackIndex===0);assert.ok(a);core.applyAction(s,side,a);
   if(s.phase!=='effectChoice')continue;const count=s.pendingChoice.effect.remainingTypes.length;let n=0;
   while(s.phase==='effectChoice'&&n<4){const c=step(s,side);assert.equal(c.choiceTarget,'bench');assert.equal(c.choiceBenchIndex,1);n++;}
   assert.equal(n,count);assert.equal(p.bench[1].energy.Fire,1+count);assert.equal(p.bench[0].energy.Fire,4);assert.equal(p.bench[2].energy.Fire,undefined);exercised=true;break;
  }assert.ok(exercised);
 });
}
test('turn-ending and mixed effects are not treated as free acceleration',()=>{
 const s=fixture('player','A2b-035',{Psychic:4},[]);const actions=legal(s,'player'),attack=actions.find(a=>a.type==='attack'),ability=actions.find(a=>a.type==='ability');assert.ok(attack&&ability);assert.equal(ai._test.pocketAccelerationSpec(s,'player',ability),null);assert.equal(ai._test.pocketPreferAcceleration(s,'player',actions,attack),attack);
});
test('Metallic Turbo targets an attacker that benefits from both units',()=>{
 const s=fixture('player','A2-119',{Metal:2},[['A1-181',{Metal:1}],['A1-182',{Metal:2}],['A1-084',{}]]),p=s.sides.player;
 const choices=legal(s,'player').filter(a=>a.type==='attack');assert.equal(choices.length,3);const a=step(s,'player');assert.equal(a.type,'attack');assert.equal(a.benchIndex,1);assert.equal(p.bench[1].energy.Metal,4);assert.equal(p.bench[0].energy.Metal,1);assert.equal(p.bench[2].energy.Metal,undefined);
});
test('Misty target ranking integrates with Beginner action selection',()=>{
 const s=fixture('opponent','A1-084',{Water:3},[['A1-056',{Water:2}]],['A1-220']);const a=ai.chooseAction(s,'opponent','Beginner',0);assert.equal(a.type,'trainer');assert.equal(a.target,'bench');assert.equal(a.benchIndex,0);
});
test('acceleration planning respects visible evolution and does not read hidden cards',()=>{
 const s=fixture('player','A1-033',{Fire:1},[]),p=s.sides.player,score=()=>ai._test.pocketEnergyRecipientScore(s,'player',p.active,'Fire');const before=score();p.deck=[{cardId:'A1-034',uid:'hidden'}];assert.equal(score(),before);p.hand=[{cardId:'A1-034',uid:'visible'}];assert.ok(score()>before);p.hand=[{cardId:'A1-002',uid:'unrelated'}];assert.equal(score(),before);
});
