(function(root,factory){
  let deps={
    layout:root&&root.LuckyDexTCGPBattleLayout,
    data:root&&root.LuckyDexTCGPBattleData,
    decks:root&&root.LuckyDexTCGPBattleDecks,
    core:root&&root.LuckyDexTCGPBattleCore,
    ai:root&&root.LuckyDexTCGPBattleAI,
    solo:root&&root.LuckyDexTCGPBattleSolo,
    progress:root&&root.LuckyDexTCGPBattleProgress,
    workspace:root&&root.LuckyDexTCGPDeckWorkspace,
    labDecks:root&&root.LuckyDexTCGTestLabDecks,
    classicDecks:root&&root.LuckyDexClassicTCGDecks,classicOpponents:root&&root.LuckyDexClassicTCGOpponents,effects:root&&root.LuckyDexTCGPBattleEffects,
    cosmetics:root&&root.LuckyDexCosmeticsV0413,
    uiAssets:root&&root.LuckyDexTCGPUIAssets
  };
  if(typeof module==='object'&&module.exports){
    deps={
      layout:require('./tcgp-battle-layout.js'),data:require('./tcgp-battle-data.js'),decks:require('./tcgp-battle-decks.js'),core:require('./tcgp-battle-core.js'),
      ai:require('./tcgp-battle-ai.js'),solo:require('./tcgp-battle-solo.js'),progress:require('./tcgp-battle-progress.js'),workspace:require('./tcgp-deck-workspace.js'),labDecks:require('./tcg-test-lab-decks.js'),classicDecks:require('./tcg-classic-decks.js'),classicOpponents:require('./tcg-classic-opponents.js'),effects:require('./tcgp-battle-effects.js'),
      cosmetics:require('./cosmetics-core-v0413.js'),uiAssets:require('./tcgp-ui-assets.js')
    };
    module.exports=factory(null,deps);
  }else if(root){
    root.LuckyDexTCGPBattleUI=factory(root,deps);
  }
})(typeof globalThis!=='undefined'?globalThis:this,function(root,deps){
  'use strict';
  const {layout,data,decks,core,ai,solo,progress,classicDecks,classicOpponents,effects,cosmetics,uiAssets,labDecks}=deps;
  const tournamentBridge=root?.LuckyDexClassicTournamentBattle||(typeof module==='object'&&module.exports?require('./tcg-classic-tournament-battle.js'):null);
  const tournaments=root?.LuckyDexClassicTCGTournaments||(typeof module==='object'&&module.exports?require('./tcg-classic-tournaments.js'):null);
  const tournamentRules=root?.LuckyDexClassicTCGRulesets||(typeof module==='object'&&module.exports?require('./tcg-classic-rulesets.js'):null);
  let tournamentState=null,tournamentTicket=null,tournamentSaveError=null,tournamentSavePending=false,tournamentContextKey=null;
  let cupStep=1,cupCategory='standard',cupSelection={preset:'none',deck:null,type:null,formatId:'classic',expansions:null},cupPreview=null,cupError=null,mysterySerial=0,mysteryBusy=false,mysteryProgress='';
  const setPicker=root?.LuckyDexClassicSetPicker||(typeof module==='object'&&module.exports?require('./tcg-classic-set-picker.js'):null);
  const energyIconHtml=(type,options)=>uiAssets?.energyIconHtml?.(type,options)||`<span class="tcgp-energy-icon" data-energy="${esc(type)}"><i>${esc(String(type||'?').slice(0,1))}</i></span>`;

  const CHALLENGE_ID='genetic-apex-beginner-ivysaur';
  let selectedChallengeId=CHALLENGE_ID,selectedDifficulty='Beginner',currentDeckAppearance=null;
  const PRINT_ART_BY_ID=new Map((data.PRINTS||[]).map(print=>[String(print.id).toUpperCase(),print]));
  let cancelGesture=null;
  let screen='home',battleFormat='pocket',currentPlayerEnergyTypes=[],classicDraft=null,classicSearch='',currentClassicOpponent=null;
  const recentClassicOpponentTypes=[];
  // Virtual birthdays require no personal information. Test Lab overrides are match-only.
  let classicBirthday={player:false,opponent:false};
  function birthdayMatchOptions(){return {playerBirthday:false,playerBirthdayVirtual:true,opponentBirthday:false,opponentBirthdayVirtual:true};}
  function birthdaySettingsHtml(){return `<details class="tcgp-battle-panel"><summary>Birthday Pikachu · Virtual birthday</summary><p>Flip to see if it is your birthday. On heads, flip again for 50 bonus damage and a confetti celebration. No birthday information is needed.</p>${sandboxMode?`<p>Test Lab override (next match only)</p><div class="tcgp-classic-match-chips"><button type="button" data-tcgp-action="classic-birthday" data-id="player" aria-pressed="${classicBirthday.player}">My birthday</button><button type="button" data-tcgp-action="classic-birthday" data-id="opponent" aria-pressed="${classicBirthday.opponent}">CPU birthday</button></div>`:''}</details>`;}
  // The simplified Test Lab uses ordinary deck builders and battles. Its
  // ownership catalogue is temporary, but deck libraries persist separately.
  // Normal owned decks, match history and player progression remain untouched.
  let sandboxMode=false;
  const sandboxState={cards:{},tcgpBattle:{decks:[],activeDeckId:null},tcgClassicBattle:{decks:[],activeDeckId:null}};
  let sandboxPocketRows=null,sandboxClassicRows=null;
  function workingState(){return sandboxMode?sandboxState:(root?.state||{});}
  function enterSandbox(){labDecks.restore(root?.state,sandboxState);sandboxMode=true;resetCupContext();}
  function sandboxPocketCards(){if(!sandboxPocketRows)sandboxPocketRows=data.CARDS.filter(c=>c&&c.kind!=='energy'&&c.battleEnabled&&!c.loaner).map(c=>({gameplayId:c.id,name:c.name,card:c,quantity:2,battleEnabled:true,variants:[]}));return sandboxPocketRows;}
  function sandboxClassicCards(){if(!sandboxClassicRows)sandboxClassicRows=(root.LuckyDexClassicTCGBattleData?.CARDS||[]).filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,name:c.name,card:c,quantity:4,battleEnabled:true,variants:[]}));return sandboxClassicRows;}
  function sandboxBanner(){return `<div class="tcgp-hub-mode${sandboxMode?' is-lab':''}"><div><strong>${sandboxMode?'Test Lab':'Owned collection'}</strong><small>${sandboxMode?'All cards · no rewards · decks save separately from normal play':'Your cards · normal progression'}</small></div><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="${sandboxMode?'exit-sandbox':'open-sandbox'}">${sandboxMode?'Exit lab':'Test Lab'}</button></div>`;}


  // One authoritative CPU expansion list: do not hide newly imported sets in the battle UI.
  const CLASSIC_SETS=classicOpponents.SETS.slice();
  let opponentSetUI={search:'',sort:'release',selectedOnly:false};
  const CLASSIC_TYPES=['random',...classicOpponents.TYPES];
  const AI_LEVELS=['Beginner','Intermediate','Advanced','Expert'];
  function classicOpponentConfig(){
    const cfg=workingState()?.tcgClassicBattle||{};
    const sets=Array.isArray(cfg.opponentSets)?CLASSIC_SETS.filter(s=>cfg.opponentSets.includes(s)):CLASSIC_SETS.slice();
    return {sets,type:CLASSIC_TYPES.includes(cfg.opponentType)?cfg.opponentType:'random',difficulty:AI_LEVELS.includes(cfg.opponentDifficulty)?cfg.opponentDifficulty:'Beginner',rarityFocus:classicOpponents&&['any','common','uncommon','rare','ultra'].includes(cfg.opponentRarityFocus)?cfg.opponentRarityFocus:'any',basicOnly:cfg.opponentBasicOnly===true,theme:classicOpponents.THEMES.some(t=>t.id===cfg.opponentTheme)?cfg.opponentTheme:'any'};
  }
  function classicOpponentPickerHtml(){
    const cfg=classicOpponentConfig();
    const pools=setPicker.html({ids:CLASSIC_SETS,selected:cfg.sets,mode:'opponent',title:'Allowed opponent expansions',state:opponentSetUI});
    const types=CLASSIC_TYPES.map(t=>`<button type="button" data-tcgp-action="classic-opponent-type" data-id="${t}" aria-pressed="${cfg.type===t}">${t==='random'?'🎲 Random':t}</button>`).join('');
    const rarities=[['any','Any'],['common','Common'],['uncommon','Uncommon'],['rare','Rare / Holo'],['ultra','Ultra · V/ex/VMAX']].map(([id,label])=>`<button type="button" data-tcgp-action="classic-opponent-rarity" data-id="${id}" aria-pressed="${cfg.rarityFocus===id}">${label}</button>`).join('');
    const themes=classicOpponents.THEMES.map(t=>`<button type="button" data-tcgp-action="classic-opponent-theme" data-id="${t.id}" aria-pressed="${cfg.theme===t.id}">${t.label}</button>`).join('');
    const basicOnly=`<button type="button" data-tcgp-action="classic-opponent-basic" aria-pressed="${cfg.basicOnly}">Basic Pokémon only</button>`;
    const levels=AI_LEVELS.map(level=>`<button type="button" data-tcgp-action="classic-opponent-difficulty" data-id="${level}" aria-pressed="${cfg.difficulty===level}">${level}</button>`).join('');
    return `<section class="tcgp-classic-match-settings" aria-label="Random opponent settings"><h3>Opponent setup</h3><p>Choose the opponent's deck and CPU intelligence for your next random battle.</p><div class="tcgp-classic-choice-label">Opponent archetype</div><div class="tcgp-classic-match-chips">${types}</div><div class="tcgp-classic-choice-label">Opponent difficulty</div><div class="tcgp-classic-match-chips">${levels}</div><small>Beginner and Intermediate use single-Prize Pokémon. Advanced and Expert can use the full eligible pool. CPU planning: Beginner direct · Intermediate own turn · Advanced up to 3 turns · Expert up to 5 turns.</small><details class="tcgp-hub-fold"><summary data-hub-set-count>Allowed expansions · ${cfg.sets.length}/${CLASSIC_SETS.length}</summary>${pools}</details><details class="tcgp-hub-fold"><summary>Advanced deck filters</summary><div class="tcgp-classic-choice-label">CPU Pokémon rarity focus</div><div class="tcgp-classic-match-chips">${rarities}${basicOnly}</div><small>Prefers the chosen rarity; pre-evolutions and Trainer support are allowed when needed. Basic-only produces unevolved opponents.</small><div class="tcgp-classic-choice-label">CPU deck strategy</div><div class="tcgp-classic-match-chips">${themes}</div></details><p class="tcgp-hub-hint">${sandboxMode?'Difficulty controls deck strength and tactics. Lab tools can override tactics for testing.':'Difficulty controls both deck strength and tactics.'}</p></section>`;
  }
  function refreshOpponentControls(){
    const panel=el('tcgpBattleContent')?.querySelector('.tcgp-classic-match-settings');if(!panel)return;
    const cfg=classicOpponentConfig();setPicker.refresh(panel.querySelector('.tcg-set-selector'),cfg.sets,opponentSetUI);const summary=panel.querySelector('[data-hub-set-count]');if(summary)summary.textContent=`Allowed expansions · ${cfg.sets.length}/${CLASSIC_SETS.length}`;
    const selectedByAction={'classic-opponent-type':cfg.type,'classic-opponent-difficulty':cfg.difficulty,'classic-opponent-rarity':cfg.rarityFocus,'classic-opponent-theme':cfg.theme};
    panel.querySelectorAll('[data-tcgp-action]').forEach(button=>{const action=button.dataset.tcgpAction;
      if(Object.hasOwn(selectedByAction,action))button.setAttribute('aria-pressed',String(button.dataset.id===selectedByAction[action]));
      if(action==='classic-opponent-basic')button.setAttribute('aria-pressed',String(cfg.basicOnly));
    });
  }
  let stadiumFacingSelection=-1;
  let currentBattle=null,currentChallenge=null,currentPractice=false,currentClassic=false,currentPlayerDeck=null,resultInfo=null,cpuPending=false,cpuTimer=null,cpuActions=0,battleActionCache=[],battleInspect=null,battleOverlay=null,battleContextActionIndices=[],battlePokemonActionSpec=null,battleHandIndex=-1,battleDiscardSide='player',handDragSuppressUntil=0,battleEvent='',battleEventSide=null,battleEventCardId=null,battleEventKind=null,battleChoiceSelectionIndex=-1,battleChoiceBoardFilter=null,battlePresentationBusy=false,battlePresentationTimers=[],battlePresentationDone=null,battlePresentationSerial=0,battlePrizePresentationHeld=false,battleHandReveal=null;

  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const el=id=>root&&root.document?root.document.getElementById(id):null;
  const saveNow=()=>{try{if(sandboxMode)labDecks.persist(root?.state,sandboxState);if(root&&typeof root.save==='function')root.save();}catch(error){console.error('[TCGP Battle] save failed',error);}};
  const toast=msg=>{try{if(root&&typeof root.showToast==='function')root.showToast(msg,2400);}catch(_){}};
  let battleEventTimer=null,battleEventSerial=0;
  function clearBattleEvent(){clearTimeout(battleEventTimer);battleEventTimer=null;battleEvent='';battleEventSide=null;battleEventCardId=null;battleEventKind=null;battleEventSerial++;}
  function cpuActionCardId(action,entries){
    if(!action)return null;
    const log=[...(entries||[])].reverse().find(e=>e.type==='trainer'||e.type==='evolve'||e.type==='attack'||e.type==='ability'||e.type==='attachSpecial'||e.type==='bench'||e.type==='promote');
    const cardId=action.type==='trainer'||action.type==='evolve'||action.type==='attachSpecial'||action.type==='bench'||action.type==='legendBench'||action.type==='vUnionBench'||action.type==='setupActive'||action.type==='setupBench'?action.cardId:
      action.type==='attack'?action.attackCardId||log?.cardId||currentBattle?.sides?.opponent?.active?.cardId:
      action.type==='ability'?log?.cardId||currentBattle?.sides?.opponent?.active?.cardId:
      action.type==='effectChoice'?action.choiceCardId||log?.cardId:
      log?.cardId;
    return cardId&&data.cardById(cardId)?cardId:null;
  }
  function setBattleEvent(message,side=null,action=null,entries=[]){
    clearBattleEvent();battleEvent=message;battleEventSide=side;battleEventCardId=side==='opponent'?cpuActionCardId(action,entries):null;battleEventKind=action?.type||null;
    const serial=battleEventSerial;battleEventTimer=setTimeout(()=>{if(serial!==battleEventSerial)return;battleEvent='';battleEventSide=null;battleEventCardId=null;battleEventKind=null;battleEventTimer=null;const host=el('tcgpBattleContent');const report=host?.querySelector('.tcgp-live-action-event');if(report?.classList.contains('tcgp-live-turn-hint')){const guide=battleTurnGuide(currentBattle,battleActionCache,{pending:cpuPending,busy:battlePresentationBusy});if(guide){report.classList.remove('tcgp-live-action-event','is-cpu','is-player');report.textContent=guide.hint;report.title=guide.hint;}else report.remove();}else report?.remove();host?.querySelector('.tcgp-live-mid')?.classList.remove('is-reporting');host?.querySelector('.tcgp-live-cpu-card-reveal')?.remove();},3500);
  }

  // One synchronous battlefield render owns this cache. Never retain collection
  // rows or artwork decisions across renders, imports, or deck changes.
  let battleArtPass=null;
  function withBattleArtPass(render){
    const previous=battleArtPass;battleArtPass={urls:new Map(),rows:null,exact:null,canonical:null,owned:null};
    try{return render();}finally{battleArtPass=previous;}
  }
  function battleArtRows(){
    if(!battleArtPass)return Object.values(root?.state?.cards||{});
    return battleArtPass.rows||(battleArtPass.rows=Object.values(root?.state?.cards||{}));
  }
  function exactBattleArtRow(id){
    const key=String(id||'').toUpperCase();
    if(!battleArtPass)return battleArtRows().find(row=>String(row?.id||'').toUpperCase()===key);
    if(!battleArtPass.exact){const index=new Map();for(const row of battleArtRows()){const k=String(row?.id||'').toUpperCase();if(!index.has(k))index.set(k,row);}battleArtPass.exact=index;}
    return battleArtPass.exact.get(key);
  }
  function canonicalBattleArtRow(id){
    if(!id)return undefined;
    if(!battleArtPass)return battleArtRows().find(row=>data.gameplayIdForOwned(row)===id&&(row.image||row.imageUrl));
    if(!battleArtPass.canonical){const index=new Map();for(const row of battleArtRows()){if(!row?.image&&!row?.imageUrl)continue;const k=data.gameplayIdForOwned(row);if(k&&!index.has(k))index.set(k,row);}battleArtPass.canonical=index;}
    return battleArtPass.canonical.get(id);
  }
  function cardArtUrl(cardId,sideName){
    if(!battleArtPass)return resolveCardArtUrl(cardId,sideName);
    const key=JSON.stringify([cardId,sideName]);if(battleArtPass.urls.has(key))return battleArtPass.urls.get(key);
    const url=resolveCardArtUrl(cardId,sideName);battleArtPass.urls.set(key,url);return url;
  }
  function resolveCardArtUrl(cardId,sideName){
    const gameplay=data.cardById(cardId);
    // SNAP99 has one authoritative bundled image per stable gameplay ID.
    // Do not let stale provisional owned-row art replace the final physical print.
    if(gameplay?.setId==='SNAP99'&&gameplay.image)return gameplay.image;
    if(gameplay?.source==='tcg'){const owned=exactBattleArtRow(gameplay.id||cardId);let image=String(owned?.image||owned?.imageUrl||gameplay.image||'');if(!image&&/^SNAP(?:FLORIO|FOUNJA)-\d{3}$/i.test(gameplay.id)){const key=String(gameplay.id).split('-')[0],num=String(gameplay.id).split('-')[1],library=root?.LuckyDexCardArt;if(library?.isInstalled?.(key))image=library.localPath(key,'cards/'+num+'.webp');}return image;}
    if(sideName==='player'&&currentDeckAppearance&&deps.workspace.selectedPrint){const selected=deps.workspace.selectedPrint(currentDeckAppearance,gameplay?.id||cardId,currentDeckAppearance._ownedRows||(battleArtPass?(battleArtPass.owned||(battleArtPass.owned=ownedRows())):ownedRows()));if(selected&&selected!==cardId)return cardArtUrl(selected);}
    let id=String(cardId||'').toUpperCase();if(id==='BASIC-POKE-BALL')id='P-A-005';const match=/^([A-Z0-9]+(?:-[A-Z])?)-(\d+)$/.exec(id);
    if(!match||match[1]==='BASIC')return'';
    const canonical=gameplay?.id;
    const owned=exactBattleArtRow(id)||canonicalBattleArtRow(canonical);
    const image=owned?.image||owned?.imageUrl;if(typeof image==='string'&&image)return image;
    const print=PRINT_ART_BY_ID.get(id.replace(/^P([AB])-/,'P-$1-'));
    if(print?.image)return print.image;
    const set=print?.setId||match[1].replace(/^([ABC]\d+)([A-Z])$/,(_,base,suffix)=>base+suffix.toLowerCase()),number=String(Number(match[2])).padStart(3,'0');
    return `https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/pocket/${set}/${set}_${number}_EN.webp`;
  }
  function sleeveArtPath(sideName){
    const cosmeticsApi=cosmetics||(root&&root.LuckyDexCosmeticsV0413);
    if(!cosmeticsApi)return'';
    const entry=cosmeticsApi.activeSleeve?.(root?.state||{})||cosmeticsApi.registry?.[root?.state?.cosmetics?.activeSleeve]||cosmeticsApi.registry?.['luckydex-default'];
    return String(entry?.artPath||'cosmetics/sleeves/luckydex-default.webp');
  }
  function playmatArtPath(sideName,stateOverride,challengeOverride){
    const cosmeticsApi=cosmetics||(root&&root.LuckyDexCosmeticsV0413),state=stateOverride||root?.state||{};
    if(!cosmeticsApi)return'';
    if(sideName==='player')return String(cosmeticsApi.activePlaymat?.(state)?.artPath||cosmeticsApi.playmatRegistry?.['pocket-eevee']?.artPath||'');
    const mats=(cosmeticsApi.playmatCatalogue||[]).filter(entry=>entry?.artPath);if(!mats.length)return'';
    const seed=String(challengeOverride?.id||currentChallenge?.id||'opponent');let hash=2166136261;
    for(let i=0;i<seed.length;i++){hash^=seed.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return String(mats[Math.abs(hash)%mats.length]?.artPath||mats[0]?.artPath||'');
  }
  function playmatStyle(sideName){const url=playmatArtPath(sideName,root?.state,currentChallenge);return url?`style="--tcgp-mat-image:url('${esc(url)}')"`:'';}
  function cardName(id){return data.cardById(id)?.name||id||'Card';}
  function cardAbilities(card){return card?.abilities?.length?card.abilities:Array.isArray(card?.ability)?card.ability:card?.ability?[card.ability]:[];}
  function slotName(state,side,target,benchIndex){
    if(String(target||'').startsWith('opponent')){side=side==='player'?'opponent':'player';target=target==='opponentBench'?'bench':'active';}
    const s=state?.sides?.[side];
    const slot=target==='active'?s?.active:(core?.benchSlotAt?core.benchSlotAt(s,benchIndex):s?.bench?.[Number(benchIndex)]);
    return cardName(slot?.cardId);
  }
  function targetLabel(action,state,side){
    const target=action.effectTarget||action.target,index=action.effectTarget?action.effectBenchIndex:action.benchIndex;
    return target?` → ${slotName(state,side,target,index)}${String(target).toLowerCase().includes('bench')?` · Bench ${Number(index||0)+1}`:''}`:'';
  }
  // An attack like Clefable's Metronome is chosen through the ATTACK menu,
  // not a later effect-choice sheet.  Show the actual opponent's move, its
  // printed damage/effect and the source card for every copied-attack option.
  function copiedAttackOption(action,state,side){
    if(action?.type!=='attack'||action.choiceAttackIndex==null||!action.choiceCardId)return null;
    const ownActive=state?.sides?.[side]?.active;
    const attack=data.cardById(action.attackCardId||ownActive?.cardId)?.attacks?.[action.attackIndex];
    const findCopy=e=>e?.type==='copyAttack'?e:e?.type==='sequence'?(e.effects||[]).map(findCopy).find(Boolean):null;
    const copyEffect=findCopy(attack?.effect);if(!copyEffect)return null;
    const source=data.cardById(action.choiceCardId),copied=source?.attacks?.[Number(action.choiceAttackIndex)];
    if(!source||!copied)return null;
    const damage=copied.damageText||String(Number(copied.damage||0)||0);
    const text=String(copied.text||'').trim();
    return {source,attack:copied,damage,text,sourceSide:['selfBench','previousEvolution','dragonDiscard'].includes(copyEffect.source)?side:side==='player'?'opponent':'player',originalName:attack?.name||'COPY ATTACK'};
  }
  function copiedAttackLabel(action,state,side){
    const copied=copiedAttackOption(action,state,side);if(!copied)return null;
    const outcome=copied.damage==='0'||!copied.damage?'EFFECT ONLY':`${copied.damage} DMG`;
    const description=copied.text?` · ${copied.text}`:'';
    let nested=action.copiedEffectSelection?JSON.parse(action.copiedEffectSelection):null;
    const chain=[];let move=copied.attack;
    for(let depth=0;depth<4&&move?.effect?.type==='copyAttack'&&nested?.choiceCardId&&nested.copiedEffectSelection;depth++){
      const source=data.cardById(nested.choiceCardId),next=source?.attacks?.[nested.choiceAttackIndex];if(!next)break;
      const position=nested.choiceTarget==='bench'?` (Bench ${Number(nested.choiceBenchIndex)+1})`:nested.choiceTarget==='active'?' (Active)':'';
      chain.push(`COPY ${source.name}${position}: ${next.name}`);move=next;nested=JSON.parse(nested.copiedEffectSelection);
    }
    const target=nested&&(nested.choiceTarget||nested.effectTarget||nested.target),index=nested&&(nested.choiceBenchIndex??nested.effectBenchIndex??nested.benchIndex);
    const aimed=target?`Target ${/bench/i.test(target)?'Bench '+(Number(index)+1):'Active'}${/opponent/i.test(target)?' (opponent)':''}`:'';
    const detail=nested?(action.choiceLabel||nested.choiceLabel||nested.effectSelection||nested.choiceCardId||''):'';
    const suffix=[...chain,aimed,detail].filter(Boolean).join(' · ');
    const donor=action.choiceTarget==='bench'?` (Bench ${Number(action.choiceBenchIndex)+1})`:action.choiceTarget==='active'?' (Active)':'';
    return `${copied.originalName} → COPY ${copied.source.name}${donor}: ${copied.attack.name} (${outcome})${description}${suffix?' · '+suffix:''}`;
  }
  function shouldHoldPrizePresentation(state,logs){
    return state?.pendingChoice?.special==='chooseClassicPrize'&&Array.isArray(logs)&&logs.some(entry=>['coin','attack','attackFailed','benchDamage','status','heal','ko','draw'].includes(entry?.type));
  }
  function releasePrizePresentation(){
    if(!battlePrizePresentationHeld)return;
    battlePrizePresentationHeld=false;
    if(currentBattle&&screen==='battle')renderBattle();
  }
  // Explicit attached Energy metadata takes precedence over the source Pokémon's artwork.
  // For pending board selections, use the board selected by the engine, never hidden zones.
  function energySupplyLabel(provides){
    const parts=Object.entries(provides||{}).filter(([,n])=>Number(n)>0).map(([type,n])=>`${n} ${type}`);
    return parts.length?`Supplies ${parts.join(' + ')} (before other modifiers)`:'Special Energy';
  }
  function retreatPaymentLabel(state,side){
    const plan=core.retreatPaymentPreview(state,side);if(!plan)return '';
    const parts=[...plan.basic.map(x=>`${x.count} × ${x.type} Energy`),...plan.special.map(x=>cardName(x.cardId))];
    return plan.balloon?`Automatic payment: discard ${cardName(plan.balloon)}`:parts.length?`${side==='player'?'Choose payment · suggested':'Automatic payment'}: ${parts.join(', ')}`:'No Energy payment';
  }
  function energyOptionModel(action,state,side){
    const p=state?.pendingChoice||{},e=p.effect||{},owner=p.selectionSide||side,b=state?.sides?.[owner];
    if(!b||action?.type!=='effectChoice'||action.choiceSkip)return null;
    const board=[b.active,...(b.bench||[])].filter(Boolean),position=slot=>slot===b.active?'Active':`Bench ${Number(slot.benchSlot)+1}`;
    // The Fairy Transfer option index refers to this exact shared source list.
    if(e.rule==='xy1:fairyTransfer'&&e.stage==='source'&&action.choiceOption!=null){
      const r=effects.xy1FairyTransferSources(state,owner,data.cardById)[Number(action.choiceOption)];if(!r)return null;
      return attachedEnergyChoiceModel({type:'effectChoice',choiceTarget:r.p===b.active?'active':'bench',choiceBenchIndex:r.p.benchSlot,effectEnergyType:r.kind==='basic'?r.type:undefined,effectSpecialEnergyUid:r.uid}, {...state,pendingChoice:{...p,kind:'energySource'}},side);
    }
    // Explicit destination after a chosen physical source. Show the Energy
    // alongside the destination rather than hiding it behind Pokémon art.
    const moving=e.type==='redistributeEnergy'&&e.remaining&&typeof e.remaining==='object'?{sourceUid:e.remaining.sourceUid,energyType:e.remaining.energyType,energyUid:e.remaining.specialUid}:e.stage==='destination'?{sourceUid:e.sourceUid||p.sourceUid,energyType:e.energyType,energyUid:e.energyUid||e.specialUid}:null;
    if(p.kind==='pokemon'&&moving&&(moving.energyType||moving.energyUid)&&moving.sourceUid){
      const from=board.find(x=>x.uid===moving.sourceUid),to=action.choiceTarget==='active'?b.active:core.benchSlotAt(b,action.choiceBenchIndex);if(!from||!to)return null;
      const ref=from.specialEnergy?.find(r=>r.uid===moving.energyUid),type=moving.energyType;
      if(!ref&&(!type||!Number(from.energy?.[type])))return null;
      const model=attachedEnergyChoiceModel({type:'effectChoice',choiceTarget:from===b.active?'active':'bench',choiceBenchIndex:from.benchSlot,effectEnergyType:ref?undefined:type,effectSpecialEnergyUid:ref?.uid},{...state,pendingChoice:{...p,kind:'energySource'}},side);
      return model?{...model,detail:`${model.detail} → ${position(to)} · ${cardName(to.cardId)}`} :null;
    }
    if(p.kind==='discardCard'&&action.choiceCardId){
      const c=data.cardById(action.choiceCardId);if(c?.kind!=='energy')return null;
      const who=p.discardZone==='opponent'?(p.originSide==='player'?'opponent':'player'):owner,discard=state.sides[who];
      const ledger=action.choiceDiscardIndex==null&&action.effectEnergyType;
      const ref=ledger?null:discard.discard?.[action.choiceDiscardIndex];if(!ledger&&(!ref||ref.cardId!==c.id))return null;
      const same=ledger?[]:discard.discard.filter(r=>r.cardId===c.id),copy=same.length>1?` · copy ${same.indexOf(ref)+1}/${same.length}`:'';
      return {title:c.name+copy,cardId:c.id,art:cardArtUrl(c.id,who),detail:`${who===side?'Your':'Opposing'} discard · ${ledger?`${Number(discard.energyDiscard?.[action.effectEnergyType]||0)} Basic Energy in ledger`:'Physical card'}`,sourceLabel:'DISCARD ENERGY'};
    }
    return null;
  }
  function attachedEnergyChoiceModel(action,state,side){
    if(!action?.effectEnergyType&&!action?.effectSpecialEnergyUid)return null;
    const pending=state?.pendingChoice||{},isChoice=action.type==='effectChoice';
    if(isChoice&&!['energySource','energyTarget'].includes(pending.kind))return null;
    if(!isChoice&&action.type!=='attack')return null;
    const source=[state?.sides?.[side]?.active,...(state?.sides?.[side]?.bench||[])].find(p=>p&&p.uid===action.sourceUid)||state?.sides?.[side]?.active;
    const effect=!isChoice?data.cardById(action.attackCardId||source?.cardId)?.attacks?.[action.attackIndex]?.effect:null;
    if(!isChoice&&!['discardEnergyCard','discardEnergy'].includes(effect?.type))return null;
    let owner=isChoice?(pending.selectionSide||side):side;
    let target=isChoice?action.choiceTarget:(action.effectTarget||action.target),index=isChoice?action.choiceBenchIndex:(action.effectTarget?action.effectBenchIndex:action.benchIndex);
    if(String(target||'').toLowerCase().startsWith('opponent')){owner=side==='player'?'opponent':'player';target=String(target).toLowerCase().includes('bench')?'bench':'active';}
    const board=state?.sides?.[owner];
    let slot=target==='bench'?core.benchSlotAt(board,index):target==='active'?board?.active:null;
    if(!slot&&!isChoice&&action.type==='attack'){
      if(effect?.target==='opponentActive'||effect?.source==='opponentActive'){owner=side==='player'?'opponent':'player';slot=state?.sides?.[owner]?.active;}
      else slot=source;
    }
    if(action.effectSpecialEnergyUid){
      const candidates=[slot,...['player','opponent'].flatMap(w=>[state?.sides?.[w]?.active,...(state?.sides?.[w]?.bench||[])])].filter(Boolean);
      slot=candidates.find(p=>(p.specialEnergy||[]).some(r=>r.uid===action.effectSpecialEnergyUid));
      const ref=slot?.specialEnergy?.find(r=>r.uid===action.effectSpecialEnergyUid),c=data.cardById(ref?.cardId);
      if(!c)return null;
      owner=['player','opponent'].find(w=>[state?.sides?.[w]?.active,...(state?.sides?.[w]?.bench||[])].includes(slot))||owner;
      const same=slot.specialEnergy.filter(r=>r.cardId===ref.cardId),copy=same.length>1?` · copy ${same.indexOf(ref)+1}/${same.length}`:'';
      const position=slot===state?.sides?.[owner]?.active?'Active':`Bench ${Number(slot.benchSlot)+1}`;
      return {title:c.name+copy,cardId:c.id,art:cardArtUrl(c.id,owner),detail:`From ${owner===side?'your':'opposing'} ${position} · ${cardName(slot.cardId)} · ${energySupplyLabel(core.liveSpecialEnergySupply(state,owner,slot,ref))}`,sourceLabel:'SPECIAL ENERGY'};
    }
    const type=action.effectEnergyType,cardId=uiAssets?.energyCardId?.(type),c=data.cardById(cardId),art=c?.image||uiAssets?.energyCardUrl?.(type)||'';
    const position=slot?(slot===state?.sides?.[owner]?.active?'Active':`Bench ${Number(slot.benchSlot)+1}`):'';
    const destination=pending.kind==='energyTarget',count=Number((pending.projectBasicEnergy&&slot?effects.projectedBasicEnergy(state,owner,slot,data.cardById):slot?.energy)?.[type]||0);
    return {title:`${type} Energy`,cardId,art,detail:slot?`${destination?'To':'From'} ${owner===side?'your':'opposing'} ${position} · ${cardName(slot.cardId)}${!destination&&count>0?` · ${count} attached · ${core.energyValues(state,owner,slot,{[type]:1})[type]||1} unit(s) per card before other modifiers`:''}`:'Basic Energy',sourceLabel:'BASIC ENERGY'};
  }
  // Audited older attacks encode a physical Energy payment in effectSelection
  // rather than the generic effectEnergyType/effectSpecialEnergyUid fields.
  // Decode only known contracts; arbitrary UID options can be hand cards,
  // Tools or Pokémon targets, and must not be reinterpreted as Energy.
  function bespokeAttackEnergyModel(action,state,side){
    if(state?.format!=='classic'||action?.type!=='attack')return null;
    const board=state.sides?.[side],slot=[board?.active,...(board?.bench||[])].find(p=>p&&p.uid===action.sourceUid)||board?.active;
    if(!slot)return null;
    let move=data.cardById(action.attackCardId||slot.cardId)?.attacks?.[action.attackIndex],selection=action;
    // A copied payment belongs to the attacker, not the donor.
    for(let depth=0;selection.copiedEffectSelection&&depth<5;depth++){
      const next=data.cardById(selection.choiceCardId)?.attacks?.[selection.choiceAttackIndex];if(!next)return null;
      try{selection=JSON.parse(selection.copiedEffectSelection);}catch(_){return null;}
      if(!selection)return null;move=next;
    }
    const e=move?.effect,key=selection.effectSelection;if(typeof key!=='string'||!key)return null;
    const prefixed=e?.type==='neoRule'&&['xy5:straightClaw','xy9:moonlightSlash','xy3:jetSonic','xy2:scorchingFang','revelation:darkFlame'].includes(e.rule)||e?.type==='sm4Rule'&&e.rule==='specialArtillery'||e?.type==='gymRule'&&e.rule==='kindle';
    const raw=e?.type==='neoRule'&&e.rule==='xy1:electronCrush';
    if(!prefixed&&!raw)return null;
    const specialUid=key.startsWith('special:')?key.slice(8):raw?key:null;
    const ref=slot.specialEnergy?.find(r=>r.uid===specialUid);
    const type=key.startsWith('basic:')?key.split(':')[1]:key==='basicWater'&&e.rule==='xy9:moonlightSlash'?'Water':raw?key:null;
    const projected=e.rule==='kindle'||e.rule==='revelation:darkFlame';
    if(!ref&&(!type||!(Number((projected?effects.projectedBasicEnergy(state,side,slot,data.cardById):slot.energy)?.[type])>0)))return null;
    const model=attachedEnergyChoiceModel({type:'effectChoice',choiceTarget:slot===board.active?'active':'bench',choiceBenchIndex:slot.benchSlot,effectEnergyType:ref?undefined:type,effectSpecialEnergyUid:ref?.uid}, {...state,pendingChoice:{kind:'energySource',selectionSide:side,projectBasicEnergy:projected}},side);
    if(!ref&&projected&&model){
      const unit=effects.neoBasicUnits(state,slot,data.cardById).find(u=>u.type===type);
      if(unit&&unit.originalType!==type){const cardId=uiAssets?.energyCardId?.(unit.originalType);return {...model,title:`${unit.originalType} Energy (currently ${type})`,cardId,art:data.cardById(cardId)?.image||uiAssets?.energyCardUrl?.(unit.originalType)||''};}
    }
    return model;
  }
  function actionLabel(action,state,side){
    if(!action)return'PLAY';
    if(action.type==='setupActive')return`ACTIVE · ${cardName(action.cardId)}`;
    if(action.type==='setupBench')return`BENCH · ${cardName(action.cardId)}`;
    if(action.type==='setupTicket')return'PLAY FIRST TICKET';
    if(action.type==='setupFlip')return'FLIP COIN';
    if(action.type==='setupContinue')return'CONTINUE';
    if(action.type==='setupReady')return'READY';
    if(action.type==='sm7FallingStar')return'FALLING STAR · PLAY MINIOR AS ACTIVE';
    if(action.type==='snap99ZipHand')return 'ZIP UP · RETURN ACTIVE AND PLAY KAKUNA';
    if(action.type==='swsh8Pitch')return 'PITCH A PYUKUMUKU · PUT ON DECK BOTTOM AND DRAW';
    if(action.type==='bw7Busybody')return'BUSYBODY · REVEAL AUDINO, HEAL 10 AND REMOVE A CONDITION';
    if(action.type==='sm11ElectricSwamp')return 'ELECTRIC SWAMP · PLAY ONTO BENCH';
    if(action.type==='sm8HandAbility')return 'MOUNTAIN PASS · REVEAL FROM HAND';
    if(action.type==='swsh10GrantRecover')return 'GRANT · DISCARD 2 CARDS TO RECOVER';
    if(action.type==='abilityDiscard'&&['swsh12-140','swsh12-187'].includes(action.cardId))return 'REVIVING FLAME · BENCH HO-OH V AND END TURN';
    if(action.type==='abilityDiscard'&&action.cardId==='swsh11-66')return 'NETHERWORLD GATE · BENCH GENGAR WITH 30 DAMAGE';
    if(action.type==='abilityDiscard'&&action.cardId==='swsh9-37')return 'EMERGENCY SURFACING · BENCH EMPOLEON AND DRAW 3';
    if(action.type==='abilityDiscard'&&['sm8-97','smp-SM151'].includes(action.cardId))return 'DISTORTION DOOR · BENCH GIRATINA';
    if(action.type==='bw10DiscardAbility')return ['bw9-4','bw10-102'].includes(action.cardId)?'PROPAGATION · RETURN EXEGGCUTE FROM DISCARD':'PREHISTORIC CALL · PUT RESTORED POKÉMON ON DECK BOTTOM';
    if(action.type==='effectChoice'){const energy=attachedEnergyChoiceModel(action,state,side)||energyOptionModel(action,state,side);if(energy)return `${energy.title} · ${energy.detail}`;const c=action.choiceCardId?cardName(action.choiceCardId):'';if(state?.pendingChoice?.effect?.rule==='energyFlow'){const slot=action.choiceTarget==='active'?state.sides?.[side]?.active:state.sides?.[side]?.bench?.find(x=>x.benchSlot===Number(action.choiceBenchIndex));const special=slot?.specialEnergy?.find(r=>r.uid===action.effectSpecialEnergyUid);if(special)return `RETURN ${cardName(special.cardId)} · ${c}`;if(action.effectEnergyType)return `RETURN ${action.effectEnergyType} ENERGY · ${c}`;}if(action.choiceAttackIndex!=null){const attack=data.cardById(action.choiceCardId)?.attacks?.[Number(action.choiceAttackIndex)];return `CHOOSE ${c} · ${attack?.name||'ATTACK '+(Number(action.choiceAttackIndex)+1)}`;}if(action.choiceTarget==='bench')return `CHOOSE ${c||'BENCH '+(Number(action.choiceBenchIndex)+1)}`;if(action.choiceTarget==='active')return `CHOOSE ${c||'ACTIVE'}`;if(action.choiceHandIndex!=null)return `CHOOSE ${c||'HAND CARD'}`;if(action.choiceDiscardIndex!=null)return `CHOOSE ${c||'DISCARD CARD'}`;if(action.choiceDeckIndex!=null)return `CHOOSE ${c||'DECK CARD'}`;if(action.choiceOption!=null)return action.choiceLabel||`OPTION ${Number(action.choiceOption)+1}`;if(action.choiceSkip)return 'SKIP';return 'CHOOSE';}
    if(action.type==='promote')return`PROMOTE · ${slotName(state,side,'bench',action.benchIndex)}`;
    if(action.type==='bench')return`BENCH · ${cardName(action.cardId)}`;
    if(action.type==='vUnionBench')return `ASSEMBLE ${cardName(action.cardId)} · BENCH ${Number(action.benchIndex)+1}`;
    if(action.type==='legendBench')return`BENCH BOTH HALVES · ${cardName(action.cardId)} (2 Prize LEGEND)`;
    if(action.type==='evolve')return`EVOLVE ${slotName(state,side,action.target,action.benchIndex)} → ${cardName(action.cardId)}`;
    if(action.type==='trainer'){const facing=reversibleStadiumActionModel(action,side);if(facing)return `PLAY ${cardName(action.cardId)} · Your side: ${facing.your} · Opponent: ${facing.opposing}`;if(action.cardId==='A3-144')return `PLAY RARE CANDY · ${slotName(state,side,action.target,action.benchIndex)} → ${cardName(action.evolutionCardId)}`;return (action.cardId==='BASIC-POKE-BALL'?'PLAY POKE BALL':`PLAY ${cardName(action.cardId)}`)+targetLabel(action,state,side)+(action.effectEnergyType?' · '+action.effectEnergyType+' Energy':'');}
    if(action.type==='ability'){
      const s=state?.sides?.[side],slot=action.target==='bench'?(core.benchSlotAt?core.benchSlotAt(s,action.benchIndex):s?.bench?.[action.benchIndex]):s?.active,card=data.cardById(slot?.cardId);
      const ability=cardAbilities(card)[Number(action.abilityIndex||0)];
      return `${action.choiceLabel||ability?.name||'ABILITY'} · ${cardName(slot?.cardId)}${action.effectTarget?targetLabel(action,state,side):''}${action.effectEnergyType?' · '+action.effectEnergyType+' Energy':''}`;
    }
    if(action.type==='stadiumAction')return `STADIUM · ${cardName(action.cardId)}${data.cardById(action.cardId)?.effect?.endTurnIfHealed?' · END TURN IF HEALED':''}`;
    if(action.type==='attach')return`ATTACH ${String(state?.sides?.[side]?.energyType||'Grass').toUpperCase()} → ${slotName(state,side,action.target,action.benchIndex)}`;
    if(action.type==='attachSpecial')return`ATTACH ${cardName(action.cardId)} → ${slotName(state,side,action.target,action.benchIndex)}`;
    if(action.type==='retreat')return`RETREAT → ${slotName(state,side,'bench',action.benchIndex)} · ${retreatPaymentLabel(state,side)}`;
    if(action.type==='attack'){
      const active=state?.sides?.[side]?.active,sourceCard=data.cardById(action.attackCardId||active?.cardId),attack=sourceCard?.attacks?.[action.attackIndex];
      const preview=core.attackDamagePreview?.(state,side,action.attackIndex,action.attackCardId,true,action.sourceUid);
      if(attack?.effect?.rule==='founja:flightPath'&&action.choiceLabel)return `FLIGHT PATH · ${action.choiceLabel}`;
      if(attack?.effect?.rule==='expedition:lightningStrike'&&action.choiceLabel)return `LIGHTNING STRIKE · ${action.choiceLabel}`;
      // EX Hidden Legends Lanturn: the printed 50 damage is replaced by 90
      // for the optional all-Lightning discard, before those Energy leave play.
      if(attack?.effect?.rule==='ex5:38:0'&&action.choiceLabel)return `LIGHTNING STRIKE · ${action.choiceLabel}`;
      // Optional attack outcomes may have identical artwork and damage.
      // Display the choice made by the rules engine, not just the attack name.
      const bespoke=bespokeAttackEnergyModel(action,state,side);
      const physical=bespoke?` · ${bespoke.title} (${bespoke.detail})`:'';
      const copyLabel=copiedAttackLabel(action,state,side);if(copyLabel)return copyLabel+physical;
      const energyChoice=attachedEnergyChoiceModel(action,state,side);
      const outcome=(action.choiceLabel?` — ${action.choiceLabel}`:energyChoice?` — ${energyChoice.title} (${energyChoice.detail})`:'')+physical;
      return `${attack?.name||'ATTACK'}${action.attackCardId&&action.attackCardId!==active?.cardId?` · ${sourceCard?.name||'PREVIOUS EVOLUTION'}`:''} · ${preview?.text??attack?.damageText??attack?.damage??0} DMG${outcome}${targetLabel(action,state,side)}`;
    }
    if(action.type==='endTurn')return'END TURN';
    return String(action.type||'PLAY').toUpperCase();
  }

  function actionEventText(entry){
    if(!entry)return'';
    const who=entry.side==='player'?'You':'CPU';
    if(entry.type==='openingTicket')return `${who} played First Ticket`;
    if(entry.type==='openingToss')return `${entry.heads===null?'First Ticket':entry.heads?'HEADS':'TAILS'} — ${entry.side==='player'?'You go first':'CPU goes first'}`;
    if(entry.type==='dp7Overeager')return `Overeager — ${entry.side==='player'?'You go first':'CPU goes first'}`;
    if(entry.type==='setupActive')return`${who} placed ${cardName(entry.cardId)} Active`;
    if(entry.type==='setupBench'||entry.type==='bench'||entry.type==='legendBench'||entry.type==='vUnionBench')return`${who} placed ${cardName(entry.cardId)} on Bench ${Number(entry.benchIndex||0)+1}`;
    if(entry.type==='evolve')return`${who} evolved into ${cardName(entry.cardId)}${entry.target==='bench'?` on Bench ${Number(entry.benchIndex||0)+1}`:''}`;
    if(entry.type==='trainer')return`${who} played ${cardName(entry.cardId)}`;
    if(entry.type==='ability')return`${who} used ${entry.ability||entry.abilityName||'an ability'} · ${cardName(entry.cardId)}`;
    if(entry.type==='attach')return`${who} attached ${entry.energyType||'Energy'} to ${cardName(entry.cardId)}`;
    if(entry.type==='attachSpecial')return`${who} attached ${cardName(entry.energyCardId||entry.cardId)} to ${cardName(entry.cardId)}`;
    if(entry.type==='swsh8SlimyRoom')return`Slimy Room — ${who} discarded ${cardName(entry.cardId)}; attachment failed`;
    if(entry.type==='coin'&&entry.reason==='Slimy Room')return`Slimy Room · ${entry.heads?'HEADS — attach Energy':'TAILS — discard Energy'}`;
    if(entry.type==='sm11QuizReveal')return `Quiz: ${cardName(entry.cardId)} · guessed ${entry.guess} · ${entry.correct?'correct':'incorrect'} · ${entry.drawSide==='player'?'you draw':'CPU draws'} up to 4 cards`;
    if(entry.type==='sm11AttachmentReturned')return `${cardName(entry.cardId)} returned to ${who==='You'?'your':'CPU’s'} hand`;
    if(entry.type==='snap99Bubble')return `${who}’s Psychic Bubble broke — prevented ${entry.prevented} damage; returned ${entry.retaliation} damage`;
    if(entry.type==='snap99Transform')return `${who}’s Ditto transformed into ${cardName(entry.cardId)}`;
    if(entry.type==='snap99BubbleRestored')return `${who} restored Psychic Bubble`;
    if(entry.type==='ex14UpstreamReveal')return `Upstream — ${who} revealed and returned: ${(entry.cards||[]).map(cardName).join(', ')}`;
    if(entry.type==='ex14ConstrainDiscard')return `Constrain — ${who} discarded ${cardName(entry.cardId)}`;
    if(entry.type==='snap99PublicReveal')return`${who} revealed ${cardName(entry.cardId)} from the deck`;
    if(entry.type==='revealDeck'&&entry.reason==='Haughty Order')return `Haughty Order — ${who} revealed: ${(entry.cards||[]).map(cardName).join(', ')}`;
    if(entry.type==='sv10BotherBotSwap')return 'Bother-Bot — switched the revealed Prize and hand card';
    if(entry.type==='sv10DiversCatch')return `Diver’s Catch — ${who} recovered ${entry.amount} Basic Water Energy`;
    if(entry.type==='effectChoice')return`${who} resolved a card effect`;
    if(entry.type==='retreat'){const count=Object.values(entry.spentEnergy||{}).reduce((n,v)=>n+Number(v||0),0)+Number(entry.spentSpecialEnergy||0);return`${who} retreated ${cardName(entry.cardId)} → ${cardName(entry.toCardId)} · ${count?`discarded ${count} Energy for Retreat`:'free Retreat (no Energy discarded)'}`;}
    if(entry.type==='attack')return`${who} used ${entry.attack} · ${Number(entry.damage||0)} damage${entry.damageReason?` · ${entry.damageReason}`:''}`;
    if(entry.type==='ko')return`${cardName(entry.cardId)} was Knocked Out`;
    if(entry.type==='xy6SkyFieldLeft')return'Sky Field left play — discard Benched Pokémon down to five';
    if(entry.type==='xy6SkyFieldBenchDiscard')return`${entry.side==='player'?'You':'CPU'} discarded ${cardName(entry.cardId)} and all attached cards (Sky Field)`;
    if(entry.type==='promote')return`${who} promoted ${cardName(entry.cardId)} to Active`;
    if(entry.type==='sleepCheck')return`${who==='You'?'Your':'CPU'} Pokémon ${entry.woke?'woke up':'is still Asleep'} after ${Number(entry.coins||1)===2?'two Sleep coin flips':'the Sleep coin flip'}`;
    if(entry.type==='benchDamage')return`${cardName(entry.targetCardId||entry.cardId)} took ${Number(entry.amount||0)} Bench damage`;
    if(entry.type==='endTurn')return`${who} ended the turn`;
    return'';
  }

  function eventForAction(action,side,beforeLogLength){
    if(!action||!currentBattle)return'';
    const added=currentBattle.log.slice(Number(beforeLogLength||0));
    const opening=added.find(entry=>entry.type==='openingToss');if(opening)return actionEventText(opening);
    const snapReveal=added.find(entry=>entry.type==='snap99PublicReveal');if(snapReveal)return actionEventText(snapReveal);
    const quiz=added.find(entry=>entry.type==='sm11QuizReveal');if(quiz)return actionEventText(quiz);
    const attack=added.find(entry=>entry.type==='attack');
    if(attack){
      const ko=added.find(entry=>entry.type==='ko');
      const storm=attack.cardId==='SNAPFOUNJA-010'&&attack.attack==='Spore Storm'
        ?[...added].reverse().find(entry=>entry.type==='coin'&&entry.reason==='Founja sporeStorm'):null;
      const flips=storm?` · ${storm.results?.filter(Boolean).length||0}/${storm.results?.length||0} Heads`:'';
      const moltresCoin=attack.attack==='Burning Tail'?added.find(entry=>entry.type==='coin'&&entry.reason==='Skyridge Burning Tail'):null;
      const moltresResult=moltresCoin?(moltresCoin.results?.[0]?' · HEADS — Fire Energy kept':moltresCoin.outcome==='discarded'?' · TAILS — Fire Energy discarded':' · TAILS — no Fire Energy to discard'):'';
      return actionEventText(attack)+flips+moltresResult+(ko?` · KO ${cardName(ko.cardId)}`:'');
    }
    const benchHits=added.filter(entry=>entry.type==='benchDamage'&&Number(entry.amount||0)>0);if(benchHits.length)return benchHits.map(actionEventText).join(' · ');
    const preferred=[...added].reverse().find(entry=>['setupActive','setupBench','bench','legendBench','evolve','trainer','ability','attach','attachSpecial','retreat','promote'].includes(entry.type));
    if(preferred)return actionEventText(preferred);
    if(action.type==='endTurn'){
      const checks=added.filter(entry=>entry.type==='sleepCheck');
      const notices=checks.map(actionEventText);
      return notices.length?notices.join(' · '):actionEventText({type:'endTurn',side});
    }
    if(currentBattle.pendingChoice?.special==='manualRetreatPayment')return currentBattle.pendingChoice.prompt;
    if(action.type==='effectChoice')return `${side==='player'?'You':'CPU'} selected ${actionLabel(action,currentBattle,side).replace(/^CHOOSE\s*/,'')}`;
    if(action.type==='setupReady')return side==='player'?'You finished setting up':'CPU finished setting up';
    return actionEventText({...action,side});
  }

  function attackPresentationMeta(entry){
    const card=data.cardById(entry?.cardId),rawType=String((card?.types||[])[0]||card?.subtype||'Colorless').toLowerCase();
    const allowed=new Set(['grass','fire','water','lightning','psychic','fighting','darkness','metal','dragon','colorless']);
    const type=allowed.has(rawType)?rawType:'colorless',damage=Math.max(0,Number(entry?.damage||0));
    const intensity=damage>=180?'finisher':damage>=120?'big':damage>=60?'medium':'small';
    return {type,intensity,damage,attack:String(entry?.attack||'Attack')};
  }

  function coinSequence(entry){
    if(Array.isArray(entry?.results)&&entry.results.length)return entry.results.map(Boolean);
    if(typeof entry?.heads==='boolean')return [entry.heads];
    const coins=Math.max(0,Number(entry?.coins||0)),heads=Math.max(0,Math.min(coins,Number(entry?.heads||0)));
    return Array.from({length:coins},(_,index)=>index<heads);
  }

  function battleSummaryStats(battle){
    const log=Array.isArray(battle?.log)?battle.log:[];
    let damageDealt=0,damageTaken=0,attacksUsed=0,knockouts=0,trainersPlayed=0,energyAttached=0,coinHeads=0,coinTails=0,biggestHit=0,biggestAttack='',biggestAttacker='';
    for(const entry of log){
      if(entry?.type==='attack'){
        const damage=Math.max(0,Number(entry.damage||0));
        if(entry.side==='player'){damageDealt+=damage;attacksUsed++;if(damage>biggestHit){biggestHit=damage;biggestAttack=String(entry.attack||'Attack');biggestAttacker=cardName(entry.cardId);}}
        else if(entry.side==='opponent')damageTaken+=damage;
      }else if(entry?.type==='benchDamage'){
        const damage=Math.max(0,Number(entry.amount||0));if(entry.side==='player')damageDealt+=damage;else if(entry.side==='opponent')damageTaken+=damage;
      }else if(entry?.type==='ko'&&entry.side==='opponent')knockouts++;
      else if(entry?.type==='trainer'&&entry.side==='player')trainersPlayed++;
      else if((entry?.type==='attach'||entry?.type==='attachSpecial')&&entry.side==='player')energyAttached++;
      else if(entry?.type==='coin'&&entry.side==='player'){const seq=coinSequence(entry);coinHeads+=seq.filter(Boolean).length;coinTails+=seq.filter(v=>!v).length;}
    }
    const classic=battle?.format==='classic';
    return {turns:Math.max(0,Number(battle?.turnNumber||0)),playerPoints:Math.max(0,Number((classic?battle?.sides?.player?.prizesTaken:battle?.sides?.player?.points)||0)),opponentPoints:Math.max(0,Number((classic?battle?.sides?.opponent?.prizesTaken:battle?.sides?.opponent?.points)||0)),damageDealt,damageTaken,attacksUsed,knockouts,trainersPlayed,energyAttached,coinHeads,coinTails,coinTotal:coinHeads+coinTails,biggestHit,biggestAttack,biggestAttacker};
  }

  function presentationRect(node){
    if(!node?.getBoundingClientRect)return null;const r=node.getBoundingClientRect();
    return {left:r.left,top:r.top,width:r.width,height:r.height,right:r.right,bottom:r.bottom};
  }
  function boardSlotKey(side,zone,index){return `${side}-${zone}-${Number(index||0)}`;}
  function boardSlotSelector(side,zone,index){return `[data-board-slot="${boardSlotKey(side,zone,index)}"] .tcgp-live-card`;}
  function capturePresentationAnchors(action,side){
    const content=el('tcgpBattleContent'),arena=content?.querySelector('.tcgp-live-arena');if(!content||!arena)return null;
    const slots={};
    for(const sideName of ['player','opponent']){
      const stateSide=currentBattle?.sides?.[sideName];
      const activeNode=content.querySelector(boardSlotSelector(sideName,'active',0));
      slots[boardSlotKey(sideName,'active',0)]={rect:presentationRect(activeNode),cardId:stateSide?.active?.cardId||null,zone:'active',index:0,side:sideName};
      for(let i=0;i<Math.max(3,Math.min(8,Number(stateSide?.benchLimit||3)));i++){
        const node=content.querySelector(boardSlotSelector(sideName,'bench',i)),slot=core?.benchSlotAt?core.benchSlotAt(stateSide,i):stateSide?.bench?.[i];
        slots[boardSlotKey(sideName,'bench',i)]={rect:presentationRect(node),cardId:slot?.cardId||null,zone:'bench',index:i,side:sideName};
      }
    }
    const hand=side==='player'&&action?.handIndex!=null?content.querySelector(`[data-hand-index="${Number(action.handIndex)}"] .tcgp-live-hand-card`):side==='opponent'?content.querySelector('[data-hand-side="opponent"]'):null;
    const energy=content.querySelector(`[data-energy-side="${side}"]`),center=content.querySelector('.tcgp-live-mid-controls');
    const stadiumNode=content.querySelector('[data-stadium-slot="1"] .tcgp-live-stadium-card'),stadium={rect:presentationRect(stadiumNode),cardId:currentBattle?.stadium?.cardId||null,ownerSide:currentBattle?.stadium?.ownerSide||null};
    const piles={};for(const sideName of ['player','opponent'])for(const kind of ['deck','discard'])piles[`${sideName}-${kind}`]=presentationRect(content.querySelector(`[data-pile-side="${sideName}"][data-pile-kind="${kind}"]`));
    const energyRect=presentationRect(energy)||(side==='opponent'?slots[boardSlotKey('opponent','active',0)]?.rect:null);
    return {arena:presentationRect(arena),slots,hand:presentationRect(hand),energy:energyRect,center:presentationRect(center),stadium:presentationRect(stadiumNode)?stadium:null,piles,action:action?JSON.parse(JSON.stringify(action)):null,side};
  }
  function localBox(rect,layerRect){if(!rect||!layerRect)return null;return {x:rect.left-layerRect.left,y:rect.top-layerRect.top,width:rect.width,height:rect.height,cx:rect.left-layerRect.left+rect.width/2,cy:rect.top-layerRect.top+rect.height/2};}
  function targetKeyForAction(action,side){
    if(!action)return boardSlotKey(side,'active',0);
    if(action.type==='setupActive')return boardSlotKey(side,'active',0);
    if(action.type==='setupBench'||action.type==='bench'||action.type==='legendBench'||action.type==='vUnionBench')return boardSlotKey(side,'bench',action.benchIndex);
    if(action.type==='evolve'||action.type==='attach'||action.type==='attachSpecial'||action.type==='ability'||action.type==='trainer'){
      let target=action.effectTarget||action.target||'active',index=action.effectTarget?action.effectBenchIndex:action.benchIndex,targetSide=side;
      if(String(target).startsWith('opponent')){targetSide=side==='player'?'opponent':'player';target=String(target).toLowerCase().includes('bench')?'bench':'active';}
      return boardSlotKey(targetSide,target==='bench'?'bench':'active',target==='bench'?index:0);
    }
    return boardSlotKey(side,'active',0);
  }
  function presentationCardArt(cardId,side){try{return cardId?cardArtUrl(cardId,side):'';}catch(_){return'';}}
  function appendPresentationNode(stage,className){const node=root?.document?.createElement?.('div');if(!node)return null;node.className=className;stage.appendChild(node);return node;}
  function spawnCardGhost(stage,layerRect,cardId,side,fromRect,toRect,extraClass){
    const from=localBox(fromRect,layerRect),to=localBox(toRect,layerRect);if(!from||!to)return null;
    const node=appendPresentationNode(stage,`tcgp-present-card-ghost ${extraClass||''}`);if(!node)return null;
    node.style.left=from.x+'px';node.style.top=from.y+'px';node.style.width=Math.max(28,from.width)+'px';node.style.height=Math.max(39,from.height)+'px';node.style.setProperty('--tcgp-present-tx',(to.cx-from.cx)+'px');node.style.setProperty('--tcgp-present-ty',(to.cy-from.cy)+'px');node.style.setProperty('--tcgp-present-scale',String(Math.max(.5,Math.min(1.35,to.width/Math.max(1,from.width)))));
    const art=presentationCardArt(cardId,side);if(art)node.style.backgroundImage=`url("${art.replace(/"/g,'&quot;')}")`;else node.textContent=cardName(cardId).slice(0,10);
    return node;
  }
  function spawnDrawGhost(stage,layerRect,entry,fromRect,toRect){
    const from=localBox(fromRect,layerRect),to=localBox(toRect,layerRect);if(!from||!to)return null;
    const node=appendPresentationNode(stage,'tcgp-present-card-ghost tcgp-present-draw');if(!node)return null;
    node.style.left=from.x+'px';node.style.top=from.y+'px';node.style.width=Math.max(28,Math.min(58,from.width||42))+'px';node.style.height=Math.max(39,Math.min(82,from.height||59))+'px';node.style.setProperty('--tcgp-present-tx',(to.cx-from.cx)+'px');node.style.setProperty('--tcgp-present-ty',(to.cy-from.cy)+'px');node.style.setProperty('--tcgp-present-scale','.72');
    if(entry?.side==='player'&&entry?.cardId){const art=presentationCardArt(entry.cardId,'player');if(art)node.style.backgroundImage=`url("${art.replace(/"/g,'&quot;')}")`;}
    return node;
  }
  function spawnEnergyGhost(stage,layerRect,entry,fromRect,toRect){
    const from=localBox(fromRect,layerRect),to=localBox(toRect,layerRect);if(!from||!to)return null;const node=appendPresentationNode(stage,'tcgp-present-energy-ghost');if(!node)return null;
    node.innerHTML=energyIconHtml(entry?.energyType||'Colorless',{className:'presentation'});node.dataset.energy=entry?.energyType||'Colorless';node.style.left=(from.cx-18)+'px';node.style.top=(from.cy-18)+'px';node.style.setProperty('--tcgp-present-tx',(to.cx-from.cx)+'px');node.style.setProperty('--tcgp-present-ty',(to.cy-from.cy)+'px');return node;
  }
  function coinArtPath(sideName,stateOverride){
    const api=cosmetics||(root&&root.LuckyDexCosmeticsV0413),state=stateOverride||root?.state||{};
    // CPU flips use a neutral Poké Ball coin, not the player's unlocked design.
    const entry=sideName==='player'?api?.activeCoin?.(state):api?.coinRegistry?.['pocket-coin-poke-ball'];
    return String(entry?.artPath||'');
  }
  function coinPresentationHtml(heads,sideName,stateOverride){
    const image=coinArtPath(sideName,stateOverride);
    // The selected coin art is the HEADS face. The reverse must be a clearly
    // different BACK, not the face of another coin or a mirrored Poké Ball.
    return heads
      ?`<span class="tcgp-present-coin-face is-heads">${image?`<img src="${esc(image)}" alt="" decoding="async" onerror="this.hidden=true">`:''}</span>`
      :'<span class="tcgp-present-coin-face is-tails"><span class="tcgp-present-coin-reverse">TAILS</span></span>'; 
  }
  function birthdayCelebration(stage,entry,doc,reduced=false){
    if(entry?.reason!=='birthdaySurprise'||!coinSequence(entry)[0]||!doc)return null;
    const append=(parent,className)=>{const node=doc.createElement('div');node.className=className;parent.appendChild(node);return node;};
    const celebration=append(stage,'tcgp-birthday-celebration');
    const banner=append(celebration,'tcgp-birthday-banner');banner.textContent=entry.side==='player'?'Happy birthday! +50':'CPU birthday surprise! +50';
    if(!reduced)for(let i=0;i<24;i++){const piece=append(celebration,'tcgp-birthday-confetti');piece.style.setProperty('--birthday-x',`${(i*37)%100}%`);piece.style.setProperty('--birthday-delay',`${(i%6)*45}ms`);piece.style.setProperty('--birthday-hue',String(i*47%360));}
    return celebration;
  }
  function spawnCoinRow(stage,entry){
    // Coin flips in a single action play sequentially: displaying every
    // previous result row until the animation ends made it look like both
    // players had flipped simultaneously.
    for(const previous of stage.querySelectorAll('.tcgp-present-coins'))previous.remove();
    const results=coinSequence(entry),shown=results.slice(0,20),row=appendPresentationNode(stage,`tcgp-present-coins ${entry?.side==='opponent'?'is-opponent':'is-player'}`);if(!row)return 0;
    shown.forEach((heads,index)=>{const coin=appendPresentationNode(row,`tcgp-present-coin ${heads?'heads':'tails'}`);coin.innerHTML=coinPresentationHtml(heads,entry?.side||'player');coin.title=heads?'Heads':'Tails';coin.setAttribute('aria-label',heads?'Heads':'Tails');coin.style.setProperty('--tcgp-coin-delay',(index*70)+'ms');});
    if(results.length>shown.length){const more=appendPresentationNode(row,'tcgp-present-coin-more');more.textContent=`+${results.length-shown.length}`;}
    const heads=results.filter(Boolean).length,tails=results.length-heads,label=appendPresentationNode(row,'tcgp-present-coin-label');label.textContent=results.length===1?(results[0]?'HEADS':'TAILS'):`${heads} HEADS · ${tails} TAILS`;
    if(entry.reason==='birthdayCheck')label.textContent=results[0]?'HEADS · IT IS YOUR BIRTHDAY!':'TAILS · NOT YOUR BIRTHDAY';
    if(entry.reason==='birthdaySurprise'){
      label.textContent=results[0]?'HEADS · HAPPY BIRTHDAY! +50':'TAILS · NO BONUS';
      birthdayCelebration(stage,entry,root?.document,!!root?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    }
    return Math.min(1050,320+shown.length*70);
  }
  function benchDamagePresentationEntry(entry){return {type:'attack',side:entry?.side,targetSide:entry?.targetSide||((entry?.side==='player')?'opponent':'player'),cardId:entry?.sourceCardId,attack:String(entry?.attack||'Attack'),damage:Math.max(0,Number(entry?.amount||0)),target:'bench',benchIndex:Number(entry?.benchIndex||0),secondary:true};}
  function attackTargetAnchor(anchors,entry){const foe=entry?.targetSide||(entry?.side==='player'?'opponent':'player'),zone=entry?.target==='bench'?'bench':'active',index=zone==='bench'?Number(entry?.benchIndex||0):0;return anchors?.slots?.[boardSlotKey(foe,zone,index)]||null;}
  function spawnAttackFx(stage,layerRect,anchors,entry){
    const source=anchors?.slots?.[boardSlotKey(entry.side,entry.sourceBenchIndex==null?'active':'bench',entry.sourceBenchIndex??0)]?.rect,targetInfo=attackTargetAnchor(anchors,entry),target=targetInfo?.rect,from=localBox(source,layerRect),to=localBox(target,layerRect);if(!from||!to)return;
    const meta=attackPresentationMeta(entry),dx=to.cx-from.cx,dy=to.cy-from.cy,distance=Math.max(18,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx)*180/Math.PI;
    const fx=appendPresentationNode(stage,`tcgp-present-attack type-${meta.type} intensity-${meta.intensity}${entry?.secondary?' secondary':''}`);fx.style.left=from.cx+'px';fx.style.top=from.cy+'px';fx.style.width=distance+'px';fx.style.setProperty('--tcgp-attack-angle',angle+'deg');
    const damage=appendPresentationNode(stage,`tcgp-present-damage intensity-${meta.intensity}${entry?.secondary?' secondary':''}`);damage.textContent=meta.damage>0?`−${meta.damage}`:(entry?.displayOutcome||(entry?.damageReason?'BLOCKED':'EFFECT'));damage.style.left=to.cx+'px';damage.style.top=to.cy+'px';
    const content=el('tcgpBattleContent'),attackerNode=content?.querySelector(boardSlotSelector(entry.side,entry.sourceBenchIndex==null?'active':'bench',entry.sourceBenchIndex??0)),targetNode=content?.querySelector(boardSlotSelector(targetInfo?.side||'',targetInfo?.zone||'active',targetInfo?.index||0));if(!entry?.secondary)attackerNode?.classList.add('tcgp-present-lunge');targetNode?.classList.add('tcgp-present-hit');
    const remove=()=>{attackerNode?.classList.remove('tcgp-present-lunge');targetNode?.classList.remove('tcgp-present-hit');};battlePresentationTimers.push(setTimeout(remove,680));
    if(meta.intensity==='big'||meta.intensity==='finisher')content?.querySelector('.tcgp-live-arena')?.classList.add('tcgp-present-shake');
  }
  function findKoAnchor(anchors,entry,used){
    const candidates=Object.values(anchors?.slots||{}).filter(info=>info.side===entry.side&&info.cardId===entry.cardId&&info.rect&&!used.has(boardSlotKey(info.side,info.zone,info.index)));
    const hit=candidates[0]||null;if(hit)used.add(boardSlotKey(hit.side,hit.zone,hit.index));return hit;
  }
  function finishBattlePresentation(runCallback=true){
    battlePresentationSerial++;for(const timer of battlePresentationTimers)clearTimeout(timer);battlePresentationTimers=[];
    const layer=el('tcgpBattleContent')?.querySelector('.tcgp-present-layer');layer?.remove();el('tcgpBattleContent')?.querySelector('.tcgp-live-arena')?.classList.remove('tcgp-present-shake');
    const done=battlePresentationDone;battlePresentationDone=null;battlePresentationBusy=false;if(runCallback&&typeof done==='function')done();
  }
  function playBattlePresentation(action,side,anchors,logs,done){
    finishBattlePresentation(false);const entries=Array.isArray(logs)?logs:[];if(!root?.document||!anchors||!entries.length){if(typeof done==='function')done();return 0;}
    const arena=el('tcgpBattleContent')?.querySelector('.tcgp-live-arena');if(!arena){if(typeof done==='function')done();return 0;}
    battlePresentationBusy=true;battlePresentationDone=done;const serial=++battlePresentationSerial,layer=root.document.createElement('div');layer.className='tcgp-present-layer';layer.innerHTML='<button type="button" class="tcgp-present-skip" data-tcgp-action="skip-presentation" aria-label="Skip battle animation">SKIP</button><div class="tcgp-present-stage" aria-hidden="true"></div>';arena.appendChild(layer);const stage=layer.querySelector('.tcgp-present-stage'),layerRect=presentationRect(layer),reduced=!!root.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const later=(delay,fn)=>{const timer=setTimeout(()=>{if(serial===battlePresentationSerial&&battlePresentationBusy)fn();},Math.max(0,delay));battlePresentationTimers.push(timer);};
    let t=0;
    const movement=entries.find(e=>['setupActive','setupBench','bench','evolve','trainer','attach','attachSpecial','retreat','promote'].includes(e.type));
    if(movement&&!reduced){
      later(t,()=>{
        if(movement.type==='attach'){const target=anchors.slots[targetKeyForAction(action,side)]?.rect||anchors.slots[boardSlotKey(side,'active',0)]?.rect;spawnEnergyGhost(stage,layerRect,movement,anchors.energy,target);return;}
        if(movement.type==='attachSpecial'){const target=presentationRect(el('tcgpBattleContent')?.querySelector(`[data-board-slot="${targetKeyForAction(action,side)}"] .tcgp-live-card`))||anchors.slots[targetKeyForAction(action,side)]?.rect;spawnCardGhost(stage,layerRect,movement.energyCardId||action?.cardId,side,anchors.hand,target,'tcgp-present-energy-card');return;}
        if(movement.type==='retreat'){const active=anchors.slots[boardSlotKey(side,'active',0)],bench=anchors.slots[boardSlotKey(side,'bench',movement.benchIndex)];const postActive=presentationRect(el('tcgpBattleContent')?.querySelector(boardSlotSelector(side,'active',0))),postBench=presentationRect(el('tcgpBattleContent')?.querySelector(boardSlotSelector(side,'bench',movement.benchIndex)));spawnCardGhost(stage,layerRect,active?.cardId,side,active?.rect,postBench,'tcgp-present-swap');spawnCardGhost(stage,layerRect,bench?.cardId,side,bench?.rect,postActive,'tcgp-present-swap');return;}
        if(movement.type==='promote'){const bench=anchors.slots[boardSlotKey(side,'bench',movement.benchIndex)],postActive=presentationRect(el('tcgpBattleContent')?.querySelector(boardSlotSelector(side,'active',0)));spawnCardGhost(stage,layerRect,movement.cardId||bench?.cardId,side,bench?.rect,postActive,'tcgp-present-promote');return;}
        const trainerCard=movement.type==='trainer'?data.cardById(movement.cardId||action?.cardId):null,trainerType=trainerCard?.trainerSubtype||trainerCard?.trainerType||'Trainer';
        if(movement.type==='trainer'&&trainerType==='Stadium'){
          const content=el('tcgpBattleContent'),postStadium=presentationRect(content?.querySelector('[data-stadium-slot="1"] .tcgp-live-stadium-card')),from=anchors.hand||anchors.slots[boardSlotKey(side,'active',0)]?.rect;
          if(anchors.stadium?.cardId){const discard=presentationRect(content?.querySelector(`[data-pile-side="${anchors.stadium.ownerSide}"][data-pile-kind="discard"]`))||anchors.piles?.[`${anchors.stadium.ownerSide}-discard`];spawnCardGhost(stage,layerRect,anchors.stadium.cardId,anchors.stadium.ownerSide,anchors.stadium.rect,discard,'tcgp-present-stadium-replace');}
          spawnCardGhost(stage,layerRect,movement.cardId||action?.cardId,side,from,postStadium,'tcgp-present-stadium-play');return;
        }
        const targetKey=targetKeyForAction(action,side),postTarget=presentationRect(el('tcgpBattleContent')?.querySelector(`[data-board-slot="${targetKey}"] .tcgp-live-card`)),to=movement.type==='trainer'?(anchors.center||anchors.piles?.[`${side}-discard`]):postTarget,from=anchors.hand||anchors.slots[boardSlotKey(side,'active',0)]?.rect;spawnCardGhost(stage,layerRect,movement.cardId||action?.cardId,side,from,to,movement.type==='evolve'?'tcgp-present-evolve':movement.type==='trainer'?'tcgp-present-trainer':'tcgp-present-play');
      });t+=movement.type==='retreat'?430:310;
    }
    for(const entry of entries.filter(entry=>entry.type==='stadiumAction')){later(t,()=>{const node=el('tcgpBattleContent')?.querySelector('[data-stadium-slot="1"] .tcgp-live-stadium-card');node?.classList.add('tcgp-present-stadium-active');const clear=()=>node?.classList.remove('tcgp-present-stadium-active');battlePresentationTimers.push(setTimeout(clear,620));});t+=reduced?40:280;}
    for(const coinEntry of entries.filter(e=>e.type==='coin')){later(t,()=>spawnCoinRow(stage,coinEntry));t+=reduced?60:coinEntry.reason==='birthdaySurprise'&&coinEntry.heads?900:Math.max(300,Math.min(850,280+coinSequence(coinEntry).length*70));}
    const attack=entries.find(e=>e.type==='attack');if(attack){const zeroOutcome=Number(attack.damage||0)===0?(entries.some(e=>e.type==='ko'&&e.side!==(attack.side))?'KNOCK OUT':entries.some(e=>e.type==='lentalRule'&&e.rule==='predatorPlunge114'&&e.conditionFailed)?'NO EFFECT':null):null;const visualAttack=zeroOutcome?{...attack,displayOutcome:zeroOutcome}:attack;later(t,()=>spawnAttackFx(stage,layerRect,anchors,visualAttack));t+=reduced?80:(attackPresentationMeta(attack).intensity==='finisher'?650:attackPresentationMeta(attack).intensity==='big'?560:450);}
    for(const benchHit of entries.filter(e=>e.type==='benchDamage'&&Number(e.amount||0)>0)){const visual=benchDamagePresentationEntry(benchHit);later(t,()=>spawnAttackFx(stage,layerRect,anchors,visual));t+=reduced?40:210;}
    for(const status of entries.filter(e=>e.type==='status'&&Number(e.affectedCount||0)>0)){later(t,()=>{const node=appendPresentationNode(stage,`tcgp-present-status status-${String(status.status||'effect').toLowerCase()}`);node.textContent=String(status.status||'STATUS').toUpperCase();});t+=reduced?40:220;}
    for(const heal of entries.filter(e=>e.type==='heal')){later(t,()=>{const node=appendPresentationNode(stage,'tcgp-present-heal');node.textContent=`+${Number(heal.amount||0)} HP`;});t+=reduced?40:220;}
    const used=new Set();for(const ko of entries.filter(e=>e.type==='ko')){later(t,()=>{const info=findKoAnchor(anchors,ko,used),discard=presentationRect(el('tcgpBattleContent')?.querySelector(`[data-pile-side="${ko.side}"][data-pile-kind="discard"]`))||anchors.piles?.[`${ko.side}-discard`];spawnCardGhost(stage,layerRect,ko.cardId,ko.side,info?.rect,discard,'tcgp-present-ko');const badge=appendPresentationNode(stage,'tcgp-present-ko-label');badge.textContent='KNOCKED OUT';});t+=reduced?80:440;}
    for(const draw of entries.filter(e=>e.type==='draw')){later(t,()=>{const content=el('tcgpBattleContent'),from=presentationRect(content?.querySelector(`[data-pile-side="${draw.side}"][data-pile-kind="deck"]`))||anchors.piles?.[`${draw.side}-deck`],to=presentationRect(draw.side==='player'?content?.querySelector('.tcgp-live-hand'):content?.querySelector('[data-hand-side="opponent"]'));spawnDrawGhost(stage,layerRect,draw,from,to);});t+=reduced?40:230;}
    if(t===0){finishBattlePresentation(true);return 0;}
    battlePresentationTimers.push(setTimeout(()=>{if(serial===battlePresentationSerial)finishBattlePresentation(true);},Math.max(60,t+60)));return t;
  }

  function coverageForOwnedCards(cards){
    const rows=Array.isArray(cards)?cards:Object.values(cards||{});
    const pocketPrints=new Set();
    for(const row of rows){
      if(String(row?.source||'').toLowerCase()!=='tcgp')continue;
      pocketPrints.add(String(row?.id||`${row?.setId||''}:${row?.name||''}`));
    }
    const supportedGameplay=data.projectOwnedCards(cards).filter(row=>row.battleEnabled).length;
    return {supportedGameplay,pocketPrints:pocketPrints.size};
  }

  function battleSave(){return decks.ensureBattleState(workingState());}
  function ownedRows(){return sandboxMode?sandboxPocketCards():data.projectOwnedCards(root.state?.cards||{});}
  function classicState(){return classicDecks.ensureState(workingState());}
  function classicOwnedRows(){return sandboxMode?sandboxClassicCards():classicDecks.ownedRows(root.state?.cards||{});}
  function classicActiveDeck(){return classicDecks.activeDeck(workingState(),classicOwnedRows());}
  function formatSwitchHtml(){return `<div class="tcgp-battle-format-switch" role="tablist" aria-label="Battle format"><button type="button" class="tcgp-battle-action ${battleFormat==='pocket'?'':'secondary'}" data-tcgp-action="format-pocket" role="tab" aria-selected="${battleFormat==='pocket'}">TCG POCKET</button><button type="button" class="tcgp-battle-action ${battleFormat==='classic'?'':'secondary'}" data-tcgp-action="format-classic" role="tab" aria-selected="${battleFormat==='classic'}">CLASSIC TCG</button></div>`;}
  function updateBattleHeader(){const top=el('tcgpBattleView')?.querySelector('.tcgp-battle-topbar > div');if(!top)return;const small=top.querySelector('small'),bold=top.querySelector('b');if(small)small.textContent=sandboxMode?'TEST LAB · NO REWARDS':battleFormat==='classic'?'CLASSIC TCG':'TCG POCKET';if(bold)bold.textContent=battleFormat==='classic'?'Classic TCG Battle':'TCG Pocket Battle';}
  function classicSavedDeck(){const state=classicState();return state.decks.find(item=>item?.id===state.activeDeckId)||state.decks[0]||null;}
  // Test Lab only, session-local, off by default. Never executes recommendations.
  let shadowEnabled=false,shadowSession=null;
  let plannerTier=null,plannerSession=null,plannerWorker=null,plannerProfile='standard';
  function calibratedProfileControls(profile){return `<div class="tcgp-classic-choice-label">Tactical profile (next match)</div><div class="tcgp-classic-match-chips">${[['standard','Standard'],['calibrated','Calibrated preview']].map(([id,label])=>`<button type="button" data-tcgp-action="classic-planner-profile" data-id="${id}" aria-pressed="${profile===id}">${label}</button>`).join('')}</div><p>${profile==='calibrated'?'Beginner: direct legal decisions · Intermediate: own-turn combinations · Advanced: up to three alternating turns · Expert: up to five alternating turns. Select a tactical tier below. Applies only to an explicit Lab tier override; Auto uses the calibrated opponent difficulty.':'Standard uses the historical tactical tiers for explicit Lab overrides. Auto uses calibrated tactics; Off disables speculative search.'}</p>`;}
  function selectedTacticalProfile(sandbox,tier,profile){return sandbox&&AI_LEVELS.includes(tier)?(profile==='calibrated'?'calibrated':'standard'):null;}
  // Live match policy is frozen at entry. The generator's fixed tactical metadata
  // belongs to historical roster-only benchmarks, not the live opponent.
  function classicMatchPolicy(difficulty,sandbox,override,profile,shadow=false){
    const tier=AI_LEVELS.includes(difficulty)?difficulty:'Beginner';
    const explicit=selectedTacticalProfile(sandbox,override,profile);
    if(sandbox&&(shadow||override==='Off'))return {tier,profile:'direct',mode:shadow?'shadow':'off'};
    return explicit?{tier:override,profile:explicit,mode:'override'}:{tier,profile:'calibrated',mode:'auto'};
  }
  function initializeClassicPlanner(planning,cards,policy){
    if(policy.profile==='direct'||policy.profile==='calibrated'&&policy.tier==='Beginner')return {session:null,worker:null,fallback:false};
    let session=null,worker=null;
    try{
      session=policy.profile==='calibrated'?planning?.createCalibratedTacticalSession(cards,0x51ed270b,policy.tier,'opponent'):planning?.createTacticalSession(cards,0x51ed270b,policy.tier);
      if(session?.chooseAsync){worker=planning.createWorkerSearch();if(!worker)throw Error('Worker missing');}
      if(!session)return {session:null,worker:null,fallback:true};
      return {session,worker,fallback:false};
    }catch(_){try{worker?.close();}catch(_){}return {session:null,worker:null,fallback:true};}
  }
  function classicLiveTier(battle){return AI_LEVELS.includes(battle?.classicOpponent?.tacticalDifficulty)?battle.classicOpponent.tacticalDifficulty:'Beginner';}
  function tacticalMatchLabel(battle){const info=battle?.classicOpponent;return info?.tacticalProfile?`${info.tacticalProfile==='direct'?'Direct':info.tacticalProfile==='calibrated'?(info.tacticalMode==='auto'?'Calibrated':'Preview'):'Standard'} · ${info.tacticalDifficulty}${info.tacticalFallback?' (direct fallback)':''}`:'';}

  // Match-result diagnostics: show actual search activity, not merely the
  // selected difficulty. No state, hand identities or sampled worlds are shown.
  function tacticalDiagnosticsHtml(battle,summary){
    const info=battle?.classicOpponent;if(!info?.tacticalProfile)return '';
    const direct=info.tacticalProfile==='direct'||info.tacticalProfile==='calibrated'&&info.tacticalDifficulty==='Beginner';
    if(direct)return '<p class="tcgp-classic-end-reason">CPU SEARCH · Direct decisions (no speculative search by design)</p>';
    if(info.tacticalFallback||!summary)return '<p class="tcgp-classic-end-reason">CPU SEARCH · Session unavailable; selected direct policy used</p>';
    const n=k=>Number.isFinite(summary[k])?Math.max(0,Math.floor(summary[k])):0;
    const attempts=n('attempted'),selected=n('selected'),forced=n('forced'),fallback=n('fallback');
    const workerFailures=Object.entries(summary.reasons||{}).filter(([k])=>k.startsWith('worker-')).reduce((v,[,count])=>v+(Number.isFinite(count)?Math.max(0,count):0),0);
    const depth=Object.entries(summary.depthCounts||{}).filter(([k,v])=>/^\d+$/.test(k)&&Number.isFinite(v)&&v>0).sort((a,b)=>Number(a[0])-Number(b[0])).map(([k,v])=>`${k}t: ${v}`).join(' · ');
    const reasonLabels={'worker-timeout':'worker timeout','worker-unavailable':'worker unavailable','worker-local-load':'local worker asset load failed','worker-create':'worker creation failed','worker-startup-error':'worker script startup failed','worker-runtime-error':'worker runtime failed','worker-post-error':'worker message send failed','worker-busy':'worker busy','worker-error':'worker error','worker-invalid-task':'invalid worker task','worker-cancelled':'worker cancelled','unsupported-observation':'unsupported observation','unsupported-hypothesis':'unsupported hypothesis','search-error':'search error','unmapped':'unmapped proposal','time-limit':'time limit','node-limit':'node limit','stale-observation':'stale observation'};
    const reasons=Object.entries(summary.reasons||{}).filter(([,v])=>Number.isFinite(v)&&v>0).map(([k,v])=>[Object.prototype.hasOwnProperty.call(reasonLabels,k)?reasonLabels[k]:'other reason',Math.floor(v)]).reduce((m,[k,v])=>m.set(k,(m.get(k)||0)+v),new Map());
    const reasonText=[...reasons].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([k,v])=>`${k}: ${v}`).join(' · ');
    // Display fixed category names only. Unknown keys are aggregated, not
    // echoed: worker errors must never reveal identities or sampled worlds.
    const hypothesisLabels={'physical-provenance':'Physical card provenance','pokemon-stack':'Pokémon stack','physical-counts':'Physical card counts','ineligible-evidence':'Ineligible public evidence','no-legal-public-prior':'No legal public deck hypothesis','own-list-contradiction':'CPU deck count/list conflict','opponent-list-contradiction':'Public deck count/list conflict','invalid-candidate':'Invalid candidate deck','energy-types':'Energy types','known-hand-conflict':'Known hand conflict','known-deck-conflict':'Known deck order conflict','supplemental-energy-flags':'Supplemental Energy flags','energy-supply-count':'Energy supply count','energy-supply-types':'Energy supply types','other':'Other hypothesis rejection'};
    const observationLabels={'battle-fields':'Battle metadata','side-fields':'Side metadata','pokemon-fields':'Pokémon metadata','stadium':'Stadium','modifier':'Battle modifier','visible-card':'Visible card metadata','status':'Status condition','rules':'Rules profile','delayed-effect':'Delayed effect','attack-effect':'Attack effect','pending-effect':'Pending effect','other':'Other observation rejection'};
    const observationCounts=new Map();
    for(const [k,v] of Object.entries(summary.observationFailures||{}))if(Number.isFinite(v)&&v>=1){const label=Object.hasOwn(observationLabels,k)?observationLabels[k]:observationLabels.other;observationCounts.set(label,(observationCounts.get(label)||0)+Math.floor(v));}
    const observationText=[...observationCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([label,count])=>`${label}: ${count}`).join(' · ');
    const hypothesisCounts=new Map();
    for(const [k,v] of Object.entries(summary.hypothesisFailures||{}))if(Number.isFinite(v)&&v>=1){const label=Object.hasOwn(hypothesisLabels,k)?hypothesisLabels[k]:'Other hypothesis rejection';hypothesisCounts.set(label,(hypothesisCounts.get(label)||0)+Math.floor(v));}
    const hypothesisText=[...hypothesisCounts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([label,count])=>`${label}: ${count}`).join(' · ');
    return `<div class="tcgp-battle-highlight"><small>CPU SEARCH · ${selected}/${attempts} selections</small><b>${Math.max(0,selected-forced)} searched · ${forced} forced · ${fallback} fallback</b><p>${n('expanded')} simulated actions · max ${n('maxMs')} ms per search · ${workerFailures} worker failures</p>${attempts?`<p>Mean ${Math.round(n('totalMs')/attempts)} ms per attempt${Number.isFinite(summary.maxTurnMs)?` · max ${n('maxTurnMs')} ms planning per turn`:''} · ${n('totalMs')} ms total planning</p><p>Planning time includes worker waits, not move animations.</p>`:'<p>No search attempts recorded in this match.</p>'}${summary.requestedHorizon?`<p>Deepest ${n('achievedTurns')}/${n('requestedHorizon')} turns · ${n('capSkips')} cap skips · ${n('budgetSkips')} budget skips</p>`:''}${depth?`<p>Selected depths: ${esc(depth)}</p>`:''}${reasonText?`<p>Fallback reasons: ${esc(reasonText)}</p>`:''}${observationText?`<p>Observation details: ${esc(observationText)}</p>`:''}${hypothesisText?`<p>Hypothesis details: ${esc(hypothesisText)}</p>`:''}</div>`;
  }

  function stopPlannerWorker(){plannerWorker?.close();plannerWorker=null;}
  function shadowPanel(){if(!sandboxMode)return '';const q=shadowSession?.summary(),b=plannerSession?.summary();const tiers=['Auto','Off',...AI_LEVELS].map(t=>`<button class="tcgp-battle-action secondary" data-tcgp-action="classic-planner-tier" data-id="${t}" aria-pressed="${(plannerTier||'Auto')===t}">${t}</button>`).join('');return `<section class="tcgp-battle-panel"><h3>CPU tactical planning (Lab override)</h3><button class="tcgp-battle-action secondary" data-tcgp-action="classic-shadow-toggle" aria-pressed="${shadowEnabled}">SHADOW MODE: ${shadowEnabled?'ON':'OFF'}</button><p>Optional next-match diagnostic. May add processing time.</p>${calibratedProfileControls(plannerProfile)}<div>${tiers}</div><p>Auto matches the opponent difficulty using calibrated tactics. Explicit tiers override tactics only for the next standard Classic match; Cups retain their round difficulty. Off uses direct decisions at the selected opponent tier. Shadow mode compares without executing speculative recommendations. Unsupported positions use the same tier’s direct policy. Expert uses bounded planning attempts with a shared time and simulation budget. Higher-tier tactical searches run in a dedicated worker when supported; unavailable workers use the selected legacy tier. Searches may still take several seconds.</p>${b?`<p>Last match: ${b.difficulty||'Beginner'} · ${b.selected}/${b.attempted} planner choices · ${b.fallback} fallbacks · ${b.maxMs} ms maximum search · ${b.expanded} simulated actions${b.requestedHorizon?` · deepest completed ${b.achievedTurns}/${b.requestedHorizon} · ${b.forced} forced roots · ${b.fourTurnFallback} four-turn fallbacks · ${b.replans} replans · ${b.budgetSkips} budget skips · ${b.capSkips} cap skips${b.difficulty==='Expert'?` · ${b.extensionSelections}/${b.extensionAttempts} incremental upgrades`: ''}${Object.entries(b.reasons||{}).filter(([k])=>k.startsWith('worker-')).map(([k,n])=>` · ${esc(k)} ${n}`).join('')}`:''}.</p>`:''}${q?`<p>Last match: ${q.compared}/${q.attempts} comparable turns · ${q.agree} agree · ${q.disagree} differ · ${q.unavailable} unavailable · ${q.meanMs} ms mean / ${q.maxMs} ms max · ${q.expanded} simulated actions.</p>`:''}</section>`;}

  // Home-only navigation: keep battle and deck editor lifecycle independent.
  let homeSection='play';
  function hubSections(){return [['play','Play'],['opponents','Opponents'],['events',battleFormat==='classic'?'Cups':'Solo & Cups'],['records','Records'],...(sandboxMode&&battleFormat==='classic'?[['lab','Lab tools']]:[])];}
  function hubNavigation(){const sections=hubSections();if(!sections.some(([id])=>id===homeSection))homeSection='play';return `<nav class="tcgp-hub-nav" aria-label="TCG sections">${sections.map(([id,label])=>`<button type="button" data-tcgp-action="hub-section" data-id="${id}" aria-pressed="${homeSection===id}"${id==='opponents'?' aria-label="CPU DECK FILTERS · Opponents"':''}>${label}</button>`).join('')}</nav>`;}
  function hubPane(id,render){return `<section class="tcgp-hub-pane" data-hub-pane="${id}"${homeSection===id?'':' hidden'}>${homeSection===id?render():''}</section>`;}
  function renderHub(panes){setContent(`<div class="tcgp-hub ${battleFormat==='classic'?'format-classic':'format-pocket'}" role="region" aria-label="${battleFormat==='classic'?'Classic TCG Battle':'TCG Pocket Battle'}">${formatSwitchHtml()}${sandboxBanner()}${hubNavigation()}${panes()}</div>`);updateBackLabel();}
  function selectHubSection(id){if(screen!=='home'||!hubSections().some(([key])=>key===id))return;const perf=root?.LuckyDexPerformance,transition=perf?.frameStart('battle:'+id);homeSection=id;if(battleFormat==='classic')renderClassicHome();else renderHome(true);const view=el('tcgpBattleView');if(view)view.scrollTop=0;el('tcgpBattleContent')?.querySelector?.('.tcgp-hub')?.scrollIntoView?.({block:'start'});perf?.frameEnd(transition);}
  function hubLink(id,label){return `<button type="button" class="tcgp-battle-action secondary" data-tcgp-action="hub-section" data-id="${id}">${label}</button>`;}
  function hubStats(stats,extraLabel,extra){return `<section class="tcgp-battle-panel"><h3>Battle records</h3><div class="tcgp-battle-stat-grid">${[['Matches',stats.matches||0],['Wins',stats.wins||0],['Losses',stats.losses||0],['Draws',stats.draws||0],[extraLabel,extra]].map(([label,value])=>`<div class="tcgp-battle-stat"><small>${label}</small><b>${Number(value)}</b></div>`).join('')}</div></section>`;}
  function classicStarterHtml(owned){
    if(sandboxMode||!classicDecks.starterOffer?.(root?.state,owned))return '';
    return `<section class="tcgp-battle-panel tcgp-hub-event-card"><div class="eyebrow">FREE STARTER · ONE PER PROFILE</div><h3>Choose your first Classic deck</h3><p>Keep a 30-card deck in your collection, including 14 reusable Trainers. Already own some? Only missing copies are added. You can edit the deck with your future pulls.</p>${classicDecks.STARTER_RECIPES.map(r=>`<div class="tcgp-battle-challenge"><h3>${esc(r.name)} · ${esc(r.energy)}</h3><p>${esc(r.description)}</p><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="classic-starter-claim" data-id="${esc(r.id)}">Choose ${esc(r.energy)}</button></div>`).join('')}</section>`;
  }
  function renderClassicHome(){
    const state=classicState(),stats=state.stats,owned=classicOwnedRows(),rows=owned.filter(row=>row.card?.deckEligible!==false),saved=classicSavedDeck(),ready=saved?classicDecks.readiness(saved,owned):null,deck=ready?.ok?saved:null,totalCopies=rows.reduce((n,row)=>n+Math.min(4,Number(row.quantity||0)),0),cfg=classicOpponentConfig();
    const active=tournamentState&&tournaments?.view(tournamentState),ongoing=active&&['ready','in-match'].includes(active.status);
    renderHub(()=>hubPane('play',()=>`${classicStarterHtml(owned)}<section class="tcgp-battle-challenge tcgp-battle-ready-card"><div class="tcgp-battle-challenge-head"><div><div class="eyebrow">YOUR DECK</div><h3>${saved?esc(saved.name):'No Classic deck saved'}</h3></div><span class="tcgp-battle-difficulty">${saved?`${saved.cards.length}/30`:'30 CARDS'}</span></div><p>${deck?'Battle-ready.':saved?(esc(ready?.errors?.[0])||'Finish the deck to battle.'):'Build a 30-card Classic deck to get started.'}</p><div class="tcgp-hub-deck-actions"><button class="tcgp-battle-action secondary" data-tcgp-action="classic-build">${saved?'Edit deck':'Build deck'}</button><button class="tcgp-battle-action secondary" data-tcgp-action="classic-auto-config">Auto build</button><button class="tcgp-battle-action secondary tcgp-hub-library-link" data-tcgp-action="classic-library">My decks</button></div></section><section class="tcgp-battle-panel"><div class="eyebrow">QUICK BATTLE</div><h3>Random opponent</h3><p>${esc(cfg.difficulty)} deck · ${esc(cfg.type==='random'?'Random type':cfg.type)} · ${cfg.sets.length} ${cfg.sets.length===1?'expansion':'expansions'}</p><p>CPU tactics · ${esc(classicMatchPolicy(cfg.difficulty,sandboxMode,plannerTier,plannerProfile,shadowEnabled).tier)}${sandboxMode&&(plannerTier||shadowEnabled)?' · Lab override':''}</p><button class="tcgp-battle-action tcgp-hub-primary" data-tcgp-action="classic-battle" ${deck?'':'disabled'}>${deck?'Battle now':'Deck not ready'}</button><div class="tcgp-hub-deck-actions">${hubLink('opponents','Opponent setup')}<button class="tcgp-battle-action secondary" data-tcgp-action="classic-practice">Practice</button></div></section><section class="tcgp-battle-panel tcgp-hub-event-card"><div><div class="eyebrow">TOURNAMENTS</div><h3>${tournamentSavePending||tournamentSaveError?'Review saved cup':ongoing?'Continue your cup':'Enter a cup'}</h3><p>${tournamentSavePending?'Tournament progress needs saving.':tournamentSaveError?'A saved tournament needs attention.':ongoing?`${esc(tournamentState.name)} · ${active.wins}/${tournamentState.opponents.length} wins`:`${tournaments.FORMATS.length} formats · custom challenges`}</p></div>${hubLink('events',ongoing||tournamentSavePending||tournamentSaveError?'View cup':'Browse cups')}${!sandboxMode&&cupEntryAllowed()&&classicState().decks.some(d=>classicDecks.readiness(d,owned).ok&&tournamentRules.validate(d.cards,{schema:1,allowedSets:['base1']},classicDecks.deckEnergyTypes(d)).ok)?'<p>Starter Cup · Base Set · first championship: 600 coins and 110 Dust in total.</p><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-format" data-id="starter">ENTER STARTER CUP</button>':''}</section>`)+hubPane('opponents',()=>`${classicOpponentPickerHtml()}${hubLink('play','Back to play')}`)+hubPane('events',()=>`${tournamentResumeHtml()}${tournamentEntryHtml(owned)}${hubLink('records','Trophies & tournament history')}`)+hubPane('records',()=>`${hubStats(stats,sandboxMode?'Available copies':'Owned copies',totalCopies)}${tournamentHistoryHtml()}<details class="tcgp-battle-panel"><summary>Classic rules in LuckyDex</summary><p>30 deck cards · maximum 4 copies of a card · 7-card opening hand · 5 Prize cards · first player can generate Energy on turn one.</p><p>Basic Energy comes from the Energy Zone. Special Energy occupies deck slots.</p></details>`)+(sandboxMode?hubPane('lab',()=>`<section class="tcgp-battle-panel"><h3>Test Lab tools</h3><p>These controls are for diagnostics, not regular match setup.</p></section>${shadowPanel()}${birthdaySettingsHtml()}`):''));
  }
  function renderClassicBuilder(){
    setBattleLive(false);setScreen('classic-builder');
    if(!classicDraft){const saved=classicSavedDeck();classicDraft=saved?{...saved,cards:saved.cards.slice(),energyTypes:(saved.energyTypes||[]).slice()}:{name:'Base Set Deck',cards:[],energyMode:'auto',energyTypes:[]};}
    const allRows=classicOwnedRows().filter(row=>row.card?.battleEnabled&&row.card?.deckEligible!==false),query=classicSearch.trim().toLowerCase(),rows=allRows.filter(row=>!query||[row.name,row.card?.kind,row.card?.stage,...(row.card?.types||[])].join(' ').toLowerCase().includes(query)).sort((a,b)=>Number(a.card?.number||0)-Number(b.card?.number||0)),counts=new Map();for(const id of classicDraft.cards)counts.set(id,(counts.get(id)||0)+1);
    const analysis=classicDecks.analyzeDeck(classicDraft.cards),ready=classicDecks.readiness(classicDraft,classicOwnedRows()),cardsHtml=rows.map(row=>{const id=row.gameplayId,count=counts.get(id)||0,card=row.card,art=cardArtUrl(id,'player'),canAdd=classicDraft.cards.length<30&&count<4&&count<Number(row.quantity||0);return `<article class="tcg-classic-card-row"><button type="button" class="tcg-classic-card-art" data-tcgp-action="classic-inspect" data-id="${esc(id)}">${art?`<img src="${esc(art)}" alt="${esc(card.name)}">`:`<span>${esc(card.name)}</span>`}</button><div class="tcg-classic-card-copy"><small>#${esc(card.number)} · ${esc(card.kind==='pokemon'?(card.stage+' · '+(card.types||[]).join('/')):'Trainer')}</small><b>${esc(card.name)}</b><span>Owned ${Number(row.quantity||0)} · Deck ${count}/4</span></div><div class="tcg-classic-card-stepper"><button type="button" data-tcgp-action="classic-remove" data-id="${esc(id)}" ${count?'':'disabled'}>−</button><b>${count}</b><button type="button" data-tcgp-action="classic-add" data-id="${esc(id)}" ${canAdd?'':'disabled'}>+</button></div></article>`;}).join('');
    setContent(`<div class="format-classic tcg-classic-builder">${formatSwitchHtml()}<section class="tcgp-battle-hero tcgp-battle-hero-compact"><div><div class="eyebrow">CLASSIC TCG · DECK BUILDER</div><h2>${classicDraft.cards.length}/30 cards</h2><p>Energy Zone: ${esc(analysis.recommendedEnergyTypes.join(' / '))}</p></div><div class="tcgp-battle-actions-row"><button class="tcgp-battle-action" data-tcgp-action="classic-save">SAVE DECK</button><button class="tcgp-battle-action secondary" data-tcgp-action="classic-clear">CLEAR</button></div></section><section class="tcgp-battle-panel tcg-classic-builder-tools"><label>DECK NAME<input id="classicDeckName" type="text" maxlength="40" value="${esc(classicDraft.name||'Base Set Deck')}"></label><label>SEARCH<input id="classicDeckSearch" type="search" value="${esc(classicSearch)}" placeholder="Pokémon, Trainer, type…"></label><p class="tcgp-battle-note ${ready.ok?'ready':''}">${ready.ok?'✓ Battle-ready Classic deck.':esc(ready.errors?.[0]||'Add owned Classic cards to reach 30.')}</p></section><section class="tcg-classic-card-list">${cardsHtml||'<p class="tcgp-battle-note">No owned battle-ready Classic cards match this search.</p>'}</section></div>`);
  }
  function enabledOwnedRows(){return ownedRows().filter(row=>row.battleEnabled);}
  function activeDeck(){
    const state=battleSave(),deck=state.decks.find(item=>item?.id===state.activeDeckId)||null;
    if(!deck)return null;
    return deps.workspace.readiness(deck,ownedRows()).ok?deck:null;
  }
  function setScreen(next){if(next!=='home'&&mysteryBusy)cupSelectionChanged();if(next!=='battle')stopPlannerWorker();screen=next;updateBackLabel();updateBattleHeader();}
  function updateBackLabel(){const back=el('tcgpBattleBack');if(back)back.textContent=screen==='home'?(homeSection==='play'?'‹ CARD SHOP':homeSection==='events'&&cupEntryAllowed()&&cupStep>1?'‹ BACK':'‹ PLAY'):screen==='classic-builder'&&homeSection==='events'?'‹ BACK TO CUP':'‹ BATTLE HOME';}
  function setContent(html){const content=el('tcgpBattleContent');if(content)content.innerHTML=html;}
  function setBattleLive(on){if(!root?.document?.body)return;root.LuckyDexTCGPDeckEditor?.close();root.LuckyDexClassicTCGDeckEditor?.close();root.document.body.classList.remove('tcgp-deck-editing');if(on)root.document.body.classList.add('tcgp-battle-live');else root.document.body.classList.remove('tcgp-battle-live');}

  function pocketOpponentConfig(){const cfg=battleSave();return {rarityFocus:Math.max(0,Math.min(4,Number(cfg.opponentRarityFocus)||0)),basicOnly:cfg.opponentBasicOnly===true,theme:decks.THEMES.some(t=>t.id===cfg.opponentTheme)?cfg.opponentTheme:'any'};}
  function pocketOpponentPickerHtml(){const cfg=pocketOpponentConfig();const themes=decks.THEMES.map(r=>`<button type="button" class="tcgp-battle-action ${cfg.theme===r.id?'':'secondary'}" data-tcgp-action="pocket-opponent-theme" data-id="${r.id}" aria-pressed="${cfg.theme===r.id}">${esc(r.label)}</button>`).join('');const choices=decks.FOCUS_RARITIES.map(r=>`<button type="button" class="tcgp-battle-action ${cfg.rarityFocus===r.rank?'':'secondary'}" data-tcgp-action="pocket-opponent-rarity" data-id="${r.rank}" aria-pressed="${cfg.rarityFocus===r.rank}">${esc(r.label)}</button>`).join('');return `<details class="tcgp-battle-panel tcgp-pocket-opponent-filters" open><summary>CPU deck filters · rarity, strategy and Pokémon</summary><details class="tcgp-hub-fold"><summary>How filters work</summary><p>Choose the Pokémon rarity for <b>Random Battle</b> opponents. Official named Solo decks are unchanged. Evolution prerequisites and Trainers may be lower rarity. Generated Beginner decks use single-point Pokémon and prefer Basics; Intermediate permits ordinary ex but not Mega ex. Advanced and Expert use the full eligible pool. Unfiltered normal Random Battle retains official recipes. All Random Battle tiers use the same Expert tactical AI; tier restrictions affect deck construction, not CPU intelligence.</p></details><div class="tcgp-battle-actions-row">${themes}</div><div class="tcgp-battle-actions-row">${choices}<button type="button" class="tcgp-battle-action ${cfg.basicOnly?'':'secondary'}" data-tcgp-action="pocket-opponent-basic" aria-pressed="${cfg.basicOnly}">Basic Pokémon only</button></div></details>`;}
  function pocketStarterHtml(owned){
    if(sandboxMode||!decks.starterOffer?.(root?.state,owned))return '';
    return `<section class="tcgp-battle-panel tcgp-hub-event-card"><div class="eyebrow">FREE POCKET STARTER · ONE PER PROFILE</div><h3>Choose your first Pocket deck</h3><p>Keep a 20-card deck in your collection, including reusable Trainers. Only missing copies are added. Your Classic starter is separate.</p>${decks.STARTER_RECIPES.map(r=>`<article class="tcgp-battle-challenge"><h3>${esc(r.name)}</h3><p>${esc(r.energy)} Energy · ${esc(r.description)}</p><button type="button" class="tcgp-battle-action" data-tcgp-action="pocket-starter-claim" data-id="${esc(r.id)}">CHOOSE ${esc(r.name.toUpperCase())}</button></article>`).join('')}</section>`;
  }
  function pocketMasteryHtml(){
    if(sandboxMode)return '<p>Test Lab · No Solo mastery rewards.</p>';
    return `<section class="tcgp-battle-panel"><h3>Solo mastery</h3><p>Complete every original named challenge in a difficulty to claim its one-time bonus and unlock rewards for Random Battle wins. Practice and Test Lab do not count.</p>${solo.DIFFICULTIES.map(level=>{const m=progress.mastery(root.state,level);return `<article class="tcgp-battle-challenge"><h3>${esc(level)} mastery · ${m.progress}/${m.total}</h3><progress max="${m.total}" value="${m.progress}" aria-label="${esc(level)} mastery progress"></progress><p>One-time bonus · ${m.coins} coins · ${m.dust} Dust</p><p>After mastery: Random wins · ${m.repeatCoins} coins · ${m.repeatDust} Dust</p>${m.claimed?'<p>✓ Bonus claimed</p>':m.complete?`<button type="button" class="tcgp-battle-action" data-tcgp-action="pocket-mastery-claim" data-id="${esc(level)}">CLAIM MASTERY REWARD</button>`:'<small>Clear remaining named challenges</small>'}</article>`;}).join('')}</section>`;
  }
  function pocketSoloRewardLabel(challenge,cleared){
    if(sandboxMode)return 'TEST LAB · NO REWARDS';
    if(challenge.randomPool){const reward=progress.repeatReward(root.state,challenge);return reward.coins?`RANDOM WIN · ◉ ${reward.coins} + ✦ ${reward.dust}`:'REPEATABLE RANDOM BATTLE · Complete difficulty mastery for rewards';}
    return cleared?'✓ FIRST CLEAR COMPLETE':`FIRST CLEAR · ◉ ${challenge.firstClear.coins} + ✦ ${challenge.firstClear.dust}`;
  }
  function pocketCupsHtml(deck){
    if(sandboxMode)return '';
    const state=root.state,run=progress.cupView(state),active=run?.status==='ready',format=progress.cupFormat(run?.formatId);
    return `<section class="tcgp-battle-panel"><h3>Pocket Cups</h3><p>Three rounds · free entry · win every round to earn the championship. Progress saves between rounds; interrupted matches restart the same round.</p>${active?`<article class="tcgp-battle-challenge"><h3>${esc(format?.name||'Pocket Cup')} · ${run.round}/3 wins</h3><p>Locked deck: ${esc(run.deck.name)} · next: ${esc(format?.tiers[run.round])}</p><button class="tcgp-battle-action" data-tcgp-action="pocket-cup-next">CONTINUE CUP</button><button class="tcgp-battle-action secondary" data-tcgp-action="pocket-cup-abandon">ABANDON CUP</button></article>`:progress.POCKET_CUPS.map(f=>{const check=progress.cupDeckCheck(deck,f,state),r=progress.cupReward(state,f.id);return `<article class="tcgp-battle-challenge"><h3>${esc(f.name)}</h3><p>${esc(f.description)}</p><small>${esc(f.tiers.join(' → '))} · ${progress.cupWins(state,f.id)} championships</small><p>Championship · ${r.coins} coins · ${r.dust} Dust</p>${check.ok?'':`<p>${esc(check.error)}</p>`}<button class="tcgp-battle-action" data-tcgp-action="pocket-cup-enter" data-id="${esc(f.id)}" ${check.ok?'':'disabled'}>ENTER CUP</button></article>`;}).join('')}</section>`;
  }
  function pocketCupRecordsHtml(){return sandboxMode?'':`<section class="tcgp-battle-panel"><h3>Pocket Cup trophies</h3>${progress.POCKET_CUPS.map(f=>`<p>${progress.cupWins(root.state,f.id)?'🏆':'○'} ${esc(f.name)} · ${progress.cupWins(root.state,f.id)} championships</p>`).join('')}</section>`;}
  function pocketCupResultHtml(info){
    const run=info.run,format=progress.cupFormat(run?.formatId),r=run?.last?.reward||info.reward;
    if(!info.ok)return `<section class="tcgp-result-cup"><h3>SAVE PENDING</h3><p>${esc(info.error)}</p><button class="tcgp-battle-action" data-tcgp-action="pocket-cup-save">RETRY SAVE</button></section>`;
    return `<section class="tcgp-result-cup${run.status==='champion'?' is-champion':''}"><h3>${run.status==='champion'?'TOURNAMENT CHAMPION':run.status==='ready'?'ROUND CLEARED':'TOURNAMENT ELIMINATED'}</h3><p>${esc(format.name)} · ${run.round}/3 wins</p>${run.status==='champion'?`<p>Championship rewards · ${r.coins} coins · ${r.dust} Dust</p>`:run.status==='ready'?'<button class="tcgp-battle-action" data-tcgp-action="pocket-cup-next">NEXT ROUND</button>':''}</section>`;
  }
  function startPocketCupRound(){
    if(sandboxMode||battleFormat!=='pocket'||!['home','result'].includes(screen))return;
    if(screen==='result'&&resultInfo?.pocketCup&&!resultInfo.pocketCup.ok)return toast('Save the previous result first.');
    const result=progress.beginCupRound(root.state,Date.now()>>>0,()=>root.save?.());if(!result.ok)return toast(result.error);
    const deck=result.run.deck;currentDeckAppearance={...deck,_ownedRows:ownedRows()};
    startBattle(deck.cards,false,deck.energyTypes,null,result.battle);
  }
  function renderHome(skipGuard){
    if((screen==='builder'||screen==='classic-builder')&&skipGuard!==true)return requestLeave(()=>renderHome(true));
    if(!leaveTournamentBattle())return false;
    clearBattleEvent();finishBattlePresentation(false);
    cancelGesture?.();clearTimeout(cpuTimer);cpuTimer=null;cpuPending=false;
    setBattleLive(false);battleOverlay=null;battleInspect=null;battleChoiceSelectionIndex=-1;battleChoiceBoardFilter=null;setScreen('home');
    root?.LuckyDexSubstituteLab?.close?.();
    if(battleFormat==='classic'){renderClassicHome();return;}
    const state=battleSave(),stats=state.stats,owned=enabledOwnedRows(),deck=activeDeck(),challenge=solo.challengeById(sandboxMode?'random-'+selectedDifficulty.toLowerCase():selectedChallengeId)||solo.challengeById(CHALLENGE_ID),cleared=!!state.firstClears[challenge.id];
    const coverage=homeSection==='records'?coverageForOwnedCards(root.state?.cards||{}):null;
    const levels=homeSection!=='events'?'':(solo.DIFFICULTIES||['Beginner']).map(level=>{const p=solo.difficultyProgress?.(level,root.state)||{cleared:0,total:1};return `<button class="tcgp-battle-action ${selectedDifficulty===level?'':'secondary'}" data-tcgp-action="solo-difficulty" data-difficulty="${esc(level)}" aria-pressed="${selectedDifficulty===level}">${esc(level)} · ${p.cleared}/${p.total}</button>`;}).join('');
    const challenges=homeSection!=='events'?'':solo.CHALLENGES.filter(c=>c.difficulty===selectedDifficulty).map(c=>{const unlocked=solo.isUnlocked?.(c,root.state)!==false,p=solo.getChallengeProgress?.(c,root.state)||{cleared:!!state.firstClears[c.id],wins:0},energyLabel=c.randomPool?'Variable':(c.energyTypes||[c.energyType]).join(' / '),progressLabel=c.repeatable?'Repeatable':(p.cleared?'Cleared':'Not cleared');return `<article class="tcgp-battle-challenge" data-solo-challenge="${esc(c.id)}"><h3>${esc(c.name)}</h3><p>${esc(c.description)}</p><small>${esc(energyLabel)} Energy · ${progressLabel} · ${Number(p.wins||0)} wins${c.source?` · ${esc(c.source)}`:''}</small><div class="tcgp-battle-actions-row"><button class="tcgp-battle-action ${selectedChallengeId===c.id?'':'secondary'}" data-tcgp-action="select-challenge" data-challenge-id="${esc(c.id)}" ${unlocked?'':'disabled'}>${unlocked?(selectedChallengeId===c.id?'SELECTED':'SELECT'):'LOCKED'}</button></div>${unlocked?'':'<p>Clear two different challenges in the previous difficulty to unlock.</p>'}</article>`;}).join('');
    renderHub(()=>hubPane('play',()=>`${pocketStarterHtml(owned)}<section class="tcgp-battle-challenge tcgp-battle-ready-card"><div class="tcgp-battle-challenge-head"><div><div class="eyebrow">NEXT BATTLE</div><h3>${esc(challenge.name)}</h3></div><span class="tcgp-battle-difficulty">${esc(challenge.difficulty)}</span></div><p>${esc(challenge.description)}</p>
        <div class="tcgp-battle-ready-deck"><small>YOUR DECK</small><b>${deck?esc(deck.name):'No battle-ready deck selected'}</b><button class="tcgp-battle-link" data-tcgp-action="build">${deck?'Edit deck':'Build deck'}</button></div><div class="tcgp-hub-deck-actions"><button class="tcgp-battle-action secondary" data-tcgp-action="pocket-library">My decks</button><button class="tcgp-battle-action secondary" data-tcgp-action="pocket-auto-config">Auto build</button></div>
        <div class="tcgp-battle-reward">${esc(pocketSoloRewardLabel(challenge,cleared))}</div>
        <div class="tcgp-battle-actions-row tcgp-battle-start-actions"><button class="tcgp-battle-action tcgp-hub-primary" data-tcgp-action="battle-owned" ${deck?'':'disabled'}>${deck?'BATTLE NOW':'BUILD A DECK TO BATTLE'}</button><button class="tcgp-battle-action secondary" data-tcgp-action="practice">PRACTICE</button></div>
      </section><section class="tcgp-battle-panel tcgp-hub-event-card"><div><div class="eyebrow">SOLO</div><h3>${sandboxMode?'Test challenge':'Choose a challenge'}</h3><p>${esc(selectedDifficulty)} · ${esc(challenge.name)}</p></div>${hubLink('events','View challenges')}</section>`)+hubPane('opponents',()=>`<section class="tcgp-battle-panel"><h3>Opponent setup</h3><p>These filters apply to random opponents. Named Solo decks are unchanged.</p></section>${pocketOpponentPickerHtml()}${hubLink('play','Back to play')}`)+hubPane('events',()=>`${sandboxMode?`<section class="tcgp-battle-panel"><h3>CPU challenge difficulty</h3><div class="tcgp-battle-actions-row tcgp-battle-levels">${levels}</div><p>Test matches use generated random opponents and do not affect Solo unlocks.</p></section>`:`<details class="tcgp-battle-panel tcgp-battle-picker"><summary>Choose Solo challenge · ${esc(selectedDifficulty)}</summary><div class="tcgp-battle-actions-row tcgp-battle-levels">${levels}</div>${challenges}</details>`}${pocketCupsHtml(deck)}${hubLink('play','Back to play')}`)+hubPane('records',()=>`${hubStats(stats,sandboxMode?'Available cards':'Ready cards',sandboxMode?owned.length:coverage.supportedGameplay)}<section class="tcgp-battle-panel"><h3>Solo progress</h3><p>Solo clears ${Number(stats.soloClears||0)} · Attacks ${Number(stats.attacks||0)} · Pokémon knocked out ${Number(stats.knockouts||0)}</p><p>Energy attached ${Number(stats.energyAttached||0)} · Trainers played ${Number(stats.trainersPlayed||0)}</p>${stats.favoriteDeck?`<p>Most-used deck: ${esc(stats.favoriteDeck.name||stats.favoriteDeck)}</p>`:''}</section>${pocketMasteryHtml()}${pocketCupRecordsHtml()}`));
  }

  function supportText(card){return card?.battleEnabled?'':(card?.support?.status||'UNSUPPORTED')+' · '+(card?.support?.reasons||[]).join(' ');}
  function filterBuilderRows(rows,query){return deps.workspace.query(rows,{search:query,pageSize:200,developer:true}).rows;}

  function hpInfo(slot,side){
    if(!slot)return{card:null,hp:0,left:0,pct:0,energy:0};
    const card=data.cardById(slot.cardId),hp=currentBattle&&core.maxHp?core.maxHp(currentBattle,side||'player',slot):Number(card?.hp||0),left=Math.max(0,hp-Number(slot.damage||0)),energy=Object.values(slot.energy||{}).reduce((a,b)=>a+Number(b||0),0);
    const energyPool=currentBattle?effects.projectedBasicEnergy(currentBattle,side||'player',slot,data.cardById):slot.energy||{};
    const conversions=currentBattle?.format==='classic'&&Object.values(currentBattle.sides).some(b=>b.neoEnergyConversions?.length)?effects.neoBasicUnits(currentBattle,slot,data.cardById).filter(u=>u.conversion).map(u=>`${u.originalType} → ${u.type}`):[];
    return{card,hp,left,pct:hp?Math.max(0,Math.min(100,left/hp*100)):0,energy,energyPool,conversions,specialEnergy:slot.specialEnergy||[]};
  }
  function typeLabel(card){
    if(!card)return'Card';
    if(card.kind==='trainer')return card.trainerSubtype||card.trainerType||'Trainer';
    return `${data.typesOf(card).join(' / ')||'Pokémon'} · ${card.stage||'Card'}`;
  }
  const florioRuleSummary=Object.freeze({
    surpriseAttack:'Flip a coin. On heads, this attack does no damage.',
    guillotine:'Flip 2 coins. If both are heads, Knock Out the opponent’s Active Pokémon.',
    vicePincers114:'Choose Basic Energy to discard from the opponent’s Active Pokémon. This attack does 300 damage minus 20 for each Energy discarded.',
    faceUpPrize114:'Choose 1 of your remaining Prize cards and turn it face up. The card stays in the Prize area.',
    unhingeHorn:'Flip a coin. On heads, discard a Tool attached to the opponent’s Active Pokémon.',
    herculesGlide:'If available, return 1 Grass Energy from your Energy discard pile to your hand.',
    wurmpleStartle:'This attack does no damage unless this Pokémon already has at least 1 damage counter on it.',
    optionalQuickMarch:'Flip a coin. On heads, you may switch this Pokémon with a Benched Pokémon.',
    grassBackup:'Search your deck for up to 3 Basic Grass Pokémon, put them into your hand, then shuffle your deck.',
    poisonSpray113:'If this Pokémon takes attack damage on your opponent’s next turn, make the attacking Pokémon Poisoned.',
    fungalFever:'Flip 2 coins. If both are tails, this attack does no damage. If both are heads, the opponent’s Active Pokémon becomes Paralyzed and Poisoned.',
    nectarOrder114:'Flip a coin. On heads, the opponent’s Active Pokémon becomes Asleep. If it was already Asleep before the flip, return this Pokémon and its attached cards to your hand.',
    majestyWaltz113:'You may shuffle up to 2 Combee or 1 Vespiquen from your discard pile into your deck.',
    tangledFruit114:'Choose one: put 3 damage counters on the opponent’s Active Pokémon, or heal 30 damage from this Pokémon.',
    energyThrash114:'You may discard up to 2 Basic Energy from this Pokémon. If you discard exactly 2, reveal your opponent’s hand and do 40 extra damage for each Energy card in that hand.',
    herbalShower114:'If this attack Knocks Out the opponent’s Active Pokémon, heal up to 50 damage from one of your Benched Pokémon.',
    fertilize114:'Choose any eligible Benched Grass Pokémon and evolve them using matching Evolution cards in your discard pile. You may repeat this for other eligible Pokémon.',
    wildPollen112:'Check the opponent’s Active Pokémon’s attached Energy: Fighting causes Confusion, Fire causes Burn, and Psychic causes Poison. More than one condition can apply.',
    toolDiscardBonus114:'You may discard one Tool attached to this Pokémon. If you do, this attack does 50 more damage.',
    friendsFireRecovery111:'Flip 1 coin for each Basic Pokémon on your Bench. For each heads, shuffle 1 Fire Energy from your Energy discard pile into your deck, if available.',
    shallowSplash:'This attack does no damage if this Pokémon has more than 1 Energy attached.',
    magikarpSoak:'Change the opponent’s Active Pokémon’s Weakness to Water.',
    majesticLeap112:'Flip 2 coins. If both are heads, deal 100 damage. Otherwise deal no damage and put 40 damage on this Pokémon.',
    motherBird:'Search your deck for up to 3 Basic Pokémon and put them directly onto your Bench, as space allows. Then shuffle your deck.',
    torrentSpread:'Place 1 damage counter on each opposing Benched Pokémon for each Basic Water Energy attached to this Pokémon.',
    jolt114:'Attach a Lightning Energy to this Pokémon from your Energy supply, then place 1 damage counter on it.',
    friendshipSurge114:'For each opponent’s Benched Pokémon, you may discard some of its attached Energy. Maximum 3 per Pokémon, limited by the number of Grass and Lightning Energy on this Pokémon beyond 2.',
    discardAllBasicLightning:'Discard all Basic Lightning Energy attached to this Pokémon.',
    shortCircuit112:'Discard every Tool attached to the opponent’s Active Pokémon.',
    forage114:'Draw 3 cards. If you draw Zapped Fluffruit, you may immediately play one to heal 60 damage from a Lightning Pokémon or 20 from another Pokémon.',
    chargedRoast114:'Discard 1 Basic Energy from your Active Pokémon, if possible. Then discard 1 Basic Energy from the opponent’s Active Pokémon, if possible.',
    florgesHealing113:'Remove all damage from one of your Benched Pokémon. Then discard all Psychic Energy attached to this Pokémon.',
    florgesGarden114:'If a Stadium is in play, attach the next Grass Energy from your Energy Zone to a Benched Pokémon (or use Grass Energy already in hand).',
    natureStorm114:'Once per game, move up to 10 damage counters from your Benched Pokémon to the opponent’s Benched Pokémon, one counter at a time (if Flower Garden is not protecting the Bench).',
    combatDance112:'Place 2 damage counters on each Pokémon in play (yours and your opponent’s) with Fighting Energy attached.',
    rejuvenate:'For each damage counter on this Comfey, move 1 card from the top of your discard pile into your deck, then shuffle your deck. This attack does not heal damage. If fewer cards are discarded, move only those available.',
    extraEnergyDraw:'Draw 1 card for every Energy attached to this Pokémon beyond this attack’s Energy cost.',
    mountainDance:'If you have fewer Prize cards remaining than your opponent, draw cards equal to the number of Prize cards your opponent has remaining. Otherwise, draw nothing.',
    terrainStomp:'If a Stadium is in play, this attack does 130 more damage and discards it.',
    chasmCrash113:'If at least 8 Energy are attached, discard the opponent’s hand.',
    shadowPeck112:'If this Pokémon has room for a Tool, take 1 Tool attached to the opponent’s Active Pokémon and attach it to this Pokémon.',
    captivate114:'You may repeatedly discard 1 attached Energy from this Pokémon to choose and discard up to 2 cards from your opponent’s hand each time.',
    predatorPlunge114:'Knock Out the opponent’s Active Pokémon if it has at least 1 Water Energy attached (Basic or Special). Other Energy types do not count.',
    scavengeItems111:'Choose up to 2 Item cards from your discard pile and put them into your hand.',
    furiousJab111:'Flip 3 coins, or 6 if this Pokémon has 60 HP or less remaining. Deal 20 damage per heads.',
    endeavorousFlight112:'This attack does 10 damage plus 10 for each card in your discard pile. If your discard pile has more than 20 cards, it does no damage.',
    unfairFight112:'This attack does 100 extra damage if your opponent has more Pokémon in play than you.',
    beakInvasion112:'Choose 0–5 cards to discard from the top of the opponent’s deck. The attack loses 20 damage per discarded card.',
    goodDreams114:'You can use this move while Asleep. Choose up to 3 Basic Energy from your Energy supply and attach them one at a time to your Benched Pokémon.',
    startlingSnore113:'If the target has a Special Condition, do 100 more damage; then remove its Special Conditions.',
    foodRush113:'Look at the top 3 cards of your deck. Put any Item cards among them into your hand; shuffle the others into your deck.',
    leadTheWay:'Your opponent draws 1 card. If it is a Basic Pokémon, discard it from their hand.',
    wickedFlock111:'Choose 1 opposing Pokémon. Put 4 damage counters on it for each Murkrow you have in play (including your Active Pokémon).',
    bidoofGnaw111:'This attack does 40 more damage if the opponent’s Active Pokémon is Fighting type.',
    hibernate114:'If this Pokémon has at least 3 Energy attached, prevent attack damage to it during your opponent’s next turn; discard its Energy when the protection expires.',
    exactSixPrizes113:'This attack does 80 more damage when exactly 5 Prize cards remain.',
    flyOff114:'You may switch this Pokémon with one of your Benched Pokémon. If you switch, attach 1 Basic Energy from your Energy supply to the new Active Pokémon.',
    windStorm114:'Discard up to 2 attached Energy from this Pokémon, choosing each one separately.',
    voltSwitch112:'If this Pokémon has Lightning Energy attached, you may switch it with one of your Benched Pokémon.',
    herding114:'For each Bouffalant you have in play, you may attach 1 Basic Energy from your discard pile to one of your Pokémon.',
    rearUp113:'If this Pokémon is damaged by an attack on the opponent’s next turn, discard 1 Energy from the attacker.'
  });
  function summarizeEffect(effect){
    if(!effect||effect.type==='noop')return '';
    const n=Number(effect.amount||0),target=String(effect.target||'');
    if(effect.type==='lentalRule')return florioRuleSummary[effect.rule]||`Resolve the ${String(effect.rule||'special').replace(/([a-z])([A-Z])/g,'$1 $2').replace(/\d+$/,'')} effect.`;
    if(effect.type==='sequence')return (effect.effects||[]).map(summarizeEffect).filter(Boolean).join(' ');
    if(effect.type==='coinFlip')return 'Flip a coin. '+(effect.heads?'On heads: '+summarizeEffect(effect.heads):'')+(effect.tails?' On tails: '+summarizeEffect(effect.tails):'');
    if(effect.type==='fieldCountDamage')return `Deal ${n} extra damage for each ${effect.filter?.name||'qualifying Pokémon'} you have in play.`;
    if(effect.type==='damageRule')return [effect.ignoreWeakness?'Ignore Weakness.':'',effect.ignoreResistance?'Ignore Resistance.':'',effect.ignoreEffects?'Ignore effects on the Defending Pokémon.':''].filter(Boolean).join(' ');
    if(effect.type==='actionLock')return `Your opponent cannot play ${effect.cardType==='SpecialEnergy'?'Special Energy':effect.cardType==='Tool'?'Pokémon Tools':effect.cardType==='Trainer'?'Trainer cards':effect.cardType||'those cards'} during their next turn.`;
    if(effect.type==='discardTop')return `Discard ${n||1} card${n===1?'':'s'} from the top of ${effect.side==='opponent'?'your opponent’s':'your'} deck.`;
    if(effect.type==='status')return `Make ${target==='self'?'this Pokémon':"the opponent’s Active Pokémon"} ${String(effect.status||'affected')}.`;
    if(effect.type==='healSelf')return `Heal ${n} damage from this Pokémon.`;
    if(effect.type==='heal')return `Heal ${n} damage from the chosen Pokémon.`;
    if(effect.type==='selfDamage')return `This Pokémon also takes ${n} damage.`;
    if(effect.type==='draw')return `Draw ${n||1} card${n===1?'':'s'}.`;
    if(effect.type==='discardEnergyCard'||effect.type==='discardEnergy')return `Discard ${effect.amount==='all'?'all':n||1} attached ${effect.energyType||'Energy'} ${effect.amount==='all'?'cards':'card(s)'} from ${target==='self'?'this Pokémon':'the selected Pokémon'}.`;
    if(effect.type==='attachEnergy')return `Attach ${n||1} ${effect.energyType||'Energy'} Energy from ${effect.source==='hand'?'your hand':effect.source||'the Energy Zone'} to ${target==='self'?'this Pokémon':'a Pokémon'}.`;
    if(effect.type==='benchDamage')return `Deal ${n} damage to ${effect.all?'each ':''}${effect.side==='self'?'your':'the opponent’s'} Benched Pokémon.`;
    if(effect.type==='benchCountDamage')return `Deal ${n} additional damage per qualifying ${effect.pokemonType||''} Benched Pokémon.`;
    if(effect.type==='energyDamage')return `Damage scales by ${Number(effect.amount||10)} for each qualifying attached Energy.`;
    if(effect.type==='coinDamage')return `Flip ${effect.coins||1} coins; deal ${effect.amount||10} damage per heads.`;
    if(effect.type==='bonusDamage')return `Deal ${n} additional damage when the condition is met${effect.condition?.type==='opponentMatches'&&effect.condition.filter?.subtype?' (opponent has '+effect.condition.filter.subtype+' type)':''}.`;
    if(effect.type==='switch')return `Switch ${effect.side==='opponent'?'your opponent’s':'your'} Active Pokémon with a Benched Pokémon.`;
    if(effect.type==='lock')return `Prevent ${effect.target==='self'?'this Pokémon':'the target'} from ${effect.action||'acting'} for the specified turn.`;
    if(effect.type==='searchChosen')return `Search your ${effect.source||'deck'} for ${effect.amount||1} matching card(s).`;
    if(effect.type==='nextAttackBonus')return `Deal ${n} more damage with the named attack next time.`;
    if(effect.type==='damageFromDamage')return 'Damage depends on damage counters already placed.';
    if(effect.type==='reorderTop')return `Look at and rearrange the top ${effect.count||1} cards of your deck.`;
    if(effect.type==='neoRule')return ''; // Printed rule text is displayed on the attack; no placeholder for plain damage.
    return `Resolve ${String(effect.type||'special').replace(/([a-z])([A-Z])/g,'$1 $2')} effect.`;
  }
  function attackDescription(attack){
    if(!attack)return '';
    if(attack.effect?.condition?.type==='cel25cBirthday')return 'LuckyDex birthday rule: Flip a coin to see if it is your birthday. On heads, flip again: heads deals 80 damage and celebrates with confetti; tails deals 30. If the first flip is tails, deal 30 damage. No birthday registration is required.';
    // Explicit LuckyDex hybrid rule, intentionally different from printed TCG text.
    if(attack.effect?.rule==='ex4:10:1')return 'LuckyDex hybrid rule: Flip 5 coins. For each heads, discard the next Basic Energy from your Energy Zone, if available. This attack does 30 damage for each Fire or Fighting Energy discarded this way. Other Energy types are discarded but do not add damage.';
    if(attack.effect?.rule==='swsh11GeoCannon')return 'LuckyDex hybrid rule: Flip a coin. On heads, if available, take the next Basic Energy from your Energy Zone. Otherwise discard the top card of your physical deck. If you took or discarded an Energy card, do 100 more damage and attach that Energy to this Pokémon.';
    if(attack.effect?.rule==='swsh11FloeReturn')return 'LuckyDex hybrid rule: Return any amount of attached Water Energy from your Pokémon. Basic Energy returns to the Energy Zone; physical Special Energy returns to your deck. Shuffle the returned Energy into its destination. Deal 40 damage per Energy card returned.';
    if(attack.effect?.rule==='swsh11UpstreamSpirits')return 'LuckyDex hybrid rule: Deal 20 damage for each Basic Energy in your discard pile (including the Energy discard ledger). Return discarded Zone Energy to the Energy Zone and physical Basic Energy to your deck, then shuffle. Special Energy and the Lost Zone are not affected.';
    const zoneSpec=effects.zoneSampleSpec(attack);
    if(zoneSpec){const {count,types,base,amount,both,mode}=zoneSpec,typed=types.join(' or ');
      const sample=both?'Flip 1 coin for each player. On heads, take the next Basic Energy from that player’s Energy Zone, if available.':`Flip ${count} ${count===1?'coin':'coins'}. For each heads, take the next Basic Energy from your Energy Zone, if available.`;
      const damage=base?` Deal ${base} damage plus ${amount} for each ${typed} Energy taken.`:` Deal ${amount} damage for each ${typed} Energy taken.`;
      const destination=mode==='attach'?' Attach the matching Energy to one of your Pokémon; discard other types.':mode==='return'?' Return and shuffle matching Energy into your Energy Zone; discard other types.':' Discard all Energy taken, including non-matching types.';
      return 'LuckyDex hybrid rule: '+sample+damage+destination;
    }
    if(attack.effect?.type==='xy7ThunderRod')return 'LuckyDex hybrid rule: Flip 4 coins. For each heads, you may attach 1 Lightning Energy from the top 4 Energy Zone units to this Pokémon. Return and shuffle all unused units into the Energy Zone.';
    const printed=typeof attack.text==='string'&&attack.text.trim()?attack.text:typeof attack.printedText==='string'&&attack.printedText.trim()?attack.printedText:'';
    const detail=printed||summarizeEffect(attack.effect);
    const special=attack.requiresAsleep?'This Pokémon must be Asleep to use this attack. ':'';
    return (special+detail).trim()||(Number(attack.damage)>0?`Deal ${Number(attack.damage)} damage.`:'No additional effect.');
  }
  function cardRulesHtml(card,availability,options){
    const text=value=>typeof value==='string'?value:Array.isArray(value)?value.filter(v=>typeof v==='string').join(' '):'';
    const paragraph=value=>value?`<p>${esc(value)}</p>`:'';
    const abilities=cardAbilities(card);
    const abilityName=ability=>card.source!=='tcg'?'Ability':ability.printedPowerType==='body'?'Poké-Body':ability.printedPowerType==='power'?'Poké-Power':'Pokémon Power';
    const abilityHtml=abilities.map(ability=>`<article><div><b>${esc(abilityName(ability))} · ${esc(ability.name||'Ability')}</b></div>${paragraph(ability.effect?.rule==='swsh11MoonParty'?'LuckyDex hybrid rule: While Active, choose each Benched Clefairy once to search for Psychic Energy. If there is no physical Basic Psychic Energy in your deck, flip a coin for that search; on heads take one Psychic Energy from the Energy Zone, on tails leave the Zone unchanged. You may stop early.':ability.effect?.rule==='swsh11GlaciatedWorld'?'LuckyDex hybrid rule: Once per turn, flip a coin. On heads, take the next Energy Zone unit if available. Attach it to one of your Pokémon if it is Water; otherwise discard it. On tails (or an empty Energy Zone), take the top physical deck card; attach it if it is Water Energy, otherwise discard it.':text(ability.text)||summarizeEffect(ability.effect))}${paragraph(ability.effect?.rule==='sv3DustField'?'LuckyDex compact-board rule: the opponent is limited to TWO Benched Pokémon while this Pokémon is Active. They discard down to two, without awarding Prizes. The lower limit wins.':text(ability.timing))}</article>`).join('');
    const handEnergyNote=card.id==='ex15-95'&&currentBattle?.format==='classic'?'<p><b>Fellow Boost:</b> This needs a Basic Energy card in your hand, not the Energy Zone. Mr. Stone\'s Project can retrieve Basic Energy into your hand.</p>':'';
    const attacks=(card.attacks||[]).map((attack,i)=>`<article><div><b>${esc(attack.name)}</b><strong>${esc(options?.damagePreviews?.[i]?.text??attack.damageText??attack.damage??0)}</strong></div>${energyCostHtml(availability?.[i]?.cost??attack.cost)}${paragraph(attackDescription(attack))}${paragraph(availability?.[i]?.reason)}</article>`).join('');
    const subtype=card.trainerSubtype||card.trainerType||'Trainer';
    const defaultTiming=subtype==='Supporter'?'You may play only 1 Supporter during your turn.':subtype==='Tool'?'Attach to 1 of your Pokémon that does not already have a Tool.':subtype==='Stadium'?'Only 1 Stadium may be in play.':'';
    // Keep the printed Trainer effect intact, but explain the Classic Energy
    // Zone adaptation next to it when the original assumes Energy in deck.
    const florioAdaptation=card.id==='SNAPFLORIO-119'?'<p><b>Classic Energy Zone adaptation:</b> Each player attaches the next Basic Energy from their ordered Energy Zone to their Active Pokémon (in addition to their normal once-per-turn Energy attachment). If a supply is empty, generated Basic Energy already in hand can be used instead.</p>':'';
    const classicAdaptation=card.id==='gym2-124'?'<p><b>Classic 30 adaptation:</b> Flip 3 coins. For each heads, add 1 Fire Energy card from your Energy Zone to your hand (if available). For each tails, discard the top card of your deck (if any). The gained Energy uses your normal hand-Energy attachment, without using your normal Energy Zone attachment.</p>':'';
    const discoveryAdaptation=card.id==='neo2-48'||card.id==='neo2-51'?'<p><b>Classic compact-board adaptation:</b> This game has three Bench slots. Count the four named Unown across your Active Pokémon and Bench rather than requiring four Benched Unown.</p>':card.id==='neo2-44'||card.id==='neo2-75'?'<p><b>Classic Energy Zone adaptation:</b> Basic Energy is generated separately, so this effect supplies the corresponding Basic Energy directly from the Energy Zone.</p>':'';
    const trainer=card.kind==='trainer'?`<article><div><b>${esc(card.name)}</b><strong>${esc(subtype)}</strong></div>${card.printedText&&['Schoolgirl','Schoolboy'].includes(card.name)?'<p><b>LuckyDex five-Prize rule</b></p>':''}${paragraph(text(card.text)||text(card.printedRules)||summarizeEffect(card.effect))}${classicAdaptation}${florioAdaptation}${paragraph(text(card.timing)||defaultTiming)}</article>`:'';
    const energy=card.kind==='energy'?`<article><div><b>${esc(card.name)}</b><strong>${card.specialEnergy?'Special Energy':'Basic Energy'}</strong></div>${paragraph(text(card.text)||summarizeEffect(card.effect))}</article>`:'';
    const unionRule=card.pokemonVUnion?`<article><div><b>V-UNION rule · Piece ${Number(card.vUnionPart)} of 4</b></div>${paragraph(text(card.text))}${paragraph('Open your discard pile to assemble the four pieces.')}</article>`:'';
    const heldItem=card.heldItem?`<article><div><b>Held item · ${esc(card.heldItem)}</b></div>${paragraph(text(card.heldItemText))}</article>`:'';
    return unionRule+heldItem+abilityHtml+handEnergyNote+attacks+trainer+energy+discoveryAdaptation+(options?.developer?paragraph(supportText(card)):'');
  }
  function energyCostHtml(cost){
    const letters=(Array.isArray(cost)?cost.join(''):String(cost||'')).split('').filter(Boolean);
    if(!letters.length)return '<span class="tcgp-cost-empty">No Energy</span>';
    const labelFor=letter=>({G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',Y:'Fairy',C:'Colorless',N:'Dragon'}[letter]||letter);
    return `<span class="tcgp-cost">${letters.map(letter=>energyIconHtml(labelFor(letter),{className:'cost'})).join('')}</span>`;
  }
  function slotTools(slot){
    return slot?[slot.tool,...(slot.extraTools||[])].filter(Boolean):[];
  }
  function buildInspectSpec(side,zone,index,toolIndex){
    return { side:side||'player', zone:zone||'active', index:Number(index||0), toolIndex:Number(toolIndex||0) };
  }
  function resolveInspect(state,spec){
    if(!state)return null;
    const probe=spec||battleInspect||buildInspectSpec('player','active',0);
    const sideName=probe.side==='opponent'?'opponent':'player';
    const side=state.sides?.[sideName];
    if(!side)return null;
    if(['discard','stadium','tool-active','tool-bench'].includes(probe.zone)){
      const slot=probe.zone==='tool-active'?side.active:probe.zone==='tool-bench'?(core.benchSlotAt?core.benchSlotAt(side,probe.index):side.bench?.[probe.index]):null;
      const ref=probe.zone==='discard'?side.discard?.[probe.index]:probe.zone==='stadium'?(Number(probe.index)===1?state.snap99SecondStadium:state.stadium):slotTools(slot)[Number(probe.toolIndex||0)];
      if(!ref)return null;const card=data.cardById(ref.cardId);return {spec:probe,sideName,zone:probe.zone,slot:null,ref,card,title:card?.name||ref.cardId,subtitle:probe.zone==='stadium'?'Stadium in play':slot?'Attached Pokémon Tool':`${sideName==='player'?'Your':'CPU'} discard pile`};
    }
    if(probe.zone==='hand'){
      const ref=side.hand?.[Number(probe.index)||0];
      if(!ref)return null;
      const card=data.cardById(ref.cardId);
      return { spec:probe, sideName, zone:'hand', slot:null, ref, card, title:card?.name||ref.cardId, subtitle:`${sideName==='player'?'Your':'CPU'} hand card` };
    }
    if(probe.zone==='bench'){
      const slot=core.benchSlotAt?core.benchSlotAt(side,Number(probe.index)||0):side.bench?.[Number(probe.index)||0];
      if(!slot)return null;
      const card=data.cardById(slot.cardId);
      return { spec:probe, sideName, zone:'bench', slot, ref:null, card, title:card?.name||slot.cardId, subtitle:`${sideName==='player'?'Your':'CPU'} Bench` };
    }
    const slot=side.active;
    if(!slot)return null;
    const card=data.cardById(slot.cardId);
    return { spec:buildInspectSpec(sideName,'active',0), sideName, zone:'active', slot, ref:null, card, title:card?.name||slot.cardId, subtitle:`${sideName==='player'?'Your':'CPU'} Active Pokémon` };
  }
  function inspectAttrs(side,zone,index){
    return `data-tcgp-action="inspect-card" data-side="${esc(side)}" data-zone="${esc(zone)}" data-index="${Number(index||0)}"`;
  }
  function toolInspectAttrs(side,zone,index,toolIndex){
    return `${inspectAttrs(side,'tool-'+zone,index)} data-tool-index="${Number(toolIndex||0)}"`;
  }
  function attachedToolLinksHtml(info,index){
    if(!info?.slot)return'';
    return slotTools(info.slot).map((ref,toolIndex)=>{
      const card=data.cardById(ref.cardId),name=card?.name||ref.cardId||`Tool ${toolIndex+1}`;
      return `<button class="tcgp-battle-action secondary" ${toolInspectAttrs(info.sideName,info.zone,index,toolIndex)}>Inspect ${esc(name)}</button>`;
    }).join('');
  }
  function logText(entry){
    if(entry.type==='rockPaperScissors')return `${entry.reason||'Dan'}: You chose ${entry.playerChoice}, CPU chose ${entry.opponentChoice} — ${entry.result==='tie'?'tie, play again':(entry.result==='win')===(entry.side==='player')?'you win':'CPU wins'}`;
    if(entry.type==='swsh2TopEntry')return `${entry.side==='player'?'You':'CPU'} used Top Entry: ${cardName(entry.cardId)}`;
    if(entry.type==='swsh2Nugget')return `${entry.side==='player'?'You':'CPU'} played Nugget from the turn draw`;
    if(entry.type==='turn')return`Turn ${entry.turnNumber}: ${entry.side==='player'?'Your':'CPU'} turn`;
    if(entry.type==='attack')return`${entry.side==='player'?'You':'CPU'} used ${entry.attack} for ${entry.damage}${entry.damageReason?` (${entry.damageReason})`:''}`;
    if(entry.type==='ko')return`${cardName(entry.cardId)} was Knocked Out`;
    if(entry.type==='xy6SkyFieldLeft')return'Sky Field left play — discard Benched Pokémon down to five';
    if(entry.type==='xy6SkyFieldBenchDiscard')return`${entry.side==='player'?'You':'CPU'} discarded ${cardName(entry.cardId)} and all attached cards (Sky Field)`;
    if(entry.type==='search')return`${entry.side==='player'?'You':'CPU'} found ${cardName(entry.cardId)}`;
    if(entry.type==='pokemonTraderReveal')return`${entry.side==='player'?'You':'CPU'} traded ${cardName(entry.fromHand)} for ${cardName(entry.fromDeck)}`;
    return actionEventText(entry);
  }

  function latestBattleLogText(log,format=logText){
    for(let i=log.length-1;i>=0;i--){const text=format(log[i]);if(text)return text;}
    return '';
  }

  function actionIndicesFor(predicate){const out=[];battleActionCache.forEach((action,index)=>{if(predicate(action))out.push(index);});return out;}
  // A legal attack/Power option targeting an in-play Pokemon must be chosen
  // on that Pokemon's physical slot, never from a duplicate-name text list.
  // The effectSelection UID is the existing battle-engine target contract.
  function boardTargetForAction(state,action){
    if(!state||!action)return null;
    const uid=action.effectSelection;
    if(typeof uid==='string'&&uid){
      for(const side of ['player','opponent']){
        const ss=state.sides?.[side];if(!ss)continue;
        if(ss.active?.uid===uid)return {side,zone:'active',index:0};
        for(const slot of ss.bench||[])if(slot?.uid===uid)return {side,zone:'bench',index:Number(slot.benchSlot)};
      }
    }
    // Some selectable attacks offer the defending Active as the empty
    // effectSelection alternative to UID-backed Bench targets.
    if(action.type==='attack'&&(uid===''||uid==null)&&/^(?:(?:target|attack) (?:the )?(?:opposing |current )?(?:active|defender|defending pok[eé]mon)|keep current (?:opposing )?active)$/i.test(String(action.choiceLabel||'').trim()))
      return state.sides?.opponent?.active?{side:'opponent',zone:'active',index:0}:null;
    // Standard effect choices use target/benchIndex for attacks and Trainers,
    // but effectTarget/effectBenchIndex for abilities (target is their source).
    // Resolve only occupied physical slots, including friendly heal targets.
    let target,index;
    if(action.type==='ability'){target=action.effectTarget;index=action.effectBenchIndex;}
    else if(['attack','trainer'].includes(action.type)){target=action.effectTarget||action.target;index=action.effectTarget?action.effectBenchIndex:action.benchIndex;}
    else if(['retreat','promote'].includes(action.type)){target='bench';index=action.benchIndex;}
    if(!['active','bench','opponentActive','opponentBench'].includes(target))return null;
    const side=target.startsWith('opponent')?'opponent':'player',zone=target.toLowerCase().endsWith('bench')?'bench':'active';
    const ss=state.sides?.[side],i=zone==='bench'?Number(index):0;
    if(zone==='bench'&&(!Number.isInteger(i)||i<0))return null;
    const slot=zone==='active'?ss?.active:core.benchSlotAt(ss,i);
    return slot?{side,zone,index:i}:null;
  }
  function boardTargetOnlyActions(state,actions,indices){
    if(!Array.isArray(indices)||indices.length<2)return false;
    const rows=indices.map(i=>actions[i]);
    if(rows.some(a=>!a))return false;
    // Do not hide distinct attacks, abilities, copied moves or Energy options
    // behind a generic board tap just because their targets happen to differ.
    const identity=a=>JSON.stringify([a.type,a.cardId,a.attackCardId,a.attackIndex,a.abilityIndex,a.sourceUid,a.handIndex,a.choiceAttackIndex,a.choiceCardId,a.effectEnergyType,a.effectSpecialEnergyUid,a.evolutionCardId,a.copiedEffectSelection,a.type==='ability'?a.target:null,a.type==='ability'?a.benchIndex:null]);
    if(new Set(rows.map(identity)).size!==1)return false;
    const places=rows.map(a=>boardTargetForAction(state,a));
    return places.every(Boolean)&&new Set(places.map(p=>`${p.side}:${p.zone}:${p.index}`)).size===places.length;
  }
  function classicTrainerRestriction(state,side='player'){
    if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==side)return '';
    const s=state.sides?.[side]||{},turn=Number(state.turnNumber);
    if(core.snap99HandPlayBlocked(state,side))return 'SLOW SHUFFLE · Slowpoke allows only 1 card from hand each turn. You have already played yours. Energy Zone attachments and attacks are still available.';
    if(Number(s.ex8TrainerLockUntil||0)>=turn)return 'TRAINERS BLOCKED · Disconnect or High Voltage: Items, Tools and Stadiums cannot be played this turn. Supporters are allowed.';
    if(Number(s.ex7TrainerLockedUntil||0)>=turn)return 'TRAINERS BLOCKED · Opponent attack: Items, Tools and Stadiums cannot be played this turn. Supporters are allowed.';
    if(Number(s.ex8SupporterLockUntil||0)>=turn)return 'SUPPORTERS BLOCKED · Opponent attack: Supporters cannot be played this turn. Other Trainers are allowed.';
    return '';
  }
  function contextActionButton(indices,label,extraClass){
    if(!indices.length)return'';
    if(indices.length===1)return `<button type="button" class="tcgp-live-context-action ${extraClass||''}" data-tcgp-action="battle-action" data-action-index="${indices[0]}">${esc(label)}</button>`;
    return `<button type="button" class="tcgp-live-context-action ${extraClass||''}" data-tcgp-action="open-context-actions" data-action-indices="${indices.join(',')}">${esc(label)}${boardTargetOnlyActions(currentBattle,battleActionCache,indices)?' · TAP TARGET':''}</button>`;
  }
  function energyTargetAttrs(side,zone,index){
    if(side!=='player')return'';
    const hit=battleActionCache.find(action=>action.type==='attach'&&action.target===zone&&(zone!=='bench'||Number(action.benchIndex)===Number(index||0)));
    return hit?`data-energy-target="1" data-energy-zone="${esc(zone)}" data-energy-index="${Number(index||0)}"`:'';
  }
  function benchSwitchActionIndices(actions,benchIndex){
    return (actions||[]).map((action,i)=>({action,i})).filter(({action})=>
      Number(action?.benchIndex)===Number(benchIndex)&&(
        action.type==='retreat'||action.type==='promote'||
        (action.type==='trainer'&&action.target==='bench'&&data.cardById(action.cardId)?.name==='Switch')
      )).map(({i})=>i);
  }
  function pokemonActionIndices(side,zone,index){
    if(side!=='player'||!currentBattle)return[];
    const benchIndex=Number(index||0);
    if(currentBattle.phase==='promote'&&currentBattle.promotionSide==='player'&&zone==='bench')return actionIndicesFor(action=>action.type==='promote'&&Number(action.benchIndex)===benchIndex);
    if(currentBattle.phase!=='battle'||currentBattle.activeSide!=='player'||cpuPending)return[];
    if(zone==='active')return actionIndicesFor(action=>['attack','retreat'].includes(action.type)||(action.type==='ability'&&action.target==='active'));
    if(zone==='bench')return actionIndicesFor(action=>action.type==='ability'&&action.target==='bench'&&Number(action.benchIndex)===benchIndex);
    return[];
  }
  // Board choices stay on the board.  A list of Pokémon with identical names
  // must never collapse into duplicate, indistinguishable text buttons.
  function choiceBoardActions(state,actions,side,zone,index){
    const pending=state?.pendingChoice;
    if(!state||state.phase!=='effectChoice'||state.choiceSide!=='player'||!pending)return [];
    const selectionSide=pending.selectionSide||pending.attackSide||pending.side||'player';
    if(side!==selectionSide)return [];
    return (actions||[]).map((action,i)=>({action,i})).filter(({action})=>action?.type==='effectChoice'&&action.choiceTarget===zone&&(zone!=='bench'||Number(action.choiceBenchIndex)===Number(index||0))).map(({i})=>i);
  }
  function contextualBoardActions(actions,side,zone,index){
    if(!['context-actions','energy-actions'].includes(battleOverlay))return [];
    if(battleOverlay==='context-actions'&&!boardTargetOnlyActions(currentBattle,actions,battleContextActionIndices))return [];
    return battleContextActionIndices.filter(i=>{
      const a=actions?.[i],target=boardTargetForAction(currentBattle,a);
      if(target)return target.side===side&&target.zone===zone&&(zone!=='bench'||target.index===Number(index));
      return side==='player'&&a&&((a.type==='retreat'||a.type==='promote')&&zone==='bench'&&Number(a.benchIndex)===Number(index)||a.type==='trainer'&&a.target===zone&&(zone!=='bench'||Number(a.benchIndex)===Number(index))||a.type==='attach'&&a.target===zone&&(zone!=='bench'||Number(a.benchIndex)===Number(index)));
    });
  }
  function canChooseBoardDirect(state,actions){
    if(state?.phase!=='effectChoice'||state.choiceSide!=='player')return false;
    // Single-source sequential Energy payments need no additional board tap.
    if(['energySource','energyTarget'].includes(state.pendingChoice?.kind)||state.pendingChoice?.kind==='pokemon'&&actions.some(a=>a.choiceTarget&&energyOptionModel(a,state,'player')))return false;
    return ['pokemon','switchBench','narrowGymReturn','skyFieldBenchTrim','attack','energyTarget','energySource','toolCard'].includes(state.pendingChoice?.kind)||['narrowGymReturn','skyFieldBenchTrim'].includes(state.pendingChoice?.special);
  }
  function boardChoiceAttrs(side,zone,index){
    const indices=choiceBoardActions(currentBattle,battleActionCache,side,zone,index);
    if(indices.length&&canChooseBoardDirect(currentBattle,battleActionCache))return `data-tcgp-action="choose-board-card" data-side="${esc(side)}" data-zone="${esc(zone)}" data-index="${Number(index||0)}" aria-label="Select ${esc(slotName(currentBattle,side,zone,index))} for this effect"`;
    const context=contextualBoardActions(battleActionCache,side,zone,index);
    if(context.length)return `data-tcgp-action="choose-board-card" data-side="${esc(side)}" data-zone="${esc(zone)}" data-index="${Number(index||0)}" aria-label="Select ${esc(slotName(currentBattle,side,zone,index))} as the target"`;
    return '';
  }
  function activeBoardChoiceMode(){
    return canChooseBoardDirect(currentBattle,battleActionCache)&&battleActionCache.some(a=>a?.type==='effectChoice'&&a.choiceTarget&&['active','bench'].includes(a.choiceTarget));
  }
  function choiceZoneKind(){return currentBattle?.pendingChoice?.kind||'';}
  function handChoiceActionIndices(index){
    return currentBattle?.phase==='effectChoice'&&currentBattle.choiceSide==='player'&&choiceZoneKind()==='handCard'
      ?battleActionCache.map((a,i)=>a?.type==='effectChoice'&&Number(a.choiceHandIndex)===Number(index)?i:-1).filter(i=>i>=0):[];
  }
  function pokemonInteractionAttrs(side,zone,index,slot){
    if(!slot)return inspectAttrs(side,zone,index);
    const boardChoice=boardChoiceAttrs(side,zone,index);if(boardChoice)return boardChoice;
    if(side!=='player')return inspectAttrs(side,zone,index);
    if(zone==='bench'&&currentBattle?.phase==='effectChoice'&&currentBattle?.choiceSide==='player'&&['narrowGymReturn','skyFieldBenchTrim'].includes(currentBattle?.pendingChoice?.special)){
      const actionIndex=battleActionCache.findIndex(action=>action.type==='effectChoice'&&action.choiceTarget==='bench'&&Number(action.choiceBenchIndex)===Number(index));
      if(actionIndex>=0)return `data-tcgp-action="battle-action" data-action-index="${actionIndex}" aria-label="Choose ${esc(cardName(slot.cardId))} for the Bench reduction"`;
    }
    const indices=pokemonActionIndices(side,zone,index),activeAttackSurface=currentBattle?.phase==='battle'&&currentBattle?.activeSide==='player'&&zone==='active'&&!cpuPending;
    // A tapped Benched Pokemon should explain why its attacks cannot be used,
    // not silently open a read-only inspector that looks like a broken attack menu.
    const benchActionView=currentBattle?.phase==='battle'&&currentBattle?.activeSide==='player'&&zone==='bench'&&!cpuPending;
    // Classic's compact board must let the user select *any* of their
    // Pokémon, including a Benched Mewtwo without a currently legal attack.
    if(currentBattle?.format==='classic'&&['bench','active'].includes(zone))
      return `data-tcgp-action="open-pokemon-actions" data-side="${esc(side)}" data-zone="${esc(zone)}" data-index="${Number(index||0)}" aria-label="Select ${esc(cardName(slot.cardId))}, ${zone==='bench'?'Benched':'Active'} Pokémon"`;
    if(!indices.length&&!activeAttackSurface&&!benchActionView)return inspectAttrs(side,zone,index);
    return `data-tcgp-action="open-pokemon-actions" data-side="${esc(side)}" data-zone="${esc(zone)}" data-index="${Number(index||0)}"`;
  }
  function cardDropAttrs(side,zone,index){
    if(!currentBattle)return'';
    const benchIndex=Number(index||0);
    const target=side==='opponent'?(zone==='bench'?'opponentBench':'opponentActive'):zone;
    return `data-card-drop-zone="1" data-card-zone="${esc(target)}" data-card-index="${benchIndex}"`;
  }
  function livePokemonActionsHtml(side,zone,index){
    if(side!=='player')return'';
    const parts=[];
    if(currentBattle?.phase==='promote'&&currentBattle?.promotionSide==='player'&&zone==='bench'){
      const promoteIndex=battleActionCache.findIndex(action=>action.type==='promote'&&Number(action.benchIndex)===Number(index||0));
      if(promoteIndex>=0)parts.push(`<button type="button" class="tcgp-live-context-action promote" data-tcgp-action="battle-action" data-action-index="${promoteIndex}">PROMOTE TO ACTIVE</button>`);
      return parts.length?`<div class="tcgp-live-card-actions">${parts.join('')}</div>`:'';
    }
    if(currentBattle?.phase!=='battle')return'';
    if(zone==='active'){
      const attacks=actionIndicesFor(action=>action.type==='attack'&&!action.sourceUid);
      const attackGroups=new Map();
      attacks.forEach(actionIndex=>{const action=battleActionCache[actionIndex],key=`${action.attackCardId||action.cardId}:${action.attackIndex}`;if(!attackGroups.has(key))attackGroups.set(key,[]);attackGroups.get(key).push(actionIndex);});
      const activeCardId=currentBattle?.sides?.player?.active?.cardId;
      const options=core.attackOptions?core.attackOptions(currentBattle,'player'):(data.cardById(activeCardId)?.attacks||[]).map((attack,attackIndex)=>({cardId:activeCardId,attackIndex,attack,previous:false}));
      options.forEach(({cardId:attackCardId,attackIndex,attack,previous,psymimic,technicalMachine})=>{
        const key=`${attackCardId}:${attackIndex}`,indices=attackGroups.get(key)||[],actionIndex=indices[0],availability=core.attackAvailability(currentBattle,'player',attackIndex,attackCardId),cost=core.energyCostLabel(availability.cost),preview=core.attackDamagePreview?.(currentBattle,'player',attackIndex,attackCardId),source=data.cardById(attackCardId);
        const attrs=!indices.length?`data-tcgp-action="explain-unavailable" data-reason="${esc(availability.reason)}" aria-disabled="true"`:indices.length>1?`data-tcgp-action="open-context-actions" data-action-indices="${indices.join(',')}"`:`data-tcgp-action="battle-action" data-action-index="${actionIndex}"`;
        const boardTargetAttack=boardTargetOnlyActions(currentBattle,battleActionCache,indices);
        const blocker=indices.length?cost:(/^Needs /i.test(availability.reason)?availability.reason.replace(/\. Attached:.*$/,'').replace(/\.$/,''):availability.reason.replace(/\.$/,'')),origin=psymimic?`PSYMIMIC · ${String(source?.name||'OPPONENT').toUpperCase()} · `:technicalMachine?'TECHNICAL MACHINE · ':previous?`FROM ${String(source?.name||'PREVIOUS EVOLUTION').toUpperCase()} · `:'';
        parts.push(`<button type="button" class="tcgp-live-context-action attack" title="${esc(availability.reason)}" ${attrs}><b>${esc(attack?.name||'ATTACK')}</b><small>${esc(origin+(indices.length?'Ready · ':'Unavailable · ')+blocker)}${indices.length>1?(attack?.effect?.rule==='founja:flightPath'?' · CHOOSE BENCH ATTACK':attack?.effect?.rule==='expedition:lightningStrike'?' · CHOOSE DAMAGE':attack?.effect?.type==='xy7Exavolt'?' · CHOOSE EFFECT':' · '+(boardTargetAttack?'TAP TARGET':'CHOOSE TARGET')):''}</small><em class="tcgp-live-attack-description">${esc(attackDescription(attack))}</em><strong>${esc(preview?.text??attack?.damageText??attack?.damage??0)} DMG</strong></button>`);
      });
      const retreats=actionIndicesFor(action=>action.type==='retreat');
      if(retreats.length)parts.push(contextActionButton(retreats,'RETREAT · '+core.retreatCost(currentBattle,'player')+' ENERGY · '+retreatPaymentLabel(currentBattle,'player'),'retreat'));
      else if(currentBattle.activeSide==='player'&&currentBattle.sides.player.active){
        const board=currentBattle.sides.player,slot=board.active,cost=core.retreatCost(currentBattle,'player');
        const reason=board.retreated?'Already retreated this turn.':!board.bench.length?'No Benched Pokémon to switch to.':slot.conditions?.sleep?'Asleep: cannot normally retreat.':slot.conditions?.paralysis?'Paralyzed: cannot normally retreat.':Object.values(core.effectiveEnergy(currentBattle,'player',slot)).reduce((n,v)=>n+Number(v||0),0)<cost?'Needs '+cost+' Energy to retreat.':'Retreat is blocked by a battle rule or card effect.';
        parts.push(`<button type="button" class="tcgp-live-context-action retreat" data-tcgp-action="explain-unavailable" data-reason="${esc(reason)}" aria-disabled="true"><b>RETREAT · ${cost} ENERGY</b><small>${esc(reason)}</small></button>`);
      }
      const abilities=actionIndicesFor(action=>action.type==='ability'&&action.target==='active');
      if(abilities.length){const first=battleActionCache[abilities[0]],card=data.cardById(currentBattle?.sides?.player?.active?.cardId),ability=cardAbilities(card)[Number(first?.abilityIndex||0)];parts.push(contextActionButton(abilities,abilities.length>1?'ABILITIES':first?.choiceLabel||ability?.name||'ABILITY','ability'));}
    }else if(zone==='bench'){
      const slot=core.benchSlotAt(currentBattle.sides.player,index);
      for(const opt of (core.benchAttackOptions?.(currentBattle,'player')||[]).filter(o=>o.sourceUid===slot?.uid)){
        const indices=actionIndicesFor(a=>a.type==='attack'&&a.sourceUid===opt.sourceUid&&a.attackIndex===opt.attackIndex),availability=core.attackAvailability(currentBattle,'player',opt.attackIndex,opt.cardId,opt.sourceUid),preview=core.attackDamagePreview(currentBattle,'player',opt.attackIndex,opt.cardId,true,opt.sourceUid);
        const attrs=indices.length>1?`data-tcgp-action="open-context-actions" data-action-indices="${indices.join(',')}"`:indices.length?`data-tcgp-action="battle-action" data-action-index="${indices[0]}"`:`data-tcgp-action="explain-unavailable" data-reason="${esc(availability.reason)}" aria-disabled="true"`;
        parts.push(`<button type="button" class="tcgp-live-context-action attack" ${attrs}><b>${esc(opt.attack.name)}</b><small>BENCH ATTACK · ${esc(indices.length?'Ready · '+core.energyCostLabel(availability.cost):'Unavailable · '+availability.reason)}</small><em class="tcgp-live-attack-description">${esc(attackDescription(opt.attack))}</em><strong>${esc(preview.text)} DMG</strong></button>`);
      }
      const abilities=actionIndicesFor(action=>action.type==='ability'&&action.target==='bench'&&Number(action.benchIndex)===Number(index||0));
      if(abilities.length){const slot=core?.benchSlotAt?core.benchSlotAt(currentBattle?.sides?.player,index):currentBattle?.sides?.player?.bench?.[Number(index||0)],first=battleActionCache[abilities[0]],card=data.cardById(slot?.cardId),ability=cardAbilities(card)[Number(first?.abilityIndex||0)];parts.push(contextActionButton(abilities,abilities.length>1?'ABILITIES':first?.choiceLabel||ability?.name||'ABILITY','ability'));}
      if(currentBattle?.format==='classic'){
        for(const actionIndex of benchSwitchActionIndices(battleActionCache,index)){
          const action=battleActionCache[actionIndex];
          const label=action.type==='promote'?'PROMOTE TO ACTIVE':action.type==='retreat'?'RETREAT ACTIVE → HERE':'PLAY SWITCH → ACTIVE';
          parts.push(`<button type="button" class="tcgp-live-context-action promote" data-tcgp-action="battle-action" data-action-index="${actionIndex}">${label}</button>`);
        }
      }
    }
    return parts.length?`<div class="tcgp-live-card-actions">${parts.join('')}</div>`:'';
  }
  function liveBenchReadOnlyMovesHtml(card){
    if(!card?.attacks?.length)return '<p class="tcgp-live-bench-note">This Benched Pokémon has no attacks.</p>';
    const attacks=card.attacks.map(attack=>`<div class="tcgp-live-bench-move"><b>${esc(attack.name||'Attack')}</b>${energyCostHtml(attack.cost)}<small>${esc(attackDescription(attack))}</small></div>`).join('');
    return `<div class="tcgp-live-bench-note" role="note"><b>Benched Pokémon cannot attack.</b> Use Switch or retreat your Active Pokémon to bring this Pokémon Active. Once Active, its moves will be selectable if the required Energy is attached.</div><div class="tcgp-live-bench-moves"><small>ATTACKS · ACTIVE ONLY</small>${attacks}</div>`;
  }
  function liveAttachedEnergyHtml(info){
    if(!info)return'';
    const entries=Object.entries(info.energyPool||{}).filter(([,n])=>n>0);
    const specialRefs=info.specialEnergy||[];
    const specials=specialRefs.map(ref=>{
      const card=data.cardById(ref.cardId),provides=ref.provides||card?.effect?.provides||{};
      const units=Object.entries(provides).filter(([,n])=>Number(n)>0);
      const name=card?.name||'Special Energy',short=name==='Double Colorless Energy'?'DCE':name.replace(/ Energy$/,'');
      const benefit=units.map(([type,n])=>`${n} ${type}`).join(' + ')||'special';
      // Show just one small type symbol and a number: a full-size Energy
      // icon + its count badge hid most of the artwork on compact cards.
      return `<span class="tcgp-live-special-energy" title="${esc(`${name} · provides ${benefit} Energy`)}" aria-label="${esc(`${name} provides ${benefit} Energy`)}"><b>${esc(short)}</b>${units.map(([type,n])=>`${energyIconHtml(type,{className:'attached',title:`${n} ${type} Energy`})}<span class="tcgp-live-special-energy-count">×${Number(n)}</span>`).join('')}</span>`;
    });
    if(!entries.length&&!specials.length)return'';
    const label=[...entries.map(([type,n])=>`${n} ${type}`),...specialRefs.map(ref=>`${data.cardById(ref.cardId)?.name||'Special Energy'}`)].join(' + ');
    const conversionNote=info.conversions?.length?' · Temporary: '+info.conversions.join(', '):'';
    return `<span class="tcgp-live-attached-energy" aria-label="${esc(label+conversionNote)} attached Energy" title="${esc(label+conversionNote)}">${entries.map(([type,n])=>energyIconHtml(type,{className:'attached',count:n,title:`${n} ${type} Energy`})).join('')}${specials.join('')}</span>`;
  }
  function liveToolMiniCardsHtml(side,zone,index,slot,compact){
    const tools=slotTools(slot);
    if(!tools.length)return'';
    return `<span class="tcgp-live-tool-stack ${compact?'compact':''}" aria-label="${tools.length} attached Pokémon Tool${tools.length===1?'':'s'}">${tools.map((ref,toolIndex)=>{
      const card=data.cardById(ref.cardId),art=cardArtUrl(ref.cardId,side),name=card?.name||ref.cardId||`Tool ${toolIndex+1}`;
      const choice=battleActionCache.findIndex(a=>a?.type==='effectChoice'&&currentBattle?.phase==='effectChoice'&&currentBattle.choiceSide==='player'&&currentBattle.pendingChoice?.kind==='toolCard'&&a.choiceToolIndex===toolIndex&&a.choiceCardId===ref.cardId&&a.choiceTarget===zone&&(zone!=='bench'||Number(a.choiceBenchIndex)===Number(index)));
      const attrs=choice>=0?`data-tcgp-action="battle-action" data-action-index="${choice}"` : toolInspectAttrs(side,zone,index,toolIndex);
      return `<button type="button" class="tcgp-live-tool-mini ${choice>=0?'tool-choice-eligible':''}" style="--tool-i:${toolIndex}" ${attrs} aria-label="${choice>=0?'Choose':'Inspect'} attached Tool ${esc(name)}">${art?`<img src="${esc(art)}" alt="${esc(name)}">`:`<span>${esc(String(name).slice(0,1))}</span>`}</button>`;
    }).join('')}</span>`;
  }
  function liveCardHtml(slot,opts){
    const settings=opts||{},compact=!!settings.compact,side=settings.side||'player',zone=settings.zone||'active',index=Number(settings.index||0),showActions=settings.showActions!==false,energyAttrs=energyTargetAttrs(side,zone,index),dropAttrs=cardDropAttrs(side,zone,index);
    if(!slot)return `<div data-board-slot="${side}-${zone}-${index}" class="tcgp-live-card-wrap ${compact?'compact':''}" ${dropAttrs}><button type="button" class="tcgp-live-card ${compact?'compact ':''}empty" ${inspectAttrs(side,zone,index)} ${energyAttrs}><span>${zone==='active'?'ACTIVE':'BENCH '+(index+1)}</span></button></div>`;
    const info=hpInfo(slot,side),card=info.card,art=cardArtUrl(slot.cardId,side),conditions=[...Object.keys(slot.conditions||{}).filter(key=>slot.conditions[key]).map(key=>key.toUpperCase()),...(slot.cardId==='SNAP99-151'?[effects.snap99BubbleIntact(slot)?'BUBBLE INTACT':'BUBBLE BROKEN']:[]),...(slot.snap99TransformCard?['COPIED: '+cardName(slot.snap99TransformCard)]:[]),...(effects.fossilDittoCopy(currentBattle,side,slot,data.cardById)?['TRANSFORM: '+effects.fossilDittoCopy(currentBattle,side,slot,data.cardById).name]:[]),...(slot.wpColoring?['PAINT: '+slot.wpColoring.toUpperCase()]:[]),...(slot.wpLightningRod?['LIGHTNING ROD']:[])].join(' · '),interactionAttrs=pokemonInteractionAttrs(side,zone,index,slot);
    return `<div data-board-slot="${boardSlotKey(side,zone,index)}" class="tcgp-live-card-wrap ${compact?'compact':''}" ${dropAttrs} ${side==='player'&&currentBattle?.format==='classic'?interactionAttrs:''}><button type="button" class="tcgp-live-card ${compact?'compact':''}" ${interactionAttrs} ${energyAttrs}>${slot.vUnionParts?.length===4?`<span aria-label="Assembled V-UNION" style="position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;overflow:hidden;">${slot.vUnionParts.map(r=>`<img style="position:static;width:100%;height:100%;object-fit:fill;" src="${esc(cardArtUrl(r.cardId,side))}" alt="">`).join('')}</span>`:art?`<img src="${esc(art)}" alt="${esc(card?.name||slot.cardId)}">`:''}<span class="tcgp-live-hp" data-max-hp="${Number(info.hp)}" aria-label="${Number(info.left)} of ${Number(info.hp)} HP" title="${Number(info.left)} / ${Number(info.hp)} HP">${info.left}</span>${conditions?`<span class="tcgp-live-condition">${esc(conditions)}</span>`:''}${liveAttachedEnergyHtml(info)}<span class="tcgp-live-name">${esc(card?.name||slot.cardId)}</span></button>${liveToolMiniCardsHtml(side,zone,index,slot,compact)}${showActions?livePokemonActionsHtml(side,zone,index):''}</div>`;
  }
  function liveBenchHtml(sideName,bench){
    const slots=[];
    const limited=currentBattle?.format==='classic'&&currentBattle?.stadium?.cardId==='gym1-124'&&currentBattle?.pendingChoice?.special!=='narrowGymReturn';
    const sideState=currentBattle?.sides?.[sideName]||{bench:bench||[],benchLimit:limited?2:3};
    // A knockout can leave an old physical slot 2 populated. Normalize here
    // as well as in the engine so no occupied Pokémon becomes invisible.
    core?.normalizeBenchSlots?.(sideState);
    for(let i=0;i<Math.min(8,Math.max(Number(sideState.benchLimit??3),sideState.bench?.length||0));i++){const slot=core?.benchSlotAt?core.benchSlotAt(sideState,i):(bench?.[i]||null);slots.push(liveCardHtml(slot,{compact:true,side:sideName,zone:'bench',index:i,showActions:false}));}
    return slots.join('');
  }
  function classicOpponentHandRevealed(battle){
    if(battle?.format!=='classic'||!effects?.findPassiveRule)return false;
    for(const slot of [battle.sides?.player?.active,...(battle.sides?.player?.bench||[])].filter(Boolean)){
      if(slot.conditions?.sleep||slot.conditions?.paralysis||slot.conditions?.confusion)continue;
      if(effects.findPassiveRule(battle,'player',slot,'fossilClairvoyance',data.cardById))return true;
    }
    return false;
  }
  function liveOpponentHandHtml(side){
    const sleeve=sleeveArtPath('opponent'),visible=Math.min(5,side.hand.length),reveal=classicOpponentHandRevealed(currentBattle);
    const backs=(reveal?side.hand.slice(0,visible).map((ref,i)=>{
      const card=data.cardById(ref.cardId),art=cardArtUrl(ref.cardId,'opponent');
      return `<i style="--i:${i}" title="${esc(card?.name||ref.cardId)}">${art?`<img src="${esc(art)}" alt="${esc(card?.name||ref.cardId)}">`:`<span>${esc(card?.name||ref.cardId)}</span>`}</i>`;
    }):Array.from({length:visible},(_,i)=>`<i style="--i:${i};${sleeve?`background-image:url('${esc(sleeve)}');`:''}"></i>`)).join('');
    return `<div data-hand-side="opponent" class="tcgp-live-hand-backs ${reveal?'is-revealed':''}" style="--back-count:${visible}" aria-label="Opponent hand ${side.hand.length} cards${reveal?', revealed by Clairvoyance':''}">${backs}<b>${side.hand.length}</b></div>`;
  }
  // Facing labels are always relative to the viewing player, not the card owner.
  function reversibleStadiumModel(cardId,primarySide,viewer='player'){
    if(!['player','opponent'].includes(primarySide))return null;
    const primary={ 'xy9-110':'Darkness attacks +10 vs opposing Active (before Weakness/Resistance)', 'xy8-145':'Bench limited to 3 Pokémon', 'xy10-94':'Protected from Confusion and Poison'}[cardId];
    const secondary={ 'xy9-110':'Metal Pokémon take 10 less attack damage (after Weakness/Resistance)', 'xy8-145':'Grass, Fire and Water attacks −20', 'xy10-94':'Protected from Sleep and Paralysis'}[cardId];
    return primary?{your:primarySide===viewer?primary:secondary,opposing:primarySide===viewer?secondary:primary,primarySide}:null;
  }
  function reversibleStadiumActionModel(action,side='player',viewer=side){
    const choices={'xy9-110':['selfDown','opponentDown'],'xy8-145':['selfBench','opponentBench'],'xy10-94':['selfCP','selfSP']}[action?.cardId];
    if(action?.type!=='trainer'||!choices?.includes(action.effectSelection))return null;
    return reversibleStadiumModel(action.cardId,action.effectSelection===choices[0]?side:side==='player'?'opponent':'player',viewer);
  }
  function reversibleStadiumInPlayModel(ref,viewer='player'){
    if(!ref)return null;
    const primary=ref.cardId==='xy9-110'?(ref.xy9DownSide||ref.ownerSide):ref.cardId==='xy8-145'?ref.xy8BenchSide:ref.cardId==='xy10-94'?(ref.xy10ChaosMode==='cp'?ref.xy10ChaosSide:ref.xy10ChaosSide==='player'?'opponent':ref.xy10ChaosSide==='opponent'?'player':null):null;
    return reversibleStadiumModel(ref.cardId,primary,viewer);
  }
  function stadiumFacingHtml(model){return model?`<div class="tcgp-stadium-facing"><div><small>OPPONENT'S SIDE</small><p>${esc(model.opposing)}</p></div><div><small>YOUR SIDE</small><p>${esc(model.your)}</p></div></div>`:'';}
  function reversibleStadiumChoicesHtml(actions,indices,selected=-1){
    const rows=indices.map(i=>({i,model:reversibleStadiumActionModel(actions[i])})).filter(r=>r.model);
    if(rows.length!==2)return '';
    const picked=rows.find(r=>r.i===selected);
    return `<div class="tcgp-stadium-orientation"><b>Choose Stadium orientation</b><p class="tcgp-live-play-hint">Select a facing, then confirm. Both sides are affected.</p>${rows.map(r=>`<button type="button" class="tcgp-battle-action ${r.i===selected?'':'secondary'}" aria-pressed="${r.i===selected}" data-tcgp-action="stadium-facing" data-action-index="${r.i}">${esc('Your side: '+r.model.your)}<span class="tcgp-stadium-opposing">${esc('Opponent: '+r.model.opposing)}</span></button>`).join('')}${picked?stadiumFacingHtml(picked.model):''}<button type="button" class="tcgp-battle-action" data-tcgp-action="battle-action" data-action-index="${picked?.i??-1}" ${picked?'':'disabled'}>CONFIRM STADIUM</button><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="close-overlay">CANCEL</button></div>`;
  }
  function centerHandActionIndices(actions,handIndex){
    const allowed=new Set(['setupActive','setupBench','bench','legendBench','evolve','trainer','attachSpecial','snap99ZipHand','swsh8Pitch','bw7Busybody','sm7FallingStar','sm8HandAbility','sm11ElectricSwamp']);
    const index=Number(handIndex);
    return (actions||[]).map((action,actionIndex)=>({action,actionIndex})).filter(row=>allowed.has(row.action?.type)&&Number(row.action?.handIndex)===index).map(row=>row.actionIndex);
  }
  function directHandDropActionIndex(actions,battle,handIndex,zone,index){
    if(!battle)return -1;
    const idx=Number(handIndex),benchIndex=Number(index||0),list=actions||[],player=battle.sides?.player||{},find=predicate=>list.findIndex(action=>Number(action?.handIndex)===idx&&predicate(action));
    if(battle.phase==='setup'&&battle.setupSide==='player'){
      if(zone==='active')return find(action=>action.type==='setupActive');
      if(zone==='bench')return find(action=>action.type==='setupBench'&&Number(action.benchIndex)===benchIndex);
      return -1;
    }
    if(battle.phase==='battle'&&battle.activeSide==='player'){
      if(zone==='active'&&list.some(action=>Number(action.handIndex)===idx&&reversibleStadiumActionModel(action)))return -1; // never silently pick a facing
      const special=find(action=>action.type==='attachSpecial'&&action.target===zone&&(!String(zone).toLowerCase().includes('bench')||Number(action.benchIndex)===benchIndex));
      if(special>=0)return special;
      const trainer=find(action=>action.type==='trainer'&&action.target===zone&&(!String(zone).toLowerCase().includes('bench')||Number(action.benchIndex)===benchIndex));
      if(trainer>=0)return trainer;
      // Trainers without a target use the player's Active area as the general
      // play surface. Targeted Trainers still resolve only on the Pokémon they
      // were dropped onto, so healing / Tool / similar plays need no chooser.
      const untargetedTrainer=zone==='active'?find(action=>action.type==='trainer'&&action.target==null&&action.effectTarget==null):-1;
      if(untargetedTrainer>=0)return untargetedTrainer;
      if(zone==='active'){const busybody=find(action=>['snap99ZipHand','swsh8Pitch','bw7Busybody','sm7FallingStar','sm8HandAbility','sm11ElectricSwamp'].includes(action.type));if(busybody>=0)return busybody;return find(action=>action.type==='evolve'&&action.target==='active');}
      if(zone==='bench'){
        const occupied=core?.benchSlotAt?core.benchSlotAt(player,benchIndex):player.bench?.[benchIndex];
        if(occupied)return find(action=>action.type==='evolve'&&action.target==='bench'&&Number(action.benchIndex)===benchIndex);
        return find(action=>(action.type==='bench'||action.type==='legendBench')&&Number(action.benchIndex)===benchIndex);
      }
    }
    return -1;
  }
  function livePlayerHandHtml(side){
    const handCount=Math.max(1,side.hand.length);
    return `<div class="tcgp-live-hand-fan" style="--hand-count:${handCount}">${side.hand.map((ref,index)=>{
      const card=data.cardById(ref.cardId),art=cardArtUrl(ref.cardId,'player'),choice=handChoiceActionIndices(index),usable=centerHandActionIndices(battleActionCache,index).length>0||choice.length>0;
      return `<div data-hand-index="${index}" class="tcgp-live-hand-wrap ${usable?'playable':''} ${choice.length?'effect-choice-eligible':''} ${battleOverlay==='hand-picker'&&usable?'hand-picker-eligible':''}" style="--hand-i:${index}"><button type="button" class="tcgp-live-hand-card" data-tcgp-action="${choice.length?'choose-hand-card':'open-hand-actions'}" data-index="${index}" ${choice.length?'':'data-tcgp-hand-drag="'+index+'"'}>${art?`<img src="${esc(art)}" alt="${esc(card?.name||ref.cardId)}" draggable="false">`:`<span>${esc(card?.name||ref.cardId)}</span>`}</button></div>`;
    }).join('')||'<span class="tcgp-live-hand-empty">No cards</span>'}</div>`;
  }
  const handLayoutDimensions=new WeakMap();
  function layoutPlayerHand(){
    const host=el('tcgpBattleContent')?.querySelector('.tcgp-live-hand'),fan=host?.querySelector('.tcgp-live-hand-fan');if(!fan||!layout)return;
    const width=host.clientWidth,height=host.clientHeight,previous=handLayoutDimensions.get(fan);
    if(previous?.width===width&&previous?.height===height)return;
    const wraps=[...fan.querySelectorAll('.tcgp-live-hand-wrap')],model=layout.handFan(wraps.length,width,height);handLayoutDimensions.set(fan,{width,height});
    fan.style.width=model.spanWidth+'px';fan.style.setProperty('--card-width',model.cardWidth+'px');fan.style.setProperty('--card-height',model.cardHeight+'px');
    wraps.forEach((node,i)=>{const pose=model.cards[i];node.style.setProperty('--hand-x',pose.x+'px');node.style.setProperty('--hand-y',pose.y+'px');node.style.setProperty('--hand-angle',pose.angle+'deg');node.style.zIndex=pose.zIndex;});
  }
  function livePileHtml(sideName,side,kind){
    const isDiscard=kind==='discard',cardDiscard=(side.discard||[]).filter(ref=>data.cardById(ref.cardId)?.kind!=='energy'),energyCount=Object.values(side.energyDiscard||{}).reduce((n,v)=>n+Math.max(0,Number(v||0)),0)+(side.discard||[]).filter(ref=>data.cardById(ref.cardId)?.kind==='energy').length;
    const count=isDiscard?cardDiscard.length:side.deck.length,top=isDiscard&&count?cardDiscard[count-1]:null,emptyDiscard=isDiscard&&!count;
    const topArt=top?cardArtUrl(top.cardId,sideName):'',sleeve=sleeveArtPath(sideName),backStyle=!isDiscard&&sleeve?`background-image:url('${esc(sleeve)}');`:'';
    const attrs=isDiscard?`data-tcgp-action="open-discard" data-side="${esc(sideName)}"`:'';
    const fallbackText=isDiscard&&top&&!topArt?esc(cardName(top.cardId).slice(0,2).toUpperCase()):(!topArt&&!sleeve&&!isDiscard?'◆':'');
    return `<button type="button" data-pile-side="${esc(sideName)}" data-pile-kind="${esc(kind)}" class="tcgp-live-pile ${isDiscard?'discard':'deck'} ${sideName==='player'?'mine':''}" ${attrs} ${isDiscard?'':'disabled'} aria-label="${isDiscard?'View discard pile':'Deck'} ${count} cards"><span class="tcgp-live-pile-card${emptyDiscard?' empty':''}" style="${topArt?`background-image:url('${esc(topArt)}');`:backStyle}">${fallbackText}</span><b>${count}</b><small>${isDiscard?'DISCARD':'DECK'}</small>${isDiscard?`<span class="tcgp-live-pile-energy-count" aria-label="${energyCount} discarded Energy">⚡${energyCount}</span>`:''}</button>`;
  }
  function livePrizePileHtml(side){
    const count=side.prizes?.length||0,faceUp=(side.prizes||[]).filter(ref=>ref.faceUp).length;
    return `<button type="button" class="tcgp-live-prize-pile" data-tcgp-action="open-prizes" aria-label="View your ${count} remaining Prize cards"><span>PRIZES</span><b>${count}</b>${faceUp?`<small>${faceUp} revealed</small>`:''}</button>`;
  }
  function prizeCardArt(ref){return ref?.faceUp?cardArtUrl(ref.cardId,'player'):'';}
  function prizeCardButton(ref,index,actionIndex){
    const art=prizeCardArt(ref),sleeve=sleeveArtPath('player');
    return `<button type="button" class="tcgp-live-prize-card ${ref?.faceUp?'face-up':'face-down'}" ${actionIndex==null||actionIndex<0?'disabled':`data-tcgp-action="battle-action" data-action-index="${actionIndex}"`} aria-label="Prize ${index+1}${ref?.faceUp?`: ${esc(cardName(ref.cardId))}`:' · face down'}">${art?`<img src="${esc(art)}" alt="${esc(cardName(ref.cardId))}">`:ref?.faceUp?`<span class="tcgp-live-prize-revealed-name">${esc(cardName(ref.cardId))}</span>`:`<span class="tcgp-live-prize-back" style="${sleeve?`background-image:url('${esc(sleeve)}')`:''}">◆</span>`}<small>Prize ${index+1}${ref?.faceUp?' · revealed':''}</small></button>`;
  }
  function livePrizeOverlayHtml(){
    if(battleOverlay!=='prizes'||currentBattle?.format!=='classic')return '';
    const prizes=currentBattle.sides.player.prizes||[];
    return `<div class="tcgp-live-overlay"><button class="tcgp-live-overlay-scrim" type="button" data-tcgp-action="close-overlay" aria-label="Close Prize cards"></button><section class="tcgp-live-sheet tcgp-live-prize-sheet" role="dialog" aria-label="Your Prize cards"><header><h3>Your Prize cards · ${prizes.length} remaining</h3><button class="tcgp-live-sheet-close" type="button" data-tcgp-action="close-overlay" aria-label="Close">×</button></header><p>Face-down cards are hidden until claimed. Revealed Prize cards stay face-up.</p><div class="tcgp-live-prize-grid">${prizes.map((ref,i)=>prizeCardButton(ref,i,null)).join('')}</div></section></div>`;
  }
  function tellRevealFromLogs(entries){
    const peek=(entries||[]).find(entry=>entry.type==='revealPrizes'&&entry.privateTo==='player');if(peek)return {cards:[...(peek.cards||[])],prizes:true,reason:peek.reason||'Eye Opener'};
    const log=(entries||[]).find(entry=>entry.type==='revealHand'&&entry.side==='player'&&entry.reason==='Unown [T] Tell');
    return log?{cards:[...(log.cards||[])],sharedHand:[...(log.sharedHand||[])]}:null;
  }
  function liveHandRevealOverlayHtml(){
    if(battleOverlay!=='hand-reveal'||!battleHandReveal)return '';
    const cards=battleHandReveal.cards||[],prizes=!!battleHandReveal.prizes,prizeReason=battleHandReveal.reason||'Eye Opener';
    const tile=id=>{const art=cardArtUrl(id,prizes?'player':'opponent'),name=data.cardById(id)?.name||id;
      return `<div class="tcgp-live-reveal-card" aria-label="${esc(name)}">${art?`<img src="${esc(art)}" alt="${esc(name)}">`:`<span>${esc(name)}</span>`}<small>${esc(name)}</small></div>`;};
    return `<div class="tcgp-live-overlay"><button class="tcgp-live-overlay-scrim" type="button" data-tcgp-action="close-hand-reveal" aria-label="Close revealed hand"></button><section class="tcgp-live-sheet tcgp-live-reveal-sheet" role="dialog" aria-modal="true" aria-label="${prizes?esc(prizeReason+': your Prize cards'):'Unown Tell revealed opponent hand'}"><div class="tcgp-live-sheet-head"><div><small>${prizes?esc(prizeReason.toUpperCase()):'UNOWN [T] · TELL · HEADS'}</small><h3>${prizes?'Your Prize cards':"Opponent's hand"} (${cards.length})</h3></div><button type="button" class="tcgp-live-sheet-close" data-tcgp-action="close-hand-reveal" aria-label="Close">×</button></div><p class="tcgp-live-play-hint">${prizes?'These are your Prize cards in order. They remain face down and are not revealed to the opponent.':"These are the opponent's current hand cards at the moment of the coin flip. Your hand has also been shown to the opponent."}</p><div class="tcgp-live-reveal-grid">${cards.length?cards.map(tile).join(''):'<p>Opponent has no cards in hand.</p>'}</div><button type="button" class="tcgp-battle-action" data-tcgp-action="close-hand-reveal">CONTINUE BATTLE</button></section></div>`;
  }
  // Presentation reads the committed report only. No simulator or RNG calls.
  const evaluationCategories=[['size','SIZE'],['pose','POSE'],['technique','TECHNIQUE'],['same','SAME POKÉMON'],['special','SPECIAL'],['provisionalTotal','TOTAL SCORE']];
  let evaluationReveal=0;
  function evaluationReportFromLogs(state,entries){
    const report=state?.snap99EvaluationLast;
    return report?.reports?.player&&report?.reports?.opponent&&(entries||[]).some(e=>e.type==='snap99Evaluation')?report:null;
  }
  function evaluationScreenHtml(report,reveal){
    if(!report?.reports?.player||!report?.reports?.opponent)return '';
    const n=Math.min(6,Math.max(0,Number(reveal)||0)),sides=['player','opponent'];
    const heading=side=>{const r=report.reports[side],name=cardName(r.cardId),art=cardArtUrl(r.cardId,side);return `<div class="snap99-eval-subject"><small>${side==='player'?'YOUR POKÉMON':'OPPONENT'}</small>${art?`<img src="${esc(art)}" alt="${esc(name)}">`:''}<strong>${esc(name)}</strong></div>`;};
    const rows=evaluationCategories.map(([key,label],i)=>`<div class="snap99-eval-row${i===5?' total':''}"><b>${n>i?esc(report.reports.player[key]):'—'}</b><span>${label}</span><b>${n>i?esc(report.reports.opponent[key]):'—'}</b></div>`).join('');
    const breakdown=n>=3?`<details class="snap99-eval-details"><summary>Technique · attack demonstrations</summary>${sides.map(side=>`<h4>${esc(cardName(report.reports[side].cardId))}</h4>${(report.reports[side].demonstrations||[]).map(d=>{const t=d.technique||{},coins=(d.coins||[]).flatMap(c=>c.results||[]).map(h=>h?'H':'T').join(' '),checkup=(d.checkupCoins||[]).flatMap(c=>c.results||[]).map(h=>h?'H':'T').join(' ');return `<div class="snap99-eval-attack"><b>${esc(d.attack)} · ${esc(t.total??0)} pts</b><small>${d.available?'Damage '+Number(t.damage||0)+' · Bench '+Number(t.benchDamage||0)+' · Counters '+Number(t.counters||0)+' · Conditions '+Number(t.conditions||0)+' · Checkup '+Number(t.checkup||0)+' · Direct KO '+Number(t.directKO||0):'Attack unavailable'}${coins?' · Coins '+esc(coins):''}${checkup?' · Checkup coins '+esc(checkup):''}</small></div>`;}).join('')}`).join('')}</details>`:'';
    const outcome=n===6?`<p class="snap99-eval-result" role="status">${report.loser?`${esc(cardName(report.reports[report.winner].cardId))} wins! ${esc(cardName(report.reports[report.loser].cardId))} returns to its owner's deck. No Prize awarded for the removal.`:'Tie! Neither Pokémon is removed.'}</p>`:'';
    return `<div class="tcgp-live-overlay snap99-eval-overlay"><div class="tcgp-live-overlay-scrim"></div><section class="tcgp-live-sheet snap99-eval-sheet" role="dialog" aria-modal="true" aria-label="Professor Oak's Evaluation"><header><small>POKÉMON SNAP · PHOTO CHECK</small><h3>Professor Oak's Evaluation</h3></header><div class="snap99-eval-subjects">${sides.map(heading).join('')}</div><div class="snap99-eval-scores" aria-live="polite">${rows}</div>${breakdown}${outcome}<div class="snap99-eval-actions">${n<6?'<button type="button" class="tcgp-battle-action" data-tcgp-action="evaluation-next">NEXT SCORE</button><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="evaluation-skip">SHOW ALL</button>':'<button type="button" class="tcgp-battle-action" data-tcgp-action="evaluation-close">CONTINUE BATTLE</button>'}</div></section></div>`;
  }
  function openEvaluationFromLogs(entries){if(!evaluationReportFromLogs(currentBattle,entries))return false;evaluationReveal=0;battleOverlay='evaluation';cpuPending=false;renderBattle();return true;}
  function closeEvaluation(){if(battleOverlay!=='evaluation')return; if(evaluationReveal<6){evaluationReveal=6;renderBattle();return;}battleOverlay=null;renderBattle();if(currentBattle?.phase==='finished')finishBattle();else maybeCpu();}
  function liveEnergySourceHtml(side){
    const available=currentBattle?.phase==='battle'&&currentBattle?.activeSide==='player'&&!cpuPending&&side.energyAvailable&&!side.energyUsed;
    const energyType=side.energyType||side.energyTypes?.[0]||'Grass',next=side.nextEnergyType||side.energySupply?.[0]||energyType,third=side.energySupply?.[1]||null;
    const order=`This turn: ${energyType}. Next: ${next}${third?`; then: ${third}`:''}. ${Array.isArray(side.energySupply)?`${side.energySupply.length} remaining in Energy supply.`:''}`;
    return `<button type="button" data-energy-side="player" class="tcgp-live-energy-source ${available?'ready':''}" data-energy="${esc(energyType)}" data-tcgp-energy-source="1" data-tcgp-action="open-energy-actions" ${available?'':'disabled'} title="${esc(order)}" aria-label="${esc(order)} ${available?'Drag current Energy onto a Pokémon.':''}"><span class="tcgp-live-current-energy">${energyIconHtml(energyType,{className:'current'})}</span><span class="tcgp-live-next-energy">${energyIconHtml(next,{className:'next'})}</span>${third?`<span class="tcgp-live-third-energy">${energyIconHtml(third,{className:'following'})}</span>`:''}</button>`;
  }
  function zoomArtworkButtonHtml(art,cardName){
    return art?`<button type="button" class="tcgp-live-card-art-zoom-trigger" data-tcgp-action="zoom-card" aria-label="View ${esc(cardName)} full-screen"><img src="${esc(art)}" alt="${esc(cardName)}"><span>ENLARGE</span></button>`:'';
  }
  function cardZoomOverlayHtml(art,cardName){
    return art?`<div class="tcgp-live-card-zoom" hidden role="dialog" aria-modal="true" aria-label="${esc(cardName)} full-screen card"><button type="button" class="tcgp-live-card-zoom-scrim" data-tcgp-action="close-card-zoom" aria-label="Return to card details"></button><div class="tcgp-live-card-zoom-panel"><button type="button" class="tcgp-live-card-zoom-close" data-tcgp-action="close-card-zoom" aria-label="Close enlarged card">×</button><img src="${esc(art)}" alt="${esc(cardName)} full card artwork"><span>${esc(cardName)} · Tap outside to return</span></div></div>`:'';
  }
  function liveInspectOverlayHtml(){
    if(battleOverlay!=='inspect'||!battleInspect)return'';
    const info=resolveInspect(currentBattle,battleInspect);if(!info?.card)return'';
    const card=info.card,art=cardArtUrl(info.ref?.cardId||card.id,info.sideName),health=info.slot?hpInfo(info.slot,battleInspect.side):null;
    const links=attachedToolLinksHtml(info,battleInspect.index);
    return `<div class="tcgp-live-overlay"><button class="tcgp-live-overlay-scrim" type="button" data-tcgp-action="close-overlay" aria-label="Close card detail"></button><section class="tcgp-live-sheet tcgp-live-card-sheet"><button class="tcgp-live-sheet-close" type="button" data-tcgp-action="close-overlay">×</button><div class="tcgp-live-sheet-card">${zoomArtworkButtonHtml(art,card.name)}<div><div class="eyebrow">${esc(info.subtitle)}</div><h3>${esc(card.name)}</h3><div class="tcgp-live-tags"><span>${esc(typeLabel(card))}</span>${card.kind==='pokemon'||info.slot?`<span>HP ${health?.left??card.hp}/${health?.hp??card.hp}</span><span>⚡ ${health?.energy||0}</span><span>Retreat ${info.zone==='active'&&info.slot?core.retreatCost(currentBattle,info.sideName):Number(card.retreat||0)}</span><span>Weak ${esc(card.weakness||'—')}</span>`:''}</div></div></div><div class="tcgp-live-sheet-attacks">${info.zone==='stadium'?stadiumFacingHtml(reversibleStadiumInPlayModel(info.ref)):''}${cardRulesHtml(card,info.zone==='active'?(card.attacks||[]).map((_,i)=>core.attackAvailability(currentBattle,info.sideName,i)):null,{damagePreviews:info.zone==='active'&&info.sideName==='player'?(card.attacks||[]).map((_,i)=>core.attackDamagePreview?.(currentBattle,info.sideName,i,card.id)):null})}</div>${links?`<div class="tcgp-battle-actions-row">${links}</div>`:''}</section>${cardZoomOverlayHtml(art,card.name)}</div>`;
  }
  function choiceVisibleActions(){
    if(currentBattle?.phase!=='effectChoice'||currentBattle.choiceSide!=='player')return [];
    const source=battleActionCache.map((action,index)=>({action,index}));
    if(battleChoiceBoardFilter)return source.filter(({action})=>action.choiceTarget===battleChoiceBoardFilter.zone&&(battleChoiceBoardFilter.zone!=='bench'||Number(action.choiceBenchIndex)===battleChoiceBoardFilter.index));
    return source;
  }
  // Some older rule handlers publish a human-readable option but omit its
  // physical card ID.  Prefer an exact print ID from the engine.  As a safe
  // backwards-compatibility fallback, match an explicitly named card against
  // visible/authorized zones only.  Never infer a face-down Prize or a hidden
  // opponent-hand identity, and never pick arbitrary art for ambiguous prints.
  function namedVisibleChoicePrint(action,pending){
    if(pending?.kind!=='option'||action.choiceCardId)return null;
    const label=String(action.choiceLabel||'');
    if(!label||/^(?:face.?down|unknown|hidden|skip|done|finish|decline|no card|keep all|do not|cancel|leave )/i.test(label))return null;
    const state=currentBattle;if(!state?.sides)return null;
    const ownSide=pending.originSide||'player',own=state.sides[ownSide],other=state.sides[ownSide==='player'?'opponent':'player'];
    const knownRefs=[...(own?.hand||[]),...(own?.deck||[]),...(own?.discard||[]),
      ...(other?.discard||[])];
    for(const board of [own,other])if(board){
      if(board.active)knownRefs.push(board.active);
      for(const slot of board.bench||[])if(slot)knownRefs.push(slot);
    }
    const ids=[...new Set(knownRefs.map(ref=>ref?.cardId).filter(Boolean))];
    const matches=ids.map(id=>({id,card:data.cardById(id)})).filter(x=>{
      const name=x.card?.name;if(!name)return false;
      const escaped=[...name].map(ch=>/[A-Za-z0-9 ]/.test(ch)?ch:'\\'+ch).join('');
      return new RegExp('(?:^|[^A-Za-z0-9])'+escaped+'(?=$|[^A-Za-z0-9])','i').test(label);
    }).sort((a,b)=>b.card.name.length-a.card.name.length);
    if(!matches.length)return null;
    const longest=matches[0].card.name.length;
    const exact=matches.filter(m=>m.card.name.length===longest);
    return exact.length===1?exact[0].id:null;
  }
  function choiceCardModel(action,index){
    const pending=currentBattle?.pendingChoice||{},kind=pending.kind;
    const attached=attachedEnergyChoiceModel(action,currentBattle,'player')||energyOptionModel(action,currentBattle,'player');
    if(attached)return {...attached,index,optionLabel:`${attached.title} · ${attached.detail}`,energyChoice:true};
    const cardId=action.choiceCardId||namedVisibleChoicePrint(action,pending)||null,card=cardId?data.cardById(cardId):null;
    const sourceLabel=kind==='deckCard'||kind==='topDeckCard'?'DECK':kind==='discardCard'?'DISCARD':kind==='opponentHandCard'?'CPU HAND':kind==='handCard'?'HAND':kind==='toolCard'?'TOOL':kind==='attack'?'ATTACK':'CHOICE';
    const energy=action.effectEnergyType||null;
    // Rule choices for basic Energy are generated by the Energy Zone: they
    // aren't hand/deck card refs, so resolve the matching real print for art.
    // Do not turn Special Energy, 'Draw 1 card', or other options into Energy.
    const label=String(action.choiceLabel||'').trim();
    const match=/^(?:(?:Find|Recover|Take|Attach|Choose|Get|Return|Discard|Search for)\s+)?(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal)(?:\s+(?:Basic\s+)?Energy)(?:\s+card)?$/i.exec(label)||/^(Grass|Fire|Water|Lightning|Psychic|Fighting|Darkness|Metal)$/i.exec(label);
    const basicType=match?uiAssets?.normalise?.(match[1])||match[1]:!card&&energy&&uiAssets?.normalise?.(energy);
    const basicPrint=!card&&basicType?data.cardById(uiAssets?.energyCardId?.(basicType)):null;
    const art=cardId?cardArtUrl(cardId,pending.discardZone==='opponent'||kind==='opponentHandCard'?'opponent':'player'):(basicType?(basicPrint?.image||uiAssets?.energyCardUrl?.(basicType)||''):'');
    const special=action.effectSpecialEnergyUid&&currentBattle?.sides?.[pending.selectionSide||'player'];
    const title=card?.name||(basicType?`${basicType} Energy`:null)||action.choiceLabel||energy||actionLabel(action,currentBattle,'player');
    const detail=action.choiceAttackIndex!=null?(card?.attacks||[])[Number(action.choiceAttackIndex)]?.name||`Attack ${Number(action.choiceAttackIndex)+1}`:
      basicType?'BASIC ENERGY':special?'Special Energy':card?.number!=null?`#${card.number}`:sourceLabel;
    return {index,cardId:cardId||basicPrint?.id||null,title,detail,art,sourceLabel,optionLabel:card&&action.choiceLabel?action.choiceLabel:null};
  }
  function choiceCardTileHtml(action,index){
    const model=choiceCardModel(action,index),selected=battleChoiceSelectionIndex===index;
    // Artwork-only card picks shouldn't repeat the card name or BASIC ENERGY.
    // But meaningful labels (copied attacks, outcomes, different targets)
    // must stay visible so two identical pieces of art are never ambiguous.
    const optionLabel=String(action.choiceLabel||'').trim().toLowerCase().replace(/\s+/g,' '),
      cardName=String(model.title||'').trim().toLowerCase(),
      redundant=optionLabel===cardName||['find','choose','select','take','get','pick'].some(verb=>optionLabel===verb+' '+cardName),
      describe=model.energyChoice||!model.art||action.choiceAttackIndex!=null||!!(action.choiceLabel&&!redundant);
    return `<button type="button" class="tcgp-live-choice-card ${model.art?'':'text-option'} ${selected?'selected':''}" data-tcgp-action="select-choice-card" data-action-index="${index}" aria-pressed="${selected}" aria-label="${esc(model.title)} ${esc(model.detail)}">${model.art?`<img src="${esc(model.art)}" alt="${esc(model.title)}" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="tcgp-live-choice-placeholder" hidden>${esc(model.title)}</span>`:`<span class="tcgp-live-choice-text">${esc(model.title)}</span>`}${describe?`<small>${esc(model.optionLabel||model.detail)}</small>`:''}</button>`;
  }
  function liveEffectChoiceCenterHtml(){
    const battle=currentBattle,pending=battle?.pendingChoice;
    if(battle?.phase!=='effectChoice'||battle.choiceSide!=='player'||!pending)return '';
    if(pending.special==='chooseClassicPrize'){
      if(battlePrizePresentationHeld)return '';
      const prizes=battle.sides.player.prizes||[];
      const actions=battleActionCache;
      return `<section class="tcgp-live-choice-centre tcgp-prize-pick-centre" aria-label="Choose a Prize card"><div class="tcgp-live-choice-head"><div><small>PRIZE CARDS</small><b>${esc(pending.prompt||'Choose a Prize')}</b><span>Choose a position. Face-down cards remain hidden; any previously revealed cards are visible.</span></div></div><div class="tcgp-live-prize-grid">${prizes.map((ref,i)=>prizeCardButton(ref,i,actions.findIndex(a=>a.choicePrizeIndex===i))).join('')}</div></section>`;
    }
    const rows=choiceVisibleActions(),selected=rows.some(r=>r.index===battleChoiceSelectionIndex);
    const skip=rows.find(r=>r.action.choiceSkip),normal=rows.filter(r=>!r.action.choiceSkip);
    const board=activeBoardChoiceMode(),kind=choiceZoneKind();
    const boardDirect=board&&!battleChoiceBoardFilter;
    const handDirect=kind==='handCard';
    const showCards=!boardDirect&&!handDirect;
    const prompt=pending.prompt||(boardDirect?'Choose a Pokémon on the board':handDirect?'Choose a raised card in your hand':'Choose a card');
    const note=pending.special==='sv10HaughtyOrderAttack'?'Revealed: '+(pending.revealedCardIds||[]).map(cardName).join(', '):boardDirect?'Tap a highlighted Pokémon. The card stays in its slot.':handDirect?'Valid cards are raised in your hand. Tap one to select it.':kind==='deckCard'||kind==='topDeckCard'?'Browse the available deck cards, then confirm.':kind==='discardCard'?'Choose a card from the discard pile, then confirm.':'Select a card or option, then confirm.';
    return `<section class="tcgp-live-choice-centre ${showCards?'has-card-rail':'board-instruction'}" aria-label="Card effect selection"><div class="tcgp-live-choice-head"><div><small>${esc((pending.kind||'CHOICE').replace(/([A-Z])/g,' $1').toUpperCase())}</small><b>${esc(prompt)}</b><span>${esc(note)}</span></div>${battleChoiceBoardFilter?'<button type="button" class="tcgp-live-choice-cancel" data-tcgp-action="clear-choice-filter">BACK</button>':''}</div>${showCards?`<div class="tcgp-live-choice-rail" role="group" aria-label="Available cards">${normal.map(({action,index})=>choiceCardTileHtml(action,index)).join('')||'<span>No valid cards.</span>'}</div>`:''}<div class="tcgp-live-choice-footer">${skip?`<button type="button" class="tcgp-live-choice-skip" data-tcgp-action="battle-action" data-action-index="${skip.index}">${pending.special==='manualRetreatPayment'?'CANCEL RETREAT':pending.optional?'SKIP':'DONE'}</button>`:''}${showCards?`<button type="button" class="tcgp-live-choice-confirm" data-tcgp-action="confirm-choice-card" ${selected?'':'disabled'}>CONFIRM ${selected?'CARD':'SELECTION'}</button>`:''}</div></section>`;
  }
  function liveContextActionsOverlayHtml(){
    if(battleOverlay!=='context-actions')return'';
    const rows=battleContextActionIndices.map(index=>({index,action:battleActionCache[index]})).filter(({action})=>!!action);
    const boardOnly=boardTargetOnlyActions(currentBattle,battleActionCache,rows.map(row=>row.index));
    // Board-target actions use a non-modal hint; the actual Pokémon is selected
    // in its original slot rather than through duplicate labels in a sheet.
    if(boardOnly)return `<div class="tcgp-live-board-target-hint" role="status"><span>${rows.every(r=>r.action.type==='retreat')?`Tap a highlighted Bench Pokémon to RETREAT. ${esc(retreatPaymentLabel(currentBattle,'player'))}`:'Tap the Pokémon you want to target on the board.'}</span><button type="button" data-tcgp-action="close-overlay">CANCEL</button></div>`;
    const buttons=rows.map(({index,action})=>{
      const copy=copiedAttackOption(action,currentBattle,'player'),energy=attachedEnergyChoiceModel(action,currentBattle,'player')||bespokeAttackEnergyModel(action,currentBattle,'player')||energyOptionModel(action,currentBattle,'player');
      const target=boardTargetForAction(currentBattle,action),ss=target&&currentBattle.sides[target.side],slot=target&&(target.zone==='active'?ss.active:core.benchSlotAt(ss,target.index));
      const id=copy?.source?.id||(!energy&&slot?.cardId)||action.cardId||action.choiceCardId;
      const art=energy?energy.art:id?cardArtUrl(id,copy?.sourceSide||target?.side||'player'):'';
      const targetName=slot?`${cardName(slot.cardId)} · ${target.side==='player'?'Your':'CPU'} ${target.zone==='active'?'Active':`Bench ${target.index+1}`}`:'';
      const extraArt=slot&&(copy||energy)?cardArtUrl(slot.cardId,target.side):'';
      return `<button class="tcgp-live-context-card${copy?' is-copy-attack':''}" type="button" data-tcgp-action="battle-action" data-action-index="${index}">${art?`<img src="${esc(art)}" alt="${esc(slot&&!copy&&!energy?cardName(slot.cardId):'')}">`:''}<span>${esc(actionLabel(action,currentBattle,'player'))}</span>${targetName?`<small class="tcgp-live-context-target">${extraArt?`<img src="${esc(extraArt)}" alt="">`:''}Target: ${esc(targetName)} · ${Number(slot.damage||0)} damage</small>`:''}</button>`;
    }).join('');
    return `<div class="tcgp-live-context-centre" role="dialog" aria-label="Choose a play"><div class="tcgp-live-context-head"><b>Choose a play</b><button type="button" data-tcgp-action="close-overlay">×</button></div><div class="tcgp-live-context-rail">${buttons}</div></div>`;
  }
  function handActionIndices(handIndex){return battleActionCache.map((action,index)=>({action,index})).filter(({action})=>Number(action.handIndex)===Number(handIndex)&&['setupActive','setupBench','bench','legendBench','evolve','trainer','attachSpecial','snap99ZipHand','swsh8Pitch','bw7Busybody','sm7FallingStar','sm8HandAbility','sm11ElectricSwamp'].includes(action.type)).map(({index})=>index);}
  function openHandActions(handIndex){
    if(!currentBattle?.sides?.player?.hand?.[handIndex]||battlePresentationBusy)return;
    battleHandIndex=Number(handIndex);stadiumFacingSelection=-1;battleInspect=null;battleOverlay='hand-actions';renderBattle();
  }
  function openHandPicker(){
    if(!currentBattle||battlePresentationBusy)return;
    battleInspect=null;battleOverlay='hand-picker';renderBattle();
  }
  function openEnergyActions(){
    if(!currentBattle||battlePresentationBusy)return;
    const options=actionIndicesFor(action=>action.type==='attach');
    if(!options.length){toast('This turn’s Energy has already been attached, or no legal Pokémon can receive it.');return;}
    if(options.length===1)return applyActionIndex(options[0]);
    battleContextActionIndices=options;battleInspect=null;battleOverlay='energy-actions';renderBattle();
  }
  function liveHandAndEnergyOverlayHtml(){
    if(battleOverlay==='hand-picker'){
      return `<div class="tcgp-live-board-target-hint"><span>Playable cards are raised in your hand. Tap one, or drag it onto your chosen Pokémon.</span><button type="button" data-tcgp-action="close-overlay">CANCEL</button></div>`;
    }
    if(battleOverlay==='energy-actions'){
      return `<div class="tcgp-live-board-target-hint"><span>Tap a highlighted Pokémon to attach ${esc(currentBattle.sides.player.energyType||'Basic')} Energy from your Energy Zone, or drag the Energy icon onto it.</span><button type="button" data-tcgp-action="close-overlay">CANCEL</button></div>`;
    }
    if(battleOverlay!=='hand-actions')return '';
    const ref=currentBattle?.sides?.player?.hand?.[battleHandIndex],card=data.cardById(ref?.cardId);if(!card)return '';
    const options=handActionIndices(battleHandIndex),art=cardArtUrl(card.id,'player'),facing=reversibleStadiumChoicesHtml(battleActionCache,options,stadiumFacingSelection);
    const restriction=core.snap99HandPlayBlocked(currentBattle,'player')?classicTrainerRestriction(currentBattle):card.kind==='trainer'&&card.trainerType!=='Supporter'?classicTrainerRestriction(currentBattle):card.trainerType==='Supporter'&&currentBattle?.sides?.player?.supporterUsed?'You have already played a Supporter this turn.':'';
    return `<div class="tcgp-live-overlay"><button type="button" class="tcgp-live-overlay-scrim" data-tcgp-action="close-overlay"></button><section class="tcgp-live-sheet tcgp-live-action-sheet tcgp-live-hand-action-sheet"><div class="tcgp-live-sheet-head"><div><small>YOUR HAND</small><h3>${esc(card.name)}</h3></div><button type="button" class="tcgp-live-sheet-close" data-tcgp-action="close-overlay">×</button></div><div class="tcgp-live-sheet-card">${zoomArtworkButtonHtml(art,card.name)}<div><b>${esc(typeLabel(card))}</b><p class="tcgp-live-play-hint">Tap a legal action below to play this card. You can also drag it onto the board.</p></div></div><div class="tcgp-live-actions">${facing||options.map(i=>`<button type="button" class="tcgp-battle-action" data-tcgp-action="battle-action" data-action-index="${i}">${esc(actionLabel(battleActionCache[i],currentBattle,'player'))}</button>`).join('')||`<p class="tcgp-live-play-hint">${esc(restriction||typedDiscardItemHint(currentBattle,card,false)||'No legal play for this card right now.')}</p>`}<button type="button" class="tcgp-battle-action secondary" data-tcgp-action="inspect-hand-card" data-index="${battleHandIndex}">READ CARD / ATTACK DETAILS</button></div></section>${cardZoomOverlayHtml(art,card.name)}</div>`;
  }
  function livePokemonActionsOverlayHtml(){
    if(battleOverlay!=='pokemon-actions'||!battlePokemonActionSpec)return'';
    const spec=battlePokemonActionSpec,info=resolveInspect(currentBattle,spec);if(!info?.slot||!info?.card)return'';
    const actions=livePokemonActionsHtml('player',info.zone,spec.index),zoneLabel=info.zone==='active'?'ACTIVE POKÉMON':`BENCH ${Number(spec.index||0)+1}`;
    const benchNote=info.zone==='bench'&&currentBattle?.phase==='battle'?liveBenchReadOnlyMovesHtml(info.card):'';
    const extraBoostHint=info.card.id==='ex15-90'&&currentBattle?.activeSide==='player'&&currentBattle?.phase==='battle'&&!(actions||'').includes('EXTRA BOOST')&&!(actions||'').includes('Extra Boost')
      ?(!currentBattle.sides.player.hand.some(ref=>data.cardById(ref.cardId)?.basicEnergy)
        ?'Extra Boost needs a physical Basic Energy card in your hand. Rainbow Energy, Double Colorless and the Energy Zone do not qualify.'
        :![currentBattle.sides.player.active,...currentBattle.sides.player.bench].filter(Boolean).some(slot=>{const c=data.cardById(slot.cardId);return c?.pokemonEx&&c.stage==='Stage 2';})
          ?'Extra Boost needs a Stage 2 Pokémon-ex on your board.'
          :'Extra Boost is unavailable: it may already have been used this turn, or Altaria is affected by a disabling condition.') :'';
    const yourTurn=currentBattle?.phase==='battle'&&currentBattle?.activeSide==='player'&&!cpuPending;
    const quickActions=yourTurn?`<div class="tcgp-live-quick-actions"><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="open-hand-picker">PLAY FROM HAND</button><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="open-energy-actions">ENERGY ZONE · ${battleActionCache.some(a=>a.type==='attach')?'READY':'UNAVAILABLE'}</button></div>`:'';
    return `<div class="tcgp-live-overlay"><button class="tcgp-live-overlay-scrim" type="button" data-tcgp-action="close-overlay" aria-label="Close Pokémon actions"></button><section class="tcgp-live-sheet tcgp-live-pokemon-action-sheet"><div class="tcgp-live-sheet-head"><div><small>${esc(zoneLabel)}</small><h3>${esc(info.card.name||info.slot.cardId)}</h3><p class="tcgp-live-pokemon-health">${hpInfo(info.slot,'player').left} / ${hpInfo(info.slot,'player').hp} HP</p></div><button class="tcgp-live-sheet-close" type="button" data-tcgp-action="close-overlay">×</button></div>${benchNote}${extraBoostHint?`<p class="tcgp-live-bench-note" role="note">${esc(extraBoostHint)}</p>`:''}${currentBattle?.phase==='battle'&&currentBattle.activeSide!=='player'?'<p class="tcgp-live-bench-note">It is the CPU turn. You can inspect this Pokémon now, and act on your next turn.</p>':''}<div class="tcgp-live-pokemon-actions">${actions||(benchNote?'':'<p class="tcgp-battle-note">No battle action is available right now.</p>')}</div>${quickActions}<button type="button" class="tcgp-battle-action secondary tcgp-live-card-info-action" data-tcgp-action="inspect-pokemon-from-actions" data-side="player" data-zone="${esc(info.zone)}" data-index="${Number(spec.index||0)}">CARD INFO</button></section></div>`;
  }
  function liveDiscardOverlayHtml(){
    if(battleOverlay!=='discard'&&battleOverlay!=='energy-discard')return'';
    const side=currentBattle?.sides?.[battleDiscardSide],label=battleDiscardSide==='player'?'Your':'CPU',discards=side?.discard||[];
    const cardRefs=discards.map((ref,index)=>({ref,index})).filter(({ref})=>data.cardById(ref.cardId)?.kind!=='energy');
    const energyRefs=discards.map((ref,index)=>({ref,index})).filter(({ref})=>data.cardById(ref.cardId)?.kind==='energy');
    const basic=Object.entries(side?.energyDiscard||{}).filter(([,count])=>Number(count)>0),energyCount=basic.reduce((n,[,c])=>n+Number(c||0),0)+energyRefs.length;
    const cardsHtml=cardRefs.map(({ref,index})=>{const card=data.cardById(ref.cardId),art=cardArtUrl(ref.cardId,battleDiscardSide);
      const available=battleDiscardSide==='player'&&currentBattle?.activeSide==='player'&&currentBattle?.phase==='battle'
        ?battleActionCache.findIndex(a=>(a.type==='swsh10GrantRecover'||a.type==='bw10DiscardAbility'||a.type==='abilityDiscard'&&['sm8-97','smp-SM151','swsh9-37','swsh11-66','swsh12-140','swsh12-187'].includes(a.cardId))&&a.sourceUid===ref.uid): -1;
      const ability=available>=0?`<button type="button" class="tcgp-battle-action" data-tcgp-action="battle-action" data-action-index="${available}">${esc(actionLabel(battleActionCache[available],currentBattle,'player'))}</button>`:'';
      return `<div class="tcgp-live-discard-entry"><button type="button" class="tcgp-live-discard-card" ${inspectAttrs(battleDiscardSide,'discard',index)}>${art?`<img src="${esc(art)}" alt="${esc(card?.name||ref.cardId)}">`:''}<span>${esc(card?.name||ref.cardId)}</span></button>${ability}</div>`;}).join('');
    const energyIcons=basic.map(([type,count])=>`<div class="tcgp-live-discard-energy-tile">${energyIconHtml(type,{className:'discard'})}<b>${esc(type)}</b><span>×${Number(count)}</span></div>`).join('');
    const energyCards=energyRefs.map(({ref,index})=>{const card=data.cardById(ref.cardId),art=cardArtUrl(ref.cardId,battleDiscardSide);return `<button type="button" class="tcgp-live-discard-card" ${inspectAttrs(battleDiscardSide,'discard',index)}>${art?`<img src="${esc(art)}" alt="${esc(card?.name||ref.cardId)}">`:''}<span>${esc(card?.name||ref.cardId)}</span></button>`;}).join('');
    const energyFirst=battleOverlay==='energy-discard';
    const unionButtons=battleDiscardSide==='player'?battleActionCache.map((a,index)=>a.type==='vUnionBench'?`<button type="button" class="tcgp-battle-action" data-tcgp-action="battle-action" data-action-index="${index}">${esc(actionLabel(a,currentBattle,'player'))}</button>`:'').join(''):'';
    const cardSection=`<section class="tcgp-live-discard-section"><h4>Discarded cards · ${cardRefs.length}</h4>${unionButtons}<div class="tcgp-live-discard-grid">${cardsHtml||'<p class="tcgp-battle-note">No discarded cards.</p>'}</div></section>`;
    const energySection=`<section class="tcgp-live-discard-section" id="tcgp-energy-discard-section"><h4>Discarded Energy · ${energyCount}</h4><p class="tcgp-battle-note">Basic Energy lost from Pokémon is held separately here. Energy recovery cards search this pile; Special Energy keeps its printed card identity.</p><div class="tcgp-live-discard-energy-grid">${energyIcons}${energyCards||''}${!energyCount?'<p class="tcgp-battle-note">No discarded Energy.</p>':''}</div></section>`;
    return `<div class="tcgp-live-overlay"><button class="tcgp-live-overlay-scrim" type="button" data-tcgp-action="close-overlay" aria-label="Close discard pile"></button><section class="tcgp-live-sheet tcgp-live-discard-sheet"><div class="tcgp-live-sheet-head"><div><small>${label.toUpperCase()}</small><h3>Discard piles · ${cardRefs.length} cards / ${energyCount} Energy</h3></div><button class="tcgp-live-sheet-close" type="button" data-tcgp-action="close-overlay">×</button></div>${energyFirst?energySection+cardSection:cardSection+energySection}</section></div>`;
  }
  function liveEnergyArkChoiceOverlayHtml(){
    const pending=currentBattle?.pendingChoice;
    if(currentBattle?.phase!=='effectChoice'||currentBattle?.choiceSide!=='player'||pending?.effect?.rule!=='discovery:energyArk')return'';
    const options=battleActionCache.map((action,index)=>action?.type==='effectChoice'&&action.choiceOption!=null?`<button type="button" class="tcgp-battle-action tcgp-energy-choice-button" data-tcgp-action="battle-action" data-action-index="${index}">${energyIconHtml(action.choiceLabel,{className:'current'})} <span>${esc(action.choiceLabel)}</span></button>`:'').filter(Boolean).join('');
    return `<div class="tcgp-live-overlay tcgp-energy-ark-choice"><div class="tcgp-live-overlay-scrim"></div><section class="tcgp-live-sheet tcgp-live-action-sheet"><div class="tcgp-live-sheet-head"><div><small>ENERGY ARK</small><h3>${esc(pending.prompt||'Choose Energy from the supply')}</h3></div></div><div class="tcgp-live-actions">${options}</div></section></div>`;
  }
  function stadiumSlotModel(state,actions,side,index=0){
    const viewer=side||'player',stadium=(index===1?state?.snap99SecondStadium:state?.stadium)||null,sideState=state?.sides?.[viewer]||{},actionIndex=(actions||[]).findIndex(action=>action?.type==='stadiumAction'&&!!action.snap99Second===(index===1));
    if(!stadium)return {cardId:null,ownerSide:null,actionIndex:-1,status:'EMPTY',canActivate:false};
    const used=sideState.stadiumActionUsedTurn===state.turnNumber&&sideState.stadiumActionUsedUid===stadium.uid||sideState.snap99StadiumUsed?.[data.cardById(stadium.cardId)?.reprintOf||stadium.cardId]===state.turnNumber;
    return {cardId:stadium.cardId,ownerSide:stadium.ownerSide,actionIndex,status:actionIndex>=0?'ACTIVATE':used?'USED':'IN PLAY',canActivate:actionIndex>=0};
  }
  function liveStadiumSlotHtml(){
    return [0,1].map(index=>{const model=stadiumSlotModel(currentBattle,battleActionCache,'player',index);
    if(!model.cardId)return '';
    const card=data.cardById(model.cardId),art=cardArtUrl(model.cardId,model.ownerSide),used=model.status==='USED';
    return `<div class="tcgp-live-stadium-slot" data-stadium-slot="${index+1}"><button type="button" class="tcgp-live-stadium-card${used?' used':''}" ${inspectAttrs(model.ownerSide||'player','stadium',index)} aria-label="Inspect Stadium ${esc(card?.name||model.cardId)}">${art?`<img src="${esc(art)}" alt="${esc(card?.name||model.cardId)}">`:`<span>${esc(String(card?.name||model.cardId).slice(0,1))}</span>`}</button>${model.canActivate?`<button type="button" class="tcgp-live-stadium-activate" data-tcgp-action="battle-action" data-action-index="${model.actionIndex}"${card?.effect?.endTurnIfHealed?' aria-label="Heal team; ends turn if damage is healed" title="Ends turn if damage is healed"':''}>${card?.effect?.endTurnIfHealed?'HEAL / END TURN':'ACTIVATE'}</button>`:''}</div>`;}).join('');
  }
  function battleTurnGuide(state,actions,options={}){
    if(state?.phase!=='battle')return null;
    if(state.activeSide!=='player')return {title:options.pending||options.busy?'CPU TURN':'CPU PAUSED',tone:'cpu',hint:options.busy?'Resolving the last move…':options.pending?'CPU is choosing a move…':'Tap Resume CPU to continue.'};
    if(options.busy)return {title:'YOUR TURN',tone:'player',hint:'Resolving the last move…'};
    const menu=actions||[],attach=menu.some(a=>a.type==='attach'),attack=menu.some(a=>a.type==='attack'),benchAttack=menu.some(a=>a.type==='attack'&&a.sourceUid),hand=(state.sides?.player?.hand||[]).some((_,i)=>centerHandActionIndices(menu,i).length>0);
    const parts=[];
    if(attach)parts.push('Energy ready');
    if(attack)parts.push(benchAttack?'Tap Pokémon to attack':'Tap Active to attack');
    else if(hand)parts.push('Tap a playable hand card');
    else if(menu.some(a=>a.type==='ability'||a.type==='retreat'))parts.push('Tap Pokémon for actions');
    else if(attach)parts.push('Tap Energy Zone');
    else if(menu.some(a=>a.type==='endTurn'))parts.push('End turn when ready');
    else parts.push('Check available card actions');
    return {title:'YOUR TURN',tone:'player',hint:parts.join(' · ')};
  }
  function liveTurnHintHtml(guide,event,eventSide,lastLog,trainerLock){
    if(!guide)return '';
    const message=event||guide.hint||trainerLock||lastLog;
    const eventClass=event?` tcgp-live-action-event ${eventSide==='opponent'?'is-cpu':'is-player'}`:'';
    return `<div class="tcgp-live-turn-hint${eventClass}" role="status" title="${esc(message)}">${esc(message)}</div>`;
  }
  function liveMidControlsHtml(turnText,lastLog){
    if(currentBattle?.phase==='setup'){
      const opening=currentBattle.openingToss;
      if(opening?.stage==='choose'){
        const ticket=battleActionCache.findIndex(a=>a.type==='setupTicket'),flip=battleActionCache.findIndex(a=>a.type==='setupFlip');
        const button=(index,label)=>index<0?'':`<button type="button" class="tcgp-live-end-turn" data-tcgp-action="battle-action" data-action-index="${index}">${label}</button>`;
        return `<div class="tcgp-live-mid-controls setup tcgp-opening-toss"><span>OPENING COIN TOSS</span><b>HEADS: YOU · TAILS: CPU</b><em>${ticket>=0?'First Ticket is in your opening hand. Play it to go first, or leave it in hand.':'Flip to determine who goes first.'}</em><div class="tcgp-opening-buttons">${button(ticket,'PLAY FIRST TICKET')}${button(flip,ticket>=0?'SKIP TICKET / FLIP':'FLIP COIN')}</div></div>`;
      }
      if(opening?.stage==='result'){
        const next=battleActionCache.findIndex(a=>a.type==='setupContinue');
        const detail=opening.used.player&&opening.used.opponent?'Both used First Ticket — normal coin toss.':opening.used.player?'You played First Ticket.':opening.used.opponent?'CPU played First Ticket.':'Opening coin toss.';
        return `<div class="tcgp-live-mid-controls setup tcgp-opening-toss" role="status"><span>${opening.heads===null?'FIRST TICKET':(opening.used.player&&opening.used.opponent?'BOTH TICKETS · ':'')+(opening.heads?'HEADS':'TAILS')}</span><b>${opening.firstSide==='player'?'YOU GO FIRST':'CPU GOES FIRST'}</b><em>${detail}</em>${next>=0?`<button type="button" class="tcgp-live-end-turn" data-tcgp-action="battle-action" data-action-index="${next}">CONTINUE</button>`:''}</div>`;
      }
      const readyIndex=battleActionCache.findIndex(action=>action.type==='setupReady');
      return `<div class="tcgp-live-mid-controls setup" data-card-play-zone="1"><span>SETUP</span><b>${currentBattle.sides.player.active?'ADD BENCH OR START':'CHOOSE ACTIVE'}</b><em>Drag a Basic here or directly onto the board.</em>${readyIndex>=0?`<button type="button" class="tcgp-live-end-turn" data-tcgp-action="battle-action" data-action-index="${readyIndex}">READY</button>`:''}</div>`;
    }
    if(currentBattle?.phase==='effectChoice'){
      if(battlePrizePresentationHeld&&currentBattle.pendingChoice?.special==='chooseClassicPrize')return '<div class="tcgp-live-mid-controls promote" role="status"><span>ATTACK</span><b>RESOLVING EFFECTS…</b><em>Coin flips and knockout results are being shown before Prize selection.</em></div>';
      const mine=currentBattle.choiceSide==='player';
      return `<div class="tcgp-live-mid-controls promote"><span>EFFECT</span><b>${mine?'SELECT A CARD':'CPU CHOOSING'}</b><em>${mine?'Tap a highlighted card or use the centre selector.':esc(currentBattle.pendingChoice?.prompt||'CPU is resolving the effect.')}</em>${!mine&&!cpuPending&&!battlePresentationBusy?'<button type="button" class="tcgp-live-end-turn" data-tcgp-action="resume-cpu">RESUME CPU</button>':''}</div>`;
    }
    if(currentBattle?.phase==='promote'){
      const mine=currentBattle.promotionSide==='player';
      return `<div class="tcgp-live-mid-controls promote"><span>KO</span><b>${mine?'CHOOSE NEW ACTIVE':'CPU CHOOSING ACTIVE'}</b><em>${mine?'Tap PROMOTE beneath the Bench Pokémon you want.':'Opponent must promote before play continues.'}</em>${!mine&&!cpuPending&&!battlePresentationBusy?'<button type="button" class="tcgp-live-end-turn" data-tcgp-action="resume-cpu">RESUME CPU</button>':''}</div>`;
    }
    const endIndex=battleActionCache.findIndex(action=>action.type==='endTurn');
    const resumeCpu=cpuOwnsNextAction()&&!cpuPending&&!battlePresentationBusy;
    const guide=battleTurnGuide(currentBattle,battleActionCache,{pending:cpuPending,busy:battlePresentationBusy});
    return `<div class="tcgp-live-mid-controls${guide?' turn-'+guide.tone:''}" data-card-play-zone="1"><span>TURN ${currentBattle?.turnNumber||1}/${currentBattle?.format==='classic'?100:50}</span><b>${esc(guide?.title||turnText)}</b><em>${esc(lastLog)}</em>${endIndex>=0?`<button type="button" class="tcgp-live-end-turn" data-tcgp-action="battle-action" data-action-index="${endIndex}">END TURN</button>`:''}${resumeCpu?'<button type="button" class="tcgp-live-end-turn" data-tcgp-action="resume-cpu">RESUME CPU</button>':''}</div>`;
  }


  function renderBattle(){return withBattleArtPass(renderBattleFrame);}
  function renderBattleFrame(){
    cancelGesture?.();
    if(!currentBattle)return renderHome();
    setBattleLive(true);setScreen('battle');
    const p=currentBattle.sides.player,o=currentBattle.sides.opponent;
    if(currentBattle.pendingChoice?.special==='chooseClassicPrize'&&battleOverlay!=='evaluation')battleOverlay=null;
    const playerCanAct=(currentBattle.phase==='setup'&&currentBattle.setupSide==='player')||(currentBattle.phase==='battle'&&currentBattle.activeSide==='player'&&!cpuPending)||(currentBattle.phase==='promote'&&currentBattle.promotionSide==='player'&&!cpuPending)||(currentBattle.phase==='effectChoice'&&currentBattle.choiceSide==='player'&&!cpuPending);
    battleActionCache=playerCanAct&&battleOverlay!=='evaluation'?core.legalActions(currentBattle,'player'):[];
    const turnText=currentBattle.phase==='setup'?(currentBattle.openingToss&&currentBattle.openingToss.stage!=='done'?'OPENING COIN TOSS':'SET UP YOUR BOARD'):currentBattle.phase==='effectChoice'?(currentBattle.choiceSide==='player'?'MAKE A CHOICE':'CPU CHOOSING'):currentBattle.phase==='promote'?(currentBattle.promotionSide==='player'?'CHOOSE NEW ACTIVE':'CPU CHOOSING ACTIVE'):currentBattle.activeSide==='player'?'YOUR TURN':cpuPending?'CPU PLAYING…':'CPU TURN';
    const lastLog=latestBattleLogText(currentBattle.log)||(currentBattle.phase==='setup'?'Choose an Active Pokémon.':'Battle started');
    const handScroll=el('tcgpBattleContent')?.querySelector('.tcgp-live-hand')?.scrollLeft||0;
    const classic=currentBattle.format==='classic',scoreHtml=classic?`<span aria-label="CPU Prize cards claimed">CPU <b>${Number(o.prizesTaken||0)}</b>/5</span><i>·</i><span aria-label="Your Prize cards claimed">YOU <b>${Number(p.prizesTaken||0)}</b>/5</span>`:`<span>CPU <b>${o.points}</b>/3</span><i>·</i><span>YOU <b>${p.points}</b>/3</span>`;
    const florioPrizeReveal=classic?[['YOU',p],['CPU',o]].flatMap(([label,ss])=>(ss.prizes||[]).filter(ref=>ref.faceUp).map(ref=>`${label}: ${esc(data.cardById(ref.cardId)?.name||ref.cardId)}`)).join(' · '):'';
    const cpuMessageVisible=!!battleEvent&&battleEventSide==='opponent',cpuReporting=cpuMessageVisible&&(cpuPending||cpuOwnsNextAction());
    const guide=battleTurnGuide(currentBattle,battleActionCache,{pending:cpuPending,busy:battlePresentationBusy});
    const narrowGym=classic&&currentBattle.stadium?.cardId==='gym1-124'&&currentBattle.pendingChoice?.special!=='narrowGymReturn';
    const lentalWide=classic&&[p,o].some(ss=>Number(ss.benchLimit||3)>3||(ss.bench||[]).length>3);
    const skyFieldWide=classic&&(currentBattle.stadium?.cardId==='xy6-89'||[p,o].some(ss=>Number(ss.benchLimit||3)>5||(ss.bench||[]).length>5));
    setContent(`<section class="tcgp-live-arena ${classic?'format-classic':''}${guide?' has-turn-guide':''}${narrowGym?' narrow-gym':''}${lentalWide?' lental-wide-bench':''}${skyFieldWide?' sky-field-bench':''}" aria-label="${classic?'Classic TCG':'TCG Pocket'} battlefield">
      <section class="tcgp-live-opponent-top" aria-label="Opponent hand and piles">${livePileHtml('opponent',o,'discard')}${liveOpponentHandHtml(o)}${livePileHtml('opponent',o,'deck')}</section>
      <section class="tcgp-live-opponent tcgp-live-mat-half" data-mat-side="opponent" ${playmatStyle('opponent')} aria-label="Opponent half">
        <div class="tcgp-live-opponent-bench" aria-label="Opponent Bench">${liveBenchHtml('opponent',o.bench)}</div>
        <div class="tcgp-live-opponent-active" aria-label="Opponent Active">${liveCardHtml(o.active,{side:'opponent',zone:'active'})}</div>${battleEventSide==='opponent'&&battleEventCardId?`<div class="tcgp-live-cpu-card-reveal" aria-label="CPU ${esc(battleEventKind||'card')} ${esc(cardName(battleEventCardId))}"><small>CPU ${esc((battleEventKind||'play').toUpperCase())}</small>${cardArtUrl(battleEventCardId,'opponent')?`<img src="${esc(cardArtUrl(battleEventCardId,'opponent'))}" alt="${esc(cardName(battleEventCardId))}">`:`<span>${esc(cardName(battleEventCardId))}</span>`}</div>`:''}
      </section>
      <section class="tcgp-live-mid ${cpuReporting?'is-reporting':''}${guide?' is-normal-turn':''}" aria-label="Score, turn and play lane"><div class="tcgp-live-score${classic?' tcgp-classic-score':''}">${classic?`<div class="tcgp-classic-score-numbers">${scoreHtml}${livePrizePileHtml(p)}</div><small class="tcgp-classic-score-label">CPU · ${esc(classicOpponentLabel(currentClassicOpponent))}${tacticalMatchLabel(currentBattle)?` · ${esc(tacticalMatchLabel(currentBattle))}`: ''}${florioPrizeReveal?` · Face-up Prize: ${florioPrizeReveal}`:''}</small>`:scoreHtml}</div>${liveMidControlsHtml(turnText,lastLog)}${classicTrainerRestriction(currentBattle)?`<div class="tcgp-live-trainer-lock-notice" role="status">${esc(classicTrainerRestriction(currentBattle))}</div>`:''}${guide?liveTurnHintHtml(guide,battleEvent,battleEventSide,lastLog,classicTrainerRestriction(currentBattle)):cpuMessageVisible?`<div class="tcgp-live-action-event is-cpu" role="status">${esc(battleEvent)}</div>`:battleEvent?`<div class="tcgp-live-action-event is-player" role="status">${esc(battleEvent)}</div>`:''}</section>
      <section class="tcgp-live-player tcgp-live-mat-half" data-mat-side="player" ${playmatStyle('player')} aria-label="Player half">
        <div class="tcgp-live-player-active" aria-label="Your Active" ${classic&&p.active&&!battleOverlay?'data-tcgp-action="open-pokemon-actions" data-side="player" data-zone="active" data-index="0"':''}>${liveCardHtml(p.active,{side:'player',zone:'active',showActions:false})}</div>${liveStadiumSlotHtml()}
        <div class="tcgp-live-player-bench" aria-label="Your Bench">${liveBenchHtml('player',p.bench)}</div>
      </section>
      <section class="tcgp-live-player-bottom" aria-label="Your hand and piles"><div class="tcgp-live-piles mine" aria-label="Your card piles">${livePileHtml('player',p,'discard')}${livePileHtml('player',p,'deck')}</div><div class="tcgp-live-hand" aria-label="Your hand · swipe for more cards">${livePlayerHandHtml(p)}</div>${liveEnergySourceHtml(p)}</section>
      ${liveEffectChoiceCenterHtml()}${liveInspectOverlayHtml()}${liveContextActionsOverlayHtml()}${liveHandAndEnergyOverlayHtml()}${livePokemonActionsOverlayHtml()}${liveDiscardOverlayHtml()}${livePrizeOverlayHtml()}${liveHandRevealOverlayHtml()}${battleOverlay==='evaluation'?evaluationScreenHtml(currentBattle.snap99EvaluationLast,evaluationReveal):''}
    </section>`);
    layoutPlayerHand();const hand=el('tcgpBattleContent')?.querySelector('.tcgp-live-hand');if(hand)hand.scrollLeft=handScroll;
  }


  function finishBattle(){
    if(!currentBattle||currentBattle.phase!=='finished')return;
    if(tournamentTicket){
      recordTournamentTerminal();
      if(tournamentSavePending)persistTournamentProgress(tournamentState);
      resultInfo={classic:true,practice:true,tournament:true,firstClear:false,reward:{coins:0,dust:0}};renderResult();return;
    }
    if(currentBattle.pocketCup){resultInfo={pocketCup:progress.settleCupRound(root.state,currentBattle,()=>root.save?.())};renderResult();return;}
    if(currentClassic){if(!currentPractice)classicDecks.recordResult(root.state,currentBattle);resultInfo={classic:true,practice:currentPractice,firstClear:false,reward:{coins:0,dust:0}};}
    else if(currentPractice)resultInfo={practice:true,firstClear:false,reward:{coins:0,dust:0}};
    else resultInfo=progress.recordResult(root.state,currentBattle,currentChallenge);
    saveNow();renderResult();
  }
  function resultSummary(battle){
    const won=battle?.winner==='player',title=battle?.winner==='draw'?'DRAW':won?'VICTORY':'DEFEAT';
    const classic=battle?.format==='classic';
    if(title==='DRAW')return {title,message:classic&&battle?.reason==='turn-limit'?'The 100-turn Classic safety limit was reached with both trainers tied on Prize cards.':'Both sides reached a winning condition at the same time.'};
    if(battle?.reason==='deck-out')return {title,message:won?"The CPU couldn't draw a card at the start of its turn — its deck ran out.":"You couldn't draw a card at the start of your turn — your deck ran out. Your Bench may still have Pokémon, but deck exhaustion is a separate loss condition."};
    if(battle?.reason==='no-pokemon')return {title,message:won?'The CPU had no Pokémon left in play.':'You had no Active or Benched Pokémon left in play.'};
    if(battle?.reason==='points'){const target=Math.max(1,Number(battle?.rules?.winPoints)||3);return {title,message:`${won?'You reached':'The CPU reached'} the ${target}-point target.`};}
    if(battle?.reason==='prizes')return {title,message:won?'You claimed all 5 Prize cards.':'The CPU claimed all 5 Prize cards.'};
    if(battle?.reason==='turn-limit')return {title,message:classic?(won?'The 100-turn Classic safety limit was reached. You were ahead on Prize cards.':'The 100-turn Classic safety limit was reached. The CPU was ahead on Prize cards.'):'The 50-turn Solo limit expired.'};
    return {title,message:won?'You won the match.':'The CPU won the match.'};
  }
  function resultActionsModel(challenge,practice){return {canRematch:!(challenge?.randomPool===true||challenge?.tournament===true),canHome:true,practice:!!practice};}
  function tournamentLivesHtml(p){return p.livesRemaining===undefined?'':`<p>Lives remaining: ${p.livesRemaining} · Defeats: ${p.losses}/2</p>`;}
  function tournamentResultHtml(state,pending=tournamentSavePending){
    const p=tournaments.view(state),format=tournaments.formatFor(state),total=state.opponents.length,last=state.events.at(-1),retry=last?.kind==='result'&&['draw','opponent'].includes(last.winner);
    const champion=p.status==='champion',ready=p.status==='ready',eliminated=p.status==='eliminated';
    const label=champion?'TOURNAMENT CHAMPION':eliminated?'TOURNAMENT ELIMINATED':ready?(retry?'Another chance':'Round cleared'):'Tournament in progress';
    const roundText=ready?`Round ${p.round} of ${total} · ${p.difficulty}${state.opponents[p.round-1]?.type?' · '+state.opponents[p.round-1].type:''}`:champion?'Every round won. Cup complete.':eliminated?'Your cup run has ended.':'Tournament progress';
    const steps=state.opponents.map((o,i)=>{const status=i<p.wins?'won':i===p.wins&&ready?'next':i===p.wins&&eliminated?'lost':'locked';return `<li class="is-${status}" aria-label="Round ${i+1}, ${esc(format.tiers[i])}, ${status==='won'?'won':status==='next'?'next':status==='lost'?'eliminated':'not played'}"${status==='next'?' aria-current="step"':''}><span aria-hidden="true">${status==='won'?'✓':status==='lost'?'×':i+1}</span><small>${status==='won'?'Won':status==='next'?'Next':status==='lost'?'Out':'—'}</small></li>`;}).join('');
    return `<section class="tcgp-result-cup${champion?' is-champion':''}" aria-label="Tournament progress"><div class="tcgp-result-section-head"><h3>${esc(label)}</h3><strong>${p.wins}/${total} wins</strong></div><p>${esc(state.name)} · ${esc(format.name)}</p><ol class="tcgp-result-rounds">${steps}</ol><p>${esc(roundText)}</p>${tournamentLivesHtml(p)}${pending?'<p class="tcgp-result-save" role="alert">SAVE PENDING · Keep LuckyDex open. Retry now or when you leave or start the next round.</p>':''}${pending?'<button type="button" class="tcgp-battle-action secondary" data-tcgp-action="classic-tournament-save">Retry save</button>':''}${ready?`<button type="button" class="tcgp-battle-action tcgp-result-next" data-tcgp-action="classic-tournament-next">${retry?'RETRY ROUND':'NEXT ROUND'} <span aria-hidden="true">›</span></button>`:''}</section>`;
  }
  // Read existing reward receipts only. Result presentation must never grant currency.
  function resultRewardHtml(battle,info={},context={}){
    const classic=battle?.format==='classic',won=battle?.winner==='player',receipt=context.receipt;
    let label='',note='',reward=null;
    if(info.pocketCup)label=info.pocketCup.ok?'POCKET CUP · Championship rewards only':'SAVE PENDING · No reward confirmed';
    else if(info.tournament){
      if(context.sandbox)label='TOURNAMENT TEST · NO REWARDS';
      else if(receipt){label=context.pending?'Rewards · SAVE PENDING':'Round rewards';reward=receipt;note=[receipt.champion?'Championship bonus included':'',receipt.firstFormat?'First format clear bonus included':''].filter(Boolean).join(' · ');}
      else label='OWNED TOURNAMENT · NO REWARD THIS ROUND';
    }else if(info.practice||info.testMode)label=classic?'Classic practice · No rewards':'Practice · No rewards';
    else if(classic)label='Classic TCG · No currency rewards';
    else if(won&&info.firstClear){label='First clear rewards';reward=info.reward;}
    else if(won&&!info.alreadyRecorded&&context.challenge?.randomPool&&(info.reward?.coins>0||info.reward?.dust>0)){label='Solo mastery · Random win rewards';reward=info.reward;}
    else if(won)label=info.alreadyRecorded?'Result already recorded · No additional rewards':context.challenge?.randomPool?'Win recorded · No currency rewards':'Repeat clear · No currency rewards';
    else label='No rewards this match';
    return `<section class="tcgp-result-rewards${reward?' has-reward':''}" aria-label="Match rewards"><h3>${esc(label)}</h3>${reward?`<div class="tcgp-result-currencies"><div><span aria-hidden="true">◉</span><strong>+${esc(reward.coins)}</strong><small>Lucky Coins</small></div><div><span aria-hidden="true">✦</span><strong>+${esc(reward.dust)}</strong><small>Dust</small></div></div>`:''}${note?`<p>${esc(note)}</p>`:''}${context.pending&&info.tournament&&receipt?'<p>Not saved yet.</p>':''}</section>`;
  }
  function matchResultHtml(battle,info={},context={}){
    const classic=battle?.format==='classic',summary=resultSummary(battle),stats=battleSummaryStats(battle),won=battle?.winner==='player',draw=battle?.winner==='draw',cup=info.tournament&&context.tournament,champion=(cup&&tournaments.view(cup).status==='champion')||info.pocketCup?.run?.status==='champion',tone=champion?'champion':draw?'draw':won?'win':'loss',target=classic?5:Math.max(1,Number(battle?.rules?.winPoints)||3),scoreLabel=classic?'Prize cards':'Points';
    const actions=resultActionsModel(info.tournament||info.pocketCup?{tournament:true}:context.challenge,info.practice),diagnostics=classic?tacticalDiagnosticsHtml(battle,context.plannerSummary):'',tactics=classic?tacticalMatchLabel(battle):'';
    const opponent=classic&&context.opponent?classicOpponentLabel(context.opponent):context.challenge?.name;
    const stat=(label,value)=>`<div class="tcgp-battle-stat"><small>${esc(label)}</small><b>${esc(value)}</b></div>`;
    const score=(label,value)=>`<div class="tcgp-result-score-side"><small>${label}</small><strong>${esc(value)}</strong><div class="tcgp-result-score-pips" aria-hidden="true">${Array.from({length:Math.min(12,target)},(_,i)=>`<i class="${i<value?'filled':''}"></i>`).join('')}</div></div>`;
    const meta=[classic?'Classic TCG':'TCG Pocket',info.tournament?(context.sandbox?'Test Lab cup':'Owned cup'):info.pocketCup?'Owned cup':info.practice?'Practice':null].filter(Boolean).join(' · ');
    return `<section class="tcgp-battle-result tcgp-battle-result-detailed tcgp-result-v2 is-${tone}${classic?' format-classic':''}"><header class="tcgp-result-banner"><div class="tcgp-result-eyebrow">${esc(meta)}</div><div class="tcgp-result-emblem" aria-hidden="true">${champion?'🏆':draw?'＝':won?'✓':'×'}</div><h2>${champion?'Champion!':esc(summary.title)}</h2>${champion?'<strong class="tcgp-result-final-win">Final round victory</strong>':''}<p>${esc(summary.message)}</p>${opponent?`<small class="tcgp-result-opponent">${esc(opponent)}</small>`:''}</header><section class="tcgp-result-score" aria-label="Final score"><div class="tcgp-result-section-head"><h3>${scoreLabel}</h3><span>Target ${target} · ${stats.turns} turns</span></div><div class="tcgp-result-score-grid">${score('You',stats.playerPoints)}<span class="tcgp-result-versus">–</span>${score('CPU',stats.opponentPoints)}</div></section>${resultRewardHtml(battle,info,context)}${cup?tournamentResultHtml(cup,!!context.pending):''}${info.pocketCup?pocketCupResultHtml(info.pocketCup):''}<div class="tcgp-battle-actions-row tcgp-result-actions${actions.canRematch?'':' single'}">${actions.canRematch?`<button type="button" class="tcgp-battle-action" data-tcgp-action="rematch">${classic&&!info.practice?'NEW RANDOM MATCH':'REMATCH'}</button>`:''}<button type="button" class="tcgp-battle-action secondary" data-tcgp-action="home">BATTLE HOME</button></div><section class="tcgp-result-match-stats"><h3>Match statistics</h3><div class="tcgp-battle-summary-grid">${stat('Damage dealt',stats.damageDealt)}${stat('Damage taken',stats.damageTaken)}${stat('Knockouts',stats.knockouts)}${stat('Biggest hit',stats.biggestHit||'—')}</div>${stats.biggestHit?`<div class="tcgp-battle-highlight"><small>Biggest attack</small><b>${esc(stats.biggestAttacker)} · ${esc(stats.biggestAttack)}</b></div>`:''}<details class="tcgp-result-details"><summary>More match statistics</summary><div class="tcgp-battle-summary-grid">${stat('Resolved attacks',stats.attacksUsed)}${stat('Trainers played',stats.trainersPlayed)}${stat('Attach actions',stats.energyAttached)}${stat('Coin flips',stats.coinTotal?`${stats.coinHeads}H · ${stats.coinTails}T`:'—')}</div><p>Damage totals use recorded attack and Bench damage; other effects may not be included.</p></details></section>${diagnostics||tactics?`<details class="tcgp-result-details tcgp-result-diagnostics"><summary>CPU diagnostics</summary>${tactics?`<p>${esc(tactics)}</p>`:''}${diagnostics}</details>`:''}</section>`;
  }
  function renderResult(){
    clearBattleEvent();finishBattlePresentation(false);
    setBattleLive(false);battleOverlay=null;battleInspect=null;setScreen('result');
    const receipt=resultInfo?.tournament&&!sandboxMode?tournaments.rewardForResult(root?.state,tournamentState,tournamentTicket?.match.matchId,tournamentSaveKey()):null;
    setContent(matchResultHtml(currentBattle,resultInfo||{},{challenge:currentChallenge,opponent:currentClassicOpponent,plannerSummary:plannerSession?.summary(),tournament:tournamentState,sandbox:sandboxMode,pending:tournamentSavePending,receipt}));
  }

  let currentTestSetup=null;
  function startBattle(cards,practice,energyTypes,testSetup,cupBattle){
    stopPlannerWorker();
    clearBattleEvent();finishBattlePresentation(false);
    cancelGesture?.();clearTimeout(cpuTimer);cpuTimer=null;
    battleHandReveal=null;currentChallenge=solo.challengeById(sandboxMode?'random-'+selectedDifficulty.toLowerCase():selectedChallengeId)||solo.challengeById(CHALLENGE_ID);currentPractice=!!practice||sandboxMode;currentClassic=false;currentPlayerDeck=cards.slice();resultInfo=null;cpuPending=false;battleInspect=null;battleOverlay=null;battleEvent='';setBattleLive(true);
    currentPlayerEnergyTypes=Array.isArray(energyTypes)?energyTypes.slice():decks.analyzeDeck(cards).recommendedEnergyTypes;
    currentTestSetup=practice&&testSetup?testSetup:null;
    if(cupBattle)currentChallenge={id:cupBattle.battleId,name:progress.cupFormat(progress.cupView(root.state)?.formatId)?.name||'Pocket Cup',difficulty:cupBattle.difficulty,tournament:true};
    try{currentBattle=cupBattle||solo.createBattle({challengeId:currentChallenge.id,playerDeck:cards,playerDeckId:currentDeckAppearance?.id,playerDeckName:currentDeckAppearance?.name,seed:Date.now()>>>0,generateOpponent:sandboxMode,cpuRarityFocus:practice?0:pocketOpponentConfig().rarityFocus,cpuBasicOnly:practice?false:pocketOpponentConfig().basicOnly,cpuTheme:practice?'any':pocketOpponentConfig().theme,playerEnergyType:currentPlayerEnergyTypes[0],playerEnergyTypes:currentPlayerEnergyTypes,manualPlayerSetup:true,testMode:!!practice||sandboxMode,...(practice&&testSetup?{opponentDeck:testSetup.opponentCards,opponentEnergyTypes:testSetup.opponentEnergyTypes}:{})});}catch(error){currentBattle=null;setBattleLive(false);renderHome(true);toast(error?.message||'Could not generate a Pocket opponent.');return;}
    renderBattle();maybeCpu();
  }
  // Validate the actual generated opponent before handing it to the battle core.
  // Fixed practice decks are not random difficulty matches.
  function classicOpponentStartError(opponent,preferences){
    if(!opponent?.ok)return opponent?.error||'Could not generate a Classic opponent.';
    if(opponent.deckDifficulty!==preferences.difficulty||!Array.isArray(opponent.cards)||!classicOpponents.deckMatchesDifficulty(opponent.cards,preferences.difficulty))return `Generated opponent does not match ${preferences.difficulty} difficulty. Please try again.`;
    if(opponent.tacticalDifficulty!==classicOpponents.TACTICAL_LEVEL)return 'Generated opponent has an invalid tactical policy. Please try again.';
    return null;
  }
  function classicOpponentLabel(opponent){
    const name=opponent?.name||'Base Set';
    return classicOpponents.DECK_LEVELS.includes(opponent?.deckDifficulty)?`${opponent.deckDifficulty} · ${name}`:name;
  }
  function startClassicBattle(cards,practice,configuredEnergyTypes){
    stopPlannerWorker();
    if(!practice&&!classicOpponentConfig().sets.length){toast('Choose at least one opponent expansion first.');return;}
    clearBattleEvent();finishBattlePresentation(false);battlePrizePresentationHeld=false;cancelGesture?.();clearTimeout(cpuTimer);cpuTimer=null;
    battleHandReveal=null;const playerCards=Array.isArray(cards)?cards.slice():[];
    // Real Classic matches rotate through all six CPU Energy types. Practice
    // retains the original fixed loaner for predictable testing.
    const preferences=classicOpponentConfig();
    const matchPolicy=classicMatchPolicy(preferences.difficulty,sandboxMode,plannerTier,plannerProfile,shadowEnabled);
    const opponent=practice?null:classicOpponents.generate({seed:((Date.now()>>>0)^((Math.random()*0x100000000)>>>0))>>>0,excludeTypes:preferences.type==='random'?recentClassicOpponentTypes:[],sets:preferences.sets,difficulty:preferences.difficulty,rarityFocus:preferences.rarityFocus,basicOnly:preferences.basicOnly,theme:preferences.theme,includeColorless:true,type:preferences.type==='random'?null:preferences.type});
    if(!practice){const error=classicOpponentStartError(opponent,preferences);if(error){toast(error);return renderClassicHome();}}
    const opponentCards=practice?classicDecks.LOANER_DECK.slice():opponent.cards.slice();
    currentClassicOpponent=practice?{name:'Base Set loaner',type:'Fighting'}:opponent;
    currentChallenge={id:practice?'classic-base1-loaner':`classic-base1-${opponent.type.toLowerCase()}-${opponent.archetypeKey}`,name:practice?'Base Set Loaner Battle':`Random ${opponent.name}`,difficulty:matchPolicy.tier,deckDifficulty:practice?null:opponent.deckDifficulty,randomPool:false,format:'classic'};
    currentPractice=!!practice||sandboxMode;currentClassic=true;currentPlayerDeck=playerCards.slice();currentDeckAppearance=null;currentTestSetup=null;resultInfo=null;cpuPending=false;battleInspect=null;battleOverlay=null;battleEvent='';setBattleLive(true);
    currentPlayerEnergyTypes=practice||!configuredEnergyTypes?classicDecks.analyzeDeck(playerCards).recommendedEnergyTypes:configuredEnergyTypes.slice();
    const opponentEnergyTypes=practice?classicDecks.analyzeDeck(opponentCards).recommendedEnergyTypes:opponent.energyTypes.slice();
    currentBattle=core.createBattle({format:'classic',playerDeck:playerCards,opponentDeck:opponentCards,seed:Date.now()>>>0,openingCoinToss:true,playerEnergyTypes:currentPlayerEnergyTypes,opponentEnergyTypes,manualPlayerSetup:true,...birthdayMatchOptions(),...(sandboxMode&&classicBirthday.player?{playerBirthday:true,playerBirthdayVirtual:false}:{}),...(sandboxMode&&classicBirthday.opponent?{opponentBirthday:true,opponentBirthdayVirtual:false}:{})});
    try{root?.LuckyDexTCGPBattlePlanning?.trackBattle(currentBattle,'opponent');}catch(_){/* Knowledge is optional until tactical search is enabled. */}
    shadowSession=null;plannerSession=null;
    const initialized=initializeClassicPlanner(root?.LuckyDexTCGPBattlePlanning,opponentCards,matchPolicy);
    plannerSession=initialized.session;plannerWorker=initialized.worker;
    if(matchPolicy.mode==='shadow')try{shadowSession=root?.LuckyDexTCGPBattlePlanning?.createShadowSession(opponentCards,0x6d2b79f5)||null;}catch(_){/* Optional diagnostics only. */}
    if(plannerSession){shadowSession=null;}
    classicBirthday={player:false,opponent:false};
    currentBattle.classicOpponent={name:currentClassicOpponent.name,type:currentClassicOpponent.type,sets:opponent?.sets||['base1'],archetypeKey:opponent?.archetypeKey||null,deckDifficulty:practice?null:opponent.deckDifficulty,tacticalDifficulty:matchPolicy.tier,tacticalProfile:matchPolicy.profile,tacticalMode:matchPolicy.mode,tacticalFallback:initialized.fallback};
    if(!practice){recentClassicOpponentTypes.push(opponent.type);if(recentClassicOpponentTypes.length>=classicOpponents.TYPES.length)recentClassicOpponentTypes.length=0;}
    renderBattle();maybeCpu();
  }
  // Checkpoint the current mode’s cup in the ordinary save payload, independently
  // of the Test Lab deck library. A failed start checkpoint must not launch.
  function persistTournamentProgress(state,required=false,resume){
    const save=root?.state,key=tournamentSaveKey(),previous=save?.[key],previousProfile=save?.profile;
    try{
      tournaments.checkpoint(save,state,key,resume);
      if(typeof root?.save!=='function'||root.save()===false)throw Error('Tournament save could not be written.');
      if(tournaments.view(state).status!=='in-match')try{root.localStorage?.removeItem(tournamentBridge.storageKey(key));}catch(_){}
      tournamentSavePending=false;return true;
    }catch(error){
      if(required&&save){if(previous===undefined)delete save[key];else save[key]=previous;if(previousProfile===undefined)delete save.profile;else save.profile=previousProfile;}
      if(required)throw error;
      tournamentSavePending=true;toast('Tournament progress not saved. Keep LuckyDex open and retry saving.');return false;
    }
  }
  function saveBattleAction(){
    if(!tournamentTicket||tournamentState!==tournamentTicket.state)return true;
    const key=tournamentSaveKey(),payload=tournamentBridge.serializeJournal(tournamentTicket);
    root.state[key].resume=JSON.parse(payload);
    try{if(!root.localStorage)throw Error('Local storage unavailable');root.localStorage.setItem(tournamentBridge.storageKey(key),payload);tournamentSavePending=false;return true;}
    catch(_){try{if(root.save()!==false){tournamentSavePending=false;return true;}}catch(_){}tournamentSavePending=true;toast('Battle autosave failed. Keep LuckyDex open and retry saving.');return false;}
  }
  function readBattleJournal(){
    const key=tournamentSaveKey(),base=root.state[key]?.resume;
    if(!base)throw Error('Missing battle checkpoint.');
    let extra;try{const raw=root.localStorage?.getItem(tournamentBridge.storageKey(key));if(raw)extra=JSON.parse(raw);}catch(error){throw Error('Battle autosave cannot be read: '+error.message);}
    return tournamentBridge.latestJournal(base,extra);
  }
  function applyLiveBattleAction(side,action){
    if(tournamentTicket&&tournamentState===tournamentTicket.state)tournamentBridge.apply(tournamentTicket,side,action);else core.applyAction(currentBattle,side,action);
  }
  function tournamentSaveKey(){return sandboxMode?tournaments?.TEST_SAVE_KEY:tournaments?.OWNED_SAVE_KEY;}
  function resetCupContext(){
    tournamentContextKey=tournamentSaveKey();cupStep=1;cupCategory='standard';cupSelection={preset:'none',deck:null,type:null,formatId:'classic',expansions:null};cupSelectionChanged();restoreTournamentProgress();
  }
  function tournamentScopeLabel(input=cupPreview?.state||cupSelection){if(sandboxMode)return 'Test Lab only · no rewards';const describe=r=>`first championship total: ${r.first.coins} coins / ${r.first.dust} Dust · repeat championship total: ${r.repeat.coins} coins / ${r.repeat.dust} Dust`;if(input.formatId==='mystery'&&input.seed===undefined){const options=[0,1,2].map(seed=>tournaments.rewardSummary({formatId:'mystery',seed}));return 'Owned collection · Mystery Cup first championship: '+Math.min(...options.map(r=>r.first.coins))+'–'+Math.max(...options.map(r=>r.first.coins))+' coins depending on rolled length · no entry fee';}return 'Owned collection · '+describe(tournaments.rewardSummary(input))+' · no entry fee';}
  function restoreTournamentProgress(){
    if(!tournaments?.recover)return;
    const result=tournaments.recover(root?.state,classicOwnedRows(),tournamentSaveKey());
    tournamentState=result.state;tournamentSaveError=result.ok?null:result.error;tournamentSavePending=false;
    if(result.ok&&(result.interrupted||result.historyPending))persistTournamentProgress(result.state);
  }
  function tournamentResumeHtml(){
    if(battleFormat!=='classic')return '';
    if(tournamentSaveError)return `<section class="tcgp-battle-panel"><strong>Saved tournament could not be restored</strong><p>${esc(tournamentSaveError)}</p><p>The saved data has been preserved.</p></section>`;
    if(!tournamentState)return '';
    const p=tournaments.view(tournamentState),ongoing=['ready','in-match'].includes(p.status),ownership=!sandboxMode&&ongoing?classicDecks.readiness({...tournamentState.player,energyMode:'generated'},classicOwnedRows()):null;
    return `<section class="tcgp-battle-panel"><strong>${esc(tournamentState.name)} · ${esc(tournaments.formatFor(tournamentState).name)} · ${p.wins}/${tournamentState.opponents.length} wins</strong><p>${esc(ongoing?`Round ${p.round} · ${p.difficulty}${tournamentState.opponents[p.round-1]?.type?' · '+tournamentState.opponents[p.round-1].type:''}`:p.status.toUpperCase())}</p>${tournamentLivesHtml(p)}${ownership&&!ownership.ok?`<p role="alert">Locked deck is no longer owned or battle-ready. Restore the missing cards or abandon the cup. ${esc(ownership.errors?.join(" ")||"")}</p>`:''}${tournamentSavePending?'<p>Progress not saved. <button class="tcgp-battle-action secondary" data-tcgp-action="classic-tournament-save">RETRY SAVE</button></p>':''}${ongoing?`<button class="tcgp-battle-action" data-tcgp-action="classic-tournament-resume">${p.status==='in-match'?'RESUME BATTLE':'RESUME TOURNAMENT'}</button> <button class="tcgp-battle-action secondary" data-tcgp-action="classic-tournament-abandon">ABANDON CUP</button>`:''}</section>`;
  }
  function tournamentTicketMilestonesHtml(){
    if(sandboxMode)return '';
    const rows=tournaments.ticketMilestones(root?.state,tournamentSaveKey());
    return `<section class="tcgp-battle-panel tcgp-ticket-milestones" aria-label="Tournament ticket rewards"><h3>Special ticket rewards</h3><p>One-time rewards for owned Cup achievements. Previous recorded championships count. Tickets cannot be bought.</p>${rows.map(m=>`<article class="tcgp-ticket-milestone ${m.kind}"><div><strong>${esc(m.name)}</strong><small>${esc(m.description)}</small><span>${m.progress}/${m.target} · ${m.kind==='epic'?'Epic Ticket':'Rare Ticket'}</span><progress max="${m.target}" value="${m.progress}" aria-label="${esc(m.name)} progress"></progress></div><button type="button" class="tcgp-battle-action secondary" data-tcgp-action="classic-claim-cup-ticket" data-id="${esc(m.id)}"${m.eligible&&!tournamentSavePending?'':' disabled'}>${m.claimed?'CLAIMED':m.eligible?'CLAIM TICKET':'LOCKED'}</button></article>`).join('')}</section>`;
  }
  function tournamentTrophiesHtml(cabinet){
    const groups=cabinet.groups.map(g=>`<details class="tcgp-trophy-group"${g.id==='standard'?' open':''}><summary>${esc(g.name)} <span>${g.earned}/${g.total}</span></summary><div class="tcgp-trophy-grid">${g.trophies.map(t=>`<article class="tcgp-trophy${t.championships?' earned':''}"><span class="tcgp-trophy-icon" aria-hidden="true">${t.championships?'🏆':'🔒'}</span><strong>${esc(t.name)}</strong><small>${t.championships?`${t.championships} ${t.championships===1?'championship':'championships'}`:'Not yet won'}</small>${t.cleanSweeps?`<span class="tcgp-trophy-sweep">Clean sweep ×${t.cleanSweeps}</span>`:''}</article>`).join('')}</div></details>`).join('');
    return `<section class="tcgp-battle-panel tcgp-trophy-cabinet" aria-label="Tournament trophy cabinet"><div class="eyebrow">${sandboxMode?'TEST LAB · NO REWARDS':'OWNED PLAY'}</div><h3>Trophy cabinet</h3><p>${sandboxMode?'Test Lab trophies are separate from owned-play trophies.':'Your recorded championships count automatically.'} Clean sweeps require winning every attempt, with no draws or interruptions.</p><div class="tcgp-trophy-count"><strong>${cabinet.earned}/${cabinet.total} trophies</strong><span>${cabinet.clean}/${cabinet.total} clean sweeps</span></div><progress max="${cabinet.total}" value="${cabinet.earned}" aria-label="Trophies earned"></progress>${groups}</section>`;
  }
  function tournamentHistoryHtml(){
    if(battleFormat!=='classic'||tournamentSaveError||!tournaments?.historySummary)return '';
    let h,cabinet,ticketHtml;try{h=tournaments.historySummary(root?.state,tournamentSaveKey());cabinet=tournaments.trophySummary(root?.state,tournamentSaveKey());ticketHtml=tournamentTicketMilestonesHtml();}catch(error){return `<section class="tcgp-battle-panel"><p role="alert">Tournament history unavailable: ${esc(error.message)}</p></section>`;}
    const labels={champion:'Champion',eliminated:'Eliminated',abandoned:'Abandoned'};
    const stats=[['CHAMPIONSHIPS',h.championships],['ROUNDS WON',h.roundsWon],['ROUND LOSSES',h.roundLosses],['ELIMINATIONS',h.eliminations],['ABANDONED',h.abandoned],['CURRENT CUP STREAK',h.currentStreak],['BEST CUP STREAK',h.bestStreak],['RULESETS CONQUERED',h.conqueredFormats],['DRAWS',h.draws]];
    return `${tournamentTrophiesHtml(cabinet)}${ticketHtml}<section class="tcgp-battle-panel" aria-label="Tournament history"><h3>Tournament history</h3><p>${sandboxMode?'Test Lab records only · no coins, dust or pack rewards':'Owned-play records only · round and championship rewards are paid automatically'}. Statistics include finished or abandoned cups.</p>${tournamentSavePending?'<p role="alert">Latest tournament record is not saved yet.</p>':''}<div class="tcgp-battle-stat-grid">${stats.map(([label,value])=>`<div class="tcgp-battle-stat"><small>${label}</small><b>${value}</b></div>`).join('')}</div><details><summary>Recent cups (${Math.min(20,h.total)} of ${h.total})</summary>${h.runs.slice(-20).reverse().map(r=>`<p><strong>${esc(r.name)}</strong> · ${esc(labels[r.status])} · ${r.wins}/${r.totalRounds} wins${r.losses===undefined?'':` · ${r.losses} defeats`} · ${esc(r.opponentType)} · ${esc(tournaments.formatFor(r).name)}</p>`).join('')||'<p>No completed cups yet.</p>'}</details></section>`;
  }
  function cupEntryAllowed(){return tournamentContextKey===tournamentSaveKey()&&battleFormat==='classic'&&screen==='home'&&!tournamentSaveError&&!tournamentSavePending&&(!tournamentState||!['ready','in-match'].includes(tournaments.view(tournamentState).status));}
  function cupPresets(){const format=tournaments.formatFor(cupSelection);if(format.challengeRules)return [{id:'challenge-locked',name:format.challengeDescription,ruleset:format.challengeRules}];if(format.eraSets)return [{id:'era-locked',name:format.eraName+' only',ruleset:{schema:1,allowedSets:format.eraSets.slice()}}];if(format.starter)return [{id:'starter-base',name:'Base Set only',ruleset:{schema:1,allowedSets:['base1']}}];return [{id:'none',name:'No challenge',ruleset:{schema:1}},...(tournamentRules?.BUILTIN_PRESETS||[]),...(tournamentRules?.copyPresets(classicState().rulePresets)||[])];}
  function cupDeck(){const library=classicState().decks;return library.find(d=>d.id===cupSelection.deck)||classicSavedDeck();}
  function cupPreset(){return cupPresets().find(p=>p.id===cupSelection.preset);}
  function cupScope(preset){return preset?.ruleset.allowedSets?.slice()||cupSelection.expansions?.slice()||CLASSIC_SETS.slice();}
  function cupScopeControls(preset){
    if(preset?.ruleset.allowedSets)return '';
    const n=classicOpponentConfig().sets.length,custom=Array.isArray(cupSelection.expansions);
    return `<div class="tcgp-classic-choice-label">Cup expansion pool</div><div class="tcgp-classic-match-chips tcgp-cup-presets"><button type="button" data-tcgp-action="classic-cup-pool" data-id="all" aria-pressed="${!custom}">All expansions</button><button type="button" data-tcgp-action="classic-cup-pool" data-id="opponents" aria-pressed="${custom}"${n?'':' disabled'}>Use opponent selection (${n})</button></div><p class="tcgp-cup-pool-note">${custom?'Copied expansion selection for this Cup only.':'Random battle filters do not restrict this Cup.'}</p>`;
  }
  function cupGroup(format){return format.eraSets?'era':format.challengeRules?'challenge':'standard';}
  function cupCategoryHtml(groups){
    return `<nav class="tcgp-cup-category-tabs" aria-label="Cup categories">${groups.map(g=>`<button type="button" data-tcgp-action="classic-cup-category" data-id="${esc(g.id)}" aria-pressed="${cupCategory===g.id}"><strong>${esc(g.name)} (${g.total})</strong><small>${g.earned}/${g.total} won</small></button>`).join('')}</nav>`;
  }
  function cupPlayer(deck){return {cards:deck.cards.slice(),energyTypes:classicDecks.deckEnergyTypes(deck).slice()};}
  function cupType(deck){return tournaments.formatFor(cupSelection).mixedTypes?'Mixed':cupSelection.type||(deck&&classicDecks.deckEnergyTypes(deck)[0])||'Grass';}
  function cupEffectiveRules(deck=cupDeck()){const preset=cupPreset();if(!preset)throw Error('Choose cup rules.');return tournaments.effectiveRuleset({formatId:cupSelection.formatId,opponentType:cupType(deck),ruleset:{...preset.ruleset,allowedSets:cupScope(preset)}});}
  function cupDeckReview(deck){if(!deck)return '';const counts=new Map();for(const id of deck.cards)counts.set(id,(counts.get(id)||0)+1);return `<details><summary>Review deck · ${deck.cards.length}/30 cards</summary>${[...counts].map(([id,n])=>`<p>${n} × ${esc(root.LuckyDexClassicTCGBattleData.cardById(id)?.name||id)}</p>`).join('')}</details>`;}
  function cupSelectionChanged(){if(cupStep===4)cupStep=3;cupPreview=null;cupError=null;mysterySerial++;mysteryBusy=false;mysteryProgress='';}
  function cupStepRender(){renderHome(true);if(homeSection==='events')el('tcgpBattleContent')?.querySelector?.('.tcgp-cup-wizard:not([hidden])')?.scrollIntoView?.({block:'start'});}
  function cupNavigate(step){
    const mystery=tournaments.formatFor(cupSelection).mystery,steps=mystery?[1,3,4]:[1,2,3,4];
    if(!steps.includes(step)||step===4&&!cupPreview||mysteryBusy||step!==1&&cupCategory!==cupGroup(tournaments.formatFor(cupSelection)))return;
    if(!mystery&&step===3&&!cupSelection.type&&!tournaments.formatFor(cupSelection).mixedTypes)cupSelection.type=cupType(cupDeck());
    cupStep=step;cupStepRender();
  }
  function tournamentEntryHtml(owned){
    if(!cupEntryAllowed()||!tournamentRules)return '';
    const deck=cupDeck(),preset=cupPreset(),presets=cupPresets(),scope=preset?cupScope(preset):[],type=cupType(deck);
    const chip=(action,id,label,selected)=>`<button type="button" data-tcgp-action="${action}" data-id="${esc(id)}" aria-pressed="${selected}">${esc(label)}</button>`;
    const choices=classicState().decks.map(d=>chip('classic-cup-deck',d.id,d.name||'Unnamed deck',d.id===deck?.id)).join('');
    const formats=presets.map(p=>chip('classic-cup-preset',p.id,p.name,p.id===preset?.id)).join('');
    const randomAllowed=!tournaments.formatFor(cupSelection).monotype&&!tournaments.formatFor(cupSelection).mixedTypes&&!tournaments.formatFor(cupSelection).mystery;
    const types=[...(randomAllowed?['random']:[]),...classicOpponents.TYPES].map(t=>chip('classic-cup-type',t,t==='random'?'Random':t,t===type)).join('');
    const format=tournaments.formatFor(cupSelection),descriptions={'starter':'Base Set only · two Beginner and one Intermediate opponent','classic':'Four increasingly difficult opponents','mystery':'Random rules, length and opponents','second-chance':'One defeat allowed','mixed-type':'Four different primary Energy types','monotype':'One printed Pokémon type for both sides','expert-gauntlet':'Three Expert opponents','endurance':'Six rounds of escalating difficulty'};
    const cabinet=tournaments.trophySummary(root?.state,tournamentSaveKey()),groups=cabinet.groups,group=groups.find(g=>g.id===cupCategory)||groups[0],byId=new Map(group.trophies.map(t=>[t.id,t]));
    const structure=f=>{
      const t=byId.get(f.id),summary=tournaments.rewardSummary({formatId:f.id}),earned=!!t?.championships;
      const reward=f.mystery?(()=>{const values=[0,1,2].map(seed=>tournaments.rewardSummary({formatId:f.id,seed})[earned?'repeat':'first'].coins);return Math.min(...values)+'–'+Math.max(...values);})():summary[earned?'repeat':'first'].coins;
      return `<button type="button" data-tcgp-action="classic-cup-format" data-id="${esc(f.id)}" aria-pressed="${f.id===format.id}"><span class="tcgp-cup-format-title"><strong>${esc(f.name)}</strong><small class="tcgp-cup-format-status${earned?' is-earned':''}">${earned?'🏆 '+t.championships+' won':'Not won'}</small></span><small>${esc((f.mystery?'3–6 rounds':f.tiers.length+' rounds')+' · '+(f.challengeRules?f.challengeDescription:f.eraSets?f.eraSets.length+' era expansions':descriptions[f.id]))}</small>${sandboxMode?'':`<small class="tcgp-cup-format-reward">${earned?'Repeat':'First'} championship · ${esc(reward)} coins</small>`}</button>`;
    };
    const structures=tournaments.FORMATS.filter(f=>cupGroup(f)===group.id).map(structure).join('');

    const stepList=format.mystery?[[1,'Format'],[3,'Roll rules'],[4,'Review']]:[[1,'Format'],[2,'Rules'],[3,'Deck'],[4,'Review']];
    const stage=(n,html)=>`<section class="tcgp-cup-step" data-cup-step="${n}"${cupStep===n?'':' hidden'}>${html}</section>`;
    const nav=(n,label,primary=false)=>`<button type="button" class="tcgp-battle-action ${primary?'tcgp-hub-primary':'secondary'}" data-tcgp-action="classic-cup-step" data-id="${n}">${label}</button>`;
    const wrap=(contents)=>`<section class="tcgp-battle-panel tcgp-cup-wizard" aria-label="Classic tournaments"><div class="eyebrow">${sandboxMode?'TEST LAB · NO REWARDS':'OWNED PLAY · REWARDS ENABLED'}</div><h3>Classic tournaments</h3><div class="tcgp-cup-progress" aria-label="Tournament entry steps">${stepList.map(([n,label],i)=>`<button type="button" data-tcgp-action="classic-cup-step" data-id="${n}" ${n===cupStep?'aria-current="step"':n===4&&!cupPreview||mysteryBusy||n!==1&&cupCategory!==cupGroup(format)?'disabled':''}><span>${i+1}</span>${label}</button>`).join('')}</div>${cupError?`<p role="alert">${esc(cupError)}</p>`:''}${contents}</section>`;
    const formatStage=stage(1,`<h4>Choose a tournament</h4>${cupCategoryHtml(groups)}<div class="tcgp-cup-category-heading"><strong>${esc(group.name)}</strong><span>${group.earned}/${group.total} complete</span></div><progress class="tcgp-cup-category-progress" max="${group.total}" value="${group.earned}" aria-label="${esc(group.name)} completion"></progress><div class="tcgp-classic-match-chips tcgp-cup-formats">${structures}</div>`);
    const labels={allowedEras:'Expansion eras',allowedRarities:'Rarity',allowedEnergyTypes:'Energy Zone',pokemonTypes:'Pokémon types',pokemonStages:'Evolution stages',pokemonGenerations:'Generations',bannedMechanics:'Banned mechanics',bannedCardIds:'Banned cards',minHP:'Minimum HP',maxHP:'Maximum HP',maxPrizeValue:'Maximum Prizes',minPokemon:'Minimum Pokémon',maxPokemon:'Maximum Pokémon',minTrainers:'Minimum Trainers',maxTrainers:'Maximum Trainers',minSpecialEnergy:'Minimum Special Energy',maxSpecialEnergy:'Maximum Special Energy'};
    const ruleRows=ruleset=>Object.entries(ruleset||{}).filter(([k])=>k!=='schema'&&k!=='allowedSets').map(([k,v])=>`${labels[k]||k}: ${Array.isArray(v)?v.join(', '):v}`);
    const rulesHtml=(ruleset)=>{const rows=ruleRows(ruleset);return rows.length?`<ul class="tcgp-cup-rules">${rows.map(rule=>`<li>${esc(rule)}</li>`).join('')}</ul>`:'<p>Standard Classic composition</p>';};
    if(format.mystery){
      const rolled=cupPreview?.state,chosen=cupPreview?.deckName;
      const summary=rolled?rulesHtml(rolled.ruleset):'';
      const rounds=rolled?cupRosterHtml(rolled):'';
      const contents=rolled?`<div class="tcgp-battle-reward">ROSTER READY · ${esc(rolled.name)}</div>${summary}<p>${rolled.ruleset.allowedSets.length} locked expansions · ${rolled.opponents.length} rounds · single elimination</p>${rounds}<p>Selected player deck: ${esc(chosen)} · ${esc(rolled.player.energyTypes.join(' / '))} Energy.</p><details><summary>View all 30 player cards</summary>${rolled.player.cards.map(id=>`<p>${esc(root.LuckyDexClassicTCGBattleData.cardById(id)?.name||id)} · ${esc(id)}</p>`).join('')}</details><div class="tcgp-classic-choice-label">Optional: use a compatible saved deck instead</div><div class="tcgp-classic-match-chips">${classicState().decks.map(d=>chip('classic-cup-mystery-deck',d.id,d.name||'Unnamed deck',d.id===cupPreview.deckId)).join('')||'No saved decks.'}${chip('classic-cup-mystery-deck','@generated','Use generated example deck',!cupPreview.deckId)}</div><div class="tcgp-cup-actions"><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-edit">${cupPreview.deckId?'Edit selected deck':'Edit a copy of generated deck'}</button><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-build">Build new compatible deck</button></div><p>Starting locks this exact roster and selected deck. Your library is not modified unless you explicitly save a deck.</p><button class="tcgp-battle-action" data-tcgp-action="classic-cup-start">START TOURNAMENT</button> <button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-cancel">DISCARD PREVIEW</button>`:'';
      return wrap(formatStage+stage(3,`<h4>Roll your challenge</h4><p>Mystery Cup · random restrictions, opponent types and 3, 4 or 6 rounds.</p><p>${cupScope(null).length} permitted expansions.</p>${cupScopeControls(null)}${mysteryBusy?`<p role="status">${esc(mysteryProgress)}</p><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-cancel">CANCEL ROLL</button>`:`<div class="tcgp-classic-match-chips tcgp-cup-rolls">${[2,3,4].map(n=>chip('classic-cup-mystery-roll',n,'Roll '+n+' restrictions',false)).join('')}</div>${nav(1,'Back to formats')}`}`)+stage(4,`<h4>Review your Mystery Cup</h4>${contents}${rolled?`<p>${esc(tournamentScopeLabel(rolled))}</p>`:''}${nav(3,'Back to roll')}`));
    }
    const preview=cupPreview?`<div class="tcgp-battle-reward">ROSTER READY · ${esc(cupPreview.state.name)}</div><p>Locked preview: ${esc(cupPreview.deckName)} · ${esc(cupPreview.state.player.energyTypes.join(' / '))} Energy · ${esc(cupPreview.state.opponentType)} opponents · ${cupPreview.state.ruleset.allowedSets.length} expansions.</p><div class="tcgp-cup-summary"><strong>Locked rules</strong>${rulesHtml(cupPreview.state.ruleset)}</div>${cupRosterHtml(cupPreview.state)}<p>Starting replaces the current cup slot; completed cups remain in your history. Your selected deck and rules are locked for the entire cup.</p><button class="tcgp-battle-action" data-tcgp-action="classic-cup-start">START TOURNAMENT</button> <button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-cancel">DISCARD PREVIEW</button>`:'';
    const settingsStage=stage(2,`<h4>Set the rules</h4><p>${esc(format.name)} · ${esc(format.tiers.join(" → "))}</p><div class="tcgp-classic-choice-label">Optional challenge preset</div><div class="tcgp-classic-match-chips tcgp-cup-presets">${formats}</div><div class="tcgp-cup-summary"><strong>${esc(preset?.name||'No challenge')}</strong>${rulesHtml(preset?.ruleset)}${format.monotype?`<p>${esc('All printed Pokémon types: '+(type||'choose type'))}</p>`:''}<p>${scope.length} permitted expansions${preset?.ruleset.allowedSets?' (locked preset)':cupSelection.expansions?' (selected for this Cup)':' (all expansions)'}${scope.length<=8?': '+esc(scope.map(id=>root?.LuckyDexClassicSetPicker?.names?.[id]||id).join(', ')):''}.</p></div>${cupScopeControls(preset)}<p class="tcgp-cup-pool-note">${esc(tournamentScopeLabel())}.</p>${format.mixedTypes?'<p>Four distinct primary Energy types. The roster uses permitted types only; narrow rulesets may not support this cup.</p>':`<div class="tcgp-classic-choice-label">${format.monotype?'Required Pokémon type (both sides)':'Opponent type (all rounds)'}</div>${format.monotype?'<p>Every printed Pokémon type must match your chosen type, including evolution lines. Energy Zone restrictions still follow the selected preset.</p>':''}<div class="tcgp-classic-match-chips tcgp-cup-types">${types}</div>${randomAllowed&&type==='random'?'<p>One legal opponent type is rolled when you verify the roster and stays fixed for every round.</p>':''}`}<div class="tcgp-cup-actions">${nav(1,'Back to formats')}${nav(3,'Continue to deck',true)}</div>`);
    let compatibility='';
    if(deck&&homeSection==='events'&&cupStep>=3){try{const check=tournamentRules.validate(deck.cards,cupEffectiveRules(deck),classicDecks.deckEnergyTypes(deck));const ready=classicDecks.readiness(deck,owned);compatibility=check.ok&&ready.ok?'Compatible with cup rules.':`<span role="status">${esc(check.errors[0]||ready.errors[0]||'Deck needs changes.')}</span>`;}catch(e){compatibility=esc(e.message);}}
    const deckActions=`<div class="tcgp-cup-actions"><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-new">Create deck</button>${deck?'<button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-edit">Edit selected deck</button>':''}</div><button class="tcgp-battle-action secondary" data-tcgp-action="classic-cup-build">Build new compatible deck</button>`;
    const deckStage=stage(3,`<h4>Choose your deck</h4><p>${esc(format.name)} · ${format.tiers.length} rounds · ${format.lossLimit===2?'two lives · second defeat eliminates':'single elimination'}</p><p>${esc(preset?.name||'No challenge')} · ${scope.length} permitted expansions</p><div class="tcgp-classic-match-chips tcgp-cup-decks">${choices||'No saved Classic decks.'}</div>${deck?`<div class="tcgp-cup-summary"><p>${esc(deck.name||'Unnamed deck')} · ${deck.cards.length}/30 cards · ${esc(classicDecks.deckEnergyTypes(deck).join(' / '))} Energy</p><p>${compatibility}</p>${homeSection==='events'&&cupStep===3?cupDeckReview(deck):''}</div>`:''}${deckActions}<div class="tcgp-cup-actions">${nav(2,'Back to rules')}${deck?`<button class="tcgp-battle-action tcgp-hub-primary" data-tcgp-action="classic-cup-preview" ${preset&&scope.length&&type?'':'disabled'}>VERIFY AND PREVIEW ROSTER</button>`:''}</div>`);
    return wrap(formatStage+settingsStage+deckStage+stage(4,`<h4>Review &amp; enter</h4>${preview}${cupPreview?cupDeckReview(deck)+deckActions:''}<details class="tcgp-hub-fold"><summary>Rewards and entry rules</summary><p>${esc(tournamentScopeLabel())}.</p></details>${nav(3,'Back to deck')}`));
  }
  function cupRosterHtml(state){return `<ol class="tcgp-cup-roster">${state.opponents.map((o,i)=>`<li aria-label="Round ${i+1}: ${esc(o.difficulty)} · ${o.cards.length} cards"><span class="tcgp-cup-round" aria-hidden="true">${i+1}</span><div><strong>${esc(o.difficulty)} · ${o.cards.length} cards</strong><small>${o.type?esc(o.type)+' primary · ':''}${esc(o.energyTypes.join(' / '))} Energy</small></div><span class="tcgp-cup-verified" aria-label="Verified">✓</span></li>`).join('')}</ol>`;}
  async function rollMysteryCup(count){
    if(![2,3,4].includes(count)||mysteryBusy||cupSelection.formatId!=='mystery')return;
    cupSelectionChanged();cupStep=3;const serial=mysterySerial,sets=cupScope(null),scope=JSON.stringify(sets),seed=Math.floor(Math.random()*0x100000000)>>>0;
    const cancelled=()=>serial!==mysterySerial||!cupEntryAllowed()||cupSelection.formatId!=='mystery'||JSON.stringify(cupScope(null))!==scope;
    mysteryBusy=true;mysteryProgress='Checking random restrictions…';renderHome(true);
    try{
      const builder=root?.LuckyDexClassicTCGDeckBuilder;
      if(!builder)throw Error('Classic deck builder unavailable.');
      const result=await tournaments.rollMystery({id:`cup-${Date.now()}-${seed}-${serial}`,seed,sets,count,ownedRows:classicOwnedRows(),build:(rows,opts,control)=>root.LuckyDexDeckOptimizer?.buildClassic?root.LuckyDexDeckOptimizer.buildClassic({rows,options:opts,seed:opts.randomSeed,maxCandidates:3,fixedCandidates:true,isCancelled:control.isCancelled,build:(r,o)=>builder.buildDeckAsync(r,o,control)}):builder.buildDeckAsync(rows,opts,control),isCancelled:cancelled,onProgress:p=>{if(!cancelled()){mysteryProgress=p.stage==='roster'?'Verifying all opponents…':`Checking combination ${p.attempt}/${p.maxAttempts}…`;renderHome(true);}}});
      if(cancelled())return;
      if(!result.ok)throw Error(result.errors?.join(' ')||'No complete Mystery Cup found.');
      cupPreview={state:result.state,generated:result.state,deckId:null,deckName:'Generated example deck',scope};cupStep=4;
    }catch(error){if(!cancelled())cupError=error.message;}
    finally{if(serial===mysterySerial){mysteryBusy=false;if(cupEntryAllowed()&&cupSelection.formatId==='mystery')cupStepRender();}}
  }
  function chooseMysteryDeck(id,render=true){
    if(!cupPreview?.generated)return;
    try{
      const deck=classicState().decks.find(d=>d.id===id);
      if(id!=='@generated'&&!deck)throw Error('Saved deck unavailable.');
      const state=id==='@generated'?cupPreview.generated:tournaments.mysteryPlayer(cupPreview.generated,cupPlayer(deck),classicOwnedRows());
      cupPreview={...cupPreview,state,deckId:deck?.id||null,deckName:deck?.name||'Generated example deck'};cupError=null;
    }catch(error){cupError=error.message;}
    if(render)return renderHome(true);
  }
  function previewCup(){
    if(cupSelection.formatId==='mystery')return;
    cupStep=3;cupPreview=null;cupError=null;
    try{
      const deck=cupDeck(),preset=cupPreset();if(!deck||!preset)throw Error('Choose a saved deck and preset.');
      const ruleset=cupEffectiveRules(deck),player=cupPlayer(deck),seed=Math.floor(Math.random()*0x100000000)>>>0;
      const result=tournaments.create({id:`cup-${Date.now()}-${seed}`,name:preset.id==='none'||preset.id==='era-locked'||preset.id==='challenge-locked'?tournaments.formatFor(cupSelection).name:preset.name,seed,ruleset,player,ownedRows:classicOwnedRows(),opponentType:cupType(deck),formatId:cupSelection.formatId});
      if(!result.ok)throw Error(`${result.stage}: ${result.errors.join(' ')}`);
      cupPreview={state:result.state,deckId:deck.id,deckName:deck.name||'Unnamed deck'};cupStep=4;
    }catch(error){cupError=error.message;}
    return cupStepRender();
  }
  function launchCup(){
    if(!cupPreview)return;
    try{
      const deck=classicState().decks.find(d=>d.id===cupPreview.deckId),preset=cupPreset();
      if(cupPreview.state.formatId!==cupSelection.formatId)throw Error('Tournament format changed. Verify a new roster.');
      if(cupPreview.state.formatId==='mystery'){
        if(cupPreview.scope!==JSON.stringify(cupScope(null)))throw Error('Expansion selection changed. Roll a new Mystery Cup.');
        if(cupPreview.deckId&&(!deck||JSON.stringify(cupPlayer(deck))!==JSON.stringify(cupPreview.state.player)))throw Error('Saved deck changed. Verify a new roster.');
        const state=tournaments.restore(cupPreview.state,classicOwnedRows());cupPreview.state=state;startTournamentRound(state);cupSelectionChanged();cupStep=1;cupSelection.expansions=null;return;
      }
      if(!preset||JSON.stringify(cupEffectiveRules(deck))!==JSON.stringify(cupPreview.state.ruleset))throw Error('Challenge restrictions changed. Verify a new roster.');
      if(!deck||JSON.stringify(cupPlayer(deck))!==JSON.stringify(cupPreview.state.player))throw Error('Saved deck changed. Verify a new roster.');
      const state=cupPreview.state;startTournamentRound(state);cupSelectionChanged();cupStep=1;cupSelection.expansions=null;
    }catch(error){cupError=error.message;return renderHome(true);}
  }
  function abandonCup(){
    if(!tournamentState||tournamentSaveError||!['ready','in-match'].includes(tournaments.view(tournamentState).status))return;
    if(typeof root?.confirm!=='function'||!root.confirm('Abandon this tournament? It will be recorded as abandoned and cannot be resumed.'))return;
    try{const next=tournaments.abandon(tournamentState);persistTournamentProgress(next,true);tournamentState=next;cupSelectionChanged();cupStep=1;return renderHome(true);}catch(error){toast(error.message);}
  }
  // Record terminal engine outcomes before delayed presentation callbacks.
  function recordTournamentTerminal(){
    if(tournamentTicket&&tournamentState===tournamentTicket.state&&currentBattle?.phase==='finished'){
      tournamentState=tournamentBridge.complete(tournamentState,tournamentTicket,currentBattle);
      persistTournamentProgress(tournamentState);
    }
  }
  function leaveTournamentBattle(){
    if(currentBattle?.pocketCup&&currentBattle.phase==='finished'&&resultInfo?.pocketCup&&!resultInfo.pocketCup.ok){
      resultInfo={pocketCup:progress.settleCupRound(root.state,currentBattle,()=>root.save?.())};if(!resultInfo.pocketCup.ok){toast(resultInfo.pocketCup.error);return false;}
    }
    if(!tournamentTicket)return true;
    if(tournamentState===tournamentTicket.state&&currentBattle?.phase==='finished')recordTournamentTerminal();
    if(tournamentState===tournamentTicket.state){
      // Fold the action journal into the normal save on a deliberate exit.
      if(!persistTournamentProgress(tournamentState,false,tournamentBridge.journal(tournamentTicket)))return false;
      tournamentBridge.pause(tournamentState,tournamentTicket,currentBattle);
      stopPlannerWorker();plannerSession=null;currentBattle=null;
    }else if(tournamentSavePending&&!persistTournamentProgress(tournamentState))return false;
    tournamentTicket=null;return true;
  }
  function startTournamentRound(state){
    if(battleFormat!=='classic'||!['home','result'].includes(screen))throw Error('Tournament battle requires the Classic Test Lab or owned Classic home/result screen.');
    if(!sandboxMode&&state!==tournamentState&&state!==cupPreview?.state)throw Error('Owned tournament entry requires a verified owned-deck preview.');
    if(tournamentContextKey!==tournamentSaveKey())throw Error('Open the matching tournament mode first.');
    if(tournamentSaveError)throw Error('Saved tournament could not be restored; existing data preserved.');
    if(tournamentSavePending&&tournamentState!==state)throw Error('Save the previous tournament before replacing it.');
    if(tournamentState?.id===state?.id&&tournamentState!==state)throw Error('Use the latest tournament state.');
    if(tournamentState&&tournamentState!==state&&['ready','in-match'].includes(tournaments.view(tournamentState).status))throw Error('Resume the active tournament before starting another.');
    const resuming=tournaments.view(state).status==='in-match',planning=root.LuckyDexTCGPBattlePlanning;
    const saved=resuming?readBattleJournal():null;
    const ticket=resuming?tournamentBridge.resume(state,classicOwnedRows(),saved,b=>{try{return planning?.trackBattle(b,'opponent');}catch(_){return null;}}):tournamentBridge.begin(state,classicOwnedRows());
    if(resuming)root.state[tournamentSaveKey()].resume=saved;
    if(!resuming)persistTournamentProgress(ticket.state,true,tournamentBridge.journal(ticket));
    tournamentTicket=null;stopPlannerWorker();clearBattleEvent();finishBattlePresentation(false);battlePrizePresentationHeld=false;cancelGesture?.();clearTimeout(cpuTimer);cpuTimer=null;
    tournamentTicket=ticket;tournamentState=ticket.state;currentBattle=ticket.battle;
    const m=ticket.match,tier=m.difficulty,opponentCards=m.opponent.cards;
    currentClassicOpponent={name:state.name,type:m.opponent.type||state.opponentType,deckDifficulty:tier,sets:state.ruleset.allowedSets};
    currentChallenge={id:m.matchId,name:state.name,difficulty:tier,deckDifficulty:tier,tournament:true,format:'classic'};
    currentPractice=true;currentClassic=true;currentPlayerDeck=m.player.cards.slice();currentPlayerEnergyTypes=m.player.energyTypes.slice();currentDeckAppearance=null;currentTestSetup=null;resultInfo=null;cpuPending=false;battleInspect=null;battleOverlay=null;battleHandReveal=null;battleEvent='';classicBirthday={player:false,opponent:false};
    shadowSession=null;plannerSession=null;
    try{if(!resuming)root.LuckyDexTCGPBattlePlanning?.trackBattle(currentBattle,'opponent');}catch(_){/* Knowledge failure remains a safe fallback. */}
    const initialized=initializeClassicPlanner(root.LuckyDexTCGPBattlePlanning,opponentCards,{tier,profile:'calibrated'});
    plannerSession=initialized.session;plannerWorker=initialized.worker;
    currentBattle.classicOpponent={...currentClassicOpponent,tacticalDifficulty:tier,tacticalProfile:'calibrated',tacticalFallback:initialized.fallback};
    if(currentBattle.phase==='finished'){finishBattle();return tournamentState;}
    renderBattle();maybeCpu(resuming?tournamentBridge.cpuActionCount(ticket):0);return tournamentState;
  }
  // Human-readable CPU actions in both formats: a short animation is not a
  // readable turn. Hold each meaningful action on screen before the next one,
  // while allowing longer animations to finish without an unnecessary pause.
  function cpuActionDwellMs(action,logs){
    const entries=Array.isArray(logs)?logs:[];
    if(entries.some(e=>e.type==='attack')||action?.type==='attack')return 2750;
    if(entries.some(e=>e.type==='ko'||e.type==='promote')||action?.type==='promote')return 2500;
    if(entries.some(e=>e.type==='coin'))return 2300;
    if(['trainer','ability','evolve','attachSpecial','retreat'].includes(action?.type))return 2450;
    if(['bench','setupBench','setupActive','attach'].includes(action?.type))return 2000;
    if(action?.type==='effectChoice')return 1800;
    return 1100; // end of turn, ready, and other routine transitions
  }
  const cpuRemainingDwellMs=(action,logs,elapsed)=>Math.max(0,cpuActionDwellMs(action,logs)-Math.max(0,Number(elapsed)||0));
  function cpuOwnsNextAction(){
    return !!currentBattle&&((currentBattle.phase==='battle'&&currentBattle.activeSide==='opponent')||(currentBattle.phase==='promote'&&currentBattle.promotionSide==='opponent')||(currentBattle.phase==='effectChoice'&&currentBattle.choiceSide==='opponent'));
  }
  function maybeCpu(resumeCount=0){
    if(!cpuOwnsNextAction()||cpuPending||battlePresentationBusy||battleOverlay==='evaluation')return;
    cpuActions=Number.isInteger(resumeCount)?resumeCount:0;cpuPending=true;
    try{renderBattle();clearTimeout(cpuTimer);cpuTimer=setTimeout(cpuStep,480);}
    catch(error){pauseCpuAfterFailure(currentBattle,error,'schedule');}
  }
  // A failed AI search must not maroon an otherwise legal match on CPU TURN.
  // The fallback only uses actions legal in the *actual* position; the search
  // engine remains responsible for all legality checks and card effects.
  function cpuSafeAction(failedAction=null){
    const legal=core.legalActions(currentBattle,'opponent');
    if(!legal.length)return null;
    if(currentBattle.phase==='battle')return legal.find(a=>a.type==='endTurn')||legal[0];
    if(currentBattle.phase==='effectChoice'){
      const pending=currentBattle.pendingChoice||{};
      // If resolving an optional effect threw, NEVER retry the exact failed
      // choice: that used to trap CPU turns after a Wild Edge damage boost.
      const remaining=legal.filter(a=>!failedAction||JSON.stringify(a)!==JSON.stringify(failedAction));
      const decline=remaining.find(a=>a.choiceSkip===true)||
        (pending.kind==='option'&&pending.optional===true?remaining.find(a=>/^(?:do not|skip|decline|done|no extra|keep base)/i.test(String(a.choiceLabel||''))):null);
      return decline||remaining[0]||null;
    }
    return legal[0];
  }
  // The worker has its own deadline, but the entire session promise also
  // needs a bound (including startup/adapter failure). Keep the normal AI
  // tier on fallback and never apply a late proposal.
  async function boundedCpuProposal(session,battle,worker,count){
    let deadline;
    try{return await Promise.race([
      session.chooseAsync(battle,core.legalActions(battle,'opponent'),count,worker.search),
      new Promise(resolve=>{deadline=setTimeout(()=>{try{worker.close();}catch(_){}console.warn('[TCGP Battle] CPU planner deadline; using live policy');resolve(null);},25000);})
    ]);}finally{clearTimeout(deadline);}
  }
  // Rendering, performance hooks and delayed callbacks lie outside the
  // engine action's rollback boundary. The action may already be committed:
  // unlock the controller and offer Resume CPU rather than replaying it.
  function pauseCpuAfterFailure(battle,error,stage){
    if(currentBattle!==battle||screen!=='battle')return;
    console.error('[TCGP Battle] CPU turn interrupted ('+stage+')',error);
    clearTimeout(cpuTimer);cpuTimer=null;cpuPending=false;battlePrizePresentationHeld=false;
    try{finishBattlePresentation(false);}catch(_){battlePresentationBusy=false;}
    const message=cpuOwnsNextAction()?'CPU interrupted · tap Resume CPU':'Battle interrupted · check the board';
    try{setBattleEvent(message,'opponent');}catch(_){}
    try{if(currentBattle?.phase==='finished')finishBattle();else renderBattle();}
    catch(renderError){
      console.error('[TCGP Battle] CPU recovery render failed',renderError);
      // Preserve the previous board and provide a retry even if repainting
      // fails. The delegated handler still consults the actual legal state.
      const controls=el('tcgpBattleContent')?.querySelector('.tcgp-live-mid-controls');
      if(cpuOwnsNextAction()&&controls&&!controls.querySelector('[data-tcgp-action="resume-cpu"]')){
        const button=root.document.createElement('button');button.type='button';button.className='tcgp-live-end-turn';button.dataset.tcgpAction='resume-cpu';button.textContent='RESUME CPU';controls.appendChild(button);
      }
      toast(message);
    }
  }
  async function cpuStep(){
    const battle=currentBattle;
    try{await cpuStepBody();}
    catch(error){pauseCpuAfterFailure(battle,error,'step');}
  }
  async function cpuStepBody(){
    if(battleOverlay==='evaluation'){cpuPending=false;return;}
    if(!currentBattle||!cpuOwnsNextAction()){cpuPending=false;renderBattle();return;}
    let chosen=null,anchors=null,before=currentBattle.log.length;const started=Date.now();
    const tacticalTier=currentBattle.format==='classic'?classicLiveTier(currentBattle):(currentChallenge?.difficulty||'Beginner');
    const experimental=currentBattle.format==='classic'&&plannerSession;
    let policy=experimental&&!plannerSession.chooseAsync?plannerSession.choose:undefined;
    if(experimental&&plannerSession.chooseAsync&&currentBattle.phase==='battle'){
      const battle=currentBattle,session=plannerSession,worker=plannerWorker,turn=battle.turnNumber,count=cpuActions,phase=battle.phase;
      let proposal=null;
      // No synchronous tactical search on a failed worker. The normal policy
      // retains its own loop guard and legal menu validation on the UI thread.
      const perf=root?.LuckyDexPerformance,measurement=perf?.begin('cpu:'+tacticalTier);
      try{if(worker)proposal=await boundedCpuProposal(session,battle,worker,count);}catch(_){/* Use selected legacy tier. */}finally{perf?.end(measurement);}
      if(currentBattle!==battle||screen!=='battle')return;
      if(plannerSession!==session||plannerWorker!==worker){cpuPending=false;renderBattle();maybeCpu(count);return;}
      if(battle.turnNumber!==turn||battle.phase!==phase||battle.log.length!==before||cpuActions!==count||!cpuOwnsNextAction()||battleOverlay==='evaluation'){cpuPending=false;renderBattle();if(battleOverlay!=='evaluation')maybeCpu();return;}
      policy=(_state,legal)=>root.LuckyDexTCGPBattlePlanning.mapLiveRoot(proposal,legal);
      Object.defineProperties(policy,{tacticalDifficulty:{value:tacticalTier},tacticalViewer:{value:'opponent'}});
    }
    const decisionPerf=currentBattle.format==='classic'?root?.LuckyDexPerformance:null,decisionMeasurement=decisionPerf?.begin('cpu:direct:'+tacticalTier);
    try{chosen=ai.chooseAction(currentBattle,'opponent',tacticalTier,cpuActions,policy);}
    catch(error){
      console.warn('[TCGP Battle] CPU search failed; using legal fallback',error);
      // Shared Random Battle tactics must not silently downgrade to Beginner.
      if(currentBattle.opponentTacticalDifficulty==='Expert')chosen=null;
      else try{chosen=ai.chooseAction(currentBattle,'opponent',currentBattle.format==='classic'?tacticalTier:'Beginner',99);}catch(_){chosen=null;}
    }finally{decisionPerf?.end(decisionMeasurement);}
    if(!chosen&&ai.cpuSafetyBlocked?.(currentBattle,'opponent')){cpuPending=false;setBattleEvent('CPU paused: repeated mandatory choice · tap Resume CPU');renderBattle();return;}
    if(!chosen){
      try{chosen=cpuSafeAction();}catch(error){console.error('[TCGP Battle] no recovery action',error);}
    }
    if(!chosen){cpuPending=false;setBattleEvent('CPU cannot select an action · tap Resume CPU');renderBattle();return;}
    // Observe the legacy choice only; never replace it with a hypothetical move.
    if(sandboxMode&&currentClassic&&shadowSession)try{shadowSession.compare(currentBattle,chosen);}catch(_){/* Diagnostics cannot prevent the actual action. */}
    // Restore the state if executing a chosen action unexpectedly throws, then
    // end the turn or resolve the mandatory effect choice. Do not repeat an
    // errored Trainer until a new CPU decision is made.
    const snapshot=JSON.parse(JSON.stringify(currentBattle));
    try{anchors=capturePresentationAnchors(chosen,'opponent');}catch(error){console.warn('[TCGP Battle] CPU animation unavailable',error);}
    try{applyLiveBattleAction('opponent',chosen);}
    catch(error){
      console.error('[TCGP Battle] CPU action failed; recovering',error);
      Object.keys(currentBattle).forEach(key=>delete currentBattle[key]);Object.assign(currentBattle,snapshot);
      try{chosen=cpuSafeAction(chosen);if(!chosen)throw new Error('No legal fallback');try{anchors=capturePresentationAnchors(chosen,'opponent');}catch(_){anchors=null;}applyLiveBattleAction('opponent',chosen);}
      catch(recoveryError){console.error('[TCGP Battle] recovery failed',recoveryError);cpuPending=false;setBattleEvent('CPU action failed · tap Resume CPU');renderBattle();return;}
    }
    saveBattleAction();recordTournamentTerminal();
    cpuActions+=1;const added=currentBattle.log.slice(before);setBattleEvent(eventForAction(chosen,'opponent',before),'opponent',chosen,added);
    const finished=currentBattle?.phase==='finished',again=!finished&&cpuOwnsNextAction();cpuPending=again;battlePrizePresentationHeld=shouldHoldPrizePresentation(currentBattle,added);renderBattle();
    const resolvedBattle=currentBattle;let continued=false;
    const continueCpu=()=>{
      if(continued||currentBattle!==resolvedBattle||screen!=='battle')return;
      continued=true;
      try{
        releasePrizePresentation();
        if(openEvaluationFromLogs(added))return;
        if(currentBattle?.phase==='finished'){cpuPending=false;finishBattle();return;}
        if(again&&cpuOwnsNextAction()){clearTimeout(cpuTimer);cpuTimer=setTimeout(cpuStep,cpuRemainingDwellMs(chosen,added,Date.now()-started));}
      }catch(error){pauseCpuAfterFailure(resolvedBattle,error,'presentation');}
    };
    try{playBattlePresentation(chosen,'opponent',anchors,added,continueCpu);}
    catch(error){console.warn('[TCGP Battle] CPU presentation failed; continuing turn',error);finishBattlePresentation(false);continueCpu();}
  }

  function open(){
    const home=el('packHome'),stage=el('packStage'),view=el('tcgpBattleView');if(!view)return;
    if(home)home.hidden=true;if(stage)stage.hidden=true;view.hidden=false;homeSection='play';if(!leaveTournamentBattle())return false;resetCupContext();renderHome();
    const state=battleSave();if(!state.helpSeen){state.helpSeen=true;saveNow();showHelp();}
  }
  function openSubstituteLab(){
    const lab=root?.LuckyDexSubstituteLab;
    if(!lab)return toast('Substitute Test Lab is not installed.');
    if(!leaveTournamentBattle())return false;stopPlannerWorker();clearTimeout(cpuTimer);cpuTimer=null;cpuPending=false;currentBattle=null;currentClassic=false;
    finishBattlePresentation(false);setBattleLive(true);setScreen('substitute-lab');
    try{lab.open({container:el('tcgpBattleContent'),art:cardArtUrl,onBack:()=>renderHome(true)});}
    catch(error){console.error('[LuckyDex Test Lab] failed',error);toast(error.message||'Could not open lab');renderHome(true);}
  }
  function requestLeave(callback){if(screen==='builder'&&root?.LuckyDexTCGPDeckEditor?.requestLeave)return root.LuckyDexTCGPDeckEditor.requestLeave(callback);if(screen==='classic-builder'&&root?.LuckyDexClassicTCGDeckEditor?.requestLeave)return root.LuckyDexClassicTCGDeckEditor.requestLeave(callback);callback();return true;}
  function close(force){if(mysteryBusy)cupSelectionChanged();root?.LuckyDexSubstituteLab?.close?.();if(force!==true&&(screen==='builder'||screen==='classic-builder'))return requestLeave(()=>close(true));if(!leaveTournamentBattle())return false;clearBattleEvent();finishBattlePresentation(false);battlePrizePresentationHeld=false;cancelGesture?.();stopPlannerWorker();clearTimeout(cpuTimer);cpuTimer=null;cpuPending=false;currentBattle=null;currentClassic=false;battleHandReveal=null;const view=el('tcgpBattleView'),home=el('packHome');if(view)view.hidden=true;if(home)home.hidden=false;battleInspect=null;battleOverlay=null;setBattleLive(false);sandboxMode=false;plannerProfile='standard';plannerTier=null;plannerSession=null;shadowEnabled=false;shadowSession=null;tournamentContextKey=null;tournamentState=null;cupSelectionChanged();setScreen('home');}
  function showHelp(){const help=el('tcgpBattleHelp');if(help)help.hidden=false;}
  function hideHelp(){const help=el('tcgpBattleHelp');if(help)help.hidden=true;}
  function back(){
    if(screen==='substitute-lab'){if(root?.LuckyDexSubstituteLab?.handleBack?.())return true;root?.LuckyDexSubstituteLab?.close?.();renderHome(true);return true;}
    if(screen==='battle'&&battleOverlay==='evaluation'){closeEvaluation();return true;}
    if(screen==='battle'&&battleOverlay){const revealing=battleOverlay==='hand-reveal';if(revealing)battleHandReveal=null;battleOverlay=null;renderBattle();if(revealing){if(currentBattle?.phase==='finished')finishBattle();else maybeCpu();}return true;}
    if(screen==='builder')return requestLeave(()=>renderHome(true));
    if(screen==='classic-builder')return requestLeave(()=>renderHome(true));
    if(screen==='home'){if(homeSection==='events'&&cupEntryAllowed()&&cupStep>1){if(mysteryBusy){cupSelectionChanged();cupStep=3;cupStepRender();}else cupNavigate(cupStep===4?3:cupStep===3&&tournaments.formatFor(cupSelection).mystery?1:cupStep-1);return true;}if(homeSection!=='play'){selectHubSection('play');return true;}close();return true;}
    if(screen==='battle'&&(tournamentTicket&&currentBattle?.phase!=='finished'||['setup','battle','promote'].includes(currentBattle?.phase))){
      if(root&&typeof root.confirm==='function'&&!root.confirm(tournamentTicket?'Pause this round? Your current battle will be saved.':'Leave this battle? The current match will be abandoned.'))return;
      if(!leaveTournamentBattle())return false;clearTimeout(cpuTimer);currentBattle=null;cpuPending=false;battleInspect=null;battleOverlay=null;
    }
    renderHome();return true;
  }

  function startOwned(){if(!sandboxMode&&!solo.isUnlocked(solo.challengeById(selectedChallengeId)||solo.challengeById(CHALLENGE_ID),root.state)){toast('Clear two different challenges in the previous difficulty first.');return renderHome(true);}const deck=activeDeck();if(!deck){toast('Build and save a legal owned deck first.');return;}currentDeckAppearance={...deck,preferredPrints:{...deck.preferredPrints},_ownedRows:ownedRows()};startBattle(deck.cards,false,decks.deckEnergyTypes(deck));}
  function startClassicOwned(){const deck=classicActiveDeck();if(!deck){toast('Build and save a battle-ready 30-card Classic deck first.');return;}startClassicBattle(deck.cards,false,classicDecks.deckEnergyTypes(deck));}
  function openBuilder(prefill){
    setBattleLive(false);setScreen('builder');
    root.document.body.classList.add('tcgp-deck-editing');
    root.LuckyDexTCGPDeckEditor.open({container:el('tcgpBattleContent'),state:workingState,owned:ownedRows,sandbox:sandboxMode,art:cardArtUrl,rules:cardRulesHtml,save:saveNow,battle:startOwned,playTest:r=>{if(r.ready)startBattle(r.cards,true,r.energyTypes,r);},quick:prefill==='quick',library:prefill==='library',configure:prefill==='configure'});
  }
  function openCupEditor(action){
    if(tournaments.formatFor(cupSelection).mystery){
      if(!cupPreview?.state||cupStep!==4)return;
      const preview=cupPreview,selected=classicState().decks.find(d=>d.id===preview.deckId),deck=action==='classic-cup-edit'?(selected||{name:'New Mystery Cup Deck',cards:preview.state.player.cards.slice(),energyTypes:preview.state.player.energyTypes.slice(),energyMode:'generated'}):{name:'New Mystery Cup Deck',cards:[],energyMode:'auto',energyTypes:[]};
      // Keep the rolled restrictions and roster intact; selecting a saved deck revalidates it.
      openClassicBuilder(null,{deck,cupRules:preview.state.ruleset,review:action==='classic-cup-edit',cupGenerate:action==='classic-cup-build',onSaved:saved=>chooseMysteryDeck(saved.id,false)});return;
    }
    try{const selected=cupDeck(),ruleset=cupEffectiveRules(selected),deck=action==='classic-cup-edit'?selected:{name:'New Cup Deck',cards:[],energyMode:'auto',energyTypes:[]};if(!deck)return;
      if(!cupSelection.type&&!tournaments.formatFor(cupSelection).mixedTypes)cupSelection.type=cupType(selected);cupStep=3;cupSelectionChanged();openClassicBuilder(null,{deck,cupRules:ruleset,review:action==='classic-cup-edit',cupGenerate:action==='classic-cup-build',onSaved:saved=>{cupSelection.deck=saved.id;cupSelectionChanged();}});
    }catch(error){cupError=error.message;cupStepRender();}
  }
  function canOpenPulledClassicDraft(){
    return el('tcgpBattleView')?.hidden===true&&!tournamentTicket&&!sandboxMode&&screen==='home'&&!!root.LuckyDexClassicTCGDeckEditor?.open;
  }
  function openPulledClassicDraft(id,choices=[id]){
    if(!canOpenPulledClassicDraft())return false;
    const card=root.LuckyDexClassicTCGBattleData?.cardById(id),row=classicDecks.ownedRows(root.state?.cards||{}).find(r=>r.gameplayId===id&&r.quantity>0&&r.battleEnabled);
    if(!card?.battleEnabled||card.deckEligible===false||card.kind!=='pokemon'||!row)return false;
    battleFormat='classic';homeSection='play';resetCupContext();
    const home=el('packHome'),view=el('tcgpBattleView');if(home)home.hidden=true;view.hidden=false;
    const owned=new Set(classicDecks.ownedRows(root.state?.cards||{}).filter(r=>r.quantity>0&&r.battleEnabled&&r.card?.kind==='pokemon'&&r.card.deckEligible!==false).map(r=>r.gameplayId));
    const pullChoices=[...new Set([id,...(Array.isArray(choices)?choices:[])])].filter(x=>owned.has(x));
    openClassicBuilder(null,{deck:{name:(card.name+' Deck').slice(0,40),cards:[id],energyMode:'auto',energyTypes:[]},pullFocusId:id,pullChoices});
    return true;
  }
  function openClassicBuilder(prefill,options={}){
    setBattleLive(false);setScreen('classic-builder');
    root.document.body.classList.add('tcgp-deck-editing');
    root.LuckyDexClassicTCGDeckEditor.open({container:el('tcgpBattleContent'),state:workingState,owned:classicOwnedRows,sandbox:sandboxMode,art:cardArtUrl,rules:cardRulesHtml,save:saveNow,battle:startClassicOwned,quick:prefill==='quick',library:prefill==='library',configure:prefill==='configure',...options});
  }

  function contentClick(event){
    if(event.detail!==0&&Date.now()<handDragSuppressUntil){event.preventDefault?.();return;}
    const setButton=event.target.closest?.('.tcgp-classic-match-settings .tcg-set-selector button');
    if(setButton){const cfg=classicDecks.ensureState(workingState()),current=classicOpponentConfig();const choice=setButton.dataset.setChoice,bulk=setButton.dataset.setBulk;
      if(choice&&CLASSIC_SETS.includes(choice)){const chosen=new Set(current.sets);if(chosen.has(choice))chosen.delete(choice);else chosen.add(choice);cfg.opponentSets=CLASSIC_SETS.filter(id=>chosen.has(id));}
      else if(bulk){const chosen=new Set(current.sets);cfg.opponentSets=bulk==='all'?CLASSIC_SETS.slice():bulk==='none'?[]:CLASSIC_SETS.filter(id=>!chosen.has(id));}
      else if(setButton.hasAttribute('data-set-selected-only'))opponentSetUI.selectedOnly=!opponentSetUI.selectedOnly;
      else return;
      recentClassicOpponentTypes.length=0;saveNow();refreshOpponentControls();return;
    }
    const btn=event.target.closest?.('[data-tcgp-action]');if(!btn)return;const action=btn.dataset.tcgpAction;
    if(battleOverlay==='evaluation'){if(action==='evaluation-next'){evaluationReveal=Math.min(6,evaluationReveal+1);renderBattle();}else if(action==='evaluation-skip'){evaluationReveal=6;renderBattle();}else if(action==='evaluation-close')closeEvaluation();return;}
    if(action==='zoom-card'){
      const layer=btn.closest('.tcgp-live-overlay')?.querySelector('.tcgp-live-card-zoom');
      if(layer){layer.hidden=false;layer.querySelector('.tcgp-live-card-zoom-close')?.focus();}
      return;
    }
    if(action==='close-card-zoom'){
      const layer=btn.closest('.tcgp-live-card-zoom');
      if(layer){layer.hidden=true;layer.closest('.tcgp-live-overlay')?.querySelector('.tcgp-live-card-art-zoom-trigger')?.focus();}
      return;
    }
    if(action==='select-choice-card'){
      const index=Number(btn.dataset.actionIndex);
      if(!battleActionCache[index]||currentBattle?.phase!=='effectChoice'||currentBattle.choiceSide!=='player')return;
      battleChoiceSelectionIndex=index;
      const centre=btn.closest('.tcgp-live-choice-centre');centre?.querySelectorAll('[data-action-index].tcgp-live-choice-card').forEach(tile=>{const selected=Number(tile.dataset.actionIndex)===index;tile.classList.toggle('selected',selected);tile.setAttribute('aria-pressed',String(selected));});
      const confirm=centre?.querySelector('[data-tcgp-action="confirm-choice-card"]');if(confirm){confirm.disabled=false;confirm.textContent='CONFIRM CARD';}
      return;
    }
    if(action==='confirm-choice-card'){
      if(battleChoiceSelectionIndex>=0)return applyActionIndex(battleChoiceSelectionIndex);
      return;
    }
    if(action==='clear-choice-filter'){battleChoiceBoardFilter=null;battleChoiceSelectionIndex=-1;return renderBattle();}
    if(action==='choose-hand-card'){
      const options=handChoiceActionIndices(Number(btn.dataset.index));
      if(options.length===1)return applyActionIndex(options[0]);
      if(options.length){battleChoiceSelectionIndex=options[0];return renderBattle();}
      return;
    }
    if(action==='choose-board-card'){
      const side=btn.dataset.side,zone=btn.dataset.zone,index=Number(btn.dataset.index||0);
      const context=contextualBoardActions(battleActionCache,side,zone,index);
      const options=context.length?context:choiceBoardActions(currentBattle,battleActionCache,side,zone,index);
      if(options.length===1)return applyActionIndex(options[0]);
      if(options.length){battleChoiceBoardFilter={side,zone,index};battleChoiceSelectionIndex=-1;return renderBattle();}
      return;
    }
    if(action==='skip-presentation')return finishBattlePresentation(true);
    if(action==='resume-cpu'){ai.resetCpuSafety?.(currentBattle,'opponent');return maybeCpu();}
    if(battlePresentationBusy){
      // A player should never lose the ability to inspect/select their Active
      // Pokémon because an animation layer is still on screen. Finish safely
      // and let the original click perform its intended inspection.
      if(['open-pokemon-actions','inspect-card','inspect-pokemon-from-actions','open-hand-actions','open-hand-picker','open-energy-actions','open-discard'].includes(action))finishBattlePresentation(true);
      else return;
    }
    if(action==='explain-unavailable')return toast(btn.dataset.reason||'This action is currently unavailable.');
    if(action==='open-hand-actions')return openHandActions(Number(btn.dataset.index));
    if(action==='open-hand-picker')return openHandPicker();
    if(action==='open-energy-actions')return openEnergyActions();
    if(action==='inspect-hand-card'){battleInspect=buildInspectSpec('player','hand',Number(btn.dataset.index));battleOverlay='inspect';return renderBattle();}
    if(action==='format-pocket'){homeSection='play';if(mysteryBusy)cupSelectionChanged();battleFormat='pocket';classicDraft=null;return renderHome(true);}
    if(action==='format-classic'){homeSection='play';battleFormat='classic';return renderHome(true);}
    if(action==='pocket-starter-claim'){
      if(sandboxMode||battleFormat!=='pocket'||screen!=='home'||homeSection!=='play')return;
      const recipe=decks.starterRecipe?.(btn.dataset.id);if(!recipe||!decks.starterOffer?.(root.state))return;
      if(typeof root.confirm==='function'&&!root.confirm(`Choose ${recipe.name}? You can claim only one free Pocket starter per profile.`))return;
      const result=decks.claimStarter(root.state,recipe.id,()=>root.save?.());
      if(!result.ok){toast(result.error);return renderHome(true);}
      toast(`${recipe.name} saved · ${result.added} cards added. Ready to battle!`);return renderHome(true);
    }
    if(action==='classic-starter-claim'){
      if(sandboxMode||battleFormat!=='classic'||screen!=='home'||homeSection!=='play')return;
      const recipe=classicDecks.starterRecipe?.(btn.dataset.id);if(!recipe)return;
      if(typeof root.confirm==='function'&&!root.confirm(`Choose ${recipe.name}? You can claim only one free Classic starter per profile.`))return;
      const result=classicDecks.claimStarter(root.state,recipe.id,()=>root.save?.());
      if(!result.ok){toast(result.error);return renderClassicHome();}
      toast(`${recipe.name} saved · ${result.added} cards added. Ready to battle!`);return renderClassicHome();
    }
    if(['classic-opponent-type','classic-opponent-difficulty','classic-opponent-rarity','classic-opponent-basic','classic-opponent-theme'].includes(action)){
      const cfg=classicDecks.ensureState(workingState()),current=classicOpponentConfig(),id=btn.dataset.id;
      if(action==='classic-opponent-type'&&CLASSIC_TYPES.includes(id))cfg.opponentType=id;
      else if(action==='classic-opponent-difficulty'&&AI_LEVELS.includes(id))cfg.opponentDifficulty=id;
      else if(action==='classic-opponent-rarity'&&['any','common','uncommon','rare','ultra'].includes(id))cfg.opponentRarityFocus=id;
      else if(action==='classic-opponent-basic')cfg.opponentBasicOnly=!current.basicOnly;
      else if(action==='classic-opponent-theme'&&classicOpponents.THEMES.some(t=>t.id===id))cfg.opponentTheme=id;
      else return;
      recentClassicOpponentTypes.length=0;saveNow();refreshOpponentControls();return;
    }
    if(action==='hub-section'){return selectHubSection(btn.dataset.id);}
    if(action==='open-opponent-filters'){
      selectHubSection('opponents');
      const selector=battleFormat==='classic'?'.tcgp-classic-match-settings':'.tcgp-pocket-opponent-filters';
      const panel=el('tcgpBattleContent')?.querySelector(selector);
      if(panel?.tagName==='DETAILS')panel.open=true;
      panel?.scrollIntoView?.({behavior:'smooth',block:'start'});
      return;
    }
    if(action==='classic-build')return openClassicBuilder();
    if(action==='classic-library')return openClassicBuilder('library');
    if(action==='classic-auto-config')return openClassicBuilder('configure');
    if(action==='classic-quick')return openClassicBuilder('quick');
    if(action==='classic-add'||action==='classic-remove'){
      if(!classicDraft)return renderClassicBuilder();const changed=classicDecks.edit(classicDraft.cards,btn.dataset.id,action==='classic-add'?1:-1,classicOwnedRows());if(!changed.ok){toast(changed.error||'That card cannot be added.');return;}classicDraft.cards=changed.cards;return renderClassicBuilder();
    }
    if(action==='classic-clear'){if(classicDraft)classicDraft.cards=[];return renderClassicBuilder();}
    if(action==='classic-save'){
      if(!classicDraft)return renderClassicBuilder();const name=el('classicDeckName')?.value;if(name!=null)classicDraft.name=name;const saved=classicDecks.saveDraft(workingState(),classicDraft,classicOwnedRows());if(!saved.ok){toast(saved.errors?.[0]||'Classic deck could not be saved.');return;}classicDraft={...saved.deck,cards:saved.deck.cards.slice(),energyTypes:(saved.deck.energyTypes||[]).slice()};saveNow();toast(saved.readiness.ok?'Classic deck saved and battle-ready.':'Classic deck draft saved.');return renderClassicBuilder();
    }
    if(action==='classic-planner-profile'&&sandboxMode&&battleFormat==='classic'&&screen==='home'&&['standard','calibrated'].includes(btn.dataset.id)){plannerProfile=btn.dataset.id;return renderClassicHome();}
    if(action==='classic-planner-tier'&&sandboxMode&&battleFormat==='classic'&&screen==='home'&&['Auto','Off',...AI_LEVELS].includes(btn.dataset.id)){plannerTier=btn.dataset.id==='Auto'?null:btn.dataset.id;shadowEnabled=false;return renderClassicHome();}
    if(action==='classic-shadow-toggle'&&sandboxMode&&battleFormat==='classic'&&screen==='home'){shadowEnabled=!shadowEnabled;if(shadowEnabled)plannerTier=null;return renderClassicHome();}
    if(action==='classic-birthday'&&sandboxMode&&['player','opponent'].includes(btn.dataset.id)){const who=btn.dataset.id;classicBirthday[who]=!classicBirthday[who];btn.setAttribute('aria-pressed',String(classicBirthday[who]));return;}
    if(action==='classic-battle')return startClassicOwned();
    if(action==='classic-practice')return startClassicBattle(classicDecks.LOANER_DECK.slice(),true);
    if(action==='substitute-lab'||action==='open-sandbox'){if(screen!=='home'||tournamentTicket||tournamentSavePending)return;if(!sandboxMode)enterSandbox();homeSection='play';classicDraft=null;recentClassicOpponentTypes.length=0;return renderHome(true);}
    if(action==='exit-sandbox'){if(screen!=='home'||tournamentTicket||tournamentSavePending)return;if(mysteryBusy)cupSelectionChanged();homeSection='play';sandboxMode=false;plannerProfile='standard';plannerTier=null;plannerSession=null;shadowEnabled=false;shadowSession=null;classicDraft=null;currentDeckAppearance=null;resetCupContext();return renderHome(true);}
    if(action==='classic-inspect'){
      const row=classicOwnedRows().find(item=>item.gameplayId===btn.dataset.id),owned=row?.variants?.[0]?.row;if(owned&&typeof root?.openCardModal==='function')return root.openCardModal(owned);const card=data.cardById(btn.dataset.id);return toast(card?`${card.name} · ${card.support?.status||'Battle ready'}`:'Base Set card');
    }
    if(action==='pocket-opponent-rarity'||action==='pocket-opponent-basic'||action==='pocket-opponent-theme'){
      const cfg=battleSave();if(action==='pocket-opponent-theme'&&decks.THEMES.some(t=>t.id===btn.dataset.id))cfg.opponentTheme=btn.dataset.id;else if(action==='pocket-opponent-basic')cfg.opponentBasicOnly=!pocketOpponentConfig().basicOnly;
      else if(decks.FOCUS_RARITIES.some(r=>r.rank===Number(btn.dataset.id)))cfg.opponentRarityFocus=Number(btn.dataset.id);
      saveNow();return renderHome();
    }
    if(action==='pocket-cup-enter'){
      if(sandboxMode||battleFormat!=='pocket'||screen!=='home'||homeSection!=='events')return;
      const deck=activeDeck();if(!deck)return toast('Select a legal owned deck first.');
      const result=progress.enterCup(root.state,btn.dataset.id,deck.id,Date.now()>>>0,()=>root.save?.());if(!result.ok)return toast(result.error);return renderHome(true);
    }
    if(action==='pocket-cup-next')return startPocketCupRound();
    if(action==='pocket-cup-save'&&screen==='result'&&currentBattle?.pocketCup){finishBattle();return;}
    if(action==='pocket-cup-abandon'){
      if(sandboxMode||battleFormat!=='pocket'||screen!=='home'||homeSection!=='events')return;
      if(typeof root.confirm==='function'&&!root.confirm('Abandon this Cup? No championship rewards will be earned.'))return;
      const result=progress.abandonCup(root.state,()=>root.save?.());if(!result.ok)return toast(result.error);return renderHome(true);
    }
    if(action==='pocket-mastery-claim'){
      if(sandboxMode||battleFormat!=='pocket'||screen!=='home'||homeSection!=='records')return;
      const result=progress.masteryClaim(root.state,btn.dataset.id,()=>root.save?.());
      toast(result.ok?`Mastery reward claimed · ${result.reward.coins} coins · ${result.reward.dust} Dust`:result.error);return renderHome(true);
    }
    if(action==='solo-difficulty'){selectedDifficulty=btn.dataset.difficulty;return renderHome();}
    if(action==='select-challenge'){homeSection='play';const c=solo.challengeById(btn.dataset.challengeId);if(c&&solo.isUnlocked?.(c,root.state)!==false){selectedChallengeId=c.id;selectedDifficulty=c.difficulty;}return renderHome();}
    if(action==='build')return openBuilder();
    if(action==='pocket-library')return openBuilder('library');
    if(action==='pocket-auto-config')return openBuilder('configure');
    if(action==='quick')return openBuilder('quick');
    if(action==='battle-owned')return startOwned();
    if(action==='practice'){currentDeckAppearance=null;return startBattle(decks.LOANER_PLAYER_DECK,true);}
    if(action==='home')return renderHome();
    if(action==='classic-claim-cup-ticket'){
      if(sandboxMode||battleFormat!=='classic'||screen!=='home'||homeSection!=='records'||tournamentSaveError||tournamentSavePending||tournamentContextKey!==tournamentSaveKey())return;
      const result=tournaments.claimTicketMilestone(root?.state,btn.dataset.id,()=>root.save(),tournamentSaveKey());
      if(!result.ok){try{root.renderGlobalHud?.();}catch(_){}toast(result.error);return renderHome(true);}
      toast(result.kind==='epic'?'Epic Ticket earned!':'Rare Ticket earned!');return renderHome(true);
    }
    if(action==='classic-tournament-abandon'&&battleFormat==='classic'&&screen==='home')return abandonCup();
    if(action.startsWith('classic-cup-')){
      if(!cupEntryAllowed()||!tournamentRules)return;homeSection='events';
      const id=btn.dataset.id;
      if(action==='classic-cup-step')return cupNavigate(Number(id));
      if(action==='classic-cup-category'&&['standard','era','challenge'].includes(id)){cupCategory=id;cupStep=1;cupSelectionChanged();return cupStepRender();}
      if(action==='classic-cup-pool'){
        if(cupPreset()?.ruleset.allowedSets)return;
        if(id==='all')cupSelection.expansions=null;
        else if(id==='opponents'&&classicOpponentConfig().sets.length)cupSelection.expansions=classicOpponentConfig().sets.slice();
        else return;
        cupSelectionChanged();return renderHome(true);
      }
      if(action==='classic-cup-deck'&&classicState().decks.some(d=>d.id===id)){cupSelection.deck=id;cupSelectionChanged();return renderHome(true);}
      if(action==='classic-cup-preset'&&cupPresets().some(p=>p.id===id)){cupSelection.preset=id;cupSelectionChanged();return renderHome(true);}
      if(action==='classic-cup-format'&&tournaments.FORMATS.some(f=>f.id===id)){const previous=tournaments.formatFor(cupSelection);cupSelection.formatId=id;cupSelection.expansions=null;const chosen=tournaments.formatFor(cupSelection);cupCategory=cupGroup(chosen);if(chosen.starter||chosen.eraSets||chosen.challengeRules){cupSelection.preset=chosen.starter?'starter-base':chosen.challengeRules?'challenge-locked':'era-locked';cupSelection.type='random';const owned=classicOwnedRows(),rules=tournaments.effectiveRuleset({formatId:id,ruleset:{schema:1}});const compatible=classicState().decks.find(d=>classicDecks.readiness(d,owned).ok&&tournamentRules.validate(d.cards,rules,classicDecks.deckEnergyTypes(d)).ok);if(compatible)cupSelection.deck=compatible.id;}else if(previous.starter||previous.eraSets||previous.challengeRules){cupSelection.preset='none';cupSelection.type=null;}if(id==='monotype'&&cupSelection.type==='random')cupSelection.type=null;cupSelectionChanged();cupStep=id==='mystery'?3:2;return cupStepRender();}
      if(action==='classic-cup-type'&&!tournaments.formatFor(cupSelection).mixedTypes&&!tournaments.formatFor(cupSelection).mystery&&(classicOpponents.TYPES.includes(id)||(id==='random'&&!tournaments.formatFor(cupSelection).monotype))){cupSelection.type=id;cupSelectionChanged();return renderHome(true);}
      if(action==='classic-cup-mystery-roll')return rollMysteryCup(Number(id));
      if(action==='classic-cup-mystery-deck'&&cupSelection.formatId==='mystery')return chooseMysteryDeck(id);
      if(['classic-cup-new','classic-cup-edit','classic-cup-build'].includes(action))return openCupEditor(action);
      if(action==='classic-cup-preview')return previewCup();
      if(action==='classic-cup-cancel'){cupSelectionChanged();cupStep=3;return cupStepRender();}
      if(action==='classic-cup-start')return launchCup();
      return;
    }
    if(action==='classic-tournament-save'&&battleFormat==='classic'&&tournamentState&&(screen==='home'||screen==='result'&&resultInfo?.tournament)){persistTournamentProgress(tournamentState);return screen==='result'?renderResult():renderHome(true);}
    if(action==='classic-tournament-resume'&&battleFormat==='classic'&&screen==='home'&&tournamentState){homeSection='events';try{return startTournamentRound(tournamentState);}catch(error){return toast(error.message);}}
    if(action==='classic-tournament-next'&&screen==='result'&&tournamentTicket&&tournamentState){try{return startTournamentRound(tournamentState);}catch(error){return toast(error.message);}}
    if(action==='rematch'){if(tournamentTicket||currentBattle?.pocketCup)return;if(currentClassic)return startClassicBattle(currentPlayerDeck,currentPractice&&!sandboxMode,currentPlayerEnergyTypes);if(currentChallenge?.randomPool)return renderHome();return startBattle(currentPlayerDeck,currentPractice,currentPlayerEnergyTypes,currentTestSetup);}
    if(action==='inspect-card'){
      battlePokemonActionSpec=null;battleInspect=buildInspectSpec(btn.dataset.side,btn.dataset.zone,btn.dataset.index,btn.dataset.toolIndex);battleOverlay='inspect';
      return renderBattle();
    }
    if(action==='open-pokemon-actions'){
      battlePokemonActionSpec=buildInspectSpec('player',btn.dataset.zone,btn.dataset.index);battleInspect=null;battleOverlay='pokemon-actions';
      return renderBattle();
    }
    if(action==='inspect-pokemon-from-actions'){
      battleInspect=buildInspectSpec('player',btn.dataset.zone,btn.dataset.index);battlePokemonActionSpec=null;battleOverlay='inspect';
      return renderBattle();
    }
    if(action==='open-context-actions'){
      battleContextActionIndices=String(btn.dataset.actionIndices||'').split(',').map(Number).filter(index=>Number.isInteger(index)&&battleActionCache[index]);
      battleOverlay='context-actions';battleInspect=null;return renderBattle();
    }
    if(action==='open-prizes'&&currentBattle?.format==='classic'){battleOverlay='prizes';battleInspect=null;return renderBattle();}
    if(action==='open-discard'){
      battleDiscardSide=btn.dataset.side==='opponent'?'opponent':'player';battleOverlay='discard';battleInspect=null;return renderBattle();
    }
    if(action==='open-actions'){battleOverlay='context-actions';battleContextActionIndices=battleActionCache.map((_,index)=>index);battleInspect=null;return renderBattle();}
    if(action==='close-hand-reveal'){battleHandReveal=null;battleOverlay=null;renderBattle();if(currentBattle?.phase==='finished')finishBattle();else maybeCpu();return;}
    if(action==='stadium-facing'){const i=Number(btn.dataset.actionIndex);if(battleOverlay==='hand-actions'&&handActionIndices(battleHandIndex).includes(i)&&reversibleStadiumActionModel(battleActionCache[i])){stadiumFacingSelection=i;return renderBattle();}return;}
    if(action==='close-overlay'){stadiumFacingSelection=-1;battleOverlay=null;battleInspect=null;battleContextActionIndices=[];battlePokemonActionSpec=null;return renderBattle();}
    if(action==='battle-action'){
      if(!currentBattle)return;
      const canAct=currentBattle.phase==='setup'?currentBattle.setupSide==='player':currentBattle.phase==='promote'?currentBattle.promotionSide==='player':currentBattle.phase==='effectChoice'?currentBattle.choiceSide==='player':currentBattle.activeSide==='player';
      if(!canAct)return;
      return applyActionIndex(Number(btn.dataset.actionIndex));
    }
  }

  function contentInput(event){
    if(event.target?.matches?.('.tcgp-classic-match-settings [data-set-search]')){
      opponentSetUI.search=event.target.value;refreshOpponentControls();return;
    }

    if(event.target?.id==='classicDeckName'){if(classicDraft)classicDraft.name=event.target.value;return;}
    if(event.target?.id==='classicDeckSearch'){
      classicSearch=event.target.value||'';const caret=classicSearch.length;renderClassicBuilder();const search=el('classicDeckSearch');search?.focus();try{search?.setSelectionRange(caret,caret);}catch(_){}return;
    }
  }

  function applyActionIndex(actionIndex){
    const chosen=battleActionCache[Number(actionIndex)];if(!chosen||battlePresentationBusy||battleOverlay==='evaluation')return false;
    battleOverlay=null;battleInspect=null;battleContextActionIndices=[];battlePokemonActionSpec=null;battleChoiceSelectionIndex=-1;battleChoiceBoardFilter=null;
    const anchors=capturePresentationAnchors(chosen,'player'),before=currentBattle.log.length;
    try{applyLiveBattleAction('player',chosen.type==='retreat'?{...chosen,manualPayment:true}:chosen);}catch(error){console.error('[TCGP Battle] action error',error);toast(error.message||'That play is not legal.');return false;}
    saveBattleAction();recordTournamentTerminal();
    const added=currentBattle.log.slice(before);battlePrizePresentationHeld=shouldHoldPrizePresentation(currentBattle,added);setBattleEvent(eventForAction(chosen,'player',before));renderBattle();
    const reveal=tellRevealFromLogs(added);
    const done=()=>{releasePrizePresentation();if(openEvaluationFromLogs(added))return;if(reveal){battleHandReveal=reveal;battleOverlay='hand-reveal';renderBattle();return;}if(currentBattle?.phase==='finished')finishBattle();else maybeCpu();};
    try{playBattlePresentation(chosen,'player',anchors,added,done);}
    catch(error){console.warn('[TCGP Battle] player presentation failed; showing result and Prize choice',error);finishBattlePresentation(false);done();}
    return true;
  }
  function applyHandCenterDrop(handIndex){
    if(!currentBattle||cpuPending)return false;
    let indices=centerHandActionIndices(battleActionCache,handIndex);
    if(!indices.length)return false;
    if(indices.some(i=>reversibleStadiumActionModel(battleActionCache[i]))){openHandActions(handIndex);return true;}
    if(currentBattle.phase==='setup'){
      const activeEmpty=!currentBattle.sides?.player?.active;
      const preferred=indices.find(index=>battleActionCache[index]?.type===(activeEmpty?'setupActive':'setupBench'));
      if(Number.isInteger(preferred))return applyActionIndex(preferred);
    }
    if(indices.length===1)return applyActionIndex(indices[0]);
    battleContextActionIndices=indices;battleOverlay='context-actions';battleInspect=null;renderBattle();return true;
  }

  function applyHandDrop(handIndex,zone,index){
    if(!currentBattle||cpuPending)return false;
    if(zone==='active'&&centerHandActionIndices(battleActionCache,handIndex).some(i=>reversibleStadiumActionModel(battleActionCache[i]))){openHandActions(handIndex);return true;}
    const actionIndex=directHandDropActionIndex(battleActionCache,currentBattle,handIndex,zone,index),action=battleActionCache[actionIndex];
    return action?applyActionIndex(actionIndex):false;
  }
  function clearHandDragFeedback(){
    const content=el('tcgpBattleContent');if(!content)return;
    content.querySelectorAll('[data-tcgp-drop-state]').forEach(node=>node.removeAttribute('data-tcgp-drop-state'));
  }
  function setHandDragFeedback(handIndex){
    const content=el('tcgpBattleContent');if(!content)return;
    const blocked=cpuPending;
    content.querySelectorAll('[data-card-play-zone="1"]').forEach(node=>{const canPlay=!blocked&&centerHandActionIndices(battleActionCache,handIndex).length>0;node.setAttribute('data-tcgp-drop-state',canPlay?'valid':'invalid');});
    content.querySelectorAll('[data-card-drop-zone="1"]').forEach(node=>{
      const valid=!blocked&&(directHandDropActionIndex(battleActionCache,currentBattle,handIndex,node.dataset.cardZone,Number(node.dataset.cardIndex||0))>=0||node.dataset.cardZone==='active'&&centerHandActionIndices(battleActionCache,handIndex).some(i=>reversibleStadiumActionModel(battleActionCache[i])));
      node.setAttribute('data-tcgp-drop-state',valid?'valid':'invalid');
    });
  }

  function typedDiscardItemHint(state,card,hasLegal){
    if(state?.phase!=='battle'||state.activeSide!=='player')return '';
    const info=effects.typedDiscardItemInfo?.(card,state,'player',data.cardById);if(!info)return '';
    if(hasLegal)return `${card.name}: choose a Benched ${info.targetType} Pokémon to attach ${info.energyType} Energy from your discard.`;
    if(!info.available)return `${card.name} needs Basic ${info.energyType} Energy in your discard pile. Other Energy and the Energy Zone do not qualify.`;
    if(!info.targets.length)return `${card.name} needs a Benched ${info.targetType} Pokémon.`;
    if(info.blocked)return 'An effect prevents taking Energy from the discard pile.';
    return `${card.name} has a matching Energy and recipient, but cannot be played under the current battle restrictions.`;
  }
  function handDropErrorMessage(handIndex){
    const card=data.cardById(currentBattle?.sides?.player?.hand?.[Number(handIndex)]?.cardId);
    if(currentBattle?.format==='classic'&&currentBattle?.stadium?.cardId==='gym1-124'&&card?.kind==='pokemon'&&card?.stage==='Basic'&&currentBattle?.sides?.player?.bench?.filter(Boolean).length>=2){
      return 'Narrow Gym limits your Bench to two Pokémon. Replace the Stadium or free a Bench space.';
    }
    if(core.snap99HandPlayBlocked(currentBattle,'player')&&!centerHandActionIndices(battleActionCache,handIndex).length)return classicTrainerRestriction(currentBattle);
    return typedDiscardItemHint(currentBattle,card,centerHandActionIndices(battleActionCache,handIndex).length>0)|| (currentBattle?.phase==='setup'?'Drag a Basic Pokémon onto Active or Bench.':'Drop that card onto a legal Pokémon slot.');
  }
  // Keep the visual preview centred on the *actual* touch/pointer location.
  // A large upward offset makes a dragged card appear above another Bench slot,
  // while the release hit-test still uses the finger position.
  function dragPreviewTransform(pointerX,pointerY,previewWidth,previewHeight){
    const x=Number(pointerX)||0,y=Number(pointerY)||0;
    const w=Math.max(0,Number(previewWidth)||0),h=Math.max(0,Number(previewHeight)||0);
    return `translate(${Math.round(x-w/2)}px,${Math.round(y-h/2)}px)`;
  }
  function handPointerDown(event){
    const source=event.target.closest?.('[data-tcgp-hand-drag]');
    if(!source||battlePresentationBusy||!root?.document||event.isPrimary===false)return;
    const handIndex=Number(source.dataset.tcgpHandDrag);if(!Number.isInteger(handIndex))return;
    cancelGesture?.();
    const captured=currentBattle,ref=captured?.sides?.player?.hand?.[handIndex],originWrap=source.closest('.tcgp-live-hand-wrap');
    const host=source.closest('.tcgp-live-hand'),scrollStart=host?.scrollLeft||0,sx=event.clientX,sy=event.clientY;
    let ghost=null,moved=false,mode=event.pointerType==='touch'&&host?.scrollWidth>host?.clientWidth?'pending':'drag';
    function makeGhost(){
      const art=ref?cardArtUrl(ref.cardId,'player'):'';
      ghost=root.document.createElement('div');ghost.className='tcgp-live-hand-drag';
      ghost.textContent=cardName(ref?.cardId);
      if(art){const img=root.document.createElement('img');img.src=art;img.alt='';img.onerror=()=>img.remove();ghost.appendChild(img);}
      originWrap?.classList.add('tcgp-drag-origin');setHandDragFeedback(handIndex);
      root.document.body.appendChild(ghost);root.document.body.classList.add('tcgp-card-dragging');
    }
    function move(e){
      const dx=e.clientX-sx,dy=e.clientY-sy;if(Math.hypot(dx,dy)>6)moved=true;
      if(mode==='pending'&&moved)mode=Math.abs(dx)>Math.abs(dy)*1.2?'scroll':'drag';
      if(mode==='scroll'){host.scrollLeft=scrollStart-dx;return;}
      if(mode==='drag'&&moved){if(!ghost)makeGhost();ghost.style.transform=dragPreviewTransform(e.clientX,e.clientY,ghost.offsetWidth||76,ghost.offsetHeight||106);}
    }
    function cleanup(){root.document.removeEventListener('pointermove',move,true);root.document.removeEventListener('pointerup',end,true);root.document.removeEventListener('pointercancel',cancel,true);root.document.body.classList.remove('tcgp-card-dragging');originWrap?.classList.remove('tcgp-drag-origin');clearHandDragFeedback();ghost?.remove();if(cancelGesture===cancel)cancelGesture=null;}
    function end(e){
      const point=moved&&mode==='drag'?root.document.elementFromPoint?.(e.clientX,e.clientY):null,target=point?.closest?.('[data-card-drop-zone="1"],[data-card-play-zone="1"]');
      cleanup();if(!moved)return;handDragSuppressUntil=Date.now()+350;if(mode==='scroll'||captured!==currentBattle)return;
      if(target){const done=target.hasAttribute('data-card-play-zone')?applyHandCenterDrop(handIndex):applyHandDrop(handIndex,target.dataset.cardZone,Number(target.dataset.cardIndex||0));if(!done)toast(handDropErrorMessage(handIndex));return;}
      toast(handDropErrorMessage(handIndex));
    }
    function cancel(){cleanup();if(moved)handDragSuppressUntil=Date.now()+250;}
    cancelGesture=cancel;move(event);
    try{source.setPointerCapture?.(event.pointerId);}catch(_){}
    root.document.addEventListener('pointermove',move,true);root.document.addEventListener('pointerup',end,true);root.document.addEventListener('pointercancel',cancel,true);
  }

  function applyEnergyDrop(zone,index){
    if(!currentBattle||currentBattle.activeSide!=='player'||cpuPending)return false;
    const actionIndex=battleActionCache.findIndex(item=>item.type==='attach'&&item.target===zone&&(zone!=='bench'||Number(item.benchIndex)===Number(index||0)));
    return actionIndex>=0?applyActionIndex(actionIndex):false;
  }
  function energyPointerDown(event){
    const source=event.target.closest?.('[data-tcgp-energy-source="1"]');
    if(!source||battlePresentationBusy||source.disabled||!root?.document||event.isPrimary===false)return;
    cancelGesture?.();const captured=currentBattle;
    const sx=event.clientX,sy=event.clientY;let ghost=null,moved=false;
    function move(e){
      if(Math.hypot(e.clientX-sx,e.clientY-sy)>7)moved=true;
      if(!moved)return;
      if(!ghost){ghost=root.document.createElement('div');ghost.className='tcgp-live-energy-drag';ghost.innerHTML=source.querySelector('.tcgp-energy-icon')?.outerHTML||energyIconHtml(source.dataset.energy||'Grass');root.document.body.appendChild(ghost);}
      ghost.style.transform=dragPreviewTransform(e.clientX,e.clientY,ghost.offsetWidth||42,ghost.offsetHeight||42);
    }
    function cleanup(){root.document.removeEventListener('pointermove',move,true);root.document.removeEventListener('pointerup',end,true);root.document.removeEventListener('pointercancel',cancel,true);ghost?.remove();if(cancelGesture===cancel)cancelGesture=null;}
    function end(e){
      const target=moved?root.document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-energy-target="1"]'):null;cleanup();
      if(!moved)return;handDragSuppressUntil=Date.now()+350;if(captured!==currentBattle)return;
      if(!target){toast('Drag Energy onto one of your Pokémon, or tap it to choose.');return;}
      applyEnergyDrop(target.dataset.energyZone,Number(target.dataset.energyIndex||0));
    }
    function cancel(){cleanup();if(moved)handDragSuppressUntil=Date.now()+250;}
    cancelGesture=cancel;try{source.setPointerCapture?.(event.pointerId);}catch(_){}root.document.addEventListener('pointermove',move,true);root.document.addEventListener('pointerup',end,true);root.document.addEventListener('pointercancel',cancel,true);
  }

  function init(){
    const entry=el('tcgpBattleEntry'),content=el('tcgpBattleContent');if(!entry||!content)return;
    entry.addEventListener('click',open);el('tcgpBattleBack')?.addEventListener('click',back);el('tcgpBattleInfo')?.addEventListener('click',showHelp);el('tcgpBattleHelpClose')?.addEventListener('click',hideHelp);el('tcgpBattleHelpDone')?.addEventListener('click',hideHelp);content.addEventListener('click',contentClick);content.addEventListener('input',contentInput);content.addEventListener('change',event=>{if(event.target?.matches?.('.tcgp-classic-match-settings [data-set-sort]')){opponentSetUI.sort=event.target.value;const panel=content.querySelector('.tcgp-classic-match-settings'),node=panel?.querySelector('.tcg-set-selector');if(node){const scrollHost=content.closest('.tcgp-battle-content')||content;const scrollTop=scrollHost.scrollTop;const holder=root.document.createElement('div');holder.innerHTML=setPicker.html({ids:CLASSIC_SETS,selected:classicOpponentConfig().sets,mode:'opponent',title:'Allowed opponent expansions',state:opponentSetUI});node.replaceWith(holder.firstElementChild);refreshOpponentControls();scrollHost.scrollTop=scrollTop;}}});content.addEventListener('pointerdown',()=>{handDragSuppressUntil=0;},true);content.addEventListener('pointerdown',energyPointerDown);content.addEventListener('pointerdown',handPointerDown);
    content.addEventListener('keydown',event=>{
      if(event.key!=='Escape')return;
      const layer=content.querySelector('.tcgp-live-card-zoom:not([hidden])');
      if(!layer)return;
      event.stopPropagation();event.preventDefault();layer.hidden=true;
      layer.closest('.tcgp-live-overlay')?.querySelector('.tcgp-live-card-art-zoom-trigger')?.focus();
    });
    root.addEventListener?.('beforeunload',event=>{if(screen==='builder'&&root.LuckyDexTCGPDeckEditor?.isDirty?.()){event.preventDefault();event.returnValue='';}});
    // A ResizeObserver callback is not a user cancellation. A reflow of the
    // fan can happen during an Android drag; cancelling here drops the preview
    // and swallows the tap/pointerup that should have played the card.
    if(root.ResizeObserver)new root.ResizeObserver(()=>layoutPlayerHand()).observe(content);else root.addEventListener?.('resize',()=>layoutPlayerHand());
  }
  if(root&&root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',init,{once:true});else init();}

  return{canOpenPulledClassicDraft,openPulledClassicDraft,startTournamentRound,getTournamentState:()=>tournamentState,actionLabel,actionEventText,cardArtUrl,cardRulesHtml,supportText,filterBuilderRows,resultSummary,coverageForOwnedCards,centerHandActionIndices,directHandDropActionIndex,open,close,renderHome,requestLeave,isEditing:()=>screen==='builder',_test:{withBattleArtPass,latestBattleLogText,logText,battleTurnGuide,liveTurnHintHtml,calibratedProfileControls,selectedTacticalProfile,classicMatchPolicy,initializeClassicPlanner,classicLiveTier,tacticalMatchLabel,tacticalDiagnosticsHtml,bespokeAttackEnergyModel,energyOptionModel,retreatPaymentLabel,reversibleStadiumActionModel,reversibleStadiumInPlayModel,reversibleStadiumChoicesHtml,stadiumFacingHtml,applyHandCenterDrop,liveHandAndEnergyOverlayHtml,attachedEnergyChoiceModel,hpInfo,birthdaySettingsHtml,birthdayMatchOptions,birthdayCelebration,evaluationScreenHtml,evaluationReportFromLogs,applyActionIndex,applyHandDrop,copiedAttackOption,copiedAttackLabel,shouldHoldPrizePresentation,setPrizePresentationHeldForTests:value=>{battlePrizePresentationHeld=!!value;},liveMidControlsHtml,cpuActionDwellMs,cpuRemainingDwellMs,slotTools,buildInspectSpec,resolveInspect,attachedToolLinksHtml,liveToolMiniCardsHtml,liveCardHtml,attackPresentationMeta,coinSequence,battleSummaryStats,tournamentResultHtml,matchResultHtml,resultRewardHtml,capturePresentationAnchors,targetKeyForAction,benchDamagePresentationEntry,stadiumSlotModel,resultActionsModel,choiceBoardActions,contextualBoardActions,canChooseBoardDirect,boardTargetForAction,boardTargetOnlyActions,classicTrainerRestriction,liveContextActionsOverlayHtml,liveMidControlsHtml,livePrizePileHtml,livePrizeOverlayHtml,liveHandRevealOverlayHtml,tellRevealFromLogs,setHandRevealForTests:value=>{battleHandReveal=value;},livePokemonActionsOverlayHtml,setPokemonActionSpecForTests:value=>{battlePokemonActionSpec=value;},liveEffectChoiceCenterHtml,prizeCardButton,choiceCardTileHtml,choiceCardModel,handChoiceActionIndices,cpuActionCardId,setCurrentBattleForTests:(state,actions)=>{currentBattle=state;battleActionCache=actions||[];battleChoiceSelectionIndex=-1;battleChoiceBoardFilter=null;},setBattleOverlayForTests:(overlay,indices)=>{battleOverlay=overlay;battleContextActionIndices=indices||battleActionCache.map((_,i)=>i);},playmatArtPath,coinArtPath,coinPresentationHtml,energyCostHtml,liveAttachedEnergyHtml,liveEnergySourceHtml,liveBenchReadOnlyMovesHtml,handActionIndices,attackDescription,zoomArtworkButtonHtml,cardZoomOverlayHtml,openHandActions,openEnergyActions,pokemonActionIndices,pokemonInteractionAttrs,benchSwitchActionIndices,classicOpponentConfig,classicOpponentPickerHtml,classicOpponentStartError,classicOpponentLabel,pocketOpponentConfig,pocketOpponentPickerHtml,classicOpponentHandRevealed,handDropErrorMessage,typedDiscardItemHint,dragPreviewTransform},back};
});
