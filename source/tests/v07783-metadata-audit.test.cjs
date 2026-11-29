'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),A=require('../scripts/audit-deck-metadata.cjs');
const card=C.cardById,mon=(name)=>C.CARDS.find(c=>c.name===name&&c.kind==='pokemon'&&c.battleEnabled);
test('catalogue inventory covers every eligible print, not just a sample or unique name',()=>{
 const {summary,rows}=A.inspect(),expected=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false);
 assert.equal(rows.length,expected.length);assert.equal(new Set(rows.map(r=>r.id)).size,expected.length);assert.deepEqual(rows.map(r=>r.id),expected.map(c=>c.id));
 assert.equal(summary.totals.eligible+summary.totals.excluded,C.CARDS.length);assert.equal(summary.totals.pokemon+summary.totals.trainer+summary.totals.energy,expected.length);
 assert.deepEqual(summary,require('../docs/CLASSIC_DECK_METADATA_AUDIT.json'));
 assert.ok(rows.find(r=>r.id==='gym1-108').ownerRequirement);assert.ok(rows.find(r=>r.id==='base1-87').gaps.includes('nontrivial-no-specialist-route'));
});
test('all audited owner-restricted Trainer prints reject unrelated Pokémon, regardless of matching Energy',()=>{
 const trainers=C.CARDS.filter(c=>c.battleEnabled&&S.ownerRequirement(c));assert.ok(trainers.length>=24);
 for(const t of trainers)assert.equal(S.trainerScore(t,S.context([card('base1-58'),card('base1-46')],['Water','Fire','Psychic','Lightning','Fighting','Grass'])), -Infinity,t.id);
});
test('owner search, damage and retreat support recognise correct matching Pokémon across artwork',()=>{
 for(const id of ['gym1-18','gym1-102','gym1-108']){const t=card(id);assert.ok(Number.isFinite(S.trainerScore(t,S.context([mon("Misty's Staryu")],['Water']))),id);}
 assert.ok(Number.isFinite(S.trainerScore(card('gym1-106'),S.context([mon("Brock's Onix")],['Fighting']))));
 assert.deepEqual(S.metadata(card('gym2-101')).roles,['energy-protection']);
});
test('Giovanni evolution support requires actual evolving line; Sabrina requires two recipients',()=>{
 const score=(id,mons,e=['Psychic'])=>S.trainerScore(card(id),S.context(mons,e));
 assert.equal(score('gym2-18',[card('gym2-24')]),-Infinity);
 assert.ok(Number.isFinite(score('gym2-18',[card('gym2-5'),card('gym2-73')],['Water'])));
 assert.equal(score('gym2-123',[card('gym2-5')],['Water']),-Infinity);
 const sab=mon("Sabrina's Abra");assert.ok(sab);assert.equal(score('gym2-20',[sab]),-Infinity);assert.ok(Number.isFinite(score('gym2-20',[sab,sab])));
 const bl=mon("Blaine's Moltres");assert.equal(score('gym2-17',[bl],['Water']),-Infinity);assert.ok(Number.isFinite(score('gym2-17',[bl],['Fire'])));
});
test('new Classic theme survives shared context normalization',()=>{
 for(const theme of ['spread','energy-denial','mill','hand-disruption','attack-copy'])assert.equal(S.context([],[],theme).theme,theme);
 assert.equal(S.context([],[],'unknown').theme,'any');assert.equal(S.trainerScore(null,S.context()),-Infinity);
});

test('actual Classic generation respects owner restrictions and can still discover a matching Gym Trainer',()=>{
 const B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),sets=['base1','gym1','gym2'];
 const inventory=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 for(const focusCardId of ['base1-2','gym1-90']){
  const r=B.buildDeck(inventory,{sets,types:['Water'],focusCardId,style:'competitive',randomSeed:17});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);
  const selected=r.cards.map(card),ctx=S.context(selected,r.energyTypes),owned=selected.filter(c=>S.ownerRequirement(c));
  for(const t of owned)assert.ok(Number.isFinite(S.trainerScore(t,ctx)),t.id);
  if(focusCardId==='gym1-90')assert.ok(owned.some(c=>c.name==='Misty'));
 }
});
