/* Exact-print Dust redemption. No pack RNG or alternate reward route. */
(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexDustRedemption=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const PRICES=Object.freeze({common:15,uncommon:30,rare:60,'double-rare':120,ultra:250,illustration:250,'special-illustration':500,'historic-chase':1000,secret:1000});
  const norm=x=>String(x??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const number=x=>{const s=String(x??'').trim().toUpperCase();return /^\d+$/.test(s)?String(Number(s)):s;};
  const setKey=x=>String(x??'').replace(/^library:/i,'').toLowerCase();
  const cardSet=c=>c?.set?.id||c?.setId||'';
  const cardNum=c=>number(c?.localId??c?.number);
  function setEligible(set,source,acquisition){
    if(!set?.id||!acquisition||set._fixedProduct||set._achievementReward||set._promo)return false;
    if(source==='tcg')return !!set._libraryKey&&acquisition.boosterProductEligible?.(set,'tcg')===true;
    return source==='tcgp'&&/^[ABC]\d+[a-z]?$/i.test(set.id)&&acquisition.setBoosterCatalogEligible?.(set)===true;
  }
  function quote(card,set,source,acquisition,rarity){
    if(!setEligible(set,source,acquisition)||!card?.id||!card.name||!cardNum(card)||!card.image||card._fixedProduct||card._achievementReward||card._promo||card._promoOnly)return null;
    if(card.source&&card.source!==source||!cardSet(card)||setKey(cardSet(card))!==setKey(set.id))return null;
    if(acquisition.classify?.(card,set)!=='booster')return null;
    const classification=rarity?.classify?.(card,set),cls=classification?.rarityClass;
    const price=PRICES[cls];if(!Number.isSafeInteger(price)||price<=0)return null;
    return {id:String(card.id),price,rarity:classification.originalRarity||card.rarity||cls,rarityClass:cls};
  }
  function sameLegacy(c,card,set){
    return !!cardNum(c)&&cardNum(c)===cardNum(card)&&norm(c.name)===norm(card.name)&&
      (setKey(cardSet(c))===setKey(set.id)||!!norm(c.setName||c.set?.name)&&norm(c.setName||c.set?.name)===norm(set.name));
  }
  function relevantCards(cards,set,setCards=[]){
    const ids=new Set(setCards.map(c=>String(c.id))),canon=new Set(setCards.map(c=>c._libraryCanonicalId).filter(Boolean)),name=norm(set.name),key=setKey(set.id);
    return Object.fromEntries(Object.entries(cards||{}).filter(([id,c])=>ids.has(id)||ids.has(c?.id)||canon.has(c?._libraryCanonicalId)||setKey(cardSet(c))===key||!!name&&norm(c?.setName||c?.set?.name)===name));
  }
  function ownership(cards,card,set,source,setCards=[]){
    const hits=[],legacy=[];
    for(const [id,c] of Object.entries(cards||{})){
      const format=c?.source||(/^[ABC]\d+[a-z]?$/i.test(cardSet(c))?'tcgp':'tcg');
      if(format!==source||c?._fixedProduct||c?._achievementReward||c?._promo||c?._promoOnly)continue;
      if(id===card.id||c.id===card.id||card._libraryCanonicalId&&c._libraryCanonicalId===card._libraryCanonicalId)hits.push({id,c});
      else if(set.id!=='SNAP99'&&!c._libraryCanonicalId&&sameLegacy(c,card,set))legacy.push({id,c});
    }
    // Never guess which legacy copy belongs to a variant with shared name and number.
    const variants=setCards.filter(other=>other.id!==card.id&&cardNum(other)===cardNum(card)&&norm(other.name)===norm(card.name));
    if(hits.length>1||legacy.length>1||legacy.length&&(hits.length||variants.length))return {blocked:true,count:0};
    const match=hits[0]||legacy[0];
    if(!match&&Object.prototype.hasOwnProperty.call(cards||{},card.id))return {blocked:true,count:0};
    if(!match)return {id:card.id,count:0};
    if(!Number.isSafeInteger(match.c.count)||match.c.count<1)return {blocked:true,count:0};
    return {id:match.id,count:match.c.count,row:match.c};
  }
  function newOwned(card,set,source){
    const row={id:card.id,name:card.name,image:card.image,localId:card.localId??card.number,setId:card.set?.id||set.id,setName:card.set?.name||set.name,setTotal:Number(set.cardCount?.total||0),source,rarity:card.rarity||'Unknown',count:1,firstPulled:Date.now(),setRelease:set.releaseDate||''};
    for(const key of ['subtypes','subtype','supertype','category','type','_foil','finish','_libraryNative','_librarySetKey','_libraryCanonicalId','_libraryVariant','_artSource','_artIdentityVerified','_tcgpFallbacks','_limitlessSetCode','_pocketImageFile','_pocketNative'])if(card[key]!=null)row[key]=Array.isArray(card[key])?[...card[key]]:card[key];
    return row;
  }
  function redeem(state,card,set,source,setCards,expected,hooks){
    const matches=(Array.isArray(setCards)?setCards:[]).filter(row=>row?.id===card?.id);
    if(matches.length!==1)return {ok:false,reason:'changed'};
    card=matches[0]; // Resolve from the loaded catalogue, not caller-provided card metadata.
    const q=quote(card,set,source,hooks.acquisition,hooks.rarity);
    if(!q||!expected||expected.id!==q.id||expected.price!==q.price)return {ok:false,reason:'changed'};
    if(!state?.cards||!state.profile||!Number.isSafeInteger(state.profile.dust)||state.profile.dust<q.price)return {ok:false,reason:'funds'};
    const owned=ownership(state.cards,card,set,source,setCards);
    if(owned.blocked||owned.count!==expected.count||!Number.isSafeInteger(owned.count+1))return {ok:false,reason:'changed'};
    if(hooks.salvage&&Number(hooks.salvage(owned.row||newOwned(card,set,source)))>=q.price)return {ok:false,reason:'changed'};
    const profile={...state.profile},oldMilestones=state.claimedMilestones?JSON.parse(JSON.stringify(state.claimedMilestones)):null;
    const prior=owned.row;
    state.cards[owned.id]=prior?{...prior,count:owned.count+1}:newOwned(card,set,source);
    state.profile.dust-=q.price;
    try{
      if(!prior)hooks.milestones?.(state.cards[owned.id].setId);
      if(hooks.save()!==true)throw new Error('save failed');
    }catch(_){
      if(prior)state.cards[owned.id]=prior;else delete state.cards[owned.id];
      state.profile=profile;if(oldMilestones)state.claimedMilestones=oldMilestones;
      return {ok:false,reason:'save'};
    }
    return {ok:true,id:owned.id,count:owned.count+1,price:q.price};
  }
  return {PRICES,setEligible,quote,relevantCards,ownership,redeem};
});
