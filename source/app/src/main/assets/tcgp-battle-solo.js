(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./tcgp-battle-core.js'),require('./tcgp-battle-data.js'),require('./tcgp-battle-decks.js'),require('./tcgp-deck-workspace.js'));
  else root.LuckyDexTCGPBattleSolo=factory(root.LuckyDexTCGPBattleCore,root.LuckyDexTCGPBattleData,root.LuckyDexTCGPBattleDecks,root.LuckyDexTCGPDeckWorkspace);
})(typeof globalThis!=='undefined'?globalThis:this,function(core,data,decks,workspace){
  'use strict';
  const DIFFICULTIES=['Beginner','Intermediate','Advanced','Expert'];
  const officialRecipes=workspace.OFFICIAL_RECIPES||[];
  const officialIvysaur=officialRecipes.find(r=>r.id==='official-genetic-apex-beginner-ivysaur');
  const CHALLENGES=[{id:'genetic-apex-beginner-ivysaur',recipeId:officialIvysaur?.id||null,source:'Official',expansion:'Genetic Apex',difficulty:'Beginner',name:'Ivysaur Deck',description:'Build a Grass bench and evolve Ivysaur.',energyType:'Grass',energyTypes:['Grass'],deck:(officialIvysaur?.cards||data.BEGINNER_IVYSAUR_DECK).slice(),firstClear:{coins:100,dust:50},repeat:{coins:0,dust:0},countsForCompletion:true}];
  const recipeGroups=[['fire-pressure','water-sleep','lightning-bench'],['grass-swarm','fighting-evolution','darkness-poison','psychic-punish'],['metal-acceleration','dragon-dual','charizard-ex','sleep-control'],['blastoise-ex','venusaur-ex','dual-mega','greninja-mega','darkrai-weavile']];
  recipeGroups.forEach((ids,level)=>ids.forEach(id=>{
    const recipe=workspace.LOCAL_RECIPES.find(r=>r.id===id);if(!recipe)throw new Error('Missing Solo deck recipe: '+id);
    const valid=decks.validateLoanerDeck(recipe.cards,recipe.energyTypes);
    if(!valid.ok||!valid.energyValid||valid.unpowerable.length||valid.missingEnergyTypes.length||valid.warnings.some(w=>w.code==='orphan'))throw new Error('Invalid Solo deck recipe: '+id);
    CHALLENGES.push({id:'luckydex-'+DIFFICULTIES[level].toLowerCase()+'-'+id,recipeId:id,source:'LuckyDex',expansion:'LuckyDex Solo',difficulty:DIFFICULTIES[level],name:recipe.name,description:recipe.description,energyType:recipe.energyTypes[0],energyTypes:recipe.energyTypes.slice(),deck:recipe.cards.slice(),firstClear:{coins:100+level*50,dust:50+level*25},repeat:{coins:0,dust:0},countsForCompletion:true});
  }));
  function validOfficial(recipe){const valid=decks.validateLoanerDeck(recipe.cards,recipe.energyTypes);return valid.ok&&valid.energyValid&&!valid.unpowerable.length&&!valid.missingEnergyTypes.length&&!valid.warnings.some(w=>w.code==='orphan');}
  for(const recipe of officialRecipes){
    if(!validOfficial(recipe))throw new Error('Invalid official Solo deck recipe: '+recipe.id);
    if(recipe.id==='official-genetic-apex-beginner-ivysaur')continue;
    CHALLENGES.push({id:'solo-'+recipe.id,recipeId:recipe.id,source:'Official',expansion:recipe.expansion,difficulty:recipe.difficulty,name:recipe.name,description:recipe.description,energyType:recipe.energyTypes[0],energyTypes:recipe.energyTypes.slice(),deck:recipe.cards.slice(),firstClear:{coins:100+DIFFICULTIES.indexOf(recipe.difficulty)*50,dust:50+DIFFICULTIES.indexOf(recipe.difficulty)*25},repeat:{coins:0,dust:0},countsForCompletion:true});
  }
  for(const difficulty of DIFFICULTIES){
    const pool=officialRecipes.filter(r=>r.difficulty===difficulty&&validOfficial(r));
    if(pool.length<2)throw new Error('Random Solo needs at least two official decks for '+difficulty);
    CHALLENGES.push({id:'random-'+difficulty.toLowerCase(),source:'Official',expansion:'Official Solo pool',difficulty,name:'Random Battle',description:`Face one of ${pool.length} validated official ${difficulty} decks, chosen each battle.`,energyTypes:[],deck:[],randomPool:true,repeatable:true,countsForCompletion:false,firstClear:{coins:0,dust:0},repeat:{coins:0,dust:0}});
  }
  const CPU_CARD_POOL=data.CARDS.filter(c=>c.battleEnabled&&!c.loaner&&c.kind!=='energy')
    .map(c=>({gameplayId:c.id,quantity:2,battleEnabled:true}));
  // Difficulty is a hard roster constraint, independent of artwork rarity or stage.
  // In Pocket a Mega ex awards three points, including Basic Mega Pokémon.
  function allowedForDifficulty(card,difficulty){
    if(!DIFFICULTIES.includes(difficulty)||!card?.battleEnabled)return false;
    if(card.kind==='trainer')return true;
    if(card.kind!=='pokemon')return false;
    if(difficulty==='Beginner')return (card.points||1)===1&&!/\bex$/i.test(card.name)&&!/^Mega\s/i.test(card.name);
    if(difficulty==='Intermediate')return (card.points||1)<=2&&!/^Mega\s/i.test(card.name);
    return true;
  }
  function deckMatchesDifficulty(cards,difficulty,basicOnly=false){
    return Array.isArray(cards)&&cards.length===20&&cards.every(id=>{const c=data.cardById(id);return allowedForDifficulty(c,difficulty)&&(!basicOnly||c.kind!=='pokemon'||c.stage==='Basic');});
  }
  function buildGeneratedOpponent(difficulty,options={},rows=CPU_CARD_POOL){
    if(!DIFFICULTIES.includes(difficulty))return {ok:false,error:'Unknown Pocket opponent difficulty.'};
    const rank=Math.max(0,Math.min(4,Number(options.cpuRarityFocus)||0));
    const basicOnly=options.cpuBasicOnly===true,theme=decks.THEMES.some(t=>t.id===options.cpuTheme)?options.cpuTheme:'any';
    const eligible=rows.filter(row=>allowedForDifficulty(data.cardById(row.gameplayId),difficulty));
    // Beginner tries a Basic-only pool first, but may use ordinary evolution
    // lines if the explicit rarity/theme is incompatible. Never relax the tier
    // or an explicit Basic-only selection, including on scarcity fallbacks.
    // Increasing the comparison budget changes deck construction, not tactical AI.
    const opponentAnchorLimit=[1,2,3,8][DIFFICULTIES.indexOf(difficulty)];
    const attempts=basicOnly?[true]:difficulty==='Beginner'?[true,false]:[false];
    for(const basics of attempts){
      const pool=basics?eligible.filter(row=>{const c=data.cardById(row.gameplayId);return c.kind!=='pokemon'||c.stage==='Basic';}):eligible;
      const result=decks.buildQuickDeck(pool,{style:'random',opponentAnchorLimit,rarityFocus:rank,basicOnly:basics,theme,randomSeed:Number.isFinite(Number(options.seed))?Number(options.seed):Date.now()});
      if(!result?.ok||!deckMatchesDifficulty(result.cards,difficulty,basics))continue;
      const valid=decks.validateLoanerDeck(result.cards,result.energyTypes);
      if(!valid.ok||!valid.energyValid||valid.unpowerable.length||valid.missingEnergyTypes.length||valid.warnings.some(w=>w.code==='orphan'))continue;
      return {...result,deckDifficulty:difficulty};
    }
    return {ok:false,error:`No valid ${difficulty} Pocket CPU deck matches those filters. Try another rarity or strategy, disable Basic-only, or choose a higher difficulty.`};
  }
  function customRandomOpponent(options,difficulty){
    const rank=Math.max(0,Math.min(4,Number(options.cpuRarityFocus)||0));
    const basicOnly=options.cpuBasicOnly===true,theme=decks.THEMES.some(t=>t.id===options.cpuTheme)?options.cpuTheme:'any';
    if(!options.generateOpponent&&!rank&&!basicOnly&&theme==='any')return null;
    const result=buildGeneratedOpponent(difficulty,options);
    if(!result.ok)throw new Error(result.error);
    return result;
  }
  function randomRecipeFor(difficulty,seed){const pool=officialRecipes.filter(r=>r.difficulty===difficulty&&validOfficial(r));if(!pool.length)return null;const n=((((Number(seed)||0)>>>0)*1664525+1013904223)>>>0);return pool[n%pool.length];}
  function challengeById(id){return CHALLENGES.find(c=>c.id===id)||null;}
  function difficultyProgress(difficulty,state){
    const challenges=CHALLENGES.filter(c=>c.difficulty===difficulty&&c.countsForCompletion!==false),clears=state?.tcgpBattle?.firstClears||{};
    return {cleared:challenges.filter(c=>clears[c.id]).length,total:challenges.length};
  }
  function isUnlocked(challenge,state){
    const c=typeof challenge==='string'?challengeById(challenge):challenge;if(!c)return false;
    const level=DIFFICULTIES.indexOf(c.difficulty);return level===0||level>0&&difficultyProgress(DIFFICULTIES[level-1],state).cleared>=2;
  }
  function getChallengeProgress(challenge,state){const id=typeof challenge==='string'?challenge:challenge.id;return {cleared:!!state?.tcgpBattle?.firstClears?.[id],wins:0,losses:0,draws:0,...state?.tcgpBattle?.challengeRecords?.[id],unlocked:isUnlocked(challenge,state)};}
  function defaultFirstSide(seed){return ((((Number(seed)||0)>>>0)*1664525+1013904223)>>>0)%2===0?'player':'opponent';}
  let lastIssued=0;
  function createBattle(options){
    const opts=options||{},challenge=challengeById(opts.challengeId||CHALLENGES[0].id);if(!challenge)throw new Error('Unknown Pocket Solo challenge.');
    const testMode=opts.testMode===true,override=testMode&&Array.isArray(opts.opponentDeck),generatedOpponent=challenge.randomPool&&!override?customRandomOpponent(opts,challenge.difficulty):null,opponentRecipe=challenge.randomPool&&!override&&!generatedOpponent?randomRecipeFor(challenge.difficulty,opts.seed):null;
    if(challenge.randomPool&&!override&&!opponentRecipe&&!generatedOpponent)throw new Error('No valid official Random Battle deck for '+challenge.difficulty+'.');
    const cpuDeck=testMode&&Array.isArray(opts.opponentDeck)?opts.opponentDeck.slice():(generatedOpponent?generatedOpponent.cards.slice():opponentRecipe?opponentRecipe.cards.slice():challenge.deck.slice());
    const cpuEnergy=testMode&&Array.isArray(opts.opponentDeck)?(opts.opponentEnergyTypes||decks.analyzeDeck(cpuDeck).recommendedEnergyTypes):(generatedOpponent?generatedOpponent.energyTypes.slice():opponentRecipe?opponentRecipe.energyTypes.slice():challenge.energyTypes);
    if(generatedOpponent&&(generatedOpponent.deckDifficulty!==challenge.difficulty||!deckMatchesDifficulty(cpuDeck,challenge.difficulty,opts.cpuBasicOnly===true)))throw new Error('Generated Pocket opponent does not match the requested difficulty.');
    const valid=decks.validateLoanerDeck(cpuDeck,cpuEnergy);
    if(!valid.ok||!valid.energyValid||valid.unpowerable.length||valid.missingEnergyTypes.length||valid.warnings.some(w=>w.code==='orphan'))throw new Error('CPU deck has illegal cards, incomplete evolution lines or incompatible Energy.');
    const playerDeck=Array.isArray(opts.playerDeck)?opts.playerDeck.slice():data.BEGINNER_IVYSAUR_DECK.slice();
    const battle=core.createBattle({playerDeck,opponentDeck:cpuDeck,seed:opts.seed,firstSide:opts.firstSide||defaultFirstSide(opts.seed),playerEnergyType:opts.playerEnergyType,playerEnergyTypes:opts.playerEnergyTypes,opponentEnergyType:cpuEnergy[0],opponentEnergyTypes:cpuEnergy,manualPlayerSetup:!!opts.manualPlayerSetup});
    const issuedAt=lastIssued=Math.max(Date.now(),lastIssued+1);
    return Object.assign(battle,{challengeId:challenge.id,difficulty:challenge.difficulty,battleId:'solo:'+issuedAt+':'+Math.random().toString(36).slice(2,10),issuedAt,testMode,playerDeck,opponentDeck:cpuDeck,opponentRecipeId:opponentRecipe?.id||challenge.recipeId||null,opponentDeckDifficulty:generatedOpponent?.deckDifficulty||null,opponentTacticalDifficulty:challenge.randomPool&&!override?'Expert':null,opponentRecipeName:generatedOpponent?.strategy||opponentRecipe?.name||challenge.name,deckMetadata:{id:opts.playerDeckId||null,name:opts.playerDeckName||null,energyTypes:battle.sides.player.energyTypes.slice()}});
  }
  function createCupBattle(run,opponent,seed){
    const valid=decks.validateLoanerDeck(opponent.cards,opponent.energyTypes);
    if(!valid.ok||!valid.energyValid||valid.unpowerable.length||valid.missingEnergyTypes.length||valid.warnings.some(w=>w.code==='orphan'))throw Error('Invalid Pocket Cup opponent.');
    const battle=core.createBattle({playerDeck:run.deck.cards.slice(),opponentDeck:opponent.cards.slice(),seed,firstSide:defaultFirstSide(seed),playerEnergyTypes:run.deck.energyTypes.slice(),opponentEnergyTypes:opponent.energyTypes.slice(),manualPlayerSetup:true});
    return Object.assign(battle,{battleId:run.id+':'+run.round+':'+run.attempt,issuedAt:Date.now(),testMode:false,playerDeck:run.deck.cards.slice(),opponentDeck:opponent.cards.slice(),difficulty:opponent.difficulty,opponentTacticalDifficulty:opponent.difficulty,deckMetadata:{id:run.deck.id,name:run.deck.name,energyTypes:run.deck.energyTypes.slice()},pocketCup:{runId:run.id,round:run.round,attempt:run.attempt}});
  }
  return {DIFFICULTIES,CHALLENGES,challengeById,difficultyProgress,isUnlocked,getChallengeProgress,allowedForDifficulty,deckMatchesDifficulty,buildGeneratedOpponent,createBattle,createCupBattle};
});
