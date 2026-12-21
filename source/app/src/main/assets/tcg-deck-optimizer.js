/* LuckyDex v0.69.136 — bounded, optional deck candidate ranking and playtesting.
 * Keeps normal card legality and format rules in the existing builders/engine.
 * Estimated plan quality and actual AI-vs-AI results are reported separately.
 */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./tcg-deck-synergy.js'):root.LuckyDexDeckSynergy,
  typeof module==='object'&&module.exports?require('./tcgp-battle-core.js'):root.LuckyDexTCGPBattleCore,
  typeof module==='object'&&module.exports?require('./tcgp-battle-ai.js'):root.LuckyDexTCGPBattleAI,
  typeof module==='object'&&module.exports?require('./tcgp-battle-data.js'):root.LuckyDexTCGPBattleData,
  typeof module==='object'&&module.exports?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData,
  typeof module==='object'&&module.exports?require('./tcg-classic-deck-builder.js'):root.LuckyDexClassicTCGDeckBuilder);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.LuckyDexDeckOptimizer=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(synergy,core,ai,data,classicData,classicBuilder){
'use strict';
const sleep=()=>new Promise(resolve=>setTimeout(resolve,0));
const testedProfiles=new Map(); // in-memory only; never sent to or stored in the user profile
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const toCard=(ids,format)=>(ids||[]).map(id=>(format==='classic'?classicData:data).cardById(id)).filter(Boolean);
const number=(v,fallback=0)=>Number.isFinite(Number(v))?Number(v):fallback;
function evaluate(candidate,theme='any',format='pocket',style,ruleset){
 const cards=toCard(candidate?.cards,format),mons=cards.filter(c=>c.kind==='pokemon'),trainers=cards.filter(c=>c.kind==='trainer');
 const plan=synergy.report(cards,candidate?.energyTypes||[],theme);
 const ctx=synergy.context(mons,candidate?.energyTypes||[],theme);
 const roles=new Set(trainers.flatMap(c=>synergy.metadata(c).roles));
 const basics=mons.filter(c=>c.stage==='Basic').length;
 const lines=new Set(mons.filter(c=>c.stage!=='Basic').map(c=>c.evolvesFrom));
 const orphan=mons.filter(c=>c.stage!=='Basic'&&!mons.some(x=>x.name===c.evolvesFrom)).length;
 // Use the Classic catalogue's canonical type-to-symbol map for the shared
 // printed costs. Pocket still uses its own configured Energy Zone.
 const energySymbols=new Set([...ctx.energy].map(type=>classicData.ENERGY_CODE[type]).filter(symbol=>symbol&&symbol!=='C'&&(format==='classic'||symbol!=='Y')));
 const paidAttacks=mons.flatMap(c=>c.attacks||[]).filter(a=>[...String(a.cost||'')].every(symbol=>symbol==='C'||energySymbols.has(symbol)));
 const costs=paidAttacks.map(a=>String(a.cost||'').length);
 const affordable=costs.filter(x=>x<=2).length;
 const support=roles.has('draw')&&roles.has('search')?32:roles.has('draw')||roles.has('search')?19:0;
 const consistency=support+(roles.has('energy')?12:0)+(roles.has('retreat')?8:0)+Math.min(4,basics)*7-Math.max(0,basics-8)*6;
 const enablers=plan.enablers.length,payoffs=plan.payoffs.length;
 const themeScore=theme==='any'?0:Math.min(4,enablers)*20+Math.min(3,payoffs)*23+(enablers&&payoffs?35:0)+Math.min(3,mons.filter(c=>synergy.pokemonThemeScore(c,theme)>0).length)*8;
 const dead=plan.dead.length;
 const tempo=Math.min(6,affordable)*9+Math.min(8,paidAttacks.length)*2;
 // A second Basic Energy type is a real consistency cost when Energy is
 // supplied in a shared ordered zone. A dual-cost featured family can still
 // justify it through attack effectiveness, but arbitrary splashes cannot.
 const energyDilution=Math.max(0,(candidate?.energyTypes||[]).length-1)*24;
 const score=consistency+themeScore+tempo-Math.max(0,orphan)*80-dead*55-(basics<2?40:0)-(trainers.length<3?15:0)-energyDilution;
 // Competitive comparison only. Random and Pocket retain their previous
 // selection behaviour, and ordinary single-deck builds are untouched.
 const strategic=format==='classic'&&style==='competitive'&&classicBuilder?.competitivePlanProfile?classicBuilder.competitivePlanProfile(cards,candidate?.energyTypes||[]):null;
 const restricted=format==='classic'&&((ruleset?.maxTrainers??30)<=15||(ruleset?.minPokemon??0)>=16)?restrictedRoster(mons):null;
 const matchup=format==='classic'&&style==='competitive'&&theme==='any'&&cards.length===30&&classicBuilder?.familyLine?competitiveMatchupProfile(cards,candidate?.energyTypes||[]):null;
 return {score:Math.round(score)+(strategic?.score||0)+(restricted?.score||0)+(matchup?.score||0),...(restricted?{restricted}:{}),themeScore,consistency,tempo,dead,orphan,plan,...(strategic?{strategic}: {}),...(matchup?{matchup}:{})};
}
// Conservative, neutral-matchup evidence for complete Classic decks. No
// assumption of Weakness, guaranteed acceleration, conditional damage or live opponent
// information. Unsupported effects are unscored, not treated as illegal.
function competitiveMatchupProfile(cards,types){
 const targets=[180,240,280,320];
 const mons=cards.filter(c=>c.kind==='pokemon'),unique=[...new Map(mons.map(c=>[c.id,c])).values()];
 const counts=new Map();for(const c of mons)counts.set(c.id,(counts.get(c.id)||0)+1);
 const routes=[];
 for(const c of unique){
  const line=classicBuilder.familyLine(c,mons);
  const copies=line.length?Math.min(...line.map(p=>counts.get(p.id)||0)):0;
  const access=classicBuilder.evolutionAccessProfile?.(line,cards);
  const compatibleCopies=access?Math.min(...access.stages.map(s=>s.copies)):copies;
  routes.push(...classicBuilder.competitiveAttackRoutes(c,line,types,compatibleCopies,cards).map(r=>access?{...r,score:Math.max(0,r.score+access.score),evolutionAccess:access}:r));
 }
 routes.sort((a,b)=>b.score-a.score||a.setupTurns-b.setupTurns||a.cardId.localeCompare(b.cardId)||a.attack.localeCompare(b.attack));
 const best=routes[0]||null,resilience=classicBuilder.competitiveResilienceProfile(cards,best,routes),reserve=resilience.backup?.route||null;
 const trainerSupport=best&&cards.length===30?classicBuilder.competitiveTrainerPlan?.(cards,best,types):null;
 const opening=best&&cards.length===30?classicBuilder.competitiveOpeningProfile?.(cards,best,types):null;
 const counterplay=cards.length===30?competitiveCounterplayProfile(cards,routes,best):null;
 return {score:(best?.score||0)+resilience.score+(trainerSupport?.score||0)+(opening?.score||0)+(counterplay?.score||0),best,reserve,resilience,targets,...(opening?{opening}:{}),...(trainerSupport?{trainerSupport}:{}),...(counterplay?{counterplay}:{}),approximate:true};
}
// 1214ho: static, equal-weight matchup panel. These are printed attack
// benchmarks, not metagame frequencies or simulated opponents. No hidden
// information, ability suppression, conditional effects or assumed disruption.
const MATCHUP_PANEL=Object.freeze([
 ['swsh7-14','Max Tree','Grass pressure'],['swsh2-35','Crimson Legs','Fire pressure'],
 ['swsh7-29','Max Tyrant','Water burst'],['swsh7-59','Max Impact','Lightning pressure'],
 ['swsh7-64','Super Psy Bolt','Psychic resistance'],['swsh1-116','Max Rockfall','Fighting pressure'],
 ['swsh2-137','G-Max Hammer','Metal tank'],['swsh8-157','G-Max Swallow Up','Recharge burst'],
 ['me5-48','Dusk Raid','Fast conditional attacker (base damage)'],['me5-16','Surf','High-HP tank'],
 ['swsh8-57','Crunch','Energy disruption (damage only)']
].map(Object.freeze));
function printedMatchupDamage(attacker,damage,defender){
 let n=Math.max(0,Number(damage)||0);if(!n||!attacker||!defender)return n;
 const types=attacker.types||[];
 if(types.includes(defender.weakness)||(defender.weaknesses||[]).some(w=>types.includes(w.type))){
  const raw=String(defender.weaknessValue||'×2'),add=raw.match(/^\+\s*(\d+)/),mul=raw.match(/[x×]\s*(\d+(?:\.\d+)?)/i);
  n=add?n+Number(add[1]):n*(mul?Number(mul[1]):2);
 }
 if(types.includes(defender.resistance)||(defender.resistances||[]).some(r=>types.includes(r.type)))n=Math.max(0,n-Number(String(defender.resistanceValue||'-30').match(/-\s*(\d+)/)?.[1]||30));
 return n;
}
function matchupExchangeTurns(hp,damage,cadence=1){return damage>0&&hp>0?1+(Math.ceil(hp/damage)-1)*Math.max(1,cadence):Infinity;}
function competitiveCounterplayProfile(cards,routes,primary){
 const mons=new Map(cards.filter(c=>c.kind==='pokemon').map(c=>[c.id,c])),cases=[];
 if(!primary||!routes.length)return {score:0,cases:[],covered:0,alternateAnswers:0,approximate:true};
 for(const [id,name,label] of MATCHUP_PANEL){
  const foe=classicData.cardById(id),attack=foe?.attacks?.find(a=>a.name===name);
  if(!foe||!attack||!foe.hp||!(Number(attack.damage)>0))continue;
  const e=attack.effect||{},cadence=e.type==='lock'&&e.target==='self'&&e.action==='attack'&&e.duration==='nextOwnTurn'?2:1;
  const answers=[];
  for(const r of routes){
   const mon=mons.get(r.cardId);if(!mon||!(mon.hp>0)||!(r.damage>0))continue;
   const out=printedMatchupDamage(mon,r.damage,foe),incoming=printedMatchupDamage(foe,attack.damage,mon);
   const ko=matchupExchangeTurns(foe.hp,out,r.repeatTurns),loss=matchupExchangeTurns(mon.hp,incoming,cadence);
   // Already-established exchange, with ties treated cautiously since initiative
   // is not known. Discount expensive and fragile-to-access answers.
   const exchange=!Number.isFinite(ko)?0:ko<loss?1:ko===loss?.65:ko===loss+1?.25:.05;
   const manual=Math.max(1,r.zoneSetupTurns??(r.manualSetupTurns||r.setupTurns)),assisted=Math.max(1,r.zoneAssistedSetupTurns??r.setupTurns),ready=Math.min(1,3/manual)+(Math.min(1,3/assisted)-Math.min(1,3/manual))*(r.assistance?.weight||0);
   const reliability=r.copies>=2?1:.8,quality=exchange*ready*reliability;
   answers.push({cardId:r.cardId,attack:r.attack,root:r.root,outgoing:out,incoming,koTurns:Number.isFinite(ko)?ko:null,lossTurns:Number.isFinite(loss)?loss:null,quality});
  }
  answers.sort((a,b)=>b.quality-a.quality||a.cardId.localeCompare(b.cardId)||a.attack.localeCompare(b.attack));
  const answer=answers[0]||null,main=answers.find(a=>a.cardId===primary.cardId&&a.attack===primary.attack)||null;
  cases.push({id,name:foe.name,attack:name,label,answer,primary:main,alternate:!!answer&&answer.root!==primary.root&&answer.quality>(main?.quality||0)+.05});
 }
 const mean=cases.length?cases.reduce((n,c)=>n+(c.answer?.quality||0),0)/cases.length:0;
 return {score:Math.round(8*mean),cases,covered:cases.filter(c=>c.answer?.quality>=.5).length,alternateAnswers:cases.filter(c=>c.alternate).length,approximate:true};
}
// Count evolution depth by printed name, not artwork. Reward repeatable
// complete lines and penalise thin, unrelated families only in heavy rosters.
function restrictedRoster(mons){
 const counts=new Map(),parents=new Map();
 for(const c of mons){counts.set(c.name,(counts.get(c.name)||0)+1);if(c.evolvesFrom)parents.set(c.name,c.evolvesFrom);}
 const root=name=>{const seen=new Set();while(parents.has(name)&&counts.has(parents.get(name))&&!seen.has(name)){seen.add(name);name=parents.get(name);}return name;};
 const groups=new Map();for(const name of counts.keys()){const k=root(name);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(name);}
 let depth=0;for(const [name,parent] of parents){if(counts.has(parent))depth+=Math.min(counts.get(name),counts.get(parent),4)-1;}
 const thin=[...groups.values()].filter(g=>g.length>1&&g.some(n=>counts.get(n)===1)).length;
 return {families:groups.size,depth,thin,score:Math.min(36,depth*5)-Math.min(24,Math.max(0,groups.size-4)*4+thin*3)};
}
function winnerScore(state){
 if(state.winner==='player')return 1;if(state.winner==='opponent')return 0;if(state.winner==='draw')return .5;
 const p=state.sides?.player||{},o=state.sides?.opponent||{},pPrizes=number(p.prizesTaken),oPrizes=number(o.prizesTaken);
 const score=pPrizes-oPrizes;return clamp(0.5+score/10,0,1);
}
// Runs the production core and legal-action AI rather than inventing simulated
// damage. An action budget keeps weak / healing decks from locking the UI.
function completedOutcome(result){
 return !!result&&result.finished===true&&result.errors===0&&!result.error&&result.reason!=='turn-limit'&&
  ['player','opponent','draw'].includes(result.winner)&&result.winRate===(result.winner==='player'?1:result.winner==='opponent'?0:.5);
}
async function playtest(format,player,opponent,seed=1,options={}){
 const playerCards=player?.cards||[],opponentCards=opponent?.cards||[];
 const energyOf=d=>Array.isArray(d?.energyTypes)&&d.energyTypes.length?d.energyTypes:['Fighting'];
 const b=core.createBattle({format,playerDeck:playerCards,opponentDeck:opponentCards,playerEnergyTypes:energyOf(player),opponentEnergyTypes:energyOf(opponent),seed,firstSide:seed%2?'player':'opponent',manualPlayerSetup:false});
 const count={player:0,opponent:0};let actions=0,errors=0,stopReason='action-limit';
 const maxActions=clamp(number(options.maxActions,80),15,160);
 const deadline=number(options.deadline,0);
 for(;actions<maxActions&&b.phase!=='finished';actions++){
  if(options.isCancelled?.())return null;
  if(deadline&&Date.now()>=deadline){stopReason='deadline';break;}
  const side=b.phase==='promote'?b.promotionSide:b.phase==='effectChoice'?b.choiceSide:b.activeSide;
  if(!side||!b.sides?.[side]){stopReason='invalid-side';break;}
  let available,next=null;
  try{
   if(typeof ai.choosePlaytestAction==='function'){
    const decision=ai.choosePlaytestAction(b,side,count[side]);
    available=decision.legal;next=decision.action;errors+=decision.errors;
    if(available.length)count[side]++;
   }else{
    // Compatibility for older/mock AI adapters.
    available=core.legalActions(b,side);
    if(available?.length)try{next=ai.chooseAction(b,side,'Beginner',count[side]++);}catch(_){errors++;}
   }
  }catch(_){errors++;stopReason='engine-error';break;}
  if(!available?.length){stopReason='no-legal-action';break;}
  const key=next&&JSON.stringify(next);
  const matches=a=>available.includes(a)||available.some(x=>JSON.stringify(x)===key);
  if(!next||!matches(next))next=available.find(x=>x.type==='endTurn')||available[0];
  try{core.applyAction(b,side,next);}catch(_){errors++;try{const safe=available.find(x=>x.type==='endTurn'&&x!==next)||available.find(x=>x.type==='effectChoice')||available.find(x=>x!==next);if(!safe)break;core.applyAction(b,side,safe);}catch(__){break;}}
  if(actions%4===3)await sleep();
 }
 if(options.isCancelled?.())return null;
 const finished=b.phase==='finished',reason=finished?b.reason||'finished':stopReason;
 const result={winRate:finished?winnerScore(b):null,winner:b.winner||null,actions,turns:number(b.turnNumber),errors,finished,reason,seed,firstSide:seed%2?'player':'opponent',progressScore:winnerScore(b)};
 if(!completedOutcome(result))result.winRate=null;
 return result;
}
// Ordinary Random comparisons are discovery, not a weaker Competitive mode.
// Keep the builder's legal candidates, prefer usable support and a spare
// starting Basic when available, then sample without a power-score cutoff.
// Never make a narrow collection fail merely because the preference is unmet.
function randomComparisonPool(variants){
 const complete=variants.filter(v=>v.cards?.length===30&&v.cards.every(id=>classicData.cardById(id)));
 if(!complete.length)return [];
 const clean=complete.filter(v=>v.assessment?.dead===0);
 const pool=clean.length?clean:complete;
 const spare=pool.filter(v=>v.cards.map(classicData.cardById).filter(c=>c.kind==='pokemon'&&c.stage==='Basic').length>=2);
 return spare.length?spare:pool;
}
function randomComparisonChoice(pool,seed){
 if(!pool.length)return null;
 // Stable seed mixing, independent of the candidate's quality score.
 let n=((Number(seed)||0)+0x9e3779b9)>>>0;
 n=Math.imul(n^(n>>>16),0x21f0aaad);n=Math.imul(n^(n>>>15),0x735a2d97);n=(n^(n>>>15))>>>0;
 return pool[Math.floor(n/4294967296*pool.length)];
}
function ordinaryRandomComparison(format,options,simulate){
 return format==='classic'&&options.style==='random'&&!simulate&&(!options.theme||options.theme==='any')&&(!options.rarityFocus||options.rarityFocus==='any')&&!options.basicOnly&&!options.focusCardId&&!options.cards?.length&&!options.ruleset&&!options._compositionRules&&!options.opponentDeckDifficulty;
}
// The same 30 cards can support different configured Energy Zones. Classic
// Competitive comparisons must evaluate both plans, not silently discard the
// second one. Preserve order of the configured Zone (seeded draw mapping can
// differ); preserve legacy deduplication for Random, Pocket and other callers.
function candidateFingerprint(variant,format,style){
 const cards=[...variant.cards].sort();
 return format==='classic'&&style==='competitive'?JSON.stringify([cards,variant.energyTypes||[]]):cards.join('|');
}
// The existing builder generates complete, legal decks; we only compare those.
async function optimise({build,rows,options={},format='classic',maxCandidates=5,simulate=false,onProgress=()=>{},isCancelled=()=>false,seed=1,fixedCandidates=false}={}){
 if(typeof build!=='function')throw new TypeError('A legal deck builder is required');
 const variants=[],fingerprints=new Set(),count=clamp(Number(maxCandidates)||5,1,8);
 const discovery=ordinaryRandomComparison(format,options,simulate);
 // Cooperative budget: check between deck builds and AI actions. A synchronous
 // builder call cannot be interrupted by a browser timer, so its loops must also
 // guarantee forward progress (see Classic builder fallback passes).
 const deadline=Date.now()+clamp(number(options.optimiserBudgetMs,12000),3000,30000);
 onProgress({stage:'candidates',completed:0,total:count,valid:0});
 for(let i=0;i<count;i++){
  if(isCancelled())return null;
  if(!fixedCandidates&&i>0&&Date.now()>=deadline)break;
  // Reserve the final slot (when comparing four or more decks) for the
  // original exploration policy, which can discover unmodelled strategies.
  const rankedCore=format==='classic'&&options.style==='competitive'&&(!options.theme||options.theme==='any')&&(count<4||i<count-1);
  const variant=await build(rows,{...options,...(format==='classic'?{_competitiveCoreRank:rankedCore}:{}),...(discovery?{_randomComparisonFeaturedIds:variants.map(v=>v.focusCardId).filter(Boolean)}:{}),randomSeed:(seed+Math.imul(i+(fixedCandidates?0:1),7919))>>>0,excludeArchetypes:[...(options.excludeArchetypes||[]),...variants.map(v=>v.archetypeKey).filter(Boolean)]});
  if(variant?.ok){const fingerprint=candidateFingerprint(variant,format,options.style);if(!fingerprints.has(fingerprint)){fingerprints.add(fingerprint);variants.push({...variant,assessment:evaluate(variant,options.theme||'any',format,options.style,options.ruleset)});}}
  onProgress({stage:'candidates',completed:i+1,total:count,valid:variants.length});
  await sleep();
 }
 if(isCancelled())return null;
 if(!variants.length)return {ok:false,errors:['No legal candidate decks matched those filters.']};
 // All candidates use the same independent benchmark, including when they
 // belong to different archetypes. The alternative is generated legally too.
 let against=null;
 const matchSeed=(seed>>>0)||1;
 const secondSeed=((matchSeed^0x9e3779b9)>>>0)||2;
 // Both physical seats for each seed: the candidate starts once and replies
 // once, with the same fixed engine starting side within each pair.
 const schedule=[matchSeed,secondSeed].flatMap(seed=>['player','opponent'].map(candidateSide=>({seed,candidateSide})));
 const totalMatches=variants.length*schedule.length;
 let attemptedMatches=0,completedMatches=0,seriesStopReason=null;
 if(simulate&&variants.length&&Date.now()<deadline){
  onProgress({stage:'matches',completed:0,total:totalMatches});
  let benchmark=null;
  const benchmarkOptions={...options};
  delete benchmarkOptions.expansionFilters;
  try{benchmark=await build(rows,{...benchmarkOptions,style:'random',randomSeed:(seed^0xa31f9d73)>>>0,excludeArchetypes:variants.map(v=>v.archetypeKey).filter(Boolean)});}catch(_){/* Plan-only fallback; no valid independent benchmark. */}
  if(isCancelled())return null;
  // A failed benchmark build is not permission to substitute a candidate's own deck.
  if(benchmark?.ok)against=benchmark;
  if(against){
   for(const v of variants)v.matches=[];
   // Round-major scheduling gives every candidate the same fixture before
   // advancing. Any incomplete cohort still receives no battle adjustment.
   rounds:for(const fixture of schedule)for(const v of variants){
    if(isCancelled())return null;
    if(Date.now()>=deadline){seriesStopReason='deadline';break rounds;}
    const player=fixture.candidateSide==='player';let result;
    try{result=await playtest(format,player?v:against,player?against:v,fixture.seed,{isCancelled,deadline,maxActions:80});}
    catch(err){result={error:String(err.message||err)};}
    if(isCancelled())return null;
    const score=completedOutcome(result)?(player?result.winRate:1-result.winRate):null;
    if(result)v.matches.push({...fixture,result,score});
    if(score!==null)completedMatches++;
    attemptedMatches++;
    onProgress({stage:'matches',completed:attemptedMatches,total:totalMatches});
    // The entire four-game cohort must finish cleanly to affect ranking.
    // Once any fixture is unscoreable, later matches cannot change that
    // decision. Preserve its diagnostics and return the plan-only ranking
    // promptly instead of spending the remaining budget on unusable evidence.
    if(score===null){seriesStopReason=result?.error?'engine-error':result?.reason||'incomplete-match';break rounds;}
   }
   for(const v of variants){
    const matches=v.matches,finished=matches.length===schedule.length&&matches.every(m=>m.score!==null);
    const eligible=matches.filter(m=>m.score!==null);
    v.playtest={finished,completed:eligible.length,total:schedule.length,winRate:finished?eligible.reduce((sum,m)=>sum+m.score,0)/schedule.length:null,
     wins:eligible.filter(m=>m.score===1).length,draws:eligible.filter(m=>m.score===.5).length,losses:eligible.filter(m=>m.score===0).length,
     actions:matches.reduce((sum,m)=>sum+number(m.result.actions),0),matches};
    delete v.matches;
   }
  }
 }
 if(isCancelled())return null;
 // Fair cohort or no battle evidence: a partially tested candidate must not
 // gain or lose ranking points simply because it was visited first.
 const completed=variants.filter(v=>v.playtest?.finished===true).length;
 const comparable=!!against&&completed===variants.length;
 const deckKey=v=>JSON.stringify([v.cards||[],v.energyTypes||[]]);
 const profileKey=v=>JSON.stringify([format,options.theme||'any',deckKey(v),deckKey(against)]);
 const currentSeeds=[matchSeed,secondSeed];
 // Do not count the current fixture as both current evidence and history.
 const histories=comparable?variants.map(v=>{
  const samples=(testedProfiles.get(profileKey(v))?.samples||[]).filter(sample=>!sample.seeds.some(s=>currentSeeds.includes(s)));
  return {samples,average:samples.length?samples.reduce((sum,s)=>sum+s.score,0)/samples.length:.5};
 }):[];
 const comparableHistory=comparable&&histories.every(h=>h&&h.samples.length>=2);
 const ranked=variants.map((v,i)=>{
  const history=histories[i];
  const memoryBoost=comparableHistory?clamp(Math.round((history.average-.5)*30),-15,15):0;
  const ranking=v.assessment.score+(comparable?Math.round((v.playtest.winRate-.5)*100):0)+memoryBoost;
  return {...v,ranking,memoryBoost};
 }).sort((a,b)=>b.ranking-a.ranking);
 // Session-only history, keyed by exact ordered decks and Energy plans.
 // Never learn from a partial cohort, turn-limit adjudication or engine error.
 if(comparable)for(const v of variants){
  const key=profileKey(v),prior=testedProfiles.get(key)||{samples:[]};
  // Replaying the same seed pair is not independent evidence. Exclude
  // overlapping seed pairs as well, since both seats have already run.
  const seeds=currentSeeds;
  if(prior.samples.some(sample=>sample.seeds.some(s=>seeds.includes(s))))continue;
  const samples=[...prior.samples,{seeds,score:v.playtest.winRate}].slice(-50);
  testedProfiles.set(key,{samples,average:samples.reduce((sum,s)=>sum+s.score,0)/samples.length});
 }
 if(testedProfiles.size>300)testedProfiles.delete(testedProfiles.keys().next().value);
 const best=ranked[0].ranking,near=ranked.filter(v=>v.ranking>=best-24);
 // A competitive Classic comparison is a request for the strongest
 // evaluated plan, not a random choice from a 24-point band. Exact ties
 // keep seeded variety; focused/themed Random and Pocket keep historical selection.
 const strict=format==='classic'&&options.style==='competitive'&&ranked.some(v=>v.assessment.matchup);
 const tied=ranked.filter(v=>v.ranking===best);
 const rankedByCards=new Map(ranked.map(v=>[v.cards,v]));
 const discoveryPool=discovery?randomComparisonPool(variants.map(v=>rankedByCards.get(v.cards))):[];
 const discovered=randomComparisonChoice(discoveryPool,seed);
 const selected=discovered||(options.style==='competitive'&&options.ruleset&&(options.ruleset.maxTrainers??30)<=15?ranked[0]:strict?tied[(seed>>>0)%tied.length]:near[(seed>>>0)%near.length]);
 const budgetReached=Date.now()>=deadline;
 const summary=`${variants.length} legal candidate${variants.length===1?'':'s'} compared · plan ${selected.assessment.score}`+(discovered?` · Random discovery (${discoveryPool.length} eligible)`: '')+(simulate?(comparable?` · matched series ${selected.playtest.wins}W/${selected.playtest.draws}D/${selected.playtest.losses}L`:` · ${completedMatches}/${totalMatches} completed matches; plan-only ranking`):'')+(budgetReached?' · time budget reached':'');
 return {...selected,ok:true,rankedCandidates:ranked.length,optimisation:{candidates:variants.length,...(discovered?{selectionPolicy:'random-discovery',discoveryCandidates:discoveryPool.length}:{}),simulated:!!simulate,completedPlaytests:completed,comparablePlaytests:comparable,matchSeed:against?matchSeed:null,matchSchedule:against?schedule:[],completedMatches,attemptedMatches,totalMatches:against?totalMatches:0,seriesStopReason,summary,score:selected.ranking,assessment:selected.assessment,playtest:selected.playtest||null}};
}
// Shared entry point for normal editor, cup editor and Mystery previews.
async function buildClassic({rows,options={},seed=options.randomSeed??1,compare=true,simulate=false,maxCandidates=4,fixedCandidates=false,isCancelled=()=>false,onProgress=()=>{},build=(r,o)=>classicBuilder.buildDeckAsync(r,o,{isCancelled})}={}){
 if(isCancelled())return null;
 if(!compare)return build(rows,{...options,randomSeed:seed});
 return optimise({format:'classic',rows,options,seed,maxCandidates,simulate,fixedCandidates,isCancelled,onProgress,build});
}
return {evaluate,playtest,optimise,buildClassic,candidateFingerprint,restrictedRoster,competitiveMatchupProfile,competitiveCounterplayProfile,printedMatchupDamage,randomComparisonPool,randomComparisonChoice,ordinaryRandomComparison};
});
