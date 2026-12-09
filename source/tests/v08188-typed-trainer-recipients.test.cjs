'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById,dragon='sm5-99',fighting='sm6-62';
const groups=[
 ['Grant',['swsh10-144','swsh10-185','swsh10-203','swsh12pt5gg-GG62'],'Fighting',fighting],
 ['Bea',['swsh4-147','swsh4-180','swsh4-193','swsh12pt5-123','swsh10tg-TG25'],'Fighting',fighting],
 ['Switch Raft',['sm75-62','sm75-77'],'Water','base1-63'],
 ["Cheren's Care",['swsh9-134','swsh9-168','swsh9-177','swsh12pt5gg-GG58'],'Colorless','base1-3'],
 ["Clemont's Quick Wit",['sv8-167','sv8-229','sv8-243'],'Lightning','base1-16'],
 ["N's Resolve",['sm12-200','sm12-232'],'Dragon',dragon]
];
for(const [name,ids,type,recipient] of groups)for(const id of ids)test(`${name} ${id}: real Pokémon recipient, not Zone or attack cost`,()=>{
 const t=c(id),p=c(recipient),wrong=c(type==='Dragon'?fighting:dragon);assert.equal(t.name,name);assert.ok(p.types.includes(type),recipient);
 assert.equal(S.trainerScore(t,S.context([wrong],[type])),-Infinity);
 assert.ok(Number.isFinite(S.trainerScore(t,S.context([p],['Psychic']))));
 assert.ok(Number.isFinite(S.trainerScore(t,S.context([wrong,p],['Fire']))));
 assert.ok(S.report([t,wrong],[type]).dead.includes(name));
 assert.ok(!S.report([t,p],['Psychic']).dead.includes(name));
});
const commons=['base1-71','base1-88','base1-91','base1-90','base1-86','base1-87','base1-93','base1-79','base1-81','base1-85'];
const grants=groups[0][1],bea=groups[1][1];
function rowsFor(ids){return [...new Set(ids)].map(gameplayId=>({gameplayId,quantity:4}));}
for(const style of ['random','competitive'])for(const seed of [17,188,501])test(`${style} seed ${seed}: Dragon Garchomp with Fighting Energy excludes Grant and Bea`,()=>{
 const rows=rowsFor(['sm5-97','sm5-98',dragon,...commons,...grants,...bea]);
 const r=B.buildDeck(rows,{focusCardId:dragon,types:['Dragon'],style,randomSeed:seed});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.energyTypes.includes('Fighting'));assert.ok(r.cards.filter(id=>c(id).kind==='pokemon').every(id=>!c(id).types.includes('Fighting')));assert.ok(!r.cards.some(id=>grants.includes(id)||bea.includes(id)));
});
for(const style of ['random','competitive'])test(`${style}: retained Grant remains legal and flagged in off-type Garchomp`,()=>{
 const rows=rowsFor(['sm5-97','sm5-98',dragon,...commons,...grants]);const r=B.buildDeck(rows,{focusCardId:dragon,types:['Dragon'],style,randomSeed:17,cards:[grants[0]]});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.equal(r.cards.filter(id=>grants.includes(id)).length,1);assert.ok(r.plan.dead.includes('Grant'));assert.ok(r.selectionReport.entries.find(e=>e.cardId===grants[0]).reasons.some(x=>x.role==='unsupported'));
});
for(const style of ['random','competitive'])test(`${style}: Fighting Garchomp still receives Grant`,()=>{
 const rows=rowsFor(['sm6-60','sm6-61',fighting,...commons,...grants]);const r=B.buildDeck(rows,{focusCardId:fighting,types:['Fighting'],style,randomSeed:17});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.cards.some(id=>grants.includes(id)));assert.ok(!r.plan.dead.includes('Grant'));
});
test('Energy-specific resource search still uses actual Energy supply, not Pokémon colour',()=>{
 const t=c('swsh4-157'),p=c('base1-58');assert.ok(Number.isFinite(S.trainerScore(t,S.context([p],['Water']))));assert.equal(S.trainerScore(t,S.context([p],['Lightning'])),-Infinity);
});
