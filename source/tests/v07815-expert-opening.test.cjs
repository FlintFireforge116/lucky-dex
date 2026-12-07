'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../scripts/audit-expert-opening.cjs'),C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),O=require('../app/src/main/assets/tcg-classic-opponents.js');
const report=require('../docs/CLASSIC_EXPERT_OPENING_CALIBRATION.json'),fresh=require('../docs/CLASSIC_FINAL_TIER_BATTLE_AUDIT.json');
const signature=r=>JSON.stringify([r.cards,r.energyTypes]);
test('matched construction report uses exact fixed scenarios and legal compatible decks',()=>{assert.deepEqual(report.rows.map(r=>r.options),A.cases);assert.deepEqual(report.summary,A.summarize(report.rows));for(const row of report.rows){for(const r of [row.old,row.new]){assert.deepEqual(r.options,row.options);assert.equal(r.cards.length,30);assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.every(id=>B.allowedInSetPool(C.cardById(id),O.SETS)));assert.equal(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length,0);assert.ok(r.cards.includes(r.anchorId));assert.deepEqual(r.setup,B.deckSetupProfile(r.cards.map(C.cardById)));assert.deepEqual(r.readiness,O.openingReadiness(r.cards,r.energyTypes));assert.equal(r.strength.basicSlots,B.openingBoardProfile(r.cards.map(C.cardById)).basicSlots);}}});
test('Fire calibration uses exact earlier roster and improves setup without losing Basics or peak pressure',()=>{const {old,new:n}=report.rows[0],prior=fresh.snapshot.results.find(r=>r.difficulty==='Expert');assert.equal(signature(old),signature(prior));assert.equal(old.setup.reliableEarlySlots,0);assert.ok(n.setup.reliableEarlySlots>=2);assert.ok(n.setup.draw>0&&n.setup.basic>0);assert.equal(n.anchorId,old.anchorId);assert.equal(n.strength.basicSlots,old.strength.basicSlots);assert.equal(n.strength.peakPressure,old.strength.peakPressure);assert.equal(n.strength.prizeAdjustedPeakPressure,old.strength.prizeAdjustedPeakPressure);for(const id of new Set(old.cards.filter(id=>C.cardById(id).specialEnergy)))assert.equal(n.cards.filter(c=>c===id).length,old.cards.filter(c=>c===id).length);assert.ok(n.cards.filter(id=>id===n.anchorId).length>=2);});
test('healthy matched Expert samples remain exactly unchanged',()=>{for(const r of report.rows.slice(1)){assert.ok(r.old.setup.reliableEarlySlots>=2);assert.deepEqual(r.old,r.new);}});
// The saved calibration is a historical exact-list fixture, not a promise that
// live full-catalogue generation is byte-identical across Node/ICU versions or
// subsequent semantic metadata changes. Keep the historical comparisons above;
// separately exercise the live builder and its actual selection constraints.
function verifyLiveExpert(n,old){
 // Validate the selected live candidate rather than a historical card ID.
 assert.equal(n.anchorId,n.comparison.accepted?n.comparison.alternativeAnchor:n.comparison.initialAnchor);
 assert.ok(C.cardById(n.anchorId)?.kind==='pokemon');
 assert.ok(n.setup.reliableEarlySlots>=2&&n.setup.draw>0&&n.setup.basic>0);
 assert.ok(n.strength.basicSlots>=old.strength.basicSlots);
 // Preserve overall competitive quality across different archetypes.
 assert.ok(n.strength.score>=old.strength.score);
 if(n.anchorId===old.anchorId){
   assert.ok(n.strength.peakPressure>=old.strength.peakPressure);
 }else if(n.strength.peakPressure<old.strength.peakPressure){
   // Lower raw pressure must be offset by stronger early pressure.
   assert.ok(n.strength.earlyPressure>old.strength.earlyPressure);
 }

 assert.ok(n.strength.prizeAdjustedPeakPressure>=old.strength.prizeAdjustedPeakPressure,`Expert pressure regression: ${JSON.stringify({options:n.options,anchorId:n.anchorId,selected:n.strength,baseline:old.strength,comparison:n.comparison})}`);
 assert.ok(n.cards.filter(id=>id===n.anchorId).length>=2);
 if(n.anchorId===old.anchorId){for(const id of new Set(old.cards.filter(id=>C.cardById(id).specialEnergy)))assert.ok(n.cards.filter(c=>c===id).length>=old.cards.filter(c=>c===id).length);}
 assert.equal(n.comparison.accepted,O.preferTierRoster('Expert',n.comparison.first,n.comparison.alternative));
 assert.deepEqual(n.strength,n.comparison.accepted?n.comparison.alternative:n.comparison.first);
}
test('production Expert Fire regeneration retains compact resilience and repeats within one runtime',()=>{
 const n=A.generate(A.cases[0]);verifyLiveExpert(n,report.rows[0].old);assert.deepEqual(A.generate(A.cases[0]),n);
});
test('live lower Fire tiers remain legal, use their own construction policies and repeat within one runtime',()=>{
 for(const r of fresh.snapshot.results.filter(r=>r.difficulty!=='Expert')){
   const n=O.generate({...r.options,difficulty:r.difficulty});assert.ok(n.ok,n.error);
   assert.equal(n.deckDifficulty,r.difficulty);assert.equal(n.constructionStyle,O.deckPolicy(r.difficulty).style);assert.equal(n.tacticalDifficulty,O.TACTICAL_LEVEL);
   assert.equal(n.type,r.options.type);assert.equal(n.theme,r.options.theme);assert.equal(n.cards.length,30);assert.ok(C.validateDeck(n.cards).ok);
   assert.ok(n.cards.every(id=>B.allowedInSetPool(C.cardById(id),O.SETS)));assert.equal(D.analyzeDeck(n.cards,n.energyTypes).missingEnergyTypes.length,0);
   if(r.difficulty==='Beginner')assert.ok(n.generatedBasicOnly);
   const c=n.rosterComparison;assert.ok(c);const actual=O.rosterStrength(n.cards,n.energyTypes,n.selectionReport);
   if(r.difficulty==='Beginner'){assert.equal(c.readiness,undefined);assert.equal(c.accepted,O.preferTierRoster(r.difficulty,c.first,c.alternative));}
   else{assert.ok(c.readiness);assert.equal(c.accepted,O.preferReadyRoster(r.difficulty,{strength:c.first,readiness:c.readiness.first},c.alternative?{strength:c.alternative,readiness:c.readiness.alternative}:null));assert.deepEqual(O.openingReadiness(n.cards,n.energyTypes),c.accepted?c.readiness.alternative:c.readiness.first);}
   assert.deepEqual(actual,c.accepted?c.alternative:c.first);const repeat=O.generate({...r.options,difficulty:r.difficulty});assert.ok(repeat.ok);assert.equal(signature(repeat),signature(n));assert.deepEqual(repeat.rosterComparison,c);
 }
});
// Check the live contract itself is not vacuous: reject regressions to setup,
// Basic redundancy, attack pressure, featured line or comparison decision.
test('live Expert acceptance rejects a lost setup or core investment',()=>{
 const {old,new:n}=report.rows[0];verifyLiveExpert(n,old);
 for(const patch of [{setup:{...n.setup,reliableEarlySlots:0}},{strength:{...n.strength,basicSlots:0}},{strength:{...n.strength,peakPressure:0}},{anchorId:'base1-58'},{cards:n.cards.filter(id=>id!==n.anchorId)},{comparison:{...n.comparison,accepted:!n.comparison.accepted}}])assert.throws(()=>verifyLiveExpert({...n,...patch},old));
});
test('narrow Expert and Basic-only filters remain legal and use shared tactics',()=>{const r=O.generate({type:'Water',sets:['base1','base2','base3'],basicOnly:true,seed:17,difficulty:'Expert'});assert.ok(r.ok,r.error);assert.ok(C.validateDeck(r.cards).ok);assert.equal(r.rosterComparison,undefined);assert.ok(r.cards.every(id=>C.cardById(id).kind!=='pokemon'||C.cardById(id).stage==='Basic'));assert.equal(r.tacticalDifficulty,'Expert');});

