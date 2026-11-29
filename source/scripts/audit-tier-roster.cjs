#!/usr/bin/env node
'use strict';
// Matched replay of ONLY the pairings whose exact deck lists changed.
const fs=require('node:fs'),A=require('./audit-tier-battles.cjs');
const before=require('../docs/CLASSIC_TIER_EXPANDED_BATTLE_AUDIT.json'),after=require('../docs/CLASSIC_TIER_ROSTER_SNAPSHOT.json');
function changedTasks(oldReport=before,newSnapshot=after){
 const previous=new Map(A.plans(oldReport.snapshot,oldReport.seed).map(t=>[t.fixture.id,t]));
 const signature=t=>JSON.stringify([t.pair.competitive,t.pair.random]);
 return A.plans(newSnapshot,oldReport.seed).filter(t=>{const p=previous.get(t.fixture.id);if(!p)throw Error('Missing baseline '+t.fixture.id);return signature(t)!==signature(p);});
}
function compare(games,oldReport=before,newSnapshot=after){
 const tasks=changedTasks(oldReport,newSnapshot),ids=new Set(tasks.map(t=>t.fixture.id)),old=oldReport.games.filter(g=>ids.has(g.id));
 if(old.length!==ids.size||games.length!==ids.size||new Set(games.map(g=>g.id)).size!==ids.size||games.some(g=>!ids.has(g.id)||g.status!=='finished'||g.difficulty!==oldReport.tacticalDifficulty)||old.some(g=>g.status!=='finished'))throw Error('Incomplete or invalid matched replay');
 const current=new Map(games.map(g=>[g.id,g]));
 return {schema:1,scope:'Only changed exact-deck pairings replayed; same battle seed and shared Expert policy. Other historical results are not rerun.',seed:oldReport.seed,oldSummary:A.summarize(old),newSummary:A.summarize(games),oldGames:old,newGames:tasks.map(t=>current.get(t.fixture.id))};
}
if(require.main===module){const args=process.argv.slice(2),get=(k,d)=>args.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;const merge=get('merge',null);if(merge){console.log(JSON.stringify(compare(merge.split(',').flatMap(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));}else{const n=Number(get('shards',1)),i=Number(get('shard',0));if(!Number.isInteger(n)||n<1||!Number.isInteger(i)||i<0||i>=n)throw Error('Invalid shard');const games=[];for(const t of changedTasks().filter((_,j)=>j%n===i)){const g=A.play(t);games.push(g);console.error(g.id,g.status,g.winnerTier);}console.log(JSON.stringify(games,null,2));if(games.some(g=>g.status!=='finished'))process.exitCode=1;}}
module.exports={changedTasks,compare};
