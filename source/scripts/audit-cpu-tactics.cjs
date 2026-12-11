#!/usr/bin/env node
'use strict';
// Identical 30-card lists and Zone plans, shared real engine and legal checks.
const A=require('./audit-deck-battles.cjs'),C=require('../app/src/main/assets/tcg-classic-battle-data'),P=require('../app/src/main/assets/tcgp-battle-planning'),AI=require('../app/src/main/assets/tcgp-battle-ai');
const levels=AI.DIFFICULTIES,sides=['player','opponent'];
// Offline diagnostics only. Count actual decision paths, not just planner
// attempts: a forced move, a choice phase and a failed search are different.
const coverageKinds=['planned','forced','failed-search','cap-skip','budget-skip','session-skip','policy-bypass','legacy','effect-choice','promotion','setup','other-phase'];
const phases={effectChoice:'effect-choice',promote:'promotion',setup:'setup'};
const horizonFor={Beginner:1,Intermediate:2,Advanced:3,Expert:5};
const coverageRow=()=>({decisions:0,battleDecisions:0,counts:Object.fromEntries(coverageKinds.map(k=>[k,0])),depths:{},actions:{},fallbackReasons:{},attackOpportunity:{available:0,attacks:0,endTurnWithAttack:0,endTurnWithoutAttack:0,passedByPath:{}}});
const inc=(obj,k,n=1)=>{obj[k]=(obj[k]||0)+n;};
function recordCoverage(row,{phase,enabled,invoked,before={},after={},proposal,action,legal}){
 row.decisions++;if(phase==='battle')row.battleDecisions++;
 const delta=k=>(after[k]||0)-(before[k]||0);let kind;
 if(phase!=='battle')kind=phases[phase]||'other-phase';
 else if(!enabled)kind='legacy';
 else if(!invoked)kind='policy-bypass';
 else if(proposal&&action===proposal&&delta('selected')===1){kind=delta('forced')===1?'forced':'planned';for(const [d,n] of Object.entries(after.depthCounts||{}))if(n>(before.depthCounts?.[d]||0))inc(row.depths,d,n-(before.depthCounts?.[d]||0));}
 else if(delta('fallback')===1){kind='failed-search';for(const [r,n] of Object.entries(after.reasons||{}))if(n>(before.reasons?.[r]||0))inc(row.fallbackReasons,r,n-(before.reasons?.[r]||0));}
 else if(delta('capSkips')===1)kind='cap-skip';else if(delta('budgetSkips')===1)kind='budget-skip';else kind='session-skip';
 inc(row.counts,kind);const type=typeof action?.type==='string'?action.type:'none';inc(row.actions,type);
 // Only count actual live legal menus; never infer availability from Energy.
 if(phase==='battle'&&Array.isArray(legal)){const available=legal.some(a=>a.type==='attack'),m=row.attackOpportunity;if(available)m.available++;if(type==='attack')m.attacks++;if(type==='endTurn'){if(available){m.endTurnWithAttack++;inc(m.passedByPath,kind);}else m.endTurnWithoutAttack++;}}return kind;
}
// Offline public-board decision trace. No hidden cards, sampled states, RNG or
// raw action payloads; never used to select a move. Snapshot the position before
// the engine applies the action (including choices and promotions).
function traceDecision(state,side,kind,action,legal,before={},after={}){
 const delta=k=>(after[k]||0)-(before[k]||0);
 const incremented=k=>Object.entries(after[k]||{}).filter(([key,n])=>n>(before[k]?.[key]||0)).map(([key])=>key);
 const publicBoard=w=>{const b=state.sides[w],p=b.active;return {prizes:b.prizes.length,active:p?{cardId:p.cardId,damage:p.damage}:null,bench:b.bench.filter(Boolean).length,handCount:b.hand.length,deckCount:b.deck.length};};
 const slot=p=>p?{cardId:p.cardId,damage:p.damage,energy:Object.fromEntries(Object.entries(p.energy||{}).filter(([k,v])=>Number.isFinite(v))),specialEnergy:(p.specialEnergy||[]).map(r=>r.cardId),...(Number.isInteger(p.benchSlot)?{benchSlot:p.benchSlot}:{})}:null;
 const investments=w=>{const b=state.sides[w];return {active:slot(b.active),bench:b.bench.filter(Boolean).map(slot)};};
 const selection={...(Number.isInteger(action?.attackIndex)?{attackIndex:action.attackIndex}:{}),...(Number.isInteger(action?.benchIndex)?{benchIndex:action.benchIndex}:{}),...(['active','bench'].includes(action?.target)?{target:action.target}:{})};
 return {turn:state.turnNumber,phase:state.phase,side,kind,action:action?.type||'none',legalCount:legal.length,legalAttacks:legal.filter(a=>a.type==='attack').length,legalEvolutions:legal.filter(a=>a.type==='evolve').length,legalTrainers:legal.filter(a=>a.type==='trainer').length,legalAbilities:legal.filter(a=>a.type==='ability').length,legalPsychicEmbrace:legal.filter(a=>a.type==='ability'&&C.cardById(a.cardId)?.abilities?.[a.abilityIndex]?.effect?.rule==='sv1:psychicEmbrace').length,psychicDiscard:Object.fromEntries(['player','opponent'].map(w=>[w,Number(state.sides[w].energyDiscard?.Psychic||0)+(state.sides[w].discard||[]).filter(r=>{const c=C.cardById(r.cardId);return c?.basicEnergy&&c.subtype==='Psychic';}).length])),depth:kind==='planned'||kind==='forced'?Number(incremented('depthCounts')[0]??0):null,reason:kind==='failed-search'?incremented('reasons')[0]??null:null,expanded:delta('expanded'),allocatedMs:delta('allocatedMs'),decisionMs:delta('totalMs'),remainingTurnMs:state.phase==='battle'&&after.budgetTurn===state.turnNumber?after.remainingTurnMs??null:null,remainingTurnNodes:state.phase==='battle'&&after.budgetTurn===state.turnNumber?after.remainingTurnNodes??null:null,turnAttempts:state.phase==='battle'&&after.budgetTurn===state.turnNumber?after.turnAttempts??null:null,extraAttempt:delta('extraAttempts')>0,extraBudgetSkip:delta('extraBudgetSkips')>0,extraPolicySkip:delta('extraPolicySkips')>0,budgetKind:incremented('budgetAllocations')[0]??null,timeCut:delta('timeCutSearches')>0,extensionRejected:delta('extensionCoverageRejections')>0,recovered:delta('recoverySelections')>0,checkpoint:delta('checkpointSelections')>0,board:{player:publicBoard('player'),opponent:publicBoard('opponent')},investments:{player:investments('player'),opponent:investments('opponent')},selection};
}
function mergeCoverage(rows,tier,targetOverride){const r=coverageRow();for(const row of rows){r.decisions+=row.decisions;r.battleDecisions+=row.battleDecisions;for(const k of ['counts','depths','actions','fallbackReasons'])for(const [key,n] of Object.entries(row[k]))inc(r[k],key,n);const m=row.attackOpportunity||{};for(const k of ['available','attacks','endTurnWithAttack','endTurnWithoutAttack'])r.attackOpportunity[k]+=m[k]||0;for(const [k,n] of Object.entries(m.passedByPath||{}))inc(r.attackOpportunity.passedByPath,k,n);}
 const planned=r.counts.planned,attempts=planned+r.counts.forced+r.counts['failed-search'];const target=targetOverride??horizonFor[tier];
 const depthAtLeast=n=>Object.entries(r.depths).filter(([d])=>Number(d)>=n).reduce((v,[,c])=>v+c,0);
 return {...r,attempts,plannedShare:r.battleDecisions?planned/r.battleDecisions:null,attemptSuccessShare:attempts?(planned+r.counts.forced)/attempts:null,targetTurns:target??null,targetDepthCount:target?depthAtLeast(target):null,targetDepthShare:target&&planned?depthAtLeast(target)/planned:null,fourOrFiveTurns:tier==='Expert'?depthAtLeast(4):null};
}
function tasks({cards=C.CLASSIC30_LOANER_DECK,energy=['Fire','Fighting'],seed=120,lower='Beginner',higher='Expert',mode='experimental',name='loaner'}={}){
 if(!C.validateDeck(cards).ok||!levels.includes(lower)||!levels.includes(higher)||!['experimental','legacy','same-tier','evaluation-ablation','breadth-ablation','tier-calibration','advanced-tactics-calibration','intermediate-own-turn-calibration','calibrated-preview','advanced-reply-calibration','advanced-evaluation-calibration','advanced-opening-calibration'].includes(mode)||!Number.isInteger(seed)||seed<1||seed>0xffffffff||['tier-calibration','calibrated-preview'].includes(mode)&&levels.indexOf(lower)>=levels.indexOf(higher)||['advanced-tactics-calibration','advanced-reply-calibration','advanced-evaluation-calibration','advanced-opening-calibration'].includes(mode)&&(lower!=='Intermediate'||higher!=='Advanced')||mode==='intermediate-own-turn-calibration'&&!((lower==='Beginner'&&higher==='Intermediate')||(lower==='Intermediate'&&higher==='Advanced'))||mode==='same-tier'&&lower!==higher||['evaluation-ablation','breadth-ablation'].includes(mode)&&(lower!=='Expert'||higher!=='Expert'))throw Error('Invalid benchmark settings');
 const r={selected:[...new Set(cards)].map(id=>({id,quantity:cards.filter(c=>c===id).length})),energy:[...energy],anchorId:null},pair={id:`${name}/${mode}/${lower}-${higher}`,conditions:{theme:name},competitive:r,random:r};
 return A.fixtures(pair,seed).map(fixture=>({pair,fixture,lower,higher,mode}));
}
function play(task,opts={}){
 const {pair,fixture,lower,higher,mode}=task,sideTier=side=>side===fixture.competitiveSide?higher:lower;
 const deck=pair.competitive.selected.flatMap(c=>Array(c.quantity).fill(c.id)).sort(),sessions={},trackers=[];let initialized=false;
 const opportunities={player:0,opponent:0},observationFailures={player:{},opponent:{}};
 const coverage={player:coverageRow(),opponent:coverageRow()},trace=[];
 if(opts.trace&&!opts.coverage)throw Error('Decision trace requires coverage');
 const nodeOnly=opts.nodeOnly===true,profile=opts.profile??'full';if(nodeOnly&&mode!=='evaluation-ablation')throw Error('Node-only clock is restricted to evaluation ablation');
 if(!['full','quick'].includes(profile)||profile==='quick'&&(!nodeOnly||mode!=='evaluation-ablation'))throw Error('Quick profile is restricted to node-only evaluation ablation');
 const maxActions=opts.maxActions??1200;if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid benchmark action cap');
 const start=process.hrtime.bigint();
 const policy={sameAction:AI.sameAction,chooseAction(state,side,_difficulty,n,legal){
   if(!initialized){initialized=true;for(const w of sides){const tier=sideTier(w);if(mode==='legacy'||mode==='same-tier'&&w!==fixture.competitiveSide||['tier-calibration','intermediate-own-turn-calibration','calibrated-preview'].includes(mode)&&tier==='Beginner')continue;
     trackers.push(P.trackBattle(state,w));
     const seed=((fixture.seed^0x51ed270b^(w==='player'?0x12345678:0x76543210))>>>0)||1;
     sessions[w]=mode==='advanced-opening-calibration'?P.createTacticalSession(deck,seed,tier,w,tier==='Advanced'?{offlineAdvancedOpeningCoverage:true}:{offlineIntermediateOwnTurn:true}):mode==='advanced-evaluation-calibration'?P.createTacticalSession(deck,seed,tier,w,tier==='Advanced'?{offlineAdvancedStrategicEvaluation:true}:{offlineIntermediateOwnTurn:true}):mode==='advanced-reply-calibration'?P.createTacticalSession(deck,seed,tier,w,tier==='Advanced'?{offlineAdvancedReplyDiversity:true}:{offlineIntermediateOwnTurn:true}):mode==='calibrated-preview'?P.createCalibratedTacticalSession(deck,seed,tier,w):P.createTacticalSession(deck,seed,tier,w,mode==='evaluation-ablation'?{strategicEvaluation:w===fixture.competitiveSide,...(profile==='quick'?{offlineBenchmark:'quick'}:{})}:mode==='breadth-ablation'&&w===fixture.competitiveSide?{offlineExpertBreadth:3}:mode==='advanced-tactics-calibration'&&w===fixture.competitiveSide?{offlineAdvancedTactics:true}:mode==='intermediate-own-turn-calibration'&&tier==='Intermediate'?{offlineIntermediateOwnTurn:true}:{});
   }}
   if(state.phase==='battle'){
     opportunities[side]++;
     // Offline diagnostic only: count the observer's rejection category, not
     // private cards, raw state, or individual sampled-world details.
     if(opts.diagnoseObservations&&sessions[side])try{P.trackedObservation(state,side);}catch(e){const m=String(e.message||'');const reason=/^Planning sandbox: [\p{L}0-9 _:-]{1,100}$/u.test(m)?m.slice(18):'other observation error';const counts=observationFailures[side];counts[reason]=(counts[reason]||0)+1;}
   }
   // Offline only: disable deadline effects while retaining the exact live
   // node/attempt caps. Restore the host clock even when the engine throws.
   const session=sessions[side],phase=state.phase;let invoked=false,proposal=null;
   const before=opts.coverage&&session?session.summary():{};
   let choose=session?.choose;
   if(opts.coverage&&session){choose=(...args)=>{invoked=true;proposal=session.choose(...args);return proposal;};Object.defineProperties(choose,{tacticalDifficulty:{value:sideTier(side)},tacticalViewer:{value:side}});}
   let action;const original=globalThis.performance;
   try{if(nodeOnly)globalThis.performance={now:()=>0};action=AI.chooseAction(state,side,sideTier(side),n,choose);}
   finally{if(nodeOnly)globalThis.performance=original;}
   if(opts.coverage){const after=session?.summary()||{},kind=recordCoverage(coverage[side],{phase,enabled:!!session,invoked,before,after,proposal,action,legal});if(opts.trace)trace.push(traceDecision(state,side,kind,action,legal,before,after));}
   return action;
 }};
 let game;try{game=A.simulate(pair,fixture,{...opts,policy});}finally{for(const t of trackers)t.stop();}
 const label=w=>w===fixture.competitiveSide?'higher':'lower';
 return {...game,difficulty:null,mode,lower,higher,clock:nodeOnly?'node-only':'wall-time',profile,maxActions,elapsedMs:Number(process.hrtime.bigint()-start)/1e6,...(mode==='evaluation-ablation'?{evaluation:{higher:'strategic',lower:'baseline'}}:{}),...(mode==='breadth-ablation'?{breadth:{higher:3,lower:2}}:{}),...(mode==='advanced-tactics-calibration'?{advancedTactics:true}:{}),...(mode==='intermediate-own-turn-calibration'?{intermediateOwnTurn:true}:{}),...(mode==='calibrated-preview'?{calibratedPreview:true}:{}),...(mode==='advanced-reply-calibration'?{advancedReplyDiversity:true}:{}),...(mode==='advanced-evaluation-calibration'?{advancedStrategicEvaluation:true}:{}),...(mode==='advanced-opening-calibration'?{advancedOpeningCoverage:true}:{}),tacticalTiers:Object.fromEntries(sides.map(w=>[label(w),sideTier(w)])),planner:Object.fromEntries(sides.map(w=>[label(w),{...sessions[w]?.summary(),enabled:!!sessions[w],battleDecisions:opportunities[w]}])),winnerTier:sides.includes(game.winner)?sideTier(game.winner):game.winner,...(opts.trace?{trace}:{}),...(opts.coverage?{coverage:Object.fromEntries(sides.map(w=>[label(w),mergeCoverage([coverage[w]],sideTier(w),['intermediate-own-turn-calibration','calibrated-preview','advanced-reply-calibration','advanced-evaluation-calibration','advanced-opening-calibration'].includes(mode)&&sideTier(w)==='Intermediate'?1:undefined)]))}:{}),...(opts.diagnoseObservations?{observationFailures:Object.fromEntries(sides.map(w=>[label(w),observationFailures[w]]))}:{})};
}
function summarize(games){const r={attempted:games.length,statuses:{},wins:{higher:0,lower:0,draw:0},unresolved:0,turnLimit:0,planner:{}};
 for(const label of ['higher','lower'])r.planner[label]={enabledGames:0,battleDecisions:0,attempted:0,selected:0,fallback:0,expanded:0,maxMs:0,totalMs:0,achievedTurns:0,depthCounts:{},reasons:{},forced:0,fourTurnFallback:0,replans:0,budgetSkips:0,capSkips:0,extraAttempts:0,extraSelections:0,extraBudgetSkips:0,extraPolicySkips:0,maxTurnNodes:0,maxTurnMs:0,extensionAttempts:0,extensionSelections:0,extensionCoverageRejections:0,extensionExpanded:0,recoveryAttempts:0,recoveryExpanded:0,recoverySelections:0,checkpointSelections:0,timeCutSearches:0,allocatedMs:0,budgetAllocations:{},hypothesisFailures:{},unmappedTypes:{},observationFailures:{}};
 for(const g of games){r.statuses[g.status]=(r.statuses[g.status]||0)+1;if(g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle))r.wins[g.winnerStyle==='competitive'?'higher':g.winnerStyle==='random'?'lower':'draw']++;else{r.unresolved++;if(g.reason==='turn-limit')r.turnLimit++;}
 for(const label of ['higher','lower']){const a=r.planner[label],b=g.planner[label];a.enabledGames+=Number(b.enabled);for(const k of ['battleDecisions','attempted','selected','fallback','expanded','totalMs','forced','fourTurnFallback','replans','budgetSkips','capSkips','extraAttempts','extraSelections','extraBudgetSkips','extraPolicySkips','extensionAttempts','extensionSelections','extensionCoverageRejections','extensionExpanded','recoveryAttempts','recoveryExpanded','recoverySelections','checkpointSelections','timeCutSearches','allocatedMs'])a[k]+=b[k]||0;for(const k of ['maxMs','achievedTurns','maxTurnNodes','maxTurnMs'])a[k]=Math.max(a[k],b[k]||0);for(const k of ['depthCounts','reasons','hypothesisFailures','unmappedTypes','budgetAllocations'])for(const [key,v] of Object.entries(b[k]||{}))a[k][key]=(a[k][key]||0)+v;for(const [key,v] of Object.entries(g.observationFailures?.[label]||{}))a.observationFailures[key]=(a.observationFailures[key]||0)+v;}}
 if(games.length&&games.every(g=>g.coverage)){r.coverage=Object.fromEntries(['higher','lower'].map(label=>{const tier=games[0][label],target=games[0].coverage[label].targetTurns;if(games.some(g=>g[label]!==tier||g.coverage[label].targetTurns!==target))throw Error('Cannot combine unlike coverage tiers');return [label,mergeCoverage(games.map(g=>g.coverage[label]),tier,target)];}));}
 return r;
}
if(require.main===module){const args=process.argv.slice(2),get=(k,d)=>args.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
 const seed=Number(get('seed',120)),lower=get('lower','Beginner'),higher=get('higher','Expert'),mode=get('mode','experimental'),generatedType=get('generated-type',null),deckSeed=Number(get('deck-seed',1234));let name=get('deck','loaner'),cards=C.CLASSIC30_LOANER_DECK,energy=['Fire','Fighting'];
 if(generatedType!==null){if(args.some(a=>a.startsWith('--deck='))||!Number.isSafeInteger(deckSeed)||deckSeed<1||deckSeed>0xffffffff||!Object.keys(C.ENERGY_CODE).includes(generatedType)||generatedType==='Colorless')throw Error('Invalid generated deck settings');const result=require('../app/src/main/assets/tcg-classic-opponents').generate({type:generatedType,seed:deckSeed,difficulty:'Expert'});if(!result.ok||!C.validateDeck(result.cards).ok)throw Error('Generated benchmark deck is not legal');name='generated-'+generatedType+'-'+deckSeed;cards=result.cards;energy=result.energyTypes;}
 else if(name!=='loaner'){const snapshot=require('../docs/CLASSIC_OPPONENT_DIFFICULTY_AUDIT.json');const i=Number(name);if(!Number.isInteger(i)||!snapshot.results[i])throw Error('Unknown deck index');({cards,energyTypes:energy}=snapshot.results[i]);}
 const nodeOnly=args.includes('--node-only'),profile=get('profile','full'),maxActions=Number(get('max-actions',1200)),settings={seed,lower,higher,mode,name,cards,energy,nodeOnly,profile,maxActions,coverage:args.includes('--coverage'),diagnoseObservations:args.includes('--diagnose-observations'),...(generatedType===null?{}:{generatedType,deckSeed})},all=tasks(settings),index=get('fixture',null),selected=index===null?all:[all[Number(index)]];if(selected.some(x=>!x))throw Error('Invalid fixture');const games=[];
 for(const task of selected){const g=play(task,{diagnoseObservations:args.includes('--diagnose-observations'),coverage:args.includes('--coverage'),nodeOnly,profile,maxActions});games.push(g);console.error(g.id,g.status,g.winnerStyle,g.turnNumber,JSON.stringify(g.planner));}
 console.log(JSON.stringify({schema:3,scope:'Identical decks and Energy plan; four seat/start combinations per seed. Experimental tiers use actual time budget and same-tier legacy fallback. Same-tier mode compares experimental higher label to legacy lower label. Evaluation-ablation compares strategic Expert with baseline Expert, both using the same search and fallback. Node-only mode disables wall deadlines for offline evaluation; planner timings are zero, actual elapsedMs is diagnostic only. Wall-time outcomes may vary by machine. Recovery attempts count narrow retries, recovery selections count their mapped legal proposals, and recovery expanded nodes include incremental extensions. Time-cut searches include partial cuts even if a move was selected. Optional coverage counts every policy decision; successful searches and Expert forced-root selections are separated from failed searches, skips, and non-battle phases. Quick profile is an offline reduced-work experiment (128 nodes, one search per turn on both sides); it is not full Expert. Turn limits and action caps are unresolved, not wins.',settings,summary:summarize(games),games},null,2));if(summarize(games).unresolved)process.exitCode=1;
}
module.exports={tasks,play,summarize,coverageRow,recordCoverage,mergeCoverage,traceDecision};
