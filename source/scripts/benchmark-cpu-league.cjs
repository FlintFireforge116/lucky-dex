#!/usr/bin/env node
'use strict';
// Full-budget experimental policies only. No cross-tier pooling of search coverage.
const B=require('./audit-cpu-tactics.cjs'),{archetypes}=require('./benchmark-cpu-archetypes.cjs'),{DIFFICULTIES:tiers}=require('../app/src/main/assets/tcgp-battle-ai');
const matchups=tiers.flatMap((lower,i)=>tiers.slice(i+1).map(higher=>`${lower}:${higher}`));
const validList=(v,p)=>Array.isArray(v)&&v.length>0&&new Set(v).size===v.length&&v.every(p);
function matrix({seeds=[120,121],decks=archetypes.map(d=>d.name),pairs=matchups,fixtures=[0,1,2,3]}={}){
 if(!validList(seeds,s=>Number.isSafeInteger(s)&&s>=1&&s<=0xffffffff)||!validList(decks,n=>archetypes.some(d=>d.name===n))||!validList(pairs,p=>matchups.includes(p))||!validList(fixtures,i=>Number.isInteger(i)&&i>=0&&i<=3))throw Error('Invalid league selection');
 return pairs.flatMap(pair=>decks.flatMap(name=>seeds.map(seed=>{const [lower,higher]=pair.split(':'),d=archetypes.find(d=>d.name===name);const all=B.tasks({lower,higher,name,seed,cards:[...d.cards],energy:[...d.energy],mode:'experimental'});return {pair,name,seed,lower,higher,tasks:fixtures.map(i=>all[i])};})));
}
function summarize(groups,games){
 const expected=new Map(groups.flatMap(g=>g.tasks.map(t=>[t.fixture.id,t]))),seen=new Set();
 for(const g of games){const t=expected.get(g.id);if(!t||seen.has(g.id)||g.lower!==t.lower||g.higher!==t.higher||g.mode!=='experimental'||g.profile!=='full'||g.clock!=='wall-time')throw Error('Unexpected, duplicate or incompatible league result: '+g.id);seen.add(g.id);}
 const standings=Object.fromEntries(tiers.map(t=>[t,{played:0,wins:0,losses:0,draws:0,unresolved:0}]));
 const rows=groups.map(group=>{const ids=new Set(group.tasks.map(t=>t.fixture.id)),subset=games.filter(g=>ids.has(g.id)),s=B.summarize(subset);const {higher,lower,draw}=s.wins;for(const [tier,w,l] of [[group.higher,higher,lower],[group.lower,lower,higher]]){const r=standings[tier];r.played+=subset.length;r.wins+=w;r.losses+=l;r.draws+=draw;r.unresolved+=s.unresolved;}
 return {pair:group.pair,name:group.name,seed:group.seed,expected:ids.size,balancedDesign:group.tasks.length===4,balanced:group.tasks.length===4&&subset.length===4,missing:[...ids].filter(id=>!seen.has(id)),summary:s};});
 const pairRows=[...new Set(groups.map(g=>g.pair))].map(pair=>{const [lower,higher]=pair.split(':'),subset=games.filter(g=>g.lower===lower&&g.higher===higher),selected=rows.filter(r=>r.pair===pair);return {pair,expected:selected.reduce((n,r)=>n+r.expected,0),summary:B.summarize(subset)};});
 const unresolved=rows.reduce((n,r)=>n+r.summary.unresolved,0),missing=[...expected.keys()].filter(id=>!seen.has(id));
 return {expected:expected.size,attempted:games.length,missing,unresolved,complete:!missing.length&&!unresolved,balanced:rows.every(r=>r.balanced),standings,pairs:pairRows,groups:rows};
}
function run(settings={}, {play=B.play,progress=()=>{},maxActions=1200,limit=Infinity,trace=false}={}){
 if(!(limit===Infinity||Number.isSafeInteger(limit)&&limit>=1)||!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid league bounds');
 const groups=matrix(settings),games=[];for(const t of groups.flatMap(g=>g.tasks).slice(0,limit)){const game=play(t,{profile:'full',nodeOnly:false,coverage:true,diagnoseObservations:true,maxActions,...(trace?{trace:true}:{})});games.push(game);progress(game);}
 return {schema:1,scope:'Experimental policies, full real wall deadlines; identical pinned Classic30 decks and Energy per match. Default all six tier pairs, three decks, two seeds and four seat/start combinations. Partial selections and unfinished matches are not evidence of calibrated strength. Standings are descriptive only; compare pair rows and balanced fixtures.',settings,maxActions,...(trace?{trace:true}:{}),summary:summarize(groups,games),games};
}
if(require.main===module){const args=process.argv.slice(2),keys=['seeds','decks','pairs','fixtures','limit','max-actions','trace'],get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);if(args.some(a=>!keys.some(k=>a.startsWith('--'+k+'=')))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)throw Error('Unknown or repeated league option');const settings={};for(const k of ['seeds','decks','pairs','fixtures'])if(get(k)!==undefined)settings[k]=get(k).split(',').map(v=>['seeds','fixtures'].includes(k)?(/^\d+$/.test(v)?Number(v):NaN):v);if(get('trace')!==undefined&&!['true','false'].includes(get('trace')))throw Error('Invalid trace option');const r=run(settings,{trace:get('trace')==='true',limit:get('limit')===undefined?Infinity:Number(get('limit')),maxActions:get('max-actions')===undefined?1200:Number(get('max-actions')),progress:g=>console.error(g.id,g.status,g.winnerTier,g.turnNumber)});console.log(JSON.stringify(r,null,2));if(!r.summary.complete)process.exitCode=1;}
module.exports={matchups,matrix,summarize,run};
