/* Permanent collection trophies are derived from verified mastery claim receipts. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexCollectorCabinet=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const ledgerKeys=['collectionMasteryV1','collectionEraMasteryV1','collectionSpeciesMasteryV1','collectionRarityMasteryV1'];
 const receipt=(ledger,id)=>!!ledger&&Object.prototype.hasOwnProperty.call(ledger,id)&&ledger[id]===true;
 const validLedger=l=>l==null||typeof l==='object'&&!Array.isArray(l);
 const dexLevels=[25,100,250,500,750,1000];
 const awards=Object.freeze([
  {id:'set-collector',name:'Set Collector',description:'Claim full mastery of 10 booster expansions.',kind:'rare',metric:'sets100',target:10},
  {id:'dex-explorer',name:'Pokédex Explorer',description:'Claim the 750-species discovery milestone.',kind:'rare',metric:'dex',target:750},
  {id:'chase-collector',name:'Chase Collector',description:'Claim full mastery of 3 rarity collections.',kind:'rare',metric:'rarity100',target:3},
  {id:'set-legend',name:'Set Legend',description:'Claim full mastery of 50 booster expansions.',kind:'epic',metric:'sets100',target:50},
  {id:'era-curator',name:'Grand Era Curator',description:'Claim Curator (75%) mastery of all 10 original Classic eras.',kind:'epic',metric:'era75',target:10}
 ].map(Object.freeze));
 function prepare(snapshot,speciesCore,raritySnapshot,rarityCore,eraCore){
  const index=speciesCore.prepare(snapshot),rarity=rarityCore.prepare(raritySnapshot,index);if(!index||!rarity||!Array.isArray(eraCore?.eras))return null;
  const sets=[...index.sets].map(([key,s])=>({id:key,label:s.canon.values().next().value?.label||key,source:s.source}));
  const eras=eraCore.eras.map(e=>({id:e.id,label:e.name}));
  if(sets.length!==152||eras.length!==10||rarity.groups.length!==25||index.species.size!==1025||eras.some(e=>!e.id||!e.label))throw Error('Collector snapshot mismatch');
  return {sets,eras,species:[...index.species.values()].filter(s=>s.total>=5).map(s=>({id:s.id,label:s.name})),rarities:rarity.groups.map(g=>({id:g.id,label:g.label,source:g.source}))};
 }
 function progress(state,index){
  if(!index||!state||ledgerKeys.some(k=>!validLedger(state[k]))||!validLedger(state.collectionCabinetV1))return null;
  const [sets,era,species,rarity]=ledgerKeys.map(k=>state[k]);
  const goals=(rows,levels,ledger,key)=>levels.map(level=>{const earned=rows.filter(r=>receipt(ledger,key(r,level)));return {level,total:rows.length,count:earned.length,earned};});
  const setGoals=goals(index.sets,[75,100],sets,(r,n)=>r.id+':'+n),eraGoals=goals(index.eras,[25,75,100],era,(r,n)=>'tcg:'+r.id+':'+n),rarityGoals=goals(index.rarities,[50,100],rarity,(r,n)=>r.id+':'+n),speciesGoals=goals(index.species,[100],species,r=>'species:'+r.id);
  const dexClaimed=dexLevels.filter(n=>receipt(species,'dex:'+n)),dex=Math.max(0,...dexClaimed);
  const metrics={sets100:setGoals[1].count,dex,rarity100:rarityGoals[1].count,era75:eraGoals[1].count};
  const groups=[{id:'set',label:'Expansion trophies',goals:setGoals},{id:'era',label:'Historical era trophies',goals:eraGoals},{id:'species',label:'Species trophies (5+ prints)',goals:speciesGoals},{id:'rarity',label:'Rarity trophies',goals:rarityGoals}];
  const tickets=awards.map(m=>({...m,progress:Math.min(m.target,metrics[m.metric]),claimed:receipt(state.collectionCabinetV1,m.id),complete:metrics[m.metric]>=m.target}));
  return {groups,dex,dexClaimed,tickets,earned:groups.reduce((n,g)=>n+g.goals.reduce((a,r)=>a+r.count,0),dexClaimed.length),total:groups.reduce((n,g)=>n+g.goals.reduce((a,r)=>a+r.total,0),dexLevels.length)};
 }
 function claim(state,index,id,persist){const m=progress(state,index)?.tickets.find(t=>t.id===id),profile=state?.profile,ledger=state?.collectionCabinetV1;
  if(!m?.complete||m.claimed||!profile||typeof persist!=='function')return {ok:false,reason:'unavailable'};
  const field=m.kind==='rare'?'rareTickets':'epicTickets',balance=profile[field]??0;
  if(!Number.isSafeInteger(balance)||balance<0||balance>=Number.MAX_SAFE_INTEGER)return {ok:false,reason:'unavailable'};
  const had=Object.prototype.hasOwnProperty.call(state,'collectionCabinetV1');state.profile={...profile,[field]:balance+1};state.collectionCabinetV1={...ledger,[id]:true};
  try{if(persist()!==true)throw Error('save');return {ok:true,kind:m.kind};}catch(_){state.profile=profile;if(had)state.collectionCabinetV1=ledger;else delete state.collectionCabinetV1;return {ok:false,reason:'save'};}
 }
 return {prepare,progress,claim,awards};
});