// 0.69.913 completed Ascended Heroes. With all CI-generated historical sets,
// the first alternative had a higher score but was still rejected by the
// existing Expert acceptance policy. This must trigger a cohort retry.
test('Expert cohort fallback retries any rejected alternative, including a near-tied higher score',()=>{
 const first={score:91.52,basicSlots:7,readySlots:4,earlyPressure:10,naturalTwoBasicChance:.53,reliableEarlySlots:3,peakPressure:69.57,prizeAdjustedPeakPressure:43.15};
 const rejected={...first,score:95.54,readySlots:3,earlyPressure:8.05,peakPressure:63.28};
 const accepted={...first,score:97.65,peakPressure:81.82,prizeAdjustedPeakPressure:57.85};
 assert.equal(O.preferTierRoster('Expert',first,rejected),false);
 assert.equal(O.shouldDiversifyExpertRoster(first,rejected),true);
 assert.equal(O.shouldDiversifyExpertRoster(first,null),true);
 assert.equal(O.preferTierRoster('Expert',first,accepted),true);
 assert.equal(O.shouldDiversifyExpertRoster(first,accepted),false);
});

// Exact rounded strength diagnostics from CI run 47357032135. The first
// hotfix skipped retries for an ACCEPTED but still low-pressure alternative.
test('Expert pressure search retries an accepted weak alternative without relaxing selection rules',()=>{
 const first={score:89.35,basicSlots:7,readySlots:4,earlyPressure:10,naturalTwoBasicChance:.53,reliableEarlySlots:3,peakPressure:69.57,prizeAdjustedPeakPressure:40.16};
 const second={...first,score:95.54,readySlots:3,earlyPressure:8.05,peakPressure:63.28,prizeAdjustedPeakPressure:43.15};
 const good={...first,score:97.65,peakPressure:81.82,prizeAdjustedPeakPressure:57.85};
 assert.equal(O.preferTierRoster('Expert',first,second),true);
 assert.equal(O.shouldDiversifyExpertRoster(first,second),false);
 assert.equal(O.needsExpertPressureSearch(first,second),true);
 const initial={deck:'accepted',strength:second},better={deck:'strong',strength:good};
 let calls=0;
 const chosen=O.improveExpertPressure(first,initial,[()=>{calls++;return null;},()=>{calls++;return {deck:'weak setup',strength:{...good,basicSlots:5}};},()=>{calls++;return better;},()=>{throw Error('must stop after reaching pressure target');}]);
 assert.equal(calls,3);assert.equal(chosen,better);
 assert.equal(O.preferTierRoster('Expert',first,chosen.strength),true);
 assert.equal(O.needsExpertPressureSearch(first,chosen.strength),false);
 assert.equal(O.improveExpertPressure(first,initial,[()=>null]),initial);
 assert.equal(O.improveExpertPressure(first,better,[()=>{throw Error('must preserve healthy roster');}]),better);
});

