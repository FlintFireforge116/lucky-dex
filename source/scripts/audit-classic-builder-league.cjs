#!/usr/bin/env node
'use strict';
// Head-to-head deck-building audit. The historical generator is supplied by the
// caller; every battle uses the CURRENT core and the same synchronous AI tier.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const A=path.resolve(__dirname,'../app/src/main/assets');
const C=require(A+'/tcg-classic-battle-data'),D=require(A+'/tcg-classic-decks');
const B=require(A+'/tcg-classic-deck-builder'),O=require(A+'/tcg-deck-optimizer');
const audit=require('./audit-deck-battles.cjs');
const DEFAULT_SETS=['base1','sm35','swsh8','me5','swsh1','swsh2','swsh7','sm9','sv2','sm2','bw4','bw7'];
const DEFAULT_CASES=[['Water'],['Lightning'],['Fire'],['Darkness'],['Darkness','Fighting'],['Water','Lightning'],['Fire','Grass'],['Psychic','Metal']];
// Holdout profile: new types, broader eras, and mixed-type controls. Keep the
// pilot profile unchanged so historical reports remain reproducible.
const EXTENDED_SETS=['base1','neo1','neo3','ex1','ex14','dp1','hgss1','bw4','bw7','xy10','sm2','sm9','sm12','swsh1','swsh7','swsh8','swsh12pt5','sv1','sv2','sv4','sv8','me1','me5','me6'];
const EXTENDED_CASES=[['Grass'],['Psychic'],['Fighting'],['Metal'],['Dragon'],['Fairy'],['Colorless'],['Water'],['Lightning'],['Darkness','Fighting'],['Fire','Grass'],['Psychic','Metal']];
function selectProfile(name='pilot',offset=0,limit){
 const profiles={pilot:{sets:DEFAULT_SETS,cases:DEFAULT_CASES},extended:{sets:EXTENDED_SETS,cases:EXTENDED_CASES}};
 if(!Object.hasOwn(profiles,name))throw Error('Invalid profile');
 const {sets,cases}=profiles[name];
 const count=limit??cases.length-offset;
 if(!Number.isInteger(offset)||offset<0||offset>=cases.length||!Number.isInteger(count)||count<1||offset+count>cases.length)throw Error('Invalid case range');
 return {sets:[...sets],cases:cases.slice(offset,offset+count).map(t=>[...t])};
}
const TIERS=['Beginner','Intermediate','Advanced','Expert'];
const digest=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function snapshot(x,rows,types,sets){
 if(!x?.ok||!Array.isArray(x.cards)||!D.validateDraft(x.cards,rows,{requireFull:true}).ok||!C.validateDeck(x.cards).ok||D.analyzeDeck(x.cards,x.energyTypes).missingEnergyTypes.length)throw Error('Generator returned an invalid deck: '+JSON.stringify(x?.errors));
 const counts=new Map();for(const id of x.cards){const c=C.cardById(id);if(!c||!sets.includes(c.setId))throw Error('Out-of-pool card: '+id);counts.set(id,(counts.get(id)||0)+1);}
 const pokemonTypes=new Set(x.cards.map(C.cardById).filter(c=>c.kind==='pokemon').flatMap(c=>c.types||[]));
 // Some legitimate support Pokémon have other types; the requested types must
 // be represented, not necessarily exclusive. Enforce the generator's contract.
 if(types.some(t=>!pokemonTypes.has(t)))throw Error('Missing requested Pokémon type: '+types.join('/'));
 return {generated:true,issues:[],anchorId:x.focusCardId??null,anchor:C.cardById(x.focusCardId)?.name??null,energy:[...x.energyTypes],selected:[...counts].sort(([a],[b])=>a.localeCompare(b)).map(([id,quantity])=>({id,quantity})),score:O.evaluate(x,'any','classic','competitive').score};
}
const deckKey=r=>JSON.stringify([r.selected,r.energy]);
function outcome(g){
 if(g.status!=='finished'||g.reason==='turn-limit')return 'unresolved';
 return g.winnerStyle==='competitive'?'revised':g.winnerStyle==='random'?'reference':g.winnerStyle==='draw'?'draw':'unresolved';
}
function summarize(games){
 const totals={attempted:games.length,revised:0,reference:0,draw:0,unresolved:0,turnLimit:0,byCase:{},first:{revised:0,reference:0},seats:{player:0,opponent:0}};
 for(const g of games){const key=outcome(g),r=totals.byCase[g.pairId]||={revised:0,reference:0,draw:0,unresolved:0};totals[key]++;r[key]++;if(g.reason==='turn-limit')totals.turnLimit++;if(g.actualFirstStyle==='competitive')totals.first.revised++;else if(g.actualFirstStyle==='random')totals.first.reference++;totals.seats[g.competitiveSide]++;}
 totals.complete=totals.unresolved===0;return totals;
}
async function generate(builder,optimizer,{rows,types,sets,seed,style}){
 const x=await optimizer.buildClassic({rows,options:{style,types,sets,requireSelectedTypes:true},seed,compare:true,maxCandidates:4,fixedCandidates:true,build:(r,o)=>builder.buildDeck(r,o)});
 return snapshot(x,rows,types,sets);
}
async function run({baselineAssets,sets=DEFAULT_SETS,cases=DEFAULT_CASES,generationSeeds=[13],battleSeeds=[795],difficulty='Intermediate',reference='baseline',progress=()=>{},maxActions=1200}={}){
 if(!TIERS.includes(difficulty)||!['baseline','random'].includes(reference)||!Number.isInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid audit options');
 if(![generationSeeds,battleSeeds].every(a=>Array.isArray(a)&&a.length&&new Set(a).size===a.length&&a.every(n=>Number.isSafeInteger(n)&&n>=1&&n<=0xffffffff)))throw Error('Invalid seeds');
 if(!cases.length||new Set(cases.map(t=>t.join('/'))).size!==cases.length||!sets.length)throw Error('Invalid case/pool selection');
 const oldPath=baselineAssets?path.resolve(baselineAssets):null;
 if(reference==='baseline'&&!oldPath)throw Error('--baseline-assets required for baseline comparison');
 const oldB=reference==='baseline'?require(oldPath+'/tcg-classic-deck-builder.js'):B,oldO=reference==='baseline'?require(oldPath+'/tcg-deck-optimizer.js'):O;
 const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
 const pairs=[],games=[];
 for(const types of cases)for(const seed of generationSeeds){
  const settings={rows,types,sets,seed,style:'competitive'};
  const revised=await generate(B,O,settings),ref=await generate(oldB,oldO,{...settings,style:reference==='random'?'random':'competitive'});
  const id=types.join('+')+'/'+seed;const pair={id,conditions:{theme:types.join('+')},competitive:revised,random:ref};
  pairs.push({id,types,seed,identical:deckKey(revised)===deckKey(ref),revised,reference:ref});
  for(const battleSeed of battleSeeds)for(const f of audit.fixtures(pair,battleSeed)){
   const game=audit.simulate(pair,f,{difficulty,maxActions});games.push(game);progress(game);
  }
 }
 return {schema:1,scope:'Matched head-to-head. Same current synchronous AI tier and core on both seats; not the live Expert worker search. Four seat/starting-side permutations per case/seed. Restricted owned card pool; 4 of each eligible print. Turn-limit and incomplete games are unresolved, not wins. Exact repeated decks retained as controls. Scores use the current heuristic for both decks. Original audit internal competitive/random labels represent revised/reference here.',settings:{sets,cases,generationSeeds,battleSeeds,difficulty,reference,maxActions},hashes:{revisedBuilder:digest(A+'/tcg-classic-deck-builder.js'),revisedOptimizer:digest(A+'/tcg-deck-optimizer.js'),referenceBuilder:digest((reference==='baseline'?oldPath:A)+'/tcg-classic-deck-builder.js'),referenceOptimizer:digest((reference==='baseline'?oldPath:A)+'/tcg-deck-optimizer.js'),engine:digest(A+'/tcgp-battle-core.js'),policy:digest(A+'/tcgp-battle-ai.js')},pairs,summary:summarize(games),games};
}
if(require.main===module){(async()=>{const args=process.argv.slice(2),allowed=['baseline-assets','reference','difficulty','generation-seeds','battle-seeds','profile','case-offset','case-limit','max-actions','out'];const opts={};for(const arg of args){const m=arg.match(/^--([^=]+)=(.+)$/);if(!m||!allowed.includes(m[1])||m[1] in opts)throw Error('Unknown or duplicate option: '+arg);opts[m[1]]=m[2];}const profile=selectProfile(opts.profile,Number(opts['case-offset']??0),opts['case-limit']===undefined?undefined:Number(opts['case-limit']));const report=await run({...profile,baselineAssets:opts['baseline-assets'],reference:opts.reference,difficulty:opts.difficulty,generationSeeds:opts['generation-seeds']?.split(',').map(Number),battleSeeds:opts['battle-seeds']?.split(',').map(Number),maxActions:opts['max-actions']===undefined?undefined:Number(opts['max-actions']),progress:g=>console.error(g.id,g.status,outcome(g),g.actions,'actions',g.turnNumber,'turns')});const json=JSON.stringify(report,null,2)+'\n';if(opts.out)fs.writeFileSync(opts.out,json);else process.stdout.write(json);console.error(JSON.stringify(report.summary));if(!report.summary.complete)process.exitCode=1;})().catch(e=>{console.error(e);process.exitCode=1;});}
module.exports={run,summarize,outcome,snapshot,selectProfile};
