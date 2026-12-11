#!/usr/bin/env node
'use strict';
// Offline only: save each calibrated-preview fixture atomically. Never combine
// incompatible source, runtime, fixture selections, or action caps.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const B=require('./audit-cpu-tactics.cjs'),R=require('./benchmark-cpu-calibrated-preview.cjs');
const root=path.resolve(__dirname,'..');
function fingerprint(){
 const h=crypto.createHash('sha256');
 function add(file){h.update(path.relative(root,file)+'\0');h.update(fs.readFileSync(file));h.update('\0');}
 // Include all executable/data assets (even lazy-loaded catalogue modules),
 // and the exact benchmark entrypoints. Ignore artwork and generated reports.
 function walk(dir){for(const ent of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){const f=path.join(dir,ent.name);if(ent.isDirectory())walk(f);else if(ent.isFile()&&/\.(?:js|cjs|json)$/.test(ent.name))add(f);}}
 walk(path.join(root,'app/src/main/assets'));
 for(const f of ['audit-cpu-tactics.cjs','audit-deck-battles.cjs','benchmark-cpu-archetypes.cjs','benchmark-cpu-league.cjs','benchmark-cpu-calibrated-preview.cjs','benchmark-cpu-preview-checkpoint.cjs'])add(path.join(__dirname,f));
 return h.digest('hex');
}
function identity(groups,maxActions,source){return {schema:1,source,runtime:{node:process.version,v8:process.versions.v8,icu:process.versions.icu,platform:process.platform,arch:process.arch},maxActions,fixtures:groups.flatMap(g=>g.tasks.map(t=>t.fixture.id))};}
const finished=g=>g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle);
function readCheckpoint(file,expected,groups){
 if(!fs.existsSync(file))return [];
 const c=JSON.parse(fs.readFileSync(file,'utf8'));
 if(JSON.stringify(c.identity)!==JSON.stringify(expected)||!Array.isArray(c.games))throw Error('Checkpoint incompatible: source, runtime, fixture matrix or action cap changed. Use a new file.');
 R.report(groups,c.games); // mode/horizon, fixture membership and duplicate guard
 if(c.games.some(g=>g.maxActions!==expected.maxActions))throw Error('Checkpoint game action cap mismatch');
 return c.games;
}
function save(file,id,games){
 const tmp=file+'.tmp-'+process.pid;
 try{fs.writeFileSync(tmp,JSON.stringify({identity:id,games})+'\n',{flag:'wx'});fs.renameSync(tmp,file);}finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
}
function run(settings={}, {file,maxActions=1200,play=B.play,progress=()=>{},reportOnly=false,retryUnresolved=false,limit=Infinity,source}={}){
 if(typeof file!=='string'||!file||!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200||!(limit===Infinity||Number.isSafeInteger(limit)&&limit>=1))throw Error('Invalid checkpoint settings');
 if(reportOnly&&retryUnresolved)throw Error('Cannot retry in report-only mode');
 const groups=R.matrix(settings),id=identity(groups,maxActions,source??fingerprint());
 const games=readCheckpoint(file,id,groups),byId=new Map(games.map(g=>[g.id,g]));
 const ordered=()=>id.fixtures.filter(k=>byId.has(k)).map(k=>byId.get(k));
 if(!reportOnly){
  // One writer per checkpoint. Do not launch parallel processes on one file.
  const lock=file+'.lock';let fd;
  try{fd=fs.openSync(lock,'wx');}catch(e){if(e.code==='EEXIST')throw Error('Checkpoint is locked. Remove stale lock only after confirming no writer is running.');throw e;}
  try{
   // Reload after acquiring lock so a previous writer cannot be overwritten.
   byId.clear();for(const g of readCheckpoint(file,id,groups))byId.set(g.id,g);
   let n=0;for(const t of groups.flatMap(g=>g.tasks)){
    const old=byId.get(t.fixture.id);if(old&&(!retryUnresolved||finished(old)))continue;if(n>=limit)break;
    const g=play(t,{profile:'full',nodeOnly:false,coverage:true,diagnoseObservations:true,trace:true,maxActions});
    if(g.id!==t.fixture.id||g.maxActions!==maxActions)throw Error('Unexpected fixture result');
    byId.set(g.id,JSON.parse(JSON.stringify(g)));const rows=ordered();R.report(groups,rows);save(file,id,rows);n++;progress(g);
   }
  }finally{fs.closeSync(fd);fs.unlinkSync(lock);}
 }
 return R.report(groups,ordered());
}
function cli(args){const keys=['checkpoint','seeds','decks','pairs','fixtures','max-actions','limit','report-only','retry-unresolved'],get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
 if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Invalid checkpoint CLI');
 const settings={};for(const k of ['seeds','decks','pairs','fixtures'])if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);
 for(const k of ['report-only','retry-unresolved'])if(get(k)!==undefined&&!['true','false'].includes(get(k)))throw Error('Invalid boolean option '+k);
 const r=run(settings,{file:get('checkpoint'),maxActions:get('max-actions')===undefined?1200:Number(get('max-actions')),limit:get('limit')===undefined?Infinity:Number(get('limit')),reportOnly:get('report-only')==='true',retryUnresolved:get('retry-unresolved')==='true',progress:g=>console.error(g.id,g.status,g.winnerTier,g.turnNumber)});
 console.log(JSON.stringify(r,null,2));if(!r.complete)process.exitCode=1;
}
if(require.main===module)cli(process.argv.slice(2));
module.exports={run,fingerprint,identity};
