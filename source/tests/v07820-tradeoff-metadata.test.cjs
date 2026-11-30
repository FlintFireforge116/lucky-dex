'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,basic=c('base1-58'),score=(id,cards,energy=[])=>S.trainerScore(c(id),S.context(cards,energy));
test('exact tradeoff routes across 12 enabled prints, including alternate artwork and no Pocket leakage',()=>{
 const prints=C.CARDS.filter(p=>p.battleEnabled&&p.deckEligible!==false&&S.tradeoffRoutes(p).length);assert.equal(prints.length,12);
 for(const p of prints){assert.deepEqual(S.tradeoffRoutes({...p,battleFormat:'pocket'}),[]);assert.deepEqual(S.metadata(p).roles,['tradeoff-support']);}
 for(const [a,b] of [['sm8-181','sm8-233'],['sm12-194','sm12-265'],['swsh4-152','swsh4-201'],['swsh11-162','swsh11-217'],['swsh11-162','swsh12pt5-135']])assert.deepEqual(S.tradeoffRoutes(c(a)),S.tradeoffRoutes(c(b)));
 assert.deepEqual(S.tradeoffRoutes({...c('ex10-83'),effect:{type:'noop'}}),[]);
});
test('Energy Root values ability-free legal recipients, not Energy acceleration',()=>{
 assert.ok(score('ex10-83',[basic])>score('ex10-83',[basic,c('base1-1')]));assert.equal(score('ex10-83',[c('base1-1')]),-Infinity);assert.equal(score('ex10-83',[c('gym1-90')]),-Infinity);
 assert.equal(S.tradeoffRoutes(c('ex10-83'))[0].suppressesAbilities,true);assert.ok(!S.metadata(c('ex10-83')).roles.includes('energy'));
});
test('Prize reduction preserves the HP tradeoff and attack-only requirement',()=>{
 for(const id of ['swsh4-152','sm12-194']){const r=S.tradeoffRoutes(c(id))[0];assert.equal(r.hp,-100);assert.equal(r.prizes,-1);assert.equal(r.attackDamageOnly,true);assert.equal(score(id,[basic]),-Infinity);}
 assert.ok(score('sm12-194',[c('sm12-1')])>score('sm12-194',[c('sm12-4')]));assert.ok(score('swsh4-152',[c('swsh4-44')])<score('bw9-107',[c('swsh4-44')]));assert.equal(S.tradeoffRoutes(c('bw9-107'))[0].attackDamageOnly,false);
 assert.equal(score('bw9-107',[basic,c('sv6-153')]),-Infinity);
});
test('Lost Zone supply credits executable payoffs including nested attack requirements, not generic Lost effects or Energy Zone',()=>{
 assert.deepEqual(S.lostPayoffThresholds(S.context([c('swsh11-50'),c('swsh11-70'),c('swsh11-163')])),[4,7,10]);
 assert.deepEqual(S.lostPayoffThresholds(S.context([c('swsh11-79'),c('sm8-55'),c('swsh11-155')])),[]);
 for(const id of ['sm8-181','swsh11-162']){assert.ok(score(id,[basic,c('swsh11-70')])>score(id,[basic]));assert.equal(score(id,[basic,c('swsh11-79')]),score(id,[basic]));assert.equal(score(id,[basic],['Psychic']),score(id,[basic]));}
 assert.ok(score('swsh11-162',[basic])>score('sm8-181',[basic]));
});
test('Perilous Jungle credits explicit opposing Poison and discounts own non-Darkness exposure',()=>{
 assert.ok(score('sv5-156',[c('base1-11')])>score('sv5-156',[basic]));
 const self={...basic,id:'synthetic-own-poison',types:['Lightning'],attacks:[{name:'Self',cost:'C',effect:{type:'status',target:'self',status:'poison'}}]};assert.equal(score('sv5-156',[self]),score('sv5-156',[basic]));
 const dark={...c('base1-11'),id:'synthetic-darkness',types:['Darkness']};assert.ok(score('sv5-156',[dark])>score('sv5-156',[c('base1-11')]));assert.equal(S.tradeoffRoutes(c('sv5-156'))[0].symmetric,true);
});
