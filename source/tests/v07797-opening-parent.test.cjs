'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
const card=id=>C.cardById(id),rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={theme:'any',style:'competitive',randomSeed:17};
test('opening parent score values actual Basic setup and HP over the historical tie',()=>{
 assert.ok(B.openingParentScore(card('swsh4-116'),['Metal'])>B.openingParentScore(card('ex5-28'),['Metal']));
 assert.ok(B.openingParentScore(card('swsh4-116'),['Metal'])>B.openingParentScore(card('sv5-113'),['Metal']));
 assert.ok(B.openingParentScore(card('sm5-80'),['Metal'])>B.openingParentScore(card('ecard2-52'),['Metal']));
});
test('setup reward requires payable attack rather than off-type attack text',()=>{
 const b=card('swsh4-116');assert.ok(B.openingParentScore(b,['Metal'])>B.openingParentScore(b,['Fire']));
 const weak={hp:50,retreat:1,abilities:[],attacks:[{cost:'C',damage:10,effect:{type:'noop'}}]};
 const strong={...weak,hp:70,attacks:[{cost:'C',damage:0,effect:{type:'searchChosen',filter:{kind:'energy'}}}]};
 // Energy search receives no Basic setup bonus.
 assert.equal(B.openingParentScore(strong,['Metal']),34);
 assert.ok(B.openingParentScore({...weak,attacks:[{cost:'C',damage:0,effect:{type:'benchFromDeck',filter:{kind:'pokemon',stage:'Basic'}}}]},['Metal'])>B.openingParentScore(strong,['Metal']));
});
test('automatic competitive deck improves Basic parents while preserving exact main and engine',()=>{
 const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.focusCardId,'sv5-178');assert.equal(r.cards.filter(id=>id==='swsh4-116').length,4);assert.equal(r.cards.filter(id=>id==='sm5-80').length,3);assert.ok(r.cards.includes('sm5-83'));assert.ok(r.cards.includes('ex5-21'));assert.ok(r.cards.includes('ecard2-22'));assert.deepEqual(r.energyTypes,['Metal']);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);
});
test('unowned improved parents are never inserted',()=>{
 const inv=rows.filter(r=>!['swsh4-116','sm5-80'].includes(r.gameplayId));const r=B.buildDeck(inv,opts);assert.ok(r.ok,r.errors?.join('; '));assert.ok(!r.cards.includes('swsh4-116'));assert.ok(!r.cards.includes('sm5-80'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);
});
test('exact focused pre-evolution print remains selected',()=>{
 const r=B.buildDeck(rows,{...opts,focusCardId:'ex5-28',types:['Metal']});assert.ok(r.ok,r.errors?.join('; '));assert.ok(r.cards.includes('ex5-28'));assert.equal(r.focusCardId,'ex5-28');assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);
});
test('external familyLine stays unchanged for legacy and specialist callers',()=>{
 const cards=['ex5-28','swsh4-116','ex5-21','sv5-178'].map(card);assert.deepEqual(B.familyLine(card('sv5-178'),cards).map(c=>c.id),['ex5-28','ex5-21','sv5-178']);
});
