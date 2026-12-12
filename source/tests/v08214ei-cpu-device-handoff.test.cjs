'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',U=require(A+'tcgp-battle-ui')._test,P=require(A+'tcgp-battle-planning'),C=require(A+'tcg-classic-battle-data');
const battle=(tier,profile='calibrated',fallback=false)=>({classicOpponent:{tacticalProfile:profile,tacticalDifficulty:tier,tacticalFallback:fallback}});
test('device result separates per-attempt, per-turn and cumulative planning time from animations',()=>{
 const html=U.tacticalDiagnosticsHtml(battle('Expert'),{attempted:4,selected:3,forced:1,fallback:1,maxMs:900,maxTurnMs:1400,totalMs:2000,requestedHorizon:5,achievedTurns:4,reasons:{'worker-timeout':1}});
 for(const re of [/max 900 ms per search/,/Mean 500 ms per attempt/,/max 1400 ms planning per turn/,/2000 ms total planning/,/not move animations/,/worker timeout: 1/])assert.match(html,re);
});
test('diagnostics distinguish intentional direct play, unavailable session and zero attempts',()=>{
 assert.match(U.tacticalDiagnosticsHtml(battle('Beginner'),null),/no speculative search by design/);
 assert.match(U.tacticalDiagnosticsHtml(battle('Advanced','calibrated',true),null),/Session unavailable/);
 const html=U.tacticalDiagnosticsHtml(battle('Advanced'),{attempted:0,maxTurnMs:0,totalMs:0});assert.match(html,/No search attempts recorded/);assert.doesNotMatch(html,/Mean|NaN|Infinity/);
 assert.equal(U.tacticalDiagnosticsHtml({classicOpponent:{}},{}),'');
});
test('unknown diagnostic reason strings never expose raw data; counts are grouped',()=>{
 const html=U.tacticalDiagnosticsHtml(battle('Advanced'),{attempted:6,reasons:{unmapped:2,'<script>secret</script>':2,constructor:1,invalid:-1,'worker-timeout':1}});
 assert.match(html,/other reason: 3/);assert.match(html,/unmapped proposal: 2/);assert.match(html,/worker timeout: 1/);assert.doesNotMatch(html,/secret|constructor|invalid: -1/);
});
test('standard Beginner does not pretend to have per-turn timing telemetry',()=>{const html=U.tacticalDiagnosticsHtml(battle('Beginner','standard'),{attempted:2,totalMs:100,maxMs:70});assert.match(html,/Mean 50 ms/);assert.doesNotMatch(html,/planning per turn/);});
test('device test factory retains the calibrated four-tier policy and excludes Advanced experiment flags',()=>{const deck=C.CLASSIC30_LOANER_DECK;for(const side of ['player','opponent']){assert.equal(P.createCalibratedTacticalSession(deck,42,'Beginner',side),null);for(const [tier,depth] of [['Intermediate',1],['Advanced',3],['Expert',5]]){const s=P.createCalibratedTacticalSession(deck,42,tier,side).summary();assert.equal(s.requestedHorizon,depth);assert.equal(s.combatReserveSkips,undefined);}}});
