/* Resolve a gameplay card to a verified collection print; no spending or inventory mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LuckyDexDeckAcquisition=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const norm=x=>String(x??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
 const number=x=>{const s=String(x??'').trim().toUpperCase();return /^\d+$/.test(s)?String(Number(s)):s;};
 const setKey=x=>String(x??'').replace(/^library:/i,'').toLowerCase();
 async function resolve(id,services){
  const {data,art,dust,acquisition,rarity,wishlist}=services,card=data?.cardById(id);
  if(!card?.battleEnabled||card.deckEligible===false||!art||!dust||!wishlist)return {ok:false,reason:'unavailable'};
  try{
   const meta=data.SETS.find(s=>s.id===card.setId),catalog=await art.catalog();
   if(!Array.isArray(catalog)||!meta)return {ok:false,reason:'unavailable'};
   const direct=catalog.filter(s=>setKey(s.id)===setKey(card.setId));
   const sets=direct.length?direct:catalog.filter(s=>norm(s.name)===norm(meta.name));
   if(sets.length!==1)return {ok:false,reason:'identity'};
   const set=sets[0],full=await art.prepareSet(set);
   if(full?.id!==set.id||!Array.isArray(full.cards))return {ok:false,reason:'unavailable'};
   const matches=full.cards.filter(c=>c?.source==='tcg'&&number(c.localId??c.number)===number(card.number)&&norm(c.name)===norm(card.name));
   // A shared gameplay card can have multiple collection variants. Do not select one arbitrarily.
   if(matches.length!==1)return {ok:false,reason:'identity'};
   const print=matches[0],record=wishlist.record(print);
   if(!record||record.setId!==set.id||full.cards.filter(c=>c.id===record.id).length!==1)return {ok:false,reason:'identity'};
   const projected=data.projectOwnedCards([{...print,count:1}]);
   if(!record||projected.length!==1||projected[0].gameplayId!==card.id)return {ok:false,reason:'identity'};
   return {ok:true,card:record,price:dust.quote(print,{...set,cardCount:full.cardCount||set.cardCount},'tcg',acquisition,rarity)?.price??null};
  }catch(_){return {ok:false,reason:'unavailable'};}
 }
 return {resolve};
});
