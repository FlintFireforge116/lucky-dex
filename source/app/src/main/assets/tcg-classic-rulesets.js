// Shared, opt-in Classic30 challenge restrictions. Never replaces core legality.
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.LuckyDexClassicTCGRulesets=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(classic){
 'use strict';
 const TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Dragon','Colorless'];
 const STAGES=['Basic','Stage 1','Stage 2','Baby','Level-Up','LEGEND','Restored','BREAK','VMAX','VSTAR','V-UNION'];
 const KINDS=['pokemon','trainer','energy'];
 const MECHANICS=['ex','GX','V','VMAX','VSTAR','V-UNION','Mega','Tag Team','Radiant','Prism Star','Star','Level-Up','BREAK','LEGEND','Rule Box'];
 const SETS=new Set(classic.SETS.map(s=>s.id));
 const FIELDS=['schema','allowedSets','pokemonTypes','pokemonStages','bannedMechanics','bannedCardIds','maxHP','minHP','maxPrizeValue','minPokemon','maxPokemon','minTrainers','maxTrainers','minSpecialEnergy','maxSpecialEnergy'];
 function normalize(input={}){
  if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('Ruleset must be an object.');
  for(const key of Object.keys(input))if(!FIELDS.includes(key))throw new Error('Unknown ruleset field: '+key);
  if(input.schema!==undefined&&input.schema!==1)throw new Error('Unsupported ruleset schema.');
  const out={schema:1};
  for(const [key,valid] of [['allowedSets',SETS],['pokemonTypes',new Set(TYPES)],['pokemonStages',new Set(STAGES)],['bannedMechanics',new Set(MECHANICS)],['bannedCardIds',null]]){
   if(input[key]===undefined)continue;
   if(!Array.isArray(input[key])||input[key].some(v=>typeof v!=='string'||!(valid?valid.has(v):classic.cardById(v))))throw new Error('Invalid '+key+'.');
   if(key.startsWith('allowed')||key.startsWith('pokemon'))if(!input[key].length)throw new Error(key+' cannot be empty.');
   out[key]=Object.freeze([...new Set(input[key].map(v=>key==='bannedCardIds'?classic.cardById(v).id:v))].sort());
  }
  for(const [key,max,min] of [['minHP',1000,1],['maxHP',1000,1],['maxPrizeValue',3,1],...['Pokemon','Trainers','SpecialEnergy'].flatMap(k=>[['min'+k,30,0],['max'+k,30,0]])]){
   if(input[key]===undefined)continue;
   if(!Number.isInteger(input[key])||input[key]<min||input[key]>max)throw new Error('Invalid '+key+'.');
   out[key]=input[key];
  }
  for(const k of ['HP','Pokemon','Trainers','SpecialEnergy'])if(out['min'+k]!==undefined&&out['max'+k]!==undefined&&out['min'+k]>out['max'+k])throw new Error('Contradictory '+k+' limits.');
  const kinds=['Pokemon','Trainers','SpecialEnergy'];
  if(kinds.reduce((n,k)=>n+Math.max(k==='Pokemon'?1:0,out['min'+k]??0),0)>30||kinds.reduce((n,k)=>n+(out['max'+k]??30),0)<30||out.maxPokemon===0)throw new Error('Composition limits cannot form a 30-card deck with a Basic Pokémon.');
  return Object.freeze(out);
 }
 function mechanics(card){
  if(card?.kind!=='pokemon')return [];
  const n=String(card.name||''),s=card.stage,found=[];
  const add=(k,yes)=>{if(yes)found.push(k);};
  add('ex',card.isEx||card.pokemonEx||card.pokemonEX||/\bex$/i.test(n));
  add('GX',card.pokemonGX||card.isPokemonGX||/-GX$/i.test(n));
  add('V',card.pokemonV||/\sV$/i.test(n));
  add('VMAX',card.pokemonVMAX||s==='VMAX');add('VSTAR',card.pokemonVSTAR||s==='VSTAR');add('V-UNION',card.pokemonVUnion||s==='V-UNION');
  add('Mega',card.megaEvolution||/^Mega\s|^M\s.+EX$/i.test(n));add('Tag Team',card.tagTeam);
  add('Radiant',card.radiant||/^Radiant /i.test(n));add('Prism Star',card.prismStar);add('Star',card.pokemonStar||/★$/.test(n));
  add('Level-Up',card.isLevelX||s==='Level-Up');add('BREAK',card.breakEvolution||s==='BREAK');add('LEGEND',s==='LEGEND');
  // Catalogue rule-box flag plus known rule-bearing families; not a claim that
  // every historical printed special rule has been annotated in the catalogue.
  add('Rule Box',card.ruleBox||found.some(k=>['ex','GX','V','VMAX','VSTAR','V-UNION','Mega','Tag Team','Radiant','Prism Star'].includes(k)));
  return found;
 }
 function cardIssues(card,r){
  if(!card)return ['Unknown card'];
  const issues=[];
  if(!card.battleEnabled||card.deckEligible===false||card.basicEnergy||!KINDS.includes(card.kind))issues.push('Not a playable Classic deck card');
  if(r.allowedSets&&!r.allowedSets.includes(card.setId))issues.push('Expansion not permitted');
  if(r.bannedCardIds?.includes(card.id))issues.push('Card is banned');
  if(card.kind==='pokemon'){
   // All printed types must be permitted, not merely one. No implicit Colorless exemption.
   if(r.pokemonTypes&&(!(card.types||[]).length||card.types.some(t=>!r.pokemonTypes.includes(t))))issues.push('Printed Pokémon type not permitted');
   if(r.pokemonStages&&!r.pokemonStages.includes(card.stage))issues.push('Evolution stage not permitted');
   if(r.minHP!==undefined&&(!Number.isFinite(card.hp)||card.hp<r.minHP))issues.push('Below minimum HP or unknown HP');
   if(r.maxHP!==undefined&&(!Number.isFinite(card.hp)||card.hp>r.maxHP))issues.push('Above maximum HP or unknown HP');
   if(r.maxPrizeValue!==undefined&&classic.prizeValue(card)>r.maxPrizeValue)issues.push('Prize value exceeds limit');
   const banned=r.bannedMechanics&&mechanics(card).filter(k=>r.bannedMechanics.includes(k));if(banned?.length)issues.push('Banned mechanic: '+banned.join(', '));
   if(r.maxPokemon===0)issues.push('Pokémon slots forbidden');
  }else if(card.kind==='trainer'&&r.maxTrainers===0)issues.push('Trainer slots forbidden');
  else if(card.kind==='energy'&&r.maxSpecialEnergy===0)issues.push('Special Energy slots forbidden');
  return issues;
 }
 function filterRows(rows,input){const r=normalize(input);return (rows||[]).filter(row=>!cardIssues(classic.cardById(row.gameplayId),r).length);}
 // Conservative upper-bound preflight: quantities may exceed cross-print
 // copy limits, so passing this check does not certify a feasible deck.
 function poolIssues(rows,input){
  const r=normalize(input),counts={Pokemon:0,Trainers:0,SpecialEnergy:0};let basic=false;
  for(const row of filterRows(rows,r)){
   const c=classic.cardById(row.gameplayId),qty=Math.max(0,Math.floor(Number(row.quantity)||0));
   if(!qty)continue;
   const key=c.kind==='pokemon'?'Pokemon':c.kind==='trainer'?'Trainers':'SpecialEnergy';counts[key]+=qty;
   if(c.kind==='pokemon'&&(c.stage==='Basic'||c.legendCall===true)&&c.id!=='swsh4-66')basic=true;
  }
  const issues=[];
  if(!basic)issues.push('No eligible battle-ready Basic Pokémon in the available pool.');
  for(const [k,n] of Object.entries(counts))if(n<(r['min'+k]??0))issues.push(`Available ${k} slots (${n}) are below the requested minimum.`);
  if(Object.entries(counts).reduce((n,[k,v])=>n+Math.min(v,r['max'+k]??30),0)<30)issues.push('Available cards and composition limits cannot fill 30 slots.');
  return issues;
 }
 // A partial draft must leave room for each remaining minimum and respect
 // each maximum, including the implicit requirement for a Pokémon.
 function compositionRoom(ids, additions, r){
  const counts={Pokemon:0,Trainers:0,SpecialEnergy:0};
  for(const id of [...ids,...additions]){const c=classic.cardById(id);if(!c)return false;const k=c.kind==='pokemon'?'Pokemon':c.kind==='trainer'?'Trainers':c.kind==='energy'&&!c.basicEnergy?'SpecialEnergy':null;if(!k)return false;counts[k]++;}
  const remaining=30-ids.length-additions.length;
  return remaining>=0&&Object.keys(counts).every(k=>counts[k]<=(r['max'+k]??30))&&Object.keys(counts).reduce((n,k)=>n+Math.max(0,Math.max(k==='Pokemon'?1:0,r['min'+k]??0)-counts[k]),0)<=remaining;
 }
 function validate(ids,input){
  const r=normalize(input),list=Array.isArray(ids)?ids:[],base=classic.validateDeck(list),violations=[],counts={Pokemon:0,Trainers:0,SpecialEnergy:0};
  for(const [index,id] of list.entries()){
   const c=classic.cardById(id);
   if(c?.kind==='pokemon')counts.Pokemon++;else if(c?.kind==='trainer')counts.Trainers++;else if(c?.kind==='energy'&&!c.basicEnergy)counts.SpecialEnergy++;
   for(const reason of cardIssues(c,r))violations.push({code:'CARD_RESTRICTION',index,id:c?.id||id,message:(c?.name||id)+': '+reason+'.'});
  }
  for(const [k,count] of Object.entries(counts))for(const [side,invalid] of [['min',count<(r['min'+k]??0)],['max',count>(r['max'+k]??30)]])if(invalid)violations.push({code:'COMPOSITION_LIMIT',kind:k,message:`${k}: ${count}; ${side}imum ${r[side+k]}.`});
  const errors=[...base.errors,...new Set(violations.map(v=>v.message))];
  return {ok:errors.length===0,errors,violations,counts,ruleset:r};
 }
 return Object.freeze({normalize,mechanics,cardIssues,filterRows,poolIssues,compositionRoom,validate,MECHANICS:Object.freeze(MECHANICS.slice())});
});
