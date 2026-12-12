// Random Classic CPU opponents use the same legal deck-building rules as players,
// but have access to the complete playable catalogue rather than the player's pulls.
(function(root,factory){
 const api=factory(
  typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData,
  typeof module==='object'&&module.exports?require('./tcg-classic-decks.js'):root.LuckyDexClassicTCGDecks,
  typeof module==='object'&&module.exports?require('./tcg-classic-deck-builder.js'):root.LuckyDexClassicTCGDeckBuilder
 );
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LuckyDexClassicTCGOpponents=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(classic,decks,builder){
 'use strict';
 if(!classic||!decks||!builder)throw new Error('Classic opponent generation dependencies are missing.');
 const ALL_PLAYABLE=Object.freeze(classic.CARDS.filter(card=>card.battleEnabled&&card.deckEligible!==false).map(card=>Object.freeze({gameplayId:card.id,quantity:card.setId==='pl4'&&(/^AR[1-9]$/.test(String(card.number))||['94','95','96'].includes(String(card.number)))?30:4})));
 const TYPES=builder.ARCHETYPE_TYPES.slice();
 const SETS=['base1','basep','np','dpp','hgssp','bwp','xyp','base2','base3','base4','base5','gym1','gym2','neo1','neo2','neo3','neo4','base6','ecard1','ecard2','ecard3','ex1','ex2','ex3','ex4','ex5','tk1b','tk1a','ex6','ex7','ex8','ex9','ex10','ex11','ex12','tk2b','tk2a','ex13','ex14','ex15','ex16','dp1','dp2','dp3','dp4','dp5','dp6','dp7','pl1','pl2','pl3','pl4','hgss1','hgss2','hgss3','hgss4','col1','bw1','bw2','bw3','bw4','bw5','bw6','bw7','bw8','bw9','bw10','bw11','xy1','xy2','xy3','xy4','xy5','xy6','xy7','xy8','g1','xy9','xy10','xy11','xy12','smp','sm1','sm2','sm3','sm35','sm4','sm5','sm6','sm7','sm75','sm8','sm9','det1','sm10','sm11','sm115','sma','sm12','swsh1','swsh2','swsh3','swsh35','swsh4','swsh45','swsh45sv','swsh5','swsh6','swsh7','cel25','cel25c','swsh8','swsh9','swsh9tg','swsh10','swsh10tg','pgo','swsh11','swsh11tg','swsh12','swsh12tg','swsh12pt5','swsh12pt5gg','swshp','svp','SNAPFLORIO','SNAPFOUNJA','sv1','sv2','sv3','sv3pt5','sv4','sv4pt5','sv5','sv6','sv6pt5','sv7','sv8','sv8pt5','sv9','sv10','zsv10pt5','rsv10pt5','me1','me2','me2pt5','me3','me4','me5','me6','me55','me55c','mep','tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20','mcd11','mcd12','mcd14','mcd15','mcd16','mcd17','mcd18','mcd19','mcd21','mcd22','mcd23','mcd24','SNAP99'];
 // Temporary release-quality gate: 1044 was the last fully green automatic
 // Expert pool. These 23 prints stay battle-enabled, usable in manual and
 // player-generated decks and deliberately restricted CPU decks.
 // Re-review the broad automatic pool with the full generated catalogue.
 const EXPERT_SVP_REVIEW_IDS=Object.freeze([4,12,16,18,27,35,42,45,54,85,86,94,95,114,121,129,132,139,149,150,155,156,158,166,167,168,169,170,171,173,174,175,176,181,182,183,184,189,193,194,195,172,177,196,200,203,204,205,206,207,208,209,210,211,212,216,217,218,219,220,221,222,223,224,178,179,180,185,186,187,188,190,191,192,197,198,199,201,202,213,214,215,225].map(n=>'svp-'+n));
 const EXPERT_SWSHP_REVIEW_IDS=Object.freeze(['swshp-SWSH299','swshp-SWSH300','swshp-SWSH301']);
 // 1076: preserve 1075 broad Expert candidate pool until recovery cohort calibration.
 const EXPERT_RECOVERY_REVIEW_IDS=Object.freeze(['base5-35','base5-44','base5-49','base5-50','base5-60','base5-67','base5-6','base5-23','base5-13','base5-30','base5-43','base5-66','base5-78','neo3-2','neo3-24','neo3-32','neo3-41','neo3-60','neo3-4','neo3-20','neo3-21','neo3-38','neo3-42','neo3-8','neo3-13','neo3-14','neo3-25','neo3-9','neo3-39','neo3-40','neo3-62','neo3-15','neo3-26','neo3-54','neo3-65','neo3-17','neo3-22','neo3-27','neo3-10','neo3-19','neo3-33','neo3-3','neo3-6']);
 const expertSVPReviewSet=new Set([...EXPERT_SVP_REVIEW_IDS,...EXPERT_SWSHP_REVIEW_IDS,...EXPERT_RECOVERY_REVIEW_IDS]);
 function useStableExpertPool(options,policy){
   const scope=options.sets||SETS;
   return policy.difficulty==='Expert'&&SETS.filter(id=>!['mep','tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20'].includes(id)).every(id=>scope.includes(id))&&
     !options.basicOnly&&(options.theme||'any')==='any'&&(options.rarityFocus||'any')==='any';
 }
 function expertPoolRows(rows,stable){return stable?rows.filter(row=>!expertSVPReviewSet.has(row.gameplayId)&&!String(row.gameplayId).startsWith('mep-')&&! /^(?:tot202[234]|pop[123456789]|ru1|clv|clc|clb|fut20)-/.test(String(row.gameplayId))):rows;}
 function pick(seed,size){let x=(Number(seed)||0x9e3779b9)>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%size;}
 function pickType({seed=Date.now(),excludeTypes=[],includeColorless=false}={}){
   const availableTypes=includeColorless?TYPES:decks.ENERGY_TYPES.slice();
   const excluded=new Set(excludeTypes.filter(type=>availableTypes.includes(type)));
   const available=availableTypes.filter(type=>!excluded.has(type));
   const candidates=available.length?available:availableTypes;
   return candidates[pick(seed,candidates.length)];
 }
 // Deck tier affects construction only. One shared tactical policy is used
 // for every Classic live opponent, including the fixed practice loaner.
 const TACTICAL_LEVEL='Expert';
 const DECK_LEVELS=Object.freeze(['Beginner','Intermediate','Advanced','Expert']);
 function deckPolicy(level){
   const difficulty=DECK_LEVELS.includes(level)?level:'Intermediate';
   return {difficulty,style:['Advanced','Expert'].includes(difficulty)?'competitive':'random',preferBasics:difficulty==='Beginner'};
 }
 // Hard opponent-only card eligibility, independent of rarity, theme or seed.
 // A TAG TEAM is technically Basic; stage alone cannot enforce difficulty.
 function allowedForDifficulty(card,level){
   if(!card)return false;
   if(card.kind!=='pokemon'||['Advanced','Expert'].includes(level))return true;
   const name=String(card.name||''),tags=card.tags||[];
   const upper=classic.prizeValue(card)>=3||card.tagTeam||card.megaEvolution||card.primalReversion||card.stage==='LEGEND'||tags.some(t=>['tag-team','mega-evolution','primal-reversion','vmax','vstar','v-union'].includes(t))||/^(?:M |Mega |Primal )|\b(?:TAG TEAM|VMAX|VSTAR|V-UNION)\b/i.test(name);
   if(upper)return false;
   if(['Beginner','Intermediate'].includes(level))return classic.prizeValue(card)===1&&!card.radiant&&!card.pokemonStar&&!card.prismStar&&!card.isLevelX&&!card.breakEvolution&&!/\b(?:Radiant |BREAK|LV\.X|VSTAR|VMAX)|[★◇]/i.test(name);
   return true;
 }
 function deckMatchesDifficulty(ids,level){return ids.every(id=>allowedForDifficulty(classic.cardById(id),level));}
 // Transparent, deliberately conservative composition estimate. This is not
 // a simulated win probability. Count physical slots, not artwork variants.
 const ENERGY_BY_CODE=Object.fromEntries(Object.entries(classic.ENERGY_CODE).map(([t,c])=>[c,t]));
 // Count only linked final-deck relationships, not generic role labels.
 function synergyPayoff(ids,report){
   const present=new Set(ids),groups=new Map();
   const invalid=new Set((report?.entries||[]).filter(e=>e.reasons?.some(r=>['unsupported','missing-dependency'].includes(r.role))).map(e=>e.cardId));
   const roleGroups={'energy-accelerator':'energy','trainer-engine':'energy','attack-donor':'copy','team-support':'team','mobility':'mobility','revenge-support':'revenge','defensive-support':'defense','retreat-control':'control','spread-enabler':'spread','denial-enabler':'denial','exhaustion-enabler':'exhaustion','special-energy-payoff':'special-energy','named-dependency':'named'};
   for(const entry of report?.entries||[]){
     if(!present.has(entry.cardId)||invalid.has(entry.cardId))continue;
     const card=classic.cardById(entry.cardId);if(!card)continue;
     for(const r of entry.reasons||[]){
       const group=roleGroups[r.role];if(!group||!r.relatedIds?.length||!r.relatedIds.every(id=>present.has(id)&&!invalid.has(id))||!r.relatedIds.some(id=>id!==entry.cardId))continue;
       if(!groups.has(group))groups.set(group,new Set());
       groups.get(group).add(card.name);
     }
   }
   const routes=Object.fromEntries([...groups].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,v.size]));
   return {routes,bonus:Math.min(12,Object.values(routes).reduce((sum,n)=>sum+Math.min(n,2)*2,0))};
 }
 function rosterStrength(ids,energyTypes,report){
   const cards=ids.map(classic.cardById).filter(Boolean),mons=cards.filter(c=>c.kind==='pokemon');
   const basic=mons.filter(c=>c.stage==='Basic'&&c.id!=='swsh4-66');
   const available=new Set(energyTypes||[]);
   const attacks=c=>(c.attacks||[]).filter(a=>!a.gxAttack&&!a.gx&&!a.vstarPower&&[...String(a.cost||'')].every(sym=>sym==='C'||available.has(ENERGY_BY_CODE[sym])));
   // Printed ordinary damage is a lower-information proxy, not expected
   // output. Variable/conditional damage is not credited as guaranteed.
   const damage=a=>{
     const e=a.effect||{},raw=Number(a.damage||0);
     if(!Number.isFinite(raw)||raw<=0||e.type==='coinDamage'||e.type==='coinAttackGate'||/[×x?]/i.test(String(a.damageText||'')))return 0;
     return e.type==='lock'&&e.target==='self'&&e.action==='attack'?raw*.5:raw;
   };
   const pressure=c=>Math.max(0,...attacks(c).map(a=>damage(a)/(1+0.65*Math.max(0,String(a.cost||'').length-1))));
   const early=c=>Math.max(0,...attacks(c).filter(a=>String(a.cost||'').length<=2).map(a=>damage(a)/(1+0.65*Math.max(0,String(a.cost||'').length-1))));
   const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:0;
   const opening=builder.openingBoardProfile(cards),setup=builder.deckSetupProfile(cards);
   const earlyPressure=mean(basic.map(early)),basicHP=mean(basic.map(c=>Math.min(200,Number(c.hp||0)))),retreat=mean(basic.map(c=>Number(c.retreat||0)));
   const stagePressure=c=>pressure(c)/(c.stage==='Basic'?1:c.stage==='Stage 2'?2:1.5)*((c.abilities||[]).some(a=>a.name==="Hero's Spirit")?0.4:1);
   const peakPressure=Math.max(0,...mons.map(stagePressure));
   // Five-Prize Classic: additional exposure, offset by HP and attack quality.
   const openingPrizeRisk=mean(basic.map(c=>(classic.prizeValue(c)-1)*Math.min(1,120/Math.max(1,Number(c.hp)||1))));
   const prizeAdjustedPeakPressure=Math.max(0,...mons.map(c=>stagePressure(c)/Math.sqrt(classic.prizeValue(c))));
   const prizePenalty=openingPrizeRisk*8+(peakPressure-prizeAdjustedPeakPressure)*.25;
   const payoff=synergyPayoff(ids,report);
   const readySlots=basic.filter(c=>early(c)>0).length;
   const round=n=>+n.toFixed(2);
   const score=earlyPressure*1.5+basicHP*.20-retreat*3+peakPressure*.45+opening.naturalTwoBasicChance*35+Math.min(8,readySlots)*2+Math.min(6,setup.reliableEarlySlots)*3-prizePenalty+payoff.bonus;
   return {score:round(score),basicSlots:basic.length,readySlots,earlyPressure:round(earlyPressure),basicHP:round(basicHP),retreat:round(retreat),peakPressure:round(peakPressure),naturalTwoBasicChance:round(opening.naturalTwoBasicChance),reliableEarlySlots:setup.reliableEarlySlots,openingPrizeRisk:round(openingPrizeRisk),prizeAdjustedPeakPressure:round(prizeAdjustedPeakPressure),prizePenalty:round(prizePenalty),synergyBonus:payoff.bonus,synergyRoutes:payoff.routes};
 }
 function preferRoster(first,alternative){
   // Small margins are treated as ties, retaining the original seeded variety.
   return alternative&&alternative.score>=first.score+5;
 }
 // Lower tiers compare legal whole rosters, not rarity or names.
 function preferTierRoster(level,first,alternative){
   if(!alternative)return false;
   if(level==='Expert'){
     if(preferRoster(first,alternative))return true;
     // Rescue a low-pressure roster with a substantial whole-deck upgrade.
     // A strict five-point score gap can reject a stronger archetype when
     // its early attacks trade some speed for a much stronger repeatable
     // payoff. Retain opening redundancy and reliable setup, cap additional
     // Prize exposure, and require a material gain on both pressure metrics.
     if(first.prizeAdjustedPeakPressure<EXPERT_PRESSURE_TARGET&&
       alternative.prizeAdjustedPeakPressure>=EXPERT_PRESSURE_TARGET&&
       alternative.prizeAdjustedPeakPressure>=first.prizeAdjustedPeakPressure+15&&
       alternative.peakPressure>=first.peakPressure+15&&
       alternative.score>=first.score&&
       alternative.basicSlots>=first.basicSlots&&
       alternative.readySlots>=Math.max(2,Math.min(first.readySlots,4))&&
       alternative.reliableEarlySlots>=Math.max(2,first.reliableEarlySlots)&&
       alternative.naturalTwoBasicChance>=first.naturalTwoBasicChance-.02&&
       alternative.earlyPressure>=first.earlyPressure*2/3&&
       alternative.basicHP>=first.basicHP&&
       alternative.openingPrizeRisk<=first.openingPrizeRisk+.20)return true;
     // Near-tied Expert rosters can trade a tiny overall-score margin for
     // substantially greater prize-adjusted pressure, without losing setup.
     // A positive total-score gain can justify a smaller (but still material)
     // raw-pressure gain; retain the same +10 prize-adjusted requirement.
     return alternative.score>=first.score-2&&
       alternative.basicSlots>=first.basicSlots&&alternative.readySlots>=first.readySlots&&
       alternative.reliableEarlySlots>=first.reliableEarlySlots&&
       alternative.naturalTwoBasicChance>=first.naturalTwoBasicChance-.02&&
       alternative.earlyPressure>=first.earlyPressure-1&&
       (alternative.peakPressure>=first.peakPressure+15||
        (alternative.score>=first.score&&alternative.peakPressure>=first.peakPressure+10))&&
       alternative.prizeAdjustedPeakPressure>=first.prizeAdjustedPeakPressure+10;
   }
   if(!['Beginner','Intermediate'].includes(level))return false;
   if(alternative.readySlots<Math.min(first.readySlots,2)||alternative.naturalTwoBasicChance<first.naturalTwoBasicChance-.12)return false;
   if(level==='Beginner')return alternative.score<=first.score-5&&alternative.peakPressure<=first.peakPressure;
   return preferRoster(first,alternative);
 }
 // The fallback must run whenever the normal Expert alternative loses the
 // actual acceptance comparison (not just when its total score is lower).
 // A slightly higher score can still be a rejected, weaker-pressure roster.
 function shouldDiversifyExpertRoster(first,alternative){
   return !preferTierRoster('Expert',first,alternative);
 }
 // For broad, unrestricted Expert decks, avoid stopping at a high-HP roster
 // whose best repeatable attack has very low pressure per Prize exposed.
 // This is a soft search target, not a legality rule or a hard-coded deck.
 const EXPERT_PRESSURE_TARGET=45;
 function needsExpertPressureSearch(first,alternative){
   const selected=preferTierRoster('Expert',first,alternative)?alternative:first;
   return selected.prizeAdjustedPeakPressure<EXPERT_PRESSURE_TARGET;
 }
 // Only pressure-rescue candidates diversify by name. Regular generation
 // keeps print-level variety and users can still select any legal artwork.
 function expertPressureExclusions(...rosters){
   const names=new Set(rosters.map(r=>classic.cardById(r?.selectionReport?.anchorId)?.name).filter(Boolean));
   return [...new Set([...rosters.map(r=>r?.archetypeKey).filter(Boolean),...classic.CARDS.filter(c=>c.kind==='pokemon'&&names.has(c.name)).map(builder.archetypeKey)])];
 }
 function expertPromoComparisonPool(sets){
   // Promos are still legal support and initial candidates. For a weak broad
   // roster, try a main-catalogue comparison without the newest mixed-only
   // Black Star set, even when it has just become complete. This avoids
   // changing the rescue path merely because a collection completion flag flips.
   const promos=sets.filter(id=>classic.SETS.some(s=>s.id===id&&s.mixedOnly&&/Black Star Promos/i.test(s.name)));
   const held=promos[promos.length-1];
   const reduced=held?sets.filter(id=>id!==held):[];
   return reduced.length>=20?reduced:null;
 }
 function preferExpertPressureCandidate(first,current,candidate){
   if(!candidate||!preferTierRoster('Expert',first,candidate))return false;
   const selected=preferTierRoster('Expert',first,current)?current:first;
   // Do not trade away the initial roster's setup/core resilience to reach
   // the target, or replace a legal stronger-pressure roster with a weaker one.
   return candidate.basicSlots>=first.basicSlots&&
     candidate.reliableEarlySlots>=Math.max(2,first.reliableEarlySlots-1)&&
     candidate.naturalTwoBasicChance>=first.naturalTwoBasicChance-.02&&
     candidate.readySlots>=Math.min(first.readySlots,2)&&
     candidate.score>=selected.score-2&&
     candidate.prizeAdjustedPeakPressure>selected.prizeAdjustedPeakPressure;
 }
 // A lazy bounded search: each trial returns a real legal candidate, or null.
 // Stop once the selected roster reaches the soft target; preserve the
 // ordinary candidate if none of the attempts offers a genuine improvement.
 function improveExpertPressure(first,alternative,trials){
   let best=alternative;
   for(const trial of trials){
     if(!needsExpertPressureSearch(first,best?.strength))break;
     const candidate=trial();
     if(preferExpertPressureCandidate(first,best?.strength,candidate?.strength))best=candidate;
   }
   return best;
 }
 // Natural opening-hand pressure from the first one/two Basic Zone units.
 // Classic supplies 240 shuffled, balanced Energy outside the 30-card deck.
 // Printed-cost proxy, not a simulation of setup, effects or turns.
 function openingReadiness(ids,energyTypes){
   const cards=ids.map(classic.cardById).filter(Boolean),n=cards.length,draw=Math.min(7,n);
   const basics=cards.filter(c=>c.kind==='pokemon'&&c.stage==='Basic'&&c.id!=='swsh4-66');
   const types=[...new Set(energyTypes||[])].filter(t=>classic.ENERGY_CODE[t]&&classic.ENERGY_CODE[t]!=='C');
   const choose=(a,b)=>{if(b<0||b>a)return 0;let v=1;for(let i=1;i<=b;i++)v=v*(a-i+1)/i;return v;};
   const total=choose(n,draw),chance=k=>total?1-choose(n-k,draw)/total:0;
   const supply=Object.fromEntries(types.map((t,i)=>[t,Math.floor(240/types.length)+Number(i<240%types.length)]));
   const printed=basics.map(c=>(c.attacks||[]).filter(a=>!a.unimplemented&&!a.gx&&!a.gxAttack&&!a.vstarPower&&Number(a.damage)>0&&Number.isFinite(Number(a.damage))&&!/[×x?+−-]/i.test(String(a.damageText||''))&&!['coinDamage','coinAttackGate','lock'].includes(a.effect?.type)).map(a=>({cost:Array.isArray(a.cost)?a.cost:[...String(a.cost||'')],damage:Math.min(100,Number(a.damage))})));
   function estimate(units){
     const best=printed.map(attacks=>Math.max(0,...attacks.filter(a=>{
       if(a.cost.length>units.length)return false;
       const remaining=units.slice();for(const sym of a.cost.filter(s=>s!=='C')){const at=remaining.indexOf(ENERGY_BY_CODE[sym]);if(at<0)return false;remaining.splice(at,1);}return true;
     }).map(a=>a.damage)));
     const thresholds=[...new Set(best.filter(x=>x>0))].sort((a,b)=>a-b);let prev=0,pressure=0;
     for(const threshold of thresholds){pressure+=(threshold-prev)*chance(best.filter(x=>x>=threshold).length);prev=threshold;}
     return {chance:chance(best.filter(x=>x>=20).length),pressure};
   }
   const one={chance:0,pressure:0},two={chance:0,pressure:0};
   const accumulate=(out,units,w)=>{const e=estimate(units);out.chance+=e.chance*w;out.pressure+=e.pressure*w;};
   if(!types.length){accumulate(one,[],1);accumulate(two,[],1);}
   for(const a of types){const w=supply[a]/240;accumulate(one,[a],w);for(const b of types)accumulate(two,[a,b],w*(supply[b]-Number(a===b))/239);}
   const round=v=>+v.toFixed(4);
   return {oneUnitChance:round(one.chance),twoUnitChance:round(two.chance),oneUnitPressure:round(one.pressure),twoUnitPressure:round(two.pressure),score:round(one.pressure+two.pressure*.6+one.chance*12+two.chance*6)};
 }
 // Keep whole-deck quality and backup/setup. Never require every Basic to attack.
 function preferReadyRoster(level,first,alternative){
   if(!alternative||!['Intermediate','Advanced'].includes(level))return false;
   const a=first.strength,b=alternative.strength,x=first.readiness,y=alternative.readiness;
   if(b.readySlots<Math.min(a.readySlots,2)||b.naturalTwoBasicChance<a.naturalTwoBasicChance-.12||b.reliableEarlySlots<a.reliableEarlySlots-1||b.score<a.score-5||(b.prizeAdjustedPeakPressure??b.peakPressure)<(a.prizeAdjustedPeakPressure??a.peakPressure)*.67)return false;
   // A faster one-unit opening can offset a smaller two-unit coverage loss.
   if(y.oneUnitChance<x.oneUnitChance-.08||y.oneUnitChance*1.5+y.twoUnitChance<x.oneUnitChance*1.5+x.twoUnitChance-.08||y.score<x.score-2)return false;
   return y.score>=x.score+5||(level==='Intermediate'&&preferTierRoster(level,a,b));
 }
 // Restricted Advanced only: a substantial whole-roster gain can justify
 // an alternative even when the natural opening is already as good as before.
 // Keep this stricter than the normal readiness route; do not loosen legality,
 // sacrifice setup or treat raw multi-Prize damage as a sufficient improvement.
 function preferRestrictedAdvancedQuality(first,alternative){
   if(!first||!alternative)return false;
   const a=first.strength,b=alternative.strength,x=first.readiness,y=alternative.readiness;
   const fields=['score','basicSlots','readySlots','earlyPressure','basicHP','retreat','naturalTwoBasicChance','reliableEarlySlots','openingPrizeRisk','prizeAdjustedPeakPressure'];
   const opening=['score','oneUnitChance','twoUnitChance','oneUnitPressure','twoUnitPressure'];
   if(!fields.every(k=>Number.isFinite(a?.[k])&&Number.isFinite(b?.[k]))||!opening.every(k=>Number.isFinite(x?.[k])&&Number.isFinite(y?.[k])))return false;
   return b.score>=a.score+15&&b.prizeAdjustedPeakPressure>=a.prizeAdjustedPeakPressure+12&&
     b.basicSlots>=a.basicSlots&&b.readySlots>=a.readySlots&&b.reliableEarlySlots>=a.reliableEarlySlots&&
     b.naturalTwoBasicChance>=a.naturalTwoBasicChance&&b.earlyPressure>=a.earlyPressure&&b.basicHP>=a.basicHP&&
     b.retreat<=a.retreat+1&&b.openingPrizeRisk<=Math.min(.30,a.openingPrizeRisk+.25)&&
     opening.every(k=>y[k]>=x[k]);
 }
 // Narrow-pool Expert selection uses the same legal builder as other tiers,
 // but compares a bounded number of alternatives. No simulated win claim.
 function restrictedRosterEvidence(deck){
   const strength=rosterStrength(deck.cards,deck.energyTypes,deck.selectionReport);
   const readiness=openingReadiness(deck.cards,deck.energyTypes);
   const plan=builder.competitivePlanProfile(deck.cards.map(classic.cardById).filter(Boolean),deck.energyTypes);
   return {strength,readiness,plan,score:+(strength.score+readiness.score*.35+plan.score*.75).toFixed(3)};
 }
 function preferRestrictedExpert(first,next){
   if(!next)return false;
   const a=first.strength,b=next.strength;
   // Never sacrifice natural board redundancy or a reliable early setup
   // for a higher printed peak alone; retain seed choice for near ties.
   return b.basicSlots>=Math.min(a.basicSlots,6)&&b.naturalTwoBasicChance>=a.naturalTwoBasicChance-.10&&
     b.reliableEarlySlots>=Math.max(0,a.reliableEarlySlots-1)&&
     next.readiness.score>=first.readiness.score-5&&next.score>=first.score+3;
 }
 function generate(options={}){
   if(options.ruleset!==undefined){
     const rules=typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets;
     if(!rules)return {ok:false,error:'Classic ruleset module unavailable.'};
     try{options={...options,ruleset:rules.normalize(options.ruleset)};}catch(e){return {ok:false,error:e.message};}
   }
   const policy=deckPolicy(options.difficulty);
   options={...options,seed:options.seed??Date.now(),_stableExpertPool:useStableExpertPool(options,policy)};
   // A preference, not a new hard user filter: restricted pools or themes
   // may need evolutions. Keep explicit Basic-only, type, rarity and sets.
   const preferred=policy.preferBasics&&!options.basicOnly;
   let result=generateWithPolicy({...options,policy,basicOnly:preferred||options.basicOnly===true,preferred});
   if(!result.ok&&preferred)result=generateWithPolicy({...options,policy,basicOnly:false,preferred:false});
   // Restricted ordinary-card pools may have no complete evolution endpoints
   // (e.g. Hidden Fates Fire, whose Stage 2 is GX). A legal Basic-only deck
   // is preferable to an unavailable Intermediate opponent. Keep all user
   // filters and the same Intermediate eligibility predicate/tactical policy.
   if(!result.ok&&policy.difficulty==='Intermediate'&&!options.basicOnly){
     result=generateWithPolicy({...options,policy,basicOnly:true,preferred:true});
   }
   if(!result.ok)return result;
   // One extra seeded legal build with the SAME selected type and filters.
   // Preserve the Beginner Basic-only preference or its existing fallback.
   // Restricted pools retain their old path; compare middle tiers for readiness.
   if(result.sets.length>=20){
     const first=rosterStrength(result.cards,result.energyTypes,result.selectionReport);
     const middle=['Intermediate','Advanced'].includes(policy.difficulty);
     // While a new set is only partially implemented, compare one full-pool
     // Expert candidate against a mature-pool candidate. Keep the user's
     // selected scope (the mature pool is a subset, never an expansion of it).
     // This preserves access to new cards without letting a work-in-progress
     // catalogue crowd out a proven competitive alternative. Once complete,
     // the new set automatically participates in both seeded candidates.
     const matureSets=result.sets.filter(id=>classic.SETS.find(s=>s.id===id)?.complete!==false&&!(options._stableExpertPool&&id==='svp'));
     const comparisonSets=policy.difficulty==='Expert'&&matureSets.length>=20&&matureSets.length<result.sets.length?matureSets:null;
     let alternative=generateWithPolicy({...options,...(comparisonSets?{sets:comparisonSets}:{}),type:result.type,policy,basicOnly:result.basicOnly===true,comparison:true,seed:((Number(options.seed??Date.now())||0)+104729)>>>0});
     if(alternative.ok&&comparisonSets)alternative={...alternative,sets:result.sets.slice()};
     if(middle&&!alternative.ok)alternative=generateWithPolicy({...options,type:result.type,policy,basicOnly:result.basicOnly===true,comparison:true,seed:((Number(options.seed??Date.now())||0)+209459)>>>0});
     let second=alternative.ok?rosterStrength(alternative.cards,alternative.energyTypes,alternative.selectionReport):null;
     // If the second Expert build is rejected by the actual selection rule,
     // diversify up to two candidates by holding out recent official release
     // cohorts in the comparison pool, including during an incomplete set.
     // Keep the same acceptance rule, type, user filters and reported scope.
     if(policy.difficulty==='Expert'){
       const diverseBase=comparisonSets||result.sets;
       const official=classic.SETS.filter(s=>diverseBase.includes(s.id)&&s.releaseDate&&!s.fanMade).sort((a,b)=>b.releaseDate.localeCompare(a.releaseDate));
       const dates=[...new Set(official.map(s=>s.releaseDate))].slice(0,2);
       // Hold out complete release cohorts (including simultaneous releases).
       // These are subsets of the requested pool, never outside it.
       const cohorts=dates.map((_,i)=>{
         const holdout=new Set(official.filter(s=>dates.slice(0,i+1).includes(s.releaseDate)).map(s=>s.id));
         return diverseBase.filter(id=>!holdout.has(id));
       }).filter(sets=>sets.length>=20);
       const candidate=(sets,offset,exclude=[])=>{
         const deck=generateWithPolicy({...options,sets,type:result.type,policy,basicOnly:result.basicOnly===true,comparison:true,seed:((Number(options.seed)||0)+offset)>>>0,excludeArchetypes:[...new Set([...(options.excludeArchetypes||[]),...exclude])]});
         return deck.ok?{deck:{...deck,sets:result.sets.slice()},strength:rosterStrength(deck.cards,deck.energyTypes,deck.selectionReport)}:null;
       };
       // Preserve the previous fallback for rejected alternatives, including
       // filtered decks; try a new cohort only until the normal rule accepts.
       let tried=0;
       if(shouldDiversifyExpertRoster(first,second)){
         for(const sets of cohorts){
           tried++;
           const next=candidate(sets,104729);
           if(next&&preferTierRoster('Expert',first,next.strength)){
             alternative=next.deck;second=next.strength;break;
           }
         }
       }
       // A small accepted improvement can still be below the desired Expert
       // pressure. Use the remaining cohorts and at most three new seeds.
       // Do not impose a generic damage target on a chosen theme, rarity,
       // Basic-only deck or narrow/era-restricted pool.
       const broad=SETS.filter(id=>!['mep','tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20'].includes(id)).every(id=>result.sets.includes(id));
       if(broad&&!result.basicOnly&&(options.theme||'any')==='any'&&(options.rarityFocus||'any')==='any'&&needsExpertPressureSearch(first,second)){
         const excluded=[result.archetypeKey,alternative.archetypeKey].filter(Boolean);
         const familyExcluded=expertPressureExclusions(result,alternative);
         const promoComparison=expertPromoComparisonPool(diverseBase);
         const originalTrials=[...cohorts.slice(tried).map(sets=>()=>candidate(sets,104729)),
           ()=>candidate(diverseBase,209459,excluded),
           ()=>candidate(cohorts[0]||diverseBase,314159,excluded),
           ()=>candidate(cohorts[cohorts.length-1]||diverseBase,419431,excluded)];
         const trials=options._stableExpertPool?originalTrials:[...cohorts.slice(tried).map(sets=>()=>candidate(sets,104729)),
           // Retain established seed paths, then explore genuinely different
           // named cores rather than repeatedly selecting alternate prints.
           ...(promoComparison?[()=>candidate(promoComparison,104729)]:[]),
           ()=>candidate(diverseBase,209459,familyExcluded),
           ()=>candidate(cohorts[0]||diverseBase,314159,familyExcluded),
           ()=>candidate(cohorts[cohorts.length-1]||diverseBase,419431,familyExcluded),
           ()=>candidate(diverseBase,209459,excluded)];
         const best=improveExpertPressure(first,{deck:alternative,strength:second},trials);
         alternative=best.deck;second=best.strength;
       }
     }
     const readiness=middle?{first:openingReadiness(result.cards,result.energyTypes),alternative:alternative.ok?openingReadiness(alternative.cards,alternative.energyTypes):null}:null;
     const accepted=middle?preferReadyRoster(policy.difficulty,{strength:first,readiness:readiness.first},second?{strength:second,readiness:readiness.alternative}:null):preferTierRoster(policy.difficulty,first,second);
     const initialAnchor=result.selectionReport?.anchorId??null;
     if(accepted)result=alternative;
     result={...result,rosterComparison:{initialAnchor,alternativeAnchor:alternative.selectionReport?.anchorId??null,first,alternative:second,accepted:!!accepted,...(readiness?{readiness}:{})}};
   }
   // Restricted automatic Balanced middle tiers previously accepted the first
   // legal deck. Compare one additional seed without widening any filter.
   // Keep explicit Basic-only, theme and rarity paths on their existing policy.
   if(['Intermediate','Advanced'].includes(policy.difficulty)&&result.sets.length<20&&!options.basicOnly&&!result.basicOnly&&(options.theme||'any')==='any'&&(options.rarityFocus||'any')==='any'){
     const evidence=deck=>({strength:rosterStrength(deck.cards,deck.energyTypes,deck.selectionReport),readiness:openingReadiness(deck.cards,deck.energyTypes)});
     const initialAnchor=result.selectionReport?.anchorId??null,first=evidence(result);
     const next=generateWithPolicy({...options,type:result.type,policy,basicOnly:false,comparison:true,seed:((Number(options.seed)||0)+104729)>>>0});
     const alternative=next.ok?evidence(next):null;
     const readinessAccepted=preferReadyRoster(policy.difficulty,first,alternative);
     const qualityAccepted=!readinessAccepted&&policy.difficulty==='Advanced'&&preferRestrictedAdvancedQuality(first,alternative);
     const accepted=readinessAccepted||qualityAccepted;
     if(accepted)result=next;
     result={...result,restrictedMiddleComparison:{initialAnchor,alternativeAnchor:next.selectionReport?.anchorId??null,first,alternative,accepted,...(qualityAccepted?{acceptance:'advanced-quality-rescue'}:{})}};
   }
   // Previously every restricted Expert pool skipped roster comparison.
   // Only automatic Balanced requests: preserve explicit Basic/rarity/theme
   // paths and the existing broad-catalogue pressure calibration.
   if(policy.difficulty==='Expert'&&result.sets.length<20&&!options.basicOnly&&!result.basicOnly&&(options.theme||'any')==='any'&&(options.rarityFocus||'any')==='any'){
     const initialAnchor=result.selectionReport?.anchorId??null,first=restrictedRosterEvidence(result);
     let best=first;const candidates=[];
     for(const offset of [104729,209459]){
       const next=generateWithPolicy({...options,type:result.type,policy,basicOnly:false,comparison:true,seed:((Number(options.seed)||0)+offset)>>>0});
       if(!next.ok)continue;
       const evidence=restrictedRosterEvidence(next),accepted=preferRestrictedExpert(best,evidence)&&preferRestrictedExpert(first,evidence);
       candidates.push({anchor:next.selectionReport?.anchorId??null,evidence,accepted});
       if(accepted){result=next;best=evidence;}
     }
     result={...result,restrictedRosterComparison:{initialAnchor,first,selected:best,candidates}};
   }
   // Rescue fragile restricted rosters, including Basics-only pools, before
   // locking them. Keep the original if a bounded same-filter search cannot help.
   if(options.ruleset!==undefined){
     const first=rosterStrength(result.cards,result.energyTypes,result.selectionReport);
     if(first.basicSlots<2||first.readySlots===0){
       const rules=typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets;
       let best=first,original=result;const candidates=[];
       for(const offset of [104729,209459,314159]){
         const next=generateWithPolicy({...options,type:original.type,policy,basicOnly:original.basicOnly===true,comparison:true,seed:((Number(options.seed)||0)+offset)>>>0});
         if(!next.ok||!deckMatchesDifficulty(next.cards,policy.difficulty)||!rules.validate(next.cards,options.ruleset,next.energyTypes).ok)continue;
         const strength=rosterStrength(next.cards,next.energyTypes,next.selectionReport);
         const rank=x=>[Math.min(4,x.basicSlots),Math.min(4,x.readySlots),x.score];
         const a=rank(best),b=rank(strength),accepted=b[0]>a[0]||b[0]===a[0]&&(b[1]>a[1]||b[1]===a[1]&&b[2]>a[2]);
         candidates.push({offset,strength,accepted});if(accepted){result=next;best=strength;}
         if(best.basicSlots>=4&&best.readySlots>=2)break;
       }
       result={...result,openingRescue:{first,selected:best,candidates}};
     }
   }
   if(!deckMatchesDifficulty(result.cards,policy.difficulty))return {ok:false,error:`No legal ${policy.difficulty} opponent matches the selected filters.`};
   if(options.ruleset!==undefined){
     const rules=typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets;
     const check=rules.validate(result.cards,options.ruleset,result.energyTypes);
     if(!check.ok)return {ok:false,error:'Opponent does not satisfy the requested ruleset.',errors:check.errors};
     result={...result,ruleset:check.ruleset};
   }
   return {...result,basicOnly:options.basicOnly===true,deckDifficulty:policy.difficulty,constructionStyle:policy.style,
     generatedBasicOnly:result.cards.every(id=>{const c=classic.cardById(id);return c?.kind!=='pokemon'||c.stage==='Basic';}),tacticalDifficulty:TACTICAL_LEVEL};
 }
 function generateWithPolicy({policy,preferred=false,comparison=false,_stableExpertPool=false,seed=Date.now(),excludeTypes=[],excludeArchetypes=[],sets=SETS,type=null,includeColorless=false,rarityFocus='any',basicOnly=false,theme='any',ruleset}={}){
   // A shuffle-bag of Energy types: a new random opponent never repeats a type
   // until all available types have been encountered, then a new cycle begins.
   const availableTypes=includeColorless||type==='Colorless'?TYPES:decks.ENERGY_TYPES.slice();
   const excluded=new Set(excludeTypes.filter(t=>availableTypes.includes(t)));
   const available=availableTypes.filter(t=>!excluded.has(t));
   const candidates=type&&TYPES.includes(type)?[type]:(available.length?available:availableTypes);
   const first=pick(seed,candidates.length);
   const allowed=[...new Set((sets||SETS).filter(id=>SETS.includes(id)))];
   if(!allowed.length)return {ok:false,error:'Select at least one set for the CPU card pool.'};
   if(allowed.length===1&&allowed[0]==='basep')return {ok:false,error:'Wizards Black Star Promos require another set alongside them.'};
   if(allowed.length===1&&allowed[0]==='np')return {ok:false,error:'Nintendo Black Star Promos require another set alongside them.'};
   if(allowed.length===1&&['bwp','xyp','smp'].includes(allowed[0]))return {ok:false,error:'Black Star Promos require another set alongside them.'};
   if(allowed.length===1&&allowed[0]==='hgssp')return {ok:false,error:'HGSS Black Star Promos require another set alongside them.'};
   if(allowed.length===1&&allowed[0]==='dpp')return {ok:false,error:'Diamond & Pearl Black Star Promos require another set alongside them.'};
   if(allowed.length===1&&allowed[0]==='sv7'&&!classic.SETS.find(s=>s.id==='sv7')?.complete)return {ok:false,error:'Stellar Crown is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='sv8'&&!classic.SETS.find(s=>s.id==='sv8')?.complete)return {ok:false,error:'Surging Sparks is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='sv8pt5'&&!classic.SETS.find(s=>s.id==='sv8pt5')?.complete)return {ok:false,error:'Prismatic Evolutions is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='sv9'&&!classic.SETS.find(s=>s.id==='sv9')?.complete)return {ok:false,error:'Journey Together is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='sv10'&&!classic.SETS.find(s=>s.id==='sv10')?.complete)return {ok:false,error:'Destined Rivals is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='zsv10pt5'&&!classic.SETS.find(s=>s.id==='zsv10pt5')?.complete)return {ok:false,error:'Black Bolt is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='rsv10pt5'&&!classic.SETS.find(s=>s.id==='rsv10pt5')?.complete)return {ok:false,error:'White Flare is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me1'&&!classic.SETS.find(s=>s.id==='me1')?.complete)return {ok:false,error:'Mega Evolution is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me2'&&!classic.SETS.find(s=>s.id==='me2')?.complete)return {ok:false,error:'Phantasmal Flames is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me2pt5'&&!classic.SETS.find(s=>s.id==='me2pt5')?.complete)return {ok:false,error:'Ascended Heroes is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me3'&&!classic.SETS.find(s=>s.id==='me3')?.complete)return {ok:false,error:'Perfect Order is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me4'&&!classic.SETS.find(s=>s.id==='me4')?.complete)return {ok:false,error:'Chaos Rising is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me5'&&!classic.SETS.find(s=>s.id==='me5')?.complete)return {ok:false,error:'Pitch Black is partially implemented. Select another set alongside it.'};
   if(allowed.length>0&&allowed.every(id=>['mcd11','mcd12','mcd14','mcd15','mcd16','mcd17','mcd18','mcd19','mcd21','mcd22','mcd23','mcd24'].includes(id)))return {ok:false,error:'McDonald’s collections require a main set for Trainer support and evolution lines. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='pgo'&&!classic.SETS.find(s=>s.id==='pgo')?.complete)return {ok:false,error:'Pokémon GO is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='sm35'&&!classic.SETS.find(s=>s.id==='sm35')?.complete)return {ok:false,error:'Shining Legends is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='g1'&&!classic.SETS.find(s=>s.id==='g1')?.complete)return {ok:false,error:'Generations is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me6'&&!classic.SETS.find(s=>s.id==='me6')?.complete)return {ok:false,error:'Delta Reign is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me55c')return {ok:false,error:'30th Classic Collection requires other sets for evolution lines and deck variety. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='me55'&&!classic.SETS.find(s=>s.id==='me55')?.complete)return {ok:false,error:'30th Celebration is partially implemented. Select another set alongside it.'};
   if(allowed.length===1&&['tot2022','tot2023','tot2024','pop1','pop2','pop3','pop4','pop5','pop6','pop7','pop8','pop9','ru1','clv','clc','clb','fut20'].includes(allowed[0]))return {ok:false,error:'This special collection requires another set for Trainer support and evolution families.'};
   if(allowed.length===1&&allowed[0]==='mep')return {ok:false,error:'Mega Evolution Black Star Promos uses mixed-set deck generation. Select another set alongside it.'};
   if(allowed.length===1&&allowed[0]==='svp')return {ok:false,error:'Scarlet & Violet Black Star Promos uses mixed-set deck generation. Select another set alongside it (e.g. Scarlet & Violet).'};
 if(allowed.length===1&&allowed[0]==='swshp')return {ok:false,error:'SWSH Black Star Promos uses mixed-set deck generation. Select another set alongside it (e.g. Crown Zenith Galarian Gallery).'};
   // One unlucky seed must not make an otherwise buildable selected-type
   // opponent unavailable. Retry with distinct seeded candidate mixes while
   // preserving the requested type, set filter and all legality checks.
   const eligibleRows=expertPoolRows(ALL_PLAYABLE,_stableExpertPool).filter(row=>allowedForDifficulty(classic.cardById(row.gameplayId),policy.difficulty));
   if(ruleset!==undefined){
     const rules=typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):globalThis.LuckyDexClassicTCGRulesets;
     const poolErrors=rules.poolIssues(eligibleRows.filter(row=>builder.allowedInSetPool(classic.cardById(row.gameplayId),allowed)),ruleset);
     if(poolErrors.length)return {ok:false,error:poolErrors.join(' '),errors:poolErrors};
   }
   const attempts=comparison?1:allowed.length===1&&allowed[0]==='neo3'&&candidates.length===1?3:preferred?(candidates.length===1?3:candidates.length):allowed.length===1&&['cel25','cel25c','swsh12pt5gg','sv2','sv3'].includes(allowed[0])?candidates.length:(candidates.length===1?22:candidates.length);
   for(let step=0;step<attempts;step++){
     const type=candidates[(first+step)%candidates.length];
     const result=builder.buildDeck(eligibleRows,{style:policy.style,opponentDeckDifficulty:policy.difficulty,types:[type],sets:allowed,rarityFocus,basicOnly,theme,randomSeed:(Number(seed)+step*2654435761)>>>0,excludeArchetypes,...(ruleset===undefined?{}:{ruleset})});
     if(!result.ok||!deckMatchesDifficulty(result.cards,policy.difficulty)||basicOnly&&result.cards.some(id=>{const c=classic.cardById(id);return c?.kind==='pokemon'&&c.stage!=='Basic';}))continue;
     // Never hand a CPU one LEGEND half without its matching physical half.
     const count=id=>result.cards.filter(x=>x===id).length;
     if(count('hgss1-111')!==count('hgss1-112')||count('hgss1-113')!==count('hgss1-114')||count('hgss2-90')!==count('hgss2-91')||count('hgss2-92')!==count('hgss2-93')||count('hgss2-94')!==count('hgss2-95')||count('hgss3-87')!==count('hgss3-88')||count('hgss3-89')!==count('hgss3-90')||count('me55c-99')!==count('me55c-100')||count('hgss4-99')!==count('hgss4-100')||count('hgss4-101')!==count('hgss4-102'))continue;
     const legal=classic.validateDeck(result.cards);
     // Preserve the exact legal Energy plan selected by the shared builder:
     // Stage transitions and conditional Dual Armor need a SECOND Basic type.
     // Do not replace Fire/Fighting Magcargo with a Fire-only CPU supply.
     const energy=result.energyTypes;
     const profile=decks.analyzeDeck(result.cards,energy);
     const matchesChosenType=result.cards.some(id=>{
       const card=classic.cardById(id);
       const dual=decks.dualArmorProfile(card);
       return card?.kind==='pokemon'&&((card.types||[]).includes(type)||(dual?.types.includes(type)&&energy.includes(dual.energyType))||builder.conditionalAttackTypes(card).includes(type)&&energy.includes(type));
     });
     // DP1 Onix has a Fighting move but can evolve into Metal Steelix using
     // only its Colorless Headbutt. A blanket missing-type scan wrongly
     // rejects that legal Metal-only deck; test whether each included Pokemon
     // has at least one actually payable attack instead. Retain the existing
     // profile gate for other sets until their broader mixed-pool audit.
     const symbols={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal'};
     const everyPokemonPlayable=result.cards.every(id=>{
       const card=classic.cardById(id);
       if(card?.kind!=='pokemon'||!(card.attacks||[]).length)return true;
       return card.attacks.some(a=>(Array.isArray(a.cost)?a.cost:[...String(a.cost||'')]).every(sym=>sym==='C'||energy.includes(symbols[sym])));
     });
     const dpOnly=allowed.length===1&&['dp1','dp2','dp3','dp4','dp5','dp6','dp7','pl1','pl2','pl3','pl4','hgss1','hgss2','hgss3','hgss4','col1','bw1','bw2','bw3','bw4','bw5','bw6','bw7','bw8','bw9','bw10','bw11','xy1','xy2','xy3'].includes(allowed[0]);
     if(!legal.ok||(dpOnly?!everyPokemonPlayable:profile.missingEnergyTypes.length>0)||!matchesChosenType)continue;
     if(result.cards.some(id=>!builder.allowedInSetPool(classic.cardById(id),allowed)))continue;
     const archetype=String(result.strategy.match(/· ([^·]+) core/)?.[1]||'Classic TCG').trim();
     return {ok:true,type,rarityFocus,basicOnly,theme,cards:result.cards.slice(),selectionReport:result.selectionReport,energyTypes:energy.slice(),sets:allowed.slice(),archetype,archetypeKey:result.archetypeKey,name:`${type} · ${archetype}`};
   }
   // Sparse single expansions (including Neo Revelation). Preserve the primary type and
   // use a second type in this exact set-local pool when necessary.
   if(allowed.length===1&&['neo3','cel25','cel25c','swsh12pt5gg','sv2','sv3'].includes(allowed[0])){
     for(let i=0;i<candidates.length;i++){
       const primary=candidates[(first+i)%candidates.length];
       const secondary=decks.ENERGY_TYPES.filter(t=>t!==primary);
       for(let j=0;j<secondary.length;j++){
         const other=secondary[(pick(Number(seed)+i,secondary.length)+j)%secondary.length];
         const focusCardId=allowed[0]==='swsh12pt5gg'?({'Grass':'swsh12pt5gg-GG01','Metal':'swsh12pt5gg-GG54'}[primary]):undefined;
         const result=builder.buildDeck(eligibleRows,{style:policy.style,opponentDeckDifficulty:policy.difficulty,types:[primary,other],sets:allowed,rarityFocus,basicOnly,theme,randomSeed:(Number(seed)+j*2654435761)>>>0,excludeArchetypes,...(ruleset===undefined?{}:{ruleset}),...(focusCardId?{focusCardId,allowMixedEnergy:true}:{})});
         if(!result.ok||!deckMatchesDifficulty(result.cards,policy.difficulty)||basicOnly&&result.cards.some(id=>{const c=classic.cardById(id);return c?.kind==='pokemon'&&c.stage!=='Basic';})||!classic.validateDeck(result.cards).ok||decks.analyzeDeck(result.cards,result.energyTypes).missingEnergyTypes.length)continue;
         if(!result.cards.some(id=>classic.cardById(id)?.types?.includes(primary))||result.cards.some(id=>!builder.allowedInSetPool(classic.cardById(id),allowed)))continue;
         const archetype=allowed[0]==='neo3'?'Neo Revelation mixed core':allowed[0]==='sv3'?'Obsidian Flames mixed core':allowed[0]==='sv2'?'Paldea Evolved mixed core':allowed[0]==='swsh12pt5gg'?'Galarian Gallery mixed core':'Celebrations mixed core';
         return {ok:true,type:primary,rarityFocus,basicOnly,theme,cards:result.cards.slice(),selectionReport:result.selectionReport,energyTypes:result.energyTypes.slice(),sets:allowed.slice(),archetype,archetypeKey:result.archetypeKey,name:`${primary} · ${archetype}`};
       }
     }
   }
   // The Plasma Blast set is intentionally sparse in some single-type
   // archetypes. If normal generated candidates all fail legality/energy
   // checks, use only a VERIFIED BW10-local, complete-family 30-card plan.
   // Do not convert an unavailable type into an off-type CPU deck.
   if(ruleset===undefined&&!basicOnly&&!['mill','hand-disruption','attack-copy'].includes(theme)&&allowed.length===1&&['bw10','bw11'].includes(allowed[0])&&type&&
      (typeof builder.rescueBW10Deck==='function'||typeof builder.rescueBW11Deck==='function')){
     const rescue=allowed[0]==='bw11'?builder.rescueBW11Deck:builder.rescueBW10Deck;
     const rescued=rescue?.(eligibleRows,{sets:allowed,types:[type],rarityFocus,basicOnly,theme});
     if(rescued?.ok&&deckMatchesDifficulty(rescued.cards,policy.difficulty)&&classic.validateDeck(rescued.cards).ok&&
        !decks.analyzeDeck(rescued.cards,rescued.energyTypes).missingEnergyTypes.length){
       return {ok:true,type,rarityFocus,basicOnly,theme,cards:rescued.cards.slice(),selectionReport:builder.selectionReport(rescued),
         energyTypes:rescued.energyTypes.slice(),sets:allowed.slice(),
         archetype:allowed[0]==='bw11'?'Legendary Treasures complete family':'Plasma Blast complete family',
         archetypeKey:rescued.archetypeKey,
         name:type+' · '+(allowed[0]==='bw11'?'Legendary Treasures':'Plasma Blast')+' complete family'};
     }
   }
   return {ok:false,error:`No legal ${policy.difficulty} Classic CPU deck matches those filters. Try another rarity, more sets or a higher deck difficulty.`};
 }
 return {generate,pickType,TYPES,SETS,EXPERT_SVP_REVIEW_IDS,EXPERT_SWSHP_REVIEW_IDS,useStableExpertPool,expertPoolRows,THEMES:builder.THEMES,DECK_LEVELS,deckPolicy,allowedForDifficulty,deckMatchesDifficulty,TACTICAL_LEVEL,rosterStrength,synergyPayoff,preferRoster,preferTierRoster,shouldDiversifyExpertRoster,needsExpertPressureSearch,preferExpertPressureCandidate,improveExpertPressure,expertPressureExclusions,expertPromoComparisonPool,openingReadiness,preferReadyRoster,preferRestrictedAdvancedQuality,restrictedRosterEvidence,preferRestrictedExpert};
});
