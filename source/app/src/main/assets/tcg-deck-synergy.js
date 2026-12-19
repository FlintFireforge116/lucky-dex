/* LuckyDex v0.69.135 — shared rule-derived deck planning metadata.
 * No rule changes: this annotates already battle-enabled effects for builders.
 * Classification is derived from executable effect trees plus printed text.
 * Overrides are reserved for rules whose executable effect is implemented by a
 * separate battle hook (e.g. Classic Stadiums). */
(function(root,factory){
 const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.LuckyDexDeckSynergy=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){
 'use strict';
 const THEMES=Object.freeze([
  {id:'any',label:'Balanced / Any'},
  {id:'sleep',label:'Sleep control'},
  {id:'poison',label:'Poison pressure'},
  {id:'burn',label:'Burn pressure'},
  {id:'paralysis',label:'Paralysis control'},
  {id:'healing',label:'Healing / stall'},
  {id:'energy',label:'Energy acceleration'},
  {id:'disruption',label:'Hand / Energy disruption'}
 ]);
 const TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Colorless'];
 const COST_TYPES={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',Y:'Fairy',C:'Colorless'};
 const normalize=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const statusAlias={sleep:'sleep',asleep:'sleep',poison:'poison',poisoned:'poison',burn:'burn',burned:'burn',paralyze:'paralysis',paralyzed:'paralysis',paralysis:'paralysis',confusion:'confusion',confused:'confusion'};
 const getStatus=s=>statusAlias[normalize(s)]||'';
 const extra={
  'SNAPFLORIO-109':{payoffs:['sleep'],roles:['disruption']},
  'SNAPFOUNJA-080':{energyTypes:['Grass','Darkness'],roles:['energy']},
  'SNAPFOUNJA-076':{energyTypes:['Grass','Psychic'],roles:['energy']},
  'SNAPFOUNJA-078':{energyTypes:['Water'],roles:['retreat']},
  'SNAPFOUNJA-082':{energyTypes:['Water','Fighting'],roles:['stall']},
  'sv1-167':{stages:['Basic'],roles:['retreat']},
  'sv1-178':{roles:['search']},
  'sv1-168':{roles:['disruption']},
  'sv1-170':{roles:['energy'],energyTypes:['Lightning']},
  'sv1-171':{roles:['energy']},
  'sv1-172':{roles:['energy']},
  'sv1-173':{roles:['energy']},
  'sv1-174':{roles:['energy']},
  'sv1-179':{roles:['search','draw']},
  'sv1-184':{roles:['healing']},
  'sv1-192':{roles:['stall'],energyTypes:['Fighting']},
  'sv1-195':{roles:['disruption']},
  'sv1-197':{roles:['disruption']},
  // Both EX Dragon Stadiums support two types, not just the last named type.
  'ex3-85':{roles:['retreat'],energyTypes:['Fire','Water']},
  'ex3-86':{roles:['stall'],energyTypes:['Grass','Lightning']},
  'ex3-82':{roles:['retreat']},
  'ex3-84':{roles:['energy']}
 };
 // Cross-card dependencies are optional deck-builder partners, not mandatory
 // requirements. Parse printed in-play clauses once for every expansion; named
 // Pokémon, Fossils and Stadiums use the same schema. Never infer opponent cards.
 function printedPartners(card){
  const sources=[...(card.attacks||[]),...(card.abilities||[]),{name:'Card text',text:card.printedRules||card.text||''}];
  const partners=[],seen=new Set();
  for(const source of sources){
   const text=String(source.text||'');
   const patterns=[
    /\b(?:if|as long as|while|whenever)\s+you\s+have\s+(.{2,110}?)\s+in\s+play\b/gi,
    /\b(?:if|as long as|while|whenever)\s+(.{2,110}?)\s+(?:is|are)\s+in\s+play\b/gi,
    /\b(?:if|as long as|while|whenever)\s+(?:you\s+have\s+)?(.{2,110}?)\s+on\s+your\s+Bench\b/gi
   ];
   for(const pattern of patterns)for(const match of text.matchAll(pattern)){
    const phrase=match[1].trim();
    if(/\b(?:your opponent|their opponent|the opponent|opponent's)\b/i.test(phrase))continue;
    for(let name of phrase.split(/\s*(?:,|\bor\b|\band\b)\s*/i)){
     name=name.replace(/^(?:at least\s+\d+|any|a|an|one|two|three|\d+)\s+/i,'').replace(/\s+(?:is|are)$/i,'').trim();
     // Filter generic card kinds and self-only effects; these are not named
     // companions. A false positive must never displace an evolution line.
     if(!name||!/[A-Z]/.test(name[0])||/\b(?:Pok[eé]mon|Energy|Supporter|Trainer|attached|the only|the Defending|your Active|on your Bench)\b/i.test(name))continue;
     if(/^(?:the|this|your|each|all|any|one|both|if|as|that|a|an)\b/i.test(name))continue;
     if(normalize(name)===normalize(card.name)||normalize(name)===normalize(String(card.name||'').replace(/\s*δ$/u,'')))continue;
     const key=normalize(name);if(!seen.has(key)){seen.add(key);partners.push({name,relation:'in-play',required:false,source:source.name||'Card text'});}
    }
   }
  }
  for(const name of card.deckMeta?.preferredPartners||[]){const key=normalize(name);if(name&&!seen.has(key)){seen.add(key);partners.push({name,relation:'in-play',required:false,source:'printed synergy metadata'});}}
  return partners;
 }
 // Resource routes describe real zone transitions, not the broad energy role.
 // Named legacy handlers are opt-in until their actual battle semantics are audited.
 const handSearchRules=new Set(['bw1:energySearch','bw4:cilan','ex1:basicSearch1','ex1:basicSearch2','expedition:energySearch','ex9:trainer:79','ex15:77:trainer','bw7:energySearch','sv1:energySearch']);
 function resourceRoutes(card){
  const routes=[];
  const visit=(e,origin,ability,safe=true)=>{
   if(!e||typeof e!=='object')return;
   const push=(mode,source,type,extra={})=>routes.push({mode,source,type:type||null,origin,...extra});
   if(e.type==='attachEnergy'&&e.source==='hand'&&e.target==='selfPokemon')push('accelerate','hand',e.energyType,{recipientType:e.filter?.subtype||null,repeat:ability?.oncePerTurn===false});
   if(e.rule==='bw7:deluge')push('accelerate','hand','Water',{repeat:true});
   if(e.rule==='sm12HandAttach'&&e.energyType&&!e.energyCardName&&!e.sourceSelf&&!e.condition&&(!e.targetFilter||Object.keys(e.targetFilter).every(k=>['name','attackName'].includes(k))))push('accelerate','hand',e.energyType,{recipientType:e.targetType||null,recipientName:e.targetFilter?.name||null,recipientAttack:e.targetFilter?.attackName||null,benchOnly:!!e.benchOnly,repeat:ability?.oncePerTurn===false});
   // Only advertise deterministic, recurring external discard acceleration.
   // Triggered, VSTAR, coin and self-only routes must not be sold as reliable engines.
   if(safe&&origin==='ability'&&ability?.type==='activated'&&!ability.vstarPower&&!e.condition&&e.energyType){
    if(e.type==='attachEnergyFromDiscard'&&['selfPokemon','selfBench','selfActive'].includes(e.target)&&(!e.filter||Object.keys(e.filter).every(k=>['subtype','name'].includes(k))))
     push('accelerate','discard',e.energyType,{recipientType:e.filter?.subtype||null,recipientName:e.filter?.name||null,benchOnly:e.target==='selfBench',activeOnly:e.target==='selfActive',amount:e.amount||1,repeat:ability.oncePerTurn===false});
    if(e.rule==='discardAttach'&&!e.fromHand)push('accelerate','discard',e.energyType,{benchOnly:!!e.benchOnly,amount:1});
    if(e.rule==='sm12DiscardAttach'&&!e.sourceSelf&&!e.targetFilter&&!e.counterAfter)push('accelerate','discard',e.energyType,{recipientType:e.targetType||null,benchOnly:!!e.benchOnly,amount:e.left||1});
   }
   if(safe&&origin==='trainer'&&card.kind==='trainer'&&!e.condition){
    // Explicit hand-discard costs only: a discard recovery card or milling
    // the physical draw deck is not a way to seed the Basic Energy discard.
    if(e.type==='discardChosenHand'&&e.side==='self'&&e.required===true&&!e.filter)push('seedDiscard','hand',null,{amount:e.amount||1});
    if(e.type==='discardHand'&&e.side==='self'&&(e.chosen===true||e.amount>=999)&&!e.filter)push('seedDiscard','hand',null,{amount:e.amount||1});
    if(e.rule==='discardSearch'&&e.amount>0&&(!e.costFilter||Object.keys(e.costFilter).every(k=>['kind','basicEnergy','subtype'].includes(k)))&&(!e.costFilter?.kind||e.costFilter.kind==='energy')&&e.costFilter?.basicEnergy!==false)push('seedDiscard','hand',e.costFilter?.subtype,{amount:e.amount});
   }
   if(card.kind==='trainer'&&origin==='trainer'){
    if(e.rule==='founja:waterLily')push('supply','zone','Water',{amount:3});
    else if(e.type==='searchChosen'&&e.filter?.kind==='energy'&&e.filter.basicEnergy===true)push('supply',e.source==='discard'?'discard':'zone',e.filter.subtype,{amount:e.amount||1,conditional:!!e.condition});
    else if(handSearchRules.has(e.rule))push('supply','zone',null,{amount:e.rule==='bw4:cilan'?3:1});
   }
   for(const child of [e.effect,e.heads,e.tails,...(Array.isArray(e.effects)?e.effects:[]),...(e.type==='chooseOption'?(e.options||[]).map(o=>o.effect):[])])visit(child,origin,ability,safe&&!e.condition&&e.type!=='coinFlip'&&e.type!=='triggeredEffect'&&!(e.type==='chooseTarget'&&e.filter));
  };
  visit(card.effect,'trainer');for(const a of card.abilities||[])visit(a.effect,'ability',a);for(const a of card.attacks||[])visit(a.effect,'attack');
  return routes;
 }
 function energyDemand(card){
  const attacks=(card?.attacks||[]).map(a=>({cost:a.effect?.condition?.type==='sm9ExtraEnergy'?a.effect.condition.cost:a.cost,gx:!!a.gxAttack}));
  const units={};let peak=0;
  for(const a of attacks){const cost=Array.isArray(a.cost)?a.cost:[...String(a.cost||'')],counts={};peak=Math.max(peak,cost.length);for(const symbol of cost){const type=COST_TYPES[symbol]||symbol;counts[type]=(counts[type]||0)+1;}for(const [t,n] of Object.entries(counts))units[t]=Math.max(units[t]||0,n);}
  return {units,peak};
 }
 function resourceMatch(route,anchor,energy){
  const demand=energyDemand(anchor);return route.mode==='accelerate'&&route.origin==='ability'&&route.source==='hand'&&!!route.type&&energy.includes(route.type)&&(demand.units[route.type]>0||demand.units.Colorless>0)&&(!route.recipientType||anchor.types?.includes(route.recipientType))&&(!route.recipientName||anchor.name===route.recipientName)&&(!route.recipientAttack||anchor.attacks?.some(a=>a.name===route.recipientAttack));
 }
 function discardResourceMatch(route,anchor,energy){
  const demand=energyDemand(anchor);return route.mode==='accelerate'&&route.origin==='ability'&&route.source==='discard'&&!!route.type&&energy.includes(route.type)&&(demand.units[route.type]>0||demand.units.Colorless>0)&&(!route.recipientType||anchor.types?.includes(route.recipientType))&&(!route.recipientName||anchor.name===route.recipientName);
 }
 function seedsDiscard(route,type){return route.mode==='seedDiscard'&&route.source==='hand'&&(!route.type||route.type===type);}
 function supplies(route,type){return route.mode==='supply'&&route.source==='zone'&&!route.conditional&&(!route.type||route.type===type);}
 // Audited Gym owner contracts: exact executable rules, not name similarity.
 // The owner is distinct from the Pokémon's type or chosen Energy Zone.
 const ownerContracts=Object.freeze({
  mistyBoost:{owner:"Misty's",roles:['damage']},celadonCure:{owner:"Erika's",roles:['status-recovery']},
  ceruleanGym:{owner:"Misty's",roles:['retreat']},erikasMaids:{owner:"Erika's",roles:['search']},
  pewterGym:{owner:"Brock's",roles:['damage']},sabrinasEsp:{owner:"Sabrina's",roles:['coin-control']},
  vermilionGym:{owner:"Lt. Surge's",roles:['damage']},'challenge:blaine':{owner:"Blaine's",roles:['energy'],zone:'Fire'},
  'challenge:giovanni':{owner:"Giovanni's",roles:['evolution'],evolution:true},'challenge:koga':{owner:"Koga's",roles:['status-support']},
  'challenge:sabrina':{owner:"Sabrina's",roles:['energy'],minimum:2},'challenge:brockProtection':{owner:"Brock's",roles:['energy-protection']},
  'challenge:giovanniLastResort':{owner:"Giovanni's",roles:['healing']},'challenge:cinnabarGym':{owner:"Blaine's",roles:['stall']},
  'challenge:fuchsiaGym':{owner:"Koga's",roles:['recovery']},'challenge:ninjaTrick':{owner:"Koga's",roles:['retreat']},
  'challenge:saffronGym':{owner:"Sabrina's",roles:['energy-recovery']},'challenge:viridianGym':{owner:"Giovanni's",roles:['healing'],evolution:true}
 });
 function ownerRequirement(card){
  if(card?.kind!=='trainer')return null;
  const e=card.effect,rule=e?.rule||e?.effect?.rule;
  if(card.id==='gym1-106')return {owner:"Brock's",roles:['search']};
  if(e?.type==='sm7Rule'&&e?.rule==='sm12DiscardAttach'&&e.targetFilter?.nameContains==="N's ")return {owner:"N's ",roles:['energy-recovery','ramp']};
  if(card.id==='sv9-151')return {owner:"Lillie's ",roles:['prize-protection']};
  if(card.id==='sv9-148'&&e?.type==='sequence'&&e.effects?.length===2&&e.effects.every(x=>x.type==='modifier'&&x.scope==='self'&&x.filter?.nameContains==="Hop's ")&&e.effects.some(x=>x.stat==='attackCost'&&x.amount===-1)&&e.effects.some(x=>x.stat==='attackDamageActiveOnly'&&x.amount===30))return {owner:"Hop's ",roles:['damage','attack-support']};
  return ownerContracts[rule]||null;
 }
 function ownerRequirementMet(req,ctx){
  const mons=ctx.pokemon.filter(c=>c.name?.startsWith(req.owner));
  if(mons.length<(req.minimum||1)||req.zone&&!ctx.energy.has(req.zone))return false;
  return !req.evolution||mons.some(c=>['Stage 1','Stage 2'].includes(c.stage)&&mons.some(b=>b.name===c.evolvesFrom));
 }
 // Static target contracts for single-route Classic Trainers. Reuse the
 // battle engine matcher; never interpret runtime-only filters as deck facts.
 const staticSearchKeys=new Set(['kind','stage','name','nameContains','subtype','pokemonGX','isEx','isExOrGX','hasRuleBox','evolved','hpAtMost','retreat','retreatAtLeast','tag','future','ancient','tera']);
 const searchActions=new Set(['searchChosen','selectTopToHand','takeTopMatching','benchFromDeck']);
 const namedTargetContracts=Object.freeze({
  swsh5Phoebe:{filter:{pokemonVMAX:true},roles:['damage']},
  swsh6Karen:{filter:{singleStrike:true},roles:['damage']},
  sv7Briar:{filter:{tera:true},roles:['prize-support']},
  memoryTool:{filter:{name:'Silvally-GX'},roles:['type-support']},
  bonnie:{filter:{name:'Zygarde-GX'},roles:['attack-support']},
  'skyridge:lureBall':{filter:{stage:['Stage 1','Stage 2']},roles:['recovery']},
  // Korrina has a legal Item-only fallback in battle, but don't auto-spend
  // a Supporter slot on it without a real Fighting Pokémon in the deck.
  'xy3:korrina':{filter:{kind:'pokemon',subtype:'Fighting'},roles:['search']},
  'dp4:101:premierBall':{filter:{kind:'pokemon',stage:'Level-Up'},roles:['search','recovery']},
  'dp7:91:premierBall':{filter:{kind:'pokemon',stage:'Level-Up'},roles:['search','recovery']},
  'dp2:114:quick':{filter:{kind:'pokemon'},roles:['search']},
  'dp2:110:dusk':{filter:{kind:'pokemon'},roles:['search']},
  'bw2:greatBall':{filter:{kind:'pokemon'},roles:['search']},
  'bw4:heavyBall':{filter:{retreatAtLeast:3},roles:['search']},
  'bw4:levelBall':{filter:{hpAtMost:90},roles:['search']},
  // Swoop replaces an in-play non-ex Basic with a Basic from the deck;
  // unlike a draw/search staple, it needs two eligible Basic names to offer
  // a meaningful replacement. Match the legacy ex7 handler's pokemonEx flag.
  'ex7:trainer:92':{basicReplacement:true,roles:['search']},
  swsh2ScoopNet:{excludeVAndGX:true,roles:['recovery','retreat']}
 });
 // Recovery contracts describe potential own-deck targets, not a promise
 // that the discard pile already contains them. Keep mixed alternatives ORed.
 const recoveryStaticKeys=new Set([...staticSearchKeys,'trainerType','basicEnergy','specialEnergy','classicRecoverable']);
 const staticRecoveryFilter=f=>!!f&&typeof f==='object'&&Object.keys(f).length>0&&Object.entries(f).every(([k,v])=>k==='anyOf'?Array.isArray(v)&&v.length>0&&v.every(staticRecoveryFilter):recoveryStaticKeys.has(k));
 const basicRecovery={kind:'energy',basicEnergy:true},pokemonRecovery={kind:'pokemon'},supporterRecovery={kind:'trainer',trainerType:'Supporter'};
 const recoveryRules=Object.freeze({
  superRod:pokemonRecovery,'bw1:revive':{kind:'pokemon',stage:'Basic'},sm2RescueStretcher:pokemonRecovery,
  energyRecycler:basicRecovery,energyRecycle:basicRecovery,sv2SuperiorRetrieval:basicRecovery,
  'bw1:energyRetrieval':basicRecovery,'bw10:energyRetrieval':basicRecovery,'bw9:superiorEnergyRetrieval':basicRecovery,
  superEnergyRetrieval:basicRecovery,'hgss2:74:energyReturner':basicRecovery,
  swsh1OrdinaryRod:{classicRecoverable:true},'bw3:superRod':{classicRecoverable:true},
  palPad:supporterRecovery,'sv1:palPad':supporterRecovery,specialCharge:{kind:'energy',specialEnergy:true}
 });
 function recoveryContract(action){
  let f=null,source=action.rule||action.type,zone=true;
  if(action.type==='searchChosen'&&action.source==='discard'&&staticRecoveryFilter(action.filter))f=action.filter;
  else if(action.type==='benchFromDiscard'&&action.side==='self'&&staticRecoveryFilter(action.filter))f=action.filter;
  else if(action.type==='energyRetrieval'&&action.energyCardIds)f={...basicRecovery,subtype:Object.keys(action.energyCardIds)};
  else if(action.rule==='sm9Recycle'&&staticRecoveryFilter(action.filter))f=action.filter;
  else if(recoveryRules[action.rule||action.type])f=recoveryRules[action.rule||action.type];
  if(!f)return null;
  const energyOnly=f.kind==='energy'||f.basicEnergy===true;
  return {recoveryFilter:f,roles:energyOnly?['energy-recovery']:['recovery'],source,zone};
 }
 // Board compatibility is deliberately separate from target roles: a Tool
 // can have several effects, and a counter-Stadium can still be useful when
 // it does not suppress our own engine. No restrictions on manual legality.
 const toolKinds=new Set(['Tool','Pokémon Tool']);
 const boardFilterKeys=new Set([...staticSearchKeys,'hasAbility']);
 // Positive, directly executable Trainer modifiers. Unknown conditions and
 // special handlers stay on their existing scoring path until individually audited.
 const modifierStats=new Set(['attackDamage','attackDamageActiveOnly','damageReduction','maxHp']);
 // Explicitly audited stateful modifiers. Do not equate a potential
 // activation with an unconditional damage bonus or a legal manual restriction.
 function conditionalModifierRoute(card,e,tool,stadium){
  let activation=null;
  const c=e.condition||{},self=tool&&(!e.scope||e.scope==='self')&&e.duration==='whileInPlay';
  if(e.type!=='modifier')return null;
  if(self&&card.name==='Solid Rage'&&e.stat==='attackDamage'&&e.ex10SolidRage===true&&e.amount===20)activation='behind';
  if(self&&card.name==='Hustle Belt'&&e.stat==='attackDamage'&&c.type==='sm7Hustle'&&e.amount===60)activation='lowHP';
  if(self&&card.name==='Buff Padding'&&e.stat==='maxHp'&&c.type==='sm9RetreatFour'&&e.amount===50)activation='retreatFour';
  if(self&&card.name==='Binding Mochi'&&e.stat==='attackDamageActiveOnly'&&c.type==='selfStatus'&&c.status==='poison'&&e.amount===40)activation='selfPoison';
  if(self&&card.name==='Counter Gain'&&e.stat==='attackCostColorless'&&c.type==='ownPrizesMore'&&e.amount===-1)activation='behindCost';
  if(card.name==='Fantina'&&e.stat==='damageReduction'&&e.scope==='team'&&e.duration==='opponentTurn'&&c.type==='swsh11LostAtLeast'&&c.amount===10&&e.opponentFilter?.tag==='pokemon-v'&&e.amount===120)activation='lostTen';
  if(stadium&&card.name==='Gravity Mountain'&&e.stat==='maxHp'&&e.scope==='both'&&e.duration==='whileInPlay'&&e.filter?.stage==='Stage 2'&&e.amount===-30)activation='stageTwoCounter';
  if(!activation)return null;
  return {stat:e.stat,amount:e.amount,scope:e.scope||'self',duration:e.duration,filter:e.filter||{},condition:e.condition||null,opponentFilter:e.opponentFilter||null,opponentRestricted:!!e.opponentFilter,behindOnPrizes:['behind','behindCost'].includes(activation),symmetric:stadium,tool,activation};
 }
 // Count only executable self-status sources. Opponent poison, removal and
 // damage payoffs are not enablers. Capsule and switch targets are real cards.
 function directSelfPoison(e){
  if(!e||typeof e!=='object')return false;
  if(e.type==='status'&&e.status==='poison'&&['self','selfActive'].includes(e.target))return true;
  if(e.rule==='sm9SearchAttach'&&e.sourceSelf&&e.poisonAfterAttach)return true;
  return [e.effect,e.heads,e.tails,...(Array.isArray(e.effects)?e.effects:[])].some(directSelfPoison);
 }
 function poisonRecipient(mon,ctx){
  if((mon.attacks||[]).some(a=>directSelfPoison(a.effect)))return true;
  // These printed abilities have specific prerequisites. Pecharunt cannot
  // switch to itself; Parasect also inflicts sleep, so it is not a clean source.
  if(ctx.pokemon.some(p=>p.name==='Pecharunt ex'&&p.id!==mon.id&&mon.name!=='Pecharunt ex'&&mon.types?.includes('Darkness')&&(p.abilities||[]).some(a=>directSelfPoison(a.effect))))return true;
  if(ctx.pokemon.some(p=>p.name==='Brute Bonnet'&&(p.abilities||[]).some(a=>a.effect?.condition?.type==='sv4AttachedAncientCapsule'&&directSelfPoison(a.effect)))&&(ctx.selectedTrainers||[]).some(t=>t.name==='Ancient Booster Energy Capsule'))return true;
  return (mon.abilities||[]).some(a=>!a.effect?.condition&&directSelfPoison(a.effect)&&mon.name!=='Pecharunt ex');
 }
 function lostSetupSources(ctx){
  // Selected physical copies are potential producers, not actual Lost Zone cards.
  const own=e=>e&&(e.rule==='swsh11Colress'||e.rule==='swsh11FlowerSelecting'||e.rule==='swsh11AbyssSeeking'||e.rule==='swsh11LostVacuum'||e.rule==='sm8LostCards'&&e.side==='self');
  return [...ctx.pokemon,...(ctx.selectedTrainers||[])].filter(c=>own(c.effect)||(c.attacks||[]).some(a=>own(a.effect))||(c.abilities||[]).some(a=>own(a.effect))).length;
 }
 function conditionalModifierScore(card,ctx,r,fx){
  const recipients=ctx.pokemon.filter(mon=>!r.tool||fx.usefulToolRecipient(card,mon));
  const fraction=pred=>recipients.filter(pred).length/Math.max(1,ctx.pokemon.length);
  switch(r.activation){
   case 'behind':return 5*fraction(mon=>['Stage 1','Stage 2'].includes(mon.stage)&&!mon.pokemonEx);
   case 'lowHP':return 6*fraction(mon=>Number(mon.hp)>30);
   case 'retreatFour':return 20*fraction(mon=>Number(mon.retreat)===4)-8*(recipients.every(mon=>Number(mon.retreat)!==4)?1:0);
   case 'selfPoison':return 2+18*fraction(mon=>poisonRecipient(mon,ctx));
   case 'behindCost':return 6*fraction(mon=>metadata(mon).attackCosts.some(a=>a.units.Colorless>0));
   case 'lostTen':return Math.min(5,lostSetupSources(ctx))*1.2-8*(lostSetupSources(ctx)===0?1:0);
   case 'stageTwoCounter':return 3-24*fraction(mon=>mon.stage==='Stage 2');
   default:return 0;
  }
 }
 function modifierRoutes(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return [];
  const e=card.effect||{},tool=toolKinds.has(card.trainerType),stadium=card.trainerType==='Stadium';
  const conditional=conditionalModifierRoute(card,e,tool,stadium);if(conditional)return [conditional];
  if(card.id==='ex10-83'||e.type!=='modifier'||!modifierStats.has(e.stat)||!Number.isFinite(e.amount)||e.amount<=0)return [];
  if(tool&&(!e.scope||e.scope==='self')&&e.duration==='whileInPlay'||stadium&&e.scope==='both'&&e.duration==='whileInPlay'||!tool&&!stadium&&e.scope==='team'&&['turn','opponentTurn'].includes(e.duration)){}else return [];
  const allowed=new Set(['type','stat','amount','scope','duration','filter','opponentFilter','sm2ChoiceBand','condition','sv1DefianceBand']);
  if(Object.keys(e).some(k=>!allowed.has(k)))return [];
  if(e.condition&&(e.condition.type!=='selfMatches'||!e.condition.filter||Object.keys(e.condition.filter).some(k=>!boardFilterKeys.has(k))))return [];
  if([e.filter,e.opponentFilter].some(f=>f&&Object.keys(f).some(k=>!boardFilterKeys.has(k))))return [];
  const filter=e.filter||{},condition=e.condition||null;
  return [{stat:e.stat,amount:e.amount,scope:e.scope||'self',duration:e.duration,filter,condition,opponentFilter:e.opponentFilter||null,
    opponentRestricted:!!(e.opponentFilter||e.sm2ChoiceBand),behindOnPrizes:!!e.sv1DefianceBand,symmetric:stadium,tool,
    temporaryTool:['pl4-84','sm10-180','sm10-232'].includes(card.id),extraPrizeRisk:['sv4-166','sv4-265'].includes(card.id)}];
 }
 function modifierRecipient(route,mon,card,fx){
  return (!route.tool||fx.usefulToolRecipient(card,mon))&&fx.matchesFilter(mon,route.filter)&&(!route.condition||fx.matchesFilter(mon,route.condition.filter));
 }
 function modifierScore(card,ctx,routes){
  if(!routes.length||!ctx.pokemon.length)return 0;
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(!fx)return 0;
  if(routes[0].activation)return conditionalModifierScore(card,ctx,routes[0],fx);
  return Math.max(0,...routes.map(r=>{
   const recipients=ctx.pokemon.filter(mon=>modifierRecipient(r,mon,card,fx));
   if(!recipients.length)return 0;
   const coverage=recipients.length/ctx.pokemon.length;
   let value=Math.min(24,r.amount*(r.stat==='maxHp'?0.24:0.6));
   if(r.opponentRestricted)value*=0.25; // unknown opposing deck; never assume a matchup
   if(r.behindOnPrizes)value*=0.35;
   if(r.extraPrizeRisk)value*=0.15;
   if(r.temporaryTool)value*=0.55;
   if(r.symmetric)value*=0.55*coverage;
   else value*=0.5+0.5*coverage;
   return value;
  }));
 }
 // Trade-offs with separate engine hooks, not unconditional positive modifiers.
 function tradeoffRoutes(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return [];
  const e=card.effect||{},tool=toolKinds.has(card.trainerType),stadium=card.trainerType==='Stadium';
  if(tool&&card.id==='ex10-83'&&e.type==='modifier'&&e.stat==='maxHp'&&e.amount===20&&e.duration==='whileInPlay')return [{kind:'energyRoot',hp:20,suppressesAbilities:true}];
  if(tool&&card.name==="Hero's Medal"&&e.type==='modifier'&&e.stat==='maxHp'&&e.amount===-100&&e.filter?.stage==='VMAX'&&e.scope==='self'&&e.duration==='whileInPlay')return [{kind:'prizeTrade',hp:-100,prizes:-1,filter:{stage:'VMAX'},attackDamageOnly:true}];
  if(tool&&card.name==='Island Challenge Amulet'&&e.type==='sm7Rule'&&e.rule==='sm12IslandAmulet')return [{kind:'prizeTrade',hp:-100,prizes:-1,filter:{isExOrGX:true},attackDamageOnly:true}];
  if(tool&&card.name==='Life Dew'&&e.type==='neoRule'&&e.rule==='bw9:lifeDew')return [{kind:'prizeProtection',prizes:-1,attackDamageOnly:false}];
  if(card.name==='Lost Blender'&&e.type==='sm7Rule'&&e.rule==='sm8LostCards'&&e.zone==='hand'&&e.side==='self'&&e.amount===2&&e.draw===1)return [{kind:'lostSupply',handCost:2,lost:2,draw:1}];
  if(card.name==='Lost Vacuum'&&e.type==='sm7Rule'&&e.rule==='swsh11LostVacuum')return [{kind:'lostRemoval',handCost:1,lost:1,target:'toolOrStadium'}];
  if(stadium&&card.name==='Perilous Jungle'&&e.type==='modifier'&&e.stat==='poisonDamageBonus'&&e.amount===20&&e.scope==='both'&&e.duration==='whileInPlay'&&e.sv5NonDarkness)return [{kind:'poisonStadium',amount:20,symmetric:true,excludes:'Darkness'}];
  return [];
 }
 function walkEffect(e,pred){return !!e&&typeof e==='object'&&(pred(e)||[e.effect,e.heads,e.tails,...(Array.isArray(e.effects)?e.effects:[])].some(x=>walkEffect(x,pred)));}
 function lostPayoffThresholds(ctx){
  const thresholds=new Set();
  for(const c of [...ctx.pokemon,...(ctx.selectedTrainers||[])])for(const e of [c.effect,...(c.attacks||[]).map(a=>a.effect),...(c.abilities||[]).map(a=>a.effect)])walkEffect(e,x=>{if(x.condition?.type==='swsh11LostAtLeast'&&[4,7,10].includes(x.condition.amount))thresholds.add(x.condition.amount);return false;});
  return [...thresholds].sort((a,b)=>a-b);
 }
 function tradeoffScore(card,ctx,routes){
  if(!routes.length||!ctx.pokemon.length)return 0;
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);if(!fx)return 0;
  const r=routes[0],mons=ctx.pokemon,fraction=pred=>mons.filter(pred).length/mons.length;
  if(r.kind==='energyRoot')return 8*fraction(p=>!p.pokemonEx&&!p.isEx&&!/^(?:Dark |Rocket's |Team Aqua's |Team Magma's |Brock's |Misty's |Lt\. Surge's |Erika's |Koga's |Blaine's |Sabrina's |Giovanni's )/.test(p.name||'')&&!(p.abilities?.length||p.ability));
  // Losing 100 HP may turn a two-hit KO into a one-hit KO. Even on high-HP
  // recipients the one-Prize saving is conditional, not guaranteed value.
  if(r.kind==='prizeTrade')return -8+12*fraction(p=>fx.matchesFilter(p,r.filter)&&Number(p.hp)>=250);
  if(r.kind==='prizeProtection')return 16; // one fewer Prize, no HP penalty; ACE SPEC rules unchanged
  if(r.kind==='lostSupply'||r.kind==='lostRemoval'){
   const thresholds=lostPayoffThresholds(ctx),bonus=thresholds.length?Math.min(12,8+2*thresholds.length):0;
   return r.kind==='lostSupply'?-8+bonus:5+bonus; // Vacuum still has independent removal utility
  }
  if(r.kind==='poisonStadium'){
   const opposingPoison=e=>walkEffect(e,x=>x.type==='status'&&x.status==='poison'&&['opponentActive','opponent'].includes(x.target));
   const source=mons.some(p=>[...(p.attacks||[]),...(p.abilities||[])].some(a=>opposingPoison(a.effect)));
   const exposed=fraction(p=>!p.types?.includes('Darkness'));
   return (source?12:0)-8*exposed;
  }
  return 0;
 }
 // Recovery/preservation routes describe possible future resources, not
 // currently available discard cards or guaranteed acceleration.
 function preservationRoutes(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return [];
  const e=card.effect||{},tool=toolKinds.has(card.trainerType),parts=Array.isArray(e.effects)?e.effects:[];
  const pick=(x,kind,n,basic=false)=>x?.type==='searchChosen'&&x.source==='discard'&&x.amount===n&&x.filter?.kind===kind&&(!basic||x.filter.basicEnergy===true);
  if(card.name==='Klara'&&e.type==='sequence'&&parts.length===2&&pick(parts[0],'pokemon',2)&&pick(parts[1],'energy',2,true))return [{kind:'mixedRecovery',pokemon:2,basic:2,destination:'hand'}];
  if(card.name==='Roark'&&e.type==='sequence'&&parts.length===2&&parts[0].type==='draw'&&parts[0].amount===2&&pick(parts[1],'energy',1,true))return [{kind:'drawRecovery',draw:2,basic:1,destination:'hand'}];
  if(card.name==='Letter of Encouragement'&&e.type==='searchChosen'&&e.source==='deck'&&e.amount===3&&e.filter?.kind==='energy'&&e.filter.basicEnergy===true&&e.condition?.type==='koLastOpponentTurn')return [{kind:'revengeSupply',basic:3,trigger:'koLastOpponentTurn',destination:'hand'}];
  if(tool&&card.id==='sv5-151'&&e.type==='sm7Rule'&&e.rule==='sv5HeavyBaton')return [{kind:'preserveEnergy',basic:3,holder:'knockedOutActive',recipient:'teammate',retreat:4,trigger:'opponentAttackDamage'}];
  if(tool&&['sm3-128','sm4-121'].includes(card.id)&&e.type==='sm3Rule'&&e.rule==='wishfulBaton')return [{kind:'preserveEnergy',basic:3,holder:'knockedOutActive',recipient:'bench',trigger:'opponentAttackDamage'}];
  if(tool&&['bw4-87','xy5-128','sm1-118','swsh5-126','swsh5-180'].includes(card.id)&&card.name==='Exp. Share')return [{kind:'preserveEnergy',basic:1,holder:'bench',recipient:'holder',trigger:'opponentAttackDamage'}];
  if(tool&&card.id==='sv1-174'&&e.type==='triggeredEffect'&&e.event==='teammateKnockedOut'&&e.effect?.type==='lentalRule'&&e.effect.rule==='sv1:expShare')return [{kind:'preserveEnergy',basic:1,holder:'bench',recipient:'holder',trigger:'opponentAttackDamage'}];
  if(tool&&card.id==='neo4-93'&&e.type==='triggeredEffect'&&e.event==='knockedOut'&&e.effect?.rule==='destiny:expAll')return [{kind:'preserveEnergy',basic:1,holder:'bench',recipient:'holder',trigger:'opponentAttackDamage',discardTool:true}];
  if(tool&&card.id==='ex6-91'&&e.type==='neoRule'&&e.rule==='ex6:trainer:91')return [{kind:'preserveEnergy',basic:1,holder:'bench',recipient:'holder',trigger:'opponentAttackDamage',discardTool:true,nonExRecipient:true}];
  if(tool&&card.id==='ecard2-135'&&e.type==='neoRule'&&e.rule==='aquapolis:timeShardPassive')return [{kind:'rescueEnergy',basic:2,destination:'hand',trigger:'opponentAttackDamage'}];
  if(tool&&card.name==='Vengeful Punch'&&e.type==='triggeredEffect'&&e.event==='knockedOut'&&e.opponentAttackOnly&&e.effect?.rule==='sv3VengefulPunch')return [{kind:'revengeCounters',amount:40,trigger:'opponentAttackDamage'}];
  if(tool&&card.name==='Lucky Helmet'&&e.type==='triggeredEffect'&&e.event==='damagedByAttack'&&e.activeOnly&&e.opponentAttackOnly&&e.effect?.type==='draw'&&e.effect.amount===2)return [{kind:'hitDraw',draw:2,trigger:'opponentAttackDamage',activeOnly:true}];
  // Board recovery is not discard retrieval or free retreat. Reuse the
  // confirmed shared Scoop Net handler, keeping its printed differences.
  if(e.type==='sm7Rule'&&e.rule==='swsh2ScoopNet'){
   if(['swsh2-165','swsh2-207'].includes(card.id)&&!e.allowRuleBox&&!e.returnAttachments)return [{kind:'boardReturn',destination:'hand',attachments:'discard',excludeVAndGX:true,needsBackup:true}];
   if(['sv4-171','sv4-240','sv4-257','sv8pt5-121'].includes(card.id)&&e.allowRuleBox&&!e.returnAttachments)return [{kind:'boardReturn',destination:'hand',attachments:'discard',needsBackup:true}];
   if(card.id==='sv6-162'&&e.allowRuleBox&&e.returnAttachments)return [{kind:'boardReturn',destination:'hand',attachments:'hand',needsBackup:true}];
  }
  if(['base1-78','base6-104'].includes(card.id)&&e.type==='scoopUp'&&e.target==='selfPokemon')return [{kind:'boardReturn',destination:'hand',attachments:'discard',basicOnlyReturn:true,needsBackup:true}];
  if(['xy10-95','xy12-76'].includes(card.id)&&e.type==='xy10DevolutionSpray')return [{kind:'evolutionReplay',destination:'hand',topOnly:true,blocksSameTurn:true}];
  if(card.id==='sm10-166'&&e.type==='sm7Rule'&&e.rule==='sm10DevolutionZ')return [{kind:'evolutionReplay',destination:'deck',blocksSameTurn:true}];
  if(tool&&card.id==='bw6-115'&&e.type==='neoRule'&&e.rule==='bw6:rescueScarf')return [{kind:'rescuePokemon',destination:'hand',topOnly:true,trigger:'opponentAttack',attachments:'discard'}];
  if(e.type==='searchChosen'&&e.source==='discard'&&e.amount===2&&e.filter?.kind==='pokemon'&&e.filter.hpAtMost===90&&['swsh7-154','swsh12pt5-142'].includes(card.id))return [{kind:'smallRecovery',pokemon:2,maxHp:90,destination:'hand'}];
  return [];
 }
 function preservationScore(card,ctx,routes){
  if(!routes.length||!ctx.pokemon.length)return 0;
  const r=routes[0],mons=ctx.pokemon,types=new Set([...ctx.energy,...ctx.physicalBasicEnergy.map(c=>c.subtype)]);
  const usefulTypes=p=>{const units=energyDemand(p).units;return [...types].filter(t=>units[t]>0||units.Colorless>0);};
  const usable=p=>usefulTypes(p).length>0;
  // Only count a genuine in-roster evolution parent, and never promise
  // that the trigger, damage, backup or Energy will actually be present.
  const parent=p=>p.evolvesFrom&&mons.some(q=>normalize(q.name)===normalize(p.evolvesFrom));
  const replay=p=>parent(p)&&(p.abilities||[]).some(a=>a.type==='triggered'&&a.event==='evolved'&&a.effect&&a.effect.type!=='noop');
  if(r.kind==='boardReturn'){
   const basics=mons.filter(p=>p.stage==='Basic');
   if(basics.length<2)return 0;
   const recipients=mons.filter(p=>!r.excludeVAndGX||!p.pokemonV&&!p.pokemonGX);
   if(!recipients.length)return 0;
   // Returning a loaded evolution is costly if the attachments are lost.
   const repeat=!r.basicOnlyReturn&&recipients.some(replay);
   return (r.attachments==='hand'?24:r.basicOnlyReturn?9:13)+(repeat?8:0);
  }
  if(r.kind==='evolutionReplay')return mons.some(replay)?(r.destination==='hand'?20:12):mons.some(parent)?4:0;
  if(r.kind==='rescuePokemon')return 10+(mons.some(replay)?6:0);
  if(r.kind==='smallRecovery')return Math.min(2,mons.filter(p=>Number(p.hp)>0&&Number(p.hp)<=r.maxHp).length)*8;
  if(r.kind==='mixedRecovery')return 15+(mons.some(p=>p.evolvesFrom)?6:0)+(types.size?8:0);
  if(r.kind==='drawRecovery')return types.size?9:0; // existing reliable draw role retained
  if(r.kind==='revengeSupply')return types.size&&mons.some(usable)?12:0;
  if(r.kind==='revengeCounters')return 15;
  if(r.kind==='hitDraw')return 12; // conditional, not opening draw
  if(r.kind==='rescueEnergy')return mons.some(usable)?11:0; // hand recovery, not immediate attachment
  if(r.kind==='preserveEnergy'){
   // Distinct deck slots, not necessarily distinct species: two copies can
   // occupy separate board positions. Dynamic retreat modifiers are possible.
   const pairs=mons.some((p,i)=>usable(p)&&(!r.retreat||Number(p.retreat)===r.retreat)&&mons.some((q,j)=>i!==j&&(!r.nonExRecipient||!q.pokemonEx&&!q.isEx&&!/^(?:Dark |Rocket's |Team Aqua's |Team Magma's |Brock's |Misty's |Lt\. Surge's |Erika's |Koga's |Blaine's |Sabrina's |Giovanni's )/.test(q.name||""))&&usefulTypes(q).some(t=>usefulTypes(p).includes(t))));
   return pairs?(r.basic===3?20:r.discardTool?9:14):0;
  }
  return 0;
 }
 function boardRequirement(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return null;
  const e=card.effect||{};
  if(e.type==='snap99Discovery')return {distinctSnap99Signs:2};
  if(card.trainerType==='Stadium'){
   // Full Flame amplifies Burn for BOTH players. A type match, a Poison
   // attacker, or an unknown opponent's Burn attack is not a deck synergy.
   // Magby's Colorless Ignite deliberately qualifies: Full Flame itself
   // enables that attack to inflict Burn.
   if(card.id==='ex12-74')return {opponentStatusSource:'burn'};
   // Area Zero's executable bench rule is keyed by print in battle-core.
   if(['sv7-131','sv7-174','sv8pt5-94'].includes(card.id)&&e.type==='noop')return {filter:{tera:true}};
   // Battle-core heals the Active on either side only when its printed
   // name contains Illumina. Do not auto-build a Stadium solely for the foe.
   if(card.id==='SNAPFOUNJA-081'&&e.type==='noop')return {filter:{kind:'pokemon',nameContains:'Illumina'}};
   // Only single, unconditional, typed Stadium actions: no cost, choice,
   // timing or stateful filter inference. Match the actual roster, not Zone.
   const action=e.type==='stadiumAction'?e.effect:null;
   if(action?.type==='benchFromDeck'&&action.me5FossilQuarry===true)return {fossilSearch:action.filter};
   if(action&&!action.condition&&action.filter&&Object.keys(action.filter).length&&Object.keys(action.filter).every(k=>staticSearchKeys.has(k))&&
     ((action.type==='heal'&&action.target==='selfAll'&&Number(action.amount)>0)||
      (['searchChosen','benchFromDeck'].includes(action.type)&&(!action.source||action.source==='deck')&&action.filter.kind==='pokemon')))return {filter:action.filter};
   if(action?.type==='chooseEvolutionFromDeck'&&action.grandTree===true)return {grandTree:true};
   if(e.rule==='lysandreLabs')return {blocks:'tools'};
   if(e.rule==='swsh6Path')return {blocks:'ruleBoxAbilities'};
   if(e.rule==='sm10PowerPlant')return {blocks:'exGxAbilities'};
   if(card.id==='xy5-140')return {blocks:'basicAbilities'};
   if(['swsh10-155','swsh10-214'].includes(card.id))return {blocks:'specialEnergy'};
   if(e.type==='modifier'&&e.scope==='both'&&e.filter&&Object.keys(e.filter).length&&Object.keys(e.filter).every(k=>boardFilterKeys.has(k))&&
      (e.stat==='damageReduction'&&e.amount>0||e.stat==='retreatCost'&&e.amount<0||e.stat==='maxHp'&&e.amount>0||['attackDamage','attackDamageActiveOnly'].includes(e.stat)&&e.amount>0))return {filter:e.filter};
  }
  if(toolKinds.has(card.trainerType))return {tool:true,filter:e.type==='modifier'&&(!e.scope||e.scope==='self')&&e.filter&&Object.keys(e.filter).length&&Object.keys(e.filter).every(k=>boardFilterKeys.has(k))?e.filter:null};
  const route=modifierRoutes(card)[0];
  if(route&&!route.tool&&!route.symmetric&&Object.keys(route.filter).length)return {filter:route.filter};
  return null;
 }
 function boardRequirementMet(card,ctx){
  const req=boardRequirement(card);if(!req)return true;
  if(req.opponentStatusSource){
   const status=req.opponentStatusSource;
   return ctx.statusInflict.has(status)||(ctx.selectedTrainers||[]).some(t=>
     t.id!==card.id&&t.trainerType!=='Stadium'&&metadata(t).inflicts.includes(status));
  }
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(!fx)return false;
  const mons=ctx.pokemon,trainers=ctx.selectedTrainers||[];
  if(req.distinctSnap99Signs)return new Set(trainers.filter(t=>t.trainerType==='Stadium').map(t=>fx.snap99SignNumber({cardId:t.id})).filter(Boolean)).size>=req.distinctSnap99Signs;
  const hasAbility=p=>!!(p.abilities?.length||p.ability);
  if(req.tool){
   if(card.id==='ex10-92'&&!mons.some(p=>['Stage 1','Stage 2'].includes(p.stage)&&!p.pokemonEx))return false;
   if(trainers.some(t=>boardRequirement(t)?.blocks==='tools')||mons.some(p=>['xy6-31','xy8-94'].includes(p.id)))return false;
   const species=fx.spiritLinkSpecies(card);
   return (!species||mons.some(p=>fx.spiritLinkEvolution(card,p)))&&mons.some(p=>fx.usefulToolRecipient(card,p)&&(!req.filter||fx.matchesFilter(p,req.filter)));
  }
  if(req.fossilSearch)return trainers.some(t=>t.effect?.type==='playFossil'&&fx.matchesFilter(t,req.fossilSearch));
  if(req.grandTree)return mons.some(mid=>mid.stage==='Stage 1'&&mons.some(base=>base.stage==='Basic'&&mid.evolvesFrom===base.name));
  if(req.blocks==='tools')return !trainers.some(t=>toolKinds.has(t.trainerType))&&!ctx.toolPayoffs?.size&&!mons.some(p=>metadata(p).requiredTrainerNames.some(n=>/Capsule|Tool|Spirit Link/i.test(n)));
  if(req.blocks==='specialEnergy')return !(ctx.selectedEnergy||[]).some(e=>e.specialEnergy)&&!ctx.specialEnergyPayoffs?.size&&!ctx.specialEnergySearches?.size;
  if(req.blocks==='ruleBoxAbilities')return !mons.some(p=>hasAbility(p)&&fx.matchesFilter(p,{hasRuleBox:true}));
  if(req.blocks==='exGxAbilities')return !mons.some(p=>hasAbility(p)&&fx.matchesFilter(p,{isExOrGX:true}));
  if(req.blocks==='basicAbilities')return !mons.some(p=>hasAbility(p)&&p.stage==='Basic');
  return !req.filter||mons.some(p=>fx.matchesFilter(p,req.filter));
 }
 // Audited Classic selection handlers. A bounded look is not a full-deck
 // search, and choosing cards is not unconditional draw. Preserve filters,
 // discard destinations and post-KO timing rather than inflating setup scores.
 function selectionRoutes(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return [];
  const e=card.effect||{};
  if(e.type==='sm7Rule'&&e.rule==='sm9TopPick'&&Number(e.count)>0&&Number(e.amount)>0&&(!e.destination||e.destination==='hand'))
   return [{mode:'topPick',window:e.count,amount:e.amount,filter:e.filter||{},rest:e.rest||null,condition:e.condition||null,distinctKinds:!!e.distinctKinds,optional:!!e.optional}];
  if(e.type==='sm7Rule'&&e.rule==='swsh10TrekkingShoes')return [{mode:'topOrDraw',window:1,amount:1,filter:{},rest:'optionalDiscard'}];
  if(e.type==='lentalRule'&&e.rule==='sv1:arven')return ['Item','Tool'].map(trainerType=>({mode:'deckSearch',amount:1,filter:{kind:'trainer',trainerType}}));
  return [];
 }
 function selectionCandidates(ctx,card){
  // Zone Energy is not in the 30-card draw deck. Do not invent a target
  // for top-deck look effects simply because its type is selected.
  return [...ctx.pokemon,...(ctx.selectedTrainers||[]).filter(c=>c.name!==card?.name),...(ctx.selectedEnergy||[])];
 }
 function selectionScore(card,ctx,routes){
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(!fx?.matchesFilter)return 0;
  const pool=selectionCandidates(ctx,card);
  let score=0;
  for(const r of routes){
   if(r.mode==='deckSearch'){
    // Draft order is not a legality restriction; a later Trainer may supply
    // the other category. Reward actual selected targets only.
    if(pool.some(c=>fx.matchesFilter(c,r.filter)))score+=12;
    continue;
   }
   const matches=pool.filter(c=>fx.matchesFilter(c,r.filter));
   if(Object.keys(r.filter).length&&!matches.length)continue;
   const coverage=Object.keys(r.filter).length?Math.min(1,matches.length/6):1;
   const quality=(r.condition?.type?0.35:1)*(r.rest==='discard'?0.55:1);
   score+=Math.round((r.mode==='topOrDraw'?16:12+Math.min(3,r.amount)*6)*coverage*quality);
  }
  return score;
 }
  // Exact executable partnership rules: roster eligibility is not proof of
  // simultaneous board positions, discarded copies or a successful payoff.
 const partnerships=Object.freeze({
   'sm9-143':['sm9Memory','memory','type-support'], 'sm9-157':['sm9Memory','memory','type-support'],
   'swsh45-62':['swsh45RustedSword','zacian','damage'],
   'swsh7-151':['swsh7MoonSunBadge','moonSun','stall'], 'swsh7-155':['swsh7RibbonBadge','ribbon','prize-support'],
   'sm10-164':['sm10BeastBringer','ultraBeast','prize-support'], 'sm10-229':['sm10BeastBringer','ultraBeast','prize-support'],
   'sm12-185':['sm12Beastite','ultraBeast','damage'], 'sm10-188':['sm10Kartenvoy','ultraBeast','attack-support'],
   'sm11-209':['sm11TagSwitch','tagTransfer','energy-transfer'], 'sm11-254':['sm11TagSwitch','tagTransfer','energy-transfer'],
   'sv6-159':['sv6OgreMask','ogreExchange','board-exchange'],
   'sv8pt5-118':['sv6OgreMask','ogreExchange','board-exchange']
 });
 // Exact legacy Technical Machine attachment contracts from core.toolTargetLegal.
 // Automatic construction requires a plausible printed attack payment route;
 // this is not a battle legality restriction (opponent effects can change it).
 const legacyMachineTargets=Object.freeze({
  'ecard2-119':['Darkness'],'ecard2-121':['Fighting'],'ecard2-122':['Fire'],'ecard2-124':['Grass'],
  'ecard2-127':['Lightning'],'ecard2-129':['Metal'],'ecard2-132':['Psychic'],'ecard2-140':['Water'],
  'ecard3-129':['Fire','Lightning','Fighting'],'ecard3-130':['Fire','Water','Psychic'],'ecard3-131':['Grass','Water','Lightning']
 });
 function legacyMachinePlan(card,ctx){
  const types=legacyMachineTargets[card?.id];if(!types||!card.technicalMachine)return null;
  const sphere=card.id.startsWith('ecard3-'),crystal=p=>['ecard3-35','ecard3-H32'].includes(p.id);
  const recipients=ctx.pokemon.filter(p=>(!sphere||['Stage 1','Stage 2'].includes(p.stage))&&(crystal(p)||p.types?.some(t=>types.includes(t))));
  const required=[...new Set(metadata(card).attackCosts.flatMap(a=>Object.keys(a.units)).filter(t=>t!=='Colorless'))];
  const direct=required.every(t=>ctx.energy.has(t)||(ctx.physicalBasicEnergy||[]).some(e=>e.subtype===t||e.energyType===t));
  // Do not discard a potentially payable machine when a physical Special
  // Energy has an unmodelled provider. Only rule out known fixed providers.
  const fixedNames=new Set(['Holon Energy FF','Holon Energy GL','Holon Energy WP','Strong Energy','Double Colorless Energy','Triple Acceleration Energy','Twin Energy','Darkness Energy','Metal Energy']);
  const alternate=required.every(t=>ctx.energy.has(t)||(ctx.physicalBasicEnergy||[]).some(e=>e.subtype===t||e.energyType===t)||(ctx.selectedEnergy||[]).some(e=>e.specialEnergy&&specialEnergyRecipientMet(e,recipients)&&(Number(e.effect?.provides?.[t])>0||!fixedNames.has(e.name))));
  return {recipientIds:[...new Set(recipients.map(p=>p.id))],required,direct,possible:recipients.length>0&&(direct||alternate)};
 }
 function trainerTargetRequirement(card){
  if(card?.battleFormat!=='classic'||card.kind!=='trainer')return null;
  const e=card.effect;if(!e)return null;
  if(card.id==='SNAP99-ancient-engraving'&&e.type==='searchChosen')return {selectionFilter:e.filter,roles:['search'],source:e.type};
  if(legacyMachineTargets[card.id]&&card.technicalMachine)return {legacyMachine:true,roles:['attack-support'],source:'legacy-machine'};
  if(card.id==='gym2-124'&&e.type==='gymRule'&&e.rule==='challenge:fervor')return {fervor:true,roles:['energy'],source:e.rule};
  const partnership=partnerships[card.id];
  if(partnership&&e.type==='sm7Rule'&&e.rule===partnership[0])return {partnership:partnership[1],roles:[partnership[2]],source:e.rule};
  const pick=selectionRoutes(card).find(r=>r.mode==='topPick');
  if(pick?.filter?.anyOf?.length&&pick.filter.anyOf.every(f=>['pokemon','energy'].includes(f.kind)&&f.subtype))
   return {selectionFilter:pick.filter,roles:['selection'],source:e.rule};
  if(pick?.filter?.kind==='pokemon'&&Object.keys(pick.filter).every(k=>staticSearchKeys.has(k)))
   return {filter:pick.filter,roles:['selection'],source:e.rule};
  if(e.type==='rareCandy')return {evolution:e.allowStage1?'stage1-or-stage2':'stage2',roles:['evolution'],source:'rareCandy'};
  if(e.rule==='swsh4Nessa'){const type=e.energyType||'Water';return {filter:{subtype:type},zoneAlternative:type,roles:['recovery','energy-recovery'],source:e.rule};}
  if(e.rule==='swsh2ScoopNet'&&e.allowRuleBox)return {filter:{kind:'pokemon'},roles:['recovery','retreat'],source:e.rule};
  // Typed Pokémon recipients are not interchangeable with Energy Zone types.
  // These handlers have no independent off-type payoff worth automatic slots.
  // Grant's discard recovery remains a legal manual tactic, not a deck requirement.
  if(e.type==='sm7Rule'&&e.rule==='swsh10Grant')return {filter:{kind:'pokemon',subtype:'Fighting'},roles:['damage'],source:e.rule};
  if(e.type==='sm7Rule'&&e.rule==='switchRaft'&&!e.modernExHeal)return {filter:{kind:'pokemon',subtype:'Water'},roles:['retreat','healing'],source:e.rule};
  if(e.type==='sm7Rule'&&e.rule==='sm9TopAttach'&&e.benchOnly&&e.targetFilter?.subtype&&[...TYPES,'Dragon'].includes(e.targetFilter.subtype)&&Object.keys(e.targetFilter).length===1)
   return {filter:{kind:'pokemon',subtype:e.targetFilter.subtype},roles:['energy'],source:e.rule};
  // Single-route healing: project only the immutable recipient filter. Damage
  // is a battle-state requirement, not a reason to reject a healthy deck card.
  // Attached-Energy filters and mixed benefits retain their existing handling.
  const directHeal=e.type==='heal'&&['selfActive','selfAll'].includes(e.target);
  const chosenHeal=e.type==='chooseTarget'&&e.target==='selfPokemon'&&e.effect?.type==='heal'&&e.effect.target==='selfPokemon'&&!e.effect.filter;
  if((directHeal||chosenHeal)&&e.filter&&!e.condition&&Number((directHeal?e:e.effect).amount)>0){
   const f=Object.fromEntries(Object.entries(e.filter).filter(([k,v])=>!(chosenHeal&&k==='damaged'&&v===true)));
   if(Object.keys(f).length===1&&([...TYPES,'Dragon','Fairy'].includes(f.subtype)||f.pokemonGX===true||f.megaEvolutionEx===true))
    return {filter:{kind:'pokemon',...f},roles:['healing'],source:e.type};
  }
  // Compound acceleration: only exact audited whole-card routes. The coin,
  // poison, counter and end-turn effects are not independent deck payoffs.
  // Do not require two recipients for Janine: the printed choice is up to two.
  const discard=e.type==='stadiumAction'?e.effect:e;
  if(e.type==='stadiumAction'&&discard?.type==='sm7Rule'&&discard.rule==='sm12DiscardAttach'&&discard.left===1&&discard.energyType==='Fire'&&discard.targetType==='Fire'&&discard.benchOnly===true&&discard.counterAfter===20&&discard.optional===true)
   return {filter:{kind:'pokemon',subtype:'Fire'},basicEnergySource:'Fire',roles:['energy'],source:discard.rule};
  if(e.type==='sm7Rule'&&e.rule==='sm9SearchAttach'&&e.amount===2&&e.energyTypes?.length===1&&e.energyTypes[0]==='Darkness'&&e.targetFilter?.subtype==='Darkness'&&Object.keys(e.targetFilter).length===1&&e.distinctTargets===true&&e.poisonActiveAfterAttach===true)
   return {filter:{kind:'pokemon',subtype:'Darkness'},basicEnergySource:'Darkness',roles:['energy'],source:e.rule};
  const heads=e.type==='coinFlip'&&e.tails?.type==='noop'?e.heads:null;
  if(heads?.type==='sm7Rule'&&heads.rule==='sm12DiscardAttach'&&heads.left===1&&heads.targetFilter?.stage==='Basic'&&heads.targetFilter.pokemonGX===false&&Object.keys(heads.targetFilter).length===2&&!heads.energyType)
   return {filter:{kind:'pokemon',stage:'Basic',pokemonGX:false},basicEnergySource:'any',roles:['energy'],source:heads.rule};
  if(e.type==='attachEnergyFromDiscard'&&e.target==='selfActive'&&e.amount===1&&e.filter?.kind==='pokemon'&&e.filter.nameContains==="Team Aqua's "&&Object.keys(e.filter).length===2)
   return {filter:e.filter,basicEnergySource:'any',roles:['energy'],source:e.type};
  const first=e.type==='sequence'&&e.effects?.length===2&&e.effects[1].type==='endTurn'?e.effects[0]:null;
  if(first?.type==='sm7Rule'&&first.rule==='sm9SearchAttach'&&first.amount===4&&first.energyTypes?.length===1&&first.energyTypes[0]==='Water'&&first.sameTarget===true&&first.optional===true&&!first.targetFilter)
   return {filter:{kind:'pokemon'},basicEnergySource:'Water',roles:['energy'],source:first.rule};
  // Exact single discard-attachment contracts, including equivalent reprints.
  if(e.type==='sm7Rule'&&e.rule==='sm12DiscardAttach'&&e.left===1&&e.basicOnly===true&&e.benchOnly===true&&!e.drawToAfter&&!e.condition){
   if(e.targetType==='Psychic'&&e.energyType==='Psychic'&&!e.targetFilter)return {filter:{kind:'pokemon',subtype:'Psychic'},basicEnergySource:'Psychic',roles:['energy'],source:e.rule};
   if(e.targetFilter?.nameContains==="N's "&&Object.keys(e.targetFilter).length===1&&!e.energyType)return {filter:{kind:'pokemon',nameContains:"N's "},basicEnergySource:'any',roles:['energy'],source:e.rule};
  }
  // Audited two-Energy same-recipient Supporters. Discard timing and Prize
  // conditions remain battle rules; require a potential Basic Energy source.
  if(e.type==='sm7Rule'&&e.rule==='sm12DiscardAttach'&&e.left===2&&e.basicOnly===true&&e.sameTarget===true&&e.optional===true&&e.targetFilter&&Object.keys(e.targetFilter).length===1&&
    (e.targetFilter.stage==='Stage 2'&&!e.energyType&&e.condition?.type==='ownPrizesMore'||e.targetFilter.subtype==='Metal'&&e.energyType==='Metal'&&!e.condition))
   return {filter:{kind:'pokemon',...e.targetFilter},basicEnergySource:e.energyType||'any',roles:['energy'],source:e.rule};
  if(e.type==='chooseTarget'&&e.target==='selfPokemon'&&e.filter?.subtype==='Colorless'&&e.filter.damaged===true&&e.effect?.type==='returnToHand'&&e.effect.target==='selfPokemon'&&e.effect.returnBasicEnergy===true)
   return {filter:{kind:'pokemon',subtype:'Colorless'},roles:['recovery','healing'],source:e.type};
  if(namedTargetContracts[e.rule])return {...namedTargetContracts[e.rule],source:e.rule};
  // Only unwrap a mandatory discard cost followed by a single search.
  // Mixed benefits, alternate branches and stateful filters remain for review.
  let action=e;
  if(e.type==='sequence'&&e.effects?.length===2&&['discardHand','discardChosenHand'].includes(e.effects[0].type)&&e.effects[0].side==='self')action=e.effects[1];
  else if(e.rule==='sm10Pay'&&e.after)action=e.after;
  // Preserve prior single Pokémon-target contracts; other recovery targets
  // use the actual selected cards and the Zone, not printed Pokémon typing.
  const recovery=recoveryContract(action);
  if(recovery&&!(action.type==='searchChosen'&&action.filter?.kind==='pokemon'&&Object.keys(action.filter).every(k=>staticSearchKeys.has(k))))return recovery;
  if(action.type==='returnToHand'&&action.target==='selfPokemon'&&staticRecoveryFilter(action.filter))return {filter:action.filter,roles:['recovery','retreat'],source:action.type};
  if(!searchActions.has(action.type)||!action.filter)return null;
  const f=action.filter,keys=Object.keys(f);
  const pokemonOnly=f.kind==='pokemon'||(f.kind==null&&(f.stage==='Basic'||f.pokemonGX===true));
  // Name-only deck searches (e.g. both Crystalbloom prints) may find
  // Trainers as well as Pokémon. Require a real physical target, never the
  // Energy Zone or a second copy of the search card itself.
  if(action.type==='searchChosen'&&(!action.source||action.source==='deck')&&f.kind==null&&(f.name||f.nameContains)&&keys.every(k=>staticSearchKeys.has(k)))
   return {selectionFilter:f,roles:['search'],source:action.type};
  // Audited physical-only restricted deck searches. A TAG TEAM or Prism
  // Star target can be a Trainer or Energy, not just a Pokémon. Use the
  // actual engine filter, excluding the searching card's own printed name.
  // Do not generalise to Basic Energy searches (the Zone can supply those).
  if(action.type==='searchChosen'&&(!action.source||action.source==='deck')&&
     ((keys.length===1&&(f.tag==='tag-team'||f.prismStar===true))||
      (f.kind==='pokemon'&&f.megaEvolutionEx===true&&keys.every(k=>['kind','megaEvolutionEx'].includes(k)))||
      ((f.kind==='trainer'||f.kind==null)&&keys.every(k=>['kind','trainerType','nameContains'].includes(k))&&
       (f.trainerType==='Tool'||typeof f.nameContains==='string'))))
   return {selectionFilter:f,roles:['search'],source:action.type};
  if(!pokemonOnly||!keys.every(k=>staticSearchKeys.has(k)))return null;
  return {filter:f,roles:[action.source==='discard'?'recovery':'search'],source:action.type};
 }
 function targetRequirementMet(req,ctx,card){
  const mons=ctx.pokemon;
  if(req.legacyMachine)return !!legacyMachinePlan(card,ctx)?.possible;
  if(req.fervor)return ctx.energy.has('Fire')||(ctx.physicalBasicEnergy||[]).some(e=>e.subtype==='Fire'||e.energyType==='Fire');
  if(req.partnership){
   switch(req.partnership){
    case 'memory':return mons.some(p=>p.name==='Silvally-GX');
    case 'zacian':return mons.some(p=>p.name==='Zacian V');
    case 'moonSun':return mons.some(p=>p.pokemonV&&/Espeon|Umbreon/.test(p.name));
    case 'ribbon':return mons.some(p=>p.pokemonV&&/Sylveon/.test(p.name));
    case 'ultraBeast':return mons.some(p=>p.ultraBeast);
    case 'tagTransfer':return mons.length>=2&&mons.some(p=>(p.tags||[]).includes('tag-team'));
    case 'ogreExchange':return mons.filter(p=>p.pokemonEx&&p.name?.includes('Ogerpon')).length>=2;
    default:return false;
   }
  }
  if(req.basicEnergySource){
   const type=req.basicEnergySource;
   if(!(type==='any'?ctx.energy.size>0:ctx.energy.has(type))&&!(ctx.physicalBasicEnergy||[]).some(e=>type==='any'||e.subtype===type||e.energyType===type))return false;
  }
  if(req.zoneAlternative&&ctx.energy.has(req.zoneAlternative))return true;
  if(req.excludeVAndGX)return mons.some(c=>!c.pokemonV&&!c.pokemonGX);
  if(req.basicReplacement)return new Set(mons.filter(c=>c.stage==='Basic'&&!c.pokemonEx).map(c=>normalize(c.name))).size>=2;
  if(req.evolution){
   const matches=(a,b)=>String(a||'').replace(/[’]/g,"'").replace(/\s*δ\s*$/u,'').trim()===String(b||'').replace(/[’]/g,"'").replace(/\s*δ\s*$/u,'').trim();
   return mons.some(mid=>mid.stage==='Stage 1'&&mons.some(base=>base.stage==='Basic'&&matches(mid.evolvesFrom,base.name))&&(req.evolution==='stage1-or-stage2'||mons.some(top=>top.stage==='Stage 2'&&matches(top.evolvesFrom,mid.name))));
  }
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(req.selectionFilter)return !!fx?.matchesFilter&&selectionCandidates(ctx,card).some(c=>fx.matchesFilter(c,req.selectionFilter));
  if(req.recoveryFilter){
   if(!fx?.matchesFilter)return false;
   const candidates=[...mons,...(ctx.selectedTrainers||[]).filter(c=>c.name!==card?.name),...(ctx.selectedEnergy||[])];
   // Basic Energy in the Zone can eventually enter the discard ledger. This
   // is potential eligibility, not immediate availability or acceleration.
   if(req.zone)candidates.push(...[...ctx.energy].map(subtype=>({kind:'energy',basicEnergy:true,subtype})));
   return candidates.some(c=>fx.matchesFilter(c,req.recoveryFilter));
  }
  // Missing engine matcher is not a licence to approve a restricted search.
  return !!fx?.matchesFilter&&mons.some(c=>fx.matchesFilter(c,req.filter));
 }
 const cache=new WeakMap();
 function metadata(card){
  if(!card||typeof card!=='object')return {roles:[],inflicts:[],payoffs:[],energyTypes:[],stages:[],sources:[],conditionalTypes:[],activationEnergyTypes:[]};
  const saved=cache.get(card);if(saved)return saved;
  const roles=new Set(),inflicts=new Set(),conditionalInflicts=new Set(),payoffs=new Set(),energyTypes=new Set(),stages=new Set(),sources=new Set(),requiredTeams=new Set(),preferredTeams=new Set(),requiresTools=new Set(),specialEnergyPayoffs=new Set(),specialEnergySearches=new Set();
  const effects=[card.effect,...(card.attacks||[]).map(a=>a.effect),...(Array.isArray(card.abilities)?card.abilities:card.ability?[card.ability]:[]).map(a=>a.effect)];
  const seen=new Set();
  const walk=(e)=>{
   if(!e||typeof e!=='object'||seen.has(e))return;seen.add(e);
   const t=normalize(e.type).replace(/ /g,''),s=getStatus(e.status);
   if(t==='status'&&s){if(['self','selfActive','selfPokemon'].includes(e.target))roles.add('self-status');else inflicts.add(s);}
   if(e.condition){const c=e.condition,status=getStatus(c.status);if(c.type==='opponentStatus'&&status)payoffs.add(status);}
   if(/heal|recover|rejuvenat|cure/.test(t))roles.add('healing');
   if(/draw|search|lookattop/.test(t))roles.add(t.includes('search')?'search':'draw');
   if(/attach|accelerat|moveenergy|searchenergy|energyflow|energyretrieval|energytransfer|energygain|energycharge/.test(t)&&!/discard/.test(t))roles.add('energy');
   if(/retreat|switch|moveactive/.test(t))roles.add('retreat');
   if(/discard|hand|deck|block|prevent|shuffle|lock/.test(t)&&!(e.target==='self'&&/discard/.test(t)))roles.add('disruption');
   if(/preventdamage|reducedamage|shield|damageblock/.test(t))roles.add('stall');
   const f=e.filter||{};
   if(f.subtype&&TYPES.includes(f.subtype))energyTypes.add(f.subtype);
   if(f.energyType&&TYPES.includes(f.energyType))energyTypes.add(f.energyType);
   if(f.stage)stages.add(f.stage);
   if(card.kind==='pokemon'&&f.hasSpecialEnergy===true&&e.type==='modifier')specialEnergyPayoffs.add('any-special-energy');
   // A conditional attack bonus is just as much a physical-card payoff as
   // a continuous modifier (e.g. Mist Purge). Never infer from card names.
   if(card.kind==='pokemon'&&e.condition?.type==='selfHasSpecialEnergy'&&['bonusDamage','heal'].includes(e.type))specialEnergyPayoffs.add('any-special-energy');
   if(e.energyType&&TYPES.includes(e.energyType)&&card.kind==='trainer')energyTypes.add(e.energyType);
   if(f.hasEnergyType&&TYPES.includes(f.hasEnergyType))energyTypes.add(f.hasEnergyType);
   if(f.energyTypeAtLeast?.type&&TYPES.includes(f.energyTypeAtLeast.type))energyTypes.add(f.energyTypeAtLeast.type);
   if(e.scope==='both'&&e.type==='modifier'&&f.subtype)energyTypes.add(f.subtype);
   for(const child of [e.effect,e.heads,e.tails,...(Array.isArray(e.effects)?e.effects:[])])walk(child);
  };
  effects.forEach(walk);
  const texts=[card.printedRules,card.text,...(card.attacks||[]).map(a=>a.text),...(card.abilities||[]).map(a=>a.text)].filter(Boolean).join(' ');
  const low=texts.toLowerCase();
  // Any expansion can define Special Energy via its printed type triggers and
  // named payoffs. The card's own annotations supply exact benefit semantics.
  const requiredRecipientTraits=new Set(), requiredZoneTypes=new Set(), requiredPartnerNames=new Set(), requiredTrainerNames=new Set();
  // Automatic decks reserve Whirlpool for this Dragonite to avoid a five-Energy attack plan. Manual play is still legal without it.
  if(card.id==='SNAP99-delta-6'&&card.abilities?.some(a=>a.name==='Frozen Friend'))requiredPartnerNames.add('Articuno');
  if(card.id==='SNAP99-149'&&card.abilities?.some(a=>a.name==='Whirlpool Dweller'))requiredTrainerNames.add('Whirlpool');
  if(card.effect?.rule==='sv4Sada'||card.effect?.filter?.ancient===true)requiredRecipientTraits.add('ancient');
  if(card.effect?.filter?.future===true)requiredRecipientTraits.add('future');
  if(card.effect?.rule==='founja:waterLily')requiredZoneTypes.add('Water');
  if(card.kind==='trainer'&&card.effect?.type==='searchChosen'&&(card.effect.source||'deck')==='deck'&&card.effect.filter?.basicEnergy===true&&TYPES.includes(card.effect.filter.subtype))requiredZoneTypes.add(card.effect.filter.subtype);
  for(const ability of card.abilities||[]){
   if(ability.effect?.rule==='dinnerTime114')requiredPartnerNames.add('Magikarp');
   if(ability.effect?.condition?.type==='sv4AttachedAncientCapsule')requiredTrainerNames.add('Ancient Booster Energy Capsule');
   const text=String(ability.text||'');
   if(/opponent(?:'s|’s)?[^.]{0,60}poisoned pok[eé]mon/i.test(text)&&/more damage counters|damage[^.]{0,30}more/i.test(text))payoffs.add('poison');
  }
  // Exact conditions from executable effects; no name guessing across eras.
  for(const attack of card.attacks||[]){const c=attack.effect?.condition;if(attack.effect?.type==='attackDamageGate'&&c?.type==='pokemonPresentAll'&&c.side==='self'&&c.zone==='bench')for(const name of c.names||[])requiredPartnerNames.add(name);}
  for(const ability of card.abilities||[]){const e=ability.effect;if(e?.rule==='sm10Pay'&&e.filter?.name==='Chill Teaser Toy')requiredTrainerNames.add(e.filter.name);}
  const basicEnergyTriggers=new Set();
  for(const match of texts.matchAll(/\bbasic (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy card attached\b/gi))
   basicEnergyTriggers.add(match[1][0].toUpperCase()+match[1].slice(1).toLowerCase());
  if(card.kind==='pokemon'&&/\b(?:as long as|if|for each)[^.]*?Holon Energy\b/i.test(texts))specialEnergyPayoffs.add('holon-energy');
  if(card.kind==='pokemon'&&/search your deck for a Holon Energy card/i.test(texts))specialEnergySearches.add('holon-energy');
  if(card.kind==='pokemon'&&/if [^.]*has a technical machine card attached/i.test(texts)){
   requiresTools.add('technicalMachine');
   // Do not label conditional status as guaranteed. Porygon2's Machine Burst
   // only inflicts Asleep + Burned if a Technical Machine is actually attached.
   for(const attack of card.attacks||[]){if(!/if [^.]*has a technical machine card attached/i.test(attack.text||''))continue;
    for(const [word,status] of Object.entries({asleep:'sleep',burned:'burn',poisoned:'poison',confused:'confusion',paralyzed:'paralysis'}))
      if(new RegExp('\\b'+word+'\\b','i').test(attack.text||'')){conditionalInflicts.add(status);inflicts.delete(status);}
   }
  }
  // Conditional type-changing Bodies are not printed attack costs. Record
  // their trigger Energy separately so a themed deck can activate them, and
  // distinguish a *possible* secondary type from a permanently printed type.
  const conditionalTypes=[],activationEnergyTypes=new Set(),conditionalAttackEnergyTypes=new Set();
  // A Colorless-cost move can still rely on a particular Energy for its useful
  // effect (EX Delta Species Slowking's Psychic Option). Infer the *owner's*
  // Energy requirements, not opposing Pokémon conditions or regular attack costs.
  // Per-card overrides may add less regular phrasing without inventing an
  // obligatory type for every generic Colorless attack.
  const ownName=String(card.name||'').replace(/\s*δ$/u,'').trim().replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const ownTarget=ownName?ownName+'|this\\s+Pok[eé]mon|it':'this\\s+Pok[eé]mon|it';
  const ownEnergyPattern=new RegExp('\\b(?:if|as long as|when)\\s+(?:'+ownTarget+')\\s+has\\s+(?:(?:at\\s+least\\s+\\d+|any|an?|one|two|three)\\s+)?(?:(?:basic|special)\\s+)?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal)\\s+Energy(?:\\s+cards?)?\\s+attached','gi');
  for(const attack of card.attacks||[])for(const match of String(attack.text||'').matchAll(ownEnergyPattern))
   conditionalAttackEnergyTypes.add(match[1][0].toUpperCase()+match[1].slice(1).toLowerCase());
  for(const ability of card.abilities||[]){
   if(!/^dual armou?r$/i.test(String(ability.name||'')))continue;
   const text=String(ability.text||'');
   const trigger=/has any (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) Energy attached/i.exec(text);
   const grant=/is both (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) and (Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal) type/i.exec(text);
   if(!trigger||!grant)continue;
   const req=trigger[1][0].toUpperCase()+trigger[1].slice(1).toLowerCase();
   activationEnergyTypes.add(req);
   energyTypes.add(req);
   for(const t of [grant[1],grant[2]]){
    const name=t[0].toUpperCase()+t.slice(1).toLowerCase();
    if(!(card.types||[]).includes(name))conditionalTypes.push({type:name,requiresEnergy:req});
   }
  }

  // Prefer positive action descriptions. The word "Asleep" in "can't be
  // Asleep" is neither an inflicter nor a Sleep payoff.
  for(const [phrase,status] of [['asleep','sleep'],['poisoned','poison'],['burned','burn'],['paralyzed','paralysis'],['confused','confusion']]){
   if(new RegExp(`(?:opponent(?:'s)?|defending)[^.]{0,75}(?:is now|becomes|make(?:s)?|put(?:s)?)[^.]{0,35}\\b${phrase}\\b`).test(low))inflicts.add(status);
   if(new RegExp(`(?:if|while|whenever|when)\\s+(?:the\\s+)?(?:defending\\s+pok[eé]mon|opponent(?:'s)?\\s+pok[eé]mon)[^.]{0,65}\\b(?:is|has|was)\\s+(?:already\\s+)?${phrase}\\b`).test(low))payoffs.add(status);
  }
  if(/heal \d|heal all|recover \d|remove \d+ damage/.test(low))roles.add('healing');
  if(/draw \d|draw cards|draw until/.test(low))roles.add('draw');
  if(/search your deck|search their deck/.test(low))roles.add('search');
  if(/attach.*energy|move.*energy.*pokemon/.test(low))roles.add('energy');
  if(/retreat cost|switch (?:your|this|the) active|switch .*bench/.test(low))roles.add('retreat');
  if(/discard .*opponent|opponent.*discard|opponent.*can't play|shuffle.*opponent/.test(low))roles.add('disruption');
  if(/prevent all damage|takes? \d+ less damage/.test(low))roles.add('stall');
  // A card's condition can be in an activated/passive rule rather than attacks.
  // Infer *target restrictions* only for Trainers: a Pokémon's mention of a
  // type describes its own effects, not what support Pokémon are legal.
  if(card.kind==='trainer'){
   // Most later eras implement Trainers through a named 'neoRule' handler.
   // Those handlers deliberately don't duplicate their actions in the effect
   // tree. Without carefully extracting the printed actions, strong cards
   // such as Dusk Ball, Quick Ball, Oracle and Underground Expedition all
   // score as useless generic filler, while four weak draw cards dominate.
   const printed=String(card.text||card.printedRules||'').toLowerCase();
   if(/(?:\bsearch\b[^.]{0,90}\b(?:deck|discard pile)\b|\bchoose\b[^.]{0,75}\b(?:cards?|pok[eé]mon)\b[^.]{0,65}\b(?:hand|deck)\b|\blook at the top\b[^.]{0,80}\bchoose\b)/i.test(printed))roles.add('search');
   if(/\bdraw\s+(?:up to\s+)?(?:one|two|three|four|five|six|seven|\d+)\s+cards?\b|\bdraw\s+(?:cards?|until)\b/i.test(printed))roles.add('draw');
   if(/\bheal\s+(?:all|\d+)|\bremove\s+(?:all|\d+)\s+damage counters\b/i.test(printed))roles.add('healing');
   if(/\b(?:switch (?:your|the) (?:Active )?Pok[eé]mon|switch one of your|retreat cost is reduced|retreat cost.*less)\b/i.test(printed))roles.add('retreat');
   if(/\battach\b[^.]{0,65}\benergy\b/i.test(printed))roles.add('energy');
   if(/\bopponent\b[^.]{0,55}\b(?:discard|shuffle|can't play|cannot play)\b/i.test(printed))roles.add('disruption');
   for(const type of TYPES){
    // A Fossil enters play AS a Colorless Basic; it does not need another
    // Colorless Pokémon in the deck. Preserve genuine typed effect metadata.
    if(type==='Colorless'&&card.effect?.type==='playFossil')continue;
    const r=new RegExp(`\\b${type} (?:Energy|Pok[eé]mon)\\b`,'i');
    if(r.test(texts)&&!(/opponent(?:'s|s)?[^.]{0,45}\b(?:Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal)\b/i.test(texts)))energyTypes.add(type);
   }
   if(/Basic Pok[eé]mon(?: in play| you control| have)/i.test(texts)&&/retreat|attach|attack|damage|heal/i.test(texts))stages.add('Basic');
  }
  // Set-owned rule annotations supplement generic effect-tree inference.
  // This is especially important for named legacy effects / triggered Powers.
  for(const override of [extra[card.id],card.deckMeta]){
   if(!override)continue;
   for(const x of override.roles||[])roles.add(x);
   for(const x of override.inflicts||[])inflicts.add(x);
   for(const x of override.payoffs||[])payoffs.add(x);
   for(const x of override.energyTypes||[])energyTypes.add(x);
   for(const x of override.conditionalAttackEnergyTypes||[])if(TYPES.includes(x)&&x!=='Colorless')conditionalAttackEnergyTypes.add(x);
   for(const x of override.stages||[])stages.add(x);
   for(const x of override.requiredTeams||[])requiredTeams.add(x);
   for(const x of override.preferredTeams||[])preferredTeams.add(x);
   for(const x of override.requiresTools||[])requiresTools.add(x);
   for(const x of override.specialEnergyPayoffs||[])specialEnergyPayoffs.add(x);
   for(const x of override.specialEnergySearches||[])specialEnergySearches.add(x);
   for(const condition of override.specialEnergyConditions||[])if(condition.basicEnergy)basicEnergyTriggers.add(condition.basicEnergy);
  }
  // Restrict inferred roles to what these printed Trainers actually accomplish.
  if(card.id==='ex5-92')roles.delete('disruption');
  if(card.id==='ex5-90')roles.delete('damage');
  // EX Team Rocket Returns Supporter names contain generic discard/shuffle
  // words, but these cards do not disrupt an opponent's hand as an effect.
  if(['ex7-83','ex7-84','ex7-87','ex7-88','ex7-90','ex7-111'].includes(card.id))roles.delete('disruption');
  if(['ex7-84','ex7-111'].includes(card.id))roles.delete('draw');
  if(card.id==='ex7-111')roles.delete('search');
  // Lady Outing searches eligible Basic Energy from the Classic Zone since C-ENERGY-002.
  // Shuffle/discard language in Supporter reminder text does NOT disrupt opponents.
  if(card.id==='ex8-87')roles.delete('disruption');
  // The generic printed-text scan above sees the condition name, but these
  // statuses are not inflicted unless the required Tool is actually present.
  if(conditionalInflicts.size&&!((card.attacks||[]).some(a=>!/technical machine card/i.test(a.text||'')&&/is now (asleep|burned|poisoned|paralyzed|confused)/i.test(a.text||''))))
   for(const status of conditionalInflicts)inflicts.delete(status);
  if(card.kind==='pokemon')for(const t of card.types||[])sources.add(t);
  const selection=selectionRoutes(card);
  if(selection.length){roles.add('selection');if(selection.some(r=>r.mode==='deckSearch'))roles.delete('search');}
  const targetRequirement=trainerTargetRequirement(card);
  if(targetRequirement&&!targetRequirement.legacyMachine&&!targetRequirement.fervor){roles.clear();energyTypes.clear();stages.clear();for(const role of targetRequirement.roles)roles.add(role);}
  const owner=ownerRequirement(card);
  if(owner){roles.clear();energyTypes.clear();stages.clear();for(const role of owner.roles)roles.add(role);}
  const modifiers=modifierRoutes(card),tradeoffs=tradeoffRoutes(card),preservation=preservationRoutes(card);
  if(preservation.length){roles.clear();energyTypes.clear();stages.clear();roles.add("preservation-support");if(preservation[0].kind==="drawRecovery")roles.add("draw");}
  if(tradeoffs.length){roles.clear();energyTypes.clear();stages.clear();roles.add("tradeoff-support");}
  if(modifiers.length){
   // Exact modifier recipient filters supersede broad printed text inference,
   // especially gloves whose type refers to the opponent, not the holder.
   energyTypes.clear();stages.clear();
   if(modifiers[0].activation)roles.clear(); // avoid misleading generic retreat/stall/damage bonuses
   roles.add('modifier-support');
  }
  const attackCosts=(card.attacks||[]).map(a=>{const symbols=Array.isArray(a.cost)?a.cost:typeof a.cost==='string'?[...a.cost]:[];const units={};for(const symbol of symbols){const type=COST_TYPES[symbol]||symbol;units[type]=(units[type]||0)+1;}return {name:a.name,units,total:symbols.length};});
  const traits=['ancient','future','tera','ruleBox','pokemonEx','pokemonGX','pokemonV','tagTeam','radiant','singleStrike','rapidStrike','fusionStrike','teamPlasma'].filter(t=>card[t]===true);
  const result=Object.freeze({preservationRoutes:preservation,tradeoffRoutes:tradeoffs,modifierRoutes:modifiers,selectionRoutes:selection,knockoutRoutes:knockoutRoutes(card),mobilityRoutes:mobilityRoutes(card),teamSupportRoutes:teamSupportRoutes(card),boardRequirement:boardRequirement(card),trainerTargetRequirement:targetRequirement,ownerRequirement:owner,copyRoutes:copyRoutes(card),exhaustionRoutes:exhaustionRoutes(card),denialRoutes:denialRoutes(card),spreadRoutes:spreadRoutes(card),defensiveRoutes:defensiveRoutes(card),retreatPressure:retreatPressure(card),resourceRoutes:resourceRoutes(card),attackCosts,traits,evolvesFrom:card.evolvesFrom||null,roles:[...roles],inflicts:[...inflicts],payoffs:[...payoffs],energyTypes:[...energyTypes],stages:[...stages],sources:[...sources],conditionalTypes,activationEnergyTypes:[...activationEnergyTypes],conditionalAttackEnergyTypes:[...conditionalAttackEnergyTypes],requiredTeams:[...requiredTeams],preferredTeams:[...preferredTeams],requiresTools:[...requiresTools],conditionalInflicts:[...conditionalInflicts],basicEnergyTriggers:[...basicEnergyTriggers],requiredRecipientTraits:[...requiredRecipientTraits],requiredZoneTypes:[...requiredZoneTypes],requiredPartnerNames:[...requiredPartnerNames],requiredTrainerNames:[...requiredTrainerNames],optionalPartners:printedPartners(card),specialEnergyConditions:card.deckMeta?.specialEnergyConditions||[],specialEnergyPayoffs:[...specialEnergyPayoffs],specialEnergySearches:[...specialEnergySearches]});
  cache.set(card,result);return result;
 }
 // Audited Trainer engine contracts. Exact recipient, useful Energy type and
 // actual supply are separate from generic roles. Do not infer restrictions
 // from a Trainer's name fragment or the mere presence of an Energy Zone.
 const trainerResourceContracts=Object.freeze({
  "Professor Sada's Vitality":{source:'discard',trait:'ancient'},
  'Reboot Pod':{source:'discard',trait:'future'},
  'Melony':{source:'discard',type:'Water',trait:'pokemonV'},
  'Dark Patch':{source:'discard',type:'Darkness',recipientType:'Darkness'},
  'Aqua Patch':{source:'discard',type:'Water',recipientType:'Water'},
  'Metal Saucer':{source:'discard',type:'Metal',recipientType:'Metal'},
  'Welder':{source:'hand',type:'Fire'},
  "Gardenia's Vigor":{source:'hand',type:'Grass'}
 });
 function trainerResourceRequirement(card){return card?.kind==='trainer'?trainerResourceContracts[card.name]||null:null;}
 function trainerResourceTypes(card,ctx){
  const req=trainerResourceRequirement(card);if(!req)return [];
  const recipients=ctx.pokemon.filter(p=>(!req.trait||(req.trait==='pokemonV'?(p.pokemonV===true):p[req.trait]===true))&&(!req.recipientType||p.types?.includes(req.recipientType)));
  return [...ctx.energy].filter(type=>(!req.type||type===req.type)&&recipients.some(p=>{const d=energyDemand(p);return d.units[type]>0||d.units.Colorless>0;}));
 }
 // Recovering Energy cannot by itself create a discard pile: a legacy
 // Energy Retrieval discard payment is not a reliable initial outlet.
 function trainerEngineOutlet(card,type){return card?.kind==='trainer'&&card.name!=='Energy Retrieval'&&metadata(card).resourceRoutes.some(r=>seedsDiscard(r,type));}
 function trainerEngineSupply(card,type){return card?.kind==='trainer'&&metadata(card).resourceRoutes.some(r=>supplies(r,type));}
 function trainerResourcePlan(card,ctx){
  const req=trainerResourceRequirement(card);if(!req)return null;
  for(const type of trainerResourceTypes(card,ctx)){
   const sources=ctx.resourceCards.filter(c=>c.name!==card.name&&trainerEngineSupply(c,type));
   // Physical Basic Energy can also be drawn naturally in legacy/manual decks.
   const physical=ctx.physicalBasicEnergy.some(c=>c.types?.includes(type)||c.energyType===type||c.name===type+' Energy');
   if(!sources.length&&!physical)continue;
   const outlets=req.source==='discard'?ctx.resourceCards.filter(c=>c.name!==card.name&&trainerEngineOutlet(c,type)):[];
   if(req.source==='discard'&&!outlets.length)continue;
   if(req.source==='discard'&&!physical&&!sources.some(s=>outlets.some(o=>o.name!==s.name)))continue;
   return {cardId:card.id,type,source:req.source,sources:[...new Set(sources.map(c=>c.id))],outlets:[...new Set(outlets.map(c=>c.id))],physical};
  }
  return null;
 }
 function context(pokemon=[],energy=[],theme='any',primaryPokemon=null){
  const mons=pokemon.filter(x=>x?.kind==='pokemon'),profile=mons.map(metadata),technicalMachinePresent=pokemon.some(x=>x?.technicalMachine),teams=new Set(mons.flatMap(c=>{const team=c.deckMeta?.team||(c.name?.startsWith("Team Aqua's")?'aqua':c.name?.startsWith("Team Magma's")?'magma':/^(?:Dark |Rocket's )/.test(c.name||'')?'rocket':null);return team?[team]:[];})),statusInflict=new Set(profile.flatMap(p=>[...p.inflicts,...(technicalMachinePresent?p.conditionalInflicts||[]:[])])),payoffs=new Set(profile.flatMap(p=>p.payoffs)),types=new Set([...energy,...mons.flatMap(c=>c.types||[]),...profile.flatMap(m=>m.conditionalTypes.filter(x=>energy.includes(x.requiresEnergy)).map(x=>x.type))]),stages=new Set(mons.map(c=>c.stage));
  return {pokemon:mons,primaryPokemon,selectedTrainers:pokemon.filter(c=>c?.kind==='trainer'),selectedEnergy:pokemon.filter(c=>c?.kind==='energy'),resourceCards:pokemon.filter(c=>c?.kind==='trainer'&&metadata(c).resourceRoutes.length),physicalBasicEnergy:pokemon.filter(c=>c?.basicEnergy),energy:new Set(energy),types,stages,teams,statusInflict,payoffs,toolPayoffs:new Set(profile.flatMap(p=>p.requiresTools||[])),
   specialEnergyPayoffs:new Set(profile.flatMap(p=>p.specialEnergyPayoffs||[])),
   specialEnergySearches:new Set(profile.flatMap(p=>p.specialEnergySearches||[])),optionalPartnerNames:new Set(profile.flatMap(p=>(p.optionalPartners||[]).map(x=>normalize(x.name)))),
   theme:THEMES.some(t=>t.id===theme)||['spread','energy-denial','mill','hand-disruption','attack-copy'].includes(theme)?theme:'any'};
 }
 // Static recipient restrictions audited against ordinary, unsuppressed
 // physicalHandEnergyTargetLegal. This is a planning check, not battle legality:
 // suppression, temporary board effects and attachment costs remain engine rules.
 const restrictedEnergyRecipients=new Map();
 for(const [ids,match] of [
  [['swsh5-140','swsh5-182','swsh6-159'],p=>!!p.rapidStrike],
  [['swsh5-141','swsh5-183','swsh6-157'],p=>!!p.singleStrike],
  [['swsh8-244'],p=>!!p.fusionStrike],
  [['sv10-182','me2pt5-217'],p=>String(p.name||'').startsWith("Team Rocket's ")],
  [['ex4-86','dc1-33'],p=>String(p.name||'').startsWith("Team Aqua's")],
  [['ex4-87','dc1-34'],p=>String(p.name||'').startsWith("Team Magma's")],
  [['ex7-95'],p=>/^(?:Dark |Rocket's )/.test(p.name||'')],
  [['neo4-16'],p=>/^(?:Light |Shining )/.test(p.name||'')],
  [['ex4-88','ex9-87','ex14-88','pop5-4','ex8-95','ex15-89','pop4-10'],p=>['Stage 1','Stage 2'].includes(p.stage)&&!p.pokemonEx],
  [['ex8-93','ex15-87','pop5-8','ex10-98'],p=>['Stage 1','Stage 2'].includes(p.stage)],
  [['sm10-190','sm10-234'],p=>['Stage 1','Stage 2','BREAK'].includes(p.stage)],
  [['ecard2-145'],p=>!['Basic','Baby'].includes(p.stage)],
  [['xy3-103'],p=>p.types?.includes('Grass')],
  [['xy3-104','xy10-115'],p=>p.types?.includes('Fighting')],
  [['xy4-112'],p=>p.types?.includes('Psychic')],
  [['xy5-143'],p=>p.types?.includes('Metal')],
  [['xy5-144'],p=>p.types?.includes('Fairy')],
  [['xy6-97'],p=>p.types?.includes('Dragon')],
  [['xy7-82'],p=>p.types?.includes('Darkness')],
  [['xy7-83'],p=>p.types?.includes('Lightning')],
  [['xy8-151'],p=>p.types?.includes('Fire')],
  [['xy9-113'],p=>p.types?.includes('Water')]
 ])for(const id of ids)restrictedEnergyRecipients.set(id,match);
 function specialEnergyRecipientRequirement(card){return card?.specialEnergy&&restrictedEnergyRecipients.has(card.id);}
 function specialEnergyRecipientMet(card,pokemon){
  if(!specialEnergyRecipientRequirement(card))return true;
  return (pokemon||[]).some(p=>p?.kind==='pokemon'&&restrictedEnergyRecipients.get(card.id)(p));
 }
 // These printed type bonuses are not recipient restrictions. Off-type
 // attachment can still pay an attack, and temporary effective types can
 // activate the bonus in battle. Only use the printed types for planning.
 const typedEnergyBonuses=new Map();
 for(const [ids,type,filler] of [
  [['swsh2-172'],'Psychic',true], [['swsh2-173','me5-84'],'Lightning',true],
  [['swsh3-174'],'Fire',true], [['swsh3-175','me5-83'],'Darkness',true],
  [['swsh3-176'],'Colorless',true], [['swsh4-162','me3-86','me6-133'],'Grass',true],
  [['swsh4-163','me4-85'],'Metal',true], [['swsh4-164','me3-87'],'Fighting',true],
  [['swsh4-165','me4-84','me6-132'],'Water',true],
  [['me3-88'],'Psychic',false], [['me4-86','me6-134'],'Fire',false]
 ])for(const id of ids)typedEnergyBonuses.set(id,Object.freeze({type,filler}));
 function specialEnergyTypeBonus(card){return card?.specialEnergy?typedEnergyBonuses.get(card.id)||null:null;}
 function specialEnergyTypeBonusMet(card,pokemon){
  const bonus=specialEnergyTypeBonus(card);return !bonus||(pokemon||[]).some(p=>p?.kind==='pokemon'&&p.types?.includes(bonus.type));
 }
 // Exact audited legacy bonuses. Potential benefits, not attachment restrictions.
 const legacyEnergyBonuses=Object.freeze({
  'ex13-95':{type:'Metal',role:'damage-reduction',amount:10},
  'col1-87':{type:'Metal',role:'damage-reduction',amount:10},
  'hgss3-80':{type:'Metal',role:'damage-reduction',amount:10},
  'col1-86':{type:'Darkness',role:'active-damage',amount:10},
  'hgss3-79':{type:'Darkness',role:'active-damage',amount:10},
  'xy3-104':{type:'Fighting',role:'active-damage',amount:20},
  'xy10-115':{type:'Fighting',role:'active-damage',amount:20}
 });
 function legacyEnergyBonusPlan(card,pokemon){
  const bonus=card?.specialEnergy&&legacyEnergyBonuses[card.id];if(!bonus)return null;
  const recipients=(pokemon||[]).filter(p=>p?.kind==='pokemon'&&p.types?.includes(bonus.type)&&
   (bonus.role==='damage-reduction'||(p.attacks||[]).some(a=>a.implemented!==false&&a.effect?.type!=='unimplemented'&&Number(a.damage)>0)));
  return {...bonus,recipientIds:[...new Set(recipients.map(p=>p.id))]};
 }
 // Score Special Energy separately from Trainers. Basic Energy triggers only
 // count if the shared Basic Energy Zone supplies that type; this prevents a
 // Metal-only deck from pretending it has Grass to activate Holon Energy GL.
 function specialEnergyScore(card,ctx){
  if(!card?.specialEnergy)return -Infinity;
  const meta=metadata(card),eligible=(ctx.pokemon||[]).filter(c=>!c.pokemonEx&&!c.isEx);
  const conditions=(meta.specialEnergyConditions||[]).filter(c=>ctx.energy.has(c.basicEnergy)&&(!c.excludePokemonEx||eligible.length));
  const holon=/^Holon Energy (?:FF|GL|WP)$/.test(card.name||'');
  if(!holon)return -Infinity; // Other Special Energy keeps its own existing rules.
  // A Basic pre-evolution in a Pokémon-ex core is not a reason to include
  // protective Energy whose printed effects are disabled on the evolved ex.
  if(ctx.primaryPokemon?.pokemonEx||ctx.primaryPokemon?.isEx)return -Infinity;
  const payoff=ctx.specialEnergyPayoffs?.has('holon-energy')&&eligible.length>0;
  const search=ctx.specialEnergySearches?.has('holon-energy')&&eligible.length>0;
  if(!conditions.length&&!payoff&&!search)return -Infinity;
  // Named printed payoff is more important than a generic protective effect.
  // Extra points reward actual matching Basic types rather than the card's name.
  return (payoff?150:0)+(search?50:0)+conditions.length*70+(eligible.length?10:0);
 }
 // Double Colorless or eligible Twin Energy earns a slot for a payable repeatable attack that
 // actually consumes both units. Classic's hand attachment is independent
 // of the Zone; one Colorless is usable but does not exploit the double unit.
 // Printed demand only: no speculative cost reductions or one-shot attacks.
 function doubleColorlessRoutes(card,mon,energy=[]){
  if(!card?.specialEnergy||card.effect?.provides?.Colorless!==2||mon?.kind!=='pokemon')return [];
  const twin=['swsh2-174','swsh2-209'].includes(card.id);
  // Twin remains attachable to V/GX, but provides only one unit there.
  if(card.name!=='Double Colorless Energy'&&(!twin||mon.pokemonV||mon.pokemonGX))return [];
  const zone=new Set(energy);
  return (mon.attacks||[]).filter(a=>!a.gxAttack&&!a.vstarPower&&!a.oncePerGame&&a.implemented!==false&&a.effect?.type!=='unimplemented').map(a=>{
   const symbols=Array.isArray(a.cost)?a.cost:[...String(a.cost||'')];
   const colorless=symbols.filter(s=>s==='C'||s==='Colorless').length;
   return {attack:a.name,colorless,typed:symbols.filter(s=>s!=='C'&&s!=='Colorless').map(s=>COST_TYPES[s]||s)};
  }).filter(r=>r.colorless>=2&&r.typed.every(t=>zone.has(t)));
 }
 // Conditional acceleration is evidence of a possible attack route, never a
 // guarantee of current payment. Keep printed fallback and attachment legality separate.
 function conditionalEnergyRoutes(card,mon,energy=[],roster=[]){
  if(!card?.specialEnergy||mon?.kind!=='pokemon'||!specialEnergyRecipientMet(card,[mon]))return [];
  const id=card.id, evolved=['Stage 1','Stage 2'].includes(mon.stage),stage2=mon.stage==='Stage 2';
  const ruleBox=!!(mon.ruleBox||mon.pokemonV||mon.pokemonVMAX||mon.pokemonGX||mon.isPokemonGX||mon.pokemonEX||mon.pokemonEx||mon.isEx||mon.prismStar||mon.isLevelX||mon.breakEvolution||mon.megaEvolution||Number(mon.prizeCards||0)>1||/\b(?:V|VMAX|VSTAR|GX|EX|ex|LV\.X|BREAK)$/.test(mon.name||''));
  let units=0,rainbow=false,condition='',priority=0,limit=1;
  if(['sv5-162'].includes(id)&&stage2){units=2;rainbow=true;condition='Stage 2 recipient; uses the ACE SPEC slot';priority=80;}
  else if(['ex4-88','ex9-87','ex14-88','pop5-4'].includes(id)&&evolved&&!mon.pokemonEx){units=2;rainbow=true;condition='eligible evolved non-ex recipient';priority=85;limit=2;}
  else if(['swsh9-151','swsh10-216'].includes(id)){units=2;condition='attack damage reduced by 20';priority=65;limit=2;}
  else if(['sm10-190','sm10-234','ecard2-145','ex8-93','ex10-98','ex15-87','pop5-8','rsv10pt5-86','me2-124'].includes(id)&&(['Stage 1','Stage 2','BREAK'].includes(mon.stage)||['rsv10pt5-86','me2-124'].includes(id)&&['VMAX','VSTAR'].includes(mon.stage))){units=3;condition='eligible evolution; discarded at end of turn'+(['ecard2-145','ex8-93','ex10-98','ex15-87','pop5-8'].includes(id)?'; prevents retreat':'');priority=55;}
  else if(['sv2-192','sv4-266'].includes(id)&&evolved&&!ruleBox){units=3;rainbow=true;condition='only while behind on Prizes; otherwise one Colorless';priority=40;}
  else if(['sm4-100','sm4-122'].includes(id)&&!mon.pokemonGX&&!mon.isPokemonGX&&!mon.pokemonEX&&!mon.pokemonEx&&!mon.isEx){units=2;rainbow=true;condition='only while behind on Prizes; otherwise one Colorless';priority=35;}
  else if(['ex8-95','ex15-89','pop4-10'].includes(id)&&evolved&&!mon.pokemonEx){units=3;rainbow=true;condition='eligible evolution and behind on Prizes; otherwise one Colorless';priority=40;}
  else if(id==='pl2-102'&&mon.stage!=='Level-Up'){units=2;condition='only while behind on Prizes; otherwise one Colorless';priority=30;}
  else if(id==='sm5-136'&&stage2&&roster.filter(p=>p?.kind==='pokemon'&&p.stage==='Stage 2').length>=3){units=4;rainbow=true;condition='requires three Stage 2 Pokémon in play; otherwise one unit';priority=25;}
  if(!units)return [];
  const zone=new Set(energy);
  return (mon.attacks||[]).filter(a=>!a.gxAttack&&!a.vstarPower&&!a.oncePerGame&&a.implemented!==false&&a.effect?.type!=='unimplemented').flatMap(a=>{
   const cost=(Array.isArray(a.cost)?a.cost:[...String(a.cost||'')]).map(k=>COST_TYPES[k]||k);
   const colorless=cost.filter(t=>t==='Colorless').length,missing=cost.filter(t=>t!=='Colorless'&&!zone.has(t)).length;
   if(cost.length<units||(!rainbow&&(colorless<units||missing))||(rainbow&&missing>units))return [];
   return [{attack:a.name,units,rainbow,condition,priority,limit}];
  });
 }
 // Audited unconditional attachment candidates for an any-Special-Energy
 // payoff. These are legal on ordinary ex as well as non-Rule-Box Pokemon.
 // Conditional bonus providers may supply Colorless, but are not preferred
 // over useful unconditional effects. Unknown/restricted prints stay out.
 const generalSpecialNames=new Map(['Mist Energy','Therapeutic Energy','Medical Energy','Jet Energy','Gift Energy','Lucky Energy','Draw Energy','Capture Energy','Weakness Guard Energy','Full Heal Energy','Potion Energy','Recycle Energy','Rescue Energy','Double Colorless Energy','Luminous Energy','Boomerang Energy','Enriching Energy','Legacy Energy','Double Turbo Energy','Reversal Energy','Neo Upper Energy','Spiky Energy'].map((n,i)=>[n,100-i*3]));
 function generalSpecialEnergyScore(card,mon){
  if(!card?.specialEnergy||!mon)return -Infinity;
  // Twin is a low-priority physical payoff candidate only on recipients
  // with a real two-Colorless demand; do not treat its V/GX fallback as acceleration.
  if(['swsh2-174','swsh2-209'].includes(card.id))return !mon.pokemonV&&!mon.pokemonGX&&(mon.attacks||[]).some(a=>!a.gxAttack&&!a.vstarPower&&!a.oncePerGame&&a.implemented!==false&&a.effect?.type!=='unimplemented'&&[...a.cost||''].filter(k=>k==='C'||k==='Colorless').length>=2)?45:-Infinity;
  if(!generalSpecialNames.has(card.name))return -Infinity;
  const demand=energyDemand(mon),provides=card.effect?.provides||{};
  if(!(demand.units.Colorless>0)&&!provides.Miracle&&card.name!=='Luminous Energy')return -Infinity;
  // Do not prefer damage penalties or consume an ACE SPEC slot merely for
  // a passive payoff; the final fallback may still use these legal cards.
  return generalSpecialNames.get(card.name)-(card.aceSpec?30:0)-(card.name==='Double Turbo Energy'?20:0);
 }
 // Exact recipients are a hard prerequisite, not a type-synergy bonus.
 // Match printed full names, just as the battle handler does: a TAG TEAM
 // containing Magikarp is not named Magikarp, and Golem-GX is not Golem.
 const namedTrainerRecipients=Object.freeze({
  sm115WaterCommand:Object.freeze(['Psyduck','Horsea','Staryu','Starmie-GX','Magikarp','Gyarados','Lapras']),
  sm115BrockTraining:Object.freeze(['Geodude','Graveler','Golem','Onix-GX','Cubone','Rhyhorn','Rhydon','Sudowoodo'])
 });
 function trainerScore(card,ctx){
  if(!card||card.kind!=='trainer')return -Infinity;
  const owner=ownerRequirement(card);if(owner&&!ownerRequirementMet(owner,ctx))return -Infinity;
  const recipients=namedTrainerRecipients[card.effect?.rule];
  if(recipients&&!ctx.pokemon.some(p=>recipients.includes(p.name)))return -Infinity;
  if(!card||card.kind!=='trainer')return -Infinity;
  // Physical named Energy cannot be manufactured by the Basic Energy Zone.
  if(card.effect?.rule==='swsh5Urn'&&(!ctx.selectedEnergy.some(e=>e.name==='Single Strike Energy')||!ctx.pokemon.some(m=>m.singleStrike)))return -Infinity;
  if(card.effect?.rule==='bw8:colressMachine'&&(!ctx.selectedEnergy.some(e=>e.name==='Plasma Energy')||!ctx.pokemon.some(m=>m.teamPlasma)))return -Infinity;
  const p=metadata(card);
  if(!boardRequirementMet(card,ctx))return -Infinity;
  if(p.trainerTargetRequirement&&!targetRequirementMet(p.trainerTargetRequirement,ctx,card))return -Infinity;
  if(['mill','hand-disruption'].includes(ctx.theme)&&p.exhaustionRoutes.some(r=>r.role==='resetHand'||ctx.theme==='mill'&&r.role==='recycleHand'))return -Infinity;
  if(trainerResourceRequirement(card)&&!trainerResourcePlan(card,ctx))return -Infinity;
  if(p.requiredRecipientTraits.some(t=>!ctx.pokemon.some(mon=>mon[t]===true)))return -Infinity;
  if(p.requiredZoneTypes.some(t=>!ctx.energy.has(t)||!ctx.pokemon.some(mon=>mon.types?.includes(t)||metadata(mon).attackCosts.some(a=>a.units[t]>0))))return -Infinity;
  // An Archie/Magma Belt/Team-specific TM with no matching Team Pokemon is
  // a dead card regardless of its generic 'search' or 'disruption' tag.
  if(p.requiredTeams.length&&!p.requiredTeams.some(t=>ctx.teams?.has(t)))return -Infinity;
  if(['ex7-87','ex7-89','ex7-90'].includes(card.id)&&!ctx.pokemon.some(p=>/^(Dark |Rocket's )/.test(p.name||'')))return -Infinity;
  if(['ex8-93','ex8-95','pop4-10','pop5-4','pop5-8'].includes(card.id)&&!ctx.pokemon.some(p=>['Stage 1','Stage 2'].includes(p.stage)&&!p.pokemonEx))return -Infinity;
  if(card.id==='ex8-89'&&!ctx.pokemon.some(p=>['Stage 1','Stage 2'].includes(p.stage)&&!p.pokemonEx))return -Infinity;
  // Ancient Technical Machines only attach to non-ex Evolved Pokémon without an owner name.
  // A Stage 1 Pokémon-ex does not make these Tools playable.
  if(['ex5-84','ex5-85','ex5-86'].includes(card.id)&&!ctx.pokemon.some(c=>['Stage 1','Stage 2'].includes(c.stage)&&!c.pokemonEx&&!c.isEx&&!/^(?:Team Aqua's|Team Magma's|Brock's|Misty's|Lt. Surge's|Erika's|Koga's|Blaine's|Sabrina's|Giovanni's|Rocket's)/.test(c.name||'')))return -Infinity;
  // DP6 Technical Machine TS-1 is only helpful with actual evolving lines.
  // Basic -> LV.X is *not* an Evolution for Evoluter's printed search.
  if(card.id==='dp6-136'){
    const names=new Set(ctx.pokemon.map(c=>c.name));
    if(!ctx.pokemon.some(c=>['Stage 1','Stage 2'].includes(c.stage)&&names.has(c.evolvesFrom)))return -Infinity;
  }
  // Desert Ruins damages every high-HP Pokémon-ex between turns, including yours.
  // Avoid undermining our own featured ex line during automatic building.
  if(card.id==='ex5-88'&&ctx.pokemon.some(c=>c.pokemonEx||c.isEx))return -Infinity;
  // EX Unseen Forces Energy Root trades away the wearer's Poké-Power/Body.
  // It is legal to equip an ability Pokémon, but not useful in an auto deck
  // with no legal ability-free holder. Treat it as +HP stall support only
  // when a recipient actually benefits rather than losing essential synergy.
  if(card.id==='ex10-83'){
    const legal=ctx.pokemon.filter(c=>!c.pokemonEx&&!c.isEx&&
      !/^(?:Dark |Rocket's |Team Aqua's |Team Magma's |Brock's |Misty's |Lt\. Surge's |Erika's |Koga's |Blaine's |Sabrina's |Giovanni's )/.test(c.name||''));
    if(!legal.some(c=>!((c.abilities||[]).length||c.ability)))return -Infinity;
  }

  // XY10 Fates Collide: the generic effect parser cannot infer the named
  // Power Memory recipient or the *attached* Fairy Energy prerequisite.
  // Check actual deck Pokémon and the chosen Basic Energy Zone. A Fairy-type
  // Pokémon with only Metal Energy cannot activate Fairy Drop/Garden.
  if(card.id==='xy10-108'&&!ctx.pokemon.some(p=>['xy10-54','xy10-54a'].includes(p.id)))return -Infinity;
  if(['xy10-99','xy10-100'].includes(card.id)&&!ctx.energy.has('Fairy'))return -Infinity;
  if(card.id==='xy10-95'&&!ctx.pokemon.some(p=>
    ['Stage 1','Stage 2'].includes(p.stage)&&ctx.pokemon.some(b=>b.name===p.evolvesFrom)))return -Infinity;
  // Mega Catcher is legal counterplay but an unknown opponent's Mega is not
  // an automatically reliable 30-card synergy. Never mark it inherently dead
  // in a manual list; its exclusion from generic filler is a builder choice.
  if(card.id==='xy10-108'&&ctx.pokemon.some(p=>['xy10-54','xy10-54a'].includes(p.id)))return 125;
  // Exact hard mismatch: never add Stadiums or Tools that only improve Pokémon
  // types and evolution stages absent from the target deck. This is separate
  // from their generic usefulness and does not force a matching type in the
  // Energy Zone when the card explicitly affects a Pokémon type.
  const dragoniteWhirlpool=card.id==='SNAP99-whirlpool'&&ctx.pokemon.some(c=>c.id==='SNAP99-149');
  if(!dragoniteWhirlpool&&!p.trainerTargetRequirement?.legacyMachine&&p.energyTypes.length&&!p.energyTypes.some(t=>ctx.types.has(t)))return -Infinity;
  if(p.stages.length&&!p.stages.some(s=>ctx.stages.has(s)))return -Infinity;
  // Conditional payoff without any source is usually dead. A Sleep-themed deck
  // can take a Sleep enabler even before its other attackers have been chosen.
  if(p.payoffs.length&&!p.payoffs.some(s=>ctx.statusInflict.has(s)||p.inflicts.includes(s)))return -Infinity;
  let score=8;
  const value={draw:37,search:35,healing:20,energy:25,retreat:16,disruption:15,stall:18,evolution:26,recovery:19,'energy-recovery':12,damage:16,'prize-support':12,'type-support':10,'attack-support':12};
  for(const role of p.roles)score+=value[role]||0;
  if(p.inflicts.includes(ctx.theme))score+=70;
  if(p.payoffs.includes(ctx.theme))score+=70;
  if(statusPressureThemes.includes(ctx.theme)&&ctx.statusInflict.has(ctx.theme))score+=p.retreatPressure.some(r=>r.source==='trainer'&&!r.symmetric&&(!r.status||r.status===ctx.theme))?65:0;
  if(['mill','hand-disruption'].includes(ctx.theme)&&p.exhaustionRoutes.some(r=>exhaustionEligible(r,ctx.theme)))score+=Math.max(...p.exhaustionRoutes.filter(r=>exhaustionEligible(r,ctx.theme)).map(exhaustionScore));
  if(ctx.theme==='energy-denial'&&p.denialRoutes.length)score+=Math.max(...p.denialRoutes.map(denialScore));
  if(ctx.theme==='spread'&&p.spreadRoutes.some(r=>r.role==='seed'))score+=60;
  if(ctx.theme==='healing'&&(p.roles.includes('healing')||p.roles.includes('stall')))score+=42;
  if(ctx.theme==='healing'&&p.defensiveRoutes.some(r=>r.source==='trainer')&&!p.defensiveRoutes.some(r=>r.source==='trainer'&&ctx.pokemon.some(mon=>defenseRecipient(r,mon,[...ctx.energy]))))return -Infinity;
  if(ctx.theme==='energy'&&p.roles.includes('energy'))score+=42;
  if(ctx.theme==='disruption'&&p.roles.includes('disruption'))score+=42;
  score+=selectionScore(card,ctx,p.selectionRoutes);
  score+=modifierScore(card,ctx,p.modifierRoutes);
  score+=tradeoffScore(card,ctx,p.tradeoffRoutes);
  score+=preservationScore(card,ctx,p.preservationRoutes);
  // Conditional partnerships receive a conservative bonus; Tag Switch moves
  // existing attachments, and Ogre's Mask exchanges physical copies, not fresh setup.
  const partnership=p.trainerTargetRequirement?.partnership;
  if(partnership==='zacian')score+=24;
  if(partnership==='ogreExchange'&&new Set(ctx.pokemon.filter(m=>m.pokemonEx&&m.name?.includes('Ogerpon')).map(m=>m.name)).size>1)score+=16;
  if(partnership==='tagTransfer')score+=12;
  if(partnership==='memory')score+=4;
  if(p.energyTypes.length)score+=8;
  if(p.preferredTeams.some(t=>ctx.teams?.has(t)))score+=15;
  // Printed top-five Pokémon selection deserves a place in evolution decks;
  // Snowpoint Temple is stronger when multiple unevolved Basics are present.
  if(card.id==='dp6-133')score+=(ctx.pokemon.some(c=>['Stage 1','Stage 2','Level-Up'].includes(c.stage))?48:24);
  if(card.id==='dp6-134'&&ctx.pokemon.filter(c=>['Basic','Baby'].includes(c.stage)).length>=3)score+=62;
  if(card.name==='Community Center'&&ctx.pokemon.some(p=>(p.attacks||[]).some(a=>a.effect?.condition?.type==='supporterPlayed'||/If you played a Supporter card from your hand during this turn/i.test(a.text||''))))score+=80;
  if(ctx.pokemon.some(mon=>metadata(mon).requiredTrainerNames.includes(card.name)))score+=180;
  if(ctx.optionalPartnerNames?.has(normalize(card.name)))score+=100; // A named Stadium/Trainer payoff, not generic filler.
  // Attack conditional payoff: Machine Burst becomes Sleep + Burn only while
  // a legal Technical Machine is attached. Prefer compatible Tools in the deck.
  if(card.technicalMachine&&ctx.toolPayoffs?.has('technicalMachine')&&
     ['ecard1-144','ex5-84','ex5-85','ex5-86'].includes(card.id))score+=95;
  return score;
 }
 // Complementary status pressure: only executable opponent retreat effects.
 // An ordinary attack lock is not a persistent Bench engine. Exact legacy
 // rules below are audited exceptions; do not infer from generic retreat text.
 const statusPressureThemes=['poison','burn'];
 function retreatPressure(card){
  const result=[];
  const visit=(e,source,owner,conditional=false)=>{
   if(!e||typeof e!=='object')return;
   const gate=e.condition, status=gate?.type==='opponentStatus'?getStatus(gate.status):null;
   if(!conditional&&(!gate||status)){
    if(e.type==='modifier'&&e.stat==='retreatCost'&&e.amount>0&&['opponentActive','opponent','both','active'].includes(e.scope||e.target)){
     const symmetric=['both','active'].includes(e.scope);
     result.push({source,mode:'tax',amount:e.amount,status:status||null,filter:e.filter||null,symmetric,bench:owner==='bench'&&e.duration==='whileInPlay'&&!symmetric});
    }
    if(e.type==='lock'&&e.action==='retreat'&&e.target==='opponentActive')result.push({source,mode:'lock',status:status||null,bench:false,symmetric:false});
    if(owner==='bench'&&['bw7:stickiness','tanglingHair','sm12SwayingStrangle'].includes(e.rule))result.push({source,mode:e.rule==='sm12SwayingStrangle'?'lock':'tax',amount:1,status:null,bench:true,symmetric:false,specialConditionsOnly:e.rule==='sm12SwayingStrangle'});
    if(source==='attack'&&['ex4:93:1','ex12:11:0','ex16:7:poisonRing'].includes(e.rule))result.push({source,mode:'lock',status:'poison',bench:false,symmetric:false});
   }
   for(const child of (Array.isArray(e.effects)?e.effects:[]))visit(child,source,owner,conditional||!!gate);
  };
  for(const a of card.abilities||[])if(a.type==='passive')visit(a.effect,'ability',a.activeOnly||/as long as [^.]*active (?:pok[eé]mon|spot)/i.test(a.text||'')?'active':'bench');
  for(const a of card.attacks||[])visit(a.effect,'attack','active');
  if(card.kind==='trainer')visit(card.effect,'trainer','trainer');
  return result;
 }
 function complementaryStatusScore(card,theme){
  if(!statusPressureThemes.includes(theme)||card?.kind!=='pokemon')return 0;
  return metadata(card).retreatPressure.filter(r=>r.bench&&(!r.status||r.status===theme)).reduce((best,r)=>Math.max(best,r.mode==='lock'?95:r.filter?55:75),0);
 }
 function statusPressureSource(cards,theme){
  const names=new Set(cards.map(c=>c?.name));
  return cards.some(c=>c?.kind==='pokemon'&&metadata(c).inflicts.includes(theme)&&metadata(c).requiredTrainerNames.every(n=>names.has(n))&&metadata(c).requiredPartnerNames.every(n=>names.has(n)));
 }
 // KO routes distinguish the previous opponent's turn from voluntary self-KOs.
 // Only audited, unconditional benefit handlers become automatic partners.
 function knockoutRoutes(card){
  if(!card||card.battleFormat!=='classic')return [];
  const out=[];
  const conditions=['koByOpponentAttackLastTurn','koLastOpponentTurn'];
  function visit(e,source,name){
   if(!e)return;
   if(conditions.includes(e.condition?.type))out.push({role:'revenge-payoff',source,name,trigger:e.condition.type,benefit:e.type,amount:typeof e.amount==='number'?e.amount:undefined});
   if(e.type==='sequence'&&!e.condition)for(const child of e.effects||[])visit(child,source,name);
  }
  for(const a of card.attacks||[]){if(!a.gxAttack&&!a.vstarPower)visit(a.effect,'attack',a.name);}
  for(const a of card.abilities||[]){
   const e=a.effect||{};
   if(a.type==='activated'){
    visit(e,'ability',a.name);
    if(e.type==='sequence'&&!e.condition&&e.effects?.some(x=>x.type==='knockOut'&&x.target==='self'&&!x.condition))out.push({role:'self-sacrifice',source:'ability',name:a.name,trigger:'ownTurn',benefit:e.effects[0]?.type,requiresResources:e.effects[0]?.rule==='sm12DiscardAttach'});
   }
   if(a.type!=='triggered'||!a.opponentAttackOnly||!['knockedOut','knockedOutByAttack'].includes(a.event)||e.condition)continue;
   let benefit=null;
   if(e.type==='neoRule'&&e.rule==='bw8:finalWish')benefit='search';
   if(e.type==='discardTop'&&e.side==='opponent')benefit='mill';
   if(e.type==='sequence'&&e.effects?.every(x=>x.type==='status'&&x.target==='opponentActive'&&!x.condition))benefit='status';
   if(e.type==='coinFlip'&&e.heads?.type==='knockOut'&&e.heads.target==='opponentActive'&&(!e.tails||e.tails.type==='noop'))benefit='coin-ko';
   if(benefit)out.push({role:'ko-benefit',source:'ability',name:a.name,trigger:'opponentAttack',benefit,activeOnly:!!a.activeOnly});
  }
  if(card.kind==='trainer'){
   visit(card.effect,'trainer',card.name);
   const e=card.effect||{};
   if(e.type==='triggeredEffect'&&e.event==='knockedOut'&&e.opponentAttackOnly)out.push({role:'ko-tool',source:'trainer',name:card.name,trigger:'opponentAttack',benefit:e.effect?.type,filter:e.condition?.filter||{}});
  }
  return out;
 }
 function knockoutSupport(card,anchor){
  if(!card||!anchor||card.kind!=='pokemon'||card.name===anchor.name||Number(card.points||1)!==1)return [];
  if(!metadata(anchor).knockoutRoutes.some(r=>r.role==='revenge-payoff'&&r.source==='attack'&&r.benefit==='bonusDamage'))return [];
  return metadata(card).knockoutRoutes.filter(r=>r.role==='ko-benefit'&&r.benefit!=='mill');
 }
 // Mobility: distinguish actual switching from voluntary retreat and self-only pivots.
 // Dynamic filters and conditional attacks remain outside this conservative route.
 function mobilityRoutes(card){
  if(card?.kind!=='pokemon'||card.battleFormat!=='classic')return [];
  const out=[];
  for(const a of card.abilities||[]){
   const e=a.effect||{};if(a.activeOnly||a.vstarPower)continue;
   if(e.type==='modifier'&&e.stat==='retreatCost'&&e.amount<0&&['team','active'].includes(e.scope)&&
      (!e.condition||e.condition.type==='selfOnBench')&&Object.keys(e).every(k=>['type','stat','amount','scope','duration','filter','condition','nonStacking'].includes(k))&&Object.keys(e.filter||{}).every(k=>staticSearchKeys.has(k))&&
      (a.type==='passive'&&e.duration==='whileInPlay'||a.type==='activated'&&a.oncePerTurn&&e.duration==='turn'&&!e.condition))
    out.push({role:'retreat-reduction',ability:a.name,amount:-e.amount,filter:e.filter||{},benchOnly:!!a.benchOnly||!!e.condition,activated:a.type==='activated',nonStacking:!!e.nonStacking});
   if(a.type==='activated'&&a.oncePerTurn&&e.type==='switch'&&(!e.side||e.side==='self')&&Object.keys(e).every(k=>['type','side','source'].includes(k)))
    out.push({role:e.source?'self-promotion':'team-switch',ability:a.name,benchOnly:!!a.benchOnly,activated:true});
  }
  function directSwitch(e){return !!e&&!e.condition&&(e.type==='switch'&&(!e.side||e.side==='self')&&!e.source&&!e.filter||e.type==='sequence'&&(e.effects||[]).some(directSwitch));}
  for(const a of card.attacks||[])if(directSwitch(a.effect))out.push({role:'hit-and-run',attack:a.name});
  if(card.stage==='Basic'&&Number(card.retreat)===0)out.push({role:'free-pivot'});
  return out;
 }
 function mobilitySupport(card,anchor,benchEngine=false){
  if(!card||!anchor||card.name===anchor.name)return [];
  const hitRun=metadata(anchor).mobilityRoutes.some(r=>r.role==='hit-and-run');
  if(!hitRun&&!benchEngine)return [];
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(!fx)return [];
  return metadata(card).mobilityRoutes.filter(r=>r.role==='team-switch'||r.role==='free-pivot'||
    r.role==='retreat-reduction'&&Number(anchor.retreat)>0&&fx.matchesFilter(anchor,r.filter)||
    r.role==='self-promotion'&&Number(card.retreat)===0);
 }
 // Audited proactive team support. Only executable, unconditional static
 // modifiers and repeatable evolution helpers qualify; do not infer from text.
 function teamSupportRoutes(card){
  if(card?.kind!=='pokemon'||card.battleFormat!=='classic')return [];
  const routes=[];
  for(const a of card.abilities||[]){
   const e=a.effect||{};if(a.activeOnly||a.vstarPower||e.condition||e.opponentFilter)continue;
   if(a.type==='passive'&&e.type==='modifier'&&e.stat==='attackDamage'&&e.scope==='team'&&e.duration==='whileInPlay'&&Number(e.amount)>0&&
      Object.keys(e).every(k=>['type','stat','scope','duration','amount','filter','nonStacking'].includes(k))&&Object.keys(e.filter||{}).every(k=>staticSearchKeys.has(k)||k==='evolvesFrom'))
    routes.push({role:'damage-amplification',ability:a.name,amount:e.amount,filter:e.filter||{},nonStacking:!!e.nonStacking,benchOnly:!!a.benchOnly});
   if(a.type!=='activated'||!a.oncePerTurn)continue;
   if(e.type==='searchChosen'&&e.source==='deck'&&e.filter?.kind==='pokemon'&&e.filter.stage&&[e.filter.stage].flat().every(t=>['Stage 1','Stage 2','VMAX','VSTAR'].includes(t))&&Object.keys(e.filter).every(k=>staticSearchKeys.has(k)))
    routes.push({role:'evolution-search',ability:a.name,filter:e.filter,amount:e.amount||1,from:'deck',to:'hand'});
   if(e.type==='neoRule'&&e.rule==='bw8:moonGuidance')routes.push({role:'evolution-direct',ability:a.name,amount:1,coin:true,from:'deck',to:'board'});
  }
  return routes;
 }
 function teamSupport(card,anchor,line=[]){
  if(!anchor||!card||card.name===anchor.name)return [];
  const fx=root?.LuckyDexTCGPBattleEffects||(typeof module==='object'&&module.exports?require('./tcgp-battle-effects.js'):null);
  if(!fx)return [];
  return metadata(card).teamSupportRoutes.filter(r=>r.role==='damage-amplification'?(anchor.attacks||[]).some(a=>Number(a.damage)>0)&&fx.matchesFilter(anchor,r.filter):
    anchor.stage!=='Basic'&&line.length>1&&line.some((p,i)=>i>0&&p.kind==='pokemon'&&(!r.filter||fx.matchesFilter(p,r.filter))));
 }
 // Conservative defensive relationship edges from executable descriptors.
 // Unknown filters/conditional branches are intentionally not treated as reliable.
 function defensiveRoutes(card){
  const routes=[];
  const visit=(e,source,a)=>{
   if(!e||e.condition||e.opponentFilter||e.benchTargetsOnly||e.sv1DefianceBand||e.perEnergy||e.perEnergyCards||e.perBenchFilter||e.perOpponentFilter||e.perPoints||e.perOpponentPrizeTaken)return;
   const activeOnly=a?.activeOnly||/as long as [^.]*active (?:pok[eé]mon|spot)|if this pok[eé]mon is in the active spot/i.test(a?.text||'');
   const filter=e.filter||{};
   if(Object.keys(filter).some(k=>!['subtype','stage','tag','evolved','pokemonGX','hasAbility','hasEnergyType','name'].includes(k)))return;
   if(e.type==='modifier'&&e.stat==='damageReduction'&&e.amount>0&&e.amount<999&&e.duration==='whileInPlay'){
    const scope=e.scope||e.target;
    if(source==='ability'&&a.type==='passive'&&['self','team'].includes(scope)&&!(a.benchOnly&&scope==='self'))routes.push({role:'mitigation',source,amount:e.amount,filter,self:scope==='self',bench:scope==='team'&&!activeOnly,nonStacking:!!e.nonStacking});
    if(source==='trainer'&&scope==='self')routes.push({role:'mitigation',source,amount:e.amount,filter,self:false,bench:false});
   }
   if(e.type==='heal'&&e.amount>0&&e.amount<999&&['self','selfAll','selfActive','selfPokemon'].includes(e.target)){
    if(source==='ability'&&a.type!=='activated')return;
    if(a?.vstarPower||/vstar power|once per game/i.test(a?.text||''))return;
    routes.push({role:'healing',source,amount:e.amount,filter,self:e.target==='self',bench:source==='ability'&&!activeOnly&&e.target!=='self'});
   }
  };
  for(const a of card.abilities||[])visit(a.effect,'ability',a);
  for(const a of card.attacks||[])visit(a.effect,'attack',a);
  if(card.kind==='trainer')visit(card.effect,'trainer');
  return routes;
 }
 function defenseRecipient(route,mon,energy=[]){
  if(!mon||mon.kind!=='pokemon')return false;
  const check=(k,v)=>k==='subtype'?mon.types?.includes(v):k==='tag'?mon.tags?.includes(v):k==='evolved'?['Stage 1','Stage 2','VMAX','VSTAR'].includes(mon.stage)===v:k==='pokemonGX'?!!(mon.pokemonGX||mon.isPokemonGX)===v:k==='hasAbility'?!!(mon.abilities?.length||mon.ability)===v:k==='hasEnergyType'?energy.includes(v):mon[k]===v;
  return Object.entries(route.filter||{}).every(([k,v])=>Array.isArray(v)?v.some(x=>check(k,x)):check(k,v));
 }
 function defensiveSupport(card,anchor,energy=[]){return card?.kind==='pokemon'&&anchor&&card.name!==anchor.name?metadata(card).defensiveRoutes.filter(r=>r.bench&&defenseRecipient(r,anchor,energy)):[];}
 function defensiveAnchor(card,energy=[]){return card?.kind==='pokemon'&&metadata(card).defensiveRoutes.some(r=>(r.self||r.source==='attack'&&r.role==='healing')&&defenseRecipient(r,card,energy));}
 function defensiveReport(cards,anchor,energy=[]){
  return [...new Set(cards)].flatMap(c=>c.kind==='pokemon'?defensiveSupport(c,anchor,energy).map(r=>({cardId:c.id,recipientId:anchor.id,...r})):[]);
 }
 // Opposing-board damage relationships. Keep damage and counters separate,
 // and never mistake redistribution or a damaged-target payoff for a seed.
 function spreadRoutes(card){
  const routes=[];
  const visit=(e,source,a)=>{
   if(!e||e.condition||a?.gxAttack||a?.vstarPower)return;
   const push=(role,target,amount,mechanic)=>routes.push({role,target,amount,mechanic,source,activeOnly:!!a?.activeOnly,attack:source==='attack'?a.name:null});
   if(e.type==='damageFromDamage'&&source==='attack'&&e.source==='opponent'&&!e.filter&&e.amount>0)push('payoff',e.all?(e.benchOnly?'bench':'field'):'active',e.amount,'scaling');
   if(e.type==='benchDamage'&&e.side==='opponent'&&e.amount>0&&(!e.filter||Object.keys(e.filter).length===1&&e.filter.damaged===true))push(e.filter?'payoff':'seed','bench',e.amount,'damage');
   if(e.type==='placeDamageCounters'&&['opponentAll','opponentBenchAll','opponentBench','opponentPokemon'].includes(e.target)&&e.amount>0&&(!e.filter||Object.keys(e.filter).length===1&&e.filter.damaged===true))push(e.filter?'payoff':'seed',e.target==='opponentAll'?'field':e.target==='opponentPokemon'?'any':'bench',e.amount,'counters');
   if(e.rule==='swsh2CounterSpread'&&source==='attack'&&e.left>0)push('seed',e.benchOnly?'bench':'any',e.left*10,'counters');
   if(e.rule==='sm8Counters'&&source==='attack'&&e.amount>0)push('seed','any',e.amount*10,'counters');
   if(e.rule==='featherArrow'&&source==='ability'&&a.type==='activated')push('seed','any',20,'counters');
   if(['swsh1Counters','shuriken'].includes(e.rule)&&source==='ability'&&a.type==='triggered'&&e.amount>0)push('seed','any',e.amount,'counters');
   if(e.type==='fossilMoveCounter'&&source==='ability'&&e.side==='opponent')push('move','any',10,'counters');
   if(e.type==='sequence')for(const child of e.effects||[])visit(child,source,a);
  };
  for(const a of card.attacks||[])visit(a.effect,'attack',a);
  for(const a of card.abilities||[])visit(a.effect,'ability',a);
  if(card.kind==='trainer')visit(card.effect,'trainer',null);
  return routes;
 }
 function spreadAttackFits(card,route,energy){
  if(route.source!=='attack')return true;
  const a=(card.attacks||[]).find(a=>a.name===route.attack);
  return !!a&&[...String(a.cost||'')].every(k=>k==='C'||energy.includes(COST_TYPES[k]));
 }
 function spreadEdges(cards,energy){
  return [...new Set(cards.filter(Boolean))].flatMap(c=>metadata(c).spreadRoutes.filter(r=>spreadAttackFits(c,r,energy)).map(r=>({cardId:c.id,...r})));
 }
 function spreadCompatible(seed,payoff){
  return seed.role==='seed'&&(payoff.role==='move'||payoff.role==='payoff'&&(payoff.target==='field'||seed.target==='field'||seed.target==='any'||seed.target===payoff.target));
 }
 function spreadReport(cards,energy){
  const routes=spreadEdges(cards,energy),seeds=routes.filter(r=>r.role==='seed');
  return {routes,links:routes.filter(r=>r.role!=='seed').flatMap(p=>seeds.filter(s=>spreadCompatible(s,p)).map(s=>({sourceId:s.cardId,payoffId:p.cardId,role:p.role}))),missing:routes.filter(p=>p.role!=='seed'&&!seeds.some(s=>spreadCompatible(s,p)))};
 }
 // Energy denial is directional: never count self-discard, self-cost discounts,
 // opponent Energy acceleration, or mere damage scaling as resource denial.
 function denialRoutes(card){
  const routes=[];
  const visit=(e,source,a,risk=false)=>{
   if(!e||e.condition||a?.gxAttack||a?.vstarPower)return;
   const push=(role,target,amount=1,extra={})=>routes.push({role,target,amount,source,attack:source==='attack'?a.name:null,risk,...extra});
   if(e.type==='discardEnergyCard'&&['opponentActive','opponentPokemon','opponentBench'].includes(e.target)&&!e.filter&&!e.useCost)push('remove',e.target,e.amount||1,{specialOnly:!!e.specialOnly,energyType:e.energyType||null});
   if(e.type==='moveEnergy'&&e.source==='opponentActive'&&e.target==='opponentBench')push('displace','opponentActive',e.amount||1,{requiresBench:true});
   if(e.type==='modifier'&&['attackCost','attackCostColorless'].includes(e.stat)&&e.amount>0&&['opponentActive','opponentTeam'].includes(e.target||e.scope))push('tax',e.target||e.scope,e.amount,{restricted:!!e.filter,activeOnly:e.duration==='whileActive'});
   if(e.type==='actionLock'&&e.cardType==='EnergyActive')push('attachmentLock','opponentActive');
   if(e.type==='multiEnergyRemoval')push('remove','opponentPokemon',2,{selfCost:true});
   if(e.rule==='sv8FrigidFangs')push('thresholdLock','opponentTeam',2);
   if(['sv151Giovanni','sv1:teamStarGrunt'].includes(e.rule))push('return','opponentActive');
   if(['sv5TrickySteps','swsh7TrickySteps'].includes(e.rule))push('displace','opponentActive',1,{requiresBench:true});
   if(e.rule==='swsh11LoseEnergy'&&e.source==='opponent')push('remove','opponentActive',e.amount||1);
   if(e.rule==='sv2Giacomo')push('remove','opponentTeam',1,{specialOnly:true});
   if(e.rule==='bw5:enhancedHammer')push('remove','opponentPokemon',1,{specialOnly:true});
   if(['crushingHammer','bw2:crushingHammer','ex1:energyRemoval2'].includes(e.rule))push('remove','opponentPokemon',1,{risk:true});
   if(e.rule==='hgss4:29:headwind')push('tax','opponentActive',2);
   if(e.rule==='sm11StickyWeb')push('tax','opponentActive');
   if(e.rule==='swsh1Octolock')push('tax','opponentActive',2,{activeOnly:true});
   if(e.rule==='stickyMembrane')push('tax','opponentTeam',1,{activeOnly:true});
   if(e.rule==='sm11PrimalWinds')push('tax','opponentTeam',1,{activeOnly:true,restricted:true});
   if(e.rule==='sv65Daydream')push('attachmentLock','opponentActive',1,{endsTurn:true});
   if(e.type==='sequence'){
    const ownCost=e.effects.some(x=>['discardEnergy','discardEnergyCard'].includes(x.type)&&x.target==='self');
    if(!ownCost)for(const x of e.effects)visit(x,source,a,risk);
   }
   if(e.type==='coinFlip')visit(e.heads,source,a,true);
   if(e.type==='chooseTarget'&&['opponentPokemon','opponentActive','opponentBench'].includes(e.target)&&(!e.filter||Object.keys(e.filter).every(k=>k==='hasAnyEnergy')))visit(e.effect,source,a,risk);
  };
  for(const a of card.attacks||[])visit(a.effect,'attack',a);
  for(const a of card.abilities||[])visit(a.effect,'ability',a);
  if(card.kind==='trainer')visit(card.effect,'trainer',null);
  return routes;
 }
 function denialScore(r){return ({remove:115,return:90,displace:65,tax:95,thresholdLock:150,attachmentLock:75}[r.role]||0)+Math.min(2,r.amount)*8-(r.risk?35:0)-(r.specialOnly||r.restricted?65:0)-(r.selfCost?35:0)-(r.energyType?25:0);}
 function denialEdges(cards,energy){return [...new Set(cards.filter(Boolean))].flatMap(c=>metadata(c).denialRoutes.filter(r=>spreadAttackFits(c,r,energy)).map(r=>({cardId:c.id,...r})));}
 function denialReport(cards,energy){
  const routes=denialEdges(cards,energy),removers=routes.filter(r=>['remove','return','displace'].includes(r.role)&&!r.specialOnly&&!r.energyType),locks=routes.filter(r=>['tax','thresholdLock','attachmentLock'].includes(r.role)&&!r.restricted);
  return {routes,links:locks.flatMap(l=>removers.filter(r=>r.cardId!==l.cardId&&(l.role!=='thresholdLock'||r.role!=='displace')).map(r=>({sourceId:r.cardId,lockId:l.cardId,role:l.role}))),reliableRemoval:removers.some(r=>r.role==='remove'&&!r.risk&&!r.selfCost)};
 }
 // Opponent deck-out and hand depletion are different objectives. Only
 // audited executable effects count; hand recycling is not permanent loss.
 function exhaustionRoutes(card){
  const routes=[];
  const visit=(e,source,a,flags={})=>{
   if(!e||a?.gxAttack||a?.vstarPower)return;
   // Reset effects are recorded even when conditional: they can refill a depleted opponent.
   if(e.type==='handShuffle'&&['opponent','both'].includes(e.side)||['bw3:n','swsh1BottomHands','sm11ResetStamp'].includes(e.rule)){routes.push({role:'resetHand',amount:0,source,attack:source==='attack'?a.name:null,conditional:!!e.condition});return;}
   if(e.condition)return;
   const push=(role,amount,extra={})=>routes.push({role,amount,source,attack:source==='attack'?a.name:null,...flags,...extra});
   if(e.type==='discardTop'&&e.side==='opponent'&&Number.isInteger(e.amount)&&e.amount>0)push('mill',e.amount);
   if(['discardHand','discardChosenHand'].includes(e.type)&&e.side==='opponent'&&Number.isInteger(e.amount)&&e.amount>0)push('hand',e.amount,{filtered:!!e.filter,selection:e.type==='discardChosenHand'?(e.selectBy==='attacker'?'chosen':'opponent'):'random'});
   if(e.type==='trimHand'&&e.side==='opponent')push('trim',0,{maxSize:e.maxSize});
   if(e.rule==='sm9HandDiscard'){if(e.trim!=null)push('trim',0,{maxSize:e.trim});else if(e.amount>0)push('hand',e.amount,{selection:e.opponentChooses?'opponent':'chosen'});}
   if(e.type==='shuffleRandomHandCard'&&e.side==='opponent'||['xy10HandToDeckBottom','shuffleChosenHand','shuffleHandMatching'].includes(e.type)&&e.side==='opponent')push('recycleHand',1);
   if(e.type==='topDeckDiscardBonus'&&e.side==='opponent')push('mill',1);
   if(e.rule==='swsh1FireMill')push('mill',1,{scalesWith:'Fire'});
   if(e.rule==='sv3RagingRocking')push('mill',1,{scalesWith:'Fighting'});
   if(e.rule==='swsh5Devour')push('mill',1,{scalesWith:'Durant'});
   if(e.type==='fossilWildfire'||e.rule==='sm9TopBurner')push('mill',1,{scalesWith:'Fire',selfCost:true});
   if(e.rule==='sm10TopDown')push('mill',1,{risk:true});
   if(e.type==='sequence'){
    const selfMill=e.effects.some(x=>x.type==='discardTop'&&x.side!=='opponent');
    const selfHand=e.effects.some(x=>['discardHand','trimHand'].includes(x.type)&&x.side!=='opponent');
    for(const x of e.effects)visit(x,source,a,{...flags,...(selfMill?{selfMill:true}:{}),...(selfHand?{selfHand:true}:{})});
   }
   if(e.type==='coinFlip')visit(e.heads,source,a,{...flags,risk:true,selfMill:!!flags.selfMill||e.tails?.type==='discardTop'&&e.tails?.side!=='opponent'});
   if(e.type==='coinUntilTails'||e.type==='coinRepeatEffect')visit(e.effect,source,a,{...flags,risk:true,coins:e.coins||null});
   if(e.type==='chooseOption'&&e.options?.length===2&&e.options.some(x=>x.effect?.type==='noop'))for(const x of e.options)visit(x.effect,source,a,flags);
   if(e.type==='triggeredEffect'&&e.event==='knockedOut'&&e.opponentAttackOnly)visit(e.effect,source,a,{...flags,event:'knockedOut'});
  };
  for(const a of card.attacks||[])visit(a.effect,'attack',a);
  for(const a of card.abilities||[])if(a.type==='activated'||a.type==='triggered'&&['benched','evolved','knockedOut','knockedOutByAttack'].includes(a.event))visit(a.effect,'ability',a,{event:a.type==='triggered'?a.event:null});
  if(card.kind==='trainer')visit(card.effect,'trainer',null);
  return routes;
 }
 function exhaustionEligible(r,theme){return theme==='mill'?r.role==='mill'&&!r.selfMill:theme==='hand-disruption'?['hand','trim'].includes(r.role)&&!r.filtered&&!r.selfHand:false;}
 function exhaustionScore(r){
  const n=r.role==='trim'?Math.max(0,6-r.maxSize):Math.min(4,r.amount||0);
  return 85+n*16+(r.selection==='chosen'?18:0)-(r.risk?26:0)-(r.selfCost?30:0)-(r.event==='knockedOut'||r.event==='knockedOutByAttack'?24:0)-(r.event==='evolved'?10:0)-(r.role==='trim'?25:0);
 }
 function exhaustionEdges(cards,energy,theme){return [...new Set(cards.filter(Boolean))].flatMap(c=>metadata(c).exhaustionRoutes.filter(r=>exhaustionEligible(r,theme)&&spreadAttackFits(c,r,energy)&&(!r.scalesWith||r.scalesWith==='Durant'||energy.includes(r.scalesWith))).map(r=>({cardId:c.id,...r})));}
 function exhaustionReport(cards,energy,theme){
  const routes=exhaustionEdges(cards,energy,theme);
  const reliable=routes.filter(r=>!r.risk&&!r.selfCost&&!r.event&&r.role!=='trim');
  return {routes,reliable:reliable.map(r=>r.cardId),attackRoutes:routes.filter(r=>r.source==='attack'),triggeredRoutes:routes.filter(r=>r.event),trainerRoutes:routes.filter(r=>r.source==='trainer')};
 }
 // Copying a friendly attack is a relationship, not a generic damage role.
 // Start with audited deterministic ordinary attacks; never treat a copy of
 // a copy, GX/VSTAR, special payment or unknown conditions as a free attack.
 function copyRoutes(card){
  if(card?.kind!=='pokemon')return [];
  const out=[];
  for(const a of card.attacks||[]){const e=a.effect||{};
   if(e.type==='copyAttack'&&e.source==='dragonDiscard')out.push({source:'discard',filter:'dragon',cost:'anchor',attack:a.name});
   if(e.type==='copyAttack'&&e.source==='selfBench'&&e.filter?.tag==='fusion-strike'&&e.sm12Copy)out.push({source:'bench',filter:'fusion-strike',cost:'anchor',attack:a.name});
  }
  for(const a of card.abilities||[]){const r=a.effect?.rule;
   if(r==='memoriesDawn'&&card.id==='xy10-29')out.push({source:'bench',filter:'basic',cost:'donor',ability:a.name});
   if(r==='sm11Perfection'&&['sm11-71','sm11-222','sm11-242','smp-SM191'].includes(card.id))out.push({source:'bench-or-discard',filter:'ex-gx',cost:'donor',ability:a.name});
  }
  return out;
 }
 function copyCostFits(a,energy){return [...(a?.cost||[])].every(k=>k==='C'||!!COST_TYPES[k]&&energy.includes(COST_TYPES[k]));}
 function copyDonorAttacks(anchor,donor,energy){
  if(!anchor||!donor||anchor.name===donor.name||donor.kind!=='pokemon'||donor.stage!=='Basic'||!donor.battleEnabled||donor.deckEligible===false||donor.prismStar)return [];
  if(metadata(donor).requiredPartnerNames.length||metadata(donor).requiredTrainerNames.length||metadata(donor).specialEnergyPayoffs.length)return [];
  return copyRoutes(anchor).flatMap(route=>{
   if(route.filter==='dragon'&&!(donor.types||[donor.subtype]).includes('Dragon')||route.filter==='fusion-strike'&&!donor.tags?.includes('fusion-strike')||route.filter==='ex-gx'&&!(donor.pokemonEX||donor.pokemonEx||donor.isEx||donor.pokemonGX||donor.isPokemonGX))return [];
   if(route.cost==='anchor'&&!copyCostFits(anchor.attacks.find(a=>a.name===route.attack),energy))return [];
   return (donor.attacks||[]).flatMap((a,i)=>{
    const e=a.effect||{};
    if(a.gxAttack||a.vstarPower||/\bGX\b/i.test(a.name)||e.condition||!['noop','damageRule','benchDamage'].includes(e.type)||Number(a.damage)<30||!Number.isFinite(Number(a.damage))||/[+×?]/.test(a.damageText||''))return [];
    if(e.type==='damageRule'&&Object.keys(e).some(k=>!['type','ignoreWeakness','ignoreResistance','ignoreEffects'].includes(k)))return [];
    if(e.type==='benchDamage'&&(e.side!=='opponent'||!Number.isFinite(e.amount)))return [];
    if(route.cost==='donor'&&!copyCostFits(a,energy))return [];
    // Bench donors must also be usable as backup attackers within current
    // deck Energy analysis; discard donors can be intentionally off-colour.
    if(route.source!=='discard'&&!(donor.attacks||[]).every(a=>copyCostFits(a,energy)))return [];
    return [{cardId:donor.id,attackIndex:i,attack:a.name,damage:Number(a.damage),extraBench:e.type==='benchDamage'?e.amount:0,ignoreEffects:e.type==='damageRule'&&!!e.ignoreEffects,route}];
   });
  });
 }
 function copyDonorScore(r){return r.damage+r.extraBench*.7+(r.ignoreEffects?35:0);}
 function copyDiscardPriority(card){
  if(card?.kind!=='trainer')return 0;
  const eligible=e=>!!e&&!e.condition&&((e.type==='discardChosenHand'&&e.side==='self'&&e.required===true&&!e.filter&&e.amount>0)||(e.type==='discardHand'&&e.side==='self'&&e.amount>=999&&!e.filter)||(e.rule==='discardSearch'&&e.amount>0&&!e.costFilter)||(e.type==='sequence'&&e.effects.some(eligible)));
  if(!eligible(card.effect))return 0;
  // An outlet that needs an existing discard target cannot establish the
  // first donor reliably. Only direct costs with a neutral draw/deck search.
  const valid=e=>!!e&&!e.condition&&(e.type==='sequence'?e.effects.every(valid):['discardChosenHand','discardHand','draw'].includes(e.type)||e.type==='searchChosen'&&(!e.source||e.source==='deck')||e.rule==='discardSearch'&&!e.costFilter);
  if(!valid(card.effect))return 0;
  const mass=e=>!!e&&(e.type==='discardHand'&&e.amount>=999||e.type==='sequence'&&e.effects.some(mass));
  return mass(card.effect)?1:2;
 }
 function copyDiscardOutlet(card){return copyDiscardPriority(card)>0;}
 function copyReport(cards,anchor,energy){
  const unique=[...new Set(cards.filter(Boolean))],outlets=unique.filter(copyDiscardOutlet).map(c=>c.id);
  const routes=unique.flatMap(c=>copyDonorAttacks(anchor,c,energy)).filter(r=>r.route.source!=='discard'||outlets.length);
  return {anchor:anchor?.id,routes,outlets};
 }
 function pokemonThemeScore(card,theme='any'){
  if(!card||card.kind!=='pokemon'||theme==='any')return 0;
  const p=metadata(card);
  if(['sleep','poison','burn','paralysis'].includes(theme)){const direct=(p.inflicts.includes(theme)?130:0)+(p.conditionalInflicts?.includes(theme)?90:0)+(p.payoffs.includes(theme)?145:0);return direct+(direct&&statusPressureThemes.includes(theme)&&p.retreatPressure.some(r=>!r.symmetric&&(!r.status||r.status===theme))?45:0);}
  if(theme==='attack-copy')return p.copyRoutes.length?145:0;
  if(['mill','hand-disruption'].includes(theme))return p.exhaustionRoutes.filter(r=>exhaustionEligible(r,theme)).reduce((best,r)=>Math.max(best,exhaustionScore(r)),0);
  if(theme==='energy-denial')return p.denialRoutes.reduce((best,r)=>Math.max(best,denialScore(r)),0);
  if(theme==='spread')return p.spreadRoutes.reduce((best,r)=>Math.max(best,r.role==='seed'?r.target==='field'?145:100:r.role==='payoff'?r.target==='field'?145:65:85),0);
  if(theme==='healing')return (p.roles.includes('healing')?85:0)+(p.roles.includes('stall')?65:0);
  if(theme==='energy')return p.roles.includes('energy')?100:0;
  if(theme==='disruption')return p.roles.includes('disruption')?100:0;
  return 0;
 }
 function matchesTheme(card,theme='any'){
  if(theme==='any')return true;
  if(card.kind==='pokemon')return pokemonThemeScore(card,theme)>0;
  const p=metadata(card);
  if(['sleep','poison','burn','paralysis'].includes(theme))return p.inflicts.includes(theme)||p.conditionalInflicts?.includes(theme)||p.payoffs.includes(theme);
  if(['mill','hand-disruption'].includes(theme))return p.exhaustionRoutes.some(r=>exhaustionEligible(r,theme));
  if(theme==='energy-denial')return p.denialRoutes.length>0;
  if(theme==='spread')return p.spreadRoutes.length>0;
  if(theme==='healing')return p.roles.includes('healing')||p.roles.includes('stall');
  if(theme==='energy')return p.roles.includes('energy');
  if(theme==='disruption')return p.roles.includes('disruption');
  return false;
 }
 function report(cards,energy=[],theme='any'){
  const selected=(cards||[]).filter(Boolean),pokemon=selected.filter(c=>c.kind==='pokemon'),trainers=selected.filter(c=>c.kind==='trainer'),ctx=context(selected,energy,theme);
  const uniq=a=>[...new Set(a)];
  const enablers=uniq(selected.filter(c=>metadata(c).inflicts.includes(theme)||(ctx.toolPayoffs.has('technicalMachine')&&selected.some(x=>x.technicalMachine)&&metadata(c).conditionalInflicts?.includes(theme))).map(c=>c.name)),payoffs=uniq(selected.filter(c=>metadata(c).payoffs.includes(theme)).map(c=>c.name));
  const support=uniq(trainers.filter(c=>metadata(c).roles.some(r=>['draw','search','energy','healing','retreat'].includes(r))).map(c=>c.name)).slice(0,6);
  const dead=uniq([...trainers.filter(c=>trainerScore(c,ctx)===-Infinity),...selected.filter(c=>specialEnergyRecipientRequirement(c)&&!specialEnergyRecipientMet(c,pokemon))].map(c=>c.name));
  const warnings=[];if(dead.length)warnings.push('Unsupported support: '+dead.join(', '));
  for(const name of uniq(selected.filter(c=>specialEnergyTypeBonus(c)&&!specialEnergyTypeBonusMet(c,pokemon)).map(c=>c.name))) {
   const bonus=specialEnergyTypeBonus(selected.find(c=>c.name===name&&specialEnergyTypeBonus(c)));
   warnings.push(name+' has no printed '+bonus.type+' Pokémon to receive its type-specific bonus; its Energy supply may still be useful.');
  }
  // Support for Sharpedo δ, Rayquaza δ and other Holon payoffs may come from
  // the prior EX Delta Species set. Don't hide an inactive payoff if the
  // player owns none of those Special Energy cards.
  if(pokemon.some(p=>metadata(p).specialEnergyPayoffs.includes('holon-energy'))&&
    !selected.some(c=>/^Holon Energy (?:FF|GL|WP)$/.test(c.name||'')))
    warnings.push("Holon Energy bonus inactive: add Holon Energy FF, GL or WP (EX Delta Species) to enable the Pokémon\'s printed payoff.");
  // Existing manually assembled decks are still legal without optional attack
  // triggers, but make the lost payoff visible rather than hiding it behind the
  // fact that the printed attack can be paid with generic Colorless Energy.
  for(const card of uniq(pokemon)){
   const triggers=metadata(card).conditionalAttackEnergyTypes;
   if(triggers.length&&!triggers.some(type=>energy.includes(type)))
    warnings.push(card.name+' has an inactive conditional attack bonus (needs '+triggers.join(' or ')+' Energy).');
  }
  if(['sleep','poison','burn','paralysis'].includes(theme)){
   if(!enablers.length)warnings.push('No '+theme+' inflicter in this deck.');
   if(!payoffs.length)warnings.push('No '+theme+' payoff found; this deck relies on the condition itself.');
  }
  return {theme,enablers,payoffs,support,dead,warnings,complementaryRoles:statusPressureThemes.includes(theme)&&statusPressureSource(selected,theme)?uniq(selected).flatMap(c=>metadata(c).retreatPressure.filter(r=>(r.bench||r.source==='trainer'||pokemonThemeScore(c,theme)>0)&&(!r.status||r.status===theme)).map(r=>({cardId:c.id,role:'retreat-denial',...r}))):[],
    summary:theme==='any'?'Balanced support':(theme==='attack-copy'?'Attack copying':theme==='mill'?'Mill / deck depletion':theme==='hand-disruption'?'Hand disruption':theme==='energy-denial'?'Energy denial':theme==='spread'?'Spread / damage counters':THEMES.find(t=>t.id===theme)?.label)+' · '+(enablers.length?'Enablers: '+enablers.slice(0,3).join(', '):'Theme role: '+uniq(pokemon.filter(c=>pokemonThemeScore(c,theme)>0).map(c=>c.name)).slice(0,3).join(', '))+(payoffs.length?' · Payoffs: '+payoffs.slice(0,3).join(', '):'')};
 }
 return {THEMES,metadata,legacyMachinePlan,legacyEnergyBonusPlan,preservationRoutes,tradeoffRoutes,lostPayoffThresholds,modifierRoutes,selectionRoutes,ownerRequirement,trainerTargetRequirement,boardRequirement,boardRequirementMet,knockoutRoutes,knockoutSupport,mobilityRoutes,mobilitySupport,teamSupportRoutes,teamSupport,context,energyDemand,resourceMatch,discardResourceMatch,seedsDiscard,supplies,trainerResourceRequirement,trainerResourceTypes,trainerEngineOutlet,trainerEngineSupply,trainerResourcePlan,doubleColorlessRoutes,conditionalEnergyRoutes,generalSpecialEnergyScore,specialEnergyRecipientRequirement,specialEnergyRecipientMet,specialEnergyTypeBonus,specialEnergyTypeBonusMet,trainerScore,specialEnergyScore,pokemonThemeScore,complementaryStatusScore,statusPressureSource,defensiveAnchor,defensiveSupport,defensiveReport,denialEdges,denialReport,denialScore,copyRoutes,copyDonorAttacks,copyDonorScore,copyDiscardPriority,copyDiscardOutlet,copyReport,exhaustionEdges,exhaustionReport,exhaustionEligible,exhaustionScore,spreadEdges,spreadCompatible,spreadReport,matchesTheme,report};
});
