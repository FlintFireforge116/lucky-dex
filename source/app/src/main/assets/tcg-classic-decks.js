(function(root,factory){
  const classic=typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData;
  const api=factory(classic);
  if(typeof module==='object'&&module.exports)module.exports=api;
  if(root)root.LuckyDexClassicTCGDecks=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(classic){
'use strict';
if(!classic)throw new Error('Classic TCG battle data is missing.');
const ENERGY_TYPES=Object.freeze(['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy']);
const ENERGY_CODE=Object.freeze({G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',Y:'Fairy'});
const DEFAULTS=Object.freeze({schema:1,decks:[],activeDeckId:null,stats:{matches:0,wins:0,losses:0,draws:0,totalTurns:0,bestWinTurns:null}});
const LOANER_DECK=Object.freeze(classic.CLASSIC30_LOANER_DECK.slice());
function ensureState(state){
 if(!state||typeof state!=='object')throw new TypeError('LuckyDex state is required');
 const current=state.tcgClassicBattle&&typeof state.tcgClassicBattle==='object'?state.tcgClassicBattle:{};
 const next={...current,schema:Number(current.schema||1),decks:Array.isArray(current.decks)?current.decks:[],activeDeckId:current.activeDeckId||null,stats:{...DEFAULTS.stats,...(current.stats||{})}};
 state.tcgClassicBattle=next;return next;
}
function ownedRows(cards){return classic.projectOwnedCards(cards||{});}
function ownedMap(rows){const map=new Map();for(const row of rows||[])map.set(row.gameplayId,(map.get(row.gameplayId)||0)+Math.max(0,Number(row.quantity)||0));return map;}
function classicCardName(name){return String(name||'').replace(/[’]/g,"'").replace(/^Boss's Orders \([^)]*\)$/,"Boss's Orders").replace(/\s+(?=[♀♂])/g,'').replace(/\s*δ\s*$/u,'').trim();}
// Platinum—Arceus prints marked 'as many as you like' are exempt from the normal
// four-copy limit in every deck path, including manual edits and draft saves.
function unlimitedArceus(card){return card?.setId==='pl4'&&(/^(?:AR[1-9])$/.test(String(card.number))||['94','95','96'].includes(String(card.number)));}
function maxNamedCopies(card){if(card?.setId==='SNAP99'&&card.maxDeckCopies===1)return 1;return String(card?.name||'').startsWith('Shining ')?1:unlimitedArceus(card)?30:4;}

function countCards(cards){const map=new Map();for(const id of cards||[]){const card=classic.cardById(id);const key=card?.id||String(id||'');map.set(key,(map.get(key)||0)+1);}return map;}
// These four historical Dual Armor prints change TYPE only while their trigger
// Energy is attached. Their activation type is useful for auto-generation, but
// it is not an additional printed attack cost or a manual-deck legality rule.
function dualArmorProfile(card){
 const ability=(card?.abilities||[]).find(a=>/^dual armou?r$/i.test(String(a.name||'')));
 const description=String(ability?.text||'');
 const trigger=/has any (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy attached/i.exec(description);
 const grant=/is both (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) and (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) type/i.exec(description);
 if(!trigger||!grant)return null;
 return {energyType:trigger[1][0].toUpperCase()+trigger[1].slice(1).toLowerCase(),types:[grant[1],grant[2]].map(t=>t[0].toUpperCase()+t.slice(1).toLowerCase())};
}
function analyzeDeck(cards,configured){
 const pokemon=(cards||[]).map(classic.cardById).filter(c=>c?.kind==='pokemon');
 // Classify Energy from a viable evolution line, not the union of every
 // optional move on every stage. Legend Maker Flygon ex needs G/L, while
 // Trapinch's optional F attack is unnecessary (its C attack still works).
 // This must agree with the builder, CPU energy validation and saved decks.
 const normalizeName=x=>classicCardName(x).replace(/\s*δ\s*$/u,'').toLowerCase();
 const attackCosts=c=>[...new Set((c?.attacks||[]).flatMap(a=>[...String(a.cost||'')].map(sym=>ENERGY_CODE[sym]).filter(Boolean)))];
 const roots=new Map(pokemon.map(c=>[normalizeName(c.name),c]));
 const endpoints=pokemon.filter(c=>!pokemon.some(other=>normalizeName(other.evolvesFrom)===normalizeName(c.name)&&
  Number(other.stage==='Stage 2'?2:other.stage==='Stage 1'?1:0)>Number(c.stage==='Stage 2'?2:c.stage==='Stage 1'?1:0)));
 const required=new Set();
 // Some printed in-play partners are deliberately Bench-only supports. Do not
 // require their attack colours in an otherwise mono-type Energy Zone just
 // because they were included for a partner Poké-Power/Body (Latios/Latias,
 // Regice/Regirock, etc.). Only a *minority* partner is exempt: two equally
 // represented attackers must still have their own Energy requirements met.
 const byId=new Map();for(const c of pokemon)byId.set(c.id,(byId.get(c.id)||0)+1);
 const optionalPartnerMeta=()=>{try{return typeof module==='object'&&module.exports?require('./tcg-deck-synergy.js'):typeof globalThis!=='undefined'?globalThis.LuckyDexDeckSynergy:null;}catch(_){return null;}};
 const meta=optionalPartnerMeta();
 const hasStage2Ex=pokemon.some(c=>c.stage==='Stage 2'&&(c.pokemonEx||c.isEx));
 const benchOnly=new Set(endpoints.filter(minor=>
   // Dragon Frontiers' Xatu, Swellow and Altaria ex are intentionally Bench
   // support for Stage 2 Pokémon-ex. Their own Darkness/Fire/Water attacks
   // do not require splashing three dead Basic Energy types into the Zone.
   (hasStage2Ex&&(minor.deckMeta?.stage2ExSupport||['ex15-25','ex15-40','ex15-90'].includes(minor.id)))||
   endpoints.some(major=>{
     if(major.id===minor.id||Number(byId.get(major.id)||0)<=Number(byId.get(minor.id)||0))return false;
     const partners=meta?.metadata?.(major)?.optionalPartners||major.deckMeta?.preferredPartners?.map(name=>({name}))||[];
     return partners.some(p=>normalizeName(p.name)===normalizeName(minor.name));
   })
 ).map(c=>c.id));
 // A minority Basic Dragon with a verified ordinary attack can be a
 // discard-only Apex Dragon donor, not a second Energy engine. Require the
 // actual copying evolution, its parent and an unrestricted discard outlet.
 // This also keeps saved auto-Zone and CPU validation in agreement.
 if(meta?.copyDonorAttacks&&cards.map(classic.cardById).some(meta.copyDiscardOutlet)){
   for(const anchor of endpoints.filter(c=>meta.copyRoutes(c).some(r=>r.source==='discard')&&c.evolvesFrom&&pokemon.some(p=>normalizeName(p.name)===normalizeName(c.evolvesFrom)))){
     const energy=attackCosts(anchor);
     for(const donor of endpoints)if(Number(byId.get(anchor.id)||0)>Number(byId.get(donor.id)||0)&&meta.copyDonorAttacks(anchor,donor,energy).some(r=>r.route.source==='discard'))benchOnly.add(donor.id);
   }
 }
 for(const end of endpoints){
   if(benchOnly.has(end.id))continue;
   const line=[end],seen=new Set([end.id]);let prior=end;
   while(prior.evolvesFrom){const c=roots.get(normalizeName(prior.evolvesFrom));if(!c||seen.has(c.id))break;line.unshift(c);seen.add(c.id);prior=c;}
   let needs=[...new Set(line.flatMap(attackCosts))];
   if(needs.length>2){
     const terminal=attackCosts(end);
     const viable=terminal.length<=2&&line.every(c=>!(c.attacks||[]).length||c.attacks.some(a=>[...String(a.cost||'')].every(sym=>sym==='C'||!ENERGY_CODE[sym]||terminal.includes(ENERGY_CODE[sym]))));
     if(viable)needs=terminal;
   }
   for(const type of needs)required.add(type);
 }
 const recommended=ENERGY_TYPES.filter(type=>required.has(type));
 // Prioritise later stages: if the endpoint carries Dual Armor, enable it
 // ahead of an earlier-stage Body when the two-type auto build is tight.
 const byStage=[...pokemon].sort((a,b)=>({'Stage 2':2,'Stage 1':1,Basic:0}[b.stage]||0)-({'Stage 2':2,'Stage 1':1,Basic:0}[a.stage]||0));
 const possibleAbilityTypes=[...new Set(byStage.map(dualArmorProfile).filter(Boolean).map(p=>p.energyType))];
 for(const type of possibleAbilityTypes)if(!recommended.includes(type)&&recommended.length<2)recommended.push(type);
 if(!recommended.length){const printed=pokemon.flatMap(c=>c.types||[]).find(t=>ENERGY_TYPES.includes(t));recommended.push(printed||'Fighting');}
 const types=configured==null?recommended:[...new Set((Array.isArray(configured)?configured:[]).filter(type=>ENERGY_TYPES.includes(type)))];
 return {recommendedEnergyTypes:recommended,configuredEnergyTypes:types,energyValid:types.length>=1&&types.length<=8,
  missingEnergyTypes:ENERGY_TYPES.filter(type=>required.has(type)&&!types.includes(type)),
  suggestedAbilityEnergyTypes:possibleAbilityTypes};
}
function deckEnergyTypes(deck){return ['manual','generated'].includes(deck?.energyMode)?analyzeDeck(deck.cards||[],deck.energyTypes||[]).configuredEnergyTypes:analyzeDeck(deck?.cards||[]).recommendedEnergyTypes;}
function validateDraft(cards,rows,{requireFull=false}={}){
 const list=Array.isArray(cards)?cards.slice():[],errors=[],have=ownedMap(rows),counts=countCards(list);
 if(requireFull){const core=classic.validateDeck(list);errors.push(...core.errors);}else{
   if(list.length>30)errors.push(`Classic TCG decks contain 30 cards (${list.length}/30).`);
   for(const [id,count] of counts){const card=classic.cardById(id);if(!card){errors.push(`Unknown Classic TCG card: ${id}.`);continue;}if(card.basicEnergy||card.deckEligible===false)errors.push(`${card.name} cannot occupy a Classic deck slot.`);if(!card.battleEnabled)errors.push(`${card.name} is not battle-ready.`);if([...counts].filter(([x])=>classicCardName(classic.cardById(x)?.name)===classicCardName(card.name)).reduce((n,[,v])=>n+v,0)>maxNamedCopies(card))errors.push(card.name.startsWith('Shining ')?`${card.name} is limited to one card per deck.`:`${card.name} exceeds the ${maxNamedCopies(card)}-copy limit across its prints.`);}
 }
 if(list.filter(id=>classic.cardById(id)?.aceSpec).length>1)errors.push('Only one ACE SPEC card is permitted per Classic deck.');
 for(const [id,count] of counts){const card=classic.cardById(id);if(!card)continue;const quantity=Number(have.get(id)||0);if(count>quantity)errors.push(`Not enough owned copies of ${card.name}: need ${count}, own ${quantity}.`);}
 return {ok:errors.length===0,errors};
}
function readiness(deck,rows){const legal=validateDraft(deck?.cards||[],rows,{requireFull:true}),analysis=analyzeDeck(deck?.cards||[],deckEnergyTypes(deck));const errors=[...legal.errors];if(!analysis.energyValid)errors.push('Classic Energy Zone requires one to eight Basic Energy types.');if(analysis.missingEnergyTypes.length)errors.push(`Energy Zone is missing ${analysis.missingEnergyTypes.join(' / ')}.`);return {ok:errors.length===0,errors,analysis};}
function edit(cards,id,delta,rows){
 const list=(cards||[]).map(x=>classic.cardById(x)?.id||String(x||'')),card=classic.cardById(id),fail=error=>({ok:false,cards:list,error});if(!card)return fail('Unknown Base Set card.');
 const count=list.filter(x=>x===card.id).length;if(delta<0){const index=list.lastIndexOf(card.id);if(index>=0)list.splice(index,1);return {ok:true,cards:list};}
 if(card.basicEnergy||card.deckEligible===false)return fail('Basic Energy comes from the Energy Zone and is not placed in the 30-card deck.');
 if(!card.battleEnabled)return fail('This Classic card is not battle-ready.');if(card.aceSpec&&list.some(x=>classic.cardById(x)?.aceSpec))return fail('Only one ACE SPEC card is allowed per Classic deck.');if(list.length>=30)return fail('Your Classic deck already has 30 cards.');if(list.filter(id=>classicCardName(classic.cardById(id)?.name)===classicCardName(card.name)).length>=maxNamedCopies(card))return fail(card.name.startsWith('Shining ')?`Only one ${card.name} may be in a deck.`:`Maximum ${maxNamedCopies(card)} copies of this Pokémon or Trainer card across all prints.`);
 const have=Number(ownedMap(rows).get(card.id)||0);if(count>=have)return fail('No more owned copies available.');list.push(card.id);return {ok:true,cards:list};
}
function newId(battle){let n=1;while(battle.decks.some(deck=>deck.id===`classic-${n}`))n++;return `classic-${n}`;}
function saveDraft(state,draft,rows){
 const check=validateDraft(draft?.cards||[],rows,{requireFull:false});if(!check.ok)return {ok:false,errors:check.errors};const battle=ensureState(state),id=draft.id||newId(battle),cards=(draft.cards||[]).map(x=>classic.cardById(x)?.id||String(x||'')),energyMode=['manual','generated'].includes(draft.energyMode)?draft.energyMode:'auto',energyTypes=energyMode!=='auto'?analyzeDeck(cards,draft.energyTypes||[]).configuredEnergyTypes:analyzeDeck(cards).recommendedEnergyTypes;
 const saved={id,name:String(draft.name||'Classic Deck').trim().slice(0,40)||'Classic Deck',cards,energyMode,energyTypes,energyType:energyTypes[0]};const ready=readiness(saved,rows);saved.draft=!ready.ok;const index=battle.decks.findIndex(deck=>deck.id===id);if(index>=0)battle.decks[index]=saved;else battle.decks.push(saved);battle.activeDeckId=id;return {ok:true,deck:saved,readiness:ready};
}
function activeDeck(state,rows){const battle=ensureState(state),deck=battle.decks.find(item=>item?.id===battle.activeDeckId)||null;return deck&&readiness(deck,rows).ok?deck:null;}
function recordResult(state,battle){const classicState=ensureState(state),stats=classicState.stats;stats.matches+=1;stats.totalTurns+=Math.max(0,Number(battle?.turnNumber||0));if(battle?.winner==='player'){stats.wins+=1;stats.bestWinTurns=stats.bestWinTurns==null?Number(battle?.turnNumber||0):Math.min(stats.bestWinTurns,Number(battle?.turnNumber||0));}else if(battle?.winner==='opponent')stats.losses+=1;else stats.draws+=1;return stats;}
// 1214hx: optional, once-per-profile owned starter. These are real Base Set
// prints, not loaners or a second inventory. Fill only missing copies, so a
// partially collected starter never grants redundant copies of the same print.
const STARTER_TRAINERS=Object.freeze([[91,4],[88,2],[95,2],[71,2],[94,2],[93,2]].map(Object.freeze));
const STARTER_RECIPES=Object.freeze([
 {id:'grass',name:'Forest Friends',energy:'Grass',description:'Bulbasaur, Ivysaur, Nidoran ♂ and Weedle',pokemon:[[44,3],[30,2],[55,4],[37,3],[69,4]]},
 {id:'fire',name:'Flame Friends',energy:'Fire',description:'Charmander, Charmeleon, Magmar and Colorless support',pokemon:[[46,4],[24,3],[36,4],[61,3],[27,2]]},
 {id:'water',name:'Wave Friends',energy:'Water',description:'Squirtle, Wartortle, Seel and Dewgong',pokemon:[[63,4],[42,3],[41,4],[25,3],[59,2]]}
].map(r=>Object.freeze({...r,pokemon:Object.freeze(r.pokemon.map(Object.freeze))})));
const STARTER_RARITIES=Object.freeze({30:'Uncommon',37:'Uncommon',24:'Uncommon',36:'Uncommon',42:'Uncommon',25:'Uncommon',27:'Uncommon',88:'Uncommon',71:'Rare'});
const STARTER_CLAIM_KEY='classicStarterClaimV1';
function starterOffer(state,rows){
 if(!state||typeof state!=='object'||state.profile?.[STARTER_CLAIM_KEY])return false;
 const saved=state.tcgClassicBattle?.decks;
 return !Array.isArray(saved)||!saved.some(d=>readiness(d,rows??ownedRows(state.cards)).ok);
}
function starterRecipe(id){const r=STARTER_RECIPES.find(x=>x.id===id);if(!r)return null;return {...r,cards:[...r.pokemon,...STARTER_TRAINERS].flatMap(([n,count])=>Array(count).fill(`base1-${n}`))};}
function claimStarter(state,id,persist){
 const fail=error=>({ok:false,error}),recipe=starterRecipe(id);
 if(!recipe||!state||typeof persist!=='function')return fail('Starter unavailable.');
 const originalRows=ownedRows(state.cards);if(!starterOffer(state,originalRows))return fail('Starter already claimed or a battle-ready deck is available.');
 const before={cards:state.cards,profile:state.profile,tcgClassicBattle:state.tcgClassicBattle};
 const staged={...state,cards:{...(state.cards||{})},profile:{...(state.profile||{})},tcgClassicBattle:{...(state.tcgClassicBattle||{}),decks:[...(state.tcgClassicBattle?.decks||[])]}};
 let added=0;
 try{
  const have=ownedMap(originalRows),byId=new Map(originalRows.map(r=>[r.gameplayId,r]));
  for(const [cardId,needed] of countCards(recipe.cards)){
   const shortage=Math.max(0,needed-(have.get(cardId)||0));if(!shortage)continue;
   const card=classic.cardById(cardId);if(!card?.battleEnabled||!card.deckEligible)throw Error('Starter card unavailable: '+cardId);
   // Match using the same ownership projection as the deck editor. Reuse a
   // real existing print row (including library IDs) without changing its art.
   const variant=byId.get(cardId)?.variants?.find(v=>v.row&&Number.isSafeInteger(Number(v.row.count??v.row.quantity??1))&&Number(v.row.count??v.row.quantity??1)>=0);
   const key=variant?Object.keys(staged.cards).find(k=>staged.cards[k]===variant.row):null;
   if(key!=null){const row=staged.cards[key];staged.cards[key]={...row,count:Number(row.count??row.quantity??1)+shortage};}
   else{
    if(Object.hasOwn(staged.cards,cardId))throw Error('Conflicting starter card identity: '+cardId);
    staged.cards[cardId]={id:cardId,name:card.name,source:'tcg',setId:'base1',setName:'Base Set',setTotal:102,localId:String(card.number),setRelease:'1999-01-09',rarity:STARTER_RARITIES[card.number]||'Common',image:card.image,count:shortage,firstPulled:Date.now(),_starterReward:true};
   }
   added+=shortage;
  }
  const rows=ownedRows(staged.cards),draft={name:recipe.name,cards:recipe.cards,energyMode:'generated',energyTypes:[recipe.energy]};
  const result=saveDraft(staged,draft,rows);if(!result.ok||!result.readiness?.ok)throw Error('Starter did not pass owned-deck validation.');
  staged.profile[STARTER_CLAIM_KEY]={schema:1,choice:recipe.id,deckId:result.deck.id,claimedAt:Date.now()};
  // Cards, deck and claim marker are committed in the same ordinary save.
  Object.assign(state,{cards:staged.cards,profile:staged.profile,tcgClassicBattle:staged.tcgClassicBattle});
  if(persist()!==true)throw Error('Starter could not be saved. Please try again.');
  return {ok:true,deck:result.deck,added};
 }catch(error){for(const [key,value] of Object.entries(before)){if(value===undefined)delete state[key];else state[key]=value;}return fail(error.message||'Starter unavailable.');}
}
return {ENERGY_TYPES,dualArmorProfile,LOANER_DECK,STARTER_RECIPES,STARTER_TRAINERS,STARTER_CLAIM_KEY,starterOffer,starterRecipe,claimStarter,ensureState,ownedRows,analyzeDeck,deckEnergyTypes,validateDraft,readiness,edit,saveDraft,activeDeck,recordResult};
});
