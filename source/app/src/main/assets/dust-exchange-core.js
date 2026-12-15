(function(root,factory){
  const api=factory();
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.LuckyDexDustExchangeCore=api;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';
  const text=value=>String(value??'').trim();
  const key=value=>text(value).toLowerCase();
  const finite=value=>Number.isFinite(Number(value))?Number(value):0;
  function normalizeKeepCopies(value){return Math.max(1,Math.min(99,Math.round(finite(value)||1)));}
  // Decks share a binder, so reserve the maximum needed by any one deck.
  // Unresolved identities are excluded if there are saved decks in that format.
  function deckReserve(card,decks,project){
    if(decks==null||Array.isArray(decks)&&!decks.length)return 1;
    if(!Array.isArray(decks)||decks.some(d=>!Array.isArray(d?.cards)))return Infinity;
    let projected;try{projected=project?.([card]);}catch(_){return Infinity;}
    if(!Array.isArray(projected)||projected.length!==1||!projected[0]?.gameplayId)return Infinity;
    const id=projected[0].gameplayId;
    return Math.max(1,...decks.map(d=>d.cards.filter(x=>x===id).length));
  }
  // A Cup locks a roster independently of the editable deck library. Include
  // it in duplicate protection until the run ends, even if the original deck
  // is edited or deleted. Classic checkpoints archive terminal runs by ID.
  function reservationDecks(state,source){
    const saved=(source==='tcg'?state?.tcgClassicBattle:state?.tcgpBattle)?.decks;
    if(saved!=null&&!Array.isArray(saved))return saved;
    const result=[...(saved||[])];
    if(source==='tcgp'){
      const run=state?.tcgpBattle?.pocketCupV1;
      if(run?.status==='ready')result.push(run.deck);
    }else if(source==='tcg'){
      const envelope=state?.tcgClassicTournamentOwned,run=envelope?.tournament;
      if(run&&!((Array.isArray(envelope.history)?envelope.history:[]).some(record=>record?.id===run.id&&run.id)))result.push(run.player);
    }
    return result;
  }
  function requiredKeep(card,keepCopies=1,hooks={}){
    const reserve=hooks.reserveFor?hooks.reserveFor(card):1;
    return Number.isSafeInteger(reserve)&&reserve>=1?Math.max(normalizeKeepCopies(keepCopies),reserve):Infinity;
  }
  function spareCount(card,keepCopies=1,hooks={}){
    const owned=Number(card?.count);if(!Number.isSafeInteger(owned)||owned<=normalizeKeepCopies(keepCopies)||hooks.isProtected?.(card))return 0;
    return Math.max(0,owned-requiredKeep(card,keepCopies,hooks));
  }
  function matches(card,filters={},hooks={}){
    const query=key(filters.query),set=key(filters.set),legacyRarity=key(filters.rarity),rarities=(Array.isArray(filters.rarities)?filters.rarities:[]).map(key).filter(Boolean),dustValue=text(filters.dustValue);
    const cardSet=text(hooks.setFor?.(card)??card?.setName??card?.setId);
    const cardRarity=text(hooks.rarityFor?.(card)??card?.rarity);
    const value=finite(hooks.valueFor?.(card));
    if(query&&!([card?.name,card?.localId,card?.id].some(v=>key(v).includes(query))))return false;
    if(set&&key(cardSet)!==set)return false;
    if(rarities.length&&!rarities.includes(key(cardRarity)))return false;
    if(!rarities.length&&legacyRarity&&key(cardRarity)!==legacyRarity)return false;
    if(dustValue!==''&&String(value)!==String(finite(dustValue)))return false;
    return true;
  }
  function buildBatch(cards=[],filters={},keepCopies=1,hooks={}){
    const keep=normalizeKeepCopies(keepCopies),rows=[];
    for(const card of cards||[]){
      if(!card||hooks.isProtected?.(card)||!matches(card,filters,hooks))continue;
      const owned=Math.max(0,Math.trunc(finite(card.count))),value=Math.max(0,finite(hooks.valueFor?.(card)));
      if(owned<=keep||!value)continue;const floor=requiredKeep(card,keep,hooks),qty=spareCount(card,keep,hooks);if(!qty)continue;
      rows.push({id:String(card.id),name:text(card.name)||'Card',owned,keep:floor,qty,value,gain:qty*value});
    }
    const rarities=(Array.isArray(filters.rarities)?filters.rarities:[]).map(text).filter(Boolean);
    return {filters:{query:text(filters.query),set:text(filters.set),rarity:rarities.length?'':text(filters.rarity),rarities,dustValue:text(filters.dustValue)},keepCopies:keep,rows,cardTypes:rows.length,copies:rows.reduce((n,r)=>n+r.qty,0),dust:rows.reduce((n,r)=>n+r.gain,0)};
  }
  function applyBatch(cardsById,batch,hooks={}){
    const rows=Array.isArray(batch?.rows)?batch.rows:[];
    const seen=new Set();
    for(const row of rows){
      if(!row||seen.has(row.id))return {ok:false,reason:'changed'};seen.add(row.id);
      const card=cardsById?.[row.id];
      if(!card)return {ok:false,reason:'changed'};
      const liveValue=Math.max(0,finite(hooks.valueFor?.(card)));
      if(hooks.isProtected?.(card)||Math.trunc(finite(card.count))!==row.owned||liveValue!==row.value)return {ok:false,reason:'changed'};
      if(row.keep!==requiredKeep(card,batch.keepCopies,hooks)||row.qty!==spareCount(card,batch.keepCopies,hooks)||row.qty<1||liveValue<=0||row.gain!==row.qty*liveValue)return {ok:false,reason:'changed'};
    }
    for(const row of rows)cardsById[row.id].count-=row.qty;
    return {ok:true,dust:rows.reduce((n,r)=>n+r.qty*r.value,0),copies:rows.reduce((n,r)=>n+r.qty,0),cardTypes:rows.length};
  }
  return {normalizeKeepCopies,deckReserve,reservationDecks,requiredKeep,spareCount,matches,buildBatch,applyBatch};
});
