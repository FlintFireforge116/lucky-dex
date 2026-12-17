/* Browse one authoritative booster set at a time; no pack purchase or opening. */
(function(root){
  'use strict';
  const $=id=>document.getElementById(id),core=root.LuckyDexDustRedemption;
  let sets=[],full=null,rows=[],request=0,source='tcg',pending=null,limit=40,busy=false,target=null,returnTo=null;
  const acq=()=>root.LuckyDexCardAcquisition,rarity=()=>root.LuckyDexCardRarity;
  const q=card=>core.quote(card,full,source,acq(),rarity());
  const liveOwned=card=>core.ownership(state.cards,card,full,source,rows);
  function clearPending(){pending=null;if($('dustCardBuyConfirm'))$('dustCardBuyConfirm').hidden=true;}
  function message(text){if($('dustCardBuyMessage'))$('dustCardBuyMessage').textContent=text;}
  function render(){
    clearPending();$('dustCardBuyBalance').textContent=fmt(state.profile.dust||0);
    if(!full)return;
    const query=$('dustCardBuySearch').value.trim().toLowerCase(),include=$('dustCardBuyOwned').checked,filter=$('dustCardBuyRarity').value;
    const valid=[],relevant=core.relevantCards(state.cards,full,rows);
    for(const card of rows){if(target&&card.id!==target.id||$('dustCardBuyWishlist')?.checked&&!root.LuckyDexWishlist?.has(state,card))continue;const offer=q(card);if(!offer||filter&&offer.rarityClass!==filter||query&&![card.name,card.localId,card.number,offer.rarity].some(x=>String(x??'').toLowerCase().includes(query)))continue;
      const owned=core.ownership(relevant,card,full,source,rows);if(owned.blocked||(!include&&owned.count))continue;valid.push({card,offer,owned});}
    const grid=$('dustCardBuyGrid');grid.innerHTML=valid.slice(0,limit).map(({card,offer,owned})=>`<article class="promo-card"><button class="promo-card-art" type="button" data-dust-view="${escapeHtml(card.id)}"><img loading="lazy" src="${escapeHtml(card.image)}" alt="${escapeHtml(card.name)}"></button><div class="promo-card-copy"><b>${escapeHtml(card.name)}</b><span>#${escapeHtml(String(card.localId??card.number))} · ${escapeHtml(offer.rarity)} · Owned ${owned.count}</span><button class="primary" type="button" data-dust-buy="${escapeHtml(card.id)}" ${state.profile.dust>=offer.price?'':'disabled'}>✦ ${fmt(offer.price)} DUST</button></div></article>`).join('');
    if(!valid.length)grid.textContent=target?'This exact print is not available for Dust redemption in this set. Reload or change filters to browse.':'No eligible cards match. Change the filters or show owned cards.';
    $('dustCardBuyMore').hidden=valid.length<=limit;message(`${fmt(valid.length)} eligible prints · showing ${fmt(Math.min(valid.length,limit))}`);
    grid.querySelectorAll('[data-dust-view]').forEach(el=>el.onclick=()=>{const c=rows.find(row=>row.id===el.dataset.dustView);if(c)openCardModal(c);});
    grid.querySelectorAll('[data-dust-buy]').forEach(el=>el.onclick=()=>{const card=rows.find(row=>row.id===el.dataset.dustBuy),offer=q(card);if(!offer)return;const owned=liveOwned(card);if(owned.blocked||state.profile.dust<offer.price)return;pending={id:offer.id,price:offer.price,count:owned.count,request};$('dustCardBuyConfirmText').textContent=`Redeem 1 × ${card.name} (#${card.localId??card.number}) from ${full.name} for ${fmt(offer.price)} Dust?`; $('dustCardBuyConfirm').hidden=false;$('dustCardBuyConfirm').scrollIntoView?.({block:'nearest'});});
  }
  async function loadSet(){
    const token=++request,wanted=$('dustCardBuySet').value,chosen=sets.find(s=>s.id===wanted);full=null;rows=[];clearPending();$('dustCardBuyGrid').textContent='Loading cards…';$('dustCardBuyMore').hidden=true;message('');if(!chosen)return;
    try{const result=source==='tcg'?await root.LuckyDexCardArt.prepareSet(chosen):await root.LuckyDexPocket.setDetail(chosen.id);if(token!==request)return;if(!result||!Array.isArray(result.cards)||!result.cards.length||result.id!==chosen.id)throw Error('unavailable');full={...chosen,cardCount:result.cardCount||chosen.cardCount};rows=result.cards;limit=40;render();}catch(_){if(token===request){$('dustCardBuyGrid').textContent='Card data unavailable. Try this set again when connected.';}}
  }
  async function loadCatalog(){
    const token=++request;source=$('dustCardBuySource').value;sets=[];full=null;rows=[];clearPending();$('dustCardBuySet').innerHTML='<option>Loading sets…</option>';$('dustCardBuyGrid').textContent='Loading catalogue…';$('dustCardBuyMore').hidden=true;message('');
    try{const result=source==='tcg'?await root.LuckyDexCardArt.catalog({includeSnap99:true}):await root.LuckyDexPocket.catalog();if(token!==request)return;sets=(result||[]).filter(s=>core.setEligible(s,source,acq())).sort((a,b)=>String(a.name).localeCompare(String(b.name)));$('dustCardBuySet').innerHTML=sets.map(s=>`<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');if(!sets.length)throw Error('no sets');if(target){const selected=sets.find(s=>s.id===target.setId);if(!selected){$('dustCardBuyGrid').textContent='This exact set is not eligible or available for Dust redemption. Choose another set to browse.';return;}$('dustCardBuySet').value=selected.id;}await loadSet();}catch(_){if(token===request){$('dustCardBuySet').innerHTML='<option value="">No sets available</option>';$('dustCardBuyGrid').textContent='Catalogue unavailable. Try again when connected.';}}
  }
  function confirm(){
    if(busy||!pending||pending.request!==request||!full)return;const expected=pending,card=rows.find(c=>c.id===expected.id);clearPending();busy=true;
    try{const result=core.redeem(state,card,full,source,rows,expected,{acquisition:acq(),rarity:rarity(),save:()=>save(),salvage:card=>dustValueForCard(card),milestones:id=>checkCardMilestones(id,source)});render();renderDustExchange();showToast(result.ok?`${card.name} added to your binder · −${fmt(result.price)} Dust`:result.reason==='save'?'Redemption could not be saved. No Dust spent.':result.reason==='funds'?'Not enough Card Dust.':'Card or ownership changed. Please review again.');}finally{busy=false;}
  }
  function open(card=null,onClose=null){const dialog=$('dustCardBuyDialog');if(!dialog||dialog.open)return;returnTo=typeof onClose==='function'?onClose:null;target=card&&root.LuckyDexWishlist?.record(card)||null;if(target){$('dustCardBuySource').value=target.source;$('dustCardBuySearch').value='';$('dustCardBuyRarity').value='';$('dustCardBuyOwned').checked=true;if($('dustCardBuyWishlist'))$('dustCardBuyWishlist').checked=false;}$('dustCardBuyBalance').textContent=fmt(state.profile.dust||0);dialog.showModal();return loadCatalog();}
  root.LuckyDexDustShop={openFor:(card,onClose)=>open(card,onClose),refresh:()=>{if($('dustCardBuyDialog')?.open&&full)render();}};
  $('dustCardBuyOpen')?.addEventListener('click',()=>open());$('dustCardBuyClose')?.addEventListener('click',()=>$('dustCardBuyDialog').close());$('dustCardBuyDialog')?.addEventListener('close',()=>{request++;clearPending();full=null;rows=[];target=null;const done=returnTo;returnTo=null;done?.();});
  $('dustCardBuySource')?.addEventListener('change',()=>{target=null;return loadCatalog();});$('dustCardBuySet')?.addEventListener('change',()=>{target=null;return loadSet();});$('dustCardBuyReload')?.addEventListener('click',()=>target?loadCatalog():sets.length?loadSet():loadCatalog());
  for(const id of ['dustCardBuySearch','dustCardBuyRarity','dustCardBuyOwned','dustCardBuyWishlist'])$(id)?.addEventListener(id==='dustCardBuySearch'?'input':'change',()=>{target=null;limit=40;render();});
  $('dustCardBuyMore')?.addEventListener('click',()=>{limit+=40;render();});$('dustCardBuyCancel')?.addEventListener('click',clearPending);$('dustCardBuyAccept')?.addEventListener('click',confirm);
})(window);
