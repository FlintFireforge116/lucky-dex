/* Original automatic set rewards, verified against the bundled booster snapshot. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexVerifiedSetRewards=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 const key=x=>String(x??'').trim().replace(/^library:/i,'').toLowerCase(),name=x=>String(x??'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const levels=[[0.25,250,0],[0.5,500,0],[1,1000,1]];
 function prepare(snapshot,species,picker){const index=species?.prepare(snapshot);if(!index)return null;const sets=new Map(),aliases=new Map(),known=new Set(snapshot.knownPhysical.map(key));
  function add(alias,id){alias=String(alias??'').trim().toLowerCase();if(!alias)return;const matches=aliases.get(alias)||new Set();matches.add(id);aliases.set(alias,matches);}
  for(const [source,raw,label,rows,unique] of snapshot.sets){const id=source+':'+key(raw);if(!rows.length||sets.has(id))throw Error('Invalid verified set');sets.set(id,{id,source,raw,label,total:rows.length});add(raw,id);add(key(raw),id);if(source==='tcg')add('library:'+key(raw),id);
   if(source==='tcg'&&unique){add(label,id);const labelKey=name(label);for(const [legacy,title] of picker?.rows||[]){const n=name(title);if(n===labelKey||n==='ex'+labelKey||labelKey==='xy'&&legacy==='xy1'||labelKey==='expedition'&&legacy==='ecard1'){if(!known.has(key(legacy))||key(legacy)===key(raw))add(legacy,id);}}}
  }
  // Explicit former API IDs for small expansions omitted by the Classic picker.
  for(const [alias,canonical] of [['dc1','dcr'],['dv1','drv']])if(sets.has('tcg:'+canonical)&&!known.has(alias))add(alias,'tcg:'+canonical);
  return {index,species,sets,aliases};
 }
 function resolve(p,raw,source){if(!p||!raw)return null;const hits=p.aliases.get(String(raw).trim().toLowerCase());if(!hits)return null;const eligible=[...hits].filter(id=>!source||p.sets.get(id).source===source);return eligible.length===1?p.sets.get(eligible[0]):null;}
 function counts(state,p){const counts=new Map();for(const identity of p.species.owned(state,p.index).seen){const sep=identity.indexOf(':',identity.indexOf(':')+1);const id=identity.slice(0,sep);counts.set(id,(counts.get(id)||0)+1);}return counts;}
 function progress(state,p,raw,source){const set=resolve(p,raw,source);return set?{...set,owned:counts(state,p).get(set.id)||0}:null;}
 function claimed(receipts,p,set,pct){const canonical=`verified:${set.id}:${pct}`;return receipts.some(r=>{if(typeof r!=='string')return false;if(r===canonical)return true;const suffix=':'+pct;if(!r.endsWith(suffix)||r.startsWith('verified:'))return false;const alias=r.slice(0,-suffix.length).toLowerCase();return p.aliases.get(alias)?.has(set.id)===true;});}
 // Caller commits these changes together with its pack/trade/redemption transaction.
 function award(state,p,raw,source){const set=progress(state,p,raw,source),profile=state?.profile,receipts=state?.claimedMilestones?.cards;if(!set||!Array.isArray(receipts)||!Number.isSafeInteger(profile?.coins)||profile.coins<0||!Number.isSafeInteger(profile?.tickets)||profile.tickets<0)return [];
  const awards=levels.filter(([pct])=>set.owned>=Math.ceil(set.total*pct)&&!claimed(receipts,p,set,pct)).map(([pct,coins,tickets])=>({pct,coins,tickets,label:set.label,receipt:`verified:${set.id}:${pct}`}));
  const coins=awards.reduce((n,a)=>n+a.coins,0),tickets=awards.reduce((n,a)=>n+a.tickets,0);if(!Number.isSafeInteger(profile.coins+coins)||!Number.isSafeInteger(profile.tickets+tickets))return [];
  for(const a of awards)receipts.push(a.receipt);profile.coins+=coins;profile.tickets+=tickets;return awards;
 }
 return {prepare,resolve,progress,award};
});
