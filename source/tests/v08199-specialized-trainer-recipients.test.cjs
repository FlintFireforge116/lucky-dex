'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById, ctx=(ids,types)=>S.context(ids.map(c),types), score=(id,ids,types)=>S.trainerScore(c(id),ctx(ids,types));
const groups=[
 ['Great Potion',['sm11-198'],'sm1-35','base1-58',['Water']],
 ['Dragon Elixir',['sv8-172'],'sm5-99','base1-58',['Fighting']],
 ["Wally's Compassion",['me1-132','me1-176','me1-186'],'me1-22','base1-58',['Fire']],
 ['Jacinthe',['me3-75','me3-110','me3-122'],'base1-10','base1-58',['Psychic']],
 ["Rosa's Encouragement",['me3-84','me3-114','me3-123'],'base1-1','base1-58',['Psychic']],
 ['Philippe',['me4-79','me4-110'],'neo1-13','base1-58',['Metal']]
];
for(const [name,ids,good,bad,energy] of groups)for(const id of ids)test(`${name} ${id}: actual own recipient, not Energy Zone or general role`,()=>{
 assert.equal(c(id).name,name);assert.equal(score(id,[bad],energy),-Infinity);
 assert.ok(Number.isFinite(score(id,[good],energy)));assert.ok(Number.isFinite(score(id,[good,bad],energy)));
 assert.ok(S.report([c(id),c(bad)],energy).dead.includes(name));assert.ok(!S.report([c(id),c(good)],energy).dead.includes(name));
});
test('typed healing is not a requirement for matching attached Energy',()=>{assert.ok(Number.isFinite(score('me3-75',['base1-10'],['Water'])));assert.ok(Number.isFinite(score('sv8-172',['sm5-99'],['Fighting'])));});
test('discard attachment needs a real matching Basic Energy source as well as a recipient',()=>{assert.equal(score('me4-79',['neo1-13'],['Water']),-Infinity);assert.equal(score('me3-84',['base1-1'],[]),-Infinity);assert.ok(Number.isFinite(score('me4-79',['neo1-13','neo1-19'],['Metal'])));});
const commons=['base1-71','base1-88','base1-91','base1-90','base1-86','base1-87','base1-93','base1-79','base1-81','base1-85'];
const special=groups.flatMap(g=>g[1]);const rowsFor=ids=>[...new Set(ids)].map(gameplayId=>({gameplayId,quantity:4}));
for(const style of ['random','competitive'])for(const seed of [17,501])test(`${style} ${seed}: ordinary Basic deck excludes specialized Trainers`,()=>{const rows=rowsFor(['base1-58',...commons,...special]);const r=B.buildDeck(rows,{focusCardId:'base1-58',types:['Lightning'],basicOnly:true,style,randomSeed:seed});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(!r.cards.some(id=>special.includes(id)),r.cards.filter(id=>special.includes(id)).join(','));});
for(const style of ['random','competitive'])test(`${style}: retained Great Potion is legal and reported unsupported`,()=>{const rows=rowsFor(['base1-58',...commons,...special]);const r=B.buildDeck(rows,{focusCardId:'base1-58',types:['Lightning'],basicOnly:true,style,randomSeed:17,cards:['sm11-198']});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.equal(r.cards.filter(id=>id==='sm11-198').length,1);assert.ok(r.plan.dead.includes('Great Potion'));});
for(const [focus,type,t] of [['sm1-35','Water','sm11-198'],['base1-10','Psychic','me3-75'],['neo1-13','Metal','me4-79']])for(const style of ['random','competitive'])test(`${style}: ${c(t).name} remains useful with ${c(focus).name}`,()=>{const rows=rowsFor([focus,...commons,t]);const r=B.buildDeck(rows,{focusCardId:focus,types:[type],style,randomSeed:17});assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);assert.ok(r.cards.includes(t));assert.ok(!r.plan.dead.includes(c(t).name));});
test('unrestricted and attached-Energy healing keep existing scoring semantics',()=>{assert.ok(Number.isFinite(score('base1-85',['base1-58'],['Lightning'])));assert.ok(Number.isFinite(score('sm3-117',['base1-58'],['Water'])));assert.equal(score('sm3-117',['base1-58'],['Lightning']),-Infinity);assert.ok(Number.isFinite(score('sm5-124',['base1-58'],['Grass'])));assert.equal(score('sm5-124',['base1-58'],['Lightning']),-Infinity);});
