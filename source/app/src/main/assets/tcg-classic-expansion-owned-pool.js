(function(root,factory){
 const filters=typeof module==='object'&&module.exports?require('./tcg-classic-expansion-filters.js'):root.LuckyDexClassicExpansionFilters;
 const api=factory(filters);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LuckyDexClassicExpansionOwnedPool=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(filters){
 'use strict';
 // Input is the existing Classic projected ownership rows, not raw collection records.
 function build(rows,cardById,selection={},formatAllows=()=>true){
  if(!Array.isArray(rows)||typeof cardById!=='function')throw new TypeError('Expected projected rows and card lookup');
  const allows=filters.compile(selection,formatAllows),owned=new Map(),cards=new Map();
  for(const row of rows){
   if(typeof row?.gameplayId!=='string')continue;
   const card=cardById(row.gameplayId),quantity=Number(row.quantity);
   if(!card||card.id!==row.gameplayId||!Number.isSafeInteger(quantity)||quantity<=0)continue;
   if(!card.battleEnabled||card.deckEligible===false||card.basicEnergy||!allows(card))continue;
   const total=(owned.get(card.id)||0)+quantity;
   if(!Number.isSafeInteger(total))throw new RangeError('Owned quantity overflow');
   owned.set(card.id,total);cards.set(card.id,card);
  }
  return {pool:[...cards.values()],owned};
 }
 return Object.freeze({build});
});
