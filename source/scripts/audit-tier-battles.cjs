#!/usr/bin/env node
'use strict';
// Replay exact CPU tier decks, with the same live tactical policy on both sides.
const fs=require('node:fs'),A=require('./audit-deck-battles.cjs'),O=require('../app/src/main/assets/tcg-classic-opponents.js'),C=require('../app/src/main/assets/tcg-classic-battle-data.js');
const levels=O.DECK_LEVELS;
function plans(snapshot,seed=802){
 const groups=new Map();
 for(const row of snapshot.results){const key=JSON.stringify(row.options);if(!groups.has(key))groups.set(key,new Map());const g=groups.get(key);if(g.has(row.difficulty))throw Error('Duplicate tier '+row.difficulty);g.set(row.difficulty,row);}
 const tasks=[];
 for(const [key,group] of groups){const conditions=JSON.parse(key);for(const level of levels){const r=group.get(level);if(!r||r.issues?.length||!C.validateDeck(r.cards||[]).ok||r.tacticalDifficulty!==O.TACTICAL_LEVEL)throw Error('Invalid snapshot tier '+key+' '+level);}
  for(let i=0;i<levels.length;i++)for(let j=i+1;j<levels.length;j++){
   const lower=levels[i],higher=levels[j],id=`${conditions.type}/${conditions.theme}/${conditions.seed}/${lower}-${higher}`;
   const asRow=r=>({selected:[...new Set(r.cards)].map(id=>({id,quantity:r.cards.filter(c=>c===id).length})),energy:r.energyTypes,anchorId:r.anchorId??null});
   const pair={id,conditions,competitive:asRow(group.get(higher)),random:asRow(group.get(lower))};
   for(const fixture of A.fixtures(pair,seed))tasks.push({lower,higher,pair,fixture});
  }
 }return tasks;
}
function play(task,opts={}){const {lower,higher,pair,fixture}=task;const g=A.simulate(pair,fixture,{...opts,difficulty:O.TACTICAL_LEVEL});const tier=s=>s==='competitive'?higher:s==='random'?lower:s;return {...g,lower,higher,winnerTier:tier(g.winnerStyle),actualFirstTier:tier(g.actualFirstStyle),metrics:{[lower]:g.metrics.random,[higher]:g.metrics.competitive}};}
function summarize(games){const byPair={},byTier=Object.fromEntries(levels.map(t=>[t,{played:0,wins:0,losses:0,draws:0,unresolved:0}])),statuses={};for(const g of games){const key=`${g.lower}-${g.higher}`,p=byPair[key]||={attempted:0,finished:0,higherWins:0,lowerWins:0,draws:0,unresolved:0,turnLimit:0};p.attempted++;statuses[g.status]=(statuses[g.status]||0)+1;for(const t of [g.lower,g.higher])byTier[t].played++;if(g.status!=='finished'||![g.lower,g.higher,'draw'].includes(g.winnerTier)){p.unresolved++;for(const t of [g.lower,g.higher])byTier[t].unresolved++;continue;}p.finished++;if(g.reason==='turn-limit')p.turnLimit++;if(g.winnerTier==='draw'){p.draws++;for(const t of [g.lower,g.higher])byTier[t].draws++;}else{const high=g.winnerTier===g.higher;p[high?'higherWins':'lowerWins']++;byTier[g.winnerTier].wins++;byTier[high?g.lower:g.higher].losses++;}}
 return {attempted:games.length,statuses,byPair,byTier,turnLimit:games.filter(g=>g.status==='finished'&&g.reason==='turn-limit').length};}
// Merge parallel workers only when the exact planned fixtures are present once.
function report(snapshot,shardReports,seed=802){
 const expected=plans(snapshot,seed),byId=new Map(expected.map(t=>[t.fixture.id,t]));
 const games=new Map();for(const shard of shardReports){if(shard.seed!==seed||shard.tacticalDifficulty!==O.TACTICAL_LEVEL)throw Error('Mismatched worker settings');for(const g of shard.games){const task=byId.get(g.id);if(!task||games.has(g.id)||g.lower!==task.lower||g.higher!==task.higher||g.difficulty!==O.TACTICAL_LEVEL)throw Error('Unexpected or duplicate fixture '+g.id);games.set(g.id,g);}}
 if(games.size!==expected.length)throw Error('Incomplete tournament: '+games.size+'/'+expected.length);
 const ordered=expected.map(t=>games.get(t.fixture.id));const byScenario={};for(const t of expected){const key=JSON.stringify(t.pair.conditions);(byScenario[key]??=[]).push(games.get(t.fixture.id));}
 const identical=[];for(const t of expected.filter(t=>t.fixture.competitiveSide==='player'&&t.fixture.firstSide==='player')){const signature=r=>JSON.stringify([r.selected.flatMap(c=>Array(c.quantity).fill(c.id)).sort(),r.energy]);if(signature(t.pair.competitive)===signature(t.pair.random))identical.push(t.pair.id);}
 return {schema:1,scope:'Pilot: exact stage 28 saved decks, two scenarios, four seat/start combinations per pair, one battle seed, fixed Expert tactics. Identical print lists and Energy plans are identified; anchor metrics unavailable in this snapshot. No live gameplay or deck-construction changes. Small correlated sample, not a calibrated strength rating.',seed,tacticalDifficulty:O.TACTICAL_LEVEL,snapshot,identicalPairs:identical,summary:summarize(ordered),byScenario:Object.fromEntries(Object.entries(byScenario).map(([k,v])=>[k,summarize(v)])),games:ordered};
}
if(require.main===module){const args=process.argv.slice(2),get=(k,d)=>args.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;const seed=Number(get('seed',802)),shards=Number(get('shards',1)),shard=Number(get('shard',0));if(!Number.isInteger(shards)||shards<1||!Number.isInteger(shard)||shard<0||shard>=shards)throw Error('Invalid shard');const snapshot=JSON.parse(fs.readFileSync(get('snapshot',require.resolve('../docs/CLASSIC_OPPONENT_DIFFICULTY_AUDIT.json')),'utf8'));const merge=get('merge',null);if(merge){const r=report(snapshot,merge.split(',').map(p=>JSON.parse(fs.readFileSync(p,'utf8'))),seed);console.log(JSON.stringify(r,null,2));if(r.games.some(g=>g.status!=='finished'))process.exitCode=1;return;}const tasks=plans(snapshot,seed).filter((_,i)=>i%shards===shard),games=[];for(const task of tasks){const g=play(task);games.push(g);console.error(g.id,g.status,g.winnerTier,g.actions);}console.log(JSON.stringify({schema:1,seed,tacticalDifficulty:O.TACTICAL_LEVEL,shard,shards,summary:summarize(games),games},null,2));if(games.some(g=>g.status!=='finished'))process.exitCode=1;}
module.exports={plans,play,summarize,report};
