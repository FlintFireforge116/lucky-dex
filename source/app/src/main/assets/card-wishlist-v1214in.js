/* Exact-print wishlist. Goals are not purchases; no currency or inventory mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexWishlist=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const MAX=500, str=(v,n=240)=>typeof v==='string'?v.trim().slice(0,n):'';
  function record(card){
    const rawId=card?.id,rawSet=card?.setId||card?.set?.id;if(typeof rawId!=='string'||rawId.length>240||typeof rawSet!=='string'||rawSet.length>240)return null;
    const id=str(rawId),setId=str(rawSet),source=card?.source||(/^[ABC]\d+[a-z]?$/i.test(setId)?'tcgp':'tcg');
    if(!id||!setId||!['tcg','tcgp'].includes(source)||!str(card.name))return null;
    return {id,source,setId,name:str(card.name),setName:str(card.setName||card.set?.name)||setId,number:str(String(card.localId??card.number??''),60)};
  }
  const key=c=>{const r=record(c);return r?JSON.stringify([r.source,r.id]):'';};
  function list(state){const out=[],seen=new Set();for(const c of (Array.isArray(state?.cardWishlist)?state.cardWishlist:[])){const r=record(c),k=key(r);if(r&&!seen.has(k)){out.push(r);seen.add(k);}if(out.length>=MAX)break;}return out;}
  function has(state,card){const k=key(card);return !!k&&list(state).some(c=>key(c)===k);}
  function toggle(state,card,save){const r=record(card);if(!state||!r)return {ok:false,reason:'identity'};const prior=state.cardWishlist,items=list(state),k=key(r),exists=items.some(c=>key(c)===k);if(!exists&&items.length>=MAX)return {ok:false,reason:'limit'};state.cardWishlist=exists?items.filter(c=>key(c)!==k):[...items,r];try{if(save()!==true)throw Error('save');}catch(_){if(prior===undefined)delete state.cardWishlist;else state.cardWishlist=prior;return {ok:false,reason:'save'};}return {ok:true,added:!exists};}
  function ownershipIndex(state){const counts=new Map();for(const c of Object.values(state?.cards||{})){const k=key(c);if(k&&Number.isSafeInteger(c.count)&&c.count>0)counts.set(k,(counts.get(k)||0)+c.count);}return counts;}
  function owned(state,card){return ownershipIndex(state).get(key(card))||0;}
  return {MAX,record,key,list,has,toggle,owned,ownershipIndex};
});
