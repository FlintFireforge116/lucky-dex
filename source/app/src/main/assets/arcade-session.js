(function(root){
  'use strict';
  const GAME_RULES={
    berryPicker:{run:'60 seconds · Unlimited ends after 3 misses',reward:'Up to 150 coins · Daily item'},tilePuzzle:{run:'Swap the moving picture back together',reward:'Up to 130 coins · Daily item'},voltorb:{run:'Clear every ×2 and ×3 tile without hitting Voltorb',reward:'Lucky Coins · rare hidden Mystery Gift'},roulette:{run:'Six balls · bet a slot, Pokémon or colour · occupied slots stay blocked',reward:'Live fair multipliers · rare Golden Ball jackpot'},slotMachine:{run:'Bet 1-3 coins · stop each reel · more coins unlock more paylines',reward:'Gen III-scaled payouts · Pika Power · rare Reel Time'},ballDrop:{run:'Ball 1 / 3',reward:'Coins · Cards · Sealed boosters · Mystery jackpot'},berry:{run:'Blend until the timer ends',reward:'Performance-based Lucky Coins'},clefairy:{run:'Watch the sequence, then repeat star / song / moon / spin',reward:'Banked Lucky Coins'},fossil:{run:'Excavate finds before wall stability reaches zero',reward:'Recovered finds · Museum exhibits · Cards · Lucky Coins'},unown:{run:'Decode 5 messages',reward:'Performance-based Lucky Coins'},quiz:{run:'Answer the quiz · Endless ends on failure',reward:'Performance-based Lucky Coins'},dash:{run:'Exhibition or 3-round Division Cup / Type Cup · Sprint and choose clean racing lines',reward:'Goldenrod cup standings · trophies · Lucky Coins'},powerTrial:{run:'Exhibition or 3-round Division Cup / Type Cup · 5 Attack targets per round',reward:'Goldenrod cup standings · trophies · Lucky Coins · rare Golden Target'},impactTrial:{run:'Exhibition or 3-round Division Cup / Type Cup · 5 Harden hazards per round',reward:'Goldenrod cup standings · trophies · Lucky Coins · rare Golden Hazard'},targetRange:{run:'Exhibition or 3-round Division Cup / Type Cup · Aim through wind, distance and moving targets',reward:'Goldenrod cup standings · trophies · Lucky Coins · rare Golden Target'},elementalGauntlet:{run:'Exhibition or 3-round Division Cup / Type Cup · Survive five elemental waves with a passive Sp. Def shield',reward:'Goldenrod cup standings · trophies · Lucky Coins · rare Prismatic Storm prize'},enduranceExpedition:{run:'Exhibition or 3-round Division Cup / Type Cup · Cross five zones with finite HP endurance',reward:'Goldenrod cup standings · trophies · Lucky Coins · rare Golden Trail Cache prize'},ekansHoop:{run:'50–75 seconds · Choose difficulty · Solo hoop score attack',reward:'Score tiers · Lucky Coins'},digDigDig:{run:'80-dig race · 4 Sandshrew · Alternate LEFT and RIGHT',reward:'Placement-based Lucky Coins'},magikarpSplash:{run:'20 seconds · Hold for height · Time the landing rebound',reward:'Placement-based Lucky Coins'},rockHarden:{run:'Time Harden against falling rocks · Preserve HP while Harden drains it',reward:'Placement-based Lucky Coins · Rare Gold Rock prizes'},streamingStampede:{run:'Five questions · Count with A · correct with −1 / B',reward:'Placement-based Lucky Coins · 100-point perfect score'},delibirdDelivery:{run:'60 seconds · carry up to five presents · automatic pickup and banking',reward:'Placement-based Lucky Coins · score and match-chain records'},eggEmergency:{run:'100 Eggs · lean left / centre / right · avoid Voltorb',reward:'Placement-based Lucky Coins · Egg and clean-run records'},eagerEevee:{run:'10 rounds · A to dash · Pineco skips next round',reward:'Placement-based Lucky Coins · fruit and clean-win records'},iceCreamScoop:{run:'Drop moving scoops · Keep enough overlap to control tower lean',reward:'Height + accuracy Lucky Coins · rare Dream Scoop prize'},wailordWaterSpout:{run:'90 seconds · 15 matching balls to clear · keep Pokémon out of the water',reward:'Score-based Lucky Coins · rare Rainbow Dream Ball prize'},pokemonSeek:{run:'Explore connected scenes · select a visible spot · listen for clues',reward:'Time score · lost item bonus · rare Dream Sparkle prize'},picross:{run:'Choose an area and solve the numbered grid by touch',reward:'First-clear Lucky Coins · completion achievements'},pikachuBeach:{run:'Pikachu’s Beach Classic Yellow surf or recovered DX combat course · choose difficulty / DX distance',reward:'Mode score · Lucky Coins · rare Lucky Wave five-way prize'},fishing:{run:'Choose water · hook a target · keep it inside the moving catch zone',reward:'Specimen value · Angler’s Log · junk Easter eggs · packs / Dust / tickets / coins'}
  };
  let activeGame=null,replayAction=null,backAction=null,changeAction=null,showing=false,currentResult=null,revealIndex=0,runCounter=0,currentRunKey=null,achievementBefore=null,storedReview=false;
  function el(id){return typeof document!=='undefined'?document.getElementById(id):null;}
  function records(){return root.LuckyDexArcadeRecords||globalThis.LuckyDexArcadeRecords||null;}
  function recordsCore(){return root.LuckyDexArcadeRecordsCore||(typeof require==='function'?(()=>{try{return require('./arcade-records-core.js');}catch(_){return null;}})():null);}
  function titleItem(key){return String(key||'item').replace(/[-_]/g,' ').replace(/\b\w/g,c=>c.toUpperCase());}
  function ruleFor(gameId){return GAME_RULES[gameId]||{run:'Complete the run',reward:'Lucky Coins'};}
  function sanitizeCardReveal(row){if(!row||typeof row!=='object'||!String(row.name||'').trim())return null;return {id:String(row.id||''),name:String(row.name||'Card').trim(),image:String(row.image||''),setName:String(row.setName||row.set||''),rarity:String(row.rarity||'')};}
  function sanitizeRewardReveal(row){if(!row||typeof row!=='object'||!String(row.name||'').trim())return null;return {kicker:String(row.kicker||'REWARD WON').trim(),name:String(row.name||'Reward').trim(),image:String(row.image||''),visual:String(row.visual||''),meta:String(row.meta||''),id:String(row.id||'')};}
  function resultModel({title='GAME COMPLETE',metricLabel='SCORE',metricValue='',coinsAwarded=0,itemAwarded=null,bestText='',details=[],cardReveals=[],rewardReveals=[],prizePackIds=[]}={}){
    const coins=Math.max(0,Math.round(Number(coinsAwarded)||0)),amount=Math.max(0,Math.round(Number(itemAwarded?.amount)||0));
    const safeDetails=(Array.isArray(details)?details:[]).filter(row=>row&&typeof row==='object'&&String(row.title||'').trim()).slice(0,16).map(row=>({title:String(row.title).trim(),subtitle:String(row.subtitle||''),kind:String(row.kind||'find')}));
    const safeCards=(Array.isArray(cardReveals)?cardReveals:[]).map(sanitizeCardReveal).filter(Boolean).slice(0,24);
    const explicitRewards=(Array.isArray(rewardReveals)?rewardReveals:[]).map(sanitizeRewardReveal).filter(Boolean).slice(0,24);
    const safeRewards=explicitRewards.length?explicitRewards:safeCards.map(card=>({kicker:'CARD WON',name:card.name,image:card.image,visual:'',meta:[card.setName,card.rarity].filter(Boolean).join(' · '),id:card.id}));
    return {prizePackIds:[...new Set((Array.isArray(prizePackIds)?prizePackIds:[]).filter(id=>typeof id==='string').map(id=>id.trim()).filter(Boolean))],title:String(title||'GAME COMPLETE'),metricLabel:String(metricLabel||'SCORE'),metricValue:String(metricValue??''),coinsAwarded:coins,coinsText:`+${coins} Lucky Coins`,itemAwarded:itemAwarded&&amount>0?{key:String(itemAwarded.key||'item'),amount}:null,itemText:itemAwarded&&amount>0?`+${amount} ${titleItem(itemAwarded.key)}`:'',bestText:String(bestText||''),details:safeDetails,cardReveals:safeCards,rewardReveals:safeRewards};
  }
  function createCompletionGuard(){let complete=false;return function completeOnce(fn){if(complete)return false;complete=true;if(typeof fn==='function')fn();return true;};}
  function ensureStrip(gameId,host){if(typeof document==='undefined')return null;const game=host||el(`${gameId}Game`);if(!game)return null;let strip=game.querySelector('.arcade-session-strip');if(!strip){strip=document.createElement('div');strip.className='arcade-session-strip';strip.dataset.sessionGame=gameId;strip.innerHTML='<span><small>RUN</small><b data-session-run></b></span><span><small>REWARD</small><b data-session-reward></b></span><span data-session-live-wrap hidden><small data-session-live-label>LIVE</small><b data-session-live></b></span>';const head=game.querySelector('.arcade-full-head');if(head?.nextSibling)game.insertBefore(strip,head.nextSibling);else game.prepend(strip);}return strip;}
  function beginRun(gameId){activeGame=gameId;runCounter++;currentRunKey=`${String(gameId)}:${Date.now()}:${runCounter}`;const r=records();achievementBefore=r?.captureAchievementSnapshot?.()??null;storedReview=false;return currentRunKey;}
  function mount(gameId,host){ensureStrip(gameId,host);beginRun(gameId);return ruleFor(gameId);}
  function update(gameId,{runText,rewardText,liveLabel,liveValue}={}){const strip=el(`${gameId}Game`)?.querySelector('.arcade-session-strip');if(!strip)return false;if(runText!==undefined)strip.querySelector('[data-session-run]').textContent=String(runText);if(rewardText!==undefined)strip.querySelector('[data-session-reward]').textContent=String(rewardText);const live=strip.querySelector('[data-session-live-wrap]');if(liveValue!==undefined){live.hidden=false;strip.querySelector('[data-session-live]').textContent=String(liveValue);strip.querySelector('[data-session-live-label]').textContent=String(liveLabel||'LIVE');}return true;}
  let revealArtworkEpoch=0,revealOfflineUrl='';
  function releaseRevealArtwork(){
    revealArtworkEpoch++;
    const image=el('arcadeResultRevealImage');
    if(image){image.onload=null;image.onerror=null;image.removeAttribute?.('src');image.hidden=true;}
    if(revealOfflineUrl){URL.revokeObjectURL(revealOfflineUrl);revealOfflineUrl='';}
  }
  async function recoverRewardRevealArtwork(reward,image,fallback,epoch){
    if(!image||epoch!==revealArtworkEpoch)return false;
    if(reward?.id&&image.dataset.offlineTried!=='1'){
      image.dataset.offlineTried='1';
      try{
        const offline=await root.LuckyDexOfflineCardArt?.urlForCard?.(reward.id);
        if(epoch!==revealArtworkEpoch){if(offline)URL.revokeObjectURL(offline);return false;}
        if(offline){revealOfflineUrl=offline;image.src=offline;image.hidden=false;return true;}
      }catch(_){ }
    }
    if(epoch!==revealArtworkEpoch)return false;
    if(revealOfflineUrl){URL.revokeObjectURL(revealOfflineUrl);revealOfflineUrl='';}
    image.hidden=true;if(fallback)fallback.hidden=false;return false;
  }
  function renderReveal(index=0){if(!currentResult?.rewardReveals?.length)return false;revealIndex=Math.max(0,Math.min(currentResult.rewardReveals.length-1,Number(index)||0));releaseRevealArtwork();const epoch=revealArtworkEpoch,reward=currentResult.rewardReveals[revealIndex],count=currentResult.rewardReveals.length;const fallback=el('arcadeResultRevealFallback');if(fallback){fallback.hidden=!!reward.image;fallback.textContent=reward.visual||reward.name;fallback.classList.toggle('symbol',!!reward.visual);}const image=el('arcadeResultRevealImage');if(image){image.dataset.offlineTried='0';image.alt=reward.name;image.onload=()=>{if(epoch!==revealArtworkEpoch)return;image.hidden=false;if(fallback)fallback.hidden=true;};image.onerror=()=>{void recoverRewardRevealArtwork(reward,image,fallback,epoch);};image.src=reward.image||'';image.hidden=!reward.image;}if(el('arcadeResultRevealKicker'))el('arcadeResultRevealKicker').textContent=reward.kicker||'REWARD WON';if(el('arcadeResultRevealName'))el('arcadeResultRevealName').textContent=reward.name;if(el('arcadeResultRevealMeta'))el('arcadeResultRevealMeta').textContent=reward.meta||'';if(el('arcadeResultRevealCount'))el('arcadeResultRevealCount').textContent=`${revealIndex+1} / ${count}`;const next=el('arcadeResultRevealNext');if(next)next.textContent=revealIndex===count-1?'VIEW RESULTS':'NEXT REWARD';const stage=el('arcadeResultCardReveal');if(stage){stage.classList.remove('reveal-pop');void stage.offsetWidth;stage.classList.add('reveal-pop');}return reward;}
  function rewardShortcuts(model,readOnly=false){
    const nav=root.LuckyDexArcadeRewardNavigation;
    if(readOnly||!model||!nav?.canLeave?.())return {shop:false,prizes:[]};
    return {shop:model.coinsAwarded>0&&typeof nav.goToPacks==='function',prizes:typeof nav.openPrizePacks==='function'?(nav.availablePrizePacks?.(model.prizePackIds)||[]):[]};
  }
  function renderRewardShortcuts(){
    const options=rewardShortcuts(currentResult,storedReview),shop=el('arcadeResultGoPacks'),pack=el('arcadeResultPrizePack');
    if(shop)shop.hidden=!options.shop;
    if(pack){pack.hidden=!options.prizes.length;pack.textContent=options.prizes.length===1?'OPEN PRIZE PACK':'VIEW SEALED PACKS';}
    return options;
  }
  function followRewardShortcut(kind){
    if(!showing||storedReview||el('arcadeResultCardReveal')?.hidden===false)return false;
    const options=renderRewardShortcuts(),nav=root.LuckyDexArcadeRewardNavigation;
    if(kind==='shop'&&options.shop)return nav.goToPacks();
    if(kind==='prize'&&options.prizes.length)return nav.openPrizePacks(options.prizes.map(row=>row.setId));
    return false;
  }
  function showSummary(){releaseRevealArtwork();const reveal=el('arcadeResultCardReveal'),summary=el('arcadeResultSummary');if(reveal)reveal.hidden=true;if(summary)summary.hidden=false;renderRewardShortcuts();return true;}
  function advanceReveal(){if(!currentResult?.rewardReveals?.length)return showSummary();if(revealIndex<currentResult.rewardReveals.length-1)return renderReveal(revealIndex+1);return showSummary();}
  function hideResult(){releaseRevealArtwork();const sheet=el('arcadeResultSheet');if(sheet){sheet.hidden=true;sheet.removeAttribute('data-result-theme');sheet.removeAttribute('data-result-game');}const reveal=el('arcadeResultCardReveal'),summary=el('arcadeResultSummary');if(reveal)reveal.hidden=true;if(summary)summary.hidden=false;showing=false;replayAction=null;backAction=null;changeAction=null;currentResult=null;revealIndex=0;storedReview=false;renderRewardShortcuts();}
  function legacyReview(gameId,model,opts){return {title:model.title,mode:String(opts.mode||''),difficulty:String(opts.difficulty||''),metricLabel:model.metricLabel,metricValue:model.metricValue,primaryMetric:model.metricValue,stats:model.details.map(row=>({label:row.title,value:row.subtitle})),pbs:model.bestText?[{label:'Record',value:model.bestText,isNew:/\bNEW\b/i.test(model.bestText)}]:[],rewards:[{label:'Lucky Coins',value:model.coinsText},...(model.itemText?[{label:'Item',value:model.itemText}]:[])]};}
  function makeReview(gameId,model,opts){const input=opts.review&&typeof opts.review==='object'?{...opts.review,title:opts.review.title||model.title,metricLabel:opts.review.metricLabel||model.metricLabel,metricValue:opts.review.metricValue??model.metricValue,primaryMetric:opts.review.primaryMetric??opts.review.metricValue??model.metricValue}:{...legacyReview(gameId,model,opts)};const c=recordsCore();return c?.normalizeReview?c.normalizeReview(gameId,input):{gameId,...input,scoreboard:input.scoreboard||[],stats:input.stats||[],pbs:input.pbs||[],rewards:input.rewards||[],achievements:input.achievements||[]};}
  function fillRows(id,rows,build){const host=el(id);if(!host)return;host.replaceChildren();for(const row of rows||[]){const node=build(row);if(node)host.appendChild(node);}host.hidden=!(rows&&rows.length);}
  function textNode(tag,text,cls){const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=String(text??'');return n;}
  function renderReview(review){
    const mode=el('arcadeResultMode');if(mode){mode.textContent=[review.mode,review.difficulty].filter(Boolean).join(' · ').toUpperCase();mode.hidden=!mode.textContent;}
    fillRows('arcadeResultScoreboard',review.scoreboard,row=>{const n=document.createElement('div');n.className=`arcade-review-score-row${row.player?' player':''}`;n.append(textNode('b',row.rank,'rank'),textNode('span',row.label,'label'),textNode('strong',row.value,'value'));if(row.subtitle)n.append(textNode('small',row.subtitle,'subtitle'));return n;});
    fillRows('arcadeResultStats',review.stats,row=>{const n=document.createElement('div');n.className='arcade-review-kv';n.append(textNode('span',row.label),textNode('b',row.value));return n;});
    fillRows('arcadeResultPbs',review.pbs,row=>{const n=document.createElement('div');n.className=`arcade-review-kv arcade-review-pb${row.isNew?' new-record':''}`;n.append(textNode('span',row.label),textNode('b',row.value));return n;});
    fillRows('arcadeResultRewards',review.rewards,row=>{const n=document.createElement('div');n.className='arcade-review-kv';n.append(textNode('span',row.label),textNode('b',row.value));return n;});
    fillRows('arcadeResultAchievements',review.achievements,row=>{const n=document.createElement('div');n.className='arcade-review-achievement';n.append(textNode('b',row.hidden?'SECRET COMPLETE':row.name||row.id),textNode('span',row.desc||'Achievement completed'));return n;});
  }
  function renderLegacy(model){
    if(el('arcadeResultTitle'))el('arcadeResultTitle').textContent=model.title;if(el('arcadeResultMetricLabel'))el('arcadeResultMetricLabel').textContent=model.metricLabel;if(el('arcadeResultMetricValue'))el('arcadeResultMetricValue').textContent=model.metricValue;if(el('arcadeResultCoins'))el('arcadeResultCoins').textContent=model.coinsText;
    const item=el('arcadeResultItem');if(item){item.textContent=model.itemText;item.hidden=!model.itemText;}const best=el('arcadeResultBest');if(best){best.textContent=model.bestText;best.hidden=!model.bestText;}
    const details=el('arcadeResultDetails');if(details){details.replaceChildren();for(const row of model.details){const itemRow=document.createElement('div');itemRow.className=`arcade-result-detail arcade-result-detail-${row.kind}`;const strong=document.createElement('b');strong.textContent=row.title;itemRow.appendChild(strong);if(row.subtitle){const span=document.createElement('span');span.textContent=row.subtitle;itemRow.appendChild(span);}details.appendChild(itemRow);}details.hidden=model.details.length===0;}
  }
  function present(gameId,model,review,opts={},readOnly=false){
    activeGame=gameId;showing=true;storedReview=!!readOnly;currentResult={...model,review};revealIndex=0;
    if(typeof document==='undefined')return currentResult;
    const sheet=el('arcadeResultSheet');if(!sheet){showing=false;currentResult=null;return false;}const dreamWorld=['iceCreamScoop','wailordWaterSpout','pokemonSeek'].includes(gameId),beach=gameId==='pikachuBeach';sheet.setAttribute('data-result-game',String(gameId));if(dreamWorld)sheet.setAttribute('data-result-theme','dream-world');else if(beach)sheet.setAttribute('data-result-theme','beach');else sheet.removeAttribute('data-result-theme');renderLegacy(model);const storedCoins=el('arcadeResultCoins');if(storedCoins)storedCoins.hidden=!!readOnly;renderReview(review);
    renderRewardShortcuts();
    const replay=el('arcadeResultReplay');if(replay){replay.textContent=opts.replayLabel||'PLAY AGAIN';replay.hidden=readOnly||typeof opts.onReplay!=='function';}
    const change=el('arcadeResultChange');if(change){change.textContent=opts.changeLabel||'CHANGE';change.hidden=readOnly||typeof opts.onChange!=='function';}
    const recordsBtn=el('arcadeResultRecords');if(recordsBtn)recordsBtn.hidden=readOnly||!records()?.openGame;
    const returnLabel=root.LuckyDexArcadeWorld?.returnLabelForGame?.(gameId)||'VENUE';const back=el('arcadeResultBack');if(back)back.textContent=readOnly?'BACK TO RECORDS':`BACK TO ${returnLabel}`;
    replayAction=typeof opts.onReplay==='function'?opts.onReplay:null;backAction=typeof opts.onBack==='function'?opts.onBack:null;changeAction=typeof opts.onChange==='function'?opts.onChange:null;
    const reveal=el('arcadeResultCardReveal'),summary=el('arcadeResultSummary');if(!readOnly&&model.rewardReveals.length){if(summary)summary.hidden=true;if(reveal)reveal.hidden=false;renderReveal(0);}else{if(reveal)reveal.hidden=true;if(summary)summary.hidden=false;}sheet.hidden=false;return currentResult;
  }
  function showResult(gameId,opts={}){
    if(showing)return false;const model=resultModel(opts);let review=makeReview(gameId,model,opts);const r=records();if(opts.persistReview!==false&&r?.commitReview){review=r.commitReview(gameId,review,{achievementBefore:opts.achievementBefore??achievementBefore,historyKey:opts.historyKey||currentRunKey||`${gameId}:${Date.now()}`,completedAt:opts.completedAt||Date.now()});}return present(gameId,model,review,opts,false);
  }
  function showStoredReview(gameId,entry){if(showing)return false;const c=recordsCore(),review=c?.reviewFromHistory?c.reviewFromHistory(gameId,entry):{...entry,gameId,readOnly:true};if(!review)return false;const model=resultModel({title:review.title||'GAME REVIEW',metricLabel:review.metricLabel||'RESULT',metricValue:review.metricValue||review.primaryMetric||'',coinsAwarded:0,bestText:'',details:[],cardReveals:[]});return present(gameId,model,{...review,readOnly:true},{onBack:()=>records()?.openGame?.(gameId)},true);}
  function wire(){
    el('arcadeResultRevealNext')?.addEventListener('click',advanceReveal);
    el('arcadeResultGoPacks')?.addEventListener('click',()=>followRewardShortcut('shop'));
    el('arcadeResultPrizePack')?.addEventListener('click',()=>followRewardShortcut('prize'));
    el('arcadeResultReplay')?.addEventListener('click',()=>{const fn=replayAction,g=activeGame;hideResult();beginRun(g);fn?.();});
    el('arcadeResultChange')?.addEventListener('click',()=>{const fn=changeAction,g=activeGame;hideResult();beginRun(g);fn?.();});
    el('arcadeResultRecords')?.addEventListener('click',()=>{const g=activeGame;hideResult();records()?.openGame?.(g);});
    el('arcadeResultBack')?.addEventListener('click',()=>{const fn=backAction;hideResult();if(fn)fn();else root.LuckyDexArcadeWorld?.backFromGame?.(true);});
  }
  const api={GAME_RULES,ruleFor,resultModel,rewardShortcuts,followRewardShortcut,createCompletionGuard,mount,beginRun,update,showResult,showStoredReview,hideResult,advanceReveal,isShowing:()=>showing,activeGame:()=>activeGame,currentRunKey:()=>currentRunKey};
  root.LuckyDexArcadeSession=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;if(typeof document!=='undefined')wire();
})(typeof window!=='undefined'?window:globalThis);
