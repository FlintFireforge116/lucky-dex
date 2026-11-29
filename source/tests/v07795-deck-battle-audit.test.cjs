'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A=require('../scripts/audit-deck-battles.cjs'),snapshot=require('../docs/CLASSIC_GENERATED_DECK_AUDIT.json');
const ai=require('../app/src/main/assets/tcgp-battle-ai.js');
const pairs=A.pairDecks(snapshot),pair=pairs.find(p=>p.id==='all/any/17'),fixture=A.fixtures(pair,795)[0];
test('all 13 themes have matched full-pool Random and Competitive lists at each saved seed',()=>{
 for(const seed of [17,93]){const ps=pairs.filter(p=>p.id.startsWith('all/')&&p.conditions.seed===seed);assert.equal(ps.length,13);assert.ok(ps.every(p=>p.eligible));}
 assert.equal(pairs.filter(p=>p.id.startsWith('anchor/')).length,7);
 assert.equal(A.pairDecks({results:[pair.competitive]})[0].eligible,false);
});
test('factorial fixtures balance seat and requested first player independently',()=>{
 const f=A.fixtures(pair,795);assert.equal(f.length,4);assert.equal(new Set(f.map(x=>x.id)).size,4);assert.equal(f.filter(x=>x.competitiveSide===x.firstSide).length,2);assert.equal(f.filter(x=>x.competitiveSide==='player').length,2);assert.equal(f.filter(x=>x.firstSide==='player').length,2);
});
test('real battle replay is reproducible, records actual results and never changes saved cards',()=>{
 const before=JSON.stringify(pair),g=A.simulate(pair,fixture);assert.equal(g.status,'finished',g.error);assert.ok(['competitive','random','draw'].includes(g.winnerStyle));assert.ok(g.actions>0);assert.equal(g.actualFirstSide,fixture.firstSide);assert.deepEqual(A.simulate(pair,fixture),g);assert.equal(JSON.stringify(pair),before);
 for(const m of Object.values(g.metrics)){assert.ok(m.firstReadyOwnTurn<=m.firstAttackOwnTurn||m.firstAttackOwnTurn===null);assert.ok(m.trainerPrintsSeenButNotPlayed.every(id=>m.trainerPrintsSeenInHand.includes(id)&&!m.trainerPrintsPlayed.includes(id)));}
});
test('action cap and per-turn cap report unresolved games, not artificial wins',()=>{
 for(const [opts,status] of [[{maxActions:0},'action-cap'],[{maxTurnActions:0},'turn-action-cap']]){const g=A.simulate(pair,fixture,opts);assert.equal(g.status,status);assert.equal(g.winnerStyle,null);assert.equal(g.actions,0);assert.equal(A.summarize([g]).finished,0);}
});
test('no AI action and illegal choice are visible and not silently recovered',()=>{
 const stalled=A.simulate(pair,fixture,{policy:{...ai,chooseAction:()=>null}});assert.equal(stalled.status,'no-ai-action');assert.equal(stalled.winner,null);
 const bad=A.simulate(pair,fixture,{policy:{...ai,chooseAction:()=>({type:'invalid'})}});assert.equal(bad.status,'error');assert.match(bad.error,/non-legal/);assert.equal(bad.winner,null);
});
test('summary retains unresolved cases and engine turn-limit decisions separately',()=>{
 const fake=(status,winnerStyle,reason)=>({status,winnerStyle,reason,theme:'any',actualFirstStyle:'random',metrics:{competitive:{firstReadyOwnTurn:null,firstAttackOwnTurn:null,firstAnchorInPlayOwnTurn:null,firstAnchorAttackOwnTurn:null},random:{firstReadyOwnTurn:1,firstAttackOwnTurn:2,firstAnchorInPlayOwnTurn:0,firstAnchorAttackOwnTurn:2}}});
 const s=A.summarize([fake('finished','competitive','turn-limit'),fake('finished','draw','simultaneous-ko'),fake('action-cap',null,null)]);assert.equal(s.attempted,3);assert.equal(s.finished,2);assert.equal(s.turnLimit,1);assert.deepEqual(s.wins,{competitive:1,random:0,draw:1});assert.equal(s.metrics.competitive.firstAttackOwnTurn.observed,0);assert.equal(s.metrics.random.firstAttackOwnTurn.denominator,2);assert.equal(s.metrics.random.firstAttackOwnTurn.mean,2);
});
