'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById,ctx=(ids,energy)=>S.context(ids.map(c),energy),plan=(id,ids,energy)=>S.legacyMachinePlan(c(id),ctx(ids,energy)),score=(id,ids,energy)=>S.trainerScore(c(id),ctx(ids,energy));
test('all eight typed cubes and three spheres have exact contracts',()=>{
 for(const n of [119,121,122,124,127,129,132,140])assert.equal(S.trainerTargetRequirement(c('ecard2-'+n)).legacyMachine,true);
 for(const n of [129,130,131])assert.equal(S.trainerTargetRequirement(c('ecard3-'+n)).legacyMachine,true);
 assert.equal(S.legacyMachinePlan(c('base1-95'),ctx(['base1-28'],['Fire'])),null);
});
test('Miracle Sphere alpha needs evolved recipient and a plausible Fire payment',()=>{
 const mons=['swsh8-142','sv2-113','ex11-104','xy10-115'];
 assert.deepEqual(plan('ecard3-129',mons,['Fighting']).recipientIds,['sv2-113']);
 assert.equal(score('ecard3-129',mons,['Fighting']),-Infinity);
 assert.ok(Number.isFinite(score('ecard3-129',mons,['Fighting','Fire'])));
 assert.equal(score('ecard3-129',['swsh8-142'],['Fire']),-Infinity);
 assert.equal(score('ecard3-129',['base1-13'],['Fire']),-Infinity);
 // Rainbow-type physical alternatives must not be silently rejected.
 assert.ok(Number.isFinite(score('ecard3-129',[...mons,'ex14-88'],['Fighting'])));
});
test('all three spheres distinguish eligible holder from printed attack type',()=>{
 assert.equal(score('ecard3-130',['base1-6'],['Fire']),-Infinity);
 assert.ok(Number.isFinite(score('ecard3-130',['base1-6'],['Water'])));
 assert.equal(score('ecard3-131',['base1-13'],['Water']),-Infinity);
 assert.ok(Number.isFinite(score('ecard3-131',['base1-13'],['Lightning'])));
});
test('Grass Cube needs a Grass holder, not merely Grass Energy',()=>{
 assert.equal(score('ecard2-124',['base1-28'],['Grass']),-Infinity);
 assert.ok(Number.isFinite(score('ecard2-124',['ecard2-76'],['Grass'])));
 assert.equal(score('ecard2-124',['ecard2-76'],['Fire']),-Infinity);
});
test('Fervor recognises the finite Classic Fire supply adaptation',()=>{
 assert.ok(Number.isFinite(score('gym2-124',['base1-28'],['Fire'])));
 assert.equal(score('gym2-124',['base1-28'],['Water']),-Infinity);
 assert.ok(Number.isFinite(score('gym2-124',['base1-28','gym2-128'],['Water'])));
});
test('unsupported legacy machines are identified even in retained selection evidence',()=>{
 const r=B.selectionReport({cards:['swsh8-142','sv2-113','ecard3-129'],energyTypes:['Fighting'],focusCardId:'sv2-113'},{cards:['ecard3-129']});
 const e=r.entries.find(x=>x.cardId==='ecard3-129');assert.equal(e.retainedQuantity,1);assert.ok(e.reasons.some(x=>x.role==='unsupported'));
});
test('valid legacy cards receive specific support evidence without a generic unclassified flag',()=>{
 const r=B.selectionReport({cards:['swsh8-142','sv2-113','ecard3-129','gym2-124'],energyTypes:['Fighting','Fire'],focusCardId:'sv2-113'});
 const e=r.entries.find(x=>x.cardId==='ecard3-129');assert.ok(e.reasons.some(x=>x.role==='technical-machine'&&x.relatedIds.includes('sv2-113')));assert.ok(!r.reviewIds.includes('ecard3-129'));
 assert.ok(r.entries.find(x=>x.cardId==='gym2-124').reasons.some(x=>x.role==='energy-supply'));
});
