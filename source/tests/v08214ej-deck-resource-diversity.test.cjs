'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),R=require('../scripts/review-classic-deck-diversity.cjs');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const opts={style:'random',theme:'any',types:['Water'],requireSelectedTypes:true};
test('broad fresh Random Water engines remain valid, use diverse real suppliers/outlets, and repeat by seed',()=>{
 const sourceNames=new Set(),outletNames=new Set();let engines=0;let first;
 for(const seed of [17,93,1701,2654435769]){const r=B.buildDeck(rows,{...opts,randomSeed:seed});assert.ok(r.ok,r.errors?.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.cards.includes(r.focusCardId));assert.deepEqual(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);const cards=r.cards.map(C.cardById),ctx=S.context(cards,r.energyTypes);for(const c of cards.filter(S.trainerResourceRequirement)){const p=S.trainerResourcePlan(c,ctx);assert.ok(p,c.name);assert.ok(p.sources.length);if(p.source==='discard')assert.ok(p.outlets.length);for(const id of p.sources)sourceNames.add(C.cardById(id).name);for(const id of p.outlets)outletNames.add(C.cardById(id).name);engines++;}if(seed===17)first=r;}
 assert.ok(engines>=4);assert.ok(sourceNames.size>=2||outletNames.size>=2);assert.deepEqual(B.buildDeck(rows,{...opts,randomSeed:17}),first);
});
test('overlap counts duplicate slots and ignores deck order',()=>{assert.equal(R.overlap(new Map([['a',2],['b',1]]),new Map([['a',1],['c',2]])),1/3);assert.equal(R.overlap(new Map(),new Map()),null);});
test('review groups styles independently, rejects repeated fixture IDs and retains failures',()=>{const r={case:{id:'a',mode:'player',style:'random',scope:'all',theme:'any',types:['Water']},generated:false};const b={...r,case:{...r.case,id:'b',style:'competitive'}};assert.equal(R.review([r,b]).length,2);assert.equal(R.review([r])[0].failed,1);assert.throws(()=>R.review([r,r]),/duplicate/);});
