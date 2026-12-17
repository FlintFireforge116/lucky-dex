'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),S=require(A+'tcg-deck-synergy'),E=require(A+'tcgp-battle-effects'),M=require(A+'snap99-collection');
const oak='SNAP99-discovery',card=C.cardById(oak),s1='SNAP99-sign-1',s2='SNAP99-sign-2',c1='SNAP99-cosmic-1',c2='SNAP99-cosmic-2',ordinary='SNAP99-whirlpool';
const score=ids=>S.trainerScore(card,S.context(ids.map(C.cardById),['Water']));
const signs=ids=>new Set(ids.map(cardId=>E.snap99SignNumber({cardId})).filter(Boolean));
const owned=M.hydrate().cards.map(c=>({...c,count:4})),rows=C.projectOwnedCards(owned);
const build=(style,options={},pool=rows)=>B.buildDeck(pool,{sets:['SNAP99'],types:['Water'],style,randomSeed:17,...options});
for(const [label,ids] of [['no Stadium',[]],['one Sign',[s1]],['duplicate copies',[s1,s1]],['alternate art of same Sign',[s1,c1]],['ordinary Stadium plus Sign',[ordinary,s1]],['ordinary Stadiums',[ordinary,'SNAP99-lava']]])test('Discovery rejected: '+label,()=>a.equal(score(ids),-Infinity));
for(const [label,ids] of [['two regular Signs',[s1,s2]],['regular and different Cosmic',[s1,c2]],['two distinct Cosmics',[c1,c2]]])test('Discovery eligible: '+label,()=>a.ok(Number.isFinite(score(ids))));
for(const style of ['competitive','random']){
 test(style+': owning more signs is not enough; no orphan auto-inclusions',()=>{for(const pool of [rows,rows.filter(r=>!E.snap99SignNumber({cardId:r.gameplayId})||E.snap99SignNumber({cardId:r.gameplayId})===1)]){const d=build(style,{},pool);a.ok(d.ok,d.errors?.join(';'));if(d.cards.includes(oak))a.ok(signs(d.cards).size>=2);a.ok(C.validateDeck(d.cards,{owned}).ok);}});
 test(style+' retained distinct Sign pair makes Discovery selectable',()=>{const d=build(style,{cards:[s1,c2]});a.ok(d.ok,d.errors?.join(';'));a.ok(d.cards.includes(s1));a.ok(d.cards.includes(c2));a.ok(d.cards.includes(oak));a.ok(C.validateDeck(d.cards,{owned}).ok);});
 test(style+' manual Oak retained but no extra dead copies added',()=>{const pool=rows.filter(r=>!E.snap99SignNumber({cardId:r.gameplayId}));const d=build(style,{cards:[oak]},pool);a.ok(d.ok,d.errors?.join(';'));a.equal(d.cards.filter(id=>id===oak).length,1);a.equal(signs(d.cards).size,0);a.ok(C.validateDeck(d.cards,{owned}).ok);});
}
