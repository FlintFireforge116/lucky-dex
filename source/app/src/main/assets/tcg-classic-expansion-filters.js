(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.LuckyDexClassicExpansionFilters=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 // null means unrestricted; [] means explicitly no expansions. Never widen.
 function selection(value){
  if(value===undefined||value===null)return null;
  if(!Array.isArray(value)||value.some(s=>typeof s!=='string'||!s.trim()))throw new TypeError('Expected expansion IDs or null');
  return new Set(value);
 }
 function compile(filters={},formatAllows=()=>true){
  if(!filters||typeof filters!=='object'||Array.isArray(filters))throw new TypeError('Expected filter object');
  if(typeof formatAllows!=='function')throw new TypeError('Expected format predicate');
  const pokemon=selection(filters.pokemon),trainer=selection(filters.trainer),energy=selection(filters.energy);
  return card=>{
   if(!card||!formatAllows(card))return false;
   // Physical Basic Energy is not a Special Energy selection. Existing eligibility rules remain authoritative.
   const scope=card.kind==='pokemon'?pokemon:card.kind==='trainer'?trainer:card.kind==='energy'&&card.specialEnergy===true?energy:null;
   return scope===null||scope.has(card.setId);
  };
 }
 return Object.freeze({compile});
});
