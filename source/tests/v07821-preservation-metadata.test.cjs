'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,pika=c('base1-58'),snorlax=c('base2-11'),score=(id,mons,zone=[])=>S.trainerScore(c(id),S.context(mons,zone));
test('audited preservation routes cover only confirmed Classic prints',()=>{
 const prints=C.CARDS.filter(p=>p.battleEnabled&&p.deckEligible!==false&&S.preservationRoutes(p).length);assert.ok(prints.length>=14);
 for(const p of prints)assert.deepEqual(S.preservationRoutes({...p,battleFormat:'pocket'}),[]);
 for(const id of ['swsh6-194','swsh6-217'])assert.deepEqual(S.preservationRoutes(c(id)),S.preservationRoutes(c('swsh6-145')));
 assert.deepEqual(S.preservationRoutes({...c('swsh6-145'),effect:{type:'noop'}}),[]);
 assert.deepEqual(S.preservationRoutes(c('sm4-121')),S.preservationRoutes(c('sm3-128'))); // reprint hook repaired in stage 51
});
test('mixed recovery and draw recovery retain distinct timing and targets',()=>{
 assert.deepEqual(S.preservationRoutes(c('swsh6-145')),[{kind:'mixedRecovery',pokemon:2,basic:2,destination:'hand'}]);
 assert.ok(score('swsh6-145',[pika],['Lightning'])>score('swsh6-145',[pika]));
 assert.deepEqual(S.metadata(c('sv4-173')).roles,['preservation-support','draw']);
 assert.ok(!S.metadata(c('sv3-189')).roles.includes('search'));
 assert.equal(S.preservationRoutes(c('sv3-189'))[0].trigger,'koLastOpponentTurn');
});
test('Energy preservation requires two compatible slots and Heavy Baton prefers retreat four',()=>{
 for(const id of ['bw4-87','sm3-128','sv5-151']){
  assert.ok(score(id,[snorlax,pika],['Lightning'])>score(id,[snorlax],['Lightning']));
  assert.ok(score(id,[snorlax,pika],['Lightning'])>score(id,[snorlax,pika],[]));
  assert.ok(!S.metadata(c(id)).roles.includes('energy'));
 }
 assert.ok(score('sv5-151',[snorlax,pika],['Lightning'])>score('sv5-151',[pika,pika],['Lightning']));
 assert.equal(S.preservationRoutes(c('bw4-87'))[0].holder,'bench');
 assert.equal(S.preservationRoutes(c('sv5-151'))[0].basic,3);
});
test('damage-triggered effects are not reliable opening draw or unconditional damage',()=>{
 assert.equal(S.preservationRoutes(c('sv3-197'))[0].amount,40);
 assert.equal(S.preservationRoutes(c('sv6-158'))[0].activeOnly,true);
 assert.ok(!S.metadata(c('sv6-158')).roles.includes('draw'));
 assert.ok(!S.metadata(c('sv3-197')).roles.includes('damage'));
});
