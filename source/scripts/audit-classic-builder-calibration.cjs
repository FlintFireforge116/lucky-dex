#!/usr/bin/env node
'use strict';
// Follow-up to the extended league. Keep fresh generation and frozen old
// matchups as separate cohorts: they answer different questions.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const league=require('./audit-classic-builder-league.cjs'),audit=require('./audit-deck-battles.cjs');
const C=require('../app/src/main/assets/tcg-classic-battle-data');
const historical=require('../docs/CLASSIC_BUILDER_LEAGUE_1214hs_EXTENDED.json');
const A=path.resolve(__dirname,'../app/src/main/assets');
const THEMES=['Fairy','Darkness+Fighting'];
const GENERATION_SEEDS=[127,251],BATTLE_SEEDS=[4219,6827];
function select(theme){if(!THEMES.includes(theme))throw Error('Unknown calibration theme: '+theme);return theme.split('+');}
function hashes(){return Object.fromEntries(Object.entries({builder:'tcg-classic-deck-builder.js',optimizer:'tcg-deck-optimizer.js',engine:'tcgp-battle-core.js',policy:'tcgp-battle-ai.js'}).map(([key,file])=>[key,crypto.createHash('sha256').update(fs.readFileSync(path.join(A,file))).digest('hex')]));}
function frozenPair(theme,source=historical){const types=select(theme),pairs=source.pairs.filter(p=>p.types.join('+')===theme);if(pairs.length!==1||pairs[0].seed!==83)throw Error('Missing or ambiguous historical pair: '+theme);return pairs[0];}
function verifyFrozen(theme,source=historical,current=hashes()){
 const p=frozenPair(theme,source);
 for(const [key,expected] of Object.entries({builder:source.hashes.revisedBuilder,optimizer:source.hashes.revisedOptimizer,engine:source.hashes.engine,policy:source.hashes.policy}))if(current[key]!==expected)throw Error('Historical calibration fingerprint mismatch: '+key);
 const sets=source.settings.sets,rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
 for(const d of [p.revised,p.reference])league.snapshot({ok:d.generated,cards:d.selected.flatMap(c=>Array(c.quantity).fill(c.id)),energyTypes:d.energy,focusCardId:d.anchorId},rows,p.types,sets);
 return p;
}
function aggregate(games){
 const byTheme={},byStart={revised:{revised:0,reference:0,draw:0,unresolved:0},reference:{revised:0,reference:0,draw:0,unresolved:0},unknown:{revised:0,reference:0,draw:0,unresolved:0}};
 for(const g of games){const t=byTheme[g.theme]||={revised:0,reference:0,draw:0,unresolved:0},o=league.outcome(g);t[o]++;byStart[g.actualFirstStyle==='competitive'?'revised':g.actualFirstStyle==='random'?'reference':'unknown'][o]++;}
 const completed=games.filter(g=>league.outcome(g)!=='unresolved'),metrics={};
 for(const [style,key] of [['competitive','revised'],['random','reference']]){
  const m=metrics[key]={};for(const field of ['openingBoardSize','firstReadyOwnTurn','firstAttackOwnTurn','firstAnchorInPlayOwnTurn','firstAnchorAttackOwnTurn','attacks','trainerPlays','prizesRemaining']){
   const values=completed.map(g=>g.metrics?.[style]?.[field]).filter(Number.isFinite);m[field]={observed:values.length,denominator:completed.length,mean:values.length?+(values.reduce((a,b)=>a+b,0)/values.length).toFixed(2):null};
  }
 }
 return {overall:league.summarize(games),byTheme,byStart,metrics};
}
async function run({cohort,theme,progress=()=>{}}){const types=select(theme);if(!['frozen','fresh'].includes(cohort))throw Error('Unknown calibration cohort');
 if(cohort==='fresh'){
  // Two new independent generation seeds, one different fresh battle seed per pair.
  const reports=[];for(let i=0;i<GENERATION_SEEDS.length;i++)reports.push(await league.run({sets:league.selectProfile('extended').sets,cases:[types],generationSeeds:[GENERATION_SEEDS[i]],battleSeeds:[BATTLE_SEEDS[i]],reference:'random',progress}));
  const pairs=reports.flatMap(r=>r.pairs),games=reports.flatMap(r=>r.games);return {schema:1,cohort,theme,scope:'Current Competitive versus current Random; fresh generation and battle seeds, same synchronous Intermediate AI. Four balanced seat/start fixtures per pair.',settings:{sets:reports[0].settings.sets,generationSeeds:GENERATION_SEEDS,battleSeeds:BATTLE_SEEDS,difficulty:'Intermediate'},hashes:hashes(),pairs,summary:aggregate(games),games};
 }
 const p=verifyFrozen(theme),games=[];for(const seed of BATTLE_SEEDS)for(const f of audit.fixtures({id:p.id},seed)){const g=audit.simulate({id:p.id,conditions:{theme},competitive:p.revised,random:p.reference},f,{difficulty:'Intermediate'});games.push(g);progress(g);}
 return {schema:1,cohort,theme,scope:'Exact saved 1214hs selected decks (current revised vs historical 1214hg); new battle seeds only, not regenerated historical decks. Same synchronous Intermediate AI. Four balanced seat/start fixtures per seed.',settings:{generationSeeds:[83],battleSeeds:BATTLE_SEEDS,difficulty:'Intermediate',source:'CLASSIC_BUILDER_LEAGUE_1214hs_EXTENDED.json'},hashes:hashes(),pairs:[p],summary:aggregate(games),games};
}
if(require.main===module){(async()=>{const opts={};for(const arg of process.argv.slice(2)){const m=arg.match(/^--(cohort|theme|out)=(.+)$/);if(!m||Object.hasOwn(opts,m[1]))throw Error('Unknown or duplicate option: '+arg);opts[m[1]]=m[2];}if(!opts.cohort||!opts.theme||!opts.out)throw Error('Usage: --cohort=fresh|frozen --theme=Fairy|Darkness+Fighting --out=report.json');if(fs.existsSync(opts.out))throw Error('Output exists: '+opts.out);const r=await run({...opts,progress:g=>console.error(g.id,league.outcome(g),g.actions,'actions')});fs.writeFileSync(opts.out,JSON.stringify(r,null,2)+'\n',{flag:'wx'});console.error(JSON.stringify(r.summary));if(!r.summary.overall.complete)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});}
module.exports={run,select,frozenPair,verifyFrozen,hashes,aggregate,THEMES,GENERATION_SEEDS,BATTLE_SEEDS};
