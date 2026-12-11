#!/usr/bin/env node
'use strict';
// Offline checkpoint aggregation for any calibrated pair, including direct Beginner.
// Different source/runtime cohorts must be reviewed separately, never pooled.
const fs=require('node:fs'),R=require('./benchmark-cpu-calibrated-preview.cjs'),B=require('./audit-cpu-tactics.cjs');
const finished=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function review(checkpoints,settings={}){
 if(!Array.isArray(checkpoints)||!checkpoints.length)throw Error('At least one checkpoint required');
 const groups=R.matrix(settings),expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t]))),declared=new Set(),games=[];
 let provenance;
 for(const c of checkpoints){
  const i=c?.identity;if(i?.schema!==1||typeof i.source!=='string'||!i.source||!i.runtime||typeof i.runtime!=='object'||Array.isArray(i.runtime)||!Number.isSafeInteger(i.maxActions)||i.maxActions<1||i.maxActions>1200||!Array.isArray(i.fixtures)||!i.fixtures.length||!Array.isArray(c.games))throw Error('Invalid checkpoint identity');
  const p={source:i.source,runtime:i.runtime,maxActions:i.maxActions};if(provenance&&JSON.stringify(provenance)!==JSON.stringify(p))throw Error('Incompatible checkpoint source/runtime/action cap');provenance=p;
  const local=new Set(i.fixtures);if(local.size!==i.fixtures.length||i.fixtures.some(id=>!expected.has(id)||declared.has(id)))throw Error('Unexpected or overlapping checkpoint fixture');for(const id of local)declared.add(id);
  for(const g of c.games){const t=expected.get(g.id);if(!local.has(g.id)||!t||g.maxActions!==i.maxActions||g.competitiveSide!==t.fixture.competitiveSide||g.firstSide!==t.fixture.firstSide||g.seed!==t.fixture.seed)throw Error('Checkpoint fixture metadata/action cap mismatch');if(finished(g)&&g.winnerStyle!=='draw'&&g.winnerTier!==(g.winnerStyle==='competitive'?t.higher:t.lower))throw Error('Winner tier mismatch');games.push(g);}
 }
 const calibrated=R.report(groups,games),done=games.filter(finished);
 const rows=calibrated.pairs.filter(p=>p.expected>0).map(p=>{
  const subset=done.filter(g=>`${g.lower}:${g.higher}`===p.pair),decks=[...new Set(groups.filter(g=>g.pair===p.pair).map(g=>g.name))].map(name=>{
   const gs=groups.filter(g=>g.pair===p.pair&&g.name===name),ids=new Set(gs.flatMap(g=>g.tasks.map(t=>t.fixture.id))),results=subset.filter(g=>ids.has(g.id)),wins=results.filter(g=>g.winnerStyle==='competitive').length,losses=results.filter(g=>g.winnerStyle==='random').length;return {name,expected:ids.size,completed:results.length,wins,losses,draws:results.length-wins-losses};
  });
  const bySeat=Object.fromEntries(['player','opponent'].map(seat=>{const rows=subset.filter(g=>g.competitiveSide===seat),wins=rows.filter(g=>g.winnerStyle==='competitive').length;return [seat,{games:rows.length,wins,rate:rows.length?wins/rows.length:null}];}));
  return {...p,decks,bySeat,planner:B.summarize(subset).planner};
 });
 return {schema:1,scope:calibrated.scope,provenance,complete:calibrated.complete,allSelectedTargetsObserved:rows.every(p=>p.status==='observed-target-met'),pairs:rows,games};
}
if(require.main===module){const args=process.argv.slice(2),get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3),keys=['pairs','decks','seeds','fixtures'],files=args.filter(a=>!a.startsWith('--')),flags=args.filter(a=>a.startsWith('--'));if(!files.length||flags.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(flags.map(a=>a.split('=')[0])).size!==flags.length)throw Error('Usage: review-cpu-calibration-matrix.cjs [--pairs=Beginner:Advanced] checkpoint.json [...]');const settings={};for(const k of keys)if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);const r=review(files.map(f=>JSON.parse(fs.readFileSync(f,'utf8'))),settings);console.log(JSON.stringify(r,null,2));if(!r.complete)process.exitCode=1;}
module.exports={review};
