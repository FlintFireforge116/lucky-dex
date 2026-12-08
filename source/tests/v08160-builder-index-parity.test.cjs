'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
// Exact cross-runtime full-result hashes proved nonportable on CI #1469.
// The historical v1159/v1160 comparisons remain in the release audit.
// Exercise complete-result reproducibility and independent deck validation
// in the current runtime rather than asserting a machine-specific hash.
const cases=[
 {style:'competitive',types:['Psychic'],theme:'sleep',randomSeed:8055},
 {style:'competitive',types:['Fairy'],theme:'any',randomSeed:123},
 {style:'random',types:['Water'],theme:'any',randomSeed:124}
];
for(const options of cases)test(`${options.style} ${options.types[0]} ${options.theme}: complete seeded result reproducible and legal`,()=>{
 const opts={...options,sets:B.SET_IDS};const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors.join('; '));assert.equal(r.cards.length,30);
 assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);
 assert.ok(r.energyTypes.includes(options.types[0]));
 assert.ok(r.cards.includes(r.focusCardId));
 assert.ok(r.selectionReport.entries.length>0);
 assert.deepEqual(B.buildDeck(rows,opts),r);
});
test('build-local indexes do not retain an earlier inventory or set scope',()=>{
 const options={sets:['xy10'],focusCardId:'xy10-69',randomSeed:17};
 const inv=rows.filter(r=>C.cardById(r.gameplayId).setId==='xy10');
 const a=B.buildDeck(inv,options);assert.ok(a.ok,a.errors.join('; '));assert.ok(a.cards.includes('xy10-114'));
 const reduced=inv.filter(r=>r.gameplayId!=='xy10-114');
 const b=B.buildDeck(reduced,options);assert.ok(b.ok,b.errors.join('; '));assert.ok(!b.cards.includes('xy10-114'));assert.ok(D.validateDraft(b.cards,reduced,{requireFull:true}).ok);
 assert.deepEqual(B.buildDeck(inv,options),a);
});
