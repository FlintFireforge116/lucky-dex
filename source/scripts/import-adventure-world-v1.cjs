#!/usr/bin/env node
'use strict';
// Factual map metadata and directed links only: no scripts, dialogue, tiles or source code.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const encounters=require('./import-adventure-encounters-v1.cjs');
const SOURCE=Object.freeze({repository:encounters.SOURCE.repository,commit:encounters.SOURCE.commit,groupPath:'data/maps/map_groups.json',groupBlob:'8c382f504d208286161903244772c93138cd7662'});
const EXPECTED=Object.freeze({groups:43,maps:425,connectionOrder:63});
const OUTPUT=path.resolve(__dirname,'../app/src/main/assets/adventure/canonical/kanto-frlg-world-v1.json');
const namePattern=/^[A-Za-z0-9_]+$/;const mapPattern=/^MAP_[A-Z0-9_]+$/;
const int=Number.isSafeInteger;
function groupIndex(raw,{full=false}={}){
 assert(Array.isArray(raw.group_order)&&raw.group_order.length,'Missing map groups');const groups=[],seen=new Set(),keys=new Set();
 for(const key of raw.group_order){assert(/^gMapGroup_[A-Za-z0-9_]+$/.test(key)&&!keys.has(key),'Invalid or duplicate group');keys.add(key);assert(Array.isArray(raw[key])&&raw[key].length,'Missing group members');const maps=[];for(const name of raw[key]){assert(typeof name==='string'&&namePattern.test(name)&&!seen.has(name),'Invalid or duplicate map folder');seen.add(name);maps.push(name);}groups.push({key,maps});}
 assert(Array.isArray(raw.connections_include_order),'Missing connection order');const connectionOrder=raw.connections_include_order.slice();assert.equal(new Set(connectionOrder).size,connectionOrder.length);for(const n of connectionOrder)assert(seen.has(n),'Unknown connection-order folder');
 const summary={groups:groups.length,maps:seen.size,connectionOrder:connectionOrder.length};if(full)assert.deepEqual(summary,EXPECTED,'Unexpected full world coverage');return {groups,connectionOrder,summary};
}
function normalizeMap(raw,folder,group){
 assert.equal(raw.name,folder,'Map folder/name mismatch');assert.match(raw.id,mapPattern);assert.match(raw.region_map_section,/^MAPSEC_[A-Z0-9_]+$/);assert.match(raw.map_type,/^MAP_TYPE_[A-Z0-9_]+$/);assert(int(raw.floor_number),'Invalid floor number');
 const flags={};for(const [source,key] of [['requires_flash','requiresFlash'],['allow_cycling','allowCycling'],['allow_escaping','allowEscaping'],['allow_running','allowRunning'],['show_map_name','showMapName']]){assert.equal(typeof raw[source],'boolean',`Invalid flag ${source}`);flags[key]=raw[source];}
 assert(raw.connections===null||Array.isArray(raw.connections),'Invalid connections');assert(Array.isArray(raw.warp_events),'Missing warp events');
 const connections=(raw.connections||[]).map((c,index)=>{assert.match(c.map,mapPattern);assert(typeof c.direction==='string'&&/^[a-z_]+$/.test(c.direction),'Invalid connection direction');assert(int(c.offset),'Invalid connection offset');return {index,destination:c.map,direction:c.direction,offset:c.offset};});
 const warps=raw.warp_events.map((w,index)=>{assert([w.x,w.y,w.elevation].every(int),'Invalid warp coordinates');assert.match(w.dest_map,mapPattern);const rawIndex=String(w.dest_warp_id);assert(/^(?:-?\d+|[A-Z][A-Z0-9_]*)$/.test(rawIndex),'Invalid destination warp');const destIndex=/^-?\d+$/.test(rawIndex)?Number(rawIndex):null;assert(destIndex===null||int(destIndex),'Invalid destination index');return {index,x:w.x,y:w.y,elevation:w.elevation,destination:w.dest_map,destinationWarp:destIndex,destinationWarpSource:rawIndex};});
 // Keep source floor number as-is, even where every floor is zero. Folder/ID is the unique location.
 return {id:raw.id,folder,group,section:raw.region_map_section,mapType:raw.map_type,sourceFloorNumber:raw.floor_number,flags,connections,warps};
}
function summarize(data){
 const byId=new Map(data.locations.map(m=>[m.id,m]));const report={groups:data.groups.length,maps:data.locations.length,connectionOrder:data.connectionOrder.length,connections:0,warps:0,dynamicWarps:0,selfWarps:0,unresolved:[]};
 function issue(m,kind,edge,reason){report.unresolved.push({mapId:m.id,kind,index:edge.index,destination:edge.destination,reason});}
 for(const m of data.locations){for(const c of m.connections){report.connections++;if(!byId.has(c.destination))issue(m,'connection',c,'unknown-map');if(!['up','down','left','right','dive','emerge'].includes(c.direction))issue(m,'connection',c,'unrecognised-direction');}
 for(const w of m.warps){report.warps++;if(w.destination==='MAP_DYNAMIC'||w.destinationWarpSource==='WARP_ID_DYNAMIC'){report.dynamicWarps++;issue(m,'warp',w,'dynamic-destination');continue;}
 if(w.destination===m.id)report.selfWarps++;const dest=byId.get(w.destination);if(!dest){issue(m,'warp',w,'unknown-map');continue;}if(w.destinationWarp===null||w.destinationWarp<0||w.destinationWarp>=dest.warps.length)issue(m,'warp',w,'unresolved-destination-warp');}}
 return report;
}
function validate(data,{full=false}={}){
 assert.equal(data.schemaVersion,1);assert.equal(data.region,'kanto');assert.deepEqual(data.referenceGames,['firered','leafgreen']);assert.deepEqual(data.source,SOURCE);assert.equal(data.coverage.kind,'world-topology');assert(Array.isArray(data.groups)&&Array.isArray(data.locations)&&Array.isArray(data.connectionOrder));
 const raw={group_order:data.groups.map(g=>g.key),connections_include_order:data.connectionOrder};for(const g of data.groups)raw[g.key]=g.maps;const idx=groupIndex(raw,{full});const expected=new Map(idx.groups.flatMap(g=>g.maps.map(n=>[n,g.key])));const ids=new Set();
 for(const m of data.locations){assert.equal(expected.get(m.folder),m.group,'Unexpected map membership');expected.delete(m.folder);assert.match(m.id,mapPattern);assert(!ids.has(m.id),'Duplicate map ID');ids.add(m.id);assert.match(m.section,/^MAPSEC_[A-Z0-9_]+$/);assert.match(m.mapType,/^MAP_TYPE_[A-Z0-9_]+$/);assert(int(m.sourceFloorNumber));assert.deepEqual(Object.keys(m.flags).sort(),['allowCycling','allowEscaping','allowRunning','requiresFlash','showMapName'].sort());assert(Object.values(m.flags).every(x=>typeof x==='boolean'));assert(Array.isArray(m.connections)&&Array.isArray(m.warps));
  for(const [i,c] of m.connections.entries()){assert.equal(c.index,i);assert.match(c.destination,mapPattern);assert.match(c.direction,/^[a-z_]+$/);assert(int(c.offset));}
  for(const [i,w] of m.warps.entries()){assert.equal(w.index,i);assert([w.x,w.y,w.elevation].every(int));assert.match(w.destination,mapPattern);assert.match(w.destinationWarpSource,/^(?:-?\d+|[A-Z][A-Z0-9_]*)$/);assert.equal(w.destinationWarp,/^-?\d+$/.test(w.destinationWarpSource)?Number(w.destinationWarpSource):null);assert(w.destinationWarp===null||int(w.destinationWarp));}}
 assert.equal(expected.size,0,'Missing map records');assert.equal(data.locations.length,idx.summary.maps);return summarize(data);
}
function normalize(rawGroups,loadMap,{full=false}={}){
 const idx=groupIndex(rawGroups,{full});const locations=idx.groups.flatMap(g=>g.maps.map(folder=>normalizeMap(loadMap(folder),folder,g.key)));const data={schemaVersion:1,region:'kanto',referenceGames:['firered','leafgreen'],source:{...SOURCE},coverage:{kind:'world-topology'},groups:idx.groups,connectionOrder:idx.connectionOrder,locations};data.coverage.summary=validate(data,{full});return data;
}
function crossCheck(data,snapshots){const ids=new Set(data.locations.map(m=>m.id));return snapshots.map(s=>{const maps=new Set(s.records.map(r=>r.mapId));const missing=[...maps].filter(id=>!ids.has(id));assert.equal(missing.length,0,`Encounter maps absent from world: ${missing.join(', ')}`);return {game:s.referenceGame,encounterMaps:maps.size};});}
// The commit is pinned and Git verifies object hashes. Read directly from the commit, not mutable working files.
function readGit(repo,refPath){return execFileSync('git',['-C',repo,'show',`${SOURCE.commit}:${refPath}`],{maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});}
function importFromGit(repo){const resolved=execFileSync('git',['-C',repo,'rev-parse',`${SOURCE.commit}^{commit}`],{encoding:'utf8'}).trim();assert.equal(resolved,SOURCE.commit,'Wrong source commit');const groups=readGit(repo,SOURCE.groupPath);assert.equal(encounters.gitBlob(groups),SOURCE.groupBlob,'Map group hash mismatch');const data=normalize(JSON.parse(groups),folder=>JSON.parse(readGit(repo,`data/maps/${folder}/map.json`)),{full:true});const raw=encounters.readPinned(readGit(repo,encounters.SOURCE.path));const snaps=['firered','leafgreen'].map(g=>{const s=encounters.normalize(raw,g);encounters.validate(s,{full:true});return s;});data.coverage.encounterCrossCheck=crossCheck(data,snaps);return data;}
function verifyOutput(data){assert.deepEqual(data.coverage.summary,validate(data,{full:true}));const snaps=['firered','leafgreen'].map(g=>{const s=JSON.parse(fs.readFileSync(encounters.outputPath(g),'utf8'));assert.equal(s.referenceGame,g);encounters.validate(s,{full:true});return s;});assert.deepEqual(data.coverage.encounterCrossCheck,crossCheck(data,snaps));return data.coverage.summary;}
function cli(args){const [cmd,repo]=args;if(cmd==='--verify'){console.log(JSON.stringify(verifyOutput(JSON.parse(fs.readFileSync(OUTPUT,'utf8'))),null,2));return;}assert(cmd==='--import'&&repo,'Usage: --import <pinned git repository> or --verify');const data=importFromGit(repo);verifyOutput(data);fs.mkdirSync(path.dirname(OUTPUT),{recursive:true});const tmp=OUTPUT+'.tmp';fs.writeFileSync(tmp,JSON.stringify(data)+'\n');fs.renameSync(tmp,OUTPUT);console.log(JSON.stringify(data.coverage.summary,null,2));}
if(require.main===module){try{cli(process.argv.slice(2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={SOURCE,EXPECTED,OUTPUT,groupIndex,normalizeMap,normalize,validate,crossCheck,verifyOutput,importFromGit};
