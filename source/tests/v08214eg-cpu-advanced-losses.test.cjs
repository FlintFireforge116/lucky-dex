const test=require('node:test'),assert=require('node:assert/strict');const {review}=require('../scripts/review-cpu-advanced-losses.cjs');
const fixture=()=>({identity:{source:'test',fixtures:['a']},games:[{id:'a',lower:'Intermediate',higher:'Advanced',status:'finished',competitiveSide:'opponent',winnerTier:'Intermediate',actions:3,trace:[{side:'opponent',phase:'battle',action:'attack',kind:'cap-skip',turn:2,legalAttacks:1},{side:'opponent',phase:'battle',action:'endTurn',kind:'planned',turn:4,legalAttacks:1},{side:'player',phase:'battle',action:'attack',kind:'cap-skip'}]}]});
test('attributes only higher side and distinguishes attack from pass',()=>{const g=review(fixture()).games[0];assert.equal(g.won,false);assert.equal(g.capSkippedAttacks,1);assert.equal(g.decisions,2);assert.deepEqual(g.passesWithAttack,[{turn:4,kind:'planned'}]);});
test('rejects duplicate fixtures',()=>{const c=fixture();c.games.push(c.games[0]);assert.throws(()=>review(c));});
test('rejects unfinished fixtures',()=>{const c=fixture();c.games[0].reason='turn-limit';assert.throws(()=>review(c));});
test('rejects truncated traces',()=>{const c=fixture();c.games[0].trace.pop();assert.throws(()=>review(c));});
