'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core');
function scene(side){const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:214,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const foe=side==='player'?'opponent':'player';for(const w of [side,foe]){const b=s.sides[w];b.turnCount=4;b.active=core.makePokemonSlot(w===side?'ex14-98':'base1-58',1,w+'a');b.bench=[{...core.makePokemonSlot('base1-58',1,w+'b'),benchSlot:0}];b.hand=[];b.discard=[];b.energyDiscard={};b.handEnergyUsed=false;}return {s,b:s.sides[side],f:s.sides[foe],side};}
const legal=h=>core.legalActions(h.s,h.side);
const ref=(cardId,uid)=>({cardId,uid});
const recover=(h,id='base1-96',p=h.b.active)=>core.effectContext(h.s,h.side,{}).canAttachRecoveredSpecial(ref(id,'recovery'),p);
const play=h=>{const a=legal(h).find(a=>a.type==='ability'&&a.cardId==='ex14-98');assert.ok(a,'Energy Recycle must be available');core.applyAction(h.s,h.side,a);};
const choices=h=>legal(h).filter(a=>a.type==='effectChoice');
for(const side of ['player','opponent']){
 for(const [name,lock] of [
  ['Emperor Aura',h=>h.b.dp7EmperorAuraUntil=8],
  ['Bind Pulse',h=>h.b.dp2BindPulseUntil=8],
  ['Freeze Lock',h=>h.b.active.ex5NoHandEnergyUntil=8],
  ['Submission Hold',h=>h.b.active.xy4NoHandEnergyUntil=8],
  ['Threatening Pattern',h=>h.b.active.swsh2NoHandEnergyUntil=8],
  ['active hand lock',h=>h.b.dp2EnergyHandLockUntil=8],
  ['Froslass Cursed Glare',h=>h.f.active.cardId='bw10-23'],
  ['Dusclops Cursed Glare',h=>h.f.active.cardId='ex14-17'],
  ['Cacturne ex Cursed Glare',h=>h.f.active.cardId='ex9-91']
 ])test(`${side} ${name}: hand remains blocked, discard recovery works`,()=>{const h=scene(side);lock(h);h.b.hand=[ref('base1-96','hand')];assert.ok(!legal(h).some(a=>a.type==='attachSpecial'&&a.target==='active'));assert.equal(recover(h),true);h.b.discard=[ref('base1-96','discard')];play(h);const pick=choices(h).find(a=>a.choiceLabel?.includes('(Active)'));assert.ok(pick,JSON.stringify(choices(h)));core.applyAction(h.s,h.side,pick);assert.ok(h.b.active.specialEnergy.some(r=>r.uid==='discard'));assert.ok(h.b.hand.some(r=>r.uid==='hand'));assert.equal(h.b.discard.length,0);});
 test(`${side} Binding Aura is hand-only even on sleeping recipient`,()=>{const h=scene(side);h.f.active.cardId='ex11-23';const p=h.b.bench[0];p.conditions={sleep:true};assert.equal(recover(h,'base1-96',p),true);});
 test(`${side} recovery retains incompatible recipient and Primeval Beak guards`,()=>{const h=scene(side);assert.equal(recover(h,'swsh5-140'),false);assert.equal(recover(h,'ex14-88'),false);h.b.active.swsh7PrimevalUntil=8;assert.equal(recover(h),false);});
 test(`${side} recovery ignores normal hand quota and Aurora hand payment`,()=>{const h=scene(side);h.b.handEnergyUsed=true;h.b.hand=[];h.b.discard=[ref('swsh1-186','aurora')];assert.equal(recover(h,'swsh1-186'),true);play(h);const a=choices(h).find(a=>a.choiceLabel?.includes('(Active)'));assert.ok(a);core.applyAction(h.s,h.side,a);assert.ok(h.b.active.specialEnergy.some(r=>r.uid==='aurora'));assert.equal(h.b.discard.length,0);});
}
for(const side of ['player','opponent'])test(`${side} Joyful Jump recovers physical Energy under Froslass Cursed Glare`,()=>{const h=scene(side);h.b.active.cardId='SNAP99-133';h.b.active.energy={Fire:2};h.f.active.cardId='bw10-23';const p=h.b.bench[0];p.cardId='SNAP99-113';p.snap99BenchedOnSideTurn=h.b.turnCount;h.b.discard=[ref('base1-96','dce')];h.b.hand=[ref('base1-96','hand')];const a=legal(h).find(a=>a.type==='attack'&&a.attackIndex===1);assert.ok(a);core.applyAction(h.s,h.side,a);assert.equal(h.s.phase,'effectChoice');for(let n=0;h.s.phase==='effectChoice'&&n<5;n++){const choice=legal(h).find(a=>a.type==='effectChoice'&&!a.choiceSkip);assert.ok(choice);core.applyAction(h.s,h.side,choice);}assert.ok(p.specialEnergy.some(r=>r.uid==='dce'));assert.ok(h.b.hand.some(r=>r.uid==='hand'));assert.equal(h.b.discard.length,0);});

