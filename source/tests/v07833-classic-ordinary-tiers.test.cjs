'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data.js'),O=require(A+'tcg-classic-opponents.js'),U=require(A+'tcgp-battle-ui.js')._test;
test('Drampa V and conventional EX/ex/GX/V are upper-tier only, including support slots',()=>{
 for(const id of ['swsh9-128','xy10-54','sv3pt5-183','sm6-20','swshp-SWSH223']){const p=C.cardById(id);assert.ok(p,id);assert.ok(C.prizeValue(p)>1,id);for(const tier of ['Beginner','Intermediate']){assert.equal(O.allowedForDifficulty(p,tier),false,id);assert.ok(U.classicOpponentStartError({ok:true,cards:['base1-58',id],deckDifficulty:tier,tacticalDifficulty:'Expert'},{difficulty:tier}));}for(const tier of ['Advanced','Expert'])assert.ok(O.allowedForDifficulty(p,tier),id);}
});
test('both lower tiers exclude every multi-Prize eligible Pokémon and preserve ordinary evolution variety',()=>{
 for(const p of C.CARDS.filter(p=>p.kind==='pokemon'&&p.battleEnabled&&p.deckEligible!==false)){if(C.prizeValue(p)>1)for(const tier of ['Beginner','Intermediate'])assert.equal(O.allowedForDifficulty(p,tier),false,p.id);}
 for(const id of ['base1-58','base1-4','neo1-11'])assert.ok(O.allowedForDifficulty(C.cardById(id),'Intermediate'),id);
 assert.equal(O.deckPolicy('Beginner').preferBasics,true);assert.equal(O.deckPolicy('Intermediate').preferBasics,false);
});
test('Intermediate rarity restriction cannot rescue a multi-Prize opponent',()=>{const r=O.generate({difficulty:'Intermediate',type:'Colorless',sets:['swsh9'],rarityFocus:'ultra',basicOnly:true,seed:11});if(r.ok){assert.ok(C.validateDeck(r.cards).ok);assert.ok(O.deckMatchesDifficulty(r.cards,'Intermediate'));assert.ok(r.cards.every(id=>C.cardById(id).kind!=='pokemon'||C.prizeValue(C.cardById(id))===1));}else assert.match(r.error,/Intermediate/);});
