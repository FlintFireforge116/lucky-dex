// Classic30 tournament format and cup state. UI, storage and battle-result adapter are separate.
(function(root,factory){
 const node=typeof module==='object'&&module.exports;
 const api=factory(node?require('./tcg-classic-battle-data.js'):root.LuckyDexClassicTCGBattleData,node?require('./tcg-classic-decks.js'):root.LuckyDexClassicTCGDecks,node?require('./tcg-classic-rulesets.js'):root.LuckyDexClassicTCGRulesets,node?require('./tcg-classic-opponents.js'):root.LuckyDexClassicTCGOpponents);
 if(node)module.exports=api;
 if(root)root.LuckyDexClassicTCGTournaments=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(D,K,R,O){
 'use strict';
 const TIERS=Object.freeze(['Beginner','Intermediate','Advanced','Expert']);
 const BASE_FORMATS=Object.freeze([
  Object.freeze({id:'starter',name:'Starter Cup',tiers:Object.freeze(['Beginner','Beginner','Intermediate']),starter:true}),
  Object.freeze({id:'classic',name:'Classic Cup',tiers:TIERS}),
  Object.freeze({id:'mystery',name:'Mystery Cup',tiers:TIERS,mystery:true}),
  Object.freeze({id:'second-chance',name:'Second Chance',tiers:TIERS,lossLimit:2}),
  Object.freeze({id:'mixed-type',name:'Mixed-Type Cup',tiers:TIERS,mixedTypes:true}),
  Object.freeze({id:'monotype',name:'Monotype Cup',tiers:TIERS,monotype:true}),
  Object.freeze({id:'expert-gauntlet',name:'Expert Gauntlet',tiers:Object.freeze(['Expert','Expert','Expert'])}),
  Object.freeze({id:'endurance',name:'Endurance Cup',tiers:Object.freeze(['Beginner','Intermediate','Advanced','Advanced','Expert','Expert'])}),
  // Fixed published set pools: future catalogue updates cannot invalidate saved runs.
  Object.freeze({id:"era-vintage",name:"Vintage Cup",eraName:"Vintage",eraSets:Object.freeze(["base1","base2","base3","base4","base5","gym1","gym2","neo1","neo2","neo3","neo4","base6","ecard1","ecard2","ecard3","basep"]),tiers:TIERS}),
  Object.freeze({id:"era-ex",name:"EX Cup",eraName:"EX",eraSets:Object.freeze(["ex1","ex2","ex3","ex4","ex5","ex6","ex7","ex8","ex9","ex10","ex11","ex12","ex13","ex14","ex15","ex16","tk1a","tk1b","tk2a","tk2b","np"]),tiers:TIERS}),
  Object.freeze({id:"era-dp",name:"Diamond & Pearl / Platinum Cup",eraName:"Diamond & Pearl / Platinum",eraSets:Object.freeze(["dp1","dp2","dp3","dp4","dp5","dp6","dp7","pl1","pl2","pl3","pl4","dpp"]),tiers:TIERS}),
  Object.freeze({id:"era-hgss",name:"HeartGold & SoulSilver / Call of Legends Cup",eraName:"HeartGold & SoulSilver / Call of Legends",eraSets:Object.freeze(["hgss1","hgss2","hgss3","hgss4","col1","hgssp"]),tiers:TIERS}),
  Object.freeze({id:"era-bw",name:"Black & White Cup",eraName:"Black & White",eraSets:Object.freeze(["bw1","bw2","bw3","bw4","bw5","bw6","bw7","bw8","bw9","bw10","bw11","bwp","dv1"]),tiers:TIERS}),
  Object.freeze({id:"era-xy",name:"XY Cup",eraName:"XY",eraSets:Object.freeze(["xy1","xy2","xy3","xy4","xy5","xy6","xy7","xy8","g1","xy9","xy10","xy11","xy12","xyp","dc1","xy0"]),tiers:TIERS}),
  Object.freeze({id:"era-sm",name:"Sun & Moon Cup",eraName:"Sun & Moon",eraSets:Object.freeze(["sm1","sm2","sm3","sm35","sm4","sm5","sm6","sm7","sm75","sm8","sm9","det1","sm10","sm11","sm115","sma","sm12","smp"]),tiers:TIERS}),
  Object.freeze({id:"era-swsh",name:"Sword & Shield Cup",eraName:"Sword & Shield",eraSets:Object.freeze(["swsh1","swsh2","swsh3","swsh35","swsh4","swsh45","swsh45sv","swsh5","swsh6","swsh7","cel25","cel25c","swsh8","swsh9","swsh9tg","swsh10tg","swsh11tg","swsh12tg","swsh10","pgo","swsh11","swsh12","swsh12pt5","swsh12pt5gg","swshp","tot2022"]),tiers:TIERS}),
  Object.freeze({id:"era-sv",name:"Scarlet & Violet Cup",eraName:"Scarlet & Violet",eraSets:Object.freeze(["sve","svp","tot2023","tot2024","sv1","sv2","sv3","sv3pt5","sv4","sv4pt5","sv5","sv6","sv6pt5","sv7","sv8","sv8pt5","sv9","sv10","zsv10pt5","rsv10pt5"]),tiers:TIERS}),
  Object.freeze({id:"era-mega",name:"Mega Evolution Cup",eraName:"Mega Evolution",eraSets:Object.freeze(["mep","me1","me2","me2pt5","me3","me4","me5","me6","me55","me55c"]),tiers:TIERS})
 ]);
 // Challenge Cups share the published era catalogue, with immutable rules and independent records.
 const CHALLENGE_SETS=Object.freeze([...new Set(BASE_FORMATS.flatMap(f=>f.eraSets||[]))]);
 const CHALLENGES=Object.freeze([
  ['challenge-basics','Basic Basics Cup','Basic, single-prize Pokémon only',{pokemonStages:['Basic'],maxPrizeValue:1,bannedMechanics:['Rule Box']}],
  ['challenge-single','Single-Prize Cup','Every Pokémon gives at most one Prize',{maxPrizeValue:1}],
  ['challenge-underdog','Underdog Cup','100 HP maximum · single prize',{maxHP:100,maxPrizeValue:1,bannedMechanics:['Rule Box']}],
  ['challenge-purist','Pokémon Purist Cup','30 Pokémon · no Trainers or Special Energy',{minPokemon:30,maxTrainers:0,maxSpecialEnergy:0}]
 ].map(([id,name,challengeDescription,rules])=>Object.freeze({id,name,challengeDescription,challengeRules:R.normalize({...rules,allowedSets:CHALLENGE_SETS}),tiers:TIERS})));
 const FORMATS=Object.freeze([...BASE_FORMATS,...CHALLENGES]);
 // A missing format is the legacy four-round cup. Never accept caller-supplied round counts or schedules.
 function formatFor(input){const id=input.formatId===undefined?'classic':input.formatId;const format=FORMATS.find(f=>f.id===id);requireThat(format,'Unknown tournament format.');return format.mystery?Object.freeze({...format,tiers:[TIERS,FORMATS.find(f=>f.id==='expert-gauntlet').tiers,FORMATS.find(f=>f.id==='endurance').tiers][(input.seed>>>0)%3]}):format;}
 // The type is an extra restriction, never a replacement for an incompatible preset.
 // Energy Zone types remain independently controlled by the original ruleset.
 function effectiveRuleset(input){
  const rules=R.normalize(input.ruleset),format=formatFor(input);
  if(format.starter)return R.normalize({schema:1,allowedSets:['base1']});
  if(format.eraSets)return R.normalize({schema:1,allowedSets:format.eraSets});
  if(format.challengeRules)return format.challengeRules;
  if(!format.monotype)return rules;
  const type=input.opponentType;
  requireThat(O.TYPES.includes(type),'Invalid Monotype Cup Pokémon type.');
  requireThat(!rules.pokemonTypes||rules.pokemonTypes.includes(type),'Monotype Cup type conflicts with the selected Pokémon type restriction.');
  return R.normalize({...rules,pokemonTypes:[type]});
 }
 const trusted=new WeakSet();
 const TEST_SAVE_KEY="tcgClassicTournamentTestLab",OWNED_SAVE_KEY="tcgClassicTournamentOwned";
 function saveKey(key){requireThat(key===TEST_SAVE_KEY||key===OWNED_SAVE_KEY,'Unknown tournament save scope.');return key;}
 let cpuRows;
 function cpuInventory(){return cpuRows??=D.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:c.setId==='pl4'&&(/^AR[1-9]$/.test(String(c.number))||['94','95','96'].includes(String(c.number)))?30:4}));}
 function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
 function requireThat(ok,message){if(!ok)throw new Error(message);}
 function checkDeck(deck,rules,rows,difficulty){
  requireThat(Array.isArray(rows),'An explicit card inventory is required.');
  requireThat(deck&&Array.isArray(deck.cards)&&Array.isArray(deck.energyTypes),'A full deck and explicit Energy Zone are required.');
  const cards=deck.cards.map(id=>{requireThat(typeof id==='string'&&D.cardById(id),'Unknown card ID.');return D.cardById(id).id;});
  const energyTypes=deck.energyTypes.slice();
  const v=R.validate(cards,rules,energyTypes);
  requireThat(v.ok,v.errors.join(' '));
  requireThat(R.challengeWitness(rows,rules,{ok:true,cards,energyTypes}),'Deck ownership or Energy Zone validation failed.');
  const ready=K.readiness({cards,energyTypes,energyMode:'generated'},rows);
  requireThat(ready.ok,ready.errors.join(' '));
  if(difficulty)requireThat(O.deckMatchesDifficulty(cards,difficulty),'Deck violates '+difficulty+' eligibility.');
  return freeze({cards,energyTypes});
 }
 function header(input){
  requireThat(input?.schema===1,'Unsupported tournament schema.');
  requireThat(typeof input.id==='string'&&/^[A-Za-z0-9_-]{1,80}$/.test(input.id),'Tournament ID must be a unique 1–80 character token.');
  requireThat(typeof input.name==='string'&&input.name.trim().length>0&&input.name.trim().length<=80&&!/[\x00-\x1f\x7f]/.test(input.name),'Invalid tournament name.');
  requireThat(Number.isInteger(input.seed)&&input.seed>=0&&input.seed<=0xffffffff,'Invalid tournament seed.');
  const ruleset=R.normalize(input.ruleset);
  requireThat(ruleset.allowedSets?.length,'Tournament rules must lock an explicit expansion pool.');
  const format=formatFor(input);
  if(format.starter)requireThat(JSON.stringify(ruleset)===JSON.stringify(R.normalize({schema:1,allowedSets:['base1']})),'Starter Cup is locked to Base Set.');
  if(format.eraSets)requireThat(JSON.stringify(ruleset)===JSON.stringify(R.normalize({schema:1,allowedSets:format.eraSets})),'Era Cup rules must match the locked expansion pool.');
  if(format.challengeRules)requireThat(JSON.stringify(ruleset)===JSON.stringify(format.challengeRules),'Challenge Cup rules must match the locked restrictions.');
  if(format.monotype)requireThat(ruleset.pokemonTypes?.length===1&&ruleset.pokemonTypes[0]===input.opponentType,'Monotype Cup rules must lock the selected Pokémon type.');
  requireThat(format.mystery?input.opponentType==='Mystery':format.mixedTypes?input.opponentType==='Mixed':O.TYPES.includes(input.opponentType),'Invalid opponent type.');
  return {schema:1,id:input.id,name:input.name.trim(),seed:input.seed,ruleset,opponentType:input.opponentType,formatId:format.id};
 }
 // The event log is the single source of progression. A restored save is replayed,
 // never trusted to supply its own round, winner, or active match pointer.
 function replay(base,events){
  const id=base.id,format=formatFor(base),tiers=format.tiers,lossLimit=format.lossLimit??1;
  requireThat(Array.isArray(events)&&events.length<=2048,'Invalid tournament event log.');
  let status='ready',wins=0,losses=0,attempt=0,active=null;
  const history=[];
  for(const e of events){
   requireThat(e&&typeof e==='object'&&!Array.isArray(e),'Invalid tournament event.');
   if(e.kind==='begin'){
    requireThat(status==='ready','Cannot start another round.');
    const matchId=`${id}:r${wins+1}:a${++attempt}`;
    requireThat(e.matchId===matchId,'Invalid match ID in tournament history.');
    active=matchId;status='in-match';history.push({kind:'begin',matchId});
   }else if(e.kind==='result'||e.kind==='interrupt'){
    requireThat(status==='in-match'&&e.matchId===active,'Stale or unexpected match ID.');
    if(e.kind==='interrupt'){status='ready';history.push({kind:'interrupt',matchId:active});}
    else{
     requireThat(['player','opponent','draw'].includes(e.winner),'Invalid match winner.');
     history.push({kind:'result',matchId:active,winner:e.winner});
     if(e.winner==='player'){wins++;status=wins===tiers.length?'champion':'ready';}
     else if(e.winner==='opponent'){losses++;status=losses>=lossLimit?'eliminated':'ready';}
     else status='ready';
    }
    active=null;
   }else if(e.kind==='abandon'){
    requireThat(status==='ready'||status==='in-match','Tournament already finished.');
    status='abandoned';active=null;history.push({kind:'abandon'});
   }else throw Error('Unknown tournament event.');
  }
  return {status,wins,losses,attempt,active,history};
 }
 function seal(base,events){
  const p=replay(base,events),state=freeze({...base,events:p.history});trusted.add(state);return state;
 }
 // Mixed cups use distinct primary Energy types, not monotype deck bans.
 // Preflight only types with permitted printed Pokemon and Energy Zone access.
 function mixedTypes(rules,seed){
  const found=new Set();
  for(const card of D.CARDS)if(card.kind==='pokemon'&&!R.cardIssues(card,rules).length)for(const t of card.types||[])found.add(t);
  const pool=R.ZONE_TYPES.filter(t=>O.TYPES.includes(t)&&found.has(t)&&(!rules.allowedEnergyTypes||rules.allowedEnergyTypes.includes(t)));
  let x=seed>>>0;
  for(let i=pool.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;const j=x%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool;
 }
 function checkMixedType(deck,type,pool,used){
  requireThat(pool.includes(type)&&!used.has(type),'Mixed-Type Cup requires distinct permitted opponent types.');
  requireThat(deck.energyTypes.includes(type)&&deck.cards.some(id=>{const c=D.cardById(id);return c?.kind==='pokemon'&&c.types?.includes(type);}), 'Opponent deck does not support its declared primary type.');
  return freeze({type,...deck});
 }
 function create(input,generate=O.generate){
  let stage='entry';
  try{
   const format=formatFor(input||{});
   const config={...input,schema:1,opponentType:input?.opponentType??(format.mystery?'Mystery':format.mixedTypes?'Mixed':input?.player?.energyTypes?.[0])};
   if(config.opponentType==='random'){
    requireThat(!format.monotype&&!format.mixedTypes&&!format.mystery,'Random opponent type is for ordinary cups only.');
    const rules=effectiveRuleset(config);
    const found=new Set();
    for(const card of D.CARDS)if(card.kind==='pokemon'&&card.battleEnabled&&card.deckEligible!==false&&!R.cardIssues(card,rules).length)for(const t of card.types||[])found.add(t);
    const pool=O.TYPES.filter(t=>found.has(t));
    let x=config.seed>>>0;
    for(let i=pool.length-1;i>0;i--){x=(Math.imul(x,1664525)+1013904223)>>>0;const j=x%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
    requireThat(pool.length,'No permitted opponent Pokémon type.');
    // Validate entry before attempting alternative rosters. Never relax rules.
    header({...config,ruleset:rules,opponentType:pool[0]});
    checkDeck(input.player,rules,input.ownedRows);
    const errors=[];
    for(const type of pool){
     const result=create({...config,ruleset:rules,opponentType:type},generate);
     if(result.ok)return result;
     errors.push(type+': '+result.errors.join(' '));
    }
    throw Error('No complete legal roster for any random opponent type. '+errors.join(' '));
   }
   const h=header({...config,ruleset:effectiveRuleset(config)});
   const player=checkDeck(input.player,h.ruleset,input.ownedRows);
   const opponents=[];
   const varied=format.mixedTypes||format.mystery,pool=varied?mixedTypes(h.ruleset,h.seed):[],used=new Set();
   if(format.mystery)requireThat(pool.length,'Mystery Cup requires a permitted opponent type.');
   if(format.mixedTypes)requireThat(pool.length>=format.tiers.length,'Mixed-Type Cup requires at least four permitted Pokémon and Energy Zone types.');
   for(const [i,difficulty] of format.tiers.entries()){
    stage=difficulty;
    if(!varied){
     const result=generate({difficulty,type:h.opponentType,sets:h.ruleset.allowedSets.slice(),ruleset:h.ruleset,seed:(h.seed+104729*i)>>>0});
     requireThat(result?.ok,result?.error||result?.errors?.join(' ')||'No legal opponent deck found.');
     opponents.push(freeze({difficulty,...checkDeck(result,h.ruleset,cpuInventory(),difficulty)}));
     continue;
    }
    let selected=null;const errors=[];
    const order=pool.filter(t=>!used.has(t));
    if(format.mystery)order.push(...pool.filter(t=>used.has(t)));
    for(const type of order){
     try{
      const result=generate({difficulty,type,sets:h.ruleset.allowedSets.slice(),ruleset:h.ruleset,seed:(h.seed+104729*i+8191*pool.indexOf(type))>>>0});
      requireThat(result?.ok,result?.error||result?.errors?.join(' ')||'No legal opponent deck found.');
      selected=checkMixedType({difficulty,...checkDeck(result,h.ruleset,cpuInventory(),difficulty)},type,pool,format.mystery?new Set():used);break;
     }catch(e){errors.push(type+': '+e.message);}
    }
    requireThat(selected,(format.mystery?'No legal opponent type for ':'No distinct legal opponent type for ')+difficulty+'. '+errors.join(' '));
    used.add(selected.type);opponents.push(selected);
   }
   return {ok:true,state:seal({...h,player,opponents:freeze(opponents)},[])};
  }catch(e){return {ok:false,stage,errors:[e.message]};}
 }
 // A Mystery roll is a preview only. It has the same bounded restriction attempts as the
 // shared challenge generator, but a witness is accepted only if the entire cup is legal.
 async function rollMystery({id,seed,sets,count=3,ownedRows,build,isCancelled=()=>false,onProgress=()=>{}}={},generate=O.generate){
  let accepted=null,lastError=null;
  const roll=await R.rollChallenge(ownedRows,{sets,count,seed,build:async(rows,opts,control)=>{
   const candidate=await build(rows,opts,control);
   if(isCancelled()||!R.challengeWitness(rows,opts.ruleset,candidate))return null;
   onProgress({stage:'roster'});
   if(isCancelled())return null;
   const result=create({id,name:'Mystery Cup · '+seed,seed,ruleset:opts.ruleset,player:candidate,ownedRows,formatId:'mystery'},generate);
   if(!result.ok){lastError=result.stage+': '+result.errors.join(' ');return null;}
   accepted=result.state;return candidate;
  },isCancelled,onProgress:p=>onProgress({...p,stage:'restrictions'})});
  if(isCancelled()||roll.cancelled)return {ok:false,cancelled:true};
  if(!roll.ok||!accepted)return {...roll,errors:[...(roll.errors||[]),...(lastError?['Last roster failure: '+lastError]:[])]};
  return {ok:true,state:accepted,attempts:roll.attempts,count};
 }
 // Explicit alternate player selection before entry; the generated roster is unchanged.
 function mysteryPlayer(state,player,ownedRows){
  requireState(state);requireThat(formatFor(state).mystery&&!state.events.length,'Only an unstarted Mystery preview can change its player deck.');
  return restore({...state,player},ownedRows);
 }
 function restore(raw,ownedRows){
  const h=header(raw),player=checkDeck(raw.player,h.ruleset,ownedRows);
  const tiers=formatFor(h).tiers;
  requireThat(Array.isArray(raw.opponents)&&raw.opponents.length===tiers.length,'Complete format roster required.');
  const format=formatFor(h),mixed=format.mixedTypes||format.mystery,pool=mixed?mixedTypes(h.ruleset,h.seed):[],used=new Set();
  const opponents=raw.opponents.map((deck,i)=>{
   const difficulty=tiers[i];requireThat(deck?.difficulty===difficulty,'Incorrect opponent tier order.');
   const checked={difficulty,...checkDeck(deck,h.ruleset,cpuInventory(),difficulty)};
   if(!mixed)return freeze(checked);
   const result=checkMixedType(checked,deck.type,pool,format.mystery?new Set():used);used.add(result.type);return result;
  });
  return seal({...h,player,opponents:freeze(opponents)},raw.events);
 }
 function requireState(state){requireThat(trusted.has(state),'Restore and validate tournament state first.');}
 function view(state){
  requireState(state);const p=replay(state,state.events),tiers=formatFor(state).tiers;
  const lossLimit=formatFor(state).lossLimit;
  return freeze({status:p.status,wins:p.wins,round:p.wins<tiers.length?p.wins+1:null,difficulty:tiers[p.wins]??null,activeMatchId:p.active,...(lossLimit?{losses:p.losses,livesRemaining:Math.max(0,lossLimit-p.losses)}:{})});
 }
 function append(state,event){requireState(state);const {events,...base}=state;return seal(base,[...events,event]);}
 function activeRound(state,ownedRows){
  requireState(state);const p=replay(state,state.events);requireThat(p.status==='in-match','No active round to resume.');
  checkDeck(state.player,state.ruleset,ownedRows);
  return freeze({matchId:p.active,round:p.wins+1,difficulty:formatFor(state).tiers[p.wins],ruleset:state.ruleset,player:state.player,opponent:state.opponents[p.wins]});
 }
 function startRound(state,ownedRows){
  requireState(state);const p=replay(state,state.events);requireThat(p.status==='ready','Tournament is not ready for a round.');
  checkDeck(state.player,state.ruleset,ownedRows);
  const matchId=`${state.id}:r${p.wins+1}:a${p.attempt+1}`,next=append(state,{kind:'begin',matchId});
  return {state:next,match:freeze({matchId,round:p.wins+1,difficulty:formatFor(state).tiers[p.wins],ruleset:state.ruleset,player:state.player,opponent:state.opponents[p.wins]})};
 }
 // Only a trusted future battle adapter should call recordResult with a terminal
 // engine outcome. The ID guards duplicate/stale callbacks, not save tampering.
 function recordResult(state,{matchId,winner}={}){return append(state,{kind:'result',matchId,winner});}
 function interrupt(state,matchId){return append(state,{kind:'interrupt',matchId});}
 function abandon(state){return append(state,{kind:'abandon'});}
 // Archive only terminal event logs, without copying full decks into history.
 const terminal=new Set(['champion','eliminated','abandoned']);
 function archiveRecord(state){
  const p=replay(state,state.events);requireThat(terminal.has(p.status),'Only completed tournaments can be archived.');
  return freeze({...header(state),events:p.history});
 }
 function readHistory(stored){
  if(stored===undefined)return [];
  requireThat(stored?.schema===1,'Unsupported tournament save schema.');
  const raw=stored.history===undefined?[]:stored.history;
  requireThat(Array.isArray(raw),'Invalid tournament history.');
  const seen=new Set();return raw.map(record=>{
   const r=archiveRecord(record);requireThat(!seen.has(r.id),'Duplicate tournament history ID.');seen.add(r.id);return r;
  });
 }
 function withRecord(history,state){
  const p=view(state),prior=history.find(r=>r.id===state.id);
  if(!terminal.has(p.status)){requireThat(!prior,'Tournament ID already archived.');return history;}
  const record=archiveRecord(state);
  if(prior){requireThat(JSON.stringify(prior)===JSON.stringify(record),'Conflicting archived tournament result.');return history;}
  return [...history,record];
 }
 function historySummary(save,key=TEST_SAVE_KEY){
  const records=readHistory(save?.[saveKey(key)]);
  let championships=0,eliminations=0,abandoned=0,roundsWon=0,roundLosses=0,draws=0,interruptions=0,currentStreak=0,bestStreak=0;
  const conquered=new Set();
  const runs=records.map(r=>{
   const p=replay(r,r.events);roundsWon+=p.wins;roundLosses+=p.losses;
   draws+=r.events.filter(e=>e.kind==='result'&&e.winner==='draw').length;
   interruptions+=r.events.filter(e=>e.kind==='interrupt').length;
   if(p.status==='champion'){championships++;currentStreak++;bestStreak=Math.max(bestStreak,currentStreak);conquered.add(JSON.stringify(r.ruleset));}
   else{currentStreak=0;if(p.status==='eliminated')eliminations++;else abandoned++;}
   return {id:r.id,name:r.name,status:p.status,wins:p.wins,opponentType:r.opponentType,formatId:r.formatId,totalRounds:formatFor(r).tiers.length, ...(formatFor(r).lossLimit?{losses:p.losses}:{})};
  });
  return freeze({total:runs.length,championships,eliminations,abandoned,roundsWon,roundLosses,draws,interruptions,currentStreak,bestStreak,conqueredFormats:conquered.size,runs});
 }
 // Trophy progress is derived from the validated terminal archive, not a second mutable save.
 function trophySummary(save,key=OWNED_SAVE_KEY){
  const records=readHistory(save?.[saveKey(key)]);
  const groups=[{id:'standard',name:'Main Cups'},{id:'era',name:'Era Cups'},{id:'challenge',name:'Challenge Cups'}];
  const byId=new Map(FORMATS.map(f=>[f.id,{id:f.id,name:f.name,group:f.eraSets?'era':f.challengeRules?'challenge':'standard',championships:0,cleanSweeps:0}]));
  for(const r of records){
   const p=replay(r,r.events);if(p.status!=='champion')continue;
   const t=byId.get(r.formatId);t.championships++;
   if(p.losses===0&&!r.events.some(e=>e.kind==='interrupt'||(e.kind==='result'&&e.winner!=='player')))t.cleanSweeps++;
  }
  const trophies=[...byId.values()];
  return freeze({earned:trophies.filter(t=>t.championships>0).length,total:trophies.length,clean:trophies.filter(t=>t.cleanSweeps>0).length,groups:groups.map(g=>{const entries=trophies.filter(t=>t.group===g.id);return {...g,earned:entries.filter(t=>t.championships>0).length,total:entries.length,trophies:entries};})});
 }
 // One-time tournament ticket milestones are earned from owned trophy history.
 // Keep stable IDs and fixed thresholds as future formats are added.
 const TICKET_MILESTONES=freeze([
  {id:'cup-era-five',name:'Era Explorer',description:'Win five different Era Cups',kind:'rare',target:5,group:'era'},
  {id:'cup-challenge-four',name:'Challenge Master',description:'Win all four original Challenge Cups',kind:'rare',target:4,formats:['challenge-basics','challenge-single','challenge-underdog','challenge-purist']},
  {id:'cup-expert-sweep',name:'Expert Sweep',description:'Complete an undefeated Expert Gauntlet',kind:'rare',target:1,sweep:'expert-gauntlet'},
  {id:'cup-era-ten',name:'Era Champion',description:'Win all ten original Era Cups',kind:'epic',target:10,formats:['era-vintage','era-ex','era-dp','era-hgss','era-bw','era-xy','era-sm','era-swsh','era-sv','era-mega']},
  {id:'cup-endurance-sweep',name:'Endurance Legend',description:'Complete an undefeated Endurance Cup',kind:'epic',target:1,sweep:'endurance'}
 ]);
 function ticketMilestones(save,key=OWNED_SAVE_KEY){
  if(saveKey(key)!==OWNED_SAVE_KEY)return freeze([]);
  const cabinet=trophySummary(save,key),byId=new Map(cabinet.groups.flatMap(g=>g.trophies).map(t=>[t.id,t]));
  const claims=save?.profile?.tournamentTicketClaims??[];
  requireThat(Array.isArray(claims)&&claims.every(id=>typeof id==='string'),'Invalid tournament ticket claims.');
  return freeze(TICKET_MILESTONES.map(m=>{
   const progress=m.sweep?Number((byId.get(m.sweep)?.cleanSweeps||0)>0):m.formats?m.formats.filter(id=>byId.get(id)?.championships>0).length:cabinet.groups.find(g=>g.id===m.group)?.earned||0;
   return {...m,progress:Math.min(m.target,progress),claimed:claims.includes(m.id),eligible:progress>=m.target&&!claims.includes(m.id)};
  }));
 }
 function claimTicketMilestone(save,id,persist,key=OWNED_SAVE_KEY){
  if(saveKey(key)!==OWNED_SAVE_KEY||!save?.profile||typeof persist!=='function')return {ok:false,error:'Owned tournament records are required.'};
  const prior=save.profile;
  try{
   const m=ticketMilestones(save,key).find(row=>row.id===id);
   if(!m?.eligible)return {ok:false,error:'Ticket milestone is locked or already claimed.'};
   const field=m.kind==='epic'?'epicTickets':'rareTickets',n=Number(prior[field]??0);
   requireThat(Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER,'Invalid ticket balance.');
   save.profile={...prior,[field]:n+1,tournamentTicketClaims:[...(prior.tournamentTicketClaims??[]),id]};
   if(persist()!==true)throw Error('Ticket reward could not be saved.');
   return {ok:true,kind:m.kind};
  }catch(error){save.profile=prior;return {ok:false,error:error.message};}
 }
 // Rewards share the existing profile currency and the same save transaction as
 // the round event. Only a new winning result following a checkpointed begin
 // can pay; importing/migrating a completed run never retroactively pays.
 const LEGACY_ROUND_REWARDS=freeze({Beginner:{coins:25,dust:5},Intermediate:{coins:40,dust:10},Advanced:{coins:60,dust:15},Expert:{coins:80,dust:20}});
 const ROUND_REWARDS=freeze({Beginner:{coins:80,dust:10},Intermediate:{coins:140,dust:15},Advanced:{coins:220,dust:25},Expert:{coins:300,dust:40}});
 const STARTER_ROUNDS=freeze({Beginner:{coins:50,dust:10},Intermediate:{coins:80,dust:15}});
 const CHAMPION_REWARD=freeze({coins:100,dust:40}),FIRST_FORMAT_REWARD=freeze({coins:100,dust:50});
 const STARTER_FIRST_REWARD=freeze({coins:410,dust:50});
 // Previously checkpointed runs retain their original policy and receipts.
 const REWARD_VERSION=3;
 const FORMAT_REWARDS_V2=freeze({
  classic:{champion:{coins:500,dust:80},first:{coins:250,dust:50}},
  'second-chance':{champion:{coins:400,dust:70},first:{coins:250,dust:50}},
  'mixed-type':{champion:{coins:650,dust:100},first:{coins:300,dust:60}},
  monotype:{champion:{coins:650,dust:100},first:{coins:300,dust:60}},
  'expert-gauntlet':{champion:{coins:900,dust:120},first:{coins:400,dust:75}},
  endurance:{champion:{coins:1500,dust:180},first:{coins:500,dust:100}}
 });
 const FORMAT_REWARDS=freeze({
  classic:{champion:{coins:700,dust:100},first:{coins:350,dust:60}},
  'second-chance':{champion:{coins:600,dust:90},first:{coins:350,dust:60}},
  'mixed-type':{champion:{coins:900,dust:120},first:{coins:450,dust:75}},
  monotype:{champion:{coins:900,dust:120},first:{coins:450,dust:75}},
  'expert-gauntlet':{champion:{coins:1200,dust:160},first:{coins:500,dust:90}},
  endurance:{champion:{coins:1900,dust:220},first:{coins:650,dust:120}}
 });
 const STARTER_REWARD_V3=freeze({champion:{coins:250,dust:45},first:{coins:470,dust:50}});
 function validRewardVersion(v){requireThat([1,2,REWARD_VERSION].includes(v),'Unsupported tournament reward policy.');return v;}
 function rewardVersion(stored){return validRewardVersion(stored?.rewardVersion===undefined?1:stored.rewardVersion);}
 function roundReward(state,tier,version){return (version<3?LEGACY_ROUND_REWARDS:formatFor(state).starter?STARTER_ROUNDS:ROUND_REWARDS)[tier];}
 function rewardPolicy(state,version=REWARD_VERSION){
  const f=formatFor(state);
  validRewardVersion(version);
  if(f.starter)return version===3?STARTER_REWARD_V3:{champion:CHAMPION_REWARD,first:STARTER_FIRST_REWARD};
  if(version===1)return {champion:CHAMPION_REWARD,first:FIRST_FORMAT_REWARD};
  const table=version===2?FORMAT_REWARDS_V2:FORMAT_REWARDS;
  if(f.mystery){const base=table[f.tiers.length===3?'expert-gauntlet':f.tiers.length===6?'endurance':'classic'];return {champion:{coins:base.champion.coins+100,dust:base.champion.dust+10},first:version===2?{coins:300,dust:60}:{coins:450,dust:75}};}
  if(f.eraSets||f.challengeRules)return table.monotype;
  return table[f.id];
 }
 function rewardSummary(state,version=REWARD_VERSION){const f=formatFor(state),p=rewardPolicy(state,version);const repeat={...p.champion};for(const tier of f.tiers){const round=roundReward(state,tier,version);repeat.coins+=round.coins;repeat.dust+=round.dust;}return freeze({repeat,first:{coins:repeat.coins+p.first.coins,dust:repeat.dust+p.first.dust}});}
 function rewardAmounts(state,tier,champion,firstFormat,version){const round=roundReward(state,tier,version),p=rewardPolicy(state,version);return {coins:round.coins+(champion?p.champion.coins:0)+(firstFormat?p.first.coins:0),dust:round.dust+(champion?p.champion.dust:0)+(firstFormat?p.first.dust:0)};}

 function rewardForResult(save,state,matchId,key=TEST_SAVE_KEY){
  if(saveKey(key)!==OWNED_SAVE_KEY)return null;
  const stored=save?.[key];if(stored?.tournament?.id!==state?.id)return null;
  return Array.isArray(stored.payouts)?stored.payouts.find(r=>r?.matchId===matchId)||null:null;
 }
 function readPayouts(stored){
  const version=rewardVersion(stored),payouts=stored?.payouts===undefined?[]:stored.payouts;
  requireThat(Array.isArray(payouts),'Invalid tournament payout receipts.');
  if(!payouts.length)return payouts;
  const old=stored.tournament,p=replay(old,old.events),wins=p.history.filter(e=>e.kind==='result'&&e.winner==='player'),tiers=formatFor(old).tiers,seen=new Set();
  for(const r of payouts){
   const i=wins.findIndex(e=>e.matchId===r?.matchId),champion=i===tiers.length-1;
   requireThat(i>=0&&!seen.has(r.matchId)&&r.tier===tiers[i]&&r.champion===champion&&typeof r.firstFormat==='boolean'&&(!r.firstFormat||champion),'Invalid tournament payout receipt.');
   const expected=rewardAmounts(old,r.tier,champion,r.firstFormat,version);
   requireThat(r.coins===expected.coins&&r.dust===expected.dust,'Invalid tournament payout amount.');
   seen.add(r.matchId);
  }
  return payouts;
 }
 function ownedPayout(stored,state,history){
  const previous=stored?.tournament;
  if(!previous||previous.id!==state.id)return null;
  const old=replay(previous,previous.events),next=replay(state,state.events);
  requireThat(JSON.stringify(header(previous))===JSON.stringify(header(state))&&JSON.stringify(previous.player)===JSON.stringify(state.player)&&JSON.stringify(previous.opponents)===JSON.stringify(state.opponents),'Locked tournament snapshot changed.');
  requireThat(old.history.length<=next.history.length&&old.history.every((e,i)=>JSON.stringify(e)===JSON.stringify(next.history[i])),'Stale tournament checkpoint; refusing to rewind rewards.');
  const last=next.history.at(-1);
  if(next.history.length!==old.history.length+1||old.status!=='in-match'||last?.kind!=='result'||last.winner!=='player'||last.matchId!==old.active)return null;
  const tier=formatFor(state).tiers[old.wins],champion=next.status==='champion';
  const firstFormat=champion&&!history.some(r=>r.id!==state.id&&formatFor(r).id===formatFor(state).id&&replay(r,r.events).status==='champion');
  return {matchId:last.matchId,tier,...rewardAmounts(state,tier,champion,firstFormat,rewardVersion(stored)),champion,firstFormat};
 }
 const balance=v=>Math.max(0,Number.isFinite(Number(v))?Number(v):0);
 // The terminal archive and current run share a single checkpoint, so a failed
 // required write can restore the entire previous envelope, including history.
 function checkpoint(save,state,key=TEST_SAVE_KEY,resume){
  key=saveKey(key);
  requireState(state);requireThat(save&&typeof save==='object'&&!Array.isArray(save),'Missing tournament save container.');
  const stored=save[key];let history=readHistory(stored);
  // Older saves may contain a completed run not yet archived. Preserve it even
  // when a caller directly replaces it with a new tournament.
  if(stored?.tournament&&stored.tournament.id!==state.id){
   const old=stored.tournament,p=replay(old,old.events);
   requireThat(terminal.has(p.status),'Cannot replace an active saved tournament.');
   const record=archiveRecord(old),prior=history.find(r=>r.id===record.id);
   if(prior)requireThat(JSON.stringify(prior)===JSON.stringify(record),'Conflicting archived tournament result.');
   else history=[...history,record];
  }
  const payout=key===OWNED_SAVE_KEY?ownedPayout(stored,state,history):null;
  const previousPayouts=key===OWNED_SAVE_KEY?readPayouts(stored):[];
  const payouts=stored?.tournament?.id===state.id?previousPayouts:[];
  if(payout)requireThat(!payouts.some(r=>r.matchId===payout.matchId),'Duplicate tournament payout receipt.');
  history=withRecord(history,state);
  const raw=JSON.parse(JSON.stringify(state)),envelope={schema:1,tournament:raw,history:JSON.parse(JSON.stringify(history))};
  const active=view(state).activeMatchId;
  if(active){const prior=stored?.resume;const journal=resume===undefined?(prior?.matchId===active?prior:null):resume;if(journal){requireThat(journal.schema===1&&journal.matchId===active&&Array.isArray(journal.actions),'Invalid battle checkpoint.');envelope.resume=JSON.parse(JSON.stringify(journal));}}
  if(key===OWNED_SAVE_KEY){envelope.rewardVersion=stored?.tournament?.id===state.id?rewardVersion(stored):REWARD_VERSION;envelope.payouts=JSON.parse(JSON.stringify(payout?[...payouts,payout]:payouts));}
  // Compute both values before publishing either. The UI persists one JSON payload.
  const profile=payout?{...save.profile,coins:balance(save.profile?.coins)+payout.coins,dust:balance(save.profile?.dust)+payout.dust}:null;
  if(profile)save.profile=profile;
  save[key]=envelope;return envelope;
 }
 function recover(save,ownedRows,key=TEST_SAVE_KEY){
  key=saveKey(key);
  const stored=save?.[key];if(stored===undefined)return {ok:true,state:null,interrupted:false};
  try{
   const history=readHistory(stored);
   if(key===OWNED_SAVE_KEY)readPayouts(stored);
   // Recover the locked owned snapshot even after a collection change, so a
   // player can abandon it or reacquire cards. startRound checks real ownership.
   let state=restore(stored.tournament,key===OWNED_SAVE_KEY?cpuInventory():ownedRows);const p=view(state),interrupted=p.status==='in-match';
   const historyPending=withRecord(history,state).length!==history.length;
   const hasResume=interrupted&&stored.resume!==undefined,resume=hasResume?stored.resume:null;
   if(hasResume)requireThat(resume?.schema===1&&resume.matchId===p.activeMatchId&&Array.isArray(resume.actions),'Invalid battle checkpoint; saved data preserved.');
   if(interrupted&&!resume)state=interrupt(state,p.activeMatchId);
   return {ok:true,state,interrupted:interrupted&&!resume,historyPending,...(resume?{resume}: {})};
  }catch(e){return {ok:false,state:null,interrupted:false,error:e.message};}
 }
 return Object.freeze({TIERS,FORMATS,formatFor,effectiveRuleset,create,rollMystery,mysteryPlayer,restore,view,startRound,activeRound,recordResult,interrupt,abandon,TEST_SAVE_KEY,OWNED_SAVE_KEY,checkpoint,recover,historySummary,trophySummary,ticketMilestones,claimTicketMilestone,rewardForResult,rewardSummary,ROUND_REWARDS,CHAMPION_REWARD,FIRST_FORMAT_REWARD});
});
