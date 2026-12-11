'use strict';
// Offline trace review. A cap skip is a direct-policy decision, not an illegal move.
const fs=require('node:fs');
function review(checkpoint){
 if(!checkpoint?.identity?.source||!Array.isArray(checkpoint.games))throw Error('Invalid checkpoint');
 const seen=new Set();return {source:checkpoint.identity.source,games:checkpoint.games.map(g=>{
 if(seen.has(g.id)||!checkpoint.identity.fixtures.includes(g.id)||g.lower!=='Intermediate'||g.higher!=='Advanced'||g.status!=='finished'||g.reason==='turn-limit'||!Array.isArray(g.trace)||g.trace.length!==g.actions)throw Error('Invalid or unresolved fixture '+g.id);seen.add(g.id);
 const side=g.competitiveSide;if(!['player','opponent'].includes(side))throw Error('Invalid side');
 const rows=g.trace.filter(t=>t.side===side&&t.phase==='battle');const terminal=rows.filter(t=>['attack','endTurn'].includes(t.action));
 return {id:g.id,won:g.winnerTier==='Advanced',decisions:rows.length,capSkips:rows.filter(t=>t.kind==='cap-skip').length,attacks:terminal.filter(t=>t.action==='attack').length,capSkippedAttacks:terminal.filter(t=>t.action==='attack'&&t.kind==='cap-skip').length,passesWithAttack:terminal.filter(t=>t.action==='endTurn'&&t.legalAttacks>0).map(t=>({turn:t.turn,kind:t.kind})),terminalAfterCap:terminal.filter(t=>t.kind==='cap-skip').map(t=>({turn:t.turn,action:t.action,legalAttacks:t.legalAttacks}))};
 })};
}
if(require.main===module)console.log(JSON.stringify(review(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))),null,2));
module.exports={review};
