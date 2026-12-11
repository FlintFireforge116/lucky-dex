#!/usr/bin/env node
'use strict';
// Matched comparison: same Intermediate, same Advanced budget/order,
// different Advanced static evaluation. No live policy changes.
const B=require('./audit-cpu-tactics.cjs'),L=require('./benchmark-cpu-league.cjs'),{archetypes}=require('./benchmark-cpu-archetypes.cjs');
function matrix({seeds=[120],decks=['lightning-tempo','defensive-control'],fixtures=[0,1,2,3]}={}){
 return L.matrix({seeds,decks,fixtures,pairs:['Intermediate:Advanced']}).flatMap(g=>{
  const d=archetypes.find(d=>d.name===g.name);
  return ['calibrated-preview','advanced-evaluation-calibration'].map(mode=>({...g,mode,tasks:B.tasks({name:g.name,seed:g.seed,cards:d.cards,energy:d.energy,lower:g.lower,higher:g.higher,mode}).filter(t=>g.tasks.some(x=>x.fixture.firstSide===t.fixture.firstSide&&x.fixture.competitiveSide===t.fixture.competitiveSide))}));
 });
}
const complete=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function report(groups,games){
 const expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t]))),seen=new Set();
 if(expected.size!==groups.reduce((n,g)=>n+g.tasks.length,0))throw Error('Duplicate advanced evaluation fixture');
 const caps=new Set(games.map(g=>g.maxActions));if(caps.size>1||[...caps].some(n=>!Number.isSafeInteger(n)||n<1||n>1200))throw Error('Incompatible action caps');
 for(const g of games){const t=expected.get(g.id);if(!t||seen.has(g.id)||g.mode!==t.mode||g.seed!==t.fixture.seed||g.competitiveSide!==t.fixture.competitiveSide||g.firstSide!==t.fixture.firstSide||g.lower!=='Intermediate'||g.higher!=='Advanced'||g.profile!=='full'||g.clock!=='wall-time'||g.advancedStrategicEvaluation!==(t.mode==='advanced-evaluation-calibration'?true:undefined)||g.calibratedPreview!==(t.mode==='calibrated-preview'?true:undefined)||g.planner?.higher?.enabled!==true||g.planner?.lower?.enabled!==true||g.planner?.higher?.requestedHorizon!==3||g.planner?.lower?.requestedHorizon!==1)throw Error('Incompatible advanced evaluation result: '+g.id);seen.add(g.id);}
 const rows=groups.map(g=>{const ids=new Set(g.tasks.map(t=>t.fixture.id)),rs=games.filter(r=>ids.has(r.id)),s=B.summarize(rs);return {name:g.name,seed:g.seed,mode:g.mode,expected:ids.size,complete:rs.length===ids.size&&rs.every(complete),balanced:g.tasks.length===4&&new Set(g.tasks.map(t=>t.fixture.competitiveSide+'/'+t.fixture.firstSide)).size===4&&rs.length===4&&rs.every(complete),summary:s};});
 const profiles=Object.fromEntries(['calibrated-preview','advanced-evaluation-calibration'].map(mode=>{const rs=games.filter(g=>g.mode===mode),s=B.summarize(rs),n=s.wins.higher+s.wins.lower+s.wins.draw;return [mode,{completed:n,winRate:n?s.wins.higher/n:null,summary:s}];}));
 const balanced=rows.length>0&&rows.every(r=>r.balanced)&&rows.every(r=>rows.some(q=>q.name===r.name&&q.seed===r.seed&&q.mode!==r.mode));
 const comparisons=[];for(const g of groups.filter(g=>g.mode==='calibrated-preview')){const other=groups.find(x=>x.mode==='advanced-evaluation-calibration'&&x.name===g.name&&x.seed===g.seed);for(const t of g.tasks){const u=other?.tasks.find(x=>x.fixture.firstSide===t.fixture.firstSide&&x.fixture.competitiveSide===t.fixture.competitiveSide),a=games.find(x=>x.id===t.fixture.id),b=games.find(x=>x.id===u?.fixture.id);if(a&&b&&complete(a)&&complete(b))comparisons.push({name:g.name,seed:g.seed,firstSide:t.fixture.firstSide,advancedSide:t.fixture.competitiveSide,baseline:a.winnerStyle,candidate:b.winnerStyle});}}
 return {schema:1,scope:'Offline matched Advanced strategic evaluator comparison vs unchanged Intermediate. Same three-turn horizon, action ordering, node and action limits. Concurrent wall time is host dependent; no result constitutes device timing or proof of tier separation. Candidate results must not be pooled into ordinary calibration.',expected:expected.size,missing:[...expected.keys()].filter(id=>!seen.has(id)),complete:seen.size===expected.size&&games.every(complete),balanced,profiles,rows,comparisons,games};
}
function run(settings={}, {play=B.play,progress=()=>{},maxActions=1200}={}){
 if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid action cap');
 const groups=matrix(settings),games=groups.flatMap(g=>g.tasks.map(t=>{const result=play(t,{profile:'full',nodeOnly:false,coverage:true,diagnoseObservations:true,trace:true,maxActions});progress(result);return result;}));return report(groups,games);
}
if(require.main===module){const args=process.argv.slice(2),keys=['seeds','decks','fixtures','max-actions'],get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Invalid advanced evaluation CLI');const settings={};for(const k of ['seeds','decks','fixtures'])if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>k==='decks'?v:/^\d+$/.test(v)?Number(v):NaN);const r=run(settings,{maxActions:get('max-actions')===undefined?1200:Number(get('max-actions')),progress:g=>console.error(g.id,g.status,g.winnerTier,g.turnNumber)});console.log(JSON.stringify(r,null,2));if(!r.complete)process.exitCode=1;}
module.exports={matrix,report,run};
