#!/usr/bin/env node
'use strict';
// Matched Psychic Beginner replay. Other changed scenarios are not replayed.
const fs=require('node:fs'),A=require('./audit-tier-battles.cjs'),R=require('./audit-tier-roster.cjs');
const baseline=require('../docs/CLASSIC_TIER_EXPANDED_BATTLE_AUDIT.json'),previous=require('../docs/CLASSIC_TIER_SYNERGY_SNAPSHOT.json'),current=require('../docs/CLASSIC_TIER_LOWER_SNAPSHOT.json');
const filter=s=>({...s,results:s.results.filter(r=>r.options.type==='Psychic'&&r.options.theme==='poison'&&r.options.seed===61)});
const oldSnapshot=filter(baseline.snapshot),newSnapshot=filter(current);
for(const [i,r] of filter(previous).results.entries()){const b=oldSnapshot.results[i];if(JSON.stringify([r.cards,r.energyTypes,r.anchorId])!==JSON.stringify([b.cards,b.energyTypes,b.anchorId]))throw Error('Historical Psychic baseline differs from stage 34');}
const oldReport={...baseline,snapshot:oldSnapshot,games:baseline.games.filter(g=>g.id.startsWith('Psychic/poison/61/'))};
const tasks=()=>R.changedTasks(oldReport,newSnapshot);
const compare=games=>({...R.compare(games,oldReport,newSnapshot),scope:'Only changed Psychic Poison seed 61 Beginner pairings replayed. Water, Fire and Metal not replayed.',oldSnapshot,newSnapshot});
if(require.main===module){const get=(k,d)=>process.argv.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;const merge=get('merge',null);if(merge){console.log(JSON.stringify(compare(merge.split(',').flatMap(p=>JSON.parse(fs.readFileSync(p,'utf8')))),null,2));}else{const n=Number(get('shards',1)),i=Number(get('shard',0));if(!Number.isInteger(n)||n<1||!Number.isInteger(i)||i<0||i>=n)throw Error('Invalid shard');const games=[];for(const t of tasks().filter((_,j)=>j%n===i)){const g=A.play(t);games.push(g);console.error(g.id,g.status,g.winnerTier);}console.log(JSON.stringify(games,null,2));if(games.some(g=>g.status!=='finished'))process.exitCode=1;}}
module.exports={tasks,compare};
