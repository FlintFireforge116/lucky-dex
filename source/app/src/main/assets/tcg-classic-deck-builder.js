(function(root,factory){
 const classic=typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData;
 const decks=typeof module==='object'&&module.exports?require('./tcg-classic-decks.js'):root.LuckyDexClassicTCGDecks;
 const synergy=typeof module==='object'&&module.exports?require('./tcg-deck-synergy.js'):root.LuckyDexDeckSynergy;
 const fx=typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):root.LuckyDexTCGPBattleEffects;
 const api=factory(classic,decks,synergy,fx);if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.LuckyDexClassicTCGDeckBuilder=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(classic,decks,synergy,fx){
'use strict';
if(!classic||!decks)throw new Error('Classic TCG deck builder dependencies are missing.');
const CODE_TO_TYPE=Object.freeze(Object.fromEntries(Object.entries(classic.ENERGY_CODE||{}).map(([type,code])=>[code,type])));
const STAPLES=Object.freeze([
 ['base1-91',2], // Bill — conservative in compact 30-card decks
 ['base1-88',1], // Professor Oak — draw 7 is extremely costly in 30 cards
 ['base1-71',1], // Computer Search
 ['base1-77',2], // Pokemon Trader
 ['base1-95',2], // Switch
 ['base1-93',2], // Gust of Wind
 ['base1-92',2], // Energy Removal
 ['base1-84',2], // PlusPower
 ['base1-79',1], // Super Energy Removal
 ['base1-78',1], // Scoop Up
 ['base1-80',1], // Defender
 ['base1-94',2], // Potion
 ['base1-81',1], // Energy Retrieval
 ['base1-90',1], // Super Potion
 ['base1-82',1], // Full Heal
 ['base1-89',1], // Revive
 ['base1-83',1], // Maintenance
 ['base1-87',1]  // Pokedex
]);
const SET_IDS=Object.freeze(['base1','basep','np','dpp','hgssp','bwp','xyp','base2','base3','base4','base5','gym1','gym2','neo1','neo2','neo3','neo4','base6','ecard1','ecard2','ecard3','ex1','ex2','ex3','ex4','ex5','tk1b','tk1a','ex6','ex7','ex8','ex9','ex10','ex11','ex12','tk2b','tk2a','ex13','ex14','ex15','ex16','dp1','dp2','dp3','dp4','dp5','dp6','dp7','pl1','pl2','pl3','pl4','hgss1','hgss2','hgss3','hgss4','col1','bw1','bw2','bw3','bw4','bw5','bw6','bw7','bw8','bw9','bw10','bw11','xy1','xy2','xy3','xy4','xy5','xy6','xy7','xy8','g1','xy9','xy10','xy11','xy12','smp','sm1','sm2','sm3','sm35','sm4','sm5','sm6','sm7','sm75','sm8','sm9','det1','sm10','sm11','sm115','sma','sm12','swsh1','swsh2','swsh3','swsh35','swsh4','swsh45','swsh45sv','swsh5','swsh6','swsh7','cel25','cel25c','swsh8','swsh9','swsh9tg','swsh10','swsh10tg','pgo','swsh11','swsh11tg','swsh12','swsh12tg','swsh12pt5','swsh12pt5gg','swshp','svp','SNAPFLORIO','SNAPFOUNJA','sv1','sv2','sv3','sv3pt5','sv4','sv4pt5','sv5','sv6','sv6pt5','sv7','sv8','sv8pt5','sv9','sv10','zsv10pt5','rsv10pt5','me1','me2','me2pt5','me3','me4','me5','me6','me55','me55c','mep','tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20','mcd11','mcd12','mcd14','mcd15','mcd16','mcd17','mcd18','mcd19','mcd21','mcd22','mcd23','mcd24','SNAP99']);
// Darkness and Metal are already Basic Energy types. Deduplicate before rendering
// archetype chips so each energy type has exactly one toggle.
// Dragon is a Pokémon type, never a Basic Energy type. Include it as an
// archetype choice; actual deck Energy comes from each Dragon's printed costs.
const ARCHETYPE_TYPES=Object.freeze([...new Set([...decks.ENERGY_TYPES,'Colorless','Dragon'])]);
const STAGE_RANK=Object.freeze({'Basic':0,'Stage 1':1,'Stage 2':2,'Level-Up':3,'BREAK':3,'VMAX':1,'VSTAR':1});
const RARITY_FOCUS=Object.freeze([{id:'any',label:'Any rarity'},{id:'common',label:'Common'},{id:'uncommon',label:'Uncommon'},{id:'rare',label:'Rare / Holo'},{id:'ultra',label:'Ultra Rare · V / ex / VMAX'}]);
// Conservative setup routes from executable descriptors. A route is evidence of
// potential setup, not a guarantee of playability from every opening hand.
// Do not equate Energy/recovery search with finding a playable Pokémon.
const setupRouteCache=new WeakMap();
function trainerSetupRoutes(card){
 if(!card||card.kind!=='trainer')return [];
 if(setupRouteCache.has(card))return setupRouteCache.get(card);
 const routes=[];
 const visit=(e,risk=0)=>{
  if(!e||typeof e!=='object')return;
  const conditional=risk+(e.condition?2:0);
  const add=(role,extra=0,filter)=>routes.push({role,risk:conditional+extra,...(filter?{filter}:{})});
  if(e.type==='sequence'){
   let cost=conditional;
   for(const child of e.effects||[]){
    if(['discardHand','discardChosenHand','discardRandomHand','discard'].includes(child.type))cost+=child.type==='discardHand'?2:1;
    else visit(child,cost);
   }
  }else if(e.type==='chooseOption')for(const o of e.options||[])visit(o.effect,conditional);
  else if(e.type==='coinFlip'){visit(e.heads,conditional+2);visit(e.tails,conditional+2);}
  else if(e.type==='draw'&&e.side!=='opponent')add('draw');
  else if(e.type==='drawToHandSize'&&e.side!=='opponent')add('draw',1);
  else if(e.type==='handShuffle'&&e.side!=='opponent'&&Number(e.draw)>0)add('draw',1);
  else if(['searchChosen','benchFromDeck'].includes(e.type)&&(!e.source||e.source==='deck')&&e.side!=='opponent'){
   const f=e.filter||{};if(!f.kind||f.kind==='pokemon')add('pokemonSearch',0,f);
  }else if(e.type==='revealUntilMatching'&&e.side!=='opponent')add('pokemonSearch',1,e.filter||{kind:'pokemon'});
 };
 visit(card.effect);
 // Legacy named handlers are explicit audited exceptions, not text guesses.
 const rule=card.effect?.rule;
 if(rule==='bw5:ultraBall')routes.push({role:'pokemonSearch',risk:1,filter:{kind:'pokemon'}});
 if(rule==='dp2:114:quick')routes.push({role:'pokemonSearch',risk:1,filter:{kind:'pokemon'}});
 if(rule==='swsh3BirdKeeper')routes.push({role:'draw',risk:2});
 if(rule==='swsh6FogCrystal')routes.push({role:'pokemonSearch',risk:0,filter:{kind:'pokemon',stage:'Basic',types:'Psychic'}});
 if(rule==='sm8NetBall')routes.push({role:'pokemonSearch',risk:0,filter:{kind:'pokemon',stage:'Basic',types:'Grass'}});
 setupRouteCache.set(card,routes);return routes;
}
function trainerSetupProfile(card,pokemon){
 const result={draw:0,basic:0,evolved:0};
 for(const r of trainerSetupRoutes(card)){
  const quality=r.risk===0?1:r.risk===1?0.65:r.risk===2?0.35:0.15;
  if(r.role==='draw')result.draw=Math.max(result.draw,quality);
  else if(r.role==='pokemonSearch'){
   const matches=pokemon.filter(p=>{const {types,...filter}=r.filter||{};return (!types||p.types?.includes(types))&&fx.matchesFilter(p,filter);});
   if(matches.some(p=>p.stage==='Basic'))result.basic=Math.max(result.basic,quality);
   if(matches.some(p=>p.stage!=='Basic'))result.evolved=Math.max(result.evolved,quality);
  }
 }
 return result;
}
function deckSetupProfile(cards){
 const pokemon=cards.filter(c=>c?.kind==='pokemon');let draw=0,basic=0,evolved=0,earlySlots=0,reliableEarlySlots=0;
 for(const c of cards.filter(c=>c?.kind==='trainer')){const p=trainerSetupProfile(c,pokemon);draw+=p.draw;basic+=p.basic;evolved+=p.evolved;if(p.draw||p.basic)earlySlots++;if(Math.max(p.draw,p.basic)>=0.65)reliableEarlySlots++;}
 return {draw:+draw.toFixed(2),basic:+basic.toFixed(2),evolved:+evolved.toFixed(2),earlySlots,reliableEarlySlots};
}
// A pure, unconditional Zone-to-hand supply has no second job. Do not
// infer this from generic Energy/search roles: mixed search, draw, recovery,
// conditional effects and named handlers may be independently valuable.
function pureZoneSupplyAmount(card,type){
 const e=card?.effect;
 if(card?.kind!=='trainer'||e?.type!=='searchChosen'||e.condition||e.side==='opponent'||(e.source&&e.source!=='deck')||e.filter?.kind!=='energy'||e.filter.basicEnergy!==true||Object.keys(e.filter).some(k=>!['kind','basicEnergy','subtype'].includes(k))||e.filter.subtype&&e.filter.subtype!==type)return 0;
 return Math.max(0,Number.isFinite(e.amount)?e.amount:0);
}
function surplusSupplyPenalty(card,selected,type){
 if(!pureZoneSupplyAmount(card,type))return 0;
 const supplies=selected.map(c=>pureZoneSupplyAmount(c,type)).filter(n=>n>0);
 // Count copies, not names or the total Energy in the Zone. Two actual
 // supply cards and enough nominal throughput must already be in the draft.
 return supplies.length>=2&&supplies.reduce((n,x)=>n+x,0)>=6?36:0;
}
function handEngineSupplySlots(defaultSlots,anchor,route,first,available,broad){
 // Keep two opening opportunities even for a large search. Only reduce
 // the optional third slot if a repeatable, compatible hand engine is
 // paired with two owned copies each supplying the anchor's full peak.
 const peak=synergy.energyDemand(anchor).peak;
 return broad&&defaultSlots===3&&route?.repeat&&synergy.resourceMatch(route,anchor,[route.type])&&peak>=4&&available>=2&&pureZoneSupplyAmount(first,route.type)>=peak?2:defaultSlots;
}
function rarityTier(card){
 // Original Pokemon-ex prints are Ultra/ex targets even when the printed
 // 2003 rarity string is 'Rare Holo EX' (rather than 'Ultra Rare').
 if(card?.pokemonEx||card?.isEx)return 'ultra';
 let raw=String(card?.rarity||'').toLowerCase().trim();
 // The Base Set battle catalogue predates stored rarity metadata; its 1999
 // collector numbers are authoritative, but only for that exact original set.
 if(!raw&&card?.setId==='base1'){
   const n=Number(card.number);raw=n<=16?'rare holo':n<=22?'rare':n<=42?'uncommon':n<=69?'common':'';
 }
 if(/ultra|secret|illustration|double rare|radiant|shiny|vmax|vstar/i.test(raw))return 'ultra';
 if(/^rare|holo rare|rare holo/i.test(raw))return 'rare';
 if(/uncommon/.test(raw))return 'uncommon';
 if(/common/.test(raw))return 'common';
 return 'unknown';
}
function matchesRarity(card,focus='any',basicOnly=false){return card?.kind==='pokemon'&&(!basicOnly||card.stage==='Basic')&&(focus==='any'||rarityTier(card)===focus);}

const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
function ownedMap(rows){const map=new Map();for(const row of rows||[]){const id=classic.cardById(row.gameplayId)?.id;if(id)map.set(id,(map.get(id)||0)+Math.max(0,Number(row.quantity)||0));}return map;}
function attackTypes(card){const out=new Set();for(const attack of card?.attacks||[])for(const symbol of String(attack.cost||'')){const type=CODE_TO_TYPE[symbol];if(type&&decks.ENERGY_TYPES.includes(type))out.add(type);}return [...out];}
// The hybrid Energy Zone supplies Basic Darkness and Metal too.
// Neo Genesis Special Energy remains optional and occupies actual deck slots.
const SPECIAL_COST_CARDS=Object.freeze({D:'neo1-104',M:'neo1-19'});
// Neo Discovery has Darkness and Metal attackers but no Energy prints.  Treat
// the relevant Neo Genesis Special Energy as a cross-set energy supply, not as
// an off-set Pokémon/Trainer. Ownership and four-copy limits still apply.
const isDiscoveryEnergySupply=(card,sets)=>(sets.includes('neo2')||sets.includes('neo3')||sets.includes('neo4'))&&Object.values(SPECIAL_COST_CARDS).includes(card?.id);
// Holon Phantoms prints several attacks/Poké-Bodies that explicitly need
// the Holon Energy cards printed in EX Delta Species. Treat these three
// Special Energy cards as optional cross-set *support*, not as an invitation
// to mix unrelated Pokémon from the older expansion. Ownership still applies.
const isHolonPhantomsEnergySupply=(card,sets)=>sets.includes('ex13')&&card?.setId==='ex11'&&
 /^Holon Energy (?:FF|GL|WP)$/.test(card.name||'');
const allowedInSetPool=(card,sets)=>!!card&&(sets.includes(card.setId)||isDiscoveryEnergySupply(card,sets)||isHolonPhantomsEnergySupply(card,sets));
// Late-game-only attack gates need a second, early-game attacker. This
// initial dependency covers the executable opponent-Prize gate, not every
// possible ability restriction or a speculative suppression combo.
function latePrizeGate(card){return (card?.abilities||[]).some(a=>a.effect?.type==='attackRequirement'&&a.effect.condition?.type==='opponentPrizesAtMost');}
function earlyBackupAttack(card,types){
 if(!openingBasic(card)||card.stage!=='Basic'||card.pokemonVUnion||latePrizeGate(card)||(card.abilities||[]).some(a=>a.effect?.type==='attackRequirement'))return false;
 const m=synergy.metadata(card);
 if(m.requiredPartnerNames.length||m.requiredTrainerNames.length||m.requiredTeams.length)return false;
 return (card.attacks||[]).some(a=>!a.gxAttack&&!a.vstarPower&&a.implemented!==false&&Number(a.damage)>=20&&String(a.cost||'').length<=2&&[...String(a.cost||'')].every(k=>k==='C'||types.includes(CODE_TO_TYPE[k]))&&['noop','status','lock','discardEnergyCard','damageFromDamage','bonusDamage','heal','coinFlip'].includes(a.effect?.type)&&!a.effect?.required&&!(a.effect?.type==='discardEnergyCard'&&a.effect.target==='self'));
}
function specialCosts(_cards){return {D:0,M:0};} // Basic Darkness/Metal satisfies typed attack costs; Special Energy is optional.

function classicCardName(name){return String(name||'').replace(/^Imposter Professor Oak$/,'Impostor Professor Oak').replace(/[’]/g,"'").replace(/^Boss's Orders \([^)]*\)$/,"Boss's Orders").replace(/\s+(?=[♀♂])/g,'').replace(/\s*δ\s*$/u,'').trim();}
function classicEvolutionMatches(baseName,parentName){const a=classicCardName(baseName),p=classicCardName(parentName);return a===p||(p==='Eevee'&&a==='Eevee-GX')||(p==='Burmy'&&/^Burmy (?:Plant|Sandy|Trash) Cloak$/.test(a));}
function parentKeys(baseName){const n=classicCardName(baseName);return n==='Eevee-GX'?[n,'Eevee']:/^Burmy (?:Plant|Sandy|Trash) Cloak$/.test(n)?[n,'Burmy']:[n];}
// A Fossil printed as a playable Trainer is an evolution prerequisite, not
// a generic Item or a disposable 30th card. Clefairy Doll also uses the
// playFossil engine path, but must NOT be mistaken for an evolution Fossil.
// BW3 Restored Pokémon are not Basics: these two specific Item cards are
// their required entry path.  Treat them as fossil-family roots for deck
// generation, while the battle engine continues to bench via bottom-seven.
const RESTORED_FOSSIL_IDS=new Set(['bw3-90','bw3-93','bw5-97','bw10-79','bw10-82','bw10-87','xy10-96','xy10-102','xy10-106','xy11-98','xy11-100']);
const EVOLUTION_FOSSIL_NAMES=new Set(classic.CARDS.filter(c=>c.kind==='trainer'&&
  (c.effect?.type==='playFossil'||RESTORED_FOSSIL_IDS.has(c.id))&&
  (c.id.startsWith('SNAP99-egg-')||c.id==='bw5-97'||c.id.startsWith('xy10-')||c.id.startsWith('xy11-')||/(?:Fossil(?: Lileep)?|Old Amber)$/i.test(classicCardName(c.name)))).map(c=>classicCardName(c.name)));
function isEvolutionFossil(card){return !!(card?.kind==='trainer'&&
  (card.effect?.type==='playFossil'||RESTORED_FOSSIL_IDS.has(card.id))&&
  EVOLUTION_FOSSIL_NAMES.has(classicCardName(card.name)));}
function fossilEvolutionInDeck(fossil,ids){
 const restored={'bw10-79':'bw10-27','bw10-82':'bw10-53','bw10-87':'bw10-3','xy10-96':'xy10-38','xy10-102':'xy10-17','xy10-106':'xy10-76','xy11-98':'xy11-69','xy11-100':'xy11-56'};
 if(restored[fossil?.id])return (ids||[]).includes(restored[fossil.id]);
 if(fossil?.id==='bw5-97')return (ids||[]).includes('bw5-53');return (ids||[]).some(id=>{
 const c=classic.cardById(id);
 return c?.kind==='pokemon'&&!!c.evolvesFrom&&classicEvolutionMatches(fossil.name,c.evolvesFrom);
});}
function anyFossilEvolutionInDeck(ids){
 if(['bw10-3','bw10-27','bw10-53','xy10-17','xy10-38','xy10-76','xy11-56','xy11-69'].some(id=>(ids||[]).includes(id)))return true;
 return (ids||[]).some(id=>{
 const c=classic.cardById(id);
 return c?.kind==='pokemon'&&!!c.evolvesFrom&&EVOLUTION_FOSSIL_NAMES.has(classicCardName(c.evolvesFrom));
});}
function isFossilSupport(card){return card?.kind==='trainer'&&
  (['Holon Fossil','Fossil Egg','Fossil Excavator','Fossil Excavation Kit'].includes(classicCardName(card.name)));}
// Baby Evolution is a special, voluntary Basic -> Basic evolution. It does
// not use evolvesFrom, so ordinary evolution-chain completion cannot detect
// missing partners (e.g. Smoochum -> Jynx). Treat it as a *deck dependency*.
// Fallbacks cover older prints whose ability text is empty or truncated.
const BABY_EVOLUTION_FAMILIES=Object.freeze({
 Azurill:['Marill'],Bonsly:['Sudowoodo'],Budew:['Roselia'],Chingling:['Chimecho'],
 Cleffa:['Clefairy'],Elekid:['Electabuzz'],Happiny:['Chansey'],Igglybuff:['Jigglypuff'],
 Magby:['Magmar'],Mantyke:['Mantine'],Munchlax:['Snorlax'],'Mime Jr.':['Mr. Mime'],
 Pichu:['Pikachu'],Smoochum:['Jynx'],Tyrogue:['Hitmonchan','Hitmonlee','Hitmontop'],
 Wynaut:['Wobbuffet']
});
function babyEvolutionTargets(card){
 if(card?.kind!=='pokemon'||!(card.abilities||[]).some(a=>/^Baby Evolution$/i.test(a.name||'')))return [];
 const name=classicCardName(card.name);return BABY_EVOLUTION_FAMILIES[name]||[];
}
// Index only private, immutable-for-this-build evolution pools. External callers
// can pass mutable arrays to familyLine; those continue to use the uncached path.
const indexedEvolutionPools=new WeakMap();
function indexEvolutionPool(pool,rankOpeningParents=false){
 const byId=new Map(),parents=new Map();
 for(const c of pool){if(!byId.has(c.id))byId.set(c.id,c);if(c.kind!=='pokemon'&&!isEvolutionFossil(c))continue;
  for(const key of parentKeys(c.name)){let group=parents.get(key);if(!group)parents.set(key,group=[]);group.push(c);}}
 indexedEvolutionPools.set(pool,{byId,parents,lines:new Map(),rankOpeningParents});
}
function familyLine(card,pool){
 const index=indexedEvolutionPools.get(pool);
 if(!index||!card||card.kind!=='pokemon')return computeFamilyLine(card,pool,index);
 if(!index.lines.has(card))index.lines.set(card,computeFamilyLine(card,pool,index));
 // Callers replace a focused Fossil/featured print; never mutate cached lines.
 return index.lines.get(card).slice();
}
function computeFamilyLine(card,pool,index){
 if(!card||card.kind!=='pokemon')return [];
 // Old Amber Aerodactyl puts a Restored Pokemon directly on the Bench.
 // This is a required Item/Pokemon deck pair, NOT a Basic evolution.
 if(card.id==='bw5-53'){const amber=index?index.byId.get('bw5-97'):pool.find(c=>c.id==='bw5-97');return amber?[amber,card]:[];}
 const line=[card],seen=new Set([card.id]);let cur=card;
 // When an expansion includes different prints of a pre-evolution, choose
 // the print that can fight using the final attacker's Energy plan. Without
 // this, a Lightning/Metal Charizard δ was paired with Fire Charmeleon even
 // though the set contains a Lightning Charmeleon δ.
 const finalTypes=new Set(attackTypes(card));
 while(cur.evolvesFrom){
  const parents=index?(index.parents.get(classicCardName(cur.evolvesFrom))||[]).slice():pool.filter(c=>(c.kind==='pokemon'||isEvolutionFossil(c))&&classicEvolutionMatches(c.name,cur.evolvesFrom));
  if(!parents.length)return cur.legendCall?line:[];
  const fit=c=>{
   const needs=attackTypes(c),off=needs.filter(t=>!finalTypes.has(t)).length,
     playable=(c.attacks||[]).some(a=>[...String(a.cost||'')].every(symbol=>symbol==='C'||!CODE_TO_TYPE[symbol]||finalTypes.has(CODE_TO_TYPE[symbol]))),
     sameType=(c.types||[]).some(t=>(card.types||[]).includes(t));
   return (playable?10:0)+(sameType?3:0)-off*15;
  };
  // Compute each parent fit once; sorting repeatedly evaluated identical printed attacks.
  const fits=new Map(parents.map(p=>[p,fit(p)]));
  parents.sort((a,b)=>fits.get(b)-fits.get(a));
  const original=parents[0];
  // Only re-rank equally Energy-compatible ordinary Basic prints. Keep
  // specialized abilities, name variants, Fossils and non-Basic stages on
  // their existing path until they have an explicit compatibility audit.
  const alternatives=index?.rankOpeningParents&&openingBasic(original)&&!original.evolvesFrom&&openingParentSafe(original)?parents.filter(p=>
    openingBasic(p)&&!p.evolvesFrom&&p.name===original.name&&fits.get(p)===fits.get(original)&&
    [...(p.types||[])].sort().join() === [...(original.types||[])].sort().join()&&openingParentSafe(p)):[];
  const openingScores=new Map(alternatives.map(p=>[p,openingParentScore(p,finalTypes)]));
  const prior=alternatives.length?alternatives.sort((a,b)=>openingScores.get(b)-openingScores.get(a))[0]:original;
  if(seen.has(prior.id))return [];
  line.unshift(prior);seen.add(prior.id);cur=prior;
 }
 const restoredFossil={'bw10-3':'bw10-87','bw10-27':'bw10-79','bw10-53':'bw10-82','xy11-56':'xy11-100','xy11-69':'xy11-98'};
 const needed=restoredFossil[line[0]?.id];
 if(needed){const fossil=index?index.byId.get(needed):pool.find(c=>c.id===needed);
   if(!fossil)return [];line.unshift(fossil);
 }
 return line;
}
// A modest, auditable opening-stage score. Unknown attacks are not credited
// as guaranteed utility; only recognized one-Energy setup/damage qualifies.
function openingParentSafe(c){
 const m=synergy.metadata(c);
 return (c.abilities||[]).every(a=>a.effect?.rule==='ex5:power:28')&&
   !m.requiredPartnerNames.length&&!m.requiredTrainerNames.length&&!m.requiredTeams.length&&
   !m.requiresTools.length&&!m.specialEnergyPayoffs.length&&!m.specialEnergyConditions.length&&
   !m.conditionalAttackEnergyTypes.length&&!m.activationEnergyTypes.length&&
   !m.traits.some(t=>['rule-box','radiant','prism-star'].includes(t));
}
function openingParentScore(card,types){
 const available=new Set(types),payable=a=>[...String(a.cost||'')].every(s=>s==='C'||!CODE_TO_TYPE[s]||available.has(CODE_TO_TYPE[s]));
 const early=(card.attacks||[]).filter(a=>payable(a)&&String(a.cost||'').length<=1&&!a.gxAttack&&!a.vstarPower);
 const utility=Math.max(0,...early.map(a=>{
   const e=a.effect||{},f=e.filter||{};
   if(e.type==='benchFromDeck'&&f.kind==='pokemon'&&(!f.stage||f.stage==='Basic'))return 18;
   if(e.type==='searchChosen'&&f.kind==='pokemon'&&(!f.stage||f.stage==='Basic'))return 10;
   if(e.type==='draw')return 8;
   if(e.type==='noop')return Math.min(12,Math.max(0,Number(a.damage||0))*0.4);
   return 0;
 }));
 const conditionalRetreat=(card.abilities||[]).some(a=>a.effect?.rule==='ex5:power:28')?5:0;
 return Number(card.hp||0)*0.5-Number(card.retreat||0)*5+conditionalRetreat+(early.length?4:0)+utility;
}
// A visible Stage 1 is not a finished core when a Stage 2 exists but is
// PARTIAL, unowned or excluded by the selected sets. Check the full catalogue
// before treating the end of the playable subset as a terminal evolution.
// A future staged set's GATED evolutions must not retroactively invalidate
// old one-set Stage-1 builds. BREAK and LV.X are optional upgrades, not
// mandatory ordinary evolution stages. Legacy EX pool rules still apply unchanged.
const FULL_EVOLUTION_NAMES=new Set(classic.CARDS.filter(c=>c.kind==='pokemon'&&c.evolvesFrom&&!['Level-Up','BREAK'].includes(c.stage)&&(!['dp1','dp2','dp3','dp4'].includes(c.setId)||c.battleEnabled)).map(c=>classicCardName(c.evolvesFrom)));
function hasKnownEvolution(card){return !!(card?.kind==='pokemon'&&parentKeys(card.name).some(k=>FULL_EVOLUTION_NAMES.has(k)));}
function abilityEnergy(card){return decks.dualArmorProfile(card)?.energyType||null;}
function effectiveTypes(card){return [...new Set([...(card?.types||[]),...(decks.dualArmorProfile(card)?.types||[])])];}
function conditionalAttackTypes(card){return synergy.metadata(card)?.conditionalAttackEnergyTypes||[];}
function conditionalAttackUseful(card,energy){
 const triggers=conditionalAttackTypes(card);
 return !triggers.length||triggers.some(type=>energy.includes(type));
}
// Prefer the endpoint attack requirements when early evolutions have optional
// typed attacks that are not needed to evolve or attack. E.g. Legend Maker
// Trapinch can use Colorless Pebble Throw until Flygon ex has Grass/Lightning;
// forcing the stage-one optional Fighting attack adds an impossible 3rd type.
// Keep all requirements when a 1/2-type union already fits, preserving older
// mixed-type evolutions and conditional Energy rules.
function familyEssentialTypes(line){
 const all=[...new Set((line||[]).flatMap(attackTypes))];
 if(!line?.length)return all;
 const endpoint=attackTypes(line[line.length-1]);
 if(endpoint.length>2)return all;
 const canPay=card=>!card.attacks?.length||card.attacks.some(attack=>[...String(attack.cost||'')].every(symbol=>symbol==='C'||!CODE_TO_TYPE[symbol]||endpoint.includes(CODE_TO_TYPE[symbol])));
 // DP1's Metal Steelix can be powered with Metal alone: Onix's Colorless
 // Headbutt remains payable, so its optional Fighting attack must not cause
 // an unwanted second Basic Energy Zone type. Keep pre-DP heuristics intact.
 if(['dp1','dp2','dp3','dp4'].includes(line[line.length-1]?.setId)&&endpoint.length&&line.every(canPay))return endpoint;
 if(all.length<=2)return all;
 return line.every(canPay)?endpoint:all;
}
function familyRoot(card,pool){const line=familyLine(card,pool);return line[0]?.name||card?.name||card?.id||'';}
function archetypeName(card,pool){const root=familyRoot(card,pool);return ['Mysterious Fossil','Eevee'].includes(root)?card?.name||root:root;}
function endpointCards(pool){const parents=new Set(pool.filter(c=>c.kind==='pokemon'&&c.evolvesFrom).map(c=>classicCardName(c.evolvesFrom)));return pool.filter(c=>c.kind==='pokemon'&&!parentKeys(c.name).some(k=>parents.has(k)));}
function damageValue(card){let best=0;for(const a of card?.attacks||[]){
  const raw=Number(a.damage||0);
  const effect=a.effect||{};
  // Score expected output rather than misreading “30×” or “?” as raw damage.
  const estimate=effect.type==='remainingHpFractionDamage'?60:effect.type==='coinDamage'?Number(effect.coins||1)*Number(effect.amount||0)/2:raw;
  best=Math.max(best,estimate);
 }return best;}

// Roles are inferred from battle data, so a newly added set can supply a useful
// evolution partner or standalone support without per-set deck recipes.
// Ordinary opening Basics only, matching the engine's isBasic predicate.
// Special setup exceptions are deliberately not counted by this estimate.
function openingBasic(card){return card?.kind==='pokemon'&&(card.stage==='Basic'||card.legendCall===true)&&card.id!=='swsh4-66';}
function openingBoardProfile(cards){
 const basics=cards.filter(openingBasic).length,n=cards.length,draw=Math.min(7,n);
 const choose=(n,k)=>{if(k<0||k>n)return 0;let v=1;for(let i=1;i<=k;i++)v=v*(n-i+1)/i;return v;};
 const total=choose(n,draw);
 const noBasic=total?choose(n-basics,draw)/total:0;
 const oneBasic=total?basics*choose(n-basics,draw-1)/total:0;
 return {basicSlots:basics,naturalTwoBasicChance:total?Math.max(0,1-noBasic-oneBasic):0};
}
// Candidate-level strategic evidence. Reuses the actual builder's opening,
// evolution and target-aware Trainer setup helpers; no imagined live board.
// Bounded positive estimates: unsupported complex strategies get no bonus,
// never a new legality failure. Same-family duplicate attackers can be reserves.
function competitivePlanProfile(cards,types){
 const pokemon=cards.filter(c=>c.kind==='pokemon'),pool=cards.filter(c=>c.kind==='pokemon'||isEvolutionFossil(c)),energy=new Set(types);
 const opening=openingBoardProfile(cards),setup=deckSetupProfile(cards);
 const ordinary=c=>!c.pokemonVUnion&&!c.legendCall&&!c.evolvesFrom?.includes('LEGEND')&&!(c.abilities||[]).some(a=>a.effect?.type==='attackRequirement');
 const ordinaryAttack=a=>!a.gxAttack&&!a.vstarPower&&!/\bGX\b/i.test(a.name||'')&&a.implemented!==false;
 const payable=a=>[...String(a.cost||'')].every(k=>k==='C'||(!!CODE_TO_TYPE[k]&&energy.has(CODE_TO_TYPE[k])));
 const direct=a=>ordinaryAttack(a)&&(!a.effect||a.effect.type==='noop')&&payable(a)&&Number(a.damage)>=20;
 const supported=c=>{const m=synergy.metadata(c);return !m.requiredPartnerNames.length&&!m.requiredTrainerNames.length&&!m.requiredTeams.length&&!m.requiresTools.length;};
 const early=pokemon.filter(c=>ordinary(c)&&c.stage==='Basic'&&supported(c)&&(earlyBackupAttack(c,types)||c.attacks?.some(a=>direct(a)&&String(a.cost||'').length<=2)));
 const unique=[...new Map(pokemon.map(c=>[c.id,c])).values()];
 let pressure=0,prizeDurability=0;
 for(const c of unique){
  if(!ordinary(c)||!['Basic','Stage 1','Stage 2'].includes(c.stage))continue;
  if(!supported(c))continue;
  const line=familyLine(c,pool);
  if(!line.length||!openingBasic(line[0])||line.some(x=>x.kind!=='pokemon'||!ordinary(x)))continue;
  for(const a of c.attacks||[]){
   if(!direct(a))continue;
   const cost=String(a.cost||'');
   const damage=Math.min(180,Math.max(0,Number(a.damage)||0));
   if(damage<20)continue;
   // Energy/turns are only a printed setup estimate; acceleration, Special
   // Energy, evolution shortcuts and conditional damage are not presumed.
   pressure=Math.max(pressure,damage/(Math.max(1,cost.length)+0.75*(line.length-1)));
   if(line.length===1&&cost.length<=2)prizeDurability=Math.max(prizeDurability,Math.min(120,Number(c.hp||0)/classic.prizeValue(c)));
  }
 }
 const components={opening:Math.round(18*opening.naturalTwoBasicChance),earlyAttack:Math.min(3,early.length)*5,
  reserve:early.length>=2?8:0,pressure:Math.min(20,Math.round(pressure/3)),
  prizeDurability:Math.round(prizeDurability/15),setup:Math.min(16,Math.round(setup.draw*2+setup.basic*2+setup.evolved))};
 return {score:Object.values(components).reduce((a,b)=>a+b,0),components,earlyAttackSlots:early.length,opening,setup,approximate:true};
}
// 1214hl: bounded, target-aware tactical Trainer coverage. Only explicit
// executable effects and audited legacy rules qualify. No live-board or
// opponent-specific assumptions; unsupported effects keep their old score.
const TRAINER_COVERAGE_CAPS=Object.freeze({mobility:1.5,gust:1.5,healing:1,damage:1});
const TRAINER_COVERAGE_WEIGHTS=Object.freeze({mobility:4,gust:3,healing:2,damage:3});
function competitiveTrainerUtility(card,anchor,pokemon,route){
 const result={mobility:0,gust:0,healing:0,damage:0};
 if(card?.kind!=='trainer'||!anchor||!route||route.cardId!==anchor.id)return result;
 const bench=pokemon.filter(openingBasic).length>=2,retreat=Math.max(0,Number(anchor.retreat)||0);
 const mobility=bench?Math.min(1,.25+retreat*.25):0;
 const legalStatic=f=>!f||Object.keys(f).every(k=>['kind','stage','subtype','notSubtype','tag','name','notName','nameContains','notNameContains','pokemonGX','isEx','evolved','hpAtMost','retreatAtLeast'].includes(k))&&fx.matchesFilter(anchor,f);
 const onlyKeys=(e,keys)=>Object.keys(e).every(k=>keys.includes(k));
 const modifierKeys=['type','stat','amount','duration','scope','filter'];
 const visit=e=>{
   if(!e||e.condition||!legalStatic(e.filter))return;
   if(e.type==='sequence'&&e.effects?.every(x=>x.type==='modifier')){for(const x of e.effects)visit(x);return;}
   if(e.type==='switch'&&onlyKeys(e,['type','side'])){
     if(e.side==='self')result.mobility=mobility;
     if(e.side==='opponent')result.gust=1;
   }else if(e.type==='forceOpponentSwitch'&&e.chooseBy==='attacker'&&onlyKeys(e,['type','chooseBy']))result.gust=1;
   else if(e.type==='modifier'&&onlyKeys(e,modifierKeys)&&['self','team',undefined].includes(e.scope)&&card.trainerType!=='Stadium'){
     if(e.stat==='retreatCost'&&e.amount<0&&retreat>0)result.mobility=Math.max(result.mobility,mobility*Math.min(1,-e.amount/retreat));
     if(['attackDamage','attackDamageActiveOnly','postWeaknessAttackDamage'].includes(e.stat)&&e.amount>0){
       const damage=Number(route.damage)||0;
       if(damage>0){const crossed=[120,160,180,240,280,320].filter(hp=>Math.ceil(Math.max(0,hp-e.amount)/damage)<Math.ceil(hp/damage)).length;
         result.damage=Math.max(result.damage,Math.min(1,crossed*.5));}
     }
   }else if(e.type==='heal'&&onlyKeys(e,['type','target','amount','filter'])&&['selfActive','selfPokemon','selfAll'].includes(e.target)&&e.amount>0){
     const hp=Number(anchor.hp)||0;
     const surviving=[80,100,130,180,240].filter(hit=>hp>hit&&hp<=hit*2&&hp+Math.min(hit,e.amount)>hit*2).length;
     result.healing=Math.min(1,surviving*.5);
   }
 };
 visit(card.effect);
 // Exact legacy switches; an opponent-selected replacement isn't targeted gust.
 const rule=card.effect?.rule;
 if(rule==='bw8:escapeRope')result.mobility=mobility*.75;
 if(rule==='guzma'&&bench){result.mobility=mobility*.75;result.gust=.75;}
 if(rule==='swsh10SwitchCart'&&anchor.stage==='Basic')result.mobility=mobility;
 return result;
}
function competitiveTrainerCoverage(trainers,anchor,pokemon,route){
 const totals={mobility:0,gust:0,healing:0,damage:0};
 for(const card of trainers){const p=competitiveTrainerUtility(card,anchor,pokemon,route);for(const k of Object.keys(totals))totals[k]+=p[k];}
 return totals;
}
function competitiveTrainerCoverageScore(totals){
 return Object.keys(TRAINER_COVERAGE_CAPS).reduce((n,k)=>n+TRAINER_COVERAGE_WEIGHTS[k]*Math.min(1,(totals[k]||0)/TRAINER_COVERAGE_CAPS[k]),0);
}
function competitiveTrainerPlan(cards,route,types){
 const pokemon=cards.filter(c=>c.kind==='pokemon'),anchor=pokemon.find(c=>c.id===route?.cardId);
 const ctx=synergy.context(cards,types,'any',anchor);
 const trainers=cards.filter(c=>c.kind==='trainer'&&Number.isFinite(synergy.trainerScore(c,ctx)));
 const totals=competitiveTrainerCoverage(trainers,anchor,pokemon,route);
 return {totals,score:Math.round(competitiveTrainerCoverageScore(totals)),approximate:true};
}
// 1214hk: natural access to all required stages in a uniformly sampled
// prefix of a 30-card deck, plus a single compatible search opportunity.
// Not a live turn simulation: no guaranteed mulligan, Prize access, hand
// space, evolution timing, Supporter availability or consecutive searches.
function evolutionAccessGroups(line,cards){
 if(!line||line.length<2||line.length>3||line[0]?.stage!=='Basic'||line[0].evolvesFrom||line.some(c=>!competitiveRouteIndependent(c)))return null;
 if(line.length===3&&(line[1].stage!=='Stage 1'||line[2].stage!=='Stage 2'))return null;
 if(line.length===2&&!['Stage 1','VMAX','VSTAR'].includes(line[1].stage))return null;
 // Identical names do not imply identical attacks. Only the exact endpoint
 // print counts; compatible predecessor prints may satisfy the chain.
 const groups=line.map((p,i)=>cards.filter(c=>c?.kind==='pokemon'&&competitiveRouteIndependent(c)&&
   (i===line.length-1?c.id===p.id:c.name===p.name&&c.stage===p.stage&&c.evolvesFrom===p.evolvesFrom)&&
   (i!==0||openingBasic(c))));
 if(groups.some(g=>!g.length))return null;
 return groups;
}
function evolutionSearchQuality(card,group){
 let quality=0;
 for(const r of trainerSetupRoutes(card)){
   if(r.role!=='pokemonSearch')continue;
   const {types,...filter}=r.filter||{};
   // Static card filters only. Do not assume board-dependent requirements.
   if(Object.keys(filter).some(k=>!['kind','stage','evolved','name','subtype','notSubtype','hpAtMost','hasAbility','isEx','isExOrGX','pokemonGX','hasRuleBox','tag','notName','nameContains','notNameContains','sv2NotEx','historicalEX','modernEx','megaEvolutionEx'].includes(k)))continue;
   if(group.some(c=>(!types||c.types?.includes(types))&&fx.matchesFilter(c,filter)))quality=Math.max(quality,r.risk===0?1:r.risk===1?.65:r.risk===2?.35:.15);
 }
 return quality;
}
function evolutionAccessProfile(line,cards,draw=10){
 if(cards.length!==30)return null;
 const groups=evolutionAccessGroups(line,cards);if(!groups)return null;
 draw=Math.max(0,Math.min(30,Math.floor(draw)));
 const counts=groups.map(g=>g.length),trainers=cards.filter(c=>c?.kind==='trainer');
 // P(no card from a specified disjoint set in the sample).
 const absent=Array.from({length:31},(_,n)=>{let p=1;for(let i=0;i<draw;i++){if(30-n-i<=0)return 0;p*=(30-n-i)/(30-i);}return p;});
 const event=(forbidden,required)=>{
   let p=0;
   for(let mask=0;mask<(1<<required.length);mask++){
     let n=forbidden,sign=1;for(let j=0;j<required.length;j++)if(mask&(1<<j)){n+=required[j];sign=-sign;}
     p+=sign*(absent[n]||0);
   }
   return Math.max(0,p);
 };
 const natural=event(0,counts);let assist=0;
 const stages=groups.map((g,i)=>{
   const other=counts.filter((_,j)=>i!==j),missing=event(counts[i],other);
   const qualities=trainers.map(t=>evolutionSearchQuality(t,g));
   // Integrate probability of the best drawn search's quality. Each
   // missing-stage event is disjoint; a search is never used twice.
   let bonus=0,previous=0;
   for(const q of [.15,.35,.65,1]){
     const n=qualities.filter(x=>x>=q).length;
     if(n)bonus+=(q-previous)*Math.max(0,missing-event(counts[i]+n,other));
     previous=q;
   }
   assist+=bonus;
   return {cardId:line[i].id,copies:counts[i],searchSlots:qualities.filter(q=>q>0).length,searchWeight:qualities.reduce((a,b)=>a+b,0),missing,bonus};
 });
 const withSearch=Math.min(1,natural+assist);
 // Small bounded adjustment, not a hard exclusion of evolution decks.
 return {draw,natural,withSearch,stages,score:Math.round(10*(withSearch-.35)),approximate:true};
}
// 1214hi: shared, conservative attack-route evidence. A prospective line
// is scored with owned copies, a finished deck with its actual included copies.
function competitiveRouteIndependent(c){const m=synergy.metadata(c);return !c.pokemonVUnion&&!c.legendCall&&
  !c.abilities?.some(a=>a.effect?.type==='attackRequirement')&&
  !m.requiredPartnerNames.length&&!m.requiredTrainerNames.length&&!m.requiredTeams.length&&!m.requiresTools.length;}
// 1214hj: give a *completed* deck credit for a reachable one-attachment
// shortcut. A Zone type is not a card in hand; an accelerator without a
// supplier, discard outlet or complete evolution line is not a ramp plan.
function energyRouteFitsAttack(route,attack){
 const cost=String(attack?.cost||'');
 return !!route.type&&(!route.recipientAttack||route.recipientAttack===attack?.name)&&[...cost].some(k=>k==='C'||CODE_TO_TYPE[k]===route.type);
}
function competitiveEnergyAssistance(mon,line,attack,types,cards){
 const cost=String(attack.cost||''),manual=Math.max(1,cost.length,line.length);
 if(!cards?.length||manual<=line.length||cost.length<2)return null;
 const roster=[...new Map(cards.map(c=>[c.id,c])).values()];
 const trainers=roster.filter(c=>c.kind==='trainer'),mons=roster.filter(c=>c.kind==='pokemon');
 const switchAvailable=trainers.some(c=>c.effect?.type==='switch'&&c.effect.side==='self'&&!c.effect.condition&&!c.effect.filter&&!c.effect.source);
 const pivot=switchAvailable||mons.some(c=>c.name!==mon.name&&c.stage==='Basic'&&Number(c.retreat)===0);
 const earlier=manual-1,options=[];
 const record=(kind,card,weight,extra={})=>options.push({kind,cardId:card.id,name:card.name,setupTurns:earlier,weight,...extra});
 for(const c of roster){
  // Only audited unconditional double Colorless routes. Turbo damage
  // penalties, Prize-gated providers, and once-per-game routes stay unscored.
  if(synergy.doubleColorlessRoutes(c,mon,types).some(r=>r.attack===attack.name)&&Number.isFinite(synergy.generalSpecialEnergyScore(c,mon)))
   record('double-colorless',c,cards.filter(p=>p.id===c.id).length>=2?.8:.55);
 }
 for(const c of mons){
  if(line.some(p=>p.name===c.name)||!competitiveRouteIndependent(c))continue;
  const engineLine=familyLine(c,mons);
  if(!engineLine.length||engineLine.length>earlier||engineLine[0].stage!=='Basic'||engineLine.some(p=>!competitiveRouteIndependent(p)))continue;
  // Restrict hand routes to unconditional, directly activated effects.
  // Discard routes are already audited as recurring in synergy metadata.
  if(!synergy.metadata(c).resourceRoutes.some(r=>r.mode==='accelerate'&&r.origin==='ability'))continue;
  const abilities=(c.abilities||[]).filter(a=>a.type==='activated'&&!a.vstarPower&&!a.effect?.condition&&['attachEnergy','attachEnergyFromDiscard','neoRule','sm7Rule'].includes(a.effect?.type));
  const routes=synergy.metadata({...c,abilities,attacks:[]}).resourceRoutes;
  for(const r of routes){
   if(!energyRouteFitsAttack(r,attack)||r.benchOnly&&!pivot)continue;
   const hand=synergy.resourceMatch(r,mon,types),discard=synergy.discardResourceMatch(r,mon,types);
   if(!hand&&!discard)continue;
   const sources=trainers.filter(t=>synergy.trainerEngineSupply(t,r.type));
   const physical=roster.some(t=>t.basicEnergy&&(t.energyType===r.type||t.types?.includes(r.type)||t.name===r.type+' Energy'));
   if(!sources.length&&!physical)continue;
   const outlets=discard?trainers.filter(t=>synergy.trainerEngineOutlet(t,r.type)&&(physical||sources.some(s=>s.name!==t.name))):[];
   if(discard&&!outlets.length)continue;
   record(discard?'discard-ability':'hand-ability',c,discard?.45:.6,{type:r.type,prerequisites:engineLine.slice(0,-1).map(p=>p.id),sources:sources.map(t=>t.id),outlets:outlets.map(t=>t.id),physical,benchOnly:!!r.benchOnly});
  }
 }
 const trainerEngines=trainers.filter(c=>synergy.trainerResourceRequirement(c));
 const ctx=trainerEngines.length?synergy.context([mon,...cards.filter(p=>p.kind!=='pokemon')],types,'any',mon):null;
 for(const c of trainerEngines){
  // Evaluate for the exact recipient rather than a compatible teammate.
  const exact=synergy.trainerResourcePlan(c,ctx);
  const bench=['Dark Patch','Aqua Patch','Metal Saucer',"Gardenia's Vigor"].includes(c.name);
  if(!exact||!energyRouteFitsAttack({type:exact.type},attack)||bench&&!pivot)continue;
  record('trainer',c,exact.source==='discard'?.4:.55,{type:exact.type,sources:exact.sources,outlets:exact.outlets,physical:exact.physical,benchOnly:bench});
 }
 return options.sort((a,b)=>b.weight-a.weight||a.cardId.localeCompare(b.cardId))[0]||null;
}
// 1214hr: the Classic supply is shuffled, not a predictable rotation.
// Approximate the mean attachment count by an equal-probability draw model.
// A draw pays its own typed requirement first, then any Colorless cost.
// This ignores finite-queue depletion and does not presume acceleration.
const zoneTurnCache=new Map();
function competitiveZoneTurns(cost,types){
 const symbols=[...new Set(types.map(t=>classic.ENERGY_CODE[t]).filter(k=>k&&k!=='C'))];
 const chars=[...String(cost||'')];
 if(!symbols.length||chars.some(k=>k!=='C'&&!symbols.includes(k))||chars.length>10)return null;
 const deficits=symbols.map(k=>chars.filter(c=>c===k).length).sort((a,b)=>a-b),colorless=chars.filter(k=>k==='C').length;
 const mean=(d,c)=>{
  if(!c&&!d.some(Boolean))return 0;
  const key=d.join(',')+'/'+c;if(zoneTurnCache.has(key))return zoneTurnCache.get(key);
  let productive=0,sum=0;
  for(let i=0;i<d.length;i++){
   if(d[i]>0){const next=d.slice();next[i]--;productive++;sum+=mean(next.sort((a,b)=>a-b),c);}
   else if(c){productive++;sum+=mean(d,c-1);}
  }
  const value=(d.length+sum)/productive;
  if(zoneTurnCache.size>=4096)zoneTurnCache.clear();zoneTurnCache.set(key,value);return value;
 };
 return mean(deficits,colorless);
}
function competitiveAttackRoutes(c,line,types,copies,cards){
 const targets=[180,240,280,320],energy=new Set(types.map(t=>classic.ENERGY_CODE[t]).filter(Boolean)),routes=[];
 if(!copies||!competitiveRouteIndependent(c)||!['Basic','Stage 1','Stage 2','VMAX','VSTAR'].includes(c.stage)||!line.length||line.at(-1)?.id!==c.id||line[0].stage!=='Basic'||line.some(p=>!competitiveRouteIndependent(p)||!['Basic','Stage 1','Stage 2','VMAX','VSTAR'].includes(p.stage)))return routes;
  const prizes=Math.max(1,classic.prizeValue(c));
  for(const a of c.attacks||[]){
   const e=a.effect||{},cost=String(a.cost||''),damage=Number(a.damage||0);
   if(a.gxAttack||a.gx||a.vstarPower||a.implemented===false||/\bGX\b/i.test(a.name||'')||!Number.isFinite(damage)||damage<20||![...cost].every(k=>k==='C'||energy.has(k)))continue;
   // Only explicitly recognized effects have predictable printed damage.
   const lock=e.type==='lock'&&e.target==='self'&&e.action==='attack'&&e.duration==='nextOwnTurn';
   const bonus=e.type==='bonusDamage'&&Number(e.amount)>=0;
   const ordinary=!e.type||e.type==='noop'||e.type==='status'&&e.target==='opponentActive'||e.type==='discardEnergyCard'&&e.target==='opponentActive'||lock||bonus;
   if(!ordinary||a.damageText&&!/^\d+$/.test(String(a.damageText))&&!(bonus&&/^\d+\+$/.test(String(a.damageText))))continue;
   const manualSetupTurns=Math.max(1,cost.length,line.length),assistance=competitiveEnergyAssistance(c,line,a,types,cards),setupTurns=assistance?.setupTurns||manualSetupTurns,repeatTurns=lock?2:1;
   const knockouts=targets.map(hp=>({hp,attackTurns:1+(Math.ceil(hp/damage)-1)*repeatTurns}));
   // Reward reaching real HP thresholds, not just the number of attacks.
   // Prize exposure and slow setup temper large printed damage values.
   const expected=competitiveZoneTurns(cost,types),zoneDelay=Math.max(0,(expected??cost.length)-cost.length);
   const zoneSetupTurns=Math.max(manualSetupTurns,cost.length+zoneDelay),zoneAssistedSetupTurns=Math.max(setupTurns,cost.length-(manualSetupTurns-setupTurns)+zoneDelay);
   const manualTempo=Math.min(1,2.5/zoneSetupTurns),assistedTempo=Math.min(1,2.5/zoneAssistedSetupTurns);
   const tempo=manualTempo+(assistedTempo-manualTempo)*(assistance?.weight||0),reliability=copies>=2?1:.82;
   const coverage=knockouts.reduce((n,k)=>n+(k.attackTurns===1?8:k.attackTurns===2?6:k.attackTurns===3?2:0),0);
   const sustained=damage/repeatTurns;
   const score=Math.round((coverage+Math.min(20,sustained/7)+Math.min(12,(Number(c.hp)||0)/prizes/12))*tempo*reliability);
   routes.push({cardId:c.id,name:c.name,attack:a.name,damage,repeatTurns,setupTurns,zoneSetupTurns,zoneAssistedSetupTurns,copies,prizes,knockouts,score,root:line[0].name,...(assistance?{manualSetupTurns,assistance}:{})});
  }
 return routes;
}
// 1214hn: bounded opening consistency probe, NOT a battle or win-rate
// estimate. Follow the ordinary Classic setup/turn rules and a single
// featured evolution route. Unsupported effects are not executed.
function competitiveOpeningProfile(cards,route,types,samples=48){
 if(cards.length!==30||!route||!types?.length||cards.some(c=>!c?.id))return null;
 const mons=cards.filter(c=>c.kind==='pokemon'),anchor=mons.find(c=>c.id===route.cardId);
 if(!anchor)return null;
 const line=familyLine(anchor,mons),attack=anchor.attacks?.find(a=>a.name===route.attack);
 const groups=line.length===1&&openingBasic(anchor)&&competitiveRouteIndependent(anchor)?[mons.filter(c=>c.id===anchor.id)]:evolutionAccessGroups(line,cards);
 if(!groups||!attack||groups.some(g=>!g.length))return null;
 // Nonstandard opening-active exceptions are deliberately outside this probe.
 if(cards.some(c=>c.legendCall||['sv4-175','xy11-96','swsh12pt5-44','me1-28','sm7-52','dp7-48'].includes(c.reprintOf||c.id)||c.effect?.openingOnly))return null;
 const stageIds=groups.map(g=>new Set(g.map(c=>c.id))),stageOf=c=>stageIds.findIndex(g=>g.has(c.id));
 const cost=String(attack.cost||''),symbols=types.map(t=>classic.ENERGY_CODE[t]);
 if(!symbols.every(Boolean)||![...cost].every(k=>k==='C'||symbols.includes(k)))return null;
 const basic=c=>c.kind==='pokemon'&&c.stage==='Basic'&&c.id!=='swsh4-66';
 if(!cards.some(basic))return null;
 const order=cards.slice().sort((a,b)=>a.id.localeCompare(b.id));
 const safeFilter=f=>Object.keys(f||{}).every(k=>['kind','stage','evolved','name','subtype','notSubtype','hpAtMost','hasAbility','isEx','isExOrGX','pokemonGX','hasRuleBox','tag','notName','nameContains','notNameContains','sv2NotEx','historicalEX','modernEx','megaEvolutionEx'].includes(k));
 const actions=new Map();
 for(const c of order){
  const e=c.effect;if(c.kind!=='trainer'||!['Item','Supporter'].includes(c.trainerType)||!e||e.condition||e.rule||e.side==='opponent')continue;
  // A small whitelist of plain effects. In particular, random bench search
  // is not silently upgraded into a choice, and discard-cost search is omitted.
  if(e.type==='draw'&&Object.keys(e).every(k=>['type','side','amount'].includes(k))&&Number.isInteger(e.amount)&&e.amount>0)actions.set(c.id,{kind:'draw',amount:e.amount});
  else if(e.type==='searchChosen'&&(!e.source||e.source==='deck')&&Number(e.amount)===1&&safeFilter(e.filter)&&Object.keys(e).every(k=>['type','source','side','amount','filter','optional'].includes(k)))actions.set(c.id,{kind:'search',filter:e.filter||{}});
  else if(e.type==='benchFromDeck'&&Number(e.amount)===1&&safeFilter(e.filter)&&Object.keys(e).every(k=>['type','side','amount','filter','choose'].includes(k)))actions.set(c.id,{kind:'bench',filter:e.filter||{},choose:!!e.choose});
  else if(e.type==='switch'&&e.side==='self'&&Object.keys(e).every(k=>['type','side'].includes(k)))actions.set(c.id,{kind:'switch'});
 }
 const randomFor=seed=>{let s=seed>>>0;return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};};
 const shuffle=(list,rng)=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
 const totals={root:0,stage3:0,stage4:0,powered3:0,powered4:0,active4:0,prizedLine:0};
 samples=Math.max(1,Math.min(128,Math.floor(Number(samples)||48)));
 for(let trial=0;trial<samples;trial++){
  const rng=randomFor((0x6d2b79f5+Math.imul(trial+1,0x9e3779b9))>>>0),energyRng=randomFor((0x15ad73d3+Math.imul(trial+1,0x85ebca6b))>>>0);
  const deck=shuffle(order.slice(),rng),hand=deck.splice(0,7);
  if(!hand.some(basic)){const i=deck.findIndex(basic);[hand[0],deck[i]]=[deck[i],hand[0]];}
  deck.splice(0,5); // Prize cards are inaccessible throughout the probe.
  if(stageIds.some(g=>![...hand,...deck].some(c=>g.has(c.id))))totals.prizedLine++;
  let stage=-1,placed=-1,onActive=false,bench=0,active=null,energy=[];
  const take=i=>hand.splice(i,1)[0],draw=n=>{while(n-->0&&hand.length<8&&deck.length)hand.push(deck.shift());};
  const rootIndex=hand.findIndex(c=>stageOf(c)===0);
  if(rootIndex>=0){active=take(rootIndex);stage=0;placed=0;onActive=true;}else active=take(hand.findIndex(basic));
  // Reserve a Bench slot for the primary route. No speculative discard or
  // play of an unrelated evolution; other ordinary Basics can free hand space.
  const fillBench=()=>{for(let i=hand.length-1;i>=0&&bench<2;i--)if(basic(hand[i])&&stageOf(hand[i])!==0){take(i);bench++;}};
  fillBench();
  const remaining=Object.fromEntries(symbols.map(s=>[s,Math.floor(240/symbols.length)]));for(let i=0;i<240%symbols.length;i++)remaining[symbols[i]]++;
  const pay=()=>{const left=energy.slice();for(const k of cost)if(k!=='C'){const i=left.indexOf(k);if(i<0)return false;left.splice(i,1);}return left.length>=[...cost].filter(k=>k==='C').length;};
  for(let turn=1;turn<=4;turn++){
   draw(1);let supporter=false;
   const develop=()=>{
    if(stage<0&&bench<3){const i=hand.findIndex(c=>stageOf(c)===0);if(i>=0){take(i);stage=0;placed=turn;bench++;}}
    if(stage>=0&&stage<line.length-1&&turn>1&&placed<turn){const i=hand.findIndex(c=>stageOf(c)===stage+1);if(i>=0){take(i);stage++;placed=turn;}}
    fillBench();
   };
   develop();
   // Search for the next missing stage, then draw. One Supporter per turn;
   // no first-turn Supporter restriction in the current LuckyDex engine.
   for(let step=0;step<12;step++){
    let choice=null;
    for(let i=0;i<hand.length;i++){
     const c=hand[i],a=actions.get(c.id);if(!a||supporter&&c.trainerType==='Supporter')continue;
     let priority=0,index=-1;
     if(a.kind==='search'||a.kind==='bench'){
      const desired=stageIds.findIndex((g,k)=>k>stage&&!hand.some(p=>g.has(p.id)));
      if(desired<0||a.kind==='bench'&&(desired!==0||bench>=3))continue;
      if(!groups[desired].some(p=>fx.matchesFilter(p,a.filter)))continue;
      index=deck.findIndex(p=>stageOf(p)===desired&&fx.matchesFilter(p,a.filter));
      priority=desired===0?5:4;
     }else if(a.kind==='draw'&&deck.length&&hand.length<=8)priority=2;
     else if(a.kind==='switch'&&stage>=0&&!onActive)priority=3;
     if(priority&&(!choice||priority>choice.priority))choice={i,a,c,index,priority};
    }
    if(!choice)break;
    const {i,a,c,index}=choice;take(i);if(c.trainerType==='Supporter')supporter=true;
    if(a.kind==='draw')draw(a.amount);
    else if(a.kind==='switch')onActive=true;
    else if(a.kind==='search'){if(index>=0)hand.push(...deck.splice(index,1));shuffle(deck,rng);}
    else if(a.kind==='bench'){
     const valid=deck.map((p,i)=>({p,i})).filter(({p})=>basic(p)&&fx.matchesFilter(p,a.filter));
     const hit=a.choose?index:valid[Math.floor(rng()*valid.length)]?.i;
     if(Number.isInteger(hit)&&hit>=0){const [p]=deck.splice(hit,1);bench++;if(stageOf(p)===0){stage=0;placed=turn;}}shuffle(deck,rng);
    }
    develop();
   }
   // The Zone is drawn without replacement even if the energy is not used.
   let pick=energyRng()*(241-turn),symbol=symbols.at(-1);for(const s of symbols){pick-=remaining[s];if(pick<0){symbol=s;break;}}remaining[symbol]--;
   if(stage>=0)energy.push(symbol);
   if(stage>=0&&!onActive&&Number(active?.retreat)===0)onActive=true;
   if(turn===1&&stage>=0)totals.root++;
   if(turn>=3){const complete=stage===line.length-1,powered=complete&&pay();if(complete)totals['stage'+turn]++;if(powered)totals['powered'+turn]++;if(turn===4&&powered&&onActive)totals.active4++;}
  }
 }
 const rates=Object.fromEntries(Object.entries(totals).map(([k,n])=>[k,n/samples]));
 // Deliberately small compared with the existing strategic/acceleration
 // score. Prepared on Bench counts; unsupported special Energy and abilities
 // are already assessed separately, not declared impossible here.
 const score=Math.round(2*rates.root+2*rates.stage3+3*rates.powered4+rates.active4);
 return {samples,turns:4,totals,rates,score,approximate:true,manualEnergyOnly:true};
}
// 1214hm: a backup must be able to attack, not merely occupy the Bench.
// Prefer a separate, inexpensive route that does not consume the featured
// family’s evolution pieces. Printed damage only; no assumed board state.
function competitiveBackupQuality(route){
 if(!route||route.damage<40||route.damage/route.repeatTurns<30)return 0;
 const ready=route.zoneAssistedSetupTurns??route.setupTurns;
 if(ready<=2)return Math.min(1,route.damage/80)*Math.min(1,2/route.prizes);
 if(ready<=3&&route.damage>=80)return .65*Math.min(1,route.damage/120)*Math.min(1,2/route.prizes);
 return 0;
}
function competitiveRecoveryUtility(card,line,copies=1){
 if(card?.kind!=='trainer'||!line?.length||line[0].stage!=='Basic'||line.some(c=>!competitiveRouteIndependent(c)))return 0;
 const e=card.effect||{};if(e.condition)return 0;
 const staticFilter=f=>f&&Object.keys(f).length>0&&Object.entries(f).every(([k,v])=>k==='anyOf'?Array.isArray(v)&&v.length>0&&v.every(staticFilter):['kind','stage','subtype','name','notName','nameContains','notNameContains','isEx','pokemonGX','basicEnergy','classicRecoverable','hasRuleBox','tag'].includes(k));
 const endpoint=line.at(-1);
 let weight=0;
 if(e.type==='searchChosen'&&e.source==='discard'&&Number(e.amount)>0&&staticFilter(e.filter)&&Object.keys(e).every(k=>['type','source','amount','filter','optional'].includes(k))){
   weight=fx.matchesFilter(endpoint,e.filter)?1:line.slice(0,-1).some(c=>fx.matchesFilter(c,e.filter))?.5:0;
 }else if(e.type==='benchFromDiscard'&&e.side==='self'&&Number(e.amount)>0&&staticFilter(e.filter)&&Object.keys(e).every(k=>['type','side','amount','filter','optional','damageFraction'].includes(k))&&fx.matchesFilter(line[0],e.filter)){
   weight=(line.length===1?1:.5)*(e.damageFraction==null?1:.6);
 }else if(e.type==='sm2RescueStretcher'&&Object.keys(e).length===1)weight=1;
 else if(e.rule==='swsh1OrdinaryRod'&&Object.keys(e).every(k=>['type','rule','pokemonOnly'].includes(k)))weight=.6;
 else if(e.rule==='sm9Recycle'&&e.filter?.classicRecoverable===true&&Object.keys(e.filter).length===1&&Object.keys(e).every(k=>['type','rule','amount','filter','optional'].includes(k)))weight=.6;
 // A recycled card is not already in play, and does not return lost Prizes.
 // Redundant whole lines reduce the urgency of retrieval.
 return weight*(copies>=3?.55:copies===2?.8:1);
}
function competitiveResilienceProfile(cards,best,routes){
 if(!best)return {spareLines:0,backup:null,recovery:[],score:0};
 const mons=cards.filter(c=>c.kind==='pokemon'),anchor=mons.find(c=>c.id===best.cardId),line=familyLine(anchor,mons);
 const alternatives=routes.filter(r=>r.root!==best.root&&competitiveBackupQuality(r)>0).map(r=>({route:r,quality:competitiveBackupQuality(r)})).sort((a,b)=>b.quality-a.quality||b.route.score-a.route.score||a.route.cardId.localeCompare(b.route.cardId));
 const backup=alternatives[0]||null,spareLines=Math.max(0,(best.copies||0)-1);
 const recovery=cards.filter(c=>c.kind==='trainer').map(c=>({cardId:c.id,quality:competitiveRecoveryUtility(c,line,best.copies)})).filter(r=>r.quality>0);
 const recoveryCredit=Math.min(1,recovery.reduce((n,r)=>n+r.quality,0));
 const components={spares:Math.min(4,spareLines*2),backup:backup?Math.round(8*backup.quality):0,recovery:Math.round(4*recoveryCredit)};
 return {spareLines,backup,recovery,components,score:Object.values(components).reduce((a,b)=>a+b,0),approximate:true};
}
// A ranked shortlist is used only for unconstrained automatic comparison
// slots. Unknown effects do not become illegal; the exploration slot still
// uses the established broad archetype lottery.
function competitiveCoreShortlist(candidates,pool,owned,requestedEnergy,excluded,coreScore){
 const usedFamilies=new Set(candidates.filter(c=>excluded.has(archetypeKey(c))).map(c=>archetypeName(c,pool)));
 const ranked=[];
 for(const c of candidates){
  if(excluded.has(archetypeKey(c))||usedFamilies.has(archetypeName(c,pool)))continue;
  const line=familyLine(c,pool),types=[...new Set([...requestedEnergy,...familyEssentialTypes(line)])];
  const copies=Math.min(line.length>1?3:4,...line.map(p=>Math.min(owned.get(p.id)||0,p.prismStar||p.radiant||p.pokemonStar?1:4)));
  const routes=competitiveAttackRoutes(c,line,types,copies).sort((a,b)=>b.score-a.score||a.setupTurns-b.setupTurns||a.attack.localeCompare(b.attack));
  if(routes.length)ranked.push({card:c,route:routes[0],family:archetypeName(c,pool),legacy:coreScore(c)});
 }
 return ranked.sort((a,b)=>b.route.score-a.route.score||a.route.setupTurns-b.route.setupTurns||b.legacy-a.legacy||a.card.id.localeCompare(b.card.id));
}
function standaloneScore(card){
 if(card?.kind!=='pokemon'||card.stage!=='Basic')return -Infinity;
 const attacks=card.attacks||[];
 const early=attacks.some(a=>String(a.cost||'').length<=2 && Number(a.damage||0)>=20 && a.effect?.type!=='coinAttackGate');
 const utility=attacks.some(a=>['status','coinFlip','preventDamage','energyAcceleration','heal'].includes(a.effect?.type));
 const retreat=Number(card.retreat||0);
 return Number(card.hp||0)*0.5 + (early?30:0) + (utility?12:0) + (retreat===0?12:0) - Math.max(0,retreat-1)*6;
}
function pokemonScore(card,pool){const line=familyLine(card,pool);return Number(card.hp||0)+damageValue(card)*1.7+(STAGE_RANK[card.stage]||0)*24+(line.length===3?18:line.length===2?10:0)-Math.max(0,Number(card.retreat||0)-2)*4;}
// Strategy axes describe verified opportunities, not simulated win rates.
// Count ordinary, payable attacks only; do not assume conditional damage,
// GX/VSTAR powers or special Energy acceleration makes an attack affordable.
function featuredStrategyProfile(anchor,line,types){
 const ordinary=!(anchor?.pokemonVUnion||anchor?.legendCall||(anchor?.abilities||[]).some(a=>a.effect?.type==='attackRequirement'));
 const meta=anchor?synergy.metadata(anchor):null;
 const independent=ordinary&&meta&&!meta.requiredPartnerNames.length&&!meta.requiredTrainerNames.length&&!meta.requiredTeams.length&&!meta.requiresTools.length;
 const attacks=independent?(anchor.attacks||[]).filter(a=>!a.gxAttack&&!a.vstarPower&&a.implemented!==false&&!/\bGX\b/i.test(a.name||'')&&[...String(a.cost||'')].every(k=>k==='C'||types.includes(CODE_TO_TYPE[k]))):[];
 // Only audited cheap damage routes qualify for tempo; uncertain damage
 // bonuses and attack gates never count as guaranteed opening pressure.
 const tempo=attacks.some(a=>String(a.cost||'').length<=2&&Number(a.damage)>=20&&(!a.effect||['noop','benchDamage','status','heal'].includes(a.effect.type))&&!a.effect?.required);
 const directCosts=attacks.filter(a=>Number(a.damage)>=20&&(!a.effect||a.effect.type==='noop')).map(a=>String(a.cost||'').length);
 const minimum=directCosts.length?Math.min(...directCosts):null;
 const evolutionDepth=Math.max(0,(line||[]).length-1);
 const spread=independent?synergy.spreadEdges([anchor],types):[];
 const denial=independent?synergy.denialEdges([anchor],types).filter(r=>!r.risk&&!r.selfCost&&!r.specialOnly&&!r.restricted&&!r.energyType):[];
 return {tempo,minimumDirectCost:minimum,evolutionDepth,slow:minimum!==null&&minimum>=3&&!tempo,defensive:!!(independent&&synergy.defensiveAnchor(anchor,types)),spread,denial};
}
// The endpoint's own search access matters: searching another Stage 1
// partner does not help find the main Stage 2. Keep the bonus bounded.
function featuredEvolutionSearchBonus(card,anchor,strategy,setup,endpointAccess){
 if(!strategy||strategy.evolutionDepth<2||anchor.stage!=='Stage 2'||setup.basic<1||setup.draw<1.5)return 0;
 return trainerSetupProfile(card,[anchor]).evolved*18*Math.max(0,2-endpointAccess)/2;
}
function strategyPartnerAdjustment(card,anchor,types,strategy,roster,profile){
 if(!strategy||!profile.independent)return 0;
 let bonus=0;
 // A second evolution engine has a real setup cost. Fast attackers do not
 // automatically need a healing line; slow anchors can still value one.
 const defense=synergy.defensiveSupport(card,anchor,types);
 if(strategy.tempo&&defense.length&&!strategy.defensive){bonus-=card.stage==='Basic'?5:14;}
 if(strategy.tempo&&card.stage!=='Basic'&&profile.pressure>=30)bonus+=6;
 if(strategy.slow&&profile.early&&profile.needsEarly)bonus+=8;
 const routes=synergy.spreadEdges([card],types);
 const existing=synergy.spreadEdges(roster,types);
 const newLink=strategy.spread.some(a=>routes.some(b=>(synergy.spreadCompatible(a,b)||synergy.spreadCompatible(b,a))&&!existing.some(c=>synergy.spreadCompatible(a,c)||synergy.spreadCompatible(c,a))));
 if(newLink)bonus+=24;
 const den=synergy.denialEdges([card],types).filter(r=>!r.risk&&!r.selfCost&&!r.specialOnly&&!r.restricted&&!r.energyType);
 const removal=r=>['remove','return','displace'].includes(r.role),lock=r=>['tax','attachmentLock','thresholdLock'].includes(r.role);
 const pair=(r,l)=>removal(r)&&lock(l)&&!(r.role==='displace'&&l.role==='thresholdLock');
 if(strategy.denial.some(a=>den.some(b=>pair(a,b)||pair(b,a)))&&!synergy.denialReport(roster,types).links.some(l=>l.sourceId===anchor.id||l.lockId===anchor.id))bonus+=16;
 return bonus;
}
// Rank optional generic partners by their complementary role, not simply
// the largest printed HP/damage. This is a composition estimate, not a
// battle-strength prediction; named/required engine paths are separate.
function competitivePartnerProfile(card,anchor,line,types,roster=[],strategy=null){
 const meta=synergy.metadata(card),prizes=Math.max(1,classic.prizeValue(card));
 const independent=!meta.requiredPartnerNames.length&&!meta.requiredTrainerNames.length&&!meta.requiredTeams.length&&!meta.requiresTools.length&&
   !card.pokemonVUnion&&!card.legendCall&&!(card.abilities||[]).some(a=>a.effect?.type==='attackRequirement');
 const early=independent&&earlyBackupAttack(card,types);
 const needsEarly=!roster.some(c=>earlyBackupAttack(c,types));
 const team=synergy.teamSupport(card,anchor,line),defense=synergy.defensiveSupport(card,anchor,types),mobility=synergy.mobilitySupport(card,anchor,false);
 const role=Math.min(48,team.length*30+defense.length*20+mobility.length*18);
 let pressure=0;
 if(independent)for(const a of card.attacks||[]){
  const cost=String(a.cost||'');
  if(a.gxAttack||a.vstarPower||a.implemented===false||!Number(a.damage)||!(!a.effect||a.effect.type==='noop')||![...cost].every(k=>k==='C'||types.includes(CODE_TO_TYPE[k])))continue;
  pressure=Math.max(pressure,Math.min(150,Number(a.damage))/(Math.max(1,cost.length)+(card.stage==='Basic'?0:0.75)));
 }
 const durability=Math.min(110,Number(card.hp||0)/prizes);
 const score=role+(early?(needsEarly?36:18):0)+Math.min(35,pressure)*0.8+durability*0.35-Math.max(0,Number(card.retreat||0)-1)*5-(prizes-1)*12;
 const profile={score,early,needsEarly,role,pressure,prizes,independent};
 const strategyAdjustment=strategyPartnerAdjustment(card,anchor,types,strategy,roster,profile);
 return {...profile,score:score+strategyAdjustment,strategyAdjustment};
}
function typeCompatible(card,types){if(!types?.length)return true;const needs=attackTypes(card);return !needs.length||needs.every(type=>types.includes(type));}
// Mix the seed before the first draw. A small sequential seed must not
// always pick the first candidate (the old xorshift did exactly that).
function distinctRandomBand(ranked,key,limit){const seen=new Set(),out=[];for(const item of ranked){const k=key(item);if(seen.has(k))continue;seen.add(k);out.push(item);if(out.length>=limit)break;}return out;}
// Balance broad Random featured choices by normalized printed name, then by
// exact non-cosmetic record signature. Keep every eligible physical print in
// its bucket; selection never substitutes an unowned or out-of-scope ID.
// Conservative signatures intentionally leave ambiguous effect variants apart.
const FEATURE_PRINT_FIELDS=new Set(['id','setId','number','image','imageLarge','rarity','originalPrintId']);
function stableFeatureValue(value){
 if(Array.isArray(value))return value.map(stableFeatureValue);
 if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,stableFeatureValue(value[k])]));
 return value;
}
function featuredVariantKey(card){return JSON.stringify(stableFeatureValue(Object.fromEntries(Object.entries(card).filter(([k])=>!FEATURE_PRINT_FIELDS.has(k)))));}
function randomFeaturedChoice(roster,random){
 const names=new Map();
 for(const c of roster){const k=classicCardName(c.name);if(!names.has(k))names.set(k,[]);names.get(k).push(c);}
 const groups=[...names.values()];if(!groups.length)return null;
 const group=groups[Math.floor(random()*groups.length)],variants=new Map();
 for(const c of group){const k=featuredVariantKey(c);if(!variants.has(k))variants.set(k,[]);variants.get(k).push(c);}
 const choices=[...variants.values()],prints=choices[Math.floor(random()*choices.length)];
 return prints[Math.floor(random()*prints.length)];
}
function rng(seed){let x=(Number(seed)||0x6d2b79f5)>>>0;return()=>{x=(x+0x6d2b79f5)>>>0;let z=x;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296;};}
function archetypeKey(card){return norm(`${card?.name||'pokemon'}-${card?.id||''}`);}
function completeLineFor(featured,candidates,pool,eligibleEndpoint=()=>true){
 // A featured first/middle stage may be the main attacker, but its full legal
 // line is mandatory. Select the furthest supported endpoint and retain the
 // exact featured print at its own stage.
 const descendants=pool.filter(c=>c.kind==='pokemon'&&eligibleEndpoint(c)&&familyLine(c,pool).some(member=>classicCardName(member.name)===classicCardName(featured.name)&&member.stage===featured.stage));
 descendants.sort((a,b)=>(STAGE_RANK[b.stage]||0)-(STAGE_RANK[a.stage]||0));
 const endpoint=descendants[0]||featured;
 const line=familyLine(endpoint,pool);
 const selected=line.map(card=>classicCardName(card.name)===classicCardName(featured.name)&&card.stage===featured.stage?featured:card);
 // Replacing an intermediate printed Pokémon must also replace its actual
 // prerequisites. Otherwise a chosen Dome Fossil Kabuto could acquire a
 // Mysterious Fossil parent from a different Kabuto print in another set.
 const index=selected.findIndex(c=>c.id===featured.id);
 if(index>0){const prefix=familyLine(featured,pool);if(prefix.length===index+1)return [...prefix.slice(0,-1),...selected.slice(index)];}
 return selected;
}

function fail(message){return {ok:false,cards:[],energyTypes:[],errors:[message],warnings:[],strategy:''};}
// Post-pack recovery only: a short roster is never a successful build.
// Check the full card-limit rules as well as ownership, ignoring only size.
function validPullPartial(partial,rows,focusId){
 const cards=partial?.cards,energy=partial?.energyTypes;
 if(!Array.isArray(cards)||cards.length<1||cards.length>=30||!cards.includes(focusId)||!Array.isArray(energy)||!energy.length||energy.length>8||new Set(energy).size!==energy.length||energy.some(t=>!decks.ENERGY_TYPES.includes(t)))return false;
 return decks.validateDraft(cards,rows).ok&&classic.validateDeck(cards).errors.every(e=>e===`Classic TCG decks require exactly 30 cards (${cards.length}/30).`);
}

// BW10 source-verified emergency legal composition. This is ONLY a fallback
// for a BW10-only unrestricted auto deck when the normal core algorithm has
// failed. Complete families are required; no orphan Restored Pokémon, false
// Energy, ACE SPEC overflow, cross-set Trainers or generic unrelated basics.
// Exposed for an independent regression; it never overrides a manual focus.
// BW11-only complete Basic cores. The emergency path never changes manual
// selection and refuses to create cards not actually owned. 14 legitimate
// Pokémon prints + four legitimate playsets, all inside Legendary Treasures.
// XY Base single-set fallback: only authentic owned prints; reserve 14 basic
// attackers and four useful 4-copy Trainer/Special Energy groups. This does not
// replace the normal evolution-aware builder or change manual/featured decks.
function rescueXY1Deck(rows,options={}){
 const scopes=options.sets||[],types=options.types||[];
 if(scopes.length!==1||scopes[0]!=='xy1'||types.length!==1||options.focusCardId||
    options.basicOnly===true||(options.rarityFocus&&options.rarityFocus!=='any')||
    (options.theme&&options.theme!=='any')||(options.cards&&options.cards.length))return null;
 const type=types[0];
 if(!ARCHETYPE_TYPES.includes(type))return null;
 const energyTypes=type==='Colorless'?['Fairy']:type==='Dragon'?['Fire','Lightning']:[type];
 const owned=ownedMap(rows);
 const canUse=c=>!!c&&c.setId==='xy1'&&c.kind==='pokemon'&&c.battleEnabled&&
   c.deckEligible!==false&&Number(owned.get(c.id)||0)>0;
 const pool=classic.CARDS.filter(canUse);
 const attackable=c=>(c.attacks||[]).some(a=>{
   const symbols=Array.isArray(a.cost)?a.cost:[...String(a.cost||'')];
   return symbols.every(k=>k==='C'||!CODE_TO_TYPE[k]||energyTypes.includes(CODE_TO_TYPE[k]));
 });
 const sameArchetype=c=>(c.types||[]).includes(type)||
   (type!=='Dragon'&&(c.types||[]).includes('Colorless'));
 // A legal Pokemon-family unit is either a standalone Basic or a COMPLETE
 // owned evolution line. Never pad the 30-card deck with orphaned evolving
 // Basics, Stage 1/2 Pokemon without parents, or cards from other sets.
 const groups=[];
 for(const c of pool){
   if(!sameArchetype(c)||!attackable(c))continue;
   let line;
   if(c.stage==='Basic'){
     if(hasKnownEvolution(c)||babyEvolutionTargets(c).length)continue;
     line=[c];
   }else if(['Stage 1','Stage 2','VMAX','VSTAR'].includes(c.stage)){
     // If the chosen Pokemon itself can evolve again, don't stop the line
     // halfway through (e.g. a Quilava without a Typhlosion).
     if(hasKnownEvolution(c))continue;
     line=familyLine(c,pool);
     if(line.length<2||line[0]?.stage!=='Basic'||
        line.some(x=>!canUse(x)||x.kind!=='pokemon'||!sameArchetype(x)))continue;
   }else continue;
   if(new Set(line.map(x=>classicCardName(x.name))).size!==line.length)continue;
   groups.push({line,endpoint:c,primary:(c.types||[]).includes(type),
     maxCopies:Math.min(4,...line.map(x=>Number(owned.get(x.id)||0)))});
 }
 // Prefer an on-type attacker, with Colorless only as genuinely playable
 // support. Prefer smaller independent Basic cores before complete families.
 groups.sort((a,b)=>Number(b.primary)-Number(a.primary)||
   a.line.length-b.line.length||Number(b.endpoint.hp||0)-Number(a.endpoint.hp||0));
 const unique=[],usedNames=new Set();
 for(const g of groups){
   const names=g.line.map(c=>classicCardName(c.name));
   if(names.some(name=>usedNames.has(name)))continue;
   unique.push(g);for(const name of names)usedNames.add(name);
 }
 if(!unique.some(g=>g.primary))return null;
 // Each copy of an evolution unit includes its actual Basic/Stage 1 parent.
 // A bounded exact-fill search avoids the old all-Basic filter, which left
 // 0 of 108 authentic XY CPU decks constructible in GitHub's build tests.
 const solve=(i,remaining,parts)=>{
   if(remaining===0)return parts;
   if(i>=unique.length)return null;
   const g=unique[i],max=Math.min(g.maxCopies,Math.floor(remaining/g.line.length));
   for(let n=max;n>=0;n--){
     const found=solve(i+1,remaining-n*g.line.length,n?[...parts,[g,n]]:parts);
     if(found)return found;
   }
   return null;
 };
 const parts=solve(0,14,[]);
 if(!parts)return null;
 const selected=parts.flatMap(([g,n])=>g.line.flatMap(c=>Array(n).fill(c.id)));
 const staples=['xy1-118','xy1-122','xy1-123','xy1-130'];
 for(const id of staples){const c=classic.cardById(id);
   if(!c||!c.battleEnabled||c.deckEligible===false||Number(owned.get(id)||0)<4)return null;
   selected.push(...Array(4).fill(id));
 }
 if(selected.length!==30||!classic.validateDeck(selected).ok||
    !decks.validateDraft(selected,rows,{requireFull:true}).ok||
    decks.analyzeDeck(selected,energyTypes).missingEnergyTypes.length)return null;
 return {ok:true,cards:selected,energyTypes,errors:[],warnings:[],style:'competitive',
   archetypeKey:'xy1-'+type.toLowerCase()+'-fallback',focusCardId:parts[0][0].endpoint.id,
   strategy:'XY Base legal owned complete-family rescue'};
}
function rescueXY2Deck(rows,options={}){
 const scopes=options.sets||[],types=options.types||[];
 if(scopes.length!==1||scopes[0]!=='xy2'||types.length!==1||options.focusCardId||
    options.basicOnly===true||(options.rarityFocus&&options.rarityFocus!=='any')||
    (options.theme&&options.theme!=='any')||(options.cards&&options.cards.length))return null;
 const type=types[0];
 if(!ARCHETYPE_TYPES.includes(type))return null;
 const energyTypes=type==='Colorless'?['Fairy']:type==='Dragon'?['Fire','Lightning']:[type];
 const owned=ownedMap(rows);
 const canUse=c=>!!c&&c.setId==='xy2'&&c.kind==='pokemon'&&c.battleEnabled&&
   c.deckEligible!==false&&Number(owned.get(c.id)||0)>0;
 const pool=classic.CARDS.filter(canUse);
 const attackable=c=>(c.attacks||[]).some(a=>{
   const symbols=Array.isArray(a.cost)?a.cost:[...String(a.cost||'')];
   return symbols.every(k=>k==='C'||!CODE_TO_TYPE[k]||energyTypes.includes(CODE_TO_TYPE[k]));
 });
 const sameArchetype=c=>(c.types||[]).includes(type)||
   (type!=='Dragon'&&(c.types||[]).includes('Colorless'));
 // A legal Pokemon-family unit is either a standalone Basic or a COMPLETE
 // owned evolution line. Never pad the 30-card deck with orphaned evolving
 // Basics, Stage 1/2 Pokemon without parents, or cards from other sets.
 const groups=[];
 for(const c of pool){
   if(!sameArchetype(c)||!attackable(c))continue;
   let line;
   if(c.stage==='Basic'){
     if(hasKnownEvolution(c)||babyEvolutionTargets(c).length)continue;
     line=[c];
   }else if(['Stage 1','Stage 2','VMAX','VSTAR'].includes(c.stage)){
     // If the chosen Pokemon itself can evolve again, don't stop the line
     // halfway through (e.g. a Quilava without a Typhlosion).
     if(hasKnownEvolution(c))continue;
     line=familyLine(c,pool);
     if(line.length<2||line[0]?.stage!=='Basic'||
        line.some(x=>!canUse(x)||x.kind!=='pokemon'||!sameArchetype(x)))continue;
   }else continue;
   if(new Set(line.map(x=>classicCardName(x.name))).size!==line.length)continue;
   groups.push({line,endpoint:c,primary:(c.types||[]).includes(type),
     maxCopies:Math.min(4,...line.map(x=>Number(owned.get(x.id)||0)))});
 }
 // Prefer an on-type attacker, with Colorless only as genuinely playable
 // support. Prefer smaller independent Basic cores before complete families.
 groups.sort((a,b)=>Number(b.primary)-Number(a.primary)||
   a.line.length-b.line.length||Number(b.endpoint.hp||0)-Number(a.endpoint.hp||0));
 const unique=[],usedNames=new Set();
 for(const g of groups){
   const names=g.line.map(c=>classicCardName(c.name));
   if(names.some(name=>usedNames.has(name)))continue;
   unique.push(g);for(const name of names)usedNames.add(name);
 }
 if(!unique.some(g=>g.primary))return null;
 // Each copy of an evolution unit includes its actual Basic/Stage 1 parent.
 // A bounded exact-fill search avoids the old all-Basic filter, which left
 // 0 of 108 authentic XY CPU decks constructible in GitHub's build tests.
 const solve=(i,remaining,parts)=>{
   if(remaining===0)return parts;
   if(i>=unique.length)return null;
   const g=unique[i],max=Math.min(g.maxCopies,Math.floor(remaining/g.line.length));
   for(let n=max;n>=0;n--){
     const found=solve(i+1,remaining-n*g.line.length,n?[...parts,[g,n]]:parts);
     if(found)return found;
   }
   return null;
 };
 const parts=solve(0,14,[]);
 if(!parts)return null;
 const selected=parts.flatMap(([g,n])=>g.line.flatMap(c=>Array(n).fill(c.id)));
 const staples=['xy2-90','xy2-93','xy2-94','xy2-99'];
 for(const id of staples){const c=classic.cardById(id);
   if(!c||!c.battleEnabled||c.deckEligible===false||Number(owned.get(id)||0)<4)return null;
   selected.push(...Array(4).fill(id));
 }
 if(selected.length!==30||!classic.validateDeck(selected).ok||
    !decks.validateDraft(selected,rows,{requireFull:true}).ok||
    decks.analyzeDeck(selected,energyTypes).missingEnergyTypes.length)return null;
 return {ok:true,cards:selected,energyTypes,errors:[],warnings:[],style:'competitive',
   archetypeKey:'xy2-'+type.toLowerCase()+'-fallback',focusCardId:parts[0][0].endpoint.id,
   strategy:'Flashfire legal owned complete-family rescue'};
}
function rescueBW11Deck(rows,options={}){
 const scopes=options.sets||[],types=options.types||[];
 if(scopes.length!==1||scopes[0]!=='bw11'||types.length!==1||options.focusCardId||
    options.basicOnly===true||(options.rarityFocus&&options.rarityFocus!=='any')||
    (options.theme&&options.theme!=='any')||(options.cards&&options.cards.length))return null;
 const type=types[0],families={
  Grass:['bw11-3','bw11-5','bw11-15','bw11-13'],
  Fire:['bw11-22','bw11-24','bw11-28','bw11-29'],
  Water:['bw11-32','bw11-43','bw11-44','bw11-45'],
  Lightning:['bw11-46','bw11-50','bw11-51','bw11-52'],
  Psychic:['bw11-53','bw11-54','bw11-66','bw11-77'],
  Fighting:['bw11-82','bw11-84','bw11-85','bw11-83'],
  Darkness:['bw11-88','bw11-89','bw11-90','bw11-RC13'],
  Metal:['bw11-91','bw11-107','bw11-108','bw11-104'],
  Dragon:['bw11-93','bw11-100','bw11-101','bw11-107'],
  Colorless:['bw11-107','bw11-108','bw11-104','bw11-RC15']
 };
 const core=families[type];if(!core)return null;
 const counts=[4,4,4,2],trainers=['bw11-109','bw11-111','bw11-112','bw11-113'];
 const selected=[...core.map((id,i)=>[id,counts[i]]),...trainers.map(id=>[id,4])];
 const owned=ownedMap(rows);
 if(selected.some(([id,n])=>{const c=classic.cardById(id);return !c||!c.battleEnabled||c.deckEligible===false||
     c.setId!=='bw11'||Number(owned.get(id)||0)<n;}))return null;
 const cards=selected.flatMap(([id,n])=>Array(n).fill(id));
 const energyTypes=type==='Dragon'?['Fire','Lightning']:type==='Colorless'?['Fighting']:[type];
 if(cards.length!==30||!classic.validateDeck(cards).ok||
    !decks.validateDraft(cards,rows,{requireFull:true}).ok)return null;
 const code={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal'};
 if(core.some(id=>{const c=classic.cardById(id);return !(c.attacks||[]).some(a=>
  (Array.isArray(a.cost)?a.cost:[...String(a.cost||'')]).every(t=>t==='C'||!code[t]||energyTypes.includes(code[t])));} ))return null;
 return {ok:true,cards,energyTypes,errors:[],warnings:[],style:'competitive',
   archetypeKey:'bw11-'+type.toLowerCase()+'-fallback',focusCardId:core[0],
   strategy:'BW11 verified single-set recovery'};
}
function rescueBW10Deck(rows,options={}){
 const scopes=options.sets||[],types=options.types||[];
 if(scopes.length!==1||scopes[0]!=='bw10'||types.length!==1||
    options.focusCardId||options.basicOnly===true||
    (options.rarityFocus&&options.rarityFocus!=='any')||
    (options.theme&&options.theme!=='any')||
    (options.cards&&options.cards.length))return null;
 const type=types[0];
 const families={
  Grass:[['bw10-5',3],['bw10-10',3]],
  Fire:[['bw10-12',3],['bw10-13',3]],
  Water:[['bw10-17',3],['bw10-20',3]],
  Psychic:[['bw10-36',3],['bw10-37',3]],
  Fighting:[['bw10-51',3],['bw10-52',3]],
  Metal:[['bw10-57',2],['bw10-58',2],['bw10-59',2]],
  Darkness:[['bw10-55',3],['bw10-56',3]],
  Colorless:[['bw10-71',3],['bw10-77',3]],
  Dragon:[['bw10-62',2],['bw10-63',2],['bw10-64',2]]
 };
 const core=families[type];if(!core)return null;
 const trainers=[['bw10-78',4],['bw10-80',4],['bw10-83',4],['bw10-84',4],['bw10-88',4],['bw10-90',4]];
 const owned=ownedMap(rows),selected=[...core,...trainers];
 if(selected.some(([id,n])=>{const c=classic.cardById(id);return !c||c.setId!=='bw10'||
   !c.battleEnabled||c.deckEligible===false||Number(owned.get(id)||0)<n;
 }))return null;
 const cards=selected.flatMap(([id,n])=>Array(n).fill(id));
 const energyTypes=type==='Colorless'?['Fighting']:type==='Dragon'?['Fire','Water']:[type];
 if(cards.length!==30||!classic.validateDeck(cards).ok||
    !decks.validateDraft(cards,rows,{requireFull:true}).ok||
    decks.analyzeDeck(cards,energyTypes).missingEnergyTypes.length)return null;
 // Never return a legal but energy-unpayable attacking roster.
 const coded={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal'};
 if(core.some(([id])=>{const p=classic.cardById(id);return (p.attacks||[]).length&&
    !(p.attacks||[]).some(a=>[...String(a.cost||'')].every(sym=>sym==='C'||!coded[sym]||energyTypes.includes(coded[sym])));
 }))return null;
 return {ok:true,cards,energyTypes,errors:[],warnings:[],
  style:options.style==='random'?'random':'competitive',
  archetypeKey:'bw10-'+type.toLowerCase()+'-fallback',
  focusCardId:core[0][0],strategy:'BW10 verified '+type+' complete-family recovery'};
}
const CLASSIC_THEMES=Object.freeze([...synergy.THEMES,{id:'spread',label:'Spread / damage counters'},{id:'energy-denial',label:'Energy denial'},{id:'mill',label:'Mill / deck depletion'},{id:'hand-disruption',label:'Hand disruption'},{id:'attack-copy',label:'Attack copying'}]);
// Explain the final selected list, not speculative candidate scores. This is
// an evidence report, not a causal trace of the greedy search or a win rate.
function selectionReport(result,options={}){
 const counts=new Map(),retained=new Map();
 for(const id of result.cards||[])counts.set(id,(counts.get(id)||0)+1);
 for(const id of Array.isArray(options.cards)?options.cards:[])retained.set(id,(retained.get(id)||0)+1);
 const selected=[...counts.keys()].map(classic.cardById).filter(Boolean),energy=result.energyTypes||[],plan=result.plan||{},theme=plan.theme||'any';
 const anchor=classic.cardById(plan.anchorId||result.focusCardId),ctx=synergy.context((result.cards||[]).map(classic.cardById).filter(Boolean),energy,theme,anchor);
 const byId=new Map(selected.map(c=>[c.id,{cardId:c.id,name:c.name,quantity:counts.get(c.id),retainedQuantity:Math.min(counts.get(c.id),retained.get(c.id)||0),reasons:[]}]));
 function reason(id,role,detail,related=[]){const entry=byId.get(id);if(!entry)return;const relatedIds=[...new Set(related)].filter(x=>x!==id&&byId.has(x));if(!entry.reasons.some(r=>r.role===role&&r.detail===detail&&r.relatedIds.join('|')===relatedIds.join('|')))entry.reasons.push({role,detail,relatedIds});}
 const name=id=>classic.cardById(id)?.name||id;
 if(anchor)reason(anchor.id,'anchor',plan.anchorId?'Main Pokémon of this generated strategy.':'Featured Pokémon reported by the fallback builder.');
 if(result.focusCardId&&result.focusCardId!==anchor?.id)reason(result.focusCardId,'featured','Featured card requested or reported by the builder.',[anchor?.id]);
 for(const c of selected.filter(c=>c.kind==='pokemon')){
   const line=familyLine(c,selected);if(line.length>1)for(const p of line.slice(0,-1))reason(p.id,'evolution','Selected evolution prerequisite for '+c.name+'.',[c.id]);
   for(const p of selected.filter(p=>p.kind==='pokemon'&&babyEvolutionTargets(c).includes(classicCardName(p.name))))reason(p.id,'baby-partner','Compatible Baby Evolution target for '+c.name+'.',[c.id]);
   const m=synergy.metadata(c);
   for(const n of [...m.requiredPartnerNames,...m.requiredTrainerNames]){
     const ids=selected.filter(p=>p.name===n).map(p=>p.id);
     for(const id of ids)reason(id,'named-dependency','Named requirement of '+c.name+'.',[c.id]);
     if(!ids.length)reason(c.id,'missing-dependency','Missing named requirement: '+n+'.');
   }
   if(['sleep','poison','burn','paralysis'].includes(theme)){
     if(m.inflicts.includes(theme))reason(c.id,'status-source','Audited '+theme+' infliction route.');
     if(m.payoffs.includes(theme))reason(c.id,'status-payoff','Audited '+theme+' payoff route.');
     if(m.conditionalInflicts.includes(theme))reason(c.id,'conditional-status','Conditional '+theme+' infliction route; activation is not guaranteed.');
   }
 }
 for(const p of [...(plan.resourceEngines||[]),...(plan.discardEngines||[])]){
   if(!byId.has(p.anchor)||!byId.has(p.accelerator)||!p.prerequisites.every(id=>byId.has(id))||!p.sources.some(id=>byId.has(id)))continue;
   reason(p.accelerator,'energy-accelerator',p.type+' Energy acceleration'+(p.benchOnly?' onto the Bench':'')+' for '+name(p.anchor)+'.',[p.anchor,...p.sources,...(p.outlets||[])]);
   for(const id of p.sources)reason(id,'energy-supply','Provides '+p.type+' Energy to the acceleration engine.',[p.accelerator,p.anchor]);
   for(const id of p.outlets||[])reason(id,'discard-outlet','Feeds the '+p.type+' discard engine.',[p.accelerator,p.anchor]);
   for(const id of p.prerequisites)reason(id,'engine-prerequisite','Evolution prerequisite of the Energy accelerator.',[p.accelerator]);
 }
 for(const p of plan.trainerResourceEngines||[]){
   reason(p.cardId,'trainer-engine',p.type+' Energy from '+p.source+'; compatible resource package identified.',[...p.sources,...p.outlets]);
   for(const id of p.sources)reason(id,'energy-supply','Supplies '+p.type+' Energy for '+name(p.cardId)+'.',[p.cardId]);
   for(const id of p.outlets)reason(id,'discard-outlet','Feeds '+name(p.cardId)+"'s discard engine.",[p.cardId]);
 }
 for(const [key,role,label] of [['teamSupport','team-support','Team support'],['mobilitySupport','mobility','Mobility support'],['knockoutSupport','revenge-support','Knockout/revenge support'],['defensiveSupport','defensive-support','Defensive support'],['complementaryRoles','retreat-control','Complementary retreat control']]){
   for(const p of plan[key]||[])reason(p.cardId,role,label+' ('+(p.role||p.benefit||'audited route')+').',[p.recipientId||anchor?.id]);
 }
 for(const [key,label] of [['spread','Spread'],['denial','Energy denial'],['exhaustion','Resource disruption']]){
   for(const p of plan[key]?.routes||[])reason(p.cardId,key+'-'+p.role,label+' route: '+p.role+(p.attack?' · '+p.attack:'')+'.');
   for(const p of plan[key]?.links||[]){const target=p.payoffId||p.lockId;reason(p.sourceId,key+'-enabler','Supports '+name(target)+' via '+p.role+'.',[target]);reason(target,key+'-payoff','Benefits from '+name(p.sourceId)+'.',[p.sourceId]);}
 }
 if(plan.vUnion){const u=plan.vUnion;for(const id of u.parts)reason(id,'v-union-piece','One of four matching physical assembly pieces.',u.parts);for(const id of u.outletIds)reason(id,'v-union-discard',u.deckOutletIds?.includes(id)?'Search the deck for pieces to discard.':'Discard pieces stranded in hand.',u.parts);for(const [role,ids] of Object.entries(u.supportIds||{}))for(const id of ids)reason(id,'v-union-'+role,'Independent '+role+' support while assembling or using the V-UNION.',u.parts);for(const id of u.backupIds)reason(id,'v-union-backup','Independently payable opening attacker while assembling.',u.parts);}
 for(const p of plan.earlyAttackSupport||[])reason(p.cardId,'early-attacker','Can attack before the late-Prize restriction is satisfied.',p.forIds);
 for(const p of plan.attackCopy?.routes||[])reason(p.cardId,'attack-donor','Copyable attack: '+p.attack+' ('+p.damage+' damage, '+p.route.source+' donor).',[plan.attackCopy.anchor]);
 for(const id of plan.attackCopy?.outlets||[])if(plan.attackCopy.routes.some(r=>r.route.source==='discard'))reason(id,'copy-outlet','Discard outlet for attack donors.',plan.attackCopy.routes.filter(r=>r.route.source==='discard').map(r=>r.cardId));
 for(const c of selected){
   const entry=byId.get(c.id),m=synergy.metadata(c);
   if(entry.retainedQuantity)reason(c.id,'retained',entry.retainedQuantity+' copy/copies matched the existing draft; not necessarily newly chosen.');
   if(c.kind==='trainer'&&!isEvolutionFossil(c)){
     if(synergy.trainerScore(c,ctx)===-Infinity)reason(c.id,'unsupported','Shared final-deck scoring rejects this Trainer; review its requirements.');
     else {
       const machine=synergy.legacyMachinePlan(c,ctx);
       if(machine?.possible)reason(c.id,'technical-machine','Compatible holder and '+(machine.direct?'direct':'potential Special')+' Energy route for '+(c.attacks||[]).map(a=>a.name).join(' / ')+'. Attack readiness is not guaranteed.',machine.recipientIds);
       if(m.trainerTargetRequirement?.fervor)reason(c.id,'energy-supply','Three coin flips: gain Fire Energy from the Classic Energy supply for heads; discard a top-deck card for tails.');
       if(m.roles.length)reason(c.id,'trainer-role','Recognised Trainer roles: '+m.roles.join(', ')+'. Potential support, not an activation guarantee.');
     }
   }
   if(c.specialEnergy){const recipients=selected.filter(p=>p.kind==='pokemon'&&synergy.metadata(p).specialEnergyPayoffs.includes('any-special-energy')&&Number.isFinite(synergy.generalSpecialEnergyScore(c,p)));if(recipients.length)reason(c.id,'special-energy-payoff','Compatible physical Special Energy for an audited payoff.',recipients.map(p=>p.id));}
   if(c.specialEnergy){
     const bonus=synergy.legacyEnergyBonusPlan(c,ctx.pokemon);
     if(bonus?.recipientIds.length)reason(c.id,'special-energy-'+bonus.role,
       'Potential '+bonus.amount+(bonus.role==='damage-reduction'?' damage reduction':' extra Active damage')+' on a matching '+bonus.type+' Pokémon; attachment and battle conditions still required.',bonus.recipientIds);
     const routes=synergy.doubleColorlessRoutes(c,anchor,energy);
     if(routes.length)reason(c.id,'special-energy-acceleration','Supplies two Colorless units toward '+routes.map(r=>r.attack).join(' / ')+' on the featured attacker.',[anchor.id]);
     const conditional=synergy.conditionalEnergyRoutes(c,anchor,energy,ctx.pokemon);
     if(conditional.length)reason(c.id,'conditional-energy-acceleration','Potential '+conditional[0].units+'-unit route for '+conditional.map(r=>r.attack).join(' / ')+'; '+conditional[0].condition+'.',[anchor.id]);
     if(synergy.specialEnergyScore(c,ctx)>0){
       const m=synergy.metadata(c),recipients=ctx.pokemon.filter(p=>!p.pokemonEx&&!p.isEx);
       const triggers=m.specialEnergyConditions.filter(t=>ctx.energy.has(t.basicEnergy));
       const payoffs=recipients.filter(p=>synergy.metadata(p).specialEnergyPayoffs.includes('holon-energy')||synergy.metadata(p).specialEnergySearches.includes('holon-energy'));
       if(triggers.length||payoffs.length)reason(c.id,'holon-energy-support','Audited Holon Energy relationship'+(triggers.length?' with '+triggers.map(t=>t.basicEnergy).join(' / ')+' Energy in the Zone':'')+'; actual attachment and conditions still required.',[...new Set([...payoffs,...(triggers.length?recipients:[])])].map(p=>p.id));
     }
   }
   if(!entry.reasons.length||entry.reasons.every(r=>r.role==='retained')){
     if(c.kind==='pokemon'&&(c.attacks||[]).some(a=>!a.gxAttack&&!a.vstarPower&&[...String(a.cost||'')].every(k=>k==='C'||energy.includes(CODE_TO_TYPE[k]))))reason(c.id,'compatible-attacker','At least one ordinary printed attack cost fits the Energy Zone; strategic contribution not yet classified.');
     else reason(c.id,'unclassified','No verified selection relationship recorded yet; review this card.');
   }
 }
 const entries=[...byId.values()];
 return {schema:1,kind:'final-deck-evidence',anchorId:anchor?.id||null,theme,energyTypes:energy.slice(),entries,reviewIds:entries.filter(e=>e.reasons.some(r=>['unsupported','missing-dependency','unclassified','compatible-attacker'].includes(r.role))).map(e=>e.cardId)};
}
// Retry only fresh automatic decks. Preserve all user filters and the
// original failure; a failed core is excluded from subsequent core choices,
// never from the support/evolution pool. Nested legacy rescues cannot start
// another outer retry loop.
function selectedTypePool(pool,types){
 if(!types.length)return pool;
 const eligible=new Set(pool.filter(c=>c.kind==='pokemon'&&(c.types||[]).some(t=>types.includes(t))).map(c=>c.id));
 const queue=pool.filter(c=>eligible.has(c.id));
 const parents=new Map();for(const c of pool.filter(c=>c.kind==='pokemon'))for(const key of parentKeys(c.name)){if(!parents.has(key))parents.set(key,[]);parents.get(key).push(c);}
 for(let i=0;i<queue.length;i++)for(const parent of parents.get(classicCardName(queue[i].evolvesFrom))||[]){if(!eligible.has(parent.id)){eligible.add(parent.id);queue.push(parent);}}
 return pool.filter(c=>c.kind!=='pokemon'||eligible.has(c.id));
}
// V-UNION is a four-card package, not an evolution or four attackers.
// Reserve its physical pieces, a playable opening board and audited discard
// routes before filling other slots. Do not feed pieces to the ordinary core
// ranker, which assumes every featured Pokémon has an ordinary opening line.
function unionDiscardCapacity(c){
 const e=c.effect;
 if(c.kind!=='trainer'||!e)return 0;
 if(e.rule==='xy4:battleCompressor')return Number(e.remaining||3);
 if(e.rule==='sm10Pay'&&!Object.keys(e.filter||{}).length&&e.after?.type==='searchChosen')return Number(e.amount||0);
 if(['bw5:ultraBall','bw9:ultraBall','bw7:computerSearch'].includes(e.rule))return 2;
 if(e.type==='sequence'&&e.effects?.some(x=>x.type==='discardHand'&&x.side==='self'&&x.chosen===true&&!x.filter&&x.amount>0)&&e.effects.some(x=>x.type==='searchChosen'&&(!x.source||x.source==='deck')))return 2;
 if(synergy.copyDiscardOutlet(c))return 2;
 return 0;
}
function buildUnionDeck(rows,options,focus){
 if(options.basicOnly)return fail(`${focus.name} is not a Basic Pokémon.`);
 if(options.opponentDeckDifficulty&&['Beginner','Intermediate'].includes(options.opponentDeckDifficulty))return fail('V-UNION is not eligible at this CPU deck difficulty.');
 if(options.theme&&options.theme!=='any')return fail('V-UNION generation currently requires Any strategy; no themed assembly route has been verified.');
 if(options.cards?.length)return fail('V-UNION generation currently builds a fresh deck; existing draft cards will not be silently replaced.');
 const owned=ownedMap(rows),sets=(options.sets||SET_IDS).filter(x=>SET_IDS.includes(x)),scope=sets.length?sets:SET_IDS;
 const pool=classic.CARDS.filter(c=>allowedInSetPool(c,scope)&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy&&(owned.get(c.id)||0)>0);
 const ids=focus.vUnionParts||[],parts=ids.map(classic.cardById);
 if(ids.length!==4||new Set(ids).size!==4||parts.some(c=>!c||!pool.includes(c)||c.vUnionGroup!==focus.vUnionGroup))return fail(`Cannot build ${focus.name}: all four matching physical pieces must be owned and enabled in the selected sets.`);
 const requested=options.requireSelectedTypes===true?[...new Set((options.types||[]).filter(t=>ARCHETYPE_TYPES.includes(t)))]:[];
 if(requested.length&&!focus.types.some(t=>requested.includes(t)))return fail(`${focus.name} is outside the selected Pokémon types.`);
 const energy=[...new Set([...attackTypes(focus),...requested.filter(t=>decks.ENERGY_TYPES.includes(t))])];
 if(!energy.length)energy.push(focus.types.find(t=>decks.ENERGY_TYPES.includes(t))||'Fighting');
 const rand=rng(options.randomSeed),style=options.style==='random'?'random':'competitive',cards=ids.slice(),counts=new Map(),names=new Map();
 for(const c of parts){counts.set(c.id,1);names.set(classicCardName(c.name),(names.get(classicCardName(c.name))||0)+1);}
 function room(c){return Math.max(0,Math.min(30-cards.length,(owned.get(c.id)||0)-(counts.get(c.id)||0),(c.prismStar||c.setId==='SNAP99'&&c.maxDeckCopies===1?1:4)-(names.get(classicCardName(c.name))||0),c.aceSpec?(cards.some(id=>classic.cardById(id)?.aceSpec)?0:1):30,c.radiant?(cards.some(id=>classic.cardById(id)?.radiant)?0:1):30,c.pokemonStar?(cards.some(id=>classic.cardById(id)?.pokemonStar)?0:1):30));}
 function add(c,n){n=Math.min(n,room(c));for(let i=0;i<n;i++)cards.push(c.id);counts.set(c.id,(counts.get(c.id)||0)+n);names.set(classicCardName(c.name),(names.get(classicCardName(c.name))||0)+n);return n;}
 const backupPool=pool.filter(c=>c.id!==DEEP_SLEEP_SNORLAX&&earlyBackupAttack(c,energy)&&!c.radiant&&!c.pokemonStar&&!c.prismStar&&!c.tagTeam&&!specialRequiredForUnion(c)&&[...attackTypes(c)].every(t=>energy.includes(t))&&(!requested.length||c.types.some(t=>requested.includes(t))));
 function specialRequiredForUnion(c){return synergy.metadata(c).specialEnergyPayoffs.length>0;}
 const rank=(list,score)=>list.map(c=>({c,s:score(c)+(style==='random'?rand()*25:0)})).sort((a,b)=>b.s-a.s||a.c.id.localeCompare(b.c.id)).map(x=>x.c);
 const backups=rank(backupPool,c=>Number(c.hp||0)*.18+Math.max(...c.attacks.map(a=>Number(a.damage||0)/Math.max(1,String(a.cost||'').length)))+Number(c.types.some(t=>focus.types.includes(t)))*25-Number(classic.prizeValue(c)>1)*18);
 const backupIds=[];let basics=0;
 // Include every selected type, even when it is not the union's own type.
 for(const type of requested.filter(t=>!focus.types.includes(t))){const c=backups.find(p=>p.types.includes(type)&&room(p)>0);if(!c)return fail(`No independently playable ${type} starting attacker for this V-UNION deck.`);const n=add(c,2);if(n){basics+=n;backupIds.push(c.id);}}
 for(const c of backups){if(basics>=8)break;if(backupIds.some(id=>classic.cardById(id).name===c.name))continue;const n=add(c,Math.min(4,8-basics));if(n){basics+=n;backupIds.push(c.id);}}
 if(basics<6)return fail(`Cannot build ${focus.name}: need at least six owned independently payable Basic attackers to start and take Prizes while assembling.`);
 const trainers=pool.filter(c=>c.kind==='trainer'&&!isEvolutionFossil(c));
 const direct=c=>c.effect?.rule==='xy4:battleCompressor';
 const mass=c=>c.effect?.type==='sequence'&&c.effect.effects.some(e=>e.type==='discardHand'&&e.amount>=999);
 const outlets=rank(trainers.filter(c=>unionDiscardCapacity(c)>0),c=>direct(c)?200:mass(c)?20:120);
 const outletIds=[],deckOutletIds=[],handOutletIds=[],supportIds={switch:[],healing:[],draw:[],search:[]};
 let outletSlots=0,capacity=0;
 function addOutlet(c,n){const k=add(c,n);if(k){outletSlots+=k;capacity+=k*unionDiscardCapacity(c);if(!outletIds.includes(c.id))outletIds.push(c.id);const list=direct(c)?deckOutletIds:handOutletIds;if(!list.includes(c.id))list.push(c.id);}return k;}
 // Prefer both routes, not ten copies of the best discard engine. A piece in
 // hand cannot be found by Burnet/Compressor; a piece still in deck needs draw/search.
 function fillOutlet(list,target){let added=0;const seen=new Set();for(const c of list){if(added>=target)break;const name=classicCardName(c.name);if(seen.has(name))continue;const n=addOutlet(c,Math.min(mass(c)?1:2,target-added));if(n){added+=n;seen.add(name);}}for(const c of list){if(added>=target)break;if(mass(c)&&(names.get(classicCardName(c.name))||0)>=1)continue;added+=addOutlet(c,Math.min(mass(c)?1:2,target-added));}return added;}
 const deckRoutes=outlets.filter(direct),handRoutes=outlets.filter(c=>!direct(c));
 fillOutlet(deckRoutes,3);fillOutlet(handRoutes,3);
 // Restricted ownership may only have one route. Preserve the previous
 // minimum assembly capacity, rather than manufacturing unavailable cards.
 for(const c of outlets){if(outletSlots>=6&&capacity>=8)break;addOutlet(c,Math.min(Math.max(0,6-outletSlots),4));}
 if(outletSlots<4||capacity<8)return fail(`Cannot build ${focus.name}: insufficient owned discard outlets (Professor Burnet, Battle Compressor, discard-and-draw or discard-and-search Trainers).`);
 const mons=[...parts,...backups.filter(p=>backupIds.includes(p.id))];
 const unionContext=synergy.context(mons,energy);
 const ordinary=trainers.filter(c=>!unionDiscardCapacity(c)&&(!synergy.trainerTargetRequirement(c)||Number.isFinite(synergy.trainerScore(c,unionContext))));
 const selfSwitch=c=>{const e=c.effect||{};return !e.condition&&e.type==='switch'&&(!e.side||e.side==='self')&&(!e.target||e.target==='self')&&!e.source&&!e.filter;};
 const healAmount=c=>{const e=c.effect||{},h=e.type==='chooseTarget'&&!e.filter?e.effect:e;return !e.condition&&!h?.condition&&h?.type==='heal'&&['self','selfPokemon','selfActive','selfAll'].includes(h.target||e.target)&&Number(h.amount)>0&&Number(h.amount)<999?Number(h.amount):0;};
 const profile=c=>trainerSetupProfile(c,mons);
 const cleanDraw=c=>{const e=c.effect||{};return !e.condition&&e.type==='draw'&&e.side!=='opponent'?Number(e.amount||0):0;};
 const support=[['switch',ordinary.filter(selfSwitch),()=>50,2],['healing',ordinary.filter(c=>healAmount(c)>0),healAmount,2],['draw',ordinary.filter(c=>cleanDraw(c)>=2),c=>Math.min(4,cleanDraw(c))*25,3],['search',ordinary.filter(c=>profile(c).basic>=.65||profile(c).evolved>=.65),c=>profile(c).basic*30+profile(c).evolved*45,2]];
 for(const [role,list,score,target] of support){let n=0;for(const c of rank(list,score)){if(n>=target)break;const k=add(c,Math.min(2,target-n));if(k){n+=k;supportIds[role].push(c.id);}}}
 // Compatible two-unit Colorless Energy is useful, but never required.
 for(const c of pool.filter(c=>c.specialEnergy&&synergy.doubleColorlessRoutes(c,focus,energy).length&&Number.isFinite(synergy.generalSpecialEnergyScore(c,focus))).sort((a,b)=>Number(b.name==='Double Colorless Energy')-Number(a.name==='Double Colorless Energy'))){if(cards.length>=28)break;const n=add(c,Math.min(2,28-cards.length));if(n)break;}
 const fillers=rank(ordinary.filter(c=>{const e=c.effect||{};return !e.condition&&(selfSwitch(c)||healAmount(c)>0||cleanDraw(c)>=2||profile(c).basic>=.65||profile(c).evolved>=.65||e.type==='forceOpponentSwitch');}),c=>Math.min(4,cleanDraw(c))*18+profile(c).basic*35+profile(c).evolved*25+Math.min(60,healAmount(c))*.5+Number(selfSwitch(c))*30+10);
 for(const c of fillers){if(cards.length>=30)break;const n=names.get(classicCardName(c.name))||0;if(n>=2)continue;add(c,Math.min(2-n,30-cards.length));}
 for(const c of fillers){if(cards.length>=30)break;add(c,Math.min(2,30-cards.length));}
 for(const c of rank(ordinary.filter(c=>profile(c).draw>0||profile(c).basic>0||profile(c).evolved>0),c=>profile(c).draw*40+profile(c).basic*30)){if(cards.length>=30)break;add(c,Math.min(2,30-cards.length));}
 // Only expand assembly support if the restricted pool otherwise cannot fill.
 for(const c of outlets){if(cards.length>=30||outletSlots>=10)break;addOutlet(c,Math.min(2,10-outletSlots));}
 for(const c of backups){if(cards.length>=30)break;if(basics>=12)break;const n=add(c,Math.min(4,12-basics,30-cards.length));if(n){basics+=n;if(!backupIds.includes(c.id))backupIds.push(c.id);}}
 const legal=decks.validateDraft(cards,rows,{requireFull:true}),analysis=decks.analyzeDeck(cards,energy);
 if(!legal.ok||!analysis.energyValid||analysis.missingEnergyTypes.length)return fail(`Cannot complete ${focus.name} within the owned/selected pool: ${legal.errors.join(' ')} ${analysis.missingEnergyTypes.length?'missing Energy '+analysis.missingEnergyTypes.join(' / '):''}`);
 const warnings=[];if(!handOutletIds.length)warnings.push('No owned hand-discard outlet in the selected pool; drawn V-UNION pieces may be stranded.');if(!deckOutletIds.length)warnings.push('No owned direct deck-discard outlet in the selected pool; assemble via hand discards.');
 const plan={theme:'any',anchorId:ids[0],vUnion:{parts:ids.slice(),backupIds,outletIds,deckOutletIds,handOutletIds,supportIds,discardCapacity:capacity},warnings};
 const result={ok:true,cards,energyTypes:energy,errors:[],warnings,plan,style,archetypeKey:archetypeKey(parts[0]),focusCardId:focus.id,strategy:`${style==='random'?'Random':'Competitive'} · ${focus.name} assembly · ${4+basics} Pokémon / ${26-basics} Trainers & Special Energy`};
 result.selectionReport=selectionReport(result,options);return result;
}
// SNAP99 Deep Sleep applies at the start of every own turn. A generic
// healing, switch, or between-turn Berry is not a reliable wake-up route.
const DEEP_SLEEP_SNORLAX='SNAP99-143';
function sleepRecoveryRank(card){
 if(card?.kind!=='trainer'||!['Item','Supporter'].includes(card.trainerType)||!card.battleEnabled||card.deckEligible===false)return 0;
 const direct=e=>{
   if(!e||e.condition||e.filter||e.optional)return false;
   if(e.type==='sequence')return (e.effects||[]).some(direct);
   if(['removeStatus','removeStatuses'].includes(e.type)&&['self','selfActive','selfAll'].includes(e.target||'self'))return e.type==='removeStatus'||e.statuses?.includes('sleep');
   return ['sm115CenterLady','sm8MixedHerbs','ex9:trainer:76','ex14:77:trainer'].includes(e.rule);
 };
 if(!direct(card.effect))return 0;
 return card.id==='SNAP99-flute'?100:card.trainerType==='Item'?70:50;
}
const hasSleepRecovery=ids=>ids.some(id=>sleepRecoveryRank(classic.cardById(id))>0);
const missingSleepRecovery=ids=>ids.includes(DEEP_SLEEP_SNORLAX)&&!hasSleepRecovery(ids);
const sleepFailure=()=>fail('SNAP99 Snorlax needs an owned, legal sleep recovery card (Poké Flute, Full Heal or another immediate cure) in the generated deck.');
// Player auto-build quality policy, not a deck legality rule.
function compositionRosterConflict(r){return (r.maxPokemon??30)<8||(r.minTrainers??0)+(r.minSpecialEnergy??0)>22;}
function restrictedRosterPolicy(options){
 return !compositionRosterConflict(options._compositionRules||{})&&!options.opponentDeckDifficulty&&!options.focusCardId&&!options.cards?.length&&!options.basicOnly&&(!options.theme||options.theme==='any')&&(!options.rarityFocus||options.rarityFocus==='any')&&(options._restrictedRoster===true||(options.sets?.length>1&&options.sets.length<SET_IDS.length));
}
function restrictedRosterIssue(ids){
 const mons=ids.map(classic.cardById).filter(c=>c?.kind==='pokemon');
 const basics=mons.filter(openingBasic).length;
 return mons.length<8||basics<4?`Restricted auto-build needs at least 8 Pokémon and 4 opening Basics for a reliable roster (found ${mons.length} / ${basics}). Try another type or obtain more eligible Pokémon.`:null;
}
// Independent expansion scopes narrow the inventory before every generation path.
// Keep the legacy global set scope and ruleset as additional restrictions.
function buildDeck(rows,options={}){
 if(options.expansionFilters!==undefined){
   const filters=typeof module==='object'&&module.exports?require('./tcg-classic-expansion-filters.js'):globalThis.LuckyDexClassicExpansionFilters;
   if(!filters)return fail('Classic expansion filter module unavailable.');
   let allows;try{allows=filters.compile(options.expansionFilters);}catch(e){return fail(e.message);}
   const eligible=(rows||[]).filter(row=>{const c=classic.cardById(row.gameplayId);return c&&c.id===row.gameplayId&&allows(c);});
   if((options.cards||[]).some(id=>!allows(classic.cardById(id))))return fail('Existing draft conflicts with independent expansion filters.');
   if(options.focusCardId&&!allows(classic.cardById(options.focusCardId)))return fail('Selected focus card conflicts with independent expansion filters.');
   const opts={...options};delete opts.expansionFilters;
   const pokemonSets=options.expansionFilters.pokemon;
   if(Array.isArray(pokemonSets)&&new Set(pokemonSets).size>1&&SET_IDS.some(id=>!pokemonSets.includes(id)))opts._restrictedRoster=true;
   const result=buildDeck(eligible,opts);
   if(result?.ok&&result.cards.some(id=>!allows(classic.cardById(id))))return fail('Generated candidate conflicts with independent expansion filters.');
   if(result?.ok&&(options.cards||[]).some(id=>result.cards.filter(x=>x===id).length<options.cards.filter(x=>x===id).length))return fail('Cannot retain existing draft within independent expansion filters.');
   return result;
 }

 if(options.ruleset!==undefined){
   const rules=typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets;
   if(!rules)return fail('Classic ruleset module unavailable.');
   let normalized;try{normalized=rules.normalize(options.ruleset);}catch(e){return fail(e.message);}
   const filtered=rules.filterRows(rows,normalized),opts={...options};delete opts.ruleset;
   if(normalized.allowedSets?.length>1&&!compositionRosterConflict(normalized))opts._restrictedRoster=true;
   const poolErrors=rules.poolIssues(filtered,normalized);if(poolErrors.length)return {...fail(poolErrors[0]),errors:poolErrors};
   const composition=['Pokemon','Trainers','SpecialEnergy'].some(k=>(normalized['min'+k]??0)>0||(normalized['max'+k]??30)<30);
   const constrained=Object.keys(normalized).length>1;
   if(constrained&&((opts.cards||[]).some(id=>rules.cardIssues(classic.cardById(id),normalized).length)||!rules.compositionRoom(opts.cards||[],[],normalized)))return fail('Existing draft conflicts with the requested ruleset.');
   if(composition)opts._compositionRules=normalized;
   if(normalized.allowedEnergyTypes){
     opts._rulesetEnergyTypes=normalized.allowedEnergyTypes;
   }
   const typeAttempts=normalized.allowedEnergyTypes&&!opts.types?.length&&!opts.focusCardId&&!opts.cards?.length
     ? [...normalized.allowedEnergyTypes.filter(t=>!normalized.pokemonTypes||normalized.pokemonTypes.includes(t)),...normalized.allowedEnergyTypes.filter(t=>normalized.pokemonTypes&&!normalized.pokemonTypes.includes(t))].map(t=>[t])
     : [opts.types];
   let result;
   for(const types of typeAttempts){
     result=buildDeck(filtered,{...opts,types});
     if(result?.ok&&!rules.energyIssues(result.energyTypes,normalized).length)break;
   }
   if(!result?.ok)return {...result,errors:[...(result?.errors||[]),'No deck generated within the requested ruleset; restrictions were not relaxed.']};
   const check=rules.validate(result.cards,normalized,result.energyTypes);
   if(constrained&&(opts.cards||[]).some(id=>result.cards.filter(x=>x===id).length<opts.cards.filter(x=>x===id).length))return fail('Cannot retain every existing draft card within the requested ruleset.');
   if(!check.ok)return {...fail('Generated candidate does not satisfy the requested ruleset.'),errors:check.errors,rulesetValidation:check};
   return {...result,ruleset:normalized};
 }

 const unionFocus=classic.cardById(options.focusCardId);
 if(unionFocus?.pokemonVUnion)return buildUnionDeck(rows,options,unionFocus);
 if(options.cards?.some(id=>classic.cardById(id)?.pokemonVUnion))return fail('To build a V-UNION deck, select Build around this card on one matching piece; existing draft completion is not yet supported.');
 // Fresh Random only: a bounded opportunity for a complete union package.
 // Ordinary/Competitive paths remain unchanged; a failed package falls back
 // to normal generation without relaxing the requested filters.
 if(options.style==='random'&&!options._compositionRules&&!options._coreRecoveryChild&&!options.focusCardId&&!options.cards?.length&&!options.basicOnly&&(!options.theme||options.theme==='any')&&(!options.rarityFocus||options.rarityFocus==='any')&&!['Beginner','Intermediate'].includes(options.opponentDeckDifficulty)&&rng(options.randomSeed)()<0.08){
   const owned=ownedMap(rows),types=options.types||[],sets=options.sets||SET_IDS;
   const groups=classic.CARDS.filter(c=>c.pokemonVUnion&&c.vUnionParts?.[0]===c.id&&c.vUnionParts.every(id=>owned.get(id)>0)&&sets.includes(c.setId)&&(!types.length||c.types.some(t=>types.includes(t)))&&!(options.excludeArchetypes||[]).includes(archetypeKey(c)));
   if(groups.length){const c=groups[Math.floor(rng((Number(options.randomSeed)||0)+17)()*groups.length)],r=buildUnionDeck(rows,options,c);if(r.ok)return r;}
 }
 const explicit=options.requireSelectedTypes===true?[...new Set((options.types||[]).filter(t=>ARCHETYPE_TYPES.includes(t)))]:[];
 if(explicit.filter(t=>decks.ENERGY_TYPES.includes(t)).length>8)return fail('The Classic Energy Zone supports at most eight Basic Energy types.');
 const automatic=!options.focusCardId&&!options.cards?.length&&!options._coreRecoveryChild;
 const failures=[],failedKeys=new Set();
 const limit=automatic?4:1;
 let result,attemptCount=0;
 for(let i=0;i<limit;i++){
   attemptCount++;
   const attempt={};
   const opts={...options,_coreRecoveryChild:true,_failedCoreKeys:[...(options._failedCoreKeys||[]),...failedKeys]};
   if(i&&options.randomSeed!=null)opts.randomSeed=(Number(options.randomSeed)+9973*i)>>>0;
   result=buildDeckInternal(rows,opts,attempt);
   // Also guard legacy rescue/limited-inventory return paths.
   if(result?.ok){
     const mons=result.cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
     const gated=mons.filter(latePrizeGate);
     if(gated.length&&!mons.some(c=>earlyBackupAttack(c,result.energyTypes||[])))result=fail(`Missing compatible early attacker for ${[...new Set(gated.map(c=>c.name))].join(', ')}; its attack is gated by opposing Prizes.`);
   }
   if(result?.ok&&restrictedRosterPolicy(options)){const issue=restrictedRosterIssue(result.cards);if(issue)result=fail(issue);}
   if(result?.ok&&missingSleepRecovery(result.cards))result=sleepFailure();
   if(result?.ok&&options.cards?.includes(DEEP_SLEEP_SNORLAX)&&options.cards.some(id=>result.cards.filter(x=>x===id).length<options.cards.filter(x=>x===id).length))result=fail('Cannot retain the existing draft and reserve sleep recovery for SNAP99 Snorlax. Free a slot or select a compatible recovery card.');
   if(result?.ok&&options.focusCardId===DEEP_SLEEP_SNORLAX&&!result.cards.includes(DEEP_SLEEP_SNORLAX))result=sleepFailure();
   if(result?.ok&&options._rulesetEnergyTypes&&(!result.energyTypes?.length||result.energyTypes.some(t=>!options._rulesetEnergyTypes.includes(t))))result=fail('Generated Energy Zone conflicts with the requested ruleset.');
   if(result?.ok&&explicit.length){
     const mons=result.cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
     const missing=explicit.filter(t=>!mons.some(c=>(c.types||[]).includes(t)));
     const permitted=new Set(selectedTypePool(mons,explicit).map(c=>c.id));
     const outside=mons.filter(c=>!permitted.has(c.id));
     if(missing.length||outside.length)result=fail(`Cannot satisfy selected Pokémon types: ${missing.length?'missing '+missing.join(' / '):'unselected Pokémon type'}. Change filters or available cards.`);
     else if(!decks.analyzeDeck(result.cards,result.energyTypes).energyValid||decks.analyzeDeck(result.cards,result.energyTypes).missingEnergyTypes.length)result=fail('Cannot power all selected Pokémon with a legal Energy Zone.');
   }
   if(result?.ok){
     if(attempt.competitiveCore&&attempt.competitiveCore.cardId===result.focusCardId&&result.cards.includes(attempt.competitiveCore.cardId))result.coreSelection=attempt.competitiveCore;
     if(failures.length)result.generationRecovery={attempts:i+1,failedCores:failures};
     if(!result.selectionReport)result.selectionReport=selectionReport(result,options);
     return result;
   }
   if(!automatic||!attempt.featuredId)break;
   const keys=[attempt.featuredId,attempt.anchorId].filter(Boolean).map(id=>archetypeKey(classic.cardById(id)));
   if(keys.every(key=>failedKeys.has(key)))break;
   keys.forEach(key=>failedKeys.add(key));
   failures.push({featuredId:attempt.featuredId,anchorId:attempt.anchorId,errors:[...(result.errors||[])]});
 }
 if(automatic&&failures.length){
   result={...result,errors:[...new Set([...failures[0].errors,...(result.errors||[])])],generationRecovery:{attempts:attemptCount,failedCores:failures}};
 }
 return result;
}
function buildDeckInternal(rows,options={},attempt={}){
 const rarityFocus=RARITY_FOCUS.some(r=>r.id===options.rarityFocus)?options.rarityFocus:'any',basicOnly=options.basicOnly===true,theme=CLASSIC_THEMES.some(t=>t.id===options.theme)?options.theme:'any';
 const explicit=options.requireSelectedTypes===true?[...new Set((options.types||[]).filter(t=>ARCHETYPE_TYPES.includes(t)))]:[];
 const style=options.style==='random'?'random':'competitive',owned=ownedMap(rows),allowedSets=(options.sets||SET_IDS).filter(s=>SET_IDS.includes(s)),scope=allowedSets.length?allowedSets:SET_IDS,pool=selectedTypePool(classic.CARDS.filter(c=>allowedInSetPool(c,scope)&&c.battleEnabled&&c.deckEligible!==false&&!c.pokemonVUnion&&c.id!=='swsh4-66'&&Number(owned.get(c.id)||0)>0),explicit),pokemonPool=pool.filter(c=>c.kind==='pokemon'),evolutionPool=pool.filter(c=>c.kind==='pokemon'||isEvolutionFossil(c));
 if(scope.length===1&&scope[0]==='basep')return fail('Wizards Black Star Promos require another set alongside them.');
 if(scope.length===1&&scope[0]==='np')return fail('Nintendo Black Star Promos require another set alongside them.');
 if(scope.length===1&&['bwp','xyp','smp'].includes(scope[0]))return fail('Black Star Promos require another set alongside them.');
 if(scope.length===1&&scope[0]==='hgssp')return fail('HGSS Black Star Promos require another set alongside them.');
 if(scope.length===1&&scope[0]==='dpp')return fail('Diamond & Pearl Black Star Promos require another set alongside them.');
   if(scope.length===1&&scope[0]==='sv7'&&!classic.SETS.find(s=>s.id==='sv7')?.complete)return fail('Stellar Crown is partially implemented. Select another set alongside it.');
 if(scope.length===1&&scope[0]==='sv8'&&!classic.SETS.find(s=>s.id==='sv8')?.complete)return fail('Surging Sparks is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='sv8pt5'&&!classic.SETS.find(s=>s.id==='sv8pt5')?.complete)return fail('Prismatic Evolutions is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='sv9'&&!classic.SETS.find(s=>s.id==='sv9')?.complete)return fail('Journey Together is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='sv10'&&!classic.SETS.find(s=>s.id==='sv10')?.complete)return fail('Destined Rivals is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='zsv10pt5'&&!classic.SETS.find(s=>s.id==='zsv10pt5')?.complete)return fail('Black Bolt is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='rsv10pt5'&&!classic.SETS.find(s=>s.id==='rsv10pt5')?.complete)return fail('White Flare is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me1'&&!classic.SETS.find(s=>s.id==='me1')?.complete)return fail('Mega Evolution is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me2'&&!classic.SETS.find(s=>s.id==='me2')?.complete)return fail('Phantasmal Flames is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me2pt5'&&!classic.SETS.find(s=>s.id==='me2pt5')?.complete)return fail('Ascended Heroes is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me3'&&!classic.SETS.find(s=>s.id==='me3')?.complete)return fail('Perfect Order is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me4'&&!classic.SETS.find(s=>s.id==='me4')?.complete)return fail('Chaos Rising is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me5'&&!classic.SETS.find(s=>s.id==='me5')?.complete)return fail('Pitch Black is partially implemented. Select another set alongside it.');
   if(scope.length>0&&scope.every(id=>['mcd11','mcd12','mcd14','mcd15','mcd16','mcd17','mcd18','mcd19','mcd21','mcd22','mcd23','mcd24'].includes(id)))return fail('McDonald’s collections require a main set for Trainer support and evolution lines. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='pgo'&&!classic.SETS.find(s=>s.id==='pgo')?.complete)return fail('Pokémon GO is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='sm35'&&!classic.SETS.find(s=>s.id==='sm35')?.complete)return fail('Shining Legends is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='g1'&&!classic.SETS.find(s=>s.id==='g1')?.complete)return fail('Generations is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me6'&&!classic.SETS.find(s=>s.id==='me6')?.complete)return fail('Delta Reign is partially implemented. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me55c')return fail('30th Classic Collection requires other sets for evolution lines and deck variety. Select another set alongside it.');
   if(scope.length===1&&scope[0]==='me55'&&!classic.SETS.find(s=>s.id==='me55')?.complete)return fail('30th Celebration is partially implemented. Select another set alongside it.');
 if(scope.length===1&&['tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20'].includes(scope[0]))return fail('This special collection requires another set for Trainer support and evolution families.');
 if(scope.length===1&&scope[0]==='mep')return fail('Mega Evolution Black Star Promos uses mixed-set deck generation. Select another set alongside it.');
 if(scope.length===1&&scope[0]==='svp')return fail('Scarlet & Violet Black Star Promos uses mixed-set deck generation. Select another set alongside it (e.g. Scarlet & Violet).');
 if(scope.length===1&&scope[0]==='swshp')return fail('SWSH Black Star Promos uses mixed-set deck generation. Select another set alongside it (e.g. Crown Zenith Galarian Gallery).');
 // Build-local indexes preserve original pool order and are discarded after
 // each attempt. Never reuse eligibility across ownership or filter changes.
 const trainerNames=new Set(),basicsByName=new Map(),basicsByCanonicalName=new Map();
 const namedPartnerEligible=(mon,name)=>mon.kind==='pokemon'&&mon.name===name&&(mon.stage==='Basic'||(!basicOnly&&mon.legendCall===true));
 const namedPartnersByName=new Map();
 const namedPartnerPool=name=>namedPartnersByName.get(name)||[];
 for(const mon of pokemonPool)if(namedPartnerEligible(mon,mon.name)){if(!namedPartnersByName.has(mon.name))namedPartnersByName.set(mon.name,[]);namedPartnersByName.get(mon.name).push(mon);}
 for(const c of pool){
   if(c.kind==='trainer')trainerNames.add(c.name);
   if(c.kind==='pokemon'&&c.stage==='Basic')for(const [index,key] of [[basicsByName,c.name],[basicsByCanonicalName,classicCardName(c.name)]]){
     if(!index.has(key))index.set(key,[]);index.get(key).push(c);
   }
 }
 const endpoints=endpointCards(pokemonPool);
 indexEvolutionPool(evolutionPool,style==='competitive'&&theme==='any'&&(scope.length>=20||(options._competitiveCoreRank===true&&!options._compositionRules&&!options.opponentDeckDifficulty))&&!options.focusCardId&&!options.cards?.length&&!basicOnly&&rarityFocus==='any');
 const strictCopy=theme==='attack-copy'&&!options.cards?.length;
 let copyAnchor=null;const copyDonorIds=new Set();
 const strictExhaustion=['mill','hand-disruption'].includes(theme)&&!options.cards?.length;
 const strictDenial=theme==='energy-denial'&&!options.cards?.length;
 const strictSpread=theme==='spread'&&!options.cards?.length;
 const strictStatus=['sleep','poison','burn','paralysis'].includes(theme);
 const directTheme=c=>strictCopy&&copyAnchor?(c?.id===copyAnchor.id||copyDonorIds.has(c?.id)):synergy.pokemonThemeScore(c,theme)>0&&(!strictDenial||synergy.metadata(c).denialRoutes.some(r=>!r.specialOnly&&!r.restricted))&&synergy.metadata(c).requiredTrainerNames.every(name=>trainerNames.has(name));
 let complementaryEndpoint=null,defenseAnchor=null;
 const defensiveTheme=c=>!!defenseAnchor&&(synergy.defensiveAnchor(c,selectedTypes)||synergy.defensiveSupport(c,defenseAnchor,selectedTypes).length>0);
 const complementaryTheme=c=>c?.id===complementaryEndpoint&&synergy.complementaryStatusScore(c,theme)>0&&synergy.statusPressureSource(cards.map(classic.cardById),theme);
 const themeLineAllowed=line=>defenseAnchor?defensiveTheme(line[line.length-1]):!(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)||directTheme(line[line.length-1])||complementaryTheme(line[line.length-1]);

 if([...pool].reduce((sum,c)=>sum+Math.min(c.setId==='pl4'&&(/^AR[1-9]$/.test(String(c.number))||['94','95','96'].includes(String(c.number)))?30:4,owned.get(c.id)||0),0)<30)return fail('Not enough owned battle-ready Classic card copies to build a 30-card deck.');
 if(!pokemonPool.some(c=>c.stage==='Basic'))return fail('No owned battle-ready Basic Pokémon are available.');
 const unavailable=explicit.filter(t=>!pokemonPool.some(c=>(c.types||[]).includes(t)&&(!basicOnly||c.stage==='Basic')));
 if(unavailable.length)return fail(`No eligible owned Pokémon for selected types: ${unavailable.join(' / ')}.`);
 const requested=explicit.length?explicit:[...new Set((options.types||[]).filter(t=>ARCHETYPE_TYPES.includes(t)))].slice(0,2),requestedEnergy=requested.filter(t=>decks.ENERGY_TYPES.includes(t)),allowMixedEnergy=explicit.length>1||options.allowMixedEnergy===true,existing=Array.isArray(options.cards)?options.cards:[],random=rng(options.randomSeed),excluded=new Set(options.excludeArchetypes||[]);
 // V-create requires five actual Benched Pokemon. LuckyDex Classic's default
 // three-slot Bench cannot satisfy it; only a saved deck with a five-slot
 // Bench stadium can deliberately use this print. Never auto-pick a dead core.
 const sleepRecoveryPool=pool.filter(c=>sleepRecoveryRank(c)>0).sort((a,b)=>sleepRecoveryRank(b)-sleepRecoveryRank(a)||a.id.localeCompare(b.id));
 if((options.focusCardId===DEEP_SLEEP_SNORLAX||existing.includes(DEEP_SLEEP_SNORLAX))&&!sleepRecoveryPool.length)return sleepFailure();
 const hasFiveBenchRoute=scope.includes('SNAPFLORIO')&&existing.includes('SNAPFLORIO-108');
 // Evolution end-points are era-aware: a later-era species such as
 // Annihilape must not retroactively invalidate 2009 Primeape decks. An
 // earlier known Stage 2 still requires its complete line when selected.
 const latestEra=Math.max(...scope.map(id=>SET_IDS.indexOf(id)).filter(i=>i>=0));
 const knownEvolutionParentsInEra=new Set(classic.CARDS.filter(c=>c.kind==='pokemon'&&c.evolvesFrom&&!['Level-Up','BREAK'].includes(c.stage)&&SET_IDS.indexOf(c.setId)<=latestEra&&(!['dp1','dp2','dp3','dp4'].includes(c.setId)||c.battleEnabled)).map(c=>classicCardName(c.evolvesFrom)));
 const hasKnownEvolutionInEra=card=>!!(card?.kind==='pokemon'&&parentKeys(card.name).some(k=>knownEvolutionParentsInEra.has(k)));
 // Rayquaza C LV.X explicitly costs Water + Psychic + Fighting. Only an
 // explicit focus on this printed card opts its Energy Zone into three
 // types; normal autobuild remains two-type by default.
 const maxEnergyTypes=explicit.length?8:scope.includes('pl3')&&['pl3-8','pl3-146'].includes(options.focusCardId)?3:2;

 let focus=classic.cardById(options.focusCardId);
 if(basicOnly&&focus?.kind==='pokemon'&&focus.stage!=='Basic')return fail(`${focus.name} is ${focus.stage} and cannot be used in Basic-only mode.`);
 const fossilFocus=isEvolutionFossil(focus)?focus:null;
 if(fossilFocus){
   if(!evolutionPool.some(c=>c.id===fossilFocus.id))return fail(`${fossilFocus.name} is not owned or battle-ready in the selected sets.`);
   if(basicOnly)return fail(`${fossilFocus.name} requires a Pokémon evolution, which is incompatible with Basic-only mode.`);
   const descendants=pokemonPool.filter(p=>familyLine(p,evolutionPool).some(member=>isEvolutionFossil(member)&&classicEvolutionMatches(member.name,fossilFocus.name)));
   descendants.sort((a,b)=>(STAGE_RANK[b.stage]||0)-(STAGE_RANK[a.stage]||0)||pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool));
   if(!descendants.length)return fail(`Cannot build around ${fossilFocus.name}: no owned, battle-ready Pokémon evolves from it in the selected sets.`);
   focus=descendants[0];
 }
 if(isFossilSupport(focus)&&!pokemonPool.some(p=>familyLine(p,evolutionPool).some(member=>isEvolutionFossil(member))))
   return fail(`Cannot build around ${focus.name}: no owned, battle-ready Fossil evolution line is available.`);
 const playableChildren=new Map(),finishMemo=new Map();
 // A Baby Evolution partner must be a genuinely owned, battle-enabled
 // Basic target in the selected sets. Since this is an unusual evolution,
 // the target remains Basic in the catalog and needs explicit deck pairing.
 const playableBabyTargets=(baby,energy=[])=>{
   const names=babyEvolutionTargets(baby);
   if(!names.length)return [];
   return names.flatMap(name=>basicsByCanonicalName.get(name)||[]).filter(c=>
     (!energy.length||!(c.attacks||[]).length||(c.attacks||[]).some(a=>[...String(a.cost||'')].every(symbol=>symbol==='C'||!CODE_TO_TYPE[symbol]||energy.includes(CODE_TO_TYPE[symbol])))))
     .sort((a,b)=>Number(b.setId===baby.setId)-Number(a.setId===baby.setId)||
       Number((b.types||[]).some(t=>(baby.types||[]).includes(t)))-Number((a.types||[]).some(t=>(baby.types||[]).includes(t)))||a.id.localeCompare(b.id));
 };
 for(const c of pokemonPool)if(c.evolvesFrom){const key=classicCardName(c.evolvesFrom);if(!playableChildren.has(key))playableChildren.set(key,[]);playableChildren.get(key).push(c);}
 const canFinishInPool=c=>{
  // A viable starting Basic must lead to a useful terminal Pokémon, not
  // blindly evolve into an inert Xatu/Swellow/Altaria support-only endpoint.
  if(isStage2OnlySupport(c)&&!hasEligibleBeneficiary(c))return false;
  if(!hasKnownEvolutionInEra(c))return true;
  const key=classicCardName(c.name)+'@'+c.stage;
  if(finishMemo.has(key))return finishMemo.get(key);
  // Children must be higher stages and have a legal, playable root chain.
  const next=parentKeys(c.name).flatMap(k=>playableChildren.get(k)||[]).filter(child=>(STAGE_RANK[child.stage]||0)>(STAGE_RANK[c.stage]||0));
  const ok=next.some(child=>familyLine(child,evolutionPool).length>0&&canFinishInPool(child));
  finishMemo.set(key,ok);return ok;
 };
 // A support-only Poké-Body / Poké-Power is not a viable standalone core.
 // Restrict it to a pool with a FULL Stage 2 Pokémon-ex evolution family
 // whose required attack Energy fits the user's selected type filter.
 // Keep a cached candidate list for both core eligibility and pairing.
 const stage2ExBeneficiaries=pokemonPool.filter(c=>c.pokemonEx&&c.stage==='Stage 2'&&
   familyLine(c,evolutionPool).length===3&&
   familyLine(c,evolutionPool).every(member=>Number(owned.get(member.id)||0)>0)&&
   familyEssentialTypes(familyLine(c,evolutionPool)).length<=2&&
   (!requestedEnergy.length||familyEssentialTypes(familyLine(c,evolutionPool)).every(t=>requestedEnergy.includes(t))));
 const isStage2OnlySupport=c=>!!((c?.deckMeta?.stage2ExSupport||['ex15-25','ex15-40','ex15-90'].includes(c?.id))&&c.stage!=='Stage 2');
 const hasEligibleBeneficiary=c=>stage2ExBeneficiaries.some(target=>familyRoot(target,evolutionPool)!==familyRoot(c,evolutionPool));
 // Competitive considers complete evolution families; Random draws a printed
 // Pokémon from the *entire* owned, battle-ready roster (not the top 14).
 const isEligible=c=>{
  if(c.id===DEEP_SLEEP_SNORLAX&&!sleepRecoveryPool.length)return false;
  if(c.id==='bw3-15'&&!hasFiveBenchRoute)return false;
  const line=familyLine(c,evolutionPool),required=familyEssentialTypes(line),special=specialCosts(line);
  if((strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)&&!directTheme(c))return false;
  if(!focus&&line.some(p=>synergy.metadata(p).specialEnergyPayoffs.includes('any-special-energy')&&!pool.some(e=>Number.isFinite(synergy.generalSpecialEnergyScore(e,p)))))return false;
  if(!focus&&line.some(p=>{const m=synergy.metadata(p);return m.requiredPartnerNames.some(name=>!namedPartnerPool(name).some(mon=>!strictStatus||directTheme(mon)))||m.requiredTrainerNames.some(name=>!trainerNames.has(name));}))return false;
  if(isStage2OnlySupport(c)&&!hasEligibleBeneficiary(c))return false;
  if(babyEvolutionTargets(c).length&&!playableBabyTargets(c,requestedEnergy.length?requestedEnergy:required).length)return false;
  const dual=decks.dualArmorProfile(c),all=[...new Set([...requestedEnergy,...required])];
  // In EX Power Keepers-only builds, a one-type selection must not recruit
  // a Fire/Water Salamence or Grass/Lightning Flygon and then quietly add a
  // second Energy type. Keep older sets' longstanding evolution-energy
  // conversion (e.g. mixed Kingdra delta) unchanged in this set audit.
  if(scope.length===1&&scope[0]==='ex16'&&requestedEnergy.length===1&&!allowMixedEnergy&&!dual&&
     required.some(t=>!requestedEnergy.includes(t)))return false;
  if(dual&&!all.includes(dual.energyType)&&all.length<2)all.push(dual.energyType);
  // If the player filters by a type that Dual Armor *grants*, we must be able
  // to attach its trigger Energy; just matching the name is not enough.
  const matching= explicit.length?(c.types||[]).some(t=>explicit.includes(t)):!requested.length||effectiveTypes(c).some(type=>requested.includes(type))||conditionalAttackTypes(c).some(type=>requested.includes(type))||((c.types||[]).includes('Colorless')&&line.some(member=>attackTypes(member).some(type=>requestedEnergy.includes(type))));
  // A Dual Armor core must *actually* activate its second type. If an
  // explicit two-type filter leaves no slot, choose a different core.
  const activeMatch=!dual||all.includes(dual.energyType);
  return !!line.length&&required.length<=maxEnergyTypes&&all.length<=maxEnergyTypes&&matching&&activeMatch&&
   (explicit.length||requestedEnergy.length!==2||required.every(type=>requestedEnergy.includes(type)))&&
   Object.entries(special).every(([sym,n])=>!n||(classic.cardById(SPECIAL_COST_CARDS[sym])?.battleEnabled&&allowedInSetPool(classic.cardById(SPECIAL_COST_CARDS[sym]),scope)&&Number(owned.get(SPECIAL_COST_CARDS[sym])||0)>=n));
 };
 // An explicitly focused Basic or Stage 1 remains a legal archetype even
 // when a later evolution exists in a different set (Jungle Scyther/Scizor).
 const focal=focus?.kind==='pokemon'&&pokemonPool.some(c=>c.id===focus.id)?[focus]:[];
 let candidates=[...new Map([...(basicOnly?pokemonPool.filter(c=>c.stage==='Basic'):endpoints.filter(c=>canFinishInPool(c))),...focal.filter(c=>basicOnly||c.stage==='Basic'||canFinishInPool(c))].map(c=>[c.id,c])).values()].filter(isEligible);
 // The selected tier determines the featured Pokémon, not its prerequisites.
 // An Ultra Rare VMAX can still have the lower-rarity V it evolves from.
 if(rarityFocus!=='any'||basicOnly)candidates=candidates.filter(c=>matchesRarity(c,rarityFocus,basicOnly));

 if(focus?.kind==='pokemon'){
   if(focus.id==='bw3-15'&&!hasFiveBenchRoute)return fail('Victini V-create requires five Benched Pokemon; the default Classic three-slot Bench cannot use it. Use a verified five-slot Bench effect in a mixed-set draft.');
   if(babyEvolutionTargets(focus).length&&!playableBabyTargets(focus,requestedEnergy).length)
     return fail(`Cannot build around ${focus.name}: its Baby Evolution needs an owned, battle-ready ${babyEvolutionTargets(focus).join(' / ')} in the selected sets and Energy plan.`);
   if(isStage2OnlySupport(focus)&&!hasEligibleBeneficiary(focus))
     return fail(`Cannot build around ${focus.name}: its Body/Power supports Stage 2 Pokémon-ex, but no complete Stage 2 ex line fits the chosen sets, owned cards and Energy types. Widen the type/set selection.`);
   const focused=candidates.filter(c=>familyLine(c,evolutionPool).some(member=>classicCardName(member.name)===classicCardName(focus.name)&&member.stage===focus.stage));
   if(focused.length)candidates=focused;
   else if((scope.includes('neo2')||scope.includes('neo3')||scope.includes('neo4'))&&['Darkness','Metal'].some(t=>(focus.types||[]).includes(t)))return fail(`Cannot build around ${focus.name}: a complete evolution family and at most two supported Basic Energy Zone types are required.`);
   else if(!basicOnly&&!canFinishInPool(focus))return fail(`Cannot complete ${focus.name}'s evolution family with battle-ready owned cards in the selected sets. Include its next evolution or choose a different focus.`);
   else if(abilityEnergy(focus)&&requestedEnergy.length>=2&&!requestedEnergy.includes(abilityEnergy(focus)))return fail(`${focus.name} needs ${abilityEnergy(focus)} Energy for Dual Armor; include that type or choose a different focus.`);
   else return fail(`Cannot build around ${focus.name} with the selected Energy types, owned cards and sets.`);
 }
 // Type selection applies to the featured family, not its Colorless supports.
 const failedCoreKeys=new Set(options._failedCoreKeys||[]),freshCore=c=>!failedCoreKeys.has(archetypeKey(c));
 if(!focus)candidates=candidates.filter(freshCore);
 const coreScores=new Map();
 const computeCoreScore=c=>pokemonScore(c,evolutionPool)+synergy.pokemonThemeScore(c,theme)*4+
   (requested.length?effectiveTypes(c).includes(requested[0])?240:effectiveTypes(c).some(type=>requested.includes(type))?120:conditionalAttackTypes(c).some(type=>requested.includes(type))?100:0:0);
 const coreScore=c=>{if(!coreScores.has(c))coreScores.set(c,computeCoreScore(c));return coreScores.get(c);};
 candidates.sort((a,b)=>coreScore(b)-coreScore(a)||Number(a.number)-Number(b.number));
 if(!candidates.length)return fail('No complete owned evolution family matches the selected rarity, Basic-only and Energy type preferences. Widen the filter or collect the required evolution stages.');
 if(theme!=='any'&&!candidates.some(c=>synergy.pokemonThemeScore(c,theme)>0))return fail(`No owned Pokémon supports the ${CLASSIC_THEMES.find(t=>t.id===theme).label} strategy within the selected rarity, sets and Energy types.`);
 if(theme!=='any'&&!focus)candidates=candidates.filter(c=>synergy.pokemonThemeScore(c,theme)>0);
 let featured=null,main=candidates[0],mainLine=[];
 if(style==='random'&&!focus){
   let roster=pokemonPool.filter(c=>freshCore(c)&&isEligible(c)&&matchesRarity(c,rarityFocus,basicOnly)&&(basicOnly||canFinishInPool(c))&&(theme==='any'||synergy.pokemonThemeScore(c,theme)>0));
   // Exclusions only affect the *next main Pokémon*, never its legal support.
   // Beginner prefers accessible early attacks on ordinary Basics, but
   // retains a chance to discover other legal cards; no rarity restriction.
   if(options.opponentDeckDifficulty==='Beginner'&&basicOnly){
     const simple=roster.filter(c=>c.stage==='Basic'&&(c.attacks||[]).some(a=>a.cost?.length<=2&&Number(a.damage||0)>0));
     if(simple.length&&random()<0.8)roster=simple;
   }
   const fresh=roster.filter(c=>!excluded.has(archetypeKey(c)));
   if(fresh.length)roster=fresh;
   // Ordinary player Random comparisons prefer a different featured name,
   // not merely another cosmetic or mechanical print of the same Pokémon.
   // Exclusions are soft: narrow inventories must still be buildable.
   if(Array.isArray(options._randomComparisonFeaturedIds)&&!options.opponentDeckDifficulty&&!existing.length&&theme==='any'&&rarityFocus==='any'&&!basicOnly&&!options._compositionRules){
     const names=new Set(options._randomComparisonFeaturedIds.map(id=>classicCardName(classic.cardById(id)?.name)).filter(Boolean));
     const distinct=roster.filter(c=>!names.has(classicCardName(c.name)));
     if(distinct.length)roster=distinct;
   }
   if(!roster.length)return fail('No owned, playable Pokémon matches the selected Classic Energy types.');
   // Preserve established focused/narrow/themed/retained-draft selection.
   const balanced=scope.length>=20&&!existing.length&&theme==='any'&&rarityFocus==='any';
   featured=balanced?randomFeaturedChoice(roster,random):roster[Math.floor(random()*roster.length)];
   mainLine=completeLineFor(featured,candidates,evolutionPool,c=>freshCore(c)&&(!(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)||directTheme(c)));
   main=mainLine[mainLine.length-1]||featured;
 }else{
   let selectable=candidates.filter(c=>!excluded.has(archetypeKey(c)));
   if(!selectable.length)selectable=candidates;
   const rankedCore=options._competitiveCoreRank===true&&style==='competitive'&&theme==='any'&&!focus&&!existing.length&&!basicOnly&&rarityFocus==='any'&&!options._compositionRules&&!options.opponentDeckDifficulty
     ?competitiveCoreShortlist(candidates,evolutionPool,owned,requestedEnergy,excluded,coreScore)[0]:null;
   if(rankedCore){
     main=rankedCore.card;
     attempt.competitiveCore={mode:'ranked',family:rankedCore.family,...rankedCore.route};
   }else if(style==='competitive'&&options.randomSeed!=null&&!focus){
     // Weighted toward strong cores, while letting later-set archetypes with
     // lower printed HP/damage compete. Only the *UI* supplies this seed;
     // deterministic calls without one keep the strongest default.
     const highest=coreScore(selectable[0]);
     const expertOpponent=options.opponentDeckDifficulty==='Expert';
     const viable=selectable.filter(c=>coreScore(c)>=Math.max(145,highest*(strictStatus?0.85:expertOpponent?0.72:0.42)));
     const shortlist=viable.length?viable:selectable;
     main=shortlist[Math.min(shortlist.length-1,Math.floor(Math.pow(random(),expertOpponent?2.2:1.6)*shortlist.length))];
   }else main=(focus&&selectable.find(c=>c.id===focus.id))||selectable[0];
   mainLine=focus?.kind==='pokemon'?completeLineFor(focus,selectable,evolutionPool,(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)?directTheme:theme==='healing'&&synergy.defensiveAnchor(focus,requestedEnergy)?c=>synergy.defensiveAnchor(c,requestedEnergy):undefined):familyLine(main,evolutionPool);
   main=mainLine[mainLine.length-1]||main;
 }
 // Basic-only is an explicit player constraint.  The focused-core path
 // previously expanded a chosen Basic into Stage 1/2 or LV.X even though
 // the candidate selector itself was filtering to Basic Pokémon.
 if(basicOnly){
   if(focus?.kind==='pokemon'&&focus.stage!=='Basic')
     return fail(`${focus.name} is ${focus.stage} and cannot be used in Basic-only mode.`);
   mainLine=[featured?.stage==='Basic'?featured:mainLine.find(c=>c.stage==='Basic')||main];
   main=mainLine[0];
 }
 // When multiple sets print the same Fossil, keep the actual focused print
 // in the selected evolutionary line instead of quietly swapping its card ID.
 if(fossilFocus){
   // A focus on a specific Fossil print is a focus on its matching family,
   // even when another set also prints the same evolved Pokémon species.
   mainLine=familyLine(focus,evolutionPool);
   if(!mainLine.length||!isEvolutionFossil(mainLine[0])||!classicEvolutionMatches(mainLine[0].name,fossilFocus.name))
     return fail(`Cannot find a complete evolution family for ${fossilFocus.name} in the selected sets.`);
   mainLine[0]=fossilFocus;
   main=mainLine[mainLine.length-1];
 }
 // Choosing two allowed types is not a request to pollute a single-type
 // attacker's Energy Zone. Mixed *support* requires an explicit opt-in; a
 // featured family that itself needs two Energy types always keeps both.
 // A focused evolution family may need two genuine Energy types even when
 // the player filters by the final Pokémon's single displayed type (e.g.
 // Neo Scyther Grass -> Scizor Metal, Pupitar Fighting -> Tyranitar Darkness).
 // Never grant that second type to an unrelated support attacker.
 attempt.featuredId=(featured||main).id;attempt.anchorId=main.id;
 const mainRoot=familyRoot(main,evolutionPool),lineEnergy=familyEssentialTypes(mainLine),selectedTypes=[...new Set([...requestedEnergy,...lineEnergy])];
 // Randomly featured pre-evolutions can resolve to a more demanding endpoint.
 // Reject the entire core before truncating its Energy plan; automatic builds
 // use the existing bounded core recovery to choose a different family.
 if(selectedTypes.length>maxEnergyTypes)return fail(`Cannot power the complete ${main.name} evolution family within the selected Energy Zone limit.`);
 // Conditional attack payoffs require actual attached Basic Energy. Typhlosion
 // δ has a Psychic attack cost, but Burning Ball only Burns with two Fire.
 // Don't promise the bonus when a locked dual-type filter has no room.
 const conditionalPayoffTypes=[...new Set(mainLine.flatMap(c=>c.deckMeta?.conditionalAttackEnergyTypes||[]))];
 for(const type of conditionalPayoffTypes)if(!selectedTypes.includes(type)&&selectedTypes.length<2)selectedTypes.push(type);
 // A Stage-1 Body/Poké-Power whose entire purpose is supporting Stage 2 ex
 // needs an actual Stage-2 ex line. Select Energy for that ATTACKER instead of
 // diluting its Zone with a Bench-only Xatu/Altaria/Swellow attack cost.
 const supportFocus=!!(!basicOnly&&mainLine.some(isStage2OnlySupport));
 const stage2Candidates=supportFocus?stage2ExBeneficiaries.filter(c=>familyRoot(c,evolutionPool)!==mainRoot).sort((a,b)=>Number(familyEssentialTypes(familyLine(b,evolutionPool)).some(t=>lineEnergy.includes(t)))-Number(familyEssentialTypes(familyLine(a,evolutionPool)).some(t=>lineEnergy.includes(t)))||pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool)||a.id.localeCompare(b.id)):[];
 const stage2Beneficiary=stage2Candidates[0]||null;
 if(stage2Beneficiary){
   const targetEnergy=familyEssentialTypes(familyLine(stage2Beneficiary,evolutionPool));
   selectedTypes.splice(0,selectedTypes.length,...new Set([...requestedEnergy,...targetEnergy]));
   if(!selectedTypes.length)selectedTypes.push((stage2Beneficiary.types||[]).find(t=>decks.ENERGY_TYPES.includes(t))||'Fighting');
 }
 // A conditional secondary type is useful only if its *actual* activation
 // Energy is available. Add it to the automatic Zone without introducing an
 // irrelevant third type or losing the attack's printed costs.
 for(const c of [...mainLine].reverse()){const type=abilityEnergy(c);if(type&&!selectedTypes.includes(type)&&selectedTypes.length<2)selectedTypes.push(type);}
 if(!explicit.length&&allowMixedEnergy&&requestedEnergy.length===2&&lineEnergy.every(t=>requestedEnergy.includes(t))){selectedTypes.splice(0,selectedTypes.length,...requestedEnergy);} 
 if(!selectedTypes.length){const ownType=requestedEnergy[0]||(main.deckMeta?.preferredEnergyTypes||[]).find(t=>decks.ENERGY_TYPES.includes(t))||(main.types||[]).find(t=>decks.ENERGY_TYPES.includes(t));if(ownType)selectedTypes.push(ownType);}
 if(!selectedTypes.length)selectedTypes.push('Fighting');
 if(strictCopy)copyAnchor=main;
 if(theme==='healing'&&focus&&!existing.length&&synergy.defensiveAnchor(main,selectedTypes))defenseAnchor=main;
 const cards=[],counts=new Map(),nameCounts=new Map();
 const signNumber=id=>fx.snap99SignNumber({cardId:id});
 const discovery=pool.find(c=>c.id==='SNAP99-discovery');
 const distinctSigns=()=>new Set(cards.map(signNumber).filter(Boolean)).size;
 // Retain the usual two-Stadium cap; a second distinct sign is useful with
 // Discovery. The regular and Cosmic print of a sign are the same sign.
 function stadiumFits(card,stadiums=cards.filter(id=>classic.cardById(id)?.trainerType==='Stadium')){
   if(card?.trainerType!=='Stadium')return true;
   if(stadiums.length>=2)return false;
   if(!stadiums.length||stadiums.includes(card.id))return true;
   return !!signNumber(card.id)&&!!signNumber(stadiums[0])&&signNumber(card.id)!==signNumber(stadiums[0])&&
     (existing.includes(card.id)&&existing.includes(stadiums[0])||!!discovery&&cards.length<=28);
 }
 const composition=options._compositionRules;
 const compositionRules=composition&&(typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets);
 const fitsComposition=members=>!composition||compositionRules.compositionRoom(cards,members.map(c=>c.id),composition);
 const minimumPokemon=composition?Math.max(composition.minPokemon??1,30-(composition.maxTrainers??30)-(composition.maxSpecialEnergy??30)):0;
 const ownedTrainerPool=pool.filter(c=>c.kind==='trainer'&&!isEvolutionFossil(c));
 const adaptiveSupport=new Set(ownedTrainerPool.map(c=>c.setId)).size>=4&&new Set(ownedTrainerPool.map(c=>classicCardName(c.name))).size>=24;
 // Broad, automatic competitive builds have enough choices to aim for a
 // varied consistency package. Keep focused, saved, random and narrow decks
 // on their established composition paths. A compact retry is internal and
 // uses the same seed/core; it never removes an existing or essential card.
 // Broad unrestricted Random builds explore families and useful Trainer names,
 // rather than giving each artwork/reprint a separate lottery ticket.
 const variedRandomSupport=adaptiveSupport&&scope.length>=20&&style==='random'&&!focus&&!existing.length&&theme==='any'&&rarityFocus==='any';
 const variedTrainerPlan=adaptiveSupport&&style==='competitive'&&!focus&&!existing.length&&requestedEnergy.length===1;
 const compactTrainerCore=variedTrainerPlan&&options._compactTrainerCore===true;
 const distinctTrainerGoal=6;
 const expertSetupPlan=variedTrainerPlan&&options.opponentDeckDifficulty==='Expert'&&scope.length>=20&&theme==='any'&&!basicOnly&&mainLine.length>=2;
 const expertSetupRetry=expertSetupPlan&&compactTrainerCore&&options._expertSetupRetry===true;
 // A seed changes close calls, not whether a card is legal or its strategic role.
 const supportSeed=Number(options.randomSeed)||0;
 const supportJitter=new Map();
 function supportTie(card){const name=classicCardName(card.name);if(!supportJitter.has(name)){
   let h=(2166136261^supportSeed)>>>0;for(const ch of name)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
   h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;
   supportJitter.set(name,((h^(h>>>16))>>>0)%19);}
   return supportJitter.get(name);
 }
 const supportProfiles=new Map();
 function supportProfile(card){if(supportProfiles.has(card))return supportProfiles.get(card);
   // Reminder text and our own costs are not opponent disruption or card draw.
   const text=String(card.text||card.printedRules||'').replace(/You (?:can|may) play (?:only|as many|any number of)[^.]*\./gi,'').replace(/When you play this card, put it next to your Active Pok[eé]mon\./gi,'').replace(/When your turn ends, discard this card\./gi,'').toLowerCase();
   const roles=new Set(),meta=synergy.metadata(card),fxType=card.effect?.type||'';
   // Only your draw and actual search effects count towards consistency.
   if(/(?:^|[.!;]\s*|\bthen,?\s+|\b(?:if you do|in this way),?\s+|\byou\s+)draw (?:up to )?(?:\d+|one|two|three|four|five|six|seven|cards?|until)/i.test(text)||fxType==='draw')roles.add('draw');
   if(/\bsearch (?:your deck|the deck)|\breveal cards? (?:from your deck|until)|\blook at (?:the )?top.{0,85}(?:choose|put|reveal)|\blook at the top.{0,40}cards/i.test(text)||fxType==='search')roles.add('search');
   if(/\b(?:heal|remove) (?:all|up to|\d+|one|two|three|four|five|six)/i.test(text)||fxType==='heal')roles.add('healing');
   if(/\battach (?:up to |a |an |one |two |\d+ )?(?:basic |special )?(?:grass |fire |water |lightning |psychic |fighting |darkness |metal |fairy )?energy|\bmove.{0,35}energy.{0,45}(?:another|your)/i.test(text))roles.add('energy');
   if(/\bswitch (?:your|one of your|1 of your|the active|each player)|\b(?:no|less|reduced) retreat cost|\bretreat cost.{0,35}(?:less|reduced|0)|\b(?:less to retreat|instead of discarding energy)/i.test(text)||fxType==='switch')roles.add('retreat');
   if(/\b(?:opponent(?:'s)?|defending pok[eé]mon).{0,65}(?:can't|cannot|discards?|shuffles?)|\b(?:discard|switch|shuffle|choose).{0,50}(?:of )?your opponent.s (?:active|benched|pok[eé]mon|hand|energy|deck)/i.test(text))roles.add('disruption');
   if(/\b(?:prevent all damage|takes? \d+ less damage|damage done.{0,60}reduced)/i.test(text))roles.add('stall');
   if(/(?:does?|do) \d+ more damage|attacks? (?:do|does) (?:\d+|more) damage/i.test(text))roles.add('damage');
   if(/(?:search|recover|reveal|choose|put).{0,100}energy.{0,65}(?:discard pile|into your hand|in your hand)/i.test(text)&&!/(?:search|choose).{0,70}pok[eé]mon/i.test(text)&&!/attach.{0,60}energy/i.test(text)){roles.delete('search');roles.add('recovery');}
   if(/\bsearch your discard pile|\bfrom your discard pile.{0,75}(?:into your hand|into your deck|put it)/i.test(text)&&!roles.has('energy'))roles.add('recovery');
   // Compact older records may not carry full text. Retain single well-defined
   // roles only when the executable effect itself supports them.
   if(!roles.size&&['draw','search','heal','switch','energyRetrieval'].includes(fxType))roles.add(({heal:'healing',switch:'retreat',energyRetrieval:'recovery'})[fxType]||fxType);
   const result={text,roles};supportProfiles.set(card,result);return result;
 }
 function adaptiveScore(card){refreshDraftCache();if(adaptiveScores.has(card))return adaptiveScores.get(card);
   const original=cachedTrainerScore(card);if(!Number.isFinite(original))return original;
   const profile=supportProfile(card),roles=profile.roles,text=profile.text,mons=selectedPokemon(),meta=synergy.metadata(card);
   // The requested type is the primary strategy, not simply any type present
   // in a mixed evolution line. Reward useful primary-specific support ahead
   // of secondary-type support in wide competitive automatic decks.
   const primaryType=requestedEnergy.length===1?requestedEnergy[0]:null;
   const primarySpecific=primaryType&&meta.energyTypes?.length===1&&meta.energyTypes[0]===primaryType;

   const oldWeights={draw:37,search:35,healing:20,energy:25,retreat:16,disruption:15,stall:18};
   const weights={draw:46,search:44,healing:22,energy:35,retreat:30,disruption:28,stall:20,damage:29,recovery:12};
   const ranked=[...roles].map(r=>weights[r]||0).sort((a,b)=>b-a);
   const legacyBonus=original-8-(meta.roles||[]).reduce((n,r)=>n+(oldWeights[r]||0),0);
   const named= supportContext().optionalPartnerNames?.has(String(card.name||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim());
   let score=10+(ranked[0]||0)+(ranked[1]||0)*0.25+(named?legacyBonus:Math.min(20,legacyBonus));
   if(roles.has('draw')){const amount=Number(/draw (?:up to )?(\d+) cards?/.exec(text)?.[1]||0);score+=Math.min(amount,5)*4;if(/if you have less cards in your hand than your opponent/i.test(text))score-=28;if(/discard your hand|discard the other cards/i.test(text))score-=13;}
   if(roles.has('search')){if(/flip (?:a|two|\d+) coin|per heads/i.test(text))score-=16;if(/search.{0,35}(?:deck|your deck).{0,65}pok[eé]mon|reveal cards.{0,60}pok[eé]mon/i.test(text))score+=12;
      if(/evolution pok[eé]mon/i.test(text)){if(mons.some(p=>['Stage 1','Stage 2','VMAX','VSTAR','BREAK'].includes(p.stage)))score+=14;else score-=60;}
      if(/look at the top/i.test(text))score-=7;
   }
   if(/discard (?:a|1|one|another|2|two) cards? from your hand/i.test(text))score-=9;
   if(/only if|only when|last card in your hand/i.test(text))score-=20;
   if(/flip (?:a|one) coin/i.test(text)&&!roles.has('search'))score-=9;
   if(meta.energyTypes?.length&&meta.energyTypes.some(t=>selectedTypes.includes(t)))score+=22;
   if(primarySpecific&&style==='competitive'&&!focus&&selectedTypes.includes(primaryType))score+=32;

   if(mons.some(p=>p.setId===card.setId))score+=10;
   if(roles.has('healing')&&mons.some(p=>Number(p.hp)>=150))score+=8;
   if(roles.has('retreat')&&mons.some(p=>Number(p.retreat)>=2))score+=8;
   if(card.trainerType==='Supporter')score-=8;
   if(card.name==='Energy Recycle System')score-=20;
   if(['Friend Ball','Familiar Bell','Good Manners','Maintenance','Nugget'].includes(card.name))score-=25;
   if(card.name==='Battle VIP Pass')score-=20;
   if(card.name==='Luxury Ball')score-=3;
   if(meta.energyTypes?.some(t=>selectedTypes.includes(t))&&['energy','damage','retreat','healing'].some(r=>roles.has(r)))score+=12;
   if(card.name==='Switch'||card.name==='Escape Rope')score+=12;
   if(card.name==='Bill')score+=8; // efficient Item draw, not a mandatory inclusion

   if(theme==='energy'&&roles.has('energy')||theme==='healing'&&(roles.has('healing')||roles.has('stall'))||theme==='disruption'&&roles.has('disruption'))score+=26;
   const value=score+supportTie(card);adaptiveScores.set(card,value);return value;
 }

 // The Classic format is only 30 cards. Trainer redundancy is useful, but
 // stuffing four copies of every high-scoring Supporter/Tool is not. Start
 // with varied two-copy support, relaxing only for inventories which cannot
 // produce a full legal deck otherwise. Manually retained copies are exempt.
 let autoTrainerCap=2,autoPokemonCap=18,energyFillerPhase=false;
 const retainedNameCopies=new Map();
 for(const id of existing){const saved=classic.cardById(id);if(saved){const name=classicCardName(saved.name);retainedNameCopies.set(name,(retainedNameCopies.get(name)||0)+1);}}
 // The deck grows only through add(); cache derived state for the current
 // exact draft, not across ownership changes, builds or Energy selections.
 let draftCacheSize=-1,draftCacheEnergy='',draftPokemon=[],draftCards=[],draftContext=null,draftUseful=new Map(),draftScores=new Map(),adaptiveScores=new Map(),supportCoreKey='';
 function refreshDraftCache(){const key=selectedTypes.join('|');if(draftCacheSize===cards.length&&draftCacheEnergy===key)return;
  draftCacheSize=cards.length;draftCacheEnergy=key;draftCards=cards.map(classic.cardById).filter(Boolean);draftPokemon=draftCards.filter(c=>c.kind==='pokemon');draftUseful=new Map();
  // Pure synergy scores depend on the Pokemon core, Energy and TM presence;
  // eligibility/role saturation still re-evaluate each physical draft.
  const nextKey=key+'|'+draftPokemon.map(c=>c.id).join(',')+'|'+Number(draftCards.some(c=>c.technicalMachine))+'|'+[...new Set(draftCards.filter(c=>c.kind==='energy'||c.kind==='trainer').map(c=>c.id))].sort().join(',');
  if(!adaptiveSupport||supportCoreKey!==nextKey){supportCoreKey=nextKey;draftContext=null;draftScores=new Map();adaptiveScores=new Map();}
 }
 const selectedPokemon=()=>{refreshDraftCache();return draftPokemon;};
 const supportContext=()=>{refreshDraftCache();return draftContext||(draftContext=synergy.context(draftCards,selectedTypes,theme));};
 const cachedTrainerScore=card=>{refreshDraftCache();if(!draftScores.has(card))draftScores.set(card,synergy.trainerScore(card,supportContext()));return draftScores.get(card);};
 function trainerIsUseful(card){refreshDraftCache();if(!draftUseful.has(card))draftUseful.set(card,computeTrainerUseful(card));return draftUseful.get(card);}
 function computeTrainerUseful(card){
   if(strictCopy){
     const mons=selectedPokemon();
     const direct=card.effect?.type==='stadiumAction'?card.effect.effect:card.effect;
     if(['searchChosen','benchFromDeck','heal'].includes(direct?.type)&&direct.filter&&(direct.filter.kind==='pokemon'||direct.type==='heal')&&!mons.some(p=>fx.matchesFilter(p,direct.filter)))return false;
     if(card.effect?.type==='sequence'&&card.effect.effects.some(e=>e.type==='chooseEvolutionFromDeck')&&!mons.some(p=>p.evolvesFrom&&mons.some(b=>classicEvolutionMatches(b.name,p.evolvesFrom))))return false;
     if(card.effect?.rule==='sm11TagSwitch'&&!mons.some(p=>p.tagTeam))return false;
     if(card.effect?.rule==='sv5HeavyBaton'&&!mons.some(p=>p.retreat===4))return false;
   }
   if(strictExhaustion&&synergy.metadata(card).exhaustionRoutes.some(r=>r.role==='resetHand'||theme==='mill'&&r.role==='recycleHand'))return false;
   // Stormfront's specialist search/transfer cards must have real targets.
   // A Premier Ball is dead without a LV.X and Conductive Quarry is dead
   // without Lightning or Metal in the actual selected Energy Zone.
   if(card?.id==='dp7-91'&&!cards.some(id=>classic.cardById(id)?.stage==='Level-Up'))return false;
   if(card?.id==='dp7-82'&&!selectedTypes.some(type=>type==='Lightning'||type==='Metal'))return false;
   // Platinum SP and LV.X support cannot be useful without actual physical
   // beneficiaries in this deck. Three SP are required to play Power Spray.
   const platinumMembers=()=>cards.map(id=>classic.cardById(id)).filter(p=>p?.kind==='pokemon');
   const platinumSP=()=>platinumMembers().filter(p=>p.isPokemonSP).length;
   if(['pl1-116','pl1-118'].includes(card?.id)&&platinumSP()<1)return false;
   if(card?.id==='pl1-117'&&platinumSP()<3)return false;
   if(card?.id==='pl1-107'&&!platinumMembers().some(p=>p.stage==='Level-Up'))return false;
   if(card?.id==='pl1-110'&&!platinumMembers().some(p=>['Stage 1','Stage 2','Level-Up'].includes(p.stage)))return false;
   // Rising Rivals SP-only cards are dead without an actual Pokémon SP in
   // the *constructed deck*, regardless of whether the owner owns SP cards.
   // Respect explicitly retained user card choices; these restrictions only
   // govern automatic additions to the deck.
   const manuallyKept=card?.id&&existing.includes(card.id);
   // Cross-era printed restrictions, evaluated against this particular deck.
   // Being battle-enabled does not mean the Trainer has a useful target.
   if(!manuallyKept){
     if(defenseAnchor&&synergy.metadata(card).defensiveRoutes.length&&!Number.isFinite(cachedTrainerScore(card)))return false;
     const pokemon=selectedPokemon();
     if(adaptiveSupport){
       // Holon Lass examines physical deck Energy, not the virtual Zone.
       if(card.name==='Holon Lass'&&cards.filter(id=>classic.cardById(id)?.kind==='energy').length<5)return false;
       if(card.name==='Evolution Incense'&&!pokemon.some(p=>['Stage 1','Stage 2','VMAX','VSTAR','BREAK'].includes(p.stage)))return false;
       if(card.name==='Level Ball'&&!pokemon.some(p=>Number(p.hp)<=90))return false;
       if(card.name==='Single Strike Style Mustard'&&!pokemon.some(p=>p.singleStrike))return false;
       if(card.name==='Rapid Strike Style Mustard'&&!pokemon.some(p=>p.rapidStrike))return false;
       if(card.name==='Feather Ball'&&!pokemon.some(p=>Number(p.retreat)===0))return false;
       if(card.name==='Holon Transceiver'&&!cards.some(id=>/^Holon /.test(classic.cardById(id)?.name||'')&&classic.cardById(id)?.trainerType==='Supporter'))return false;
       if(/ Memory$/.test(card.name)&&/Silvally-GX/i.test(card.text||'')&&!pokemon.some(p=>p.name==='Silvally-GX'))return false;
       if(card.name==='Suspicious Food Tin'&&!selectedTypes.includes('Psychic'))return false;
       if(card.name==='Swoop! Teleporter'&&!pokemon.some(p=>p.stage==='Basic'&&!p.pokemonEx&&!p.isEx&&!p.pokemonEX))return false;
       if(card.name==='Life Herb'&&!pokemon.some(p=>!p.pokemonEx&&!p.isEx&&!p.pokemonEX))return false;
       if(card.name==='Fog Crystal'&&!selectedTypes.includes('Psychic')&&!pokemon.some(p=>p.stage==='Basic'&&p.types?.includes('Psychic')))return false;
       if(card.name==='Colress Machine'&&(!pokemon.some(p=>p.teamPlasma)||!cards.some(id=>classic.cardById(id)?.name==='Plasma Energy')))return false;
       if(card.name==='Team Plasma Ball'&&!pokemon.some(p=>p.teamPlasma))return false;
       if(card.name==='Power Tablet'&&!pokemon.some(p=>p.fusionStrike))return false;
       if(card.name==='Electric Generator'&&!pokemon.some(p=>p.stage==='Basic'&&p.types?.includes('Lightning')))return false;
       // Primary-type weighting must never promote targetless specialised cards.
       if(card.name==='Electromagnetic Radar'&&!pokemon.some(p=>effectiveTypes(p).includes('Lightning')&&(p.pokemonGX||p.isPokemonGX||/-EX$|-GX$/.test(p.name||''))))return false;
       if(card.name==='Switch Raft'&&!pokemon.some(p=>effectiveTypes(p).includes('Water')))return false;
       if(card.name==='Aether Paradise Conservation Area'&&!pokemon.some(p=>p.stage==='Basic'&&effectiveTypes(p).some(t=>t==='Grass'||t==='Lightning')))return false;
       if(card.name==='Miracle Sphere γ'&&!pokemon.some(p=>['Stage 1','Stage 2'].includes(p.stage)&&effectiveTypes(p).some(t=>['Grass','Water','Lightning'].includes(t))))return false;

       if(card.name==='Dusk Stone'&&!pokemon.some(p=>/^(Mismagius|Honchkrow|Chandelure|Aegislash)(?:[- ]|$)/i.test(p.name)&&pokemon.some(b=>b.name===p.evolvesFrom)))return false;
       if(card.name==='Cherish Ball'&&!pokemon.some(p=>p.pokemonGX||p.isPokemonGX))return false;
       if(card.name==='Adventure Bag'&&cards.filter(id=>['Tool','Pokémon Tool'].includes(classic.cardById(id)?.trainerType)).length<2)return false;
       if(card.name==='Cross Switcher')return false; // requires a two-card package, not a filler singleton
       if(card.name==='The Masked Royal'&&!pokemon.some(p=>p.stage==='Stage 2'&&p.types?.some(t=>['Fire','Water','Grass'].includes(t))))return false;
       if(card.name==='Melony'&&!pokemon.some(p=>p.pokemonV||p.isPokemonV||/ V$/i.test(p.name)))return false;
     }
     if(card?.name==="Elesa's Sparkle"&&(!pokemon.some(p=>p.fusionStrike)||!cards.some(id=>id==='swsh8-244')))return false;
     if(card?.trainerType==='Tool'&&fx){
       const species=fx.spiritLinkSpecies(card);
       if(species&&(!pokemon.some(p=>fx.usefulToolRecipient(card,p))||!pokemon.some(p=>fx.spiritLinkEvolution(card,p))))return false;
       if(!species&&!pokemon.some(p=>fx.usefulToolRecipient(card,p)))return false;
     }
     // Banette's global Tool Concealment blanks every Pokémon Tool on both
     // boards while its Ability is live. Avoid spending the compact 30-card
     // support slots on inactive Tools when automatically building around it.
     // Existing user-selected Tools are retained, even if situational.
     if(card?.trainerType==='Tool'&&pokemon.some(p=>p.id==='xy6-31'))return false;
     if(card?.trainerType==='Tool'&&pokemon.some(p=>p.id==='xy8-94'))return false;
     // Vileplume's Irritating Pollen blocks Items for both players once live.
     // Keep a small setup allowance (and Rare Candy for its Stage 2 line),
     // but prioritise functional Supporters instead of dead Item filler.
     if(card?.trainerType==='Item'&&card?.name!=='Rare Candy'&&
        pokemon.some(p=>p.id==='xy7-3')&&
        cards.filter(id=>classic.cardById(id)?.trainerType==='Item').length>=2)return false;
     // Steam Siege: Special Charge recycles PHYSICAL Special Energy cards,
     // never the virtual Basic Energy Zone. Captivating Poké Puff is matchup
     // disruption, not a universal Trainer filler for unrelated archetypes.
     if(card?.id==='xy11-105'&&!cards.some(id=>classic.cardById(id)?.specialEnergy))return false;
     if(card?.id==='xy11-99')return false;
     // Greedy Dice cannot be deliberately played from hand; it only triggers
     // when the face-down Prize lottery reveals it. Never fill a generated
     // 30-card deck with it as a generic Item. Keep explicit user picks.
     if(card?.id==='xy11-102')return false;
     // Ninja Boy and Pokémon Ranger are matchup / tactical Supporters, not
     // four-copy draw engines. Cap their automatic packages across alt arts.
     if(['xy11-103','xy11-104','xy11-113'].includes(card?.id)&&
        cards.filter(id=>['Ninja Boy','Pokémon Ranger'].includes(classic.cardById(id)?.name)&&
          classic.cardById(id)?.name===card.name).length>=2)return false;
     // Fates Collide: only place named, conditional cards when the actual
     // selected deck supplies their recipient. Otherwise these became the
     // identical default 17-Trainer filler package for unrelated archetypes.
     if(card?.id==='xy10-108'&&!pokemon.some(p=>['xy10-54','xy10-54a','xyp-XY151'].includes(p.id)))return false;
     if(['xy10-99','xy10-100'].includes(card?.id)&&!selectedTypes.includes('Fairy'))return false;
     if(card?.id==='xy10-95'&&!pokemon.some(p=>['Stage 1','Stage 2'].includes(p.stage)&&
       pokemon.some(base=>classicCardName(base.name)===classicCardName(p.evolvesFrom||''))))return false;
     // Mega Catcher has no target in our own deck: it is matchup tech, not
     // generic filler. Preserve the owner's explicit choice if retained.
     if(card?.id==='xy10-104')return false;
     // An Excavation Kit without a real Fossil Item in the physical draw
     // deck cannot ever recover anything, regardless of the Pokemon line.
     if(card?.id==='xy10-101'&&!cards.some(id=>['xy10-96','xy10-102','xy10-106'].includes(id)))return false;
     // Primal Clash Spirit Links are only useful with their exact Mega or
     // Primal Evolution prints IN the finished 30-card deck. A matching
     // ordinary Basic EX is not enough; do not auto-add dead Tool cards.
     const xy5Links={'xy4-95':['xy4-35','xy4-121'],'xy4-100':['xy4-24','xy4-24a','xy4-120'],'xy5-123':['xy5-94','xy5-154'],
       'xy5-130':['xy5-106','xy5-156'],
       'xy5-131':['xy5-86','xy5-151','xy7-97'],
       'xy5-132':['xy5-55','xy5-149','xy7-96'],
       'xy6-83':['xy6-35','xy6-100'],
       'xy6-85':['xy6-59','xy6-102'],
       'xy6-87':['xy6-61','xy6-76','xy6-105','xy7-98'],
       'xy7-70':['xy7-28','xy7-88'],
       'xy7-80':['xy7-8','xy7-85'],
       'xy7-81':['xy7-43','xy7-92'],
       'xy8-139':['xy8-35','xy8-156'],
       'xy8-142':['xy8-22','xy8-154'],
       'xy8-144':['xy8-63','xy8-64','xy8-159','xy8-160'],
       'xy9-101':['xy9-27','xy9-115'],
       'xy9-111':['xy9-77','xy9-120'],
       'xy10-90':['xy10-26','xy10-118'],
       'xy10-91':['xy10-69','xy10-121'],
       'xy10-92':['xy10-85'],
       'xy11-101':['xy11-79','xy11-112'],
       'xy11-106':['xy11-68','xy11-109'],
       'xy12-73':['xy12-22','xy12-102'],
       'xy12-75':['xy12-13','xy12-101'],
       'xy12-81':['xy12-65','xy12-105'],
       'xy12-86':['xy12-27'],
       'xy12-89':['xy12-2','xy12-100']};
     if(xy5Links[card?.id]&&!fx?.spiritLinkSpecies(card)&&!pokemon.some(p=>xy5Links[card.id].includes(p.id)))return false;
     // Primal Clash's new Trainers must match the *constructed* 30-card
     // deck, not the full collection. Basic Energy in the automatic Zone is
     // not a printed hand card, so it cannot pay Scorched Earth's discard.
     // Archie/Maxie only work as the final hand card AND require a matching
     // real Pokémon in the discard. Do not auto-insert them as generic
     // Supporter filler into an unrelated 30-card deck. Manual picks remain.
     if(['xy5-124','xy5-157','xy5-133','xy5-158'].includes(card?.id)){
       const targetType=['xy5-124','xy5-157'].includes(card.id)?'Water':'Fighting';
       if(pokemon.filter(p=>(p.types||[]).includes(targetType)).length<3)return false;
       if(!cards.some(id=>{
         const c=classic.cardById(id),name=c?.name||'';
         return /^(Battle Compressor|Ultra Ball|Professor Sycamore|Professor Juniper|Computer Search|Acro Bike)$/.test(name)||
           (c?.deckMeta?.roles||[]).includes('discard');
       }))return false;
     }
     // Wally may accelerate an evolution even on turn one, but only a
     // constructed 30-card deck with a real parent/evolution pair can use it.
     // Do not auto-add either artwork as unthemed Supporter filler.
     if(['xy6-94','xy6-107'].includes(card?.id)&&!pokemon.some(evo=>
       evo.stage!=='Basic'&&pokemon.some(base=>
         classicCardName(base.name)===classicCardName(evo.evolvesFrom||'')&&base.id!==evo.id)))return false;
     // Teammates is a conditional comeback Supporter; avoid crowding the
     // scarce Trainer slots with copies in ultra-short Pokémon builds.
     if(['xy5-141','xy5-160'].includes(card?.id)&&pokemon.length<7)return false;
     if(card?.id==='xy5-137'&&!pokemon.some(p=>(p.types||[]).some(t=>t==='Water'||t==='Lightning')))return false;
     if(['xy5-138','xy10-110'].includes(card?.id)&&!cards.some(id=>{const c=classic.cardById(id);return c?.basicEnergy&&['Fire','Fighting'].includes(c.energyType||c.subtype);} ))return false;
     if(card?.id==='xy5-139'&&!pokemon.some(p=>p.stage!=='Basic'&&pokemon.some(b=>
       classicCardName(b.name)===classicCardName(p.evolvesFrom||'')&&b.id!==p.id)))return false;
     if(card?.id==='xy5-140'&&pokemon.some(p=>p.stage==='Basic'&&(p.abilities||[]).length))return false;
     // Ancient Origins Stadiums and Ability lock need a coherent deck plan.
     if(card?.id==='xy7-74'&&!pokemon.some(p=>(p.types||[]).includes('Grass')&&p.stage!=='Basic'&&
       pokemon.some(b=>(b.types||[]).includes('Grass')&&classicCardName(b.name)===classicCardName(p.evolvesFrom||''))))return false;
     if(card?.id==='xy7-73'&&pokemon.some(p=>p.megaEvolution))return false;
     if(['xy7-75','xy7-75a'].includes(card?.id)&&pokemon.filter(p=>(p.abilities||[]).length).length>3)return false;
     // Ancient Origins recycle Items need cards that genuinely enter the
     // matching discard zone. Avoid stuffing an unrelated compact deck with
     // Eco Arm or Energy Recycler as generic filler.
     if(card?.id==='xy7-71'&&cards.filter(id=>classic.cardById(id)?.trainerType==='Tool').length<2)return false;
     if(card?.id==='xy7-72'&&!pokemon.some(p=>(p.attacks||[]).some(a=>/discard.*energy|discard all.*energy/i.test(a.text||''))))return false;
     if(card?.id==='xy5-136'&&!pokemon.some(p=>pokemon.filter(other=>classicCardName(other.name)===classicCardName(p.name)).length>1))return false;

     // Evolution accelerators without Stage 2 targets are dead cards.
     if(card?.name==='Rare Candy'&&!pokemon.some(p=>p.stage==='Stage 2'))return false;
     if(card?.name==="Brock's Protection"&&!pokemon.some(p=>p.name.startsWith("Brock's ")))return false;
     // Across the Gym sets, Trainer names vary but their printed text is
     // decisive: an Item for Giovanni's/Koga's Pokémon is not generic filler.
     const gymOwners=['Brock','Misty','Erika','Lt. Surge','Koga','Sabrina','Blaine','Giovanni'];
     const targetText=String(card?.text||card?.printedRules||'');
     const owner=gymOwners.find(name=>new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+"(?:['’]s)?\\s+Pok[eé]mon",'i').test(targetText));
     if(owner&&!pokemon.some(p=>p.name.startsWith(owner+"'s ")))return false;
     if(/^Mystery Plate [αβγδ]/.test(card?.name||'')&&cards.some(id=>/^Mystery Plate [αβγδ]/.test(classic.cardById(id)?.name||'')))return false;
     if(card?.name==='Apricorn Maker'&&!cards.some(id=>{
       const target=classic.cardById(id);return target?.kind==='trainer'&&/Ball/i.test(target.name||'')&&target.id!==card.id;
     }))return false;
     if(card?.name==='Heavy Ball'&&!pokemon.some(p=>Number(p.retreatCost??p.retreat??0)>=3))return false;
     // Frozen City damages both players, so a normal non-Plasma core hurts
     // itself. Only select it as a meaningful Team Plasma stadium.
     if(card?.name==='Frozen City'&&(!pokemon.some(p=>p.teamPlasma)||pokemon.some(p=>!p.teamPlasma)))return false;
     // VS Seeker can only recover a physical Supporter; don't select it
     // into a build with no Supporter cards whatsoever.
     if(card?.name==='VS Seeker'&&!cards.some(id=>classic.cardById(id)?.trainerType==='Supporter'))return false;
     // Roaring Skies Mega Turbo is dead without a Mega Evolution in this
     // *actual* deck, not merely in the owner's collection. Do not use the
     // Trainer as generic filler in all-Basic or non-Mega decks.
     if(card?.id==='xy6-86'&&!pokemon.some(p=>p.megaEvolution))return false;
     // Healing Scarf checks physical hand-Energy cards, not Energy Zone
     // attachments. A deck with no Special Energy has no routine trigger.
     if(card?.id==='xy6-84'&&!cards.some(id=>classic.cardById(id)?.specialEnergy))return false;
     // Wide Lens only changes damage to the opponent's Bench. Without an
     // actual printed Bench-damaging attack in this 30-card deck it cannot
     // contribute; don't auto-fill otherwise unrelated decks with the Tool.
     if(card?.id==='xy6-95'&&!pokemon.some(p=>(p.attacks||[]).some(a=>
       /(?:opponent['’]s|the opponent['’]s)\s+(?:Benched|Bench)|(?:opponent['’]s|the opponent['’]s)\s+Pok[eé]mon/i.test(String(a.text||''))&&
       /(?:damage to|does \d+ damage|damage on|damage among)/i.test(String(a.text||''))&&
       /(?:Benched|Bench)/i.test(String(a.text||'')))))return false;
     // Sky Field is not a generic filler Stadium: it earns its slot when the
     // deck can exploit more than three Bench spaces with Emerald Break.
     if(card?.id==='xy6-89'&&(!pokemon.some(p=>['xy6-76','xy6-105'].includes(p.id))||
       pokemon.filter(p=>p.stage==='Basic').length<5))return false;
   }
   // Supreme Victors Stadiums must strengthen the actual deck. Battle Tower
   // heals Pokémon only when they Level-Up; without a friendly LV.X it risks
   // healing only the opponent. Champion's Room helps Pokémon SP only.
   if(!manuallyKept&&card?.id==='pl3-134'&&!platinumMembers().some(p=>p.stage==='Level-Up'))return false;
   if(!manuallyKept&&card?.id==='pl3-135'&&!platinumMembers().some(p=>p.isPokemonSP))return false;
   if(!manuallyKept&&['pl2-90','pl2-91','pl2-95','pl2-96'].includes(card?.id)&&platinumSP()<1)return false;
   // Flint's Willpower attaches a physical basic Energy card from the hand.
   // A hybrid Zone-only Energy plan cannot fulfill that requirement, even
   // when a Pokémon SP is present.
   if(!manuallyKept&&card?.id==='pl2-91'&&!cards.some(id=>classic.cardById(id)?.basicEnergy))return false;
   // Never draw Fossils from the general Trainer pool without a matching
   // evolution already in the actual 30-card deck (not merely owned).
   if(isEvolutionFossil(card)&&!fossilEvolutionInDeck(card,cards))return false;
   if(isFossilSupport(card)&&!anyFossilEvolutionInDeck(cards))return false;
   // Legends Awakened: TS-1 Evoluter must have a real Stage 1/2 evolution
   // in the current deck. LV.X is not an Evolution card and is never a
   // valid Evoluter search result. Do not give an all-Basic deck four dead TMs.
   if(card?.id==='dp6-136'){
     const species=new Set(cards.map(id=>classic.cardById(id)?.name));
     if(!cards.some(id=>{const p=classic.cardById(id);return p?.kind==='pokemon'&&
       ['Stage 1','Stage 2'].includes(p.stage)&&species.has(p.evolvesFrom);}))return false;
   }
   // Compact 30-card decks should keep spare slots for draw, search and
   // counterplay, not fill eight of them with duplicate single-slot Tools.
   if(['dp6-129','dp6-136','dp6-137'].includes(card?.id)&&
      cards.filter(id=>id===card.id).length>=Math.max(2,existing.filter(id=>id===card.id).length))return false;
   if(card?.technicalMachine&&cards.some(id=>id==='ex11-25')){
     const supported=['ecard1-144','ex5-84','ex5-85','ex5-86'];
     if(!supported.includes(card.id))return false;
     if(cards.filter(id=>classic.cardById(id)?.technicalMachine).length>=2)return false;
   }
   // EX Deoxys Lady Outing searches fresh Basic Energy via the Zone in the
   // approved hybrid format; it must no longer be excluded as a dead card.
   if(['ex8-93','ex8-95','pop4-10','pop5-4','pop5-8'].includes(card?.id)&&!cards.some(id=>{const p=classic.cardById(id);return p?.kind==='pokemon'&&['Stage 1','Stage 2'].includes(p.stage)&&!p.pokemonEx;}))return false;
   if(card?.id==='ex7-95'&&!cards.some(id=>/^(Dark |Rocket's )/.test(classic.cardById(id)?.name||'')))return false;
   if(card?.id==='ex7-94'&&!selectedTypes.some(type=>['Darkness','Metal'].includes(type)))return false;
   // Holon Fossil only searches playable Fossil evolutions; it is dead filler
   // without Omanyte/Kabuto/Aerodactyl/Lileep/Anorith in this very deck.
   if(card?.id==='ex13-86'&&(cards.filter(id=>id==='ex13-86').length>=2||!cards.some(id=>['Omanyte','Kabuto','Aerodactyl','Aerodactyl ex','Lileep','Anorith'].includes(classicCardName(classic.cardById(id)?.name)))))return false;
   // Energy Root suppresses the wearer's Power/Body. It is legal on such
   // Pokemon, but an all-abilities deck must not automatically choose it.
   // Only non-ex, non-Dark, non-owner-named Pokemon are legal wearers.
   if(card?.id==='ex10-83'){
     const eligible=cards.map(classic.cardById).filter(p=>p?.kind==='pokemon'&&!p.pokemonEx&&
       !/^(?:Dark |Rocket's |Team Aqua's |Team Magma's |Brock's |Misty's |Lt\. Surge's |Erika's |Koga's |Blaine's |Sabrina's |Giovanni's )/.test(p.name||''));
     if(!eligible.length||eligible.every(p=>(p.abilities||[]).length>0))return false;
   }

   if(card?.kind==='trainer'&&!manuallyKept){if(cachedTrainerScore(card)===-Infinity)return false;}
   if(card.name==="Brock's Training Method")return cards.some(id=>{const pokemon=classic.cardById(id);return pokemon?.kind==='pokemon'&&pokemon.name.startsWith("Brock's ");});
   return true;
 }
 // In compact 30-card Stormfront decks, bulk-search Trainers should not
 // consume four slots merely because the owner has four copies. Saved manual
 // choices can be preserved up to the global four-copy limit.
 const stormfrontAutoCaps={'dp7-91':2,'dp7-86':1,'dp7-85':3,'dp7-83':2,'pl2-96':2,'pl2-95':2};
 // These XY10 cards answer narrow situations; a single copy leaves more room
 // for real draw/search and Pokémon lines. Explicit player copies still win.
 const xy10SituationalCaps={'xy10-94':1,'xy10-95':1,'xy10-97':1,'xy10-98':1,'xy10-101':2};
 function room(card){
   let compositionCap=30;
   if(composition){
     // Return the real remaining copy allowance, not merely whether one
     // copy fits: atomic two-copy reservations rely on room(card)>=2.
     compositionCap=0;
     for(let n=1;n<=Math.min(4,30-cards.length);n++){
       if(!fitsComposition(Array(n).fill(card)))break;
       compositionCap=n;
     }
     if(!compositionCap)return 0;
   }
   if(card?.id==='SNAP99-discovery'&&distinctSigns()<2&& (counts.get(card.id)||0)>=existing.filter(id=>id===card.id).length)return 0;
   if(card?.specialEnergy&&!existing.includes(card.id)&&supportContext().selectedTrainers.some(t=>synergy.boardRequirement(t)?.blocks==='specialEnergy'))return 0;
   if(strictCopy&&copyDonorIds.has(card?.id)&&synergy.copyRoutes(copyAnchor).some(r=>r.source==='discard')&&(counts.get(card.id)||0)>=1)return 0;
   const arceusUnlimited=card.setId==='pl4'&&(/^AR[1-9]$/.test(String(card.number))||['94','95','96'].includes(String(card.number)));
   const name=classicCardName(card.name);
   const copiesOfName=nameCounts.get(name)||0;
   const starSlots=card.pokemonStar?Math.max(0,1-cards.filter(id=>classic.cardById(id)?.pokemonStar).length):arceusUnlimited?30:4;
   const radiantSlots=card.radiant?Math.max(0,1-cards.filter(id=>classic.cardById(id)?.radiant).length):4;
   const aceSlots=card.aceSpec?Math.max(0,1-cards.filter(id=>classic.cardById(id)?.aceSpec).length):4;
   const miracleSlots=(name==='Miracle Energy'||card.prismStar||card.setId==='SNAP99'&&card.maxDeckCopies===1)?Math.max(0,1-copiesOfName):4;
   const rawCap=stormfrontAutoCaps[card.id]??xy10SituationalCaps[card.id];
   let allowedCopies=arceusUnlimited?30:rawCap===undefined?4:Math.min(4,Math.max(rawCap,existing.filter(id=>id===card.id).length));
   if(energyFillerPhase&&card.specialEnergy){
     // Never turn the final third of a Zone-based deck into four copies of
     // unrelated physical Energy. Keep copies intentionally reserved earlier.
     allowedCopies=Math.min(allowedCopies,Math.max(copiesOfName,retainedNameCopies.get(name)||0,1));
   }
   if(card.kind==='trainer'&&!isEvolutionFossil(card)){
     const saved=retainedNameCopies.get(name)||0;
     // Evolution searching and rare synergy combos can reach three copies;
     // the generic filler phase starts at two before considering a third.
     const namedDependency=cards.some(id=>{
       const c=classic.cardById(id);return c?.kind==='pokemon'&&
         (c.deckMeta?.preferredTrainerNames||[]).includes(card.name);
     });
     const strategicCap=namedDependency?Math.min(4,autoTrainerCap+1):autoTrainerCap;
     allowedCopies=Math.min(allowedCopies,Math.max(saved,strategicCap));
   }
   return Math.max(0,Math.min(compositionCap,starSlots,aceSlots,miracleSlots,radiantSlots,(card.name.startsWith('Shining ')?1:allowedCopies)-copiesOfName,Number(owned.get(card.id)||0)-(counts.get(card.id)||0)));
 }
 function hasBabyPartner(card){
   const names=babyEvolutionTargets(card);
   return !names.length||cards.some(id=>names.includes(classicCardName(classic.cardById(id)?.name)));
 }
 // Automatically selected support must have its audited named requirements
 // satisfied. Core reservation retains its explicit failure messages; saved
 // drafts keep their existing manual semantics. Complete support lines may
 // reserve missing partners atomically rather than leave orphan stages.
 let dependencyTransaction=false;
 const hasNamed=name=>cards.some(id=>classic.cardById(id)?.name===name);
 const missingNamed=c=>{const m=synergy.metadata(c);return [...m.requiredPartnerNames,...m.requiredTrainerNames].filter(n=>!hasNamed(n));};
 const specialRequired=c=>synergy.metadata(c).specialEnergyPayoffs.includes('any-special-energy');
 const hasSpecialFor=c=>cards.some(id=>Number.isFinite(synergy.generalSpecialEnergyScore(classic.cardById(id),c)));
 const supportSpecialAvailable=c=>!specialRequired(c)||pool.some(e=>Number.isFinite(synergy.generalSpecialEnergyScore(e,c))&&(cards.includes(e.id)||room(e)>0));
 function reserveSpecial(line){
   for(const c of line.filter(p=>p.kind==='pokemon'&&specialRequired(p)&&!mainLine.some(m=>m.id===p.id)&&!existing.includes(p.id))){
     if(hasSpecialFor(c))continue;
     const ranked=pool.filter(e=>room(e)>0&&Number.isFinite(synergy.generalSpecialEnergyScore(e,c))).sort((a,b)=>synergy.generalSpecialEnergyScore(b,c)-synergy.generalSpecialEnergyScore(a,c)||a.id.localeCompare(b.id));
     let need=2;for(const e of ranked){if(!need)break;need-=add(e,Math.min(need,room(e)));}
     if(!hasSpecialFor(c))return false;
   }
   return true;
 }
 function reserveNamed(line){
   for(const c of line.filter(p=>p.kind==='pokemon')){
     const m=synergy.metadata(c);
     for(const name of m.requiredPartnerNames){
       if(hasNamed(name))continue;
       const candidates=namedPartnerPool(name).filter(p=>(!strictStatus||directTheme(p))&&attackTypes(p).every(t=>selectedTypes.includes(t))&&room(p)>0&&missingNamed(p).length===0).sort((a,b)=>Number(b.id==='SNAP99-144'&&c.id==='SNAP99-delta-6')-Number(a.id==='SNAP99-144'&&c.id==='SNAP99-delta-6')||standaloneScore(b)-standaloneScore(a));
       if(!candidates.length||!add(candidates[0],Math.min(2,room(candidates[0])),true))return false;
     }
     for(const name of m.requiredTrainerNames){
       if(hasNamed(name))continue;
       const trainer=pool.find(t=>t.kind==='trainer'&&t.name===name&&room(t)>0);
       if(!trainer||!add(trainer,Math.min(2,room(trainer))))return false;
     }
   }
   return true;
 }
 function add(card,n=1,fromEvolutionLine=false){
   if(card?.id!==DEEP_SLEEP_SNORLAX||hasSleepRecovery(cards))return addRaw(card,n,fromEvolutionLine);
   if(cards.length>28||!sleepRecoveryPool.length)return 0;
   const before=cards.length;
   const undo=()=>{while(cards.length>before){const id=cards.pop(),c=classic.cardById(id),name=classicCardName(c.name);counts.set(id,counts.get(id)-1);nameCounts.set(name,nameCounts.get(name)-1);}draftCacheSize=-1;supportCoreKey='';};
   // Leave space for the cure and respect joint ruleset composition. Never
   // retain a dead Snorlax or a stranded recovery card after a failed add.
   for(const cure of sleepRecoveryPool){
     if(!room(cure)||!fitsComposition([card,cure]))continue;
     const added=addRaw(card,Math.min(n,29-cards.length),fromEvolutionLine);
     if(!added){undo();return 0;}
     if(addRaw(cure,1,true)){
       // Prefer a second copy for repeated turns if legal and space permits;
       // retained drafts keep their requested slots rather than being padded.
       if(!existing.length&&cards.length<29)addRaw(cure,1,true);
       return added;
     }
     undo();
   }
   return 0;
 }
 function addRaw(card,n=1,fromEvolutionLine=false){
   if(card?.specialEnergy&&!existing.includes(card.id)&&!synergy.specialEnergyRecipientMet(card,selectedPokemon()))return 0;
   if(strictCopy&&copyDonorIds.has(card?.id)&&synergy.copyRoutes(copyAnchor).some(r=>r.source==='discard')&&(counts.get(card.id)||0)>=1)return 0;
   if(card?.kind==='pokemon'&&!dependencyTransaction&&!mainLine.some(p=>p.id===card.id)&&!existing.includes(card.id)&& (missingNamed(card).length||(specialRequired(card)&&!hasSpecialFor(card))))return 0;

   if(defenseAnchor&&card?.kind==='pokemon'&&!fromEvolutionLine&&!defensiveTheme(card)&&!cards.some(id=>defensiveTheme(classic.cardById(id))&&familyLine(classic.cardById(id),evolutionPool).some(p=>p.id===card.id)))return 0;
   if((strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)&&card?.kind==='pokemon'&&!fromEvolutionLine&&!existing.includes(card.id)&&!directTheme(card)&&!cards.some(id=>directTheme(classic.cardById(id))&&familyLine(classic.cardById(id),evolutionPool).some(p=>p.id===card.id)))return 0;

   if(card?.id==='bw3-15'&&!hasFiveBenchRoute)return 0;
   // Don't solve a weak Trainer plan by padding twenty-five irrelevant Basics.
   // Keep manual drafts and whole evolution packages intact.
   if(!fromEvolutionLine&&card?.kind==='pokemon'&&!existing.includes(card.id)&&
      cards.filter(id=>classic.cardById(id)?.kind==='pokemon').length>=autoPokemonCap)return 0;
   // Energy Link is useful as a coherent two-copy package, never a lone
   // tool that wastes the final slot. Reserve the pair atomically.
   if(card?.id==='dp7-83'&&!fromEvolutionLine&&(counts.get(card.id)||0)===0){
     if(Number(owned.get(card.id)||0)<2||cards.length>28||room(card)<2)return 0;
     n=Math.max(n,2);
   }
   if(!fromEvolutionLine&&isEvolutionFossil(card)&&!fossilEvolutionInDeck(card,cards))return 0;if(!fromEvolutionLine&&!hasBabyPartner(card))return 0;if(card?.kind==='trainer'&&!fromEvolutionLine&&!trainerIsUseful(card))return 0;if(!stadiumFits(card))return 0;let added=0;while(added<n&&cards.length<30&&room(card)>0&&(!['dp6-129','dp6-136','dp6-137'].includes(card?.id)||fromEvolutionLine||cards.filter(id=>id===card.id).length<Math.max(2,existing.filter(id=>id===card.id).length))&&!(card?.trainerType==='Stadium'&&cards.filter(id=>classic.cardById(id)?.trainerType==='Stadium').length>=2)){cards.push(card.id);counts.set(card.id,(counts.get(card.id)||0)+1);const name=classicCardName(card.name);nameCounts.set(name,(nameCounts.get(name)||0)+1);added++;}return added;}
 function addLine(line,copies){
   if(!themeLineAllowed(line)||!line.length||line.some(c=>Number(owned.get(c.id)||0)<1))return false;
   const support=line.some(c=>!mainLine.some(p=>p.id===c.id)&&!existing.includes(c.id)&&c.kind==='pokemon'&&(missingNamed(c).length||(specialRequired(c)&&!hasSpecialFor(c))));
   if(support&&line.some(c=>c.kind==='pokemon'&&!supportSpecialAvailable(c)))return false;
   const before=cards.length,prior=dependencyTransaction;
   if(support)dependencyTransaction=true;
   let success=false;
   try{
     for(let copy=0;copy<copies;copy++){if(line.some(c=>room(c)<1)||cards.length+line.length>30||!fitsComposition(line))break;for(const c of line)add(c,1,true);}
     success=line.every(c=>(counts.get(c.id)||0)>0)&&(!support||(reserveNamed(line)&&reserveSpecial(line)));
     return success;
   }finally{
     dependencyTransaction=prior;
     if(support&&!success){while(cards.length>before){const id=cards.pop(),c=classic.cardById(id),name=classicCardName(c.name);counts.set(id,counts.get(id)-1);nameCounts.set(name,nameCounts.get(name)-1);}draftCacheSize=-1;supportCoreKey='';}
   }
 }
 // Preserve legal existing cards first for Fill / repair, but never exceed ownership/copy limits.
 const retainedOrder=existing.includes(DEEP_SLEEP_SNORLAX)?[...existing.filter(id=>sleepRecoveryRank(classic.cardById(id))),...existing.filter(id=>!sleepRecoveryRank(classic.cardById(id)))]:existing;
 for(const id of retainedOrder){const c=classic.cardById(id);if(c&&allowedInSetPool(c,scope)&&c.battleEnabled&&c.deckEligible!==false&&!babyEvolutionTargets(c).length&&!isEvolutionFossil(c)&&!isFossilSupport(c))add(c,1);}
 if(existing.includes(DEEP_SLEEP_SNORLAX)&&cards.filter(id=>id===DEEP_SLEEP_SNORLAX).length<existing.filter(id=>id===DEEP_SLEEP_SNORLAX).length)return sleepFailure();
 // Existing draft cards are preserved where coherent. For a manually
 // saved Baby-first list, insert the playable partner before the Baby; never
 // silently preserve an orphaned Baby in a generated/fill result.
 for(const id of existing){const c=classic.cardById(id);if(!c||!allowedInSetPool(c,scope)||!c.battleEnabled||c.deckEligible===false||!babyEvolutionTargets(c).length)continue;
   if(!hasBabyPartner(c)){
     const partner=playableBabyTargets(c,selectedTypes)[0];
     if(partner&&!cards.includes(partner.id)&&cards.length<29)add(partner,1,true);
   }
   add(c,1);
 }
 // Ensure any preserved evolutions gain their missing prerequisites.
 for(const id of [...cards]){const c=classic.cardById(id);if(c?.kind==='pokemon'&&c.stage!=='Basic'){const line=familyLine(c,evolutionPool);if(line.length)for(const member of line.slice(0,-1))if(!(counts.get(member.id)||0))add(member,1,member?.effect?.type==='playFossil');}}
 // Fill/repair may retain an owned Fossil only after its direct evolution
 // survived the initial filter. It must never keep an orphan saved Item.
 for(const id of existing){const c=classic.cardById(id);if(!c||!allowedInSetPool(c,scope)||!c.battleEnabled||c.deckEligible===false)continue;
   if(isEvolutionFossil(c)&&fossilEvolutionInDeck(c,cards))add(c,1);
   if(isFossilSupport(c)&&anyFossilEvolutionInDeck(cards))add(c,1);
 }
 const mainCopies=(explicit.length>=4?2:mainLine.length>=2?3:4)-(compactTrainerCore?1:0);if(!addLine(mainLine,mainCopies)&&(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy))return fail(`Cannot assemble the full ${main.name} core under the selected constraints.`);
 if(mainLine.some(c=>c.id===DEEP_SLEEP_SNORLAX)&&!cards.includes(DEEP_SLEEP_SNORLAX))return sleepFailure();
 // Explicit editor selections are required coverage, not an OR filter.
 // Reserve a complete playable line for each missing printed type before filler.
 if(explicit.length>1){
   const represented=t=>cards.some(id=>{const c=classic.cardById(id);return c?.kind==='pokemon'&&(c.types||[]).includes(t);});
   for(const wanted of explicit){
     if(represented(wanted))continue;
     const candidates=pokemonPool.filter(c=>(c.types||[]).includes(wanted)&&(!basicOnly||c.stage==='Basic')&&isEligible(c)&&matchesRarity(c,rarityFocus))
       .map(c=>({c,line:familyLine(c,evolutionPool)})).filter(h=>h.line.length&&h.line.every(c=>room(c)>0||cards.includes(c.id))&&new Set([...selectedTypes,...familyEssentialTypes(h.line)]).size<=maxEnergyTypes)
       .sort((a,b)=>(explicit.length>=4?20*(a.line.length-b.line.length):0)+standaloneScore(b.c)-standaloneScore(a.c)||a.c.id.localeCompare(b.c.id));
     for(const {line} of candidates){const before=selectedTypes.slice();for(const t of familyEssentialTypes(line))if(!selectedTypes.includes(t))selectedTypes.push(t);if(addLine(line,1)&&represented(wanted))break;selectedTypes.splice(0,selectedTypes.length,...before);}
     if(!represented(wanted))return fail(`Cannot include a playable ${wanted} Pokémon family with the selected filters.`);
   }
 }
 // Reserve the donor cards and a reachable discard outlet before filler.
 // The off-colour Basic donor is deliberately not an independent attacker.
 if(strictCopy){
   const routes=synergy.copyRoutes(main);
   if(routes.some(r=>r.source==='discard')){
     const outlets=pool.filter(c=>synergy.copyDiscardOutlet(c)&&trainerIsUseful(c)&&room(c)>0).sort((a,b)=>synergy.copyDiscardPriority(b)-synergy.copyDiscardPriority(a)||Number(b.trainerType==='Item')-Number(a.trainerType==='Item')||cachedTrainerScore(b)-cachedTrainerScore(a)||a.id.localeCompare(b.id));
     if(!outlets.length||!add(outlets[0],Math.min(2,room(outlets[0]))))return fail('Attack copying requires a compatible hand-to-discard outlet.');
   }
   const candidates=pokemonPool.map(c=>({c,routes:synergy.copyDonorAttacks(main,c,selectedTypes)})).filter(h=>h.routes.length&&room(h.c)>0&&!babyEvolutionTargets(h.c).length&&!mainLine.some(p=>p.name===h.c.name)&&(!basicOnly||h.c.stage==='Basic'))
     .map(h=>({...h,score:Math.max(...h.routes.map(synergy.copyDonorScore))})).sort((a,b)=>b.score-a.score||a.c.id.localeCompare(b.c.id));
   const distinct=candidates.filter((h,i)=>candidates.findIndex(x=>x.c.name===h.c.name)===i);
   if(style==='random'&&distinct.length){const i=Math.floor(random()*Math.min(6,distinct.length));distinct.unshift(...distinct.splice(i,1));}
   for(const h of distinct){if(copyDonorIds.size>=2)break;if(add(h.c,1,true))copyDonorIds.add(h.c.id);}
   if(!copyDonorIds.size)return fail(`No compatible owned attack donor for ${main.name}.`);
 }
 // Exact rule-derived named dependencies are reserved before generic support.
 for(const name of new Set(mainLine.flatMap(c=>synergy.metadata(c).requiredPartnerNames||[]))){
   const candidates=namedPartnerPool(name).filter(c=>attackTypes(c).every(t=>selectedTypes.includes(t))&&room(c)>0).sort((a,b)=>Number(b.id==='SNAP99-144'&&mainLine.some(p=>p.id==='SNAP99-delta-6'))-Number(a.id==='SNAP99-144'&&mainLine.some(p=>p.id==='SNAP99-delta-6'))||standaloneScore(b)-standaloneScore(a));
   if(!cards.some(id=>classic.cardById(id)?.name===name)&&(!candidates.length||!add(candidates[0],Math.min(2,room(candidates[0])),true)))return fail(`Cannot build around ${main.name}: missing compatible ${name}.`);
 }
 for(const name of new Set(mainLine.flatMap(c=>synergy.metadata(c).requiredTrainerNames||[]))){
   const trainer=pool.find(c=>c.kind==='trainer'&&c.name===name&&room(c)>0);
   if(!cards.some(id=>classic.cardById(id)?.name===name)&&(!trainer||!add(trainer,Math.min(2,room(trainer)))))return fail(`Cannot build around ${main.name}: missing ${name}.`);
 }

 // Reserve a compatible physical payoff before generic support takes slots.
 // Prefer a double-unit card for a two-Colorless attack, when owned and legal.
 for(const mon of mainLine.filter(specialRequired)){
   if(hasSpecialFor(mon))continue;
   const rank=e=>{const score=synergy.generalSpecialEnergyScore(e,mon);return Number.isFinite(score)?score+(synergy.doubleColorlessRoutes(e,mon,selectedTypes).length?100:0):score;};
   const ranked=pool.filter(e=>room(e)>0&&Number.isFinite(rank(e))).sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id));
   let need=2;
   for(const e of ranked){if(!need)break;need-=add(e,Math.min(need,room(e)));}
 }
 // Keep at least one real early attacker, preferably two copies, alongside
 // Ultra Burst. A narrow owned/type/theme pool may legitimately be impossible.
 if(mainLine.some(latePrizeGate)){
   const countBackups=()=>cards.map(classic.cardById).filter(c=>earlyBackupAttack(c,selectedTypes)).length;
   if(countBackups()<2){
     const candidates=pokemonPool.filter(c=>earlyBackupAttack(c,selectedTypes)&&themeLineAllowed([c])&&room(c)>0&&missingNamed(c).length===0&&(!specialRequired(c)||hasSpecialFor(c)))
       .sort((a,b)=>standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
     for(const c of candidates){const need=2-countBackups();if(need<=0)break;add(c,Math.min(need,room(c)),true);}
   }
   if(!countBackups())return fail(`Cannot build around ${main.name}: Ultra Burst requires a compatible early attacker before the opponent has two Prizes left. Change the selected types, sets or available cards.`);
 }

 // The compact Expert retry reserves real draw/Basic-search access before
 // optional support families consume the freed slots. Rank with the existing
 // legal Trainer utility and printed effect routes; no hard-coded cards.
 // Broad player-focused Stage 2 builds also need a real opening package;
 // do not reserve this space in narrow collections or explicit theme builds.
 const focusedSetupPlan=adaptiveSupport&&style==='competitive'&&!options.opponentDeckDifficulty&&!!focus&&!existing.length&&scope.length>=20&&theme==='any'&&mainLine.length===3;
 if(expertSetupRetry||focusedSetupPlan){
   for(let i=0;i<2;i++){
     const mons=selectedPokemon();
     const setup=deckSetupProfile(cards.map(classic.cardById));
     if(setup.reliableEarlySlots>=2)break;
     const candidates=ownedTrainerPool.filter(c=>room(c)>0&&trainerIsUseful(c)&&['Item','Supporter','Trainer'].includes(c.trainerType)&&!isEvolutionFossil(c)).map(c=>({c,p:trainerSetupProfile(c,mons),score:cachedTrainerScore(c)})).filter(x=>Number.isFinite(x.score)&&Math.max(x.p.draw,x.p.basic)>=.65);
     const rank=x=>Math.max(x.p.draw,x.p.basic)*70+(setup.basic<1?x.p.basic*30:0)+(setup.draw<1?x.p.draw*25:0)+(x.c.trainerType==='Item'?15:0)+x.score-35*(nameCounts.get(classicCardName(x.c.name))||0);
     candidates.sort((a,b)=>rank(b)-rank(a)||a.c.id.localeCompare(b.c.id));
     if(!candidates.some(x=>add(x.c,1)))break;
   }
 }
 if(strictStatus){
   const stadium=pool.filter(c=>c.kind==='trainer'&&c.trainerType==='Stadium'&&synergy.metadata(c).inflicts.includes(theme)&&trainerIsUseful(c)).sort((a,b)=>cachedTrainerScore(b)-cachedTrainerScore(a))[0];
   if(stadium&&!cards.some(id=>classic.cardById(id)?.trainerType==='Stadium'))add(stadium,1);
 }
 // High-demand anchor package: choose a real extra-attachment Ability
 // with a reachable hand supply, before generic partner/Trainer selection.
 // No era preference. Only verified hand routes, not attack-time attachments
 // or discard recovery masquerading as acceleration. Explicit status builds
 // retain their strict Pokemon constraints; broader engine expansion follows.
 const anchorDemand=synergy.energyDemand(main);
 const rankedAttack=attempt.competitiveCore?.cardId===main.id?main.attacks?.find(a=>a.name===attempt.competitiveCore.attack):null;
 const rampDemand=rankedAttack?String(rankedAttack.cost||'').length:anchorDemand.peak;
 // A full multi-card engine is expensive: avoid spending those slots just
 // to shorten a three-Energy attack. Compact Trainer/Special Energy routes
 // are evaluated independently in the finished deck.
 const wantsRamp=rankedAttack?rampDemand>=4&&rampDemand>mainLine.length:rampDemand>=4;
 const rampFits=(route,line)=>!rankedAttack||energyRouteFitsAttack(route,rankedAttack)&&line.length<rampDemand;
 function discardCandidates(){
   const trainers=pool.filter(c=>c.kind==='trainer'&&room(c)>0&&trainerIsUseful(c));
   const routesFor=c=>synergy.metadata(c).resourceRoutes;
   const candidates=pokemonPool.filter(c=>c.id!==main.id).flatMap(c=>{
     const routes=routesFor(c).filter(r=>synergy.discardResourceMatch(r,main,selectedTypes));
     if(!routes.length||familyRoot(c,evolutionPool)===mainRoot)return [];
     const line=familyLine(c,evolutionPool);if(!line.length||line.length>3||line.some(p=>room(p)<1)||!familyEssentialTypes(line).every(t=>selectedTypes.includes(t)))return [];
     return routes.filter(route=>rampFits(route,line)).flatMap(route=>{
       const sources=trainers.filter(t=>routesFor(t).some(r=>synergy.supplies(r,route.type)));
       const outlets=trainers.filter(t=>routesFor(t).some(r=>synergy.seedsDiscard(r,route.type)));
       if(!sources.length||!outlets.length)return [];
       return [{card:c,line,route,sources,outlets,score:(route.amount||1)*18-line.length*14-(route.benchOnly?8:0)}];
     });
   }).sort((a,b)=>b.score-a.score||a.card.id.localeCompare(b.card.id));
   return candidates.filter((c,i)=>candidates.findIndex(x=>x.card.name===c.card.name&&x.route.type===c.route.type)===i);
 }
 const enginePackages=[];
 if(!strictStatus&&!basicOnly&&wantsRamp&&theme==='any'){
   const suppliers=pool.filter(c=>c.kind==='trainer'&&synergy.metadata(c).resourceRoutes.some(r=>r.mode==='supply'));
   const candidates=pokemonPool.filter(c=>c.id!==main.id).flatMap(c=>{
     const routes=synergy.metadata(c).resourceRoutes.filter(r=>synergy.resourceMatch(r,main,selectedTypes));
     if(!routes.length||familyRoot(c,evolutionPool)===mainRoot)return [];
     const line=familyLine(c,evolutionPool);if(!line.length||line.length>3||line.some(p=>room(p)<1)||!familyEssentialTypes(line).every(t=>selectedTypes.includes(t)))return [];
     return routes.filter(route=>rampFits(route,line)).flatMap(route=>{
       const sources=suppliers.filter(t=>synergy.metadata(t).resourceRoutes.some(r=>synergy.supplies(r,route.type))&&trainerIsUseful(t)&&room(t)>0);
       if(!sources.length)return [];
       const score=(route.repeat?70:30)-line.length*15-(route.benchOnly?12:0);
       return [{card:c,line,route,sources,score}];
     });
   }).sort((a,b)=>b.score-a.score||a.card.id.localeCompare(b.card.id));
   // Art variants are not different strategic engines.
   const distinct=candidates.filter((c,i)=>candidates.findIndex(x=>x.card.name===c.card.name&&x.route.type===c.route.type)===i);
   const chosen=style==='random'?distinct[Math.floor(random()*Math.min(4,distinct.length))]:distinct[0];
   // Focused random decks can discover a different, equally reachable route.
   // Competitive retains the direct repeatable hand package preference for now.
   const useDiscard=style==='random'&&focus&&chosen&&discardCandidates().length>0&&random()<0.4;
   if(chosen&&!useDiscard&&cards.length+chosen.line.length+2<=24&&addLine(chosen.line,1)){
     const ranked=chosen.sources.sort((a,b)=>{
       const value=c=>Math.max(...synergy.metadata(c).resourceRoutes.filter(r=>synergy.supplies(r,chosen.route.type)).map(r=>(r.amount||1)*15+(c.trainerType==='Item'?18:0)));
       return value(b)-value(a)||a.id.localeCompare(b.id);
     });
     const broadSupply=variedTrainerPlan&&scope.length>=20&&theme==='any'&&rarityFocus==='any'&&!basicOnly&&!options.opponentDeckDifficulty;
     let remaining=handEngineSupplySlots(style==='competitive'?3:2,main,chosen.route,ranked[0],ranked[0]?room(ranked[0]):0,broadSupply);const sourceIds=[];
     for(const c of ranked){if(!remaining)break;const n=add(c,Math.min(remaining,room(c)));if(n){remaining-=n;sourceIds.push(c.id);}}
     if(sourceIds.length)enginePackages.push({anchor:main.id,accelerator:chosen.card.id,prerequisites:chosen.line.slice(0,-1).map(c=>c.id),sources:sourceIds,type:chosen.route.type,benchOnly:!!chosen.route.benchOnly});
   }
 }
 // Second verified route: Zone -> hand -> discard -> external attachment.
 // Prefer the simpler hand engine when already reserved. A discard engine
 // must have BOTH an owned Energy supplier and an owned hand-discard outlet.
 const discardPackages=[];
 if(!enginePackages.length&&!strictStatus&&!basicOnly&&wantsRamp&&theme==='any'){
   const routesFor=c=>synergy.metadata(c).resourceRoutes;
   const distinct=discardCandidates();
   const chosen=style==='random'?distinct[Math.floor(random()*Math.min(4,distinct.length))]:distinct[0];
   if(chosen&&cards.length+chosen.line.length+4<=24&&addLine(chosen.line,1)){
     const rankSupply=c=>Math.max(...routesFor(c).filter(r=>synergy.supplies(r,chosen.route.type)).map(r=>(r.amount||1)*15+(c.trainerType==='Item'?18:0)));
     const rankOutlet=c=>(c.trainerType==='Item'?30:0)+ (routesFor(c).some(r=>r.mode==='seedDiscard'&&r.amount<999)?10:0) + (synergy.metadata(c).roles.includes('search')?10:0);
     const reserve=(list,rank,exclude=[])=>{
       const ids=[];let left=2;
       for(const c of list.sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id))){if(!left)break;if(exclude.some(id=>classic.cardById(id)?.name===c.name))continue;const n=add(c,Math.min(left,room(c)));if(n){left-=n;ids.push(c.id);}}
       return ids;
     };
     const sources=reserve(chosen.sources,rankSupply),outlets=reserve(chosen.outlets,rankOutlet,sources);
     if(sources.length&&outlets.length)discardPackages.push({anchor:main.id,accelerator:chosen.card.id,prerequisites:chosen.line.slice(0,-1).map(c=>c.id),sources,outlets,type:chosen.route.type,benchOnly:!!chosen.route.benchOnly,activeOnly:!!chosen.route.activeOnly});
   }
 }
 // Reserve the Baby's real Basic evolution partner *before* generic
 // Pokémon and Trainers fill the deck. This is not an ordinary evolution line
 // and must not be inferred from the evolvesFrom field.
 if(mainLine.some(c=>babyEvolutionTargets(c).length)){
   for(const baby of mainLine.filter(c=>babyEvolutionTargets(c).length)){
     const partner=playableBabyTargets(baby,selectedTypes)[0];
     if(!partner)return fail(`Cannot build around ${baby.name} without its Baby Evolution partner in the selected, owned card pool.`);
     const babyCopies=counts.get(baby.id)||0;
     if(!hasBabyPartner(baby)&&!add(partner,Math.min(2,Math.max(1,Math.ceil(babyCopies/2))),true))
       return fail(`Cannot add ${baby.name}'s Baby Evolution partner ${partner.name} to this deck.`);
   }
 }
 // Baby evolution support is not an ordinary Stage-1 predecessor: printed
 // Azurill->Marill and Budew->Roselia are optional in-hand Powers. A focus
 // on their explicit payoffs should still receive playable Baby copies.
 if(scope.includes('dp1')&&!basicOnly){
   const names=[...new Set(mainLine.flatMap(c=>c.deckMeta?.babyEvolutionSupport||[]))];
   for(const name of names){const baby=pokemonPool.find(c=>c.name===name&&c.setId==='dp1'&&c.battleEnabled);
     if(baby&&hasBabyPartner(baby)&&room(baby)>0)add(baby,Math.min(2,room(baby)));
   }
 }
 // The supported Stage 2 ex is the win condition in an Xatu/Altaria/Swellow
 // focused deck. Include the FULL evolution family, not just its Stage 2.
 if(stage2Beneficiary)addLine(familyLine(stage2Beneficiary,evolutionPool),2);
 // A stage-two engine wants one more opening Basic than evolution cards.
 if(mainLine.length>=2)add(mainLine[0],1,true);
 // Fossil lines need a playable Fossil Basic in the 30-card deck. A normal
 // Trainer synergy filter can reject these (they are Trainers with Colorless
 // identity), so addLine deliberately inserts their printed prerequisites.
 // Holon Fossil is an optional second route to benching those evolutions,
 // not generic Trainer filler in decks with no valid fossil targets.
 const holonFossil=classic.cardById('ex13-86');
 if(holonFossil&&allowedInSetPool(holonFossil,scope)&&
   cards.some(id=>['Omanyte','Kabuto','Aerodactyl','Aerodactyl ex','Lileep','Anorith'].includes(classicCardName(classic.cardById(id)?.name))))
   add(holonFossil,1);
 const pokemonCount=()=>cards.map(classic.cardById).filter(c=>c?.kind==='pokemon').length;
 const neededTypes=()=>[...new Set(cards.map(classic.cardById).flatMap(attackTypes).filter(t=>selectedTypes.includes(t)))];
 // Lock support selection to the featured family's actual Energy plan. The
 // previous <=2-type check splashed unrelated Grass attackers into mono-Water
 // decks, then the automatic Energy Zone gave them 50% Grass draws. A true
 // dual-cost featured family (or two explicitly selected types) still works.
 const plannedEnergy=selectedTypes.slice();
 const canFitEnergy=c=>{
   // A support-only line (Xatu, Swellow, Altaria ex) must not slip into a
   // Charizard Star / ordinary Stage 1 deck just because its attack is
   // affordable. Its real payoff requires a Stage 2 Pokémon-ex already here.
   if(isStage2OnlySupport(c)&&!cards.some(id=>{const p=classic.cardById(id);return p?.pokemonEx&&p.stage==='Stage 2';}))return false;
   const line=familyLine(c,evolutionPool),family=line.length?line:[c];if(!themeLineAllowed(family))return false;const needed=[...new Set([...neededTypes(),...familyEssentialTypes(family)])],special=specialCosts([...cards.map(classic.cardById).filter(Boolean),...family]);
   return (options._allowSecondType===true&&!requestedEnergy.length?needed.length<=2:needed.every(t=>plannedEnergy.includes(t)))&&family.every(member=>conditionalAttackUseful(member,plannedEnergy))&&Object.entries(special).every(([sym,n])=>!n||allowedInSetPool(classic.cardById(SPECIAL_COST_CARDS[sym]),scope)&&Number(owned.get(SPECIAL_COST_CARDS[sym])||0)>=n);
 };
 const chooseCandidate=(candidates,named=false)=>{
   if(!candidates.length)return null;
   if(style==='random'){
     // Only the generic support lottery widens. Explicit named partners,
     // themed/focused builds and narrow inventories keep their old path.
     const band=variedRandomSupport&&!named?distinctRandomBand(candidates,c=>classicCardName(familyRoot(c,evolutionPool)),24):candidates.slice(0,Math.min(6,candidates.length));
     return band[Math.floor(random()*band.length)]||band[0];
   }
   return candidates[0];
 };
 // One independently useful Bench retreat-control package, only after a
 // genuine status source is present. Preserve primary anchor and evolution
 // prerequisites; do not dilute the Energy plan for an optional support.
 if(strictStatus&&['poison','burn'].includes(theme)&&synergy.statusPressureSource(cards.map(classic.cardById),theme)&&pokemonCount()<=9){
   const helpers=endpoints.filter(c=>!directTheme(c)&&synergy.complementaryStatusScore(c,theme)>0&&familyRoot(c,evolutionPool)!==mainRoot&&matchesRarity(c,rarityFocus,basicOnly)&&(!basicOnly||c.stage==='Basic'))
     .map(c=>({c,line:familyLine(c,evolutionPool)})).filter(({line})=>line.length&&line.length<=2&&line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(line).every(t=>plannedEnergy.includes(t)))
     .sort((a,b)=>(synergy.complementaryStatusScore(b.c,theme)-b.line.length*15)-(synergy.complementaryStatusScore(a.c,theme)-a.line.length*15)||a.c.id.localeCompare(b.c.id));
   const distinct=helpers.filter((h,i)=>helpers.findIndex(x=>x.c.name===h.c.name)===i);
   if(style==='random'&&distinct.length){const i=Math.floor(random()*Math.min(4,distinct.length));distinct.unshift(...distinct.splice(i,1));}
   for(const h of distinct){complementaryEndpoint=h.c.id;if(canFitEnergy(h.c)&&addLine(h.line,1))break;complementaryEndpoint=null;}
 }
 // Reserve a compatible seed/payoff partner before generic themed cards.
 if(strictSpread){
   const current=()=>synergy.spreadEdges(cards.map(classic.cardById),plannedEnergy);
   for(const role of ['seed','payoff','move']){
     if(pokemonCount()>11)break;
     const before=current();
     if(before.some(r=>r.role===role))continue;
     const candidates=endpoints.filter(c=>!cards.includes(c.id)&&familyRoot(c,evolutionPool)!==mainRoot&&matchesRarity(c,rarityFocus,basicOnly)&&(!basicOnly||c.stage==='Basic'))
      .map(c=>({c,line:familyLine(c,evolutionPool),routes:synergy.spreadEdges([c],plannedEnergy).filter(r=>r.role===role)}))
      .filter(h=>h.routes.length&&h.line.length&&h.line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(h.line).every(t=>plannedEnergy.includes(t))&&canFitEnergy(h.c))
      .filter(h=>role==='seed'?(!before.some(r=>r.role!=='seed')||h.routes.some(s=>before.some(p=>synergy.spreadCompatible(s,p)))):h.routes.some(p=>before.some(s=>synergy.spreadCompatible(s,p))))
      .sort((a,b)=>scoreSpread(b)-scoreSpread(a)||a.c.id.localeCompare(b.c.id));
     function scoreSpread(h){return Math.max(...h.routes.map(r=>(r.target==='field'?100:r.target==='any'?60:20)+(r.source==='ability'?35:0)+Math.min(40,r.amount)))-15*(h.line.length-1);}
     const distinct=candidates.filter((h,i)=>candidates.findIndex(x=>x.c.name===h.c.name)===i);
     if(style==='random'&&distinct.length){const i=Math.floor(random()*Math.min(4,distinct.length));distinct.unshift(...distinct.splice(i,1));}
     for(const h of distinct)if(addLine(h.line,1))break;
   }
 }
 // Reserve a theme-specific resource-loss Trainer before general support.
 if(strictExhaustion){
   const candidates=pool.filter(c=>c.kind==='trainer'&&room(c)>0&&trainerIsUseful(c)&&synergy.metadata(c).exhaustionRoutes.some(r=>synergy.exhaustionEligible(r,theme)))
     .sort((a,b)=>Math.max(...synergy.metadata(b).exhaustionRoutes.filter(r=>synergy.exhaustionEligible(r,theme)).map(synergy.exhaustionScore))-Math.max(...synergy.metadata(a).exhaustionRoutes.filter(r=>synergy.exhaustionEligible(r,theme)).map(synergy.exhaustionScore))||a.id.localeCompare(b.id));
   const unique=candidates.filter((c,i)=>candidates.findIndex(x=>x.name===c.name)===i);
   if(style==='random'&&unique.length){const i=Math.floor(random()*Math.min(3,unique.length));unique.unshift(...unique.splice(i,1));}
   if(unique.length)add(unique[0],Math.min(2,room(unique[0])));
 }
 // Reserve a denial Trainer before generic filler, prioritising permanent,
 // unrestricted removal; the normal trainer legality and quantity checks apply.
 if(strictDenial){
   const denialTrainers=pool.filter(c=>c.kind==='trainer'&&room(c)>0&&trainerIsUseful(c)&&synergy.metadata(c).denialRoutes.some(r=>['remove','return'].includes(r.role)&&!r.specialOnly&&!r.energyType&&!r.selfCost))
     .sort((a,b)=>Math.max(...synergy.metadata(b).denialRoutes.map(synergy.denialScore))-Math.max(...synergy.metadata(a).denialRoutes.map(synergy.denialScore))||a.id.localeCompare(b.id));
   const unique=denialTrainers.filter((c,i)=>denialTrainers.findIndex(x=>x.name===c.name)===i);
   if(style==='random'&&unique.length){const i=Math.floor(random()*Math.min(3,unique.length));unique.unshift(...unique.splice(i,1));}
   if(unique.length)add(unique[0],Math.min(2,room(unique[0])));
 }
 // Reserve complementary healing and mitigation before ordinary partners.
 // No off-type Bench exceptions or assumed activation of matchup-only shields.
 if(defenseAnchor&&!basicOnly){
   for(const role of ['healing','mitigation']){
     if(pokemonCount()>11)break;
     const candidates=endpoints.filter(c=>familyRoot(c,evolutionPool)!==mainRoot&&!cards.includes(c.id)&&matchesRarity(c,rarityFocus,basicOnly))
      .map(c=>({c,line:familyLine(c,evolutionPool),routes:synergy.defensiveSupport(c,defenseAnchor,plannedEnergy).filter(r=>r.role===role)}))
      .filter(h=>h.routes.length&&h.line.length&&h.line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(h.line).every(t=>plannedEnergy.includes(t))&&canFitEnergy(h.c))
      .sort((a,b)=>(Math.max(...b.routes.map(r=>r.amount))-12*(b.line.length-1))-(Math.max(...a.routes.map(r=>r.amount))-12*(a.line.length-1))||a.c.id.localeCompare(b.c.id));
     const unique=candidates.filter((h,i)=>candidates.findIndex(x=>x.c.name===h.c.name)===i);
     if(style==='random'&&unique.length){const i=Math.floor(random()*Math.min(4,unique.length));unique.unshift(...unique.splice(i,1));}
     for(const h of unique)if(addLine(h.line,1))break;
   }
 }
 // A revenge attacker can benefit from an independently useful, one-point
 // opening partner. Never reserve own-turn sacrifice as a last-turn KO source.
 if(theme==='any'&&focus?.kind==='pokemon'&&!existing.length&&pokemonCount()<=10&&cards.length<=18&&
    synergy.metadata(main).knockoutRoutes.some(r=>r.role==='revenge-payoff'&&r.source==='attack'&&r.benefit==='bonusDamage')){
   const helpers=pokemonPool.filter(c=>!cards.includes(c.id)&&familyRoot(c,evolutionPool)!==mainRoot&&matchesRarity(c,rarityFocus,basicOnly)&&(!basicOnly||c.stage==='Basic'))
     .map(c=>({c,routes:synergy.knockoutSupport(c,main)})).filter(h=>h.routes.length)
     .map(h=>({...h,line:familyLine(h.c,evolutionPool)}))
     .filter(h=>h.line.length&&h.line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(h.line).every(t=>plannedEnergy.includes(t))&&canFitEnergy(h.c));
   const rank=h=>Math.max(...h.routes.map(r=>r.benefit==='search'?90:r.benefit==='status'?72:65))-15*(h.line.length-1);
   helpers.sort((a,b)=>rank(b)-rank(a)||a.c.id.localeCompare(b.c.id));
   const distinct=helpers.filter((h,i)=>helpers.findIndex(x=>x.c.name===h.c.name)===i);
   if(!cards.some(id=>synergy.knockoutSupport(classic.cardById(id),main).length)){
    if(style==='random'&&distinct.length){const i=Math.floor(random()*Math.min(4,distinct.length));distinct.unshift(...distinct.splice(i,1));}
    for(const h of distinct)if(addLine(h.line,1))break;
   }
 }
 // Complete a Bench-charging / hit-and-run engine with a compatible mobility family.
 // Free-retreat Basics can promote after an attack and pivot without losing Energy.
 const benchMobility=[...enginePackages,...discardPackages].some(p=>p.benchOnly);
 if(theme==='any'&&focus?.kind==='pokemon'&&!existing.length&&pokemonCount()<=10&&cards.length<=18&&
    (benchMobility||synergy.metadata(main).mobilityRoutes.some(r=>r.role==='hit-and-run'))){
   const hasMobility=cards.some(id=>synergy.mobilitySupport(classic.cardById(id),main,benchMobility).length);
   if(!hasMobility){
    const helpers=pokemonPool.filter(c=>!cards.includes(c.id)&&familyRoot(c,evolutionPool)!==mainRoot&&matchesRarity(c,rarityFocus,basicOnly)&&(!basicOnly||c.stage==='Basic'))
      .map(c=>({c,routes:synergy.mobilitySupport(c,main,benchMobility)})).filter(h=>h.routes.length)
      .map(h=>({...h,line:familyLine(h.c,evolutionPool)}))
      .filter(h=>h.line.length&&h.line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(h.line).every(t=>plannedEnergy.includes(t))&&canFitEnergy(h.c));
    const rank=h=>Math.max(...h.routes.map(r=>r.role==='team-switch'?80:r.role==='free-pivot'?65:r.role==='self-promotion'?75:40+Math.min(Number(main.retreat),r.amount)*18-(r.activated?8:0)))-12*(h.line.length-1);
    helpers.sort((a,b)=>rank(b)-rank(a)||a.c.id.localeCompare(b.c.id));
    const unique=helpers.filter((h,i)=>helpers.findIndex(x=>x.c.name===h.c.name)===i);
    if(style==='random'&&unique.length){const i=Math.floor(random()*Math.min(4,unique.length));unique.unshift(...unique.splice(i,1));}
    for(const h of unique)if(addLine(h.line,1))break;
   }
 }
 // Prioritise one audited proactive support family for a focused Balanced
 // deck. Maintain ordinary Energy compatibility and reserve Trainer space.
 if(theme==='any'&&focus?.kind==='pokemon'&&!existing.length&&pokemonCount()<=10&&cards.length<=18){
   const helpers=pokemonPool.filter(c=>!cards.includes(c.id)&&familyRoot(c,evolutionPool)!==mainRoot&&matchesRarity(c,rarityFocus,basicOnly)&&(!basicOnly||c.stage==='Basic'))
     .map(c=>({c,routes:synergy.teamSupport(c,main,mainLine)})).filter(h=>h.routes.length)
     .map(h=>({...h,line:familyLine(h.c,evolutionPool)}))
     .filter(h=>h.line.length&&h.line.every(c=>c.kind==='pokemon'&&room(c)>0)&&familyEssentialTypes(h.line).every(t=>plannedEnergy.includes(t))&&canFitEnergy(h.c));
   const rank=h=>Math.max(...h.routes.map(r=>r.role==='damage-amplification'?40+r.amount:r.role==='evolution-search'?mainLine.length===3?85:55:mainLine.length===3?72:45))-12*(h.line.length-1);
   helpers.sort((a,b)=>rank(b)-rank(a)||a.c.id.localeCompare(b.c.id));
   const distinct=helpers.filter((h,i)=>helpers.findIndex(x=>x.c.name===h.c.name)===i);
   if(style==='random'&&distinct.length){const i=Math.floor(random()*Math.min(4,distinct.length));distinct.unshift(...distinct.splice(i,1));}
   for(const h of distinct)if(addLine(h.line,1))break;
 }
 // EX Dragon Frontiers' Stage-2-ex support is a *shared* synergy:
 // Xatu gives attack damage, Swellow gives free retreat, Altaria ex ramps
 // actual Basic Energy from hand, and Kingdra ex reduces incoming damage.
 // A support's Bench Body does not require paying its own attack costs.
 if(!basicOnly&&cards.length<=23&&pokemonCount()<=16){
   const hasStage2Ex=cards.some(id=>{const c=classic.cardById(id);return c?.pokemonEx&&c.stage==='Stage 2';});
   const supportInMain=mainLine.some(isStage2OnlySupport);
   if(!hasStage2Ex&&!supportInMain){ // ordinary attacker: no useless ex support
   }else if(hasStage2Ex){
     // First add Xatu (offensive payoff), then Swellow (mobility). Don't add
     // duplicates of the main evolution line; support is intentionally small.
     for(const id of ['ex15-25','ex15-40']){
       const helper=classic.cardById(id);
       if(!helper||!pool.includes(helper)||cards.includes(id))continue;
       const line=familyLine(helper,evolutionPool);
       if(line.length===2&&line.every(member=>room(member)>0)&&pokemonCount()+line.length<=17&&cards.length+line.length<=26)
         addLine(line,1);
     }
     // Altaria ex requires a PHYSICAL Basic Energy card in hand and is not
     // useful with a bare Energy Zone. Only include it with a hand source.
     const altaria=classic.cardById('ex15-90');
     const hasHandSource=pool.some(c=>c.kind==='trainer'&&c.name==="Mr. Stone's Project");
     if(!expertSetupRetry&&!supportInMain&&hasHandSource&&altaria&&pool.includes(altaria)&&!cards.includes(altaria.id)){
       const line=familyLine(altaria,evolutionPool);
       if(line.length===2&&line.every(member=>room(member)>0)&&pokemonCount()+2<=17&&cards.length+line.length<=24)
         addLine(line,1);
     }
   }
 }
 // Prefer an entire compatible evolution partner; never add an isolated Basic
 // whose strength depends upon an unavailable evolution (e.g. Base Set Koffing).
 const contextualCompetitive=variedTrainerPlan&&scope.length>=20&&theme==='any'&&rarityFocus==='any'&&!basicOnly&&!options.opponentDeckDifficulty;
 const partnerRoster=cards.map(classic.cardById).filter(Boolean),partnerRanks=new Map();
 const featuredStrategy=contextualCompetitive?featuredStrategyProfile(main,mainLine,plannedEnergy):null;
 const partnerProfile=c=>{if(!partnerRanks.has(c.id))partnerRanks.set(c.id,competitivePartnerProfile(c,main,mainLine,plannedEnergy,partnerRoster,featuredStrategy));return partnerRanks.get(c.id);};
 const partnerRank=c=>partnerProfile(c).score;
 // Only rotate between near-ranked distinct names with the same demonstrated
 // role, Prize exposure, and Energy/type relationship as the best candidate.
 // Use a separate deterministic hash so this doesn't consume other lotteries.
 const contextualPartner=(candidates,phase)=>{
   if(!contextualCompetitive||!candidates.length)return chooseCandidate(candidates);
   const top=candidates[0],profile=partnerProfile(top);
   const relation=c=>JSON.stringify([attackTypes(c).filter(t=>!(phase==='basic'?neededTypes():selectedTypes).includes(t)).length,effectiveTypes(c).some(t=>effectiveTypes(main).includes(t)),synergy.pokemonThemeScore(c,theme)]);
   const key=relation(top),band=[],seen=new Set();
   for(const c of candidates){
     const p=partnerProfile(c),name=classicCardName(familyRoot(c,evolutionPool));
     if(seen.has(name)||relation(c)!==key||p.score<profile.score-12||p.early!==profile.early||p.role!==profile.role||p.prizes!==profile.prizes||p.independent!==profile.independent||p.strategyAdjustment!==profile.strategyAdjustment)continue;
     if(!familyLine(c,evolutionPool).every(member=>room(member)>0))continue;
     seen.add(name);band.push(c);if(band.length>=4)break;
   }
   let h=(2166136261^supportSeed)>>>0;for(const ch of `${main.id}/${phase}`)h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;
   h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=Math.imul(h^(h>>>16),0x45d9f3b)>>>0;h=(h^(h>>>16))>>>0;
   return band.length?band[h%band.length]:top;
 };
 const partnerCandidates=endpoints.filter(c=>
   c.id!=='dp6-143'&& // handled as a complete three-LV.X combo, not isolated filler
   !basicOnly&&matchesRarity(c,rarityFocus,false)&&
   familyRoot(c,evolutionPool)!==mainRoot&&familyRoot(c,evolutionPool)!=='Koffing'&&familyLine(c,evolutionPool).length===2&&canFitEnergy(c)
 ).sort((a,b)=>{
   const newA=attackTypes(a).filter(t=>!selectedTypes.includes(t)).length;
   const newB=attackTypes(b).filter(t=>!selectedTypes.includes(t)).length;
   const matchingA=effectiveTypes(a).some(t=>effectiveTypes(main).includes(t))?1:0;
   const matchingB=effectiveTypes(b).some(t=>effectiveTypes(main).includes(t))?1:0;
   // Within the same playable Energy type, prefer actual same-type partners
   // unless the user has explicitly requested a themed synergy deck.
   const cohesion=theme==='any'?matchingB-matchingA:0;
   return newA-newB||cohesion||synergy.pokemonThemeScore(b,theme)-synergy.pokemonThemeScore(a,theme)||matchingB-matchingA||(contextualCompetitive?partnerRank(b)-partnerRank(a):0)||pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool)||Number(a.number)-Number(b.number);
 });
 if(pokemonCount()<=11){
   // A named synergy in a printed attack is stronger evidence of a partner
   // than general HP/type scoring (Jungle Nidoqueen's Boyfriends / Nidoking).
   const namedEffects=[...(main.attacks||[]),...(main.abilities||[])].map(x=>String(x.text||'')).join(' ').toLowerCase();
   const namedPartners=endpoints.filter(c=>c.id!==main.id&&c.stage!=='Basic'&&
      namedEffects.includes(c.name.toLowerCase())&&familyLine(c,evolutionPool).length>=2&&canFitEnergy(c));
   const partner=namedPartners.length?chooseCandidate(namedPartners,true):contextualPartner(partnerCandidates,'evolution');
   if(partner)addLine(familyLine(partner,evolutionPool),(namedPartners.length||compactTrainerCore)?1:2);
 }
 // Printed in-play partner effects are optional support plans. A Water
 // Regice ex deck may Bench Regirock ex to unlock Iceberg Crush without
 // having to dilute its Energy Zone with Fighting. This is an option, never
 // a mandatory inclusion, and follows selected-set and ownership constraints.
 const optionalPartners=mainLine.flatMap(c=>synergy.metadata(c).optionalPartners||[]);
 const optionalInPlay=endpoints.filter(c=>
  optionalPartners.some(partner=>classicCardName(partner.name).toLowerCase()===classicCardName(c.name).toLowerCase()&&
   // 'Preferred partner' is a metadata suggestion, NOT a licence to add
   // unplayable Fighting Meganium to a Lightning Feraligatr deck. Only a
   // genuine printed "in play" dependency may justify an off-type Bench card.
   (canFitEnergy(c)||partner.source!=='printed synergy metadata'&&!isStage2OnlySupport(c)))&&
  c.id!==main.id&&familyRoot(c,evolutionPool)!==mainRoot&&
  (!basicOnly||c.stage==='Basic')&&familyLine(c,evolutionPool).length>0&&room(c)>0
 ).sort((a,b)=>{
  const easyA=a.stage==='Basic'?1:0,easyB=b.stage==='Basic'?1:0;
  return easyB-easyA||pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool);
 });
 const partnerRoll=([...String(main.id)].reduce((h,ch)=>Math.imul(h^ch.charCodeAt(0),16777619)>>>0,Math.imul((Number(options.randomSeed)||0)+7,2654435761)>>>0))/4294967296;
 const tryInPlayPartner=optionalInPlay.length&&pokemonCount()<12&&partnerRoll<(style==='competitive'?0.70:0.40);
 if(tryInPlayPartner){const partner=optionalInPlay[0],line=familyLine(partner,evolutionPool);
  if(line.length&&cards.length+line.length<=30&&line.every(c=>room(c)>0))addLine(line,1);
 }
 // Holon Phantoms Form Change is a real alternate-Pokémon line, not four
 // identical copies of the same Deoxys print. An off-type form is never
 // selected unless its required attack symbols fit the chosen Energy plan.
 const deoxysFormIds=['ex13-3','ex13-4','ex13-5','ex13-6','pop4-2'];
 if(cards.some(id=>deoxysFormIds.includes(id))&&cards.length<30){
   const available=deoxysFormIds.filter(id=>!cards.includes(id)).map(classic.cardById).filter(c=>c&&pool.includes(c)&&
     attackTypes(c).every(t=>selectedTypes.includes(t))&&room(c)>0);
   if(available.length)add(available[0],1);
 }
 // Supplement only when there is room and a genuinely useful independent role.
 // No arbitrary 14-Pokémon quota: extra Trainers are often more valuable.
 const evolvingNames=new Set(classic.CARDS.filter(c=>c.kind==='pokemon'&&c.evolvesFrom).map(c=>classicCardName(c.evolvesFrom)));
 const supportRequiredTypes=neededTypes(),mainEffectiveTypes=effectiveTypes(main);
 partnerRanks.clear();partnerRoster.splice(0,partnerRoster.length,...cards.map(classic.cardById).filter(Boolean));
 const usefulBasics=pokemonPool.filter(c=>matchesRarity(c,rarityFocus,true)&&c.stage==='Basic'&&
   !evolvingNames.has(classicCardName(c.name))&&familyRoot(c,evolutionPool)!==mainRoot&&canFitEnergy(c)&&(standaloneScore(c)>=70||contextualCompetitive&&partnerProfile(c).independent&&(partnerProfile(c).early||partnerProfile(c).role>0))
 ).sort((a,b)=>{
   // Do not splash an unrelated Fire attacker into every Water/Psychic/Fighting
   // deck simply because it has high HP or efficient opening damage.
   const extraA=attackTypes(a).filter(t=>!supportRequiredTypes.includes(t)).length;
   const extraB=attackTypes(b).filter(t=>!supportRequiredTypes.includes(t)).length;
   const sameTypeA=effectiveTypes(a).some(t=>mainEffectiveTypes.includes(t))?1:0;
   const sameTypeB=effectiveTypes(b).some(t=>mainEffectiveTypes.includes(t))?1:0;
   return extraA-extraB||(theme==='any'?sameTypeB-sameTypeA:0)||synergy.pokemonThemeScore(b,theme)-synergy.pokemonThemeScore(a,theme)||(contextualCompetitive?partnerRank(b)-partnerRank(a):0)||standaloneScore(b)-standaloneScore(a)||Number(a.number)-Number(b.number);
 });
 if(pokemonCount()<12){
   const support=contextualPartner(usefulBasics,'basic');
   if(support)add(support,Math.min(compactTrainerCore?1:2,room(support)));
 }
 // Legends Awakened: these Powers require physically distinct form prints
 // in the deck. The battle engine already swaps from the actual deck; having
 // four of the *same* Deoxys/Castform makes Form Change/Temperament dead.
 // Do not introduce an off-type attack that the selected Energy Zone cannot pay.
 for(const group of ['deoxys','castform']){
   const grouped=cards.map(classic.cardById).filter(c=>c?.setId==='dp6'&&
     (c.abilities||[]).some(a=>a.formGroup===group));
   if(!grouped.length)continue;
   const present=new Set(grouped.map(c=>c.id));
   const compatible=pokemonPool.filter(c=>c.setId==='dp6'&&!present.has(c.id)&&
     (c.abilities||[]).some(a=>a.formGroup===group)&&room(c)>0&&
     attackTypes(c).every(t=>plannedEnergy.includes(t)));
   // Distinct forms matter more than repeat copies; prefer the original form
   // as an accessible return-to-baseline when it is not already selected.
   compatible.sort((a,b)=>Number(b.number=== (group==='deoxys'?'1':'48'))-
     Number(a.number=== (group==='deoxys'?'1':'48'))||Number(a.number)-Number(b.number));
   for(const candidate of compatible.slice(0,2))if(cards.length<26&&pokemonCount()<16)
     add(candidate,Math.min(present.size===1?2:1,room(candidate)),true);
 }
 // Ninjask's printed Cast-off Shell summons Shedinja from hand/discard as a
 // Basic. It is wasted if the auto deck contains no Shedinja at all.
 if(cards.includes('dp6-67')&&!cards.includes('dp6-40')){
   const ninjaPartner=classic.cardById('dp6-40');
   if(ninjaPartner&&pool.includes(ninjaPartner)&&pokemonCount()<17&&cards.length<27)
     add(ninjaPartner,Math.min(2,room(ninjaPartner)),true);
 }
 // Supreme Blast requires BOTH Azelf LV.X and Uxie LV.X in play.  A lonely
 // Mesprit LV.X from the ordinary partner picker has a dead signature attack.
 // Include real prerequisite Basic + LV.X lines, never bare Level-Up cards.
 if(cards.includes('dp6-143'))for(const partnerId of ['dp6-140','dp6-146']){
   if(cards.includes(partnerId))continue;
   const lv=classic.cardById(partnerId),line=lv?familyLine(lv,evolutionPool):[];
   if(line.length===2&&line.every(member=>pool.includes(member)&&room(member)>0)&&
      familyEssentialTypes(line).every(t=>plannedEnergy.includes(t))&&
      cards.length+line.length<=29&&pokemonCount()+line.length<=17)
     addLine(line,1);
 }
 // Special Energy is non-negotiable for a Darkness or Metal attacker.
 // Reserve it ahead of Trainers, otherwise the generated 30-card deck can
 // contain a Sneasel/Steelix that literally cannot pay for its signature move.
 const specialNeeds=specialCosts(cards.map(classic.cardById).filter(Boolean));
 for(const [symbol,needed] of Object.entries(specialNeeds))if(needed){
   const energyCard=classic.cardById(SPECIAL_COST_CARDS[symbol]);
   if(energyCard&&allowedInSetPool(energyCard,scope))add(energyCard,Math.min(4,Math.max(needed*2,2)));
 }
 // Primal Clash: Mega/Primal evolutions ordinarily end the turn. A
 // constructed line without its matching Spirit Link is much less useful.
 // Reserve at most two *owned, matching* Tools before generic Trainer filler
 // takes the remaining slots; never add a link for a missing evolution.
 const xy5SpiritLinks=[
   ['xy4-95',['xy4-35','xy4-121']], // Manectric Spirit Link
   ['xy4-100',['xy4-24','xy4-24a','xy4-120']], // Gengar Spirit Link
   ['xy5-123',['xy5-94','xy5-154']],  // M Aggron-EX
   ['xy5-130',['xy5-106','xy5-156']],// M Gardevoir-EX
   ['xy5-131',['xy5-86','xy5-151','xy7-97']], // Primal Groudon-EX
   ['xy5-132',['xy5-55','xy5-149','xy7-96']], // Primal Kyogre-EX
   ['xy6-83',['xy6-35','xy6-100']], // M Gallade-EX
   ['xy6-85',['xy6-59','xy6-102']], // M Latios-EX
   ['xy6-87',['xy6-61','xy6-76','xy6-105','xy7-98']], // M Rayquaza-EX
   ['xy7-70',['xy7-28','xy7-88']], // M Ampharos-EX
   ['xy7-80',['xy7-8','xy7-85']], // M Sceptile-EX
   ['xy7-81',['xy7-43','xy7-92']], // M Tyranitar-EX
   ['xy8-139',['xy8-35','xy8-156']], // M Glalie-EX
   ['xy8-142',['xy8-22','xy8-154']], // M Houndoom-EX
   ['xy8-144',['xy8-63','xy8-64','xy8-159','xy8-160']], // M Mewtwo-EX
   ['xy9-101',['xy9-27','xy9-115']], // M Gyarados-EX
   ['xy9-111',['xy9-77','xy9-120']], // M Scizor-EX
   ['xy10-90',['xy10-26','xy10-118']], // M Alakazam-EX
   ['xy10-91',['xy10-69','xy10-121']], // M Altaria-EX
   ['xy10-92',['xy10-85']], // M Audino-EX
   ['xy11-101',['xy11-79','xy11-112']], // M Gardevoir-EX
   ['xy11-106',['xy11-68','xy11-109']], // M Steelix-EX
   ['xy12-73',['xy12-22','xy12-102']], // M Blastoise-EX
   ['xy12-75',['xy12-13','xy12-101']], // M Charizard-EX
   ['xy12-81',['xy12-65','xy12-105']], // M Pidgeot-EX
   ['xy12-86',['xy12-27']], // M Slowbro-EX
   ['xy12-89',['xy12-2','xy12-100']], // M Venusaur-EX
   ['xyp-XY99',['xyp-XY98']], // M Aerodactyl-EX
   ['xyp-XY105',['xyp-XY104']], // M Mawile-EX
   ['xyp-XY159',['xyp-XY158']], // M Beedrill-EX
   ['xyp-XY169',['xyp-XY168']], // M Garchomp-EX
   ['xyp-XY172',['xyp-XY171']] // M Salamence-EX
 ];
 for(const [id,partners] of xy5SpiritLinks){
   const link=classic.cardById(id);
   if(!partners.some(p=>cards.includes(p))&&!selectedPokemon().some(p=>fx?.spiritLinkEvolution(link,p)))continue;
   if(link&&pool.includes(link)&&trainerIsUseful(link))add(link,Math.min(2,room(link)));
 }
 // Double Dragon Energy provides two flexible units only on Dragon Pokémon.
 // Add it early to real Dragon lines (rather than as generic filler) and
 // NEVER to a non-Dragon deck where it cannot legally be attached.
 const dragonLine=cards.some(id=>(classic.cardById(id)?.types||[]).includes('Dragon'));
 if(dragonLine){
   const doubleDragon=classic.cardById('xy6-97');
   if(doubleDragon&&pool.includes(doubleDragon)&&cards.length<29)
     add(doubleDragon,Math.min(2,room(doubleDragon)));
 }
 // The 30-card format EXCLUDES physical Basic Energy. Sceptile Nurture and
 // Heal, Mega Sceptile Jagged Saber and Torchic Flare Bonus need Energy in hand, which ordinary
 // turn attachments from the Energy Zone do not supply. Reserve compatible
 // Zone-to-hand search Trainers from the owned/set-scoped pool, if available.
 const xy5HandEnergyNeeds=[['xy5-8','Grass'],['xy5-26','Fire'],['xy7-8','Grass'],['xy7-85','Grass']]
   .filter(([id])=>cards.includes(id));
 if(xy5HandEnergyNeeds.length){
   const energyToHandRules=new Set(['bw1:energySearch','bw4:cilan','ex1:basicSearch1','ex1:basicSearch2','expedition:energySearch','ex9:trainer:79','ex15:77:trainer']);
   const searchers=pool.filter(c=>c.kind==='trainer'&&c.battleEnabled!==false&&
     (energyToHandRules.has(c.effect?.rule)||c.name==='Energy Search'||c.id==='xy7-95'))
     .sort((a,b)=>Number(a.trainerType==='Item')-Number(b.trainerType==='Item')||
       Number(b.setId===main.setId)-Number(a.setId===main.setId)||a.id.localeCompare(b.id));
   let reserve=2;
   for(const trainer of searchers){if(reserve<=0||cards.length>=30)break;
     reserve-=add(trainer,Math.min(reserve,room(trainer)));
   }
 }
 // EX Dragon Frontiers Fellow Boost attaches a physical Basic Energy *from
 // hand*, not the hybrid Energy Zone. Mr Stone's Project can fetch Basic
 // Energy into hand so the Power is usable without rewriting its printed rule.
 const fellowBoostCore=mainLine.some(c=>c.id==='ex15-95');
 const fellowBoostSupport=cards.some(id=>id==='ex15-95');
 const altariaBoostSupport=cards.includes('ex15-90')&&cards.some(id=>{const c=classic.cardById(id);return c?.pokemonEx&&c.stage==='Stage 2';});
 if(fellowBoostCore||fellowBoostSupport||altariaBoostSupport){
   const stones=pool.filter(c=>c.name==="Mr. Stone's Project"&&c.kind==='trainer')
     .sort((a,b)=>Number(b.setId===main.setId)-Number(a.setId===main.setId)||a.id.localeCompare(b.id));
   let remaining=fellowBoostCore||mainLine.some(c=>c.id==='ex15-90')?3:2;
   for(const trainer of stones){if(!remaining)break;remaining-=add(trainer,Math.min(remaining,room(trainer)));}
 }
 // Printed Special Energy dependencies must be chosen before generic draw
 // Trainers fill all 30 card slots. In the hybrid format the Basic Energy
 // triggers are fulfilled by the separately configured Energy Zone.
 const energySupportContext=()=>synergy.context(cards.map(classic.cardById).filter(Boolean),selectedTypes,theme,main);
 // Passive HP payoffs need physical Special Energy, not Basic Zone Energy.
 // Only use unrestricted, verified Energy names; conditional team/type Energy
 // is not interchangeable with an unrestricted card on Wigglytuff ex.
 const specialPayoffMons=selectedPokemon().filter(p=>synergy.metadata(p).specialEnergyPayoffs.includes('any-special-energy'));
 const payoffRank=c=>Math.max(-Infinity,...specialPayoffMons.map(mon=>synergy.generalSpecialEnergyScore(c,mon)));
 const payoffEnergy=c=>Number.isFinite(payoffRank(c));
 if(specialPayoffMons.length){
   const target=Math.min(4,Math.max(2,specialPayoffMons.length+1));
   let need=Math.max(0,target-cards.map(classic.cardById).filter(payoffEnergy).length);
   const ranked=pool.filter(payoffEnergy).sort((a,b)=>payoffRank(b)-payoffRank(a)||a.id.localeCompare(b.id));
   for(const c of ranked){if(!need)break;need-=add(c,Math.min(need,room(c)));}
 }
 // Reserve one audited Trainer-led resource package for the featured
 // attacker before ordinary filler. All other audited acceleration Trainers
 // are eligible only if the actual selected cards already support them.
 // Do not invent a new resource engine in a strict status-themed deck unless
 // the chosen anchor itself can use it. The same rules apply to both styles.
 if(cards.length<=26){
   const anchorCtx=synergy.context([main],selectedTypes,theme,main);
   const candidates=pool.filter(c=>synergy.trainerResourceRequirement(c)&&room(c)>0&&synergy.trainerResourceTypes(c,anchorCtx).length&&
     (main.ancient?c.name==="Professor Sada's Vitality":synergy.energyDemand(main).peak>=2));
   const rank=c=>(c.name==="Professor Sada's Vitality"?100:0)+(c.trainerType==='Item'?20:0)+(synergy.trainerResourceRequirement(c).source==='hand'?10:0);
   candidates.sort((a,b)=>rank(b)-rank(a)||a.id.localeCompare(b.id));
   const unique=candidates.filter((c,i)=>candidates.findIndex(t=>t.name===c.name)===i);
   for(const c of unique){
     const req=synergy.trainerResourceRequirement(c);
     let completed=false;
     for(const type of synergy.trainerResourceTypes(c,anchorCtx)){
       const sourceRank=t=>Math.max(...synergy.metadata(t).resourceRoutes.filter(r=>synergy.supplies(r,type)).map(r=>(r.amount||1)*15+(t.trainerType==='Item'?18:0)));
       const outletRank=t=>(t.trainerType==='Item'?30:0)+(synergy.metadata(t).roles.includes('search')?10:0);
       const sources=pool.filter(t=>t.name!==c.name&&synergy.trainerEngineSupply(t,type)&&(cards.includes(t.id)||room(t)>0)).sort((a,b)=>Number(cards.includes(b.id))-Number(cards.includes(a.id))||sourceRank(b)-sourceRank(a)||a.id.localeCompare(b.id));
       const outlets=req.source==='discard'?pool.filter(t=>t.name!==c.name&&synergy.trainerEngineOutlet(t,type)&&(cards.includes(t.id)||room(t)>0)).sort((a,b)=>Number(cards.includes(b.id))-Number(cards.includes(a.id))||outletRank(b)-outletRank(a)||a.id.localeCompare(b.id)):[];
       const eligibleSources=sources.filter(t=>req.source==='hand'||outlets.some(o=>o.name!==t.name));
       const source=eligibleSources[0],outlet=outlets.find(t=>t.name!==source?.name);
       if(!source||(req.source==='discard'&&!outlet))continue;
       // Broad fresh Random already diversifies filler, but this earlier
       // reservation used deterministic first-place suppliers/outlets across
       // every deck. Rotate near-ranked *names* here too, keeping the engine,
       // actual resource origin, owned print and existing-card preference.
       // Separate RNG: does not consume the main roster/filler random stream.
       const pairs=[];
       if(variedRandomSupport&&!basicOnly){
         const resourceRandom=rng((Number(options.randomSeed)^0x51d7348d)>>>0);
         const choose=(ranked,score,margin)=>{
           if(!ranked.length)return null;
           const top=ranked[0],already=cards.includes(top.id);
           // Do not trade away an existing reliable opening/search role
           // merely to diversify an otherwise equivalent resource path.
           const setup=t=>{const p=trainerSetupProfile(t,selectedPokemon());return Math.max(p.draw,p.basic);};
           const minimum=setup(top);
           const band=distinctRandomBand(ranked.filter(t=>cards.includes(t.id)===already&&score(t)>=score(top)-margin&&setup(t)>=minimum),t=>classicCardName(t.name),12);
           return band[Math.floor(resourceRandom()*band.length)]||top;
         };
         const variedSource=choose(eligibleSources,sourceRank,18);
         const variedOutlet=choose(outlets.filter(t=>t.name!==variedSource?.name),outletRank,10);
         if(variedSource&&(req.source==='hand'||variedOutlet))pairs.push([variedSource,variedOutlet]);
       }
       if(!pairs.some(([s,o])=>s===source&&o===outlet))pairs.push([source,outlet]);
       for(const [s,o] of pairs){
         const before=cards.length;
         const reserve=t=>!t||cards.includes(t.id)||add(t,1)>0;
         completed=reserve(s)&&reserve(o)&&!!add(c,Math.min(2,room(c)));
         if(completed)break;
         while(cards.length>before){const id=cards.pop(),member=classic.cardById(id),name=classicCardName(member.name);counts.set(id,counts.get(id)-1);nameCounts.set(name,nameCounts.get(name)-1);}
         draftCacheSize=-1;supportCoreKey='';
       }
       if(completed)break;
     }
     if(completed)break;
   }
 }
 // Friend Tackle and Community Center reward the same Supporter play.
 // Reserve a compatible Stadium and a varied, useful Supporter package.
 const supporterPayoff=selectedPokemon().some(p=>(p.attacks||[]).some(a=>a.name==='Friend Tackle'&&/If you played a Supporter card from your hand during this turn/i.test(a.text||'')));
 if(supporterPayoff){
   const center=pool.find(c=>c.name==='Community Center');
   if(center&&!cards.some(id=>classic.cardById(id)?.trainerType==='Stadium'))add(center,1);
   let need=Math.max(0,5-cards.filter(id=>classic.cardById(id)?.trainerType==='Supporter').length);
   const candidates=pool.filter(c=>c.trainerType==='Supporter'&&trainerIsUseful(c)&&synergy.metadata(c).roles.some(r=>['draw','search','healing','retreat'].includes(r)))
     .sort((a,b)=>cachedTrainerScore(b)-cachedTrainerScore(a)||a.id.localeCompare(b.id));
   for(let pass=0;pass<2&&need;pass++)for(const c of candidates){if(!need)break;if((nameCounts.get(classicCardName(c.name))||0)>pass)continue;need-=add(c,1);}
 }
 const rankedHolon=pool.filter(c=>c.specialEnergy&&/^Holon Energy (?:FF|GL|WP)$/.test(c.name||''))
   .map(card=>({card,score:synergy.specialEnergyScore(card,energySupportContext())}))
   .filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.card.id.localeCompare(b.card.id));
 if(rankedHolon.length){
   const strongest=rankedHolon[0],ctx=energySupportContext(),payoff=ctx.specialEnergyPayoffs.has('holon-energy');
   // Two useful copies for Rayquaza / Castform payoff builds; otherwise one
   // protective copy. Never pollute a deck with inactive Energy variants.
   const total=Math.min(payoff?2:1,Math.max(0,2-cards.filter(id=>/^Holon Energy (?:FF|GL|WP)$/.test(classic.cardById(id)?.name||'')).length));
   let remain=total;
   for(const {card,score} of rankedHolon){
     if(!remain)break;
     if(score<strongest.score-80&&(!ctx.specialEnergyPayoffs.has('holon-energy')||score<150))continue;
     remain-=add(card,Math.min(remain,room(card)));
   }
 }
 // Fates Collide Strong Energy is a genuine Fighting attack modifier, not
 // generic hand-card filler. Reserve two physical copies for a Fighting
 // attacker, then leave most of the 30-card deck for coherent Trainers.
 if(scope.includes('xy10')){
   const fighters=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'&&
     (c.types||[]).includes('Fighting')&&
     (c.attacks||[]).some(a=>Array.isArray(a.cost)?a.cost.includes('F'):String(a.cost||'').includes('F')));
   if(fighters.length&&selectedTypes.includes('Fighting')){
     const strong=classic.cardById('xy10-115');if(strong&&pool.includes(strong))add(strong,Math.min(2,room(strong)));
   }
 }
 // EX Legend Maker React Energy supplies Colorless, but printed React bonuses
 // belong in focused React archetypes, not generic Special Energy filler.
 const liveReact=cards.map(classic.cardById).some(c=>c?.kind==='pokemon'&&c.deckMeta?.specialEnergyPayoffs?.includes('react-energy'));
 const reactEnergy=classic.cardById('ex12-82');
 if(liveReact&&reactEnergy&&allowedInSetPool(reactEnergy,scope))add(reactEnergy,Math.min(3,room(reactEnergy)));
 // EX Holon Phantoms: reserve rule-relevant Special Energy and Holon
 // Stadium support before generic Trainer filler. δ Rainbow is Colorless on
 // non-δ Pokémon; do not treat it as an unrestricted rainbow for all decks.
 const selectedMons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
 const deltaMons=selectedMons.filter(c=>c.deltaSpecies),deltaMain=deltaMons.length>0;
 const wantsDeltaRainbow=deltaMons.some(c=>{
   const symbols=new Set((c.attacks||[]).flatMap(a=>String(a.cost||'').split('').filter(t=>t!=='C')));
   return symbols.size>=2||symbols.size===1&&!selectedTypes.some(t=>[...symbols].includes(({Grass:'G',Fire:'R',Water:'W',Lightning:'L',Psychic:'P',Fighting:'F',Darkness:'D',Metal:'M'})[t]));
 });
 const deltaRainbow=classic.cardById('ex13-98');
 if(deltaMain&&deltaRainbow&&allowedInSetPool(deltaRainbow,scope))
   add(deltaRainbow,Math.min(wantsDeltaRainbow?2:1,room(deltaRainbow)));
 const holonLake=classic.cardById('ex13-87');
 const holonLakeUseful=deltaMons.some(c=>c.deckMeta?.holonStadiumPayoff)||deltaMons.length>=2;
 if(holonLakeUseful&&holonLake&&allowedInSetPool(holonLake,scope)&&!
   cards.some(id=>classic.cardById(id)?.trainerType==='Stadium'))add(holonLake,1);
 const mainMetal=(mainLine||[]).some(c=>(c.types||[]).includes('Metal')||(c.deckMeta?.requiredEnergyTypes||[]).includes('Metal'));
 // Broad automatic player decks share a two-slot optional reservation for
 // equivalent typed Metal reduction prints. Preserve manual and narrow paths.
 const broadMetalBudget=contextualCompetitive||variedRandomSupport&&!basicOnly&&!options.opponentDeckDifficulty;
 const metalBonusRoom=()=>broadMetalBudget?Math.max(0,2-cards.filter(id=>{
   const b=synergy.legacyEnergyBonusPlan(classic.cardById(id),selectedMons);
   return b?.type==='Metal'&&b.role==='damage-reduction';
 }).length):4;
 const defensiveMetal=classic.cardById('ex13-95');
 if(mainMetal&&selectedTypes.includes('Metal')&&defensiveMetal&&allowedInSetPool(defensiveMetal,scope)&&
   (!broadMetalBudget||synergy.legacyEnergyBonusPlan(defensiveMetal,selectedMons)?.recipientIds.length))add(defensiveMetal,Math.min(1,room(defensiveMetal),metalBonusRoom()));
 // Call of Legends has two *physical* Special Energy prints. Reserve them
 // before Trainer filler when matching Pokémon are actually in the deck: this
 // lets Skarmory's Steel Coat search a real Metal Energy card and gives Dark/
 // Metal Pokémon their printed Special Energy payoff. The Basic Energy Zone
 // remains separate, and no Basic Energy cards are added to the 30-card deck.
 if(scope.includes('col1')){
   const pokemon=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
   for(const [id,type] of [['col1-86','Darkness'],['col1-87','Metal']]){
     if(!pokemon.some(c=>(c.types||[]).includes(type)))continue;
     const physical=classic.cardById(id);
     if(physical&&allowedInSetPool(physical,scope))add(physical,Math.min(2,room(physical),type==='Metal'?metalBonusRoom():4));
   }
 }
 // v0.69.314 Plasma Freeze / Storm physical Plasma Energy. The Zone's
 // Colorless counter is not a Plasma Energy CARD. When the printed attack
 // payoff checks Plasma Energy or Colress Machine can attach one, reserve
 // actual Special Energy copies before Trainer filler crowds them out.
 // Include BW8, BW9 and BW10 cards, preferring the focus set's identical print.
 if(scope.includes('bw8')||scope.includes('bw9')||scope.includes('bw10')||scope.includes('bw11')){
   const pokemon=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
   const plasmaPayoff=pokemon.some(c=>(c.attacks||[]).some(a=>/Plasma Energy attached|Plasma Gale/i.test(String(a.text||'')+' '+a.name)));
   const hasColressMachine=pool.some(c=>c.name==='Colress Machine'&&c.battleEnabled);
   const plasmaPackage=pokemon.some(c=>c.teamPlasma)&&hasColressMachine;
   const requested=plasmaPayoff?3:plasmaPackage?2:0;
   if(requested){
     const energies=pool.filter(c=>c.kind==='energy'&&c.specialEnergy&&c.name==='Plasma Energy')
       .sort((a,b)=>Number(b.setId===main.setId)-Number(a.setId===main.setId)||a.id.localeCompare(b.id));
     let remaining=requested;
     for(const energyCard of energies){
       if(remaining<=0||cards.length>=30)break;
       remaining-=add(energyCard,Math.min(remaining,room(energyCard)));
     }
   }
 }
 const flexibleDarkMetal=classic.cardById('ex13-97');
 if(flexibleDarkMetal&&allowedInSetPool(flexibleDarkMetal,scope)&&
   selectedTypes.includes('Darkness')&&selectedTypes.includes('Metal'))add(flexibleDarkMetal,1);
 // Stage-2 Powers that reveal physical deck cards (Charizard δ's Peal of
 // Thunder) cannot find Basic Energy in the separate Zone. Reserve actually
 // owned, legally attachable *physical* Energy before general Trainers. This
 // is a payoff/dependency choice, not a conversion of the Energy Zone or a
 // blanket Special Energy filler rule. Dragon-type mixed Energy costs remain
 // served by the planned Basic Energy Zone separately.
 const revealedPhysicalEnergyCore=mainLine.some(c=>(c.deckMeta?.triggerDependencies||[]).includes('top-five-physical-deck-energy'));
 const revealedPhysicalEnergySupport=cards.map(classic.cardById).some(c=>c?.kind==='pokemon'&&(c.deckMeta?.triggerDependencies||[]).includes('top-five-physical-deck-energy'));
 const hasEvolvedNonExTarget=cards.map(classic.cardById).some(c=>c?.kind==='pokemon'&&['Stage 1','Stage 2'].includes(c.stage)&&!c.pokemonEx);
 const peekEnergyNames=new Set(cards.map(classic.cardById).flatMap(c=>c?.deckMeta?.physicalDeckEnergyPayoffs||[]));
 const eligiblePeekEnergy=pool.filter(c=>c.kind==='energy'&&c.specialEnergy&&peekEnergyNames.has(c.name))
   .sort((a,b)=>Number(b.setId===main.setId)-Number(a.setId===main.setId)||a.id.localeCompare(b.id));
 if(revealedPhysicalEnergySupport&&hasEvolvedNonExTarget){
   let reserve=revealedPhysicalEnergyCore?3:2;
   for(const energyCard of eligiblePeekEnergy){
     if(reserve<=0)break;
     reserve-=add(energyCard,Math.min(reserve,room(energyCard)));
   }
 }
 // Tool-triggered Metal Star / Pump Out is genuinely unusable without a
 // physical Pokémon Tool. Reserve Tools before Supporter/Item filler.
 const needsPokemonTool=cards.map(classic.cardById).some(c=>c?.kind==='pokemon'&&
   (c.deckMeta?.requiresTools||[]).includes('pokemonTool'));
 if(needsPokemonTool){
   const tools=pool.filter(c=>c.trainerType==='Tool'&&c.battleEnabled&&trainerIsUseful(c))
     .sort((a,b)=>Number(b.id==='ex15-81')-Number(a.id==='ex15-81')||a.id.localeCompare(b.id));
   let need=3;
   for(const tool of tools){if(!need)break;need-=add(tool,Math.min(need,room(tool)));}
 }
 // Reserve actual Fusion Strike Energy for a matching core before Trainer filler.
 const fusionCore=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'&&c.fusionStrike);
 const fusionEnergy=pool.find(c=>c.id==='swsh8-244');
 if(fusionEnergy&&fusionCore.length>=2){const target=fusionCore.some(c=>['Deoxys','Meloetta'].includes(c.name))?4:2;add(fusionEnergy,Math.min(Math.max(0,target-(counts.get(fusionEnergy.id)||0)),room(fusionEnergy)));}
 // Stage 2 decks value Breeder; add it before generic staples when owned.
 if(cards.map(classic.cardById).some(c=>c?.stage==='Stage 2')){const breeder=classic.cardById('base1-76');if(breeder&&scope.includes(breeder.setId))add(breeder,Math.min(2,room(breeder)));}
 if(focus&&scope.includes(focus.setId)&&focus.kind!=='pokemon')add(focus,Math.min(2,room(focus)));
 // Reserve unconditional DCE or compatible Twin for the actual main attacker, not a stray pre-evolution,
 // attack donor, or a single Colorless pip anywhere in the roster. Use all
 // owned legal reprints, without requiring Base Set. Preserve explicit
 // manual copies and earlier Special Energy payoff reservations.
 const doubleColorless=pool.filter(c=>synergy.doubleColorlessRoutes(c,main,selectedTypes).length)
   .sort((a,b)=>Number(b.name==='Double Colorless Energy')-Number(a.name==='Double Colorless Energy')||Number(b.setId===main.setId)-Number(a.setId===main.setId)||a.id.localeCompare(b.id));
 let doubleNeed=Math.max(0,2-cards.filter(id=>synergy.doubleColorlessRoutes(classic.cardById(id),main,selectedTypes).length).length);
 for(const c of doubleColorless){if(!doubleNeed)break;doubleNeed-=add(c,Math.min(doubleNeed,room(c)));}
 // Conditional alternatives share the same small acceleration budget. Never
 // reserve multiple comeback or temporary cards merely to fill that budget.
 const conditionalRoster=cards.map(classic.cardById).filter(Boolean);
 const conditionalRoute=c=>synergy.conditionalEnergyRoutes(c,main,selectedTypes,conditionalRoster)[0];
 const conditionalExisting=cards.map(classic.cardById).filter(c=>conditionalRoute(c));
 doubleNeed=Math.max(0,doubleNeed-conditionalExisting.length);
 const conditionalChoices=pool.map(c=>({c,route:conditionalRoute(c)})).filter(x=>x.route)
   .sort((a,b)=>b.route.priority-a.route.priority||a.c.id.localeCompare(b.c.id));
 let speculativeAdded=conditionalExisting.some(c=>conditionalRoute(c).limit===1&&conditionalRoute(c).priority<80);
 for(const {c,route} of conditionalChoices){
   if(!doubleNeed)break;
   const speculative=route.limit===1&&route.priority<80;
   if(speculative&&speculativeAdded)continue;
   const existingName=cards.filter(id=>classic.cardById(id)?.name===c.name).length;
   const n=add(c,Math.min(doubleNeed,room(c),Math.max(0,route.limit-existingName)));
   doubleNeed-=n;if(n&&speculative)speculativeAdded=true;
 }

 // Contextual strategy support: select rule-relevant cards before the generic
 // consistency backbone. A Stadium may be taken only if its Pokémon/Energy
 // requirements are satisfied by the completed core; no random dead Stadiums.
 const strategicTrainers=adaptiveSupport?[]:pool.filter(c=>c.kind==='trainer'&&trainerIsUseful(c)).map(c=>({card:c,score:cachedTrainerScore(c)}))
   .filter(r=>Number.isFinite(r.score)).sort((a,b)=>b.score-a.score||(a.card.id||'').localeCompare(b.card.id||''));
 let strategyAdds=0,stadiumsAdded=cards.filter(id=>classic.cardById(id)?.trainerType==='Stadium').length;
 if(!adaptiveSupport)for(const {card,score} of strategicTrainers){
   if(cards.length>=30||strategyAdds>=7)break;
   if(card.trainerType==='Stadium'&&stadiumsAdded>=1)continue;
   if(theme==='any'&&score<33)continue;
   if(theme!=='any'&&score<33)continue;
   const n=score>=70?2:1;
   const added=add(card,Math.min(n,room(card)));
   if(added){strategyAdds+=added;if(card.trainerType==='Stadium')stadiumsAdded+=added;}
 }
 // Start with a compact consistency backbone, rather than spending every
 // Trainer slot on Base Set before later sets are even considered.
 if(!adaptiveSupport)for(const [id,want] of [['base1-91',2],['base1-88',1],['base1-71',1],['base1-77',1],['base1-95',1],['base1-93',1]]){
   const card=classic.cardById(id);if(card&&scope.includes(card.setId))add(card,Math.min(want,room(card)));
 }
 const themedNames=new Set(cards.map(classic.cardById).filter(c=>c?.kind==='pokemon').map(c=>c.name));
 const themes=['Blaine','Brock','Erika','Giovanni','Koga','Lt. Surge','Misty','Sabrina'];
 const activeThemes=new Set(themes.filter(theme=>[...themedNames].some(name=>name.startsWith(`${theme}'s `))));
 const gymSupport=[
   ['gym2-116',82,null], // Master Ball: search
   ['gym1-111',80,null], // Good Manners: reliable Basics
   ['gym2-126',78,null], // Warp Point: switching
   ['gym1-118',73,null], // Secret Mission: hand selection
   ['gym1-122',65,null], // Energy Flow: recycle attachments
   ['gym2-124',91,'Fire'], // Fervor: Fire Energy from separate Energy Zone
   ['gym2-103',57,null], // Erika's Kindness: heal bulky Pokémon
   ['gym1-114',70,null], // Misty's Wrath: card draw
   ['gym1-106',102,'Brock'], // Brock's Training Method: named search
   ['gym1-109',90,'Erika'],
   ['gym1-117',90,'Sabrina'],
   ['gym2-108',90,'Misty'],
   ['gym2-105',85,'Giovanni'],
   ['gym2-107',83,'Lt. Surge'],
   ['gym2-115',84,'Koga'],
   ['gym2-17',100,'Blaine'],
   ['gym2-18',100,'Giovanni'],
   ['gym2-19',100,'Koga'],
   ['gym2-20',100,'Sabrina'],
   ['gym1-15',85,'Brock'],
   ['gym1-16',85,'Erika'],
   ['gym1-17',85,'Lt. Surge'],
   ['gym1-18',85,'Misty']
 ];
 let gymAdded=0;
 const supports=gymSupport.filter(([id,score,need])=>{
   const c=classic.cardById(id);if(!c||!scope.includes(c.setId)||!pool.includes(c)||!trainerIsUseful(c))return false;
   if(adaptiveSupport&&!need)return false;
   if(need==='Fire')return selectedTypes.includes('Fire');
   return !need||activeThemes.has(need);
 }).sort((a,b)=>b[1]-a[1]);
 for(const [id] of supports){if(cards.length>=30||gymAdded>=4)break;gymAdded+=add(classic.cardById(id),1);}
 if(!adaptiveSupport)for(const [id,want] of STAPLES){const card=classic.cardById(id);if(card&&scope.includes(card.setId)){const already=cards.filter(cid=>classicCardName(classic.cardById(cid)?.name)===classicCardName(card.name)).length;add(card,Math.min(Math.max(0,want-already),room(card)));}if(cards.length>=30)break;}
 // Special Energy must never be treated as generic 30-card filler. In the
 // hybrid rules Basic Darkness/Metal already comes from the Energy Zone;
 // their Special prints are only worthwhile if the *printed additional effect*
 // can work on at least one of this deck's Pokémon. A Fighting Sharpedo δ
 // does NOT gain the Darkness Energy +10 attack bonus, for example.
 const usefulFillerSpecialEnergy=card=>{
   if(!card?.specialEnergy)return false;
   const name=String(card.name||'');
   const pokemon=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
   const typeBonus=synergy.specialEnergyTypeBonus(card);
   if(typeBonus)return typeBonus.filler&&synergy.specialEnergyTypeBonusMet(card,pokemon);
   if(['Single Strike Energy','Rapid Strike Energy','Fusion Strike Energy','Impact Energy','Spiral Energy',"Team Rocket's Energy"].includes(name))return synergy.specialEnergyRecipientRequirement(card)&&synergy.specialEnergyRecipientMet(card,pokemon);
   if(name==='Darkness Energy')return pokemon.some(p=>(p.types||[]).includes('Darkness')||/^Dark\s/i.test(p.name||''));
   if(name==='Metal Energy')return pokemon.some(p=>(p.types||[]).includes('Metal'));
   if(name==='Shield Energy')return pokemon.some(p=>(p.types||[]).includes('Metal'));
   if(name==='Wonder Energy')return pokemon.some(p=>(p.types||[]).includes('Fairy'));
   if(name==='Dangerous Energy')return pokemon.some(p=>(p.types||[]).includes('Darkness'));
   if(name==='Flash Energy')return pokemon.some(p=>(p.types||[]).includes('Lightning'));
   if(name==='Dark Metal Energy')return pokemon.some(p=>
     (p.types||[]).some(t=>t==='Darkness'||t==='Metal')||
     (p.attacks||[]).some(a=>/[DM]/.test(String(a.cost||''))));
   if(name==='React Energy')return pokemon.some(p=>synergy.metadata(p).specialEnergyPayoffs.includes('react-energy'));
   if(name==='Plasma Energy')return pokemon.some(p=>p.teamPlasma||
     (p.attacks||[]).some(a=>/Plasma Energy attached|Plasma Gale/i.test(String(a.text||'')+' '+a.name)));
   if(name==='δ Rainbow Energy')return pokemon.some(p=>p.deltaSpecies===true);
   // Holon Energy is selected earlier using its real basic-Energy activation
   // conditions and printed on-Pokémon payoffs, not in this filler stage.
   if(/^Holon Energy (?:FF|GL|WP)$/.test(name))return false;
   // Unknown Special Energy is not generic filler in a separate Energy Zone.
   return false;
 };
 const usefulFillerCard=c=>c?.kind==='trainer'||
   (c?.specialEnergy&&usefulFillerSpecialEnergy(c)&&
    (!isDiscoveryEnergySupply(c,scope)||specialNeeds[c.id==='neo1-104'?'D':'M']>0));
 // Fallback through remaining owned Trainers first, then compatible Basics. This remains legal but avoids stranded evolutions.
 energyFillerPhase=true;
 const trainerPool=pool.filter(c=>usefulFillerCard(c));
 // Re-rank after EVERY addition: four of a generic draw Supporter are not
 // better than a balanced mix of search, switching, recovery and counterplay.
 // In particular the Supporter once-per-turn rule is factored into selection.
 let marginalSize=-1,marginalOthers=[],marginalRoles=new Map(),marginalSupporters=0,marginalHandSource=false,marginalSetup=null,marginalEndpointAccess=0,marginalEvolutionGroups=null,marginalEvolutionSearch=[],marginalTactical=null,marginalTacticalRoute=null,marginalRecovery=null;
 const setupProfiles=new Map();
 function setupFor(c){if(!setupProfiles.has(c))setupProfiles.set(c,trainerSetupProfile(c,selectedPokemon()));return setupProfiles.get(c);}
 function refreshMarginal(){if(marginalSize===cards.length)return;marginalSize=cards.length;
   marginalOthers=cards.map(classic.cardById).filter(c=>c?.kind==='trainer');marginalRoles=new Map();marginalSupporters=marginalOthers.filter(c=>c.trainerType==='Supporter').length;
   for(const c of marginalOthers)for(const role of (adaptiveSupport?supportProfile(c).roles:synergy.metadata(c).roles))marginalRoles.set(role,(marginalRoles.get(role)||0)+1);
   setupProfiles.clear();
   marginalSetup=adaptiveSupport?deckSetupProfile(cards.map(classic.cardById).filter(Boolean)):null;
   marginalTacticalRoute=attempt.competitiveCore?.cardId===main.id?attempt.competitiveCore:null;
   marginalTactical=marginalTacticalRoute?competitiveTrainerCoverage(marginalOthers,main,selectedPokemon(),marginalTacticalRoute):null;
   const recoveryGroups=marginalTacticalRoute&&(evolutionAccessGroups(mainLine,cards.map(classic.cardById).filter(Boolean))||[selectedPokemon().filter(c=>c.id===main.id)]);
   const recoveryCopies=recoveryGroups?Math.min(...recoveryGroups.map(g=>g.length)):0;
   marginalRecovery=recoveryCopies?{copies:recoveryCopies,credit:Math.min(1,marginalOthers.reduce((n,t)=>n+competitiveRecoveryUtility(t,mainLine,recoveryCopies),0))}:null;
   marginalEvolutionGroups=attempt.competitiveCore&&mainLine.length>1?evolutionAccessGroups(mainLine,cards.map(classic.cardById).filter(Boolean)):null;
   marginalEvolutionSearch=marginalEvolutionGroups?marginalEvolutionGroups.map(g=>marginalOthers.reduce((n,t)=>n+evolutionSearchQuality(t,g),0)):[];
   marginalEndpointAccess=featuredStrategy?.evolutionDepth>=2&&main.stage==='Stage 2'?marginalOthers.reduce((n,c)=>n+trainerSetupProfile(c,[main]).evolved,0):0;
   marginalHandSource=cards.some(id=>{const c=classic.cardById(id);return c?.kind==='pokemon'&&((c.deckMeta?.triggerDependencies||[]).includes('basic-energy-in-hand')||(c.abilities||[]).some(a=>/Basic Energy card from your hand/i.test(a.text||'')));});
 }
 function marginalTrainerScore(card){
   const base=card.kind==='trainer'?(adaptiveSupport?adaptiveScore(card):cachedTrainerScore(card)):
     (card.specialEnergy&&usefulFillerSpecialEnergy(card)?20:-Infinity);
   if(!Number.isFinite(base))return -Infinity;
   refreshMarginal();
   const repeats=marginalOthers.filter(c=>classicCardName(c.name)===classicCardName(card.name)).length;
   const roles=adaptiveSupport?supportProfile(card).roles:new Set(synergy.metadata(card).roles||[]);
   let penalty=repeats*(adaptiveSupport?25:34);
   if(card.trainerType==='Supporter'){
     const supporters=marginalSupporters;
     penalty+=Math.max(0,supporters-4)*12;
   }
   for(const role of ['draw','search','healing','energy','retreat','stall','disruption',...(adaptiveSupport?['damage','recovery']:[])]){
     if(!roles.has(role))continue;
     const otherRoleCount=marginalRoles.get(role)||0;
     const threshold=role==='draw'||role==='search'?(adaptiveSupport?3:5):role==='energy'?3:2;
     penalty+=Math.max(0,otherRoleCount-threshold)*(adaptiveSupport?15:9);
     if(adaptiveSupport&&otherRoleCount===0&&['draw','search','retreat','disruption'].includes(role))penalty-=12;
   }
   // Energy from the hybrid Zone is already available for ordinary turn
   // attachments. Hand-only Energy search is not the strongest generic filler.
   if(['Energy Search','Cilan',"Professor's Letter"].includes(card.name)&&
      !marginalHandSource)penalty+=23;
   if(card.trainerType==='AttachedTrainer'||card.trainerType==='Tool')penalty+=8;
   if((contextualCompetitive||variedRandomSupport&&!basicOnly&&!options.opponentDeckDifficulty)&&selectedTypes.length===1)penalty+=surplusSupplyPenalty(card,marginalOthers,selectedTypes[0]);
   if(adaptiveSupport&&card.kind==='trainer'){
     const p=setupFor(card);
     // Early draw and Basic access are different from late evolution access.
     // Bounded marginal rewards: no mandatory quota or replacement of packages.
     const drawNeed=Math.max(0,2.5-marginalSetup.draw)/2.5;
     const basicNeed=Math.max(0,1.5-marginalSetup.basic)/1.5;
     const evolvedNeed=Math.max(0,1-marginalSetup.evolved);
     // Once early setup is reasonably supplied, a Stage 2 core needs access
     // to its actual endpoint, not generic search that only finds a partner.
     penalty-=Math.max(p.draw*28*drawNeed,p.basic*34*basicNeed,p.evolved*8*evolvedNeed,featuredEvolutionSearchBonus(card,main,featuredStrategy,marginalSetup,marginalEndpointAccess));
     if(marginalEvolutionGroups){
       // Prefer a real search for the thinnest stage; diminishing returns
       // keep this small and avoid displacing essential Energy packages.
       const access=Math.max(...marginalEvolutionGroups.map((g,i)=>evolutionSearchQuality(card,g)*Math.max(0,2-marginalEvolutionSearch[i])/2*Math.min(1,2/g.length)));
       penalty-=8*access;
     }
     if(marginalRecovery)penalty-=5*Math.min(1-marginalRecovery.credit,competitiveRecoveryUtility(card,mainLine,marginalRecovery.copies));
     if(marginalTactical){
       const utility=competitiveTrainerUtility(card,main,selectedPokemon(),marginalTacticalRoute);
       const after=Object.fromEntries(Object.keys(marginalTactical).map(k=>[k,marginalTactical[k]+utility[k]]));
       // Reward new coverage, not duplicate copies of a saturated role.
       // Small preference only; required engines and early setup stay ahead.
       penalty-=Math.min(10,3*(competitiveTrainerCoverageScore(after)-competitiveTrainerCoverageScore(marginalTactical)));
     }
     if(roles.has('draw')&&p.draw>0&&p.draw<0.5)penalty+=10*drawNeed;
     if(roles.has('search')&&p.evolved>0&&!p.basic)penalty+=8*basicNeed;
   }
   return base-penalty;
 }
 // Broad automatic Balanced evolution builds: reserve a small amount of
 // opening-board resilience before generic filler, never remove a reserved
 // engine card or introduce an unrelated Basic. Narrow inventories and
 // manually focused/saved decks keep their previous construction path.
 if(adaptiveSupport&&theme==='any'&&!focus&&!existing.length&&!basicOnly&&mainLine.length>=2){
   const basics=()=>cards.map(classic.cardById).filter(openingBasic);
   const candidates=[...new Set(basics())].filter(c=>canFitEnergy(c)&&!babyEvolutionTargets(c).length);
   const target=7;
   for(let added=0;added<3&&basics().length<target&&pokemonCount()<16&&cards.length<30;added++){
     const ranked=candidates.filter(c=>room(c)>0).sort((a,b)=>{
       const copies=c=>nameCounts.get(classicCardName(c.name))||0;
       const children=c=>cards.map(classic.cardById).filter(p=>p?.kind==='pokemon'&&p.evolvesFrom&&parentKeys(c.name).includes(classicCardName(p.evolvesFrom))).length;
       const score=c=>standaloneScore(c)+20*Math.max(0,children(c)+1-copies(c));
       return score(b)-score(a)||a.id.localeCompare(b.id);
     });
     if(!ranked.length)break;
     // Redistribute only redundant third copies of the featured evolution
     // line, retaining two of every affected stage. Preserve all Trainers.
     const excess=mainLine.slice(1).find(c=>c.kind==='pokemon'&&(counts.get(c.id)||0)>2);
     if(!excess&&cards.length>=24&&!expertSetupRetry)break;
     if(!ranked.some(c=>add(c,1,true)))break;
     if(excess){
       cards.splice(cards.lastIndexOf(excess.id),1);
       counts.set(excess.id,counts.get(excess.id)-1);
       const name=classicCardName(excess.name);nameCounts.set(name,nameCounts.get(name)-1);
       draftCacheSize=-1;supportCoreKey='';
     }
   }
 }
 // Narrow automatic Beginner pools can otherwise produce four copies of
 // a single Basic and 26 Trainers. Reserve at most two independent playable
 // Basics before generic Trainer filler; no hard minimum for sparse pools.
 // Keep explicit rarity/theme/focus and existing-card restrictions intact.
 if(options.opponentDeckDifficulty==='Beginner'&&scope.length<20&&basicOnly&&theme==='any'&&rarityFocus==='any'&&!focus&&!existing.length){
   const basics=()=>cards.map(classic.cardById).filter(openingBasic);
   if(basics().length<6){
     const backup=pokemonPool.filter(c=>openingBasic(c)&&c.name!==main.name&&room(c)>0&&canFitEnergy(c)&&!babyEvolutionTargets(c).length&&
       effectiveTypes(c).some(t=>mainEffectiveTypes.includes(t))&&earlyBackupAttack(c,plannedEnergy)).sort((a,b)=>standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
     let reserved=0;for(const c of backup){if(reserved>=2||basics().length>=6||cards.length>=30)break;reserved+=add(c,Math.min(2-reserved,6-basics().length,room(c)));}
   }
 }
 // Reserve a real roster before generic Trainer filler consumes every slot.
 if(restrictedRosterPolicy(options)){
   const basics=()=>cards.map(classic.cardById).filter(openingBasic).length;
   const families=[mainLine,...endpoints.filter(c=>canFitEnergy(c)).map(c=>familyLine(c,evolutionPool))];
   for(const line of families){
     if(pokemonCount()>=10&&basics()>=5)break;
     if(!line.length||line.some(c=>c.kind!=='pokemon'||!canFitEnergy(c)||room(c)<1)||cards.length+line.length>26||pokemonCount()+line.length>14)continue;
     if(line.length===1&&!earlyBackupAttack(line[0],plannedEnergy))continue;
     addLine(line,1);
   }
   const backups=pokemonPool.filter(c=>openingBasic(c)&&canFitEnergy(c)&&!babyEvolutionTargets(c).length&&earlyBackupAttack(c,plannedEnergy)).sort((a,b)=>standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
   while((pokemonCount()<10||basics()<5)&&cards.length<26&&pokemonCount()<14){
     if(!backups.some(c=>room(c)>0&&addLine([c],1)))break;
   }
   // A tiny pool may already have maxed out the only Basic name (including
   // its reprints). Deepen complete, already-owned evolution lines to the
   // minimum roster only, without adding more evolutions than their parents.
   // This avoids rejecting a viable 4-4 family just because the backup phase
   // cannot add a fifth Basic or reserve another full line.
   for(const line of families){
     if(pokemonCount()>=8||basics()<4||cards.length>=26)break;
     if(line.length<2||line.some(c=>c.kind!=='pokemon'||!cards.includes(c.id)||!canFitEnergy(c)))continue;
     for(let i=1;i<line.length&&pokemonCount()<8&&cards.length<26;i++){
       const c=line[i],parent=line[i-1];
       if(c.evolvesFrom&&parentKeys(parent.name).includes(classicCardName(c.evolvesFrom))&&
          (counts.get(parent.id)||0)>(nameCounts.get(classicCardName(c.name))||0)&&room(c)>0){
         add(c,1,true);
       }
     }
   }
 }
 // Count playable Trainer names, not print variants or Fossil prerequisites.
 // A full catalogue can still produce a tight core after its real physical
 // Energy packages. Prefer distinct useful support over filler Energy or
 // repeat copies when the remaining slots cannot otherwise reach the goal.
 const distinctUsefulTrainers=ids=>new Set(ids.map(classic.cardById).filter(c=>c?.kind==='trainer'&&!isEvolutionFossil(c)&&Number.isFinite(cachedTrainerScore(c))).map(c=>classicCardName(c.name)));
 function fillTrainerSlots(){
   const blocked=new Set();
   while(cards.length<30){
     const stadiums=cards.filter(id=>classic.cardById(id)?.trainerType==='Stadium');
     const ranked=trainerPool.filter(c=>!blocked.has(c.id)&&room(c)>0&&
       stadiumFits(c,stadiums)&&
       (!c.specialEnergy||usefulFillerSpecialEnergy(c))&&
       (c.kind!=='trainer'||trainerIsUseful(c))).map(card=>({card,score:marginalTrainerScore(card)}))
       .filter(x=>Number.isFinite(x.score)).sort((a,b)=>b.score-a.score||a.card.id.localeCompare(b.card.id));
     if(!ranked.length)break;
     let choice=ranked[0].card;
     if(variedRandomSupport){
       // Preserve marginal role/setup rewards and only explore a bounded
       // score neighbourhood. A reprint of a Trainer cannot buy more odds.
       const eligible=ranked.filter(x=>x.score>=ranked[0].score-24);
       const early=eligible.filter(({card})=>card.kind==='trainer'&&Math.max(setupFor(card).draw,setupFor(card).basic)>=.65);
       const choices=marginalSetup.reliableEarlySlots<2&&early.length?early:eligible;
       const band=distinctRandomBand(choices,x=>classicCardName(x.card.name),16);
       if(band.length)choice=band[Math.floor(random()*band.length)].card;
     }
     if(variedTrainerPlan){
       const names=distinctUsefulTrainers(cards),deficit=distinctTrainerGoal-names.size;
       if(deficit>0&&(compactTrainerCore||30-cards.length<=deficit+1)){
         const next=ranked.find(({card})=>card.kind==='trainer'&&!isEvolutionFossil(card)&&!names.has(classicCardName(card.name)));
         if(next)choice=next.card;
       }
     }
     // Reserve the first few *available filler* slots for real setup access.
     // Required engine packages are already present; never delete them.
     if(expertSetupRetry&&marginalSetup.reliableEarlySlots<3){
       const early=ranked.find(({card})=>card.kind==='trainer'&&Math.max(setupFor(card).draw,setupFor(card).basic)>=.65);
       if(early)choice=early.card;
     }
     if(!add(choice,1))blocked.add(choice.id);
   }
 }
 fillTrainerSlots();
 const cohesiveBasic=c=>{
  if(defenseAnchor&&!defensiveTheme(c)&&!cards.some(id=>defensiveTheme(classic.cardById(id))&&familyLine(classic.cardById(id),evolutionPool).some(p=>p.id===c.id)))return false;
  if((strictStatus||strictDenial||strictExhaustion||strictCopy)&&!directTheme(c)&&!cards.some(id=>directTheme(classic.cardById(id))&&familyLine(classic.cardById(id),evolutionPool).some(p=>p.id===c.id)))return false;
  if(options._allowSecondType===true&&!requestedEnergy.length)return true;
  return effectiveTypes(c).some(t=>t==='Colorless'||effectiveTypes(main).includes(t)||selectedTypes.includes(t));
 };
 // Restriction-specific roster expansion. Use the established core, complete
 // compatible lines and independent, payable Basic attackers. Do not add
 // arbitrary off-type cards or bypass dependency/copy/ownership checks.
 if(composition&&theme==='any'&&cards.length<30){
   const target=Math.min(composition.maxPokemon??30,pokemonCount()+30-cards.length);
   const goal=Math.min(target,Math.max(minimumPokemon,composition.maxTrainers!==undefined?30-composition.maxTrainers-Math.max(composition.minSpecialEnergy??0,cards.filter(id=>classic.cardById(id)?.kind==='energy').length):0));
   autoPokemonCap=Math.max(autoPokemonCap,goal);
   const supportValue=c=>{
     const a=(c.abilities||[]).map(x=>String(x.text||x.description||'')).join(' ');
     return Math.min(30,Number(/draw|search your deck/i.test(a))*15+Number(/heal|switch|attach.*energy/i.test(a))*15);
   };
   // When Trainers are capped, deepen playable families before introducing
   // new attackers. Top up whole levels (e.g. 4/3/3 -> 4/4/4), while
   // respecting owned copies, copy-name limits and composition room.
   const deepRoster=(composition.maxTrainers??30)<=15||(composition.minPokemon??0)>=16;
   function deepen(line){
     if(!deepRoster||line.length<2||line.some(c=>c.kind!=='pokemon'||!cards.includes(c.id)||!canFitEnergy(c)))return;
     for(let depth=2;depth<=4;depth++){
       const missing=line.filter(c=>(counts.get(c.id)||0)<depth);
       if(!missing.length)continue;
       if(missing.some(c=>room(c)<1)||pokemonCount()+missing.length>goal||cards.length+missing.length>30||!fitsComposition(missing))break;
       // Each member is already present with its dependency package; do not
       // introduce new dependencies or consume extra Trainer slots here.
       for(const c of missing)add(c,1,true);
     }
   }
   if(deepRoster&&!basicOnly){
     const present=()=>[...new Set(cards)].map(classic.cardById).filter(c=>c?.kind==='pokemon');
     const chosen=[mainLine,...present().filter(c=>c.stage!=='Basic').map(c=>familyLine(c,evolutionPool))];
     for(const line of chosen)deepen(line);
   }
   const families=basicOnly?[]:endpoints.filter(c=>canFitEnergy(c)&&familyLine(c,evolutionPool).length>1&&familyLine(c,evolutionPool).every(p=>p.kind==='pokemon'&&canFitEnergy(p))&&familyRoot(c,evolutionPool)!==mainRoot)
     .sort((a,b)=>pokemonScore(b,evolutionPool)+supportValue(b)-pokemonScore(a,evolutionPool)-supportValue(a)||a.id.localeCompare(b.id));
   for(const endpoint of families){
     if(pokemonCount()>=goal)break;
     const line=familyLine(endpoint,evolutionPool);
     if(line.length>goal-pokemonCount()||!fitsComposition(line))continue;
     addLine(line,1);
     deepen(line);
   }
   const basics=pokemonPool.filter(c=>openingBasic(c)&&canFitEnergy(c)&&cohesiveBasic(c)&&!babyEvolutionTargets(c).length&&earlyBackupAttack(c,plannedEnergy))
     .sort((a,b)=>standaloneScore(b)+supportValue(b)-standaloneScore(a)-supportValue(a)||a.id.localeCompare(b.id));
   while(cards.length<30&&pokemonCount()<goal){
     const ranked=basics.filter(c=>room(c)>0).sort((a,b)=>(nameCounts.get(classicCardName(a.name))||0)-(nameCounts.get(classicCardName(b.name))||0)||standaloneScore(b)+supportValue(b)-standaloneScore(a)-supportValue(a)||a.id.localeCompare(b.id));
     if(!ranked.some(c=>add(c,1)))break;
   }
 }
 const fallbackBasics=pokemonPool.filter(c=>c.stage==='Basic'&&canFitEnergy(c)&&cohesiveBasic(c)&&
   (basicOnly||familyRoot(c,evolutionPool)===mainRoot||!hasKnownEvolutionInEra(c))).sort((a,b)=>Number(matchesRarity(b,rarityFocus,basicOnly))-Number(matchesRarity(a,rarityFocus,basicOnly))||standaloneScore(b)-standaloneScore(a));
 for(const c of fallbackBasics){while(cards.length<30&&pokemonCount()<18&&room(c)>0&&canFitEnergy(c)){if(!add(c,1))break;}if(cards.length>=30)break;}
 if(cards.length<30&&!requestedEnergy.length){for(const c of pokemonPool.filter(c=>c.stage==='Basic').sort((a,b)=>Number(matchesRarity(b,rarityFocus,basicOnly))-Number(matchesRarity(a,rarityFocus,basicOnly)))){if(!canFitEnergy(c)||!cohesiveBasic(c)||(!basicOnly&&familyRoot(c,evolutionPool)!==mainRoot&&hasKnownEvolutionInEra(c)))continue;while(cards.length<30&&pokemonCount()<18&&room(c)>0){if(!add(c,1))break;}if(cards.length>=30)break;}}
 // A single newly integrated set can have abundant compatible Pokémon but
 // very few verified Trainers. Give cohesive Basics room before raising the
 // automatic Trainer cap to four; otherwise three unrelated Trainer names
 // become compulsory four-copy packages in every generated deck. This applies
 // only to sparse, single-set pools and never overrides manual card choices.
 if(cards.length<30&&scope.length===1&&new Set(pool.filter(c=>c.kind==='trainer'&&trainerIsUseful(c)).map(c=>classicCardName(c.name))).size<=4){
   autoPokemonCap=Math.max(autoPokemonCap,22);
   // Prefer coherent affordable Basics already in the selected Energy plan.
   // They can provide backup Active Pokémon instead of a mandatory fourth
   // copy of every unrelated Trainer in a small verified set catalogue.
   const rescueBasics=pokemonPool.filter(c=>c.stage==='Basic'&&canFitEnergy(c)&&cohesiveBasic(c))
     .sort((a,b)=>standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
   for(const basic of rescueBasics){
     while(cards.length<30&&pokemonCount()<22&&room(basic)>0&&canFitEnergy(basic)){
       if(!add(basic,1))break;
     }
     if(cards.length>=30||pokemonCount()>=22)break;
   }
 }
 // Try a third copy only after diversifying trainers and choosing compatible
 // Pokémon. Some eras have very narrow trainer pools; retain legal recovery.
 if(cards.length<30){autoTrainerCap=3;fillTrainerSlots();}
 // Small verified Trainer pools (Gallery or initial expansion packet): before
 // forcing a fourth copy of unrelated Trainers, fill with complete compatible families.
 if(cards.length<30&&scope.length===1&&['swsh9tg','swsh10'].includes(scope[0])){
   const families=endpoints.filter(c=>canFitEnergy(c)&&familyLine(c,evolutionPool).length===2)
     .sort((a,b)=>Number(familyRoot(b,evolutionPool)===mainRoot)-Number(familyRoot(a,evolutionPool)===mainRoot)||pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool));
   for(const endpoint of families){const line=familyLine(endpoint,evolutionPool);const repeats=Math.min(Math.floor((30-cards.length)/line.length),Math.floor((18-pokemonCount())/line.length),...line.map(member=>room(member)));if(repeats>0)addLine(line,repeats);if(cards.length>=30||pokemonCount()>=18)break;}
   for(const basic of pokemonPool.filter(c=>c.stage==='Basic'&&canFitEnergy(c)&&cohesiveBasic(c)&&!hasKnownEvolutionInEra(c)).sort((a,b)=>standaloneScore(b)-standaloneScore(a))){while(cards.length<30&&pokemonCount()<18&&room(basic)>0)if(!add(basic,1))break;}
 }
 if(cards.length<30){autoTrainerCap=4;fillTrainerSlots();}
 // Final conservative fill: respect the planned mono/explicit dual Energy profile;
 // only the sparse-inventory rescue is allowed a second otherwise unrequested type.
 if(cards.length<30){for(const c of pool.filter(c=>(usefulFillerCard(c)||c.stage==='Basic')&&trainerIsUseful(c))){while(cards.length<30&&room(c)>0){const trial=[...cards,c.id],profile=decks.analyzeDeck(trial).recommendedEnergyTypes;if(options._allowSecondType===true&&!requestedEnergy.length?profile.length>2:!profile.every(t=>plannedEnergy.includes(t)))break;if(!add(c,1))break;}if(cards.length>=30)break;}}
 // Sparse single-set pools (including partially integrated Steam Siege) may
 // print several Trainers but have only a few that are actually useful for the
 // current deck. Count distinct usable Trainer names, not alternate-art prints: otherwise
 // an authentic 30-card deck cannot meet the normal 18-Pokémon soft cap and
 // the mandatory all-set build quality gate fails. Never inject dead Trainers.
 // Keep the relaxation limited to this single-set emergency; multi-era decks
 // and explicitly retained cards keep the normal composition rules.
 if(cards.length<30&&scope.length===1&&new Set(pool.filter(c=>c.kind==='trainer'&&trainerIsUseful(c)).map(c=>classicCardName(c.name))).size<=4){
   autoPokemonCap=30;
   // Add complete affordable Stage-1 families before loose Basics. This
   // rescues Team Rocket without stuffing isolated Dratini or Diglett into
   // a deck that has no path to its printed final evolution.
   const spareFamilies=endpoints.filter(c=>
     familyRoot(c,evolutionPool)!==mainRoot&&familyLine(c,evolutionPool).length===2&&canFitEnergy(c))
     .sort((a,b)=>Number(effectiveTypes(b).some(t=>effectiveTypes(main).includes(t)))-
       Number(effectiveTypes(a).some(t=>effectiveTypes(main).includes(t)))||
       pokemonScore(b,evolutionPool)-pokemonScore(a,evolutionPool)||a.id.localeCompare(b.id));
   for(const endpoint of spareFamilies){
     const line=familyLine(endpoint,evolutionPool);
     if(line.some(member=>room(member)<1)||line.length>30-cards.length)continue;
     const repeats=Math.min(2,Math.floor((30-cards.length)/line.length),...line.map(member=>room(member)));
     if(repeats>0)addLine(line,repeats);
     if(cards.length>=30)break;
   }
   const fallbackRoots=pokemonPool.filter(c=>c.stage==='Basic'&&canFitEnergy(c)&&cohesiveBasic(c))
      .sort((a,b)=>Number(familyRoot(b,evolutionPool)===mainRoot)-Number(familyRoot(a,evolutionPool)===mainRoot)||
        standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
   for(const basic of fallbackRoots){
     if(!basicOnly&&familyRoot(basic,evolutionPool)!==mainRoot&&hasKnownEvolutionInEra(basic))continue;
     while(cards.length<30&&room(basic)>0){if(!add(basic,1))break;}
     if(cards.length>=30)break;
   }
 }
 // A Stadium-heavy single-set pool may appear to have ample Trainers, but
 // only one Stadium name can coexist in the draft. After normal support is
 // exhausted, allow up to four extra independent, payable Basic Pokémon
 // rather than fail a focused deck or insert mutually exclusive/dead Trainers.
 // Keep the actual Energy plan, ownership, name limits and all dependency gates.
 if(cards.length<30&&scope.length===1&&theme==='any'&&rarityFocus==='any'&&focus&&!existing.length){
   const usable=pool.filter(c=>c.kind==='trainer'&&!isEvolutionFossil(c)&&trainerIsUseful(c)&&Number.isFinite(cachedTrainerScore(c)));
   const nonStadiumNames=new Set(usable.filter(c=>c.trainerType!=='Stadium').map(c=>classicCardName(c.name)));
   const stadiumNames=new Set(usable.filter(c=>c.trainerType==='Stadium').map(c=>classicCardName(c.name)));
   if(stadiumNames.size>1&&nonStadiumNames.size+1<=4){
     autoPokemonCap=Math.max(autoPokemonCap,22);
     const rescue=fallbackBasics.filter(c=>openingBasic(c)&&!babyEvolutionTargets(c).length&&
       (c.attacks||[]).some(a=>[...String(a.cost||'')].every(sym=>sym==='C'||plannedEnergy.includes(CODE_TO_TYPE[sym]))));
     while(cards.length<30&&pokemonCount()<autoPokemonCap){
       const ranked=rescue.filter(c=>room(c)>0&&canFitEnergy(c)&&cohesiveBasic(c))
         .sort((a,b)=>(nameCounts.get(classicCardName(a.name))||0)-(nameCounts.get(classicCardName(b.name))||0)||standaloneScore(b)-standaloneScore(a)||a.id.localeCompare(b.id));
       if(!ranked.some(c=>add(c,1)))break;
     }
   }
 }
 if(cards.length!==30){
   // An exact-size starter inventory has no selection freedom. Return its
   // legal Basic + unconditional Colorless Energy deck rather than failing
   // because the ordinary competitive Pokemon cap requires missing Trainers.
   // Never relax explicit themes, focus, type, rarity or ownership constraints.
   if(theme==='any'&&!focus&&!requested.length&&rarityFocus==='any'&&!existing.length&&
      pool.every(c=>c.kind==='pokemon'?c.stage==='Basic'&&!babyEvolutionTargets(c).length&&!(synergy.metadata(c).requiredPartnerNames||[]).length&&!(synergy.metadata(c).requiredTrainerNames||[]).length:
        c.specialEnergy&&c.effect?.type==='specialEnergy'&&Object.keys(c.effect).every(k=>['type','provides'].includes(k))&&Object.keys(c.effect.provides||{}).length===1&&Number(c.effect.provides.Colorless)>0)){
     const all=pool.flatMap(c=>Array(Math.min(4,Number(owned.get(c.id)||0))).fill(c.id));
     if(all.length===30&&decks.validateDraft(all,rows,{requireFull:true}).ok){
       const energy=decks.analyzeDeck(all).recommendedEnergyTypes;
       if(energy.length<=2&&pool.filter(c=>c.kind==='pokemon').every(c=>(c.attacks||[]).some(a=>[...String(a.cost||'')].every(sym=>sym==='C'||energy.includes(CODE_TO_TYPE[sym]))))){
         const featured=pool.filter(c=>c.kind==='pokemon').sort((a,b)=>standaloneScore(b)-standaloneScore(a))[0];
         const plan=synergy.report(all.map(classic.cardById),energy,theme);
         return {ok:true,cards:all,energyTypes:energy,errors:[],warnings:[{message:'Exact-size starter inventory: no room to optimize card selection. Collect more compatible Trainers and Pokémon for a stronger engine.'}],plan,style,archetypeKey:archetypeKey(featured),focusCardId:featured.id,strategy:`${style==='random'?'Random featured':'Competitive'} · ${energy.join(' / ')} · ${featured.name} core · limited starter inventory`};
       }
     }
   }
   if(!(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)){
   const xy1Recovery=rescueXY1Deck(rows,{...options,sets:scope});
   if(xy1Recovery?.ok)return xy1Recovery;
   const xy2Recovery=rescueXY2Deck(rows,{...options,sets:scope});
   if(xy2Recovery?.ok)return xy2Recovery;
   const bw11Recovery=rescueBW11Deck(rows,{...options,sets:scope});
   if(bw11Recovery?.ok)return bw11Recovery;
   const bw10Recovery=rescueBW10Deck(rows,{...options,sets:scope});
   if(bw10Recovery)return bw10Recovery;
   }
   // Sparse themed pools can choose an awkward first core that leaves too few
   // compatible fillers. Retry distinct archetypes rather than handing back an
   // incomplete deck when other owned families could form a legal deck.
   const depth=Number(options._retryDepth||0);
   if(!focus&&depth<6&&!(strictStatus||strictSpread||strictDenial||strictExhaustion||strictCopy)){
     const next=buildDeck(rows,{...options,_retryDepth:depth+1,randomSeed:Number(options.randomSeed||1)+9973*(depth+1),excludeArchetypes:[...excluded,archetypeKey(featured||main)]});
     if(next.ok)return next;
   }
   // Reconsider this same core with an explicit single-type plan before
   // giving up on it. A random build must not needlessly rescue a perfectly
   // playable mono-Fighting Golem ex using a Grass Volbeat.
   if(depth===0&&!focus&&!requestedEnergy.length&&!options._allowSecondType&&lineEnergy.length===1){
     const sameCore=buildDeck(rows,{...options,focusCardId:main.id,types:[lineEnergy[0]],excludeArchetypes:[],_retryDepth:6});
     if(sameCore.ok)return sameCore;
   }
   // Favour mono-Energy in all normal builds. For a tiny collection that
   // literally cannot complete 30 cards with any mono core, permit a two-type
   // rescue as a last resort rather than failing to build a legal deck.
   // Never override a user-selected Energy type to do this.
   if(depth===0&&!focus&&!requestedEnergy.length&&!options._allowSecondType){
     const rescue=buildDeck(rows,{...options,_allowSecondType:true,_retryDepth:0});
     if(rescue.ok)return rescue;
   }
   // A named, colorless-cost core in a single expansion (Fossil Aerodactyl)
   // may need a second compatible Energy type to reach a legal 30-card deck.
   // Never override a type explicitly selected by the user.
   const retain=options.retainPartialDraft===true&&!!options.focusCardId&&!options._compositionRules;
   let partialDraft=null;
   const consider=partial=>{if(retain&&validPullPartial(partial,rows,options.focusCardId)&&(!partialDraft||partial.cards.length>partialDraft.cards.length))partialDraft={cards:partial.cards.slice(),energyTypes:partial.energyTypes.slice()};};
   if(retain)consider({cards,energyTypes:selectedTypes});
   if(focus&&!requestedEnergy.length&&!options._allowSecondType){
     for(const candidate of decks.ENERGY_TYPES){
       if(selectedTypes.includes(candidate))continue;
       const rescue=buildDeck(rows,{...options,types:[...selectedTypes,candidate],allowMixedEnergy:true,
         _allowSecondType:true,_retryDepth:6});
       if(rescue.ok)return rescue;
       if(retain)consider(rescue.partialDraft);
     }
   }
   const failure=fail(`Could only assemble ${partialDraft?.cards.length??cards.length}/30 compatible owned cards. Add more Classic TCG cards or widen the Energy type filter.`);
   return partialDraft?{...failure,partialDraft}:failure;
 }
 // A Baby Evolution target is a necessary deck-building dependency,
 // irrespective of whether its printed attack can be used alone.
 const unpairedBaby=cards.map(classic.cardById).find(c=>babyEvolutionTargets(c).length&&!hasBabyPartner(c));
 if(unpairedBaby)return fail(`${unpairedBaby.name} was included without a playable Baby Evolution partner.`);
 const orphanFossil=cards.map(classic.cardById).find(c=>isEvolutionFossil(c)&&!fossilEvolutionInDeck(c,cards));
 if(orphanFossil)return fail(`${orphanFossil.name} was included without a matching Fossil Pokémon evolution in this deck.`);
 const orphanFossilSupport=cards.map(classic.cardById).find(c=>isFossilSupport(c)&&!anyFossilEvolutionInDeck(cards));
 if(orphanFossilSupport)return fail(`${orphanFossilSupport.name} was included without a Fossil evolution line in this deck.`);
 if(cards.includes('dp6-143')&&!['dp6-140','dp6-146'].every(id=>cards.includes(id)))
   return fail('Mesprit LV.X Supreme Blast requires complete Azelf LV.X and Uxie LV.X lines.');
 // Shedinja cannot open or be normally Benched. Include a single copy only
 // alongside its exact Cast-off Shell partner; its attack is Colorless.
 if(!basicOnly&&scope.includes('swsh4')&&cards.includes('swsh4-14')&&!cards.includes('swsh4-66')&&Number(owned.get('swsh4-66')||0)>0){
   const replace=cards.findIndex(id=>cards.filter(x=>x===id).length>1&&classic.cardById(id)?.trainerType==='Item'&&!isEvolutionFossil(classic.cardById(id))&&!isFossilSupport(classic.cardById(id)));
   if(replace>=0)cards[replace]='swsh4-66';
 }
 if(strictStatus){
   const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),names=new Set(cards.map(id=>classic.cardById(id)?.name));
   const thematic=mons.filter(c=>directTheme(c)||complementaryTheme(c)),parents=new Set(thematic.flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
   const unrelated=mons.filter(c=>!directTheme(c)&&!complementaryTheme(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage));
   if(unrelated.length)return fail(`Cannot complete a coherent ${theme} deck: unrelated Pokémon ${[...new Set(unrelated.map(c=>c.name))].join(', ')}.`);
   if(mons.some(complementaryTheme)&&!synergy.statusPressureSource(cards.map(classic.cardById),theme))return fail(`Missing actual ${theme} source for retreat-control support.`);
   const missing=thematic.flatMap(c=>synergy.metadata(c).requiredTrainerNames.filter(name=>!names.has(name)));
   if(missing.length)return fail(`Missing ${theme} engine support: ${[...new Set(missing)].join(', ')}.`);
 }
 if(strictSpread){
   const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),parents=new Set(mons.filter(directTheme).flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
   const unrelated=mons.filter(c=>!directTheme(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage));
   if(unrelated.length)return fail(`Cannot complete coherent spread deck: ${[...new Set(unrelated.map(c=>c.name))].join(', ')}.`);
   const spread=synergy.spreadReport(cards.map(classic.cardById),selectedTypes);
   if(!spread.routes.some(r=>r.role==='seed')||spread.missing.length)return fail('Cannot complete spread deck: missing compatible opposing-board damage source.');
 }
 if(strictDenial){
   const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),parents=new Set(mons.filter(directTheme).flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
   const unrelated=mons.filter(c=>!directTheme(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage));
   if(unrelated.length)return fail(`Cannot complete coherent Energy denial deck: ${[...new Set(unrelated.map(c=>c.name))].join(', ')}.`);
 }
 if(defenseAnchor){
   const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),parents=new Set(mons.filter(defensiveTheme).flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
   const unrelated=mons.filter(c=>!defensiveTheme(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage));
   if(unrelated.length)return fail(`Cannot complete coherent defensive deck: ${[...new Set(unrelated.map(c=>c.name))].join(', ')}.`);
 }
 if(missingSleepRecovery(cards))return sleepFailure();
 const legal=decks.validateDraft(cards,rows,{requireFull:true});if(!legal.ok)return {ok:false,cards,energyTypes:selectedTypes,errors:legal.errors,warnings:[],strategy:''};
 // If the normal core consumed too much room, rebuild it once with fewer
 // repeat Pokémon/partner copies. Re-run ALL dependency and eligibility
 // checks instead of deleting Special Energy or required Trainer packages
 // from the finished deck. Retain the original if the compact build fails
 // or changes the featured Pokémon. Sparse or narrowly useful pools are
 // not forced to meet an artificial Trainer quota.
 if(variedTrainerPlan&&!compactTrainerCore){
   const current=distinctUsefulTrainers(cards);
   const originalCards=cards.map(classic.cardById).filter(Boolean);
   const originalSetup=expertSetupPlan?deckSetupProfile(originalCards):null;
   const weakSetup=expertSetupPlan&&originalSetup.reliableEarlySlots<2;
   if(current.size<distinctTrainerGoal||weakSetup){
     const stadiums=cards.filter(id=>classic.cardById(id)?.trainerType==='Stadium');
     const alternatives=new Set(ownedTrainerPool.filter(c=>!current.has(classicCardName(c.name))&&room(c)>0&&trainerIsUseful(c)&&
       !(c.trainerType==='Stadium'&&stadiums.length&&!stadiums.includes(c.id))).map(c=>classicCardName(c.name)));
     if(current.size+alternatives.size>=distinctTrainerGoal||weakSetup){
       const compact=buildDeck(rows,{...options,_compactTrainerCore:true,_expertSetupRetry:weakSetup});
       if(compact.ok&&compact.focusCardId===(featured?.id||main.id)){
         const chosen=compact.cards.map(classic.cardById).filter(Boolean);
         const ctx=synergy.context(chosen,compact.energyTypes);
         const improved=new Set(chosen.filter(c=>c.kind==='trainer'&&!isEvolutionFossil(c)&&Number.isFinite(synergy.trainerScore(c,ctx))).map(c=>classicCardName(c.name)));
         const hasConsistency=chosen.some(c=>c.kind==='trainer'&&Number.isFinite(synergy.trainerScore(c,ctx))&&synergy.metadata(c).roles.some(role=>role==='search'||role==='draw'));
         const compactSetup=expertSetupPlan?deckSetupProfile(chosen):null;
         // A same-anchor compact retry is worthwhile only when it materially
         // improves setup, retaining natural opening redundancy. All original
         // builder legality and dependency gates ran in the retry.
         const setupGain=weakSetup&&compactSetup.reliableEarlySlots>=2&&compactSetup.reliableEarlySlots>originalSetup.reliableEarlySlots&&openingBoardProfile(chosen).basicSlots>=openingBoardProfile(originalCards).basicSlots;
         const diversityGain=improved.size>current.size&&hasConsistency&&(!weakSetup||setupGain);
         if((setupGain||diversityGain)&&!decks.analyzeDeck(compact.cards,compact.energyTypes).missingEnergyTypes.length)return compact;
       }
     }
   }
 }
 const analysis=decks.analyzeDeck(cards),conditionalDual=requestedEnergy.length===2&&requestedEnergy.every(type=>conditionalAttackTypes(main).includes(type)),
  energyTypes=(main.pokemonEx&&main.stage==='Stage 2')||stage2Beneficiary||conditionalPayoffTypes.some(t=>selectedTypes.includes(t))||requestedEnergy.length===1||conditionalDual||lineEnergy.length>=2?selectedTypes.slice(0,maxEnergyTypes):(allowMixedEnergy&&requestedEnergy.length===2?requestedEnergy:neededTypes().length?analysis.recommendedEnergyTypes.slice(0,2):selectedTypes.slice(0,maxEnergyTypes));
 const finalEnergy=explicit.length?[...new Set([...selectedTypes,...analysis.recommendedEnergyTypes])]:strictCopy?selectedTypes.slice(0,maxEnergyTypes):energyTypes.length?energyTypes:selectedTypes.slice(0,maxEnergyTypes);
 // Tiny Celebrations pools must never return an unpayable Energy plan.
 // Unfiltered builds may try an explicit pair; user filters stay unchanged.
 if(scope.length===1&&['cel25','cel25c'].includes(scope[0])&&decks.analyzeDeck(cards,finalEnergy).missingEnergyTypes.length){
   if(!requested.length){
     const types=decks.ENERGY_TYPES.filter(t=>pokemonPool.some(c=>attackTypes(c).includes(t)));
     const pairs=types.flatMap((t,i)=>types.slice(i+1).map(u=>[t,u]));
     const start=style==='random'?Math.floor(random()*pairs.length):0;
     for(let j=0;j<pairs.length;j++){
       const pair=pairs[(start+j)%pairs.length];
       const rescue=buildDeck(rows,{...options,types:pair,allowMixedEnergy:true});
       if(rescue.ok&&!decks.analyzeDeck(rescue.cards,rescue.energyTypes).missingEnergyTypes.length)return rescue;
     }
   }
   return fail('Celebrations needs a compatible Energy pair to fill this small card pool. Try different types or more sets.');
 }
 const zoneLabel=finalEnergy.join(' / ');
 const rosterTypes=[...new Set(cards.map(classic.cardById).filter(c=>c?.kind==='pokemon').flatMap(c=>c.types||[]))];
 const label=`Pokémon: ${rosterTypes.join(' / ')||'—'} · Basic Zone: ${zoneLabel}`;
 const finalContext=synergy.context(cards.map(classic.cardById).filter(Boolean),finalEnergy,theme,main);
 const invalidRestricted=cards.map(classic.cardById).filter(c=>c?.kind==='trainer'&&!existing.includes(c.id)&&(synergy.metadata(c).boardRequirement||synergy.metadata(c).ownerRequirement||synergy.metadata(c).trainerTargetRequirement||synergy.metadata(c).requiredZoneTypes.length||synergy.metadata(c).requiredRecipientTraits.length||synergy.trainerResourceRequirement(c))&&synergy.trainerScore(c,finalContext)===-Infinity);
 if(invalidRestricted.length)return fail(`No coherent final Energy/recipient plan for ${[...new Set(invalidRestricted.map(c=>c.name))].join(', ')}.`);
 const plan=synergy.report(cards.map(classic.cardById).filter(Boolean),finalEnergy,theme);
 plan.anchorId=main.id;
 plan.energyDemand=anchorDemand;
 if(theme==='attack-copy'){
   plan.attackCopy=synergy.copyReport(cards.map(classic.cardById),main,finalEnergy);
   if(strictCopy){
     const allowed=new Set([...mainLine.map(c=>c.id),...plan.attackCopy.routes.map(r=>r.cardId)]);
     if(!plan.attackCopy.routes.some(r=>copyDonorIds.has(r.cardId))||cards.some(id=>classic.cardById(id)?.kind==='pokemon'&&!allowed.has(id)))return fail('Cannot complete attack-copy deck with compatible final donors and Energy.');
     if(decks.analyzeDeck(cards,finalEnergy).missingEnergyTypes.length)return fail('Attack copy deck has unresolved Energy requirements.');
   }
 }
 if(['mill','hand-disruption'].includes(theme)){
   plan.exhaustion=synergy.exhaustionReport(cards.map(classic.cardById),finalEnergy,theme);
   if(strictExhaustion){
     const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),eligible=mons.filter(c=>plan.exhaustion.routes.some(r=>r.cardId===c.id)),parents=new Set(eligible.flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
     const refills=cards.map(classic.cardById).filter(c=>c?.kind==='trainer'&&synergy.metadata(c).exhaustionRoutes.some(r=>r.role==='resetHand'||theme==='mill'&&r.role==='recycleHand'));
     if(refills.length)return fail(`Cannot complete ${theme} deck without opposing hand refills.`);
     // Classic uses no-deck-out rules. Require at least one payable, printed
     // damaging attack; mill-only Pokémon cannot by themselves win by prizes.
     if(theme==='mill'&&!mons.some(c=>(c.attacks||[]).some(a=>Number(a.damage)>0&&!a.gxAttack&&!a.vstarPower&&[...String(a.cost||'')].every(k=>k==='C'||finalEnergy.includes(CODE_TO_TYPE[k])))))return fail('Mill requires a compatible damaging attack because Classic has no deck-out victory.');
     if(!eligible.some(c=>c.id===main.id)||!plan.exhaustion.attackRoutes.length||mons.some(c=>!eligible.includes(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage)))return fail(`Cannot complete coherent ${theme} deck with compatible final Energy and recurring attack pressure.`);
   }
 }
 if(theme==='energy-denial'){
   plan.denial=synergy.denialReport(cards.map(classic.cardById),finalEnergy);
   if(strictDenial){
     const mons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'),eligible=mons.filter(c=>plan.denial.routes.some(r=>r.cardId===c.id&&!r.specialOnly&&!r.restricted)),parents=new Set(eligible.flatMap(c=>familyLine(c,evolutionPool).slice(0,-1).map(p=>classicCardName(p.name)+'@'+p.stage)));
     if(!eligible.some(c=>c.id===main.id)||mons.some(c=>!eligible.includes(c)&&!parents.has(classicCardName(c.name)+'@'+c.stage)))return fail('Cannot complete Energy denial deck with compatible final Energy and Pokémon roles.');
   }
 }
 if(theme==='spread'){
   plan.spread=synergy.spreadReport(cards.map(classic.cardById).filter(Boolean),finalEnergy);
   if(strictSpread&&(!plan.spread.routes.some(r=>r.role==='seed')||plan.spread.missing.length||!plan.spread.routes.some(r=>r.cardId===main.id)))return fail('Cannot complete spread deck with a compatible final Energy plan.');
 }
 plan.knockoutSupport=[...new Set(cards)].map(classic.cardById).filter(Boolean).flatMap(c=>synergy.knockoutSupport(c,main).map(r=>({cardId:c.id,recipientId:main.id,...r})));
 plan.knockoutRoutes=[...new Set(cards)].map(classic.cardById).filter(Boolean).flatMap(c=>synergy.metadata(c).knockoutRoutes.map(r=>({cardId:c.id,...r})));
 plan.teamSupport=[...new Set(cards)].map(classic.cardById).filter(c=>c?.kind==='pokemon').flatMap(c=>synergy.teamSupport(c,main,mainLine).map(r=>({cardId:c.id,recipientId:main.id,...r})));
 if(defenseAnchor)plan.defensiveSupport=synergy.defensiveReport(cards.map(classic.cardById).filter(Boolean),defenseAnchor,finalEnergy);
 plan.trainerResourceEngines=[...new Set(cards)].map(classic.cardById).filter(c=>synergy.trainerResourceRequirement(c)).map(c=>synergy.trainerResourcePlan(c,finalContext)).filter(Boolean);
 plan.resourceEngines=enginePackages.filter(p=>cards.includes(p.accelerator)&&p.sources.some(id=>cards.includes(id))&&finalEnergy.includes(p.type));
 for(const pack of plan.resourceEngines){if(pack.benchOnly)plan.warnings.push(`${classic.cardById(pack.accelerator).name} accelerates on the Bench; switch the featured attacker into play after charging.`);}
 plan.discardEngines=discardPackages.filter(p=>cards.includes(p.anchor)&&cards.includes(p.accelerator)&&p.prerequisites.every(id=>cards.includes(id))&&p.sources.some(id=>cards.includes(id))&&p.outlets.some(id=>cards.includes(id))&&finalEnergy.includes(p.type));
 for(const pack of plan.discardEngines){if(pack.benchOnly)plan.warnings.push(`${classic.cardById(pack.accelerator).name} attaches from discard onto the Bench; charge the featured attacker there before switching.`);}
 plan.mobilitySupport=[...new Set(cards)].map(classic.cardById).filter(c=>c?.kind==='pokemon').flatMap(c=>synergy.mobilitySupport(c,main,[...plan.resourceEngines,...plan.discardEngines].some(p=>p.benchOnly)).map(r=>({cardId:c.id,recipientId:main.id,...r})));
 const finalNames=new Set(cards.map(id=>classic.cardById(id)?.name));
 const unresolvedAuto=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'&&!existing.includes(c.id)&&missingNamed(c).length);
 if(unresolvedAuto.length)return fail(`Incomplete automatic engine: ${[...new Set(unresolvedAuto.map(c=>c.name+': '+missingNamed(c).join(', ')))].join('; ')}.`);
 const finalMons=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon');
 const gatedMons=finalMons.filter(latePrizeGate);
 const earlyBackups=finalMons.filter(c=>earlyBackupAttack(c,finalEnergy));
 if(gatedMons.length&&!earlyBackups.length)return fail(`Missing compatible early attacker for ${[...new Set(gatedMons.map(c=>c.name))].join(', ')}; its attack is gated by opposing Prizes.`);
 for(const mon of mainLine.filter(specialRequired)){
   if(hasSpecialFor(mon))continue;
   if(pool.some(e=>Number.isFinite(synergy.generalSpecialEnergyScore(e,mon))))return fail(`Missing compatible physical Special Energy for ${mon.name}: unable to reserve the available payoff within the deck constraints.`);
   plan.warnings.push(`${mon.name}: no compatible owned physical Special Energy in the selected sets; the printed bonus cannot activate.`);
 }
 plan.earlyAttackSupport=[...new Set(earlyBackups.map(c=>c.id))].map(cardId=>({cardId,forIds:[...new Set(gatedMons.map(c=>c.id))]})).filter(p=>p.forIds.length);
 const orphanSpecial=cards.map(classic.cardById).filter(c=>c?.kind==='pokemon'&&!mainLine.some(p=>p.id===c.id)&&!existing.includes(c.id)&&specialRequired(c)&&!hasSpecialFor(c));
 if(orphanSpecial.length)return fail(`Missing compatible physical Special Energy for ${[...new Set(orphanSpecial.map(c=>c.name))].join(', ')}.`);
 plan.namedDependencies=Array.from(new Set(cards)).map(classic.cardById).filter(c=>c?.kind==='pokemon').flatMap(c=>{const m=synergy.metadata(c);return [...m.requiredPartnerNames,...m.requiredTrainerNames].map(name=>({cardId:c.id,name,ids:[...new Set(cards.filter(id=>classic.cardById(id)?.name===name))]}));});

 for(const id of new Set(cards)){const c=classic.cardById(id);if(c?.kind!=='pokemon')continue;const m=synergy.metadata(c);const missing=[...m.requiredPartnerNames,...m.requiredTrainerNames].filter(n=>!finalNames.has(n));if(missing.length)plan.warnings.push(`${c.name}: missing engine dependency ${missing.join(', ')}.`);}

 const notes=plan.warnings.map(message=>({message}));
 if(specialPayoffMons.length&&!cards.map(classic.cardById).some(payoffEnergy))notes.push({message:'This deck contains a Special Energy-dependent effect but no compatible Special Energy was added. Select additional owned sets containing usable Special Energy to activate it.'});
 for(const [,type] of xy5HandEnergyNeeds){
   const sourceAvailable=cards.some(id=>{const c=classic.cardById(id);return c?.kind==='trainer'&&
     (['bw1:energySearch','bw4:cilan','ex1:basicSearch1','ex1:basicSearch2','expedition:energySearch','ex9:trainer:79','ex15:77:trainer'].includes(c.effect?.rule)||c.name==='Energy Search');});
   if(!sourceAvailable)notes.push({message:`Primal Clash ${type} hand-Energy ability/attack has no Energy-to-hand Trainer in this deck. Zone attachments alone cannot provide a physical Energy card in hand; include an Energy Search, Cilan or compatible source from an owned set.`});
 }
 for(const [id,partners] of xy5SpiritLinks){
   if(partners.some(p=>cards.includes(p))&&!cards.includes(id))
     notes.push({message:`The ${classic.cardById(id)?.name||'Spirit Link'} is absent: this Mega/Primal Evolution will end your turn. Add the matching Tool if available.`});
 }
 if(revealedPhysicalEnergySupport&&!cards.some(id=>classic.cardById(id)?.kind==='energy'))
   notes.push({message:'Peal of Thunder looks at the real draw deck, not the Basic Energy Zone. No owned physical Energy was available in this deck, so its top-five reveal cannot attach Energy.'});
 return {ok:true,cards,energyTypes:finalEnergy,errors:[],warnings:notes,plan,style,archetypeKey:archetypeKey(featured||main),focusCardId:fossilFocus?.id||focus?.id||featured?.id||main.id,strategy:`${style==='random'?'Random featured':'Competitive'} · ${theme!=='any'?CLASSIC_THEMES.find(t=>t.id===theme).label+' · ':''}${rarityFocus!=='any'?RARITY_FOCUS.find(r=>r.id===rarityFocus).label+' · ':''}${basicOnly?'Basic-only · ':''}${label} · ${featured?featured.name+' featured · ':''}${archetypeName(main,evolutionPool)} core · ${pokemonCount()} Pokémon / ${30-pokemonCount()} Trainers & Special Energy`};
}
function buildDeckAsync(rows,options,control={}){return new Promise(resolve=>{setTimeout(()=>{if(control.isCancelled?.())return resolve(null);resolve(buildDeck(rows,options));},0);});}
return {buildDeck,sleepRecoveryRank,validPullPartial,competitiveZoneTurns,competitiveOpeningProfile,competitiveBackupQuality,competitiveRecoveryUtility,competitiveResilienceProfile,competitiveTrainerUtility,competitiveTrainerCoverage,competitiveTrainerCoverageScore,competitiveTrainerPlan,evolutionAccessProfile,competitiveEnergyAssistance,competitiveAttackRoutes,competitiveCoreShortlist,pureZoneSupplyAmount,surplusSupplyPenalty,handEngineSupplySlots,archetypeKey,selectionReport,featuredStrategyProfile,featuredEvolutionSearchBonus,distinctRandomBand,randomFeaturedChoice,featuredVariantKey,competitivePlanProfile,competitivePartnerProfile,openingBoardProfile,openingParentScore,trainerSetupRoutes,trainerSetupProfile,deckSetupProfile,rescueBW10Deck,rescueBW11Deck,rescueXY1Deck,rescueXY2Deck,buildDeckAsync,THEMES:CLASSIC_THEMES,familyLine,familyRoot,attackTypes,conditionalAttackTypes,allowedInSetPool,ARCHETYPE_TYPES,SET_IDS,RARITY_FOCUS,rarityTier,matchesRarity};
});