// Exact 0.69.919 CI diagnostics plus the evaluated, rejected cohort candidate.
// All three are real generated rosters, not fixtures returned by the builder.
test('Expert weak-pressure rescue accepts a material payoff without sacrificing reliable setup',()=>{
 const first={score:93.11,basicSlots:7,readySlots:6,earlyPressure:14.94,basicHP:64.29,peakPressure:55.93,naturalTwoBasicChance:.53,reliableEarlySlots:2,openingPrizeRisk:0,prizeAdjustedPeakPressure:39.55};
 const rejected={score:95.54,basicSlots:7,readySlots:3,earlyPressure:8.05,basicHP:165.71,peakPressure:63.28,naturalTwoBasicChance:.53,reliableEarlySlots:3,openingPrizeRisk:.49,prizeAdjustedPeakPressure:43.15};
 const better={score:97.65,basicSlots:7,readySlots:4,earlyPressure:10,basicHP:102.86,peakPressure:81.82,naturalTwoBasicChance:.53,reliableEarlySlots:3,openingPrizeRisk:.16,prizeAdjustedPeakPressure:57.85};
 assert.equal(O.preferTierRoster('Expert',first,rejected),false);
 assert.equal(O.preferTierRoster('Expert',first,better),true);
 assert.equal(O.needsExpertPressureSearch(first,better),false);
 for(const patch of [{score:92},{basicSlots:6},{readySlots:3},{reliableEarlySlots:1},{naturalTwoBasicChance:.45},{earlyPressure:9},{basicHP:60},{openingPrizeRisk:.30},{peakPressure:65},{prizeAdjustedPeakPressure:49}])assert.equal(O.preferTierRoster('Expert',first,{...better,...patch}),false,JSON.stringify(patch));
 // Not a blanket permission to sacrifice early readiness on healthy decks.
 assert.equal(O.preferTierRoster('Expert',{...first,prizeAdjustedPeakPressure:46},better),false);
});

