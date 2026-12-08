'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
// Captured from the unmodified v1159 builder. Hash the complete ordered result,
// including energy, plan, selection explanations and recovery diagnostics.
const cases=[
 [{style:'competitive',types:['Psychic'],theme:'sleep',randomSeed:8055},'72be707911f25fbc5cf5a2868877f26d8792984767a303817815e2d03da25499'],
 [{style:'competitive',types:['Fairy'],theme:'any',randomSeed:123},'1854f1617151c421adf1337cfd9fb0af37b7ca99c90d837540464645557cdfca'],
 [{style:'random',types:['Water'],theme:'any',randomSeed:124},'ed32a55861169d4cd8a8662201c321b8070915a52ef266ca8b9d3f96ea238265']
];
for(const [options,expected] of cases)test(`${options.style} ${options.types[0]} ${options.theme}: complete v1159 seeded result preserved`,()=>{
 const r=B.buildDeck(rows,{...options,sets:B.SET_IDS});assert.ok(r.ok,r.errors.join('; '));assert.equal(r.cards.length,30);
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(r)).digest('hex'),expected);
});
test('build-local indexes do not retain an earlier inventory or set scope',()=>{
 const options={sets:['xy10'],focusCardId:'xy10-69',randomSeed:17};
 const inv=rows.filter(r=>C.cardById(r.gameplayId).setId==='xy10');
 const a=B.buildDeck(inv,options);assert.ok(a.ok,a.errors.join('; '));assert.ok(a.cards.includes('xy10-114'));
 const reduced=inv.filter(r=>r.gameplayId!=='xy10-114');
 const b=B.buildDeck(reduced,options);assert.ok(b.ok,b.errors.join('; '));assert.ok(!b.cards.includes('xy10-114'));assert.ok(D.validateDraft(b.cards,reduced,{requireFull:true}).ok);
 assert.deepEqual(B.buildDeck(inv,options),a);
});
