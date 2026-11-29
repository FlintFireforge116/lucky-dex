'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),A=require('../scripts/audit-generated-decks.cjs');
const sets=['base1','xy10','swsh7','swsh12','sv8'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&!S.copyDiscardOutlet(c)).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,theme:'attack-copy',style:'random',randomSeed:1};
test('previously failing full-pool Random Spread seed 93 preserves a real spread evolution core',()=>{
 const spec=A.cases().find(c=>c.id==='all/spread/random/93'),r=A.run([spec]).results[0];assert.ok(r.generated,r.errors?.join('; '));assert.deepEqual(r.issues,[]);assert.ok(S.metadata(C.cardById(r.anchorId)).spreadRoutes.some(x=>x.role==='seed'));assert.ok(!r.flags.some(x=>x.code==='incomplete-theme'));
});
test('automatic copy build skips failed discard-dependent cores, then finds a payable bench-copy engine',()=>{
 const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.focusCardId,'xy10-29');assert.ok(r.generationRecovery.attempts>1&&r.generationRecovery.attempts<=4);assert.equal(r.generationRecovery.failedCores[0].featuredId,'swsh12-136');assert.ok(r.generationRecovery.failedCores.every(x=>x.errors.some(e=>e.includes('discard outlet'))));assert.equal(new Set(r.generationRecovery.failedCores.map(x=>x.featuredId)).size,r.generationRecovery.failedCores.length);assert.ok(!r.generationRecovery.failedCores.some(x=>x.anchorId===r.focusCardId));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.cards.every(id=>B.allowedInSetPool(C.cardById(id),sets)));assert.equal(r.selectionReport.theme,'attack-copy');assert.ok(r.plan.attackCopy.routes.length);assert.deepEqual(B.buildDeck(rows,opts),r);
});
test('an explicitly chosen impossible core is never substituted',()=>{
 const r=B.buildDeck(rows,{...opts,focusCardId:'swsh12-136'});assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.includes('discard outlet')));assert.equal(r.generationRecovery,undefined);
});
test('exhausted alternative cores report original failure and stay within retry limit',()=>{
 const inv=rows.filter(r=>C.cardById(r.gameplayId).name!=='Mew');const r=B.buildDeck(inv,opts);assert.equal(r.ok,false);assert.ok(r.errors.some(e=>e.includes('discard outlet')));assert.ok(r.generationRecovery.attempts<=4);assert.ok(r.generationRecovery.failedCores.length>=1);assert.equal(new Set(r.generationRecovery.failedCores.map(x=>x.featuredId)).size,r.generationRecovery.failedCores.length);
});
test('insufficient inventory is not retried and retains its real error',()=>{
 const r=B.buildDeck(rows.slice(0,1),opts);assert.equal(r.ok,false);assert.equal(r.generationRecovery,undefined);assert.match(r.errors[0],/Not enough owned/);
});
test('successful focused and saved drafts never receive alternate-core recovery',()=>{
 const r=B.buildDeck(rows,{...opts,focusCardId:'xy10-29'});assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.generationRecovery,undefined);assert.ok(r.cards.includes('xy10-29'));
 const saved=B.buildDeck(rows,{...opts,focusCardId:'xy10-29',cards:['xy10-29']});assert.ok(saved.ok,saved.errors?.join('; '));assert.equal(saved.generationRecovery,undefined);assert.ok(saved.cards.includes('xy10-29'));
});
test('deterministic Competitive recovery tries the next ranked core without changing style or requested scope',()=>{
 const o={sets,theme:'attack-copy',style:'competitive'},r=B.buildDeck(rows,o);assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.style,'competitive');assert.equal(r.focusCardId,'xy10-29');assert.ok(r.generationRecovery.attempts>1&&r.generationRecovery.attempts<=4);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.plan.attackCopy.routes.length);assert.deepEqual(B.buildDeck(rows,o),r);
});
