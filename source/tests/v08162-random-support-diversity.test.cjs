'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks'),S=require(A+'tcg-deck-synergy'),F=require(A+'tcgp-battle-effects');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const card=C.cardById;
const valid=r=>{assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);const chosen=r.cards.map(card);assert.ok(!chosen.some(c=>c.name==='Mega Signal')||chosen.some(c=>c.megaEvolutionEx));return chosen;};
test('a ranked support band counts families or names, not individual reprints',()=>{
 const ranked=Array.from({length:60},(_,i)=>({id:i,family:i<40?'Gardevoir':'family'+i}));
 const band=B.distinctRandomBand(ranked,c=>c.family,16);assert.equal(band.length,16);assert.equal(band[0].id,0);assert.equal(band[1].id,40);assert.equal(new Set(band.map(c=>c.family)).size,16);
});
test('all three Mega Signal prints use modern Mega Evolution ex targets, never XY M-EX or ordinary ex',()=>{
 for(const t of C.CARDS.filter(c=>c.name==='Mega Signal')){
   for(const id of ['xy11-79','sv4pt5-242','me1-60']){const p=card(id),eligible=F.matchesFilter(p,t.effect.filter);assert.equal(Number.isFinite(S.trainerScore(t,S.context([p],['Fairy']))),eligible,id);}
 }
});
test('four broad Random Fairy builds diversify support and exclude dead Mega Signal',()=>{
 const results=[];for(const seed of [123,124,125,126]){
  const r=B.buildDeck(rows,{style:'random',types:['Fairy'],theme:'any',sets:B.SET_IDS,randomSeed:seed});const cards=valid(r);assert.ok(r.energyTypes.includes('Fairy'));assert.ok(r.cards.includes(r.focusCardId));results.push({r,cards});
 }
 assert.ok(new Set(results.map(x=>[...new Set(x.cards.filter(c=>c.kind==='pokemon').map(c=>c.name))].sort().join('|'))).size>=3);
 assert.ok(new Set(results.flatMap(x=>x.cards.filter(c=>c.kind==='trainer').map(c=>c.name))).size>=30);
 assert.deepEqual(B.buildDeck(rows,{style:'random',types:['Fairy'],theme:'any',sets:B.SET_IDS,randomSeed:123}),results[0].r);
});
test('explicit retained targetless Mega Signal remains legal but is labelled unsupported',()=>{
 const r=B.buildDeck(rows,{style:'competitive',sets:['sv4pt5','me1'],focusCardId:'sv4pt5-242',cards:['me1-121'],basicOnly:true,types:['Water'],randomSeed:17});assert.ok(r.ok,r.errors.join('; '));assert.ok(r.cards.includes('me1-121'));assert.ok(!r.cards.map(card).some(c=>c.megaEvolutionEx));assert.ok(r.selectionReport.entries.find(e=>e.cardId==='me1-121').reasons.some(x=>x.role==='unsupported'));
});
