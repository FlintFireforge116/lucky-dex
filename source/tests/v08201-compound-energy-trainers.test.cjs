'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks');
const c=C.cardById,score=(id,ids,energy)=>S.trainerScore(c(id),S.context(ids.map(c),energy));
const groups=[
 ['Magma Basin',['swsh9-144','swsh9-185'],'base1-28','base1-58','Fire','base1-98'],
 ["Janine's Secret Art",['sv6pt5-59','sv6pt5-88','sv8pt5-112','sv8pt5-173'],'neo1-24','base1-58','Darkness','sve-7'],
 ['Turbo Patch',['swsh3-172','swsh3-200'],'base1-58','sm1-35','Lightning','base1-100'],
 ['Team Aqua Admin',['dc1-25'],'ex4-3','dc1-1','Water','base1-102'],
 ["Misty's Vitality",['me5-80','me5-111'],'base1-58',null,'Water','base1-102']
];
for(const [name,ids,good,bad,type,physical] of groups)for(const id of ids)test(`${name} ${id}: independent recipient and Basic source`,()=>{
 a.equal(c(id).name,name);if(bad)a.equal(score(id,[bad],[type]),-Infinity);
 a.equal(score(id,[good],[]),-Infinity);if(['Fire','Darkness'].includes(type)||name==="Misty's Vitality")a.equal(score(id,[good],['Psychic']),-Infinity);
 a.ok(Number.isFinite(score(id,[good],[type])));a.ok(c(physical)?.basicEnergy);a.ok(Number.isFinite(score(id,[good,physical],[])));
});
test('Turbo Patch excludes GX and evolutions but permits modern Basic ex',()=>{a.equal(score('swsh3-172',['base1-2'],['Water']),-Infinity);a.ok(Number.isFinite(score('swsh3-172',['sv1-244'],['Lightning'])));});
test('Janine can target one Darkness Pokémon; Misty can attach Water to an off-type Pokémon',()=>{a.ok(Number.isFinite(score('sv6pt5-59',['neo1-24'],['Darkness'])));a.ok(Number.isFinite(score('me5-80',['base1-58'],['Water'])));});
test('Mela retains independent draw route',()=>a.ok(Number.isFinite(score('sv4-167',['base1-58'],['Fire']))));
const common=['base1-71','base1-88','base1-91','base1-90','base1-86','base1-87','base1-93','base1-79','base1-81','base1-85'];
const badIds=groups.filter(g=>g[0]!=='Turbo Patch').flatMap(g=>g[1]);const rows=[...new Set(['base1-58',...common,...badIds])].map(gameplayId=>({gameplayId,quantity:4}));
for(const style of ['random','competitive'])test(`${style} excludes incompatible acceleration and preserves manual legality`,()=>{const opts={style,focusCardId:'base1-58',types:['Lightning'],basicOnly:true,randomSeed:17};const r=B.buildDeck(rows,opts);a.ok(r.ok,r.errors.join(';'));a.ok(!r.cards.some(id=>badIds.includes(id)),r.cards.filter(id=>badIds.includes(id)).join(','));const kept=B.buildDeck(rows,{...opts,cards:['sv6pt5-59']});a.ok(kept.ok,kept.errors.join(';'));a.ok(D.validateDraft(kept.cards,rows,{requireFull:true}).ok);a.ok(kept.plan.dead.includes("Janine's Secret Art"));});
for(const [focus,type,id] of [['neo1-24','Darkness','sv6pt5-59'],['base1-28','Fire','swsh9-144'],['base1-58','Lightning','swsh3-172']])for(const style of ['random','competitive'])test(`${style}: ${c(id).name} remains selectable with a real recipient`,()=>{const rows=[focus,...common,id].map(gameplayId=>({gameplayId,quantity:4}));const r=B.buildDeck(rows,{style,focusCardId:focus,types:[type],basicOnly:true,randomSeed:17});a.ok(r.ok,r.errors.join(';'));a.ok(r.cards.includes(id));a.ok(!r.plan.dead.includes(c(id).name));});
