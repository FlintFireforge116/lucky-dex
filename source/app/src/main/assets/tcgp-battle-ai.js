(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./tcgp-battle-core.js'),require('./tcgp-battle-data.js'),require('./tcgp-battle-effects.js'),require('./tcgp-battle-planning.js'));
  else root.LuckyDexTCGPBattleAI=factory(root.LuckyDexTCGPBattleCore,root.LuckyDexTCGPBattleData,root.LuckyDexTCGPBattleEffects,root.LuckyDexTCGPBattlePlanning);
})(typeof globalThis!=='undefined'?globalThis:this,function(core,data,effects,planning){
  'use strict';
  const DIFFICULTIES=['Beginner','Intermediate','Advanced','Expert'];
  const ACTION_KEYS=['type','handIndex','cardId','target','benchIndex','attackIndex','attackCardId','sourceUid','abilityIndex','effectTarget','effectBenchIndex','choiceTarget','choiceBenchIndex','choiceHandIndex','choiceDiscardIndex','choiceDeckIndex','choiceCardId','choiceAttackIndex','choiceToolIndex','choicePrizeIndex','choiceOption','choiceSkip','effectEnergyType','effectSpecialEnergyUid','effectSelection','copiedEffectSelection'];
  const sameAction=(a,b)=>!!a&&!!b&&ACTION_KEYS.every(k=>a[k]===b[k]||(a[k]==null&&b[k]==null));
  const foeOf=side=>side==='player'?'opponent':'player';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const slots=s=>[s.active,...s.bench].filter(Boolean);
  function slotFor(s,target,index){return target==='bench'?core.benchSlotAt(s,index):s.active;}
  function deficit(slot,attack,state,side){
    const cost=String(state?.format==='classic'&&side&&slot?.cardId==='SNAP99-149'?core.attackCost(state,side,attack,slot):attack?.cost||''),energy={...(state&&side?core.effectiveEnergy(state,side,slot):slot.energy||{})};let missing=0;
    for(const c of cost)if(c!=='C'){const type=effects.ENERGY_CODE[c];if(energy[type]>0)energy[type]--;else missing++;}
    return missing+Math.max(0,[...cost].filter(c=>c==='C').length-effects.totalEnergy(energy));
  }
  // Double Colorless supplies TWO Colorless units, never Fighting (or any
  // other named type). Judge it by the exact printed attack costs rather than
  // by the raw number of attached Energy. In particular, Brock's Onix #21
  // needs FF/FFF and cannot evolve into an ordinary Steelix.
  function missingForCost(cost,pool){
    const energy={...pool};let need=0;
    for(const code of String(cost||''))if(code!=='C'){
      const type=effects.ENERGY_CODE[code];
      if(Number(energy[type]||0)>0)energy[type]--;
      else if(Number(energy.Miracle||0)>0)energy.Miracle--;
      else need++;
    }
    return need+Math.max(0,[...String(cost||'')].filter(x=>x==='C').length-effects.totalEnergy(energy));
  }
  function doubleColorlessValue(state,side,action){
    const ss=state.sides[side],slot=slotFor(ss,action.target,action.benchIndex);
    if(!slot)return 0;
    const ref=ss.hand[action.handIndex];
    const before=core.effectiveEnergy(state,side,slot);
    const after=core.effectiveEnergy(state,side,{...slot,specialEnergy:[...(slot.specialEnergy||[]),ref]});
    const value=attack=>Math.max(0,missingForCost(attack.cost,before)-missingForCost(attack.cost,after));
    const current=effects.fossilDittoEffectiveCard(state,side,slot,data.cardById);
    const attackGain=Math.max(0,...(current?.attacks||[]).map(value));
    if(attackGain>0)return attackGain*50;
    // A speculative attachment is only worthwhile if a *real* evolution of
    // this exact named Pokemon is visible in the CPU's hand. Do not
    // infer that Brock's Onix can evolve into Steelix.
    const candidates=state.format==='classic'?(ss.hand||[]):[...(ss.hand||[]),...(ss.deck||[])];
    const exactName=String(current?.name||'').replace(/[’]/g,"'").trim();
    const evolves=c=>String(c?.evolvesFrom||'').replace(/[’]/g,"'").trim()===exactName;
    if(candidates.some(r=>{const c=data.cardById(r.cardId);return c?.kind==='pokemon'&&evolves(c)&&
      (c.attacks||[]).some(a=>String(a.cost||'').includes('C')&&value(a)>0);})){return 8;}
    return 0;
  }
  function uselessDoubleColorless(state,side,action){
    return action.type==='attachSpecial'&&
      data.cardById(action.cardId)?.name==='Double Colorless Energy'&&
      doubleColorlessValue(state,side,action)<=0;
  }
  // Value each printed attack independently: an already payable cheap attack
  // must not hide progress toward a stronger one. Exact payment is checked by
  // the shared effects engine; partial typed deficits are a heuristic only.
  function classicAttachmentProgress(attacks,before,after){
    const readyPower=Math.max(0,...attacks.filter(a=>effects.canPayCost(before,a.cost)).map(a=>Number(a.damage)||0));
    let best=0;
    for(const a of attacks){
      if(effects.canPayCost(before,a.cost))continue;
      const ready=effects.canPayCost(after,a.cost);
      const complex=Object.keys(before).concat(Object.keys(after)).some(k=>k.startsWith('__')||k==='Crystal');
      const cost=Array.isArray(a.cost)?a.cost.join(''):a.cost;
      const progress=ready?Math.max(1,missingForCost(cost,before)):complex?0:missingForCost(cost,before)-missingForCost(cost,after);
      if(progress<=0)continue;
      const power=Math.min(180,Math.max(0,Number(a.damage)||0));
      // Keep utility attacks viable; an affordable damaging attack is not a
      // prerequisite. Do not reward a weaker redundant printed attack as much.
      const weight=readyPower>power&&readyPower>0?.55:1;
      best=Math.max(best,(Math.min(2,progress)*36+(ready?20:0)+Math.max(0,power-readyPower)*.10)*weight);
    }
    return best;
  }
  function visibleEvolutionProgress(state,side,slot,after){
    const current=data.cardById(slot.cardId),name=x=>String(x||'').replace(/[’]/g,"'").trim();
    let best=0;
    for(const ref of state.sides[side].hand||[]){
      const evo=data.cardById(ref.cardId);
      if(!evo?.battleEnabled||evo.kind!=='pokemon'||!['Stage 1','Stage 2'].includes(evo.stage)||evo.isLevelX||evo.breakEvolution||evo.pokemonVMAX||evo.pokemonVSTAR||!evo.evolvesFrom||name(evo.evolvesFrom)!==name(current?.name))continue;
      if(current?.stage==='Basic'&&evo.stage!=='Stage 1'||current?.stage==='Stage 1'&&evo.stage!=='Stage 2'||!['Basic','Stage 1'].includes(current?.stage))continue;
      // Forecast only one ordinary step from the known hand, not an assertion
      // that evolution is legal now. Recalculate Energy on the prospective card.
      const before=core.effectiveEnergy(state,side,{...slot,cardId:evo.id});
      const next=core.effectiveEnergy(state,side,{...after,cardId:evo.id});
      best=Math.max(best,Math.min(40,classicAttachmentProgress(evo.attacks||[],before,next)*.55));
    }
    return best;
  }
  // Evaluate a Holon exchange after returning one real card, not after a
  // fictitious free two-unit attachment. Use the same menu and removal rules
  // as resolution. Copy conversion records before consuming them in preview.
  function holonReturnPreview(state,side,slot,pick){
    const next={...slot,energy:{...(slot.energy||{})},specialEnergy:[...(slot.specialEnergy||[])]};
    const shadow={...state,sides:{...state.sides}};
    for(const who of ['player','opponent'])if(state.sides[who].neoEnergyConversions?.length)shadow.sides[who]={...state.sides[who],neoEnergyConversions:state.sides[who].neoEnergyConversions.map(r=>({...r}))};
    if(!effects.removeHolonReturnUnit(shadow,next,pick,data.cardById))return null;
    return {slot:next,state:shadow};
  }
  function holonReturnRank(state,side,slot,attacks,pick){
    const preview=holonReturnPreview(state,side,slot,pick);if(!preview)return null;
    const energy=core.effectiveEnergy(preview.state,side,preview.slot);
    const ready=Math.max(0,...attacks.filter(a=>effects.canPayCost(energy,a.cost)).map(a=>Math.max(10,Number(a.damage)||0)));
    const progress=Math.max(0,...attacks.map(a=>Math.max(0,12-missingForCost(a.cost,energy))*2));
    return {...preview,energy,value:ready*4+progress+effects.totalEnergy(energy)*3};
  }
  function attachmentProjection(state,side,slot,action,energyType,ref,handCard){
    const next={...slot,energy:{...(slot.energy||{})},specialEnergy:[...(slot.specialEnergy||[])]};
    if(action.type==='attach'&&energyType)next.energy[energyType]=Number(next.energy[energyType]||0)+1;
    else if(handCard?.basicEnergy){const t=handCard.energyType||handCard.subtype;next.energy[t]=Number(next.energy[t]||0)+1;}
    else if(handCard?.specialEnergy||handCard?.holonEnergyPokemon){
      const provider=effects.holonPokemonProvider(handCard);next.specialEnergy.push(provider?{...ref,provides:provider}:ref);
      const bounce=handCard.id==='ecard3-142'&&effects.specialEnergyTextActive(state,ref,data.cardById,slot);
      if(provider?.Miracle===2||bounce){const attacks=effects.fossilDittoEffectiveCard(state,side,slot,data.cardById)?.attacks||[];
        const options=effects.holonReturnOptions(state,next,data.cardById,ref.uid).filter(p=>!bounce||!p.uid).map(p=>holonReturnRank(state,side,next,attacks,p)).filter(Boolean).sort((a,b)=>b.value-a.value);
        return options[0]||null;}
    }else return null;
    return {slot:next,state,energy:core.effectiveEnergy(state,side,next)};
  }
  // The Classic Energy Zone and an Energy card in hand are TWO independent
  // attachments. An AI that scores only `attach` can draw/recover Basic Energy
  // repeatedly yet never attach the real cards in its hand.
  function attachScore(action,state,side){
    const s=state.sides[side],slot=slotFor(s,action.target,action.benchIndex);if(!slot)return -100;
    const card=effects.fossilDittoEffectiveCard(state,side,slot,data.cardById),attacks=card?.attacks||[];
    const energyType=action.type==='attach'?s.energyType:null;
    const ref=action.type==='attachSpecial'?s.hand[action.handIndex]:null,handCard=ref?data.cardById(ref.cardId):null;
    const projection=attachmentProjection(state,side,slot,action,energyType,ref,handCard);if(!projection)return -100;
    const after=projection.slot,beforeEnergy=core.effectiveEnergy(state,side,slot),afterEnergy=projection.energy;
    // A slot that already uses its best attack gains little from gratuitous
    // Energy. Preserve useful Energy for the next attacker when possible.
    const active=action.target==='active',hasAttack=attacks.length>0;
    let synergyBonus=0;
    if(handCard?.specialEnergy&&/^Holon Energy (?:FF|GL|WP)$/.test(handCard.name||'')){
      const conditions=handCard.deckMeta?.specialEnergyConditions||[];
      const triggers=conditions.filter(rule=>Number(slot.energy?.[rule.basicEnergy]||0)>0);
      const payoff=card?.deckMeta?.specialEnergyPayoffs?.includes('holon-energy');
      // This is a real Colorless attachment either way, but protect its
      // printed benefit: it belongs on an eligible Pokémon, especially a
      // Rayquaza / Castform whose attack changes when Holon Energy is present.
      if(card?.pokemonEx||card?.isEx)synergyBonus-=75;
      else if(payoff)synergyBonus+=110+triggers.length*25;
      else if(triggers.length)synergyBonus+=40*triggers.length;
      else synergyBonus-=35;
    }
    if(handCard?.name==='Double Colorless Energy')synergyBonus+=doubleColorlessValue(state,side,action)>0?doubleColorlessValue(state,side,action):-1000;
    if(handCard?.id==='ex12-82'){
      const eligible=card?.deckMeta?.specialEnergyPayoffs?.includes('react-energy');
      const current=(slot.specialEnergy||[]).filter(r=>r.cardId==='ex12-82').length;
      synergyBonus+=eligible?105-Math.min(2,current)*35:-20;
    }
    // Both formats pay printed attack costs through the same engine.
    // Pocket also needs to charge expensive attacks after a cheap move is ready.
    const liveAttacks=state.format==='classic'&&slot.cardId==='SNAP99-149'?attacks.map(a=>({...a,cost:core.attackCost(state,side,a,slot)})):attacks;
    const progress=Math.max(classicAttachmentProgress(liveAttacks,beforeEnergy,afterEnergy),visibleEvolutionProgress(projection.state,side,slot,after));
    // Repeated opponent disruption suggests charging a viable backup. Keep an
    // immediately useful attack and don't redirect into an unusable Bench.
    let denialPenalty=0;
    if(state.format==='classic'&&active){
      const losses=(slot.cpuDenialTurns||[]).filter(t=>state.turnNumber-t<=6).length;
      const immediate=attacks.some(a=>effects.canPayCost(afterEnergy,a.cost)&&Number(a.damage||0)>0);
      if(losses>=2&&!immediate&&progress>0){
        const backup=s.bench.some(p=>{
          const alternative=attachmentProjection(state,side,p,action,energyType,ref,handCard);if(!alternative)return false;
          const before=core.effectiveEnergy(state,side,p),end=alternative.energy;
          return Math.max(classicAttachmentProgress(data.cardById(p.cardId)?.attacks||[],before,end),visibleEvolutionProgress(alternative.state,side,p,alternative.slot))>0;
        });
        if(backup)denialPenalty=losses>=3?80:55;
      }
    }
    return progress+(active?15:5)-effects.totalEnergy(beforeEnergy)*2+(hasAttack?4:-10)+synergyBonus-denialPenalty;
  }
  // Audited fixed-type, one-unit acceleration. Unlike a manual attachment,
  // this spends the source specified by the ability, not the Energy Zone.
  function accelerationSpec(e){
    if(!e?.energyType&&e?.type!=='chooseTarget')return null;
    if(e.type==='sm7Rule'&&e.rule==='sm12HandAttach'&&e.basicOnly&&e.left===1&&!e.energyCardName)return {...e,from:'hand'};
    if((e.type==='sm7Rule'&&e.rule==='sm12DiscardAttach'&&e.left===1)||(e.type==='sm6Rule'&&e.rule==='discardAttach'&&!e.fromHand))return {...e,from:'discard'};
    if(e.type==='attachEnergyFromDiscard'&&e.amount===1&&['selfBench','selfPokemon','selfActive','self'].includes(e.target))return {...e,from:'discard'};
    if(e.type==='chooseTarget'&&e.target==='selfPokemon'&&e.effect?.type==='attachEnergy'&&e.effect.source==='hand'&&e.effect.amount===1&&e.effect.energyType)return {...e.effect,from:'hand'};
    return null;
  }
  function accelerationTargetScore(state,side,p,type){
    if(!p||!type)return -Infinity;
    const card=data.cardById(p.cardId),after={...p,energy:{...p.energy,[type]:Number(p.energy?.[type]||0)+1}};
    const before=core.effectiveEnergy(state,side,p),next=core.effectiveEnergy(state,side,after);
    const progress=Math.max(classicAttachmentProgress(card?.attacks||[],before,next),visibleEvolutionProgress(state,side,p,after));
    return progress;
  }
  function accelerationRecipients(state,side,action,spec){
    const b=state.sides[side],source=slotFor(b,action.target,action.benchIndex);
    let pool=action.effectTarget? [slotFor(b,action.effectTarget,action.effectBenchIndex)]:slots(b);
    return pool.filter(p=>p&&!p.gymEnergyLock&&(!spec.benchOnly&&spec.target!=='selfBench'||p!==b.active)&&(!spec.sourceSelf&&spec.target!=='self'||p===source)&&(spec.target!=='selfActive'||p===b.active)&&(!spec.targetType||effects.effectiveTypes(state,side,p,data.cardById).includes(spec.targetType))&&effects.matchesFilter(data.cardById(p.cardId),spec.targetFilter||spec.filter,p,state,data.cardById));
  }
  function accelerationValue(state,side,action,spec){
    if(!spec)return 0;
    const b=state.sides[side];
    if(spec.from==='hand'&&!b.hand.some(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&c.subtype===spec.energyType;}))return 0;
    return Math.max(0,...accelerationRecipients(state,side,action,spec).map(p=>accelerationTargetScore(state,side,p,spec.energyType)));
  }
  function accelerationChoice(state,side,legal){
    const p=state.pendingChoice,e=p?.effect,spec=accelerationSpec(e);
    if(!spec||p.originSide!==side||p.resume!=='ability'||!['sm12HandAttach','sm12DiscardAttach','discardAttach'].includes(e.rule))return null;
    const picks=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
    if(!picks.length)return null;
    if(p.kind==='pokemon'){
      const b=state.sides[side],type=e.energyTypeChosen||spec.energyType;
      const score=a=>{const target=slotFor(b,a.choiceTarget,a.choiceBenchIndex);return accelerationTargetScore(state,side,target,type)+(target===b.active?5:0)-effects.totalEnergy(core.effectiveEnergy(state,side,target))*2+Math.min(Number(e.heal||0),Number(target.damage||0));};
      return picks.sort((a,b)=>score(b)-score(a))[0];
    }
    if(p.kind==='handCard'&&spec.from==='hand')return picks.find(a=>{const c=data.cardById(a.choiceCardId);return c?.basicEnergy&&c.subtype===spec.energyType;})||null;
    if(p.kind==='option'&&spec.from==='discard'&&e.stage==='source')return picks.find(a=>e.types?.[a.choiceOption]===spec.energyType)||null;
    return null;
  }
  // Pocket generates Energy through explicit effects, not physical Energy cards.
  // Score the actual legal recipient, never infer a favourable coin result.
  function pocketAccelerationSpec(state,side,a){
    const b=state.sides[side],source=slotFor(b,a.target,a.benchIndex);
    let e=a.type==='ability'?abilityEffect(data.cardById(a.cardId),a.abilityIndex):a.type==='trainer'?data.cardById(a.cardId)?.effect:a.type==='attack'?data.cardById(a.attackCardId||b.active?.cardId)?.attacks?.[a.attackIndex]?.effect:null;
    const direct=e?.type==='attachEnergy'&&!e.source&&!e.condition;
    // Only the target ranking of these coin effects is deterministic.
    if(e?.type==='coinUntilTails')e=e.effect;
    else if(e?.type==='coinFlip'&&!e.tails)e=e.heads;
    if(e?.type!=='attachEnergy'||e.source||e.condition||!e.energyType||!Number.isInteger(e.amount)||e.amount<1||e.amount>3)return null;
    if(!['self','selfActive','selfBench','selfPokemon'].includes(e.target))return null;
    const target=e.target==='self'?(a.type==='ability'?source:b.active):e.target==='selfActive'?b.active:
      a.type==='trainer'?slotFor(b,a.target,a.benchIndex):a.effectTarget?slotFor(b,a.effectTarget,a.effectBenchIndex):a.type==='attack'&&a.target?slotFor(b,a.target,a.benchIndex):null;
    if(!target||!effects.matchesFilter(data.cardById(target.cardId),e.filter,target,state,data.cardById))return null;
    return {target,type:e.energyType,amount:e.amount,direct};
  }
  function pocketEnergyRecipientScore(state,side,p,type,amount=1){
    if(!p||!type)return -Infinity;
    // Score each actual unit against the updated hypothetical recipient, not
    // the first unit repeatedly. A completed cheap attack must not conceal
    // a more powerful attack or a visible evolution requirement.
    let slot=p,total=0;
    for(let i=0;i<amount;i++){
      total+=accelerationTargetScore(state,side,slot,type);
      slot={...slot,energy:{...slot.energy,[type]:Number(slot.energy?.[type]||0)+1}};
    }
    return total>0?total+(p===state.sides[side].active?5:0):0;
  }
  function pocketAccelerationChoice(state,side,legal){
    const pending=state.pendingChoice,e=pending?.effect;
    if(state.format!=='pocket'||state.phase!=='effectChoice'||pending?.originSide!==side||pending.kind!=='pokemon'||e?.type!=='distributeEnergy'||e.source!=='zone')return null;
    const type=e.remainingTypes?.[0];if(typeof type!=='string')return null;
    const b=state.sides[side],picks=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip&&['active','bench'].includes(a.choiceTarget));
    const score=a=>pocketEnergyRecipientScore(state,side,slotFor(b,a.choiceTarget,a.choiceBenchIndex),type);
    picks.sort((a,b)=>score(b)-score(a));
    // Never invent a recipient or skip a mandatory allocation. Re-score on
    // each actual menu, including distinct-target restrictions and real heads.
    return picks[0]||null;
  }
  function pocketPreferAcceleration(state,side,legal,selected){
    if(state.format!=='pocket'||state.phase!=='battle'||!selected)return selected;
    const value=a=>{const spec=pocketAccelerationSpec(state,side,a);return spec?pocketEnergyRecipientScore(state,side,spec.target,spec.type,spec.amount):-Infinity;};
    if(['attack','endTurn'].includes(selected.type)){
      // Only pure, non-turn-ending, once-per-turn generation is safe to move
      // before an attack. Do not advance Giratina's turn-ending sequence.
      const ready=legal.filter(a=>a.type==='ability'&&pocketAccelerationSpec(state,side,a)?.direct&&
        (data.cardById(a.cardId)?.abilities||[])[Number(a.abilityIndex||0)]?.oncePerTurn===true&&value(a)>0);
      ready.sort((a,b)=>value(b)-value(a));if(ready.length)return ready[0];
    }
    if(!pocketAccelerationSpec(state,side,selected))return selected;
    const variants=legal.filter(a=>a.type===selected.type&&a.cardId===selected.cardId&&a.handIndex===selected.handIndex&&a.attackIndex===selected.attackIndex&&a.attackCardId===selected.attackCardId&&a.sourceUid===selected.sourceUid&&a.abilityIndex===selected.abilityIndex&&
      (a.type!=='ability'||a.target===selected.target&&a.benchIndex===selected.benchIndex)&&pocketAccelerationSpec(state,side,a));
    variants.sort((a,b)=>value(b)-value(a));return variants.length&&value(variants[0])>value(selected)?variants[0]:selected;
  }
  // Classic trainers with no legal benefit should stay in the CPU hand. The
  // generic battle action list intentionally lets human players experiment;
  // CPU utility must not interpret every legal Trainer as useful.
  const attachedCount=slot=>slot?effects.totalEnergy(slot.energy)+(slot.specialEnergy||[]).length:0;
  // Evaluate Stadium cards as persistent board assets, not disposable Trainers.
  // Playing a different Stadium removes the one already in play. A generic
  // +2 Trainer bonus made Advanced/Expert repeatedly replace useful Stadiums.
  // Values are deliberately based only on the public board, not hidden decks.
  function stadiumUtility(state,side,card,ownerSide){
    if(!card)return 0;
    const mine=state.sides[side],foe=state.sides[foeOf(side)];
    const myActive=mine.active,theirActive=foe.active;
    const myDamage=Number(myActive?.damage||0),theirDamage=Number(theirActive?.damage||0);
    if(card.id==='SNAP99-whirlpool'){
      // Public board only: Whirlpool saves two Energy per unsuppressed Dragonite
      // attack, and enables the extra Prize even when its Power is suppressed.
      const benefit=(board,who)=>slots(board).reduce((n,p)=>p.cardId==='SNAP99-149'?n+(p===board.active?34:16)+(effects.abilitiesSuppressed(state,who,p,data.cardById)?0:(p===board.active?28:12)):n,0);
      return (ownerSide===side?9:-5)+benefit(mine,side)-benefit(foe,foeOf(side));
    }
    if(card.id==='neo3-61'){
      // Healing Field is symmetrical: both sides can heal. Protect it while
      // our damaged Active benefits; do not play it to heal only the opponent.
      return 6+Math.min(40,myDamage)*.8-Math.min(40,theirDamage)*.55;
    }
    if(card.id==='neo3-63'){
      const darkCount=ss=>slots(ss).filter(slot=>/Dark/.test(String(data.cardById(slot.cardId)?.name||''))).length;
      return (darkCount(mine)-darkCount(foe))*16;
    }
    if(card.id==='gym1-124')return (Math.max(0,foe.bench.filter(Boolean).length-2)-Math.max(0,mine.bench.filter(Boolean).length-2))*18;
    if(card.id==='neo1-97'){
      const colorless=slot=>data.cardById(slot?.cardId)?.types?.includes('Colorless');
      return (Number(colorless(theirActive))-Number(colorless(myActive)))*12;
    }
    if(card.id==='neo1-84')return 8; // Ecogym benefits both players.
    if(card.id==='ex11-94'){const compatible=ss=>slots(ss).filter(p=>data.cardById(p.cardId)?.deltaSpecies&&Object.values(p.energy||{}).some(n=>Number(n)>0)).length;return 9+12*(compatible(mine)-compatible(foe));}
    if(card.id==='ex11-96'){const hasDelta=ss=>slots(ss).some(p=>data.cardById(p.cardId)?.deltaSpecies);return (hasDelta(mine)?18:0)-(hasDelta(foe)?8:0);}
    // Other Gym cards have situational rules. Keep a Stadium in play rather
    // than cycling through these blindly; replacement requires an advantage.
    return ownerSide===side?9:-5;
  }
  function stadiumWorthPlaying(state,side,card){
    if(!card)return false;
    const current=state.stadium,previous=current?data.cardById(current.cardId):null;
    if(card.id==='SNAP99-whirlpool'&&[current,state.snap99SecondStadium].some(s=>s?.cardId===card.id))return false;
    const nextScore=stadiumUtility(state,side,card,side);
    if(!current)return nextScore>=8;
    const previousScore=stadiumUtility(state,side,previous,current.ownerSide);
    // A Stadium already owned by this CPU should not be swapped for an
    // equivalent card. An opponent-owned one may warrant an earlier counter.
    return nextScore-previousScore>=(current.ownerSide===side?10:5);
  }
  function worthwhileStadiumAction(state,side,action){
    if(action.type!=='stadiumAction')return false;
    if(action.cardId==='neo3-61')return Number(state.sides[side]?.active?.damage||0)>0;
    // Other Stadium abilities have their own legal-effect checks. Do not
    // invoke them blindly when no measurable utility is available.
    return true;
  }
  function usefulClassicTool(state,side,action,card){
    const ss=state.sides[side];
    // Opponent-targeting Team Flare Tools have their own printed legality.
    if(String(action.target||'').startsWith('opponent'))return true;
    const slot=slotFor(ss,action.target,action.benchIndex),mon=data.cardById(slot?.cardId);
    if(!slot||!effects.usefulToolRecipient(card,mon))return false;
    if(card?.name==='Leafy Camo Poncho'&&!['VSTAR','VMAX'].includes(mon?.stage))return !!mon?.pokemonV&&[...ss.hand,...ss.deck].some(ref=>{const c=data.cardById(ref.cardId);return ['VSTAR','VMAX'].includes(c?.stage)&&c.evolvesFrom===mon.name;});
    if(effects.spiritLinkSpecies(card)){
      // It is reasonable to reserve a matching Link for a future Mega in
      // our own deck, but never spend it on a different species or on an
      // already evolved Mega. This is deck composition, not deck order.
      if(effects.toolEffectsSuppressed(state,data.cardById,slot))return false;
      if([slot.tool,...(slot.extraTools||[])].some(r=>effects.spiritLinkSpecies(data.cardById(r?.cardId))===effects.spiritLinkSpecies(card)))return false;
      return [...ss.hand,...ss.deck].some(r=>effects.spiritLinkEvolution(card,data.cardById(r.cardId)));
    }
    if(/ium Z: /.test(card.name||'')&&(ss.sm11GxLocked||ss.gxAttackUsed&&!(ss.sm12WaterGxTurn===state.turnNumber&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Water'))))return false;
    // Never attach an HP-reducing Tool if the attachment itself would KO us.
    if(card.name==='Island Challenge Amulet'&&core.maxHp(state,side,slot)-Number(slot.damage||0)<=100)return false;
    return true;
  }
  // Thorton must improve an existing Basic rather than blindly replace it.
  function thortonGain(state,side,p,ref){
    const before=data.cardById(p?.cardId),after=data.cardById(ref?.cardId);
    if(before?.kind!=='pokemon'||before.stage!=='Basic'||p.stack?.length!==1||after?.kind!=='pokemon'||after.stage!=='Basic'||!after.battleEnabled||after.id===before.id||after.id==='swsh4-66')return -Infinity;
    const next={...p,cardId:after.id,stack:[after.id]},hp=core.maxHp(state,side,next),oldHp=core.maxHp(state,side,p);
    if(hp<=Number(p.damage||0))return -Infinity;
    const power=(slot,c)=>Math.max(0,...(c.attacks||[]).map(a=>Number(a.damage||0)*.6-deficit(slot,a,state,side)*25));
    return (hp-oldHp)*.35+power(next,after)-power(p,before)-Math.max(0,Number(after.prizeCards||1)-Number(before.prizeCards||1))*18;
  }
  function usefulClassicTrainer(state,side,action){
    const card=data.cardById(action.cardId),s=state.sides[side],foe=state.sides[foeOf(side)];
    if(!card)return false;
    if(card.id==='cel25c-15_A2')return !state.cel25cOpenPrizes&&(s.prizes.some(r=>!r.faceUp)||foe.prizes.some(r=>!r.faceUp));
    if(action.swsh4Substitution)return s.deck.length>0;
    if(card.id==='SNAP99-todd')return s.deck.length>0&&foe.bench.some(Boolean)&&s.hand.length<=Number(s.handLimit||8);
    if(card.id==='SNAP99-camera')return slots(s).some(p=>s.deck.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.name===data.cardById(p.cardId)?.name));
    if(card.id==='SNAP99-oaks-getaway'){
      const p=action.target==='active'?s.active:s.bench.find(q=>Number(q.benchSlot)===Number(action.benchIndex));
      if(!p)return false;
      // Classic has no automatic deck-out loss. Do not sacrifice a healthy
      // board merely because the draw deck is empty.
      const hp=core.maxHp(state,side,p),damage=Number(p.damage||0);
      return damage>=Math.max(30,hp-40)&&(p===s.active||attachedCount(p)<=1);
    }
    if(card.effect?.type==='redistributeEnergy'&&card.effect.toActive)return !!s.active&&s.bench.some(p=>attachedCount(p)>0);
    if(card.effect?.rule==='swsh12QuadStone'){
      const total=slots(s).filter(p=>!effects.healingIsBlocked(state,p,data.cardById)).reduce((n,p)=>n+Number(p.damage||0),0);
      const four=s.hand.filter(r=>r.cardId==='swsh12-163').length>=4;
      if(action.effectSelection==='four')return total>=40;
      return !!s.active&&!effects.healingIsBlocked(state,s.active,data.cardById)&&Number(s.active.damage||0)>0&&!(four&&total>=40);
    }
    if(card.effect?.rule==='swsh11Thorton')return s.discard.some(ref=>slots(s).some(p=>thortonGain(state,side,p,ref)>15));
    if(card.effect?.rule==='swsh10Grant')return effects.effectiveTypes(state,side,s.active,data.cardById).includes('Fighting');
    if(card.trainerType==='Tool'&&!usefulClassicTool(state,side,action,card))return false;
    if(card.effect?.rule==='swsh2ToolScrapper')return slots(foe).some(p=>p.tool||p.extraTools?.length);
    if(card.effect?.rule==='swsh2ScoopNet')return slots(s).some(p=>{const c=data.cardById(p.cardId);return !c?.pokemonV&&!c?.pokemonGX&&(p!==s.active||s.bench.length)&&Number(p.damage||0)>=Math.max(40,core.maxHp(state,side,p)-40)&&attachedCount(p)<=1;});
    if(card.id==='sm11-186')return s.hand.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.attacks?.length);
    if((card.trainerType==='Stadium'||card.trainerSubtype==='Stadium'))return stadiumWorthPlaying(state,side,card);
    if(card.id==='neo3-64')return (s.discard||[]).some(ref=>{const c=data.cardById(ref.cardId);return c?.kind==='trainer'||c?.kind==='pokemon';});
    if(card.id==='ex11-91')return Object.values(s.energyDiscard||{}).some(n=>Number(n)>0)||(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.kind==='pokemon'||data.cardById(ref.cardId)?.basicEnergy);
    if(card.id==='ex11-92')return (s.deck||[]).length>0&&s.hand.length<8;
    if(card.id==='ex11-95')return s.deck.some(ref=>{const c=data.cardById(ref.cardId);return c?.kind==='energy'&&c.subtype==='Metal'||c?.deltaSpecies;});
    if(card.id==='ex11-97')return foe.hand.length>s.hand.length;
    if(card.id==='ex11-98')return [...s.deck,...s.discard].some(ref=>data.cardById(ref.cardId)?.name?.startsWith('Holon ')&&data.cardById(ref.cardId)?.trainerType==='Supporter');
    if(card.id==='ex11-100')return slots(s).length>1;
    if(card.name==='Super Energy Removal')return slots(s).some(x=>attachedCount(x)>0)&&slots(foe).some(x=>attachedCount(x)>=2);
    if(card.name==='Energy Removal')return slots(foe).some(x=>attachedCount(x)>0);
    if(card.name==='Energy Retrieval')return Object.values(s.energyDiscard||{}).some(n=>Number(n)>0)||(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.basicEnergy);
    if(card.name==='Pokémon Center')return slots(s).some(x=>Number(x.damage||0)>0);
    if(['Potion','Super Potion','ex10-95'].includes(card.name)||card.id==='ex10-95')return slots(s).some(x=>Number(x.damage||0)>0);
    if(['Full Heal','Double Full Heal'].includes(card.name))return slots(s).some(x=>Object.values(x.conditions||{}).some(Boolean));
    if(card.name==='Recycle')return (s.discard||[]).length>0;
    if(card.name==='Pokédex')return (s.deck||[]).length>1;
    if(card.id==='ex10-81')return Object.values(s.energyDiscard||{}).some(n=>Number(n)>0)||(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.basicEnergy);
    if(card.id==='ex10-94'||card.name==='Energy Search')return (s.energySupply||[]).length>0||(s.deck||[]).some(ref=>data.cardById(ref.cardId)?.basicEnergy);
    if(card.id==='ex10-86')return (s.deck||[]).length>0;
    // Do not burn a draw-only Supporter after the draw deck has emptied.
    if(card.trainerType==='Supporter'&&/^Draw (?:a card|cards|\d+ cards)/i.test(String(card.text||'').trim()))return (s.deck||[]).length>0;
    return true;
  }
  // Damage must be scored *after* Weakness/Resistance; a 30-damage Fighting
  // Wing Attack against Fossil Aerodactyl is actually zero damage.
  function matchupDamage(state,side,slot,attack,attackIndex,attackCardId){
    const foeSide=foeOf(side),target=state.sides[foeSide]?.active;
    if(!slot||!target||!attack)return 0;
    const active=state.sides[side].active===slot;
    let raw=active?Number(core.attackDamagePreview(state,side,attackIndex,attackCardId,false)?.damage||0):Number(attack.damage||0);
    const zoneSpec=state.format==='classic'&&effects.zoneSampleSpec(attack);
    if(zoneSpec)raw=effects.zoneSampleBounds(state,side,zoneSpec).expected;
    const matchupType=state.format==='classic'&&attack.effect?.type==='snap99SpitUp'&&[state.stadium,state.snap99SecondStadium].some(r=>r&&data.cardById(r.cardId)?.name==='Reflecting Pool')?'Water':null;
    return effects.attackDamageWithState(state,side,slot,foeSide,target,Math.max(0,raw),data.cardById,false,true,false,null,false,matchupType);
  }
  function sv5TricolorEstimate(state,side,target,n){
    const foe=foeOf(side),source=state.sides[side].active;if(!target||!source||n<=0||effects.attackIsPrevented(state,foe,target,source,data.cardById))return 0;
    // Benched damage does not apply Weakness or Resistance. Use a copy for
    // active damage estimates because certain defensive abilities roll coins.
    const view=clone(state),attacker=view.sides[side].active,enemy=view.sides[foe],defender=target===state.sides[foe].active?enemy.active:enemy.bench.find(p=>p.uid===target.uid);
    const raw=defender===enemy.active?effects.attackDamageWithState(view,side,attacker,foe,defender,60*n,data.cardById):60*n;
    return Math.max(0,raw-effects.modifierAmount(view,foe,defender,'damageReduction',data.cardById,attacker));
  }
  function benchAttackValue(state,side,slot){
    const card=data.cardById(slot?.cardId);if(!card)return 0;
    const energy=core.effectiveEnergy(state,side,slot);
    return Math.max(0,...(card.attacks||[]).map((attack,index)=>effects.canPayCost(energy,attack.cost)?matchupDamage(state,side,slot,attack,index,card.id):0));
  }
  // Gym Heroes Lt. Surge's Electabuzz has a free recovery attack (Charge)
  // followed by Discharge, whose damage is "30×" rather than a fixed number.
  // Fixed-damage AI scores otherwise rate both as zero and keep taking the
  // first option, even after banking ten Lightning Energy. Prefer the actual
  // damage attack once charged, while allowing Charge to recover real Energy.
  function chargedCoinAttack(state,side,legal){
    if(state?.format!=='classic'||state?.phase!=='battle')return null;
    const ss=state.sides[side],slot=ss?.active,card=data.cardById(slot?.cardId);
    if(!card)return null;
    const findNested=(effect,type)=>effect?.type===type?effect:(Array.isArray(effect?.effects)?effect.effects.map(x=>findNested(x,type)).find(Boolean):null);
    for(const attackAction of legal.filter(a=>a.type==='attack')){
      const attack=data.cardById(attackAction.attackCardId||slot.cardId)?.attacks?.[attackAction.attackIndex];
      const flip=findNested(attack?.effect,'coinDamageByEnergy');
      if(!flip?.energyType||!flip?.amount)continue;
      const attached=Number(slot.energy?.[flip.energyType]||0);
      const expected=Math.max(0,attached)*Number(flip.amount)*0.5;
      const recovery=Number(ss.energyDiscard?.[flip.energyType]||0);
      // At one attached Energy, recover before attacking if a discarded
      // Energy is available. Otherwise an idle Charge changes nothing.
      if(attached>=2&&expected>=Number(flip.amount)||attached>=1&&recovery===0)return attackAction;
    }
    return null;
  }
  function usefulRetreatFromResistance(state,side,legal){
    if(state.format!=='classic'||state.phase!=='battle')return null;
    const attacks=legal.filter(a=>a.type==='attack'),retreats=legal.filter(a=>a.type==='retreat');
    if(!attacks.length||!retreats.length)return null;
    // Don't force a retreat from an attack that still has an important
    // effect (e.g. paralysis, healing or switching) despite zero damage.
    const harmless=attacks.every(a=>{
      const card=data.cardById(a.attackCardId||state.sides[side].active?.cardId),attack=card?.attacks?.[a.attackIndex];
      return attack&&!attack.effect&&matchupDamage(state,side,state.sides[side].active,attack,a.attackIndex,card.id)===0;
    });
    if(!harmless)return null;
    const candidates=retreats.map(a=>({action:a,score:benchAttackValue(state,side,slotFor(state.sides[side],'bench',a.benchIndex))})).filter(x=>x.score>0);
    candidates.sort((a,b)=>b.score-a.score);
    return candidates[0]?.action||null;
  }
  // A conversion expires this turn, so favour an immediate attack improvement.
  function converterGain(state,side,sourceUid,row){
    const b=state.sides[side],p=slots(b).find(x=>x.uid===row.targetUid);
    if(!p||p!==b.active||p.conditions?.sleep||p.conditions?.paralysis)return 0;
    const attacks=data.cardById(p.cardId)?.attacks||[];
    const quality=en=>Math.max(0,...attacks.filter(a=>effects.canPayCost(en,a.cost||'')).map(a=>1+Number(a.damage||0)));
    const before=quality(core.effectiveEnergy(state,side,p));
    const rec={turn:state.turnNumber,sourceUid,targetUid:p.uid,from:row.from,to:row.to};
    const preview={...state,sides:{...state.sides,[side]:{...b,neoEnergyConversions:[...(b.neoEnergyConversions||[]),rec]}}};
    return quality(core.effectiveEnergy(preview,side,p))-before;
  }
  function abilityEffect(card,index){return (card?.abilities?.length?card.abilities:[].concat(card?.ability||[]))[Number(index||0)]?.effect;}
  function dangerous(effect){return effect?.type==='discardSelf'||(Array.isArray(effect?.effects)&&effect.effects.some(dangerous));}
  function beginner(action,state,side){
    const source=slotFor(state.sides[side],action.target,action.benchIndex),card=data.cardById(action.cardId||source?.cardId);
    if(action.type==='effectChoice')return 980;
    if(action.type==='promote'||action.type==='setupActive')return 1000+Number(card?.hp||0);
    if(action.type==='setupBench')return 950;
    if(action.type==='setupTicket')return 1100;
    if(action.type==='setupFlip'||action.type==='setupContinue')return 1000;
    if(action.type==='setupReady')return 1;
    if(action.type==='evolve')return 900;
    if(action.type==='abilityDiscard'&&['swsh12-140','swsh12-187'].includes(action.cardId))return 30+30*Math.min(4,state.sides[side].discard.filter(r=>data.cardById(r.cardId)?.basicEnergy).length+Object.values(state.sides[side].energyDiscard||{}).reduce((n,v)=>n+Number(v||0),0));
    if(action.type==='swsh8Pitch'||action.type==='sm11ElectricSwamp'||action.type==='sm8HandAbility'||action.type==='abilityDiscard'&&['sm8-97','smp-SM151','swsh9-37','swsh11-66'].includes(action.cardId))return 800;
    if(action.type==='bw10DiscardAbility'&&['bw9-4','bw10-102'].includes(action.cardId))return 690;
    if(action.type==='ability'&&card?.id==='bw9-56')return -100; // optional self-KO: do not blindly sacrifice
    if(action.type==='ability')return dangerous(abilityEffect(card,action.abilityIndex))?-100:800;
    if(action.type==='swsh10GrantRecover')return 690;
    if(action.type==='trainer')return !action.swsh4Substitution&&dangerous(card?.effect)?-100:700;
    if(action.type==='stadiumAction'){if(card?.effect?.endTurnIfHealed)return 10;return worthwhileStadiumAction(state,side,action)?850:-100;}
    if(action.type==='vUnionBench')return 850;
    if(action.type==='bench'||action.type==='legendBench')return action.type==='legendBench'?720:600;
    if(action.type==='attach'||action.type==='attachSpecial')return 400+attachScore(action,state,side);
    if(action.type==='attack'){
      const attack=data.cardById(action.attackCardId||state.sides[side].active.cardId)?.attacks[action.attackIndex];
      if(action.sourceUid){const source=slots(state.sides[side]).find(p=>p.uid===action.sourceUid),target=state.sides[foeOf(side)].active;const hit=source&&target&&!effects.attackIsPrevented(state,foeOf(side),target,source,data.cardById)?Math.max(0,matchupDamage(state,side,source,attack,action.attackIndex,action.attackCardId)-effects.modifierAmount(state,foeOf(side),target,'damageReduction',data.cardById)):0;return 200+hit+(target&&hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)?100:0);}
      if(attack?.effect?.source==='dragonDiscard'){
        const copied=data.cardById(action.choiceCardId)?.attacks?.[action.choiceAttackIndex];
        return copied?200+Number(copied.damage||0):1;
      }
      // Explosive Jet has no printed fixed damage: score its explicitly chosen
      // discard amount rather than treating every option as a zero-damage hit.
      const fireCount=/^count:(\d+)$/.exec(String(action.effectSelection||''));
      let damage=attack?.effect?.rule==='xy5:explosiveJet'&&fireCount?Number(fireCount[1])*50:Number(attack?.damage||0);
      if(attack?.effect?.rule==='sv5TricolorPump'){
        const me=state.sides[side],enemy=state.sides[foeOf(side)],target=slotFor(enemy,action.target==='opponentBench'?'bench':'active',action.benchIndex),remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity;
        const count=Math.min(3,me.hand.filter(r=>data.cardById(r.cardId)?.kind==='energy').length),hit=n=>sv5TricolorEstimate(state,side,target,n);
        const scores=Array.from({length:count+1},(_,n)=>200+Math.min(hit(n),remaining)-3*n+(hit(n)>=remaining?100:0));return Math.max(...scores);
      }
      if(attack?.effect?.rule==='swsh4GulpMissile'){
        const n=String(action.effectSelection||'').split(',').filter(Boolean).length,target=state.sides[foeOf(side)].active;
        const remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity;
        const hit=target?effects.attackDamageWithState(state,side,state.sides[side].active,foeOf(side),target,60*n,data.cardById):0;
        return 200+Math.min(hit,remaining)-n*2+(hit>=remaining?100:0);
      }
      if(attack?.name==='Ball Juggling'&&attack?.effect?.type==='chooseDiscardForBonus'){
        const n=String(action.effectSelection||'').split(',').filter(Boolean).length,target=state.sides[foeOf(side)].active;
        const remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity;
        const hit=target?effects.attackDamageWithState(state,side,state.sides[side].active,foeOf(side),target,10+40*n,data.cardById):0;
        return 200+Math.min(hit,remaining)-n*2+(hit>=remaining?100:0);
      }
      if(attack?.effect?.rule==='swsh11DestructiveFinish'){
        const board=state.sides[side],foe=foeOf(side),target=state.sides[foe].active,deck=board.deck,n=deck.filter(r=>data.cardById(r.cardId)?.kind==='energy').length;
        const base=60+30*Math.max(0,n-(deck.length?n/deck.length:0)),hit=target&&!effects.attackIsPrevented(state,foe,target,board.active,data.cardById)?Math.max(0,effects.attackDamageWithState(state,side,board.active,foe,target,base,data.cardById)-effects.modifierAmount(state,foe,target,'damageReduction',data.cardById)):0;
        const remaining=target?core.maxHp(state,foe,target)-Number(target.damage||0):Infinity,prizes=Number(data.cardById(target?.cardId)?.prizeCards||1),winning=hit>=remaining&&board.prizes.length<=prizes;
        return 200+Math.min(remaining,hit)+(winning?350:hit>=remaining?70:0)-(winning?0:Math.min(160,Math.max(0,deck.length-1)*12));
      }
      if(attack?.effect?.rule==='swsh11Lariat'){
        const target=state.sides[foeOf(side)].active,me=state.sides[side].active,remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity,boost=action.effectSelection==='boost',hit=target?effects.attackDamageWithState(state,side,me,foeOf(side),target,boost?200:100,data.cardById):0;
        return 200+Math.min(remaining,hit)+(hit>=remaining?100:0)-(boost?50:0);
      }
      if(attack?.effect?.rule==='swsh11GeoCannon'){
        const me=state.sides[side];
        damage=50+(me.energySupply?.length?50:0);
      }
      if(attack?.effect?.rule==='swsh11ScrapShort')damage=40+40*state.sides[side].discard.filter(r=>data.cardById(r.cardId)?.trainerType==='Tool').length;
      if(['swsh11MaxFrost','swsh11FloeReturn'].includes(attack?.effect?.rule)){const me=state.sides[side],pool=attack.effect.rule==='swsh11MaxFrost'?[me.active]:slots(me);damage=Number(attack.damage||0)+(attack.effect.rule==='swsh11MaxFrost'?50:40)*pool.reduce((n,p)=>n+Number(p.energy?.Water||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Water',p,data.cardById,state)).length,0);}
      if(attack?.effect?.rule==='swsh11UpstreamSpirits'){const me=state.sides[side];damage=20*(Object.values(me.energyDiscard||{}).reduce((n,v)=>n+Number(v||0),0)+me.discard.filter(r=>data.cardById(r.cardId)?.basicEnergy).length);}
      if(attack?.effect?.rule==='swsh8Multishot'){const p=state.sides[side].active;damage=30*(Number(p.energy?.Water||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Water',p,data.cardById,state)).length);}
      if(attack?.effect?.rule==='swsh8Spiral'){const p=state.sides[side].active,target=state.sides[foeOf(side)].active,remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity,hit=n=>target?effects.attackDamageWithState(state,side,p,foeOf(side),target,n,data.cardById):0;const returning=action.effectSelection&&action.effectSelection!=='keep',dealt=hit(returning?140:70);return 200+Math.min(remaining,dealt)+(dealt>=remaining?100:0)-(returning?20:0);}
      if(attack?.effect?.rule==='czPsyPurge')damage=90*Math.min(3,slots(state.sides[side]).reduce((n,p)=>n+Number(p.energy?.Psychic||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Psychic',p,data.cardById,state)).length,0));
      if(['wpBurningFire','me2InfernoX','swsh7ExtremeFreeze','swsh9DynamicSpark'].includes(attack?.effect?.rule)){const t=['wpBurningFire','me2InfernoX'].includes(attack.effect.rule)?'Fire':attack.effect.rule==='swsh9DynamicSpark'?'Lightning':'Water';damage=(attack.effect.rule==='wpBurningFire'?10:0)+(attack.effect.rule==='wpBurningFire'?10:attack.effect.rule==='me2InfernoX'?90:60)*slots(state.sides[side]).reduce((n,p)=>n+Number(p.energy?.[t]||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,t,p,data.cardById,state)).length,0);}
      if(attack?.effect?.rule==='swsh7YogaLoop'){const foe=state.sides[foeOf(side)],p=action.target==='opponentBench'?slotFor(foe,'bench',action.benchIndex):foe.active;return p&&core.maxHp(state,foeOf(side),p)-Number(p.damage||0)<=20?430:10;}
      if(attack?.effect?.rule==='swsh7LivePainting')damage=30+30*String(action.effectSelection||'').split(',').filter(Boolean).length;
      if(attack?.effect?.rule==='swsh7JudgmentSurge')damage=40*Number(state.sides[foeOf(side)].prizesTaken||0);
      if(attack?.effect?.rule==='swsh7ElectronCrush'){
        const target=state.sides[foeOf(side)].active,me=state.sides[side].active,remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity,hit=n=>target?effects.attackDamageWithState(state,side,me,foeOf(side),target,n,data.cardById):0;
        if(action.effectSelection)return 200+Math.min(remaining,hit(220))-35+(hit(220)>=remaining&&hit(100)<remaining?100:0);return 200+Math.min(remaining,hit(100))+(hit(100)>=remaining?100:0);
      }
      if(attack?.effect?.rule==='swsh6Tentacles')damage=40*state.sides[side].hand.filter(r=>data.cardById(r.cardId)?.rapidStrike).length;
      if(['swsh7SpiralBurst','swsh7MaxBurst'].includes(attack?.effect?.rule)){const p=state.sides[side].active;damage=20+80*Math.min(attack.effect.rule==='swsh7SpiralBurst'?2:Infinity,Math.max(Number(p.energy?.Fire||0),Number(p.energy?.Lightning||0)));}
      if(attack?.effect?.rule==='swsh6MaxLance')damage=Number(attack.damage||0)+120*Math.min(2,attachedCount(state.sides[side].active));
      if(attack?.effect?.rule==='swsh6RepeatedStrike')damage=120+30*slots(state.sides[side]).reduce((n,p)=>n+attachedCount(p),0);
      if(attack?.effect?.rule==='swsh4FlyingFury')damage=Number(attack.damage||0)+40*slots(state.sides[side]).reduce((n,p)=>n+(p.tool?1:0)+(p.extraTools||[]).length,0);
      if(attack?.effect?.rule==='swsh35Whisk')damage=60*slots(state.sides[side]).reduce((n,p)=>n+attachedCount(p),0);
      if(attack?.name==='Psyshield Bash'&&['swsh10-134','swsh10-180'].includes(action.attackCardId||state.sides[side].active.cardId))damage=40*effects.totalEnergy(core.effectiveEnergy(state,side,state.sides[side].active));
      if(attack?.effect?.rule==='swsh10HoneyRush')damage=60*Number(action.effectSelection||0);
      if(attack?.effect?.rule==='swsh2MiningRush')damage=30*Number(action.effectSelection||0);
      if(attack?.effect?.rule==='swsh2SpiralJet'&&!action.effectSelection)damage=0;
      if((action.attackCardId||state.sides[side].active.cardId)==='xy7-49'&&attack?.name==='Iron Cannon'){
        // Don't throw away all attached Metal for an unnecessary +80; do
        // choose the discard when it actually secures a knockout.
        const target=state.sides[foeOf(side)].active;
        const remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):Infinity;
        if(action.effectSelection==='discard')return 200+(remaining>80&&remaining<=160?220:20);
        damage=80;
      }
      return 200+damage;
    }
    if(action.type==='retreat')return -10;
    return 0;
  }
  // Search never sees a hidden identity or the live RNG stream. Public counts remain
  // available for hand disruption; only our own hand and public zones retain identities.
  function publicPosition(state,side){
    const masked=count=>Array.from({length:count},(_,i)=>({uid:'unknown-'+i,cardId:'BASIC-POKE-BALL'}));
    const view={...state,rngState:123456789,log:[],sides:{}};
    delete view.playerDeck;delete view.opponentDeck;delete view.deckMetadata;
    for(const id of ['player','opponent']){const s=state.sides[id];view.sides[id]={...s,deck:masked(s.deck.length),hand:id===side?s.hand:masked(s.hand.length),...(state.format==='classic'?{prizes:s.prizes.map((r,i)=>r.faceUp===true?r:{uid:'unknown-prize-'+id+'-'+i,cardId:'BASIC-POKE-BALL'})}:{})};}
    return clone(view);
  }
  // A human-side CPU pauses at the official manual Prize menu; the opponent
  // automatically claims its cards. Count only engine-awarded, outstanding
  // claims, capped by the actual number of remaining positions. Never inspect
  // card identities or assume an optional reward, a coin or a printed KO value.
  function pendingPrizeCredit(state,side){
    if(state.format!=='classic'||state.phase!=='effectChoice'||state.pendingChoice?.special!=='chooseClassicPrize')return 0;
    const count=(state.pendingPrizeClaims||[]).filter(q=>q.side===side).reduce((n,q)=>n+Math.max(0,Math.floor(Number(q.remaining)||0)),0);
    return Math.min(state.sides[side].prizes.length,count);
  }
  // Mirror the engine's target (including extra Prize requirements), but only
  // infer a certain Prize win when no opposing claim or simultaneous board
  // elimination can change the result. Other pending effects stay nonterminal.
  function pendingPrizeWinner(state){
    const target=Math.max(1,Number(state.rules?.prizeCount||5));
    for(const side of ['player','opponent']){
      const foe=foeOf(side),b=state.sides[side],enemy=state.sides[foe],credit=pendingPrizeCredit(state,side);
      if(credit>0&&slots(b).length&&slots(enemy).length&&!pendingPrizeCredit(state,foe)&&
         Number(b.prizesTaken||0)+credit>=target+Number(b.sm11ExtraPrizes||0)&&
         Number(enemy.prizesTaken||0)<target+Number(enemy.sm11ExtraPrizes||0))return side;
    }
    return null;
  }
  function sideValue(state,side,level){
    const s=state.sides[side];const progress=(Number(state.format==='classic'?s.prizesTaken:s.points)||0)+pendingPrizeCredit(state,side);let score=progress*(level>=2?700:350)+s.hand.length*4;
    for(const slot of slots(s)){
      const card=data.cardById(slot.cardId),hp=core.maxHp(state,side,slot),remaining=Math.max(0,hp-Number(slot.damage||0));
      const attacks=card.attacks||[],need=Math.min(...attacks.map(a=>deficit(slot,a,state,side)),99),power=Math.max(0,...attacks.filter(a=>deficit(slot,a,state,side)===0).map(a=>Number(a.damage||0)));
      const active=slot===s.active,points=Number(card.points||1);
      score+=remaining*.24+remaining/hp*12+Math.min(80,Number(card.hp||0))*.06;
      score+=Math.max(0,35-need*12)+(active?power*.3:power*.12);
      // Energy beyond attack needs has little value; extra Energy attacks are valued
      // through their actual engine result in the action search.
      const maxCost=Math.max(1,...attacks.map(a=>String(a.cost||'').length));
      score+=Math.min(effects.totalEnergy(core.effectiveEnergy(state,side,slot)),maxCost)*9;
      if(slot.tool){const tool=data.cardById(slot.tool.cardId);if(!tool||state.format!=='classic'||effects.usefulToolRecipient(tool,card))score+=8;}if(slot.attackGuard)score+=8;
      if(level>=2){score-=Object.keys(slot.conditions||{}).length*(active?14:2);score-=Number(slot.damage||0)/hp*points*(progress>=(state.format==='classic'?4:2)?24:10);}
      if(!active)score+=6;
    }
    if(level>=2)score+=Math.min(30,(state.modifiers||[]).filter(m=>m.ownerSide===side).reduce((n,m)=>n+Number(m.amount||0),0));
    return score;
  }
  function value(state,side,level){
    if(state.phase==='finished')return state.winner===side?1000000:state.winner===foeOf(side)?-1000000:0;
    const pendingWinner=pendingPrizeWinner(state);
    if(pendingWinner)return pendingWinner===side?1000000:-1000000;
    return sideValue(state,side,level)-sideValue(state,foeOf(side),level)*(level>=2?1:.6);
  }
  // Deck searches operate on unknown order/composition in the projection. Value
  // their setup opportunity from public deck count and available Bench space.
  function searchOpportunity(effect,s){
    if(!effect)return 0;
    if(effect.type==='sequence')return effect.effects.reduce((n,e)=>n+searchOpportunity(e,s),0);
    if(['search','searchRandomBasic'].includes(effect.type)&&(!effect.source||effect.source==='deck'))return Math.min(s.deck.length,Number(effect.amount||1))*(s.bench.length===0?24:s.bench.length<3?16:6);
    return 0;
  }
  // The AI cannot see hidden deck order. This projected state replaces both
  // decks with anonymous cards. Certain *legal* actions (e.g. Gym Heroes Good
  // Manners searching for a Basic) therefore cannot be replayed on the
  // projection: the anonymous deck contains no searchable Basic Pokémon.
  // Those actions need a heuristic, not an exception that freezes the CPU.
  // Do not inspect the hidden real deck as a workaround.
  // Direct Basic deployment is invisible in the masked-deck projection.
  // Reward the opportunity (not guaranteed targets), especially with no backup.
  // No hidden deck inspection, no new legality rule and no print/era preference.
  function benchSetupAttackBonus(action,position,side){
    if(position.format!=='classic'||position.phase!=='battle'||action.type!=='attack')return 0;
    const board=position.sides[side],source=board.active;
    if(!source||action.sourceUid&&action.sourceUid!==source.uid)return 0;
    const attack=data.cardById(action.attackCardId||source.cardId)?.attacks?.[action.attackIndex],e=attack?.effect;
    if(e?.type!=='benchFromDeck'||e.filter?.kind!=='pokemon'||e.filter?.stage!=='Basic')return 0;
    const count=board.bench.filter(Boolean).length,space=Math.max(0,Number(board.benchLimit??3)-count);
    const n=Math.min(space,board.deck.length,Number(e.amount||0));
    if(n<=0||count>=2)return 0;
    // A guaranteed legal KO still dominates this modest positional bonus.
    return n*(count===0?24:10);
  }
  function actionBonus(action,position,side,level){
    let bonus=benchSetupAttackBonus(action,position,side);
    if(action.type==='attach'||action.type==='attachSpecial')bonus+=attachScore(action,position,side)*(position.format==='classic'?.30:.12);
    if(action.type==='evolve')bonus+=4;
    if(action.type==='trainer'){
      const card=data.cardById(action.cardId);
      if(card?.trainerType==='Stadium'||card?.trainerSubtype==='Stadium')bonus+=stadiumUtility(position,side,card,side)*.5;
      else bonus+=2+searchOpportunity(action.swsh4Substitution?{type:'draw',amount:3}:card?.effect,position.sides[side]);
    }
    if(action.type==='stadiumAction'&&action.cardId==='neo3-61'&&position.sides[side]?.active?.damage>0)bonus+=32;
    if(action.type==='ability'){const eff=abilityEffect(data.cardById(action.cardId),action.abilityIndex);bonus+=searchOpportunity(eff,position.sides[side]);if(eff?.rule==='swsh12SummoningStar')bonus+=35;if(eff?.rule==='swsh12PrimalTurbo')bonus+=20;}
    if(action.type==='endTurn')bonus-=4;
    if(action.type==='retreat')bonus-=level>=2?7:12;
    return bonus;
  }
  // Evaluation is an ACE SPEC risk decision, not a one-roll projected attack.
  // Sample only masked public positions and an independent, fixed seed bank.
  // Never pass the actual battle RNG or an opponent's hidden identities into
  // an Evaluation forecast, and never reuse a forecast as a committed result.
  const SNAP99_EVALUATION_SAMPLE_SEEDS=Object.freeze([0x2389bc51,0x8b44cc93,0xc1479ab3,0x51d82f6e,0x781a07c3,0xf9031e85,0x3eac72d9,0xa5cbe461]);
  function snap99EvaluationRemovalValue(view,side){
    const board=view.sides[side],slot=board.active,card=data.cardById(slot.cardId);
    const hp=Math.max(0,core.maxHp(view,side,slot)-Number(slot.damage||0));
    const readyPower=p=>Math.max(0,...(data.cardById(p.cardId)?.attacks||[]).filter(a=>deficit(p,a,view,side)===0).map(a=>Number(a.damage)||0));
    const backup=board.bench.filter(Boolean),backupPower=Math.max(0,...backup.map(readyPower));
    // Losing an already-damaged attacker with a ready backup is less costly
    // than losing a healthy, invested attacker with no useful replacement.
    return 22+hp*.28+investment(slot,'classic')*7+Math.max(0,readyPower(slot)-backupPower)*.35+
      (backupPower===0?18:0)+Math.max(0,data.CLASSIC.prizeValue(card)-1)*8;
  }
  function snap99EvaluationEstimate(state,side,action){
    if(state.format!=='classic'||state.phase!=='battle'||state.activeSide!==side||action?.cardId!=='SNAP99-evaluation')return null;
    const view=publicPosition(state,side),enemy=foeOf(side);
    for(const who of ['player','opponent']){
      const board=view.sides[who];
      if(!board.active||!board.bench.some(Boolean))return null;
      board.prizes=(board.prizes||[]).map((r,i)=>r.faceUp?r:{uid:'unknown-prize-'+who+'-'+i,cardId:'BASIC-POKE-BALL'});
    }
    // Use the normal paid Supporter route on each disposable public clone.
    // This includes payment, current turn history, and Trainer prevention.
    let wins=0,losses=0,ties=0,prevented=0,margin=0;
    try{
      const ownCost=snap99EvaluationRemovalValue(view,side),enemyCost=snap99EvaluationRemovalValue(view,enemy);
      for(const seed of SNAP99_EVALUATION_SAMPLE_SEEDS){
        const sample=clone(view);sample.rngState=seed;
        core.applyAction(sample,side,action);
        const result=sample.snap99EvaluationLast;
        if(!result||result.turn!==sample.turnNumber||result.playedBy!==side){prevented++;continue;}
        if(result.loser===enemy)wins++;else if(result.loser===side)losses++;else ties++;
        margin+=result.reports[side].provisionalTotal-result.reports[enemy].provisionalTotal;
      }
      const samples=SNAP99_EVALUATION_SAMPLE_SEEDS.length;
      return {samples,wins,losses,ties,prevented,winRate:wins/samples,lossRate:losses/samples,meanMargin:margin/samples,ownCost,enemyCost,
        utility:(wins*enemyCost-losses*ownCost)/samples-12};
    }catch(error){return null;} // incomplete or unsupported projection: decline, never guess.
  }
  function snap99EvaluationWorth(estimate,level){
    if(!estimate)return false;
    const minWin=[1,.875,.75,.625][level]??1,maxLoss=[0,.125,.25,.375][level]??0;
    return estimate.winRate>=minWin&&estimate.lossRate<=maxLoss&&estimate.utility>8;
  }
  function evaluate(position,action,side,level){
    if(action.type==='trainer'&&action.cardId==='SNAP99-evaluation'&&!action.swsh4Substitution){
      const estimate=snap99EvaluationEstimate(position,side,action);
      // No sampled board is returned to the ordinary two-ply search: it
      // would falsely treat one hypothetical winner as a certain outcome.
      return {action,score:snap99EvaluationWorth(estimate,level)?value(position,side,level)+estimate.utility:-Infinity,next:null,projectionUnavailable:true};
    }
    let next=null;
    try{
      next=clone(position);
      core.applyAction(next,side,action);
      return {action,score:value(next,side,level)+actionBonus(action,position,side,level),next};
    }catch(error){
      // Only the hypothetical branch failed. The original action was obtained
      // from legalActions on the real state, so it remains playable. Retain a
      // conservative score without an invalid follow-up state.
      return {action,score:value(position,side,level)+actionBonus(action,position,side,level),next:null,projectionUnavailable:true};
    }
  }
  // Sequence only known, legal actions. A pure draw power may disappear on
  // evolution (or after retreat if Active-only). A whole-hand reset can lose
  // an immediately useful evolution or physical Energy attachment. Do not
  // draw extra cards into a reset or force costly/turn-ending evolutions.
  function resetsOwnHand(e){
    if(!e)return false;
    if(e.type==='sequence')return (e.effects||[]).some(resetsOwnHand);
    return e.type==='handShuffle'&&e.side!=='opponent'&&e.draw!=='same'||
      e.type==='discardHand'&&e.side==='self'&&!e.filter&&Number(e.amount)>=999||
      e.type==='neoRule'&&e.rule==='bw3:n';
  }
  // Preserve an immediate deterministic KO when an ordinary Active evolution
  // would lose it. Use the same masked engine projection as the search, not
  // printed damage alone or a lucky simulated coin outcome. A pending prize
  // menu still counts; an unresolved attack target menu does not.
  function projectedKnockout(position,side,action,level){
    // Mask unrevealed Prize identities for this local projection, too.
    const masked=clone(position);
    for(const who of ['player','opponent'])masked.sides[who].prizes=(masked.sides[who].prizes||[]).map(r=>r.faceUp?r:{...r,cardId:'BASIC-POKE-BALL'});
    const r=evaluate(masked,action,side,level),next=r.next;
    if(!next)return 0;
    const log=(next.log||[]).slice((position.log||[]).length);
    if(log.some(e=>e.type==='coin'||e.type==='ko'&&e.side===side)||next.winner===foeOf(side))return 0;
    // The CPU auto-selects Prize positions with one RNG call each. Allow
    // precisely those calls, but not randomness in the actual attack.
    const rng={rngState:position.rngState};
    for(const e of log)if(e.type==='prize'&&e.side==='opponent')core.random(rng);
    if(next.rngState!==rng.rngState)return 0;
    const kos=log.filter(e=>e.type==='ko'&&e.side===foeOf(side));
    if(!kos.length)return 0;
    const awarded=kos.reduce((n,e)=>n+Math.max(0,Number(e.awarded)||0),0),enemy=next.sides[foeOf(side)];
    const remaining=position.format==='classic'?position.sides[side].prizes.length:Math.max(1,Number(position.rules?.winPoints||position.rules?.pointsToWin||3)-Number(position.sides[side].points||0));
    return next.winner===side||(!enemy.active&&!enemy.bench.some(Boolean))||awarded>0&&awarded>=remaining?1000:awarded;
  }
  // Expert fallback: only admit ordinary direct attacks whose damage does
  // not require a hidden card or an unresolved target selection. A public
  // masked engine transition must demonstrate the finish, not a printed
  // Prize-value estimate (extra Prize requirements and retaliation matter).
  function visibleFinishAttack(position,side,a,next){
    if(a.type!=='attack'||a.sourceUid)return false;
    const active=position.sides[side].active,c=data.cardById(active?.cardId),attack=c?.attacks?.[a.attackIndex],e=attack?.effect;
    if(!attack||active.snap99TransformCard||effects.isFossilDitto(active)||(a.attackCardId||a.cardId)!==active.cardId||
       (e&&!(e.type==='energyDamage'&&e.source==='self'&&e.all===true)))return false;
    if(!next)return false;
    const log=(next.log||[]).slice(position.log.length);
    if(!log.some(x=>x.type==='ko'&&x.side===foeOf(side))||log.some(x=>x.type==='coin'||x.type==='ko'&&x.side===side))return false;
    const rng={rngState:position.rngState};
    for(const x of log)if(x.type==='prize'&&x.side==='opponent')core.random(rng);
    if(rng.rngState!==next.rngState)return false;
    if(next.phase==='finished')return next.winner===side;
    if(next.phase!=='effectChoice'||next.pendingChoice?.special!=='chooseClassicPrize'||next.choiceSide!==side)return false;
    if(pendingPrizeWinner(next)===side)return true;
    // The player-side manual Prize menu may precede board-elimination
    // victory. An opposing claim or simultaneous loss is not a proof.
    return slots(next.sides[side]).length>0&&!slots(next.sides[foeOf(side)]).length&&
      !(next.pendingPrizeClaims||[]).some(x=>x.side===foeOf(side)&&x.remaining>0);
  }
  function visibleFinishSetup(a){
    if(a.type==='attach'||a.type==='attachSpecial')return true;
    if(a.type!=='trainer'||a.effectSelection||a.swsh4Substitution)return false;
    const c=data.cardById(a.cardId),e=c?.effect;
    return c?.name==='PlusPower'&&e?.type==='modifier'&&e.stat==='postWeaknessAttackDamage'&&e.amount===10&&a.target==='active'||
      ['Gust of Wind','Switch'].includes(c?.name)&&e?.type==='switch'&&e.side===(c.name==='Switch'?'self':'opponent')&&Object.keys(e).every(k=>['type','side'].includes(k));
  }
  // A small breadth-first proof of a finish (at most two setup actions).
  // No new speculative world, hidden draw, or unbounded follow-up search.
  function expertVisibleFinish(position,side,ranked){
    if(position.format!=='classic'||position.phase!=='battle'||position.activeSide!==side)return null;
    const b=position.sides[side],foe=position.sides[foeOf(side)];
    if(b.prizes.length>3&&foe.bench.length)return null;
    for(const r of ranked)if(visibleFinishAttack(position,side,r.action,r.next))return r.action;
    // Only explore Trainer combinations near match point or a possible
    // board wipe. A failed proof falls through to the existing policy.
    if(b.prizes.length>2&&foe.bench.length)return null;
    const ready=(from,to)=>deterministicStep(from,to)&&to.phase==='battle'&&to.activeSide===side&&to.turnNumber===from.turnNumber;
    const roots=ranked.filter(r=>visibleFinishSetup(r.action)&&ready(position,r.next)).slice(0,12);
    let work=0;const limit=36;
    function finishAt(s){
      for(const a of core.legalActions(s,side))if(a.type==='attack'){
        if(work>=limit)return false;work++;
        if(visibleFinishAttack(s,side,a,evaluate(s,a,side,3).next))return true;
      }
      return false;
    }
    for(const r of roots)if(finishAt(r.next))return r.action;
    for(const r of roots){
      if(work>=limit)break;
      for(const a of core.legalActions(r.next,side).filter(visibleFinishSetup)){
        if(work>=limit)break;work++;
        const n=evaluate(r.next,a,side,3).next;
        if(ready(r.next,n)&&finishAt(n))return r.action;
      }
    }
    return null;
  }
  function preserveClassicKnockout(state,side,legal,selected,position,level){
    if(state.format!=='classic'||state.phase!=='battle'||selected.type!=='evolve'||selected.target!=='active')return null;
    const c=data.cardById(selected.cardId);
    if(!['Stage 1','Stage 2'].includes(c?.stage)||c.isLevelX||c.breakEvolution||c.pokemonVMAX||c.pokemonVSTAR||c.pokemonMega||c.megaEvolution)return null;
    const attacks=legal.filter(a=>a.type==='attack').map(a=>({a,ko:projectedKnockout(position,side,a,level)})).filter(x=>x.ko>0).sort((a,b)=>b.ko-a.ko);
    if(!attacks.length)return null;
    const next=evaluate(position,selected,side,level).next;
    if(!next||next.phase!=='battle'||next.activeSide!==side||next.rngState!==position.rngState)return null;
    const after=Math.max(0,...core.legalActions(next,side).filter(a=>a.type==='attack').map(a=>projectedKnockout(next,side,a,level)));
    return attacks[0].ko>after?attacks[0].a:null;
  }
  // A search menu authorizes the listed cards, not hidden opponent cards or
  // future draws. Rank only ordinary Pokemon retrieval/bench placement.
  function ordinaryParent(parent,evo){
    const name=x=>String(x||'').replace(/[’]/g,"'").trim();
    return !!parent&&!!evo&&evo.battleEnabled&&evo.kind==='pokemon'&&
      !evo.isLevelX&&!evo.breakEvolution&&!evo.pokemonVMAX&&!evo.pokemonVSTAR&&!evo.pokemonMega&&!evo.megaEvolution&&
      !!evo.evolvesFrom&&name(evo.evolvesFrom)===name(parent.name)&&
      (parent.stage==='Basic'&&evo.stage==='Stage 1'||parent.stage==='Stage 1'&&evo.stage==='Stage 2');
  }
  function classicPokemonSearch(state,side,legal){
    const p=state.pendingChoice,e=p?.effect,board=state.sides[side];
    if(state.format!=='classic'||state.phase!=='effectChoice'||p?.originSide!==side||p.selectionSide&&p.selectionSide!==side||p.kind!=='deckCard'||p.special||
       !['searchChosen','benchFromDeck'].includes(e?.type)||e.source&&e.source!=='deck'||e.filter?.kind!=='pokemon')return null;
    const bench=e.type==='benchFromDeck',choices=legal.filter(a=>!a.choiceSkip&&Number.isInteger(a.choiceDeckIndex));
    if(!choices.length||choices.some(a=>data.cardById(a.choiceCardId)?.kind!=='pokemon'))return null;
    const hand=board.hand.map(r=>data.cardById(r.cardId));
    return choices.map(a=>({a,score:pokemonSearchValue(state,side,data.cardById(a.choiceCardId),hand,bench)})).sort((a,b)=>b.score-a.score)[0].a;
  }
  // Only score a card revealed by an actual legal choice, against the visible hand and field.
  function pokemonSearchValue(state,side,c,hand,bench=false){
    const board=state.sides[side];
    const field=slots(board),backups=board.bench.filter(Boolean).length;
    const name=c=>String(c?.name||'').replace(/[’]/g,"'").trim();
    const supply=new Set([board.energyType,...(state.format==='classic'?(board.energySupply||[]):[]),...(board.energyTypes||[]),...hand.filter(c=>c?.basicEnergy).map(c=>c.subtype)]);
    const attackPotential=c=>Math.max(0,...(c.attacks||[]).map(a=>{
      const cost=Array.isArray(a.cost)?a.cost.join(''):String(a.cost||'');
      return [...cost].every(k=>k==='C'||supply.has(effects.ENERGY_CODE[k]))?Math.max(0,Math.min(100,Number(a.damage)||0)*.22+16-cost.length*5):0;
    }));
    {
      const basic=c.stage==='Basic',copies=hand.filter(h=>name(h)===name(c)).length;
      let n=Math.min(25,Number(c.hp||0)*.12)+attackPotential(c)-copies*22;
      if(basic){
        n+=backups===0?65:backups===1?25:8;
        if(!bench&&hand.some(h=>h?.stage==='Basic'))n-=35;
        if(hand.some(h=>ordinaryParent(c,h)))n+=45;
        if(field.some(slot=>name(data.cardById(slot.cardId))===name(c)))n-=12;
      }else if(!bench){
        let best=-45;
        for(const slot of field){
          if(!ordinaryParent(data.cardById(slot.cardId),c))continue;
          const already=hand.some(h=>ordinaryParent(data.cardById(slot.cardId),h));
          const energy=core.effectiveEnergy(state,side,{...slot,cardId:c.id});
          const ready=(c.attacks||[]).some(at=>effects.canPayCost(energy,at.cost));
          best=Math.max(best,(already?5:75)+(ready?20:0)+(slot===board.active?5:0));
        }
        if(best<0&&hand.some(h=>ordinaryParent(h,c)))best=12;
        n+=best;
      }
      return n;
    }
  }
  // Pocket's printed random searches stay random. Rank only genuine own-card
  // menus, including the revealed top cards and the cards returned by May.
  function pocketPokemonSearch(state,side,legal){
    const p=state.pendingChoice,e=p?.effect,board=state.sides[side];
    if(state.format!=='pocket'||state.phase!=='effectChoice'||p?.originSide!==side||p.selectionSide&&p.selectionSide!==side||p.special||e?.random||e?.side==='opponent'||p.deckSide&&p.deckSide!==side)return null;
    const returning=p.kind==='handCard'&&e?.type==='shuffleChosenHand'&&e.filter?.kind==='pokemon';
    const top=p.kind==='topDeckCard'&&e?.type==='selectTopToHand';
    const search=p.kind==='deckCard'&&['searchChosen','benchFromDeck'].includes(e?.type)&&(!e.source||e.source==='deck')&&e.filter?.kind==='pokemon';
    if(!returning&&!top&&!search)return null;
    const choices=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip&&Number.isInteger(returning?a.choiceHandIndex:a.choiceDeckIndex));
    if(!choices.length)return null;
    const hand=board.hand.map(r=>data.cardById(r.cardId));
    const value=a=>{
      const c=data.cardById(a.choiceCardId);
      if(c?.kind==='pokemon')return pokemonSearchValue(state,side,c,returning?hand.filter((_,i)=>i!==a.choiceHandIndex):hand,e.type==='benchFromDeck');
      if(!top||c?.kind!=='trainer')return -100;
      // A revealed Trainer competes with Pokémon: prefer useful draw and
      // backup search, discount duplicates. Do not inspect the remaining deck.
      const eff=c.effect||{},copies=hand.filter(h=>h?.name===c.name).length;
      let n=20;
      if(eff.type==='draw')n+=Math.min(3,Number(eff.amount||1))*12;
      if(eff.type==='searchRandomBasic')n+=board.bench.length===0&&!hand.some(h=>h?.kind==='pokemon'&&h.stage==='Basic')?50:12;
      return n-copies*18;
    };
    if(!top&&choices.some(a=>data.cardById(a.choiceCardId)?.kind!=='pokemon'))return null;
    return choices.map(a=>({a,value:value(a)})).sort((a,b)=>returning?a.value-b.value:b.value-a.value)[0].a;
  }
  // Use the actual engine to compare deterministic KO opportunities after a
  // legal paid retreat. Do not speculate through random retreats or menus.
  function classicRetreatKnockout(state,side,legal,selected,position,level,format='classic'){
    if(state.format!==format||state.phase!=='battle'||!['retreat','attack','endTurn'].includes(selected.type))return null;
    const retreats=legal.filter(a=>a.type==='retreat');if(!retreats.length)return null;
    // Let the existing attachment policy finish charging before we abandon
    // an Active that may gain a better attack this turn.
    if(selected.type!=='retreat'&&legal.some(a=>a.type==='attach'||a.type==='attachSpecial'))return null;
    const bestAttack=view=>core.legalActions(view,side).filter(a=>a.type==='attack').map(a=>({a,ko:projectedKnockout(view,side,a,level)})).sort((a,b)=>b.ko-a.ko)[0];
    const stay=bestAttack(position),stayKo=stay?.ko||0;
    if(stayKo===1000)return selected.type==='retreat'?stay.a:null;
    const outcomes=[];
    for(const a of retreats){
      const next=evaluate(position,a,side,level).next;
      if(!next||next.phase!=='battle'||next.activeSide!==side||next.rngState!==position.rngState||next.log.some(e=>e.type==='coin'||e.type==='ko')||next.sides[side].active?.uid!==slotFor(position.sides[side],'bench',a.benchIndex)?.uid)continue;
      outcomes.push({a,ko:bestAttack(next)?.ko||0});
    }
    const best=outcomes.sort((a,b)=>b.ko-a.ko)[0];
    if(selected.type==='retreat'){
      const current=outcomes.find(x=>sameAction(x.a,selected));if(!current)return null;
      if(stayKo>current.ko&&stayKo>=(best?.ko||0))return stay.a;
      if(best?.ko>Math.max(stayKo,current.ko))return best.a;
    }else if(best?.ko>stayKo)return best.a;
    return null;
  }
  // Stage 40: forecast only already payable opposing attacks after a real,
  // deterministic turn transition. Unknown draws, attachments and choices are
  // not assumed; a zero result means no demonstrated KO, not immunity.
  function defensivePosition(state,side){
    const view=publicPosition(state,side);
    for(const who of ['player','opponent'])view.sides[who].prizes=(view.sides[who].prizes||[]).map(r=>r.faceUp?r:{...r,cardId:'BASIC-POKE-BALL'});
    return view;
  }
  function deterministicStep(view,next){
    return !!next&&next.rngState===view.rngState&&!(next.log||[]).slice(view.log.length).some(e=>e.type==='coin'||e.type==='ko');
  }
  function visibleReplyRisk(view,side,level,protectedUid){
    const foe=foeOf(side);let next=view;
    if(view.phase!=='battle')return null;
    if(view.activeSide===side){
      const end=core.legalActions(view,side).find(a=>a.type==='endTurn');
      if(!end)return null;
      next=evaluate(view,end,side,level).next;
      if(!deterministicStep(view,next))return null;
    }
    if(next.phase!=='battle'||next.activeSide!==foe)return null;
    let risk=0;
    for(const a of core.legalActions(next,foe).filter(a=>a.type==='attack')){
      const ko=projectedKnockout(next,foe,a,level);
      if(ko>0&&protectedUid){
        const reply=evaluate(next,a,foe,level).next;
        // A spread/snipe KO of the retreated attacker is not a successful pivot.
        if(!reply||!slots(reply.sides[side]).some(p=>p.uid===protectedUid))return null;
      }
      risk=Math.max(risk,ko);
    }
    return risk;
  }
  const plainSwitch=e=>e?.type==='switch'&&e.side!=='opponent'&&!e.source&&!e.afterSuccess;
  const ownSwitchMenu=(s,side)=>s.phase==='effectChoice'&&s.pendingChoice?.originSide===side&&(!s.pendingChoice.selectionSide||s.pendingChoice.selectionSide===side)&&s.pendingChoice.kind==='switchBench'&&!s.pendingChoice.special&&plainSwitch(s.pendingChoice.effect);
  function investment(slot,format='classic'){
    return attachedCount(slot)+Math.max(0,(slot?.stack?.length||1)-1)*2+(slot?.tool?1:0)+(slot?.extraTools?.length||0)+Math.max(0,(format==='classic'?data.CLASSIC.prizeValue(data.cardById(slot?.cardId)):Number(data.cardById(slot?.cardId)?.points||1))-1)*2;
  }
  function defensiveSwitchOutcome(view,side,next,baseline,level){
    if(!deterministicStep(view,next)||next.phase!=='battle'||next.activeSide!==side)return null;
    const old=view.sides[side].active,board=next.sides[side],saved=board.bench.find(p=>p?.uid===old?.uid),incoming=board.active;
    if(!saved||!incoming||incoming.uid===old.uid)return null;
    const risk=visibleReplyRisk(next,side,level,saved.uid);
    if(risk==null||risk===1000||risk>baseline)return null;
    const spent=Math.max(0,attachedCount(old)-attachedCount(saved));
    // A sacrificial pivot must preserve significantly more investment AND
    // never offer extra Prizes; do not throw away a developed backup.
    if(risk>0&&(investment(saved,view.format)<investment(incoming,view.format)+2||risk===baseline&&spent>1))return null;
    if(risk===baseline&&risk===0)return null;
    if(risk===baseline&&investment(saved,view.format)<=investment(incoming,view.format)+1)return null;
    return {risk,score:(baseline===1000?10000:baseline*100)-risk*100+Math.min(20,investment(saved,view.format)-investment(incoming,view.format))-spent*3};
  }
  function classicDefensiveSwitch(state,side,legal,selected,level,format='classic'){
    if(state.format!==format||state.phase!=='battle'||!['attack','endTurn','retreat','trainer'].includes(selected.type))return null;
    if(selected.type==='trainer'&&!plainSwitch(data.cardById(selected.cardId)?.effect))return null;
    if(legal.some(a=>a.type==='attach'||a.type==='attachSpecial'))return null;
    const candidates=legal.filter(a=>a.type==='retreat'||a.type==='trainer'&&plainSwitch(data.cardById(a.cardId)?.effect));
    if(!candidates.length||!state.sides[side].active||!state.sides[side].bench.some(Boolean))return null;
    const view=defensivePosition(state,side),baseline=visibleReplyRisk(view,side,level);
    if(!baseline)return null;
    // Preserve any certain immediate KO, and do not override an attack that
    // demonstrably reduces the threat (e.g. healing or paralysis).
    if(legal.some(a=>a.type==='attack'&&projectedKnockout(view,side,a,level)>0))return null;
    if(selected.type==='attack'){
      const after=evaluate(view,selected,side,level).next;
      if(!deterministicStep(view,after)||after.activeSide!==foeOf(side))return null;
      const risk=visibleReplyRisk(after,side,level);
      if(risk==null||risk<baseline)return null;
    }
    const routes=[];
    for(const a of candidates){
      const next=evaluate(view,a,side,level).next;
      if(!deterministicStep(view,next))continue;
      const outcomes=ownSwitchMenu(next,side)?core.legalActions(next,side).filter(x=>!x.choiceSkip&&x.choiceTarget==='bench').map(x=>evaluate(next,x,side,level).next):[next];
      for(const n of outcomes){const r=defensiveSwitchOutcome(view,side,n,baseline,level);if(r)routes.push({a,...r,score:r.score-(a.type==='trainer'?2:0)});}
    }
    return routes.sort((a,b)=>b.score-a.score)[0]?.a||null;
  }
  function classicDefensiveSwitchChoice(state,side,legal,level,format='classic'){
    if(state.format!==format||!ownSwitchMenu(state,side)||state.pendingChoice.resume!=='trainer')return null;
    const view=defensivePosition(state,side),outcomes=[];
    // The Trainer is already paid. Resolve the actual legal menu and prefer
    // an immediate KO first, then survival/low Prize exposure. Do not infer
    // a legal retreat or invent a target from card text.
    for(const a of legal.filter(x=>!x.choiceSkip&&x.choiceTarget==='bench')){
      const next=evaluate(view,a,side,level).next;
      if(!deterministicStep(view,next)||next.phase!=='battle'||next.activeSide!==side)continue;
      const ko=Math.max(0,...core.legalActions(next,side).filter(x=>x.type==='attack').map(x=>projectedKnockout(next,side,x,level)));
      const risk=visibleReplyRisk(next,side,level);
      if(risk==null)continue;
      const incoming=next.sides[side].active;
      outcomes.push({a,ko,risk,score:ko*10000-risk*100-Math.min(20,investment(incoming,view.format))});
    }
    if(!outcomes.length||!outcomes.some(x=>x.ko>0||x.risk>0))return null;
    return outcomes.sort((a,b)=>b.score-a.score)[0].a;
  }
  function classicSequenceBefore(state,side,legal,selected,position,level){
    if(state.format!=='classic'||state.phase!=='battle')return null;
    const board=state.sides[side];
    if(['evolve','retreat'].includes(selected.type)&&board.deck.length){
      const source=selected.type==='retreat'?board.active:slotFor(board,selected.target,selected.benchIndex);
      const before=legal.filter(a=>a.type==='ability'&&slotFor(board,a.target,a.benchIndex)===source).filter(a=>{
        const c=data.cardById(source?.cardId),power=(c?.abilities||[])[Number(a.abilityIndex||0)],e=abilityEffect(c,a.abilityIndex);
        return power?.oncePerTurn===true&&e?.type==='draw'&&e.side!=='opponent'&&Number(e.amount)>0&&Number(e.amount)<=board.deck.length&&
          (selected.type==='evolve'||power.activeOnly===true);
      });
      if(before.length)return before.sort((a,b)=>Number(abilityEffect(data.cardById(b.cardId),b.abilityIndex)?.amount||0)-Number(abilityEffect(data.cardById(a.cardId),a.abilityIndex)?.amount||0))[0];
    }
    if(selected.type!=='trainer'||selected.swsh4Substitution||!resetsOwnHand(data.cardById(selected.cardId)?.effect))return null;
    const base=value(position,side,level),hadAttack=legal.some(a=>a.type==='attack');
    const candidates=[];
    for(const a of legal){
      if(a.type==='evolve'){
        const c=data.cardById(a.cardId);
        // Restrict this guard to ordinary evolutions, not level-ups, Mega,
        // BREAK or special branches which may have extra costs/end the turn.
        if(!['Stage 1','Stage 2'].includes(c?.stage)||c.isLevelX||c.breakEvolution||c.pokemonVMAX||c.pokemonVSTAR||c.pokemonMega||c.megaEvolution)continue;
      }else if(a.type==='attachSpecial'){
        if(!data.cardById(a.cardId)?.basicEnergy||attachScore(a,state,side)<50)continue;
      }else continue;
      const r=evaluate(position,a,side,level),next=r.next;
      if(!next||next.phase!=='battle'||next.activeSide!==side||value(next,side,level)<=base)continue;
      // Never sacrifice a presently available attack merely to save a card.
      if(a.type==='evolve'&&a.target==='active'&&hadAttack&&!core.legalActions(next,side).some(x=>x.type==='attack'))continue;
      candidates.push(r);
    }
    return candidates.sort((a,b)=>b.score-a.score)[0]?.action||null;
  }
  // Pocket uses its own hand resets and point rules. As in Classic, only
  // reorder real legal actions; never speculate about the next hidden draw.
  function pocketSequenceBefore(state,side,legal,selected,position,level){
    if(state.format!=='pocket'||state.phase!=='battle'||!selected)return null;
    const board=state.sides[side];
    if(['evolve','retreat'].includes(selected.type)){
      const source=selected.type==='retreat'?board.active:slotFor(board,selected.target,selected.benchIndex);
      const options=legal.filter(a=>a.type==='ability'&&slotFor(board,a.target,a.benchIndex)===source).map(a=>{
        const power=data.cardById(a.cardId)?.abilities?.[Number(a.abilityIndex||0)],e=power?.effect;
        if(!power?.oncePerTurn||power.type!=='activated'||selected.type==='retreat'&&!power.activeOnly)return {a,score:0};
        const room=board.handLimit==null?Infinity:Number(board.handLimit)-board.hand.length;
        if(e?.type==='draw'&&!e.condition&&e.side!=='opponent'&&Number(e.amount)>0&&board.deck.length>=Number(e.amount)&&room>=Number(e.amount))return {a,score:20+Number(e.amount)};
        const spec=pocketAccelerationSpec(state,side,a);
        if(spec?.direct)return {a,score:pocketEnergyRecipientScore(state,side,spec.target,spec.type,spec.amount)};
        return {a,score:0};
      }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
      if(options.length)return options[0].a;
    }
    const reset=selected.type==='trainer'&&data.cardById(selected.cardId)?.effect;
    // Unlike Classic, Iono redraws the same number, but still removes the
    // known evolution in hand. Red Card and Mars reset only the opponent.
    if(reset?.type!=='handShuffle'||reset.side==='opponent'||board.hand.length<2)return null;
    const view=position||publicPosition(state,side),base=value(view,side,level),hadAttack=legal.some(a=>a.type==='attack');
    const candidates=[];
    for(const a of legal){
      if(a.type==='evolve'){
        const parent=slotFor(board,a.target,a.benchIndex),evo=data.cardById(a.cardId);
        if(!ordinaryParent(data.cardById(parent?.cardId),evo)||Number(evo.points||1)>2)continue;
      }else if(a.type==='bench'){
        // Save an actual backup, not every spare Basic or a full Bench.
        if(board.bench.some(Boolean)||data.cardById(a.cardId)?.stage!=='Basic')continue;
      }else continue;
      const r=evaluate(view,a,side,level),next=r.next;
      if(!deterministicStep(view,next)||next.phase!=='battle'||next.activeSide!==side||value(next,side,level)<=base)continue;
      if(a.type==='evolve'&&a.target==='active'&&hadAttack){
        const attacks=core.legalActions(next,side).filter(x=>x.type==='attack');
        if(!attacks.length)continue;
        // Preserve immediate certain point gains, using actual Pocket points.
        const gain=(v,x)=>{const n=evaluate(v,x,side,level).next;return n&&n.rngState===v.rngState&&!n.log.slice(v.log.length).some(e=>e.type==='coin'||e.type==='ko'&&e.side===side)?Math.max(0,Number(n.sides[side].points||0)-Number(v.sides[side].points||0)):0;};
        if(Math.max(0,...legal.filter(x=>x.type==='attack').map(x=>gain(view,x)))>Math.max(0,...attacks.map(x=>gain(next,x))))continue;
      }
      candidates.push(r);
    }
    return candidates.sort((a,b)=>b.score-a.score)[0]?.action||null;
  }
  function pocketSequenceSelection(state,side,legal,selected,position,level){
    const accelerated=pocketPreferAcceleration(state,side,legal,selected);
    if(state.format!=='pocket'||level!==3)return pocketSequenceBefore(state,side,legal,accelerated,position,level)||accelerated;
    const view=position||publicPosition(state,side);
    const offensive=classicRetreatKnockout(state,side,legal,accelerated,view,level,'pocket')||accelerated;
    const defensive=classicDefensiveSwitch(state,side,legal,offensive,level,'pocket')||offensive;
    return pocketSequenceBefore(state,side,legal,defensive,view,level)||defensive;
  }
  // Random Battle's difficulty describes the opponent roster, not its intelligence.
  // Raw engine fixtures, the human side and fixed Solo challenges retain explicit levels.
  function tacticalDifficulty(state,side,difficulty){
    const requested=String(difficulty||'Beginner');
    if(!DIFFICULTIES.includes(requested))throw new Error('Unknown AI difficulty: '+difficulty);
    return state?.format==='pocket'&&side==='opponent'&&state.opponentTacticalDifficulty==='Expert'?'Expert':requested;
  }
  // Phase 1 safety policy: move only from Bench to Active, and only when
  // improving a printed attack's payment. A chain cannot oscillate because
  // each successful transfer strictly increases the Active's attachment count.
  // Full strategic redistribution (including retreat/setup) belongs to Phase 2.
  function fairyTransferPlan(state,side){
    const board=state.sides[side],active=board.active;
    if(!active||active.conditions?.sleep||active.conditions?.paralysis||!effects.passiveAttackAllowed(state,side,active,data.cardById))return [];
    const card=effects.fossilDittoEffectiveCard(state,side,active,data.cardById),
      attacks=(card?.attacks||[]).filter(a=>core.openingAttackAllowed(state,side,active,a)&&!effects.isLocked(state,active,'attack',a.name)).map(a=>({...a,cost:core.attackCost(state,side,a,active)})),
      before=core.effectiveEnergy(state,side,active),
      ready=attacks.filter(a=>effects.canPayCost(before,a.cost)),
      power=Math.max(0,...ready.map(a=>Number(a.damage)||0));
    // Do not move Energy just to unlock a redundant, weaker attack.
    const goals=attacks.filter(a=>!ready.length||Number(a.damage||0)>power);
    return effects.xy1FairyTransferSources(state,side,data.cardById).flatMap((row,index)=>{
      if(row.p===active)return [];
      const next={...active,energy:{...(active.energy||{})},specialEnergy:[...(active.specialEnergy||[])]};
      if(row.kind==='basic')next.energy[row.type]=Number(next.energy[row.type]||0)+1;
      else {
        const ref=row.p.specialEnergy.find(r=>r.uid===row.uid);
        // Be conservative about restricted Special Energy; no human rule
        // change here and no speculative move onto an invalid recipient.
        if(!ref||!core.effectContext(state,side,{}).canAttachRecoveredSpecial(ref,active))return [];
        next.specialEnergy.push(ref);
      }
      const after=core.effectiveEnergy(state,side,next);
      if(ready.some(a=>!effects.canPayCost(after,a.cost)))return [];
      const gain=classicAttachmentProgress(goals,before,after);
      return gain>0?[{index,row,gain}]:[];
    }).sort((a,b)=>b.gain-a.gain||a.index-b.index);
  }
  function fairyTransferChoice(state,side,legal){
    const e=state.pendingChoice?.effect;
    if(state.format!=='classic'||state.phase!=='effectChoice'||e?.rule!=='xy1:fairyTransfer'||state.pendingChoice.originSide!==side)return null;
    if(e.stage==='source'){
      const plan=fairyTransferPlan(state,side),done=legal.find(a=>a.choiceLabel==='Done'||a.choiceSkip);
      return plan.length?legal.find(a=>a.choiceOption===plan[0].index)||done:done;
    }
    // Destination is mandatory after selection; a resumed/manual choice may
    // have picked a different source, so finish legally and then re-evaluate.
    if(e.stage==='destination')return legal.find(a=>a.choiceTarget==='active')||legal[0];
    return null;
  }
  // Base-set-style Energy Trans is unlimited for humans. CPU transfers must
  // advance actual Active attack payment, never drain a usable attacker.
  function isClassicEnergyTrans(power){return power?.name==='Energy Trans'&&power.effect?.type==='redistributeEnergy'&&power.effect.allowedEnergyTypes?.length===1&&power.effect.allowedEnergyTypes[0]==='Grass'&&!power.effect.toActive;}
  function energyTransDonors(state,side){
    const b=state.sides[side],active=b.active;if(!active||active.conditions?.sleep||active.conditions?.paralysis||!effects.passiveAttackAllowed(state,side,active,data.cardById))return [];
    const card=effects.fossilDittoEffectiveCard(state,side,active,data.cardById),attacks=(card?.attacks||[]).filter(a=>core.openingAttackAllowed(state,side,active,a)&&!effects.isLocked(state,active,'attack',a.name)).map(a=>({...a,cost:core.attackCost(state,side,a,active)}));
    const before=core.effectiveEnergy(state,side,active),ready=attacks.filter(a=>effects.canPayCost(before,a.cost)),power=Math.max(0,...ready.map(a=>Number(a.damage)||0));
    const goals=attacks.filter(a=>!ready.length||Number(a.damage||0)>power);if(!goals.length)return [];
    const after=core.effectiveEnergy(state,side,{...active,energy:{...active.energy,Grass:Number(active.energy?.Grass||0)+1}});
    if(ready.some(a=>!effects.canPayCost(after,a.cost))||classicAttachmentProgress(goals,before,after)<=0)return [];
    return b.bench.filter(p=>{const unit=effects.neoBasicUnits(state,p,data.cardById).find(u=>u.type==='Grass');return unit?.originalType==='Grass'&&!unit.conversion;});
  }
  function energyTransRootAllowed(state,side,a){
    if(state.format!=='classic'||a?.type!=='ability')return true;
    const source=slotFor(state.sides[side],a.target,a.benchIndex),power=data.cardById(source?.cardId)?.abilities?.[a.abilityIndex||0];
    return !isClassicEnergyTrans(power)||state.sides[side].abilityUsed?.[source.uid+':'+(a.abilityIndex||0)]!==state.sides[side].turnCount&&energyTransDonors(state,side).length>0;
  }
  function chooseActionRaw(state,side,difficulty,actionCount,menu){
    if(state.phase==='setup'&&['choose','result'].includes(state.openingToss?.stage)){const legal=menu??core.legalActions(state,side);return legal.find(a=>a.type==='setupTicket')||legal[0]||null;}
    const level=DIFFICULTIES.indexOf(tacticalDifficulty(state,side,difficulty));
    const legal=(menu??core.legalActions(state,side)).filter(action=>{
      if(action.type==='swsh10GrantRecover'){const b=state.sides[side];return !b.supporterUsed&&b.swsh10GrantTurn!==state.turnNumber&&!b.hand.some(x=>data.cardById(x.cardId)?.name==='Grant')&&b.hand.length>=3&&effects.effectiveTypes(state,side,b.active,data.cardById).includes('Fighting');}
      if(state.format==='classic'&&uselessDoubleColorless(state,side,action))return false;
      if(state.format==='classic'&&action.type==='trainer'&&!usefulClassicTrainer(state,side,action))return false;
      if(level===0&&action.type==='trainer'&&action.cardId==='SNAP99-evaluation'&&!action.swsh4Substitution&&!snap99EvaluationWorth(snap99EvaluationEstimate(state,side,action),level))return false;
      if(state.format!=='classic'||action.type!=='ability')return true;
      const source=slotFor(state.sides[side],action.target,action.benchIndex),card=data.cardById(source?.cardId),index=Number(action.abilityIndex||0),power=(card?.abilities||[])[index];
      // Powers remain freely repeatable for the human. The CPU may use them
      // once per turn so it cannot oscillate Energy/Damage forever.
      if(isClassicEnergyTrans(power))return energyTransRootAllowed(state,side,action);
      if(power?.effect?.rule==='xy1:fairyTransfer')return fairyTransferPlan(state,side).length>0;
      if(power?.effect?.rule==='revelation:energyconverter')return effects.neoConverterChoices({state,side,cardById:data.cardById}).some(row=>converterGain(state,side,source.uid,row)>0);
      if(power?.name==='Solar Transfer'){
        const b=state.sides[side],active=b.active;
        // Only move Basic Grass from the Bench toward a usable Active attack.
        // Never start a redistribution if the only source is the Active.
        return !!active&&b.bench.some(p=>Number(p.energy?.Grass||0)>0)&&
          (data.cardById(active.cardId)?.attacks||[]).some(a=>/[GC]/.test(a.cost)&&!effects.canPayCost(core.effectiveEnergy(state,side,active),a.cost));
      }
      if(power?.name==='Rocket Brain'){
        const b=state.sides[side],a=b.active;
        return !!a&&String(data.cardById(a.cardId)?.name||'').startsWith("Team Rocket's ")&&Number(a.damage||0)>=10&&b.bench.some(p=>core.maxHp(state,side,p)-Number(p.damage||0)>10);
      }
      if(power?.name==='Buzzap Generator'){const board=state.sides[side],enemy=state.sides[foeOf(side)];if(enemy.prizes.length<=1||!board.active||board.active===source||!effects.effectiveTypes(state,side,board.active,data.cardById).includes('Lightning')||attachedCount(board.active)>=3||!(board.energySupply||[]).includes('Lightning')&&!board.deck.some(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Lightning'))return false;}
      if(power?.effect?.rule==='swsh7RapidConnection'){
        const board=state.sides[side],active=board.active;
        if(!active||!data.cardById(active.cardId)?.rapidStrike||!board.bench.some(p=>attachedCount(p)>0)||!(data.cardById(active.cardId)?.attacks||[]).some(a=>!effects.canPayCost(core.effectiveEnergy(state,side,active),a.cost)))return false;
      }
      if(power?.effect?.rule==='swsh5MetalTransfer'){
        const board=state.sides[side],active=board.active;
        if(!active||!(data.cardById(active.cardId)?.attacks||[]).some(a=>!effects.canPayCost(core.effectiveEnergy(state,side,active),a.cost)))return false;
        if(!board.bench.some(p=>Number(p.energy?.Metal)>0||(p.specialEnergy||[]).some(x=>effects.attachedSpecialProvidesType(x,'Metal',p,data.cardById,state))))return false;
      }
      if(power?.effect?.rule==='swsh2AppleDrop'&&source===state.sides[side].active&&!state.sides[side].bench.length)return false;
      if(level===3&&typeof planning?.legacyAccelerationRootPriority==='function'){
        const gain=planning.legacyAccelerationRootPriority(state,side,action);
        if(gain!==null&&gain<=0)return false;
      }
      // Avoid opening an empty or immediately declined menu at any direct tier.
      // A no-op activation can exhaust the shared loop guard before attachment.
      if(power?.effect?.rule==='sv1:psychicEmbrace'&&typeof planning?.psychicEmbracePriority==='function'){
        const value=planning.psychicEmbracePriority(state,side,action);
        if(value!==null||level===3)return value>0;
      }
      if(power?.oncePerTurn===false&&state.sides[side].abilityUsed?.[source.uid+':'+index]===state.sides[side].turnCount){
        const spec=accelerationSpec(power.effect);
        // Repeat only finite, real hand attachments that advance a payable attack.
        return spec?.from==='hand'&&accelerationValue(state,side,action,spec)>0;
      }
      return true;
    });
    if(!legal.length)return null;
    // Match Expert's simulated mandatory hand-payment preferences in live
    // choices. Supply only the actor's visible cards, never the battle or
    // any hidden deck/opposing hand. Optional declines and ties keep the
    // existing policy; no resolver or lower-tier changes.
    const q=state.pendingChoice,e=q?.effect;
    // Transfer Charge's optional source choice is an attack, not an Ability.
    // Reuse the sandbox's audited recipient ordering for the actual legal menu.
    if(level===3&&state.format==='classic'&&state.phase==='effectChoice'&&e?.rule==='sm12DiscardAttach'&&typeof planning?.transferChargeChoicePriority==='function'){
      const ranked=legal.map(a=>({a,value:planning.transferChargeChoicePriority(state,side,a)}));
      if(ranked.length&&ranked.every(x=>x.value!==null))return ranked.reduce((best,x)=>x.value>best.value||x.value===best.value&&x.a.choiceSkip?x:best).a;
    }
    // Older one-unit Bench acceleration (e.g. Dynamotor) has an optional
    // source stage followed by a recipient. Keep the live menu consistent
    // with Expert's search; other descriptors fall through unchanged.
    if(level===3&&state.format==='classic'&&state.phase==='effectChoice'&&e?.rule==='sm12DiscardAttach'&&typeof planning?.legacyAccelerationChoiceOrder==='function'){
      const ranked=legal.map(a=>({a,value:planning.legacyAccelerationChoiceOrder(state,side,a)}));
      if(ranked.length&&ranked.every(x=>x.value!==null))return ranked.reduce((best,x)=>x.value>best.value||x.value===best.value&&x.a.choiceSkip?x:best).a;
    }
    if(state.format==='classic'&&state.phase==='effectChoice'&&e?.rule==='sv1:psychicEmbrace'&&typeof planning?.psychicEmbracePriority==='function'){
      const ranked=legal.map(a=>({a,value:planning.psychicEmbracePriority(state,side,a)}));
      if(ranked.every(x=>x.value!==null))return ranked.reduce((best,x)=>x.value>best.value?x:best).a;
    }
    if(level===3&&state.format==='classic'&&state.phase==='effectChoice'&&state.choiceSide===side&&q?.kind==='handCard'&&!q.optional&&q.originSide===side&&q.side===side&&(!q.selectionSide||q.selectionSide===side)&&['discardChosenHand','shuffleChosenHand'].includes(e?.type)&&(!e.side||e.side==='self')&&typeof planning?.handRetentionPriority==='function'){
      const b=state.sides[side],hand=b.hand.map(r=>r.cardId),field=slots(b).map(p=>p.cardId);
      if(legal.every(a=>a.type==='effectChoice'&&!a.choiceSkip&&Number.isInteger(a.choiceHandIndex)&&hand[a.choiceHandIndex]===a.choiceCardId)){
        const ranked=legal.map(a=>({a,value:planning.handRetentionPriority(hand,field,a.choiceHandIndex)}));
        if(ranked.some(x=>x.value!==ranked[0].value))return ranked.reduce((best,x)=>x.value<best.value?x:best).a;
      }
    }
    // Expert only: use the same acquisition ranking as the planning sandbox.
    // A neutral candidate stays neutral; exceptional searches and ties keep
    // the old policy. Only the actual engine menu can authorise a selection.
    if(level===3&&state.format==='classic'&&state.phase==='effectChoice'&&typeof planning?.acquisitionChoicePriority==='function'&&legal.every(a=>a.type==='effectChoice'&&(a.choiceSkip||Number.isInteger(a.choiceDeckIndex)))){
      const ranked=legal.filter(a=>!a.choiceSkip).map(a=>({a,value:planning.acquisitionChoicePriority(state,side,a)}));
      if(ranked.length&&ranked.some(x=>x.value!==null)&&ranked.some(x=>(x.value??25)!==(ranked[0].value??25)))return ranked.reduce((best,x)=>(x.value??25)>(best.value??25)?x:best).a;
    }
    const fairyChoice=fairyTransferChoice(state,side,legal);if(fairyChoice)return fairyChoice;
    const assemble=legal.find(a=>a.type==='vUnionBench');if(assemble)return assemble;
    // The deck-to-discard search is legitimately visible while resolving it.
    // Choose distinct pieces that have not already been assembled/discarded.
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.originSide===side&&state.pendingChoice.effect?.rule==='xy4:battleCompressor'){
      const b=state.sides[side],discard=new Set(b.discard.map(r=>r.cardId)),used=new Set(b.vUnionUsed||[]);
      const pick=legal.find(a=>{const c=data.cardById(b.deck[a.choiceOption]?.cardId);return a.type==='effectChoice'&&c?.pokemonVUnion&&!used.has(c.vUnionGroup)&&!discard.has(c.id);});
      if(pick)return pick;
    }

    // Fury Strikes is a defender-owned allocation, not an attacking snipe.
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.effect?.type==='bpFuryStrikes'){
      const board=state.sides[side],pending=state.pendingChoice,source=state.sides[pending.originSide].active;
      const score=a=>{const p=slotFor(board,a.choiceTarget,a.choiceBenchIndex);if(!p)return -Infinity;
        if(effects.attackIsPrevented(state,side,p,source,data.cardById))return 10000;
        const assigned=(pending.effect.picks||[]).filter(uid=>uid===p.uid).length;
        const remaining=core.maxHp(state,side,p)-Number(p.damage||0)-10*(assigned+1);
        return (remaining<=0?-1000*Number(data.cardById(p.cardId)?.points||1):0)+remaining-(p===board.active?15:0);
      };return legal.slice().sort((a,b)=>score(b)-score(a))[0];
    }
    const pocketChoice=pocketAccelerationChoice(state,side,legal);if(pocketChoice)return pocketChoice;
    if(state.format==='pocket'&&state.phase==='effectChoice'&&tacticalDifficulty(state,side,difficulty)==='Expert'){const pick=pocketPokemonSearch(state,side,legal);if(pick)return pick;const pivot=classicDefensiveSwitchChoice(state,side,legal,3,'pocket');if(pivot)return pivot;}
    if(state.format==='classic'&&state.phase==='effectChoice'){const choice=accelerationChoice(state,side,legal)||classicPokemonSearch(state,side,legal)||classicDefensiveSwitchChoice(state,side,legal,3);if(choice)return choice;}
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.originSide===side){
      const pending=state.pendingChoice,e=pending.effect||{};
      if(e.rule==='ex11:holonReturn'||e.rule==='skyridge:bounceEnergy'){
        const target=slots(state.sides[side]).find(p=>p.uid===e.targetUid),attacks=target?effects.fossilDittoEffectiveCard(state,side,target,data.cardById)?.attacks||[]:[];
        if(target){const ranked=legal.map(a=>({a,rank:holonReturnRank(state,side,target,attacks,e.eligible?.[a.choiceOption])})).filter(x=>x.rank).sort((a,b)=>b.rank.value-a.rank.value);if(ranked.length)return ranked[0].a;}
      }
      if(e.rule==='sv10DiversCatch')return legal.find(a=>a.choiceOption===0)||legal[0];
      if(pending.special==='sv10HaughtyOrderAttack'){
        const target=state.sides[foeOf(side)].active,source=state.sides[side].active;
        const score=a=>{if(a.choiceSkip)return -1;const opt=pending.opts?.[a.choiceOption],atk=data.cardById(opt?.cardId)?.attacks?.[opt?.i];if(!atk)return -1;const hit=target?effects.attackDamageWithState(state,side,source,foeOf(side),target,Number(atk.damage||0),data.cardById):0;return hit+(target&&hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)?500:0)+(atk.effect?.type==='noop'?0:5);};
        return legal.slice().sort((a,b)=>score(b)-score(a))[0];
      }
    }
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='sv4pt5MimedSource'){
      const opts=state.pendingChoice.opts,score=a=>{const p=opts[a.choiceOption],move=data.cardById(p?.choiceCardId)?.attacks?.[p?.choiceAttackIndex];return Number(move?.damage||0)+(move?.effect?.type==='noop'?0:10);};
      return legal.slice().sort((a,b)=>score(a)-score(b))[0];
    }
    if(state.format==='classic'&&state.phase==='battle'){
      const ss=state.sides[side];
      const whisk=legal.find(a=>a.type==='attack'&&data.cardById(a.attackCardId||ss.active?.cardId)?.attacks?.[a.attackIndex]?.effect?.rule==='swsh35Whisk');
      const target=state.sides[foeOf(side)].active;
      if(whisk&&target&&!legal.some(a=>['attach','attachSpecial','evolve','ability','trainer'].includes(a.type))){
        const raw=60*slots(ss).reduce((n,p)=>n+attachedCount(p),0),remaining=core.maxHp(state,foeOf(side),target)-Number(target.damage||0);
        if(effects.attackDamageWithState(state,side,ss.active,foeOf(side),target,raw,data.cardById)>=remaining)return whisk;
      }
      const link=legal.find(a=>a.type==='trainer'&&effects.spiritLinkSpecies(data.cardById(a.cardId))&&legal.some(e=>e.type==='evolve'&&e.target===a.target&&e.benchIndex===a.benchIndex&&effects.spiritLinkEvolution(data.cardById(a.cardId),data.cardById(e.cardId||ss.hand[e.handIndex]?.cardId))));
      if(link)return link;
    }
    if(state.phase==='effectChoice'&&state.pendingChoice?.originSide===side){
      const e=state.pendingChoice.effect,board=state.sides[side],foe=state.sides[foeOf(side)];
      if(e?.rule==='swsh12RevivingFlame')return legal.find(a=>!a.choiceSkip)||legal[0];
      if(e?.rule==='swsh12DragonLauncher'){const picks=legal.filter(a=>!a.choiceSkip).sort((a,b)=>attachedCount(slotFor(board,a.choiceTarget,a.choiceBenchIndex))-attachedCount(slotFor(board,b.choiceTarget,b.choiceBenchIndex)));return picks[0]||legal.find(a=>a.choiceSkip)||legal[0];}
      if(e?.rule==='swsh12SummoningStar'){
        const picks=legal.filter(a=>!a.choiceSkip);
        return picks.sort((a,b)=>{const score=x=>{const c=data.cardById(x.choiceCardId);return (c?.name==='Archeops'?1000:0)+(c?.hp||0);};return score(b)-score(a);})[0]||legal[0];
      }
      if(e?.rule==='swsh12PrimalTurbo'){
        const picks=legal.filter(a=>!a.choiceSkip);
        if(e.stage==='target')return picks.sort((a,b)=>{const score=x=>{const p=slotFor(board,x.choiceTarget,x.choiceBenchIndex),attacks=data.cardById(p?.cardId)?.attacks||[];return Math.max(0,...attacks.map(at=>deficit(p,at,state,side)>0?Math.min(3,deficit(p,at,state,side)):0))*10+(p===board.active?5:0);};return score(b)-score(a);})[0]||legal[0];
        return picks.find(x=>x.choiceCardId==='swsh9-151')||picks[0]||legal[0];
      }
      if(e?.rule==='swsh11Thorton'){
        const score=a=>e.stage==='source'?Math.max(-Infinity,...slots(board).map(p=>thortonGain(state,side,p,board.discard[a.choiceDiscardIndex]))):thortonGain(state,side,slotFor(board,a.choiceTarget,a.choiceBenchIndex),board.discard.find(x=>x.uid===e.refUid));
        return legal.slice().sort((a,b)=>score(b)-score(a))[0];
      }
      if(e?.rule==='swsh11JammingAttachment'){
        // Only feed the opposing Active when it helps a ready Mysterious Wave.
        const stop=legal.find(a=>a.choiceSkip),active=foe.active,source=board.active,atk=data.cardById(source?.cardId)?.attacks?.find(a=>a.name==='Mysterious Wave');
        if(e.stage==='target')return legal.find(a=>a.choiceTarget==='active')||stop||legal[0];
        if(!active||!atk||deficit(source,atk,state,side)>0||effects.attackIsPrevented(state,foeOf(side),active,source,data.cardById))return stop||legal[0];
        const raw=30+50*effects.totalEnergy(core.effectiveEnergy(state,foeOf(side),active)),remaining=core.maxHp(state,foeOf(side),active)-Number(active.damage||0),hit=n=>effects.attackDamageWithState(state,side,source,foeOf(side),active,n,data.cardById)-effects.modifierAmount(state,foeOf(side),active,'damageReduction',data.cardById);
        if(hit(raw)>=remaining||hit(raw+50*Number(e.left??3))<remaining)return stop||legal[0];
        return legal.find(a=>a.effectEnergyType)||legal.find(a=>!a.choiceSkip)||stop||legal[0];
      }
    }
    if(state.phase==='effectChoice'&&['swsh10ResonantEvolution','swsh10WishConnector'].includes(state.pendingChoice?.effect?.rule))return legal.find(a=>!a.choiceSkip)||legal[0];
    if(state.phase==='effectChoice'&&['swsh10GrantRecover','swsh10AncientWisdom'].includes(state.pendingChoice?.effect?.rule)){const available=legal.filter(a=>!a.choiceSkip);return available.find(a=>a.choiceTarget==='active')||available[0]||legal[0];}
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='swsh2NaturalDraw')return legal.find(x=>x.choiceOption===1)||legal[0];
    if(state.phase==='effectChoice'&&state.pendingChoice?.effect?.rule==='sm11Quiz'&&state.pendingChoice.effect.stage==='guess')return legal[Math.floor(core.random(state)*legal.length)];
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.special==='skyFieldBenchTrim'){
      const bench=state.sides[side].bench;
      const score=action=>{
        const slot=bench.find(p=>Number(p.benchSlot)===Number(action.choiceBenchIndex));
        if(!slot)return Infinity;
        const card=data.cardById(slot.cardId),energy=attachedCount(slot);
        const stage=card?.stage==='Stage 2'?45:card?.stage==='Stage 1'?20:0;
        return stage+energy*15+(slot.tool?9:0)+(slot.specialEnergy||[]).length*5+
          Math.max(0,Number(card?.hp||0)-Number(slot.damage||0))*.09;
      };
      return legal.filter(a=>a.type==='effectChoice').sort((a,b)=>score(a)-score(b))[0]||legal[0];
    }
    if(state.format==='classic'&&state.phase==='battle'&&state.sides[side]?.active?.cardId==='ex15-10'&&
       Number(state.sides[side].active.damage||0)>=20&&
       !state.sides[side].active.conditions?.sleep){
      const doze=legal.find(a=>a.type==='ability'&&a.cardId==='ex15-10'&&a.abilityIndex===1);
      if(doze)return doze;
    }
    // Healing Field is a once-per-turn Stadium action, not a Trainer card.
    // Resolve it while there is damage to heal; don't leave it unused because
    // one hidden-RNG simulation happened to turn up tails.
    if(state.format==='classic'&&state.phase==='battle'){
      const heal=legal.find(a=>a.type==='stadiumAction'&&a.cardId==='neo3-61');
      if(heal&&worthwhileStadiumAction(state,side,heal))return heal;
    }
    // Super Energy Removal has two sequential target choices. Beginners used
    // to select the first listed Active target, even if it had no Energy.
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.effect?.type==='multiEnergyRemoval'){
      const pending=state.pendingChoice,origin=pending.originSide||side,isOpponent=pending.effect.stage==='opponent';
      const owner=isOpponent?foeOf(origin):origin,candidates=legal.filter(a=>a.type==='effectChoice').map(a=>({action:a,count:attachedCount(slotFor(state.sides[owner],a.choiceTarget,a.choiceBenchIndex))})).filter(x=>x.count>0);
      candidates.sort((a,b)=>isOpponent?b.count-a.count:a.count-b.count);
      if(candidates.length)return candidates[0].action;
    }
    // Snorlax δ Dozing is an optional Power: do not habitually pick the first
    // (decline) option when it can heal and activate Bedhead between turns.
    if(state.format==='classic'&&state.phase==='effectChoice'&&
       String(state.pendingChoice?.effect?.rule||'').startsWith('ex15:10:power')){
      const source=state.sides[side]?.active;
      const heal=legal.find(a=>a.type==='effectChoice'&&a.choiceOption===1);
      if(source?.cardId==='ex15-10'&&Number(source.damage||0)>=10&&heal)return heal;
    }
    // Roaring Skies Serene Grace: the CPU must actually attach the revealed
    // Zone Basic Energy, not choose the first ('Done') option repeatedly.
    // All choices are drawn from its own known Zone and public Pokémon.
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.originSide===side){
      const pending=state.pendingChoice,e=pending.effect||{},choices=legal.filter(a=>a.type==='effectChoice');
      if(e.rule==='revelation:energyconverter'){
        const score=a=>{const [targetUid,from,to]=String(e.keys?.[a.choiceOption]||'').split('|');return converterGain(state,side,e.sourceUid,{targetUid,from,to});};
        return choices.slice().sort((a,b)=>score(b)-score(a))[0]||legal[0];
      }
      if(e.rule==='swsh10FrontierRoad'){
        const board=state.sides[side],target=state.sides[foeOf(side)].active,stop=choices.find(a=>a.choiceSkip),picks=choices.filter(a=>!a.choiceSkip),units=effects.totalEnergy(core.effectiveEnergy(state,side,board.active));
        if(!picks.length||target&&units>=3&&effects.attackDamageWithState(state,side,board.active,foeOf(side),target,40*units,data.cardById)>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0))return stop||choices[0];
        return picks.sort((a,b)=>attachedCount(slotFor(board,b.choiceTarget,b.choiceBenchIndex))-attachedCount(slotFor(board,a.choiceTarget,a.choiceBenchIndex)))[0];
      }
      if(e.rule==='swsh8Multishot'||e.rule==='swsh8DoubleGunner'){
        const board=state.sides[foeOf(side)],picks=choices.filter(a=>!a.choiceSkip);
        if(e.stage==='hit'){
          const hit=e.rule==='swsh8Multishot'?30:20,score=a=>{const p=slotFor(board,a.choiceTarget,a.choiceBenchIndex);if(!p)return -Infinity;const remaining=core.maxHp(state,foeOf(side),p)-Number(p.damage||0);if(remaining<=0)return -1000;return (remaining<=hit?1000:0)+(p===board.active?60:0)+Number(p.damage||0);};
          return picks.sort((a,b)=>score(b)-score(a))[0]||choices[0];
        }
        if(e.rule==='swsh8Multishot'){
          const remaining=slots(board).reduce((n,p)=>n+Math.max(0,Math.ceil((core.maxHp(state,foeOf(side),p)-Number(p.damage||0))/30)),0);
          if(Number(e.left||0)>=remaining)return choices.find(a=>a.choiceSkip)||picks[0];
        }
        return picks[0]||choices[0];
      }
      if(e.rule==='swsh7RapidConnection'){
        const board=state.sides[side],stop=choices.find(a=>a.choiceSkip);
        if(e.stage==='target')return choices.find(a=>a.choiceTarget==='active')||choices[0];
        return choices.find(a=>!a.choiceSkip&&e.units?.[a.choiceOption]?.source!==board.active?.uid)||stop||choices[0];
      }
      if(e.rule==='swsh7MirrorPain'){const board=state.sides[side];return choices.sort((a,b)=>Number(slotFor(board,b.choiceTarget,b.choiceBenchIndex)?.damage||0)-Number(slotFor(board,a.choiceTarget,a.choiceBenchIndex)?.damage||0))[0];}
      if(e.rule==='swsh7TrickySteps'){const board=state.sides[foeOf(side)];if(e.stage==='energy')return choices.find(a=>!a.choiceSkip&&e.opts?.[a.choiceOption]?.uid)||choices.find(a=>!a.choiceSkip)||choices[0];return choices.sort((a,b)=>attachedCount(slotFor(board,a.choiceTarget,a.choiceBenchIndex))-attachedCount(slotFor(board,b.choiceTarget,b.choiceBenchIndex)))[0];}
      if(e.rule==='swsh7ZapperKick'){const board=state.sides[side],enemy=state.sides[foeOf(side)],target=enemy.active;return target&&target.damage<core.maxHp(state,foeOf(side),target)&&!target.conditions?.paralysis&&attachedCount(board.active)<=3?choices.find(a=>!a.choiceSkip)||choices[0]:choices.find(a=>a.choiceSkip)||choices[0];}
      if(pending.special==='swsh7SpiritMask')return choices.slice().sort((a,b)=>{const v=x=>{const c=data.cardById(state.sides[side].hand[x.choiceHandIndex]?.cardId);return c?.basicEnergy?0:c?.kind==='energy'?2:c?.kind==='trainer'?1:3;};return v(a)-v(b);})[0];
      if(e.rule==='swsh7BubblePod'){
        const picks=choices.filter(a=>!a.choiceSkip);
        if(pending.kind==='option')return picks.sort((a,b)=>b.choiceOption-a.choiceOption)[0]||choices[0];
        return picks.sort((a,b)=>Number(data.cardById(b.choiceCardId)?.hp||0)-Number(data.cardById(a.choiceCardId)?.hp||0))[0]||choices[0];
      }
      if(e.rule==='swsh7ElementChain')return choices.find(a=>!a.choiceSkip&&a.choiceTarget==='active')||choices.find(a=>!a.choiceSkip)||choices[0];
      if(e.rule==='swsh6HiddenClaw')return choices.find(a=>!a.choiceSkip&&e.opts?.[a.choiceOption]?.side===foeOf(side))||choices.find(a=>a.choiceSkip)||choices[0];
      if(['swsh6DiscardAttach','swsh6BlissfulBlast'].includes(e.rule))return choices.find(a=>!a.choiceSkip)||choices[0];
      if(e.type==='redistributeEnergy'&&pending.resume==='ability'&&slots(state.sides[side]).some(p=>p.uid===pending.sourceUid&&data.cardById(p.cardId)?.abilities?.some(isClassicEnergyTrans))){
        if(e.phase==='continue')return choices.find(a=>a.choiceLabel==='Done')||choices.find(a=>a.choiceOption===1)||choices[0];
        if(e.remaining)return choices.find(a=>a.choiceTarget==='active')||choices.find(a=>a.choiceSkip)||choices[0];
        const donors=energyTransDonors(state,side);
        return choices.find(a=>a.choiceTarget==='bench'&&a.effectEnergyType==='Grass'&&donors.some(p=>p.benchSlot===a.choiceBenchIndex))||choices.find(a=>a.choiceSkip)||choices[0];
      }
      if(e.type==='redistributeEnergy'&&e.side==='opponent'){
        if(e.remaining)return choices.find(a=>a.choiceTarget==='bench')||choices[0];
        return choices.find(a=>a.choiceTarget==='active')||choices.find(a=>!a.choiceSkip)||choices[0];
      }
      if(e.type==='redistributeEnergy'&&e.toActive){
        const board=state.sides[side],dest=board.active;
        const safeRef=ref=>dest&&effects.movedSpecialRecipientEligible(state,ref,dest,data.cardById);
        const canContinue=board.bench.some(p=>Object.values(p.energy||{}).some(n=>Number(n)>0)||(p.specialEnergy||[]).some(safeRef));
        if(e.phase==='continue')return choices.find(a=>a.choiceLabel===(canContinue?'Move another Energy':'Done'))||choices[0];
        const safe=choices.find(a=>{if(a.choiceSkip||a.choiceTarget!=='bench')return false;
          if(!a.effectSpecialEnergyUid)return !!a.effectEnergyType;
          const ref=(slotFor(board,a.choiceTarget,a.choiceBenchIndex)?.specialEnergy||[]).find(r=>r.uid===a.effectSpecialEnergyUid);
          return !!ref&&safeRef(ref);});
        return safe||choices.find(a=>a.choiceSkip)||choices[0];
      }
      if(e.type==='redistributeEnergy'&&e.optional){
        if(e.phase==='continue')return choices.find(a=>a.choiceLabel==='Done')||choices[0];
        if(e.remaining)return choices.find(a=>a.choiceTarget==='active')||choices[0];
        return choices.find(a=>!a.choiceSkip&&a.choiceTarget==='bench')||choices.find(a=>a.choiceSkip)||choices[0];
      }
      if(e.rule==='swsh45VTransformation'){
        const board=state.sides[side],source=slots(board).find(p=>p.uid===pending.sourceUid),stop=choices.find(a=>a.choiceSkip);
        if(!source)return stop||choices[0];
        const score=c=>!c||Number(c.hp||0)<=Number(source.damage||0)?-Infinity:Number(c.hp||0)+Math.max(0,...(c.attacks||[]).map(a=>Number(a.damage||0)));
        const picks=choices.filter(a=>!a.choiceSkip&&data.cardById(a.choiceCardId)?.name!=='Ditto V').sort((a,b)=>score(data.cardById(b.choiceCardId))-score(data.cardById(a.choiceCardId)));
        return picks.length&&score(data.cardById(picks[0].choiceCardId))>score(data.cardById(source.cardId))?picks[0]:stop||choices[0];
      }
      if(e.rule==='swsh5MetalTransfer'){
        const board=state.sides[side],stop=choices.find(a=>a.choiceSkip);
        if(e.stage==='target')return choices.find(a=>a.choiceTarget==='active')||choices[0];
        return choices.find(a=>!a.choiceSkip&&e.units?.[a.choiceOption]?.source!==board.active?.uid)||stop||choices[0];
      }
      if(['swsh5EarMoves','swsh5Evomancy','swsh5PowerSplit','swsh5Sordward'].includes(e.rule))return choices.find(a=>!a.choiceSkip)||choices[0];
      if(['swsh5Mustard','swsh5Stance','swsh5Roar','swsh5Urn','swsh5BallSearch','swsh5SpringBloom','swsh45BallGuy','swsh3DarkAsset','swsh3FamiliarBell','swsh3Breeder','swsh3Rose','swsh3SpiderNet','swsh3ShuffleDance'].includes(e.rule))return choices.find(a=>!a.choiceSkip)||choices[0];
      if(e.rule==='sm10Kaleidostorm'&&slots(state.sides[side]).some(p=>p.uid===pending.sourceUid&&p.cardId==='swsh3-147')){
        const board=state.sides[side],stop=choices.find(x=>x.choiceSkip);
        if(e.stage==='source')return choices.find(x=>!x.choiceSkip&&e.opts?.[x.choiceOption]?.p!==board.active?.uid)||stop||choices[0];
        return choices.find(x=>x.choiceTarget==='active')||stop||choices[0];
      }
      if(e.rule==='swsh2ToolScrapper')return choices.find(a=>!a.choiceSkip&&e.opts?.[a.choiceOption]?.owner===foeOf(side))||choices.find(a=>a.choiceSkip)||choices[0];
      if(e.rule==='swsh2ScoopNet'){const ss=state.sides[side],score=a=>{const p=slotFor(ss,a.choiceTarget,a.choiceBenchIndex);return Number(p?.damage||0)-attachedCount(p)*40;};return choices.sort((a,b)=>score(b)-score(a))[0];}
      if(['swsh2RecoverBasic','swsh2TarGenerator'].includes(e.rule))return choices.find(a=>!a.choiceSkip)||choices[0];
      if(e.rule==='swsh2AppleDrop'){const ss=state.sides[side],source=slots(ss).find(p=>p.uid===pending.sourceUid);if(source===ss.active&&!ss.bench.length)return choices.find(a=>a.choiceSkip)||choices[0];return choices.find(a=>!a.choiceSkip)||choices[0];}
      if(e.rule==='swsh2Milo'){const ss=state.sides[side],pick=choices.filter(a=>!a.choiceSkip).sort((a,b)=>{const score=x=>{const c=data.cardById(ss.hand[x.choiceHandIndex]?.cardId);return c?.kind==='energy'?0:c?.kind==='trainer'?1:2;};return score(a)-score(b);});return ss.deck.length?pick[0]||choices[0]:choices.find(a=>a.choiceSkip)||choices[0];}
      // Ancient Origins M Sceptile-EX: Jagged Saber is optional but valuable.
      // Choose genuine Grass Basic Energy already in hand and a useful Bench
      // recipient; never manufacture Energy from the separate Energy Zone.
      // Ancient Origins hybrid Thunder Rod: four attack coin flips gate the
      // genuine top-four Zone Lightning units. Offered attachment choices
      // already enforce remaining heads; attach rather than default to Done.
      if(e.type==='xy7ThunderRod'&&pending.kind==='option')
        return choices.find(a=>a.choiceOption===1)||choices[0];
      // Entei's milled Fire Energy MUST be placed on real Pokémon. Prefer a
      // beneficiary with a Fire attack and few attached Energy units.
      if(e.type==='xy7BurningRoar'&&pending.kind==='pokemon'){
        const ss=state.sides[side];
        const score=a=>{
          const slot=a.choiceTarget==='active'?ss.active:ss.bench.find(p=>Number(p?.benchSlot)===Number(a.choiceBenchIndex));
          const card=data.cardById(slot?.cardId),fireAttack=card?.attacks?.some(at=>(at.cost||[]).includes('R'));
          return (fireAttack?50:0)-attachedCount(slot)*8+(a.choiceTarget==='active'?4:0);
        };
        choices.sort((a,b)=>score(b)-score(a));return choices[0];
      }
      if(e.type==='xy7SolarBirth'&&pending.kind==='option'&&e.phase==='zone'){
        // Keep accelerating while there is real Energy remaining. The
        // choices themselves prove that the Zone still contains that type.
        return choices.find(a=>Number(a.choiceOption)>0)||choices[0];
      }
      if(e.type==='xy7DigitalReboot'&&pending.kind==='option'){
        // Choose to de-evolve Bench Pokémon only when there are hand cards to
        // regain; preserve evolved attackers for the next turn otherwise.
        return choices.find(a=>a.choiceOption===0)||choices[0];
      }
      if(e.type==='xy7JaggedSaber'){
        if(pending.kind==='handCard'){
          const hand=state.sides[side]?.hand||[];
          const useful=choices.filter(a=>!a.choiceSkip&&Number.isInteger(a.choiceHandIndex)&&
            data.cardById(hand[a.choiceHandIndex]?.cardId)?.basicEnergy===true&&
            ['Grass'].includes(data.cardById(hand[a.choiceHandIndex]?.cardId)?.subtype||
              data.cardById(hand[a.choiceHandIndex]?.cardId)?.energyType));
          if(useful.length)return useful[0];
          return choices.find(a=>a.choiceSkip)||choices[0];
        }
        if(pending.kind==='pokemon'){
          const bench=state.sides[side]?.bench||[];
          const score=a=>{
            const slot=bench.find(p=>p&&Number(p.benchSlot)===Number(a.choiceBenchIndex));
            if(!slot)return -Infinity;
            const card=data.cardById(slot.cardId);
            return Math.min(Number(slot.damage||0),120)*2+
              ((card?.types||[]).includes('Grass')?30:0)-attachedCount(slot)*6;
          };
          const valid=choices.filter(a=>a.choiceTarget==='bench');
          valid.sort((a,b)=>score(b)-score(a));
          return valid[0]||choices[0];
        }
      }
      const grace=e.type==='attachTopZoneEnergy'||e.type==='chooseOption'&&e.options?.some(o=>o.effect?.type==='attachTopZoneEnergy');
      if(grace){
        if(e.type==='chooseOption')return choices.find(a=>a.choiceOption===0)||choices[0];
        if(pending.kind==='option')return choices.find(a=>a.choiceOption===1)||choices.find(a=>a.choiceOption===0)||choices[0];
        if(pending.kind==='pokemon'){
          const energyType=e.remainingTypes?.[e.selectedIndex];
          const ss=state.sides[side],fakeState={...state,sides:{...state.sides,[side]:{...ss,energyType}}};
          choices.sort((a,b)=>attachScore({type:'attach',target:b.choiceTarget,benchIndex:b.choiceBenchIndex},fakeState,side)-
            attachScore({type:'attach',target:a.choiceTarget,benchIndex:a.choiceBenchIndex},fakeState,side));
          return choices[0];
        }
      }
      if(e.rule==='xy6:wingBuzz'&&pending.kind==='handCard'){
        const hand=state.sides[side].hand||[];
        const score=a=>{
          const card=data.cardById(hand[a.choiceHandIndex]?.cardId);
          return (card?.basicEnergy?0:card?.kind==='trainer'?2:card?.stage==='Stage 2'?5:card?.stage==='Stage 1'?4:3);
        };
        choices.sort((a,b)=>score(a)-score(b));return choices[0];
      }
    }
    // Escape resistance stalemates before scoring another futile attack.
    const rescue=usefulRetreatFromResistance(state,side,legal);if(rescue)return rescue;
    const chargedAttack=chargedCoinAttack(state,side,legal);if(chargedAttack)return chargedAttack;
    if(state.format==='classic'&&state.phase==='effectChoice'&&state.pendingChoice?.effect?.type==='redistributeEnergy'&&state.pendingChoice.effect.phase==='continue'&&!state.pendingChoice.effect.toActive){
      const done=legal.find(action=>action.choiceLabel==='Done');if(done)return done;
    }
    // A Classic CPU with no Bench must not pass up a Basic already in hand.
    // This is especially important for EX Team Magma/Aqua Power Saver: a lone
    // Kyogre/Groudon cannot attack until the team has enough members in play.
    if(state.format==='classic'&&state.phase==='battle'&&!state.sides[side].bench.filter(Boolean).length){
      const available=legal.filter(a=>a.type==='bench'||a.type==='legendBench');
      if(available.length){
        available.sort((a,b)=>Number(data.cardById(b.cardId)?.hp||0)-Number(data.cardById(a.cardId)?.hp||0));
        return available[0];
      }
    }
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='sm7BeforeAttack'&&state.pendingChoice.rule==='swsh4FlyingFury'){
      const board=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip);
      const remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):0;
      const hit=target?effects.attackDamageWithState(state,side,board.active,foeOf(side),target,10+40*Number(state.pendingChoice.count||0),data.cardById):0;
      if(!target||hit>=remaining||!picks.length)return stop||legal[0];
      picks.sort((a,b)=>Number(state.pendingChoice.opts?.[a.choiceOption]?.slotUid===board.active?.uid)-Number(state.pendingChoice.opts?.[b.choiceOption]?.slotUid===board.active?.uid));return picks[0];
    }
    // Flashing Spear pays only Basic Bench Energy; stop as soon as the real hit is lethal.
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='sm7BeforeAttack'&&state.pendingChoice.rule==='sv8pt5FlashingSpear'){
      const me=state.sides[side],foe=foeOf(side),target=state.sides[foe].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip),count=Number(state.pendingChoice.count||0);
      const remaining=target?core.maxHp(state,foe,target)-Number(target.damage||0):0;
      const damage=n=>target?effects.attackDamageWithState(state,side,me.active,foe,target,60+90*n,data.cardById):0;
      if(!target||count>=2||damage(count)>=remaining||damage(count+1)<=damage(count)||!picks.length)return stop||legal[0];
      picks.sort((a,b)=>attachedCount(slotFor(me,b.choiceTarget,b.choiceBenchIndex))-attachedCount(slotFor(me,a.choiceTarget,a.choiceBenchIndex)));
      return picks[0];
    }
    // Finish Whisk payment even beyond the ordinary AI action budget.
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='sm7BeforeAttack'&&state.pendingChoice.rule==='swsh35Whisk'){
      const me=state.sides[side],foe=foeOf(side),target=state.sides[foe].active;
      const stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip);
      const remaining=target?core.maxHp(state,foe,target)-Number(target.damage||0):0;
      const damage=target?effects.attackDamageWithState(state,side,me.active,foe,target,60*Number(state.pendingChoice.count||0),data.cardById):0;
      if(!target||damage>=remaining||!picks.length)return stop||legal[0];
      picks.sort((a,b)=>{const score=x=>{const p=slotFor(me,x.choiceTarget,x.choiceBenchIndex);return (p===me.active?-20:0)+attachedCount(p);};return score(b)-score(a);});
      return picks[0];
    }
    if(state.phase==='effectChoice'&&['swsh5DeepSeaKing','sv151ElectricalGrounding','sv5HeavyBaton'].includes(state.pendingChoice?.special))return legal.find(a=>!a.choiceSkip)||legal[0];
    if(state.phase==='effectChoice'&&state.pendingChoice?.effect?.rule==='swsh35Adornment')return legal.find(a=>!a.choiceSkip)||legal[0];
    if(Number(actionCount||0)>=30&&(state.format!=='classic'||state.phase==='battle'))return legal.find(a=>a.type==='attachSpecial')||legal.find(a=>a.type==='attach')||legal.find(a=>a.type==='attack')||legal.find(a=>a.type==='endTurn')||legal.find(a=>a.choiceLabel==='Done')||legal[0];
    // Effect choices may expose private deck/hand cards. Advanced search works
    // on a redacted public projection, where those card UIDs/positions are not
    // available; simulating a choice there is both invalid and information
    // leakage. Choose from the actual legal set instead.
    if(state.format==='classic'&&state.phase==='effectChoice'){
      const pending=state.pendingChoice||{},rule=String(pending.effect?.rule||'');
      if(pending.effect?.type==='fossilMoveCounter'&&pending.effect.sourceFilter?.nameContains==="Team Rocket's "){
        const b=state.sides[side];
        if(!pending.effect.sourceUid)return legal.find(a=>a.choiceTarget==='active')||legal[0];
        const score=a=>{const p=slotFor(b,a.choiceTarget,a.choiceBenchIndex);return p&&p!==b.active?core.maxHp(state,side,p)-Number(p.damage||0):-Infinity;};
        return legal.slice().sort((a,b)=>score(b)-score(a))[0]||legal[0];
      }
      if(pending.special==='sm7BeforeAttack'&&['sv10LavaBurst','sv10CrescendoWave'].includes(pending.rule)){
        const b=state.sides[side],enemy=state.sides[foeOf(side)],stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip),target=enemy.active;
        const en=core.effectiveEnergy(state,side,b.active),raw=pending.rule==='sv10LavaBurst'?70*Number(pending.count||0):30*(Number(en.Water||0)+Number(en.Miracle||0)+Number(en.Rainbow||0)+(en.__sm5UnitCards||[]).filter(t=>t.includes('Water')).length);
        const hit=target?effects.attackDamageWithState(state,side,b.active,foeOf(side),target,raw,data.cardById):0;
        if(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||!picks.length)return stop||legal[0];
        return picks[0]||stop||legal[0];
      }
      if(rule==='cel25c:darkRay')return legal.find(a=>!a.choiceSkip)||legal[0];
      if(rule==='cel25CryOfDestruction'){
        const enemy=state.sides[foeOf(side)],picks=legal.filter(a=>!a.choiceSkip);
        return picks.sort((a,b)=>{const score=x=>{const p=slotFor(enemy,x.choiceTarget,x.choiceBenchIndex);return (p===enemy.active?50:0)+effects.totalEnergy(p?.energy||{})+(p?.specialEnergy||[]).length*2;};return score(b)-score(a);})[0]||legal[0];
      }
      if(rule==='swsh5Selickt'&&pending.kind==='option'){
        const board=state.sides[side];return legal.find(a=>pending.effect.zones?.[a.choiceOption]===(board.deck.length<=4||board.hand.length<=1?'hand':'deck'))||legal[0];
      }
      if(rule==='swsh5Sordward'&&pending.effect?.stage==='answer')return legal.find(a=>a.choiceOption===0)||legal[0];
      if(rule==='sm9ElectroShaker'||rule==='sm10Kaleidostorm'){
        // Never cycle Energy endlessly between two slots. CPU moves toward its Active only.
        const board=state.sides[side],stop=legal.find(x=>x.choiceSkip);
        if(pending.effect.stage==='source')return legal.find(x=>!x.choiceSkip&&pending.effect.opts?.[x.choiceOption]?.p!==board.active?.uid)||stop||legal[0];
        return legal.find(x=>x.choiceTarget==='active')||stop||legal[0];
      }
      if(rule==='swsh3Breeder'&&pending.effect.amazingBloom||rule==='sm12HandAttach'&&pending.effect.healAll)return legal.find(x=>!x.choiceSkip)||legal[0];
      if(rule==='sm9SearchAttach'&&data.cardById(slots(state.sides[side]).find(p=>p.uid===pending.sourceUid)?.cardId)?.abilities?.some(a=>a.name==='Buzzap Generator')&&pending.effect.stage==='attach')return legal.find(x=>x.choiceTarget==='active')||legal.find(x=>!x.choiceSkip&&x.choiceBenchIndex!==slots(state.sides[side]).find(p=>p.uid===pending.sourceUid)?.benchSlot)||legal[0];
      if(['swsh4CastOffShell','swsh4CaraLiss','swsh4Nessa','swsh4Cheese','swsh4Devolution','swsh35Adornment','sm9TopAttach','sm9SearchAttach','sm9DanceAncients','sm9NineTemptations','sm9AdventurousAppetite'].includes(rule))return legal.find(x=>!x.choiceSkip)||legal[0];
      if(pending.special==='swsh7ToolOverflow'){const board=state.sides[side],p=slots(board).find(x=>x.uid===pending.sourceUid),c=data.cardById(p?.cardId);return legal.find(a=>!effects.usefulToolRecipient(data.cardById(a.choiceCardId),c))||legal[0];}
      if(pending.special==='swsh7PrizeReaction'){
        const board=state.sides[side],ref=state.swsh7PrizeReaction?.ref,picks=legal.filter(a=>!a.choiceSkip);
        if(ref?.cardId==='swsh7-165'){
          const score=a=>{const p=slotFor(board,a.choiceTarget,a.choiceBenchIndex);if(!p)return -Infinity;const c=data.cardById(p.cardId),before=core.effectiveEnergy(state,side,p),after=core.effectiveEnergy(state,side,{...p,specialEnergy:[...(p.specialEnergy||[]),ref]});const gain=Math.max(0,...(c?.attacks||[]).map(at=>missingForCost(at.cost,before)-missingForCost(at.cost,after)));return gain*50+(a.choiceTarget==='active'?15:5)-effects.totalEnergy(before)*2;};
          return picks.sort((a,b)=>score(b)-score(a))[0]||legal[0];
        }
        if(ref?.cardId==='swsh7-146'){
          const score=a=>{const c=data.cardById(a.choiceCardId);if(!c)return -Infinity;const supply=board.energySupply||[],coverage=Math.max(0,...(c.attacks||[]).map(at=>[...String(at.cost||'')].every(k=>k==='C'||supply.includes(effects.ENERGY_CODE[k]))?Number(at.damage||0):0));return Number(c.hp||0)+coverage+(c.stage==='Basic'?0:20);};
          return picks.sort((a,b)=>score(b)-score(a))[0]||legal[0];
        }
        return picks[0]||legal[0];
      }
      if(pending.effect?.rule==='swsh11DynamicTail'){
        const board=state.sides[side],score=a=>{const p=slotFor(board,a.choiceTarget,a.choiceBenchIndex);if(!p)return -Infinity;const remaining=core.maxHp(state,side,p)-Number(p.damage||0);return (remaining<=60?-1000:0)+(p===board.active?-40:0)+remaining-10*attachedCount(p);};
        return legal.slice().sort((a,b)=>score(b)-score(a))[0]||legal[0];
      }
      if(pending.special==='sm7WishPrize')return legal.find(a=>a.choiceOption===1)||legal[0];
      if(pending.special==='sm7Grounding')return legal.find(a=>!a.choiceSkip)||legal[0];
      if(pending.special==='sm7BeforeAttack'&&pending.rule==='swsh6Tentacles'){
        const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip);
        const hit=target?effects.attackDamageWithState(state,side,me.active,foeOf(side),target,40*Number(pending.count||0),data.cardById):0;
        if(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||!picks.length)return stop||legal[0];
        return picks[0];
      }
      if(pending.special==='sm7BeforeAttack'&&['czPsyPurge','wpBurningFire','me2InfernoX','swsh7ExtremeFreeze','swsh9DynamicSpark'].includes(pending.rule)){const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip);const hit=target?effects.attackDamageWithState(state,side,me.active,foeOf(side),target,(pending.rule==='wpBurningFire'?10:0)+(pending.rule==='wpBurningFire'?10:['czPsyPurge','me2InfernoX'].includes(pending.rule)?90:60)*Number(pending.count||0),data.cardById):0;if(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||!picks.length)return stop||legal[0];return picks.find(a=>a.choiceTarget==='bench')||picks[0];}
      if(pending.special==='sm7BeforeAttack'&&['svpThunderstrikeTail','svpTwoBumpBolt'].includes(pending.rule)){
        const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip),amph=pending.rule==='svpThunderstrikeTail';
        const raw=amph?140+(pending.count===2?100:0):10+80*Number(pending.count||0),hit=target?effects.attackDamageWithState(state,side,me.active,foeOf(side),target,raw,data.cardById):0;
        if(stop&&(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)))return stop;
        return picks[0]||stop||legal[0];
      }
      if(pending.special==='sm7BeforeAttack'&&['swsh6MaxLance','swsh6RepeatedStrike'].includes(pending.rule)){
        const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip),max=pending.rule==='swsh6MaxLance';
        const hit=target?effects.attackDamageWithState(state,side,me.active,foeOf(side),target,(data.cardById(me.active?.cardId)?.attacks?.[pending.attackAction?.attackIndex]?.damage??(max?10:120))+(max?120:30)*Number(pending.count||0),data.cardById):0;
        if(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||!picks.length)return stop||legal[0];
        picks.sort((a,b)=>{const score=x=>{const p=slotFor(me,x.choiceTarget,x.choiceBenchIndex);return (p===me.active?-20:0)+attachedCount(p);};return score(b)-score(a);});return picks[0];
      }
      if(pending.special==='sm7BeforeAttack'&&['swsh7SpiralBurst','swsh7MaxBurst'].includes(pending.rule)){const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):0,hit=n=>effects.attackDamageWithState(state,side,me.active,foeOf(side),target,20+80*n,data.cardById);if(!target||hit(0)>=remaining)return stop||legal[0];const picks=legal.filter(a=>!a.choiceSkip).sort((a,b)=>pending.opts[a.choiceOption].n-pending.opts[b.choiceOption].n);return picks.find(a=>hit(pending.opts[a.choiceOption].n)>=remaining)||picks.at(-1)||stop||legal[0];}
      if(pending.special==='sm7BeforeAttack'&&['swsh11ScrapShort','swsh11MaxFrost','swsh11FloeReturn'].includes(pending.rule)){
        const me=state.sides[side],target=state.sides[foeOf(side)].active,stop=legal.find(a=>a.choiceSkip),picks=legal.filter(a=>!a.choiceSkip),base=pending.rule==='swsh11ScrapShort'?40:pending.rule==='swsh11MaxFrost'?120:0,step=pending.rule==='swsh11MaxFrost'?50:40;
        const hit=target?effects.attackDamageWithState(state,side,me.active,foeOf(side),target,base+step*Number(pending.count||0),data.cardById):0;
        if(!target||hit>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||!picks.length)return stop||legal[0];
        return picks.find(a=>a.choiceTarget==='bench')||picks[0];
      }
      if(pending.special==='sm7BeforeAttack'&&pending.rule==='dc1RockStomp'){
        const me=state.sides[side],enemy=state.sides[foeOf(side)],target=enemy.active,picks=legal.filter(a=>!a.choiceSkip),stop=legal.find(a=>a.choiceSkip),remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):0;
        if(!picks.length||effects.attackDamageWithState(state,side,me.active,foeOf(side),target,40*Number(pending.count||0),data.cardById)>=remaining)return stop||picks[0]||legal[0];
        picks.sort((a,b)=>{const score=x=>{const p=slotFor(me,x.choiceTarget,x.choiceBenchIndex);return (p===me.active?-20:0)+attachedCount(p)+(x.effectSpecialEnergyUid?5:0);};return score(b)-score(a);});return picks[0]||stop||legal[0];
      }
      if(pending.special==='sm7BeforeAttack'){
        const picks=legal.filter(a=>!a.choiceSkip),stop=legal.find(a=>a.choiceSkip);
        if(pending.rule==='sv5TricolorPump'){
          const me=state.sides[side],enemy=state.sides[foeOf(side)],action=pending.attackAction||{},nested=action.copiedEffectSelection?JSON.parse(action.copiedEffectSelection):action,target=slotFor(enemy,/bench/i.test(nested.choiceTarget||nested.target||'')?'bench':'active',nested.choiceBenchIndex??nested.benchIndex);
          const count=Number(pending.count||0),hit=n=>sv5TricolorEstimate(state,side,target,n);
          if(!target||hit(count)>=core.maxHp(state,foeOf(side),target)-Number(target.damage||0)||hit(count+1)<=hit(count))return stop||picks[0]||legal[0];
          return picks[0]||stop||legal[0];
        }
        if(pending.rule==='sandyFear')return picks[0]||stop||legal[0];
        const me=state.sides[side],target=state.sides[foeOf(side)].active;
        const remaining=target?core.maxHp(state,foeOf(side),target)-Number(target.damage||0):0;
        const current=effects.attackDamageWithState(state,side,me.active,foeOf(side),target,(['swsh35Whisk','sm75ExplosiveJet','sm8MindBlown','sm10Fireball','sm10RocketSplash'].includes(pending.rule)?0:pending.rule==='sm8LavaFlow'?50:30)+(['sm10RocketSplash','swsh35Whisk'].includes(pending.rule)?60:50)*Number(pending.count||0),data.cardById);
        if(current>=remaining||!picks.length)return stop||legal[0];
        if(pending.rule==='sm10Fireball')return picks[0]||stop||legal[0];
        // Prefer surplus energy or an already-damaged Bench over draining the Active.
        picks.sort((a,b)=>{const score=x=>{const p=slotFor(me,x.choiceTarget,x.choiceBenchIndex);return (p===me.active?-20:0)+attachedCount(p);};return score(b)-score(a);});
        return picks[0]||stop||legal[0];
      }
      if(pending.effect?.type==='sm7Rule'&&['doubleCharge','redEyes','steelworks','strikeRun','mining','beastBall'].includes(rule)){
        if(rule==='strikeRun'&&pending.effect.stage==='switch')return legal.find(a=>a.choiceSkip)||legal[0];
        return legal.find(a=>!a.choiceSkip)||legal[0];
      }
      // Mysterious Treasures (dp2): pick opposing-player decisions on their
      // own merits. Wager uses a public-state-derived choice, never the hidden
      // opponent selection, and changes its selection after an RPS tie.
      if(rule.startsWith('dp2:')&&pending.kind==='option'){
        const stage=String(pending.effect?.stage||''),choose=n=>legal.find(a=>a.type==='effectChoice'&&a.choiceOption===n);
        if(rule==='dp2:115:teamGalacticsWager'){
          if(stage==='rock'||stage==='foeRock'){
            const round=Number(state.dp2WagerRound||0);
            let hash=((state.rngState>>>0)^Math.imul(round+1,0x9e3779b9)^(side==='player'?0x51cc2341:0xa72d6d8f))>>>0;
            hash^=hash>>>16;hash=Math.imul(hash,0x7feb352d)>>>0;hash^=hash>>>15;
            return choose(hash%3)||legal[0];
          }
          const cap=stage==='drawLoser'?3:6,me=state.sides[side];
          if(stage==='drawUs'||stage==='drawFoe'||stage==='drawLoser'){
            const n=Math.min(cap,Math.max(0,(me?.deck||[]).length),Math.max(0,Number(me?.handLimit||8)-(me?.hand||[]).length));
            return choose(n)||legal[0];
          }
        }
        if(rule==='dp2:3:charityTail'&&stage==='offer'){
          const me=state.sides[side],active=me?.active,health=Number(data.cardById(active?.cardId)?.hp||0)-Number(active?.damage||0);
          return choose(me?.hand?.length>=2&&(health<=80||me.hand.length>3)?1:0)||legal[0];
        }
        if(rule==='dp2:2:powerCancel'&&stage==='offer')return choose(state.sides[side]?.hand?.length>=4?1:0)||legal[0];
        if(rule==='dp2:18:memoryOut'&&stage==='offer')return choose(1)||legal[0];
        if(rule==='dp2:23:evolutionaryToxic'&&stage==='offer')return choose(state.sides[foeOf(side)]?.active?.conditions?.poison?0:1)||legal[0];
        if(rule==='dp2:39:freezeUp'&&stage==='offer')return choose(1)||legal[0];
        if(rule==='dp2:39:iceBind'&&stage==='decision')return choose(state.sides[side]?.hand?.length>1?0:legal.filter(a=>a.type==='effectChoice').length-1)||legal[0];
        if(rule==='dp2:30:trickPlay'&&stage==='guess')return choose((Number(state.turnNumber||0)+(state.rngState>>>0))%2)||legal[0];
      }
      // EX Power Keepers Bench/evolution Powers explicitly say 'may'. The
      // default first-option policy blindly burned/injured our own Active
      // with a Star, even when the opponent gained the same benefit. Evaluate
      // only PUBLIC board state; do not inspect the opponent's hidden hand.
      if(pending.originSide===side&&pending.kind==='option'&&pending.effect?.ex16OptionalPower==='offer'&&
         ['ex16:92:cursedEyes','ex16:99:chillingBreath','ex16:100:crimsonRay',
          'ex16:101:yellowRay','ex16:102:blueRay'].includes(rule)){
        const own=state.sides[side]?.active,enemy=state.sides[foeOf(side)]?.active;
        const myCard=own&&data.cardById(own.cardId),theirCard=enemy&&data.cardById(enemy.cardId);
        const remaining=(p,c)=>p?Number(c?.hp||0)-Number(p.damage||0):0;
        let use=true;
        if(rule==='ex16:100:crimsonRay'){
          const ownBurned=!!own?.conditions?.burn,enemyBurned=!!enemy?.conditions?.burn;
          use=!!enemy&&!enemyBurned&&(ownBurned||remaining(enemy,theirCard)<=20||!own);
        }else if(rule==='ex16:101:yellowRay'){
          use=!!enemy&&(remaining(enemy,theirCard)<=10&&remaining(own,myCard)>10||
            remaining(enemy,theirCard)<remaining(own,myCard)-40);
        }else if(rule==='ex16:102:blueRay'){
          const myDamage=Number(own?.damage||0),theirDamage=Number(enemy?.damage||0);
          const myConditions=!!(own?.conditions?.burn||own?.conditions?.poison||own?.conditions?.sleep||
            own?.conditions?.paralysis||own?.conditions?.confusion);
          const theirConditions=!!(enemy?.conditions?.burn||enemy?.conditions?.poison||enemy?.conditions?.sleep||
            enemy?.conditions?.paralysis||enemy?.conditions?.confusion);
          use=myDamage>theirDamage||myConditions&&!theirConditions;
        }
        const chosen=legal.find(a=>a.type==='effectChoice'&&a.choiceOption===(use?0:1));
        if(chosen)return chosen;
      }
      // Charizard δ's evolution-triggered Peal of Thunder is a "may" Power.
      // CPU knows its own 30-card deck composition, not its top-card order:
      // decline when no physical Energy remains rather than milling five
      // otherwise valuable cards for no possible attachment.
      if(pending.originSide===side&&rule==='ex14:4:power'&&pending.kind==='option'&&!pending.effect?.step){
        const hasPhysicalEnergy=(state.sides[side].deck||[]).some(ref=>data.cardById(ref.cardId)?.kind==='energy');
        const wanted=hasPhysicalEnergy?0:1;
        const chosen=legal.find(a=>a.type==='effectChoice'&&a.choiceOption===wanted);
        if(chosen)return chosen;
      }
      // Power Spray is an opponent-turn interrupt, never a normal Trainer.
      // The AI should cancel an opponent's real Poké-Power if it has three SP
      // in play and the physical Power Spray card in its own hand.
      if(pending.special==='pl1PowerSpray'){
        const interrupt=legal.find(a=>a.type==='effectChoice'&&a.choiceOption===1);
        if(interrupt)return interrupt;
      }
      // Invisible Tentacles requires discarding a *real* hand card to attack.
      // Prefer the cheapest expendable physical card, not an invalid Skip.
      if(pending.special==='pl1InvisibleTentacles'){
        const cards=state.sides[side]?.hand||[];
        const choices=legal.filter(a=>a.type==='effectChoice'&&Number.isInteger(a.choiceHandIndex));
        choices.sort((a,b)=>{
          const score=x=>{const c=data.cardById(cards[x.choiceHandIndex]?.cardId);return c?.kind==='energy'?0:c?.kind==='trainer'?2:3;};
          return score(a)-score(b);
        });
        if(choices.length)return choices[0];
      }
      // Platinum Stage 2: finish beneficial optional attacks/Powers with actual
      // legal choices. This logic uses only our own hand/deck/discard and the
      // publicly visible board; no opposing concealed cards are inspected.
      if(pending.originSide===side&&rule.startsWith('pl1:')){
        const actions=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip),
          key=rule.slice(4),stage=String(pending.effect?.stage||''),us=state.sides[side];
        const pick=(fn)=>actions.find(fn)||actions[0];
        const slot=a=>a.choiceTarget==='active'?us.active:(us.bench||[]).find(p=>p.benchSlot===a.choiceBenchIndex);
        const severity=p=>Number(p?.damage||0)+(p?.conditions?.poison?15:0)+(p?.conditions?.burn?15:0);
        if(key==='lookers'&&pending.kind==='option'){
          if(stage==='who'){
            // Refill our depleted hand, or disrupt a larger enemy hand.
            const ours=(us.hand||[]).length,theirs=state.sides[foeOf(side)]?.hand?.length||0;
            return pick(a=>a.choiceOption===(ours<=2?0:theirs>=5?1:0));
          }
          if(stage==='draw'){
            const recipient=state.sides[pending.effect?.affectedSide]||us,
              count=Math.min(5,Math.max(0,(recipient.deck||[]).length+(recipient.hand||[]).length));
            return pick(a=>a.choiceOption===count);
          }
        }
        if(key==='nurseCall'&&stage==='healing'&&pending.kind==='pokemon'){
          actions.sort((a,b)=>severity(slot(b))-severity(slot(a)));
          if(actions.length)return actions[0];
        }
        if(key==='lifeHerb'&&pending.kind==='pokemon'){
          actions.sort((a,b)=>severity(slot(b))-severity(slot(a)));
          if(actions.length)return actions[0];
        }
        if(key==='reheat'&&pending.kind==='handCard'){
          if((us.deck||[]).length>=2&&actions.length)return actions[0];
        }
        if(['ascension','energyStream','flashBite','hospitality'].includes(key)&&actions.length)return actions[0];
      }
      // Platinum's printed "search for up to N Basic Pokémon and put them on
      // your Bench" attacks are optional. As with Blissey ex Energy
      // Absorption, a CPU should not immediately skip a beneficial choice.
      // Inspect only its own deck and public Bench; no opponent hidden data.
      if(pending.originSide===side&&pending.kind==='deckCard'&&
         pending.effect?.type==='benchFromDeck'&&pending.effect?.choose&&
         ['pl1-17','pl1-73','pl1-75','pl1-86'].includes(state.sides[side]?.active?.cardId)&&
         (state.sides[side]?.bench||[]).filter(Boolean).length<Number(state.sides[side]?.benchLimit||3)){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip&&Number.isInteger(a.choiceDeckIndex));
        if(available.length){
          const pool=state.sides[side].deck||[];
          available.sort((a,b)=>{
            const rating=action=>{
              const card=data.cardById(pool[action.choiceDeckIndex]?.cardId);
              const wanted=state.sides[side]?.energyType||'Colorless';
              const preferred=card?.deckMeta?.preferredEnergyTypes||[];
              return (preferred.includes(wanted)?100:0)+Number(card?.hp||0)/10+(card?.attacks||[]).length;
            };
            return rating(b)-rating(a);
          });
          return available[0];
        }
      }
      // EX Unseen Forces makes many beneficial effects optional. Choosing
      // Skip by default wasted Potions, Fire Dance, Jolteon's Energy ramp,
      // Lanturn's discard recovery, Onix's retrieval and Unown Q's Energy
      // search even though the player had paid the attack/Trainer cost.
      const helpfulEx10={
        'ex10:trainer:95':['pokemon'],
        'ex10:5:0':['pokemon','option'],
        'ex10:8:0':['pokemon'],
        'ex10:40:0':['option'],
        'ex10:65:0':['option'],
        'ex10:Q:0':['option'],
        'ex10:W:0':['option'],
        'ex10:71:0':['deckCard'],
        'ex10:46:0':['deckCard'],
        // Blissey ex Energy Absorption can recover up to three Energy after
        // attacking. Never auto-skip its optional recovery menu when live
        // discarded Energy are selectable.
        'ex10:101:0':['option']
      };
      if(pending.originSide===side&&helpfulEx10[rule]?.includes(pending.kind)){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length){
          if(rule==='ex10:trainer:95'){
            const ss=state.sides[side],getSlot=a=>slotFor(ss,a.choiceTarget,a.choiceBenchIndex);
            available.sort((a,b)=>Number(getSlot(b)?.damage||0)-Number(getSlot(a)?.damage||0));
          }else if(['ex10:5:0','ex10:8:0'].includes(rule)&&pending.kind==='pokemon'){
            available.sort((a,b)=>attachScore({type:'attach',target:b.choiceTarget,benchIndex:b.choiceBenchIndex},
              {...state,sides:{...state.sides,[side]:{...state.sides[side],energyType:rule==='ex10:5:0'?'Fire':'Lightning'}}},side)-
              attachScore({type:'attach',target:a.choiceTarget,benchIndex:a.choiceBenchIndex},
              {...state,sides:{...state.sides,[side]:{...state.sides[side],energyType:rule==='ex10:5:0'?'Fire':'Lightning'}}},side));
          }
          return available[0];
        }
      }
      // EX Delta Species optional searches and discard recovery should be
      // completed by the CPU instead of automatically selecting Skip.
      const usefulEx11=new Set(['ex11:trainer:91','ex11:trainer:92','ex11:trainer:98',
        'ex11:power:12','ex11:20:0','ex11:45:0','ex11:55:0',
        'ex11:111:0','ex11:112:0','ex11:113:0']);
      if(pending.originSide===side&&usefulEx11.has(rule)&&['option','deckCard','pokemon','handCard'].includes(pending.kind)){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length)return available[0];
      }
      // Flygon ex Emerge Charge can retrieve two Energy after evolving. React
      // Energy powers Reactive Blast, so recover it ahead of generic Basic
      // Energy if the physical special card is in the discard pile.
      if(pending.originSide===side&&rule==='ex12:power:87'&&pending.kind==='option'){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        const react=available.find(a=>/React Energy/.test(String(pending.options?.[a.choiceOption]||'')));
        if(react)return react;
        if(available.length)return available[0];
      }
      // EX Legend Maker's printed deck/energy recovery is strategically useful.
      const usefulEx12=new Set(['ex12:power:8','ex12:power:18','ex12:power:43','ex12:7:0',
        'ex12:27:0','ex12:29:0','ex12:48:0','ex12:54:0','ex12:61:0','ex12:64:0','ex12:76','ex12:trainer:76','ex12:trainer:77']);
      if(pending.originSide===side&&usefulEx12.has(rule)){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length)return available[0];
      }
      // Energy Recycle System is a TWO-STAGE choice. Skipping both stages
      // after using the Trainer used to leave the CPU's recovered Energy
      // stranded in its discard. Prefer a useful source/destination.
      if(rule==='ex10:trainer:81'){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length){
          if(!pending.effect?.recoveryMode&&pending.kind==='option'){
            const handAvailable=!state.sides[side].handEnergyUsed;
            return available.find(a=>a.choiceOption===(handAvailable?0:1))||available[0];
          }
          return available[0];
        }
      }
      if(pending.effect?.type==='snap99Camera'&&pending.kind==='pokemon'){
        const ss=state.sides[side],choices=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        return choices.find(a=>ss.deck.some(r=>data.cardById(r.cardId)?.name===data.cardById(a.choiceCardId)?.name))||choices[0];
      }
      if(pending.effect?.type==='snap99Album'&&pending.kind==='discardCard'){
        const pick=legal.find(a=>a.type==='effectChoice'&&!a.choiceSkip);if(pick)return pick;
      }
      // Selecting an actual eligible deck card is better than throwing away
      // a search effect, provided the engine has offered a legal choice.
      if(['deckCard','discardCard'].includes(pending.kind)&&legal.some(a=>a.type==='effectChoice'&&!a.choiceSkip)&&
         ['searchChosen','searchRandomBasic'].includes(pending.effect?.type)){
        return legal.find(a=>a.type==='effectChoice'&&!a.choiceSkip);
      }
      // Energy Search can offer a Zone Energy via an optional option menu.
      // Previously the generic 'optional => Skip' fallback discarded the
      // result of a perfectly legal Energy-search Trainer.
      if(pending.kind==='option'&&pending.effect?.type==='searchChosen'&&
          (pending.effect.zoneTypes||pending.effect.chooseEnergySource)){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length){
          // If a physical Basic is also in the deck, use a fresh Zone source
          // by preference; the physical recovered card remains drawable.
          if(pending.effect.chooseEnergySource)return available.find(a=>a.choiceOption>0)||available[0];
          return available[0];
        }
      }
      // EX4's Team Balls, Conspirators, Archie and Call for Family effects
      // offer an *optional* deck search. An earlier generic heuristic always
      // chose Skip, even when a useful Pokémon was actually available. These
      // are beneficial searches, not costs or mandatory exchanges. The CPU
      // must actually take the card (including on Beginner difficulty).
      if(pending.kind==='option'&&['ex4:trainer:77','ex4:trainer:82'].includes(rule)&&pending.effect?.step==='source'){
        const e=pending.effect,ss=state.sides[side],team=rule.endsWith(':77')?'Aqua':'Magma';
        const hasBasic=ss.deck.some(ref=>{const c=data.cardById(ref.cardId);return c?.kind==='pokemon'&&c.stage==='Basic'&&c.name.startsWith('Team '+team+"'s");});
        const picks=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        const physical=e.hasPhysical&&picks.find(a=>a.choiceOption===0);
        if(physical&&(hasBasic||!e.zoneTypes?.length))return physical;
        const types=e.zoneTypes||[],preferred=ss.energySupply?.find(t=>types.includes(t));
        return picks.find(a=>types[a.choiceOption-(e.hasPhysical?1:0)]===preferred)||physical||picks[0]||legal[0];
      }
      if(pending.kind==='deckCard'&&rule.startsWith('ex4:')){
        const available=legal.filter(a=>a.type==='effectChoice'&&!a.choiceSkip);
        if(available.length){
          const ss=state.sides[side],empty=!ss.bench.filter(Boolean).length;
          const score=a=>{
            const card=data.cardById(a.choiceCardId),basic=card?.kind==='pokemon'&&card.stage==='Basic';
            // If the Bench is empty, retrieve Basics before evolutions;
            // otherwise prefer relevant Pokémon to spare Energy cards.
            return (basic?(empty?1000:500):card?.kind==='pokemon'?200:0)+Number(card?.hp||0)*.01;
          };
          available.sort((a,b)=>score(b)-score(a));
          return available[0];
        }
      }
      return legal.find(a=>a.choiceSkip===true&&pending.optional===true)||legal[0];
    }
    if(level===0){
      let selected=legal.map((action,index)=>({action,index,score:beginner(action,state,side)})).sort((a,b)=>b.score-a.score||a.index-b.index)[0].action;
      if(selected.type==='trainer'&&selected.cardId==='SNAP99-evaluation'&&!selected.swsh4Substitution){
        const view=publicPosition(state,side),winning=legal.find(a=>a.type==='attack'&&projectedKnockout(view,side,a,level)===1000);
        if(winning)selected=winning;
      }
      return pocketSequenceSelection(state,side,legal,selected,null,level);
    }
    const position=publicPosition(state,side),ranked=legal.map(action=>evaluate(position,action,side,level));
    // Once the advanced planner has handed control back, a demonstrated
    // match finish must outrank unrelated setup, including free attachments.
    if(level===3&&state.format==='classic'){
      const win=expertVisibleFinish(position,side,ranked);
      if(win)return win;
    }
    // Prize selection may leave a lethal attack in effectChoice rather than
    // finished. Never let the setup bonus outrank a projected opposing KO.
    if(ranked.some(c=>c.action.type==='attack'&&c.next?.log?.slice(position.log.length).some(e=>e.type==='ko'&&e.side===foeOf(side)))){
      for(const c of ranked)if(Math.abs(c.score)<1000000)c.score-=benchSetupAttackBonus(c.action,position,side);
    }
    ranked.sort((a,b)=>b.score-a.score);
    // Expert scores short sequences with the real action engine: e.g. damage boost
    // before the winning attack, draw before attachment, switch before a useful KO.
    if(level===3&&ranked[0].score<1000000){
      for(const candidate of ranked.slice(0,8)){
        const next=candidate.next;if(!next||next.phase!=='battle'||next.activeSide!==side)continue;
        const follow=core.legalActions(next,side).filter(a=>{const c=data.cardById(a.cardId);return next.format!=='classic'||a.type!=='trainer'||c?.trainerType!=='Tool'||usefulClassicTool(next,side,a,c);});let best=candidate.score;
        for(const action of follow){const future=evaluate(next,action,side,level);best=Math.max(best,future.score-1);}
        candidate.score=best;
      }
      ranked.sort((a,b)=>b.score-a.score);
    }
    const sequenced=classicSequenceBefore(state,side,legal,ranked[0].action,position,level)||ranked[0].action;
    const koSelected=preserveClassicKnockout(state,side,legal,sequenced,position,level)||sequenced;
    const retreatSelected=classicRetreatKnockout(state,side,legal,koSelected,position,level)||koSelected;
    const defensiveSelected=classicDefensiveSwitch(state,side,legal,retreatSelected,level)||retreatSelected;
    const selected=defensiveSelected.type==='retreat'&&defensiveSelected!==koSelected?(classicSequenceBefore(state,side,legal,defensiveSelected,position,level)||defensiveSelected):defensiveSelected;
    // The Classic Basic Energy Zone grants one attachment per turn. There is
    // no reason to throw that opportunity away while a legal target exists.
    // Finish draws/evolutions/Trainers first if the search wants them, but
    // attach before committing to an attack or voluntarily ending the turn.
    if(state.format==='classic'&&state.phase==='battle'&&(['attack','endTurn'].includes(selected.type)||selected.type==='stadiumAction'&&data.cardById(selected.cardId)?.effect?.endTurnIfHealed)){
      const options=legal.filter(action=>action.type==='attach'||action.type==='attachSpecial');
      if(options.length){
        options.sort((a,b)=>attachScore(b,state,side)-attachScore(a,state,side));
        return options[0];
      }
    }
    // Fairy Transfer's first action only opens a menu, so the generic
    // one-action evaluator can miss its value. Finish a proven useful chain
    // before committing to an attack or pass (but after normal setup).
    if(state.format==='classic'&&state.phase==='battle'&&['attack','endTurn'].includes(selected.type)){
      const transfer=legal.find(a=>a.type==='ability'&&abilityEffect(data.cardById(a.cardId),a.abilityIndex)?.rule==='xy1:fairyTransfer');
      if(transfer)return transfer; // already filtered for positive payment progress
    }
    if(level===3&&state.format==='classic'&&state.phase==='battle'&&['attack','endTurn'].includes(selected.type)&&typeof planning?.psychicEmbracePriority==='function'){
      const ranked=legal.filter(a=>a.type==='ability').map(a=>({a,value:planning.psychicEmbracePriority(state,side,a)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value);
      if(ranked.length)return ranked[0].a;
    }
    // When advanced search has spent its turn allowance, the live fallback
    // can still finish productive public acceleration before a nonwinning
    // attack. Re-evaluate each activation; never defer a certain match win.
    if(level===3&&state.format==='classic'&&state.phase==='battle'&&['attack','endTurn'].includes(selected.type)&&typeof planning?.legacyAccelerationRootPriority==='function'){
      const useful=legal.filter(a=>a.type==='ability').map(a=>({a,gain:planning.legacyAccelerationRootPriority(state,side,a)})).filter(x=>x.gain>0).sort((a,b)=>b.gain-a.gain);
      if(useful.length){
        if(selected.type==='attack'&&projectedKnockout(position,side,selected,level)>=1000)return selected;
        return useful[0].a;
      }
    }
    // The projected result of a multi-step ability may stop at its menu.
    // Give a simple, useful acceleration a chance before ending the turn;
    // rank direct target variants by the same recipient heuristic.
    if(state.format==='classic'&&state.phase==='battle'&&['attack','endTurn','retreat','ability'].includes(selected.type)){
      const candidates=legal.filter(a=>a.type==='ability'&&(selected.type!=='ability'||a.cardId===selected.cardId&&a.target===selected.target&&a.benchIndex===selected.benchIndex&&a.abilityIndex===selected.abilityIndex)).map(a=>({a,spec:accelerationSpec(abilityEffect(data.cardById(a.cardId),a.abilityIndex))})).filter(x=>x.spec&&!x.spec.heal&&!x.spec.drawAfter&&!x.spec.condition).map(x=>({...x,value:accelerationValue(state,side,x.a,x.spec)})).sort((a,b)=>b.value-a.value);
      if(candidates[0]?.value>0)return candidates[0].a;
    }
    // The final choice must respect observed denial even when a search branch
    // ranked the exposed Active highly; compare only the same Energy resource.
    if(state.format==='classic'&&['attach','attachSpecial'].includes(selected.type)&&selected.target==='active'&&
       (state.sides[side].active?.cpuDenialTurns||[]).filter(t=>state.turnNumber-t<=6).length>=2){
      const alternatives=legal.filter(a=>a.type===selected.type&&a.handIndex===selected.handIndex&&a.target==='bench');
      alternatives.sort((a,b)=>attachScore(b,state,side)-attachScore(a,state,side));
      if(alternatives.length&&attachScore(alternatives[0],state,side)>attachScore(selected,state,side)+25)return alternatives[0];
    }
    // Expert's two-ply simulation can sometimes pick a legal Holon attachment
    // solely for its Colorless supply and overlook a printed Body payoff on
    // another target. Keep the shared attachment evaluation authoritative
    // whenever that alternative has a clear synergy advantage.
    if(state.format==='classic'&&selected.type==='attachSpecial'&&
       /^Holon Energy (?:FF|GL|WP)$/.test(data.cardById(selected.cardId)?.name||'')){
      const alternatives=legal.filter(a=>a.type==='attachSpecial'&&a.handIndex===selected.handIndex);
      alternatives.sort((a,b)=>attachScore(b,state,side)-attachScore(a,state,side));
      if(alternatives.length&&attachScore(alternatives[0],state,side)>attachScore(selected,state,side)+25)
       return alternatives[0];
    }
    if(selected.type==='trainer'&&selected.cardId==='SNAP99-evaluation'&&!selected.swsh4Substitution){
      const winning=legal.find(a=>a.type==='attack'&&projectedKnockout(position,side,a,level)===1000);
      if(winning)return winning;
    }
    return pocketSequenceSelection(state,side,legal,selected,position,level);
  }
  // Live decisions only: no simulation RNG, hidden opposing cards, or mutation
  // of gameplay state. A repeated public position is a safety signal, not a
  // strategic evaluator. Keep a bounded per-battle/per-acting-side history.
  const cpuSafetyHistory=new WeakMap();
  const positiveEnergy=e=>Object.entries(e||{}).filter(([,n])=>Number(n)>0).sort(([a],[b])=>a.localeCompare(b));
  const publicRefs=rs=>(rs||[]).map(r=>[r.cardId,r.uid]).sort((a,b)=>String(a[1]).localeCompare(String(b[1])));
  // Some finite effects queue selections before committing any board changes.
  // Count their progress without retaining selected hidden card identities,
  // RNG, log length or a monotonically increasing generic action counter.
  function pendingProgress(p){
    const keys=['left','amount','remainingCount','remainingPicks','selectedCount','pickedCount','placedCount','countLeft','step','index','pickIndex','picks','picked','selected','selections','chosen','targets','order','ordered','remainingUids','remainingCards','remainingTargets'];
    const summary=o=>keys.map(k=>{const v=o?.[k];return Array.isArray(v)?v.length:(typeof v==='number'&&Number.isFinite(v)?v:null);});
    return [summary(p),summary(p?.effect)];
  }
  function cpuPositionKey(state,side){
    const slot=p=>p&&[p.uid,p.cardId,p.benchSlot,p.damage||0,positiveEnergy(p.energy),publicRefs(p.specialEnergy),publicRefs(p.extraTools),p.tool?.cardId||p.toolCardId||null,p.conditions||{},p.stack||[]];
    const board=(b,own)=>[slot(b.active),(b.bench||[]).map(slot),b.hand.length,b.deck.length,b.prizes.length,own?publicRefs(b.hand):null,publicRefs(b.discard),positiveEnergy(b.energyDiscard),b.energyType,b.energyUsed,b.handEnergyUsed,b.retreated,b.supporterUsed,b.gxAttackUsed,b.vstarPowerUsed,own?b.abilityUsed:null,b.neoEnergyConversions||[]];
    const p=state.pendingChoice,e=p?.effect;
    return JSON.stringify([state.phase,state.activeSide,state.choiceSide,state.promotionSide,state.stadium?.cardId,state.stadium?.ownerSide,state.stadium?.orientation,state.stadium?.facing,board(state.sides[side],true),board(state.sides[foeOf(side)],false),p&&[p.kind,p.special,p.rule,p.side,p.originSide,p.selectionSide,p.sourceUid,p.count,p.remaining,p.optional,p.excludeUids,p.allowedUids?.length,p.options?.length,e?.type,e?.rule,e?.stage,e?.phase,e?.count,e?.remaining,e?.placed,e?.maxMoves?e?.moves:null,e?.sourceUid,e?.fromUid,e?.energyType,e?.energyUid,pendingProgress(p)]]);
  }
  function safetyRecord(state,side){
    let all=cpuSafetyHistory.get(state);if(!all){all={};cpuSafetyHistory.set(state,all);}
    const turn=state.turnNumber+':'+state.sides[side].turnCount;
    if(all[side]?.turn!==turn)all[side]={turn,positions:new Map(),steps:0,blocked:false,last:null};
    return all[side];
  }
  function cpuSafetyBlocked(state,side){return !!cpuSafetyHistory.get(state)?.[side]?.blocked;}
  function resetCpuSafety(state,side){const all=cpuSafetyHistory.get(state);if(all)delete all[side];}
  function chooseActionInternal(state,side,difficulty,actionCount,experimentalPolicy,menu){
    if(state.format!=='classic'||!['battle','effectChoice','promote'].includes(state.phase))return chooseActionRaw(state,side,difficulty,actionCount,menu);
    const h=safetyRecord(state,side),key=cpuPositionKey(state,side),stamp=String(actionCount??'')+':'+(state.log?.length||0);
    // Repeated inspection of an unchanged state is not an executed action.
    const sameInspection=h.last?.key===key&&h.last.stamp===stamp;
    let row=h.positions.get(key);if(!row){row={visits:0,actions:[],recoveries:[]};h.positions.set(key,row);}
    if(!sameInspection){row.visits++;h.steps++;}
    h.blocked=false;let selected;
    const guarded=row.visits>=3||h.steps>=96;
    if(guarded){
      const legal=menu??core.legalActions(state,side);
      // A render/inspection may ask for the same recovery decision twice.
      // Only mark that recovery attempted once the caller advances its step.
      if(sameInspection&&h.last.guarded&&h.last.action&&legal.some(a=>sameAction(a,h.last.action)))return h.last.action;
      if(state.phase==='battle'){selected=legal.find(a=>a.type==='attack'&&!row.actions.some(old=>sameAction(old,a)))||legal.find(a=>a.type==='endTurn')||null;if(!selected)h.blocked=true;}
      else if(state.phase==='effectChoice'){
        // Only use a decline that the actual engine offered. Never abandon
        // mandatory costs, force endTurn during a choice, or invent a pass.
        const decline=a=>a.choiceSkip===true||/^(?:done|finish|stop|decline|skip)$/i.test(String(a.choiceLabel||'').trim());
        selected=legal.find(a=>decline(a)&&!row.recoveries.some(old=>sameAction(old,a)));
        if(!selected&&h.steps<96&&!legal.some(decline))selected=legal.find(a=>!row.actions.some(old=>sameAction(old,a)));
        if(selected&&decline(selected)&&!sameInspection)row.recoveries.push(selected);
        if(!selected)h.blocked=true;
      }else {selected=legal.find(a=>!row.actions.some(old=>sameAction(old,a)));if(!selected||h.steps>=96){selected=null;h.blocked=true;}}
    }else {
      // Experimental policies are subordinate to the shared loop guard.
      // Classic opponent by default; a headless player policy requires explicit matching viewer and tier.
      // Validate the actual menu; failure retains the selected legacy tier.
      if(state.phase==='battle'&&typeof experimentalPolicy==='function'&&(side==='opponent'?(experimentalPolicy.tacticalViewer===undefined||experimentalPolicy.tacticalViewer===side)&&(difficulty==='Beginner'||(['Intermediate','Advanced','Expert'].includes(difficulty)&&experimentalPolicy.tacticalDifficulty===difficulty)):experimentalPolicy.tacticalViewer===side&&experimentalPolicy.tacticalDifficulty===difficulty&&DIFFICULTIES.includes(difficulty)))try{
        const legal=core.legalActions(state,side),proposal=experimentalPolicy(state,legal,actionCount);
        if(proposal&&legal.includes(proposal)&&energyTransRootAllowed(state,side,proposal))selected=proposal;
      }catch(_){/* Safe fallback below. */}
      if(!selected)selected=chooseActionRaw(state,side,difficulty,actionCount,menu);
    }
    if(selected&&!row.actions.some(old=>sameAction(old,selected)))row.actions.push(selected);
    h.last={key,stamp,difficulty,guarded,action:selected||null};return selected||null;
  }
  function chooseAction(state,side,difficulty,actionCount,experimentalPolicy){
    return chooseActionInternal(state,side,difficulty,actionCount,experimentalPolicy);
  }
  // Optional headless playtesting already needs the exact menu for its fallback.
  // Share one synchronous query with the legacy policy, without caching across
  // actions or bypassing the engine's independent applyAction validation.
  function choosePlaytestAction(state,side,actionCount){
    const legal=core.legalActions(state,side);
    if(!legal.length)return {legal,action:null,errors:0};
    try{return {legal,action:chooseActionInternal(state,side,'Beginner',actionCount,undefined,legal),errors:0};}
    catch(_){return {legal,action:null,errors:1};}
  }
  function runTurn(state,side,difficulty){
    let count=0;
    while(count<(state.format==='classic'?128:48)){
      const acting=state.phase==='effectChoice'?state.choiceSide:state.phase==='promote'?state.promotionSide:state.phase==='setup'?state.setupSide:state.activeSide;
      if(state.phase==='finished'||state.phase==='battle'&&acting!==side)break;
      const action=chooseAction(state,acting,difficulty,count);if(!action)break;core.applyAction(state,acting,action);count++;
    }
    if(state.phase==='battle'&&state.activeSide===side){const end=core.legalActions(state,side).find(a=>a.type==='endTurn');if(end)core.applyAction(state,side,end);}
    return state;
  }
  return {DIFFICULTIES,tacticalDifficulty,sameAction,chooseAction,choosePlaytestAction,runTurn,cpuSafetyBlocked,resetCpuSafety,_test:{stadiumUtility,stadiumWorthPlaying,attachmentProjection,holonReturnRank,pendingPrizeCredit,pendingPrizeWinner,cpuPositionKey,snap99EvaluationEstimate,snap99EvaluationWorth,evaluate,pocketSequenceBefore,pocketAccelerationSpec,pocketEnergyRecipientScore,pocketPreferAcceleration,pocketAccelerationChoice,deficit,sideValue,matchupDamage,benchSetupAttackBonus,attachScore,classicAttachmentProgress,visibleEvolutionProgress,classicSequenceBefore,preserveClassicKnockout,projectedKnockout,resetsOwnHand,publicPosition,classicPokemonSearch,pocketPokemonSearch,classicRetreatKnockout,classicDefensiveSwitch,classicDefensiveSwitchChoice,visibleReplyRisk,defensivePosition}};
});
