(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./tcgp-battle-decks.js'),require('./tcgp-battle-data.js'),require('./tcgp-battle-solo.js'));
  else root.LuckyDexTCGPBattleProgress=factory(root.LuckyDexTCGPBattleDecks,root.LuckyDexTCGPBattleData,root.LuckyDexTCGPBattleSolo);
})(typeof globalThis!=='undefined'?globalThis:this,function(decks,data,solo){
  'use strict';
  const num=v=>Math.max(0,Number(v)||0),zero=()=>({coins:0,dust:0}),LEDGER_LIMIT=256;
  const inc=(o,k,n=1)=>o[k]=num(o[k])+num(n);
  const ENERGY_CODE={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal'};
  const enemyStatusCount=e=>e.type==='status'?(e.affectedBySide?num(e.affectedBySide.opponent):e.affectedCount==null?1:num(e.affectedCount)):0;
  function winningArchetypes(logs){
    const attacks=logs.filter(e=>e.side==='player'&&e.type==='attack'),used=new Set();
    for(const event of attacks){const card=data.cardById(event.cardId),attack=card?.attacks?.find(a=>a.name===event.attack)||card?.attacks?.[0];for(const code of String(attack?.cost||''))if(ENERGY_CODE[code])used.add(ENERGY_CODE[code]);}
    // Colourless attackers can use any Energy; credit the types actually attached.
    if(attacks.length&&!used.size)for(const event of logs)if(event.energyType&&(event.side==='player'&&event.type==='attach'||event.type==='effectEnergy'&&num(event.attachedBySide?.player)>0))used.add(event.energyType);
    return used;
  }
  function deckKey(cards,types){let hash=2166136261;for(const c of [...cards].sort().concat(types).join('|')){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}return 'deck-'+(hash>>>0).toString(36);}
  const SOLO_MASTERY=Object.freeze([
    {id:'Beginner',coins:300,dust:50,repeatCoins:25,repeatDust:5,ids:['genetic-apex-beginner-ivysaur','luckydex-beginner-fire-pressure','luckydex-beginner-water-sleep','luckydex-beginner-lightning-bench','solo-official-genetic-apex-beginner-charmeleon']},
    {id:'Intermediate',coins:450,dust:75,repeatCoins:40,repeatDust:8,ids:['luckydex-intermediate-grass-swarm','luckydex-intermediate-fighting-evolution','luckydex-intermediate-darkness-poison','luckydex-intermediate-psychic-punish','solo-official-genetic-apex-intermediate-magneton-eelektross','solo-official-genetic-apex-intermediate-alakazam-mewtwo']},
    {id:'Advanced',coins:600,dust:100,repeatCoins:60,repeatDust:12,ids:['luckydex-advanced-metal-acceleration','luckydex-advanced-dragon-dual','luckydex-advanced-charizard-ex','luckydex-advanced-sleep-control','solo-official-genetic-apex-advanced-pikachu-ex','solo-official-genetic-apex-advanced-charizard-ex']},
    {id:'Expert',coins:900,dust:150,repeatCoins:90,repeatDust:18,ids:['luckydex-expert-blastoise-ex','luckydex-expert-venusaur-ex','luckydex-expert-dual-mega','luckydex-expert-greninja-mega','luckydex-expert-darkrai-weavile','solo-official-space-time-expert-pachirisu-pikachu','solo-official-space-time-expert-darkrai-weavile','solo-official-space-time-expert-palkia-vaporeon']}
  ].map(m=>Object.freeze({...m,ids:Object.freeze(m.ids)})));
  function mastery(state,level){
    const m=SOLO_MASTERY.find(x=>x.id===level);if(!m)return null;
    const progress=m.ids.filter(id=>state?.tcgpBattle?.firstClears?.[id]===true).length;
    return {...m,progress,total:m.ids.length,complete:progress===m.ids.length,claimed:state?.tcgpBattle?.soloMasteryClaimsV1?.[level]===true};
  }
  function masteryClaim(state,level,persist){
    const m=mastery(state,level);if(!m?.complete||m.claimed||typeof persist!=='function')return {ok:false,error:'Solo mastery reward unavailable.'};
    const before={profile:state.profile,tcgpBattle:state.tcgpBattle};
    state.profile={...before.profile,coins:num(before.profile?.coins)+m.coins,dust:num(before.profile?.dust)+m.dust};
    state.tcgpBattle={...before.tcgpBattle,soloMasteryClaimsV1:{...before.tcgpBattle.soloMasteryClaimsV1,[level]:true}};
    try{if(persist()!==true)throw Error('Save failed');return {ok:true,reward:{coins:m.coins,dust:m.dust}};}
    catch(_){for(const [k,v] of Object.entries(before)){if(v===undefined)delete state[k];else state[k]=v;}return {ok:false,error:'Mastery reward could not be saved. Try again.'};}
  }
  function repeatReward(state,challenge){
    const m=mastery(state,challenge?.difficulty);return challenge?.randomPool&&m?.complete?{coins:m.repeatCoins,dust:m.repeatDust}:zero();
  }
  // Pocket Cups are independent of Solo first clears and Classic tournament records.
  const POCKET_CUPS=Object.freeze([
    {id:'starter',name:'Pocket Starter Cup',description:'Genetic Apex + Promo A Trainers; single-point Pokémon only.',sets:['A1'],single:true,tiers:['Beginner','Beginner','Intermediate'],first:[450,80],repeat:[180,35]},
    {id:'space-time',name:'Space-Time Cup',description:'Space-Time Smackdown + Promo A Trainers.',sets:['A2'],tiers:['Beginner','Intermediate','Advanced'],first:[750,130],repeat:[450,85]},
    {id:'single-point',name:'Single-Point Cup',description:'Only Pokémon worth one point; all supported expansions.',single:true,tiers:['Intermediate','Advanced','Expert'],first:[900,160],repeat:[550,100]},
    {id:'expert',name:'Pocket Expert Gauntlet',description:'Three Expert opponents; all supported expansions.',tiers:['Expert','Expert','Expert'],first:[1200,220],repeat:[800,150]}
  ].map(f=>Object.freeze({...f,sets:f.sets?Object.freeze(f.sets):null,tiers:Object.freeze(f.tiers),first:Object.freeze(f.first),repeat:Object.freeze(f.repeat)})));
  const cupCardIds=new Set(data.CARDS.map(c=>c.id));
  const cupFormat=id=>POCKET_CUPS.find(f=>f.id===id)||null;
  const cupError=error=>({ok:false,error});
  const sameCards=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((id,i)=>id===b[i]);
  function cupAllowed(card,format){
    if(!format||!card?.battleEnabled||!cupCardIds.has(card.id)||card.loaner||!['pokemon','trainer'].includes(card.kind))return false;
    if(format.sets&&!format.sets.includes(card.setId)&&!(card.kind==='trainer'&&card.setId==='P-A'))return false;
    if(format.single&&card.kind==='pokemon'&&((card.points||1)!==1||/\bex$/i.test(card.name)||/^Mega\s/i.test(card.name)))return false;
    return true;
  }
  function cupDeckCheck(deck,format,state){
    if(!deck||!format||!Array.isArray(deck.cards)||!deck.cards.every(id=>cupAllowed(data.cardById(id),format)))return cupError('Deck contains cards outside this Cup’s restrictions.');
    const owned=decks.validateDeck(deck.cards,data.projectOwnedCards(state.cards));
    if(!owned.ok)return cupError(owned.errors[0]);
    const energy=decks.deckEnergyTypes(deck),a=decks.analyzeDeck(deck.cards,energy);
    if(!a.energyValid)return cupError('Choose a valid Energy Zone.');
    return {ok:true,energy};
  }
  function cupView(state){return state?.tcgpBattle?.pocketCupV1||null;}
  function cupWins(state,id){return num(state?.tcgpBattle?.pocketCupWinsV1?.[id]);}
  function cupReward(state,id){const f=cupFormat(id);if(!f)return zero();const [coins,dust]=cupWins(state,id)?f.repeat:f.first;return {coins,dust};}
  function cupCommit(state,patch,reward,persist){
    const prior={profile:state.profile,tcgpBattle:state.tcgpBattle};
    state.tcgpBattle={...prior.tcgpBattle,...patch};
    if(reward)state.profile={...prior.profile,coins:num(prior.profile?.coins)+reward.coins,dust:num(prior.profile?.dust)+reward.dust};
    try{if(typeof persist!=='function'||persist()!==true)throw Error('Save failed');return true;}
    catch(_){for(const [k,v] of Object.entries(prior)){if(v===undefined)delete state[k];else state[k]=v;}return false;}
  }
  function enterCup(state,id,deckId,seed,persist){
    const f=cupFormat(id);if(!f)return cupError('Unknown Pocket Cup.');
    if(cupView(state)?.status==='ready')return cupError('Finish or abandon the existing Cup first.');
    const deck=state.tcgpBattle?.decks?.find(d=>d.id===deckId),check=cupDeckCheck(deck,f,state);if(!check.ok)return check;
    const pool=data.CARDS.filter(c=>cupAllowed(c,f)).map(c=>({gameplayId:c.id,quantity:2,battleEnabled:true}));
    const opponents=[];
    for(let i=0;i<f.tiers.length;i++){
      const difficulty=f.tiers[i],built=solo.buildGeneratedOpponent(difficulty,{seed:(Number(seed)+Math.imul(i+1,2654435761))>>>0},pool);
      if(!built?.ok)return cupError('No compatible opponent roster could be generated. Try entering again.');
      // The shared generator uses virtual Poké Balls; use the real Promo A print in owned Cups.
      const cards=built.cards.map(id=>id==='BASIC-POKE-BALL'?'P-A-005':id),valid=decks.validateLoanerDeck(cards,built.energyTypes);
      if(!cards.every(id=>cupAllowed(data.cardById(id),f))||!valid.ok||!valid.energyValid||valid.unpowerable.length||valid.missingEnergyTypes.length||valid.warnings.some(w=>w.code==='orphan'))return cupError('No compatible opponent roster could be generated. Try entering again.');
      opponents.push({cards,energyTypes:built.energyTypes.slice(),difficulty,seed:(Number(seed)+Math.imul(i+1,1597334677))>>>0});
    }
    const serial=num(state.tcgpBattle?.pocketCupSerialV1)+1;
    const run={id:'pocket-cup-'+serial,formatId:id,status:'ready',round:0,attempt:0,deck:{id:deck.id,name:deck.name,cards:deck.cards.slice(),energyMode:'manual',energyTypes:check.energy.slice(),preferredPrints:{...deck.preferredPrints}},opponents,reward:cupReward(state,id)};
    return cupCommit(state,{pocketCupV1:run,pocketCupSerialV1:serial},null,persist)?{ok:true,run}:cupError('Cup could not be saved. Try again.');
  }
  function beginCupRound(state,seed,persist){
    const run=cupView(state),f=cupFormat(run?.formatId);if(run?.status!=='ready'||!f||!Number.isInteger(run.round)||run.round<0||run.round>=f.tiers.length)return cupError('No Pocket Cup round available.');
    const check=cupDeckCheck(run.deck,f,state);if(!check.ok)return check;
    const opponent=run.opponents?.[run.round];if(!opponent||opponent.difficulty!==f.tiers[run.round]||!opponent.cards.every(id=>cupAllowed(data.cardById(id),f))||!solo.deckMatchesDifficulty(opponent.cards,opponent.difficulty))return cupError('Saved opponent is incompatible with Cup rules.');
    const attempt=num(run.attempt)+1,next={...run,attempt};let battle;
    try{battle=solo.createCupBattle(next,opponent,opponent.seed??seed);}catch(e){return cupError(e.message||'Could not start Cup round.');}
    return cupCommit(state,{pocketCupV1:next},null,persist)?{ok:true,battle,run:next}:cupError('Round could not be saved. Try again.');
  }
  function settleCupRound(state,battle,persist){
    const run=cupView(state),f=cupFormat(run?.formatId),key=battle?.pocketCup;
    if(!run||!f||!key||battle.format!=='pocket'||battle.testMode||battle.phase!=='finished'||!['player','opponent','draw'].includes(battle.winner))return cupError('Invalid Pocket Cup result.');
    if(run.last?.battleId===battle.battleId)return {ok:true,alreadyRecorded:true,run,reward:zero()};
    if(run.status!=='ready'||key.runId!==run.id||key.round!==run.round||key.attempt!==run.attempt||battle.battleId!==run.id+':'+run.round+':'+run.attempt||!sameCards(battle.playerDeck,run.deck.cards)||!sameCards(battle.opponentDeck,run.opponents[run.round]?.cards))return cupError('This result does not match the active round.');
    const won=battle.winner==='player',round=run.round+(won?1:0),champion=won&&round===f.tiers.length;
    const reward=champion?cupReward(state,f.id):zero();
    const next={...run,round,status:champion?'champion':won?'ready':'eliminated',last:{battleId:battle.battleId,winner:battle.winner,reward}};
    const wins={...state.tcgpBattle?.pocketCupWinsV1};if(champion)wins[f.id]=cupWins(state,f.id)+1;
    return cupCommit(state,{pocketCupV1:next,pocketCupWinsV1:wins},champion?reward:null,persist)?{ok:true,run:next,reward}:cupError('Cup result could not be saved. Retry before leaving.');
  }
  function abandonCup(state,persist){const run=cupView(state);if(run?.status!=='ready')return cupError('No active Cup.');return cupCommit(state,{pocketCupV1:{...run,status:'abandoned'}},null,persist)?{ok:true}:cupError('Could not save abandonment.');}
  function recordResult(state,battle,challenge){
    if(battle?.pocketCup)return {alreadyRecorded:false,testMode:true,firstClear:false,reward:zero()};
    if(!state||!battle||battle.phase!=='finished'||!challenge)throw new Error('Finished battle and Solo challenge are required.');
    const known=solo.challengeById(challenge.id);if(!known||battle.challengeId&&battle.challengeId!==known.id)throw new Error('Battle does not match its Solo challenge.');
    if(battle.testMode===true)return {alreadyRecorded:false,testMode:true,firstClear:false,reward:zero()};
    const save=decks.ensureBattleState(state),stats=save.stats;
    const ledger=Array.isArray(save.recordedBattles)?save.recordedBattles:[];
    if(battle._luckyDexRecorded||battle.battleId&&(ledger.some(r=>r.id===battle.battleId)||num(battle.issuedAt)>0&&num(battle.issuedAt)<=num(save.recordedBefore)))return {alreadyRecorded:true,firstClear:false,reward:zero()};
    inc(stats,'matches');inc(stats,'totalTurns',battle.turnNumber);
    const won=battle.winner==='player',draw=!battle.winner||battle.winner==='draw',turns=Math.max(1,num(battle.turnNumber));
    inc(stats,won?'wins':draw?'draws':'losses');
    if(won)stats.bestWinTurns=stats.bestWinTurns==null?turns:Math.min(num(stats.bestWinTurns),turns);
    const records=save.challengeRecords=save.challengeRecords||{},record=records[known.id]=records[known.id]||{matches:0,wins:0,losses:0,draws:0};
    inc(record,'matches');inc(record,won?'wins':draw?'draws':'losses');record.lastResult=won?'win':draw?'draw':'loss';
    if(won)record.bestTurns=record.bestTurns==null?turns:Math.min(num(record.bestTurns),turns);
    const firstClear=won&&!known.repeatable&&!save.firstClears[known.id];if(firstClear)save.firstClears[known.id]=true;
    stats.soloClears=solo.CHALLENGES.filter(c=>c.countsForCompletion!==false&&save.firstClears[c.id]).length;
    save.difficultyClears=Object.fromEntries(solo.DIFFICULTIES.map(level=>{const required=solo.CHALLENGES.filter(c=>c.difficulty===level&&c.countsForCompletion!==false);return [level,required.length>0&&required.every(c=>save.firstClears[c.id])];}));
    stats.difficultyWins=stats.difficultyWins||{};if(won)inc(stats.difficultyWins,known.difficulty);
    const logs=Array.isArray(battle.log)?battle.log:[],own=logs.filter(e=>e.side==='player');
    inc(stats,'attacks',own.filter(e=>e.type==='attack'||e.type==='attackFailed').length);
    inc(stats,'knockouts',logs.filter(e=>e.type==='ko'&&e.side==='opponent').length);
    inc(stats,'energyAttached',own.filter(e=>e.type==='attach').length+logs.filter(e=>e.type==='effectEnergy').reduce((n,e)=>n+num(e.attachedBySide?e.attachedBySide.player:e.side==='player'?e.totalAmount??e.amount:0),0));
    inc(stats,'trainersPlayed',own.filter(e=>e.type==='trainer').length);
    inc(stats,'evolutions',own.filter(e=>e.type==='evolve').length);
    inc(stats,'statusesApplied',own.reduce((n,e)=>n+enemyStatusCount(e),0));
    const types=battle.sides?.player?.energyTypes||battle.deckMetadata?.energyTypes||[],cards=battle.playerDeck||[];
    const key=battle.deckMetadata?.id||deckKey(cards,types),usage=save.deckUsage=save.deckUsage||{};
    const deck=usage[key]=usage[key]||{id:key,name:battle.deckMetadata?.name||'Pocket Deck',matches:0,wins:0,energyTypes:types.slice()};
    if(battle.deckMetadata?.name)deck.name=battle.deckMetadata.name;inc(deck,'matches');if(won)inc(deck,'wins');
    const favorite=Object.values(usage).sort((a,b)=>b.matches-a.matches||a.id.localeCompare(b.id))[0];stats.favoriteDeck=favorite?{id:favorite.id,name:favorite.name,matches:favorite.matches}:null;
    // Keep summaries bounded even when many temporary player deck configurations are used.
    if(Object.keys(usage).length>100){const keep=new Set(Object.values(usage).sort((a,b)=>b.matches-a.matches).slice(0,99).map(d=>d.id));keep.add(key);for(const id of Object.keys(usage))if(!keep.has(id))delete usage[id];}
    stats.archetypeWins=stats.archetypeWins||{};
    if(won){
      for(const type of winningArchetypes(logs))inc(stats.archetypeWins,type);
      const dual=own.some(e=>e.type==='attack'&&(data.cardById(e.cardId)?.types||[]).length>1);if(dual)inc(stats,'dualTypeWins');
      if(cards.map(data.cardById).filter(c=>c?.kind==='pokemon'&&c.stage!=='Basic').length>=4&&own.some(e=>e.type==='evolve'))inc(stats,'evolutionDeckWins');
      if(own.some(e=>enemyStatusCount(e)>0))inc(stats,'statusWins');
      if(battle.sides?.opponent&&num(battle.sides.opponent.points)===0)inc(stats,'flawlessWins');
    }
    // Only an identified, genuinely owned, completed Random Battle can pay replay rewards.
    // Existing named first-clear and practice contracts are unchanged.
    const ownedReplay=won&&known.randomPool&&battle.battleId&&num(battle.issuedAt)>0&&battle.challengeId===known.id&&battle.format==='pocket'&&battle.deckMetadata?.id&&Array.isArray(battle.playerDeck)&&battle.playerDeck.every(id=>data.cardById(id)?.battleEnabled&&!data.cardById(id)?.loaner)&&decks.validateDeck(battle.playerDeck,data.projectOwnedCards(state.cards)).ok;
    const reward=firstClear?{coins:Math.min(500,num(known.firstClear.coins)),dust:Math.min(250,num(known.firstClear.dust))}:ownedReplay?repeatReward(state,known):zero();
    state.profile=state.profile&&typeof state.profile==='object'?state.profile:{};state.profile.coins=num(state.profile.coins)+reward.coins;state.profile.dust=num(state.profile.dust)+reward.dust;
    if(battle.battleId){
      ledger.push({id:battle.battleId,issuedAt:num(battle.issuedAt)});ledger.sort((a,b)=>a.issuedAt-b.issuedAt);
      const removed=ledger.splice(0,Math.max(0,ledger.length-LEDGER_LIMIT));save.recordedBefore=Math.max(num(save.recordedBefore),...removed.map(r=>r.issuedAt));save.recordedBattles=ledger;
    }
    battle._luckyDexRecorded=true;
    return {alreadyRecorded:false,firstClear,reward,challengeRecord:record};
  }
  return {recordResult,LEDGER_LIMIT,SOLO_MASTERY,mastery,masteryClaim,repeatReward,POCKET_CUPS,cupFormat,cupAllowed,cupDeckCheck,cupView,cupWins,cupReward,enterCup,beginCupRound,settleCupRound,abandonCup};
});
