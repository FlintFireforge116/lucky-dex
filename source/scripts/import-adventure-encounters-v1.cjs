#!/usr/bin/env node
'use strict';
// Import factual encounter data only. No original code, scripts, art or dialogue.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '..');
const SPECIES = require('../app/src/main/assets/adventure/adventure-species.js');
const SOURCE = Object.freeze({repository:'https://github.com/pret/pokefirered',commit:'ce6406d8c2eaf46d543c8a2606de0c3cb1951982',path:'src/data/wild_encounters.json',gitBlob:'176027bbc114fcaa42464b0f49c90de26538f555'});
const GAMES = Object.freeze({firered:'FireRed',leafgreen:'LeafGreen'});
const METHODS = Object.freeze({land_mons:'land',water_mons:'surf',rock_smash_mons:'rock-smash',fishing_mons:'fishing'});
const RODS = Object.freeze({old_rod:'old-rod',good_rod:'good-rod',super_rod:'super-rod'});
const EXPECTED = Object.freeze({records:132,maps:124,sourceSlots:2176,species:113,methods:{land:113,surf:50,'rock-smash':14,'old-rod':50,'good-rod':50,'super-rod':50}});
const integer = (n,min,max) => Number.isInteger(n)&&n>=min&&n<=max;
const sum = a=>a.reduce((n,v)=>n+v,0);
function gitBlob(bytes){return crypto.createHash('sha1').update(Buffer.from(`blob ${bytes.length}\0`)).update(bytes).digest('hex');}
function readPinned(bytes){assert.equal(gitBlob(bytes),SOURCE.gitBlob,'Upstream file hash mismatch; no output written');return JSON.parse(bytes.toString('utf8'));}
const ids = new Map(Object.values(SPECIES.byId).map(s=>[s.identifier,s.id]));
function speciesId(value){assert.match(value,/^SPECIES_[A-Z0-9_]+$/);const id=ids.get(value.slice(8).toLowerCase().replaceAll('_','-'));assert(integer(id,1,1025),`Unknown species ${value}`);return id;}
function normalize(raw,game){
 assert(Object.hasOwn(GAMES,game),'Unknown reference game');
 const groups=raw.wild_encounter_groups;assert(Array.isArray(groups)&&groups.length===1,'Unexpected encounter groups');
 const group=groups[0];assert.equal(group.label,'gWildMonHeaders');assert.equal(group.for_maps,true);
 assert(Array.isArray(group.fields)&&group.fields.length===4,'Unexpected encounter methods');
 const fields=new Map();
 for(const f of group.fields){assert(Object.hasOwn(METHODS,f.type)&&!fields.has(f.type),'Unknown or duplicate encounter method');const rates=f.encounter_rates;assert(Array.isArray(rates)&&rates.every(n=>integer(n,1,100)),'Invalid slot weights');
  const subsets=f.type==='fishing_mons'?Object.entries(f.groups||{}).map(([key,indices])=>{assert(Object.hasOwn(RODS,key),'Unknown fishing rod');return [RODS[key],indices];}):[[METHODS[f.type],rates.map((_,i)=>i)]];
  if(f.type==='fishing_mons')assert.deepEqual(subsets.map(x=>x[0]).sort(),Object.values(RODS).sort(),'Missing rods');
  const all=subsets.flatMap(x=>x[1]);assert.equal(all.length,rates.length);assert.equal(new Set(all).size,rates.length);assert(all.every(i=>integer(i,0,rates.length-1)),'Invalid source slot index');
  for(const [method,indices] of subsets)assert.equal(sum(indices.map(i=>rates[i])),100,`${method} weights must total 100`);
  fields.set(f.type,{rates,subsets});
 }
 const records=[];let sourceSlots=0;const labels=new Set();
 assert(Array.isArray(group.encounters),'Missing encounters');
 for(const e of group.encounters){assert.match(e.base_label,/^s[A-Za-z0-9_]+_(FireRed|LeafGreen)$/);if(!e.base_label.endsWith('_'+GAMES[game]))continue;
  assert.match(e.map,/^MAP_[A-Z0-9_]+$/);assert(!labels.has(e.base_label),'Duplicate encounter label');labels.add(e.base_label);
  for(const k of Object.keys(e))assert(k==='map'||k==='base_label'||fields.has(k),`Unknown encounter field ${k}`);
  const methods={};
  for(const [type,{rates,subsets}] of fields){if(!Object.hasOwn(e,type))continue;const t=e[type];assert(integer(t.encounter_rate,0,255),'Invalid original encounter-rate value');assert(Array.isArray(t.mons)&&t.mons.length===rates.length,'Incorrect slot count');sourceSlots+=t.mons.length;
   for(const [method,indices] of subsets){methods[method]={sourceRate:t.encounter_rate,slots:indices.map(i=>{const m=t.mons[i];assert(integer(m.min_level,1,100)&&integer(m.max_level,m.min_level,100),'Invalid level range');return {speciesId:speciesId(m.species),minLevel:m.min_level,maxLevel:m.max_level,weight:rates[i],sourceSlot:i};})};}
  }
  assert(Object.keys(methods).length,'Empty encounter record');records.push({id:`${game}:${e.base_label}`,mapId:e.map,sourceLabel:e.base_label,methods});
 }
 const data={schemaVersion:1,region:'kanto',referenceGame:game,source:{...SOURCE},coverage:{kind:'wild-encounters',sourceSlots},records};
 data.coverage.summary=validate(data);return data;
}
function validate(data,{full=false}={}){
 assert.equal(data.schemaVersion,1);assert.equal(data.region,'kanto');assert(Object.hasOwn(GAMES,data.referenceGame));assert.deepEqual(data.source,SOURCE);assert.equal(data.coverage.kind,'wild-encounters');
 const recordIds=new Set(),maps=new Set(),species=new Set(),methods={land:0,surf:0,'rock-smash':0,'old-rod':0,'good-rod':0,'super-rod':0};let sourceSlots=0;
 assert(Array.isArray(data.records)&&data.records.length>0,'No records');
 for(const r of data.records){assert.match(r.mapId,/^MAP_[A-Z0-9_]+$/);assert(r.sourceLabel.endsWith('_'+GAMES[data.referenceGame]));assert.equal(r.id,`${data.referenceGame}:${r.sourceLabel}`);assert(!recordIds.has(r.id),'Duplicate encounter record');recordIds.add(r.id);maps.add(r.mapId);
  assert(Object.keys(r.methods).length,'Empty record');const fish=['old-rod','good-rod','super-rod'];assert(fish.every(m=>Object.hasOwn(r.methods,m))||fish.every(m=>!Object.hasOwn(r.methods,m)),'Incomplete rod tables');
  for(const [method,t] of Object.entries(r.methods)){assert(Object.hasOwn(methods,method));methods[method]++;assert(integer(t.sourceRate,0,255));assert(Array.isArray(t.slots)&&t.slots.length>0);assert.equal(sum(t.slots.map(s=>s.weight)),100,'Slot weights must total 100');const slots=new Set();
   for(const s of t.slots){assert(integer(s.speciesId,1,1025)&&SPECIES.byId[s.speciesId]);assert(integer(s.minLevel,1,100)&&integer(s.maxLevel,s.minLevel,100));assert(integer(s.weight,1,100));assert(integer(s.sourceSlot,0,11)&&!slots.has(s.sourceSlot),'Duplicate or invalid source slot');slots.add(s.sourceSlot);species.add(s.speciesId);sourceSlots++;}
  }
 }
 assert.equal(data.coverage.sourceSlots,sourceSlots);const summary={records:recordIds.size,maps:maps.size,sourceSlots,species:species.size,methods};
 if(full)assert.deepEqual(summary,EXPECTED,'Unexpected full source coverage');return summary;
}
// Conditional selection once an encounter has occurred, not a per-step chance.
function roll(table,random){assert.equal(typeof random,'function');const draw=()=>{const n=random();assert(typeof n==='number'&&n>=0&&n<1,'RNG must return [0,1)');return n;};let target=draw()*100;for(const slot of table.slots){if(target<slot.weight)return {speciesId:slot.speciesId,level:slot.minLevel+Math.floor(draw()*(slot.maxLevel-slot.minLevel+1))};target-=slot.weight;}throw Error('Invalid encounter table');}
function outputPath(game){return path.join(ROOT,'app/src/main/assets/adventure/canonical',`kanto-${game}-v1.json`);}
function cli(args){const [command,file,game='firered']=args;assert(Object.hasOwn(GAMES,game),'Use firered or leafgreen');if(command==='--verify'){const data=JSON.parse(fs.readFileSync(file||outputPath(game),'utf8'));assert.equal(data.referenceGame,game);assert.deepEqual(data.coverage.summary,validate(data,{full:true}));console.log(JSON.stringify(data.coverage.summary));return;}
 assert(command==='--import'&&file,'Usage: --import <pinned wild_encounters.json> [firered|leafgreen], or --verify <output> [game]');const data=normalize(readPinned(fs.readFileSync(file)),game);validate(data,{full:true});const out=outputPath(game);fs.mkdirSync(path.dirname(out),{recursive:true});const tmp=out+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data)+'\n');fs.renameSync(tmp,out);console.log(`${out}: ${JSON.stringify(data.coverage.summary)}`);
}
if(require.main===module){try{cli(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={SOURCE,EXPECTED,gitBlob,readPinned,normalize,validate,roll,outputPath};
