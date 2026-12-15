/* Era rewards use frozen expansion groups and the verified Set Mastery print identity rules. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./collection-mastery-v1214je'):root.LuckyDexCollectionMastery);if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexEraMastery=api;})(typeof window==='object'?window:globalThis,function(core){
  'use strict';
  const series=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+(i+1));
  const eras=Object.freeze([
    ['vintage','Vintage',['BS','JU','FO','B2','RO','G1','G2','N1','N2','N3','N4','LC','EX','AQ','SK']],
    ['ex','EX',series('EX',16)],
    ['dp','Diamond & Pearl / Platinum',[...series('DP',7),...series('PL',4)]],
    ['hgss','HeartGold & SoulSilver / Call of Legends',[...series('HGSS',4),'CL']],
    ['bw','Black & White',[...series('BW',7),'DRV','BW8','BW9','BW10','BW11']],
    ['xy','XY',['XY1','XY2','XY3','XY4','XY5','DCR','XY6','XY7','XY8','XY9','GEN','XY10','XY11','XY12']],
    ['sm','Sun & Moon',['SM1','SM2','SM3','SM35','SM4','SM5','SM6','SM7','DRM','SM8','SM9','DET','SM10','SM11','HIF','SM12']],
    ['swsh','Sword & Shield',['SWSH1','SWSH2','SWSH3','CPA','SWSH4','SWSH5','SWSH6','SWSH7','Ann25th','SWSH8','SWSH9','SWSH10','PGO','SWSH11','SWSH12','CZ']],
    ['sv','Scarlet & Violet',['SV1','sv2','sv3','sv3-5','sv4','sv4-5','sv5','sv6','sv6-5','sv7','sv8','sv8-5','sv9','sv10','zsv10-5','rsv10-5']],
    ['mega','Mega Evolution',['me1','me2','me2-5','me3','me4','me5','me5-5','me6']]
  ].map(([id,name,keys])=>Object.freeze({id,name,keys:Object.freeze(keys.map(core.key))})));
  const milestones=Object.freeze([{percent:25,name:'Explorer',perSet:40,cap:600},{percent:75,name:'Curator',perSet:80,cap:1200},{percent:100,name:'Master',perSet:160,cap:2400}].map(Object.freeze));
  const eraFor=id=>eras.find(e=>e.id===id);
  function plan(id,catalog,acq,dust){
    const era=eraFor(id);if(!era||!Array.isArray(catalog))return null;
    const sets=era.keys.map(key=>{const hits=catalog.filter(s=>core.key(s?.id)===key);return hits.length===1&&core.eligibleSet(hits[0],'tcg',acq,dust)?hits[0]:null;});
    return {era,sets,missing:era.keys.filter((_,i)=>!sets[i])};
  }
  function prepare(id,sets){
    const era=eraFor(id);if(!era||!Array.isArray(sets)||sets.length!==era.keys.length)return null;
    const ordered=era.keys.map(k=>{const hits=sets.filter(s=>s?.setKey===k);return hits.length===1&&hits[0].source==='tcg'&&Number.isSafeInteger(hits[0].total)&&hits[0].total>0&&hits[0].eligible?.size===hits[0].total?hits[0]:null;});
    if(ordered.some(s=>!s))return null;
    return {era,sets:ordered};
  }
  function progress(state,prepared){
    if(!prepared)return null;
    const checked=prepare(prepared.era?.id,prepared.sets);if(!checked)return null;
    const rows=checked.sets.map(s=>{const p=core.progress(state,s);return {key:s.setKey,name:s.name,owned:p.owned,total:p.total};});
    const ledger=state?.collectionEraMasteryV1;
    const goals=milestones.map(m=>{const claimId=`tcg:${checked.era.id}:${m.percent}`,completed=rows.filter(s=>s.owned>=Math.ceil(s.total*m.percent/100)).length;return {...m,claimId,completed,needed:rows.length,coins:Math.min(m.cap,m.perSet*rows.length),complete:completed===rows.length,claimed:ledger?.[claimId]===true};});
    return {era:checked.era,rows,goals,owned:rows.reduce((sum,s)=>sum+s.owned,0),total:rows.reduce((sum,s)=>sum+s.total,0)};
  }
  function claim(state,prepared,percent,persist){
    const m=progress(state,prepared)?.goals.find(x=>x.percent===percent),ledger=state?.collectionEraMasteryV1,balance=state?.profile?.coins;
    if(!m?.complete||m.claimed||!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+m.coins)||typeof persist!=='function'||ledger!=null&&(typeof ledger!=='object'||Array.isArray(ledger)))return {ok:false,reason:'unavailable'};
    const before=state.profile,had=Object.prototype.hasOwnProperty.call(state,'collectionEraMasteryV1');
    state.profile={...before,coins:balance+m.coins};state.collectionEraMasteryV1={...ledger,[m.claimId]:true};
    try{if(persist()!==true)throw Error('save failed');return {ok:true,coins:m.coins};}
    catch(_){state.profile=before;if(had)state.collectionEraMasteryV1=ledger;else delete state.collectionEraMasteryV1;return {ok:false,reason:'save'};}
  }
  return {eras,milestones,plan,prepare,progress,claim};
});
