#!/usr/bin/env node
'use strict';
// Offline acceptance of the calibrated policy now used by Classic Auto.
const fs=require('node:fs'),R=require('./benchmark-cpu-calibrated-preview.cjs'),K=require('./benchmark-cpu-preview-checkpoint.cjs'),B=require('./audit-cpu-tactics.cjs');
const finished=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function acceptance(groups,games){
 const base=R.report(groups,games),expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t.fixture]))),issues=[];
 for(const g of games){const f=expected.get(g.id);if(g.seed!==f.seed||g.firstSide!==f.firstSide||g.competitiveSide!==f.competitiveSide)throw Error('Fixture metadata mismatch: '+g.id);
  if(g.actualFirstSide!==f.firstSide)issues.push({id:g.id,kind:'starting-side-mismatch'});
  if(!finished(g))issues.push({id:g.id,kind:g.status==='finished'?'turn-limit':g.status});
  if(finished(g)&&g.winnerStyle!=='draw'&&g.winnerTier!==(g.winnerStyle==='competitive'?g.higher:g.lower))throw Error('Winner tier mismatch: '+g.id);
  for(const label of ['lower','higher']){const c=g.coverage?.[label];if(!c||!c.counts||!c.depths||!c.fallbackReasons||!c.actions)throw Error('Missing decision coverage: '+g.id);
   if(g[label]==='Beginner'&&(g.planner[label].attempted||c.attempts||c.counts.planned||c.counts.forced))issues.push({id:g.id,kind:'beginner-search'});
  }
 }
 const pairs=base.pairs.map(p=>{const rows=games.filter(g=>`${g.lower}:${g.higher}`===p.pair),completed=rows.filter(finished),summary=B.summarize(rows),invalid=issues.some(i=>rows.some(g=>g.id===i.id));
  const bySeat=Object.fromEntries(['player','opponent'].map(s=>{const a=completed.filter(g=>g.competitiveSide===s),wins=a.filter(g=>g.winnerStyle==='competitive').length;return [s,{games:a.length,wins,rate:a.length?wins/a.length:null}];}));
  return {...p,status:invalid?'review-required':p.status,bySeat,diagnostics:summary.coverage?Object.fromEntries(['lower','higher'].map(label=>{const c=summary.coverage[label],s=summary.planner[label];return [label,{tier:rows[0][label],battleDecisions:c.battleDecisions,planned:c.counts.planned,forced:c.counts.forced,failed:c.counts['failed-search'],capSkips:c.counts['cap-skip'],budgetSkips:c.counts['budget-skip'],depths:c.depths,fallbackReasons:c.fallbackReasons,hypothesisFailures:s.hypothesisFailures,observationFailures:s.observationFailures,maxSearchMs:s.maxMs,maxTurnMs:s.maxTurnMs}];})):null};
 });
 const allPairs=pairs.every(p=>p.adequate),status=issues.length?'review-required':!allPairs?'insufficient-sample':pairs.every(p=>p.status==='observed-target-met')?'observed-targets-met':'review-required';
 return {schema:1,scope:'Offline synchronous calibrated Classic Auto policy; identical pinned decks, matched seeds, both seats and starts. Not Android worker latency or statistical proof. Existing targets retained. No live policy changes.',status,expected:base.pairs.reduce((n,p)=>n+p.expected,0),attempted:games.length,completed:games.filter(finished).length,allPairsAdequate:allPairs,issues,pairs};
}
function cli(args){const keys=['checkpoint','seeds','decks','pairs','fixtures','limit','max-actions','report-only','retry-unresolved'],get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Invalid acceptance CLI');const settings={};for(const k of ['seeds','decks','pairs','fixtures'])if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);for(const k of ['report-only','retry-unresolved'])if(get(k)!==undefined&&!['true','false'].includes(get(k)))throw Error('Invalid boolean option '+k);const file=get('checkpoint');if(get('report-only')==='true'&&!fs.existsSync(file||''))throw Error('Checkpoint does not exist');const r=K.run(settings,{file,maxActions:get('max-actions')===undefined?1200:Number(get('max-actions')),limit:get('limit')===undefined?Infinity:Number(get('limit')),reportOnly:get('report-only')==='true',retryUnresolved:get('retry-unresolved')==='true',progress:g=>console.error(g.id,g.status,g.winnerTier,g.turnNumber)});const result=acceptance(R.matrix(settings),r.games);console.log(JSON.stringify(result,null,2));if(result.status!=='observed-targets-met')process.exitCode=1;}
if(require.main===module)cli(process.argv.slice(2));
module.exports={acceptance};
