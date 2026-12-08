'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),F=require(A+'tcgp-battle-effects'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const card=C.cardById,base='base1-58',ctx=ids=>S.context(ids.map(card),['Lightning']),score=(id,ids)=>S.trainerScore(card(id),ctx(ids));
const groups=[
 ['Lisia',['sm5-58','sm5-120','sm5-136'],['base1-71']],
 ['Tag Call',['sm12-189','sm12-193','sm9-33'],['sm5-58','base1-71']],
 ['TM Machine',['sv4-178'],['sv10-176','base1-71']],
 ["Team Rocket's Transceiver",['sv10-176','sv10-171'],['sm11-202','base1-71']],
 ['Traveling Salesman',['sv4-178'],['base1-71']],
 ['Department Store Girl',['sv4-178'],['base1-71']],
 ['Treasure Tracker',['sv4-178'],['base1-71']],
 ['Adventure Bag',['sv4-178'],['base1-71']]
];
for(const [name,yes,no] of groups)test(`${name}: every enabled print uses real physical search targets`,()=>{
 const prints=C.CARDS.filter(c=>c.name===name&&c.battleEnabled&&c.effect?.type==='searchChosen');assert.ok(prints.length);
 for(const t of prints){assert.deepEqual(S.trainerTargetRequirement(t)?.selectionFilter,t.effect.filter);assert.equal(score(t.id,[base,t.id,t.id]),-Infinity);for(const id of yes){assert.ok(F.matchesFilter(card(id),t.effect.filter),id);assert.ok(Number.isFinite(score(t.id,[base,id])),id);}for(const id of no)assert.equal(score(t.id,[base,id]),-Infinity,id);assert.ok(S.report([base,t.id].map(card),['Lightning']).dead.includes(name));}
});
test('Mega Signal shared target contract preserves modern Mega-only matching',()=>{for(const t of C.CARDS.filter(c=>c.name==='Mega Signal'&&c.battleEnabled)){assert.deepEqual(S.trainerTargetRequirement(t)?.selectionFilter,t.effect.filter);assert.equal(score(t.id,[base]),-Infinity);const mega=C.CARDS.find(c=>c.battleEnabled&&c.megaEvolutionEx);assert.ok(Number.isFinite(score(t.id,[base,mega.id])));}});
test('restricted searches are not automatically added to targetless inventory; retained cards stay legal and warned',()=>{
 const restricted=new Set(groups.map(g=>g[0]));const sets=['base1','sm7','sm12','sv10'];const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy&&(c.kind==='pokemon'?c.id===base:c.kind==='trainer'&&(!c.prismStar&&!c.tags?.includes('tag-team')&&c.trainerType!=='Tool'&&(!c.name.includes('Team Rocket')||restricted.has(c.name))))).map(c=>({gameplayId:c.id,quantity:4}));
 for(const style of ['random','competitive']){const opts={style,sets,focusCardId:base,types:['Lightning'],randomSeed:44,basicOnly:true};const r=B.buildDeck(rows,opts);assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(!r.cards.some(id=>restricted.has(card(id).name)));const retained=B.buildDeck(rows,{...opts,cards:['sm7-137','sm12-206','sv10-181','sv10-178']});assert.ok(retained.ok,retained.errors.join('; '));assert.ok(D.validateDraft(retained.cards,rows,{requireFull:true}).ok);for(const id of ['sm7-137','sm12-206','sv10-181','sv10-178']){assert.ok(retained.cards.includes(id));assert.ok(retained.plan.dead.includes(card(id).name));}}
});
