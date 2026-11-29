#!/usr/bin/env node
'use strict';
// Usage: node scripts/find-mechanic-reuse.cjs data/classic/<set>-print-compact.json
// Candidate discovery only: exact text or names do not prove semantic equivalence.
const path=require('node:path');
const data=require('../app/src/main/assets/tcg-classic-battle-data');
const raw=require(path.resolve(process.argv[2]));
const set=raw[0]?.id.split('-')[0];
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
const pocket=require('../app/src/main/assets/tcgp-battle-data');
const prior=[...data.CARDS,...pocket.CARDS].filter(c=>c.battleEnabled&&c.setId!==set);
const rows=prior.flatMap(c=>[...(c.attacks||[]).map(a=>({...a,kind:'attack',id:c.id})),...(c.abilities||[]).map(a=>({...a,kind:'ability',id:c.id})),...(c.kind==='trainer'||c.kind==='energy'?[{name:c.name,text:c.text,effect:c.effect,id:c.id,kind:c.kind}]:[])]);
const idx=new Map();for(const r of rows){for(const [t,v] of [['name',r.name],['text',r.text]]){if(!norm(v))continue;const k=r.kind+'|'+t+'|'+norm(v);if(!idx.has(k))idx.set(k,[]);idx.get(k).push(r);}}
const result=raw.flatMap(c=>[...(c.attacks||[]).map(a=>({...a,kind:'attack'})),...(c.abilities||[]).map(a=>({...a,kind:'ability'})),...(c.kind==='trainer'||c.kind==='energy'?[{name:c.name,text:(c.rules||[]).join(' '),kind:c.kind}]:[])].map(a=>{const exact=idx.get(a.kind+'|text|'+norm(a.text))||[];const named=idx.get(a.kind+'|name|'+norm(a.name))||[];return {id:c.id,kind:a.kind,name:a.name,exactTextCount:exact.length,exactText:exact.slice(-5).map(r=>({id:r.id,name:r.name,effect:r.effect})),sameNameCount:named.length,sameName:named.slice(-5).map(r=>({id:r.id,name:r.name,effect:r.effect}))};}));
console.log(JSON.stringify({priorCards:prior.length,priorSets:[...new Set(prior.map(c=>c.setId))],candidateEffects:result.length,results:result},null,2));
