#!/usr/bin/env node
'use strict';
// Offline candidate: direct Beginner, own-turn Intermediate, unchanged Advanced.
// Separate results from standard tier calibration; no live defaults change.
const B=require('./audit-cpu-tactics.cjs'),L=require('./benchmark-cpu-league.cjs'),{archetypes}=require('./benchmark-cpu-archetypes.cjs');
const targets=Object.freeze({'Beginner:Intermediate':.65,'Intermediate:Advanced':.65});
function matrix(settings={}){
 const pairs=settings.pairs??Object.keys(targets);if(!Array.isArray(pairs)||!pairs.length||pairs.some(p=>!Object.hasOwn(targets,p)))throw Error('Invalid own-turn calibration pairs');
 return L.matrix({...settings,pairs}).map(g=>{const d=archetypes.find(d=>d.name===g.name),all=B.tasks({name:g.name,seed:g.seed,cards:d.cards,energy:d.energy,lower:g.lower,higher:g.higher,mode:'intermediate-own-turn-calibration'});return {...g,tasks:g.tasks.map(t=>all.find(a=>a.fixture.firstSide===t.fixture.firstSide&&a.fixture.competitiveSide===t.fixture.competitiveSide))};});
}
const finished=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function report(groups,games){
 const expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t]))),seen=new Set();
 if(expected.size!==groups.reduce((n,g)=>n+g.tasks.length,0))throw Error('Duplicate expected fixture');
 for(const g of games){const t=expected.get(g.id);if(!t||seen.has(g.id)||g.mode!=='intermediate-own-turn-calibration'||g.intermediateOwnTurn!==true||g.lower!==t.lower||g.higher!==t.higher||g.profile!=='full'||g.clock!=='wall-time'||g.planner?.lower?.enabled!==(t.lower!=='Beginner')||g.planner?.higher?.enabled!==true||(t.lower==='Intermediate'?g.planner?.lower:g.planner?.higher)?.requestedHorizon!==1)throw Error('Incompatible own-turn calibration result: '+g.id);seen.add(g.id);}
 const pairs=Object.keys(targets).map(pair=>{
  const gs=groups.filter(g=>g.pair===pair),ts=gs.flatMap(g=>g.tasks),ids=new Set(ts.map(t=>t.fixture.id)),results=games.filter(g=>ids.has(g.id)),complete=results.filter(finished),wins=complete.filter(g=>g.winnerStyle==='competitive').length,losses=complete.filter(g=>g.winnerStyle==='random').length,draws=complete.length-wins-losses;
  const full=gs.length>0&&gs.every(g=>g.tasks.length===4&&new Set(g.tasks.map(t=>t.fixture.competitiveSide+'/'+t.fixture.firstSide)).size===4&&g.tasks.every(t=>complete.some(r=>r.id===t.fixture.id)));
  const decks=new Set(gs.map(g=>g.name)),seeds=new Set(gs.map(g=>g.seed));
  // Require at least two complete balanced seeds on EACH of three decks.
  // This is a minimum descriptive gate, not a significance or independence claim.
  const adequate=full&&decks.size>=3&&[...decks].every(d=>new Set(gs.filter(g=>g.name===d).map(g=>g.seed)).size>=2);
  const rate=complete.length?wins/complete.length:null;
  const byStart={higher:{games:0,wins:0},lower:{games:0,wins:0}};
  for(const g of complete){const f=expected.get(g.id).fixture,k=f.firstSide===f.competitiveSide?'higher':'lower';byStart[k].games++;if(g.winnerStyle==='competitive')byStart[k].wins++;}
  return {pair,target:targets[pair],expected:ts.length,attempted:results.length,completed:complete.length,wins,losses,draws,unresolved:results.length-complete.length,missing:ts.length-results.length,rate,balancedComplete:full,adequate,byStart,status:!adequate?'insufficient-sample':rate>=targets[pair]?'observed-target-met':'observed-target-missed'};
 });
 return {schema:1,scope:'Offline candidate: direct Beginner, current-turn Intermediate, unchanged Advanced tactical session. Full real-clock budgets, mirrored decks, balanced seats and starts. Wins divided by completed games (draws included). Minimum three decks with two balanced seeds each per pair. Targets are descriptive, not statistical proof; do not mix profiles, incomplete fixtures or infer phone latency.',complete:games.length===expected.size&&games.every(finished),allTargetsObserved:pairs.every(p=>p.status==='observed-target-met'),pairs,games};
}
function run(settings={}, {play=B.play,progress=()=>{},maxActions=1200}={}){
 if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid action cap');
 const groups=matrix(settings),games=groups.flatMap(g=>g.tasks.map(t=>{const r=play(t,{profile:'full',nodeOnly:false,coverage:true,diagnoseObservations:true,trace:true,maxActions});progress(r);return r;}));return report(groups,games);
}
if(require.main===module){const args=process.argv.slice(2),keys=['seeds','decks','pairs','fixtures','max-actions'],get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Invalid calibration CLI');const settings={};for(const k of ['seeds','decks','pairs','fixtures'])if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);const r=run(settings,{maxActions:get('max-actions')===undefined?1200:Number(get('max-actions')),progress:g=>console.error(g.id,g.status,g.winnerTier,g.turnNumber)});console.log(JSON.stringify(r,null,2));if(!r.complete)process.exitCode=1;}
module.exports={targets,matrix,report,run};
