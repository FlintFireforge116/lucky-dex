#!/usr/bin/env node
'use strict';
// Offline acceptance audit of the editor's real comparison path. No battles,
// no changes to game policy; host timings are not Android measurements.
const fs=require('node:fs'), crypto=require('node:crypto'), {performance}=require('node:perf_hooks');
const root='../app/src/main/assets/';
const C=require(root+'tcg-classic-battle-data'), B=require(root+'tcg-classic-deck-builder'), O=require(root+'tcg-deck-optimizer'), R=require(root+'tcg-classic-rulesets');
const T=require('./stress-classic-decks.cjs');
const FULL=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
const vintage=['base1','base2','base3','base5','gym1','gym2'];
function matrix(seeds=[2027]){
 const out=[];
 for(const seed of seeds)for(const style of ['random','competitive']){
  const add=(scope,name,types,extra={})=>out.push({id:`${scope}/${name}/${style}/${seed}`,scope,mode:'player',theme:'any',style,types,seed,...extra});
  for(const type of B.ARCHETYPE_TYPES)add('full',type,[type]);
  for(const types of [['Water','Lightning'],['Darkness','Fighting'],['Psychic','Fairy'],['Grass','Fire','Metal']])add('mixed',types.join('+'),types);
  add('owned','vintage-one-copy',['Water'],{sets:vintage,quantity:1});
  add('owned','sv8-two-copies',['Psychic'],{sets:['sv8'],quantity:2});
  add('rules','base-grass',['Grass'],{sets:['base1'],ruleset:{allowedSets:['base1'],pokemonGenerations:[1],allowedRarities:['Common','Uncommon'],pokemonTypes:['Grass','Colorless'],allowedEnergyTypes:['Grass'],maxSpecialEnergy:0}});
  add('rules','sv-psychic',['Psychic'],{sets:['sv1','sv2','sv3'],ruleset:{allowedSets:['sv1','sv2','sv3'],allowedRarities:['Common','Uncommon'],pokemonTypes:['Psychic','Colorless'],allowedEnergyTypes:['Psychic'],maxSpecialEnergy:0}});
  add('rules','pokemon-only',['Grass'],{sets:vintage,ruleset:{allowedSets:vintage,minPokemon:30,maxTrainers:0,maxSpecialEnergy:0}});
  add('reject','empty',['Water'],{maxPrints:0,expectFailure:true});
  add('reject','five-copies',['Water'],{sets:vintage,quantity:1,maxPrints:5,expectFailure:true});
 }
 return out;
}
function inventory(s){let rows=s.sets?FULL.filter(r=>B.allowedInSetPool(C.cardById(r.gameplayId),s.sets)):FULL; if(s.quantity!==undefined)rows=rows.map(r=>({...r,quantity:s.quantity}));return s.maxPrints===undefined?rows:rows.slice(0,s.maxPrints);}
function audit(s,result,rows){
 const a=T.inspect(s,result,rows);
 if(!result?.ok)return a;
 for(const detail of C.validateDeck(result.cards).errors)a.issues.push({code:'engine-validation',detail});
 if(s.ruleset)for(const detail of R.validate(result.cards,s.ruleset,result.energyTypes).errors)a.issues.push({code:'ruleset-validation',detail});
 return a;
}
const key=r=>JSON.stringify([r.cards,r.energyTypes]);
async function runOne(s,{fixedCandidates=false,maxCandidates=4,build=B.buildDeck,compare=O.buildClassic}={}){
 const rows=inventory(s), attempts=[];let result, exception=null;
 const start=performance.now();
 try{result=await compare({rows,options:{style:s.style,theme:s.theme,types:s.types,sets:s.sets,requireSelectedTypes:true,...(s.ruleset?{ruleset:s.ruleset}:{})},seed:s.seed,compare:true,simulate:false,maxCandidates,fixedCandidates,build:(r,o)=>{
  const t=performance.now();try{const candidate=build(r,o);attempts.push({seed:o.randomSeed,rankedCore:!!o._competitiveCoreRank,elapsedMs:Math.round(performance.now()-t),candidate});return candidate;}catch(e){attempts.push({seed:o.randomSeed,rankedCore:!!o._competitiveCoreRank,elapsedMs:Math.round(performance.now()-t),exception:String(e.stack||e)});throw e;}
 }});}catch(e){exception=String(e.stack||e);}
 const elapsedMs=Math.round(performance.now()-start);
 const candidates=attempts.map(({candidate,...meta})=>({...meta,...(candidate?audit(s,candidate,rows):{generated:false,errors:[meta.exception||'Missing candidate']})}));
 const selected=result?.ok?audit(s,result,rows):null;
 const issues=[];
 if(s.expectFailure&&(result?.ok||candidates.some(c=>c.generated)))issues.push('Impossible collection produced a candidate');
 if(result?.ok&&!attempts.some(a=>a.candidate?.ok&&key(a.candidate)===key(result)))issues.push('Selected deck not among generated candidates');
 if(result?.ok&&(!Number.isInteger(result.optimisation?.candidates)||result.optimisation.candidates<1||result.optimisation.candidates>candidates.filter(c=>c.generated).length))issues.push('Invalid comparison candidate count');
 if(!attempts.length||attempts.length>maxCandidates||(fixedCandidates&&attempts.length!==maxCandidates&&!exception))issues.push('Unexpected candidate attempt count');
 const status=exception?'exception':issues.length||selected?.issues.length||candidates.some(c=>c.issues?.length)?'invalid':result?.ok?'generated':s.expectFailure?'expected-rejection':'unexpected-rejection';
 return {case:s,status,elapsedMs,inventoryPrints:rows.length,inventoryCopies:rows.reduce((n,r)=>n+r.quantity,0),attempted:attempts.length,compared:result?.optimisation?.candidates??0,summary:result?.optimisation?.summary??null,errors:exception?[exception]:result?.errors??[],issues,selected,candidates};
}
function summarize(results){
 const statuses={};for(const r of results)statuses[r.status]=(statuses[r.status]||0)+1;
 const times=results.map(r=>r.elapsedMs).sort((a,b)=>a-b), percentile=p=>times.length?times[Math.ceil(p*times.length)-1]:null;
 return {cases:results.length,statuses,hardFailures:results.filter(r=>!['generated','expected-rejection'].includes(r.status)).length,attemptedCandidates:results.reduce((n,r)=>n+r.attempted,0),legalCandidates:results.reduce((n,r)=>n+r.candidates.filter(c=>c.generated&&!c.issues?.length).length,0),comparedCandidates:results.reduce((n,r)=>n+r.compared,0),elapsedMs:{p50:percentile(.5),p95:percentile(.95),max:times.at(-1)??null},over12s:results.filter(r=>r.elapsedMs>12000).length,partialComparisons:results.filter(r=>r.status==='generated'&&r.attempted<4).length};
}
function options(args){const o={seeds:[2027],prefix:null,fixedCandidates:false,out:null,journal:null},seen=new Set();for(const arg of args){const [k,...rest]=arg.split('='),v=rest.join('=');if(seen.has(k))throw Error('Duplicate option '+k);seen.add(k);if(k==='--fixed'&&!rest.length)o.fixedCandidates=true;else if(k==='--seeds'&&/^\d+(,\d+)*$/.test(v)){o.seeds=v.split(',').map(Number);if(new Set(o.seeds).size!==o.seeds.length||o.seeds.some(n=>!Number.isSafeInteger(n)||n<1||n>0xffffffff))throw Error('Invalid seeds');}else if(k==='--case'&&v)o.prefix=v;else if(k==='--out'&&v)o.out=v;else if(k==='--journal'&&v)o.journal=v;else throw Error('Unknown or invalid option '+arg);}return o;}
async function main(){const o=options(process.argv.slice(2)),specs=matrix(o.seeds).filter(s=>!o.prefix||s.id.startsWith(o.prefix));if(!specs.length)throw Error('No matching cases');if(o.journal)fs.writeFileSync(o.journal,'',{flag:'wx'});const results=[];for(const s of specs){const r=await runOne(s,o);results.push(r);if(o.journal)fs.appendFileSync(o.journal,JSON.stringify(r)+'\n');console.error(s.id,r.status,`${r.attempted} attempts / ${r.compared} compared`,r.elapsedMs+'ms');}const hashes=Object.fromEntries(['tcg-classic-battle-data','tcg-classic-deck-builder','tcg-deck-optimizer','tcg-classic-rulesets'].map(n=>[n,crypto.createHash('sha256').update(fs.readFileSync(require.resolve(root+n))).digest('hex')]));const report={schema:1,scope:'Offline actual Classic comparison, synthetic ownership, no simulation. Review flags are not legality errors. Timings depend on host and load; 12s budget is cooperative, not a hard deadline.',options:o,inventoryPrints:FULL.length,inventorySets:new Set(FULL.map(r=>C.cardById(r.gameplayId).setId)).size,hashes,summary:summarize(results),byScope:Object.fromEntries([...new Set(results.map(r=>r.case.scope))].map(scope=>[scope,summarize(results.filter(r=>r.case.scope===scope))])),results};const json=JSON.stringify(report,null,2)+'\n';if(o.out)fs.writeFileSync(o.out,json);else process.stdout.write(json);if(report.summary.hardFailures)process.exitCode=1;}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={matrix,inventory,audit,runOne,summarize,options};
