#!/usr/bin/env node
'use strict';
// Identical 30-card lists and Zone plans, shared real engine and legal checks.
const A=require('./audit-deck-battles.cjs'),C=require('../app/src/main/assets/tcg-classic-battle-data'),P=require('../app/src/main/assets/tcgp-battle-planning'),AI=require('../app/src/main/assets/tcgp-battle-ai');
const levels=AI.DIFFICULTIES,sides=['player','opponent'];
function tasks({cards=C.CLASSIC30_LOANER_DECK,energy=['Fire','Fighting'],seed=120,lower='Beginner',higher='Expert',mode='experimental',name='loaner'}={}){
 if(!C.validateDeck(cards).ok||!levels.includes(lower)||!levels.includes(higher)||!['experimental','legacy','same-tier','evaluation-ablation'].includes(mode)||!Number.isInteger(seed)||seed<1||seed>0xffffffff||mode==='same-tier'&&lower!==higher||mode==='evaluation-ablation'&&(lower!=='Expert'||higher!=='Expert'))throw Error('Invalid benchmark settings');
 const r={selected:[...new Set(cards)].map(id=>({id,quantity:cards.filter(c=>c===id).length})),energy:[...energy],anchorId:null},pair={id:`${name}/${mode}/${lower}-${higher}`,conditions:{theme:name},competitive:r,random:r};
 return A.fixtures(pair,seed).map(fixture=>({pair,fixture,lower,higher,mode}));
}
function play(task,opts={}){
 const {pair,fixture,lower,higher,mode}=task,sideTier=side=>side===fixture.competitiveSide?higher:lower;
 const deck=pair.competitive.selected.flatMap(c=>Array(c.quantity).fill(c.id)).sort(),sessions={},trackers=[];let initialized=false;
 const opportunities={player:0,opponent:0},observationFailures={player:{},opponent:{}};
 const nodeOnly=opts.nodeOnly===true,profile=opts.profile??'full';if(nodeOnly&&mode!=='evaluation-ablation')throw Error('Node-only clock is restricted to evaluation ablation');
 if(!['full','quick'].includes(profile)||profile==='quick'&&(!nodeOnly||mode!=='evaluation-ablation'))throw Error('Quick profile is restricted to node-only evaluation ablation');
 const maxActions=opts.maxActions??1200;if(!Number.isSafeInteger(maxActions)||maxActions<1||maxActions>1200)throw Error('Invalid benchmark action cap');
 const start=process.hrtime.bigint();
 const policy={sameAction:AI.sameAction,chooseAction(state,side,_difficulty,n){
   if(!initialized){initialized=true;for(const w of sides){const tier=sideTier(w);if(mode==='legacy'||mode==='same-tier'&&w!==fixture.competitiveSide)continue;
     trackers.push(P.trackBattle(state,w));
     const seed=((fixture.seed^0x51ed270b^(w==='player'?0x12345678:0x76543210))>>>0)||1;
     sessions[w]=P.createTacticalSession(deck,seed,tier,w,mode==='evaluation-ablation'?{strategicEvaluation:w===fixture.competitiveSide,...(profile==='quick'?{offlineBenchmark:'quick'}:{})}:{});
   }}
   if(state.phase==='battle'){
     opportunities[side]++;
     // Offline diagnostic only: count the observer's rejection category, not
     // private cards, raw state, or individual sampled-world details.
     if(opts.diagnoseObservations&&sessions[side])try{P.trackedObservation(state,side);}catch(e){const m=String(e.message||'');const reason=/^Planning sandbox: [\p{L}0-9 _:-]{1,100}$/u.test(m)?m.slice(18):'other observation error';const counts=observationFailures[side];counts[reason]=(counts[reason]||0)+1;}
   }
   // Offline only: disable deadline effects while retaining the exact live
   // node/attempt caps. Restore the host clock even when the engine throws.
   if(!nodeOnly)return AI.chooseAction(state,side,sideTier(side),n,sessions[side]?.choose);
   const original=globalThis.performance;
   try{globalThis.performance={now:()=>0};return AI.chooseAction(state,side,sideTier(side),n,sessions[side]?.choose);}
   finally{globalThis.performance=original;}
 }};
 let game;try{game=A.simulate(pair,fixture,{...opts,policy});}finally{for(const t of trackers)t.stop();}
 const label=w=>w===fixture.competitiveSide?'higher':'lower';
 return {...game,difficulty:null,mode,lower,higher,clock:nodeOnly?'node-only':'wall-time',profile,maxActions,elapsedMs:Number(process.hrtime.bigint()-start)/1e6,...(mode==='evaluation-ablation'?{evaluation:{higher:'strategic',lower:'baseline'}}:{}),tacticalTiers:Object.fromEntries(sides.map(w=>[label(w),sideTier(w)])),planner:Object.fromEntries(sides.map(w=>[label(w),{...sessions[w]?.summary(),enabled:!!sessions[w],battleDecisions:opportunities[w]}])),winnerTier:sides.includes(game.winner)?sideTier(game.winner):game.winner,...(opts.diagnoseObservations?{observationFailures:Object.fromEntries(sides.map(w=>[label(w),observationFailures[w]]))}:{})};
}
function summarize(games){const r={attempted:games.length,statuses:{},wins:{higher:0,lower:0,draw:0},unresolved:0,turnLimit:0,planner:{}};
 for(const label of ['higher','lower'])r.planner[label]={enabledGames:0,battleDecisions:0,attempted:0,selected:0,fallback:0,expanded:0,maxMs:0,totalMs:0,achievedTurns:0,depthCounts:{},reasons:{},forced:0,fourTurnFallback:0,replans:0,budgetSkips:0,capSkips:0,maxTurnNodes:0,maxTurnMs:0,extensionAttempts:0,extensionSelections:0,extensionExpanded:0,hypothesisFailures:{},unmappedTypes:{},observationFailures:{}};
 for(const g of games){r.statuses[g.status]=(r.statuses[g.status]||0)+1;if(g.status==='finished'&&g.reason!=='turn-limit'&&['competitive','random','draw'].includes(g.winnerStyle))r.wins[g.winnerStyle==='competitive'?'higher':g.winnerStyle==='random'?'lower':'draw']++;else{r.unresolved++;if(g.reason==='turn-limit')r.turnLimit++;}
 for(const label of ['higher','lower']){const a=r.planner[label],b=g.planner[label];a.enabledGames+=Number(b.enabled);for(const k of ['battleDecisions','attempted','selected','fallback','expanded','totalMs','forced','fourTurnFallback','replans','budgetSkips','capSkips','extensionAttempts','extensionSelections','extensionExpanded'])a[k]+=b[k]||0;for(const k of ['maxMs','achievedTurns','maxTurnNodes','maxTurnMs'])a[k]=Math.max(a[k],b[k]||0);for(const k of ['depthCounts','reasons','hypothesisFailures','unmappedTypes'])for(const [key,v] of Object.entries(b[k]||{}))a[k][key]=(a[k][key]||0)+v;for(const [key,v] of Object.entries(g.observationFailures?.[label]||{}))a.observationFailures[key]=(a.observationFailures[key]||0)+v;}}
 return r;
}
if(require.main===module){const args=process.argv.slice(2),get=(k,d)=>args.find(a=>a.startsWith(`--${k}=`))?.slice(k.length+3)??d;
 const seed=Number(get('seed',120)),lower=get('lower','Beginner'),higher=get('higher','Expert'),mode=get('mode','experimental'),generatedType=get('generated-type',null),deckSeed=Number(get('deck-seed',1234));let name=get('deck','loaner'),cards=C.CLASSIC30_LOANER_DECK,energy=['Fire','Fighting'];
 if(generatedType!==null){if(args.some(a=>a.startsWith('--deck='))||!Number.isSafeInteger(deckSeed)||deckSeed<1||deckSeed>0xffffffff||!Object.keys(C.ENERGY_CODE).includes(generatedType)||generatedType==='Colorless')throw Error('Invalid generated deck settings');const result=require('../app/src/main/assets/tcg-classic-opponents').generate({type:generatedType,seed:deckSeed,difficulty:'Expert'});if(!result.ok||!C.validateDeck(result.cards).ok)throw Error('Generated benchmark deck is not legal');name='generated-'+generatedType+'-'+deckSeed;cards=result.cards;energy=result.energyTypes;}
 else if(name!=='loaner'){const snapshot=require('../docs/CLASSIC_OPPONENT_DIFFICULTY_AUDIT.json');const i=Number(name);if(!Number.isInteger(i)||!snapshot.results[i])throw Error('Unknown deck index');({cards,energyTypes:energy}=snapshot.results[i]);}
 const nodeOnly=args.includes('--node-only'),profile=get('profile','full'),maxActions=Number(get('max-actions',1200)),settings={seed,lower,higher,mode,name,cards,energy,nodeOnly,profile,maxActions,...(generatedType===null?{}:{generatedType,deckSeed})},all=tasks(settings),index=get('fixture',null),selected=index===null?all:[all[Number(index)]];if(selected.some(x=>!x))throw Error('Invalid fixture');const games=[];
 for(const task of selected){const g=play(task,{diagnoseObservations:args.includes('--diagnose-observations'),nodeOnly,profile,maxActions});games.push(g);console.error(g.id,g.status,g.winnerStyle,g.turnNumber,JSON.stringify(g.planner));}
 console.log(JSON.stringify({schema:3,scope:'Identical decks and Energy plan; four seat/start combinations per seed. Experimental tiers use actual time budget and same-tier legacy fallback. Same-tier mode compares experimental higher label to legacy lower label. Evaluation-ablation compares strategic Expert with baseline Expert, both using the same search and fallback. Node-only mode disables wall deadlines for offline evaluation; planner timings are zero, actual elapsedMs is diagnostic only. Wall-time outcomes may vary by machine. Quick profile is an offline reduced-work experiment (128 nodes, one search per turn on both sides); it is not full Expert. Turn limits and action caps are unresolved, not wins.',settings,summary:summarize(games),games},null,2));if(games.some(g=>g.status!=='finished'))process.exitCode=1;
}
module.exports={tasks,play,summarize};