// A hand-only lock must not block discard recovery, but Crystal Beam and
// Primeval Beak are recipient attachment restrictions, not hand restrictions.
function seedRecovery(h,kind){
 if(kind==='ledger')h.b.energyDiscard.Fire=1;
 else h.b.discard=[ref(kind==='physical-basic'?'neo1-107':'base1-96','recovery')];
}
function checkRecovered(h,p,kind){
 if(kind==='special')assert.ok(p.specialEnergy.some(r=>r.uid==='recovery'));
 else assert.equal(p.energy.Fire,1);
 assert.equal(h.b.energyDiscard.Fire||0,0);
 assert.equal(h.b.discard.length,0);
}
function blockRecipient(p,lock,turn){if(lock==='Crystal Beam')p.gymEnergyLock=turn;else p.swsh7PrimevalUntil=turn;}
for(const side of ['player','opponent'])for(const lock of ['Crystal Beam','Primeval Beak'])for(const kind of ['ledger','physical-basic','special']){
 test(side+' Energy Recycle '+lock+' excludes blocked '+kind+' recipient',()=>{
  const h=scene(side),blocked=h.b.active,allowed=h.b.bench[0];
  blockRecipient(blocked,lock,h.s.turnNumber);h.b.handEnergyUsed=true;h.b.dp7EmperorAuraUntil=h.s.turnNumber;seedRecovery(h,kind);
  play(h);const opts=choices(h).filter(a=>!a.choiceSkip);assert.equal(opts.length,1,JSON.stringify(opts));
  assert.match(opts[0].choiceLabel,/Bench/);core.applyAction(h.s,side,opts[0]);
  checkRecovered(h,allowed,kind);assert.equal(blocked.energy.Fire||0,0);assert.equal(blocked.specialEnergy.length,0);assert.equal(h.b.handEnergyUsed,true);
 });
 test(side+' Joyful Jump '+lock+' excludes blocked '+kind+' recipient',()=>{
  const h=scene(side),blocked=h.b.bench[0];h.b.active.cardId='SNAP99-133';h.b.active.energy={Fire:2};
  blocked.cardId='SNAP99-113';blocked.snap99BenchedOnSideTurn=h.b.turnCount;blockRecipient(blocked,lock,h.s.turnNumber);
  const allowed={...core.makePokemonSlot('SNAP99-113',1,side+'otherChansey'),benchSlot:1,snap99BenchedOnSideTurn:h.b.turnCount};h.b.bench.push(allowed);
  h.b.handEnergyUsed=true;h.b.dp7EmperorAuraUntil=h.s.turnNumber;seedRecovery(h,kind);
  const a=legal(h).find(a=>a.type==='attack'&&a.attackIndex===1);assert.ok(a);core.applyAction(h.s,side,a);
  assert.equal(h.s.phase,'effectChoice');const opts=choices(h).filter(a=>!a.choiceSkip);assert.equal(opts.length,1,JSON.stringify(opts));
  assert.equal(Number(opts[0].choiceBenchIndex),1);core.applyAction(h.s,side,opts[0]);
  for(let i=0;h.s.phase==='effectChoice'&&i<5;i++){const pick=choices(h).find(a=>!a.choiceSkip);assert.ok(pick);core.applyAction(h.s,side,pick);}
  checkRecovered(h,allowed,kind);assert.equal(blocked.energy.Fire||0,0);assert.equal(blocked.specialEnergy.length,0);
 });
}
