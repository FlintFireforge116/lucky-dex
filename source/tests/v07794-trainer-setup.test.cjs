'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
const card=id=>C.cardById(id),mons=['base1-46','base1-24','base1-4'].map(card);
const profile=id=>B.trainerSetupProfile(card(id),mons);
test('early setup distinguishes Basic search, evolution search and Energy-only supply',()=>{
 assert.equal(profile('sm1-123').basic,1);assert.equal(profile('sm1-123').evolved,0);
 assert.equal(profile('swsh1-163').basic,0);assert.equal(profile('swsh1-163').evolved,1);
 assert.deepEqual(profile('sm6-109'),{draw:0,basic:0,evolved:0});
 assert.deepEqual(profile('ex7-84'),{draw:0,basic:0,evolved:0});
});
test('draw reliability distinguishes simple draw, costly resets and KO-triggered draw',()=>{
 assert.equal(profile('base1-91').draw,1);assert.equal(profile('base1-88').draw,0.35);
 assert.equal(profile('sv6-165').draw,0.15);assert.equal(profile('swsh3-159').draw,0.35);
 assert.equal(profile('sm7-148').draw,0.65);
});
test('coin search and turn-restricted search do not masquerade as reliable setup',()=>{
 assert.equal(profile('base2-64').basic,0.35);assert.equal(profile('swsh8-225').basic,0.35);
 assert.equal(profile('base1-71').basic,0.65);
});
test('typed and stage-limited search needs actual matching recipients',()=>{
 assert.equal(profile('swsh6-140').basic,0);
 assert.equal(B.trainerSetupProfile(card('swsh6-140'),[card('base1-43')]).basic,1);
 assert.equal(B.trainerSetupProfile(card('swsh1-163'),[card('base1-46')]).evolved,0);
});
test('setup audit counts physical slots once and reports distinct route strengths',()=>{
 const p=B.deckSetupProfile([...mons,card('base1-91'),card('base1-91'),card('sm1-123'),card('swsh1-163'),card('sm6-109'),card('sv6-165')]);
 assert.deepEqual(p,{draw:2.15,basic:1,evolved:1,earlySlots:4,reliableEarlySlots:3});
});
test('broad focused deck preserves anchor and legal setup; both styles deterministic',()=>{
 const sets=['base1','sm1','swsh1','swsh3','sv6','sv8'];const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 for(const style of ['competitive','random']){const opts={sets,style,types:['Fire'],focusCardId:'base1-4',randomSeed:17};const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors?.join('; '));assert.ok(r.cards.includes('base1-4'));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);const p=B.deckSetupProfile(r.cards.map(card));assert.ok(p.reliableEarlySlots>=2,JSON.stringify(p));assert.deepEqual(B.buildDeck(rows,opts),r);}
});
