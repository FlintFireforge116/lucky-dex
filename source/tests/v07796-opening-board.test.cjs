'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),A=require('../scripts/audit-generated-decks.cjs'),S=require('../scripts/audit-deck-battles.cjs');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const card=id=>C.cardById(id),opts={theme:'any',style:'competitive',randomSeed:17};
const quantity=(r,id)=>r.cards.filter(x=>x===id).length;
test('natural two-Basic metric counts actual opening Basics, excluding Shedinja and Fossil Trainers',()=>{
 const basic=card('base1-46'),trainer=card('base1-91');
 assert.deepEqual(B.openingBoardProfile([]),{basicSlots:0,naturalTwoBasicChance:0});
 assert.equal(B.openingBoardProfile([basic,card('swsh4-66'),card('base3-62'),trainer]).basicSlots,1);
 for(const n of [5,7]){const p=B.openingBoardProfile([...Array(n).fill(basic),...Array(30-n).fill(trainer)]);assert.equal(p.basicSlots,n);assert.ok(Math.abs(p.naturalTwoBasicChance-(n===5?0.32891246684350134:0.532475685234306))<1e-10);}
});
test('Metagross audit seed redistributes surplus evolution copies without losing existing engines',()=>{
 const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.focusCardId,'sv5-178');assert.equal(B.openingBoardProfile(r.cards.map(card)).basicSlots,7);assert.equal(r.cards.filter(id=>card(id).name==='Beldum').length,4);assert.equal(quantity(r,'ex5-21'),2);assert.equal(quantity(r,'sv5-178'),2);assert.equal(r.cards.filter(id=>card(id).name==='Magnemite').length,3);assert.equal(quantity(r,'ecard2-22'),1);assert.equal(quantity(r,'sm5-83'),1);assert.equal(quantity(r,'sv5-144'),1);assert.equal(quantity(r,'swsh1-163'),1);assert.equal(r.cards.filter(id=>card(id).kind==='trainer').length,12);assert.deepEqual(r.energyTypes,['Metal']);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.deepEqual(B.buildDeck(rows,opts),r);
});
test('explicit focus and narrow inventories preserve the selected anchor and ownership',()=>{
 const sets=['base1','sv5','sm5','swsh1'];const inv=rows.filter(r=>sets.includes(card(r.gameplayId).setId));const r=B.buildDeck(inv,{...opts,sets,focusCardId:'sv5-178',types:['Metal']});assert.ok(r.ok,r.errors?.join('; '));assert.ok(r.cards.includes('sv5-178'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);assert.ok(r.cards.every(id=>sets.includes(card(id).setId)));
});
test('already-resilient Random audit seed keeps its Basic roster and featured print',()=>{
 const r=B.buildDeck(rows,{...opts,style:'random'});assert.ok(r.ok,r.errors?.join('; '));assert.equal(r.focusCardId,'swsh45-51');assert.equal(B.openingBoardProfile(r.cards.map(card)).basicSlots,8);assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);
});
test('composition audit exposes opening profile independently of the card count summary',()=>{
 const r=A.run(A.cases().filter(s=>s.id==='all/any/competitive/17')).results[0];assert.ok(r.generated);assert.deepEqual(r.issues,[]);assert.equal(r.opening.basicSlots,r.profile.basicPokemon);assert.ok(r.opening.naturalTwoBasicChance>.5);
});
test('battle audit counts observed backup boards without treating missing observations as zero',()=>{
 const g=(n)=>({status:'finished',winnerStyle:'random',theme:'any',metrics:{competitive:{openingBoardSize:n,firstReadyOwnTurn:null,firstAttackOwnTurn:null,firstAnchorInPlayOwnTurn:null,firstAnchorAttackOwnTurn:null},random:{openingBoardSize:2,firstReadyOwnTurn:null,firstAttackOwnTurn:null,firstAnchorInPlayOwnTurn:null,firstAnchorAttackOwnTurn:null}}});const m=S.summarize([g(1),g(2),g(null)]).metrics.competitive.openingBoard;assert.deepEqual(m,{observed:2,withBackup:1,mean:1.5});
});
