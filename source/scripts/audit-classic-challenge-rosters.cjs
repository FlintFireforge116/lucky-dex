'use strict';
// Replay EW's verified player challenges against production CPU construction.
const fs=require('node:fs'),path=require('node:path'),A='../app/src/main/assets/';
const D=require(A+'tcg-classic-battle-data'),R=require(A+'tcg-classic-rulesets'),K=require(A+'tcg-classic-decks'),O=require(A+'tcg-classic-opponents');
const TIERS=['Beginner','Intermediate','Advanced','Expert'];
function check(result,rules,rows,difficulty){
 if(!result?.ok)return {status:'generation-failed',errors:result?.errors||[result?.error||'No result']};
 const v=R.validate(result.cards,rules,result.energyTypes),errors=[...v.errors];
 if(!R.challengeWitness(rows,rules,result))errors.push('Shared witness check rejected card copies or Energy Zone.');
 const ready=K.readiness({cards:result.cards,energyTypes:result.energyTypes,energyMode:'generated'},rows);
 if(!ready.ok)errors.push(...ready.errors);
 if(difficulty&&!O.deckMatchesDifficulty(result.cards,difficulty))errors.push('CPU difficulty eligibility violated.');
 return {status:errors.length?'invalid':'legal',errors:[...new Set(errors)],counts:v.counts,energyTypes:result.energyTypes,cards:result.cards};
}
function summarize(rows){
 const seen=new Set(),fixtures=new Map(),byMode={};
 for(const r of rows){if(!Number.isInteger(r.fixture)||!['player',...TIERS].includes(r.mode)||!['legal','invalid','generation-failed'].includes(r.status))throw Error('Invalid audit row');const key=`${r.fixture}:${r.mode}`;if(seen.has(key))throw Error('Duplicate audit row: '+key);seen.add(key);if(!fixtures.has(r.fixture))fixtures.set(r.fixture,[]);fixtures.get(r.fixture).push(r);const counts=byMode[r.mode]??={legal:0,invalid:0,'generation-failed':0};counts[r.status]++;}
 const full=[...fixtures.values()].filter(rs=>rs.length===5);
 return {fixtures:fixtures.size,completeFixtures:full.length,completeLegalRosters:full.filter(rs=>rs.every(r=>r.status==='legal')).length,rows:rows.length,byMode,invalid:rows.filter(r=>r.status==='invalid').length,generationFailures:rows.filter(r=>r.status==='generation-failed').length};
}
function runFixture(f,index,emit,seed=f.seed){
 if(!f.ok||!f.witness)throw Error('Expected a successful EW challenge fixture');
 const rules=R.normalize(f.ruleset),sets=rules.allowedSets,type=f.types[0]||f.witness.energyTypes[0];
 if(!sets?.length||!O.TYPES.includes(type))throw Error('Missing fixture scope/type');
 const rows=D.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
 const common={fixture:index,scope:f.scope,type,seed,count:f.count};
 emit({...common,mode:'player',witnessSeed:f.seed,...check({ok:true,...f.witness},rules,rows)});
 const cpuRows=D.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:c.setId==='pl4'&&(/^AR[1-9]$/.test(String(c.number))||['94','95','96'].includes(String(c.number)))?30:4}));
 for(const mode of TIERS){const result=O.generate({difficulty:mode,type,sets,seed,ruleset:rules});emit({...common,mode,...check(result,rules,cpuRows,mode)});}
}
if(require.main===module){
 const input=JSON.parse(fs.readFileSync(path.join(__dirname,'../docs/CLASSIC_RANDOM_CHALLENGES_v0.69.1214ew.json'),'utf8'));
 const args=process.argv.slice(2);if(args[0]==='--summarize'){const rows=args.slice(1).flatMap(p=>fs.readFileSync(p,'utf8').split(/\r?\n/).filter(Boolean).map(JSON.parse));console.log(JSON.stringify(summarize(rows),null,2));if(rows.some(r=>r.status==='invalid'))process.exitCode=1;}
 else {const n=input.results.length,ids=args.length?args.map(Number):input.results.map((_,i)=>i);if(new Set(ids).size!==ids.length||ids.some(i=>!Number.isInteger(i)||i<0||i>=2*n))throw Error('Provide unique fixture indices 0–'+(2*n-1));for(const i of ids){const f=input.results[i%n],seed=(f.seed+(i>=n?104729:0))>>>0;runFixture(f,i,r=>{console.log(JSON.stringify(r));if(r.status==='invalid')process.exitCode=1;},seed);}}
}
module.exports={check,summarize,runFixture,TIERS};
