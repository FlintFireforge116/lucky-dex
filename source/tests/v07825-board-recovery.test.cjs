'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,route=id=>S.preservationRoutes(c(id))[0],score=(id,ids)=>S.trainerScore(c(id),S.context(ids.map(c),['Grass','Water','Lightning']));
test('shared board return hook distinguishes V/GX restrictions and attachment destinations',()=>{
 assert.equal(route('swsh2-165').excludeVAndGX,true);assert.deepEqual(route('swsh2-165'),route('swsh2-207'));
 for(const id of ['sv4-171','sv4-240','sv4-257']){assert.equal(route(id).excludeVAndGX,undefined);assert.equal(route(id).attachments,'discard');}
 assert.equal(route('sv6-162').attachments,'hand');assert.equal(route('base1-78').basicOnlyReturn,true);assert.deepEqual(route('base1-78'),route('base6-104'));
 assert.equal(score('swsh2-165',['swsh2-49','swsh2-49']),-Infinity);
 assert.ok(score('sv6-162',['swsh2-49','swsh2-49'])>score('sv6-162',['swsh2-49']));
 assert.ok(score('sv6-162',['swsh2-49','swsh2-49'])>score('sv4-171',['swsh2-49','swsh2-49']));
});
test('evolution replay is conditional on a real parent and executable evolution trigger',()=>{
 const ledian=c('sv7-3'),parent=C.CARDS.find(p=>p.name===ledian.evolvesFrom&&p.stage==='Basic'&&p.battleEnabled&&p.deckEligible!==false);assert.ok(parent);
 const line=[parent.id,ledian.id,'base1-58'];
 assert.ok(score('xy10-95',line)>score('xy10-95',['swsh2-20','swsh2-22','base1-58']));
 assert.ok(score('xy10-95',line)>score('xy10-95',[ledian.id,'base1-58']));
 assert.equal(route('xy10-95').blocksSameTurn,true);assert.deepEqual(route('xy10-95'),route('xy12-76'));
 assert.equal(route('sm10-166').destination,'deck');assert.equal(route('sm10-166').blocksSameTurn,true);
 assert.ok(score('xy10-95',line)>score('sm10-166',line));
});
test('recovery routes do not invent attachments, prizes or large HP targets',()=>{
 assert.equal(route('bw6-115').topOnly,true);assert.equal(route('bw6-115').attachments,'discard');assert.equal(route('bw6-115').trigger,'opponentAttack');
 assert.equal(route('swsh7-154').maxHp,90);assert.deepEqual(route('swsh7-154'),route('swsh12pt5-142'));
 assert.ok(score('swsh7-154',['base1-58','base1-58'])>score('swsh7-154',['base1-58']));
 assert.ok(!S.metadata(c('sv6-162')).roles.includes('retreat'));
});
test('new annotations are Classic-only, guarded by executable descriptors',()=>{
 for(const id of ['swsh2-165','sv6-162','xy10-95','sm10-166','bw6-115','swsh7-154']){
  assert.deepEqual(S.preservationRoutes({...c(id),battleFormat:'pocket'}),[]);assert.deepEqual(S.preservationRoutes({...c(id),effect:{type:'noop'}}),[]);
 }
});
