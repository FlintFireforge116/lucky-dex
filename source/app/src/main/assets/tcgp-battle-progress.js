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
  function recordResult(state,battle,challenge){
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
  return {recordResult,LEDGER_LIMIT,SOLO_MASTERY,mastery,masteryClaim,repeatReward};
});
