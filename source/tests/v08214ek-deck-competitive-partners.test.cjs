'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),D=require(A+'tcg-classic-decks');
const c=C.cardById,rows=C.CARDS.filter(x=>x.battleEnabled&&x.deckEligible!==false&&!x.basicEnergy).map(x=>({gameplayId:x.id,quantity:4}));
const profile=(id,anchor,types,roster=[],line=[anchor])=>B.competitivePartnerProfile(c(id),c(anchor),line.map(c),types,roster.map(c));
test('early affordable single-Prize reserve outranks the expensive three-Prize standalone option',()=>{
 const early=profile('xy11-80','sm8-136',['Fairy']),tag=profile('sm10-130','sm8-136',['Fairy']);
 assert.equal(early.early,true);assert.equal(early.prizes,1);assert.equal(tag.prizes,3);assert.ok(early.score>tag.score);
 assert.equal(profile('xy11-80','sm8-136',['Water']).early,false);
 assert.ok(profile('xy11-80','sm8-136',['Fairy'],['xy11-80']).score<early.score);
});
test('team-support scoring requires the actual beneficiary, not just a powerful helper',()=>{
 const supported=profile('sv8-21','base1-4',['Fire']),wrong=profile('sv8-21','base1-46',['Fighting']);
 assert.ok(supported.role>0);assert.equal(wrong.role,0);
});
test('seeded broad Competitive Fairy decks keep the core, diversify backups, and validate',()=>{
 const opts={style:'competitive',theme:'any',types:['Fairy'],requireSelectedTypes:true};
 const decks=[17,1701,1013904242].map(randomSeed=>B.buildDeck(rows,{...opts,randomSeed}));
 for(const r of decks){assert.ok(r.ok,r.errors?.join(';'));assert.ok(r.cards.includes(r.focusCardId));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.deepEqual(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes,[]);}
 assert.ok(decks[0].cards.some(id=>c(id).name==='Mimikyu'));assert.ok(decks[1].cards.some(id=>c(id).name==='Klefki'));assert.ok(decks[2].cards.some(id=>c(id).name==='Diancie'));
 assert.deepEqual(B.buildDeck(rows,{...opts,randomSeed:17}),decks[0]);
});
test('recorded matched evidence retains the same featured print and independent audit results',()=>{
 const e=require('../docs/CLASSIC_DECK_COMPETITIVE_PARTNERS_v0.69.1214ek.json');
 assert.equal(e.baseline.length,16);assert.equal(e.candidate.length,16);
 const before=new Map(e.baseline.map(r=>[r.case.id,r]));
 for(const r of e.candidate){assert.ok(r.generated);assert.equal(r.issues.length,0);assert.equal(r.anchorId,before.get(r.case.id).anchorId);}
 assert.equal(e.heldout.length,15);assert.ok(e.heldout.every(r=>r.generated&&!r.issues.length));
});