// 1045 CI: both selected and alternative Charizard ex prints had the same
// 39.55 prize-adjusted pressure. A different art is not a new rescue core.
test('Expert pressure rescue excludes all named-core artwork variants, not support cards',()=>{
 const a=C.cardById('sv3pt5-6'),b=C.cardById('sv3pt5-199');
 assert.equal(a.name,b.name);
 const exclusions=O.expertPressureExclusions({selectionReport:{anchorId:a.id},archetypeKey:B.archetypeKey(a)},{selectionReport:{anchorId:b.id},archetypeKey:B.archetypeKey(b)});
 for(const card of C.CARDS.filter(c=>c.kind==='pokemon'&&c.name===a.name))assert.ok(exclusions.includes(B.archetypeKey(card)),card.id);
 assert.ok(exclusions.includes(B.archetypeKey(C.cardById('svp-161'))));
 assert.ok(!exclusions.includes(B.archetypeKey(C.cardById('base1-4'))));
 assert.ok(!exclusions.includes(B.archetypeKey(C.cardById('base1-46'))));
});
test('Expert rescue can compare against the previous mature pool regardless of SV promo completion',()=>{
 // Reconciliation in 1047 reopened the previously complete pinned catalogue.
 // Completion is collection metadata, not a prerequisite for the fallback.
 const svp=C.SETS.find(s=>s.id==='svp');
 assert.ok(svp);
 assert.equal(svp.mixedOnly,true);
 assert.equal(svp.complete,svp.cardCount===svp.printedTotal);
 assert.ok(svp.cardCount>=165&&svp.cardCount<=svp.printedTotal);
 const scope=O.SETS.slice();
 // The historical SV comparison still works for a scope without MEP.
 const legacyScope=scope.filter(id=>id!=='mep');
 assert.deepEqual(O.expertPromoComparisonPool(legacyScope),legacyScope.filter(id=>id!=='svp'));
 // The newest mixed-only promo catalogue is now MEP. No other set is lost.
 assert.deepEqual(O.expertPromoComparisonPool(scope),scope.filter(id=>id!=='mep'));
 assert.deepEqual(scope,O.SETS);
 assert.ok(O.SETS.includes('svp'));
 assert.equal(O.expertPromoComparisonPool(['sv1','svp']),null);
 assert.equal(O.expertPromoComparisonPool(scope.filter(id=>!C.SETS.some(s=>s.id===id&&s.mixedOnly&&/Black Star Promos/i.test(s.name)))),null);
});

// The two 1045 CI attempts failed with identical pressure diagnostics. Keep
// the last green 1044 broad Expert candidate pool until its expansion is
// verified on the fully regenerated catalogue, without removing battle cards.
test('1045 broad Expert review gate preserves battle eligibility and all narrower pools',()=>{
 const ids=O.EXPERT_SVP_REVIEW_IDS;
 assert.equal(new Set(ids).size,ids.length);
 const previous=[4,12,16,18,27,35,42,45,54,85,86,94,95,114,121,129,132,139,149,150,155,156,158,166,167,168,169,170,171,173,174,175,176,181,182,183,184,189,193,194,195].map(n=>'svp-'+n);
 for(const id of previous)assert.ok(ids.includes(id),id);
 const rows=C.CARDS.filter(c=>c.setId==='svp'&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 assert.equal(rows.length,C.coverage().svPromos.enabled);assert.equal(rows.length-ids.length,142);
 const stable=O.expertPoolRows(rows,true);assert.equal(stable.length,142);
 assert.deepEqual(rows.filter(r=>!stable.includes(r)).map(r=>r.gameplayId).sort(),[...ids].sort());
 assert.equal(O.expertPoolRows(rows,false),rows);
 for(const id of ids){const c=C.cardById(id);assert.ok(c.battleEnabled&&c.deckEligible!==false);assert.ok(B.allowedInSetPool(c,['svp','sv1']));}
 const expert=O.deckPolicy('Expert');
 assert.equal(O.useStableExpertPool({},expert),true);
 assert.equal(O.useStableExpertPool({sets:O.SETS},expert),true);
 assert.equal(O.useStableExpertPool({sets:O.SETS.filter(id=>id!=='mep')},expert),true);
 for(const opts of [{sets:['svp','sv1']},{theme:'healing'},{rarityFocus:'rare'},{basicOnly:true}])assert.equal(O.useStableExpertPool(opts,expert),false);
 for(const level of ['Beginner','Intermediate','Advanced'])assert.equal(O.useStableExpertPool({},O.deckPolicy(level)),false);
});
