#!/usr/bin/env node
'use strict';
// Compare only beam width: current Expert (2) vs experimental Expert (3).
const B=require('./audit-cpu-tactics.cjs'),{archetypes}=require('./benchmark-cpu-archetypes.cjs');
function matrix({name='lightning-tempo',seed=120,fixtures=[0,1,2,3]}={}){
 const deck=archetypes.find(d=>d.name===name);
 if(!deck||!Number.isSafeInteger(seed)||seed<1||seed>0xffffffff||!Array.isArray(fixtures)||!fixtures.length||new Set(fixtures).size!==fixtures.length||fixtures.some(i=>!Number.isInteger(i)||i<0||i>3))throw Error('Invalid breadth benchmark settings');
 const tasks=B.tasks({name,seed,cards:[...deck.cards],energy:[...deck.energy],lower:'Expert',higher:'Expert',mode:'breadth-ablation'});
 return fixtures.map(i=>tasks[i]);
}
function report(tasks,games){
 const ids=new Set(tasks.map(t=>t.fixture.id)),seen=new Set();
 for(const g of games){if(!ids.has(g.id)||seen.has(g.id)||g.lower!=='Expert'||g.higher!=='Expert'||g.mode!=='breadth-ablation'||g.breadth?.lower!==2||g.breadth?.higher!==3||g.profile!=='full'||g.clock!=='wall-time')throw Error('Invalid or incompatible breadth result');seen.add(g.id);}
 const summary=B.summarize(games);
 return {schema:1,scope:'Expert versus Expert, identical decks; beam width alone changes from 2 to 3, all node, time and action budgets unchanged. Wall-time competition is machine-dependent. Higher means experimental wider search; lower means current search. Unfinished games are not wins.',expected:ids.size,missing:[...ids].filter(id=>!seen.has(id)),balanced:tasks.length===4&&games.length===4,complete:games.length===ids.size&&summary.unresolved===0,summary,games};
}
function run(settings={}, {play=B.play,progress=()=>{},maxActions=1200}={}){
 const tasks=matrix(settings);if(!Number.isInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid action cap');
 const games=tasks.map(t=>{const g=play(t,{profile:'full',nodeOnly:false,coverage:true,diagnoseObservations:true,trace:true,maxActions});progress(g);return g;});
 return report(tasks,games);
}
if(require.main===module){const args=process.argv.slice(2),keys=['name','seed','fixtures','max-actions'],get=(k,d)=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3)??d;if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Invalid breadth CLI');const r=run({name:get('name','lightning-tempo'),seed:Number(get('seed','120')),fixtures:get('fixtures','0,1,2,3').split(',').map(v=>/^\d+$/.test(v)?Number(v):NaN)},{maxActions:Number(get('max-actions','1200')),progress:g=>console.error(g.id,g.status,g.winnerStyle,g.turnNumber)});console.log(JSON.stringify(r,null,2));if(!r.complete)process.exitCode=1;}
module.exports={matrix,report,run};
