#!/usr/bin/env node
'use strict';
// Offline paired before/after comparison: never merge different source cohorts.
const fs=require('node:fs'),R=require('./review-cpu-calibration-matrix.cjs'),P=require('./benchmark-cpu-calibrated-preview.cjs');
const finish=g=>g?.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function validated(report,settings){
 const p=report?.provenance;if(report?.schema!==1||!p||!Array.isArray(report.games))throw Error('Expected a raw matrix review report');
 const ids=P.matrix(settings).flatMap(g=>g.tasks.map(t=>t.fixture.id));
 return R.review([{identity:{schema:1,...p,fixtures:ids},games:report.games}],settings);
}
function compare(before,after,settings={}){
 const a=validated(before,settings),b=validated(after,settings);
 if(a.provenance.source===b.provenance.source)throw Error('Expected different source fingerprints for a before/after comparison');
 if(a.provenance.maxActions!==b.provenance.maxActions||JSON.stringify(a.provenance.runtime)!==JSON.stringify(b.provenance.runtime))throw Error('Runtime or action cap mismatch');
 const old=new Map(a.games.map(g=>[g.id,g])),now=new Map(b.games.map(g=>[g.id,g]));
 const groups=P.matrix(settings),pairs=[...new Set(groups.map(g=>g.pair))];
 function row(tasks){
  const out={expected:tasks.length,matchedResolved:0,beforeOnlyResolved:0,afterOnlyResolved:0,neitherResolved:0,beforeWins:0,afterWins:0,changedOutcomes:0,transitions:Object.fromEntries(['competitive','random','draw'].flatMap(x=>['competitive','random','draw'].map(y=>[x+':'+y,0])))};
  for(const t of tasks){const x=old.get(t.fixture.id),y=now.get(t.fixture.id),u=finish(x),v=finish(y);if(!u||!v){out[u?'beforeOnlyResolved':v?'afterOnlyResolved':'neitherResolved']++;continue;}
   out.matchedResolved++;out.beforeWins+=Number(x.winnerStyle==='competitive');out.afterWins+=Number(y.winnerStyle==='competitive');out.changedOutcomes+=Number(x.winnerStyle!==y.winnerStyle);out.transitions[x.winnerStyle+':'+y.winnerStyle]++;
  }
  out.beforeRate=out.matchedResolved?out.beforeWins/out.matchedResolved:null;out.afterRate=out.matchedResolved?out.afterWins/out.matchedResolved:null;out.delta=out.matchedResolved?(out.afterWins-out.beforeWins)/out.matchedResolved:null;return out;
 }
 return {schema:1,scope:'Offline matched-fixture comparison across distinct source fingerprints with identical runtime and action cap. Only fixtures resolved in both reports count in win-rate changes; unmatched and unresolved outcomes are separate. Descriptive, not statistical proof or causal attribution; wall-clock search can vary. No pooling of cohorts.',before:a.provenance,after:b.provenance,pairs:pairs.map(pair=>{const gs=groups.filter(g=>g.pair===pair);return {pair,...row(gs.flatMap(g=>g.tasks)),byDeck:[...new Set(gs.map(g=>g.name))].map(name=>({name,...row(gs.filter(g=>g.name===name).flatMap(g=>g.tasks))}))};})};
}
if(require.main===module){const args=process.argv.slice(2),files=args.filter(a=>!a.startsWith('--')),flags=args.filter(a=>a.startsWith('--')),keys=['pairs','decks','seeds','fixtures'],get=k=>flags.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);if(files.length!==2||flags.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(flags.map(a=>a.split('=')[0])).size!==flags.length)throw Error('Usage: compare-cpu-calibration-cohorts.cjs BEFORE.json AFTER.json [--pairs=Beginner:Advanced] [--decks=...] [--seeds=...] [--fixtures=...]');const settings={};for(const k of keys)if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);console.log(JSON.stringify(compare(...files.map(f=>JSON.parse(fs.readFileSync(f,'utf8'))),settings),null,2));}
module.exports={compare};
