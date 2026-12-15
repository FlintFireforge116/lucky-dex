/* Set mastery bonuses are separate from the original automatic milestones. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexCollectionMastery=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const key=x=>String(x??'').trim().replace(/^library:/i,'').toLowerCase();
  const name=x=>String(x??'').normalize('NFC').trim().toLowerCase();
  const number=x=>{const s=String(x??'').trim().toUpperCase();const m=s.match(/^(\d+)(?:\/\d+)?$/);return m?m[1].replace(/^0+(?=\d)/,''):s;};
  const rowSet=c=>key(c?._librarySetKey||c?.set?.id||c?.setId);
  const identity=c=>String(c?._libraryCanonicalId||c?.id||'').trim();
  const numName=c=>JSON.stringify([number(c?.localId??c?.number),name(c?.name)]);
  function sourceOf(c){if(c?.source)return c.source;const raw=String(c?.set?.id||c?.setId||'');return !/^library:/i.test(raw)&&/^[ABC]\d+[a-z]?$/i.test(raw)?'tcgp':'tcg';}
  function eligibleSet(stub,source,acquisition,dust){return !!stub?.id&&!stub._lentalSet&&dust?.setEligible(stub,source,acquisition)===true;}
  function prepare(stub,full,source,acquisition,dust,catalog=[]){
    if(!eligibleSet(stub,source,acquisition,dust)||key(stub.id)!==key(full?.id))return null;
    const total=stub.cardCount?.total,rows=full?.cards;
    // A partially installed ZIP or incomplete fallback must not redefine completion.
    if(!Number.isSafeInteger(total)||total<1||!Array.isArray(rows)||rows.length!==total||full.cardCount?.total!==total)return null;
    const ids=new Map(),canon=new Map(),byNumber=new Map(),eligible=new Set();
    for(const c of rows){
      const id=String(c?.id||'').trim(),canonical=identity(c);
      if(!id||!canonical||!c.name||!number(c.localId??c.number)||rowSet(c)!==key(stub.id)||sourceOf(c)!==source||ids.has(id)||canon.has(canonical))return null;
      ids.set(id,canonical);canon.set(canonical,canonical);
      const nn=numName(c);if(!byNumber.has(nn))byNumber.set(nn,[]);byNumber.get(nn).push(canonical);
      if(!c._fixedProduct&&!c._achievementReward&&!c._promo&&!c._promoOnly&&acquisition.classify(c,stub)==='booster')eligible.add(canonical);
    }
    if(!eligible.size)return null;
    const knownKeys=new Set(catalog.map(s=>key(s.id)));
    const legacyName=source==='tcg'&&name(stub.name)&&catalog.filter(s=>name(s.name)===name(stub.name)).length===1?name(stub.name):'';
    return {source,setKey:key(stub.id),name:stub.name,total:eligible.size,ids,canon,byNumber,eligible,knownKeys,legacyName};
  }
  function progress(state,set){
    if(!set)return null;
    const owned=new Set();
    for(const c of Object.values(state?.cards||{})){
      if(!c||sourceOf(c)!==set.source||!Number.isSafeInteger(c.count)||c.count<1||c._fixedProduct||c._achievementReward||c._promo||c._promoOnly)continue;
      const sameSet=rowSet(c)===set.setKey;
      const legacySet=!sameSet&&set.legacyName&&!c._librarySetKey&&!c._libraryCanonicalId&&!/^library:/i.test(String(c.set?.id||c.setId||''))&&!set.knownKeys.has(rowSet(c))&&name(c.set?.name||c.setName)===set.legacyName;
      if(!sameSet&&!legacySet)continue;
      const canonical=String(c._libraryCanonicalId||'').trim(),id=String(c.id||'').trim(),exact=set.ids.get(id),canonicalHit=set.canon.get(canonical);
      // Conflicting or unresolved canonical identity is not a legacy alias.
      if(canonical&&(!canonicalHit||exact&&exact!==canonicalHit))continue;
      let match=canonicalHit||exact;
      if(!match&&!canonical){const hits=set.byNumber.get(numName(c));if(hits?.length===1)match=hits[0];}
      if(set.eligible.has(match))owned.add(match);
    }
    const ledger=state?.collectionMasteryV1;
    const milestones=[75,100].map(percent=>{const claimId=`${set.source}:${set.setKey}:${percent}`,needed=Math.ceil(set.total*percent/100),dust=Math.max(1,Math.min(percent===75?100:200,Math.floor(set.total/(percent===75?4:2))));return {percent,claimId,needed,dust,complete:owned.size>=needed,claimed:ledger?.[claimId]===true};});
    return {owned:owned.size,total:set.total,milestones};
  }
  function claim(state,set,percent,persist){
    const m=progress(state,set)?.milestones.find(x=>x.percent===percent),ledger=state?.collectionMasteryV1,balance=state?.profile?.dust;
    if(!m?.complete||m.claimed||!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(balance+m.dust)||typeof persist!=='function'||ledger!=null&&(typeof ledger!=='object'||Array.isArray(ledger)))return {ok:false,reason:'unavailable'};
    const before=state.profile,had=Object.prototype.hasOwnProperty.call(state,'collectionMasteryV1');
    state.profile={...before,dust:balance+m.dust};state.collectionMasteryV1={...ledger,[m.claimId]:true};
    try{if(persist()!==true)throw Error('save failed');return {ok:true,dust:m.dust};}
    catch(_){state.profile=before;if(had)state.collectionMasteryV1=ledger;else delete state.collectionMasteryV1;return {ok:false,reason:'save'};}
  }
  return {key,eligibleSet,prepare,progress,claim};
});
