(function(root, factory){
  let data = root && root.LuckyDexTCGPBattleData;
  let effects = root && root.LuckyDexTCGPBattleEffects;
  let decks = root && root.LuckyDexTCGPBattleDecks;
  let rarity = root && root.LuckyDexCardRarity;
  if (typeof module === 'object' && module.exports){
    data = require('./tcgp-battle-data.js');
    effects = require('./tcgp-battle-effects.js');
    decks = require('./tcgp-battle-decks.js');
    rarity = require('./card-rarity-v0253.js');
    module.exports = factory(data,effects,decks,rarity);
  } else if (root){
    root.LuckyDexTCGPBattleCore = factory(data,effects,decks,rarity);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function(data,effects,decks,rarity){
  'use strict';
  // Evaluation-only states are tracked out of band: ordinary action payloads cannot grant affordability bypass.
  const snap99EvaluationStates=new WeakSet();
  // Optional, out-of-band observation bridge. Never serialize observers or pass
  // a hidden-zone array/UID to the planner. Only explicit rule-site events are
  // knowledge evidence. Opaque physical references are used *inside the core*
  // to verify that an audited transition did not also mutate an unhandled zone.
  const knowledgeObservers=new WeakMap(),knowledgeActions=new WeakMap(),knowledgeBoards=new WeakMap();
  const KNOWLEDGE_SIDES=['player','opponent'];
  function watchKnowledge(state,viewer,receive){
    if(state?.format!=='classic'||!KNOWLEDGE_SIDES.includes(viewer)||typeof receive!=='function')throw new Error('Invalid Classic knowledge observer');
    let observers=knowledgeObservers.get(state);if(!observers){observers=new Map();knowledgeObservers.set(state,observers);}
    if(observers.has(viewer))throw new Error('Knowledge observer already attached');
    const observer={viewer,receive};observers.set(viewer,observer);
    const stop=()=>{if(observers.get(viewer)===observer){observers.delete(viewer);if(!observers.size&&knowledgeObservers.get(state)===observers)knowledgeObservers.delete(state);}};
    observer.stop=stop;stop.isActive=()=>knowledgeObservers.get(state)===observers&&observers.get(viewer)===observer;return stop;
  }
  const knowledgeCounts=state=>Object.fromEntries(KNOWLEDGE_SIDES.map(w=>[w,{handCount:state.sides[w].hand.length,deckCount:state.sides[w].deck.length}]));
  const sameRefs=(a,b)=>a.length===b.length&&a.every((r,i)=>r===b[i]);
  function beginKnowledgeAction(state,observers,action){
    const j={observers:[...observers.values()],events:[],supplemental:[],audited:state.phase==='battle'&&['attach','bench','evolve','endTurn','attachSpecial'].includes(action?.type),sides:{}};
    // The initial Hypnotic hand selection is an audited public discard; arbitrary
    // copied attacks are NOT yet audited. No knowledge from rollback choices.
    if(state.phase==='effectChoice'&&state.pendingChoice?.special==='sm10HypnoticHand')j.audited=true;
    for(const who of KNOWLEDGE_SIDES){const board=state.sides[who],v={who,board,hand:board.hand.slice(),deck:board.deck.slice(),valid:true};j.sides[who]=v;knowledgeBoards.set(board,{j,v});}
    knowledgeActions.set(state,j);return j;
  }
  function knowledgeEvent(j,v,kind,fields={},audience='public'){
    if(audience==='public'||j.observers.some(o=>o.viewer===audience))j.events.push({audience,side:v.who,kind,...fields});
  }
  // Explicit public rule-site evidence, independent of hidden-zone order tracking.
  // No refs, hidden identities, or actual Zone order enter the packet.
  function knowledgeSupplement(state,who,id,generated,count){
    const j=knowledgeActions.get(state);if(!j||state.format!=='classic'||!KNOWLEDGE_SIDES.includes(who)||!data.cardById(id)?.basicEnergy||!Number.isSafeInteger(count)||count<1||count>240)return;
    j.supplemental.push({audience:'public',side:who,kind:'supplementalEnergy',cardId:id,zoneGenerated:generated===true,count});
  }
  function knowledgeDraw(board,ref){const k=knowledgeBoards.get(board);if(!k)return;const {j,v}=k;if(v.deck.shift()!==ref)v.valid=false;v.hand.push(ref);knowledgeEvent(j,v,'draw',{count:1});}
  function knowledgePublicHandRemoval(state,side,index,ref){const j=knowledgeActions.get(state);if(!j)return;const v=j.sides[side];if(v.hand.splice(index,1)[0]!==ref)v.valid=false;knowledgeEvent(j,v,'handRemove',{count:1,cards:[ref.cardId]});}
  function knowledgeReveal(state,viewer,side,kind,refs){const j=knowledgeActions.get(state);if(!j)return;j.audited=true;const v=j.sides[side];if(!j.observers.some(o=>o.viewer===viewer))return;knowledgeEvent(j,v,kind,{cards:refs.map(r=>r.cardId)},viewer);}
  // Only called from audited rule sites where the moving cards were public
  // before the insertion. Do not reconstruct evidence from hidden deck contents.
  // An empty insertion marks the corresponding public choice opening as audited.
  function knowledgePublicDeckInsert(state,owner,position,refs){
    const j=knowledgeActions.get(state);if(!j)return;
    const v=KNOWLEDGE_SIDES.map(w=>j.sides[w]).find(x=>x.board===owner);if(!v)return;
    j.audited=true;
    if(!['top','bottom'].includes(position)||!Array.isArray(refs)||refs.length>1){v.valid=false;return;}
    // Basic Energy may carry Zone provenance not represented by this ledger.
    // Keep that transition fail-closed until exact provenance is supported.
    if(refs.some(r=>!data.cardById(r?.cardId)||data.cardById(r.cardId).basicEnergy)){v.valid=false;return;}
    if(position==='top')v.deck.unshift(...refs);else v.deck.push(...refs);
    if(!sameRefs(v.deck,owner.deck))v.valid=false;
    if(refs.length)knowledgeEvent(j,v,position==='top'?'publicTopInsert':'publicBottomInsert',{cards:refs.map(r=>r.cardId)});
  }
  function knowledgeShuffleBefore(state,items){const j=knowledgeActions.get(state);if(!j)return null;const v=KNOWLEDGE_SIDES.map(w=>j.sides[w]).find(x=>x.board.deck===items);if(!v)return null;if(!sameRefs(v.deck,items))v.valid=false;return {j,v};}
  function knowledgeShuffleAfter(k,items){if(!k)return;k.v.deck=items.slice();knowledgeEvent(k.j,k.v,'shuffle');}
  function finishKnowledgeAction(state,j,ok){
    knowledgeActions.delete(state);for(const who of KNOWLEDGE_SIDES)knowledgeBoards.delete(j.sides[who].board);
    const counts=knowledgeCounts(state),invalid=[];
    const supplemental=ok&&state.pendingChoice?.special!=='coinReroll'?j.supplemental:[];
    for(const who of KNOWLEDGE_SIDES){const v=j.sides[who],b=state.sides[who];if(!ok||!j.audited||state.pendingChoice?.special==='coinReroll'||!v.valid||!sameRefs(v.hand,b.hand)||!sameRefs(v.deck,b.deck))invalid.push(who);}
    // Unsupported effects, rollbacks and missed same-count changes clear the
    // relevant certainty. Never forward a speculative or uncommitted event.
    for(const observer of j.observers){
      if(knowledgeObservers.get(state)?.get(observer.viewer)!==observer)continue;
      // Each receiver gets a separate packet; private reveal provenance and
      // identities are excluded for the other viewer before delivery.
      const packet={counts:Object.fromEntries(KNOWLEDGE_SIDES.map(w=>[w,{...counts[w]}])),invalid:[...invalid],events:[...j.events.filter(e=>!invalid.includes(e.side)&&(e.audience==='public'||e.audience===observer.viewer)),...supplemental].map(e=>({...e,...(e.cards?{cards:[...e.cards]}:{})}))};
      try{observer.receive(packet);}catch(_){observer.stop();}
    }
  }


  // Reprints can use variant apostrophes or symbol spacing, but are still the
  // same evolution/copy identity in the Classic format.
  function classicCardName(name){return String(name||'').replace(/[’]/g,"'").replace(/\s+(?=[♀♂])/g,'').replace(/\s*δ\s*$/u,'').trim();}
  function classicEvolutionMatches(baseName,parentName){const a=classicCardName(baseName),p=classicCardName(parentName);return a===p||(p==='Burmy'&&/^Burmy (?:Plant|Sandy|Trash) Cloak$/.test(a));}
  function seedValue(seed){
    let n = Number(seed);
    if (!Number.isFinite(n)) n = Date.now();
    n = (n >>> 0) || 0x6d2b79f5;
    return n;
  }

  function random(state){
    let x = state.rngState >>> 0;
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    state.rngState = x >>> 0;
    return (state.rngState >>> 0) / 4294967296;
  }

  function flipTurnCoin(state,side){const roll=random(state);return !effects.overthinkForcesTails(state,side,data.cardById)&&roll<0.5;}

  function shuffle(state, list){
    const journal=knowledgeShuffleBefore(state,list);
    for (let i=list.length-1;i>0;i--){
      const j = Math.floor(random(state) * (i+1));
      [list[i],list[j]] = [list[j],list[i]];
    }
    knowledgeShuffleAfter(journal,list);
    return list;
  }

  let slotSequence=0;
  function makePokemonSlot(cardId, playedOnSideTurn, uid){
    const card = data.cardById(cardId);
    if (!card || card.kind !== 'pokemon'&&card.effect?.type!=='playFossil'&&card.id!=='xy4-102') throw new Error(`Not a Pokémon battle card: ${cardId}`);
    return {
      uid:uid || `slot-${cardId}-${++slotSequence}`,
      cardId:card.id,
      stack:[card.id],
      damage:0,
      energy:{}, specialEnergy:[],
      playedOnSideTurn:Math.max(0,Number(playedOnSideTurn || 0)),
      benchSlot:null, conditions:{}, tool:null, extraTools:[], temporaryTrainers:[]
    };
  }


  function pokemonOn(sideState){ return [sideState?.active,...(sideState?.bench||[])].filter(Boolean); }
  function toolsOf(slot){ return slot?[slot.tool,...(slot.extraTools||[])].filter(Boolean):[]; }
  function activeToolsOf(state,slot){return effects.activeToolsOf(state,slot,data.cardById);}
  effects.setNewMoonCardLookup(data.cardById);
  function sv6FestivalLead(state,side,p){return !!p&&state.format==='classic'&&['sv6-149','sv8pt5-108'].includes(activeStadium(state,p)?.cardId)&&data.cardById(p.cardId)?.abilities?.some(a=>a.name==='Festival Lead')&&!effects.abilitiesSuppressed(state,side,p,data.cardById);}
  function activeStadium(state,slot){return state?.format==='classic'&&(Number(state.xy11WickedWindUntil||0)>=Number(state.turnNumber||0)||effects.newMoonProtects(state,slot,data.cardById))?null:state?.stadium||null;}


  function temporaryTrainersOf(slot){return slot?(slot.temporaryTrainers||[]).filter(Boolean):[];}
  function attachTool(slot,ref){ if(!slot.tool)slot.tool=ref;else{slot.extraTools=slot.extraTools||[];slot.extraTools.push(ref);} }

  function normalizeBenchSlots(sideState){
    const bench=sideState?.bench||[],cap=Math.max(0,Math.min(8,Number(sideState?.benchLimit??3)));
    // A newly played Narrow Gym may temporarily leave three Pokémon on the
    // Bench pending a return-to-hand choice. Keep all three visible until the
    // player has chosen one. Afterwards, no Pokémon may remain in hidden slot 2.
    const visible=Math.min(8,Math.max(cap,bench.filter(Boolean).length));
    const used=new Set(),unplaced=[];
    // Reserve valid physical slots first. Otherwise an off-screen Pokémon at
    // slot 2 could steal slot 0 from a Pokémon already displayed there.
    bench.forEach(slot=>{
      if(!slot)return;
      const physical=Number(slot.benchSlot);
      if(Number.isInteger(physical)&&physical>=0&&physical<visible&&!used.has(physical))used.add(physical);
      else unplaced.push(slot);
    });
    for(const slot of unplaced){
      const physical=Array.from({length:visible},(_,i)=>i).find(i=>!used.has(i));
      if(physical===undefined)continue;
      slot.benchSlot=physical;used.add(physical);
    }
    return bench;
  }

  function benchArrayIndex(sideState,benchIndex){
    normalizeBenchSlots(sideState);
    const physical=Number(benchIndex);
    return (sideState?.bench||[]).findIndex(slot=>slot&&Number(slot.benchSlot)===physical);
  }

  function benchSlotAt(sideState,benchIndex){
    const index=benchArrayIndex(sideState,benchIndex);
    return index>=0?sideState.bench[index]:null;
  }

  // Eternal Zone shares the existing physical eight-slot Bench. Keep the
  // predicate live: a suppressed Ability or a type change can disable it.
  function eternalZoneActive(state,side){
    if(state?.format!=='classic')return false;
    const board=state.sides?.[side],slots=pokemonOn(board);
    if(!slots.some(p=>['swsh3-117','swsh3-192','swsh45sv-SV122'].includes(data.cardById(p.cardId)?.reprintOf||p.cardId)&&data.cardById(p.cardId)?.battleEnabled&&
      !effects.abilitiesSuppressed(state,side,p,data.cardById)))return false;
    return slots.every(p=>effects.effectiveTypes(state,side,p,data.cardById).includes('Darkness'));
  }
  function eternalZoneCanPlace(state,side,cardId,castOff=false,assemblingUnion=false){
    if(data.cardById(cardId)?.pokemonVUnion&&!assemblingUnion)return false;
    if(['sv6-61','sv6-193','sv8pt5-151','svp-126'].includes(cardId))return false;
    if(cardId==='swsh4-66'&&!castOff)return false;
    if(!eternalZoneActive(state,side))return true;
    const card=data.cardById(cardId);
    return card?.kind==='pokemon'&&(card.types||[card.subtype]).includes('Darkness');
  }
  function maxBenchSize(sideState){return Math.max(0,Math.min(8,Number(sideState?.benchLimit??3)));}

  function emptyBenchSlots(sideState){
    normalizeBenchSlots(sideState);
    const used=new Set((sideState?.bench||[]).filter(Boolean).map(slot=>Number(slot.benchSlot)));
    return Array.from({length:maxBenchSize(sideState)},(_,i)=>i).filter(i=>!used.has(i));
  }

  function placeOnBench(sideState,slot,benchIndex){
    const physical=Number(benchIndex);
    if(!Number.isInteger(physical)||physical<0||physical>=maxBenchSize(sideState))throw new Error('That Bench slot is unavailable.');
    if(benchSlotAt(sideState,physical))throw new Error(`Bench ${physical+1} is already occupied.`);
    slot.benchSlot=physical;
    sideState.bench.push(slot);
    normalizeBenchSlots(sideState);
    return slot;
  }

  function makeDeck(side, ids){
    return ids.map((cardId,index)=>({uid:`${side}-card-${index+1}`,cardId}));
  }

  function isBasic(ref){
    const card = data.cardById(ref && ref.cardId);
    return !!(card && card.kind === 'pokemon' && card.stage === 'Basic' && card.id!=='swsh4-66');
  }

  // Steam Siege Talonflame's Gale Wings permits ONLY the opening Active
  // placement. It does not make Talonflame Basic for Bench or evolutions.
  function sm7SetupEligible(state,side,ref){return state?.format==='classic'&&state.openingToss?.stage!=='choose'&&side!==state.firstSide&&(data.cardById(ref?.cardId)?.reprintOf||ref?.cardId)==='sm7-52';}
  function snap99LegendCall(ref,state){return state?.format==='classic'&&data.cardById(ref?.cardId)?.legendCall===true;}
  function setupDoll(ref,state){return state?.format==='classic'&&ref?.cardId==='sv4-175';}
  function isOpeningActive(ref,state,side){return setupDoll(ref,state)||snap99LegendCall(ref,state)||isBasic(ref)||ref?.cardId==='xy11-96'||(state?.format==='classic'&&['swsh12pt5-44','me1-28'].includes(ref?.cardId))||sm7SetupEligible(state,side,ref);}
  function ensureOpeningBasic(state, sideState){
    if (sideState.hand.some(ref=>isOpeningActive(ref,state,sideState.id))) return;
    const idx = sideState.deck.findIndex(ref=>isBasic(ref)||snap99LegendCall(ref,state));
    if (idx < 0) throw new Error(`${state?.format==='classic'?'Classic TCG':'Pocket'} deck must contain at least one Basic Pokémon.`);
    const replacement = sideState.deck[idx];
    sideState.deck[idx] = sideState.hand[0];
    sideState.hand[0] = replacement;
  }

  function drawCard(sideState){
    const hasLimit=sideState?.handLimit!=null,limit=hasLimit?Number(sideState.handLimit):null;
    if (!sideState.deck.length || (hasLimit&&Number.isFinite(limit)&&limit>=0&&sideState.hand.length>=limit)) return null;
    const card = sideState.deck.shift();
    sideState.hand.push(card);
    knowledgeDraw(sideState,card);
    return card;
  }

  // Hard Classic hand cap. drawCard prevents ordinary overflow at source.
  // Some legacy effects add several cards with direct hand.push/splice, so
  // enforce it after each real action/choice as a shared safety net. Never
  // delete an excess card: place it at the bottom of its owner's draw deck,
  // preserving identity and a visible log of the redirection.
  function enforceHandLimit(state){
    if(state?.format!=='classic')return;
    for(const side of ['player','opponent']){
      const ss=state.sides[side];
      // Saved battles from before this rule may still store handLimit=null.
      ss.handLimit=8;
      const limit=8;
      if(!Number.isFinite(limit)||limit<0||ss.hand.length<=limit)continue;
      // Keep cards newly returned by an effect (such as Unown O), rather
      // than negating the printed return-to-hand result. Older hand cards
      // are the overflow sent back to the owner's draw deck.
      const overflow=ss.hand.splice(0,ss.hand.length-limit);
      ss.deck.push(...overflow);
      state.log.push({type:'handLimit',side,limit,amount:overflow.length,cards:overflow.map(r=>r.cardId),reason:'Excess cards put on bottom of draw deck'});
    }
  }

  function prepareOpeningHand(state, side){
    const s = state.sides[side];
    const opening=Math.max(1,Number(state.rules?.openingHand||5));
    for (let i=0;i<opening;i++) drawCard(s);
    ensureOpeningBasic(state,s);
  }

  function snap99OpeningOptions(state,side){const s=state.sides[side],refs=s.hand.filter(r=>isOpeningActive(r,state,side));return refs;}
  function snap99PromotionOptions(state,board){const valid=board.bench.filter(p=>p&&effects.snap99CanEnterActive(state,board,p));return valid.length?valid:board.bench.filter(Boolean);}
  function autoSetup(state, side){
    const s = state.sides[side];
    if(!s.hand.length)prepareOpeningHand(state,side);
    const activeIndex = s.hand.indexOf(snap99OpeningOptions(state,side)[0]);
    const [activeRef] = s.hand.splice(activeIndex,1);
    s.active = makePokemonSlot(activeRef.cardId,0,activeRef.uid);
    const benchLimit=Math.max(0,Number(state.rules?.benchSize??3));
    for (let i=s.hand.length-1;i>=0 && s.bench.length<benchLimit;i--){
      if (!isBasic(s.hand[i])&&!snap99LegendCall(s.hand[i],state)&&!sm7SetupEligible(state,side,s.hand[i])&&!setupDoll(s.hand[i],state)) continue;
      const [ref] = s.hand.splice(i,1);
      const slot=makePokemonSlot(ref.cardId,0,ref.uid);
      placeOnBench(s,slot,emptyBenchSlots(s)[0]);
    }
  }

  const RULE_PROFILES=Object.freeze({
    pocket:Object.freeze({id:'pocket',deckSize:20,openingHand:5,prizeCount:0,winMode:'points',winPoints:3,handLimit:10,benchSize:3,firstTurnEnergy:false}),
    classic:Object.freeze({id:'classic',deckSize:30,openingHand:7,prizeCount:5,winMode:'prizes',winPoints:null,handLimit:8,benchSize:3,firstTurnEnergy:true})
  });
  function battleRules(format){return RULE_PROFILES[String(format||'pocket').toLowerCase()]||RULE_PROFILES.pocket;}
  function createSide(side, ids, energyType, energyTypes, rules){
    const types=energyTypes==null?(energyType?[energyType]:decks.analyzeDeck(ids).recommendedEnergyTypes):energyTypes;
    const maxEnergyTypes=rules?.id==='classic'?8:3;
    if(!Array.isArray(types)||types.length<1||types.length>maxEnergyTypes||new Set(types).size!==types.length||types.some(t=>!Object.values(effects.ENERGY_CODE).includes(t)))throw new Error(`Energy Zone requires one to ${maxEnergyTypes} distinct valid Energy types.`);
    return {
      id:side,
      deck:makeDeck(side,ids), hand:[], discard:[], lostZone:[], energyDiscard:{}, energySupply:null, active:null, bench:[], benchLimit:3, points:0,
      prizes:[],prizesTaken:0,handLimit:rules?.handLimit==null?null:Number(rules.handLimit),
      energyTypes:types.slice(), energyType:types[0], nextEnergyType:types[0], energyAvailable:false, energyUsed:false, handEnergyUsed:false, retreated:false,
      turnCount:0, pointsGainedThisTurn:0, pointsGainedLastTurn:0, knockoutsTaken:0, lastKnockedOutCardIds:[]
    };
  }
  function setupPrizes(state,side){
    const s=state.sides[side],count=Math.max(0,Number(state.rules?.prizeCount||0));
    if(!count)return;
    s.prizes=s.deck.splice(0,count);s.prizesTaken=0;
  }

  // First Ticket uses the original Black & White setup order: draw the
  // opening hand, optionally spend one Ticket, then determine first player.
  function openingTicketIndex(state,side){return state.sides[side].hand.findIndex(ref=>data.cardById(ref.cardId)?.effect?.openingOnly==='firstTicket');}
  function resolveOpeningToss(state,playerUsesTicket){
    const opening=state.openingToss;
    if(opening?.stage!=='choose')throw new Error('The opening toss has already been resolved.');
    const used={player:false,opponent:false};
    for(const side of ['player','opponent']){
      // CPU policy is independent of the human decision. Both players commit
      // at most one card from their own opening hand.
      if(side==='player'&&!playerUsesTicket)continue;
      const index=openingTicketIndex(state,side);if(index<0)continue;
      const ss=state.sides[side],ref=ss.hand.splice(index,1)[0];ss.discard.push(ref);used[side]=true;
      state.log.push({type:'openingTicket',side,cardId:ref.cardId});
    }
    const heads=used.player===used.opponent?random(state)<0.5:null;
    const first=heads===null?(used.player?'player':'opponent'):(heads?'player':'opponent');
    if(heads!==null)state.log.push({type:'coin',side:'player',reason:'Opening coin toss',heads,results:[heads]});
    state.firstSide=state.activeSide=first;
    Object.assign(opening,{stage:'result',used,heads,firstSide:first});
    state.log.push({type:'openingToss',side:first,heads,used:{...used}});
  }
  function createBattle(options){
    const opts = options || {},rules=battleRules(opts.format),format=rules.id;
    const playerDeck = Array.isArray(opts.playerDeck) ? opts.playerDeck.slice() : [];
    const opponentDeck = Array.isArray(opts.opponentDeck) ? opts.opponentDeck.slice() : [];
    if (playerDeck.length !== rules.deckSize || opponentDeck.length !== rules.deckSize) throw new Error(`${format==='classic'?'Classic TCG':'Pocket'} battles require ${rules.deckSize}-card decks.`);
    if(format==='classic'&&[playerDeck,opponentDeck].some(d=>d.filter(id=>id==='SNAPFLORIO-029').length>1))throw new Error('Shaymin Prism Star: at most one copy per deck.');
    if(format==='classic'){for(const deck of [playerDeck,opponentDeck]){const result=data.CLASSIC?.validateDeck?.(deck);if(!result?.ok)throw new Error(`Illegal Classic TCG deck: ${(result?.errors||['Classic card data is unavailable.'])[0]}`);}}
    if([playerDeck,opponentDeck].some(deck=>!deck.some(id=>{const c=data.cardById(id);return c?.kind==='pokemon'&&(c.stage==='Basic'||format==='classic'&&c.legendCall===true)&&c.id!=='swsh4-66';})))throw new Error('Each deck requires at least one Basic Pokémon.');
    const firstSide = opts.firstSide === 'opponent' ? 'opponent' : 'player';
    const manualPlayerSetup = !!opts.manualPlayerSetup;
    // Explicit opt-in for the live UI; Ticket decks always use the new rule.
    // Existing scripted or lab games keep their original setup contract.
    const useOpeningToss=format==='classic'&&(opts.openingCoinToss===true||[playerDeck,opponentDeck].some(ids=>ids.some(id=>data.cardById(id)?.effect?.openingOnly==='firstTicket')));
    const state = {
      schema:1,format,rules:{...rules},
      rngState:seedValue(opts.seed),
      phase:manualPlayerSetup?'setup':'battle', winner:null, reason:null,
      setupSide:manualPlayerSetup?'player':null,
      firstSide,
      activeSide:firstSide,
      turnNumber:1,
      log:[],
      sides:{
        player:createSide('player',playerDeck,opts.playerEnergyType,opts.playerEnergyTypes,rules),
        opponent:createSide('opponent',opponentDeck,opts.opponentEnergyType,opts.opponentEnergyTypes,rules)
      }
    };
    if(format==='classic'){state.sides.player.birthdayDeclared=opts.playerBirthday===true;state.sides.opponent.birthdayDeclared=opts.opponentBirthday===true;state.sides.player.birthdayVirtual=opts.playerBirthdayVirtual===true;state.sides.opponent.birthdayVirtual=opts.opponentBirthdayVirtual===true;}
    shuffle(state,state.sides.player.deck);
    shuffle(state,state.sides.opponent.deck);
    // Classic uses a real, ordered Basic Energy supply outside the 30 cards.
    // 240 cards supports the full 100-turn safety limit and extra searches.
    // The queue is seeded once and is never rerolled behind the player's back.
    if(format==='classic')for(const ss of Object.values(state.sides)){
      ss.energySupply=Array.from({length:240},(_,index)=>ss.energyTypes[index%ss.energyTypes.length]);
      shuffle(state,ss.energySupply);
      ss.energyType=ss.energySupply[0];
      ss.nextEnergyType=ss.energySupply[0];
    }
    // Opening hands are drawn before Prize cards are set aside. Pocket has no
    // Prizes, so its existing setup order is unchanged in observable play.
    if(useOpeningToss)state.openingToss={stage:'choose'};
    prepareOpeningHand(state,'player');prepareOpeningHand(state,'opponent');
    setupPrizes(state,'player');setupPrizes(state,'opponent');
    if(useOpeningToss&&!manualPlayerSetup){resolveOpeningToss(state,true);state.openingToss.stage='done';}
    if (!manualPlayerSetup) autoSetup(state,'player');
    if(!useOpeningToss||!manualPlayerSetup)autoSetup(state,'opponent');
    if(!manualPlayerSetup&&format==='classic'){const a=state.sides.player.active?.cardId==='dp7-48',b=state.sides.opponent.active?.cardId==='dp7-48';
      if(a!==b){state.firstSide=a?'player':'opponent';state.activeSide=state.firstSide;state.log.push({type:'dp7Overeager',side:state.firstSide});}}
    if (!manualPlayerSetup) beginTurn(state,state.firstSide);
    return state;
  }

  function neoToolCheck(state,side){
    if(state.format!=='classic')return;
    const ss=state.sides[side];for(const slot of pokemonOn(ss)){
      for(const ref of toolsOf(slot)){
        const id=ref.cardId,healing=id==='neo1-93'?40:id==='neo1-99'?20:0;
        const index=toolsOf(slot).findIndex(x=>x.uid===ref.uid);
        const cure=id==='neo1-94'&&Object.keys(slot.conditions||{}).length>0;
        if((healing&&slot.damage>=healing)||cure){if(healing)slot.damage=Math.max(0,slot.damage-effects.legendaryHealAmount(state,slot,data.cardById,(healing)));if(cure)slot.conditions={};
          if(slot.tool?.uid===ref.uid){slot.tool=null;if(slot.extraTools?.length)slot.tool=slot.extraTools.shift();}
          else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
          ss.discard.push(ref);state.log.push({type:'neoTool',side,cardId:id,healed:healing,statusCured:cure});
        }
      }
    }
  }
  function neoTrapActive(state,side,slot,kind){
    if(state.format!=='classic'||!slot)return false;
    const opponent=side==='player'?'opponent':'player',foe=state.sides[opponent],isActive=sourceUid=>foe.active?.uid===sourceUid;
    const active=kind==='retreat'||kind==='switch';
    const foeActive=foe.active;
    if(kind==='retreat'&&foeActive?.cardId==='SNAPFOUNJA-007'&&!effects.abilitiesSuppressed(state,opponent,foeActive,data.cardById))return true;
    return active&&(!!(slot.neoMeanLook&&isActive(slot.neoMeanLook.sourceUid))||!!(slot.neoWebLock&&isActive(slot.neoWebLock.sourceUid))||!!(slot.neoJawClamp&&isActive(slot.neoJawClamp.sourceUid)&&state.turnNumber<=Number(slot.neoJawClamp.expiresTurn||0))||(kind==='retreat'&&!!(slot.neoScaryFace&&state.turnNumber<=slot.neoScaryFace.expiresTurn)));
  }
  function neoAttackLocked(state,side,slot,attackName){
    if(state.format!=='classic'||!slot)return false;
    return !!(slot.neoAttackLock||slot.neoScaryFace&&state.turnNumber<=slot.neoScaryFace.expiresTurn||slot.neoAmnesia&&slot.neoAmnesia.expiresTurn>=state.turnNumber&&slot.neoAmnesia.attackName===attackName);
  }
  function neoRecycleSpecial(ss,ref,state){if(effects.specialEnergyTextActive(state,ref,data.cardById)&&['neo1-105','sm11-212','sm11-257'].includes(ref?.cardId))ss.hand.push(ref);else ss.discard.push(ref);}
  // Preserve pre-existing automatic return effects before consulting Cubone Tree.
  // Used only for paths that already use neoRecycleSpecial, not Lost Zone or
  // return-to-hand effects that never discard Energy in the first place.
  function snap99RecycleDiscardedSpecial(state,owner,slot,ref){
    const naturallyReturns=effects.specialEnergyTextActive(state,ref,data.cardById)&&['neo1-105','sm11-212','sm11-257'].includes(ref?.cardId);
    if(naturallyReturns||!effects.snap99DiscardAttachedSpecial(state,owner,slot,ref,data.cardById))neoRecycleSpecial(owner,ref,state);
  }

  function beginTurn(state, side){
    const s = state.sides[side];
    s.turnCount += 1;
    // Heat Wave's temporary pre-attack snapshot belongs only to the turn
    // that just ended. A switching attack can leave it on a benched attacker;
    // extra turns can bypass the normal end-turn cleanup as well. Never let
    // stale snapshots enter an ordinary decision or a later Heat Wave check.
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who]))delete p.dp7PreAttackEnergy;
    // XY12 Conversion 3 changes Weakness only until the end of the attacker's next turn.
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who]))
      if(p.weaknessOverrideExpiresTurn!=null&&state.turnNumber>p.weaknessOverrideExpiresTurn){delete p.weaknessOverride;delete p.weaknessOverrideExpiresTurn;}

    s.energyUsed = false;
    s.handEnergyUsed = false;
    s.retreated = false;
    s.supporterUsed = false;
    s.bw8SupportersPlayed = 0;
    s.stadiumUsed = false;
    s.abilityUsed = s.abilityUsed || {};
    s.energyAvailable = !!state.rules?.firstTurnEnergy || !(state.turnNumber === 1 && side === state.firstSide);
    if(s.energyAvailable){
      if(Array.isArray(s.energySupply)){
        // This turn consumes the TOP of the supply, not an independent RNG roll.
        s.energyType=s.energySupply.shift()||null;
        s.nextEnergyType=s.energySupply[0]||null;
        if(!s.energyType)s.energyAvailable=false;
        state.log.push({type:'energySupplyDraw',side,energyType:s.energyType,remaining:s.energySupply.length});
      }else{
        s.energyType=s.nextEnergyType||s.energyTypes[0];
        s.nextEnergyType=s.energyTypes.length>1?s.energyTypes[Math.floor(random(state)*s.energyTypes.length)]:s.energyTypes[0];
      }
    }
    neoToolCheck(state,side);
    // Flashfire Luvdisc Heart Wink prevents only the natural draw at the
    // beginning of this next turn. Trainers and attack draws remain legal.
    const xy2NoDraw=state.format==='classic'&&Number(s.xy2HeartWinkSkipTurn)===Number(state.turnNumber);
    const hadCardToDraw=s.deck.length>0,top=s.deck[0],foeSide=side==='player'?'opponent':'player';
    if(state.format==='classic'&&!xy2NoDraw&&!s.dp4SkipAfterDraw&&top&&state.sides[foeSide].active?.cardId!=='SNAPFOUNJA-033'){
      const mon=data.cardById(top.cardId),enemy=state.sides[foeSide].active,
        itemLocked=classicItemPlayLocked(state,side),
        nugget=top.cardId==='swsh2-162'&&!itemLocked,
        emergency=mon?.abilities?.some(ab=>ab.effect?.rule==='swsh12EmergencyEntry'),
        entry=mon?.abilities?.some(ab=>['swsh2TopEntry','swsh12EmergencyEntry'].includes(ab.effect?.rule))&&emptyBenchSlots(s).length&&eternalZoneCanPlace(state,side,top.cardId); // Pokémon is still in deck; in-play Gas does not suppress it.
      if(nugget||entry){
        s.deck.shift();beginEffectChoice(state,side,s.active,{kind:'option',side:'self',special:'swsh2NaturalDraw',drawRef:top,nugget,emergency,options:['Put '+mon.name+' into hand',nugget?'Play Nugget — draw 3 cards':(emergency?'Use Emergency Entry — put '+mon.name+' on Bench and draw 3 cards':'Use Top Entry — put '+mon.name+' on Bench')],prompt:'Beginning-of-turn draw: '+mon.name});return;
      }
    }
    const drawn=xy2NoDraw?null:drawCard(s);
    finishTurnStart(state,side,drawn,hadCardToDraw,xy2NoDraw);
  }
  function finishTurnStart(state,side,drawn,hadCardToDraw,xy2NoDraw){
    const s=state.sides[side];
    if(xy2NoDraw){delete s.xy2HeartWinkSkipTurn;state.log.push({type:'drawSkipped',side,reason:'Heart Wink',turnNumber:state.turnNumber});}
    // The compact Classic hybrid uses Pocket's no-deck-out rule: losing
    // 5 Prize cards plus the 7-card opening hand from a 30-card deck would
    // otherwise turn normal draw Trainers into premature match losses.
    if(!drawn&&state.format==='classic'&&!hadCardToDraw)state.log.push({type:'drawSkipped',side,reason:'empty-deck',turnNumber:state.turnNumber});
    if(!drawn&&state.format==='classic'&&hadCardToDraw&&s.hand.length>=Number(s.handLimit??8))state.log.push({type:'drawSkipped',side,reason:'hand-full',limit:8,turnNumber:state.turnNumber});
    if(drawn)state.log.push({type:'draw',side,amount:1,cardId:drawn.cardId,reason:'turn'});
    if(drawn&&state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='SNAPFOUNJA-033'){const idx=s.hand.findIndex(r=>r.uid===drawn.uid);if(idx>=0){s.hand.splice(idx,1);s.deck.push(drawn);state.log.push({type:'founjaLookout',side,cardId:drawn.cardId});}}
    if(drawn&&state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='SNAPFLORIO-096')state.log.push({type:'revealDraw',side,cardId:drawn.cardId,reason:'Circle Soar'});
    state.log.push({type:'turn',side,turnNumber:state.turnNumber});
    // Dialga LV.X Time Skip: the affected player still gets the start-of-turn draw.
    // Their turn ends after that draw, before any actions can be taken.
    if(state.format==='classic'&&s.dp4SkipAfterDraw){s.dp4SkipAfterDraw=false;state.log.push({type:'turnSkipped',side,reason:'Time Skip'});endTurn(state);return;}
    triggerAbilities(state,'beginTurn',side);
    triggerPersistent(state,'beginTurn',side);
    if(state.format==='classic'&&activeStadium(state)?.cardId==='SNAPFLORIO-118')resolveKnockOut(state,null);
  }

  function slotForTarget(s,target,benchIndex){
    if (target === 'active') return s.active;
    if (target === 'bench') return benchSlotAt(s,benchIndex);
    return null;
  }

  function sv10PotentGlareBlocks(state,side,card){
    const foe=side==='player'?'opponent':'player',p=state.sides[foe]?.active;
    return state.format==='classic'&&p?.cardId==='sv10-113'&&!effects.abilitiesSuppressed(state,foe,p,data.cardById)&&card?.kind==='pokemon'&&!String(card.name).startsWith("Team Rocket's ")&&(card.abilities||[]).some(a=>a.printedPowerType==='ability');
  }
  function evolutionActions(state,side){
    const s=state.sides[side],actions=[];
    const canEvolveTarget=(slot,evo,target)=>{
      if(!slot||state.format==='classic'&&(Number(slot.neoDestinyEvolutionLockUntil||0)>=state.turnNumber||Number(slot.pl2NoEvolveUntil||0)>=state.turnNumber||Number(slot.xy4NoEvolveUntil||0)>=state.turnNumber||Number(slot.swsh8NoEvolveUntil||0)>=state.turnNumber))return false;
      // Dialga's Time Aura only locks evolutions played from hand onto the
      // opposing Active. It must not block Bench evolution or LV.X level-ups.
      const foeSide=side==='player'?'opponent':'player',dialga=state.sides[foeSide]?.active;
      if(target==='active'&&state.format==='classic'&&!evo.isLevelX&&dialga?.cardId==='pl1-6'&&
         !effects.abilitiesSuppressed(state,foeSide,dialga,data.cardById))return false;
      const base=data.cardById(slot.cardId),asName=effects.evolutionRule(state,side,slot,'evolutionAsName',data.cardById),timing=effects.evolutionRule(state,side,slot,'evolutionTimingOverride',data.cardById);
      // LV.X is a LEVEL UP of an Active previous-level Pokémon, not Stage 3
      // or a Bench evolution. Never stack an LV.X onto another LV.X.
      if(evo.isLevelX&&(target!=='active'||!base||base.isLevelX||state.sides[side].active!==slot||base.name!==evo.levelUpFrom))return false;
      // Pokémon BREAK uses the SAME printed-card stack/inheritance path as LV.X.
      // Unlike LV.X, BREAK is an Evolution: it may evolve Active or Bench,
      // has normal evolution timing and cures Special Conditions. A second
      // BREAK cannot be stacked over a BREAK of the same Pokémon.
      if(evo.breakEvolution&&(!base||base.breakEvolution||!classicEvolutionMatches(base.name,evo.evolvesFrom)))return false;
      if((evo.pokemonVMAX||evo.pokemonVSTAR)&&(!base?.pokemonV||base.pokemonVMAX||base.pokemonVSTAR||base.name!==evo.evolvesFrom))return false;
      if(asName?.exOnly&&(!/ ex$/.test(evo.name||'')||evo.evolvesFrom!==asName.name))return false;
      const evolvesName=asName?.name||base?.name;const babyMatch=state.format==='classic'&&base?.baby&&base.babyEvolvesTo===evo.name&&evo.stage==='Basic';if(!babyMatch&&(state.format==='classic'?!classicEvolutionMatches(evolvesName,evo.evolvesFrom):evolvesName!==evo.evolvesFrom))return false;
      const fighterRoar=state.format==='classic'&&base?.abilities?.some(a=>a.effect?.rule==='sm12FighterRoar')&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!!(data.cardById(dialga?.cardId)?.pokemonGX||data.cardById(dialga?.cardId)?.pokemonEx||data.cardById(dialga?.cardId)?.pokemonEX);
      const firstTurn=s.turnCount<=1,sameTurn=Number(slot.playedOnSideTurn)>=Number(s.turnCount);
      if(base?.name==='Eevee-GX'&&(firstTurn||sameTurn||effects.isActionLocked(state,side,'Ability',data.cardById)))return false;
      // Flashfire Caterpie and Metapod: their own Adaptive Evolution ability
      // permits both first-turn evolution and evolving on the turn played.
      // Ability suppression removes the permission, without overriding any
      // other evolution prohibition such as Ancient Power or Dialga.
      const deltaEvolution=state.format==='classic'&&evo.ancientTrait?.name==='Δ Evolution';
      const adaptive=state.format==='classic'&&['xy2-1','xy2-2'].includes(slot.cardId)&&
        !effects.abilitiesSuppressed(state,side,slot,data.cardById); 
      const giovanniBonus=state.format==='classic'&&Number(s.gym2GiovanniEvolutionTurn)===Number(state.turnNumber)&&base?.name?.startsWith("Giovanni's")&&evo.name?.startsWith("Giovanni's");
      const timeSpace=state.format==='classic'&&activeStadium(state,slot)?.cardId==='pl1-104'&&!evo.isLevelX;
      // Forest of Giant Plants removes first-turn / played-this-turn limits
      // only for Grass Pokemon already in play. It does not override other
      // evolution locks, nor make a non-Grass Pokemon eligible.
      const forestGrass=state.format==='classic'&&activeStadium(state,slot)?.cardId==='xy7-74'&&!evo.isLevelX&&
        effects.effectiveTypes(state,side,slot,data.cardById).includes('Grass');
      const forestVitality=state.format==='classic'&&['me1-117','me2pt5-188','me3-109'].includes(activeStadium(state,slot)?.cardId)&&!firstTurn&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Grass')&&evo.types?.includes('Grass');
      if(firstTurn&&!deltaEvolution&&!adaptive&&!timing?.firstTurn&&!giovanniBonus&&!timeSpace&&!forestGrass)return false;if(sameTurn&&!fighterRoar&&!deltaEvolution&&!adaptive&&!timing?.sameTurn&&!giovanniBonus&&!timeSpace&&!forestGrass&&!forestVitality)return false;
      return true;
    };
    s.hand.forEach((ref,handIndex)=>{
      const evo=data.cardById(ref.cardId);if(!evo||evo.kind!=='pokemon'||(evo.stage==='Basic'&&!(state.format==='classic'&&pokemonOn(s).some(p=>data.cardById(p.cardId)?.babyEvolvesTo===evo.name)))||!evo.battleEnabled||!eternalZoneCanPlace(state,side,evo.id))return;
      if(canEvolveTarget(s.active,evo,'active'))actions.push({type:'evolve',handIndex,cardId:evo.id,target:'active'});
      normalizeBenchSlots(s);s.bench.forEach((slot,index)=>{if(!slot)return;const benchIndex=Number(slot.benchSlot??index);if(canEvolveTarget(slot,evo,'bench'))actions.push({type:'evolve',handIndex,cardId:evo.id,target:'bench',benchIndex});});
    });
    return actions;
  }

  function setupActions(state, side){
    if (!state || state.phase !== 'setup' || state.setupSide !== side) return [];
    const s = state.sides[side];
    const actions = [];
    if(state.openingToss?.stage==='choose'){
      if(side!=='player')return [];
      const index=openingTicketIndex(state,side);
      if(index>=0)actions.push({type:'setupTicket',handIndex:index,cardId:s.hand[index].cardId});
      actions.push({type:'setupFlip'});return actions;
    }
    if(state.openingToss?.stage==='result')return [{type:'setupContinue'}];
    if (!s.active){
      s.hand.forEach((ref,handIndex)=>{
        if (snap99OpeningOptions(state,side).includes(ref)) actions.push({type:'setupActive',handIndex,cardId:ref.cardId,target:'active'});
      });
      return actions;
    }
    if (s.bench.length < maxBenchSize(s)){
      const empty=emptyBenchSlots(s);
      s.hand.forEach((ref,handIndex)=>{
        if (!isBasic(ref)&&!snap99LegendCall(ref,state)&&!sm7SetupEligible(state,side,ref)&&!setupDoll(ref,state)) return;
        empty.forEach(benchIndex=>actions.push({type:'setupBench',handIndex,cardId:ref.cardId,target:'bench',benchIndex}));
      });
    }
    actions.push({type:'setupReady'});
    return actions;
  }

  function findSlotByUid(state,side,uid){return [state.sides[side]?.active,...(state.sides[side]?.bench||[])].find(slot=>slot&&slot.uid===uid)||null;}
  // Typed movement selects live Energy, but transfers the actual Basic card.
  function typedBasicMoveOptions(state,slot,type){
    const units=effects.neoBasicUnits(state,slot,data.cardById).filter(u=>u.type===type);
    return [...new Set(units.map(u=>u.originalType))].map(originalType=>({type,originalType,label:originalType===type?'Basic '+type+' Energy':'Basic '+originalType+' Energy (provides '+type+')'}));
  }
  function moveTypedBasicChoice(state,source,dest,option,type){
    if(option?.type!==type||!source||!dest||source===dest)return false;
    const unit=effects.neoBasicUnits(state,source,data.cardById).find(u=>u.type===type&&u.originalType===(option.originalType||type));
    return effects.neoConsumeBasicUnit(state,source,unit,dest);
  }
  function beginEffectChoice(state,originSide,source,spec){
    const side=spec.side==='opponent'?(originSide==='player'?'opponent':'player'):spec.side==='self'?originSide:spec.side;
    if(spec.kind==='switchBench'&&state.format==='classic'&&state.sides[spec.selectionSide||side].bench.some(p=>p?.cardId==='SNAP99-149')){const board=state.sides[spec.selectionSide||side],mandatory=spec.effect?.type==='snap99ZipOut'||spec.special==='sm10HypnoPromote';const pool=mandatory?snap99PromotionOptions(state,board):board.bench.filter(p=>effects.snap99CanEnterActive(state,board,p));const allowed=pool.filter(p=>!spec.allowedUids||spec.allowedUids.includes(p.uid));if(!allowed.length&&!mandatory&&!spec.optional)return false;spec={...spec,allowedUids:allowed.map(p=>p.uid)};}
    state.pendingChoice={...spec,originSide,side,sourceUid:source?.uid||null,afterEffects:Array.isArray(spec.afterEffects)?spec.afterEffects.slice():[],resume:spec.resume||null,isAttack:!!spec.isAttack};
    state.phase='effectChoice';state.choiceSide=side;
  }
  function effectChoiceActions(state,side){
    const p=state.pendingChoice;if(!p||p.side!==side)return[];const ss=state.sides[p.selectionSide||side],out=[];
    const filterCard=(slotOrRef)=>{if((p.excludeUids||[]).includes(slotOrRef?.uid)||(p.allowedUids&&!p.allowedUids.includes(slotOrRef?.uid)))return false;const card=data.cardById(slotOrRef?.cardId);return !p.filter||!effects.matchesFilter||effects.matchesFilter(card,p.filter,slotOrRef,state,data.cardById);};
    if(p.kind==='narrowGymReturn'||p.kind==='skyFieldBenchTrim'){
      for(const slot of ss.bench||[])if(slot)out.push({type:'effectChoice',choiceTarget:'bench',choiceBenchIndex:Number(slot.benchSlot),choiceCardId:slot.cardId});
    }else if(p.kind==='prizeCard'){
      const prizeBoard=state.sides[p.selectionSide||side];prizeBoard.prizes.forEach((ref,index)=>{if((['dp3:6:psychicCut','det1Pantomime'].includes(p.effect?.rule)||p.effect?.type==='snap99VictoryDance')&&ref.faceUp)return;out.push({type:'effectChoice',choicePrizeIndex:index,...(ref.faceUp||p.effect?.type==='snap99VictoryDance'&&p.side===(p.selectionSide||side)?{choiceCardId:ref.cardId}:{}),...(p.effect?.type==='snap99VictoryDance'?{choiceLabel:'Prize '+(index+1)}:{})});});
    }else if(p.kind==='switchBench'||p.kind==='pokemon'){
      const board=state.sides[p.selectionSide||side],eligible=slot=>slot&&filterCard(slot)&&(!p.requireTool||toolsOf(slot).length>0);
      if(p.kind==='pokemon'&&p.includeActive!==false&&eligible(board.active))out.push({type:'effectChoice',choiceTarget:'active',choiceCardId:board.active.cardId});
      for(const slot of board.bench||[])if(eligible(slot))out.push({type:'effectChoice',choiceTarget:'bench',choiceBenchIndex:Number(slot.benchSlot),choiceCardId:slot.cardId});
    }else if(p.kind==='handCard'){
      ss.hand.forEach((ref,index)=>{const card=data.cardById(ref.cardId);if(filterCard(ref))out.push({type:'effectChoice',choiceHandIndex:index,choiceCardId:ref.cardId});});
    }else if(p.kind==='deckCard'){
      ss.deck.forEach((ref,index)=>{const card=data.cardById(ref.cardId);if(!(p.excludeUids||[]).includes(ref.uid)&&(!p.allowedUids||p.allowedUids.includes(ref.uid))&&(!p.filter||effects.matchesFilter(card,p.filter,ref)))out.push({type:'effectChoice',choiceDeckIndex:index,choiceCardId:ref.cardId});});
    }else if(p.kind==='discardCard'){
      const zoneSide=p.discardZone==='opponent'?(p.originSide==='player'?'opponent':'player'):(p.selectionSide||side),target=state.sides[zoneSide],excluded=new Set(p.excludeUids||[]);target.discard.forEach((ref,index)=>{const card=data.cardById(ref.cardId);if(!excluded.has(ref.uid)&&(!p.allowedUids||p.allowedUids.includes(ref.uid))&&(!p.allowedKinds||p.allowedKinds.includes(card?.kind))&&(!p.basicEnergyOnly||card?.kind!=='energy'||card.basicEnergy)&&(!p.filter||effects.matchesFilter(card,p.filter,ref)))out.push({type:'effectChoice',choiceDiscardIndex:index,choiceCardId:ref.cardId});});
      // Classic Basic Energy discarded from an attachment lives in an actual
      // per-type discard ledger, not target.discard. Offer it alongside real
      // card refs for effects that explicitly opt in to both discard zones.
      if(state.format==='classic'&&Array.isArray(p.ledgerEnergyOptions))for(const entry of p.ledgerEnergyOptions){
        const count=Number(target.energyDiscard?.[entry.type]||0),card=data.cardById(entry.cardId);
        if(count>0&&card?.basicEnergy&&(!p.filter||effects.matchesFilter(card,p.filter)))out.push({type:'effectChoice',effectEnergyType:entry.type,choiceCardId:entry.cardId,choiceLabel:`Discarded ${entry.type} Energy (${count})`});
      }
    }else if(p.kind==='opponentHandCard'){
      const targetSide=p.originSide==='player'?'opponent':'player',target=state.sides[targetSide];target.hand.forEach((ref,index)=>{const card=data.cardById(ref.cardId);if((!p.allowedUids||p.allowedUids.includes(ref.uid))&&(!p.filter||effects.matchesFilter(card,p.filter,ref)))out.push({type:'effectChoice',choiceHandIndex:index,choiceCardId:ref.cardId});});
    }else if(p.kind==='attack'){
      const targetSide=state.sides[p.attackSide||side],slots=p.zone==='bench'?(targetSide.bench||[]):p.zone==='all'?[targetSide.active,...(targetSide.bench||[])].filter(Boolean):[targetSide.active].filter(Boolean);
      for(const slot of slots){const card=data.cardById(slot.cardId);for(const [attackIndex,attack] of (card?.attacks||[]).entries())out.push({type:'effectChoice',choiceTarget:slot===targetSide.active?'active':'bench',choiceBenchIndex:slot.benchSlot,choiceCardId:slot.cardId,choiceAttackIndex:attackIndex});}
    }else if(p.kind==='option'){
      (p.options||[]).forEach((label,index)=>out.push({type:'effectChoice',choiceOption:index,choiceLabel:label,...(p.optionCardIds?.[index]?{choiceCardId:p.optionCardIds[index]}:{}),...(p.special==='manualRetreatPayment'?{effectSelection:JSON.stringify([p.retreatKeys,p.opts?.[index]?.key])}:{})}));
    }else if(p.kind==='topDeckCard'){
      const target=state.sides[p.deckSide||side],n=Math.min(Number(p.count||1),target.deck.length),excluded=new Set(p.excludeUids||[]);for(let i=0;i<n;i++){const ref=target.deck[i];if(!excluded.has(ref.uid)&&(!p.allowedUids||p.allowedUids.includes(ref.uid))&&(!p.allowedKinds||p.allowedKinds.includes(data.cardById(ref.cardId)?.kind))&&(!p.filter||effects.matchesFilter(data.cardById(ref.cardId),p.filter,ref)))out.push({type:'effectChoice',choiceDeckIndex:i,choiceCardId:ref.cardId});}
    }else if(p.kind==='energySource'){
      const energyBoard=state.sides[p.selectionSide||side];
      for(const slot of [energyBoard.active,...(energyBoard.bench||[])].filter(Boolean)){
        if(p.onlyBench&&slot===energyBoard.active)continue;
        if((p.excludeUids||[]).includes(slot.uid)||p.energySourceUid&&slot.uid!==p.energySourceUid||p.allowedUids&&!p.allowedUids.includes(slot.uid))continue;
        const target={type:'effectChoice',choiceTarget:slot===energyBoard.active?'active':'bench',choiceBenchIndex:slot===energyBoard.active?undefined:Number(slot.benchSlot),choiceCardId:slot.cardId};
        const typedDiscard=p.effect?.type==='discardEnergyCard'&&p.effect.chooseEachEnergy&&p.energyTypes?.length;
        for(const [energyType,amount] of Object.entries(typedDiscard?effects.typedDiscardBasicView(state,slot,data.cardById,p.energyTypes):p.projectBasicEnergy?effects.projectedBasicEnergy(state,p.selectionSide||side,slot,data.cardById):slot.energy||{})){
          if((p.excludeBasicEnergyUids||[]).includes(slot.uid)||p.specialOnly||Number(amount)<=0||(p.energyTypes&&!p.energyTypes.includes(energyType)))continue;
          out.push({...target,effectEnergyType:energyType,...(p.special==='sm7BeforeAttack'||(['rainbowBrush','swsh10FrontierRoad'].includes(p.effect?.rule)||p.effect?.type==='redistributeEnergy'&&!!p.effect?.maxMoves)?{choiceLabel:`${data.cardById(slot.cardId)?.name}: ${energyType} Energy`}:{})});
        }
        // Only effects that explicitly opt in can recover attached Special
        // Energy. Other Energy-source effects continue selecting Basic Energy.
        if(p.includeSpecial)for(const ref of slot.specialEnergy||[]){
          const provides=specialEnergyProvides(ref,slot,state);
          if((p.specialOnly&&!typedDiscard)||!p.energyTypes||p.energyTypes.some(t=>(effects.teamEnergyRecipientEligible(ref,slot,data.cardById)!==null||p.special==='sm7BeforeAttack'||p.effect?.rule==='swsh35FoodTin'||p.effect?.rule==='psychicTransfer'||p.effect?.rule==='ex1:energyTrans'||p.effect?.rule==='dp4:9:washOut'||['hgss1:109:leafTrans','hgss2:5:magicalTrans','hgss2:13:washOut'].includes(p.effect?.rule)||p.effect?.type==='redistributeEnergy'||p.effect?.type==='discardEnergyCard'&&p.effect.chooseEachEnergy)?effects.attachedSpecialProvidesType(ref,t,slot,data.cardById,state):Number(provides[t]||0)>0))out.push({...target,effectSpecialEnergyUid:ref.uid,...(p.special==='sm7BeforeAttack'||(['rainbowBrush','swsh10FrontierRoad'].includes(p.effect?.rule)||p.effect?.type==='redistributeEnergy'&&!!p.effect?.maxMoves)?{choiceLabel:`${data.cardById(slot.cardId)?.name}: ${data.cardById(ref.cardId)?.name}`}:{})});
        }
      }
    }else if(p.kind==='energyTarget'){
      const energyTypes=(p.energyTypes||[]).filter(Boolean);for(const slot of [ss.active,...(ss.bench||[])].filter(Boolean)){const card=data.cardById(slot.cardId);if((p.excludeUids||[]).includes(slot.uid))continue;if(p.filter&&!effects.matchesFilter(card,p.filter,slot))continue;if(p.effect?.rule==='sv1:psychicEmbrace'&&maxHp(state,side,slot)-Number(slot.damage||0)<=20)continue;for(const energyType of energyTypes)out.push({type:'effectChoice',choiceTarget:slot===ss.active?'active':'bench',choiceBenchIndex:slot===ss.active?undefined:Number(slot.benchSlot),choiceCardId:slot.cardId,effectEnergyType:energyType});}
    }else if(p.kind==='toolCard'){
      const board=state.sides[p.selectionSide||side],slot=[board.active,...(board.bench||[])].find(x=>x&&x.uid===p.targetUid);if(slot)toolsOf(slot).forEach((tool,index)=>out.push({type:'effectChoice',choiceTarget:p.choiceTarget||(slot===board.active?'active':'bench'),choiceBenchIndex:p.choiceBenchIndex!=null?p.choiceBenchIndex:(slot===board.active?undefined:Number(slot.benchSlot)),choiceToolIndex:index,choiceCardId:tool.cardId}));
    }
    if(['benchFromDeck','benchFromDiscard','chooseEvolutionFromDeck'].includes(p.effect?.type)&&['deckCard','discardCard'].includes(p.kind)){
      const dest=p.effect.type==='benchFromDiscard'&&p.effect.side==='opponent'?(p.originSide==='player'?'opponent':'player'):p.originSide;
      for(let i=out.length-1;i>=0;i--)if(!eternalZoneCanPlace(state,dest,out[i].choiceCardId))out.splice(i,1);
    }
    if(p.optional)out.push({type:'effectChoice',choiceSkip:true});
    return out;
  }
  function sm11QuizNames(state,hint,answer){
    // Offer a bounded multiple-choice quiz; never use the hidden hand to score guesses.
    const all=data.CARDS||[],matching=[...new Set(all.filter(c=>c.kind==='pokemon'&&(c.attacks||[]).some(a=>a.name===hint)).map(c=>c.name))],names=[...new Set(all.filter(c=>c.kind==='pokemon').map(c=>c.name))];
    const options=[answer];for(const pool of [matching,names]){const rest=pool.filter(n=>!options.includes(n));while(rest.length&&options.length<8)options.push(rest.splice(Math.floor(random(state)*rest.length),1)[0]);}shuffle(state,options);return options;
  }
  function sm11LightningCards(board,state){return pokemonOn(board).reduce((n,p)=>n+Number(p.energy?.Lightning||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Lightning',p,data.cardById,state)).length,0);}
  function sm11MarkLazyHowl(state,side,target){if(state.format==='classic'&&state.activeSide===side&&(target?.sm11LazyHowlUntil===state.turnNumber||target?.sv65DaydreamUntil===state.turnNumber))state.sm11LazyEnd={side,turn:state.turnNumber};}
  function toolTargetLegal(state,side,card,slot){
    if(!card||!slot)return false;
    if(state.format==='classic'&&state.sides[side]?.active===slot&&['neo3-17','neo3-22','neo3-27'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return false;
    if(card.id==='neo3-60'&&toolsOf(slot).length)return false;
    if(['xy4-97','xy4-98'].includes(card.id))return !!data.cardById(slot.cardId)?.pokemonEX;
    if(card.id==='pl1-116')return !!data.cardById(slot.cardId)?.isPokemonSP;
          if(/^ecard3-(129|130|131)$/.test(card.id)){
            const allowed={'129':['Fire','Lightning','Fighting'],'130':['Fire','Water','Psychic'],'131':['Grass','Water','Lightning']}[card.id.slice(7)];
            const target=data.cardById(slot?.cardId);
            if(!target||!['Stage 1','Stage 2'].includes(target.stage))return false;
            if(!target.types?.some(t=>allowed.includes(t))&&!(target.id==='ecard3-35'||target.id==='ecard3-H32'))return false;
          }
          if(card.id==='ex6-91'){const mon=data.cardById(slot?.cardId);if(!mon||mon.pokemonEx||/^(?:Team Aqua's|Team Magma's|Brock's|Misty's|Lt. Surge's|Erika's|Koga's|Blaine's|Sabrina's|Giovanni's|Rocket's)/.test(mon.name||''))return false;}
          if(['ex5-84','ex5-85','ex5-86'].includes(card.id)){const mon=data.cardById(slot?.cardId);if(!mon||!['Stage 1','Stage 2'].includes(mon.stage)||mon.pokemonEx||/^(?:Team Aqua's|Team Magma's|Brock's|Misty's|Lt. Surge's|Erika's|Koga's|Blaine's|Sabrina's|Giovanni's|Rocket's)/.test(mon.name||''))return false;}
          if(['ex4-76','ex4-79'].includes(card.id)&&!data.cardById(slot?.cardId)?.name?.startsWith("Team Aqua's"))return false;
          if(['ex4-81','ex4-84'].includes(card.id)&&!data.cardById(slot?.cardId)?.name?.startsWith("Team Magma's"))return false;
          if(card.id==='pl2-95'&&!data.cardById(slot?.cardId)?.isPokemonSP)return false;
          if(card.id==='SNAPFLORIO-103'&&!/\bBidoof\b/i.test(data.cardById(slot?.cardId)?.name||''))return false;
          if(['ex14-74','ex14-81'].includes(card.id)&&data.cardById(slot?.cardId)?.pokemonEx)return false;
          if(['swsh4-152','swsh4-201'].includes(card.id)&&data.cardById(slot?.cardId)?.pokemonVMAX&&maxHp(state,side,slot)-Number(slot.damage||0)<=100)return false;
          const mon=data.cardById(slot?.cardId),named=/^(?:Dark |Rocket's |Team Aqua's |Team Magma's |Brock's |Misty's |Lt\. Surge's |Erika's |Koga's |Blaine's |Sabrina's |Giovanni's )/.test(mon?.name||'');
          if(['ex10-83','ex10-85','ex10-91'].includes(card.id)&&(mon?.pokemonEx||named))return false;
          if(['ex10-80','ex10-90','ex10-92'].includes(card.id)&&(!['Stage 1','Stage 2'].includes(mon?.stage)||mon?.pokemonEx))return false;
          // Aquapolis Cube 01 Machines can only attach to a Pokémon of their printed type.
          const cube=card.id.match(/^ecard2-(119|121|122|124|127|129|132|140)$/);
          if(cube){const types={'119':'Darkness','121':'Fighting','122':'Fire','124':'Grass','127':'Lightning','129':'Metal','132':'Psychic','140':'Water'};
            if(['ecard3-35','ecard3-H32'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return true;
            return !!data.cardById(slot?.cardId)?.types?.includes(types[cube[1]]);}
          return true;
        
  }
  function effectContext(state,side,action,attacker){
    const foeSide=side==='player'?'opponent':'player';
    return {state,side,foeSide,publicDeckInsert:(owner,position,refs)=>knowledgePublicDeckInsert(state,owner,position,refs),publicSupplement:(owner,id,generated,count)=>knowledgeSupplement(state,owner.id||side,id,generated,count),me4HandEnergyLegal:(who,ref,p)=>state.sides[who].hand.includes(ref)&&data.cardById(ref.cardId)?.basicEnergy&&pokemonOn(state.sides[who]).includes(p)&&physicalHandEnergyTargetLegal(state,who,data.cardById(ref.cardId),p,true),me4AttachHandEnergy:(who,ref,p)=>{const board=state.sides[who],i=board.hand.indexOf(ref);if(i<0||!data.cardById(ref.cardId)?.basicEnergy||!pokemonOn(board).includes(p)||!physicalHandEnergyTargetLegal(state,who,data.cardById(ref.cardId),p,true))return false;attachPhysicalHandEnergy(state,who,{handIndex:i,target:p===board.active?'active':'bench',benchIndex:p.benchSlot},true);return !board.hand.includes(ref)&&!board.discard.includes(ref);},canStartSnap99Duel:()=>snap99DuelPairs(state,side,action?.trainerRef,true).length>0,startSnap99Duel:()=>snap99DuelStart(state,side),attacker:attacker||state.sides[side].active,defender:state.sides[foeSide].active,action:action||{},cardById:data.cardById,handEnergyTargets:ref=>ref?.cardId==='swsh1-186'&&!state.sides[side].hand.some(x=>x.uid!==ref.uid&&x.uid!==action?.trainerRef?.uid)?[]:pokemonOn(state.sides[side]).filter(p=>physicalHandEnergyTargetLegal(state,side,data.cardById(ref?.cardId),p,true)),canAttachRecoveredSpecial:(ref,target)=>physicalHandEnergyTargetLegal(state,pokemonOn(state.sides[foeSide]).includes(target)?foeSide:side,data.cardById(ref?.cardId),target,true,true,false),canMoveTool:(ref,target)=>toolTargetLegal(state,pokemonOn(state.sides[foeSide]).includes(target)?foeSide:side,data.cardById(ref?.cardId),target),attachPhysicalEnergy:(ref,target,paid=false)=>{const ss=state.sides[side],i=ss.hand.findIndex(x=>x.uid===ref?.uid);if(i<0||!pokemonOn(ss).includes(target)||!physicalHandEnergyTargetLegal(state,side,data.cardById(ref.cardId),target,true,paid))return false;attachPhysicalHandEnergy(state,side,{handIndex:i,target:target===ss.active?'active':'bench',benchIndex:target.benchSlot},true);return !ss.hand.includes(ref)&&!ss.discard.includes(ref);},quizNames:(hint,answer)=>sm11QuizNames(state,hint,answer),rareCandyMatches,random,shuffle,drawCard:(who)=>{const ref=drawCard(who);if(ref&&state.format==='classic'){const from=who===state.sides.player?'player':'opponent',otherSide=from==='player'?'opponent':'player';if(state.sides[otherSide].active?.cardId==='SNAPFOUNJA-033'){
      const idx=who.hand.findIndex(r=>r.uid===ref.uid);if(idx>=0){who.hand.splice(idx,1);who.deck.push(ref);state.log.push({type:'founjaLookout',side:from,cardId:ref.cardId});}}
      if(state.sides[otherSide].active?.cardId==='SNAPFLORIO-096')state.log.push({type:'revealDraw',side:from,cardId:ref.cardId,reason:'Circle Soar'});}return ref;},maxHp:(which,slot)=>maxHp(state,which,slot),retreatCost:(which,slot)=>retreatCost(state,which,slot),effectiveEnergy:slot=>{const which=pokemonOn(state.sides.player).includes(slot)?'player':'opponent';return effectiveEnergy(state,which,slot);},canPayCopiedCost:attack=>effects.canPayCost(effectiveEnergy(state,side,attacker||state.sides[side].active),attackCost(state,side,attack)),endTurn:()=>endTurn(state),requestChoice:spec=>{
      const forced=state.xy3ForcedSupporter;
      if(forced&&forced.ownerSide===side){
        const controlled={...spec,side:forced.controllerSide,
          selectionSide:spec.selectionSide||(spec.side==='opponent'?forced.controllerSide:side),
          xy3ControlledSupporter:true,trainerRef:action?.trainerRef||spec.trainerRef||null};
        return beginEffectChoice(state,side,attacker||state.sides[side].active,controlled);
      }
      return beginEffectChoice(state,side,attacker||state.sides[side].active,{...spec,trainerRef:action?.trainerRef||spec.trainerRef||null});
    },placeActiveDoll:ref=>{const ss=state.sides[side],i=ss.hand.indexOf(ref);if(ss.active||i<0||!data.cardById(ref.cardId)?.effect?.sm12Doll||!eternalZoneCanPlace(state,side,ref.cardId))return false;ss.hand.splice(i,1);ss.active=makePokemonSlot(ref.cardId,ss.turnCount,ref.uid);return true;},queuePrize:(which,amount=1)=>{const q=state.pendingPrizeClaims=state.pendingPrizeClaims||[];const owner=state.sides[which];if(owner?.prizes?.length)q.push({side:which,remaining:Math.min(Number(amount||1),owner.prizes.length)});},canCastOffShell:ref=>['swsh4-14','bw6-11','me1-17','me1-137'].includes(attacker?.cardId)&&pokemonOn(state.sides[side]).includes(attacker)&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById)&&emptyBenchSlots(state.sides[side]).length>0&&state.sides[side].deck.includes(ref)&&data.cardById(ref?.cardId)?.name==='Shedinja'&&data.cardById(ref.cardId)?.battleEnabled&&eternalZoneCanPlace(state,side,ref.cardId,true),castOffShell:(ref)=>{const ss=state.sides[side],source=attacker,idx=emptyBenchSlots(ss)[0];if(!['swsh4-14','bw6-11','me1-17','me1-137'].includes(source?.cardId)||!pokemonOn(ss).includes(source)||effects.abilitiesSuppressed(state,side,source,data.cardById)||idx==null||!ss.deck.includes(ref)||data.cardById(ref?.cardId)?.name!=='Shedinja'||!data.cardById(ref.cardId)?.battleEnabled||!eternalZoneCanPlace(state,side,ref.cardId,true))return false;ss.deck.splice(ss.deck.indexOf(ref),1);const placed=placeOnBench(ss,makePokemonSlot(ref.cardId,ss.turnCount,ref.uid),idx);triggerAbilities(state,'benched',side,placed,{fromDeck:true});shuffle(state,ss.deck);state.log.push({type:'swsh4CastOffShell',side,cardId:ref.cardId});return true;},canPutInPlay:(ss,ref)=>eternalZoneCanPlace(state,ss===state.sides.player?'player':'opponent',ref?.cardId),benchCard:(ss,ref)=>{const slot=emptyBenchSlots(ss)[0];if(slot==null||!eternalZoneCanPlace(state,ss===state.sides.player?'player':'opponent',ref?.cardId))return null;const placed=placeOnBench(ss,makePokemonSlot(ref.cardId,ss.turnCount,ref.uid),slot),targetSide=ss===state.sides.player?'player':'opponent';triggerAbilities(state,'benched',targetSide,placed,{fromDeck:true});return slot;},onEnergyAttached:(target,energyType,amount,sourceMeta)=>{const targetSide=pokemonOn(state.sides.player).includes(target)?'player':'opponent';
      for(let i=0;i<Number(amount||1);i++){
        const fromHand=!!sourceMeta?.fromHand;if(fromHand){sm11MarkLazyHowl(state,targetSide,target);
          const attached=sourceMeta?.energyCardId&&[...(target.specialEnergy||[])].reverse().find(r=>r.cardId===sourceMeta.energyCardId&&(!sourceMeta.energyUid||r.uid===sourceMeta.energyUid));
          if(attached){for(const stage of ['early','healing','late'])immediateHandSpecialEnergy(state,targetSide,target,attached,stage);queueHandSpecialEnergyChoice(state,targetSide,target,attached);}
        }
        triggerAbilities(state,'energyAttached',targetSide,target,{energyType,energyCardId:sourceMeta?.energyCardId,fromZone:!fromHand,fromHand,specialEnergy:!!data.cardById(sourceMeta?.energyCardId)?.specialEnergy});
        // Physical Basic Energy attached by a Power is still attached FROM
        // HAND. Opposing reactive Bodies (Electivire LV.X Shocking Tail) must
        // see that event, unlike an attachment from the Classic Energy Zone.
        if(fromHand)triggerAbilities(state,'opponentEnergyAttached',targetSide==='player'?'opponent':'player',null,{target,energyType,fromHand:true,fromZone:false,sourceSide:targetSide});
      }},gymBenchRedirect:(which,slot,amount)=>gymBenchRedirect(state,which,slot,amount),onEvolved:target=>{const targetSide=pokemonOn(state.sides.player).includes(target)?'player':'opponent';triggerAbilities(state,'evolved',targetSide,target,{fromDeck:true});},onBabyEvolved:target=>{const targetSide=pokemonOn(state.sides.player).includes(target)?'player':'opponent';effects.clearTemporaryEffects(state,target,true);triggerAbilities(state,'evolved',targetSide,target,{fromHand:true,babyEvolution:true});},evolveFromDeck:target=>{const targetSide=pokemonOn(state.sides.player).includes(target)?'player':'opponent',ss=state.sides[targetSide],base=data.cardById(target.cardId),candidates=ss.deck.map((r,index)=>({r,index,card:data.cardById(r.cardId)})).filter(x=>eternalZoneCanPlace(state,targetSide,x.r.cardId)&&x.card?.battleEnabled&&x.card.kind==='pokemon'&&(state.format==='classic'?classicEvolutionMatches(base?.name,x.card.evolvesFrom):x.card.evolvesFrom===base?.name));if(!candidates.length)return false;const hit=candidates[Math.floor(random(state)*candidates.length)],[ref]=ss.deck.splice(hit.index,1);target.cardId=ref.cardId;target.stack.push(ref.cardId);target.playedOnSideTurn=ss.turnCount;target.evolvedOnTurn=state.turnNumber;shuffle(state,ss.deck);state.log.push({type:'evolve',side:targetSide,cardId:ref.cardId,fromDeck:true});triggerAbilities(state,'evolved',targetSide,target,{fromDeck:true});return true;},transformSelfToEnergy:(source,targetUid,energyType,amount)=>{if(!source)return false;const target=pokemonOn(state.sides[side]).find(slot=>slot&&slot.uid===targetUid&&slot!==source);if(!target)return false;source.transformOnKO={targetUid,provides:{[energyType]:Math.max(1,Number(amount||2))}};source.damage=Math.max(Number(source.damage||0),maxHp(state,side,source));return true;},applyCopiedAttack:(copiedAttack,copiedFrom)=>{
      // Resolve Benched-Pokemon attacks as the current Active's attack. The
      // printed Assist cost is already paid; copied attack Energy is not.
      // The original attack remains the one-per-turn declaration.
      if(!copiedAttack||!copiedFrom||!state.sides[side].bench.includes(copiedFrom))return 0;
      const source=attacker||state.sides[side].active,opponent=state.sides[foeSide],targetContext={...effectContext(state,side,{},source),copyDepth:1,isAttack:true},result=effects.resolveAttack(copiedAttack,targetContext);
      const target=result.damageTarget===undefined?opponent.active:result.damageTarget;
      if(!target)return 0;
      if(target.cardId==='SNAP99-shielded-mew'&&snap99DisruptionTarget(copiedAttack,result))effects.snap99QueueDisruption(state,foeSide,target,source,data.cardById);
      let damage=Number(result.damage||0);
      if(damage>0&&target===opponent.active){
        if(!result.damageRules?.ignoreWeakness)damage=effects.attackDamageWithState(state,side,source,foeSide,target,damage,data.cardById,false,true,!!result.damageRules?.ignoreResistance,null,false,result.damageRules?.matchupType);
        else damage=effects.outgoingAttackDamage(state,side,source,foeSide,damage+effects.swsh3ActiveDamageBonus(state,side,source,foeSide,target,data.cardById),data.cardById);
      }else if(damage>0)damage=effects.outgoingAttackDamage(state,side,source,foeSide,damage,data.cardById);
      if(!result.damageRules?.ignoreEffects&&!result.damageRules?.ignorePrevention)damage=effects.sv7ImperviousDamage(state,foeSide,target,source,Math.max(0,damage-(target.cardId==='sv7-44'?effects.modifierAmount(state,foeSide,target,'damageReduction',data.cardById,source):0)),data.cardById);
      if(damage>0){target.damage=Number(target.damage||0)+damage;
        const attackEvent={attacker:source,damage,source:{side,attack:true,uid:source?.uid,cardId:source?.cardId}};
        triggerAbilities(state,'damagedByAttack',foeSide,target,attackEvent);
        triggerPersistent(state,'damagedByAttack',foeSide,target,attackEvent);
      }
      state.log.push({type:'copyAttack',side,fromCardId:copiedFrom.cardId,attack:copiedAttack.name,damage});
      for(const effect of result.pendingEffects||[]){effects.applyEffect(effect,targetContext);if(state.phase==='effectChoice')break;}
      return damage;
    }};
  }

  function offerExpeditionHarvestBounty(state,side,target){
    if(state.format!=='classic'||!target||target!==state.sides[side].active||!state.sides[side].energySupply?.length)return;
    const ss=state.sides[side],eligible=pokemonOn(ss).filter(source=>
      ['ecard1-30','ecard1-68'].includes(source.cardId)&&
      source.harvestBountyUsedTurn!==state.turnNumber&&
      !(['sleep','paralysis','confusion','poison','burn'].some(x=>source.conditions?.[x]))&&
      !effects.abilitiesSuppressed(state,side,source,data.cardById)&&
      Number(source.neoDestinyPowerLockUntil||0)<state.turnNumber);
    if(!eligible.length)return;
    beginEffectChoice(state,side,eligible[0],{
      kind:'option',side:'self',options:['Skip extra Energy','Attach '+ss.energySupply[0]+' Energy'],
      effect:{type:'neoRule',rule:'expedition:harvestBountyPick',sourceUid:eligible[0].uid},
      afterEffects:eligible.slice(1).map(source=>({type:'neoRule',rule:'expedition:harvestOffer',sourceUid:source.uid}))
    });
  }
  function gymBenchRedirect(state,side,target,amount){
    if(amount<=0||!target||state.format!=='classic'||!state.sides[side]?.bench.includes(target))return amount;
    const rhydon=state.sides[side].bench.find(s=>s&&s.cardId==='gym1-2'&&s!==target&&Number(s.damage||0)+10<Number(data.cardById(s.cardId)?.hp||0));
    if(!rhydon||effects.abilitiesSuppressed(state,side,rhydon,data.cardById))return amount;
    rhydon.damage=Number(rhydon.damage||0)+10;
    state.log.push({type:'gymBenchGuard',side,cardId:rhydon.cardId,redirected:Math.min(10,amount)});
    return Math.max(0,amount-10);
  }
  function gymDamageDefender(state,side,defender,attacker,damage){
    if(state.format!=='classic'||!defender||damage<=0)return damage;
    const defenderCard=data.cardById(defender.cardId),attackerCard=data.cardById(attacker?.cardId);
    if(defender.cardId==='gym1-42'&&attackerCard?.stage==='Basic'&&damage>=20)damage=10;
    if(defender.gymDeflector&&(defender.gymDeflector.expiresTurn==null||state.turnNumber<=defender.gymDeflector.expiresTurn))damage=Math.floor(damage/20)*10;
    if(defender.neoDeflector&&defender.neoDeflector.expiresTurn>=state.turnNumber)damage=Math.floor(damage/20)*10;
    if([state.sides.player.active,state.sides.opponent.active].some(p=>p?.cardId==='gym2-41'&&!effects.abilitiesSuppressed(state,p===state.sides.player.active?'player':'opponent',p,data.cardById)&&!p.conditions?.sleep&&!p.conditions?.confusion&&!p.conditions?.paralysis))damage=Math.ceil(damage/20)*10;
    if(defender.gymShadowImages){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'shadowImages',heads,results:[heads]});if(!heads)damage=0;}
    if(damage>0&&defender.gymShadowImages)delete defender.gymShadowImages;
    return damage;
  }
  function gymReactiveDamage(state,defenderSide,defender,attackerSide,attacker,damage){
    if(!defender||!attacker||damage<=0||state.format!=='classic')return;
    if(defender.gymCounterGuard&&(defender.gymCounterGuard.expiresTurn==null||state.turnNumber<=defender.gymCounterGuard.expiresTurn)){
      const heads=flipTurnCoin(state,defenderSide);state.log.push({type:'coin',side:defenderSide,reason:'crosscounter',heads,results:[heads]});
      if(heads){attacker.damage=Number(attacker.damage||0)+damage*2;state.log.push({type:'gymCounter',side:defenderSide,damage:damage*2});}
    }
    if(defender.gymFireWall&&(defender.gymFireWall.expiresTurn==null||state.turnNumber<=defender.gymFireWall.expiresTurn)){
      const weak=data.cardById(attacker.cardId)?.weakness,res=data.cardById(attacker.cardId)?.resistance;
      const dealt=Math.max(0,10+(weak==='Fire'?10:0)-(res==='Fire'?30:0));attacker.damage=Number(attacker.damage||0)+dealt;
      state.log.push({type:'gymCounter',side:defenderSide,damage:dealt});
    }
  }
  // A Level-Up is still the same Eevee evolution. Look through its real
  // printed level stack instead of checking only the LV.X card's immediate
  // evolvesFrom field (which names Glaceon/Leafeon, not Eevee).
  function majesticEeveeEvolution(slot){
    const c=data.cardById(slot?.cardId);
    return c?.evolvesFrom==='Eevee'||!!(c?.isLevelX&&(slot?.stack||[]).some(id=>data.cardById(id)?.evolvesFrom==='Eevee'));
  }
  function maxHp(state,side,slot){return effects.maxHp(state,side,slot,data.cardById);}
  function ex14DarkEyes(state,usedBy,source,ability){
    if(state.format!=='classic'||!source||ability?.printedPowerType!=='power')return;
    const reacting=usedBy==='player'?'opponent':'player';
    for(const p of pokemonOn(state.sides[reacting])){
      if(p.cardId!=='ex14-97'||effects.abilitiesSuppressed(state,reacting,p,data.cardById))continue;
      source.damage=Number(source.damage||0)+20;
      state.log.push({type:'ex14DarkEyes',side:reacting,sourceUid:p.uid,targetUid:source.uid,damage:20});
    }
  }
  function triggerAbilities(state,event,side,onlySource,eventData){
    const ss=state.sides[side],meta=eventData||{};
    // Saturation is a physical from-hand trigger, including extra attachments.
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&meta.energyType==='Water'&&['ex7-26','ex7-81'].includes(onlySource?.cardId)&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)){
      onlySource.conditions={};
      if(!effects.healingIsBlocked(state,onlySource,data.cardById))onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,onlySource.cardId==='ex7-26'?20:10));
    }
    // Classic Energy Zone manual attachment substitutes for printed hand attachment.
    if(state.format==='classic'&&event==='energyAttached'&&(meta.fromHand||meta.normalZoneAttachment)&&meta.energyType==='Lightning'&&onlySource?.cardId==='neo3-13'&&!['sleep','confusion','paralysis'].some(k=>onlySource.conditions?.[k])&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)){
      effects.applyEffect({type:'forceOpponentSwitch',chooseBy:'opponent'},{...effectContext(state,side,{},onlySource),isAbility:true});
    }
    // Comatose reacts to physical hand Energy, not the generated Energy Zone.
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource&&ss.active===onlySource&&['sm2-114','smp-SM41'].includes(onlySource.cardId)&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)&&!effects.statusIsPrevented(state,onlySource,data.cardById,'sleep')){
      onlySource.conditions=onlySource.conditions||{};for(const k of ['sleep','confusion','paralysis'])delete onlySource.conditions[k];onlySource.conditions.sleep=true;
    }
    if(state.format==='classic'&&event==='benched'&&state.activeSide===side&&onlySource&&ss.bench.includes(onlySource)&&data.cardById(onlySource.cardId)?.stage==='Basic'&&activeStadium(state,onlySource)?.cardId==='me1-127'&&!effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Darkness')){
      onlySource.damage=Number(onlySource.damage||0)+20;onlySource.me1RuinsTurn=state.turnNumber;state.log.push({type:'stadiumDamage',side,cardId:onlySource.cardId,stadium:'me1-127',amount:20});
    }
    if(state.format==='classic'&&event==='evolved'&&onlySource&&state.activeSide===side){
      const queue=state.wpChainQueue||(state.wpChainQueue=[]);
      for(const p of pokemonOn(ss))if(p!==onlySource&&p.cardId==='basep-11'&&!queue.some(q=>q.uid===p.uid)&&!['sleep','confusion','paralysis'].some(k=>p.conditions?.[k])&&!effects.abilitiesSuppressed(state,side,p,data.cardById))queue.push({side,uid:p.uid});
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource?.cardId==='dpp-DP24'&&meta.source?.attack&&meta.source.side!==side&&Number(meta.damage)>0&&meta.attacker&&effects.effectiveTypes(state,meta.source.side,meta.attacker,data.cardById).includes('Fighting'))onlySource.dppEnigmaBerryTurn=state.turnNumber;
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource?.cardId==='basep-34'&&meta.source?.side!==side&&Number(meta.damage)>0){
      onlySource.wpBoltSeenTurn=state.turnNumber;
      if(onlySource.damage<maxHp(state,side,onlySource)&&!['sleep','confusion','paralysis'].some(k=>onlySource.conditions?.[k])&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById))(state.wpBoltQueue||(state.wpBoltQueue=[])).push({side,uid:onlySource.uid});
    }
    if(state.format==='classic'&&event==='evolved'&&onlySource){
      const previous=onlySource.stack?.at(-2),bird=onlySource.cardId==='SNAP99-145'&&previous==='SNAP99-egg-zapdos'?'zapdos':onlySource.cardId==='SNAP99-146'&&previous==='SNAP99-egg-moltres'?'moltres':onlySource.cardId==='SNAP99-144'&&previous==='SNAP99-egg-articuno'?'articuno':null;
      if(bird&&onlySource.snap99HatchedTurn!==state.turnNumber){onlySource.snap99HatchedTurn=state.turnNumber;state.log.push({type:'snap99Hatch',side,bird,sourceUid:onlySource.uid});effects.applyEffect({type:'snap99Hatch',bird},{...effectContext(state,side,{},onlySource),isTrainer:true});}
    }
    if(state.format==='classic'&&event==='benched'&&onlySource&&data.cardById(onlySource.cardId)?.name==='Chansey')onlySource.snap99BenchedOnSideTurn=ss.turnCount;
    // Freezing Shroud: each unsuppressed Froslass adds one counter per checkup.
    // Other Froslass, printed Powers/Bodies and Pokémon with no live Ability are exempt.
    if(state.format==='classic'&&event==='checkup')for(const source of pokemonOn(ss)){
      if(!['sv6-53','sv6-174','svp-117'].includes(source.cardId)||effects.abilitiesSuppressed(state,side,source,data.cardById))continue;
      for(const owner of ['player','opponent'])for(const target of pokemonOn(state.sides[owner])){
        const card=data.cardById(target.cardId);
        if(card?.name==='Froslass'||!card?.abilities?.some(ab=>ab.printedPowerType==='ability')||effects.abilitiesSuppressed(state,owner,target,data.cardById))continue;
        effects.applyEffect({type:'placeDamageCounters',target:'eventPokemon',amount:10},{...effectContext(state,side,{},source),isAbility:true,eventData:{target}});
      }
    }
    if(state.format==='classic'&&event==='opponentEnergyAttached'&&meta.fromHand&&meta.target&&pokemonOn(ss).some(p=>data.cardById(p.cardId)?.name==='Plusle')){
      const source=pokemonOn(ss).find(p=>data.cardById(p.cardId)?.abilities?.some(a=>a.effect?.rule==='sv4BuddyPulse')&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
      if(source)effects.applyEffect({type:'placeDamageCounters',target:'eventPokemon',amount:20},{...effectContext(state,side,{},source),isAbility:true,eventData:{target:meta.target}});
    }
    if(state.format==='classic'&&event==='evolved'&&meta.fromHand&&state.activeSide===side&&onlySource&&data.cardById(onlySource.cardId)?.evolvesFrom==='Eevee'&&data.cardById(onlySource.stack?.at(-2))?.name==='Eevee'){
      for(const p of pokemonOn(ss))if(p!==onlySource&&p.cardId==='swsh10-119'&&p.swsh10ResonantTurn!==state.turnNumber&&!effects.abilitiesSuppressed(state,side,p,data.cardById)){
        p.swsh10ResonantTurn=state.turnNumber;(state.swsh10ResonantQueue||(state.swsh10ResonantQueue=[])).push({side,uid:p.uid});
      }
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource&&data.cardById(onlySource.cardId)?.pokemonV){
      for(const owner of ['player','opponent'])for(const p of pokemonOn(state.sides[owner])){
        if(!(data.cardById(p.cardId)?.abilities||[]).some(a=>a.effect?.rule==='czShockingBlock')||effects.abilitiesSuppressed(state,owner,p,data.cardById)||owner!==side&&effects.metalGogglesActive(state,side,onlySource,data.cardById))continue;
        onlySource.damage=Number(onlySource.damage||0)+20;state.log.push({type:'czShockingBlock',side:owner,targetUid:onlySource.uid,amount:20});
      }
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource?.czCounterPressUntil===state.turnNumber&&meta.source?.side!==side&&meta.attacker&&Number(meta.damage)>0&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById)&&!effects.attackEffectsPrevented(state,meta.source.side,meta.attacker,onlySource,data.cardById)){
      meta.attacker.damage=Number(meta.attacker.damage||0)+Number(meta.damage);state.log.push({type:'czCounterPress',side,amount:meta.damage});
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource&&activeStadium(state,onlySource)?.cardId==='sv2-174'&&data.cardById(onlySource.cardId)?.stage==='Basic'&&!effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Water')){
      onlySource.damage=Number(onlySource.damage||0)+20;state.log.push({type:'stadiumCounters',side,targetUid:onlySource.uid,stadium:'sv2-174',amount:20});
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource&&activeStadium(state,onlySource)?.cardId==='swsh6-147'&&!effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Psychic')){
      onlySource.damage=Number(onlySource.damage||0)+20;state.log.push({type:'swsh6OldCemetery',side,targetUid:onlySource.uid,amount:20});
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource?.swsh7SparkTrapUntil===state.turnNumber&&meta.source?.side!==side&&meta.attacker&&Number(meta.damage)>0&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById)&&!effects.attackEffectsPrevented(state,meta.source.side,meta.attacker,onlySource,data.cardById)){meta.attacker.damage=Number(meta.attacker.damage||0)+120;state.log.push({type:'swsh7SparkTrap',side,amount:120});}
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource?.swsh6TwoHit?.turn===state.turnNumber&&onlySource.swsh6TwoHit.side===meta.source?.side&&meta.source?.side!==side&&Number(meta.damage)>0&&data.cardById(meta.attacker?.cardId)?.rapidStrike&&!effects.attackEffectsPrevented(state,side,onlySource,meta.attacker,data.cardById)){onlySource.damage=Math.max(onlySource.damage,maxHp(state,side,onlySource));delete onlySource.swsh6TwoHit;}
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource===ss.active&&onlySource?.cardId==='swsh6-83'&&meta.attacker&&!effects.guardianOfLove(state,meta.source?.side,meta.attacker,data.cardById)&&meta.source?.side!==side&&Number(meta.damage)>0&&data.cardById(meta.attacker.cardId)?.pokemonVMAX&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById)){
      meta.attacker.damage=Number(meta.attacker.damage||0)+Number(meta.damage);state.log.push({type:'swsh6SpitefulSlate',side,amount:meta.damage});
    }
    if(state.format==='classic'&&onlySource&&['energyAttached','evolved'].includes(event)&&((effects.activeSpecialEnergy(state,onlySource,data.cardById).some(r=>r.cardId==='swsh4-162')&&effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Grass'))||(effects.activeSpecialEnergy(state,onlySource,data.cardById).some(r=>['me4-84','me6-132'].includes(r.cardId))&&effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Water'))))onlySource.conditions={};
    if(state.format==='classic'&&event==='evolved'&&meta.fromHand&&onlySource&&data.cardById(onlySource.stack?.at(-2))?.pokemonV){
      const copies=effects.activeSpecialEnergy(state,onlySource,data.cardById).filter(r=>r.cardId==='swsh12-168').length;
      if(copies)effects.applyEffect({type:'heal',target:'self',amount:100*copies},effectContext(state,side,{},onlySource));
    }
    if(state.format==='classic'&&event==='evolved'&&meta.fromHand&&onlySource&&activeStadium(state,onlySource)?.cardId==='swsh4-161'&&data.cardById(onlySource.cardId)?.pokemonVMAX){effects.applyEffect({type:'heal',target:'self',amount:100},effectContext(state,side,{},onlySource));}
    // Platinum Stadiums are continuous, symmetrical entry triggers, not
    // effects that fire only when the Stadium is initially played.
    if(state.format==='classic'&&onlySource&&meta.fromHand){
      if(event==='evolved'&&activeStadium(state,onlySource)?.cardId==='sm3-121'){
        onlySource.damage=Number(onlySource.damage||0)+30;
        state.log.push({type:'stadiumDamage',side,cardId:onlySource.cardId,stadium:'sm3-121',amount:30});
      }
      if(event==='evolved'&&activeStadium(state,onlySource)?.cardId==='pl1-106'){
        onlySource.damage=Number(onlySource.damage||0)+20;
        state.log.push({type:'stadiumDamage',side,cardId:onlySource.cardId,stadium:'pl1-106',amount:20});
      }
      if(event==='benched'&&activeStadium(state,onlySource)?.cardId==='pl1-111'){
        const card=data.cardById(onlySource.cardId);
        if(card?.stage==='Basic'&&!card.types?.includes('Grass')&&!card.types?.includes('Psychic')){
          onlySource.damage=Number(onlySource.damage||0)+20;
          state.log.push({type:'stadiumDamage',side,cardId:onlySource.cardId,stadium:'pl1-111',amount:20});
        }
      }
    }
    if(state.format==='classic'&&event==='benched'&&meta.fromHand&&onlySource&&
       data.cardById(onlySource.cardId)?.stage==='Basic'){
      const enemySide=side==='player'?'opponent':'player',active=state.sides[enemySide].active;
      if(active?.cardId==='hgss4-91'&&!effects.guardianOfLove(state,side,onlySource,data.cardById)&&!effects.abilitiesSuppressed(state,enemySide,active,data.cardById)){
        onlySource.damage=Number(onlySource.damage||0)+20;
        state.log.push({type:'hgss4EyeOfDisaster',side:enemySide,targetUid:onlySource.uid,damage:20});
      }
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource===ss.active&&meta.source?.side!==side&&meta.attacker&&effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Psychic')){
      const n=effects.activeSpecialEnergy(state,onlySource,data.cardById).filter(r=>r.cardId==='swsh2-172').length;
      if(n&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById)){meta.attacker.damage=Number(meta.attacker.damage||0)+20*n;state.log.push({type:'horrorPsychicEnergy',side,amount:20*n});}
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource===ss.active&&meta.source?.side!==side&&meta.attacker&&effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Fire')&&activeToolsOf(state,onlySource).some(r=>data.cardById(r.cardId)?.effect?.rule==='swsh2BurningScarf')){
      effects.applyEffect({type:'status',target:'opponentActive',status:'burn'},{...effectContext(state,side,{},onlySource)});
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource===ss.active&&meta.source?.attack&&meta.source.side!==side&&meta.attacker&&['Wishiwashi','Wishiwashi ex'].includes(data.cardById(onlySource.cardId)?.name)){
      for(const source of pokemonOn(ss))if(source.cardId==='me55-22'&&!effects.abilitiesSuppressed(state,side,source,data.cardById)&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById)&&!effects.guardianOfLove(state,meta.source.side,meta.attacker,data.cardById)){
        effects.applyEffect({type:'placeDamageCounters',target:'eventPokemon',amount:30},{...effectContext(state,side,{},source),isAbility:true,eventData:{target:meta.attacker}});
      }
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource&&meta.source?.side!==side&&meta.attacker){
      const attacker=meta.attacker,attackerSide=meta.source.side;
      if(!effects.metalGogglesActive(state,attackerSide,attacker,data.cardById)){
        if(['sv7-110','sv7-162'].includes(onlySource.cardId)&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)&&!effects.guardianOfLove(state,attackerSide,attacker,data.cardById)){
          const energy=effectiveEnergy(state,side,onlySource),n=Number(energy.Metal||0)+Number(energy.Miracle||0)+Number(energy.Rainbow||0)+(energy.__sm5UnitCards||[]).filter(types=>types.includes('Metal')).length;if(n>0){attacker.damage=Number(attacker.damage||0)+20*n;state.log.push({type:'sv7PummelingPayback',side,amount:20*n});}
        }
        if(onlySource===ss.active)for(const ref of activeToolsOf(state,onlySource).filter(r=>r.cardId==='sv7-134')){
          attacker.damage=Number(attacker.damage||0)+120;
          if(onlySource.tool?.uid===ref.uid)onlySource.tool=onlySource.extraTools?.shift()||null;else onlySource.extraTools=(onlySource.extraTools||[]).filter(r=>r.uid!==ref.uid);
          ss.discard.push(ref);state.log.push({type:'sv7DeluxeBomb',side,amount:120});
        }
      }
    }
    // Rugged Helmet queues the defending controller's choice before KO.
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource===ss.active&&meta.source?.side!==side&&meta.attacker){
      for(const tool of activeToolsOf(state,onlySource).filter(r=>r.cardId==='sv6-150'))(state.swsh1SnapTrapQueue||(state.swsh1SnapTrapQueue=[])).push({owner:side,sourceUid:onlySource.uid,attackerSide:meta.source.side,attackerUid:meta.attacker.uid,kind:'sv6HandheldFan'});
      for(const tool of activeToolsOf(state,onlySource).filter(r=>data.cardById(r.cardId)?.effect?.rule==='swsh6RuggedHelmet')){
        (state.swsh1SnapTrapQueue||(state.swsh1SnapTrapQueue=[])).push({owner:side,sourceUid:onlySource.uid,attackerSide:meta.source.side,attackerUid:meta.attacker.uid,kind:'ruggedHelmet'});
      }
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage)>0&&onlySource===ss.active&&meta.source?.side!==side&&meta.attacker){
      for(const tool of activeToolsOf(state,onlySource).filter(r=>data.cardById(r.cardId)?.effect?.rule==='swsh7SpiritMask'))
        (state.swsh1SnapTrapQueue||(state.swsh1SnapTrapQueue=[])).push({owner:side,sourceUid:onlySource.uid,attackerSide:meta.source.side,attackerUid:meta.attacker.uid,kind:'spiritMask'});
    }
    // Rocky Helmet (including secret print) activates on *attack damage* to
    // its Active holder. It does not trigger on poison, checkup or zero damage.
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage||0)>0&&onlySource===ss.active&&
       activeToolsOf(state,onlySource).some(r=>['bw7-133','bw7-153','swsh4-159'].includes(r.cardId))&&
       meta.source?.side!==(side)){
      const attacker=meta.attacker||state.sides[meta.source.side]?.active;
      if(attacker){attacker.damage=Number(attacker.damage||0)+20;state.log.push({type:'bw7RockyHelmet',side,attackerUid:attacker.uid,damage:20});}
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage||0)>=180&&onlySource===ss.active&&meta.source?.attack&&meta.source.side!==side&&meta.attacker){
      const copies=activeToolsOf(state,onlySource).filter(r=>['sm11-196','sm11-251'].includes(r.cardId)).length;
      if(copies&&!effects.metalGogglesActive(state,meta.source.side,meta.attacker,data.cardById))meta.attacker.damage=Number(meta.attacker.damage||0)+100*copies;
    }
    // Delayed attack effect: only a physical hand attachment to the same Active Pokémon on the next turn.
    if(state.format==='classic'&&event==='energyAttached'&&(meta.fromHand||meta.normalZoneAttachment&&onlySource?.energyAttachStatusTrap?.neo3TriggeredPoison)&&onlySource===ss.active&&onlySource?.energyAttachStatusTrap?.expiresTurn===state.turnNumber){
      if(onlySource.energyAttachStatusTrap.damageCounters){const amount=onlySource.energyAttachStatusTrap.damageCounters;if(!effects.metalGogglesActive(state,side,onlySource,data.cardById)){onlySource.damage=Number(onlySource.damage||0)+amount;state.log.push({type:'me1ElectrifiedIncisors',side,targetUid:onlySource.uid,amount});}}else effects.applyEffect({type:'status',target:'self',status:onlySource.energyAttachStatusTrap.status},effectContext(state,side,{},onlySource));
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource){
      const enemy=side==='player'?'opponent':'player',wall=state.sides[enemy].active;
      if(wall?.cardId==='sm115-23'&&!effects.abilitiesSuppressed(state,enemy,wall,data.cardById))
        effects.applyEffect({type:'placeDamageCounters',target:onlySource===ss.active?'opponentActive':'opponentBench',amount:20},{...effectContext(state,enemy,{choiceTarget:onlySource===ss.active?'active':'bench',choiceBenchIndex:onlySource.benchSlot},wall),isAbility:true});
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource?.swsh4BiteMark?.turn===state.turnNumber&&onlySource.swsh4BiteMark.side!==side&&!effects.metalGogglesActive(state,side,onlySource,data.cardById)){
      onlySource.damage=Number(onlySource.damage||0)+60;state.log.push({type:'swsh4BiteMark',side,targetUid:onlySource.uid,amount:60});
    }
    // Record real from-hand attachments for printed same-turn attack conditions.
    // Energy Zone attachments deliberately do not count as from-hand events.
    if(state.format==='classic'&&event==='levelUp'&&meta.fromHand&&onlySource&&activeStadium(state,onlySource)?.cardId==='pl3-134'&&!effects.healingIsBlocked(state,onlySource,data.cardById)){
      onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,(40)));state.log.push({type:'pl3BattleTower',side,targetUid:onlySource.uid,healed:40});
    }
    if(state.format==='classic'&&event==='benched'&&meta.fromHand&&onlySource){const defending=state.sides[side==='player'?'opponent':'player'];
      if(Number(defending?.pl3SilverFeatherUntil||0)>=Number(state.turnNumber)&&data.cardById(onlySource.cardId)?.stage==='Basic'){
        onlySource.damage=Number(onlySource.damage||0)+20;state.log.push({type:'pl3SilverFeather',side,targetUid:onlySource.uid,amount:20});
      }
    }
    if(state.format==='classic'&&event==='energyAttached'&&onlySource&&meta.fromHand&&
       activeStadium(state,onlySource)?.cardId==='bw9-100'&&!data.cardById(onlySource.cardId)?.teamPlasma&&
       !activeToolsOf(state,onlySource).some(r=>r.cardId==='bw9-104')){
      onlySource.damage=Number(onlySource.damage||0)+20;
      state.log.push({type:'bw9FrozenCity',side,targetUid:onlySource.uid,damage:20});
    }
    if(state.format==='classic'&&event==='damagedByAttack'&&Number(meta.damage||0)>0&&onlySource===ss.active&&
       activeToolsOf(state,onlySource).some(r=>r.cardId==='bw9-108')&&meta.source?.side!==side){
      const attacker=meta.attacker||state.sides[meta.source.side]?.active;
      if(attacker){attacker.damage=Number(attacker.damage||0)+60;state.log.push({type:'bw9RockGuard',side,attackerUid:attacker.uid,damage:60});}
    }
    if(state.format==='classic'&&event==='energyAttached'&&onlySource&&meta.fromHand&&
       onlySource.cardId==='hgss4-22'&&meta.energyType==='Water'&&
       !effects.abilitiesSuppressed(state,side,onlySource,data.cardById)&&
       !effects.healingIsBlocked(state,onlySource,data.cardById)){
      onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,(20)));
      state.log.push({type:'hgss4NaturalRemedy',side,targetUid:onlySource.uid});
    }
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource){
      const active=ss.active;if(data.cardById(active?.cardId)?.abilities?.some(a=>a.type==='passive'&&a.effect?.rule==='moomooMalt')&&!effects.abilitiesSuppressed(state,side,active,data.cardById)&&
         !effects.healingIsBlocked(state,onlySource,data.cardById)){const before=Number(onlySource.damage||0);onlySource.damage=Math.max(0,before-effects.legendaryHealAmount(state,onlySource,data.cardById,(90)));
        state.log.push({type:'sm4MoomooMalt',side,targetUid:onlySource.uid,healed:before-onlySource.damage});}
    }
    if(state.format==='classic'&&event==='energyAttached'&&onlySource&&meta.fromHand&&meta.energyCardId==='me3-88'&&effects.activeSpecialEnergy(state,onlySource,data.cardById).some(r=>r.cardId==='me3-88')&&effects.effectiveTypes(state,side,onlySource,data.cardById).includes('Psychic')){
      const fx={type:'benchFromDeck',amount:2,filter:{kind:'pokemon',stage:'Basic',subtype:'Psychic'},choose:true,optional:true};
      if(state.phase==='effectChoice'&&state.pendingChoice)state.pendingChoice.afterEffects.push(fx);else effects.applyEffect(fx,effectContext(state,side,{},onlySource));
      if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'trainer';
    }
    if(state.format==='classic'&&event==='energyAttached'&&onlySource&&meta.fromHand&&data.cardById(onlySource.cardId)?.abilities?.some(a=>a.effect?.rule==='hsp:fermentingLiquid')&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById))effects.applyEffect({type:'draw',amount:1},effectContext(state,side,{},onlySource));
    if(event==='energyAttached'&&onlySource&&meta.fromHand){
      onlySource.lastHandEnergyType=meta.energyType;onlySource.lastHandEnergyAttachedTurn=state.turnNumber;
      if(state.format==='classic'&&onlySource.cardId==='pl2-35'&&meta.energyType==='Grass'&&
         !effects.abilitiesSuppressed(state,side,onlySource,data.cardById)){
        onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,(10)));
        state.log.push({type:'pl2RoyalGain',side,amount:10,targetUid:onlySource.uid});
      }
    }
    // Printed hand-attachment triggers belong to the shared Energy event, not
    // only the normal attachSpecial action. Extra attachments (e.g. Leafeon
    // LV.X Energy Forcing) must resolve the same physical Energy-card effect.
    if(state.format==='classic'&&event==='energyAttached'&&meta.fromHand&&onlySource){
      // Roaring Skies Healing Scarf: a Pokémon Tool that heals its holder
      // *only* when an Energy card is attached from the player's hand.
      // Attaching from Energy Zone, discard, deck, or an attack never heals.
      if(activeToolsOf(state,onlySource).some(ref=>ref.cardId==='xy6-84')&&!effects.healingIsBlocked(state,onlySource,data.cardById)){
        const before=Number(onlySource.damage||0);
        onlySource.damage=Math.max(0,before-effects.legendaryHealAmount(state,onlySource,data.cardById,(20)));
        state.log.push({type:'xy6HealingScarf',side,targetUid:onlySource.uid,healed:before-onlySource.damage});
      }
      const active=ss.active;
      if(active?.cardId==='pl2-45'&&!effects.abilitiesSuppressed(state,side,active,data.cardById)){
        for(const target of pokemonOn(ss))if(!effects.healingIsBlocked(state,target,data.cardById))target.damage=Math.max(0,Number(target.damage||0)-effects.legendaryHealAmount(state,target,data.cardById,(20)));
        state.log.push({type:'pl2EnergyRefresh',side,targetUid:onlySource.uid});
      }
    }
    if(event==='energyAttached'&&meta.fromHand&&onlySource&&meta.energyCardId==='dp5-94'){
      const before=Number(onlySource.damage||0);
      if(!effects.healingIsBlocked(state,onlySource,data.cardById))onlySource.damage=Math.max(0,before-effects.legendaryHealAmount(state,onlySource,data.cardById,(10)));
      state.log.push({type:'majesticHealthEnergy',side,targetCardId:onlySource.cardId,healed:before-onlySource.damage});
    }
    if(event==='energyAttached'&&meta.fromHand&&onlySource&&meta.energyCardId==='dp5-96'){
      onlySource.conditions={};
      state.log.push({type:'majesticRecoverEnergy',side,targetCardId:onlySource.cardId});
    }
    // Majestic Dawn's Dawn Stadium responds to PHYSICAL hand attachments,
    // whether Basic or Special Energy. The generated Energy Zone is excluded.
    if(event==='energyAttached'&&meta.fromHand&&onlySource&&activeStadium(state,onlySource)?.cardId==='dp5-79'&&
       data.cardById(onlySource.cardId)?.types?.some(t=>t==='Grass'||t==='Water')){
      onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,(10)));
      onlySource.conditions={};state.log.push({type:'dawnStadium',side,cardId:onlySource.cardId});
    }


    if(event==='evolved'&&state.format==='classic'&&eventData?.fromHand&&!effects.guardianOfLove(state,side,onlySource,data.cardById)){const foe=side==='player'?'opponent':'player';for(const source of pokemonOn(state.sides[foe]))if(source.cardId==='ex7-2'&&!effects.abilitiesSuppressed(state,foe,source,data.cardById)&&Number(source.ex7DarkestImpulseTurn)!==state.turnNumber){source.ex7DarkestImpulseTurn=state.turnNumber;onlySource.damage=Number(onlySource.damage||0)+20;state.log.push({type:'ex7DarkestImpulse',side:foe,damaged:onlySource.cardId});}}
    if(event==='evolved'&&state.format==='classic'&&meta.fromHand&&onlySource){const foe=side==='player'?'opponent':'player';if(pokemonOn(state.sides[foe]).some(p=>p.cardId==='sv10-74'&&!effects.abilitiesSuppressed(state,foe,p,data.cardById))&&!effects.guardianOfLove(state,side,onlySource,data.cardById)){const source=pokemonOn(state.sides[foe]).find(p=>p.cardId==='sv10-74'&&!effects.abilitiesSuppressed(state,foe,p,data.cardById));effects.applyEffect({type:'placeDamageCounters',target:'eventPokemon',amount:40},{...effectContext(state,foe,{},source),isAbility:true,eventData:{target:onlySource}});}}
    if(event==='evolved'&&state.format==='classic'&&onlySource?.cardId==='ex7-1'&&state.sides[side]?.active===onlySource&&!effects.abilitiesSuppressed(state,side,onlySource,data.cardById)){const defender=state.sides[side==='player'?'opponent':'player']?.active;if(defender&&!effects.guardianOfLove(state,side==='player'?'opponent':'player',defender,data.cardById))defender.conditions={...(defender.conditions||{}),paralysis:{appliedTurn:state.turnNumber}};}
    if(event==='evolved'&&activeStadium(state,onlySource)?.cardId==='gym2-123'&&onlySource&&data.cardById(onlySource.cardId)?.name?.startsWith("Giovanni's"))onlySource.damage=Math.max(0,Number(onlySource.damage||0)-effects.legendaryHealAmount(state,onlySource,data.cardById,(20)));
    for(const source of [ss.active,...ss.bench].filter(Boolean)){if(onlySource&&source!==onlySource)continue;if(Number(source.neoDestinyPowerLockUntil||0)>=state.turnNumber||effects.abilitiesSuppressed(state,side,source,data.cardById)||Number(state.sides[side]?.gym2PowerLockUntil||0)>=state.turnNumber)continue;
      for(const ability of abilitiesFor(data.cardById(source.cardId),source,state)){if(state.format==='classic'&&data.cardById(source.cardId)?.pokemonEx&&ability.printedPowerType==='power'&&
          ['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='ex14-96'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))continue;
        if(ability.printedPowerType==='power'&&state.format==='classic'&&
           state.sides[side==='player'?'opponent':'player']?.active?.cardId==='dp5-98'&&
           !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))continue;
        if(state.format==='classic'&&ability.printedPowerType==='power'&&Number(ss.dp6PsychicBindUntil||-1)>=Number(state.turnNumber))continue;
        if(ability.name==='Set Up'&&source.cardId.startsWith('xy6-')&&(ss.hand.length>=6||!ss.deck.length))continue;
        if(ability.name==='Serene Grace'&&source.cardId==='xy6-46'&&(!Array.isArray(ss.energySupply)||!ss.energySupply.length))continue;
        if(ability.name==='Cursed Eyes'&&source.cardId==='xy6-40'){
          const targets=pokemonOn(state.sides[side==='player'?'opponent':'player']);
          if(targets.length<2||!targets.some(p=>Number(p.damage||0)>=30))continue;
        }
        if(pl1PowerBlocked(state,side,source,ability)||abilityBlockedByStatus(ability,source)||ability.type!=='triggered'||(ability.event!==event&&!((ability.effect?.rule==='swsh12BullyOfTheSands'||['me2-53','me2-101','mep-16'].includes(source.cardId)&&ability.name==='Sandy Flapping')&&event==='knockedOutByAttack'))||ability.activeOnly&&ss.active!==source||ability.benchOnly&&ss.active===source)continue;if(event==='endTurn'){const ownersTurn=state.activeSide===side,turn=ability.turn||'owner';if(turn==='owner'&&!ownersTurn||turn==='opponent'&&ownersTurn)continue;}if(ability.opponentAttackOnly&&!(meta.source?.attack&&meta.source.side===(side==='player'?'opponent':'player')))continue;if(ability.energyType&&ability.energyType!==meta.energyType)continue;if(ability.fromHandOnly&&!meta.fromHand)continue;if(ability.firstTurnOnly&&ss.turnCount!==1)continue;
        if(ability.attackDamageKoOnly&&!(meta.source?.attack&&meta.source.side!==side&&Number(meta.source.damage||0)>0&&meta.source.damageKo!==false&&Number(meta.source.turn)===Number(state.turnNumber)))continue;
        if(ability.effect?.rule==='sv3PreciousGift')continue;
        if(ability.effect?.rule==='sv10DiversCatch'){const p=meta.knockedOut;if(!p||p.sv10DiversCatchOffered||!Number(p.energy?.Water)||!effects.effectiveTypes(state,side,p,data.cardById).includes('Water')||state.phase!=='battle')continue;p.sv10DiversCatchOffered=true;}
        if(source.cardId==='sv10-125'&&ability.name==='Smog Signals'){(state.sv10SmogQueue||(state.sv10SmogQueue=[])).push({side,uid:source.uid});continue;}
        if((ability.effect?.rule==='swsh12BullyOfTheSands'||['me2-53','me2-101','mep-16'].includes(source.cardId)&&ability.name==='Sandy Flapping')&&!(event==='evolved'&&meta.fromHand||event==='knockedOutByAttack'&&source===ss.active&&meta.source?.attack&&meta.source.side!==side&&Number(meta.source.damage||0)>0&&meta.source.damageKo!==false&&meta.source.turn===state.turnNumber))continue;
        effects.applyEffect(ability.effect,{...effectContext(state,side,{},source),isAbility:true,eventData:meta});state.log.push({type:'ability',side,cardId:source.cardId,ability:ability.name,event});
        ex14DarkEyes(state,side,source,ability);
      }
    }
  }

  function triggerPersistent(state,event,side,onlySource,eventData){
    const ss=state.sides[side],meta=eventData||{};
    if(state.format==='classic'&&event==='damagedByAttack'&&onlySource===ss.active&&meta.damage>0&&meta.source?.attack&&meta.source.side!==side&&meta.attacker){const copies=effects.activeSpecialEnergy(state,onlySource,data.cardById).filter(r=>['sv9-159','sv9-190'].includes(r.cardId)).length;if(copies){const ctx={...effectContext(state,side,{},onlySource),eventData:{target:meta.attacker}};effects.applyEffect({type:'placeDamageCounters',target:'eventPokemon',amount:20*copies},ctx);}}
    for(const source of [ss.active,...ss.bench].filter(Boolean)){if(onlySource&&source!==onlySource)continue;for(const tool of activeToolsOf(state,source)){const ctx={...effectContext(state,side,{},source),eventData:['me2-92','me2-121'].includes(tool.cardId)&&event==='damagedByAttack'?{...meta,target:meta.attacker}:meta,sourceTool:tool};effects.applyPersistentEvent(data.cardById(tool.cardId)?.effect,event,ctx);}for(const ref of temporaryTrainersOf(source)){const ctx={...effectContext(state,side,{},source),eventData:meta,sourceTool:ref};effects.applyPersistentEvent(data.cardById(ref.cardId)?.effect,event,ctx);}}
    if(state.stadium){const source=ss.active||ss.bench[0];if(source){const ctx={...effectContext(state,side,{},source),eventData:meta,isStadium:true};effects.applyPersistentEvent(data.cardById(activeStadium(state)?.cardId)?.effect,event,ctx);}}
  }
  function retreatCost(state,side,slot=state.sides[side].active){
    if(state.format==='classic'&&slot&&Number(slot.dppFreeRetreatUntil||0)>=state.turnNumber)return 0;
    const top=data.cardById(slot?.cardId),previous=top?.breakEvolution&&slot?.stack?.length>1?data.cardById(slot.stack[slot.stack.length-2]):null;
    // Every independently active Tangling Hair source adds one Colorless.
    // Multiple Alolan Dugtrio stack; suppression removes only that source.
    const opponent=side==='player'?'opponent':'player';
    const tangling=state.format==='classic'?pokemonOn(state.sides[opponent]).filter(p=>p.cardId==='sm1-87'&&!effects.abilitiesSuppressed(state,opponent,p,data.cardById)).length:0;
    if(state.format==='classic'&&top?.abilities?.some(a=>a.name==='Synchronized Lift')&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&top.abilities.find(a=>a.name==='Synchronized Lift').effect.condition.names.every(name=>pokemonOn(state.sides[side]).some(p=>data.cardById(p.cardId)?.name===name)))return 0;
    if(state.format==='classic'&&slot?.cardId==='pop4-3'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&(Object.values(slot.energy||{}).some(n=>Number(n)>0)||(slot.specialEnergy||[]).length))return 0;
    const printedRetreat=Number((effects.fossilDittoCopy(state,side,slot,data.cardById)||(slot?.cardId==='SNAP99-132'&&slot.snap99TransformCard?data.cardById(slot.snap99TransformCard):previous||top))?.retreat||0)+tangling;
    if(state.format==='classic'&&['sv10-36','me2pt5-24','me2pt5-222'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!Object.values(slot.energy||{}).some(n=>Number(n)>0)&&!(slot.specialEnergy||[]).length)return 0;
    // Rescue Board's low-HP rule is a zero cost, not a finite reduction.
    // Check before legacy early-return retreat modifiers; legality still checks locks.
    if(state.format==='classic'&&slot&&activeToolsOf(state,slot).some(r=>data.cardById(r.cardId)?.name==='Rescue Board')&&maxHp(state,side,slot)-Number(slot.damage||0)<=30)return 0;
    if(state.format==='classic'&&top?.pokemonV&&/Leafeon|Glaceon/.test(top.name)&&activeToolsOf(state,slot).some(r=>r.cardId==='swsh7-159'))return 0;
    // Fairy Garden (XY 117): all Pokemon with Fairy-providing attached Energy
    // have free retreat, including opposing Pokemon and flexible Rainbow.
    if(state.format==='classic'&&['sm6-21','sma-SV11','clb-10'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){const en=effectiveEnergy(state,side,slot);if(effects.canPayCost(en,'W'))return 0;}
    if(state.format==='classic'&&['sm3-16','sma-SV4'].includes(slot?.cardId)&&state.sides[side]?.turnCount===1&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot&&activeStadium(state,slot)?.cardId==='xy1-117'){
      const en=effectiveEnergy(state,side,slot);
      if(Number(en.Fairy||0)>0||Number(en.Miracle||0)>0)return 0;
    }
    if(state.format==='classic'&&slot&&activeToolsOf(state,slot).some(r=>r.cardId==='bw9-99'))return 0;
    const bw9Plasma=slot&&(data.cardById(slot.cardId)?.teamPlasma||activeToolsOf(state,slot).some(r=>r.cardId==='bw9-104'));
    const bw9Glaceon=bw9Plasma&&pokemonOn(state.sides[side]).some(p=>p.cardId==='bw9-23'&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
    const bw7Jellicent=state.format==='classic'?pokemonOn(state.sides[side==='player'?'opponent':'player']).filter(p=>p.cardId==='bw7-45'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById)).length:0;
    if(slot&&state.format==='classic')slot.bw7RetreatAdjustment=bw7Jellicent;
    // Dark Explorers Dark Cloak covers every allied Pokémon with any Darkness
    // Energy, including a compatible Rainbow-providing Special Energy.
    if(state.format==='classic'&&slot?.cardId==='bw11-RC3'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(effectiveEnergy(state,side,slot).Grass||0)>0)return 0;
    if(state.format==='classic'&&slot&&pokemonOn(state.sides[side]).some(p=>['bw5-63','bwp-BW46','bw5-107','bw11-88'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,side,p,data.cardById))&&
       Number(effectiveEnergy(state,side,slot).Darkness||0)>0)return 0;

    if(state.format==='classic'&&slot&&pokemonOn(state.sides[side]).some(p=>p.cardId==='hgss2-4'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))&&Number(effectiveEnergy(state,side,slot).Psychic||0)>0)return 0;
    if(state.format==='classic'&&slot&&Number(slot.pl3HoverHitUntil||0)>=Number(state.turnNumber))return 0;
    if(state.format==='classic'&&slot){const types=effects.effectiveTypes(state,side,slot,data.cardById);
      if(pokemonOn(state.sides[side]).some(p=>p.cardId==='pl2-5'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)&&
        Object.entries(p.energy||{}).some(([t,n])=>Number(n)>0&&types.includes(t))))return 0;
    }
    if(state.format==='classic'&&slot?.cardId==='pl1-SH4'&&Number(effectiveEnergy(state,side,slot).Water||0)>0&&
      !effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot?.cardId==='dp7-SH1'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&
       (slot.tool||(slot.extraTools||[]).length))return printedRetreat+2;

    if(state.format==='classic'&&majesticEeveeEvolution(slot)&&
       pokemonOn(state.sides[side]).some(p=>p.cardId==='dp5-32'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;

    // Mysterious Treasures continuous Poké-Bodies: evaluate on both seats,
    // even when the source is Benched, with Body suppression respected.
    if(state.format==='classic'&&slot){
      const activeName=data.cardById(slot.cardId)?.name||'';
      const sources=who=>pokemonOn(state.sides[who]).filter(p=>!effects.abilitiesSuppressed(state,who,p,data.cardById));
      const gods=['Uxie','Mesprit','Azelf'];
      if(gods.includes(activeName)&&['player','opponent'].some(who=>sources(who).some(p=>p.cardId==='dp2-14')&&
          sources(who).some(p=>data.cardById(p.cardId)?.name==='Uxie')&&sources(who).some(p=>data.cardById(p.cardId)?.name==='Azelf')))return 0;
      const sticky=['player','opponent'].reduce((count,who)=>count+sources(who).filter(p=>p.cardId==='dp2-20').length,0);
      const fins=sources(side).filter(p=>p.cardId==='dp2-29'&&(p.stack||[]).some(id=>data.cardById(id)?.name==='Mantyke')).length;
      const finRelief=effects.effectiveTypes(state,side,slot,data.cardById).includes('Water')?2*fins:0;
      slot.dp2RetreatAdjustment=(activeName==='Ariados'?0:sticky)-finRelief;
    }
    if(state.format==='classic'&&slot&&activeToolsOf(state,slot).some(ref=>['neo3-60','ex3-82','ex8-84'].includes(ref.cardId)))return 0;
    // DP1 Magnezone's Metal-dependent Magnetize is a continuous Poké-Body;
    // it applies to any allied Active Pokémon and respects Body suppression.
    if(state.format==='classic'&&slot&&Number(effectiveEnergy(state,side,slot).Metal||0)>0&&
       pokemonOn(state.sides[side]).some(p=>p.cardId==='dp1-8'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;
    // Unown Q becomes a physical Pokémon Tool, reducing the holder's
    // retreat by one. This does not alter other Pokémon's retreat.
    const unownQ=activeToolsOf(state,slot).filter(ref=>ref.cardId==='dp5-49').length;
    if(state.format==='classic'&&unownQ)return Math.max(0,printedRetreat-unownQ);
    if(state.format==='classic'&&slot?.cardId==='ex13-30'&&Number(slot.energy?.Water||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex14-55'&&Number(effectiveEnergy(state,side,slot).Water||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex14-95'&&
       Object.values(slot.energy||{}).reduce((q,v)=>q+Number(v||0),0)+(slot.specialEnergy||[]).length<=1&&
       !effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot&&!data.cardById(slot.cardId)?.pokemonEx&&
      effects.effectiveTypes(state,side,slot,data.cardById).includes('Water')&&
      pokemonOn(state.sides[side]).some(p=>p.cardId==='ex12-14'&&(p.specialEnergy||[]).some(r=>r.cardId==='ex12-82')&&
        !effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;
    if(state.format==='classic'&&slot&&!data.cardById(slot.cardId)?.pokemonEx&&data.cardById(slot.cardId)?.stage!=='Baby'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='ex8-103'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;
    if(effects.holonEnergyCount(state,slot,data.cardById,'Psychic'))return 0;
    if(state.format==='classic'&&state.sides[side==='player'?'opponent':'player']?.active&&
      pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>p.cardId==='ex12-28'&&p.stack?.some(id=>data.cardById(id)?.name==='Wynaut')&&
        !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById))){
      // Wobbuffet's Stages of Evolution taxes the opposing retreat by one Colorless.
      return printedRetreat+1;
    }
    if(state.format==='classic'&&slot?.cardId==='ex11-59'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      return Math.max(0,printedRetreat-(state.sides[side].bench||[]).filter(p=>data.cardById(p.cardId)?.name==='Beldum δ').length);
    }
    if(state.format==='classic'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='ex15-96'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))&&
      /^(?:Latias|Latios)(?: ex)?(?: δ)?$/.test(data.cardById(slot?.cardId)?.name||''))return 0;
    if(state.format==='classic'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='ex15-17'&&
      Array.isArray(p.stack)&&p.stack.length>1&&!effects.abilitiesSuppressed(state,side,p,data.cardById))&&
      data.cardById(slot?.cardId)?.types?.some(t=>['Fire','Psychic'].includes(t)))
      return Math.max(0,printedRetreat-1);
    if(state.format==='classic'&&slot?.cardId==='ex15-24'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const e=effectiveEnergy(state,side,slot);if(Number(e.Psychic||0)+Number(e.Miracle||0)>0)return 0;
    }
    if(state.format==='classic'&&data.cardById(slot?.cardId)?.stage==='Stage 2'&&data.cardById(slot?.cardId)?.pokemonEx&&
       pokemonOn(state.sides[side]).some(p=>p.cardId==='ex15-40'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex8-26'&&Number(slot.energy?.Metal||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex8-33'&&Number(slot.energy?.Water||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return 0;
    if(state.format==='classic'&&data.cardById(slot?.cardId)?.name==='Solrock'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='ex8-36'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;
    if(state.format==='classic'&&((activeStadium(state,slot)?.cardId==='SNAPFOUNJA-078'&&Number(effectiveEnergy(state,side,slot).Water||0)>0)||(Number(slot?.founjaFreeRetreatNext||0)>=Number(state.turnNumber))))return 0;
    if(state.format==='classic'&&slot?.cardId==='SNAPFLORIO-002'&&slot.lastDamageSource?.attack&&
       slot.lastDamageSource.side!==side&&Number(slot.lastDamageSource.turn)===Number(state.turnNumber)-1)return 0;const gym=data.cardById(activeStadium(state,slot)?.cardId)?.id,ownerName=data.cardById(slot.cardId)?.name||'';let stadiumCost=gym==='gym1-104'?1:gym==='gym1-108'&&ownerName.startsWith("Misty's")?-1:0;
    if(state.format==='classic'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='ex14-21'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))&&
       /^(Igglybuff|Jigglypuff|Wigglytuff(?: ex)?)$/.test(ownerName))stadiumCost--;

    if(state.format==='classic'&&['ex7-60','ex7-100'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(slot.energy?.Darkness||0)>0)return 0;
    if(state.format==='classic'&&slot?.cardId==='ex7-71'&&data.cardById(state.sides[side==='player'?'opponent':'player']?.active?.cardId)?.pokemonEx)return 0;
    if(state.format==='classic'&&['ex5-28','ex5-44','ex6-29','ex6-85','ex9-24'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&(Object.values(slot.energy||{}).some(n=>Number(n)>0)||(slot.specialEnergy||[]).length))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex6-24'&&!Object.values(slot.energy||{}).some(n=>Number(n)>0)&&!(slot.specialEnergy||[]).length)return 0;
    if(state.format==='classic'&&slot?.cardId==='ex5-77'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!Object.values(slot.energy||{}).some(n=>Number(n)>0)&&!(slot.specialEnergy||[]).length)return 0;
    if(state.format==='classic'&&slot?.cardId==='ex4-25'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(effectiveEnergy(state,side,slot).Darkness||0)>0)return 0;
    if(state.format==='classic'&&slot?.cardId==='ex3-46'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Object.values(slot.energy||{}).some(n=>Number(n)>0))return 0;
    if(state.format==='classic'&&slot?.cardId==='ex2-53'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&pokemonOn(state.sides[side]).some(s=>s.cardId==='ex2-38'))return 0;
    if(state.format==='classic'&&slot?.cardId==='SNAPFOUNJA-018'&&(Number(slot.energy?.Water||0)>0))return 0;
    // Skyridge Abra 46 Psychoflow: Psychic Energy makes its retreat cost zero.
    if(state.format==='classic'&&slot?.cardId==='ecard3-46'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(effectiveEnergy(state,side,slot).Psychic||0)>0)return 0;
    if(state.format==='classic'&&data.cardById(slot?.cardId)?.retreatZeroAgainstEvolution&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&['Stage 1','Stage 2'].includes(data.cardById(state.sides[side==='player'?'opponent':'player']?.active?.cardId)?.stage))return 0;
    if(state.format==='classic'&&pokemonOn(state.sides[side]).some(s=>s.cardId==='ex6-9'&&!effects.abilitiesSuppressed(state,side,s,data.cardById))&&/^(?:Nidoran [♀♂]|Nidorina|Nidorino|Nidoking)$/.test(ownerName))return 0;
    if(state.format==='classic'&&gym==='sm2-117'&&slot&&
      (Number(effectiveEnergy(state,side,slot).Psychic||0)>0||Number(effectiveEnergy(state,side,slot).Darkness||0)>0))stadiumCost-=2;
    if(gym==='SNAPFLORIO-111'&&data.cardById(slot.cardId)?.stage==='Basic')stadiumCost-=1;
    if(gym==='ex16-79'&&data.cardById(slot.cardId)?.types?.includes('Psychic'))stadiumCost-=2;
    if(state.format==='classic'&&gym==='ex4-78'&&!ownerName.startsWith("Team Aqua's"))stadiumCost+=1;
    if(state.format==='classic'&&['ex3-85','pop3-10'].includes(gym)&&data.cardById(slot.cardId)?.types?.some(t=>['Fire','Water'].includes(t)))stadiumCost-=1;
    if(['sv1-167','sv4-263'].includes(gym)&&data.cardById(slot.cardId)?.stage==='Basic')stadiumCost-=1;
    if(gym==='bw4-91'&&data.cardById(slot.cardId)?.stage==='Basic')stadiumCost-=1;
    if(state.format==='classic'&&gym==='neo4-92'&&['Basic','Baby'].includes(data.cardById(slot.cardId)?.stage))stadiumCost+=1;
    if(state.format==='classic'&&Number(slot?.neoDestinyRetreatExtraUntil||0)>=state.turnNumber)stadiumCost+=1;
    if(state.format==='classic'&&data.cardById(slot.cardId)?.name?.startsWith('Unown [')&&pokemonOn(state.sides[side]).some(p=>p!==slot&&p.cardId==='neo4-60'&&state.sides[side].bench.includes(p)&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))return 0;if(data.cardById(slot.cardId)?.retreatZeroWithWater&&(Number(slot.energy?.Water||0)+(slot.specialEnergy||[]).reduce((n,r)=>n+Number(r.provides?.Water||data.cardById(r.cardId)?.effect?.provides?.Water||0),0))>=Number(data.cardById(slot.cardId)?.retreatWaterMinimum||1))return 0;
    // Aquapolis Gluey Slime is global and non-stacking, even across both players.
    const ex6Dodrio=state.format==='classic'&&!data.cardById(slot.cardId)?.pokemonEx&&!['Baby'].includes(data.cardById(slot.cardId)?.stage)&&pokemonOn(state.sides[side]).some(s=>s.cardId==='ex6-21'&&s!==slot&&state.sides[side].bench.includes(s)&&!effects.abilitiesSuppressed(state,side,s,data.cardById))?2:0;
    const aqGluey=state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>['ecard2-3','ecard2-H3'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,w,p,data.cardById)));
    const aqHeavy=state.format==='classic'&&slot?.cardId==='ecard2-23'&&Number(slot.energy?.Grass||0)>0?2:0;
    const aqMagnet=state.format==='classic'&&slot?.cardId==='ecard2-91'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)?state.sides[side].bench.filter(p=>data.cardById(p?.cardId)?.name==='Magnemite').length:0;
    return Math.max(0,printedRetreat+effects.modifierAmount(state,side,slot,'retreatCost',data.cardById)+stadiumCost+aqHeavy+(aqGluey?1:0)-aqMagnet-ex6Dodrio-2*effects.activeSpecialEnergy(state,slot,data.cardById).filter(ref=>ref.cardId==='xy4-112').length+Number(slot.dp2RetreatAdjustment||0)+bw7Jellicent-(bw9Glaceon?2:0));}
  function attackCost(state,side,attack,slot=state.sides[side].active){if(state.format==='classic'&&['mcd22-2','swsh3-11','swsh3-145','swsh3-149','swsh45-6','swsh45sv-SV001','swsh45sv-SV096'].includes(slot?.cardId)&&state.sides[side].sm10SupporterTurns?.['Bird Keeper']===state.turnNumber&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return '';if(state.format==='classic'&&state.sides[side].sm12SolarPowerTurn===state.sides[side].turnCount&&effects.effectiveTypes(state,side,slot,data.cardById).some(t=>t==='Grass'||t==='Fire'))return '';let cost=effects.attackCostOverride(state,side,slot,attack,data.cardById)??attack.cost??'';
    // Some older/imported prints and conditional overrides store costs as a
    // symbol array. Array.toString() inserts commas (e.g. [R,R,C] -> R,R,C),
    // which appear as phantom Energy icons and make legal moves unpayable.
    cost=Array.isArray(cost)?cost.join(''):String(cost);
    // SNAP99 final Whirlpool Dweller: physical Stadium presence, not a switch restriction.
    if(state.format==='classic'&&slot?.cardId==='SNAP99-149'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&![state.stadium,state.snap99SecondStadium].some(st=>st?.cardId==='SNAP99-whirlpool'))cost+='CC';
    if(state.format==='classic'&&slot?.sm11StickyUntil===state.turnNumber)cost+='C';
    const sm11FoeSide=side==='player'?'opponent':'player',sm11Foe=state.sides[sm11FoeSide].active;
    if(state.format==='classic'&&['sv7-130','sm11-106','sm11-224','sm11-244'].includes(sm11Foe?.cardId)&&data.cardById(slot?.cardId)?.stage==='Basic'&&!effects.abilitiesSuppressed(state,sm11FoeSide,sm11Foe,data.cardById))cost+='C';
    if(state.format==='classic'&&state.sides[side].prizes.length>state.sides[sm11FoeSide].prizes.length&&activeToolsOf(state,slot).some(t=>['sm11-201','sm11-252'].includes(t.cardId)))cost=cost.replace('F','');
    if(state.format==='classic'&&slot?.cardId==='sm3-48'&&attack?.name==='Unarmed'&&!state.sides[side].hand.length)cost='';
    if(state.format==='classic'&&['Poliwag','Poliwhirl','Poliwrath'].includes(data.cardById(slot?.cardId)?.name)&&
      pokemonOn(state.sides[side]).some(p=>p.cardId==='xy3-18'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))cost=cost.replace(/C/g,'');
    const sm6Foe=side==='player'?'opponent':'player',sm6Goomy=state.sides[sm6Foe].active;if(state.format==='classic'&&sm6Goomy?.cardId==='sm6-91'&&!effects.abilitiesSuppressed(state,sm6Foe,sm6Goomy,data.cardById))cost+='C';
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='sm9-158'&&!effects.effectiveTypes(state,side,slot,data.cardById).includes('Fairy'))cost+='C';
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='sm8-191'&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Lightning'))cost=cost.replace('L','');
    // Head Ringer is owned by the opponent but increases the holder's cost.
    if(state.format==='classic'&&slot&&activeToolsOf(state,slot).some(r=>r.cardId==='xy4-97'))cost+='C';
    // XY4 Dimension Valley applies to BOTH players, reduces only one printed
    // Colorless symbol, and never removes a required Psychic Energy symbol.
    if(state.format==='classic'&&effects.snap99HasSign(state,1,slot,data.cardById)&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Water'))cost=cost.replace('C','');
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='xy4-93'&&
       data.cardById(slot?.cardId)?.types?.includes('Psychic'))cost=cost.replace('C','');
    if(state.format==='classic'&&slot?.cardId==='bw10-35'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      cost=Array.isArray(cost)?cost.join(''):String(cost);
    if(state.format==='classic'&&slot?.cardId==='sm3-48'&&attack?.name==='Unarmed'&&!state.sides[side].hand.length)cost='';
      const plasmaCount=pokemonOn(state.sides[side==='player'?'opponent':'player']).filter(p=>data.cardById(p.cardId)?.teamPlasma||activeToolsOf(state,p).some(r=>r.cardId==='bw9-104')).length;
      for(let i=0;i<plasmaCount;i++){const at=cost.lastIndexOf('C');if(at<0)break;cost=cost.slice(0,at)+cost.slice(at+1);}
    }
    if(state.format==='classic'&&Number(slot?.hgssGraffitiUntil||0)>=Number(state.turnNumber))cost+='C';
    // Ancient Origins Slowing Beam: one extra Colorless for the defending Pokémon's attacks on its next turn.
    if(state.format==='classic'&&Number(slot?.xy7SlowingBeamUntil||0)>=Number(state.turnNumber))cost+='C';
    if(state.format==='classic'&&slot?.cardId==='pl1-54'&&Object.keys(slot.conditions||{}).length&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return '';
    // SP Energy Gain subtracts exactly one Colorless through the shared Tool modifier.
    if(state.format==='classic'&&slot){
      const downer=['player','opponent'].some(w=>w!==side&&pokemonOn(state.sides[w]).some(p=>p.cardId==='dp2-4'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))&&
        ['Uxie','Mesprit'].every(name=>pokemonOn(state.sides[w]).some(p=>data.cardById(p.cardId)?.name===name)));
      if(downer&&data.cardById(slot.cardId)?.stage==='Basic')cost+='C';
      if(data.cardById(slot.cardId)?.name==='Murkrow'&&attack?.name==='Dark Wing Flaps')cost='';
    }
    if(state.format==='classic'&&slot&&/^(Nidoran ♀|Nidorina|Nidoran ♂|Nidorino|Nidoking)$/.test(data.cardById(slot.cardId)?.name||'')){
      const pheromones=pokemonOn(state.sides[side]).filter(p=>p.cardId==='dp2-31'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)).length;
      for(let i=0;i<pheromones;i++){const index=cost.lastIndexOf('C');if(index<0)break;cost=cost.slice(0,index)+cost.slice(index+1);}
    }
    if(state.format==='classic'&&slot){
      if(slot.cardId==='ex14-94'&&attack&&['Shield Beam','Super Psy Bolt'].includes(attack.name)&&
         !effects.abilitiesSuppressed(state,side,slot,data.cardById)&&
         pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>{
           const mon=data.cardById(p.cardId);return mon?.pokemonEx||mon?.stage==='Stage 2';})){
        const i=cost.lastIndexOf('C');if(i>=0)cost=cost.slice(0,i)+cost.slice(i+1);
      }
      const liquid=['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='ex14-96'&&!effects.abilitiesSuppressed(state,w,p,data.cardById)));
      if(liquid&&data.cardById(slot.cardId)?.pokemonEx)cost+='C';
    }
    if(state.format==='classic'&&['ex11-8','ex11-9'].includes(slot?.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const partner=slot.cardId==='ex11-8'?/^(Latios|Latios ex)(?: δ)?$/:/^(Latias|Latias ex)(?: δ)?$/;
      if(pokemonOn(state.sides[side]).some(p=>p!==slot&&partner.test(data.cardById(p.cardId)?.name||''))&&
         attack.name===(slot.cardId==='ex11-8'?'Extra Crush':'Psychic Force'))cost='LMC';
    }

    if(state.format==='classic'&&['player','opponent'].some(w=>state.sides[w].active?.cardId==='ex5-2'&&!effects.abilitiesSuppressed(state,w,state.sides[w].active,data.cardById))&&['Stage 1','Stage 2'].includes(data.cardById(slot?.cardId)?.stage))cost+='C';
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='SNAPFOUNJA-076'&&data.cardById(slot?.cardId)?.types?.some(t=>t==='Grass'||t==='Psychic')){const i=cost.lastIndexOf('C');if(i>=0)cost=cost.slice(0,i)+cost.slice(i+1);}
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='SNAPFLORIO-120'&&data.cardById(slot.cardId)?.types?.some(t=>t==='Grass'||t==='Colorless')){
      const i=cost.lastIndexOf('C');if(i>=0)cost=cost.slice(0,i)+cost.slice(i+1);
    }
    const typed={G:'Grass',R:'Fire',W:'Water',L:'Lightning',P:'Psychic',F:'Fighting',D:'Darkness',M:'Metal',Y:'Fairy',C:'Colorless'};for(const [symbol,name] of Object.entries(typed)){const typedAmount=Math.floor(effects.modifierAmount(state,side,slot,'attackCost'+name,data.cardById));if(typedAmount>0)cost+=symbol.repeat(typedAmount);let remove=Math.max(0,-typedAmount);for(let i=cost.length-1;i>=0&&remove;i--)if(cost[i]===symbol){cost=cost.slice(0,i)+cost.slice(i+1);remove--;}}const amount=effects.modifierAmount(state,side,slot,'attackCost',data.cardById);if(amount>=0)cost+='C'.repeat(Math.floor(amount));else {let remove=-Math.floor(amount);for(let i=cost.length-1;i>=0&&remove;i--)if(cost[i]==='C'){cost=cost.slice(0,i)+cost.slice(i+1);remove--;}}
    if(state.format==='classic'&&cost.length&&data.cardById(slot?.cardId)?.tera&&activeToolsOf(state,slot).some(r=>['sv7-142','sv8pt5-129'].includes(r.cardId))){
      const options=[...new Set([...cost].map((_,i)=>cost.slice(0,i)+cost.slice(i+1)))],en=effectiveEnergy(state,side,slot);
      const preferred=cost.includes('C')?cost.replace('C',''):options[0];
      return (effects.canPayCost(en,preferred)?preferred:options.find(c=>effects.canPayCost(en,c)))??preferred;
    }return cost;}
  function energyValues(state,side,slot,basic=slot?.energy||{}){const values={};for(const type of Object.keys(basic)){
    const mult=effects.modifierAmount(state,side,slot,'energyMultiplier',data.cardById);
    const meg=state.format==='classic'&&type==='Grass'&&data.cardById(slot?.cardId)?.types?.includes('Grass')&&pokemonOn(state.sides[side]).some(p=>p.cardId==='neo1-11'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)&&!p.conditions?.sleep&&!p.conditions?.confusion&&!p.conditions?.paralysis)?2:1;
    const founja=state.format==='classic'&&activeStadium(state,slot)?.cardId==='SNAPFOUNJA-080'&&data.cardById(slot?.cardId)?.types?.some(t=>t==='Grass'||t==='Darkness')?2:1;
    const factory=state.format==='classic'&&type==='Darkness'&&data.cardById(slot?.cardId)?.name?.includes('Weezing')&&pokemonOn(state.sides[side]).some(p=>p.cardId==='swsh6-96'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))?2:1;
    const serene=state.format==='classic'&&type==='Water'&&pokemonOn(state.sides[side]).filter(p=>data.cardById(p.cardId)?.abilities?.some(a=>a.name==='Serene Beauty')&&!effects.abilitiesSuppressed(state,side,p,data.cardById)).length>=3?2:1;
    const burnBrightly=state.format==='classic'&&type==='Fire'&&pokemonOn(state.sides[side]).some(p=>p.cardId==='pgo-10'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))?2:1;
    values[type]=Math.max(1,Math.max(type==='Grass'?mult||1:1,meg)*founja*factory*serene*burnBrightly);
  }return values;}

  function miraculousWindActive(state){return effects.miraculousWindActive(state,data.cardById);}
  function specialEnergyProvides(ref,slot,state){const attachedPokemon=effects.attachedPokemonEnergyProvider(state,ref,slot,data.cardById);if(attachedPokemon)return attachedPokemon;const sv2=effects.sv2SpecialProvider(state,ref,slot,data.cardById);if(sv2)return sv2;if(state&&!effects.specialEnergyTextActive(state,ref,data.cardById,slot))return {Colorless:1};if(['swsh2-174','swsh2-209'].includes(ref?.cardId)&&slot){const mon=data.cardById(slot.cardId);return {Colorless:mon?.pokemonV||mon?.pokemonGX?1:2};}if(slot&&['dc1-33','dc1-34'].includes(ref?.cardId)&&!String(data.cardById(slot.cardId)?.name||'').startsWith(ref.cardId==='dc1-33'?"Team Aqua's ":"Team Magma's "))return {};if(ref?.provides&&typeof ref.provides==='object')return ref.provides;const card=data.cardById(ref?.cardId),provides=card?.specialEnergy?card.effect?.provides:null;return provides&&typeof provides==='object'?provides:{};}
  function snap99AttackEnergy(state,side,slot){
    const own=effectiveEnergy(state,side,slot);if(state.format!=='classic'||slot?.cardId!=='SNAP99-delta-6'||effects.abilitiesSuppressed(state,side,slot,data.cardById))return own;
    for(const bird of state.sides[side].bench.filter(p=>data.cardById(p.cardId)?.name==='Articuno'))for(const [type,amount] of Object.entries(effectiveEnergy(state,side,bird))){if(Array.isArray(amount))own[type]=[...(own[type]||[]),...amount];else if(Number.isFinite(Number(amount)))own[type]=Number(own[type]||0)+Number(amount);}
    return own;
  }
  // One physical Special Energy contribution, shared by attack totals and retreat.
  // Preserve the full attachment list and live board for conditional providers.
  function accumulateSpecialEnergy(state,side,slot,ref,basic,next,miracleWind){
      if(!effects.specialEnergyTextActive(state,ref,data.cardById,slot)){next.Colorless=Number(next.Colorless||0)+1;return;}
      const team=effects.teamSpecialEnergyProvider(state,ref,slot,data.cardById);
      if(team){
        // Never turn an invalid attachment into a payable unit, even during
        // Miraculous Wind. The global conversion still applies to valid cards.
        if(!Object.keys(team).length)return;
        if(miracleWind){next.Colorless=Number(next.Colorless||0)+1;return;}
        for(const [type,n] of Object.entries(team)){
          if(type==='__sm5UnitCards')(next.__sm5UnitCards||(next.__sm5UnitCards=[])).push(...n);
          else next[type]=Number(next[type]||0)+n;
        }
        return;
      }
      if(['sm10-190','sm10-234'].includes(ref.cardId)&&!['Stage 1','Stage 2','BREAK'].includes(data.cardById(slot?.cardId)?.stage))return;
      if(ref.cardId==='sm6-117'&&!miracleWind){const type=data.cardById(slot?.cardId)?.ultraBeast?'Miracle':'Colorless';next[type]=Number(next[type]||0)+1;return;}
      if(!miracleWind){
        const flexible=effects.flexibleLegacyEnergyProvider(state,ref,slot,data.cardById,side,basic);
        if(flexible){
          for(const [type,n] of Object.entries(flexible)){
            if(type==='__sm5UnitCards'){
              (next.__sm5UnitCards||(next.__sm5UnitCards=[])).push(...n);
              // Retain aggregate display metadata for older consumers; exact
              // payment uses the per-unit list, not the union of types.
              next.__crystalAllowed={...next.__crystalAllowed,...Object.fromEntries(n.flat().map(t=>[t,true]))};
            }else next[type]=Number(next[type]||0)+n;
          }
          return;
        }
      }
      if(ref.cardId==='sm5-136'&&!miracleWind){
        for(const [type,n] of Object.entries(effects.conditionalLegacyEnergyProvider(state,ref,slot,data.cardById,side)))next[type]=Number(next[type]||0)+n;
        return;
      }
      if(ref.cardId==='xy6-97' &&!data.cardById(slot?.cardId)?.types?.includes('Dragon'))return;
      // Crystal Beach: two- or three-unit Special Energy becomes ONE Colorless
      // regardless of the attached Pokemon's Powers or Bodies. Keep the Basic
      // Energy Zone (slot.energy) completely separate.
      if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='ex14-75'&&!miracleWind){
        const printed=specialEnergyProvides(ref,slot,state),units=Object.values(printed).reduce((n,v)=>n+Number(v||0),0),
          doubling=(['sm4-100','sm4-122','pl2-102'].includes(ref.cardId)&&state.sides[side].prizes.length>state.sides[side==='player'?'opponent':'player'].prizes.length||ref.cardId==='ex9-87'||['ex14-88','pop5-4'].includes(ref.cardId)||['ex8-95','ex15-89','pop4-10'].includes(ref.cardId)||
            ref.cardId==='ex13-44'||ref.provides?.Miracle>=2||
            ref.cardId==='ex12-82'&&['ex12-17','ex12-18'].includes(slot?.cardId)&&
              pokemonOn(state.sides[side]).some(p=>p.cardId==='ex12-17'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)));
        if(units>=2||doubling){next.Colorless=Number(next.Colorless||0)+1;return;}
      }
      if(!miracleWind){
        const conditional=effects.conditionalLegacyEnergyProvider(state,ref,slot,data.cardById,side);
        if(conditional){for(const [type,n] of Object.entries(conditional))next[type]=Number(next[type]||0)+n;return;}
      }
      if(ref.cardId==='ex12-82'&&!miracleWind&&['ex12-17','ex12-18'].includes(slot?.cardId)&&
          pokemonOn(state.sides[side]).some(p=>p.cardId==='ex12-17'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))){
        next.Miracle=Number(next.Miracle||0)+2;return;
      }
      // Delta Rainbow works only as rainbow while attached to a delta-species Pokemon.
      if(['ex13-98','ex15-88','pop5-9'].includes(ref.cardId)&&!miracleWind){const delta=!!data.cardById(slot?.cardId)?.deltaSpecies;const t=delta?'Miracle':'Colorless';next[t]=Number(next[t]||0)+1;return;}
      if(['ex1-95','ex12-81'].includes(ref.cardId)&&!miracleWind){next.Miracle=Number(next.Miracle||0)+1;return;}
      for(const [type,n] of Object.entries(miracleWind?{Colorless:1}:specialEnergyProvides(ref,slot,state)))next[type]=Number(next[type]||0)+Number(n||0);
  }
  function accumulateLiveSpecialEnergy(state,side,slot,ref,basic,next,miracleWind,chlorophyll){
    if(!chlorophyll||miracleWind||!effects.specialEnergyTextActive(state,ref,data.cardById,slot))return accumulateSpecialEnergy(state,side,slot,ref,basic,next,miracleWind);
    const one={};accumulateSpecialEnergy(state,side,slot,ref,basic,one,miracleWind);
    const units=effects.totalEnergy(one);
    if(units>0&&Number(one.Colorless||0)===units){next.Grass=Number(next.Grass||0)+units;return;}
    for(const [type,n] of Object.entries(one)){
      if(type==='__sm5UnitCards')(next[type]||(next[type]=[])).push(...n);
      else if(type==='__crystalAllowed')next[type]={...next[type],...n};
      else next[type]=Number(next[type]||0)+Number(n||0);
    }
  }
  function liveSpecialEnergySupply(state,side,slot,ref){
    const next={};
    accumulateLiveSpecialEnergy(state,side,slot,ref,effects.projectedBasicEnergy(state,side,slot,data.cardById),next,miraculousWindActive(state),effects.chlorophyllActive(state,side,slot,data.cardById));
    const transformed=effects.wholeEnergyType(state,side,slot,data.cardById);
    if(transformed){const n=effects.totalEnergy(next);return n>0?{[transformed]:n}:{};}
    const view=effects.ionCoatingActive(state,slot)?effects.ionCoatingSupply(next):next;
    return Object.fromEntries(Object.entries(view).filter(([type])=>!type.startsWith('__')));
  }
  function effectiveEnergy(state,side,slot){const basic=effects.projectedBasicEnergy(state,side,slot,data.cardById),next={...basic},values=energyValues(state,side,slot,basic);for(const [type,n] of Object.entries(next))next[type]=Number(n||0)*Number(values[type]||1);const miracleWind=miraculousWindActive(state);
    // Expedition Burning Energy converts ONLY Basic Energy for this turn.
    // Keep the card's special Energy units unchanged.
    if(slot?.expeditionBasicFireUntil===state.turnNumber){
      let basic=0;for(const [type,n] of Object.entries(next)){basic+=Number(n||0);delete next[type];}
      next.Fire=basic;
    }
    if(state.format==='classic'&&slot&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      if(['ecard3-31','ecard3-H29'].includes(slot.cardId)){
        let n=0;for(const [type,amount] of Object.entries(next)){if(type.startsWith('__'))continue;n+=Number(amount||0);delete next[type];}next.Metal=Number(next.Metal||0)+n;
      }else if(slot.cardId==='ecard3-51'){
        let n=0;for(const [type,amount] of Object.entries(basic)){if(type.startsWith('__'))continue;n+=Number(amount||0);delete next[type];}next.Miracle=Number(next.Miracle||0)+n;
      }
    }
    // Next Destinies Gardevoir: only Basic Psychic Energy on friendly Psychic
    // Pokemon doubles; does not duplicate physical Energy cards or Prism.
    if(state.format==='classic'&&data.cardById(slot?.cardId)?.types?.includes('Psychic')&&
      pokemonOn(state.sides[side]).some(p=>p.cardId==='bw4-57'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))
      next.Psychic=Number(next.Psychic||0)+Number(basic.Psychic||0);
    const chlorophyll=effects.chlorophyllActive(state,side,slot,data.cardById);
    for(const ref of slot?.specialEnergy||[])accumulateLiveSpecialEnergy(state,side,slot,ref,basic,next,miracleWind,chlorophyll);
    const transformed=effects.wholeEnergyType(state,side,slot,data.cardById);
    if(transformed)return {[transformed]:effects.totalEnergy(next)};
    const ion=effects.ionCoatingActive(state,slot),view=ion?effects.ionCoatingSupply(next):next;
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='ex11-94'&&data.cardById(slot?.cardId)?.deltaSpecies){
      // Each Basic Energy retains its physical unit and its choice of type.
      view.__towerBasics=ion?effects.ionCoatingSupply(basic):{...basic};
    }
    return view;
  }
  function retreatBasicValues(state,side,slot,basic=slot?.energy||{}){
    const values=energyValues(state,side,slot,basic);
    if(state.format==='classic'&&Number(basic.Psychic)>0&&data.cardById(slot?.cardId)?.types?.includes('Psychic')&&pokemonOn(state.sides[side]).some(p=>p.cardId==='bw4-57'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))values.Psychic=Number(values.Psychic||1)+1;
    return values;
  }
  function spendRetreatEnergy(state,side,slot,cost){
    let remaining=Math.max(0,Number(cost||0)),generated={...(slot.energy||{})},special=(slot.specialEnergy||[]).slice(),discardSpecial=[];
    const paySpecial=()=>{
      const kept=[];
      for(const ref of special){
        const value=remaining>0?effects.totalEnergy(liveSpecialEnergySupply(state,side,slot,ref)):0;
        if(remaining>0&&value>0){discardSpecial.push(ref);remaining-=value;}else kept.push(ref);
      }
      special=kept;
    };
    // Plan converted payments without mutating attachments while a retreat
    // recovery choice is pending. Commit the original units only on resolution.
    const units=state.format==='classic'&&(effects.ionCoatingActive(state,slot)||Object.values(state.sides).some(b=>b.neoEnergyConversions?.length))?effects.neoBasicUnits(state,slot,data.cardById):[];
    if(units.some(u=>u.conversion||u.type!==u.originalType)){
      const projected=effects.projectedBasicEnergy(state,side,slot,data.cardById),values=retreatBasicValues(state,side,slot,projected),conversionPayments=[];
      const types=Object.keys(projected).sort((a,b)=>Number(values[b]||1)-Number(values[a]||1)||Number(projected[b]||0)-Number(projected[a]||0));
      for(const type of types)for(const unit of units.filter(u=>u.type===type)){
        if(remaining<=0)break;
        generated[unit.originalType]--;remaining=Math.max(0,remaining-Number(values[type]||1));
        if(unit.conversion)conversionPayments.push({sourceUid:unit.conversion.sourceUid,targetUid:unit.conversion.targetUid,turn:unit.conversion.turn});
      }
      paySpecial();
      return remaining<=0?{energy:generated,specialEnergy:special,discardSpecial,conversionPayments}:null;
    }
    const values=retreatBasicValues(state,side,slot),basicTotal=Object.entries(generated).reduce((sum,[type,n])=>sum+Number(n||0)*Number(values[type]||1),0);
    if(basicTotal>=remaining){const paid=effects.spendGenericEnergyWithValue(generated,remaining,values);return paid?{energy:paid,specialEnergy:special,discardSpecial}:null;}
    remaining-=basicTotal;generated={};
    paySpecial();
    return remaining<=0?{energy:generated,specialEnergy:special,discardSpecial}:null;
  }
  // Manual retreat payments are a reservation, not a sequence of discards.
  // Value every physical card against the same pre-payment board, including
  // conditional Special Energy and dormant Basic conversion records.
  function retreatPhysicalCards(state,side,slot){
    const units=effects.neoBasicUnits(state,slot,data.cardById),projected=effects.projectedBasicEnergy(state,side,slot,data.cardById),values=retreatBasicValues(state,side,slot,projected);
    const ids={Grass:'base1-99',Fire:'base1-98',Water:'base1-102',Lightning:'base1-100',Psychic:'base1-101',Fighting:'base1-97',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy12-99'};
    const basic=units.map((unit,i)=>{
      const r=unit.conversion,conversion=r?{sourceUid:r.sourceUid,targetUid:r.targetUid,turn:r.turn}:null;
      return {key:'basic:'+i,originalType:unit.originalType,type:unit.type,conversion,value:Number(values[unit.type]||1),cardId:ids[unit.originalType],label:unit.originalType+' Energy'+(unit.type!==unit.originalType?' (provides '+unit.type+')':r?' (converted unit)':'')};
    });
    const special=(slot.specialEnergy||[]).map((ref,i)=>({key:'special:'+ref.uid,uid:ref.uid,cardId:ref.cardId,value:effects.totalEnergy(liveSpecialEnergySupply(state,side,slot,ref)),label:(data.cardById(ref.cardId)?.name||'Special Energy')+' (attached card '+(i+1)+')'}));
    return [...basic,...special].filter(p=>p.value>0);
  }
  // A sufficient payment must not contain any wholly unnecessary card. Use
  // bounded sum/minimum DP to rule out selections with no legal completion.
  function retreatCanComplete(cards,selected,cost){
    const total=selected.reduce((n,p)=>n+p.value,0),min=Math.min(Infinity,...selected.map(p=>p.value));
    if(total>=cost)return total-min<cost;
    let sums=new Map([[total,new Set([min])]]);
    for(const card of cards){const next=new Map([...sums].map(([n,mins])=>[n,new Set(mins)]));
      for(const [sum,mins] of sums)for(const m of mins){const n=sum+card.value,small=Math.min(m,card.value);if(n>=cost){if(n-small<cost)return true;continue;}
        if(!next.has(n))next.set(n,new Set());next.get(n).add(small);
      }sums=next;
    }return false;
  }
  function retreatManualSnapshot(state,side,action){
    const s=state.sides[side],slot=s.active,bench=benchSlotAt(s,action.benchIndex);if(!slot||!bench)return null;
    const balloon=state.format==='classic'?activeToolsOf(state,slot).find(ref=>['neo3-60','ex3-82','ex8-84'].includes(ref.cardId)):null;
    const cost=balloon?0:retreatCost(state,side),cards=retreatPhysicalCards(state,side,slot);
    return {cost,cards,sourceUid:slot.uid,targetUid:bench.uid,turn:state.turnNumber};
  }
  function retreatManualChoice(state,side,action,snapshot,keys=[]){
    const selected=keys.map(k=>snapshot.cards.find(p=>p.key===k)),remaining=snapshot.cards.filter(p=>!keys.includes(p.key)),total=selected.reduce((n,p)=>n+p.value,0),seen=new Set();
    const opts=remaining.filter(p=>{
      const signature=p.uid?p.key:JSON.stringify([p.originalType,p.type,p.conversion,p.value]);if(seen.has(signature))return false;seen.add(signature);
      return retreatCanComplete(remaining.filter(q=>q.key!==p.key),[...selected,p],snapshot.cost);
    });
    beginEffectChoice(state,side,state.sides[side].active,{kind:'option',side:'self',special:'manualRetreatPayment',optional:true,retreatAction:action,retreatSnapshot:snapshot,retreatKeys:keys,opts,optionCardIds:opts.map(p=>p.cardId),options:opts.map(p=>p.label+' — pays '+p.value+' Energy'),prompt:'Retreat payment: '+total+'/'+snapshot.cost+' Energy — choose a card or cancel'});
  }
  function retreatSelectedPayment(state,side,slot,snapshot,keys){
    const current=retreatPhysicalCards(state,side,slot),selected=keys.map(k=>current.find(p=>p.key===k));
    if(new Set(keys).size!==keys.length||selected.some(p=>!p)||JSON.stringify(current)!==JSON.stringify(snapshot.cards)||!retreatCanComplete([],selected,snapshot.cost))return null;
    const energy={...slot.energy},discardSpecial=[],conversionPayments=[];
    for(const p of selected){if(p.uid)discardSpecial.push(slot.specialEnergy.find(r=>r.uid===p.uid));else{energy[p.originalType]--;if(p.conversion)conversionPayments.push(p.conversion);}}
    return {energy,specialEnergy:(slot.specialEnergy||[]).filter(r=>!discardSpecial.includes(r)),discardSpecial,conversionPayments};
  }
  // Automatic payment remains the compatibility path for CPU/search callers.
  // This pure preview also supplies a suggested plan to the live player UI.
  function retreatPaymentPreview(state,side){
    // Existing cost modifiers cache temporary adjustments on the slot.
    // Run that calculation on a detached snapshot for a pure UI preview.
    state=cloneState(state);
    const slot=state.sides[side]?.active;if(!slot)return null;
    const balloon=state.format==='classic'?activeToolsOf(state,slot).find(ref=>['neo3-60','ex3-82','ex8-84'].includes(ref.cardId)):null;
    const cost=balloon?0:retreatCost(state,side),paid=spendRetreatEnergy(state,side,slot,cost);if(!paid)return null;
    return {cost,basic:Object.entries(slot.energy||{}).map(([type,n])=>({type,count:Number(n||0)-Number(paid.energy[type]||0)})).filter(r=>r.count>0),special:paid.discardSpecial.map(r=>({cardId:r.cardId,uid:r.uid})),balloon:balloon?.cardId||null};
  }
  function abilitiesFor(card,slot,state){
    const who=['player','opponent'].find(w=>state?.sides?.[w]?.active?.uid===slot?.uid);
    const fossilCopy=effects.fossilDittoCopy(state,who,slot,data.cardById);
    const copied=fossilCopy||(slot?.cardId==='SNAP99-132'&&slot.snap99TransformCard?data.cardById(slot.snap99TransformCard):null);
    const printed=copied||card;
    const own=[...(printed?.abilities?.length?printed.abilities:Array.isArray(printed?.ability)?printed.ability:[printed?.ability]).filter(Boolean),...(fossilCopy?card?.abilities||[]:[])];
    if(card?.pokemonV&&activeToolsOf(state,slot).some(ref=>ref.cardId==='swsh12-156'))own.push({name:'Star Alchemy',type:'activated',oncePerTurn:true,vstarPower:true,printedPowerType:'tool',disabledByStatus:false,effect:{type:'searchChosen',amount:1,filter:{}}});
    if(card?.pokemonV&&activeToolsOf(state,slot).some(ref=>ref.cardId==='swsh12pt5-143'))own.push({name:'Star Order',type:'activated',oncePerTurn:true,vstarPower:true,printedPowerType:'tool',disabledByStatus:false,effect:{type:'sm7Rule',rule:'czStarOrder'}});
    // An attached Call Energy is a usable Active-Pokémon action, not a
    // Pokémon Poké-Power or another Energy Zone attachment.
    if(activeToolsOf(state,slot).some(ref=>ref.cardId==='dp7-83'))own.push({name:'Energy Link',type:'activated',oncePerTurn:false,printedPowerType:'tool',disabledByStatus:false,effect:{type:'neoRule',rule:'dp7:83:energyLink'}});
    if(effects.activeSpecialEnergy(state,slot,data.cardById).some(ref=>ref.cardId==='dp5-92'))own.push({name:'Call Energy',type:'activated',activeOnly:true,printedPowerType:'energy',disabledByStatus:false,effect:{type:'neoRule',rule:'dp5:92:callEnergy'}});
    if(!(card?.isLevelX||card?.breakEvolution)||!slot||slot.stack?.length<2)return own;
    // Same previous-card inheritance for LV.X and BREAK; only play timing differs.
    const previous=data.cardById(slot.stack[slot.stack.length-2]);
    return [...own,...(previous?.abilities?.length?previous.abilities:[])];
  }
  function pl1PowerBlocked(state,side,slot,ability){
    if(state.format!=='classic'||ability?.printedPowerType!=='power')return false;
    if(Number(slot?.pl1PowerLockedUntil||0)>=state.turnNumber)return true;
    if(Number(slot?.damage||0)>0&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='pl1-1'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return true;
    return false;
  }
  function abilityBlockedByStatus(ability,slot){if(!ability?.disabledByStatus||!slot)return false;const c=slot.conditions||{};
    // Expedition's printed Poké-Powers are disabled by ANY Special Condition,
    // including Poison and Burn; many later card texts only name three.
    return !!(c.sleep||c.confusion||c.paralysis||((ability.expeditionSpecialCondition||ability.allSpecialConditions)&&(c.poison||c.burn)));}
  function trainerType(card){const type=card.trainerType||card.subtype||'Item';return type==='Pokémon Tool'?'Tool':type;}
  function shiftySubstitutionActive(state,side){
    const foe=side==='player'?'opponent':'player',p=state.sides[foe]?.active;
    return state.format==='classic'&&p?.cardId==='swsh4-12'&&data.cardById(p.cardId)?.battleEnabled&&!effects.abilitiesSuppressed(state,foe,p,data.cardById);
  }
  // Replace the printed effect for legality as well as resolution. Use an
  // ephemeral descriptor so old card-specific costs do not leak through.
  const shiftyDraw={type:'draw',amount:3};
  function rareCandyMatches(stage2,basic){
    if(!stage2||stage2.kind!=='pokemon'||stage2.stage!=='Stage 2'||!basic||basic.kind!=='pokemon'||basic.stage!=='Basic')return false;
    return data.CARDS.some(stage1=>stage1?.kind==='pokemon'&&classicCardName(stage1.name)===classicCardName(stage2.evolvesFrom)&&classicCardName(stage1.evolvesFrom)===classicCardName(basic.name));
  }
  function effectChoices(effect,ctx){return effects.supportsEffect(effect)?effects.choicesForEffect(effect,ctx):[];}

  function energyCostLabel(cost){const names={...effects.ENERGY_CODE,C:'Colourless'},counts={};const symbols=Array.isArray(cost)?cost.join(''):String(cost||'');for(const c of symbols)counts[c]=(counts[c]||0)+1;return Object.entries(counts).map(([c,n])=>`${n} ${names[c]||c}`).join(' + ')||'No Energy';}
  function attackHasRandom(effect){if(!effect||typeof effect!=='object')return false;if(effect.swsh4CoinCopy||['coinFlip','coinDamage','coinUntilTails','snap99LostBubble'].includes(effect.type))return true;if(Array.isArray(effect.effects)&&effect.effects.some(attackHasRandom))return true;return ['heads','tails','effect'].some(key=>attackHasRandom(effect[key]));}
  // Printed Bench attacks are sourced by stable UID, never by a simulated switch.
  function benchAttackOptions(state,side){
    if(state?.format!=='classic')return [];
    return (state.sides[side]?.bench||[]).flatMap(slot=>(data.cardById(slot.cardId)?.attacks||[]).flatMap((attack,attackIndex)=>attack.effect?.benchAllowed?[{cardId:slot.cardId,attackIndex,attack,sourceUid:slot.uid}]:[]));
  }
  function attackSource(state,side,action){return action?.sourceUid?findSlotByUid(state,side,action.sourceUid):state?.sides?.[side]?.active;}
  function attackOptions(state,side){
    const slot=state?.sides?.[side]?.active,current=data.cardById(slot?.cardId);if(!slot||!current)return[];
    const fossilCopy=effects.fossilDittoCopy(state,side,slot,data.cardById);
    const printed=fossilCopy||(slot.cardId==='SNAP99-132'&&slot.snap99TransformCard?data.cardById(slot.snap99TransformCard)||current:current);
    const out=(printed.attacks||[]).map((attack,attackIndex)=>({cardId:printed.id,attackIndex,attack,previous:false,borrowed:printed!==current}));
    if(effects.isFossilDitto(slot))return out;
    if(state.format==='classic'&&current.id==='neo3-26'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!['sleep','confusion','paralysis'].some(k=>slot.conditions?.[k])){const c=data.cardById(state.sides[side==='player'?'opponent':'player'].active?.cardId);if(c?.battleEnabled&&c.id!==current.id)for(const [attackIndex,attack] of (c.attacks||[]).entries())out.push({cardId:c.id,attackIndex,attack,borrowed:true});}
    if(state.format==='classic'&&['dp6-27','xyp-XY40'].includes(current.id)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){const other=data.cardById(state.sides[side==='player'?'opponent':'player'].active?.cardId);if(other&&other.id!==current.id)for(const [attackIndex,attack] of (other.attacks||[]).entries())out.push({cardId:other.id,attackIndex,attack,borrowed:true});}
    if(state.format==='classic'&&(current.reprintOf||current.id)==='pl4-94'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const p of pokemonOn(state.sides[side])){const c=data.cardById(p.cardId);if(p===slot||c?.name!=='Arceus'||!c.battleEnabled)continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){const key=c.id+':'+attackIndex;if(seen.has(key))continue;seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});}}
    }
    if(state.format==='classic'&&(current.reprintOf||current.id)==='swsh12pt5-107'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set();for(const ref of state.sides[side].discard||[]){const c=data.cardById(ref.cardId);
        if(!c?.battleEnabled||!effects.matchesFilter(c,{kind:'pokemon',stage:'Basic',hasRuleBox:false}))continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){const key=c.id+':'+attackIndex;if(seen.has(key))continue;seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});}}
    }
    // SM3 Marshadow-GX Shadow Hunt: borrow only Basic Pokémon attacks from our
    // actual physical discard (not Energy Zone). Printed Energy costs and the
    // once-per-game GX restriction still apply to borrowed attacks.
    if(state.format==='classic'&&['sm3-80','sm3-137','sm3-156'].includes(current.reprintOf||current.id)&&
       !effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const ref of state.sides[side].discard||[]){
        const c=data.cardById(ref.cardId);if(c?.kind!=='pokemon'||c.stage!=='Basic'||!c.battleEnabled)continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){
          const key=c.id+':'+attackIndex;if(seen.has(key))continue;seen.add(key);
          out.push({cardId:c.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    // SM11 Z-Crystals grant their printed GX attack only to a holder with the matching printed attack.
    if(state.format==='classic')for(const ref of activeToolsOf(state,slot)){
      const required=ref.cardId==='sm11-195'?'Air Slash':ref.cardId==='sm11-203'?'Tackle':ref.cardId==='sm12-190'?'Dragon Claw':null,c=data.cardById(ref.cardId);
      if(required&&c?.battleEnabled&&current.attacks?.some(a=>a.name===required))for(const [attackIndex,attack] of (c.attacks||[]).entries())out.push({cardId:c.id,attackIndex,attack,borrowed:true});
    }
    // SM11 Perfection: borrow printed attacks of friendly Benched or discarded EX/GX.
    if(state.format==='classic'&&['sm11-71','sm11-222','sm11-242'].includes(data.cardById(slot.cardId)?.reprintOf||slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const ref of [...state.sides[side].bench,...state.sides[side].discard]){const c=data.cardById(ref.cardId);if(!c?.battleEnabled||!effects.matchesFilter(c,{isExOrGX:true}))continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){const key=c.id+':'+attackIndex;if(seen.has(key))continue;seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});}}
    }
    // Triumphant Mew Prime Lost Link borrows printed attacks of Pokémon in
    // either player's Lost Zone, never cards still in discard/deck/hand.
    if(state.format==='classic'&&current.id==='hgss4-97'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const which of ['player','opponent'])for(const ref of state.sides[which].lostZone||[]){
        const mon=data.cardById(ref.cardId);if(mon?.kind!=='pokemon'||!mon.battleEnabled)continue;
        for(const [attackIndex,attack] of (mon.attacks||[]).entries()){
          const key=mon.id+':'+attackIndex;if(seen.has(key))continue;
          seen.add(key);out.push({cardId:mon.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    // Fates Collide Mew: Memories of Dawn borrows every friendly Basic
    // Pokémon's printed attacks, retaining each copied attack's own Energy cost.
    if(state.format==='classic'&&(current.id==='xy10-29'||['me55-66','me55-152','me55-158'].includes(current.id))&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const p of pokemonOn(state.sides[side])){
        const c=data.cardById(p.cardId);
        if(!c?.battleEnabled||p===slot||(current.id==='xy10-29'?c.stage!=='Basic':!state.sides[side].bench.includes(p)))continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){
          const key=c.id+':'+attackIndex;if(seen.has(key))continue;
          seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    // Undaunted Espeon Prime Evolution Memories borrows the attacks from
    // each Eevee evolution in play (excluding other Espeon Prime copies).
    if(state.format==='classic'&&current.id==='hgss3-81'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const p of pokemonOn(state.sides[side])){
        const c=data.cardById(p.cardId);
        if(!c?.battleEnabled||c.evolvesFrom!=='Eevee'||c.id===current.id)continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){
          const key=c.id+':'+attackIndex;if(seen.has(key))continue;
          seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    if((current.isLevelX||current.breakEvolution)&&slot.stack?.length>=2){
      const prior=data.cardById(slot.stack[slot.stack.length-2]);
      const expected=current.isLevelX?current.levelUpFrom:current.evolvesFrom;
      if(prior&&classicEvolutionMatches(prior.name,expected))for(const [attackIndex,attack] of (prior.attacks||[]).entries())out.push({cardId:prior.id,attackIndex,attack,previous:true});
    }
    if(!current.isLevelX&&!current.breakEvolution&&effects.canUsePreviousEvolutionAttacks?.(state,side,slot,data.cardById))for(const cardId of (slot.stack||[]).slice(0,-1)){const card=data.cardById(cardId);for(const [attackIndex,attack] of (card?.attacks||[]).entries())out.push({cardId,attackIndex,attack,previous:true});}
    if(state.format==='classic'&&current.id==='dp2-26'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))for(const cardId of (slot.stack||[]).slice(0,-1)){
      const card=data.cardById(cardId);if(card?.name!=='Magikarp')continue;
      for(const [attackIndex,attack] of (card.attacks||[]).entries())out.push({cardId,attackIndex,attack,previous:true});
    }
    if(state.format==='classic'&&current.id==='dp4-91'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who])){
        const c=data.cardById(p.cardId);if(!/^Unown(?: \[|$)/.test(c?.name||'')||!c.battleEnabled)continue;
        for(const [attackIndex,attack] of (c.attacks||[]).entries()){const key=c.id+':'+attackIndex;if(!seen.has(key)){seen.add(key);out.push({cardId:c.id,attackIndex,attack,borrowed:true});}}
      }
    }
    if(state.format==='classic'&&current.name==='Murkrow'){
      const sources=pokemonOn(state.sides[side]).filter(p=>p.cardId==='dp2-10'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)&&!p.conditions?.sleep&&!p.conditions?.paralysis&&!p.conditions?.confusion);
      for(const source of sources)for(const [attackIndex,attack] of (data.cardById(source.cardId)?.attacks||[]).entries()){
        const provides=effectiveEnergy(state,side,source);
        if(effects.canPayCost(provides,attack.cost||''))out.push({cardId:source.cardId,attackIndex,attack,borrowed:true,dp2DarkGenes:true});
      }
    }
    // Dragons Exalted Mew-EX Versatile: borrowed attacks of ANY Pokemon in
    // play, with energy costs paid by Mew rather than the source card.
    if(state.format==='classic'&&['bw6-46','bw6-120','bw11-RC24','xyp-XY126'].includes(current.id)&&
       !effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who])){
        const card=data.cardById(p.cardId);if(!card?.battleEnabled||card.id===current.id)continue;
        for(const [attackIndex,attack] of (card.attacks||[]).entries()){
          const k=card.id+':'+attackIndex;if(seen.has(k))continue;seen.add(k);
          out.push({cardId:card.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    if(state.format==='classic'&&(current.reprintOf||current.id)==='ex12-88'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const which of ['player','opponent'])for(const p of [state.sides[which].active,...state.sides[which].bench].filter(Boolean)){
        const other=data.cardById(p.cardId);if(!other?.battleEnabled||(other.reprintOf||other.id)==='ex12-88')continue;
        for(const [attackIndex,attack] of (other.attacks||[]).entries()){
          if(seen.has(other.id+':'+attackIndex))continue;seen.add(other.id+':'+attackIndex);
          out.push({cardId:other.id,attackIndex,attack,borrowed:true});
        }
      }
    }
    if(state.format==='classic'&&activeStadium(state,slot)?.cardId==='ex13-87'&&current.deltaSpecies){
      const lake=data.cardById('ex13-87');for(const [attackIndex,attack] of (lake?.attacks||[]).entries())out.push({cardId:lake.id,attackIndex,attack,stadiumAttack:true});
    }
    if(state.format==='classic'&&current.id==='ex13-19'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
      const seen=new Set(out.map(e=>e.cardId+':'+e.attackIndex));for(const p of [state.sides[side].active,...state.sides[side].bench].filter(Boolean)){
        const c=data.cardById(p.cardId);if(!['Oddish','Gloom','Vileplume','Vileplume ex','Bellossom'].includes(c?.name))continue;
        for(const [i,a] of (c?.attacks||[]).entries())if(!seen.has(c.id+':'+i)){seen.add(c.id+':'+i);out.push({cardId:c.id,attackIndex:i,attack:a,borrowed:true});}
      }
    }
    if(current.id==='gym2-16'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!(slot.conditions?.sleep||slot.conditions?.confusion||slot.conditions?.paralysis)){
      const seen=new Set(out.map(x=>x.cardId+':'+x.attackIndex));
      for(const p of [state.sides[side].active,...state.sides[side].bench].filter(Boolean)){
        if(!data.cardById(p.cardId)?.types?.includes('Psychic'))continue;
        const c=data.cardById(p.cardId);for(const [attackIndex,attack] of (c.attacks||[]).entries())if(!seen.has(c.id+':'+attackIndex)){seen.add(c.id+':'+attackIndex);out.push({cardId:c.id,attackIndex,attack,previous:false,borrowed:true});}
      }
    }
    if(state.format==='classic'){
      // Expedition Alakazam's Psymimic replaces a normal attack. It copies the
      // opponent's printed attack and cost; damage is still dealt as Alakazam.
      if(['ecard1-1','ecard1-33'].includes(current.id)&&
         !effects.abilitiesSuppressed(state,side,slot,data.cardById)&&
         !(['sleep','paralysis','confusion','poison','burn'].some(x=>slot.conditions?.[x]))&&
         !Number(slot.neoDestinyPowerLockUntil>=state.turnNumber)){
        const foe=state.sides[side==='player'?'opponent':'player'],seen=new Set(out.map(e=>e.cardId+':'+e.attackIndex));
        for(const opponent of [foe.active,...foe.bench].filter(Boolean)){
          const card=data.cardById(opponent.cardId);if(!card?.battleEnabled)continue;
          for(const [attackIndex,attack] of (card.attacks||[]).entries()){
            const key=card.id+':'+attackIndex;if(seen.has(key))continue;seen.add(key);
            out.push({cardId:card.id,attackIndex,attack,psymimic:true});
          }
        }
      }
      // Rocket's Tricky Gym grants Feint Attack to Dark and Rocket's Pokémon only.
      if(activeStadium(state,slot)?.cardId==='ex7-90'&&/^(Dark |Rocket's )/.test(current.name||'')){
        const stadium=data.cardById('ex7-90');for(const [attackIndex,attack] of (stadium.attacks||[]).entries())out.push({cardId:stadium.id,attackIndex,attack,stadiumAttack:true});
      }
      // Technical Machines grant a temporary attack, not a new Pokémon identity.
      for(const ref of toolsOf(slot)){
        const tool=data.cardById(ref.cardId);if(['dc1-23','dc1-24'].includes(tool?.id)){if(activeToolsOf(state,slot).includes(ref)&&String(current.name||'').startsWith(tool.id==='dc1-23'?"Team Aqua's ":"Team Magma's "))for(const [attackIndex,attack] of (tool.attacks||[]).entries())out.push({cardId:tool.id,attackIndex,attack});continue;}if(tool?.id==='me6-100'){if(activeToolsOf(state,slot).includes(ref))for(const [attackIndex,attack] of (tool.attacks||[]).entries())out.push({cardId:tool.id,attackIndex,attack});continue;}if(tool?.id==='me3-70'){if(current.name==='Mega Zygarde ex'&&activeToolsOf(state,slot).includes(ref))for(const [attackIndex,attack] of (tool.attacks||[]).entries())out.push({cardId:tool.id,attackIndex,attack,technicalMachine:true});continue;}if(tool?.id==='swsh12-154'){if(current.pokemonV&&activeToolsOf(state,slot).includes(ref))for(const [attackIndex,attack] of (tool.attacks||[]).entries())out.push({cardId:tool.id,attackIndex,attack,technicalMachine:true});continue;}if(['swsh5-131','swsh5-133','swsh6-151','swsh6-154','swsh7-158','swsh7-153'].includes(tool?.id)){if(!activeToolsOf(state,slot).includes(ref)||!(['swsh5-131','swsh6-151','swsh7-153'].includes(tool.id)?current.rapidStrike:current.singleStrike))continue;for(const [attackIndex,attack] of (tool.attacks||[]).entries())out.push({cardId:tool.id,attackIndex,attack,scrollAttack:true});continue;}if(!tool?.technicalMachine&&tool?.id!=='xy10-108')continue;if((/^sv4-17[6-9]$/.test(tool.id)||tool.id==='sv8-188')&&!activeToolsOf(state,slot).includes(ref))continue;
        if(tool.id==='xy10-108'&&!['xy10-54','xy10-54a','xyp-XY151'].includes(current.id))continue;
        // G Booster/G Scope attacks belong exclusively to Genesect-EX.
        if(['bw10-92','bw10-93'].includes(tool.id)&&current.name!=='Genesect-EX')continue;
        for(const [attackIndex,attack] of (tool.attacks||[]).entries())
          out.push({cardId:tool.id,attackIndex,attack,technicalMachine:true});
      }
    }
    return out;
  }
  function attackDamagePreview(state,side,attackIndex,attackCardId,includeAlteredCreation=true,sourceUid){
    const source=attackSource(state,side,{sourceUid}),attack=data.cardById(attackCardId||source?.cardId)?.attacks?.[attackIndex];
    if(!source||!attack)return {damage:0,text:'0',variable:false};
    if(attack.effect?.rule==='wpBurningFire'){const n=pokemonOn(state.sides[side]).reduce((n,p)=>n+Number(p.energy?.Fire||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Fire',p,data.cardById,state)).length,0);return {damage:10+10*n,text:n?'10–'+(10+10*n):'10',variable:n>0};}
    if(attack.effect?.rule==='me2InfernoX'){const n=pokemonOn(state.sides[side]).reduce((n,p)=>n+Number(p.energy?.Fire||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Fire',p,data.cardById,state)).length,0);return {damage:90*n,text:n?'0–'+90*n:'0',variable:n>0};}
    if(attack.effect?.rule==='swsh6MaxLance'&&attack.name==='Garland Ray'){const n=Math.min(2,Object.values(source.energy||{}).reduce((a,b)=>a+Number(b||0),0)+(source.specialEnergy||[]).length);return {damage:120*n,text:n?'0–'+120*n:'0',variable:n>0};}
    if(attack.effect?.rule==='sv10LavaBurst'){const n=Math.min(5,Number(source.energy?.Fire||0)+(source.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Fire',source,data.cardById,state)).length);return {damage:70*n,text:n?'0–'+70*n:'0',variable:n>0};}
    if(attack.effect?.rule==='sv10CrescendoWave'){const en=effectiveEnergy(state,side,source),base=30*(Number(en.Water||0)+Number(en.Miracle||0)+Number(en.Rainbow||0)+(en.__sm5UnitCards||[]).filter(t=>t.includes('Water')).length),n=state.sides[side].hand.filter(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Water').length;return {damage:base+30*n,text:n?base+'–'+(base+30*n):String(base),variable:n>0};}
    if(attack.effect?.rule==='sv10ErasureBall'){const n=Math.min(2,state.sides[side].bench.reduce((n,p)=>n+Object.values(p.energy||{}).reduce((a,b)=>a+Number(b||0),0)+(p.specialEnergy||[]).length,0));return {damage:160,text:n?'160–'+(160+60*n):'160',variable:n>0};}
    if(attack.effect?.rule==='sv8pt5FlashingSpear'){const n=Math.min(2,state.sides[side].bench.reduce((n,p)=>n+Object.values(p.energy||{}).reduce((a,b)=>a+Number(b||0),0),0));return {damage:60,text:n?'60–'+(60+90*n):'60',variable:n>0};}
    if(attack.effect?.rule==='sv6SpillTea'){const n=Math.min(3,pokemonOn(state.sides[side]).reduce((n,p)=>n+Number(p.energy?.Grass||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Grass',p,data.cardById,state)).length,0));return {damage:0,text:n?'0–'+70*n:'0',variable:n>0};}
    if(attack.effect?.rule==='sv5TricolorPump'){const n=Math.min(3,state.sides[side].hand.filter(r=>data.cardById(r.cardId)?.kind==='energy').length);return {damage:0,text:n?'0–'+60*n:'0',variable:n>0};}
    if(attack.effect?.rule==='sv5CrossBreaker'||attack.effect?.rule==='sv5BellowingThunder'){const metal=attack.effect.rule==='sv5CrossBreaker',board=state.sides[side],n=metal?Math.min(2,Number(board.active?.energy?.Metal||0)+(board.active?.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Metal',board.active,data.cardById,state)).length):pokemonOn(board).reduce((n,p)=>n+Object.values(p.energy||{}).reduce((a,b)=>a+Number(b||0),0),0);return {damage:0,text:n?'0–'+(metal?120:70)*n:'0',variable:n>0};}
    if(attack.effect?.rule==='sv4MagmaPurge'){const n=Math.min(4,pokemonOn(state.sides[side]).reduce((n,p)=>n+Object.values(p.energy||{}).reduce((a,b)=>a+Number(b||0),0)+(p.specialEnergy||[]).length,0));return {damage:0,text:n?'0–'+60*n:'0',variable:n>0};}
    if(attack.effect?.sv4Whirltide){const n=Math.min(6,state.sides[side].deck.length);return {damage:0,text:n?'0–'+60*n:'0',variable:n>0};}
    if(attack.effect?.source==='dragonDiscard')return {damage:0,text:'Varies by copied attack',variable:true};
    if(attack.effect?.rule==='swsh11DestructiveFinish'){
      const board=state.sides[side],foe=side==='player'?'opponent':'player',count=board.deck.filter(r=>data.cardById(r.cardId)?.kind==='energy').length;
      const low=Math.max(0,count-1),high=Math.min(count,Math.max(0,board.deck.length-1)),min=effects.outgoingAttackDamage(state,side,source,foe,60+30*low,data.cardById),max=effects.outgoingAttackDamage(state,side,source,foe,60+30*high,data.cardById);
      return {damage:min,text:max>min?`${min}–${max}`:String(min),variable:max>min};
    }
    if(['swsh11Lariat','swsh11GeoCannon'].includes(attack.effect?.rule)){
      const board=state.sides[side],foe=side==='player'?'opponent':'player',base=Number(attack.damage||0),potential=attack.effect.rule==='swsh11Lariat'||board.energySupply?.length,min=effects.outgoingAttackDamage(state,side,source,foe,base,data.cardById),max=effects.outgoingAttackDamage(state,side,source,foe,base+(potential?100:0),data.cardById);
      return {damage:min,text:max>min?`${min}–${max}`:String(min),variable:max>min};
    }
    if(['swsh11ScrapShort','swsh11MaxFrost','swsh11FloeReturn'].includes(attack.effect?.rule)){
      const rule=attack.effect.rule,board=state.sides[side],foe=side==='player'?'opponent':'player',pool=rule==='swsh11MaxFrost'?[source]:pokemonOn(board);
      const count=rule==='swsh11ScrapShort'?board.discard.filter(r=>data.cardById(r.cardId)?.trainerType==='Tool').length:pool.reduce((n,p)=>n+Number(p.energy?.Water||0)+(p.specialEnergy||[]).filter(r=>effects.attachedSpecialProvidesType(r,'Water',p,data.cardById,state)).length,0);
      const base=Number(attack.damage||0),min=effects.outgoingAttackDamage(state,side,source,foe,base,data.cardById),max=effects.outgoingAttackDamage(state,side,source,foe,base+count*(rule==='swsh11MaxFrost'?50:40),data.cardById);
      return {damage:min,text:max>min?`${min}–${max}`:String(min),variable:max>min};
    }
    if(attack.effect?.rule==='swsh6Tentacles'){const n=state.sides[side].hand.filter(r=>data.cardById(r.cardId)?.rapidStrike).length;return {damage:0,text:n?'0–'+40*n:'0',variable:n>0};}
    if(attack.effect?.rule==='expedition:lightningStrike'){
      const boosted=Number(source.energy?.Lightning||0)>0||(source.specialEnergy||[]).some(ref=>
        Number((effects.attachedSpecialProvider(state,ref,data.cardById)).Lightning||0)>0);
      return {damage:40,text:boosted?'40 / 80':'40',variable:boosted};
    }
    // Spore Storm is 40 PLUS 40 for each Heads. Never execute a random
    // attack in the inspection preview: that shows a phantom dice result which
    // may disagree with the coins rolled on the actual attack. Include Energy
    // on both the opposing Active and Bench (Special Energy counts as a card).
    // Swift Beak is 40+ on its printed card, but becomes 120 in the very
    // turn this Pokemon arrived from the Bench. Display a real-time value
    // instead of the static 40 that made successful bonuses look broken.
    if(attack.effect?.rule==='founja:swiftBeak'){
      const boosted=Number(source.movedToActiveTurn)===Number(state.turnNumber);
      return {damage:boosted?120:40,text:boosted?'120':'40+',variable:!boosted};
    }
    if(attack.effect?.rule==='founja:machDart'){
      const moved=Number(source.movedToActiveTurn)===Number(state.turnNumber);
      return {damage:moved?Number(attack.damage||0):0,text:moved?String(attack.damage||0):'Switch required',variable:!moved};
    }
    if(attack.effect?.rule==='founja:sporeStorm'){
      const foe=state.sides[side==='player'?'opponent':'player'];
      const count=[foe?.active,...(foe?.bench||[])].filter(Boolean).reduce((total,slot)=>
        total+Object.values(slot.energy||{}).reduce((n,value)=>n+Math.max(0,Number(value)||0),0)+(slot.specialEnergy||[]).length,0);
      const base=Math.max(0,Number(attack.damage)||0);
      return {damage:base,text:count?`${base}–${base+40*count}`:String(base),variable:count>0};
    }
    if(attack.effect?.sv7Goad){
      const foe=state.sides[side==='player'?'opponent':'player'],n=foe?.bench?.length?160:0;
      return {damage:n,text:n?'160 (after switch)':'0 (no Bench)',variable:!!n};
    }
    const zoneSpec=state.format==='classic'&&effects.zoneSampleSpec(attack);
    if(zoneSpec){const {min,max}=effects.zoneSampleBounds(state,side,zoneSpec);return {damage:min,text:max>min?`${min}–${max}`:String(min),variable:max>min};}
    // Energetic Dance's coin only affects Item recovery; its damage is deterministic.
    if(attackHasRandom(attack.effect)&&!(source.cardId==='SNAP99-143'&&attack.name==='Energetic Dance'))return {damage:Math.max(0,Number(attack.damage)||0),text:String(attack.damageText??attack.damage??0),variable:true};
    // Beak Invasion requires a 0-5 card choice before it can resolve. A
    // damage PREVIEW must never run that choice-dependent effect as though
    // the player had already selected an option: that threw and made Dodrio ex
    // (and the entire Active-Pokemon action sheet) unselectable.
    if(attack.effect?.rule==='beakInvasion112'){
      const base=Math.max(0,Number(attack.damage)||0),foe=state.sides[side==='player'?'opponent':'player'];
      const maxCards=Math.min(5,foe?.deck?.length||0);
      return {damage:base,text:maxCards?`${Math.max(0,base-20*maxCards)}–${base}`:String(base),variable:!!maxCards};
    }
    // All other previews are speculative. Some moves require choices or are
    // unsupported in the current format; they must never break inspection,
    // attacking, retreating or hand actions. Battle execution is unaffected.
    try{
      const snapshot=publicSnapshot(state),foeSide=side==='player'?'opponent':'player',attacker=attackSource(snapshot,side,{sourceUid}),context={...effectContext(snapshot,side,{},attacker),isAttack:true};
      const result=effects.resolveAttack(attack,context),defender=result.damageTarget===undefined?snapshot.sides[foeSide].active:result.damageTarget,isActive=defender===snapshot.sides[foeSide].active;
      let damage=Math.max(0,Number(result.damage)||0);
      if(isActive&&damage>0){
        const card=data.cardById(attacker.cardId);
        if(state.format==='classic'&&!effects.spectralBreachActive(snapshot,data.cardById,attacker)&&!miraculousWindActive(snapshot)&&
          (card?.types?.includes('Darkness')||/Dark/i.test(card?.name||'')))
          damage+=10*(attacker.specialEnergy||[]).filter(ref=>['ex1-93','ex9-86','ex10-96','ex11-103','ex13-94','ex16-87','dp2-119','dp3-129','dp5-93'].includes(ref.cardId)).length;
        damage=Math.max(0,damage-10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(ref=>['ex9-87','ex14-88','pop5-4'].includes(ref.cardId)).length);
        if(attacker.cardId==='ex9-1'&&!effects.abilitiesSuppressed(snapshot,side,attacker,data.cardById)&&Number(data.cardById(attacker.cardId).hp||0)-Number(attacker.damage||0)<=40)damage+=40;
        if(Number(snapshot.sides[side]?.ex9DragonDanceUntil||0)===Number(snapshot.turnNumber))damage+=30;
        damage+=effects.modifierAmount(snapshot,side,attacker,'attackDamage',data.cardById)
          +effects.modifierAmount(snapshot,side,attacker,'attackDamageAllTargets',data.cardById)
          +effects.attackSpecificBonus(attacker,attack.name,snapshot.turnNumber)
          +effects.swsh3ActiveDamageBonus(snapshot,side,attacker,foeSide,defender,data.cardById);
        // Display the same next-turn attack boosts that battle execution
        // applies. This covers Jungle Scyther's Swords Dance, Sandstorm
        // Vigoroth's Focus Energy and custom-set next-attack effects.
        for(const boost of attacker.nextAttackBonuses||[]){
          if(Number(boost.turn)===Number(snapshot.turnNumber)&&(boost.attackName===attack.name||boost.attackName==='*'))
            damage+=Number(boost.amount||0);
        }
      }
      if(includeAlteredCreation&&isActive&&damage>0&&snapshot.sides[side]?.sm12AlteredCreation)damage+=30;
      const effectiveDamage=effects.outgoingAttackDamage(snapshot,side,attacker,foeSide,damage,data.cardById);
      const neoDarkBonus=isActive&&effectiveDamage>0?10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(ref=>['neo1-104','ecard1-158','ecard2-142'].includes(ref.cardId)).length:0;
      return {damage:effectiveDamage,text:neoDarkBonus?`${effectiveDamage} + ${neoDarkBonus} after W/R`:String(effectiveDamage),variable:neoDarkBonus>0};
    }catch(_previewError){
      return {damage:Math.max(0,Number(attack.damage)||0),text:String(attack.damageText??attack.damage??0),variable:true};
    }
  }
  function snap99SurgeDash(state,side,slot){return state.format==='classic'&&slot?.cardId==='SNAP99-delta-4'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(effectiveEnergy(state,side,slot).Lightning||0)>0;}
  function openingAttackAllowed(state,side,slot,attack){
    if(state.format!=='classic'||state.turnNumber!==1||state.firstSide!==side)return true;
    if(slot===state.sides[side].active&&data.cardById(slot?.cardId)?.name==='Meloetta ex'&&data.cardById(slot.cardId)?.setId==='zsv10pt5'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return true;
    if(/if you go first, you can use this attack (?:on|during) your first turn/i.test(attack?.text||''))return true;
    // Preserve canonical Ultra Prism Fast Raid even in legacy synthetic attack fixtures.
    if(['sm5-140','sm5-158'].includes(data.cardById(slot?.cardId)?.reprintOf||slot?.cardId)&&attack?.name==='Fast Raid')return true;
    return slot===state.sides[side].active&&(snap99SurgeDash(state,side,slot)||state.sides[side].snap99TrainerTurns?.['SNAP99-dash']===state.turnNumber);
  }
  function attackAvailability(state,side,attackIndex,attackCardId,sourceUid){
    const s=state.sides[side],slot=attackSource(state,side,{sourceUid}),sourceCardId=attackCardId||slot?.cardId,attack=data.cardById(sourceCardId)?.attacks?.[attackIndex];
    if(!attack)return {usable:false,cost:'',reason:'No attack in this position.',actions:[]};
    const cost=attackCost(state,side,attack,slot),actions=legalActions(state,side).filter(a=>a.type==='attack'&&a.attackIndex===attackIndex&&(a.sourceUid||null)===(sourceUid||null)&&(a.attackCardId||slot.cardId)===sourceCardId);
    const attached=Object.entries(slot.energy||{}).filter(([,n])=>n>0).map(([t,n])=>`${n} ${t}`).join(' + ')||'none';
    let reason=actions.length?'Ready':!openingAttackAllowed(state,side,slot,attack)?'The first player cannot attack on the first turn without an exception.':attack.effect?.type==='snap99ShieldLaunch'&&!effects.snap99BubbleIntact(slot)?'Psychic Bubble is broken.':!effects.canPayCost(snap99AttackEnergy(state,side,slot),cost)?`Needs ${energyCostLabel(cost)}. Attached: ${attached}.`:effects.isLocked(state,slot,'attack',attack.name)?'This attack is restricted this turn.':state.phase!=='battle'||state.activeSide!==side?'Not your attack turn.':slot.conditions?.sleep?'Asleep.':slot.conditions?.paralysis?'Paralyzed.':'No legal attack target.';
    return {usable:actions.length>0,cost,reason,actions};
  }
  function ex9MiloticScaleCleanup(state){
    if(!['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(slot=>slot.cardId==='ex9-96'&&!effects.abilitiesSuppressed(state,w,slot,data.cardById))))return;
    for(const who of ['player','opponent'])for(const slot of pokemonOn(state.sides[who]))for(const tool of [...toolsOf(slot)]){
      if(!/Technical Machine/i.test(data.cardById(tool.cardId)?.name||''))continue;
      if(slot.tool?.uid===tool.uid)slot.tool=slot.extraTools?.shift()||null;
      else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==tool.uid);
      state.sides[who].discard.push(tool);
      state.log.push({type:'ex9MiloticMysticScale',side:who,cardId:tool.cardId});
    }
  }
  function snap99HandPlay(a){return ['bench','legendBench','evolve','trainer','attachSpecial','snap99ZipHand','sm7FallingStar','sm11ElectricSwamp'].includes(a.type);}
  function snap99HandPlayBlocked(state,side){const s=state?.sides?.[side];return !!s&&state.phase==='battle'&&snap99SlowShuffle(state)&&s.snap99HandPlayTurn===state.turnNumber&&Number(s.snap99HandPlayCount||0)>=1;}
  function snap99SlowShuffle(state){return state.format==='classic'&&['player','opponent'].some(w=>{const p=state.sides[w].active;return p?.cardId==='SNAP99-079'&&!effects.abilitiesSuppressed(state,w,p,data.cardById);});}
  // Fighting Magmar temporarily projects the chosen Bench positions into
  // the attack resolver's Active positions. No movement events, clearing of
  // the real Active's conditions, or promotion occur merely for projection.
  // A serialized pending choice always exposes the real board externally.
  function snap99DuelToggle(state,duel){
    for(const who of ['player','opponent']){
      const board=state.sides[who],index=Number(duel.positions[who]),i=board.bench.findIndex(p=>Number(p.benchSlot)===index),outgoing=board.active,incoming=i<0?null:board.bench.splice(i,1)[0];
      board.active=incoming;if(incoming)incoming.benchSlot=null;
      if(outgoing){outgoing.benchSlot=index;board.bench.splice(i<0?board.bench.length:i,0,outgoing);}
    }
  }
  function snap99DuelProject(state){if(state.snap99Duel&&!state.snap99DuelProjected){snap99DuelToggle(state,state.snap99Duel);state.snap99DuelProjected=true;}}
  function snap99DuelRestore(state,final=false){
    const duel=state.snap99Duel;if(!duel)return;
    if(state.snap99DuelProjected){snap99DuelToggle(state,duel);delete state.snap99DuelProjected;}
    if(final){
      // Special Conditions only remain on actual Active Pokémon. Attack
      // damage, discards, Tools, locks and other effects stay on the real cards.
      for(const who of ['player','opponent'])for(const p of state.sides[who].bench)if(p.uid===duel.uids[who]){p.conditions={};delete p.sm10AbilityConditions;}
      delete state.snap99Duel;state.snap99DuelEnding={side:duel.side,turn:duel.turn};
      state.log.push({type:'snap99DuelEnd',side:duel.side,attackerUid:duel.uids[duel.side],defenderUid:duel.uids[duel.side==='player'?'opponent':'player']});
    }
  }
  function snap99DuelSupportedAttack(attack){const visit=e=>!e||e.type!=='repeatAttack'&&(!Array.isArray(e.effects)||e.effects.every(visit))&&(!e.heads||visit(e.heads))&&(!e.tails||visit(e.tails))&&(!e.effect||visit(e.effect));return !!attack&&visit(attack.effect);}
  function snap99DuelAttackActions(state,side,duel,paidRef){
    const sim=cloneState(state);sim.phase='battle';sim.pendingChoice=null;sim.choiceSide=null;sim.snap99DuelPreview=true;
    if(paidRef){const b=sim.sides[side],i=b.hand.findIndex(r=>r.uid===paidRef.uid);if(i>=0)b.discard.push(...b.hand.splice(i,1));}
    sim.snap99Duel=duel;delete sim.snap99DuelProjected;snap99DuelProject(sim);
    return legalActions(sim,side).filter(a=>a.type==='attack'&&!a.sourceUid&&snap99DuelSupportedAttack(data.cardById(a.attackCardId||a.cardId)?.attacks?.[a.attackIndex]));
  }
  function snap99DuelPairs(state,side,paidRef,firstOnly=false){
    if(state.format!=='classic'||state.activeSide!==side||state.snap99Duel||state.snap99DuelPreview)return [];
    const foe=side==='player'?'opponent':'player',us=state.sides[side],them=state.sides[foe],out=[];
    if(!us.active||!them.active)return out;
    for(const attacker of us.bench)for(const defender of them.bench){
      if(!data.cardById(attacker.cardId)?.attacks?.length||!data.cardById(defender.cardId))continue;
      const duel={side,turn:state.turnNumber,positions:{[side]:attacker.benchSlot,[foe]:defender.benchSlot},uids:{[side]:attacker.uid,[foe]:defender.uid}};
      if(snap99DuelAttackActions(state,side,duel,paidRef).length){out.push(duel);if(firstOnly)return out;}
    }return out;
  }
  function snap99DuelStart(state,side){
    const pairs=snap99DuelPairs(state,side,null);if(!pairs.length)return false;
    const foe=side==='player'?'opponent':'player';
    beginEffectChoice(state,side,state.sides[side].active,{kind:'option',side:'self',special:'snap99DuelPair',pairs,options:pairs.map(d=>{const a=findSlotByUid(state,side,d.uids[side]),b=findSlotByUid(state,foe,d.uids[foe]);return data.cardById(a.cardId).name+' (Bench '+(Number(a.benchSlot)+1)+') vs '+data.cardById(b.cardId).name+' (Bench '+(Number(b.benchSlot)+1)+')';}),prompt:'Fighting Magmar — choose two Benched Pokémon'});return true;
  }
  // A prepared menu is useful only on an exact, unchanged, ordinary Classic
  // simulation snapshot. Never put a bypass flag on the action or battle state.
  const simulationMenus=new WeakMap(),simulationActions=new WeakMap();
  const simulationActionTypes=new Set(['bench','evolve','attach','attachSpecial','trainer','ability','retreat','stadiumAction','endTurn']);
  function sameSimulationGraph(a,b){
    try{return compareSimulationGraph(a,b,new WeakMap(),new WeakMap());}catch(_){return false;}
  }
  function compareSimulationGraph(a,b,seenA,seenB){
    if(a===null||b===null||typeof a!=='object'||typeof b!=='object')return Object.is(a,b);
    if(seenA.has(a)||seenB.has(b))return seenA.get(a)===b&&seenB.get(b)===a;
    const proto=Object.getPrototypeOf(a);if(proto!==Object.getPrototypeOf(b)||(proto!==Object.prototype&&proto!==Array.prototype))return false;
    if(Array.isArray(a)&&a.length!==b.length)return false;
    const ak=Reflect.ownKeys(a),bk=Reflect.ownKeys(b);if(ak.length!==bk.length)return false;
    seenA.set(a,b);seenB.set(b,a);
    for(let i=0;i<ak.length;i++){
      const key=ak[i];if(typeof key!=='string'||key!==bk[i])return false;
      const property=Object.getOwnPropertyDescriptor(a,key);
      if(!property||!('value' in property)||(!property.enumerable&&!(Array.isArray(a)&&key==='length'))||!compareSimulationGraph(property.value,b[key],seenA,seenB))return false;
    }
    return true;
  }
  function plainSimulationAction(action){return simulationActionTypes.has(action?.type)&&Object.values(action).every(v=>v==null||['string','number','boolean'].includes(typeof v));}
  function prepareSimulationAction(state,side,action,menu,index){
    simulationActions.delete(state);
    const prepared=simulationMenus.get(menu),entry=prepared?.entries[index];
    if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==side||knowledgeObservers.has(state)||snap99EvaluationStates.has(state)||!Number.isInteger(index)||!prepared||prepared.side!==side||!entry||!plainSimulationAction(action)||!sameSimulationGraph(action,entry))return false;
    simulationActions.set(state,{side,action,entry,snapshot:prepared.snapshot});return true;
  }
  function filterLegalActions(state,side,actions){
    const foeSide=side==='player'?'opponent':'player',ss=state.sides[side];
    if(state.format==='classic'&&state.phase==='battle'&&!ss.hand.length&&!(state.pl1InvisibleTentaclesResolved?.side===side&&state.pl1InvisibleTentaclesResolved?.turn===state.turnNumber)&&pokemonOn(state.sides[foeSide]).some(p=>abilitiesFor(data.cardById(p.cardId),p,state).some(a=>a.effect?.rule==='dpp:invisibleTentacles')&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById)))return actions.filter(a=>a.type!=='attack');
    return actions;
  }
  function legalActions(state, side,prepareSimulation=false){
    if(state?.snap99Duel&&!state.snap99DuelProjected){const sim=cloneState(state);snap99DuelProject(sim);return legalActionsRaw(sim,side);}
    const capture=prepareSimulation===true&&typeof structuredClone==='function'?{}:null;
    const actions=filterLegalActions(state,side,legalActionsRaw(state,side,capture));
    // Enumeration has historical bookkeeping side effects. Reuse only menus
    // proved to have left the already reconciled snapshot exactly unchanged.
    if(capture?.snapshot&&actions.length<=128&&sameSimulationGraph(state,capture.snapshot)){
      const entries=actions.map(a=>plainSimulationAction(a)&&actions.find(item=>actionMatches(item,a))===a?{...a}:null);
      if(entries.some(Boolean))simulationMenus.set(actions,{side,snapshot:capture.snapshot,entries});
    }
    return actions;
  }
  function reconcileLegalActionState(state){
    if(state?.format==='classic')reconcileSkyField(state);
    if(state?.format==='classic')for(const who of ['player','opponent']){
      const foeSide=who==='player'?'opponent':'player',foe=state.sides[foeSide],board=state.sides[who];
      const activeDitto=pokemonOn(foe).some(p=>p.cardId==='hgss4-17'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById));
      if(activeDitto&&Number(board.benchLimit||3)===3)board.benchLimit=4;
      else if(!activeDitto&&Number(board.benchLimit||3)===4&&!state.stadium)board.benchLimit=3;
    }
    effects.applyContinuousRules?.(state,data.cardById);
    if(state?.format==='classic')effects.florio114PrismCleanup?.(state);
    if(state?.format==='classic')ex9MiloticScaleCleanup(state);
    if (!state) return false;
    if(state.phase==='battle'&&reconcileSkyField(state))return true;
    if(state.lentalDamOverflow&&state.phase==='battle'&&checkNarrowGymOverflow(state))return true;
    if(state.phase==='battle'&&swsh7ToolOverflow(state,null,null))return true;
    return false;
  }
  function legalActionsRaw(state,side,capture=null){
    if(reconcileLegalActionState(state))return effectChoiceActions(state,side);
    if(capture&&state?.format==='classic'&&state.phase==='battle'&&state.activeSide===side&&!state.snap99Duel&&!state.snap99DuelProjected&&!knowledgeObservers.has(state)&&!snap99EvaluationStates.has(state)){
      try{capture.snapshot=structuredClone(state);}catch(_){/* older runtime or unsupported snapshot */}
    }
    return enumerateLegalActions(state,side);
  }
  function enumerateLegalActions(state,side){
    if(!state)return [];
    if (state.phase === 'setup') return setupActions(state,side);
    if (state.phase === 'effectChoice') return effectChoiceActions(state,side);
    if (state.phase === 'promote') {
      if (state.promotionSide !== side) return [];
      normalizeBenchSlots(state.sides[side]);
      return snap99PromotionOptions(state,state.sides[side]).map(slot=>({type:'promote',benchIndex:Number(slot.benchSlot)}));
    }
    if (state.phase !== 'battle' || state.activeSide !== side) return [];
    const s = state.sides[side];
    const foe = state.sides[side==='player'?'opponent':'player'];
    normalizeBenchSlots(s);
    const actions = [];
    if (s.bench.length < maxBenchSize(s)){
      const empty=emptyBenchSlots(s);
      s.hand.forEach((ref,handIndex)=>{
        const card = data.cardById(ref.cardId);
        const swelling=state.format==='classic'&&["sv2-71","sv4pt5-137"].includes(card?.id)&&s.prizes.length>foe.prizes.length&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand');
        const elusive=state.format==='classic'&&['swsh4-3','smp-SM197'].includes(card?.id)&&s.hand.length===1&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand');
        const emergencyRotation=state.format==='classic'&&card?.id==='sv7-101'&&pokemonOn(foe).some(p=>data.cardById(p.cardId)?.stage==='Stage 2')&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand')&&!(s.sv7EmergencyRotationUsed?.turn===state.turnNumber&&s.sv7EmergencyRotationUsed.uids.includes(ref.uid));
        const excitedDive=state.format==='classic'&&['me6-88','me6-124'].includes(card?.id)&&!(s.me6ExcitedDiveUsed?.turn===state.turnNumber&&s.me6ExcitedDiveUsed.uids.includes(ref.uid))&&pokemonOn(s).some(p=>data.cardById(p.cardId)?.megaEvolutionEx&&effects.effectiveTypes(state,side,p,data.cardById).includes('Colorless'))&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand');
        if (card && card.kind === 'pokemon' && (card.stage === 'Basic'||excitedDive||elusive||swelling||emergencyRotation||snap99LegendCall(ref,state)&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand')) && card.battleEnabled&&eternalZoneCanPlace(state,side,card.id)){
          empty.forEach(benchIndex=>actions.push({type:'bench',handIndex,cardId:card.id,benchIndex}));
        }
      });
    }
    // V-UNION is assembled from four distinct discarded pieces, not evolved.
    if(state.format==='classic'&&s.bench.length<maxBenchSize(s)){
      const groups=new Set();
      for(const ref of s.discard){const c=data.cardById(ref.cardId);if(!c?.pokemonVUnion||!c.battleEnabled||groups.has(c.vUnionParts?.[0]))continue;
        groups.add(c.vUnionParts?.[0]);if(s.vUnionUsed?.includes(c.vUnionGroup)||pokemonOn(s).some(p=>data.cardById(p.cardId)?.vUnionGroup===c.vUnionGroup))continue;
        const ids=c.vUnionParts;if(!Array.isArray(ids)||ids.length!==4||new Set(ids).size!==4||!ids.every(id=>s.discard.some(r=>r.cardId===id)&&data.cardById(id)?.battleEnabled)||!eternalZoneCanPlace(state,side,ids[0],false,true))continue;
        for(const benchIndex of emptyBenchSlots(s))actions.push({type:'vUnionBench',cardId:ids[0],benchIndex});
      }
    }
    // A LEGEND is exactly TWO physical halves played TOGETHER onto an empty
    // Bench position, never as either half alone. Both remain recoverable.
    if(state.format==='classic'&&s.bench.length<maxBenchSize(s)){
      for(const [first,second] of [['hgss1-111','hgss1-112'],['hgss1-113','hgss1-114'],['hgss2-90','hgss2-91'],['hgss2-92','hgss2-93'],['hgss2-94','hgss2-95'],['hgss3-87','hgss3-88'],['hgss3-89','hgss3-90'],['hgss4-99','hgss4-100'],['me55c-99','me55c-100'],['hgss4-101','hgss4-102']]){
        const i=s.hand.findIndex(r=>r.cardId===first),j=s.hand.findIndex(r=>r.cardId===second);
        if(i>=0&&j>=0&&data.cardById(first)?.battleEnabled&&data.cardById(second)?.battleEnabled&&eternalZoneCanPlace(state,side,first))
          for(const benchIndex of emptyBenchSlots(s))actions.push({type:'legendBench',cardId:first,handIndex:i,secondHandIndex:j,benchIndex});
      }
    }
    {const evolutionLocked=effects.isActionLocked(state,side,'Evolution',data.cardById),activeEvolutionLocked=effects.isActionLocked(state,side,'EvolutionActive',data.cardById);
      const ex4Cradily=state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex4-90'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById);
      const primalAura=state.format==='classic'&&['player','opponent'].some(w=>['ecard3-14','ecard3-H13'].includes(state.sides[w].active?.cardId)&&!effects.abilitiesSuppressed(state,w,state.sides[w].active,data.cardById));
      const bound=state.format==='classic'&&pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>p.cardId==='ex11-23'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
      const bw3AncientPower=state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='bw3-67'&&!effects.abilitiesSuppressed(state,w,p,data.cardById)));
      if(!evolutionLocked&&!bw3AncientPower)actions.push(...evolutionActions(state,side).filter(x=>(!activeEvolutionLocked||x.target!=='active')&&(!primalAura||x.target!=='bench')&&(!ex4Cradily||x.target!=='active')&&(!(state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex16-10'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))||x.target!=='active')&&(!bound||!slotForTarget(s,x.target,x.benchIndex)?.conditions?.sleep)&&Number(slotForTarget(s,x.target,x.benchIndex)?.xy4NoEvolveUntil||0)<state.turnNumber&&Number(slotForTarget(s,x.target,x.benchIndex)?.swsh8NoEvolveUntil||0)<state.turnNumber));}

    if(state.format==='classic')for(const p of pokemonOn(s))if((!data.cardById(p.cardId)?.effect?.sm12Doll||s.active===p)&&(['pl1-119','pl1-120','ex16-84','ex16-85','ex16-86','dp2-116','dp2-117','dp5-84','dp5-89','dp5-91','dp6-138','dp6-139','pl4-89','pl4-92','pl4-93'].includes(p.cardId)||data.cardById(p.cardId)?.effect?.type==='playFossil'))
      actions.push({type:'discardFossil',target:p===s.active?'active':'bench',benchIndex:p===s.active?undefined:Number(p.benchSlot),cardId:p.cardId});
    s.hand.forEach((ref,handIndex)=>{
      const printed = data.cardById(ref.cardId);
      if(!printed||printed.kind!=='trainer'||!printed.battleEnabled||printed.id==='pl1-117'||printed.effect?.openingOnly)return;
      const substituted=trainerType(printed)==='Supporter'&&shiftySubstitutionActive(state,side);
      const card=substituted?{...printed,id:'swsh4-shifty-draw',name:'Shifty Substitution',effect:shiftyDraw}:printed; // Power Spray is an opponent-turn interrupt only.
      if(state.format==='classic'&&card.id==='SNAP99-goal'&&!s.discard.some(r=>data.cardById(r.cardId)?.kind==='trainer'))return;
      if(state.format==='classic'&&card.id==='SNAP99-zero-one'&&s.deck.length<2)return;
      if(state.format==='classic'&&card.id==='sm5-120'&&(!s.active||!effects.effectiveTypes(state,side,s.active,data.cardById).some(t=>t==='Water'||t==='Metal')))return; // Cyrus Prism: printed Active requirement, human and CPU.
      if(state.format==='classic'&&card.setId==='sv6pt5'&&card.name==='Cassiopeia'&&(s.hand.length!==1||!s.deck.length))return;
      if(state.format==='classic'&&card.id==='base5-76'&&s.hand.length<2)return; // Imposter Oak's Revenge requires another card.
      if(state.format==='classic'&&card.id==='pl2-89'&&s.hand.length<2)return; // Bebe must return a second card.
      if(state.format==='classic'&&['hgss4-85','hgss4-89'].includes(card.id)&&s.prizes.length<=foe.prizes.length)return;
      if(state.format==='classic'&&card.id==='hgss4-87'&&
         (s.hand.length<3||!s.discard.some(r=>data.cardById(r.cardId)?.kind==='trainer'&&['Item','Trainer','AttachedTrainer'].includes(data.cardById(r.cardId)?.trainerType)&&r.cardId!=='hgss4-87')))return;
      if(state.format==='classic'&&card.id==='hgss2-75'&&!s.hand.some((other,i)=>i!==handIndex&&data.cardById(other.cardId)?.kind==='energy'))return; // Engineer must actually discard an Energy from hand.
      // Boundaries Crossed: Stoutland's Sentinel is a field-wide Supporter
      // prohibition only while Stoutland is the opposing Active, and only
      // when its printed Ability has not been suppressed.
      if(state.format==='classic'&&trainerType(card)==='Supporter'&&['bw7-122'].includes(foe.active?.cardId)&&
        !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById))return;
      if(state.format==='classic'&&card.id==='bw7-137'&&s.hand.length<3)return;
      if(state.format==='classic'&&['bw7-128','bw7-134','bw7-149','bw7-131'].includes(card.id)&&s.hand.length>=Number(s.handLimit||8))return;
      if(state.format==='classic'&&card.id==='bw7-140'&&!(Number(s.active?.damage||0)>0))return;
      if(state.format==='classic'&&card.id==='bw7-132'&&!pokemonOn(s).some(p=>Number(p.damage||0)>0))return;
      // Dark Explorers mandatory Item costs and targets: do not consume an
      // Item when its printed effect cannot legally resolve.
      if(state.format==='classic'&&card.id==='bw5-102'&&s.hand.length<3)return; // Ultra Ball needs TWO other cards to discard.
      // Primal Clash: last-card-in-hand Ace in the Hole Supporters only work
      // with an eligible discard Pokémon and an empty Bench slot. Teammates
      // requires a real KO during the opponent's previous turn.
      if(state.format==='classic'&&['xy5-124','xy5-133','xy5-157','xy5-158'].includes(card.id)){
        const type=['xy5-124','xy5-157'].includes(card.id)?'Water':'Fighting';
        if(s.hand.length!==1||s.bench.length>=maxBenchSize(s)||!s.discard.some(ref=>{const mon=data.cardById(ref.cardId);return mon?.kind==='pokemon'&&mon?.battleEnabled&&mon?.types?.includes(type);}))return;
      }
      if(state.format==='classic'&&['xy5-141','xy5-160'].includes(card.id)&&
        (Number(s.lastKnockoutTurn||-99)!==Number(state.turnNumber)-1||!s.deck.length))return;
      // Flashfire mandatory costs. Do not offer a Trainer whose exact printed
      // cost cannot be paid. Real Energy-zone discard entries are allowed only
      // for cards that explicitly recover Energy from discard, never from hand.
      if(state.format==='classic'&&card.id==='xy2-99'&&s.hand.length<3)return;
      if(state.format==='classic'&&card.id==='xy2-89'&&
        !s.hand.some((r,i)=>i!==handIndex&&data.cardById(r.cardId)?.basicEnergy&&
          ['Fire'].includes(data.cardById(r.cardId)?.energyType||data.cardById(r.cardId)?.subtype)))return;
      if(state.format==='classic'&&['xy2-88','xy2-88a'].includes(card.id)&&
        (!pokemonOn(s).some(p=>data.cardById(p.cardId)?.types?.includes('Fire'))||
          (Number(s.energyDiscard?.Fire||0)+s.discard.filter(r=>data.cardById(r.cardId)?.basicEnergy&&
            ['Fire'].includes(data.cardById(r.cardId)?.energyType||data.cardById(r.cardId)?.subtype)).length)<2))return;

      if(state.format==='classic'&&card.id==='bw5-93'&&
        (!s.bench.some(p=>data.cardById(p.cardId)?.types?.includes('Darkness'))||
         !(Number(s.energyDiscard?.Darkness||0)>0||s.discard.some(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Darkness'))))return;
      if(state.format==='classic'&&card.id==='bw5-94'&&
        !pokemonOn(foe).some(p=>(p.specialEnergy||[]).length>0))return; // Enhanced Hammer must have Special Energy to discard.
      if(state.format==='classic'&&/Technical Machine/i.test(card.name||'')&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(slot=>slot.cardId==='ex9-96'&&!effects.abilitiesSuppressed(state,w,slot,data.cardById))))return;
      // HGSS3 Vileplume Allergy Flower blocks Trainer cards played from
      // either hand; Supporters and Stadiums are distinct printed classes.
      if(state.format==='classic'&&trainerType(card)==='Item'&&
        ['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='hgss3-24'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return;
      // Emerging Powers Gothitelle: Magic Room blocks opposing Items only while Active.
      if(state.format==='classic'&&trainerType(card)==='Item'&&foe.active?.cardId==='bw2-47'&&
        !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById))return;
      if(['sm4-91','sm4-120','sv4-160','sv4-264'].includes(card.id)&&((s.prizes||[]).length<=(foe.prizes||[]).length||!foe.bench.length))return;
      if(card.id==='sm11-186'&&!s.hand.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.attacks?.length))return;
      if(['xy11-102','swsh7-146'].includes(card.id))return; // Prize-only Items are never playable from the hand.
      if(state.format==='classic'&&trainerType(card)==='Item'&&classicItemPlayLocked(state,side))return;
      const type=trainerType(card);
      if(state.format==='classic'&&card.aceSpec&&pokemonOn(foe).some(p=>p.cardId==='sv6pt5-40'&&toolsOf(p).length&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById)))return;
      if(state.format==='classic'&&type==='Stadium'&&foe.active?.cardId==='sv6pt5-42'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById))return;
      const base={type:'trainer',handIndex,cardId:printed.id,...(substituted?{swsh4Substitution:true,choiceLabel:'Draw 3 cards (Shifty Substitution)'}:{})};if(effects.isActionLocked(state,side,'Trainer',data.cardById)||effects.isActionLocked(state,side,type,data.cardById))return;
      if(state.format==='classic'&&card.id==='swsh12-163'){
        actions.push({...base,effectSelection:'one',choiceLabel:'Heal 10 damage from Active Pokémon'});
        if(s.hand.filter(r=>r.cardId==='swsh12-163').length>=4)actions.push({...base,effectSelection:'four',choiceLabel:'Play four Quad Stone — heal all Pokémon'});
        return;
      }
      if(state.format==='classic'&&['sm5-129','sm5-168'].includes(card.id)){
        actions.push({...base,effectSelection:'one'});
        if(s.hand.filter(r=>data.cardById(r.cardId)?.name==='Missing Clover').length>=4)
          actions.push({...base,effectSelection:'four'});
        return;
      }
      if(card.id==='xy4-102'){if(!eternalZoneCanPlace(state,side,card.id))return;for(const benchIndex of emptyBenchSlots(s))actions.push({...base,target:'bench',benchIndex});return;}
      if(card.effect?.type==='playFossil'){if(card.effect.setupOnly)return;if(!eternalZoneCanPlace(state,side,card.id))return;for(const benchIndex of emptyBenchSlots(s))actions.push({...base,target:'bench',benchIndex});return;}
      if(card.effect?.type==='rareCandy'){
        if(state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='bw3-67'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return;
        if(s.turnCount<=1)return;
        const stage2Refs=s.hand.map((candidate,evolutionHandIndex)=>({candidate,evolutionHandIndex,card:data.cardById(candidate.cardId)})).filter(x=>x.evolutionHandIndex!==handIndex&&x.card?.battleEnabled&&x.card.kind==='pokemon'&&(x.card.stage==='Stage 2'||card.effect.allowStage1&&x.card.stage==='Stage 1'));
        const targets=[];if(s.active)targets.push({target:'active',slot:s.active});for(const slot of s.bench)if(slot)targets.push({target:'bench',benchIndex:Number(slot.benchSlot),slot});
        for(const evo of stage2Refs)for(const target of targets){const basic=data.cardById(target.slot.cardId);if(!eternalZoneCanPlace(state,side,evo.card.id)||sv10PotentGlareBlocks(state,side,evo.card))continue;
          if(state.format==='classic'&&Number(target.slot.swsh8NoEvolveUntil||0)>=state.turnNumber)continue;
          if(state.format==='classic'&&Number(s.sm4AbilityPokemonLockUntil||0)>=state.turnNumber&&(evo.card.abilities?.length||evo.card.ability))continue;
          const opposingActive=state.sides[side==='player'?'opponent':'player']?.active;
          if(target.target==='active'&&state.format==='classic'&&opposingActive?.cardId==='pl1-6'&&
             !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',opposingActive,data.cardById))continue;
          if(target.slot.playedOnSideTurn<s.turnCount&&(evo.card.stage==='Stage 1'?basic?.stage==='Basic'&&evo.card.evolvesFrom===basic.name:rareCandyMatches(evo.card,basic)))actions.push({...base,target:target.target,benchIndex:target.benchIndex,evolutionCardId:evo.card.id});} 
        return;
      }
      if(state.format==='classic'&&activeStadium(state)?.cardId==='gym1-103'&&['Energy Removal','Super Energy Removal'].includes(card.name)&&s.hand.length<3)return;
      if(state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex5-100'&&type!=='Supporter'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))return;
      // Dragon Frontiers Holon Mentor must have a separate card to discard;
      // its own played Supporter is not eligible to pay this extra cost.
      if(state.format==='classic'&&Number(s.ex16ChillingBreathUntil||0)>=state.turnNumber)return;
      if(state.format==='classic'&&card.id==='ex15-75'&&s.hand.length<2)return;
      // Holon Supporters discard an additional hand card as a mandatory cost.
      if(state.format==='classic'&&['ex11-91','ex11-92','ex11-93','ex11-95','ex11-97'].includes(card.id)&&s.hand.length<2)return;
      if(['sm35-63','sm35-73'].includes(card.id)&&!s.deck.length)return;
      if(card.id==='ex5-92'&&s.hand.length>7)return;
      if(card.id==='dp1-112'&&s.hand.length<=1)return;
      // Quiz cards must have a separate eligible card after playing the Trainer.
      if(card.id==='gym2-111'&&s.hand.length<=1)return;
      if(['sv8-190','sv8pt5-143'].includes(card.id)&&!s.hand.some((r,i)=>i!==handIndex&&data.cardById(r.cardId)?.kind==='pokemon'))return;
      if(card.id==='gym2-112'&&!s.hand.some((r,i)=>i!==handIndex&&data.cardById(r.cardId)?.kind==='pokemon'&&(data.cardById(r.cardId)?.attacks||[]).length))return;
      if(card.id==='ex16-83'&&s.hand.length>=7)return; // Steven's Advice counts the Supporter itself.
      // Ace Trainer is playable only while *behind* in unclaimed Prize cards.
      if(card.id==='xy7-69'&&(s.prizes||[]).length<=(state.sides[side==='player'?'opponent':'player'].prizes||[]).length)return;
      // Pow! Hand Extension is playable only while behind on Prizes and with
      // an opposing Benched Pokémon available for either printed choice.
      if(card.id==='ex7-85'&&(s.prizes.length<=state.sides[side==='player'?'opponent':'player'].prizes.length||!state.sides[side==='player'?'opponent':'player'].bench.length))return;
      if(state.format==='classic'&&card.id==='pl2-95'&&!pokemonOn(s).some(p=>data.cardById(p.cardId)?.isPokemonSP))return;
      if(card.id==='bw8-119'&&(!s.deck.some(r=>['bw8-127','bw9-106','bw10-91'].includes(r.cardId))||!pokemonOn(s).some(p=>data.cardById(p.cardId)?.teamPlasma||activeToolsOf(state,p).some(r=>r.cardId==='bw9-104'))))return;
      if(card.id==='bw8-125'&&!s.hand.some((r,i)=>i!==handIndex&&data.cardById(r.cardId)?.teamPlasma))return;
      if(card.id==='bw8-128'&&(s.hand.length<3||!s.discard.some(r=>data.cardById(r.cardId)?.kind==='trainer')&&!s.hand.some((r,i)=>i!==handIndex&&data.cardById(r.cardId)?.kind==='trainer')))return;
      if(state.format==='classic'&&type==='Supporter'&&Number(s.bw9SupportersLockedUntil||0)>=Number(state.turnNumber))return;
      if(state.format==='classic'&&type==='Item'&&Number(s.bw9ItemsLockedUntil||0)>=Number(state.turnNumber))return;
      if(state.format==='classic'&&['bw9-103','bw9-122'].includes(card.id)&&s.hand.length<3)return;
      if(type==='Supporter'&&s.supporterUsed&&!(state.format==='classic'&&s.sm10SurgeTurn===state.turnNumber&&Number(s.bw8SupportersPlayed||0)<3)&&!(state.format==='classic'&&Number(s.bw8SupportersPlayed||0)<2&&pokemonOn(s).some(p=>p.cardId==='bw8-46'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))))return;
      if(state.format==='classic'&&(s.neoTrainerLockTurn===state.turnNumber||Number(s.neoDestinyTrainerLockUntil||0)>=state.turnNumber))return;
      if(state.format==='classic'&&card.id==='neo4-105'&&s.hand.length>=5)return;
      if(state.format==='classic'&&neoTrapActive(state,side,s.active,'switch')&&['Switch','Double Gust','Super Scoop Up'].includes(card.name))return;
      if(['swsh6-136','swsh6-225'].includes(card.id)&&(!emptyBenchSlots(foe).length||!foe.discard.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.stage==='Basic'&&eternalZoneCanPlace(state,side==='player'?'opponent':'player',r.cardId))))return;
      if(card.id==='pl1-116'){for(const p of pokemonOn(s)){if(!data.cardById(p.cardId)?.isPokemonSP||toolsOf(p).length>=effects.toolCapacity(state,side,p,data.cardById))continue;actions.push({...base,target:p===s.active?'active':'bench',benchIndex:p===s.active?undefined:Number(p.benchSlot)});}return;}
      if(card.id==='SNAP99-evaluation'){if(state.format==='classic'&&snap99EvaluationEligible(state,side))actions.push(base);return;}
      if(type==='AttachedTrainer'){
        const valid=slot=>!(card.id==='gym2-101'||card.id==='gym2-115') || (card.id==='gym2-101'&&data.cardById(slot.cardId)?.name?.startsWith("Brock's")) || (card.id==='gym2-115'&&data.cardById(slot.cardId)?.name?.startsWith("Koga's"));
        if(s.active&&valid(s.active))actions.push({...base,target:'active'});
        if(card.id!=='gym2-115')for(const slot of s.bench)if(slot&&valid(slot))actions.push({...base,target:'bench',benchIndex:Number(slot.benchSlot)});
      }else if(type==='Tool'){
        // Phantom Forces Goodra prevents hand Tool attachments for both players.
        if(state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='xy4-77'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return;
        // Team Flare Hyper Gear must attach to the opponent's Pokemon-EX.
        if(['xy4-97','xy4-98'].includes(card.id)){
          for(const p of pokemonOn(foe))if(data.cardById(p.cardId)?.pokemonEX&&toolsOf(p).length<effects.toolCapacity(state,side,p,data.cardById))
            actions.push({...base,target:p===foe.active?'opponentActive':'opponentBench',benchIndex:p===foe.active?undefined:Number(p.benchSlot)});
          return;
        }
        if(!effects.supportsEffect(card.effect)||!effects.supportsEffect(card.onAttach))return;
        // Battle Stick's printed Bidoof condition is also a placement rule.
        // Enforce it here for player, CPU and test harness alike.
        const validToolTarget=slot=>toolTargetLegal(state,side,card,slot);
        if(s.active&&validToolTarget(s.active)&&toolsOf(s.active).length<effects.toolCapacity(state,side,s.active,data.cardById))actions.push({...base,target:'active'});
        for(const slot of s.bench)if(validToolTarget(slot)&&toolsOf(slot).length<effects.toolCapacity(state,side,slot,data.cardById))actions.push({...base,target:'bench',benchIndex:Number(slot.benchSlot)});
      }else if(type==='Stadium'){
        if(state.format==='classic'&&foe.active?.cardId==='sv3pt5-153'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById))return;
        // XY5 Ninetales Barrier Shrine prevents BOTH players from playing
        // Stadiums directly from the hand, including replacing one in play.
        if(state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='xy5-21'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return;
        const enemySide=side==='player'?'opponent':'player';
        if(state.format==='classic'&&/^Holon/.test(data.cardById(activeStadium(state)?.cardId)?.name||'')&&
          pokemonOn(state.sides[enemySide]).some(p=>p.cardId==='ex13-43'&&!effects.abilitiesSuppressed(state,enemySide,p,data.cardById)))return;
        const ange=state.format==='classic'&&card.id==='me4-75';
        const prism=state.stadium&&data.cardById(state.stadium.cardId)?.name==='Prism Tower';
        if(ange&&!prism)return;
        if((!s.stadiumUsed||ange&&prism)&&effects.supportsEffect(card.effect)&&![state.stadium,state.snap99SecondStadium].some(st=>st&&data.cardById(st.cardId)?.name===card.name)){
          if(card.id==='xy8-145')for(const face of ['selfBench','opponentBench'])actions.push({...base,effectSelection:face});
          else if(card.id==='xy9-110')for(const face of ['selfDown','opponentDown'])actions.push({...base,effectSelection:face});
          else if(card.id==='xy10-94')for(const face of ['selfCP','selfSP'])actions.push({...base,effectSelection:face});
          else actions.push(base);
        }
      }else for(const target of effectChoices(card.effect,effectContext(state,side,{trainerRef:ref})))actions.push({...base,...target});
    });
    // Audino Busybody is a HAND Ability: revealing it heals the Active and
    // clears its condition, then the actual physical Audino enters discard.
    // It is not a Bench ability and does not consume the Supporter quota.
    if(state.format==='classic'&&s.active&&(Number(s.active.damage||0)>0||Object.keys(s.active.conditions||{}).length)&&
      !effects.isActionLocked(state,side,'Ability',data.cardById))for(const [handIndex,ref] of s.hand.entries())
      if(ref.cardId==='bw7-126')actions.push({type:'bw7Busybody',handIndex,cardId:ref.cardId});
    if(state.format==='classic'&&s.active&&s.sharedAbilityUsed?.snap99ZipUp!==s.turnCount&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&!effects.scoopUpBlocked(state,side,s.active,data.cardById)&&eternalZoneCanPlace(state,side,'SNAP99-014')&&!(s.active.cardId==='SNAP99-115'&&!effects.abilitiesSuppressed(state,side,s.active,data.cardById)))s.hand.forEach((ref,handIndex)=>{if(ref.cardId==='SNAP99-014'&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand'))actions.push({type:'snap99ZipHand',handIndex,cardId:ref.cardId,target:'active'});});
    if(state.format==='classic'&&s.swsh8PitchTurn!==state.turnNumber&&!effects.isActionLocked(state,side,'Ability',data.cardById))s.hand.forEach((ref,handIndex)=>{if((data.cardById(ref.cardId)?.reprintOf||ref.cardId)==='swsh8-77'&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'hand'))actions.push({type:'swsh8Pitch',handIndex,cardId:ref.cardId});});
    if(state.format==='classic'&&s.active&&emptyBenchSlots(s).length&&!effects.isActionLocked(state,side,'Ability',data.cardById))for(const [handIndex,ref] of s.hand.entries())if(ref.cardId==='sm7-83')actions.push({type:'sm7FallingStar',handIndex,cardId:ref.cardId,target:'active'});
    // Classic: normal Energy Zone attachment and once-per-turn hand Energy
    // attachment are INDEPENDENT. Hand-attached Basic and Special both count
    // toward the hand attachment; card effects can separately accelerate.
    if(state.format==='classic'&&Number(s.dp7EmperorAuraUntil||0)<Number(state.turnNumber))s.dp7EmperorAuraUntil=0;
    if(state.format==='classic'&&Number(s.dp7EmperorAuraUntil||0)<Number(state.turnNumber)){s.hand.forEach((ref,handIndex)=>{const card=data.cardById(ref.cardId),battery=card?.id==='sm10-58'&&!effects.abilitiesSuppressed(state,side,{cardId:card.id,uid:ref.uid,conditions:{}},data.cardById),crazy=!!card?.specialEnergy&&pokemonOn(s).some(p=>p.cardId==='sm10-157'&&!effects.abilitiesSuppressed(state,side,p,data.cardById));if(card?.aceSpec&&pokemonOn(foe).some(p=>p.cardId==='sv6pt5-40'&&toolsOf(p).length&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById)))return;if(!(battery||card?.specialEnergy||card?.basicEnergy||card?.holonEnergyPokemon)||card.battleEnabled===false&& !card.basicEnergy)return;if((battery||card?.specialEnergy||card?.holonEnergyPokemon)&&effects.isActionLocked(state,side,'SpecialEnergy',data.cardById))return;if((battery||card.specialEnergy)&&state.sides[side==='player'?'opponent':'player']?.active?.cardId==='bw10-23'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))return;if(!battery&&!crazy&&s.handEnergyUsed&&!(s.sm8Harmonics?.turn===state.turnNumber&&pokemonOn(s).some(p=>p.cardId==='sm8-67'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))&&Number(s.xy5GrowthBonus?.turn)!==Number(state.turnNumber)&&Number(s.sm1UnlimitedHandEnergyTurn)!==Number(state.turnNumber))return;const aqValid=slot=>physicalHandEnergyTargetLegal(state,side,card,slot);
       if(aqValid(s.active))actions.push({type:'attachSpecial',handIndex,cardId:card.id,target:'active'});for(const slot of s.bench)if(aqValid(slot))actions.push({type:'attachSpecial',handIndex,cardId:card.id,target:'bench',benchIndex:Number(slot.benchSlot)});});}
    if(state.stadium){const stadium=data.cardById(activeStadium(state)?.cardId),actionEffect=stadium?.effect?.type==='stadiumAction'?stadium.effect.effect:null,used=s.stadiumActionUsedTurn===state.turnNumber&&s.stadiumActionUsedUid===state.stadium.uid;if(actionEffect&&effects.newMoonAllowsStadiumAction(state,side,data.cardById)&&(!used||(stadium?.reprintOf||stadium?.id)==='pl4-91')&&(!['xy5-138','xy10-110'].includes(stadium?.id)||s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&['Fire','Fighting'].includes(c.energyType||c.subtype);} ))&&(stadium?.id!=='ex11-96'||s.deck.length&&s.hand.length<Number(s.handLimit||8)&&pokemonOn(s).some(p=>data.cardById(p.cardId)?.deltaSpecies))&&effectChoices(actionEffect,{...effectContext(state,side),isStadium:true}).length)actions.push({type:'stadiumAction',cardId:stadium.id});}
    if(state.snap99SecondStadium&&effects.snap99HasSign(state,2,null,data.cardById)&&effects.snap99SignNumber(state.snap99SecondStadium)===2&&effectChoices({type:'snap99Pinsir'},{...effectContext(state,side),isStadium:true}).length)actions.push({type:'stadiumAction',cardId:state.snap99SecondStadium.cardId,snap99Second:true});
    if (s.energyAvailable && !s.energyUsed){
      if (s.active&&!s.active.gymEnergyLock&&!effects.isActionLocked(state,side,'EnergyActive',data.cardById)) actions.push({type:'attach',target:'active'});
      s.bench.forEach(slot=>{if(slot&&!slot.gymEnergyLock)actions.push({type:'attach',target:'bench',benchIndex:Number(slot.benchSlot)});});
    }
    const conditions=s.active?.conditions||{};
    // EX Unseen Forces Octillery Super Suction Cups: only while it is Active.
    // It restricts the OPPONENT'S retreat, not its own player's retreat.
    const ex10Octillery=state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex10-10'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById);
    // Rising Rivals Snorlax: the opposing Active cannot retreat while
    // Bad Sleeping Habits is active (and Snorlax remains Asleep).
    const pl2SnorlaxLock=state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='pl2-81'&&
      state.sides[side==='player'?'opponent':'player'].active?.conditions?.sleep&&
      !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById);
    // Dragalge Poison Barrier: a Poisoned Active cannot retreat while an
    // opponent's unsuppressed Dragalge is anywhere in play.
    const xy2PoisonBarrier=state.format==='classic'&&!!s.active?.conditions?.poison&&
      pokemonOn(foe).some(p=>['xy2-71','xyp-XY10'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
    // bw8:block — Snorlax Block and Spiritomb Cursed Whirlpool are continuous Active-only retreat locks.
    const sm12Strangle=state.format==='classic'&&Object.values(s.active?.conditions||{}).some(Boolean)&&pokemonOn(foe).some(p=>p.cardId==='sm12-11'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
    const wpGuard=state.format==='classic'&&foe.active?.cardId==='basep-49'&&!Object.values(foe.active.conditions||{}).some(Boolean)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById);
    if (!wpGuard && !(state.format==='classic'&&['swsh3-91','sv3pt5-139'].includes(foe.active?.cardId)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById)) && !(state.format==='classic'&&conditions.poison&&effects.isActionLocked(state,side,'RetreatPoisoned',data.cardById)) && !sm12Strangle && !xy2PoisonBarrier && !(state.format==='classic'&&['bw8-101','pgo-55','sm35-47'].includes(state.sides[side==='player'?'opponent':'player'].active?.cardId)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById)) && !pl2SnorlaxLock && !ex10Octillery && !s.retreated && s.active && !(state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex2-3'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById)) && Number(s.skyridgeMirageFailedTurn)!==state.turnNumber && !effects.activeSpecialEnergy(state,s.active,data.cardById).some(r=>['ecard2-145','ex8-93','ex10-98','ex15-87','pop5-8'].includes(r.cardId)) && s.bench.length&&(s.active.cardId==='SNAPFLORIO-073'||!neoTrapActive(state,side,s.active,'retreat'))&&(!conditions.sleep&&!conditions.paralysis||
        activeToolsOf(state,s.active).some(ref=>['sm5-122','sm5-122a','sm5-167'].includes(ref.cardId))||
        s.active.cardId==='ex5-33'&&!effects.abilitiesSuppressed(state,side,s.active,data.cardById))&&(s.active.cardId==='SNAPFLORIO-073'||!effects.isLocked(state,s.active,'retreat'))&&data.cardById(s.active.cardId).effect?.type!=='playFossil'&&effects.fossilDittoCopy(state,side,s.active,data.cardById)?.effect?.canRetreat!==false){
      if (s.active.cardId!=='xy4-102'&&spendRetreatEnergy(state,side,s.active,retreatCost(state,side))){
        s.bench.forEach(slot=>{if(slot&&effects.snap99CanEnterActive(state,s,slot))actions.push({type:'retreat',benchIndex:Number(slot.benchSlot)});});
      }
    }
    // Robo Substitute can be voluntarily discarded once in play (never as a retreat).
    if(state.format==='classic'&&s.active?.cardId==='xy4-102'&&s.bench.length)
      actions.push({type:'xy4DiscardRoboSubstitute',target:'active'});
    if(state.format==='classic')for(const p of s.bench)if(p.cardId==='xy4-102')
      actions.push({type:'xy4DiscardRoboSubstitute',target:'bench',benchIndex:Number(p.benchSlot)});
    for(const source of [s.active,...s.bench].filter(Boolean)){
      const sourceCard=data.cardById(source.cardId);if(Number(source.neoDestinyPowerLockUntil||0)>=state.turnNumber)continue;
      const powersSuppressed=effects.abilitiesSuppressed(state,side,source,data.cardById);
      abilitiesFor(sourceCard,source,state).forEach((ability,abilityIndex)=>{
        // Attached Tool/Energy actions remain active even if the Pokémon's printed Powers are suppressed.
        if(powersSuppressed&&!['tool','energy'].includes(ability.printedPowerType))return;
        if(ability.printedPowerType==='power'&&Number(s.dp3PowerLockUntil||0)>=state.turnNumber)return;
        if(state.format==='classic'&&ability.printedPowerType==='power'&&
           state.sides[side==='player'?'opponent':'player']?.active?.cardId==='dp5-98'&&
           !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))return;
        if(ability.name==='Energy Converter'&&source.cardId==='neo3-12'&&!effects.neoConverterChoices({state,side,cardById:data.cardById}).length)return;
        if(ability.name==='Energy Link'&&(!pokemonOn(s).some(p=>p!==source&&toolsOf(p).some(ref=>ref.cardId==='dp7-83'))||
           !Object.values(source.energy||{}).some(n=>Number(n)>0)&&!(source.specialEnergy||[]).length))return;
        // HGSS Prime powers must not advertise inert actions. In particular,
        // Rain Dance / Leaf Trans are indefinitely repeatable for a human,
        // so an empty action would also tempt the CPU into a no-progress loop.
        if(state.format==='classic'&&source.cardId==='hgss1-7'&&
           !s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&c.energyType==='Fire';}))return;
        if(state.format==='classic'&&['hgss1-108','hgssp-HGSS07'].includes(source.cardId)&&(
           !s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&c.energyType==='Water';})||
           !pokemonOn(s).some(p=>data.cardById(p.cardId)?.types?.includes('Water'))))return;
        if(state.format==='classic'&&['hgss1-109','hgssp-HGSS08'].includes(source.cardId)&&(
           pokemonOn(s).length<2||!pokemonOn(s).some(p=>Number(p.energy?.Grass||0)>0||
              (p.specialEnergy||[]).some(ref=>Number((effects.attachedSpecialProvider(state,ref,data.cardById)).Grass||0)>0))))return;
        if(state.format==='classic'&&['hgss1-110','hgssp-HGSS09'].includes(source.cardId)&&
           !Number(s.energyDiscard?.Fire||0)&&!s.discard.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&c.energyType==='Fire';}))return;
        if(source.cardId==='dp5-99'&&ability.name==='Energy Forcing'&&!s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy||c?.specialEnergy;}))return;
        if(source.cardId==='dp5-100'&&ability.name==='Decode'&&!s.deck.length)return;
        // Legends Awakened: avoid advertising Poké-Powers whose printed
        // prerequisites have no legal target/cost. This applies equally to
        // player decisions and CPU action generation.
        if(state.format==='classic'&&source.cardId==='dp6-6'&&!pokemonOn(s).some(p=>p!==source&&(
          Number(p.energy?.Fire||0)>0||(p.specialEnergy||[]).some(ref=>Number((effects.attachedSpecialProvider(state,ref,data.cardById)).Fire||0)>0))))return;
        if(state.format==='classic'&&source.cardId==='dp6-14'&&(
          pokemonOn(s).some(p=>p!==source&&data.cardById(p.cardId)?.name==='Rayquaza')||
          !(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.basicEnergy&&['Fire','Lightning'].includes(data.cardById(ref.cardId)?.subtype))&&
          !['Fire','Lightning'].some(t=>Number(s.energyDiscard?.[t]||0)>0)))return;
        if(state.format==='classic'&&['dp6-36','dp6-38','dp6-39'].includes(source.cardId)&&s.hand.length<2)return;
        if(state.format==='classic'&&source.cardId==='dp6-36'&&(
          !foe.active||!foe.bench.filter(Boolean).length||['Stage 1','Stage 2','Level-Up'].includes(data.cardById(foe.active.cardId)?.stage)))return;
        if(state.format==='classic'&&source.cardId==='dp6-38'&&(
          Number(s.energyDiscard?.Fighting||0)<1&&!(s.discard||[]).some(ref=>{
            const c=data.cardById(ref.cardId);return c?.kind==='energy'&&(c.subtype==='Fighting'||Number(c.effect?.provides?.Fighting||0)>0);
          })))return;
        if(state.format==='classic'&&source.cardId==='dp6-79'&&!pokemonOn(s).some(p=>Number(p.damage||0)>0))return;
        if(state.format==='classic'&&source.cardId==='dp6-81'&&(
          source===s.active||!s.active||!/^Unown(?: \[|\b)/.test(data.cardById(s.active.cardId)?.name||'')))return;

        if(pl1PowerBlocked(state,side,source,ability)||abilityBlockedByStatus(ability,source)||ability.type==='passive'||ability.type==='triggered'||ability.fromDiscard||ability.activeOnly&&source!==s.active||ability.benchOnly&&source===s.active)return;
        if(state.format==='classic'&&sourceCard?.pokemonEx&&ability.printedPowerType==='power'&&
           ['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='ex14-96'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))return;
        // Fellow Boost can only use an actual Basic Energy card in HAND,
        // never the next Energy Zone unit. Don't offer an inert Power.
        if(/^dp1-6[5-8]$/.test(source.cardId)&&s.active===source)return; // Unown Powers need the Bench.
        if(state.format==='classic'&&source.cardId==='sm5-91'&&ability.name==='Change Clothes'&&
           !pokemonOn(s).some(p=>p.tool||(p.extraTools||[]).length))return;
        if(source.cardId==='basep-38'){const places=Number(s.benchLimit||3)>=4?s.bench:pokemonOn(s);if(!['J','O','I','N'].every(letter=>places.some(p=>data.cardById(p.cardId)?.name==='Unown ['+letter+']'))||!s.deck.some(r=>data.cardById(r.cardId)?.kind==='pokemon'))return;}
        if(source.cardId==='dp4-29'){
          // Printed HEAL needs four Unown on the Bench. Classic's normal
          // three-slot Bench cannot hold them; permit exactly one required
          // letter to occupy the Active slot in this shortened format.
          const places=Number(s.benchLimit||3)>=4?s.bench:[s.active,...s.bench].filter(Boolean);
          if((Number(s.benchLimit||3)>=4&&!s.bench.includes(source))||
             !['H','E','A','L'].every(letter=>places.some(p=>data.cardById(p.cardId)?.name==='Unown ['+letter+']')))return;
        }
        if(source.cardId==='hgss3-8'&&(!foe.hand.some(r=>{const c=data.cardById(r.cardId);return c?.kind==='trainer'&&trainerType(c)==='Supporter';})||source!==s.active))return;
        if(source.cardId==='hgss3-20'&&(!s.prizes.length||!s.deck.length))return;
        if(source.cardId==='hgss3-85'&&!s.deck.length)return;
        if(source.cardId==='hgss4-92'&&!s.hand.some(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Grass'))return;
        if(source.cardId==='hgss4-95'&&(source===s.active||!s.active||!(Number(s.active.energy?.Fighting||0)>0||(s.active.specialEnergy||[]).some(r=>Number((effects.attachedSpecialProvider(state,r,data.cardById)).Fighting||0)>0))))return;
        if(source.cardId==='hgss4-7'&&!(s.discard||[]).some(r=>data.cardById(r.cardId)?.kind==='trainer'))return;
        if(source.cardId==='hgss4-96'&&s.hand.length>=6)return;
        if(source.cardId==='hgss3-83'&&(!pokemonOn(s).some(p=>p!==source&&(Number(p.energy?.Lightning||0)>0||(p.specialEnergy||[]).some(r=>{const q=effects.attachedSpecialProvider(state,r,data.cardById);return Number(q.Lightning||0)>0||Number(q.Miracle||0)>0||Number(q.Rainbow||0)>0;})))))return;
        if(source.cardId==='hgss2-13'&&ability.name==='Wash Out'&&(!s.active||!s.bench.some(p=>Number(p?.energy?.Water||0)>0||(p?.specialEnergy||[]).some(r=>{const q=effects.attachedSpecialProvider(state,r,data.cardById);return Number(q.Water||0)>0||Number(q.Miracle||0)>0||Number(q.Rainbow||0)>0;}))))return;
        if(ability.effect?.rule==='xy9:giantWaterShuriken'&&!s.hand.some(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Water'))return;
        if(source.cardId==='hgss2-16'&&ability.name==='Water Acceleration'&&!s.hand.some(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&c.subtype==='Water';}))return;
        if(source.cardId==='hgss2-7'&&ability.name==='Leap Frog'&&!s.bench.some(p=>data.cardById(p?.cardId)?.types?.includes('Water')))return;
        if(source.cardId==='hgss2-5'&&ability.name==='Magical Trans'&&(!pokemonOn(s).some(p=>Number(p.energy?.Psychic||0)>0||(p.specialEnergy||[]).some(r=>{const q=effects.attachedSpecialProvider(state,r,data.cardById);return Number(q.Psychic||0)>0||Number(q.Miracle||0)>0||Number(q.Rainbow||0)>0;}))||pokemonOn(s).length<2))return;
        if(ability.name==='Call Energy'&&(source!==s.active||Number(source.dp5CallEnergyUsedTurn)===s.turnCount||s.bench.length>=Number(s.benchLimit||3)||!s.deck.some(ref=>data.cardById(ref.cardId)?.battleEnabled&&data.cardById(ref.cardId)?.kind==='pokemon'&&data.cardById(ref.cardId)?.stage==='Basic')))return;
        if(source.cardId==='dp4-57'&&(!s.bench.includes(source)||!pokemonOn(s).some(p=>p!==source&&toolsOf(p).length<effects.toolCapacity(state,side,p,data.cardById))))return;
        if(source.cardId==='dp4-9'&&!s.bench.some(p=>Number(p.energy?.Water||0)>0||Number(p.energy?.Fighting||0)>0||(p.specialEnergy||[]).some(ref=>{const prov=effects.attachedSpecialProvider(state,ref,data.cardById);return Number(prov.Water||0)+Number(prov.Fighting||0)>0;})))return;
        if(source.cardId==='dp1-2'&&state.sides[side==='player'?'opponent':'player'].bench.filter(Boolean).length<4)return;
        if(source.cardId==='dp2-5'&&ability.name==='Kind Egg'&&!(source.stack||[]).some(id=>data.cardById(id)?.name==='Happiny'))return;
        if(source.cardId==='dp2-37'&&ability.name==='ITEM'&&(!['dp2-37','dp2-65','dp2-66','dp2-67'].every(id=>s.bench.some(p=>p.cardId===id))||!s.deck.some(ref=>data.cardById(ref.cardId)?.kind==='trainer')||s.hand.length>=Number(s.handLimit||8)))return;
        if(source.cardId==='dp2-65'&&ability.name==='EQUIP'&&!pokemonOn(s).some(p=>p!==source&&!p.tool&&!(p.extraTools||[]).length))return;
        if(source.cardId==='dp2-67'&&ability.name==='THROW'&&!s.hand.length)return;
        if(source.cardId==='dp2-11'&&ability.name==='Lure Ring'&&!state.sides[side==='player'?'opponent':'player'].bench.some(p=>Number(data.cardById(p.cardId)?.hp||0)>=100))return;
        if(source.cardId==='dp1-3'&&(!(source.stack||[]).some(id=>data.cardById(id)?.name==='Elekid')||!pokemonOn(s).some(p=>p!==source&&(Number(p.energy?.Lightning||0)>0||(p.specialEnergy||[]).some(r=>Number((effects.attachedSpecialProvider(state,r,data.cardById)).Lightning||0)>0)))))return;
        if(source.cardId==='dp1-14'&&(!state.sides[side==='player'?'opponent':'player'].bench.some(p=>p?.stack?.length>1)))return;
        if((data.cardById(source.cardId)?.reprintOf||source.cardId)==='dp1-120'&&!state.sides[side==='player'?'opponent':'player'].hand.length)return;
        if((data.cardById(source.cardId)?.reprintOf||source.cardId)==='dp1-121'&&!s.deck.length)return;
        if((data.cardById(source.cardId)?.reprintOf||source.cardId)==='dp1-122'&&((s.prizes||[]).length<=(state.sides[side==='player'?'opponent':'player'].prizes||[]).length||!state.sides[side==='player'?'opponent':'player'].bench.filter(Boolean).length))return;
        if(source.cardId==='ex15-95'&&!s.hand.some(ref=>data.cardById(ref.cardId)?.basicEnergy))return;
        // Altaria ex Extra Boost is also HAND-only, and it needs an allied
        // Stage 2 Pokémon-ex. Hide the Power when it has no legal outcome,
        // for human players and all CPU difficulty settings alike.
        // Secret Wonders: do not offer an activated Power with no legal result.
        if(source.cardId==='dp3-2'&&!s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&c.subtype==='Water';}))return;
        if(source.cardId==='dp3-7'&&Number(s.dp3TelepassUsedTurn)===state.turnNumber)return;
        if(source.cardId==='dp3-7'&&!foe.discard.some(ref=>data.cardById(ref.cardId)?.trainerType==='Supporter'))return;
        if(source.cardId==='dp3-19'&&!(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.types?.includes('Water')&&data.cardById(ref.cardId)?.kind==='pokemon'))return;
        if(source.cardId==='dp3-32'&&Number(s.dp3AllyKoPreviousTurn)!==state.turnNumber-1)return;
        if(source.cardId==='dp3-36'&&(Number(s.dp3AllyKoPreviousTurn)!==state.turnNumber-1||(!Object.values(s.energyDiscard||{}).some(x=>x>0)&&!(s.discard||[]).some(ref=>data.cardById(ref.cardId)?.basicEnergy))))return;
        if(source.cardId==='dp3-39'&&!['Unown [S]','Unown [E]','Unown [T]'].every(name=>s.bench.some(slot=>data.cardById(slot.cardId)?.name===name)))return;
        if(source.cardId==='dp3-70'&&(s.hand.length!==1||!['Unown [O]','Unown [N]','Unown [E]'].every(name=>s.bench.some(slot=>data.cardById(slot.cardId)?.name===name))))return;
        if(source.cardId==='dp3-69'&&!['Unown [N]','Unown [O]','Unown [D]'].every(name=>s.bench.some(slot=>data.cardById(slot.cardId)?.name===name)))return;
        if(source.cardId==='dp3-71'&&(source===s.active||!foe.deck.length))return;
        if(source.cardId==='dp3-72'&&(source===s.active||s.deck.length))return;
        if(source.cardId==='dp3-44'&&(source===s.active||!Object.keys(s.active?.conditions||{}).length))return;
        if(source.cardId==='dp3-67'&&!s.hand.some(ref=>data.cardById(ref.cardId)?.name==='Jynx'))return;

        if(source.cardId==='dp3-8'&&(!Number(source.damage||0)||!pokemonOn(s).some(p=>data.cardById(p.cardId)?.name==='Gastrodon West Sea')))return;
        if(source.cardId==='dp3-25'&&!(Number(s.energyDiscard?.Lightning||0)>0||(s.discard||[]).some(ref=>{const c=data.cardById(ref.cardId);return c?.kind==='energy'&&(c.subtype==='Lightning'||Number(c.effect?.provides?.Lightning||0)>0);})))return;
        if(source.cardId==='dp3-60'&&(!s.active||source!==s.active||Number(source.damage||0)<=0||Number(effectiveEnergy(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active).Water||0)<=0))return;
        if(source.cardId==='ex15-90'&&(!s.hand.some(ref=>data.cardById(ref.cardId)?.basicEnergy)||
          !pokemonOn(s).some(p=>{const c=data.cardById(p.cardId);return c?.pokemonEx&&c.stage==='Stage 2';})))return;
        if(source.cardId==='ex15-8'&&(Number(source.damage||0)<40||!Array.isArray(source.stack)||source.stack.length<2||!s.deck.some(ref=>/^(?:Ninetales|Ninetales ex)(?: δ)?$/.test(data.cardById(ref.cardId)?.name||''))))return;
        if(source.cardId==='ex14-18'&&Number(s.ex14DeltaSignTurn)===state.turnNumber)return;
        if(source.cardId==='ex5-16'&&Number(s.ex5HealDanceUsedTurn)===state.turnNumber)return;
        if(['ex5-23','ex5-25','ex5-26','ex5-30'].includes(source.cardId)&&Number(s.ex5TemperamentalWeatherTurn)===Number(s.turnCount))return;
        // LuckyDex has a three-slot Bench, so Crawdaunt ex Splash Back only
        // becomes actionable once the opposing Bench is actually full.
        if(source.cardId==='ex13-99'){
          const enemy=state.sides[side==='player'?'opponent':'player'];
          if((enemy?.bench||[]).filter(Boolean).length<Math.min(3,Number(enemy?.benchLimit||3)))return;
        }
        if(ability.name==='Propagation'||['swsh12RevivingFlame','bw9:propagation','bw10:propagation'].includes(ability.effect?.rule))return; // discard-zone only
        if(ability.vstarPower&&s.vstarPowerUsed)return;
        if(ability.name==='Star Alchemy'&&(!s.deck.length||s.hand.length>=Number(s.handLimit||10)))return;
        // Mesprit Psychic Bind blocks Powers, never printed Poké-Bodies.
        if(state.format==='classic'&&ability.printedPowerType==='power'&&Number(s.dp6PsychicBindUntil||-1)>=Number(state.turnNumber))return;
        if(state.format==='classic'&&ability.printedPowerType==='power'&&Number(s.hgss4PowersLockedUntil||-1)>=Number(state.turnNumber))return;

        // Form Change / Temperament are family-wide limits, not per-card
        // limits.  The same slot can change artwork and card ID mid-turn.
        if(ability.formGroup){
          if((s.dp6FormUsed||{})[ability.formGroup]===s.turnCount)return;
          const family=ability.formGroup;
          const eligible=ref=>{const c=data.cardById(ref.cardId);
            return c?.kind==='pokemon'&&c?.id!==source.cardId&&
              (family==='deoxys'?c?.name==='Deoxys'||c?.setId==='dp6'&&[1,24,25,26].includes(Number(c.number)):
                c?.setId==='dp6'&&[48,49,50,51].includes(Number(c.number)));
          };
          if(!s.deck.some(eligible))return;
        }
        // Nurse Call is once per player turn across ALL Blissey copies.
        if(ability.name==='Nurse Call'&&(s.pl1NurseCallUsedTurn===s.turnCount||!s.hand.length))return;
        // BW7 once-per-turn or repeatable Abilities cannot be offered as
        // no-ops to either the human or advanced CPU.
        if(source.cardId==='bw7-31'&&!s.hand.some(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&c.subtype==='Water';}))return;
        if(['bw7-49','bwp-BW61','bw7-142'].includes(source.cardId)&&source===s.active)return;
        if(source.cardId==='bw7-63'&&!(pokemonOn(foe).length>1&&pokemonOn(foe).some(p=>Number(p.damage||0)>=10)))return;
        if(source.cardId==='bw7-68'&&Number(s.bw7LongDistanceHypnosisTurn)===Number(s.turnCount))return;
        if(source.cardId==='bw7-108'&&!s.hand.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.stage==='Basic'))return;
        if(state.format==='classic'&&source.cardId==='sm3-53'&&(foe.bench.length>=Number(foe.benchLimit||3)||!foe.hand.some(r=>{const c=data.cardById(r.cardId);return c?.kind==='pokemon'&&c.stage==='Basic';})))return;
        // XY2 Ability legality: do not offer repeatable no-op actions to CPU.
        if(state.format==='classic'&&source.cardId==='xy2-7'&&!s.hand.some(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.energyType==='Grass'))return;
        if(state.format==='classic'&&source.cardId==='xy2-23'&&(
          !pokemonOn(s).some(p=>p!==source&&!data.cardById(p.cardId)?.pokemonEx&&!data.cardById(p.cardId)?.pokemonEX)||
          Object.values(s.energyDiscard||{}).reduce((n,v)=>n+Number(v||0),0)+s.discard.filter(r=>data.cardById(r.cardId)?.basicEnergy).length<3))return;
        if(state.format==='classic'&&source.cardId==='xy2-40'&&(
          !pokemonOn(s).some(p=>p!==source&&Number(p.damage||0)>=10)))return;
        if(state.format==='classic'&&source.cardId==='xy2-74'&&(
          !source.damage||!Object.values(source.energy||{}).some(n=>Number(n)>0)&&!(source.specialEnergy||[]).length))return;
        // BW10 repeatable powers are only offered when a real legal move
        // exists: otherwise the advanced CPU repeatedly selects an inert action.
        if(state.format==='classic'&&source.cardId==='bw10-2'&&
          (!s.hand||s.hand.length>=Number(s.handLimit||8)||
           !pokemonOn(s).some(p=>p.tool||(p.extraTools||[]).length)))return;
        if(state.format==='classic'&&source.cardId==='bw10-74'&&
          (pokemonOn(s).length<2||!pokemonOn(s).some(p=>(p.specialEnergy||[]).some(r=>['bw8-127','bw9-106','bw10-91'].includes(r.cardId)))))return;
        if(state.format==='classic'&&source.cardId==='bw10-104'&&
          (pokemonOn(foe).length<2||!pokemonOn(foe).some(p=>Number(p.damage||0)>=10)))return;
        // Noble Victories Dynamotor requires real discarded Lightning Energy
        // and a Bench destination; do not offer a silent no-op to CPU/player.
        if(state.format==='classic'&&source.cardId==='bw3-40'&&(
          !s.bench.length||!(Number(s.energyDiscard?.Lightning||0)>0||(s.discard||[]).some(ref=>{
            const c=data.cardById(ref.cardId);return !!c?.basicEnergy&&c.energyType==='Lightning';
          }))))return;
        // Black & White Abilities cannot offer inert repeatable CPU actions.
        if(state.format==='classic'&&['bw1-20','bwp-BW21'].includes(source.cardId)&&!s.hand.some(ref=>{const c=data.cardById(ref.cardId);return c?.basicEnergy&&c.energyType==='Fire';}))return;
        if(state.format==='classic'&&source.cardId==='bw1-57'&&!pokemonOn(s).some(p=>Number(p.damage||0)>=10&&pokemonOn(s).some(q=>q!==p&&Number(q.damage||0)+10<maxHp(state,side,q))))return;
        if(state.format==='classic'&&source.cardId==='bw1-76'&&(
          pokemonOn(s).length<2||!pokemonOn(s).some(p=>Number(p.energy?.Metal||0)>0||(p.specialEnergy||[]).some(ref=>Number((effects.attachedSpecialProvider(state,ref,data.cardById)).Metal||0)>0))))return;
        // Do not offer an inert hand-Energy Ability to the CPU or player.
        // This checks *physical hand* cards, never the fresh Energy Zone.
        if(source.cardId==='xy7-49'&&ability.name==='Magnetic Warp'&&!s.bench.length)return;
        if(source.cardId==='xy7-6'&&ability.name==='Poisonous Nest'&&
           !['player','opponent'].some(w=>{
             const slot=state.sides[w].active;
             return slot&&!slot.conditions?.poison&&
               !effects.effectiveTypes(state,w,slot,data.cardById).includes('Grass')&&
               !(w!==side&&data.cardById(slot.cardId)?.ancientTrait?.name==='θ Stop')&&
               !effects.statusIsPrevented(state,slot,data.cardById,'poison');
           }))return; // Never offer a no-op to the CPU or player.
        if(source.cardId==='xy6-10'&&ability.name==='Wing Buzz'&&(!s.hand.length||!foe.deck.length))return;
        // Ultra Prism: do not offer conditional Abilities as no-op CPU actions.
        // Breath of the Leaves is Active-only, once per turn, and heals only
        // damaged Pokemon with attached Energy (not unused Energy Zone units).
        if(state.format==='classic'&&(source.cardId.startsWith('sm5-')||data.cardById(source.cardId)?.reprintOf?.startsWith('sm5-'))){
          if(ability.name==='Psychic Transfer'&&(
            pokemonOn(s).length<2||!pokemonOn(s).some(p=>Number(p.energy?.Psychic||0)>0||
              (p.specialEnergy||[]).some(ref=>{
                const c=data.cardById(ref.cardId),provides=ref.provides||c?.effect?.provides||{};
                return Number(provides.Psychic||provides.Rainbow||provides.Miracle||0)>0||
                  ['sm5-138','sm5-171','sm5-136'].includes(ref.cardId);
              }))))return;
          if(ability.name==='Breath of the Leaves'&&(
            source!==s.active||!pokemonOn(s).some(p=>Number(p.damage||0)>0&&
            (Object.values(p.energy||{}).some(n=>Number(n)>0)||(p.specialEnergy||[]).length))))return;
          if(ability.name==='Illuminate'&&!s.deck.some(ref=>{
            const c=data.cardById(ref.cardId);return c?.kind==='pokemon'&&c.types?.includes('Fairy');
          }))return;
          if(ability.name==='Precognitive Aura'&&(
            !pokemonOn(s).some(p=>data.cardById(p.cardId)?.name==='Garchomp')||!s.deck.length))return;
        }
        if(ability.requiresBasicEnergyFromHand&&!s.hand.some(ref=>{
          const card=data.cardById(ref.cardId);
          return card?.basicEnergy&&card.subtype===ability.requiresBasicEnergyFromHand;
        }))return;
        // An unlimited information-only Ability must not consume every CPU action.
        if(ability.name==='Blinking Lights'&&source.cardId==='sm12-72'&&(!foe.deck.length||(side==='opponent'&&source.sm12InspectedTop===foe.deck[0].uid)))return;
        if(ability.name==='Rocket Brain'&&!pokemonOn(s).some(p=>String(data.cardById(p.cardId)?.name||'').startsWith("Team Rocket's ")&&p.damage>=10&&pokemonOn(s).some(q=>q!==p)))return;
        const used=(s.abilityUsed||{})[s.swsh45TransformedTurns?.[source.uid]===s.turnCount?source.uid+':name:'+ability.name:source.uid+':'+abilityIndex];if(ability.oncePerTurn!==false&&used===s.turnCount)return;
        if(ability.lentalSharedOnce==='scavenge'&&s.lentalScavengeUsedTurn===s.turnCount)return;
        if(ability.name==='Form Change'&&[s.ex8FormChangeTurn,s.ex9FormChangeTurn,s.ex13FormChangeTurn].some(t=>Number(t)===Number(state.turnNumber)))return;
        if(ability.name==='Duplicate'&&s.sharedAbilityUsed?.duplicate===s.turnCount)return;
        if(ability.sharedOncePerTurn&&s.sharedAbilityUsed?.[ability.sharedOncePerTurn]===s.turnCount)return;
        const base={type:'ability',cardId:source.cardId,abilityIndex,target:source===s.active?'active':'bench',...((source.snap99TransformCard||effects.isFossilDitto(source))?{choiceLabel:ability.name}:ability.name==='Star Alchemy'?{choiceLabel:'Star Alchemy'}:{})};if(source!==s.active)base.benchIndex=Number(source.benchSlot);
        for(const target of effectChoices(ability.effect,effectContext(state,side,{},source))){const victim=target.target==='opponentActive'?foe.active:target.target==='opponentBench'?foe.bench.find(p=>Number(p.benchSlot)===Number(target.benchIndex)):null;if(victim&&effects.guardianOfLove(state,side==='player'?'opponent':'player',victim,data.cardById))continue;const a={...base};if(target.target)a.effectTarget=target.target;if(target.benchIndex!=null)a.effectBenchIndex=target.benchIndex;if(target.effectEnergyType)a.effectEnergyType=target.effectEnergyType;actions.push(a);}
      });
    }
    if(state.format==='classic'&&Number(state.xy7HexManiacUntil||0)<Number(state.turnNumber)&&
       !['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='bw6-54'&&toolsOf(p).length&&
       !p.abilitySuppressed))&&s.bench.length<Number(s.benchLimit||3)&&
       [ ...new Set([...Object.entries(s.energyDiscard||{}).filter(([,n])=>Number(n)>0).map(([t])=>t),
         ...s.discard.filter(ref=>data.cardById(ref.cardId)?.basicEnergy).map(ref=>data.cardById(ref.cardId).energyType)])].length>=3){
      s.bw6RebirthUsed=s.bw6RebirthUsed||{};
      for(const ref of s.discard){const mon=data.cardById(ref.cardId);
        if(mon?.name!=='Ho-Oh-EX'||mon.setId!=='bw6'||s.bw6RebirthUsed[ref.uid]===s.turnCount)continue;
        actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      }
    }
    // Darkrai-GX Restoration is used from the discard pile, NOT from a
    // Pokémon already in play. It must exist in the real physical discard.
    if(state.format==='classic'&&Number(state.xy7HexManiacUntil||0)<Number(state.turnNumber)&&
       s.bench.length<Number(s.benchLimit||3)){
      s.sm3RestorationUsed=s.sm3RestorationUsed||{};
      for(const ref of s.discard||[]){
        if(!['sm3-88','sm3-88a','sm3-139','sm3-158','sma-SV70'].includes(ref.cardId)||
          s.sm3RestorationUsed[ref.uid]===s.turnCount)continue;
        // Glaceon-GX Freezing Gaze names GX Abilities in the *discard* as
        // well as in play or hand. Do not offer Restoration through this gate.
        if(effects.abilitiesSuppressed(state,side,{cardId:ref.cardId,uid:ref.uid},data.cardById))continue;
        actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      }
    }
    // Restored Pokémon Prehistoric Call and Exeggcute Propagation are
    // activated from the discard zone. They must never be offered as
    // ordinary in-play board powers or silently mutate the energy ledger.
    if(state.format==='classic'&&Number(state.xy7HexManiacUntil||0)<Number(state.turnNumber)){
      s.bw10DiscardAbilityUsed=s.bw10DiscardAbilityUsed||{};
      for(const ref of s.discard||[]){
        if(!['bw10-3','bw10-27','bw10-53','bw10-102','bw9-4'].includes(ref.cardId))continue;
        if(s.bw10DiscardAbilityUsed[ref.uid]===Number(s.turnCount))continue;
        if(!data.cardById(ref.cardId)?.battleEnabled||effects.isActionLocked(state,side,'Ability',data.cardById)||effects.abilitiesSuppressed(state,side,ref,data.cardById,'discard')||!effects.effectOperationAllowed({state,side,cardById:data.cardById,isAbility:true},{kind:'takeDiscardCard'}))continue;
        if(['bw9-4','bw10-102'].includes(ref.cardId)&&(s.hand.length>=Number(s.handLimit||8)||effects.slimeMoldActive(state,side,data.cardById)))continue;
        actions.push({type:'bw10DiscardAbility',cardId:ref.cardId,sourceUid:ref.uid});
      }
    }
    if(state.format==='classic'){
      if(s.hand.filter(x=>data.cardById(x.cardId)?.name!=='Grant').length>=2)for(const ref of s.discard||[])if(['swsh10-144','swsh10-185','swsh10-203'].includes(data.cardById(ref.cardId)?.reprintOf||ref.cardId)&&data.cardById(ref.cardId)?.battleEnabled)actions.push({type:'swsh10GrantRecover',cardId:ref.cardId,sourceUid:ref.uid});
      if(emptyBenchSlots(s).length&&!effects.isActionLocked(state,side,'Ability',data.cardById))for(const ref of s.discard||[])if(['swsh12-140','swsh12-187'].includes(ref.cardId)&&data.cardById(ref.cardId)?.battleEnabled&&eternalZoneCanPlace(state,side,ref.cardId)&&s.swsh12RevivingUsed?.[ref.uid]!==s.turnCount&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'discard'))actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      if(emptyBenchSlots(s).length&&!effects.isActionLocked(state,side,'Ability',data.cardById)&&eternalZoneCanPlace(state,side,'swsh11-66'))for(const ref of s.discard||[])if((data.cardById(ref.cardId)?.reprintOf||ref.cardId)==='swsh11-66'&&s.swsh11GateUsed?.[ref.uid]!==s.turnCount&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'discard'))actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      if(!s.hand.length&&emptyBenchSlots(s).length&&!effects.isActionLocked(state,side,'Ability',data.cardById))for(const ref of s.discard||[])if(ref.cardId==='swsh9-37'&&!effects.abilitiesSuppressed(state,side,ref,data.cardById,'discard')&&eternalZoneCanPlace(state,side,ref.cardId))actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      if(emptyBenchSlots(s).length&&!effects.isActionLocked(state,side,'Ability',data.cardById))for(const ref of s.discard||[])if(['sm8-97','smp-SM151'].includes(ref.cardId)&&s.sm8DoorUsed?.[ref.uid]!==s.turnCount&&!effects.abilitiesSuppressed(state,side,ref,data.cardById))actions.push({type:'abilityDiscard',cardId:ref.cardId,sourceUid:ref.uid});
      if(emptyBenchSlots(s).length&&sm11LightningCards(s,state)>=4&&!effects.isActionLocked(state,side,'Ability',data.cardById))s.hand.forEach((ref,handIndex)=>{if(ref.cardId==='sm11-66'&&!effects.abilitiesSuppressed(state,side,ref,data.cardById))actions.push({type:'sm11ElectricSwamp',cardId:ref.cardId,sourceUid:ref.uid,handIndex});});
      if(foe.deck.length)s.hand.forEach((ref,handIndex)=>{if(ref.cardId==='sm8-165'&&!effects.abilitiesSuppressed(state,side,ref,data.cardById))actions.push({type:'sm8HandAbility',cardId:ref.cardId,sourceUid:ref.uid,handIndex});});
    }
    // BW5 Slowbro Airhead: even Prize counts (2/4/6) prohibit its attacks.
    const bw5Airhead=state.format==='classic'&&['bw5-24','pgo-58','pgo-77'].includes(s.active?.cardId)&&
      !effects.abilitiesSuppressed(state,side,s.active,data.cardById)&&[2,4,6].includes(Number(s.prizes?.length||0));
    const sm8Shady=state.format==='classic'&&data.cardById(s.active?.cardId)?.prismStar&&['player','opponent'].some(w=>state.sides[w].bench.some(p=>p.cardId==='sm8-93'&&!effects.abilitiesSuppressed(state,w,p,data.cardById)));
    const swsh7Slaking=state.format==='classic'&&activeStadium(state)&&data.cardById(s.active?.cardId)?.abilities?.some(a=>a.effect?.rule==='swsh7ActFreely')&&!effects.abilitiesSuppressed(state,side,s.active,data.cardById);
    const windupArm=state.format==='classic'&&activeToolsOf(state,s.active).some(r=>r.cardId==='swsh11-170');
    if (s.active&&s.sv3GeetaTurn!==state.turnNumber&&!swsh7Slaking&&!sm8Shady&&!bw5Airhead&&(!conditions.paralysis||windupArm)&&Number(s.active.ex11AttackLockUntil||0)!==Number(state.turnNumber)){
      for(const entry of attackOptions(state,side)){
        const {cardId:attackCardId,attackIndex,attack}=entry;
        if(!openingAttackAllowed(state,side,s.active,attack))continue;
        if(state.format==='classic'&&attackCardId==='swshp-SWSH273'&&attack.name==='Submerge Silently'&&(state.firstSide===side||s.turnCount!==1))continue;
        if(state.format==='classic'&&attackCardId==='sv6-10'&&attack.name==='Slowing Perfume'&&(state.firstSide===side||s.turnCount!==1))continue;
        if(state.format==='classic'&&['sv6-94','sv6-197'].includes(attackCardId)&&attack.name==='Scream'&&(state.firstSide===side||s.turnCount!==1))continue;
        if(attack.name==='Cold Snap'&&s.sm12ColdSnapTurn===s.turnCount-1)continue;
        if(attackCardId==='sm8-106'&&attack.name==='Nightcap'&&foe.prizes.length!==2)continue;
        if ((attack.gxAttack||/\bGX\b/i.test(attack.name||''))&&(s.sm11GxLocked||s.gxAttackUsed&&!(state.format==='classic'&&s.sm12WaterGxTurn===state.turnNumber&&effects.effectiveTypes(state,side,s.active,data.cardById).includes('Water'))&&!(state.format==='classic'&&data.cardById(attackCardId)?.name==='Zygarde-GX'&&s.sm6BonnieTurn===state.turnNumber)))continue;
        // SM5 conditional Eclipse GX attacks cannot be declared while tied/ahead on Prizes.
        if(state.format==='classic'&&(attackCardId.startsWith('sm5-')||data.cardById(attackCardId)?.reprintOf?.startsWith('sm5-'))&&
          ["Moon's Eclipse-GX","Sun's Eclipse-GX"].includes(attack.name)&&
          s.prizes.length<=foe.prizes.length)continue;
        if(state.format==='classic'&&attackCardId==='sm5-73'&&attack.name==='Sneaky Smash'&&
           (side===state.firstSide||Number(s.turnCount)!==1))continue;
        if(state.format==='classic'&&attackCardId==='xy11-88'&&attack.name==='Stall'&&
           (state.turnNumber!==2||side===state.firstSide||s.turnCount!==1))continue;
        if(state.format==='classic'&&attack.name==='Angelite'&&s.lastAttackName==='Angelite'&&s.lastAttackOwnTurn===s.turnCount-1)continue;
        if(state.format==='classic'&&(['pl3-145','cel25c-145_A'].includes(s.active.cardId)||s.active.cardId==='dpp-DP46')&&attack.name==='Dragon Rush'&&Number(s.active.pl3DragonRushUsedTurn||-100)===Number(state.turnNumber)-2)continue;
        if(state.format==='classic'&&foe.active?.cardId==='sm3-6'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',foe.active,data.cardById)&&data.cardById(s.active.cardId)?.stage==='Basic')continue;
        if(attack.vstarPower&&s.vstarPowerUsed)continue;
        if(state.format==='classic'&&Number(s.active?.bw9NoAttackUntil||0)>=Number(state.turnNumber))continue;
        if(state.format==='classic'&&Number(s.active?.xy4ChronoWindUntil||0)>=Number(state.turnNumber))continue;
        if(state.format==='classic'&&s.active.cardId==='ex16-13'&&attack.name==='Critical Move'&&Number(s.active.ex16CriticalMoveBlockedUntil||0)>=state.turnNumber)continue;
        if(state.format==='classic'&&s.active.cardId==='ex16-94'&&attack.name==='Slashing Strike'&&Number(s.active.ex16SlashingStrikeLockedUntil||0)>=state.turnNumber)continue;
        if(state.format==='classic'&&s.active.cardId==='ex14-89'&&attack.name==='Mega Burn'&&Number(s.active.ex14MegaBurnLockUntil||0)>=Number(state.turnNumber))continue;
        if(s.active?.dp3EncoreAttack&&Number(s.active.dp3EncoreUntil)>=state.turnNumber&&attack.name!==s.active.dp3EncoreAttack)continue;
        if(state.format==='classic'&&s.active.cardId==='pl1-16'&&Number(s.active.pl1LastAttackTurn||-1)===state.turnNumber-2&&!effects.abilitiesSuppressed(state,side,s.active,data.cardById))continue;
        if(attack.effect?.type==='snap99ShieldLaunch'&&!effects.snap99BubbleIntact(s.active))continue;
        if(attack.requiresAsleep&&!conditions.sleep)continue;
        if(conditions.sleep&&!windupArm&&!attack.allowAsleep&&!(state.format==='classic'&&((s.active.cardId==='ex6-15'&&attack.name==='Toss and Turn')||(s.active.cardId==='sm2-114'&&attack.name==='Hypno Roll'))))continue;
        if(state.format==='classic'&&['ex4-3','ex4-9','cel25c-9_A'].includes(s.active.cardId)&&!effects.abilitiesSuppressed(state,side,s.active,data.cardById)){
          const team=s.active.cardId==='ex4-3'?"Team Aqua's":"Team Magma's";
          if(['player','opponent'].flatMap(who=>pokemonOn(state.sides[who])).filter(slot=>data.cardById(slot.cardId)?.name?.startsWith(team)).length<=3)continue;
        }
        if(state.format==='classic'&&['player','opponent'].some(w=>{const defender=state.sides[w].active;if(!defender||effects.abilitiesSuppressed(state,w,defender,data.cardById))return false;const name=data.cardById(s.active.cardId)?.name||'';return defender.cardId==='ex5-93'?/^(?:Kyogre ex|Rayquaza ex)$/.test(name):defender.cardId==='ex5-94'?/^(?:Groudon ex|Rayquaza ex)$/.test(name):false;}))continue;
        if(s.active?.dp7LinkLightningReady===state.turnNumber&&!(entry.previous&&data.cardById(entry.cardId)?.name==='Raichu'))continue;
        if (!(state.format==='classic'&&data.cardById(s.active.cardId)?.stage==='Baby'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='neo4-5'&&!(state.sides[side==='player'?'opponent':'player'].active?.conditions?.sleep||state.sides[side==='player'?'opponent':'player'].active?.conditions?.confusion||state.sides[side==='player'?'opponent':'player'].active?.conditions?.paralysis)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById)) && !(s.active.gym2UsedAttacks?.[attack.name]) && !(attack.name==='Bubbles'&&s.active.gym2BubblesLockTurn===state.turnNumber) && !(attack.name==='Earthdrill'&&s.active.cardId==='gym2-22'&&s.active.gym2LieLowTurn!==state.turnNumber-2) && effects.passiveAttackAllowed(state,side,s.active,data.cardById)&&!effects.isLocked(state,s.active,'attack',attack.name)&&!neoAttackLocked(state,side,s.active,attack.name)&&(snap99EvaluationStates.has(state)||effects.canPayCost(snap99AttackEnergy(state,side,s.active),attackCost(state,side,attack))||state.format==='classic'&&['bw8-18','bw8-131'].includes(s.active.cardId)&&activeToolsOf(state,s.active).some(r=>r.cardId==='bw8-130'))){
          const choices=effectChoices(attack.effect,{...effectContext(state,side),isAttack:true,attack});
          // Fire Spin's two-Energy use cost used to create one *attack* action
          // per attached Energy type. That produced duplicate Fire Spin choices.
          // Classic resolves this use cost as one attack, discarding two Energy
          // in the effect resolver's normal deterministic order.
          const automaticCost=state.format==='classic'&&attack.effect?.type==='discardEnergyCard'&&attack.effect?.target==='self'&&attack.effect?.useCost;
          if(automaticCost&&!effects.fossilDittoCopy(state,side,s.active,data.cardById)&&attack.effect.strictEnergyType&&attack.effect.energyType&&!Number(s.active.energy?.[attack.effect.energyType]||0)&&!(s.active.specialEnergy||[]).some(ref=>Number((effects.attachedSpecialProvider(state,ref,data.cardById))[attack.effect.energyType]||0)>0))continue;
          for(const target of automaticCost?(choices.length?[{}]:[]):choices)actions.push({type:'attack',attackIndex,attackCardId,cardId:s.active.cardId,...target});
          if(state.format==='classic'&&s.active.cardId==='SNAPFOUNJA-032'&&effects.canPayCost(effectiveEnergy(state,side,s.active),attackCost(state,side,attack)+'C'))for(const b of state.sides[side==='player'?'opponent':'player'].bench){
            actions.push({type:'attack',attackIndex,attackCardId,cardId:s.active.cardId,target:'opponentBench',benchIndex:Number(b.benchSlot)});
          }
        }
      }
    }
    if(state.format==='classic'&&s.active&&foe.active&&s.sv3GeetaTurn!==state.turnNumber&&!(state.xy5BarrageSecond?.side===side&&Number(state.xy5BarrageSecond.turn)===state.turnNumber))for(const entry of benchAttackOptions(state,side)){
      const slot=attackSource(state,side,entry),attack=entry.attack;
      if(!openingAttackAllowed(state,side,slot,attack))continue;
      if(!data.cardById(slot.cardId)?.battleEnabled||Number(slot.ex11AttackLockUntil||0)===state.turnNumber||Number(slot.bw9NoAttackUntil||0)>=state.turnNumber||Number(slot.xy4ChronoWindUntil||0)>=state.turnNumber||!effects.passiveAttackAllowed(state,side,slot,data.cardById)||effects.isLocked(state,slot,'attack',attack.name)||neoAttackLocked(state,side,slot,attack.name)||!effects.canPayCost(effectiveEnergy(state,side,slot),attackCost(state,side,attack,slot)))continue;
      actions.push({type:'attack',attackIndex:entry.attackIndex,attackCardId:slot.cardId,cardId:slot.cardId,sourceUid:slot.uid});
    }
    if(state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='dp5-6'&&
      !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById))
      for(let i=actions.length-1;i>=0;i--){const a=actions[i],c=data.cardById(a.cardId);if(a.type==='trainer'&&c?.trainerType==='Item')actions.splice(i,1);}
    if(state.format==='classic'&&Number(s.ex15TrainerLockUntil||0)>=Number(state.turnNumber))
      for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='trainer'&&data.cardById(actions[i].cardId)?.trainerType!=='Supporter')actions.splice(i,1);
    if(state.format==='classic'&&(Number(s.ex7TrainerLockedUntil||0)>=Number(state.turnNumber)||Number(s.ex8TrainerLockUntil||0)>=Number(state.turnNumber)))for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='trainer'&&data.cardById(actions[i].cardId)?.trainerType!=='Supporter')actions.splice(i,1);
    if(state.format==='classic'&&Number(s.ex8SupporterLockUntil||0)>=Number(state.turnNumber))for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='trainer'&&data.cardById(actions[i].cardId)?.trainerType==='Supporter')actions.splice(i,1);
    if(state.format==='classic'&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex8-100')for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='trainer'&&data.cardById(actions[i].cardId)?.trainerType==='Stadium')actions.splice(i,1);
    if(state.format==='classic'&&Number(s.sm9HandLockUntil||0)>=state.turnNumber){for(let i=actions.length-1;i>=0;i--)if(actions[i].handIndex!=null||['bench','legendBench','evolve','trainer','attachSpecial','swsh8Pitch','bw7Busybody','sm7FallingStar','sm8MountainPass'].includes(actions[i].type))actions.splice(i,1);}
    if(state.format==='classic'&&Number(s.sm4HandLockUntil||0)>=state.turnNumber){
      for(let i=actions.length-1;i>=0;i--)if(['bench','legendBench','evolve','trainer','attachSpecial','swsh8Pitch','bw7Busybody','sm7FallingStar','sm11ElectricSwamp'].includes(actions[i].type))actions.splice(i,1);
    }
    for(let i=actions.length-1;i>=0;i--){const a=actions[i];if(['bench','evolve','legendBench','sm7FallingStar','sm11ElectricSwamp','snap99ZipHand'].includes(a.type)&&sv10PotentGlareBlocks(state,side,data.cardById(a.cardId)))actions.splice(i,1);}
    if(state.format==='classic'&&Number(s.sm4AbilityPokemonLockUntil||0)>=state.turnNumber){
      for(let i=actions.length-1;i>=0;i--){const a=actions[i];if(['bench','evolve','legendBench','sm7FallingStar','sm11ElectricSwamp'].includes(a.type)&&
         (data.cardById(a.cardId)?.abilities?.length||data.cardById(a.cardId)?.ability))actions.splice(i,1);
      }
    }
    if(eternalZoneActive(state,side))for(let i=actions.length-1;i>=0;i--){const a=actions[i];if(['sm7FallingStar','sm11ElectricSwamp'].includes(a.type)||a.type==='abilityDiscard'&&['sm8-97','smp-SM151'].includes(a.cardId)){if(!eternalZoneCanPlace(state,side,a.cardId))actions.splice(i,1);}}
    if(!effects.effectOperationAllowed({state,side,cardById:data.cardById,isAbility:true},{kind:'takeDiscardCard'}))for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='abilityDiscard'||actions[i].type==='bw10DiscardAbility')actions.splice(i,1);
    actions.push({type:'endTurn'});
    if(state.format==='classic'&&state.xy5BarrageSecond?.side===side&&Number(state.xy5BarrageSecond.turn)===Number(state.turnNumber))
      return actions.filter(a=>a.type==='endTurn'||a.type==='attack'&&(!state.xy5BarrageSecond.festival||sv6FestivalLead(state,side,s.active)&&a.attackIndex===state.xy5BarrageSecond.attackIndex&&a.attackCardId===state.xy5BarrageSecond.attackCardId&&s.active?.uid===state.xy5BarrageSecond.sourceUid));
    if(snap99SlowShuffle(state)){const exhausted=snap99HandPlayBlocked(state,side);for(let i=actions.length-1;i>=0;i--)if(actions[i].type==='legendBench'||exhausted&&snap99HandPlay(actions[i]))actions.splice(i,1);}
    if(state.format==='classic'&&Number(s.founjaNoHandUntil||0)>=Number(state.turnNumber))return actions.filter(a=>!['bench','evolve','trainer','attachSpecial','sm7FallingStar','sm11ElectricSwamp'].includes(a.type));
    return actions;
  }

  function actionMatches(legal, action){
    if (!legal || !action || legal.type !== action.type) return false;
    if(legal.type==='attack'&&(legal.sourceUid||null)!==(action.sourceUid||null))return false;
    const keys = ['handIndex','secondHandIndex','cardId','target','benchIndex','attackIndex','attackCardId','abilityIndex','sourceUid','effectTarget','effectBenchIndex','evolutionCardId','choiceTarget','choiceBenchIndex','choiceHandIndex','choiceDiscardIndex','choiceDeckIndex','choiceCardId','choiceAttackIndex','choiceToolIndex','choicePrizeIndex','choiceOption','choiceSkip','effectEnergyType','effectSpecialEnergyUid','effectSelection','copiedEffectSelection'];
    return keys.every(key => action[key] == null || legal[key] === action[key]);
  }

  function finish(state,winner,reason){
    state.phase = 'finished'; state.winner = winner; state.reason = reason;
    state.log.push({type:'finish',winner,reason,turnNumber:state.turnNumber});
  }

  function advanceTurn(state){
    delete state.snap99BetweenTurns;
    for(const board of Object.values(state.sides))delete board.sm10HypnoPending;
    const maxTurns=state.format==='classic'?100:50;
    if(state.turnNumber>=maxTurns){
      if(state.format==='classic'){
        // A longer cap keeps stalled hybrid matches finite; a timeout is
        // decided by Prize progress instead of arbitrarily favouring the CPU.
        const ours=Number(state.sides.player.prizesTaken||0),theirs=Number(state.sides.opponent.prizesTaken||0);
        finish(state,ours===theirs?'draw':ours>theirs?'player':'opponent','turn-limit');
      }else finish(state,'opponent','turn-limit');
      return;
    }
    const ended=state.sides[state.activeSide];ended.pointsGainedLastTurn=Number(ended.pointsGainedThisTurn||0);ended.pointsGainedThisTurn=0;
    state.activeSide=state.activeSide==='player'?'opponent':'player';
    state.turnNumber+=1;
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who]))for(const ref of [...(p.specialEnergy||[])])if(ref.dp2FaceDownUntil!=null&&Number(ref.dp2FaceDownUntil)<state.turnNumber){
      if(ref.dp2FaceDownBasic){p.specialEnergy=p.specialEnergy.filter(r=>r.uid!==ref.uid);p.energy[ref.dp2FaceDownBasic]=Number(p.energy?.[ref.dp2FaceDownBasic]||0)+1;}
      else if(ref.dp2OriginalProvides){ref.provides=ref.dp2OriginalProvides;delete ref.dp2OriginalProvides;}
      delete ref.dp2FaceDownUntil;
    }
    if(state.format==='classic')for(const who of ['player','opponent'])for(const slot of pokemonOn(state.sides[who]))
      if(slot.xy4TrickStickerUntil!=null&&Number(slot.xy4TrickStickerUntil)<Number(state.turnNumber)){
        if(slot.weaknessOverride==='Lightning')delete slot.weaknessOverride;
        delete slot.xy4TrickStickerUntil;
      }
    state.modifiers=(state.modifiers||[]).filter(m=>m.expiresTurn==null||m.expiresTurn>=state.turnNumber);
    beginTurn(state,state.activeSide);
  }

  function checkup(state){
    if(['sv6-149','sv8pt5-108'].includes(state.stadium?.cardId))effects.applyContinuousRules(state,data.cardById);
    if(state.format==='classic')for(const side of ['player','opponent']){const foe=state.sides[side==='player'?'opponent':'player'];const n=pokemonOn(state.sides[side]).filter(p=>p.cardId==='sm9-7'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)).length;if(n)for(const p of pokemonOn(foe))if(p.conditions?.confusion&&!effects.metalGogglesActive(state,side==='player'?'opponent':'player',p,data.cardById))p.damage=Number(p.damage||0)+20*n;}
    if(state.format==='classic'&&['sm7-143','sma-SV90'].includes(activeStadium(state)?.cardId))for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who]))if(!effects.newMoonProtects(state,p,data.cardById)&&effects.matchesFilter(data.cardById(p.cardId),{isExOrGX:true}))p.damage=Number(p.damage||0)+10;
    if(state.format==='classic'){
      // Rising Rivals: all of these trigger BETWEEN turns (both players).
      const live=(side,p)=>p&&!effects.abilitiesSuppressed(state,side,p,data.cardById);
      for(const side of ['player','opponent']){
        const ss=state.sides[side],foe=state.sides[side==='player'?'opponent':'player'],active=ss.active;
        if(active&&live(side,active)){
          if(active.cardId==='pl2-3')for(const p of pokemonOn(foe))if(p.conditions?.sleep)p.damage=Number(p.damage||0)+10;
          if(active.cardId==='pl2-25')for(const p of pokemonOn(foe))if(data.cardById(p.cardId)?.isLevelX)p.damage=Number(p.damage||0)+10;
          if(active.cardId==='pl2-27')for(const p of [active,foe.active].filter(Boolean))if(!effects.effectiveTypes(state,p===active?side:side==='player'?'opponent':'player',p,data.cardById).includes('Water'))p.damage=Number(p.damage||0)+10;
          if(active.cardId==='pl2-105'&&foe.deck.length)effects.discardFromDeck(state,side,foe,0,1,data.cardById);
        }
        if(pokemonOn(ss).some(p=>p.cardId==='pl2-30'&&live(side,p)))for(const p of pokemonOn(ss))if(!effects.healingIsBlocked(state,p,data.cardById))p.damage=Math.max(0,Number(p.damage||0)-effects.legendaryHealAmount(state,p,data.cardById,(10)));
      }
    }
    if(state.format==='classic')for(const side of ['player','opponent'])for(const p of pokemonOn(state.sides[side]))
      if(p.cardId==='pl1-57'&&Object.keys(p.conditions||{}).length&&!effects.abilitiesSuppressed(state,side,p,data.cardById)&&
         !effects.healingIsBlocked(state,p,data.cardById))p.damage=Math.max(0,Number(p.damage||0)-effects.legendaryHealAmount(state,p,data.cardById,(20)));
    // Bastiodon's Poké-Body works on Bench as well as Active, once between
    // turns while it holds a Pokémon Tool. Suppressed Bodies do not heal.
    if(state.format==='classic')for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side])){
      if(slot.cardId!=='pl1-20'||!toolsOf(slot).length||effects.abilitiesSuppressed(state,side,slot,data.cardById)||
         effects.healingIsBlocked(state,slot,data.cardById))continue;
      const before=Number(slot.damage||0);slot.damage=Math.max(0,before-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(before!==slot.damage)state.log.push({type:'platinumMetalTrait',side,cardId:slot.cardId,healed:before-slot.damage});
    }
    if(state.format==='classic')ex9MiloticScaleCleanup(state);
    if(state.format==='classic')for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side]))for(const ref of [...toolsOf(slot)]){
      const lum=ref.cardId==='ex9-78',oran=ref.cardId==='ex9-80',sitrus=ref.cardId==='ex10-91';
      if(!lum&&!oran&&!sitrus||lum&&!Object.keys(slot.conditions||{}).length||oran&&Number(slot.damage||0)<20||sitrus&&Number(slot.damage||0)<30)continue;
      if(lum)slot.conditions={};else slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,((sitrus?30:20))));
      if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
      else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
      state.sides[side].discard.push(ref);state.log.push({type:'ex9Berry',side,cardId:ref.cardId,target:slot.cardId});
    }
    if(state.format==='classic')for(const side of ['player','opponent']){
      // Reactive Aroma explicitly cannot stack: only one Roselia heals the
      // team's React-attached non-ex Pokémon between turns.
      const ros= pokemonOn(state.sides[side]).find(slot=>slot.cardId==='ex12-42'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById));
      if(ros)for(const target of pokemonOn(state.sides[side]))if(!data.cardById(target.cardId)?.pokemonEx&&
        effects.activeSpecialEnergy(state,target,data.cardById).some(r=>r.cardId==='ex12-82')&&!effects.healingIsBlocked(state,target,data.cardById))
        target.damage=Math.max(0,Number(target.damage||0)-effects.legendaryHealAmount(state,target,data.cardById,(10)));
    }
    if(state.format==='classic')for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side])){
      if(['ex12-80','ex13-93'].includes(slot.cardId)&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(slot.cardId==='ex16-86'&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(slot.cardId==='ex16-2'&&activeStadium(state,slot)?.cardId==='ex16-72'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(activeStadium(state,slot)?.cardId==='ex12-72'&&data.cardById(slot.cardId)?.abilities?.some(a=>a.printedPowerType==='power'))
        slot.damage=Number(slot.damage||0)+10;

      for(const ref of [...(slot.specialEnergy||[])])if(ref.cardId==='ex10-98'){
        const idx=slot.specialEnergy.findIndex(x=>x.uid===ref.uid);
        if(idx>=0){state.sides[side].discard.push(...slot.specialEnergy.splice(idx,1));state.log.push({type:'ex10BoostExpired',side,cardId:slot.cardId});}
      }
    }
    if(state.format==='classic'){
      const actives=['player','opponent'].map(side=>({side,slot:state.sides[side].active})).filter(x=>x.slot);
      const typhlosions=actives.filter(x=>(data.cardById(x.slot.cardId)?.reprintOf||x.slot.cardId)==='ex10-17'&&!effects.abilitiesSuppressed(state,x.side,x.slot,data.cardById));
      for(const t of typhlosions)for(const x of actives){x.slot.damage=Number(x.slot.damage||0)+10;state.log.push({type:'ex10BurningAura',side:t.side,target:x.slot.cardId,amount:10});}
      for(const {side,slot} of actives)if(slot.cardId==='ex10-9'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))for(const player of ['player','opponent'])for(const mon of pokemonOn(state.sides[player])){
        if(data.cardById(mon.cardId)?.pokemonEx||effects.healingIsBlocked(state,mon,data.cardById))continue;mon.damage=Math.max(0,Number(mon.damage||0)-effects.legendaryHealAmount(state,mon,data.cardById,(10)));
      }
    }
    if(state.format==='classic')for(const who of ['player','opponent']){
      const board=state.sides[who],opponent=state.sides[who==='player'?'opponent':'player'];
      for(const p of pokemonOn(board)){
        if(effects.abilitiesSuppressed(state,who,p,data.cardById)||p!==board.active)continue;
        if(p.cardId==='ex11-27')for(const target of pokemonOn(opponent).filter(s=>data.cardById(s.cardId)?.pokemonEx))target.damage=Number(target.damage||0)+10;
        if(p.cardId==='ex11-33')for(const target of pokemonOn(opponent).filter(s=>(data.cardById(s.cardId)?.abilities||[]).some(ab=>ab.printedPowerType==='body')))target.damage=Number(target.damage||0)+10;
      }
    }
    if(state.format==='classic')for(const who of ['player','opponent']){
      const source=state.sides[who].active;if(source?.cardId!=='dp7-17'||effects.abilitiesSuppressed(state,who,source,data.cardById))continue;
      const foe=state.sides[who==='player'?'opponent':'player'];for(const target of pokemonOn(foe))
        if(Object.values(target.energy||{}).some(n=>Number(n)>0)||(target.specialEnergy||[]).length){target.damage=Number(target.damage||0)+10;state.log.push({type:'dp7SpiritPulse',side:who,targetUid:target.uid,amount:10});}
    }
    if(state.format==='classic'&&activeStadium(state)?.cardId==='dp7-96'&&state.stadium.dp7Ectoplasm){const who=state.stadium.ownerSide==='player'?'opponent':'player';
      for(const target of pokemonOn(state.sides[who]))if(!effects.newMoonProtects(state,target,data.cardById)){target.damage=Number(target.damage||0)+10;state.log.push({type:'dp7EctoplasmDamage',side:who,targetUid:target.uid,amount:10});}}
    if(state.format==='classic'&&activeStadium(state)?.cardId==='xy7-73'){
      // Faded Town places two damage counters BETWEEN turns, on every
      // Mega Evolution (including the MEGA-subtype Primal Reversions).
      for(const who of ['player','opponent'])for(const slot of pokemonOn(state.sides[who]))
        if(!effects.newMoonProtects(state,slot,data.cardById)&&data.cardById(slot.cardId)?.megaEvolution){
          slot.damage=Number(slot.damage||0)+20;
          state.log.push({type:'xy7FadedTown',side:who,targetUid:slot.uid,amount:20});
        }
    }
    if(state.format==='classic')sandstormToolLock(state);
    if(state.format==='classic'&&activeStadium(state)?.cardId==='SNAPFOUNJA-081')for(const side of ['player','opponent']){const slot=state.sides[side].active;if(slot&&!effects.newMoonProtects(state,slot,data.cardById)&&data.cardById(slot.cardId)?.name?.includes('Illumina')&&!effects.healingIsBlocked(state,slot,data.cardById)){const before=Number(slot.damage||0);slot.damage=Math.max(0,before-effects.legendaryHealAmount(state,slot,data.cardById,(20)));if(before!==slot.damage)state.log.push({type:'founjaTreeHeal',side,amount:before-slot.damage});}}
    effects.applyContinuousRules?.(state,data.cardById);
    if(state.format==='classic')for(const side of ['player','opponent']){
      const ss=state.sides[side],slot=ss.active;if(!slot)continue;
      for(const tool of [...toolsOf(slot)]){
        const team=tool.cardId==='ex4-76'?'Aqua':tool.cardId==='ex4-81'?'Magma':null;
        if(!team||!data.cardById(slot.cardId)?.name?.startsWith('Team '+team+"'s"))continue;
        if(!effectContext(state,side,{},slot).evolveFromDeck(slot))continue;
        if(slot.tool?.uid===tool.uid)slot.tool=slot.extraTools?.shift()||null;
        else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==tool.uid);
        ss.discard.push(tool);state.log.push({type:'ex4TeamBeltEvolve',side,cardId:slot.cardId});
        break;
      }
    }
    if(state.format==='classic')for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side])){
      if(state.sides[side].active===slot&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
        if(slot.cardId==='ex6-15'&&slot.conditions?.sleep&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(20)));
        if(slot.cardId==='ex6-17'){const enemy=side==='player'?'opponent':'player',opp=state.sides[enemy].active;if(opp&&!effects.guardianOfLove(state,enemy,opp,data.cardById))opp.damage=Number(opp.damage||0)+10;}
        if(slot.cardId==='ex6-25'){for(const who of ['player','opponent']){const target=state.sides[who].active;if(target?.conditions?.sleep&&(who===side||!effects.guardianOfLove(state,who,target,data.cardById)))target.damage=Number(target.damage||0)+20;}}
      }
            if(slot.cardId==='ex7-104'&&Number(slot.energy?.Darkness||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(state.sides[side].active===slot&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&['ex7-20','ex7-42'].includes(slot.cardId)){const opponent=state.sides[side==='player'?'opponent':'player'];for(const target of slot.cardId==='ex7-20'?opponent.bench.filter(p=>data.cardById(p.cardId)?.stage==='Basic'):[opponent.active].filter(p=>p?.conditions?.poison))if(!effects.guardianOfLove(state,side==='player'?'opponent':'player',target,data.cardById))target.damage=Number(target.damage||0)+10;}
      if(slot.cardId==='ex5-98'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(activeStadium(state,slot)?.cardId==='ex5-88'&&data.cardById(slot.cardId)?.pokemonEx&&maxHp(state,side,slot)>=100){slot.damage=Number(slot.damage||0)+10;state.log.push({type:'ex5DesertRuins',side,cardId:slot.cardId,amount:10});}
    }
    if(state.format==='classic')for(const side of ['player','opponent']){
      const active=state.sides[side].active;if(active?.cardId==='ex6-2'&&!effects.abilitiesSuppressed(state,side,active,data.cardById))for(const mon of pokemonOn(state.sides[side]))if(!effects.healingIsBlocked(state,mon,data.cardById))mon.damage=Math.max(0,Number(mon.damage||0)-effects.legendaryHealAmount(state,mon,data.cardById,(10)));
    }
        for(const side of [state.activeSide,state.activeSide==='player'?'opponent':'player'])triggerAbilities(state,'checkup',side);
    const first=state.activeSide,second=first==='player'?'opponent':'player';
    for(const side of [first,second]){neoToolCheck(state,side);if(state.format==='classic')for(const slot of pokemonOn(state.sides[side]))for(const ref of activeToolsOf(state,slot)){
      const cure=ref.cardId==='swsh1-168'&&Object.keys(slot.conditions||{}).length>0,heal=ref.cardId==='swsh1-182'&&slot.damage>=30&&!effects.healingIsBlocked(state,slot,data.cardById);
      if(!cure&&!heal)continue;if(cure)slot.conditions={};if(heal)slot.damage-=Math.min(slot.damage,effects.legendaryHealAmount(state,slot,data.cardById,30));
      if(slot.tool?.uid===ref.uid){slot.tool=null;if(slot.extraTools?.length)slot.tool=slot.extraTools.shift();}else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
      state.sides[side].discard.push(ref);
    }}
    if(state.format==='classic')for(const who of ['player','opponent']){
      const p=state.sides[who].active;
      // EX Dragon Frontiers Flygon ex: one Sand Damage trigger between turns
      // per owner, only opposing BENCHED Basic Pokémon. Other evolutions and
      // the opposing Active are never hit by this Poké-Body.
      if(p?.cardId==='ex15-92'&&!effects.abilitiesSuppressed(state,who,p,data.cardById)){
        const enemy=who==='player'?'opponent':'player';
        for(const target of state.sides[enemy].bench)if(data.cardById(target.cardId)?.stage==='Basic'){
          target.damage=Number(target.damage||0)+10;
          state.log.push({type:'ex15SandDamage',side:who,targetSide:enemy,targetUid:target.uid,amount:10,bench:true});
        }
      }
      if(p?.cardId==='ex14-92'&&!effects.abilitiesSuppressed(state,who,p,data.cardById)){
        const foe=who==='player'?'opponent':'player';
        for(const target of pokemonOn(state.sides[foe]))if(data.cardById(target.cardId)?.pokemonEx){
          target.damage=Number(target.damage||0)+10;
          state.log.push({type:'ex14ExtraNoise',side:who,targetUid:target.uid,damage:10});
        }
      }
    }
    if(state.format==='classic')for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side])){
      if(['ex2-7','ex2-45','ex2-66','ex2-92','np-20'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!effects.healingIsBlocked(state,slot,data.cardById))
        slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
    }
    if(state.format==='classic'&&['player','opponent'].some(owner=>state.sides[owner].active?.cardId==='ex12-89'&&
      !effects.abilitiesSuppressed(state,owner,state.sides[owner].active,data.cardById))){
      for(const owner of ['player','opponent']){const p=state.sides[owner].active;
        if(p&&!effects.effectiveTypes(state,owner,p,data.cardById).includes('Water')){
          p.damage=Number(p.damage||0)+10;state.log.push({type:'ex12IcyAura',side:owner,cardId:p.cardId,damage:10});
        }}
    }
    if(state.format==='classic')for(const side of [first,second])for(const slot of pokemonOn(state.sides[side]))if(slot.neoChar){
      const heads=random(state)<.5;state.log.push({type:'coin',side,reason:'Neo Char',heads,results:[heads]});if(!heads)slot.damage=Number(slot.damage||0)+20;
    }
    for(const side of [first,second]){
      const slot=state.sides[side].active;if(!slot)continue;
      const c=slot.conditions||{};
      if(slot.gym2ShapeshiftSource&&(c.sleep||c.confusion||c.paralysis))effects.revertShapeshift(state,slot);
      // Great Encounters: Sleeping Pulse heals a Sleeping Wailord between turns.
      if(slot.cardId==='dp4-30'&&c.sleep&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))
        slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(10)));
      if(c.poison){const base=typeof c.poison==='object'?Number(c.poison.amount??10):10,amount=Math.max(0,base+effects.modifierAmount(state,side,slot,'poisonDamageBonus',data.cardById));const virus=state.format==='classic'?['player','opponent'].reduce((n,who)=>n+pokemonOn(state.sides[who]).filter(p=>p.cardId==='dp4-31'&&!effects.abilitiesSuppressed(state,who,p,data.cardById)).length,0)*10:0;const bw8Virbank=state.format==='classic'&&activeStadium(state,slot)?.cardId==='bw8-126'?20:0;const sm3MorePoison=state.format==='classic'?pokemonOn(state.sides[side==='player'?'opponent':'player']).reduce((n,p)=>n+(effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById)?0:['sm3-50','sma-SV15'].includes(p.cardId)?10:p.cardId==='swsh11-123'?20:['svp-129','svp-149'].includes(p.cardId)&&state.sides[side==='player'?'opponent':'player'].active===p?50:data.cardById(p.cardId)?.abilities?.some(a=>a.effect?.rule==='swsh1MorePoison')?20:0),0):0;slot.damage+=amount+virus+bw8Virbank+sm3MorePoison;state.log.push({type:'statusDamage',side,status:'poison',amount:amount+virus+bw8Virbank+sm3MorePoison});effects.snap99EvaluationRecord(state,side==='player'?'opponent':'player',slot,'tick',amount+virus+bw8Virbank+sm3MorePoison,'poison');}
      if(c.burn){const heatMetal=state.format==='classic'&&[side==='player'?'opponent':'player'].some(w=>pokemonOn(state.sides[w]).some(p=>['dp7-97','dpp-DP31'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,w,p,data.cardById)));const fullFlame=state.format==='classic'&&activeStadium(state,slot)?.cardId==='ex12-74';const aura=state.format==='classic' &&['player','opponent'].some(w=>{const p=state.sides[w].active;return p?.cardId==='ex6-13'&&!effects.abilitiesSuppressed(state,w,p,data.cardById);});// BW5 Scorching Scales: four instead of two counters on the opposing
      // Burned Active between turns; independent of ordinary burn coin flips.
      const scorch=state.format==='classic'&&pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>['bw5-22','bwp-BW40','swsh11-29'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
      const sm5FlamingFighter=state.format==='classic'&&pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>p.cardId==='sm5-23'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
      const burnDamage=Math.max(sm5FlamingFighter?60:(aura||fullFlame||scorch?40:20),Number(slot.dp2TorridDamage||0))+effects.modifierAmount(state,side,slot,'burnDamageBonus',data.cardById);slot.damage+=burnDamage;state.log.push({type:'statusDamage',side,status:'burn',amount:burnDamage});effects.snap99EvaluationRecord(state,side==='player'?'opponent':'player',slot,'tick',burnDamage,'burn');const heads=heatMetal?false:random(state)<0.5;state.log.push({type:'coin',side,heads,status:'burn',results:[heads],heatMetal});if(heads&&!(state.format==='classic'&&(activeStadium(state,slot)?.cardId==='sm75-63'||pokemonOn(state.sides[side==='player'?'opponent':'player']).some(p=>p.cardId==='swsh5-30'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById))))){delete c.burn;slot.dp2TorridDamage=0;}}
      // Deep Sleep prevents only this Snorlax's normal Sleep recovery while its Ability functions.
      if(c.sleep&&!(state.format==='classic'&&slot.cardId==='SNAP99-143'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))){const darkraiKo=!!c.sleep?.knockoutOnDoubleTails;const opp=side==='player'?'opponent':'player',lull=state.format==='classic'&&state.sides[opp].active?.cardId==='SNAPFOUNJA-041'&&state.sides[opp].active?.conditions?.sleep;const destinyGengar=state.format==='classic'&&['player','opponent'].some(who=>pokemonOn(state.sides[who]).some(p=>p.cardId==='neo4-6'&&!p.conditions?.sleep&&!p.conditions?.confusion&&!p.conditions?.paralysis&&!effects.abilitiesSuppressed(state,who,p,data.cardById)));const relic=state.format==='classic'&&['player','opponent'].some(w=>state.sides[w].active?.cardId==='ex5-24'&&!effects.abilitiesSuppressed(state,w,state.sides[w].active,data.cardById));const deepSleep=state.format==='classic'&&['player','opponent'].some(w=>state.sides[w].active?.cardId==='ex12-40'&&!effects.abilitiesSuppressed(state,w,state.sides[w].active,data.cardById));const xy2Stir=state.format==='classic'&&(slot.cardId==='xy2-80'||data.cardById(slot.cardId)?.abilities?.some(a=>a.effect?.rule==='sv2Stir'))&&!effects.abilitiesSuppressed(state,side,slot,data.cardById);const coins=lull||destinyGengar||relic||deepSleep||xy2Stir||['sm11-207','SNAPFLORIO-109'].includes(activeStadium(state,slot)?.cardId)?2:typeof c.sleep==='object'?Math.max(1,Number(c.sleep.recoveryCoins||1)):1;let allHeads=true,allTails=true;for(let i=0;i<coins;i++){const heads=random(state)<0.5;state.log.push({type:'coin',side,heads,status:'sleep',results:[heads]});if(!heads)allHeads=false;else allTails=false;}if(allHeads)delete c.sleep;if(darkraiKo&&allTails&&coins===2){slot.damage=Math.max(Number(slot.damage||0),maxHp(state,side,slot));state.log.push({type:'darkraiSleepKO',side,cardId:slot.cardId});}state.log.push({type:'sleepCheck',side,woke:allHeads,coins});if(c.sleep&&state.format==='classic'&&data.cardById(slot.cardId)?.abilities?.some(a=>a.effect?.me55Heal)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=0;if(c.sleep&&slot.cardId==='sm11-185'&&state.format==='classic'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))effects.applyEffect({type:'placeDamageCounters',target:'opponentActive',amount:60},{...effectContext(state,side,{},slot),isAbility:true});}
      if(c.paralysis&&side===state.activeSide&&Number(c.paralysis.appliedTurn??-1)<state.turnNumber){
        if(c.paralysis.recoveryCoins===2){const results=[random(state)<0.5,random(state)<0.5];state.log.push({type:'coin',side,status:'paralysis',reason:'Freeze Burn',heads:results.filter(Boolean).length,results});if(results.every(Boolean))delete c.paralysis;}
        else delete c.paralysis;
      }
    }
  }

  // Capture a targeted attack independently of the damage it ultimately deals.
  // The existing post-attack reaction queue runs after attack choices, before KOs.
  function snap99DisruptionTarget(attack,result){
    if(result.damageTarget!==undefined||Number(result.damage)>0||Number(attack?.damage)>0||/\d/.test(String(attack?.damageText||'')))return true;
    const aimed=e=>!!e&&(String(e.target||'').startsWith('opponentActive')||e.target==='opponent'||e.type==='status'&&(!e.target||e.target==='opponentActive')||e.side==='opponent'&&e.type==='switch'||(Array.isArray(e.effects)&&e.effects.some(aimed))||aimed(e.heads)||aimed(e.tails)||aimed(e.effect));
    return aimed(attack?.effect)||(result.pendingEffects||[]).some(aimed);
  }
  function finishRepeatAttack(state){
    const pending=state.pendingRepeatAttack;if(!pending)return false;
    const side=pending.side,foeSide=side==='player'?'opponent':'player',ss=state.sides[side],foe=state.sides[foeSide];
    const attacker=[ss.active,...ss.bench].find(x=>x&&x.uid===pending.sourceUid),defender=foe.active;
    state.pendingRepeatAttack=null;
    if(!attacker||!defender){if(state.phase==='battle')endTurn(state);return false;}
    effects.snap99QueueDisruption(state,foeSide,defender,attacker,data.cardById);
    const attackName=pending.attackName||'Repeated attack';let damage=Math.max(0,Number(pending.amount||0));
    damage+=effects.modifierAmount(state,side,attacker,'attackDamage',data.cardById)+effects.modifierAmount(state,side,attacker,'attackDamageAllTargets',data.cardById)+effects.attackSpecificBonus(attacker,attackName,state.turnNumber);
    for(const boost of attacker.nextAttackBonuses||[])if(Number(boost.turn)===state.turnNumber&&(boost.attackName===attackName||boost.attackName==='*'))damage+=Number(boost.amount||0);
    const attackerCard=data.cardById(attacker.cardId);
    if(state.format==='classic'&&damage>0&&!effects.spectralBreachActive(state,data.cardById,attacker)&&!miraculousWindActive(state)&&attackerCard&&
      (attackerCard.types?.includes('Darkness')||/Dark/i.test(attackerCard.name||'')))
      damage+=10*(attacker.specialEnergy||[]).filter(r=>['ex1-93','ex9-86','ex10-96','ex11-103','ex13-94','ex16-87','dp2-119','dp3-129','dp5-93'].includes(r.cardId)).length;
    damage+=effects.modifierAmount(state,foeSide,defender,'damageTaken',data.cardById);
    damage=effects.attackDamageWithState(state,side,attacker,foeSide,defender,damage,data.cardById);
    if(state.format==='classic'&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      if(defender.cardId==='dp2-45'&&defender.conditions?.sleep)damage=Math.max(0,damage-40);
      if(defender.cardId==='dp2-25'&&foe.active===defender&&data.cardById(attacker.cardId)?.stage==='Stage 2')damage=Math.max(0,damage-20);
    }
    if(state.format==='classic'&&damage>0)damage+=10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>['neo1-104','ecard1-158','ecard2-142'].includes(r.cardId)).length;
    let guard=effects.attackIsPrevented(state,foeSide,defender,attacker,data.cardById);if(guard?.maxDamage!=null&&damage>Number(guard.maxDamage))guard=null;if(guard?.minDamage!=null&&Math.max(0,damage-effects.modifierAmount(state,foeSide,defender,'damageReduction',data.cardById,attacker))<Number(guard.minDamage))guard=null;const preGuardDamage=damage;if(guard?.firstDamage&&preGuardDamage>0)effects.consumeDamageGuard(defender,'firstDamage');
    damage=guard?0:Math.max(0,damage-effects.modifierAmount(state,foeSide,defender,'damageReduction',data.cardById,attacker));
    if(state.format==='classic'&&damage>0&&['dp2-116','pl1-119'].includes(defender.cardId)){
      let results=[];for(let i=0;i<50;i++){const heads=flipTurnCoin(state,foeSide);results.push(heads);if(!heads)break;damage=Math.max(0,damage-10);}
      state.log.push({type:'coin',side:foeSide,reason:'Armor Stone',heads:results.filter(Boolean).length,results});
    }
    if(state.format==='classic'&&damage>0&&['dp2-117','pl1-120'].includes(defender.cardId)&&Number(defender.damage||0)+damage>=maxHp(state,foeSide,defender)){
      let results=[];for(let i=0;i<50;i++){const heads=flipTurnCoin(state,foeSide);results.push(heads);if(!heads)break;attacker.damage=Number(attacker.damage||0)+10;}
      state.log.push({type:'coin',side:foeSide,reason:'Skull Stone',heads:results.filter(Boolean).length,results});
    }
    if(damage>0){const coinGuard=effects.findPassiveRule(state,foeSide,defender,'coinDamageGuard',data.cardById);if(coinGuard&&!['pgo-57','det1-9','sv6-96','sv6pt5-73','sv8pt5-45'].includes(data.cardById(defender.cardId)?.reprintOf||defender.cardId)){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,heads,reason:'coinDamageGuard',results:[heads]});if(heads)damage=coinGuard.preventAll?0:Math.max(0,damage-Number(coinGuard.reduction||0));}}
    if(state.format==='classic'&&damage>0&&defender===state.sides[foeSide].active){
      const refs=[defender.tool,...(defender.extraTools||[])].filter(Boolean),fruit=refs.find(ref=>ref.cardId==='SNAPFLORIO-115');
      if(fruit){if(defender.tool?.uid===fruit.uid)defender.tool=defender.extraTools?.shift()||null;
        else defender.extraTools=(defender.extraTools||[]).filter(ref=>ref.uid!==fruit.uid);
        state.sides[foeSide].discard.push(fruit);damage=0;
        state.log.push({type:'toolGuard',side:foeSide,toolId:fruit.cardId,prevented:true});}
    }
    if(state.format==='classic'&&defender.cardId==='ex16-94'&&damage>0){
      damage=Math.max(0,damage-10*Number(defender.ex16FlygonShieldCount||0));
      delete defender.ex16FlygonShieldCount;
    }

    if(state.format==='classic'&&damage>0&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      if(defender.cardId==='dp3-11'){
        const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Cotton Spore',heads,results:[heads]});if(heads)damage=0;
      }
      if(defender.cardId==='dp3-109'&&(attacker.specialEnergy||[]).length)damage=0;
      if(defender.cardId==='dp3-52'){
        const basics=Object.keys(defender.energy||{}).filter(t=>Number(defender.energy[t])>0);
        if(basics.some(t=>effects.effectiveTypes(state,side,attacker,data.cardById).includes(t)))damage=Math.max(0,damage-40);
      }
      if(Number(defender.dp3ProtectUntil||0)>=state.turnNumber||Number(defender.dp3DigTrapUntil||0)>=state.turnNumber)damage=0;
      if(Number(defender.dp3MegatonShieldUntil||0)>=state.turnNumber)damage=Math.max(0,damage-40);
    }
    if(state.format==='classic'&&defender.cardId==='pl4-69'&&damage>0&&damage<=30&&
       Number(defender.pl4HardenUntil||0)>=Number(state.turnNumber)){
      state.log.push({type:'pl4HardenPrevent',side:foeSide,prevented:damage});damage=0;
    }
    damage=effects.det1EvasionDamage(state,foeSide,defender,damage,data.cardById,random);
    damage=effects.sv7BerryDamage(state,foeSide,defender,attacker,damage,data.cardById);
    damage=effects.sv7ImperviousDamage(state,foeSide,defender,attacker,damage,data.cardById);
    defender.damage=Number(defender.damage||0)+damage;effects.snap99EvaluationRecord(state,side,defender,'damage',damage);
    if(state.format==='classic'&&damage>0)for(const ref of activeToolsOf(state,defender))if(ref.cardId==='dp6-129')ref.dp6BubbleCoatDamagedTurn=state.turnNumber;if(damage>0)effects.florioReactToAttackDamage?.(state,foeSide,defender,side,attacker,damage,data.cardById,random);
    if(state.format==='classic'&&damage>0&&defender.cardId==='dp2-61'&&Number(defender.dp2SpikeArmorUntil||0)>=state.turnNumber){attacker.damage=Number(attacker.damage||0)+40;state.log.push({type:'dp2SpikeArmor',side:foeSide,target:attacker.cardId,amount:40});}if(damage>0)defender.lastDamageSource={side,uid:attacker.uid,cardId:attacker.cardId,attack:true,turn:state.turnNumber,damage,damageKo:Number(defender.damage)>=maxHp(state,foeSide,defender)};
    if(damage>0&&defender.legendaryMirrorShellUntil>=state.turnNumber&&state.format==='classic'){attacker.damage=Number(attacker.damage||0)+damage;state.log.push({type:'legendaryMirrorShell',side:foeSide,amount:damage,cardId:defender.cardId});}
      if(damage>0&&state.format==='classic'&&!effects.guardianOfLove(state,side,attacker,data.cardById)&&defender===state.sides[foeSide].active&&['ex16-41','ex16-47'].includes(defender.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){attacker.damage=Number(attacker.damage||0)+10;state.log.push({type:'ex16RoughSkin',side:foeSide,cardId:defender.cardId,amount:10});}
      if(damage>0&&state.format==='classic'&&!effects.guardianOfLove(state,side,attacker,data.cardById)&&(defender.cardId==='xy1-14'||(defender.cardId==='smp-SM236'&&defender===state.sides[foeSide].active))&&
         !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
        attacker.damage=Number(attacker.damage||0)+30;
        state.log.push({type:'spikyShield',side:foeSide,amount:30,sourceUid:defender.uid});
      }
      // Sun & Moon Poison Barb is a reactive Tool, not an Ability.
      if(state.format==='classic'&&damage>0&&defender===foe.active&&attacker&&
          activeToolsOf(state,defender).some(ref=>ref.cardId==='sm1-124')&&
          !effects.statusIsPrevented(state,attacker,data.cardById,'poison')){
        attacker.conditions={...(attacker.conditions||{}),poison:{amount:10}};
        state.log.push({type:'sm1PoisonBarb',side:foeSide,attackerUid:attacker.uid});
      }
      if(damage>0&&defender.retaliate&&(defender.retaliate.expiresTurn==null||state.turnNumber<=defender.retaliate.expiresTurn)&&(!defender.retaliate.sm10Counters||!effects.metalGogglesActive(state,side,attacker,data.cardById))){const amount=defender.retaliate.reflectActual?damage:Number(defender.retaliate.amount||0);attacker.damage=Number(attacker.damage||0)+amount;state.log.push({type:'retaliate',side:foeSide,amount,cardId:defender.cardId});}
    state.log.push({type:'attack',side,cardId:attacker.cardId,attack:attackName,damage,target:'active',repeat:true});ss.lastAttackName=attackName;ss.lastAttackTurn=state.turnNumber;ss.lastAttackOwnTurn=ss.turnCount;ss.lastAttackCardId=attacker.cardId;ss.lastAttackUid=attacker.uid;ss.attackCounts=ss.attackCounts||{};ss.attackCounts[attackName]=Number(ss.attackCounts[attackName]||0)+1;attacker.attackUseCount=Number(attacker.attackUseCount||0)+1;
    if(damage>0&&state.format==='classic'&&defender===state.sides[foeSide].active&&activeToolsOf(state,defender).some(r=>r.cardId==='bw3-94')){attacker.damage=Number(attacker.damage||0)+20;state.log.push({type:'bw3RockyHelmet',side:foeSide,amount:20});}
    if(damage>0){const eventData={attacker,damage,source:{side,attack:true,uid:attacker.uid,cardId:attacker.cardId}};triggerAbilities(state,'damagedByAttack',foeSide,defender,eventData);triggerPersistent(state,'damagedByAttack',foeSide,defender,eventData);}
    const paused=resolveKnockOut(state,'endTurn','attack');if(!paused&&state.phase==='battle')endTurn(state);return true;
  }

  function startNextPromotion(state){const next=state.promotionQueue?.shift();if(!next)return false;const enemy=next==='player'?'opponent':'player',ss=state.sides[enemy];if(state.format==='classic'&&state.sides[next].sm10HypnoPending){delete state.sides[next].sm10HypnoPending;for(const hypno of pokemonOn(ss).filter(p=>p.cardId==='sm10-72'&&!effects.abilitiesSuppressed(state,enemy,p,data.cardById))){const heads=flipTurnCoin(state,enemy);state.log.push({type:'coin',side:enemy,reason:'Hypnotic Pendulum',heads,results:[heads]});if(heads){beginEffectChoice(state,enemy,hypno,{kind:'switchBench',side:'self',selectionSide:next,special:'sm10HypnoPromote',victim:next});return true;}}}state.phase='promote';state.promotionSide=next;return true;}
  function snap99WaterfallOffer(state,resume,cause){
    if(state.phase!=='battle')return false;
    while(state.snap99WaterfallQueue?.length){const q=state.snap99WaterfallQueue.shift(),ss=state.sides[q.side];
      if(ss.hand.length>=Number(ss.handLimit??10))continue;
      if(!ss.deck.some(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&c.subtype==='Water';})&&!(ss.energySupply||[]).includes('Water'))continue;
      // The queued movement event uses the Stadium's registered effect, not a second hidden search definition.
      effects.applyPersistentEvent(data.cardById('SNAP99-waterfall')?.effect,'snap99WaterfallEntry',{...effectContext(state,q.side,{},findSlotByUid(state,q.side,q.uid)),isStadium:true});
      if(state.phase==='effectChoice'){Object.assign(state.pendingChoice,{resume:'knockout',koResume:resume||null,koCause:cause||null,prompt:'Waterfall — take a Basic Water Energy?'});return true;}
    }return false;
  }
  function resumeAfterPromotion(state){
    if(startNextPromotion(state))return;
    state.phase='battle';state.promotionSide=null;
    const resume=Object.prototype.hasOwnProperty.call(state,'pendingAfterPromotion')?state.pendingAfterPromotion:'endTurn';state.pendingAfterPromotion=null;
    if(fossilDittoLethal(state)&&resolveKnockOut(state,resume,'effect'))return;
    if(snap99WaterfallOffer(state,resume,null))return;
    if(resume==='endTurn')endTurn(state);else if(resume==='advanceTurn')advanceTurn(state);else if(resume==='repeatAttack')finishRepeatAttack(state);
  }

  // Check Star Piece after status checkup but before changing the turn. The
  // owner chooses the Evolution from their own deck, including alternative
  // versions of the same Pokémon. Multiple simultaneous Pieces resolve in
  // sequence, each with a normal player/CPU effect-choice action.
  function beginSkyridgeStarPieceChoice(state){
    if(state.format!=='classic')return false;
    for(const who of ['player','opponent']){
      const board=state.sides[who];for(const slot of board.bench){
        if(Number(slot.damage||0)<20||!activeToolsOf(state,slot).some(ref=>ref.cardId==='ecard3-139'))continue;
        const base=data.cardById(slot.cardId),choices=board.deck.filter(ref=>{
          const c=data.cardById(ref.cardId);return c?.kind==='pokemon'&&c.battleEnabled&&['Stage 1','Stage 2'].includes(c.stage)&&classicEvolutionMatches(base?.name,c.evolvesFrom);
        });
        if(!choices.length)continue;
        beginEffectChoice(state,who,slot,{kind:'deckCard',side:'self',filter:{kind:'pokemon',evolvesFrom:base.name},
          effect:{type:'neoRule',rule:'skyridge:starPieceEvolve',targetUid:slot.uid},resume:'starPieceCheckup'});
        return true;
      }
    }
    return false;
  }

  function endTurn(state){
    if (state.phase !== 'battle') return;
    if(offerHandSpecialEnergyChoice(state,'endTurn',null))return;
    if(state.snap99Duel)snap99DuelRestore(state,true);
    if(state.snap99DuelEnding){delete state.snap99DuelEnding;delete state.xy5BarragePending;delete state.xy5BarrageSecond;delete state.pendingRepeatAttack;}

    if(snap99EvaluationStates.has(state))return;
    if(snap99WaterfallOffer(state,'endTurn',null))return;
    if(sv6ZeroOffer(state,'endTurn',null))return;
    if(state.xy5BarragePending?.festival){const pending=state.xy5BarragePending;delete state.xy5BarragePending;const p=state.sides[pending.side]?.active;if(pending.side===state.activeSide&&pending.turn===state.turnNumber&&p?.uid===pending.sourceUid&&p.cardId===pending.sourceCardId&&sv6FestivalLead(state,pending.side,p)){state.xy5BarrageSecond={...pending};state.log.push({type:'sv6FestivalLead',side:pending.side,attackNumber:2});return;}}
    if(state.xy5BarragePending?.fluffy){const pending=state.xy5BarragePending;delete state.xy5BarragePending;const p=state.sides[pending.side]?.active;if(pending.side===state.activeSide&&pending.turn===state.turnNumber&&p?.uid===pending.sourceUid&&p.cardId===pending.sourceCardId&&!effects.abilitiesSuppressed(state,pending.side,p,data.cardById)){state.xy5BarrageSecond={...pending};state.log.push({type:'swsh7FluffyBarrage',side:pending.side,attackNumber:2});return;}}
    const blunder=state.sides[state.activeSide];if(blunder.swsh9Blunder?.turn===state.turnNumber){const n=blunder.swsh9Blunder.uids.length;delete blunder.swsh9Blunder;for(let i=0;i<n*3;i++)drawCard(blunder);state.log.push({type:'swsh9BlunderPolicy',side:state.activeSide,count:n});}
    const amarys=state.sides[state.activeSide];if(amarys.sv8pt5AmarysTurn===state.turnNumber){delete amarys.sv8pt5AmarysTurn;if(amarys.hand.length>=5){const discarded=amarys.hand.splice(0);amarys.discard.push(...discarded);state.log.push({type:'sv8pt5Amarys',side:state.activeSide,count:discarded.length});}}
    const sm12Ending=state.sides[state.activeSide];if(sm12Ending.sm12FullForceTurn===state.turnNumber){delete sm12Ending.sm12FullForceTurn;if(sm12Ending.hand.length>2){beginEffectChoice(state,state.activeSide,sm12Ending.active||sm12Ending.bench[0],{kind:'handCard',side:'self',effect:{type:'sm7Rule',rule:'sm12FullForceTrim'},resume:'dp7ContinueEndTurn'});return;}}
    delete state.sm11LazyEnd;
    if(state.format==='classic'){const owner=state.activeSide==='player'?'opponent':'player',board=state.sides[owner];for(const p of pokemonOn(board))for(const ref of toolsOf(p).filter(r=>['sm11-196','sm11-251'].includes(r.cardId))){if(!activeToolsOf(state,p).includes(ref))continue;if(p.tool?.uid===ref.uid)p.tool=p.extraTools?.shift()||null;else p.extraTools=(p.extraTools||[]).filter(x=>x.uid!==ref.uid);board.discard.push(ref);}}
    const sm11Ending=state.sides[state.activeSide];if(sm11Ending.sm11BlueTurn===state.turnNumber){delete sm11Ending.sm11BlueTurn;while(sm11Ending.hand.length<Math.min(8,Number(sm11Ending.handLimit??8))&&sm11Ending.deck.length)drawCard(sm11Ending);}
    if(state.format==='classic')for(const p of pokemonOn(state.sides[state.activeSide]))for(const ref of [...(p.specialEnergy||[])])if(['sm10-190','sm10-234'].includes(ref.cardId)){if(!effects.specialEnergyTextActive(state,ref,data.cardById)){ref.sm10SpectralSkippedExpiry=true;continue;}if(ref.sm10SpectralSkippedExpiry)continue;if(!effects.snap99DiscardAttachedSpecial(state,state.sides[state.activeSide],p,ref,data.cardById))state.sides[state.activeSide].discard.push(ref);p.specialEnergy=p.specialEnergy.filter(x=>x.uid!==ref.uid);}
    if(state.format==='classic')for(const p of pokemonOn(state.sides[state.activeSide]))for(const ref of [...(p.specialEnergy||[])])if(['rsv10pt5-86','me2-124'].includes(ref.cardId)&&effects.specialEnergyTextActive(state,ref,data.cardById,p)){p.specialEnergy=p.specialEnergy.filter(x=>x.uid!==ref.uid);if(!effects.snap99DiscardAttachedSpecial(state,state.sides[state.activeSide],p,ref,data.cardById))state.sides[state.activeSide].discard.push(ref);}
    // Ultra Prism Dialga Timeless-GX: a real extra owner turn, without a
    // between-turn step, opponent draw, or changing Active side. Only valid
    // after attack effects/KO and any Prize decisions have resolved.
    if(state.format==='classic'&&state.sm5ExtraTurn?.side===state.activeSide&&
       Number(state.sm5ExtraTurn.turn)===Number(state.turnNumber)){
      if(npChampionshipTrim(state,'dp7ContinueEndTurn'))return;
      const who=state.activeSide;delete state.sm5ExtraTurn;
      if(state.turnNumber>=100){advanceTurn(state);return;}
      const board=state.sides[who];board.pointsGainedLastTurn=Number(board.pointsGainedThisTurn||0);
      board.pointsGainedThisTurn=0;state.turnNumber++;
      state.modifiers=(state.modifiers||[]).filter(m=>m.expiresTurn==null||m.expiresTurn>=state.turnNumber);
      state.log.push({type:'sm5TimelessExtraTurn',side:who,turnNumber:state.turnNumber});
      beginTurn(state,who);return;
    }
    if(state.format==='classic'){
      for(const owner of ['player','opponent'])for(const slot of pokemonOn(state.sides[owner])){
        const refs=toolsOf(slot).filter(r=>r.cardId==='xy11-80'&&
          Number(r.xy11ExpiresTurn)<=Number(state.turnNumber)&&state.activeSide!==owner);
        for(const ref of refs){
          if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
          else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
          state.sides[owner].discard.push(ref);
          state.log.push({type:'xy11WonderLockExpired',side:owner,targetUid:slot.uid});
        }
      }
    }

    if(state.format==='classic'&&state.xy5BarragePending){
      const pending=state.xy5BarragePending;delete state.xy5BarragePending;
      if(pending.side===state.activeSide&&pending.turn===state.turnNumber&&
         state.sides[pending.side]?.active?.uid===pending.sourceUid){
        state.xy5BarrageSecond={...pending};
        state.log.push({type:'xy5OmegaBarrage',side:pending.side,attackNumber:2});
        return;
      }
    }
    delete state.xy5BarrageSecond;
    // Emergency Jelly resolves at either turn end, before Pokémon Checkup.
    if(state.format==='classic')for(const owner of ['player','opponent']){
      const board=state.sides[owner];for(const p of pokemonOn(board)){
        const remaining=maxHp(state,owner,p)-Number(p.damage||0);
        if(remaining<=0||remaining>30||!p.damage||effects.healingIsBlocked(state,p,data.cardById))continue;
        const ref=activeToolsOf(state,p).find(r=>r.cardId==='swsh12-155');if(!ref)continue;
        const healed=Math.min(effects.legendaryHealAmount(state,p,data.cardById,120),Number(p.damage));p.damage-=healed;
        if(p.tool?.uid===ref.uid)p.tool=p.extraTools?.shift()||null;else p.extraTools=(p.extraTools||[]).filter(r=>r.uid!==ref.uid);
        board.discard.push(ref);state.log.push({type:'heal',side:owner,targetUid:p.uid,amount:healed,reason:'Emergency Jelly'});
      }
    }
    // Serperior Royal Heal: between-turn healing is global to its owner's
    // Pokémon, once per active copy, and respects Ability suppression.
    if(state.format==='classic')for(const who of ['player','opponent']){
      const board=state.sides[who];
      const healers=pokemonOn(board).filter(p=>p.cardId==='bw11-8'&&!effects.abilitiesSuppressed(state,who,p,data.cardById));
      if(healers.length)for(const p of pokemonOn(board))if(p.damage>0){
        const before=p.damage;p.damage=Math.max(0,p.damage-effects.legendaryHealAmount(state,p,data.cardById,(10*healers.length)));
        state.log.push({type:'heal',side:who,reason:'Royal Heal',targetUid:p.uid,amount:before-p.damage});
      }
    }
    if(state.format==='classic'){
      const ending=state.activeSide;
      for(const owner of ['player','opponent'])if(owner!==ending){
        for(const slot of pokemonOn(state.sides[owner]))for(const ref of [...toolsOf(slot)])if(ref.cardId==='pl4-84'&&Number(ref.attachedTurn)<Number(state.turnNumber)){
          if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
          else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==ref.uid);
          state.sides[owner].discard.push(ref);state.log.push({type:'pl4BufferPieceExpired',side:owner,targetUid:slot.uid});
        }
      }
    }
    if(state.format==='classic'){const owner=state.sides[state.activeSide];if(owner.pl2CharonRef){const ref=owner.pl2CharonRef;delete owner.pl2CharonRef;const i=owner.discard.findIndex(r=>r.uid===ref.uid);if(i>=0)owner.hand.push(...owner.discard.splice(i,1));state.log.push({type:'pl2CharonReturn',side:state.activeSide});}}
    if(state.format==='classic'){
      const who=state.activeSide,owner=state.sides[who];
      for(const target of pokemonOn(owner))if(target.pl3DoomNewsEndOwner===who&&Number(target.pl3DoomNewsFrom||0)<Number(state.turnNumber)){
        delete target.pl3DoomNewsEndOwner;delete target.pl3DoomNewsFrom;
        target.damage=Math.max(Number(target.damage||0),maxHp(state,who,target));
        state.log.push({type:'pl3DoomNews',side:who,targetUid:target.uid,knockout:true});
      }
    }
    // Dark Slumber: Sleep is applied at the end of the Defending Pokémon's
    // next turn. An Active switch removes the delayed effect from that target.
    if(state.format==='classic'){
      const who=state.activeSide,board=state.sides[who];
      for(const p of pokemonOn(board))if(p.dp5DarkSlumber&&state.turnNumber>=Number(p.dp5DarkSlumber.due||Infinity)){
        const due=p.dp5DarkSlumber;delete p.dp5DarkSlumber;
        if(board.active===p&&due.targetUid===p.uid){p.conditions={...(p.conditions||{}),sleep:true};state.log.push({type:'status',side:who,status:'sleep',cardId:p.cardId,reason:'Dark Slumber'});}
      }
    }
    if(state.format==='classic'){
      const turn=state.turnNumber,who=state.activeSide,ownBoard=state.sides[who];
      for(const side of ['player','opponent'])for(const slot of pokemonOn(state.sides[side])){
        if(side===who&&Number(slot.dp6EnergyDissolveUntil)===turn){
          const type=Object.keys(slot.energy||{}).find(t=>Number(slot.energy[t]||0)>0);
          if(type){slot.energy[type]--;effects.snap99DiscardAttachedBasic(state,ownBoard,slot,type,1,data.cardById);state.log.push({type:'dp6EnergyDissolve',side,targetUid:slot.uid,type});}
          else if((slot.specialEnergy||[]).length){const ref=slot.specialEnergy.shift();if(!effects.snap99DiscardAttachedSpecial(state,ownBoard,slot,ref,data.cardById))ownBoard.discard.push(ref);state.log.push({type:'dp6EnergyDissolve',side,targetUid:slot.uid,type:'Special'});}
          delete slot.dp6EnergyDissolveUntil;
        }
        for(const ref of [...toolsOf(slot)])if(ref.cardId==='dp6-129'&&Number(ref.dp6BubbleCoatDamagedTurn)===turn){
          if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
          else slot.extraTools=(slot.extraTools||[]).filter(t=>t.uid!==ref.uid);
          state.sides[side].discard.push(ref);state.log.push({type:'dp6BubbleCoatExpired',side,targetUid:slot.uid});
        }
      }
    }
    if(state.format==='classic'){const owner=state.activeSide,board=state.sides[owner],active=board.active,prior=active?.dp7PreAttackEnergy;
      if(active&&prior){active.dp7DiscardedBasicAttack={};for(const [t,n] of Object.entries(prior)){const amount=Math.max(0,Number(n||0)-Number(active.energy?.[t]||0));if(amount)active.dp7DiscardedBasicAttack[t]=amount;}active.dp7DiscardedBasicAttackTurn=state.turnNumber;delete active.dp7PreAttackEnergy;}
    }
    if(state.format==='classic'&&!state.dp7HeatWaveEndDone){const owner=state.activeSide,board=state.sides[owner],active=board.active;
      const lvx=pokemonOn(board).find(p=>['dp7-97','dpp-DP31'].includes(p.cardId)&&p!==active&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
      if(lvx&&active&&Number(active.dp7DiscardedBasicAttackTurn)===Number(state.turnNumber)&&Object.keys(active.dp7DiscardedBasicAttack||{}).some(t=>Number(board.energyDiscard?.[t]||0)>0)){
        state.dp7HeatWaveEndDone=true;beginEffectChoice(state,owner,lvx,{kind:'option',side:'self',options:['Skip Heat Wave','Reattach Energy discarded by the Active attack'],effect:{type:'neoRule',rule:'dp7:97:heatWave',stage:'offer'}});
        state.pendingChoice.resume='dp7ContinueEndTurn';return;
      }}
    delete state.dp7HeatWaveEndDone;
    if(state.format==='classic'){
      const owner=state.activeSide,board=state.sides[owner];
      const source=pokemonOn(board).find(p=>p.cardId==='pgo-4'&&p.pgoSunnyBloomTurn!==state.turnNumber&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
      if(source&&board.lastAttackTurn===state.turnNumber&&board.hand.length<4&&board.deck.length){source.pgoSunnyBloomTurn=state.turnNumber;beginEffectChoice(state,owner,source,{kind:'option',side:'self',options:['Draw until 4 cards','Skip Sunny Bloom'],effect:{type:'sm7Rule',rule:'pgoSunnyBloom'},resume:'dp7ContinueEndTurn'});return;}
    }
    if(state.format==='classic'){
      const owner=state.activeSide,board=state.sides[owner];
      const source=pokemonOn(board).find(p=>['sv3-85','svp-38'].includes(p.cardId)&&p.sv3PreciousGiftTurn!==state.turnNumber&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
      if(source&&board.lastAttackTurn===state.turnNumber&&board.hand.length<8&&board.deck.length){source.sv3PreciousGiftTurn=state.turnNumber;beginEffectChoice(state,owner,source,{kind:'option',side:'self',options:['Draw until 8 cards','Skip Precious Gift'],effect:{type:'sm7Rule',rule:'sv3PreciousGift'},resume:'dp7ContinueEndTurn'});return;}
    }
    if(state.format==='classic'){
      const owner=state.activeSide,board=state.sides[owner],active=board.active;
      if(active&&board.lastAttackTurn===state.turnNumber&&active.sv65PowerglassTurn!==state.turnNumber&&activeToolsOf(state,active).some(ref=>['sv6pt5-63','sv6pt5-97'].includes(ref.cardId))&&(board.discard.some(ref=>data.cardById(ref.cardId)?.basicEnergy)||Object.values(board.energyDiscard||{}).some(n=>Number(n)>0))){
        active.sv65PowerglassTurn=state.turnNumber;
        effects.applyEffect({type:'sm7Rule',rule:'sm12DiscardAttach',left:1,basicOnly:true,sourceSelf:true,optional:true},effectContext(state,owner,{},active));
        if(state.phase==='effectChoice'){state.pendingChoice.resume='dp7ContinueEndTurn';return;}
      }
    }
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who]))if(p.cardId==='dpp-DP24'&&p.dppEnigmaBerryTurn===state.turnNumber){delete p.dppEnigmaBerryTurn;if(p.damage<maxHp(state,who,p))effects.applyEffect({type:'healSelf',amount:40},effectContext(state,who,{},p));}
    // Printed held berries are not abilities or attached Tools.
    if(state.format==='classic')for(const p of pokemonOn(state.sides[state.activeSide]))if(data.cardById(p.cardId)?.heldItem==='Oran Berry'&&p.popOranBerryTurn!==state.turnNumber&&p.damage>0&&p.damage<maxHp(state,state.activeSide,p)){
      p.popOranBerryTurn=state.turnNumber;const before=p.damage;effects.applyEffect({type:'healSelf',amount:10},effectContext(state,state.activeSide,{},p));if(p.damage<before)state.log.push({type:'heldItem',side:state.activeSide,cardId:p.cardId,name:'Oran Berry',amount:before-p.damage});
    }
    triggerAbilities(state,'endTurn','player');triggerAbilities(state,'endTurn','opponent');
    triggerPersistent(state,'endTurn','player');triggerPersistent(state,'endTurn','opponent');
    effects.resolveDelayedEffects?.(state,state.activeSide,data.cardById,(side,source)=>effectContext(state,side,{},source));
    if(state.format==='classic'){
      const who=state.activeSide,board=state.sides[who];
      if(board.dp1SupremeHeld?.length&&state.turnNumber>=Number(board.dp1SupremeReturnTurn||Infinity)){
        const held=board.dp1SupremeHeld.splice(0);board.hand.push(...held);
        delete board.dp1SupremeHeld;delete board.dp1SupremeReturnTurn;
        state.log.push({type:'dp1SupremeReturn',side:who,amount:held.length});
      }
      for(const slot of pokemonOn(board))for(const ref of [...(slot.specialEnergy||[])]){
        if(!effects.specialEnergyTextActive(state,ref,data.cardById)||data.cardById(ref.cardId)?.name!=='Boost Energy')continue;
        if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);
        slot.specialEnergy=slot.specialEnergy.filter(x=>x.uid!==ref.uid);
        state.log.push({type:'boostEnergyExpired',side:who,cardId:ref.cardId,targetUid:slot.uid});
      }
    }
    if(state.format==='classic'){const who=state.activeSide,board=state.sides[who];for(const slot of pokemonOn(board)){for(const ref of [...toolsOf(slot)]){
      const magnifier=ref.cardId==='neo4-101',technicalMachine=data.cardById(ref.cardId)?.technicalMachine&&!['bw10-92','bw10-93','me3-70'].includes(ref.cardId);
      const strengthCharm=['ecard1-150','ex4-74','ex8-92','ex15-81'].includes(ref.cardId)&&ref.strengthCharmUsedTurn===state.turnNumber;
      const memoryBerry=ref.cardId==='ecard2-128'&&slot.aquapolisMemoryBerryUsedTurn===state.turnNumber;
      const crystalGuardiansTool=['ex14-76','ex14-80'].includes(ref.cardId)&&ref.ex14UsedTurn===state.turnNumber;
      const weakGuard=false; // Opponent-turn expiry is handled on both boards below.
      if(!magnifier&&!technicalMachine&&!strengthCharm&&!memoryBerry&&!crystalGuardiansTool&&!weakGuard)continue;
      if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==ref.uid);
      board.discard.push(ref);state.log.push({type:technicalMachine?'expeditionTechnicalMachineExpired':strengthCharm?'expeditionStrengthCharmExpired':'neoDestinyMagnifierExpired',side:who,cardId:ref.cardId});
    }}}
      // EX Ruby & Sapphire Tool berries trigger between turns only.
    if(state.format==='classic')for(const who of ['player','opponent']){
      const board=state.sides[who];for(const slot of pokemonOn(board)){
        for(const ref of [...toolsOf(slot)]){
          const lum=ref.cardId==='ex1-84',oran=ref.cardId==='ex1-85';
          if(!(lum&&Object.keys(slot.conditions||{}).length||oran&&Number(slot.damage||0)>=20))continue;
          if(lum)slot.conditions={};else slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(20)));
          if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
          else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==ref.uid);
          board.discard.push(ref);state.log.push({type:'ex1Berry',side:who,cardId:ref.cardId,pokemon:slot.cardId});
        }
      }
    }
    if(state.format==='classic')for(const who of ['player','opponent']){
      if(who===state.activeSide)continue;
      const board=state.sides[who];for(const slot of pokemonOn(board))for(const ref of [...toolsOf(slot)]){
        if(ref.cardId!=='ex14-81'||Number(ref.attachedTurn||0)>=Number(state.turnNumber))continue;
        if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
        else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
        board.discard.push(ref);state.log.push({type:'ex14MysteriousShardExpired',side:who,cardId:slot.cardId});
      }
    }
    if(state.format==='classic')for(const who of ['player','opponent']){
        const board=state.sides[who];for(const slot of pokemonOn(board)){
          for(const ref of [...toolsOf(slot)]){
            if(ref.cardId!=='ecard2-125'||Number(data.cardById(slot.cardId)?.hp||0)-Number(slot.damage||0)>20)continue;
            slot.damage=Math.max(0,Number(slot.damage||0)-effects.legendaryHealAmount(state,slot,data.cardById,(30)));
            if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
            else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==ref.uid);
            board.discard.push(ref);state.log.push({type:'aquapolisHealingBerry',side:who,healed:30});
          }
          for(const ref of [...toolsOf(slot)])if(['ex3-83','ex15-72','sm10-180','sm10-232'].includes(ref.cardId)&&who!==state.activeSide&&state.turnNumber>=Number(ref.attachedTurn||0)){
            if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
            else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
            board.discard.push(ref);state.log.push({type:'ex3BufferPieceExpired',side:who});
          }
          for(const ref of [...toolsOf(slot)])if(ref.cardId==='ecard2-141'&&who!==state.activeSide&&state.turnNumber>Number(ref.attachedTurn||0)){
            if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
            else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
            board.discard.push(ref);delete slot.weaknessGuard;
            state.log.push({type:'aquapolisWeaknessGuardExpired',side:who});
          }
          for(const ref of [...(slot.specialEnergy||[])])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&ref.cardId==='ex7-95'&&who===state.activeSide){if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);slot.specialEnergy=slot.specialEnergy.filter(r=>r.uid!==ref.uid);state.log.push({type:'ex7REnergyExpired',side:who,cardId:slot.cardId});}
          for(const ref of [...(slot.specialEnergy||[])])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&['ex4-86','ex4-87','dc1-33','dc1-34'].includes(ref.cardId)&&who===state.activeSide){if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);slot.specialEnergy=slot.specialEnergy.filter(r=>r.uid!==ref.uid);state.log.push({type:'ex4SpecialEnergyExpired',side:who,cardId:ref.cardId});}
          for(const ref of [...(slot.specialEnergy||[])])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&ref.cardId==='ex8-93'&&who===state.activeSide){if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);slot.specialEnergy=slot.specialEnergy.filter(r=>r.uid!==ref.uid);state.log.push({type:'ex8BoostExpired',side:who});}
          for(const ref of [...(slot.specialEnergy||[])])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&ref.cardId==='ecard2-145'&&who===state.activeSide){if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);slot.specialEnergy=slot.specialEnergy.filter(r=>r.uid!==ref.uid);state.log.push({type:'aquapolisBoostExpired',side:who});}
        }
      }
    const expiryOptions=snap99MiracleExpiryOptions(state);
    if(expiryOptions.length>1){beginEffectChoice(state,state.activeSide,state.sides[state.activeSide].active,{kind:'option',side:'self',special:'snap99CuboneExpiry',opts:expiryOptions,options:expiryOptions.map(o=>o.label),prompt:'Cubone Tree — choose the expiring Grass Energy to return to hand'});return;}
    finishEndTurnExpiry(state);
  }
  function snap99MiracleExpiryOptions(state){
    if(state.format!=='classic')return [];
    const board=state.sides[state.activeSide];return pokemonOn(board).flatMap(slot=>effects.snap99RecoveryOptions(state,board,slot,data.cardById,{basicGrass:0,specials:(slot.specialEnergy||[]).filter(r=>r.cardId==='neo4-16'&&effects.specialEnergyTextActive(state,r,data.cardById))}).map(o=>({...o,slotUid:slot.uid,label:o.label+' — '+(slot===board.active?'Active':'Bench '+(Number(slot.benchSlot)+1))})));}
  function npChampionshipTrim(state,resume){
    const side=state.activeSide,board=state.sides[side];
    if(state.format!=='classic'||Number(state.xy11WickedWindUntil||0)>=Number(state.turnNumber)||![state.stadium,state.snap99SecondStadium].some(r=>data.cardById(r?.cardId)?.name==='Championship Arena')||board.hand.length<=7)return false;
    beginEffectChoice(state,side,board.active||board.bench[0],{kind:'handCard',side:'self',effect:{type:'trimHand',side:'self',chooseBy:'owner',maxSize:7},resume,prompt:'Championship Arena — discard until seven cards remain'});
    return true;
  }
  function finishEndTurnExpiry(state){
      if(state.format==='classic')for(const who of ['player','opponent']){
      const side=state.sides[who];for(const slot of pokemonOn(side)){
        if(who===state.activeSide)for(const ref of [...toolsOf(slot)])if(['ecard3-122','ex8-85'].includes(ref.cardId)&&slot.skyridgeCrystalShardUsedTurn===state.turnNumber){
          if(slot.tool?.uid===ref.uid)slot.tool=slot.extraTools?.shift()||null;
          else slot.extraTools=(slot.extraTools||[]).filter(x=>x.uid!==ref.uid);
          side.discard.push(ref);delete slot.skyridgeCrystalShardUsedTurn;
        }
        for(const ref of [...(slot.specialEnergy||[])])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&ref.cardId==='neo4-16'&&who===state.activeSide){if(!effects.snap99DiscardAttachedSpecial(state,side,slot,ref,data.cardById))side.discard.push(ref);slot.specialEnergy=slot.specialEnergy.filter(r=>r.uid!==ref.uid);state.log.push({type:'neoDestinyMiracleDiscard',side:who,cardId:slot.cardId});}
        for(const ref of slot.specialEnergy||[])if(effects.specialEnergyTextActive(state,ref,data.cardById)&&['neo1-104','ecard1-158','ecard2-142'].includes(ref.cardId)&&!data.cardById(slot.cardId)?.types?.includes('Darkness')&&!/Dark/i.test(data.cardById(slot.cardId)?.name||''))slot.damage=Number(slot.damage||0)+10;
      }
    }
    if(state.format==='classic')for(const ownerSide of ['player','opponent']){
      if(ownerSide===state.activeSide)continue;
      const owner=state.sides[ownerSide];for(const slot of [owner.active,...owner.bench].filter(Boolean)){
        if(Number(slot.florioHibernateDue)!==Number(state.turnNumber))continue;
        for(const [type,n] of Object.entries(slot.energy||{}))owner.energyDiscard[type]=Number(owner.energyDiscard[type]||0)+Number(n||0);
        owner.discard.push(...(slot.specialEnergy||[]));slot.energy={};slot.specialEnergy=[];
        delete slot.florioHibernateDue;
        state.log.push({type:'lentalEffect',cardId:slot.cardId,reason:'Hibernate Energy discard'});
      }
    }
    for(const ownerSide of ['player','opponent'])for(const slot of [state.sides[ownerSide].active,...state.sides[ownerSide].bench].filter(Boolean)){const keep=[];for(const ref of temporaryTrainersOf(slot)){const card=data.cardById(ref.cardId),expire=card?.expires;const due=expire==='endOwnTurn'?state.activeSide===ownerSide:expire==='endOpponentTurn'?state.activeSide!==ownerSide&&Number(state.turnNumber)>Number(ref.attachedTurn):false;if(due)state.sides[ownerSide].discard.push(ref);else keep.push(ref);}slot.temporaryTrainers=keep;}
    if(state.format==='classic'){const side=state.activeSide,ss=state.sides[side],pending=ss.gymCharity; if(pending&&pending.turn===state.turnNumber){const target=[ss.active,...ss.bench].find(p=>p&&p.uid===pending.activeUid);if(target&&target.damage<maxHp(state,side,target)){const idx=ss.discard.findIndex(r=>r.uid===pending.uid);if(idx>=0)ss.hand.push(...ss.discard.splice(idx,1));}ss.gymCharity=null;}}
    if(state.format==='classic'){const ss=state.sides[state.activeSide],slot=ss.active;if(slot?.cardId==='SNAPFOUNJA-061'&&ss.lastAttackTurn===state.turnNumber)slot.conditions={...(slot.conditions||{}),sleep:true};}
    if(npChampionshipTrim(state,'npArenaCheckup'))return;
    finishEndTurnCheckup(state);
  }
  function finishEndTurnCheckup(state){
    // Overthink ends before between-turn Pokémon Checkup.
    const overthinkBoard=state.sides[state.activeSide];if(overthinkBoard.sv151OverthinkTurn===overthinkBoard.turnCount)delete overthinkBoard.sv151OverthinkTurn;
    // activeSide stays on the ending player until Checkup KOs and promotion
    // finish. Cubone Tree must not mistake this interval for that player’s turn.
    state.snap99BetweenTurns=true;
    checkup(state);
    // Secret Wonders Dugtrio Dig Trap: only if it remained Active through
    // the opponent's following turn; the Dugtrio owner chooses the Bench hit.
    if(state.format==='classic'){
      const ownerSide=state.activeSide==='player'?'opponent':'player';
      const source=state.sides[ownerSide].active;
      if(source?.cardId==='dp3-24'&&Number(source.dp3DigTrapUntil)===state.turnNumber&&
          state.sides[state.activeSide].bench.length){
        delete source.dp3DigTrapUntil;
        beginEffectChoice(state,ownerSide,source,{kind:'pokemon',side:'self',selectionSide:state.activeSide,includeActive:false,
          effect:{type:'neoRule',rule:'dp3:24:digTrapEnd'},resume:'dp3DigTrapEnd'});
        return;
      }
    }
    if(state.format==='classic')for(const ownerSide of ['player','opponent']){
      const owner=state.sides[ownerSide],foe=state.sides[ownerSide==='player'?'opponent':'player'],snorlax=owner.active;
      if(snorlax?.cardId==='ex15-10'&&snorlax.conditions?.sleep&&foe.active&&
         !effects.abilitiesSuppressed(state,ownerSide,snorlax,data.cardById)){
        foe.active.damage=Number(foe.active.damage||0)+20;
        state.log.push({type:'ex15Bedhead',side:ownerSide,targetUid:foe.active.uid,amount:20});}}
    if(!resolveKnockOut(state,'advanceTurn')&&!beginSkyridgeStarPieceChoice(state))advanceTurn(state);
  }

  function attackResultSnapshot(slot){return {damage:Number(slot?.damage||0),conditions:JSON.parse(JSON.stringify(slot?.conditions||{})),energyCards:Object.values(slot?.energy||{}).reduce((n,x)=>n+Number(x||0),0)+(slot?.specialEnergy||[]).length,attackGate:slot?.attackGate?JSON.parse(JSON.stringify(slot.attackGate)):null,locks:JSON.parse(JSON.stringify(slot?.locks||[])),weaknessOverride:slot?.weaknessOverride??null,resistanceOverride:slot?.resistanceOverride??null};}
  function finalizeAttackResult(state){
    const nitro=state.me4NitroAttack;delete state.me4NitroAttack;
    if(nitro&&nitro.turn===state.turnNumber){const board=state.sides[nitro.side],p=findSlotByUid(state,nitro.side,nitro.attackerUid);if(p)for(const uid of nitro.discardedUids.filter(uid=>!nitro.excludedUids.includes(uid))){const i=board.discard.findIndex(r=>r.uid===uid&&['me4-86','me6-134'].includes(r.cardId));if(i<0||!effects.specialEnergyTextActive(state,board.discard[i],data.cardById,p))continue;board.hand.push(...board.discard.splice(i,1));state.log.push({type:'me4NitroReturn',side:nitro.side,energyUid:uid});}}
    const boomerang=state.sv6BoomerangAttack;delete state.sv6BoomerangAttack;
    if(boomerang&&boomerang.turn===state.turnNumber){const board=state.sides[boomerang.side],p=findSlotByUid(state,boomerang.side,boomerang.attackerUid);if(p)for(const uid of boomerang.cardUids){const i=board.discard.findIndex(r=>r.uid===uid&&r.cardId==='sv6-166');if(i<0||!effects.specialEnergyTextActive(state,board.discard[i],data.cardById,p))continue;(p.specialEnergy||(p.specialEnergy=[])).push(...board.discard.splice(i,1));state.log.push({type:'sv6BoomerangReturn',side:boomerang.side,targetUid:p.uid,energyUid:uid});}}
    const burning=state.xy8BurningAttack;delete state.xy8BurningAttack;
    if(burning&&burning.turn===state.turnNumber&&burning.cardUids?.length){
      const board=state.sides[burning.side],pokemon=pokemonOn(board).find(p=>p.uid===burning.attackerUid);
      if(pokemon&&data.cardById(pokemon.cardId)?.types?.includes('Fire'))for(const uid of burning.cardUids){
        const index=board.discard.findIndex(ref=>ref.uid===uid&&ref.cardId==='xy8-151');
        if(index<0)continue;
        const [ref]=board.discard.splice(index,1);
        pokemon.specialEnergy=pokemon.specialEnergy||[];pokemon.specialEnergy.push(ref);
        state.log.push({type:'xy8BurningEnergyReturn',side:burning.side,pokemonUid:pokemon.uid,energyUid:uid});
      }
    }
    const pending=state.pendingAttackResult;if(!pending)return;delete state.pendingAttackResult;const ss=state.sides[pending.defenderSide],slot=[ss.active,...ss.bench].find(x=>x&&x.uid===pending.defenderUid);if(!slot)return;const after=attackResultSnapshot(slot),before=pending.before,changedConditions={};for(const [key,value] of Object.entries(after.conditions||{}))if(JSON.stringify(value)!==JSON.stringify(before.conditions?.[key]))changedConditions[key]=value;const beforeLocks=before.locks||[],afterLocks=after.locks||[];slot.lastAttackResult={turn:pending.turn,damage:Math.max(0,after.damage-before.damage),conditions:changedConditions,energyCardsDiscarded:Math.max(0,Number(before.energyCards||0)-Number(after.energyCards||0)),attackGate:JSON.stringify(after.attackGate)!==JSON.stringify(before.attackGate)?after.attackGate:null,locks:afterLocks.slice(beforeLocks.length),weaknessOverride:after.weaknessOverride!==before.weaknessOverride?after.weaknessOverride:null,resistanceOverride:after.resistanceOverride!==before.resistanceOverride?after.resistanceOverride:null};}

  function prizeValue(card){return data.CLASSIC.prizeValue(card);}
  function discardKnockedOut(state,s, slot, options){
    if(slot.pl1LostZoneOnKO){
      s.lostZone=s.lostZone||[];
      for(const [i,id] of (slot.stack||[slot.cardId]).entries())s.lostZone.push({uid:i===0&&data.cardById(id)?.prismStar?slot.uid:slot.uid+'-pl1-lost-'+i,cardId:id});
      s.lostZone.push(...toolsOf(slot),...temporaryTrainersOf(slot),...(slot.specialEnergy||[]));
      const types={Grass:'base1-99',Fire:'base1-98',Water:'base1-102',Lightning:'base1-100',Psychic:'base1-101',Fighting:'base1-97',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy1-140'};
      for(const [type,n] of Object.entries(slot.energy||{}))for(let i=0;i<Number(n||0);i++)
        s.lostZone.push({uid:slot.uid+'-pl1-lost-energy-'+type+'-'+i,cardId:types[type]||'base1-99',zoneGenerated:true});
      return;
    }
    if(slot.snap99KORecoveryPick){
      const opts=effects.snap99RecoveryOptions(state,s,slot,data.cardById,{excludeReturns:true});
      effects.snap99RecoverSelected(state,s,slot,data.cardById,slot.snap99KORecoveryPick,opts);delete slot.snap99KORecoveryPick;if(s.snap99CuboneReservedSlot===slot.uid)delete s.snap99CuboneReservedSlot;
    }
    const keepTop=!!options?.keepTop,topIndex=slot.stack.length-1;
    s.energyDiscard=s.energyDiscard||{};for(const [type,n] of Object.entries(slot.energy||{}))if(Number(n)>0)effects.snap99DiscardAttachedBasic(state,s,slot,type,Number(n),data.cardById);
    for (let i=slot.stack.length-1;i>=0;i--){if(keepTop&&i===topIndex)continue;const ref={uid:i===0&&data.cardById(slot.stack[i])?.prismStar?slot.uid:`${slot.uid}-stack-${i}`,cardId:slot.stack[i]};if(ref.cardId==='SNAPFLORIO-029'){s.lostZone=s.lostZone||[];s.lostZone.push(ref);}else s.discard.push(ref);}
    for(const tool of toolsOf(slot))s.discard.push(tool);
    for(const ref of temporaryTrainersOf(slot))s.discard.push(ref);
      for(const energy of slot.specialEnergy||[])snap99RecycleDiscardedSpecial(state,s,slot,energy);
  }

  // Official Prize choice: the human selects a position without seeing its
  // identity, while existing face-up Prize effects remain visible.  Multiple
  // Prize KOs grant successive choices rather than auto-taking deck order.
  function awardClassicPrize(state,side,index,discardInstead=false){
    const ss=state.sides[side],i=Number(index);
    if(!Number.isInteger(i)||i<0||i>=ss.prizes.length)return false;
    const [ref]=ss.prizes.splice(i,1);
    const foe=side==='player'?'opponent':'player',lostBlock=state.format==='classic'&&pokemonOn(state.sides[foe]).some(p=>p.cardId==='swsh11-107'&&!effects.abilitiesSuppressed(state,foe,p,data.cardById));
    if(lostBlock){(ss.lostZone||(ss.lostZone=[])).push(ref);state.log.push({type:'swsh11LostBlock',side,cardId:ref.cardId});}else if(discardInstead){ss.discard.push(ref);state.log.push({type:'swsh3BillowingSmoke',side,cardId:ref.cardId});}else if(state.format==='classic'&&!ref.faceUp&&((ref.cardId==='swsh7-146'&&emptyBenchSlots(ss).length&&!classicItemPlayLocked(state,side)&&!effects.isActionLocked(state,side,'Item',data.cardById)&&!effects.isActionLocked(state,side,'Trainer',data.cardById)&&ss.deck.some(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.battleEnabled&&eternalZoneCanPlace(state,side,r.cardId)))||(ref.cardId==='swsh7-165'&&state.activeSide===side&&pokemonOn(ss).length)))state.swsh7PrizeReaction={side,ref};else if(state.format==='classic'&&ref.cardId==='sv3pt5-113'&&!ref.faceUp&&state.activeSide===side&&emptyBenchSlots(ss).length&&eternalZoneCanPlace(state,side,ref.cardId)&&!effects.abilitiesSuppressed(state,side,{cardId:ref.cardId},data.cardById,'prize'))state.sm7WishPrize={side,ref};else if(state.format==='classic'&&ref.cardId==='sm7-97'&&!ref.faceUp&&state.activeSide===side&&emptyBenchSlots(ss).length&&ss.prizes.length&&eternalZoneCanPlace(state,side,ref.cardId))state.sm7WishPrize={side,ref};else ss.hand.push(ref);
    ss.prizesTaken=Number(ss.prizesTaken||0)+1;ss.pointsGainedThisTurn=Number(ss.pointsGainedThisTurn||0)+1;
    state.log.push({type:'prize',side,cardId:ref.cardId,prizePosition:i,remaining:ss.prizes.length,taken:ss.prizesTaken});
    if(!lostBlock&&!discardInstead&&state.format==='classic'&&ref.cardId==='xy11-102'&&!ref.faceUp){
      const heads=flipTurnCoin(state,side);
      state.log.push({type:'coin',side,reason:'Greedy Dice',heads,results:[heads]});
      if(heads&&ss.prizes.length){
        const queue=state.pendingPrizeClaims||[];
        const pending=queue.find(x=>x.side===side);
        if(pending)pending.remaining=Number(pending.remaining||0)+1;
        else queue.push({side,remaining:1,reason:'Greedy Dice'});
        state.pendingPrizeClaims=queue;
      }
    }

    return true;
  }
  function beginClassicPrizeChoice(state,resume,cause){
    if(state.cel25cOpenPrizes)for(const who of ['player','opponent'])for(const ref of state.sides[who].prizes||[])ref.faceUp=true;
    const queue=state.pendingPrizeClaims||[];
    while(queue.length||state.sm7WishPrize||state.swsh7PrizeReaction){
      if(state.swsh7PrizeReaction){const {side,ref}=state.swsh7PrizeReaction,ss=state.sides[side],dream=ref.cardId==='swsh7-146';const allowedUids=dream?ss.deck.filter(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.battleEnabled&&eternalZoneCanPlace(state,side,r.cardId)).map(r=>r.uid):pokemonOn(ss).map(p=>p.uid);beginEffectChoice(state,side,ss.active,{kind:dream?'deckCard':'pokemon',side:'self',allowedUids,optional:true,special:'swsh7PrizeReaction',prompt:dream?'Dream Ball: choose a Pokémon to Bench, or take this card into hand':'Treasure Energy: attach to a Pokémon, or take into hand',koResume:resume||null,koCause:cause||null});return true;}

      if(state.sm7WishPrize){const {side,ref}=state.sm7WishPrize;beginEffectChoice(state,side,state.sides[side].active,{kind:'option',side:'self',options:ref.cardId==='sv3pt5-113'?['Put Chansey into hand','Bench Chansey and flip for another Prize']:['Put Jirachi into hand','Bench Jirachi and take another Prize'],optionCardIds:[ref.cardId,ref.cardId],special:'sm7WishPrize',koResume:resume||null,koCause:cause||null});return true;}
      const next=queue[0],ss=state.sides[next.side];
      if(!ss?.prizes?.length||next.remaining<=0){queue.shift();continue;}
      if(next.side==='opponent'){
        // Choose only from visible information; never examine hidden Prize IDs.
        const visible=ss.prizes.map((r,i)=>r.faceUp?i:-1).filter(i=>i>=0);
        const index=visible.length?visible[Math.floor(random(state)*visible.length)]:Math.floor(random(state)*ss.prizes.length);
        awardClassicPrize(state,next.side,index,next.discardInstead);next.remaining--;continue;
      }
      state.phase='effectChoice';state.choiceSide=next.side;
      state.pendingChoice={kind:'prizeCard',special:'chooseClassicPrize',side:next.side,
        originSide:next.side,prompt:next.remaining>1?`Choose a Prize card · ${next.remaining} to take`:'Choose a Prize card',
        koResume:resume||null,koCause:cause||null};
      return true;
    }
    state.pendingPrizeClaims=[];
    return false;
  }

  function swsh7ToolOverflow(state,resume,cause){
    if(state.format!=='classic'||state.phase!=='battle')return false;
    for(const side of [state.activeSide,state.activeSide==='player'?'opponent':'player'])for(const p of pokemonOn(state.sides[side])){
      const toolbox=p.cardId==='bw10-41'||data.cardById(p.cardId)?.reprintOf==='bw10-41';const garb=['swsh7-101','swsh7-216'].includes(p.cardId),boss=['swsh9-88','swsh9-161','swsh9-162'].includes(p.cardId),tune=['sv3-156','sv3-216','sv3-224'].includes(p.cardId);const rotom=String(data.cardById(p.cardId)?.name||'').includes('Rotom');if((garb||boss||tune||rotom||toolbox)&&toolsOf(p).length>1)p.swsh7DoubleTool=true;
      if(!garb&&!boss&&!tune&&!rotom&&!toolbox&&!p.swsh7DoubleTool)continue;
      if(toolsOf(p).length<=1){delete p.swsh7DoubleTool;continue;}
      if(toolsOf(p).length>effects.toolCapacity(state,side,p,data.cardById)){beginEffectChoice(state,side,p,{kind:'toolCard',side:'self',targetUid:p.uid,special:'swsh7ToolOverflow',prompt:(toolbox?'Toolbox':rotom?'Multi Adapter':tune?'Tune-Up':boss?'Boss Pockets':'Rubbish Collecting')+': discard a Pokémon Tool',koResume:resume||null,koCause:cause||null});return true;}
    }return false;
  }
  function sv5HeavyBatonChoice(state,side,slot,left,resume,cause){
    if(!slot||left<=0)return false;
    const board=state.sides[side],targets=board.bench.filter(p=>p&&p.damage<maxHp(state,side,p)&&!p.gymEnergyLock&&Number(p.swsh7PrimevalUntil||0)!==state.turnNumber);
    const types=Object.keys(slot.energy||{}).filter(t=>Number(slot.energy[t])>0);
    const opts=targets.flatMap(p=>types.map(type=>({uid:p.uid,type,label:'Move '+type+' Energy to '+data.cardById(p.cardId)?.name+' (Bench '+(Number(p.benchSlot)+1)+')'})));
    if(!opts.length)return false;
    beginEffectChoice(state,side,slot,{kind:'option',side:'self',special:'sv5HeavyBaton',optional:true,prompt:'Heavy Baton: move up to '+left+' more Basic Energy',options:opts.map(x=>x.label),opts,left,koResume:resume||null,koCause:cause||null});
    return true;
  }
  function sv6ZeroOffer(state,resume,cause){
    while(state.phase==='battle'&&state.sv6ZeroQueue?.length){
      const q=state.sv6ZeroQueue.shift(),p=findSlotByUid(state,q.side,q.uid),board=state.sides[q.side];
      if(q.turn!==state.turnNumber||q.side!==state.activeSide||!p||!board.bench.includes(p)||p.cardId!=='sv6-60'||p.damage>=maxHp(state,q.side,p)||effects.abilitiesSuppressed(state,q.side,p,data.cardById)||eternalZoneActive(state,q.side))continue;
      effects.applyEffect({type:'sm7Rule',rule:'sv6ZeroToHero'},{...effectContext(state,q.side,{},p),isAbility:true});
      if(state.phase==='effectChoice'){Object.assign(state.pendingChoice,{resume:'knockout',koResume:resume||null,koCause:cause||null,isAbility:true});return true;}
    }return false;
  }
  function snap99KnockedSlots(state){
    return ['player','opponent'].flatMap(side=>pokemonOn(state.sides[side]).filter(slot=>Number(slot.damage||0)>=maxHp(state,side,slot)).map(slot=>({side,slot})));
  }
  function snap99OrdinaryGroupKOOptions(state,knocked){
    if(state.format!=='classic'||(state.phase!=='battle'&&state.pendingChoice?.special!=='snap99CuboneGroupKO')||knocked.length<2)return [];
    const side=state.activeSide,board=state.sides[side],ownKnocked=knocked.filter(x=>x.side===side),mixed=ownKnocked.length!==knocked.length;
    if(board.snap99CuboneReservedSlot||board.snap99CuboneTurn===state.turnNumber||!ownKnocked.length)return [];
    const foeSide=side==='player'?'opponent':'player';
    // Own-turn candidates must be ordinary discard destinations. Do not
    // reserve against a KO that may survive, move its stack or rescue Energy.
    if(ownKnocked.some(({slot:p})=>p.pl1LostZoneOnKO||p.pl2WaterRescue||p.transformOnKO||p.dp7EctoplasmTransform||p.koGuard||p.destinyBond||p.dp2ForcedDiscard||p.lastDamageSource?.attack&&p.lastDamageSource.side===foeSide||toolsOf(p).length||temporaryTrainersOf(p).length||abilitiesFor(data.cardById(p.cardId),p,state).length||effects.findPassiveRule(state,side,p,'koGuard',data.cardById)))return [];
    if(pokemonOn(board).some(p=>abilitiesFor(data.cardById(p.cardId),p,state).some(a=>a.type==='triggered'&&['knockedOut','knockedOutByAttack','knockedOutAlly','opponentKnockedOut'].includes(a.event))))return [];
    // Mixed-owner groups are safe only for plain opposing KOs with no
    // interfering rescue, reactions or continuous guards. The opponent's
    // Energy never enters Cubone Tree's choice pool.
    if(mixed){
      if(knocked.filter(x=>x.side!==side).some(({slot:p})=>p.pl1LostZoneOnKO||p.pl2WaterRescue||p.transformOnKO||p.dp7EctoplasmTransform||p.koGuard||p.destinyBond||p.dp2ForcedDiscard||toolsOf(p).length||temporaryTrainersOf(p).length||(p.specialEnergy||[]).length||abilitiesFor(data.cardById(p.cardId),p,state).length||effects.findPassiveRule(state,foeSide,p,'koGuard',data.cardById)))return [];
      if(['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>toolsOf(p).length||temporaryTrainersOf(p).length||abilitiesFor(data.cardById(p.cardId),p,state).length)))return [];
    }
    const options=ownKnocked.flatMap(({slot:p})=>effects.snap99RecoveryOptions(state,board,p,data.cardById,{excludeReturns:true}).map(o=>({...o,slotUid:p.uid,label:o.label+' — '+(data.cardById(p.cardId)?.name||'Pokémon')+(p===board.active?' (Active)':' (Bench '+(Number(p.benchSlot)+1)+')')})));
    const basic=options.find(o=>!o.uid);return [...(basic?[basic]:[]),...options.filter(o=>o.uid)];
  }
  function fossilDittoLethal(state){return state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>effects.isFossilDitto(p)&&(p!==state.sides[w].active||state.sides[w==='player'?'opponent':'player'].active)&&Number(p.damage||0)>=maxHp(state,w,p)));}
  function resolveKnockOut(state,resume,cause){
    if(offerHandSpecialEnergyChoice(state,resume,cause))return true;
    if(state.snap99Duel&&(resume==='endTurn'||resume==='repeatAttack'||cause==='attack'))snap99DuelRestore(state,true);
    // Resolve the entire Unstable Charge group only after all Item choices finish.
    if(state.phase==='battle'&&state.snap99ChargeQueue?.length){
      const queue=state.snap99ChargeQueue;delete state.snap99ChargeQueue;
      for(const q of queue){const source=findSlotByUid(state,q.side,q.uid);if(!source||source.cardId!=='SNAP99-101')continue;
        const ctx={...effectContext(state,q.side,{},source),isAbility:true};
        effects.applyEffect({type:'damage',target:'self',amount:120},ctx);
        effects.applyEffect({type:'damage',target:'opponentActive',amount:120},ctx);
        state.log.push({type:'snap99UnstableCharge',side:q.side,sourceUid:q.uid,cardId:q.cardId});
      }
    }
    if(snap99WaterfallOffer(state,resume,cause))return true;
    if(sv6ZeroOffer(state,resume,cause))return true;
    if(swsh7ToolOverflow(state,resume,cause))return true;
    // Smog Signals is a reactive search: resolve after attack effects, but
    // before the KO removes its source (even a lethal hit can trigger it).
    while(state.phase==='battle'&&state.sv10SmogQueue?.length){
      const q=state.sv10SmogQueue.shift(),p=findSlotByUid(state,q.side,q.uid);
      const ability=data.cardById(p?.cardId)?.abilities?.find(a=>a.name==='Smog Signals');
      if(!p||!ability||effects.abilitiesSuppressed(state,q.side,p,data.cardById))continue;
      effects.applyEffect(ability.effect,{...effectContext(state,q.side,{},p),isAbility:true});
      state.log.push({type:'ability',side:q.side,cardId:p.cardId,ability:ability.name,event:'damagedByAttack'});
      if(state.phase==='effectChoice'){Object.assign(state.pendingChoice,{resume:'knockout',koResume:resume||null,koCause:cause||null,isAbility:true});return true;}
    }
    while(state.phase==='battle'&&state.wpChainQueue?.length){
      const q=state.wpChainQueue.shift(),p=findSlotByUid(state,q.side,q.uid);
      if(!p||p.cardId!=='basep-11'||['sleep','confusion','paralysis'].some(k=>p.conditions?.[k])||effects.abilitiesSuppressed(state,q.side,p,data.cardById))continue;
      effects.applyEffect({type:'neoRule',rule:'wp:chainReaction'},{...effectContext(state,q.side,{},p),isAbility:true});
      if(state.phase==='effectChoice'){Object.assign(state.pendingChoice,{resume:'knockout',koResume:resume||null,koCause:cause||null,isAbility:true});return true;}
    }
    if(state.phase==='battle'&&cause==='attack'){
      for(const owner of ['player','opponent'])for(const p of pokemonOn(state.sides[owner]))if(p.cardId==='basep-34'&&p.wpBoltSeenTurn!==state.turnNumber&&p.lastDamageSource?.attack&&p.lastDamageSource.turn===state.turnNumber&&p.lastDamageSource.side!==owner&&p.damage<maxHp(state,owner,p)&&!['sleep','confusion','paralysis'].some(k=>p.conditions?.[k])&&!effects.abilitiesSuppressed(state,owner,p,data.cardById)){
        p.wpBoltSeenTurn=state.turnNumber;(state.wpBoltQueue||(state.wpBoltQueue=[])).push({side:owner,uid:p.uid});
      }
      for(const q of state.wpBoltQueue||[]){const p=findSlotByUid(state,q.side,q.uid);if(!p||p.damage>=maxHp(state,q.side,p))continue;const heads=flipTurnCoin(state,q.side);state.log.push({type:'coin',side:q.side,reason:'Bolt',heads,results:[heads]});if(heads)effects.applyEffect({type:'shuffleIntoDeck',target:'self',includeAttached:true},{...effectContext(state,q.side,{},p),isAbility:true});}delete state.wpBoltQueue;
    }
    while(state.phase==='battle'&&state.swsh10ResonantQueue?.length){
      const q=state.swsh10ResonantQueue.shift(),p=findSlotByUid(state,q.side,q.uid);
      if(!p||p.cardId!=='swsh10-119'||effects.abilitiesSuppressed(state,q.side,p,data.cardById))continue;
      effects.applyEffect({type:'sm7Rule',rule:'swsh10ResonantEvolution'},{...effectContext(state,q.side,{},p),isAbility:true});
      if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;}
    }

    // Reactive selection is delayed until any attack-effect choices finish,
    // but still resolves before removing either knocked-out Pokémon.
    while(state.phase==='battle'&&state.swsh1SnapTrapQueue?.length){
      const q=state.swsh1SnapTrapQueue.shift(),p=findSlotByUid(state,q.attackerSide,q.attackerUid),source=findSlotByUid(state,q.owner,q.sourceUid);if(!p)continue;
      if(q.kind==='sv6HandheldFan'){
        const targets=state.sides[q.attackerSide].bench.filter(t=>t&&t!==p&&t.damage<maxHp(state,q.attackerSide,t)&&!t.gymEnergyLock&&Number(t.swsh7PrimevalUntil||0)!==state.turnNumber);
        const energy=[...Object.entries(p.energy||{}).filter(([t,n])=>Number(n)>0).map(([type])=>({type,label:type+' Energy'})),...(p.specialEnergy||[]).map(r=>({uid:r.uid,label:data.cardById(r.cardId)?.name||'Special Energy'}))];
        const opts=targets.flatMap(t=>energy.map(e=>({...e,targetUid:t.uid,label:e.label+' to '+data.cardById(t.cardId)?.name+' (Bench '+(Number(t.benchSlot)+1)+')'})));
        if(!opts.length)continue;
        beginEffectChoice(state,q.owner,source,{kind:'option',side:'self',special:'sv6HandheldFan',prompt:'Handheld Fan: move an Energy from the attacker to its Bench',options:opts.map(e=>e.label),opts,attackerUid:q.attackerUid,attackerSide:q.attackerSide,koResume:resume,koCause:cause});return true;
      }
      if(q.kind==='spiritMask'){
        if(!state.sides[q.attackerSide].hand.length)continue;
        beginEffectChoice(state,q.owner,source,{kind:'handCard',side:'opponent',special:'swsh7SpiritMask',prompt:'Spirit Mask: discard a card from your hand',koResume:resume,koCause:cause});return true;
      }
      const disruption=q.kind==='snap99PsychicDisruption';if(disruption&&!source)continue;
      const helmet=q.kind==='ruggedHelmet' ,basicIds={Fighting:'neo1-106',Fire:'neo1-107',Grass:'neo1-108',Lightning:'neo1-109',Psychic:'neo1-110',Water:'neo1-111',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy1-140'};
      const opts=[...Object.entries(p.energy||{}).filter(([type,n])=>Number(n)>0&&(!helmet||basicIds[type])).map(([type])=>({type,cardId:basicIds[type],label:type+' Energy'})),...(p.specialEnergy||[]).map(r=>({uid:r.uid,label:data.cardById(r.cardId)?.name||'Special Energy'}))];if(!opts.length)continue;
      const picks=disruption?[...new Set(effects.neoBasicUnits(state,p,data.cardById).map(u=>u.type))].map(type=>({type,label:type+' Energy'})).concat((p.specialEnergy||[]).map(r=>({uid:r.uid,cardId:r.cardId,label:data.cardById(r.cardId)?.name||'Special Energy'}))):opts;
      if(!picks.length)continue;
      if(disruption&&effects.protectedFromEffects(p,{...effectContext(state,q.owner,{},source),isAbility:true}))continue;
      beginEffectChoice(state,q.owner,source,{kind:'option',side:'self',special:helmet?'swsh6RuggedHelmet':'swsh1SnapTrap',prompt:disruption?'Psychic Disruption — discard an Energy from the attacker':helmet?'Rugged Helmet: return an Energy from the attacker to hand':'Snap Trap: discard an Energy from the attacker',options:picks.map(x=>(helmet?'Return ':'Discard ')+x.label),...(disruption?{optionCardIds:picks.map(x=>x.cardId||null),snap99PsychicDisruption:true}:{}),opts:picks,attackerUid:q.attackerUid,attackerSide:q.attackerSide,koResume:resume,koCause:cause});return true;
    }
    let any=false;
    while(true){
      const knocked=[];
      for(const side of ['player','opponent'])for(const slot of [state.sides[side].active,...state.sides[side].bench].filter(Boolean))if(!(effects.isFossilDitto(slot)&&state.sides[side].active===slot&&!state.sides[side==='player'?'opponent':'player'].active)&&Number(slot.damage||0)>=maxHp(state,side,slot))knocked.push({side,slot,dittoForm:effects.fossilDittoCopy(state,side,slot,data.cardById)});
      if(!knocked.length)break;
      const groupOpts=snap99OrdinaryGroupKOOptions(state,knocked);
      if(groupOpts.length>1){const side=state.activeSide;beginEffectChoice(state,side,state.sides[side].active,{kind:'option',side:'self',special:'snap99CuboneGroupKO',opts:groupOpts,options:groupOpts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand',koResume:resume||null,koCause:cause||null});return true;}
      for(const {side,slot,dittoForm} of knocked){
        const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide],card=data.cardById(slot.cardId),source=slot.lastDamageSource;
        if(state.format==='classic'&&['sm8-112','swsh3-123'].includes(slot.cardId)&&cause==='attack'&&source?.turn===state.turnNumber&&source?.side===foeSide&&source?.attack&&Number(source.damage||0)>0&&Number(slot.damage||0)-Number(source.damage||0)<=0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){slot.damage=maxHp(state,side,slot)-10;continue;}
        if(state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&Number(source.turn)===Number(state.turnNumber)&&source.damageKo===true&&Number(slot.damage)===Number(source.damage)){
          const brace=activeToolsOf(state,slot).find(r=>r.cardId==='sv6-164');if(brace){if(slot.tool?.uid===brace.uid)slot.tool=slot.extraTools?.shift()||null;else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==brace.uid);s.discard.push(brace);slot.damage=Math.max(0,maxHp(state,side,slot)-10);state.log.push({type:'sv6SurvivalBrace',side,targetUid:slot.uid});continue;}
        }
        if(state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&
          Number(source.damage||0)>0&&Number(slot.damage||0)-Number(source.damage||0)<=0&&
          data.cardById(slot.cardId)?.types?.includes('Fighting')){
          const sash=activeToolsOf(state,slot).find(r=>r.cardId==='xy3-91');
          if(sash){
            if(slot.tool?.uid===sash.uid)slot.tool=slot.extraTools?.shift()||null;
            else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==sash.uid);
            s.discard.push(sash);slot.damage=Math.max(0,maxHp(state,side,slot)-10);
            state.log.push({type:'xy3FocusSash',side,targetUid:slot.uid,remainingHp:10});continue;
          }
        }
        if(state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack){
          const band=activeToolsOf(state,slot).find(r=>r.cardId==='neo1-86');
          if(band){if(slot.tool?.uid===band.uid){slot.tool=null;if(slot.extraTools?.length)slot.tool=slot.extraTools.shift();}else slot.extraTools=(slot.extraTools||[]).filter(r=>r.uid!==band.uid);
            s.discard.push(band);const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,reason:'Neo Focus Band',results:[heads]});
            if(heads){slot.damage=Math.max(0,maxHp(state,side,slot)-10);continue;}
          }
        }
        const tempGuard=slot.koGuard&&(slot.koGuard.expiresTurn==null||state.turnNumber<=slot.koGuard.expiresTurn)?slot.koGuard:null,koGuard=tempGuard||effects.findPassiveRule(state,side,slot,'koGuard',data.cardById),guardEligible=!!koGuard&&(!koGuard.attackOnly||source?.attack&&source.side===foeSide)&&(!koGuard.attackDamageKoOnly||cause==='attack'&&source?.attack&&source.side===foeSide&&Number(source.turn)===Number(state.turnNumber)&&source.damageKo===true&&Number(source.damage)>0)&&(!koGuard.fullHpDamageOnly||cause==='attack'&&source?.attack&&source.side===foeSide&&Number(source.turn)===Number(state.turnNumber)&&source.damageKo===true&&Number(slot.damage)===Number(source.damage));
        let cuboneFailedGuard=false;
        if(guardEligible){
          if(koGuard.mode==='surviveCoin'){const resumed=slot.snap99KORecoveryPick&&slot.snap99FailedGuardTurn===state.turnNumber;const heads=resumed?false:flipTurnCoin(state,side);if(!resumed)state.log.push({type:'coin',side,heads,reason:'koGuard',results:[heads]});if(heads){slot.damage=Math.max(0,maxHp(state,side,slot)-Number(koGuard.remainingHp||10));state.log.push({type:'koPrevented',side,cardId:card.id});continue;}cuboneFailedGuard=true;}
          if(koGuard.mode==='survive'){slot.damage=Math.max(0,maxHp(state,side,slot)-Number(koGuard.remainingHp||10));state.log.push({type:'koPrevented',side,cardId:card.id});continue;}
        }
        // Time Travel replaces an opposing attack KO, including attack effects
        // (damage counters/direct KO). Never trigger during checkup or own attacks.
        // Resolve before any KO abilities, Prize claims or attachment recovery.
        if(state.format==='classic'&&slot.cardId==='neo3-3'&&!slot.dp2ForcedDiscard&&cause==='attack'&&state.activeSide===foeSide&&slot.neo3TimeTravelTurn!==state.turnNumber&&!['sleep','confusion','paralysis'].some(k=>slot.conditions?.[k])&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          slot.neo3TimeTravelTurn=state.turnNumber;
          const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Time Travel',heads,results:[heads]});
          if(heads){effects.applyEffect({type:'shuffleIntoDeck',target:'self',includeAttached:true},{...effectContext(state,side,{},slot),isAbility:true});
            if(!pokemonOn(s).includes(slot)){state.log.push({type:'koPrevented',side,cardId:slot.cardId,reason:'Time Travel'});continue;}
          }
        }
        // Gold Star Time Travel is an optional attack-damage KO replacement.
        // Unlike Neo Revelation Celebi, attachments are discarded and only Celebi returns.
        if(state.format==='classic'&&slot.cardId==='ex14-100'&&!slot.dp2ForcedDiscard&&cause==='attack'&&state.activeSide===foeSide&&source?.attack&&source.side===foeSide&&Number(source.turn)===Number(state.turnNumber)&&source.damageKo===true&&Number(source.damage)>0&&!slot.ex14TimeTravelOffered&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          slot.ex14TimeTravelOffered=true;
          beginEffectChoice(state,side,slot,{kind:'option',side:'self',special:'ex14TimeTravel',options:['Use Time Travel','Decline Time Travel'],prompt:'Time Travel — flip a coin to prevent this knockout?',koResume:resume||null,koCause:cause});return true;
        }
        const eventSource=slot.dp2ForcedDiscard?null:cause==='attack'?source:null;
        const legacyEligible=state.format==='classic'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false&&effects.activeSpecialEnergy(state,slot,data.cardById).some(r=>r.cardId==='sv6-167');
        // Reversal Trigger is a Tool, not an Ability. Resolve the owner's
        // physical deck search before discarding the KO stack or awarding Prizes.
        if(state.format==='classic'&&state.activeSide===foeSide&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&eventSource.damageKo===true&&Number(eventSource.damage)>0&&
          (card?.teamPlasma||activeToolsOf(state,slot).some(r=>r.cardId==='bw9-104'))){
          const seen=slot.bw10ReversalSeen||(slot.bw10ReversalSeen=[]),tool=activeToolsOf(state,slot).find(r=>r.cardId==='bw10-86'&&!seen.includes(r.uid));
          if(tool){seen.push(tool.uid);state.log.push({type:'bw10ReversalTrigger',side,cardId:slot.cardId,toolUid:tool.uid});
            if(s.deck.length&&s.hand.length<Number(s.handLimit??8)){
              effects.applyEffect({type:'searchChosen',source:'deck',amount:1,forcePhysical:true},{...effectContext(state,side,{},slot),sourceTool:tool});
              if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;}
            }
          }
        }
        // Fusion Strike: only a fresh opposing attack-damage KO triggers these cards.
        if(state.format==='classic'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false){
          // Heavy Baton: live retreat cost, Active attack-damage KO, basic units only.
          if(slot===s.active&&!slot._sv5HeavyBatonResolved&&retreatCost(state,side)===4&&activeToolsOf(state,slot).some(r=>r.cardId==='sv5-151')){
            slot._sv5HeavyBatonResolved=true;
            if(sv5HeavyBatonChoice(state,side,slot,3,resume,cause))return true;
          }
          // A physical deck search must resolve before this Spiritomb is removed.
          if((data.cardById(slot.cardId)?.reprintOf||slot.cardId)==='swsh11-117'&&!slot.swsh11CursedMessageResolved&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
            slot.swsh11CursedMessageResolved=true;
            if(s.deck.length&&s.hand.length<Number(s.handLimit??10)){
              effects.applyEffect({type:'searchChosen',source:'deck',amount:1,forcePhysical:true},{...effectContext(state,side,{},slot),isAbility:true});
              if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;}
            }
          }
          if(card?.pokemonV&&Number(slot.damage||0)-Number(eventSource.damage||0)<=0&&!slot.swsh11BoxResolved){
            slot.swsh11BoxResolved=true;
            const target=pokemonOn(foe).find(p=>p.uid===eventSource.uid);
            const boxes=activeToolsOf(state,slot).filter(r=>['swsh11-154','swsh11-214'].includes(r.cardId));
            if(target&&boxes.length){const amount=80*boxes.length;target.damage=Number(target.damage||0)+amount;
              target.lastDamageSource={side,uid:slot.uid,cardId:slot.cardId,attack:false,turn:state.turnNumber,damage:amount};
              state.log.push({type:'damageCounters',side,sourceCardId:boxes[0].cardId,targetCardId:target.cardId,amount});}
          }
          if(card?.pokemonV&&card.stage==='Basic'&&!card.pokemonVMAX&&!card.pokemonVSTAR){
            const seen=slot.swsh10WishSeen||(slot.swsh10WishSeen=[]),types=Object.keys(slot.energy||{}).filter(t=>Number(slot.energy[t])>0),targets=pokemonOn(s).filter(p=>p!==slot&&p.damage<maxHp(state,side,p)&&!p.gymEnergyLock&&Number(p.swsh7PrimevalUntil||0)!==state.turnNumber),source=pokemonOn(s).find(p=>['swsh10-170','swshp-SWSH299'].includes(p.cardId)&&!seen.includes(p.uid)&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
            if(source&&types.length&&targets.length){
              seen.push(source.uid);const opts=targets.flatMap(p=>types.map(type=>({uid:p.uid,type,label:data.cardById(p.cardId)?.name+': '+type+' Energy'})));
              beginEffectChoice(state,side,source,{kind:'option',side:'self',optional:true,options:opts.map(o=>o.label),effect:{type:'sm7Rule',rule:'swsh10WishConnector',fromUid:slot.uid,opts}});
              state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;
            }
          }
          if(!slot.swsh8DesperateResolved&&slot.cardId==='swsh8-137'&&slot===s.active&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
            slot.swsh8DesperateResolved=true;
            if(foe.active?.uid===eventSource.uid)effects.applyEffect({type:'placeDamageCounters',target:'opponentActive',amount:100},{...effectContext(state,side,{},slot),isAbility:true});
          }
          if(card?.pokemonVMAX&&s.deck.length){
            const seen=slot.swsh8BellSeen||(slot.swsh8BellSeen=[]),bell=activeToolsOf(state,slot).find(r=>r.cardId==='swsh8-234'&&!seen.includes(r.uid));
            if(bell){seen.push(bell.uid);effects.applyEffect({type:'searchChosen',amount:1},{...effectContext(state,side,{},slot),sourceTool:bell});
              if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;}}
          }
        }

        if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide){
          // SM3 Wishful Baton: only a defending Active KO by attack damage,
          // only Basic Energy, only one receiving Bench Pokémon. The knockout
          // pauses until owner selects how many units (up to three) to move.
          if(!slot._smpGoldenWingResolved&&slot.cardId==='smp-SM70'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false&&s.bench.length&&Object.values(slot.energy||{}).some(n=>Number(n)>0)){
            slot._smpGoldenWingResolved=true;
            const count=Math.min(2,Object.values(slot.energy).reduce((sum,n)=>sum+Math.max(0,Number(n||0)),0));
            beginEffectChoice(state,side,slot,{kind:'option',side:'self',isAbility:true,options:Array.from({length:count+1},(_,n)=>'Move '+n+' Basic Energy'),effect:{type:'sm3Rule',rule:'wishfulBaton',stage:'count',sourceUid:slot.uid,max:count,splitTargets:true}});
            state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;
          }
          if(!slot._me5PhotonCordResolved&&(data.cardById(slot.cardId)?.reprintOf||slot.cardId)==='me5-28'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false&&s.bench.length&&Number(slot.energy?.Lightning)>0){
            slot._me5PhotonCordResolved=true;const count=Math.min(2,Number(slot.energy.Lightning));
            beginEffectChoice(state,side,slot,{kind:'option',side:'self',isAbility:true,options:Array.from({length:count+1},(_,n)=>'Move '+n+' Basic Lightning Energy'),effect:{type:'sm3Rule',rule:'wishfulBaton',stage:'count',sourceUid:slot.uid,max:count,energyType:'Lightning'}});
            state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;
          }
          if(!slot._sm3WishfulBatonResolved&&activeToolsOf(state,slot).some(r=>['sm3-128','sm4-121'].includes(r.cardId))&&
             s.bench.length&&Object.values(slot.energy||{}).some(n=>Number(n)>0)){
            slot._sm3WishfulBatonResolved=true;
            const count=Math.min(3,Object.values(slot.energy).reduce((sum,n)=>sum+Math.max(0,Number(n||0)),0));
            beginEffectChoice(state,side,slot,{kind:'option',side:'self',
              options:Array.from({length:count+1},(_,n)=>'Move '+n+' Basic Energy'+(n===1?'':' units')),
              effect:{type:'sm3Rule',rule:'wishfulBaton',stage:'count',sourceUid:slot.uid,max:count}});
            state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;
            state.pendingChoice.koCause=cause||null;
            return true;
          }
          // EXP.ALL takes exactly one basic Energy from the knocked-out Active
          // before its remaining Energy enters the owner's discard ledger.
          const receiver=s.bench.find(p=>!data.cardById(p.cardId)?.pokemonEx&&activeToolsOf(state,p).some(t=>t.cardId==='ex6-91'));
          const type=Object.keys(slot.energy||{}).find(t=>Number(slot.energy[t]||0)>0);
          if(receiver&&type){
            effects.neoConsumeBasicUnit(state,slot,effects.neoBasicUnits(state,slot,data.cardById).find(u=>u.originalType===type),receiver);
            const exp=activeToolsOf(state,receiver).find(t=>t.cardId==='ex6-91');
            if(receiver.tool?.uid===exp.uid)receiver.tool=receiver.extraTools?.shift()||null;
            else receiver.extraTools=(receiver.extraTools||[]).filter(t=>t.uid!==exp.uid);
            s.discard.push(exp);state.log.push({type:'ex6ExpAll',side,cardId:receiver.cardId,energyType:type});
          }
        }

        // Black & White / Primal Clash Exp. Share: move one actual BASIC Energy
        // from the knocked-out Active before the remaining attachments enter
        // the actual discard ledger. The Tool itself stays attached.
        if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide&&
           !slot._bw4ExpShareResolved){
          const eligible=[];
          for(const p of s.bench||[]){if(!p||!activeToolsOf(state,p).some(ref=>['bw4-87','dv1-18','xy5-128','sm1-118','swsh5-126','swsh5-180'].includes(ref.cardId)))continue;
            for(const [type,n] of Object.entries(slot.energy||{}))if(Number(n)>0)eligible.push({targetUid:p.uid,energyType:type});}
          if(eligible.length){slot._bw4ExpShareResolved=true;
            beginEffectChoice(state,side,slot,{kind:'option',side:'self',
              options:[...eligible.map(x=>'Move '+x.energyType+' Energy to '+data.cardById(findSlotByUid(state,side,x.targetUid)?.cardId)?.name),'Do not move Energy'],
              effect:{type:'neoRule',rule:'bw4:expShare',sourceUid:slot.uid,eligible}});
            state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;
            return true;
          }
        }

        if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false){
          const seen=slot.swsh5DeepSeaSeen||(slot.swsh5DeepSeaSeen=[]);
          const receiver=s.bench.find(p=>(data.cardById(p.cardId)?.reprintOf||p.cardId)==='swsh5-33'&&Number(p.damage||0)<maxHp(state,side,p)&&!seen.includes(p.uid)&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
          const units=[...typedBasicMoveOptions(state,slot,'Water'),...(slot.specialEnergy||[]).filter(x=>effects.attachedSpecialProvidesType(x,'Water',slot,data.cardById,state)).map(x=>({uid:x.uid,label:data.cardById(x.cardId)?.name||'Special Energy'}))];
          if(receiver&&units.length){beginEffectChoice(state,side,slot,{kind:'option',side:'self',options:units.map(x=>'Move '+x.label+' to Kingdra'),optional:true,special:'swsh5DeepSeaKing',receiverUid:receiver.uid,units,koResume:resume||null,koCause:cause||null});return true;}
        }
        if(state.format==='classic'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&(eventSource.damage==null||Number(eventSource.damage)>0)){
          const seen=slot.sm7GroundingSeen||(slot.sm7GroundingSeen=[]),types=Object.keys(slot.energy||{}).filter(t=>Number(slot.energy[t])>0);
          const receiver=pokemonOn(s).find(p=>p!==slot&&p.cardId==='sm7-50'&&Number(p.damage||0)<maxHp(state,side,p)&&!seen.includes(p.uid)&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
          if(receiver&&types.length){seen.push(receiver.uid);beginEffectChoice(state,side,slot,{kind:'option',side:'self',options:types.map(t=>'Move '+t+' Energy to Lanturn'),optional:true,special:'sm7Grounding',sourceUid:slot.uid,receiverUid:receiver.uid,types,koResume:resume||null,koCause:cause||null});return true;}
        }
        if(state.format==='classic'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false){
          const seen=slot.sv151GroundingSeen||(slot.sv151GroundingSeen=[]),receiver=pokemonOn(s).find(p=>p!==slot&&["sv3pt5-26","sv4pt5-19","sv4pt5-132"].includes(p.cardId)&&Number(p.damage||0)<maxHp(state,side,p)&&!seen.includes(p.uid)&&!effects.abilitiesSuppressed(state,side,p,data.cardById)&&!p.gymEnergyLock);
          const units=[...typedBasicMoveOptions(state,slot,'Lightning'),...(slot.specialEnergy||[]).filter(x=>effects.attachedSpecialProvidesType(x,'Lightning',slot,data.cardById,state)).map(x=>({uid:x.uid,label:data.cardById(x.cardId)?.name||'Special Energy'}))];
          if(receiver&&units.length){seen.push(receiver.uid);beginEffectChoice(state,side,slot,{kind:'option',side:'self',options:units.map(x=>'Move '+x.label+' to Raichu'),optional:true,special:'sv151ElectricalGrounding',sourceUid:slot.uid,receiverUid:receiver.uid,units,koResume:resume||null,koCause:cause||null});return true;}
        }
        if(!slot._koTriggersResolved&&!slot.dp2ForcedDiscard){slot._koTriggersResolved=true;if(eventSource?.attack&&eventSource.side===foeSide){s.dp3AllyKoPreviousTurn=state.turnNumber;triggerAbilities(state,'knockedOutAlly',side,null,{source:eventSource,knockedOut:slot});}triggerAbilities(state,'knockedOutByAttack',side,slot,{source:eventSource,attacker:findSlotByUid(state,foeSide,eventSource?.uid)});triggerAbilities(state,'knockedOut',side,slot,{source:eventSource});if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.damage||0)>0&&data.cardById(slot.cardId)?.abilities?.some(a=>a.effect?.rule==='sm12ArfBark')&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))effects.applyEffect({type:'sm7Rule',rule:'sm12ArfBark'},{...effectContext(state,side,{},slot),isAbility:true,eventData:{source:eventSource}});triggerPersistent(state,'knockedOut',side,slot,{source:eventSource});
          // Exp. Share watches an ally Active being knocked out by attack damage.
          if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide)triggerPersistent(state,'teammateKnockedOut',side,null,{knockedOut:slot,source:eventSource});
          if(state.format==='classic'&&slot===s.active&&eventSource?.attack&&eventSource.side===foeSide&&pokemonOn(s).some(p=>p!==slot&&activeToolsOf(state,p).some(r=>r.cardId==='neo4-93'))){
            for(const target of s.bench){const ref=activeToolsOf(state,target).find(r=>r.cardId==='neo4-93');if(!ref)continue;const sourceType=Object.keys(slot.energy||{}).find(t=>Number(slot.energy[t]||0)>0);if(!sourceType)break;effects.neoConsumeBasicUnit(state,slot,effects.neoBasicUnits(state,slot,data.cardById).find(u=>u.originalType===sourceType),target);if(target.tool?.uid===ref.uid)target.tool=target.extraTools?.shift()||null;else target.extraTools=(target.extraTools||[]).filter(r=>r.uid!==ref.uid);s.discard.push(ref);state.log.push({type:'neoDestinyExpAll',side,energyType:sourceType,targetCardId:target.cardId});}
          }
          if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause||null;return true;}}
        if(slot.destinyBond&&(slot.destinyBond.expiresTurn==null||state.turnNumber<=slot.destinyBond.expiresTurn)&&eventSource?.attack&&eventSource.side===foeSide){const bonded=[foe.active,...foe.bench].find(x=>x&&x.uid===eventSource.uid);if(bonded)bonded.damage=Math.max(Number(bonded.damage||0),maxHp(state,foeSide,bonded));}
        if(state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&
           !slot.aquapolisTimeShardQueued&&activeToolsOf(state,slot).some(ref=>ref.cardId==='ecard2-135')&&
           Object.values(slot.energy||{}).some(n=>Number(n)>0)){
          slot.aquapolisTimeShardQueued=true;
          const types=Object.keys(slot.energy||{}).filter(t=>Number(slot.energy[t])>0);
          beginEffectChoice(state,side,slot,{kind:'option',side:'self',
            options:['Return none',...types.map(t=>'Return '+t+' Energy')],
            effect:{type:'neoRule',rule:'aquapolis:timeShardRescue',sourceUid:slot.uid,remaining:2,energyTypes:types}});
          state.pendingChoice.resume='knockout';state.pendingChoice.koResume=resume||null;state.pendingChoice.koCause=cause;
          return true;
        }

        // Secret Wonders Ho-Oh: this still awards a Prize, but heads retains
        // Ho-Oh with all attached Energy. All other attachments are discarded.
        if(state.format==='classic'&&slot.cardId==='dp3-10'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Phoenix Turn',heads,results:[heads]});
          if(heads){
            slot.damage=0;slot.conditions={};slot.dp3PhoenixPrevented=true;
            s.discard.push(...toolsOf(slot),...temporaryTrainersOf(slot));slot.tool=null;slot.extraTools=[];slot.temporaryTrainers=[];
            slot.lastDamageSource=null;
            const count=Math.min(prizeValue(card),foe.prizes.length);if(count){state.pendingPrizeClaims=state.pendingPrizeClaims||[];state.pendingPrizeClaims.push({side:foeSide,remaining:count});}
            state.log.push({type:'ko',side,cardId:card.id,phoenixTurn:true,awarded:count});
            continue;
          }
        }
        if(state.format==='classic'&&source?.attack&&source?.side===foeSide&&
          data.cardById(slot.cardId)?.types?.includes('Grass'))s.pl1GrassKoTurn=state.turnNumber;
        if(state.format==='classic'&&slot?.cardId==='xy12-47'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          Number(slot.xy12LittleGrudgeUntil)>=Number(state.turnNumber)){
          const target=[foe.active,...foe.bench].find(x=>x&&x.uid===eventSource.uid)||foe.active;
          if(target){const type=Object.keys(target.energy||{}).find(k=>Number(target.energy[k]||0)>0);
            if(type){target.energy[type]--;effects.snap99DiscardAttachedBasic(state,foe,target,type,1,data.cardById);}
            else if(target.specialEnergy?.length){const ref=target.specialEnergy.shift();if(!effects.snap99DiscardAttachedSpecial(state,foe,target,ref,data.cardById))foe.discard.push(ref);}
            state.log.push({type:'xy12LittleGrudge',side,targetUid:target.uid});}
        }
        // Offer the ordinary single own-turn KO recovery after prevention and
        // pre-removal reactions, but before any KO accounting/Prize awards.
        // Guarded, opponent-attack, and alternate-zone KO paths are not safe
        // to replay here; they retain their existing discard order for now.
        if(!slot.snap99KORecoveryPick&&knocked.length===1&&side===state.activeSide&&state.phase==='battle'&&
           (!guardEligible||cuboneFailedGuard||koGuard.mode==='returnToHand')&&!slot.pl1LostZoneOnKO&&!slot.pl2WaterRescue&&!slot.transformOnKO&&!slot.dp7EctoplasmTransform&&
           !(source?.attack&&source.side===foeSide)){
          const opts=effects.snap99RecoveryOptions(state,s,slot,data.cardById,{excludeReturns:true});
          if(opts.length>1){if(cuboneFailedGuard)slot.snap99FailedGuardTurn=state.turnNumber;beginEffectChoice(state,side,slot,{kind:'option',side:'self',special:'snap99CuboneKO',opts,options:opts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand',koResume:resume||null,koCause:cause||null});return true;}
        }
        const sm10WasActive=slot===s.active;any=true;const countsAsKnockout=dittoForm?.effect?.countsAsKnockout!==false&&!(slot.cardId==='dp3-26'&&slot.transformOnKO)&&!slot.dp2ForcedDiscard&&card?.effect?.countsAsKnockout!==false&&card?.countsAsKnockout!==false&&!['ex16-84','ex16-85','ex16-86'].includes(card?.id);if(countsAsKnockout){if(state.format==='classic'&&sm10WasActive)s.sm10HypnoPending=true;if(Number(s.lastKnockoutTurn)!==Number(state.turnNumber))s.lastKnockedOutCardIds=[];s.lastKnockoutTurn=state.turnNumber;s.lastKnockedOutCardIds.push(card.id);s.knockoutsTaken=Number(s.knockoutsTaken||0)+1;if(cause==='attack'&&source?.side===foeSide&&source?.attack){if(Number(s.lastOpponentAttackKoTurn)!==Number(state.turnNumber))s.lastOpponentAttackKoCardIds=[];s.lastOpponentAttackKoTurn=state.turnNumber;s.lastOpponentAttackKoCardIds.push(card.id);}}
        if(state.format==='classic'&&cause==='attack'&&source?.turn===state.turnNumber&&source?.side===foeSide&&source?.attack&&Number(source.damage)>0){const p=pokemonOn(foe).find(p=>p.uid===source.uid);if(p&&['sm8-121','sm8-203','sm8-223'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))slot.pl1LostZoneOnKO=true;}
        const blackMarket=state.format==='classic'&&activeStadium(state,slot)?.cardId==='sm9-134'&&cause==='attack'&&source?.attack&&source.side===foeSide&&Number(source.damage||0)>0&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Darkness')&&(Number(slot.energy?.Darkness||0)>0||(slot.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,'Darkness',slot,data.cardById,state)))?1:0;
        const swsh3Smoke=state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&source.turn===state.turnNumber&&Number(source.damage)>0&&activeToolsOf(state,slot).some(r=>r.cardId==='swsh3-158');
        const arceusBeltBonus=state.format==='classic'&&activeToolsOf(state,slot).some(ref=>ref.cardId==='pl4-87')?1:0;
        if(state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&source.turn===state.turnNumber&&Number(source.damage)>0&&activeToolsOf(state,slot).some(r=>data.cardById(r.cardId)?.effect?.rule==='swsh2CursedShovel'))effects.discardFromDeck(state,side,foe,0,2,data.cardById);
        const arceusLuckyEgg=state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&activeToolsOf(state,slot).some(ref=>ref.cardId==='pl4-88'||ref.cardId==='swsh1-167'&&source?.attack&&Number(source.damage||0)>0);
        const scoopBlocked=effects.scoopUpBlocked(state,side,slot,data.cardById);
        const teleport=!scoopBlocked&&state.format==='classic'&&cause==='attack'&&source?.side===foeSide&&source?.attack&&activeToolsOf(state,slot).some(r=>r.cardId==='SNAPFOUNJA-084');
        const swsh11AttackDamageKO=state.format==='classic'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.turn)===Number(state.turnNumber)&&Number(eventSource.damage)>0&&eventSource.damageKo!==false;
        if(countsAsKnockout&&swsh11AttackDamageKO){if(s.dppLastDamageKoTurn!==state.turnNumber)s.dppLastDamageKoIds=[];s.dppLastDamageKoTurn=state.turnNumber;s.dppLastDamageKoIds.push(card.id);}
        let sv4Evanescent=0;if(state.format==='classic'&&countsAsKnockout&&sm10WasActive&&['sv4-3','sv4-217'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){const heads=flipTurnCoin(state,side);sv4Evanescent=heads?1:0;state.log.push({type:'coin',side,reason:'Evanescent',heads,results:[heads]});}
        const sv9Pearl=swsh11AttackDamageKO&&String(card?.name||'').startsWith("Lillie's ")?activeToolsOf(state,slot).filter(r=>r.cardId==='sv9-151').length:0;
        const sv4CapePrize=swsh11AttackDamageKO&&effects.matchesFilter(card,{hasRuleBox:false})?activeToolsOf(state,slot).filter(r=>['sv4-166','sv4-265'].includes(r.cardId)).length:0;
        const swsh11Gift=swsh11AttackDamageKO&&effects.activeSpecialEnergy(state,slot,data.cardById).some(r=>r.cardId==='swsh11-171');
        let sv2NoPrize=false;if(state.format==='classic'&&countsAsKnockout&&slot.cardId==='sv2-126'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){const heads=flipTurnCoin(state,side);sv2NoPrize=heads;state.log.push({type:'coin',side,reason:'Shattering Crystal',heads,results:[heads]});}
        const me2Concealment=swsh11AttackDamageKO&&effects.matchesFilter(data.cardById(eventSource.cardId||pokemonOn(foe).find(p=>p.uid===eventSource.uid)?.cardId),{modernEx:true})&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Darkness')&&pokemonOn(s).some(p=>['me2-56','me2pt5-125','me2pt5-269','me2pt5-284'].includes(data.cardById(p.cardId)?.reprintOf||p.cardId)&&!effects.abilitiesSuppressed(state,side,p,data.cardById))?1:0;
        const me1FragileHusk=swsh11AttackDamageKO&&['me1-61','me1-144'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&effects.matchesFilter(data.cardById(eventSource.cardId||pokemonOn(foe).find(p=>p.uid===eventSource.uid)?.cardId),{modernEx:true});
        const swsh11NoPrize=swsh11AttackDamageKO&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&(((data.cardById(slot.cardId)?.reprintOf||slot.cardId)==='swsh11-17'&&data.cardById(eventSource.cardId||pokemonOn(foe).find(p=>p.uid===eventSource.uid)?.cardId)?.pokemonV)||(slot.cardId==='swsh11-149'&&!!slot.conditions?.sleep)||((data.cardById(slot.cardId)?.reprintOf||slot.cardId)==='swsh12-62'&&data.cardById(eventSource.cardId||pokemonOn(foe).find(p=>p.uid===eventSource.uid)?.cardId)?.pokemonV));
        let celebiLeap=false;if(state.format==='classic'&&countsAsKnockout&&slot.cardId==='xyp-XY93'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){celebiLeap=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Leap Through Time',heads:celebiLeap,results:[celebiLeap]});}
        if(celebiLeap){effects.applyEffect({type:'shuffleIntoDeck',target:'self',includeAttached:true},{...effectContext(state,side,{},slot),isAbility:true});}
        else if(slot.pl1LostZoneOnKO)discardKnockedOut(state,s,slot);
        else if(state.format==='classic'&&countsAsKnockout&&activeStadium(state,slot)?.cardId==='swsh11-161'){
          // Lost City replaces the Pokemon stack destination only, never its attachments.
          for(const [i,id] of (slot.stack||[slot.cardId]).entries())(s.lostZone||(s.lostZone=[])).push({uid:slot.uid+'-lost-city-'+i,cardId:id});
          discardKnockedOut(state,s,{...slot,stack:[]});
          state.log.push({type:'swsh11LostCity',side,cardId:slot.cardId});
        }
        else if(teleport){
          for(let i=0;i<slot.stack.length;i++)s.hand.push({uid:`${slot.uid}-teleport-${i}`,cardId:slot.stack[i]});
          for(const ref of [...toolsOf(slot),...(slot.specialEnergy||[]),...temporaryTrainersOf(slot)])s.hand.push(ref);
          const basicEnergy={Fighting:'base1-97',Fire:'base1-98',Grass:'base1-99',Lightning:'base1-100',Psychic:'base1-101',Water:'base1-102',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy1-140'};
          for(const [type,n] of Object.entries(slot.energy||{}))for(let i=0;i<Number(n||0);i++){
            const id=basicEnergy[type];if(id)s.hand.push({uid:`${slot.uid}-teleport-energy-${type}-${i}`,cardId:id,zoneGenerated:true});
            else{s.energyDiscard[type]=Number(s.energyDiscard[type]||0)+1;}
          }
          state.log.push({type:'founjaTeleport',side,cardId:slot.cardId});
        }
        else if(slot.pl2WaterRescue&&!scoopBlocked&&!effects.slimeMoldActive(state,side,data.cardById)){delete slot.pl2WaterRescue;for(const [i,id] of (slot.stack||[slot.cardId]).entries())s.hand.push({uid:slot.uid+'-waterrescue-'+i,cardId:id});s.hand.push(...toolsOf(slot),...temporaryTrainersOf(slot),...(slot.specialEnergy||[]));const ids={Grass:'dp1-123',Fire:'dp1-124',Water:'dp1-125',Lightning:'dp1-126',Psychic:'dp1-127',Fighting:'dp1-128',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy1-140'};for(const [type,n] of Object.entries(slot.energy||{}))for(let i=0;i<Number(n||0);i++)s.hand.push({uid:slot.uid+'-waterrescue-energy-'+type+'-'+i,cardId:ids[type],zoneGenerated:true});state.log.push({type:'pl2WaterRescue',side,cardId:slot.cardId});}
        else if(state.format==='classic'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          !scoopBlocked&&Number(eventSource.damage||0)>0&&Number(eventSource.turn)===Number(state.turnNumber)&&activeToolsOf(state,slot).some(ref=>ref.cardId==='xy10-97')){
          // Fates Collide Energy Pouch: only actual Basic Energy attached to
          // the knocked-out Pokemon returns to hand; Tools and Special Energy
          // enter discard as normal. KO still awards the usual Prize cards.
          const ids={Grass:'neo1-108',Fire:'neo1-107',Water:'neo1-111',Lightning:'neo1-109',Psychic:'neo1-110',Fighting:'neo1-106',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'xy1-140'};
          const rescued={...(slot.energy||{})};slot.energy={};discardKnockedOut(state,s,slot);
          for(const [type,count] of Object.entries(rescued))for(let i=0;i<Number(count||0);i++){
            if(ids[type]&&s.hand.length<Number(s.handLimit||10))s.hand.push({uid:`xy10-pouch-${slot.uid}-${type}-${i}`,cardId:ids[type],zoneGenerated:true});
            else{s.energyDiscard=s.energyDiscard||{};s.energyDiscard[type]=Number(s.energyDiscard[type]||0)+1;}
          }
          state.log.push({type:'xy10EnergyPouch',side,cardId:slot.cardId,recovered:rescued});
        }
        else if(swsh11AttackDamageKO&&['swsh12-78','me3-50'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          const top=slot.stack.at(-1)||slot.cardId;discardKnockedOut(state,s,slot,{keepTop:true});s.hand.push({uid:slot.uid+'-persistent-cells',cardId:top});state.log.push({type:'swsh12PersistentCells',side,cardId:top});
        }
        else if(state.format==='classic'&&slot.cardId==='sm11-95'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&Number(eventSource.damage||0)>0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          const top=slot.stack.at(-1)||slot.cardId;discardKnockedOut(state,s,slot,{keepTop:true});s.hand.push({uid:slot.uid+'-durable-blade',cardId:top});
        }
        else if(state.format==='classic'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          !scoopBlocked&&activeToolsOf(state,slot).some(r=>r.cardId==='bw6-115')){
          // Rescue Scarf returns the knocked-out Pokemon (not its attached
          // cards) to hand. Discard Energy/Tools before the board is cleared.
          const top=(slot.stack||[]).at(-1)||slot.cardId,old=s.discard.length;
          discardKnockedOut(state,s,slot);
          const j=s.discard.findLastIndex(r=>r.cardId===top);
          if(j>=old&&s.hand.length<Number(s.handLimit||8))s.hand.push(...s.discard.splice(j,1));
          state.log.push({type:'bw6RescueScarf',side,cardId:top});
        }
        else if(state.format==='classic'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          !scoopBlocked&&card?.types?.includes('Water')&&effects.activeSpecialEnergy(state,slot,data.cardById).some(r=>r.cardId==='xy9-113')){
          // BREAKpoint Splash Energy: return only the knocked-out Pokémon
          // card (not attached lower stages, Tools or Energy) to its owner's
          // hand. The Pokémon is still KO'd, so normal Prizes are awarded.
          // This is the existing HGSS Rescue Energy pattern, Water-restricted.
          const top=slot.stack.at(-1)||slot.cardId,old=s.discard.length;
          discardKnockedOut(state,s,slot);
          const j=s.discard.findLastIndex(r=>r.cardId===top);
          if(j>=old)s.hand.push(...s.discard.splice(j,1));
          state.log.push({type:'xy9SplashEnergyRescue',side,cardId:top});
        }
        else if(state.format==='classic'&&cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          !scoopBlocked&&effects.activeSpecialEnergy(state,slot,data.cardById).some(r=>r.cardId==='hgss4-90')){
          const top=slot.stack.at(-1)||slot.cardId,old=s.discard.length;
          discardKnockedOut(state,s,slot);
          const j=s.discard.findLastIndex(r=>r.cardId===top);
          if(j>=old){const ref=s.discard.splice(j,1)[0];s.hand.push(ref);}
          state.log.push({type:'hgss4RescueEnergy',side,cardId:top});
        }
        else if(state.format==='classic'&&((foe.active?.cardId==='me55c-94'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById))||
          (cause==='attack'&&eventSource?.attack&&eventSource.side===foeSide&&
          ((slot.hgss4LostKo?.turn===state.turnNumber&&slot.hgss4LostKo?.uid===eventSource.uid)||
           (foe.active?.cardId==='hgss4-94'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)))))){
          const full=!!eventSource?.uid&&slot.hgss4LostKo?.uid===eventSource.uid&&slot.hgss4LostKo?.turn===state.turnNumber;
          const old=s.discard.length,stack=slot.stack||[slot.cardId];discardKnockedOut(state,s,slot);
          s.lostZone=s.lostZone||[];
          const extras=s.discard.splice(old);
          if(full)s.lostZone.push(...extras);
          else for(const ref of extras){if(stack.includes(ref.cardId))s.lostZone.push(ref);else s.discard.push(ref);}
          state.log.push({type:'hgss4CatastropheLostZone',side,full,cardId:slot.cardId});
        }
        else if(effects.florio114RescueKO?.(state,side,slot,source,data.cardById)){}
        else if(guardEligible&&koGuard.mode==='returnToHand'&&!scoopBlocked){
          const top=slot.stack[slot.stack.length-1];discardKnockedOut(state,s,slot,{keepTop:true});if(top&&(s.handLimit==null||s.hand.length<s.handLimit))s.hand.push({uid:`${slot.uid}-rescued`,cardId:top});else if(top)s.discard.push({uid:`${slot.uid}-rescued`,cardId:top});
        }else{const transform=slot.transformOnKO,target=transform&&pokemonOn(s).find(x=>x&&x.uid===transform.targetUid&&x!==slot);discardKnockedOut(state,s,slot,{keepTop:!!(transform&&target)});
          if(slot.dp7EctoplasmTransform&&card.id==='dp7-96'){const ix=s.discard.findLastIndex(r=>r.cardId==='dp7-96');
            const ref=ix>=0?s.discard.splice(ix,1)[0]:{uid:slot.uid+'-ectoplasm',cardId:'dp7-96'};
            if(state.stadium){const old=state.stadium;const oldOwner=state.sides[old.ownerSide||side];
              if(old.cardId==='dp7-96')oldOwner.hand.push(old);else oldOwner.discard.push(old);}
            state.stadium={...ref,ownerSide:side,dp7Ectoplasm:true};state.log.push({type:'dp7EctoplasmStadium',side});
          }if(transform&&target){target.specialEnergy=target.specialEnergy||[];target.specialEnergy.push({uid:`${slot.uid}-transformed-energy`,cardId:card.id,provides:{...transform.provides},transformedPokemon:true});state.log.push({type:'transformEnergy',side,cardId:card.id,targetCardId:target.cardId,provides:{...transform.provides}});}}if(slot===s.active)s.active=null;else if(s.bench.includes(slot))s.bench.splice(s.bench.indexOf(slot),1);
        const attacker=source&&[foe.active,...foe.bench].find(x=>x&&x.uid===source.uid);let points=0;
        if(state.rules?.winMode==='prizes'){
          const awardsPrize=dittoForm?.effect?.noPrize!==true&&!celebiLeap&&!me1FragileHusk&&!sv2NoPrize&&!swsh11NoPrize&&!(Number(slot.sm6NoPrizeUntil||-1)===Number(state.turnNumber)&&resume!=='advanceTurn')&&!(slot.cardId==='pl2-87'&&slot.conditions?.confusion&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))&&!(slot.cardId==='dp3-26'&&slot.transformOnKO)&&!slot.dp2ForcedDiscard&&card?.effect?.noPrize!==true&&!(card?.noPrize===true&&(slot.cardId!=='bw6-48'||!effects.abilitiesSuppressed(state,side,slot,data.cardById)))&&!['ex16-84','ex16-85','ex16-86'].includes(card?.id);
          let awarded=0;const extraMoonSkip=attacker?.cardId==='dp4-103'&&source?.attack&&source?.side===foeSide&&foe.lastAttackName==='Moon Skip'?1:0;
          const arceusExtra=state.format==='classic'&&source?.side===foeSide&&source?.attack&&foe.pl4DoubleFallUntil===state.turnNumber&&['pl4-98'].includes(attacker?.cardId)?1:0;
          const hgss3SpaceVirus=awardsPrize&&cause==='attack'&&eventSource?.attack&&
            ['hgss3-89','hgss3-90'].includes(attacker?.cardId)&&eventSource.uid===attacker?.uid&&
            !effects.abilitiesSuppressed(state,foeSide,attacker,data.cardById)?1:0;
          const bw8Overflow=awardsPrize&&cause==='attack'&&eventSource?.attack&&attacker&&['bw8-108','bwp-BW83','bw8-134','bw11-102'].includes(attacker.cardId)&&eventSource.uid===attacker.uid&&!effects.abilitiesSuppressed(state,foeSide,attacker,data.cardById)?1:0;
          // Roaring Skies Δ Plus is a separate Prize for a KO caused by actual
          // damage from this attack (including a selected Bench target).
          // It must not reward poison, an effect KO, or an unrelated old hit.
          const deltaPlus=awardsPrize&&state.format==='classic'&&cause==='attack'&&
            source?.attack&&source.side===foeSide&&
            Number(source.damage||0)>0&&Number(source.turn)===Number(state.turnNumber)&&
            data.cardById(source.cardId)?.ancientTrait?.name==='Δ Plus'?1:0;
          const bw9LifeDew=state.format==='classic'?activeToolsOf(state,slot).filter(r=>['bw9-107','sm8-95'].includes(r.cardId)).length:0;
          // Fates Collide Umbreon-EX Endgame awards TWO extra Prizes only
          // when Endgame itself damages and KOs the opposing Mega Evolution.
          // Secondary poison KOs, unrelated attacks, and other EX never count.
          const xy10Endgame=awardsPrize&&state.format==='classic'&&cause==='attack'&&
            source?.attack&&source.side===foeSide&&Number(source.turn)===Number(state.turnNumber)&&
            source.uid===attacker?.uid&&Number(source.damage||0)>0&&
            ['xy10-55','xy10-119'].includes(source.cardId)&&foe.lastAttackName==='Endgame'&&
            card?.megaEvolution===true?2:0;
          const fluff=slot.sm2WagesOfFluff;
          const sm2Extra=awardsPrize&&fluff&&fluff.side===foeSide&&Number(fluff.turn)===Number(state.turnNumber)&&cause==='attack'&&source?.attack&&source.side===foeSide?2:0;
          const sm4Glutton=awardsPrize&&state.format==='classic'&&cause==='attack'&&
            source?.attack&&source.side===foeSide&&Number(source.turn)===Number(state.turnNumber)&&
            source.uid===attacker?.uid&&Number(source.damage||0)>0&&
            ['sm4-63','sm4-63a','sm4-105','sm4-116','sma-SV71'].includes(source.cardId)&&foe.lastAttackName==='Glutton-GX'?2:0;
          const beast=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.uid===attacker?.uid&&source.damage>0&&attacker?.sm10BeastGame?.turn===state.turnNumber&&foe.lastAttackName==='Beast Game-GX'?attacker.sm10BeastGame.amount:0;
          const beastBringer=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.uid===attacker?.uid&&source.damage>0&&sm10WasActive&&foe.prizes.length===5&&data.cardById(attacker?.cardId)?.ultraBeast&&effects.matchesFilter(card,{isExOrGX:true})&&!effects.toolEffectsSuppressed(state,data.cardById,attacker)&&toolsOf(attacker).some(r=>['sm10-164','sm10-229'].includes(r.cardId))?1:0;
          const greedyEater=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.uid===attacker?.uid&&source.damage>0&&card.stage==='Basic'&&['rsv10pt5-67','rsv10pt5-161','rsv10pt5-169'].includes(attacker?.cardId)&&!effects.abilitiesSuppressed(state,foeSide,attacker,data.cardById)?1:0;
          const greedy=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.uid===attacker?.uid&&source.damage>0&&attacker?.sm11GreedyTurn===state.turnNumber&&foe.lastAttackName==='Greedy Crush'&&effects.matchesFilter(card,{isExOrGX:true})?1:0;
          const sm12Bonus=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0?((sm10WasActive&&foe.sm12AlteredPrize?1:0)+(attacker?.sm12RedBanquetTurn===state.turnNumber&&source.uid===attacker.uid?1:0)):0;
          const island=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&effects.matchesFilter(card,{isExOrGX:true})?activeToolsOf(state,slot).filter(r=>['sm12-194','sm12-265'].includes(r.cardId)).length:0;
          const medal=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&card?.pokemonVMAX?activeToolsOf(state,slot).filter(r=>['swsh4-152','swsh4-201'].includes(r.cardId)).length:0;
          const swsh5DoubleDip=awardsPrize&&state.format==='classic'&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&source.uid===attacker?.uid&&(attacker?.swsh5DoubleDipTurn===state.turnNumber||attacker?.swsh8ProfitTurn===state.turnNumber)&&card?.stage==='Basic'?(attacker?.swsh8ProfitTurn===state.turnNumber?2:1):0;
          const swsh7Ribbon=awardsPrize&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&card?.pokemonV&&/Sylveon/.test(card.name)?activeToolsOf(state,slot).filter(r=>r.cardId==='swsh7-155').length:0;
          const swsh7Flicker=awardsPrize&&slot.swsh7ShadowFlicker?.side===foeSide&&slot.swsh7ShadowFlicker.turn===state.turnNumber&&state.activeSide===foeSide&&resume!=='advanceTurn'?1:0;
          const sv5Pollen=awardsPrize&&slot.sv5PlentifulPollen?.side===foeSide&&slot.sv5PlentifulPollen.turn===state.turnNumber&&state.activeSide===foeSide&&resume!=='advanceTurn'?2:0;
          const criticalBite=awardsPrize&&swsh11AttackDamageKO&&eventSource.cardId==='swsh12-105'&&foe.lastAttackName==='Critical Bite'?2:0;
          const sv7Briar=awardsPrize&&sm10WasActive&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&source.damageKo!==false&&foe.sv7BriarTurn===state.turnNumber&&data.cardById(source.cardId)?.tera?1:0;
          const czStarOrder=awardsPrize&&sm10WasActive&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&foe.czStarOrderTurn===state.turnNumber&&data.cardById(source.cardId)?.pokemonV&&data.cardById(source.cardId)?.stage==='Basic'&&(card?.pokemonVSTAR||card?.pokemonVMAX)?1:0;
          const legacy=awardsPrize&&legacyEligible&&!s.sv6LegacyUsed?1:0;if(legacy){s.sv6LegacyUsed=true;state.log.push({type:'sv6LegacyEnergy',side,targetUid:slot.uid});}
          const sv65OhNo=swsh11AttackDamageKO&&card.setId==='sv6pt5'&&card.name==='Munkidori ex'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)&&pokemonOn(s).some(p=>data.cardById(p.cardId)?.name==='Pecharunt ex')?1:0;
          let sv8WonderKiss=0;if(awardsPrize&&state.format==='classic'&&sm10WasActive&&countsAsKnockout&&pokemonOn(foe).some(p=>['sv8-72','me2pt5-82','me2pt5-235'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))){const heads=flipTurnCoin(state,foeSide);sv8WonderKiss=heads?1:0;state.log.push({type:'coin',side:foeSide,reason:'Wonder Kiss',heads,results:[heads]});}
          const snap99EmergePrize=awardsPrize&&sm10WasActive&&cause==='attack'&&source?.side===foeSide&&source.turn===state.turnNumber&&source.damageKo===true&&source.snap99Emerge===true?1:0;
          const namedBonus=foe.me2pt5NamedPrize;
          const me2pt5Named=awardsPrize&&sm10WasActive&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&source.damageKo!==false&&namedBonus?.turn===state.turnNumber&&data.cardById(source.cardId)?.name?.includes(namedBonus.nameContains)?namedBonus.amount:0;
          const me6Summit=awardsPrize&&state.format==='classic'&&cause==='attack'&&source?.attack&&source.side===foeSide&&source.turn===state.turnNumber&&source.damage>0&&source.damageKo!==false&&['me6-96','me6-97'].includes(state.stadium?.cardId)&&!effects.newMoonProtects?.(state,slot,data.cardById)&&effects.effectiveTypes(state,side,slot,data.cardById).includes('Colorless')?1:0;
          const prizeCount=awardsPrize?Math.max(0,prizeValue(card)-me6Summit-me2Concealment+snap99EmergePrize-sv9Pearl-sv65OhNo-legacy-medal-island-swsh7Ribbon+swsh7Flicker+sv5Pollen+sm12Bonus+greedy+greedyEater+beast+beastBringer-blackMarket+sm4Glutton+extraMoonSkip+arceusBeltBonus+arceusExtra+hgss3SpaceVirus+bw8Overflow+deltaPlus+criticalBite+xy10Endgame+sm2Extra-bw9LifeDew+swsh5DoubleDip+czStarOrder+sv7Briar+me2pt5Named+sv4CapePrize-sv4Evanescent+sv8WonderKiss):0;
          awarded=Math.min(prizeCount,Math.max(0,foe.prizes.length-(state.pendingPrizeClaims||[]).filter(q=>q.side===foeSide).reduce((n,q)=>n+q.remaining,0)));
          if(awarded){state.pendingPrizeClaims=state.pendingPrizeClaims||[];state.pendingPrizeClaims.push({side:foeSide,remaining:awarded,...(swsh3Smoke?{discardInstead:true}:{})});}
          state.log.push({type:'ko',side,cardId:card.id,turnNumber:state.turnNumber,prizesTaken:foe.prizesTaken,awarded});
        }else{
          points=Math.max(1,Number(card.points||1));const pointBonuses=(foe.koPointBonuses||[]).filter(b=>(b.expiresTurn==null||state.turnNumber<=b.expiresTurn)&&(!b.attackerFilter||attacker&&effects.matchesFilter(data.cardById(attacker.cardId),b.attackerFilter,attacker)));for(const bonus of pointBonuses)points+=Number(bonus.amount||0);if(guardEligible&&koGuard.mode==='noPointsCoin'){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,reason:'noPointsKo',results:[heads]});if(heads)points=0;}foe.points+=points;foe.pointsGainedThisTurn=Number(foe.pointsGainedThisTurn||0)+points;state.log.push({type:'ko',side,cardId:card.id,turnNumber:state.turnNumber,points:foe.points,awarded:points});
        }
        if(arceusLuckyEgg||swsh11Gift)while(s.hand.length<7&&s.deck.length){if(!drawCard(s))break;}
        if(attacker&&countsAsKnockout&&attacker.cardId==='SNAPFOUNJA-027'&&foe.lastAttackName==='Waterfall Climb'){attacker.founjaWaterfallKo=true;effects.applyEffect({type:'lentalRule',rule:'founja:waterfallClimb'},effectContext(state,foeSide,{},attacker));}
        if(attacker&&countsAsKnockout&&slot.sm8ButterflySource?.uid===attacker.uid&&slot.sm8ButterflySource?.turn===state.turnNumber&&cause==='attack'&&source?.attack)attacker.attackGuard={type:'preventDamage',target:'self',duration:'opponentTurn',fromAttack:true,expiresTurn:state.turnNumber+1,preventEffects:true};
        if(attacker&&countsAsKnockout){triggerAbilities(state,'opponentKnockedOut',foeSide,attacker,{knockedOut:slot,points,prizes:Number(foe.prizesTaken||0)});triggerPersistent(state,'opponentKnockedOut',foeSide,attacker,{knockedOut:slot,points,prizes:Number(foe.prizesTaken||0)});}
      }
    }
    if(state.format==='classic'&&beginClassicPrizeChoice(state,resume,cause))return true;
    const p=state.sides.player,o=state.sides.opponent;
    if(state.rules?.winMode==='prizes'){
      const target=Math.max(1,Number(state.rules.prizeCount||5)),pPrize=Number(p.prizesTaken||0)>=target+Number(p.sm11ExtraPrizes||0),oPrize=Number(o.prizesTaken||0)>=target+Number(o.sm11ExtraPrizes||0);
      const pNoPokemon=!o.active&&!o.bench.length,oNoPokemon=!p.active&&!p.bench.length;
      const pw=Number(pPrize||pNoPokemon),ow=Number(oPrize||oNoPokemon);
      if(pw||ow){finish(state,pw===ow?'draw':pw>ow?'player':'opponent',pw===ow?'simultaneous-ko':pPrize||oPrize?'prizes':'no-pokemon');return true;}
    }else{
      const target=Math.max(1,Number(state.rules?.winPoints||3)),pw=Number(p.points>=target)+Number(!o.active&&!o.bench.length),ow=Number(o.points>=target)+Number(!p.active&&!p.bench.length);
      if(pw||ow){finish(state,pw===ow?'draw':pw>ow?'player':'opponent',pw===ow?'simultaneous-ko':(!p.active&&!p.bench.length||!o.active&&!o.bench.length)?'no-pokemon':'points');return true;}
    }
    const order=[state.activeSide,state.activeSide==='player'?'opponent':'player'];
    const needs=order.filter(side=>!state.sides[side].active&&state.sides[side].bench.length);
    if(needs.length){state.pendingAfterPromotion=resume||null;state.promotionQueue=needs;return startNextPromotion(state);}
    return false;
  }

  // Roaring Skies Sky Field: physical slots 0–7 stay visible for either
  // side. If the Stadium leaves play, *each player chooses* which Pokémon
  // (and every attachment) to discard until five remain. The controller of
  // Sky Field chooses first, as printed. No KO or Prize is awarded.
  // LuckyDex Classic30 normally uses a three-slot Bench; once Sky Field is
  // played its standard post-Stadium cap becomes the printed five for the
  // remainder of this battle, unless a restrictive Stadium overrides it.
  function reconcileSkyField(state){
    if(state?.format!=='classic'||!state.sides)return false;
    const active=activeStadium(state)?.cardId==='xy6-89';
    const parallel=activeStadium(state)?.cardId==='xy8-145';
    const area=['sv7-131','sv7-174','sv8pt5-94'].includes(activeStadium(state)?.cardId);
    if(area)state.sv7AreaOwner=state.stadium.ownerSide||'player';
    const collapsed=['swsh9-137','swsh11-215'].includes(activeStadium(state)?.cardId);
    const limitedSide=parallel?state.stadium.xy8BenchSide:null;
    if(active){
      if(!state.xy6SkyFieldActive||state.xy6SkyFieldUid!==state.stadium.uid){
        state.xy6SkyFieldOwner=state.stadium.ownerSide||'player';
        state.xy6SkyFieldUid=state.stadium.uid;
      }
      state.xy6SkyFieldActive=true;
      state.xy6SkyFieldFiveAfter=true;
    }else if(state.xy6SkyFieldActive){
      state.xy6SkyFieldActive=false;
      state.xy6SkyFieldTrim=true;
      state.log.push({type:'xy6SkyFieldLeft',side:state.xy6SkyFieldOwner||'player'});
    }
    const dust=who=>{const enemy=who==='player'?'opponent':'player',p=state.sides[enemy].active;return ['sv3-123','sv3-213','sv4pt5-218'].includes(p?.cardId)&&!effects.abilitiesSuppressed(state,enemy,p,data.cardById);};
    const roadblock=who=>{const enemy=who==='player'?'opponent':'player';return pokemonOn(state.sides[enemy]).some(p=>['sm2-66','sma-SV20'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,enemy,p,data.cardById));};
    for(const who of ['player','opponent']){
      const s=state.sides[who];
      const zone=eternalZoneActive(state,who);
      if(zone){s.swsh3EternalZoneActive=true;s.swsh3EternalZoneFiveAfter=true;}
      else if(s.swsh3EternalZoneActive){delete s.swsh3EternalZoneActive;s.swsh3EternalZoneTrim=true;state.log.push({type:'swsh3EternalZoneEnded',side:who});}
      // Area Zero uses Florio Dam's five-slot layout but only for the
      // qualifying player. Tera is a printed trait, not an Ability.
      const areaEligible=area&&pokemonOn(s).some(p=>data.cardById(p.cardId)?.tera);
      if(areaEligible){s.sv7AreaActive=true;delete s.sv7AreaTrim;}
      else if(s.sv7AreaActive){delete s.sv7AreaActive;s.sv7AreaTrim=true;}
      const cap=active?8:parallel&&limitedSide===who?3:activeStadium(state)?.cardId==='gym1-124'?2:
        activeStadium(state)?.cardId==='SNAPFLORIO-108'?5:
        areaEligible?Math.max(5,zone?8:3):
        zone?8:state.xy6SkyFieldFiveAfter||s.swsh3EternalZoneFiveAfter?5:3;
      // Preserve the unrelated Ditto expanded Bench until its own rule ends.
      const foe=state.sides[who==='player'?'opponent':'player'];
      const ditto=activeStadium(state)?.cardId!=='gym1-124'&&!active&&
        pokemonOn(foe).some(p=>p.cardId==='hgss4-17'&&!effects.abilitiesSuppressed(state,foe.id,p,data.cardById));
      s.benchLimit=Math.min(ditto?Math.max(cap,4):cap,roadblock(who)||collapsed?4:8,dust(who)?2:8);
      normalizeBenchSlots(s);
    }
    // Parallel City can follow Sky Field, leaving up to eight Benched
    // Pokémon in play. Its indicated player must choose which to discard
    // down to THREE; the other player keeps the normal post-Sky Field cap.
    // Use the existing physical-card discard flow, never an automatic KO.
    const dustOverflow=['player','opponent'].some(w=>dust(w)&&state.sides[w].bench.length>state.sides[w].benchLimit);
    const roadblockOverflow=['player','opponent'].some(w=>roadblock(w)&&state.sides[w].bench.length>state.sides[w].benchLimit);
    const zoneTrim=['player','opponent'].some(w=>{const s=state.sides[w];if(s.swsh3EternalZoneTrim&&s.bench.length<=s.benchLimit)delete s.swsh3EternalZoneTrim;return !!s.swsh3EternalZoneTrim;});
    const areaTrim=['player','opponent'].some(w=>!!state.sides[w].sv7AreaTrim&&state.sides[w].bench.length>state.sides[w].benchLimit);
    // Do not short-circuit cleanup of the other player (Array.some would).
    for(const who of ['player','opponent'])if(state.sides[who].sv7AreaTrim&&state.sides[who].bench.length<=state.sides[who].benchLimit)delete state.sides[who].sv7AreaTrim;
    if(!collapsed&&!dustOverflow&&!roadblockOverflow&&!zoneTrim&&!areaTrim&&(active||(!state.xy6SkyFieldTrim&&!parallel)))return false;
    if(state.phase!=='battle'||state.pendingChoice)return false;
    const first=areaTrim?(state.sv7AreaOwner||state.activeSide):collapsed?(state.stadium.ownerSide||state.activeSide):parallel?(limitedSide||state.stadium.ownerSide||'player'):zoneTrim&&!state.xy6SkyFieldTrim?(state.activeSide||'player'):(state.xy6SkyFieldOwner||'player');
    const other=first==='player'?'opponent':'player';
    const cap=who=>state.sides[who].sv7AreaTrim||dust(who)||collapsed||roadblock(who)||parallel||active||state.sides[who].swsh3EternalZoneTrim||state.sides[who].swsh3EternalZoneActive?Math.max(0,Number(state.sides[who]?.benchLimit??3)):5;
    const owner=[first,other].find(w=>(!areaTrim||state.sides[w].sv7AreaTrim||dust(w)||roadblock(w)||collapsed||parallel||state.xy6SkyFieldTrim||state.sides[w].swsh3EternalZoneTrim)&&(!zoneTrim||state.xy6SkyFieldTrim||parallel||collapsed||dust(w)||roadblock(w)||state.sides[w].swsh3EternalZoneTrim||state.sides[w].sv7AreaTrim)&&state.sides[w].bench.length>cap(w));
    if(!owner){delete state.xy6SkyFieldTrim;return false;}
    const keep=cap(owner);
    state.pendingChoice={kind:'skyFieldBenchTrim',special:'skyFieldBenchTrim',side:owner,originSide:first,
      prompt:(state.sides[owner].sv7AreaTrim?'Area Zero Underdepths no longer expands this Bench. ':dust(owner)?'Dust Field limits this player’s Bench. ':collapsed?'Collapsed Stadium limits this player’s Bench. ':state.sides[owner].swsh3EternalZoneTrim?'Eternal Zone stopped working. ':roadblock(owner)?'Roadblock limits this player’s Bench. ':parallel&&owner===limitedSide?'Parallel City limits this player to three Benched Pokémon. ':'Sky Field left play. ')+
        `Choose a Benched Pokémon to discard with all attachments; keep ${keep}.`};
    state.phase='effectChoice';state.choiceSide=owner;
    return true;
  }
  function discardSkyFieldBench(state,side,benchIndex){
    const board=state.sides[side],index=benchArrayIndex(board,benchIndex);
    if(index<0)throw new Error('Choose a Benched Pokémon to discard for Sky Field.');
    const [pokemon]=board.bench.splice(index,1);
    // Stadium removal is not a Knock Out: no Prize and no damage/KO triggers.
    discardKnockedOut(state,board,pokemon);
    state.log.push({type:board.sv7AreaTrim?'sv7AreaBenchDiscard':board.swsh3EternalZoneTrim?'swsh3EternalZoneBenchDiscard':'xy6SkyFieldBenchDiscard',side,cardId:pokemon.cardId,uid:pokemon.uid,benchIndex});
    // Compact high physical slots to ensure every remaining card is visible,
    // including on a normal five-slot Bench with old slot 7 occupied.
    board.bench.sort((a,b)=>Number(a.benchSlot)-Number(b.benchSlot));
    board.bench.forEach((slot,index)=>{slot.benchSlot=index;});
    normalizeBenchSlots(board);
  }

  // LuckyDex Classic has three Bench spaces. Narrow Gym therefore limits
  // both sides to TWO (the printed four-slot rule otherwise has no effect).
  function narrowGymReturnToHand(state,side,benchIndex){
    const ss=state.sides[side],index=benchArrayIndex(ss,benchIndex);
    if(index<0)throw new Error('Choose a Benched Pokémon to return.');
    const [slot]=ss.bench.splice(index,1);
    if(state.lentalDamOverflow||activeStadium(state)?.cardId==='ex12-75'){
      discardKnockedOut(state,ss,slot);
      state.log.push({type:'lentalBenchDiscard',side,cardId:slot.cardId,benchIndex});
      ss.bench.sort((a,b)=>Number(a.benchSlot)-Number(b.benchSlot));
      ss.bench.forEach((pokemon,i)=>{pokemon.benchSlot=i;});
      return;
    }
    // Evolution cards and printed attachments go back to the player's hand;
    // generated Basic Energy returns to the separate Energy discard pool.
    for(const [i,cardId] of (slot.stack||[slot.cardId]).entries()){
      ss.hand.push({uid:`narrow-${slot.uid}-evo-${i}`,cardId});
    }
    for(const ref of [...(slot.specialEnergy||[]),...toolsOf(slot),...temporaryTrainersOf(slot)])ss.hand.push(ref);
    ss.energyDiscard=ss.energyDiscard||{};
    for(const [type,count] of Object.entries(slot.energy||{})){
      if(count>0)ss.energyDiscard[type]=Number(ss.energyDiscard[type]||0)+Number(count);
    }
    state.log.push({type:'narrowGymReturn',side,cardId:slot.cardId,benchIndex});
    // Keep the two remaining Pokémon on visible physical slots 0 and 1.
    ss.bench.sort((a,b)=>Number(a.benchSlot)-Number(b.benchSlot));
    ss.bench.forEach((pokemon,i)=>{pokemon.benchSlot=i;});
  }
  function checkNarrowGymOverflow(state){
    if(state.xy6SkyFieldTrim&&['battle','effectChoice','promote'].includes(state.phase)){
      if(reconcileSkyField(state))return true;
      if(state.xy6SkyFieldTrim)return false;
    }
    const narrow=activeStadium(state)?.cardId==='gym1-124',giant=activeStadium(state)?.cardId==='ex12-75';
    if(!narrow&&!giant&&!state.lentalDamOverflow)return false;
    const stadiumSide=activeStadium(state)?.ownerSide||'player';
    const first=giant?stadiumSide:stadiumSide==='player'?'opponent':'player',second=giant?(stadiumSide==='player'?'opponent':'player'):stadiumSide;
    const side=[first,second].find(w=>state.sides[w].bench.length>maxBenchSize(state.sides[w]));
    if(!side){state.lentalDamOverflow=false;return false;}
    state.phase='effectChoice';state.choiceSide=side;
    state.pendingChoice={kind:'narrowGymReturn',special:'narrowGymReturn',side,originSide:stadiumSide,
      prompt:giant?'Giant Stump: discard a Benched Pokémon and all attached cards (maximum three).':state.lentalDamOverflow?'Florio Dam left play: discard a Benched Pokémon until the new Bench limit is met.':'Narrow Gym: return a Benched Pokémon to your hand (maximum two).'};
    return true;
  }

  function playTrainer(state,side,action){
    const s=state.sides[side];const [ref]=s.hand.splice(action.handIndex,1);const card=data.cardById(ref.cardId),type=trainerType(card),substituted=type==='Supporter'&&shiftySubstitutionActive(state,side),liveEffect=substituted?shiftyDraw:card.effect;if(state.format==='classic'&&activeStadium(state)?.cardId==='gym1-103'&&['Energy Removal','Super Energy Removal'].includes(card.name)){for(let n=0;n<2;n++){const index=s.hand.length-1;if(index>=0)s.discard.push(...s.hand.splice(index,1));}}
    state.log.push({type:'trainer',side,cardId:card.id,target:action.target,benchIndex:action.benchIndex});
    // Transformation Tome is a two-card play, not a subsequent optional cost.
    // Both are committed even if an opponent's Trainer prevention stops the effect.
    if(card.id==='me4-83'){
      const second=s.hand.findIndex(r=>r.cardId==='me4-83');if(second<0)throw new Error('Transformation Tome requires two copies.');
      s.discard.push(...s.hand.splice(second,1));
    }
    // Dizzying Wind: every Trainer played from hand on the affected turn flips.
    // A tails result discards even a Stadium/Tool/Supporter without resolving it.
    if(state.format==='classic'&&Number(s.xy4DizzyingWindUntil||0)>=Number(state.turnNumber)){
      const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Dizzying Wind',heads,results:[heads]});
      if(!heads){s.discard.push(ref);if(type==='Supporter'){s.supporterUsed=true;s.bw8SupportersPlayed=Number(s.bw8SupportersPlayed||0)+1;}if(type==='Stadium')s.stadiumUsed=true;
        state.log.push({type:'xy4DizzyingWind',side,cardId:card.id,noEffect:true});return;}
    }
    if(card.id==='xy4-102'){
      const slot=makePokemonSlot(card.id,s.turnCount,ref.uid);placeOnBench(s,slot,action.benchIndex);
      state.log.push({type:'xy4RoboSubstitutePlayed',side,uid:slot.uid,benchIndex:action.benchIndex});return;
    }
    if(card.effect?.type==='playFossil'){if(card.effect.setupOnly)throw new Error('This card can only be placed during setup.');placeOnBench(s,makePokemonSlot(card.id,s.turnCount,ref.uid),action.benchIndex);return;}
    if(card.effect?.type==='rareCandy'){
      const evoIndex=s.hand.findIndex(candidate=>candidate.cardId===action.evolutionCardId);if(evoIndex<0)throw new Error('Rare Candy Stage 2 is no longer in hand.');
      const [evoRef]=s.hand.splice(evoIndex,1),target=slotForTarget(s,action.target,action.benchIndex);if(!target)throw new Error('Rare Candy target is no longer in play.');
      target.cardId=evoRef.cardId;target.stack.push(evoRef.cardId);
      const foeSide=side==='player'?'opponent':'player',mukInPlay=[state.sides[foeSide].active,...state.sides[foeSide].bench].some(p=>['sv1-127','sm9-63'].includes(p?.cardId)&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById));
      const dp2PoisonSacs=pokemonOn(state.sides[foeSide]).some(p=>p.cardId==='dp2-36'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById));const keepSM4=activeStadium(state,target)?.cardId==='sm4-99'?{...(target.conditions||{})}:null;const heldPoison=(mukInPlay||dp2PoisonSacs)?target.conditions?.poison:null,heldBurn=activeStadium(state,target)?.cardId==='ex12-74'?target.conditions?.burn:null;effects.clearTemporaryEffects(state,target,true);if(keepSM4)target.conditions={...keepSM4};if(heldPoison)target.conditions.poison=heldPoison;if(heldBurn)target.conditions.burn=heldBurn;target.playedOnSideTurn=s.turnCount;target.evolvedOnTurn=state.turnNumber;s.discard.push(ref);
      state.log.push({type:'evolve',side,cardId:evoRef.cardId,target:action.target,benchIndex:action.benchIndex,viaRareCandy:true});triggerAbilities(state,'evolved',side,target,{fromHand:true,viaRareCandy:true});resolveKnockOut(state,null);return;
    }
    if(state.format==='classic'&&activeStadium(state)?.cardId==='gym2-102'&&type!=='Stadium'){
      const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Chaos Gym',heads,results:[heads]});
      if(!heads){s.discard.push(ref);const foeSide=side==='player'?'opponent':'player',otherSide=state.sides[foeSide];
        // The opponent may perform the Trainer's effect if it is legal for
        // their board. Unattached Item effects can be taken over directly;
        // attached cards still require a legal Pokémon target.
        const transferable=!['AttachedTrainer','Tool'].includes(type);
        if(transferable&&otherSide.active){effects.applyEffect(liveEffect,{...effectContext(state,foeSide,{trainerRef:ref},otherSide.active),trainerRef:ref});if(state.phase==='effectChoice')state.pendingChoice.resume='trainer';}
        return;
      }
    }
    if(state.format==='classic'&&type!=='Stadium'){
      const blockers=pokemonOn(state.sides[side==='player'?'opponent':'player']).filter(p=>p.cardId==='neo1-14'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById)&&!p.conditions?.sleep&&!p.conditions?.paralysis&&!p.conditions?.confusion);
      for(const blocker of blockers){const heads=flipTurnCoin(state,side==='player'?'opponent':'player');state.log.push({type:'coin',side:side==='player'?'opponent':'player',reason:'Neo Mind Games',heads,results:[heads]});if(heads){s.deck.unshift(ref);return;}}
    }
    if(type==='Supporter'&&card.name==='Cynthia')s.sm5CynthiaTurn=state.turnNumber;
    if(type==='Supporter'&&card.tags?.includes('tag-team'))s.sm12TagSupporterTurn=state.turnNumber;
    if(type==='Supporter'){if(card.ancient)s.sv5AncientSupporterTurn=state.turnNumber;if(card.future)s.sv5FutureSupporterTurn=state.turnNumber;if(card.singleStrike||card.rapidStrike)(s.swsh6StrikeSupporterTurns||(s.swsh6StrikeSupporterTurns={}))[card.singleStrike?'single':'rapid']=state.turnNumber;(s.sm10SupporterTurns||(s.sm10SupporterTurns={}))[card.name]=state.turnNumber;ref.pl2PlayedThisTurn=state.turnNumber;s.supporterUsed=true;s.bw8SupportersPlayed=Number(s.bw8SupportersPlayed||0)+1;if(/^Holon/.test(card.name||''))s.holonSupporterPlayedTurn=state.turnNumber;}
    if(type==='AttachedTrainer'){const target=slotForTarget(s,action.target,action.benchIndex);if(!target)throw new Error('Attached Trainer target is no longer in play.');target.temporaryTrainers=target.temporaryTrainers||[];target.temporaryTrainers.push({...ref,ownerSide:side,attachedTurn:state.turnNumber});resolveKnockOut(state,null);return;}
    if(type==='Tool'){if(state.format==='classic'&&['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='xy4-77'&&!effects.abilitiesSuppressed(state,w,p,data.cardById))))throw new Error('Slip Trip blocks Tool attachments.');      if(['xy4-97','xy4-98'].includes(card.id)){
        const enemy=state.sides[side==='player'?'opponent':'player'];
        const target=slotForTarget(enemy,action.target==='opponentActive'?'active':'bench',action.benchIndex);
        if(!target||!data.cardById(target.cardId)?.pokemonEX||toolsOf(target).length>=effects.toolCapacity(state,side,target,data.cardById))throw new Error('Team Flare Tool requires an opposing Pokemon-EX without a Tool.');
        ref.ownerSide=side;ref.attachedTurn=state.turnNumber;ref.sm10FromHand=true;attachTool(target,ref);
        state.log.push({type:'xy4TeamFlareTool',side,targetUid:target.uid,cardId:card.id});return;
      }
const target=slotForTarget(s,action.target,action.benchIndex);if(card.id==='pl2-95'&&!data.cardById(target?.cardId)?.isPokemonSP)throw new Error('Technical Machine G must attach to Pokémon SP.');ref.ownerSide=side;ref.attachedTurn=state.turnNumber;ref.sm10FromHand=true;target.sm10ToolFromHandTurn=state.turnNumber;attachTool(target,ref);
      if(card.id==='xy8-141'&&Number(data.cardById(target.cardId)?.retreat||0)>=3){
        delete target.conditions?.confusion;state.log.push({type:'xy8HeavyBoots',side,targetUid:target.uid});
      }
      if(state.format==='classic'&&['sm8-150','smp-SM152'].includes(target.cardId)&&card.name?.includes('Fairy Charm')&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        beginEffectChoice(state,side,target,{kind:'option',side:'self',options:['Do not use Charmed Charm','Confuse opposing Active'],effect:{type:'sm7Rule',rule:'sm8CharmedCharm'},resume:'trainer'});return;
      }
      const ctx=effectContext(state,side,action,target);effects.applyEffect(card.onAttach,ctx);effects.applyPersistentEvent(card.effect,'onAttach',ctx);if(['sv4-159','sv5-140'].includes(card.id))effects.applyContinuousRules(state,data.cardById);resolveKnockOut(state,null);return;}
    if(type==='Stadium'){
      effects.snap99DiscardSecond(state,side);
      if(state.format==='classic'&&state.stadium?.cardId==='sm12-187'){const prior=state.stadium;state.sides[prior.ownerSide||side].discard.push({uid:prior.uid,cardId:prior.cardId});s.discard.push(ref);state.stadium=null;s.stadiumUsed=true;effects.applyContinuousRules?.(state,data.cardById);resolveKnockOut(state,null);return;}
      state.lentalDamOverflow=activeStadium(state)?.cardId==='SNAPFLORIO-108';
      if(state.stadium){const prior=state.stadium;state.sides[prior.ownerSide][prior.cardId==='dp7-96'&&prior.dp7Ectoplasm?'hand':'discard'].push({uid:prior.uid,cardId:prior.cardId});}
      const newMoonBefore=effects.newMoonBeforeStadium(state,data.cardById);state.stadium={...ref,ownerSide:side,...(newMoonBefore.length?{newMoonBefore}:{})};s.stadiumUsed=true;
      if(card.id==='xy10-94'){
        // The controller chooses which conditions the arrow protects against.
        // The opponent receives the complementary orientation.
        state.stadium.xy10ChaosSide=side;
        state.stadium.xy10ChaosMode=action.effectSelection==='selfSP'?'sp':'cp';
        state.log.push({type:'xy10ChaosTower',side,mode:state.stadium.xy10ChaosMode});
        effects.applyContinuousRules?.(state,data.cardById);
      }
      if(card.id==='xy9-110'){
        state.stadium.xy9DownSide=action.effectSelection==='opponentDown'?(side==='player'?'opponent':'player'):side;
        state.log.push({type:'xy9ReverseValley',downSide:state.stadium.xy9DownSide});
      }
      if(card.id==='xy8-145'){
        // Only one side has a three-Pokémon bench; the other side's Grass,
        // Fire and Water attacks are reduced by 20. The owner chooses the orientation.
        const benchSide=action.effectSelection==='opponentBench'?(side==='player'?'opponent':'player'):side;
        state.stadium.xy8BenchSide=benchSide;
        state.stadium.xy8DamageSide=benchSide==='player'?'opponent':'player';
        state.log.push({type:'xy8ParallelCity',benchSide,damageSide:state.stadium.xy8DamageSide});
        // This format normally has a three-Bench cap; preserve the existing
        // cap and do not forcibly discard legal existing Bench Pokémon.
      }
      if(state.format==='classic'&&card.id==='xy4-105')for(const who of ['player','opponent'])
        for(const p of pokemonOn(state.sides[who]))if(!effects.newMoonProtects(state,p,data.cardById)&&data.cardById(p.cardId)?.types?.includes('Metal')){
          p.conditions={};state.log.push({type:'xy4SteelShelter',side:who,cleared:p.cardId});
        }
      if(card.id==='SNAPFLORIO-104')for(const who of ['player','opponent'])for(const slot of [state.sides[who].active,...state.sides[who].bench].filter(Boolean))if(!effects.newMoonProtects(state,slot,data.cardById)&&data.cardById(slot.cardId)?.types?.some(t=>t==='Grass'||t==='Psychic'))slot.conditions={};
      if(card.id==='ex16-82')for(const who of ['player','opponent'])for(const slot of [state.sides[who].active,...state.sides[who].bench].filter(Boolean))if(!effects.newMoonProtects(state,slot,data.cardById)&&data.cardById(slot.cardId)?.types?.includes('Darkness'))for(const key of ['sleep','confusion','paralysis'])delete slot.conditions?.[key];
      if(reconcileSkyField(state)||checkNarrowGymOverflow(state))return;
      resolveKnockOut(state,null);return;
    }
    const conservation=state.format==='classic'&&type==='Item'&&s.founjaConservationUsedTurn!==state.turnNumber&&pokemonOn(s).some(slot=>slot.cardId==='SNAPFOUNJA-038'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById));
    if(conservation){s.deck.push(ref);shuffle(state,s.deck);s.founjaConservationUsedTurn=state.turnNumber;state.log.push({type:'founjaConservation',side,cardId:card.id});}
    else s.discard.push(ref);
    if(card.id==='pl2-RT6'&&!substituted)s.pl2CharonRef=ref;
    if(substituted)state.log.push({type:'swsh4ShiftySubstitution',side,cardId:card.id});
    if(/Professor Oak/i.test(card.name||'')&&card.trainerType!=='Stadium')s.snap99OakPlayedTurn=state.turnNumber;
    if(card.id.startsWith('SNAP99-'))(s.snap99TrainerTurns||(s.snap99TrainerTurns={}))[card.id]=state.turnNumber;
    if(card.name==='Fluffruit')s.snap99FluffruitTurn=state.turnNumber;
    // Capture sources before the Item resolves. A switched-out Electrode still explodes.
    if(state.format==='classic'&&['SNAP99-food','SNAP99-pester'].includes(card.id))for(const who of [side,side==='player'?'opponent':'player']){
      const slot=state.sides[who].active;if(slot?.cardId==='SNAP99-101'&&!effects.abilitiesSuppressed(state,who,slot,data.cardById))
        (state.snap99ChargeQueue||(state.snap99ChargeQueue=[])).push({side:who,uid:slot.uid,cardId:card.id});
    }
    if(card.id==='SNAP99-evaluation'&&!substituted)snap99EvaluationResolvePaid(state,side);
    else effects.applyEffect(liveEffect,{...effectContext(state,side,{...action,trainerRef:ref}),trainerRef:ref});
    if(type==='Supporter')triggerAbilities(state,'opponentSupporterPlayed',side==='player'?'opponent':'player',null,{sourceSide:side,cardId:card.id});
    if(state.phase==='effectChoice'){state.pendingChoice.resume=state.pendingChoice.resume||'trainer';return;}
    resolveKnockOut(state,null);
  }

  // Shared target legality for normal and effect-driven physical Energy attachments.
  // A naturally drawn Item must obey the same restrictions as hand Items.
  function classicItemPlayLocked(state,side){
    const s=state.sides[side],foe=side==='player'?'opponent':'player',enemy=state.sides[foe].active;
    return effects.isActionLocked(state,side,'Trainer',data.cardById)||effects.isActionLocked(state,side,'Item',data.cardById)||
      ['bw2-47','dp5-6','ex5-100'].includes(enemy?.cardId)&&!effects.abilitiesSuppressed(state,foe,enemy,data.cardById)||
      ['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.cardId==='hgss3-24'&&!effects.abilitiesSuppressed(state,w,p,data.cardById)))||
      ['bw9ItemsLockedUntil','ex15TrainerLockUntil','ex7TrainerLockedUntil','ex8TrainerLockUntil','neoDestinyTrainerLockUntil','sm9HandLockUntil','sm4HandLockUntil','ex16ChillingBreathUntil','founjaNoHandUntil'].some(k=>Number(s[k]||0)>=state.turnNumber)||s.neoTrainerLockTurn===state.turnNumber;
  }

  // Effect recovery/movement does not originate in the hand. Keep recipient and general attachment restrictions.
  function physicalHandEnergyTargetLegal(state,side,card,slot,extra=false,paid=false,fromHand=true){
    if(state.format==='classic'&&Number(slot?.swsh7PrimevalUntil||0)===state.turnNumber)return false;
    const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide];
    if(!card||!slot)return false;
    const energyTextActive=effects.specialEnergyTextActive(state,{cardId:card.id},data.cardById,slot);
    const recipient=data.cardById(slot.cardId);
    if(['sv10-182','me2pt5-217'].includes(card.id)&&!String(recipient?.name||'').startsWith("Team Rocket's "))return false;
    if(card.id==='swsh8-244'&&!recipient?.fusionStrike)return false;
    if(['swsh5-140','swsh5-182','swsh6-159'].includes(card.id)&&!recipient?.rapidStrike)return false;
    if(['swsh5-141','swsh5-183','swsh6-157'].includes(card.id)&&!recipient?.singleStrike)return false;
    if(fromHand&&card.id==='swsh1-186'&&!paid&&s.hand.length<2)return false;
    const battery=card.id==='sm10-58',crazy=!!card.specialEnergy&&pokemonOn(s).some(p=>p.cardId==='sm10-157'&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
    if(extra){
      if(card.kind!=='energy'||!(card.basicEnergy||card.specialEnergy)||card.battleEnabled===false&&!card.basicEnergy)return false;
      if(fromHand&&Number(s.dp7EmperorAuraUntil||0)>=state.turnNumber)return false;
      if(card.specialEnergy&&(effects.isActionLocked(state,side,'SpecialEnergy',data.cardById)||fromHand&&foe.active?.cardId==='bw10-23'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)))return false;
    }
    const validEnergyTarget=slot=>slot&&!slot.gymEnergyLock&&(!energyTextActive||card.id!=='neo4-16'||/^(?:Light |Shining )/.test(data.cardById(slot.cardId)?.name||''));if(!validEnergyTarget(slot))return false;if(battery&&!['Vikavolt','Vikavolt-GX'].includes(data.cardById(slot.cardId)?.name))return false;if(!extra&&!battery&&!crazy&&s.handEnergyUsed&&!(s.sm8Harmonics?.turn===state.turnNumber&&s.sm8Harmonics?.uid===slot.uid&&pokemonOn(s).some(p=>p.cardId==='sm8-67'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))&&s.xy5GrowthBonus?.targetUid!==slot.uid&&Number(s.sm1UnlimitedHandEnergyTurn)!==Number(state.turnNumber))return false;const mon=data.cardById(slot.cardId),energyType=card.basicEnergy?(card.energyType||card.subtype):card.effect?.provides&&Object.keys(card.effect.provides)[0];
       if(energyTextActive&&['sm10-190','sm10-234'].includes(card.id)&&!['Stage 1','Stage 2','BREAK'].includes(mon?.stage))return false;
      if(energyTextActive&&card.id==='xy3-103'&&!mon?.types?.includes('Grass'))return false;
       if(energyTextActive&&['xy3-104','xy10-115'].includes(card.id)&&!mon?.types?.includes('Fighting'))return false;
       if(energyTextActive&&card.id==='xy4-112'&&!mon?.types?.includes('Psychic'))return false;
       if(energyTextActive&&card.id==='xy5-143'&&!mon?.types?.includes('Metal'))return false;
       if(energyTextActive&&card.id==='xy5-144'&&!mon?.types?.includes('Fairy'))return false;
       if(energyTextActive&&card.id==='xy6-97'&&!mon?.types?.includes('Dragon'))return false;
       if(energyTextActive&&card.id==='xy7-82'&&!effects.effectiveTypes(state,side,slot,data.cardById).includes('Darkness'))return false;
       if(energyTextActive&&card.id==='xy7-83'&&!effects.effectiveTypes(state,side,slot,data.cardById).includes('Lightning'))return false;
       if(fromHand&&(Number(slot?.swsh2NoHandEnergyUntil||0)>=state.turnNumber||Number(slot?.ex5NoHandEnergyUntil||0)>=state.turnNumber||Number(slot?.xy4NoHandEnergyUntil||0)>=state.turnNumber))return false;
       if(fromHand&&slot===s.active&&Number(s.dp2EnergyHandLockUntil||0)>=state.turnNumber)return false;
       // Holon's Stage 1 Pokémon may be attached as Energy only when the
       // recipient already holds an Energy CARD; one card is returned on attach.
       if(effects.holonPokemonProvider(card)?.Miracle===2&&!effects.holonReturnOptions(state,slot,data.cardById).length)return false;
       const opposing=side==='player'?'opponent':'player';
       if(fromHand&&slot.conditions?.sleep&&pokemonOn(state.sides[opposing]).some(p=>p.cardId==='ex11-23'&&!effects.abilitiesSuppressed(state,opposing,p,data.cardById)))return false;
       if(energyTextActive&&['ex4-86','dc1-33'].includes(card.id)&&!mon?.name?.startsWith("Team Aqua's"))return false;
       if(energyTextActive&&card.id==='ex7-95'&&!/^(?:Dark |Rocket's )/.test(mon?.name||''))return false;
       if(energyTextActive&&['ex8-93','ex8-95','ex15-87','ex15-89','pop4-10','pop5-8'].includes(card.id)&&!['Stage 1','Stage 2'].includes(mon?.stage))return false;
       if(energyTextActive&&['ex8-95','ex15-89','pop4-10'].includes(card.id)&&mon?.pokemonEx)return false;
       if(energyTextActive&&card.id==='xy8-151'&&!mon?.types?.includes('Fire'))return false;
       if(energyTextActive&&card.id==='xy9-113'&&!mon?.types?.includes('Water'))return false;
       if(energyTextActive&&['ex4-87','dc1-34'].includes(card.id)&&!mon?.name?.startsWith("Team Magma's"))return false;
       if(energyTextActive&&['ex4-88','ex9-87','ex14-88','pop5-4'].includes(card.id)&&(!['Stage 1','Stage 2'].includes(mon?.stage)||mon?.pokemonEx))return false;
       if(fromHand&&(battery||card.specialEnergy)&&Number(s.dp2BindPulseUntil||0)>=state.turnNumber)return false;
       if(fromHand&&(battery||card.specialEnergy)&&slot===s.active&&
         state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex14-17'&&
         !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',state.sides[side==='player'?'opponent':'player'].active,data.cardById)&&
         !['Darkness Energy','Metal Energy'].includes(card.name))return false;
       if(fromHand&&(battery||card.specialEnergy)&&state.sides[side==='player'?'opponent':'player'].active?.cardId==='ex9-91'&&slot===s.active&&!['Darkness Energy','Metal Energy'].includes(card.name))return false;
       if(energyTextActive&&card.id==='ex10-98'&&!['Stage 1','Stage 2'].includes(mon?.stage))return false;
       if(card.id==='ecard3-142'&&!effects.holonReturnOptions(state,slot,data.cardById).some(p=>!p.uid))return false;
       if(energyTextActive&&card.id==='ecard2-145'&&mon?.stage==='Basic')return false;
       if(energyTextActive&&card.id==='ecard2-145'&&mon?.stage==='Baby')return false;
       if(['ecard2-44','ecard2-H32'].includes(slot.cardId)&&card.basicEnergy&&energyType==='Lightning')return false;
       // Skyridge Water Immunity prevents physical Water Energy from hand only.
       if(fromHand&&card.basicEnergy&&energyType==='Water'&&['ecard3-4','ecard3-H3'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return false;
       if(card.basicEnergy&&mon?.handEnergyBlocked===energyType&&!effects.abilitiesSuppressed(state,side,slot,data.cardById))return false;
       if(card.basicEnergy&&['ecard3-28','ecard3-H26'].includes(slot.cardId)&&energyType==='Lightning'&&
          !effects.abilitiesSuppressed(state,side,slot,data.cardById)&&
          !Object.values(slot.energy||{}).some(n=>Number(n)>0)&&!(slot.specialEnergy||[]).length)return false;
       if(['ecard2-10','ecard2-H8'].includes(slot.cardId)&&card.basicEnergy&&energyType==='Fire'&&Object.values(slot.energy||{}).every(n=>Number(n)===0)&&!(slot.specialEnergy||[]).length)return false;
       if(['ecard2-37','ecard2-H25','basep-53','np-30'].includes(slot.cardId)&&card.basicEnergy&&energyType==='Water'&&Object.values(slot.energy||{}).every(n=>Number(n)===0)&&!(slot.specialEnergy||[]).length)return false;
       return true;
  }
  // Printed, immediate from-hand effects also apply to extra hand attachments.
  // Choice-based effects from effect-driven attachments are deferred until the parent choice chain finishes.
  function immediateHandSpecialEnergy(state,side,target,ref,stage){
    const card=data.cardById(ref?.cardId),s=state.sides[side];
    if(!card?.specialEnergy||!target?.specialEnergy?.some(r=>r.uid===ref.uid)||!effects.specialEnergyTextActive(state,ref,data.cardById,target))return;
    if(stage==='early'){
      if(card.id==='sv8-191')for(let i=0;i<4&&s.deck.length;i++)drawCard(s);
      if(['sv4-182','xy3-103'].includes(card.id)&&!effects.healingIsBlocked(state,target,data.cardById)){
        const before=Number(target.damage||0);target.damage=Math.max(0,before-effects.legendaryHealAmount(state,target,data.cardById,30));
        if(card.id==='sv4-182'&&target.damage<before)target.xy8HealedTurn=Number(state.turnNumber);
        state.log.push({type:card.id==='sv4-182'?'sv4MedicalEnergy':'xy3HerbalEnergy',side,targetUid:target.uid,healed:before-target.damage});
      }
      if(['base5-17','base5-80','ecard2-144','ex1-95','ex12-81','pl1-121','hgss1-104','xy1-131','xy8-152','sm1-137','sm7-151','sm7-183'].includes(card.id)){
        target.damage=Number(target.damage||0)+10;
        if(['xy1-131','sm1-137','sm7-151','sm7-183'].includes(card.id))state.log.push({type:'rainbowEnergyAttachmentDamage',side,targetUid:target.uid,amount:10});
      }
    }else if(stage==='healing'){
      if(['ex8-94','pop4-8'].includes(card.id)&&!data.cardById(target.cardId)?.pokemonEx){target.conditions={};if(!effects.healingIsBlocked(state,target,data.cardById))target.damage=Math.max(0,Number(target.damage||0)-effects.legendaryHealAmount(state,target,data.cardById,10));}
      if(['base5-81','base6-100'].includes(card.id)){target.conditions={};state.log.push({type:'specialEnergyFullHeal',side,cardId:target.cardId});}
      if(['base5-82','base6-101'].includes(card.id)&&!effects.healingIsBlocked(state,target,data.cardById)){const before=Number(target.damage||0);target.damage=Math.max(0,before-effects.legendaryHealAmount(state,target,data.cardById,10));state.log.push({type:'specialEnergyPotion',side,cardId:target.cardId,healed:before-target.damage});}
    }else if(stage==='late'&&state.format==='classic'){
      if(card.id==='sv2-193')for(const status of ['sleep','confusion','paralysis'])delete (target.conditions||{})[status];
      if(card.name==='Jet Energy'&&s.bench.includes(target))effects.switchPokemon(s,Number(target.benchSlot),state);
      if(card.name==='Draw Energy')drawCard(s);
      if(card.id==='swsh2-173'&&effects.effectiveTypes(state,side,target,data.cardById).includes('Lightning')){drawCard(s);drawCard(s);}
    }
  }
  // Effect-driven attachments may be inside a multi-stage attack or ability.
  // Queue their printed choice instead of overwriting that effect's pending choice.
  // Only capture facts at attachment time; resolve against the live board.
  function queueHandSpecialEnergyChoice(state,side,target,ref){
    if(state.format!=='classic'||!effects.specialEnergyTextActive(state,ref,data.cardById,target))return;
    const card=data.cardById(ref.cardId),s=state.sides[side];
    let kind;
    if(card?.name==='Capture Energy')kind='capture';
    else if(card?.id==='ecard3-142')kind='bounce';
    else if(card?.id==='ecard3-144'&&(target.stack||[]).length>1)kind='retro';
    else if(target===s.active&&card?.name==='Warp Energy')kind='warp';
    else if(target===s.active&&card?.name==='Cyclone Energy')kind='cyclone';
    if(!kind)return;
    (state.handSpecialEnergyChoices||(state.handSpecialEnergyChoices=[])).push({side,targetUid:target.uid,kind,energyUid:ref.uid});
  }
  function offerHandSpecialEnergyChoice(state,koResume,koCause){
    if(state.phase!=='battle'||!state.handSpecialEnergyChoices?.length)return false;
    while(state.handSpecialEnergyChoices.length){
      const q=state.handSpecialEnergyChoices.shift(),s=state.sides[q.side],foeSide=q.side==='player'?'opponent':'player';
      const target=findSlotByUid(state,q.side,q.targetUid);
      if(q.kind==='capture'){
        effects.applyEffect({type:'sm7Rule',rule:'swsh2CaptureEnergy'},effectContext(state,q.side,{},target||s.active));
      }else if(q.kind==='bounce'&&target){
        const eligible=effects.holonReturnOptions(state,target,data.cardById,q.energyUid).filter(p=>!p.uid);
        if(eligible.length)beginEffectChoice(state,q.side,target,{kind:'option',side:'self',options:eligible.map(p=>p.label),optionCardIds:eligible.map(p=>p.cardId),optional:false,effect:{type:'neoRule',rule:'skyridge:bounceEnergy',eligible,targetUid:target.uid}});
        else {const i=(target.specialEnergy||[]).findIndex(r=>r.uid===q.energyUid);if(i>=0)s.hand.push(...target.specialEnergy.splice(i,1));}
      }else if(q.kind==='retro'&&target){
        if((target.stack||[]).length>1)beginEffectChoice(state,q.side,target,{kind:'option',side:'self',options:['Keep this Evolution','Heal 20 and devolve'],effect:{type:'neoRule',rule:'skyridge:retroEnergy',targetUid:target.uid}});
      }else if(target&&target===s.active&&['warp','cyclone'].includes(q.kind)){
        const chooser=q.kind==='cyclone'?foeSide:q.side;
        if(state.sides[chooser].bench.length)beginEffectChoice(state,q.side,target,{kind:'switchBench',side:q.kind==='cyclone'?'opponent':'self',selectionSide:chooser,optional:false,effect:{type:'neoRule',rule:q.kind==='cyclone'?'dp7:94:cycloneEnergy':'dp7:95:warpEnergy'}});
      }
      if(state.phase==='effectChoice'){
        state.pendingChoice.resume='knockout';state.pendingChoice.koResume=koResume;state.pendingChoice.koCause=koCause;
        if(!state.handSpecialEnergyChoices.length)delete state.handSpecialEnergyChoices;
        return true;
      }
    }
    delete state.handSpecialEnergyChoices;return false;
  }
  function attachPhysicalHandEnergy(state,side,matched,extra=false){
    const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide];
      const target=slotForTarget(s,matched.target,matched.benchIndex),[ref]=s.hand.splice(matched.handIndex,1),card=data.cardById(ref?.cardId);
      const battery=card?.id==='sm10-58',crazy=!!card?.specialEnergy&&pokemonOn(s).some(p=>p.cardId==='sm10-157'&&!effects.abilitiesSuppressed(state,side,p,data.cardById));if(!target||!ref||!(battery||card?.specialEnergy||card?.basicEnergy||card?.holonEnergyPokemon))throw new Error('That Energy card attachment is no longer legal.');
      if(state.format==='classic'&&card.specialEnergy&&Number(s.dp2BindPulseUntil||0)>=state.turnNumber){s.hand.splice(matched.handIndex,0,ref);return state;}
      if(state.format==='classic'&&card.specialEnergy&&foe.active?.cardId==='bw10-23'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)){s.hand.splice(matched.handIndex,0,ref);return state;}
      // Restore the selected ref briefly so the shared interception can remove
      // the exact physical card on tails. The normal allowance is untouched.
      s.hand.splice(matched.handIndex,0,ref);
      if(!effects.slimyRoomAllows(effectContext(state,side,matched),s,ref))return state;
      s.hand.splice(matched.handIndex,1);
      knowledgePublicHandRemoval(state,side,matched.handIndex,ref);
      sm11MarkLazyHowl(state,side,target);
      const energyTextActive=effects.specialEnergyTextActive(state,ref,data.cardById,target);
      let provides={};if(card.basicEnergy){const t=card.energyType||card.subtype;target.energy[t]=Number(target.energy[t]||0)+1;provides={[t]:1};}else{
        // Attached Holon Pokémon remain Pokémon cards in every other zone.
        // Holon's Voltorb/Magnemite = 1 Colorless; evolutions = 2 of any type.
        if(battery)ref.provides={Lightning:2};if(card.holonEnergyPokemon)ref.provides=effects.holonPokemonProvider(card);
        if(['sm10-190','sm10-234'].includes(ref.cardId))delete ref.sm10SpectralSkippedExpiry;target.specialEnergy=target.specialEnergy||[];target.specialEnergy.push(ref);provides={...specialEnergyProvides(ref,target,state)};
      }
      // Alpha Growth permits exactly one additional HAND Energy card on the
      // same Pokemon. No generated Energy Zone or effect acceleration counts.
      const growthUsed=!!(s.handEnergyUsed&&s.xy5GrowthBonus?.targetUid===target.uid&&Number(s.xy5GrowthBonus.turn)===Number(state.turnNumber));
      if(!extra&&!battery&&!crazy){if(growthUsed)delete s.xy5GrowthBonus;
      else if(state.format==='classic'&&data.cardById(target.cardId)?.ancientTrait?.name==='α Growth')
        s.xy5GrowthBonus={turn:state.turnNumber,targetUid:target.uid};
      if(s.handEnergyUsed)delete s.sm8Harmonics;else if(state.format==='classic'&&pokemonOn(s).some(p=>p.cardId==='sm8-67'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))s.sm8Harmonics={turn:state.turnNumber,uid:target.uid};
      s.handEnergyUsed=true;}
      immediateHandSpecialEnergy(state,side,target,ref,'early');
      if(effects.holonPokemonProvider(card)?.Miracle===2){
        const eligible=effects.holonReturnOptions(state,target,data.cardById,ref.uid);
        if(eligible.length)beginEffectChoice(state,side,target,{kind:'option',side:'self',options:eligible.map(x=>x.label),optionCardIds:eligible.map(x=>x.cardId),optional:false,
          effect:{type:'neoRule',rule:'ex11:holonReturn',eligible,targetUid:target.uid},resume:'trainer'});
      }
      // Umbreon δ Delta Moon affects opponents attaching Special Energy from hand.
      if(card.specialEnergy||card.holonEnergyPokemon){const owner=foeSide,opponent=state.sides[owner];
        const hasUmbreon=pokemonOn(opponent).some(p=>p.cardId==='ex11-17'&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
        if(hasUmbreon&&opponent.ex11DeltaMoonTurn!==state.turnNumber){target.damage=Number(target.damage||0)+10;opponent.ex11DeltaMoonTurn=state.turnNumber;state.log.push({type:'deltaMoon',side:owner,target:target.cardId,amount:10});}}

      // Aquapolis hand-attached Energy rules, distinct from the generated
      // one-per-turn Energy Zone.
      if(energyTextActive&&card.id==='ecard3-142'){
        const eligible=effects.holonReturnOptions(state,target,data.cardById,ref.uid).filter(p=>!p.uid);
        if(eligible.length)beginEffectChoice(state,side,target,{kind:'option',side:'self',options:eligible.map(p=>p.label),optionCardIds:eligible.map(p=>p.cardId),optional:false,
          effect:{type:'neoRule',rule:'skyridge:bounceEnergy',eligible,targetUid:target.uid},resume:'trainer'});
      }
      // Stormfront's Cyclone/Warp Energy trigger ONLY on hand attachment to Active.
      // They use the same mandatory printed switch choice as previous sets.
      if(energyTextActive&&state.format==='classic'&&card.id==='dp7-94'&&target===s.active&&foe.bench.length)
        beginEffectChoice(state,side,target,{kind:'switchBench',side:'opponent',selectionSide:foeSide,effect:{type:'neoRule',rule:'dp7:94:cycloneEnergy'},resume:'trainer'});
      if(energyTextActive&&state.format==='classic'&&['dp7-95','sm4-123','sm35-70'].includes(card.id)&&target===s.active&&s.bench.length)
        beginEffectChoice(state,side,target,{kind:'switchBench',side:'self',selectionSide:side,effect:{type:'neoRule',rule:'dp7:95:warpEnergy'},resume:'trainer'});
      if(energyTextActive&&card.id==='ecard3-143'&&target===s.active&&foe.bench.length)
        beginEffectChoice(state,side,target,{kind:'switchBench',side:'opponent',selectionSide:foeSide,
          effect:{type:'neoRule',rule:'skyridge:cycloneEnergy'},resume:'trainer'});
      if(energyTextActive&&card.id==='ecard3-144'&&(target.stack||[]).length>1)beginEffectChoice(state,side,target,{kind:'option',side:'self',options:['Keep this Evolution','Heal 20 and devolve'],
        effect:{type:'neoRule',rule:'skyridge:retroEnergy'},resume:'trainer'});
      // Immediate Rainbow Energy damage is handled by the shared early attachment stage.
      if(energyTextActive&&card.id==='ecard2-147'&&target===s.active&&s.bench.length){
        // Warp Energy is an attachment-triggered, mandatory Bench choice.
        // The regular switch effect expects a preselected index and silently
        // fails otherwise, so use the same effect-choice flow as Trainer cards.
        beginEffectChoice(state,side,target,{kind:'switchBench',side:'self',effect:{type:'neoRule',rule:'aquapolis:warpEnergySwitch'},resume:'trainer'});
      }
      if(card.basicEnergy){
        const crystal={'ecard2-148':['Water','Lightning','Psychic'],'ecard2-149':['Fire','Water','Psychic'],'me55c-149':['Fire','Water','Psychic'],'ecard2-150':['Grass','Lightning','Fire'],'ecard3-145':['Grass','Water','Psychic'],'ecard3-146':['Fire','Lightning','Fighting'],'ecard3-147':['Grass','Fire','Psychic'],'ecard3-148':['Grass','Fire','Fighting'],'ecard3-149':['Fire','Water','Lightning'],'ecard3-150':['Water','Lightning','Fighting']}[target.cardId];
        if(crystal?.includes(card.subtype))target.typeOverride={type:card.subtype,expiresTurn:state.turnNumber};
        if(['ecard2-10','ecard2-H8','ecard2-37','ecard2-H25','basep-53','np-30'].includes(target.cardId)&&
           ((['ecard2-10','ecard2-H8'].includes(target.cardId)&&card.subtype==='Fire')||(['ecard2-37','ecard2-H25','basep-53','np-30'].includes(target.cardId)&&card.subtype==='Water'))){
           const found=Object.keys(target.energy||{}).find(t=>t!==card.subtype&&Number(target.energy[t])>0)||card.subtype;
           if(Number(target.energy?.[found]||0)>0){target.energy[found]--;effects.snap99DiscardAttachedBasic(state,s,target,found,1,data.cardById);}
           else if((target.specialEnergy||[]).length){const ref=target.specialEnergy.shift();if(!effects.snap99DiscardAttachedSpecial(state,s,target,ref,data.cardById))s.discard.push(ref);}
        }
      }
      if(['ecard2-131','pop2-10'].includes(activeStadium(state,target)?.cardId)&&matched.target==='bench'&&Number(target.damage||0)>0&&!effects.healingIsBlocked(state,target,data.cardById))target.damage=Math.max(0,target.damage-effects.legendaryHealAmount(state,target,data.cardById,(10)));
      if(state.format==='classic'&&card.basicEnergy&&card.subtype==='Fire'&&target.cardId==='ex16-29'&&
        !effects.abilitiesSuppressed(state,side,target,data.cardById)){
        target.conditions={};state.log.push({type:'ex16NaturalCure',side,targetUid:target.uid});
      }
      if(card.basicEnergy&&card.subtype==='Fire'&&target.cardId==='ex12-83'&&
        !effects.abilitiesSuppressed(state,side,target,data.cardById)){
        target.damage=Math.max(0,Number(target.damage||0)-effects.legendaryHealAmount(state,target,data.cardById,(10)));target.conditions={};
        state.log.push({type:'ex12FireRemedy',side,target:target.uid});
      }
      if(card.id==='ex12-82'&&target.cardId==='ex12-44'&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        target.damage=0;state.log.push({type:'ex12ReactiveHealing',side,target:target.uid});
      }
      // Heal Energy is handled by the shared healing attachment stage.
      if(state.format==='classic'&&card.basicEnergy&&card.subtype==='Water'&&target.cardId==='ex8-34')target.conditions={};
      if(state.format==='classic'&&card.basicEnergy&&card.subtype==='Darkness'&&target.cardId==='ex8-108'&&foe.bench.length&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        beginEffectChoice(state,side,target,{kind:'pokemon',side:'self',selectionSide:foeSide,includeActive:false,optional:true,
          effect:{type:'neoRule',rule:'ex8:power:108'},resume:'trainer'});
      }
      immediateHandSpecialEnergy(state,side,target,ref,'healing');
      if(state.format==='classic'&&activeStadium(state,target)?.cardId==='ex5-89'&&data.cardById(target.cardId)?.types?.some(t=>['Water','Fighting','Metal'].includes(t))){target.conditions={};state.log.push({type:'ex5IslandCave',side,cardId:target.cardId});}
      if(state.format==='classic'&&pokemonOn(foe).some(p=>p.cardId==='ex3-89'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))){target.damage=Number(target.damage||0)+10;state.log.push({type:'ex3Conductivity',side:foeSide,target:target.cardId,damage:10});}
      state.log.push({type:'attachSpecial',side,target:matched.target,benchIndex:matched.benchIndex,cardId:target.cardId,energyCardId:card.id,provides});
      if(energyTextActive&&state.format==='classic'&&matched.target==='active'&&['ex16-90','ex16-91'].includes(card.id)){
        if(card.id==='ex16-90'&&foe.bench.length)beginEffectChoice(state,side,target,{kind:'pokemon',side:'opponent',selectionSide:foeSide,includeActive:false,optional:false,effect:{type:'neoRule',rule:'ex10:special:99'},resume:'trainer'});
        if(card.id==='ex16-91'&&s.bench.length)beginEffectChoice(state,side,target,{kind:'pokemon',side:'self',includeActive:false,optional:false,effect:{type:'neoRule',rule:'ex10:special:100'},resume:'trainer'});
      }
      if(energyTextActive&&state.format==='classic'&&matched.target==='active'&&['ex10-99','ex10-100'].includes(card.id)){
        if(card.id==='ex10-99'&&foe.bench.length)beginEffectChoice(state,side,target,{kind:'pokemon',side:'opponent',selectionSide:foeSide,includeActive:false,optional:false,effect:{type:'neoRule',rule:'ex10:special:99'}});
        if(card.id==='ex10-100'&&s.bench.length)beginEffectChoice(state,side,target,{kind:'pokemon',side:'self',includeActive:false,optional:false,effect:{type:'neoRule',rule:'ex10:special:100'}});
      }

      if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'trainer';
      immediateHandSpecialEnergy(state,side,target,ref,'late');
      if(energyTextActive&&state.format==='classic'&&['swsh2-171','swsh3-201'].includes(card.id)){
        const fx={type:'sm7Rule',rule:'swsh2CaptureEnergy'};
        if(state.phase==='effectChoice'&&state.pendingChoice)state.pendingChoice.afterEffects.push(fx);else effects.applyEffect(fx,effectContext(state,side,{},target));
        if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'trainer';
      }
      sm11MarkLazyHowl(state,side,target);
      triggerAbilities(state,'energyAttached',side,target,{energyType:Object.keys(provides)[0]||'Colorless',energyCardId:card.id,fromZone:false,fromHand:true,specialEnergy:!!card.specialEnergy});
      triggerAbilities(state,'opponentEnergyAttached',foeSide,null,{target,energyType:Object.keys(provides)[0]||'Colorless',fromHand:true,sourceSide:side});
      if(state.format==='classic'&&pokemonOn(s).some(p=>p.cardId==='xy1-95'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))){
        const en=effectiveEnergy(state,side,target);
        if(Number(en.Fairy||0)>0||Number(en.Miracle||0)>0)target.conditions={};
      }
      offerExpeditionHarvestBounty(state,side,target);if(!extra&&state.phase!=='effectChoice')resolveKnockOut(state,null);return state;
  }

  function snap99RetreatRecoveryOptions(state,side,paid,pouch){
    const s=state.sides[side],slot=s.active;
    if(pouch||!slot)return [];
    return effects.snap99RecoveryOptions(state,s,slot,data.cardById,{basicGrass:activeStadium(state)?.cardId==='swsh8-242'?0:Math.max(0,Number(slot.energy?.Grass||0)-Number(paid.energy.Grass||0)),specials:paid.discardSpecial,excludeReturns:true});
  }
  function snap99CompleteRetreat(state,side,matched,paid,balloon,pouch,pick){
      const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide];
      const beforeEnergy={...(s.active.energy||{})};
      // Recovery only changes the destination, not the paid set. Keep the
      // original paid counts so retreat logs and reactive effects stay exact.
      if(pick){const opts=snap99RetreatRecoveryOptions(state,side,paid,pouch);
        if(!effects.snap99RecoverSelected(state,s,s.active,data.cardById,pick,opts))throw new Error('Cubone Tree retreat recovery is no longer legal.');}
      s.energyDiscard=s.energyDiscard||{};const spentEnergy={};for(const [type,n] of Object.entries(beforeEnergy)){const spent=Number(n||0)-Number(paid.energy[type]||0);if(spent>0){
        if(pouch||state.format==='classic'&&activeStadium(state)?.cardId==='swsh8-242'){
          const cardId=Object.keys(data.allCards||{}).find(id=>{const c=data.cardById(id);return c?.basicEnergy&&(c.energyType||c.subtype)===type;})||({Grass:'base1-99',Fire:'base1-98',Water:'base1-102',Lightning:'base1-100',Psychic:'base1-101',Fighting:'base1-97',Darkness:'neo1-104',Metal:'neo1-105',Fairy:'xy1-140'})[type];
          for(let i=0;i<spent;i++)s.hand.push({uid:'sm4-pouch-'+state.turnNumber+'-'+type+'-'+i+'-'+Math.floor(random(state)*1000000),cardId});
        }else effects.snap99DiscardAttachedBasic(state,s,s.active,type,spent-(pick?.type===type?1:0),data.cardById);spentEnergy[type]=spent;
      }}
      // Expire paid conversions before the outgoing Pokémon can trigger
      // movement Powers or receive a replacement Energy. Retained units stay live.
      for(const key of paid.conversionPayments||[])for(const board of Object.values(state.sides))for(const r of board.neoEnergyConversions||[]){
        if(r.sourceUid===key.sourceUid&&r.targetUid===key.targetUid&&r.turn===key.turn)r.targetUid=null;
      }
      for(const ref of paid.discardSpecial){if(pick?.uid===ref.uid)continue;if(pouch)s.hand.push(ref);else snap99RecycleDiscardedSpecial(state,s,s.active,ref);}s.active.energy=paid.energy;s.active.specialEnergy=paid.specialEnergy;
      const benchArray=benchArrayIndex(s,matched.benchIndex);
      if(benchArray<0)throw new Error('That Bench slot is empty.');
      const incoming=s.bench[benchArray];
      const outgoing=s.active;
      const vinePull=state.format==='classic'&&outgoing.cardId==='bp-6'&&!effects.abilitiesSuppressed(state,side,outgoing,data.cardById);
      if(balloon){if(outgoing.tool?.uid===balloon.uid)outgoing.tool=outgoing.extraTools?.shift()||null;else outgoing.extraTools=(outgoing.extraTools||[]).filter(x=>x.uid!==balloon.uid);s.discard.push(balloon);state.log.push({type:balloon.cardId==='neo3-60'?'neo3BalloonBerry':balloon.cardId==='ex8-84'?'ex8BalloonBerry':'ex3BalloonBerry',side});}
      const physical=Number(incoming.benchSlot);
      incoming.benchSlot=null;
      incoming.movedToActiveTurn=state.turnNumber;
      outgoing.benchSlot=physical;
      const snap99WasTransformed=!!outgoing.snap99TransformCard;
      effects.clearTemporaryEffects(state,outgoing);
      s.bench[benchArray]=outgoing;
      s.active=incoming;
      effects.spikemuthSwitch(state,s,outgoing);effects.snap99WaterfallEntry(state,s);
      // SM1 Toxapex: only the NEW Active is poisoned after a voluntary retreat.
      if(state.format==='classic'&&incoming&&!effects.guardianOfLove(state,side,incoming,data.cardById)&&pokemonOn(foe).some(p=>p.cardId==='sm1-63'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))&&
          !effects.statusIsPrevented(state,incoming,data.cardById,'poison')){
        incoming.conditions={...(incoming.conditions||{}),poison:{amount:10}};
        state.log.push({type:'sm1ToxicSpikes',side:foeSide,targetUid:incoming.uid});
      }
      // Aquapolis Octillery Suction Cups: when Defending Pokémon retreats,
      // it loses every Energy card after paying the Retreat Cost.
      if(state.format==='classic'&&!effects.guardianOfLove(state,side,outgoing,data.cardById)&&['ecard2-26','ecard2-H20'].includes(foe.active?.cardId)&&
         !effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)){
        const lost={};for(const [type,n] of Object.entries(outgoing.energy||{})){
          if(Number(n)>0){lost[type]=Number(n);effects.snap99DiscardAttachedBasic(state,s,outgoing,type,Number(n),data.cardById);}
        }
        for(const ref of outgoing.specialEnergy||[])snap99RecycleDiscardedSpecial(state,s,outgoing,ref);outgoing.energy={};
        outgoing.specialEnergy=[];state.log.push({type:'aquapolisSuctionCups',side:foeSide,target:outgoing.cardId,discardedBasic:lost});
      }
      if(state.format==='classic'&&!effects.guardianOfLove(state,side,outgoing,data.cardById)&&maxHp(state,side,outgoing)-Number(outgoing.damage||0)>=40&&
         Number(foe.ex16MetalGravityUsedTurn)!==state.turnNumber){
        const source=pokemonOn(foe).find(p=>p.cardId==='ex16-98'&&!effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',p,data.cardById));
        if(source){outgoing.damage=Number(outgoing.damage||0)+30;foe.ex16MetalGravityUsedTurn=state.turnNumber;
          state.log.push({type:'ex16MetalGravity',side:side==='player'?'opponent':'player',targetUid:outgoing.uid,damage:30});resolveKnockOut(state,null,'effect');}
      }
      // Dugtrio Sinkhole is placed on the POKÉMON THAT RETREATED, which is
      // now on the Bench; each unsuppressed opposing Dugtrio contributes 20.
      if(state.format==='classic'&&!effects.guardianOfLove(state,side,outgoing,data.cardById))for(const source of pokemonOn(foe))if(source.cardId==='pl1-24'&&
         !effects.abilitiesSuppressed(state,side==='player'?'opponent':'player',source,data.cardById)){
        outgoing.damage=Number(outgoing.damage||0)+20;
        state.log.push({type:'platinumSinkhole',side:side==='player'?'opponent':'player',targetUid:outgoing.uid,amount:20});
      }
      if(state.format==='classic')for(const source of pokemonOn(foe))if(['base5-6','base5-23'].includes(source.cardId)&&!source.conditions?.sleep&&!source.conditions?.confusion&&!source.conditions?.paralysis&&!effects.abilitiesSuppressed(state,foeSide,source,data.cardById)){
        const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,results:[heads],reason:'Sinkhole'});if(!heads){outgoing.damage=Number(outgoing.damage||0)+20;state.log.push({type:'base5Sinkhole',side:foeSide,targetUid:outgoing.uid,amount:20});}
      }
      s.retreated = true;
      if(state.format==='classic')outgoing.lastRetreatedTurn=state.turnNumber;
      state.log.push({type:'retreat',side,cardId:outgoing.cardId,toCardId:incoming.cardId,benchIndex:physical,spentEnergy,spentSpecialEnergy:paid.discardSpecial.length});const retaliator=state.sides[foeSide].active;if(retaliator?.retreatRetaliation&&(retaliator.retreatRetaliation.expiresTurn==null||state.turnNumber<=retaliator.retreatRetaliation.expiresTurn)){s.active.damage=Number(s.active.damage||0)+Number(retaliator.retreatRetaliation.amount||0);state.log.push({type:'retreatRetaliation',side:foeSide,amount:Number(retaliator.retreatRetaliation.amount||0)});resolveKnockOut(state,null);}
      if(state.format==='classic'&&outgoing.cardId==='pl2-21'&&!effects.abilitiesSuppressed(state,side,outgoing,data.cardById)&&
         (Object.values(outgoing.energy||{}).some(n=>Number(n)>0)||(outgoing.specialEnergy||[]).length)){
        beginEffectChoice(state,side,outgoing,{kind:'option',side:'self',options:['Leave Energy on Gastrodon','Move Energy to the new Active'],effect:{type:'neoRule',rule:'pl2:21:stickyHoldOffer',sourceUid:outgoing.uid}});
        state.pendingChoice.resume='trainer';return state;
      }
      // Vine Pull is a Poké-Body on a voluntary retreat, not a switch or promotion.
      if(vinePull&&state.phase==='battle'&&foe.active&&foe.bench.length&&outgoing.bpVinePullTurn!==state.turnNumber){
        outgoing.bpVinePullTurn=state.turnNumber;
        const effect=data.cardById(outgoing.cardId).abilities.find(a=>a.name==='Vine Pull').effect;
        effects.applyEffect(effect,{...effectContext(state,side,{},outgoing),isAbility:true});
        if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;state.log.push({type:'ability',side,cardId:outgoing.cardId,ability:'Vine Pull',event:'retreated'});return state;}
      }
      if(state.format==='classic'&&(snap99WasTransformed||activeStadium(state)?.cardId==='swsh3-170'||foe&&pokemonOn(foe).some(p=>['pl1-24','base5-6','base5-23'].includes(p.cardId))))resolveKnockOut(state,null,'effect');return state;
  }

  function snap99DiscardFossilResolved(state,side,slot){
    const s=state.sides[side];
      if(slot===s.active)s.active=null;else s.bench.splice(s.bench.indexOf(slot),1);
      const physicalUid=slot.uid,fossilCardId=slot.cardId,physicalFossil=data.cardById(fossilCardId)?.effect?.type==='playFossil';
      discardKnockedOut(state,s,slot);
      // Preserve the original physical Trainer reference when the player
      // voluntarily discards an Item-as-Basic fossil from play.
      if(physicalFossil){const ref=s.discard.find(r=>r.uid===physicalUid+'-stack-0'&&r.cardId===fossilCardId);if(ref){ref.uid=physicalUid;if(data.cardById(fossilCardId)?.effect?.sm12Doll)s.deck.push(...s.discard.splice(s.discard.indexOf(ref),1));}}
      state.log.push({type:'ex16DiscardFossil',side,cardId:slot.cardId});
      // Voluntary disposal is not an attack or end-of-turn Knock Out.
      if(!s.active){if(s.bench.length){state.pendingAfterPromotion=null;state.phase='promote';state.promotionSide=side;}else resolveKnockOut(state,null,'effect');}return state;
  }

  function applyActionRaw(state, side, action, manualRetreat=null){
    if (!state || !['setup','battle','promote','effectChoice'].includes(state.phase)) throw new Error('Battle is not active.');
    if (state.phase === 'battle' && state.activeSide !== side) throw new Error(`It is not ${side}'s turn.`);
    if (state.phase === 'effectChoice' && state.choiceSide !== side) throw new Error(`It is not ${side}'s choice.`);
    if (state.phase === 'setup' && state.setupSide !== side) throw new Error(`It is not ${side}'s setup.`);
    if (state.phase === 'promote' && state.promotionSide !== side) throw new Error(`It is not ${side}'s promotion.`);
    const prepared=simulationActions.get(state);simulationActions.delete(state);
    let matched;
    if(prepared&&prepared.side===side&&prepared.action===action&&state.format==='classic'&&state.phase==='battle'&&!state.snap99Duel&&!state.snap99DuelProjected&&!manualRetreat&&!knowledgeObservers.has(state)&&!snap99EvaluationStates.has(state)&&sameSimulationGraph(action,prepared.entry)){
      // Reconciliation remains mandatory and can open a new choice. Fall back
      // to full enumeration if *anything* changed, without reconciling twice.
      const forced=reconcileLegalActionState(state);
      if(!forced&&sameSimulationGraph(state,prepared.snapshot))matched=action;
      else matched=filterLegalActions(state,side,forced?effectChoiceActions(state,side):enumerateLegalActions(state,side)).find(item=>actionMatches(item,action));
    }else matched=legalActions(state,side).find(item=>actionMatches(item,action));
    if (!matched){
      if(action?.type==='attachSpecial'&&state.format==='classic'&&state.sides[side].handEnergyUsed&&Number(state.sides[side].sm1UnlimitedHandEnergyTurn)!==Number(state.turnNumber))throw new Error('Only one Energy card may be attached from hand each turn.');
      if (action?.type === 'attach' && state.sides[side].energyUsed) throw new Error('Energy Zone can only be attached once per turn.');
      throw new Error(`Illegal Pocket action: ${action && action.type || 'unknown'}.`);
    }
    if(state.format==='classic'&&state.phase==='battle'&&snap99HandPlay(matched)){const ss=state.sides[side];if(ss.snap99HandPlayTurn!==state.turnNumber){ss.snap99HandPlayTurn=state.turnNumber;ss.snap99HandPlayCount=0;}ss.snap99HandPlayCount+=matched.type==='legendBench'?2:1;}
    if(matched.type==='effectChoice'){
      const pending=state.pendingChoice;if(!pending)throw new Error('No pending effect choice.');
      if(pending.special==='snap99DuelPair'){
        const duel=pending.pairs?.[matched.choiceOption];if(!duel||duel.side!==side||duel.turn!==state.turnNumber)throw new Error('Invalid Fighting Magmar pair.');
        const opts=snap99DuelAttackActions(state,side,duel,null);if(!opts.length)throw new Error('No legal attack for this Fighting Magmar pair.');
        beginEffectChoice(state,side,state.sides[side].active,{kind:'option',side:'self',special:'snap99DuelAttack',duel,opts,optionCardIds:opts.map(a=>a.attackCardId||a.cardId),options:opts.map(a=>{const c=data.cardById(a.attackCardId||a.cardId),move=c?.attacks?.[a.attackIndex];return (move?.name||'Attack')+(a.choiceLabel?' — '+a.choiceLabel:a.effectTarget?' — '+a.effectTarget+(a.effectBenchIndex!=null?' '+(Number(a.effectBenchIndex)+1):''):'');}),prompt:'Fighting Magmar — choose a legal attack'});return state;
      }
      if(pending.special==='snap99DuelAttack'){
        const duel=pending.duel,attack=pending.opts?.[matched.choiceOption];if(!duel||!attack||duel.side!==side||duel.turn!==state.turnNumber)throw new Error('Invalid Fighting Magmar attack.');
        if(!snap99DuelAttackActions(state,side,duel,null).some(a=>actionMatches(a,attack)))throw new Error('Fighting Magmar attack no longer legal.');
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';state.snap99Duel=duel;snap99DuelProject(state);
        state.log.push({type:'snap99Duel',side,attackerUid:duel.uids[side],defenderUid:duel.uids[side==='player'?'opponent':'player']});
        return applyAction(state,side,attack);
      }
      if(pending.special==='snap99CuboneExpiry'){
        const pick=pending.opts?.[matched.choiceOption],board=state.sides[side],slot=findSlotByUid(state,side,pick?.slotUid),opts=snap99MiracleExpiryOptions(state).filter(o=>o.slotUid===slot?.uid);
        if(!slot||!pick||!effects.snap99RecoverSelected(state,board,slot,data.cardById,pick,opts))throw new Error('Cubone Tree expiry choice is no longer legal.');
        state.log.push({type:'neoDestinyMiracleDiscard',side,cardId:slot.cardId});state.pendingChoice=null;state.choiceSide=null;state.phase='battle';finishEndTurnExpiry(state);return state;
      }
      if(pending.special==='snap99CuboneSequentialPayment'){
        const attacker=attackSource(state,side,pending.attackAction),pick=pending.opts?.[matched.choiceOption];
        if(!attacker||attacker.uid!==pending.sourceUid||!pick)throw new Error('Cubone Tree sequential payment source is no longer legal.');
        effects.snap99ResolvePayment(state,state.sides[side],pending.escrow,pick);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';return finishDeclaredAttack(state,side,pending.attackAction);
      }
      if(pending.special==='snap99CubonePreDamage'){
        const board=state.sides[side],pick=pending.opts?.[matched.choiceOption],attacker=attackSource(state,side,pending.attackAction);
        if(!attacker||attacker.uid!==pending.sourceUid)throw new Error('Cubone Tree attack source is no longer legal.');
        effects.snap99ResolvePayment(state,board,pending.escrow,pick);
        const result={...pending.attackResult};if(pending.damageTargetDefined)result.damageTarget=pending.damageTargetUid?['player','opponent'].map(w=>findSlotByUid(state,w,pending.damageTargetUid)).find(Boolean)||null:null;
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';return snap99CompleteResolvedAttack(state,side,pending.attackAction,result);
      }
      if(pending.special==='manualRetreatPayment'){
        const clear=()=>{state.pendingChoice=null;state.choiceSide=null;state.phase='battle';};
        if(matched.choiceSkip){clear();return state;}
        const snapshot=retreatManualSnapshot(state,side,pending.retreatAction),pick=pending.opts?.[matched.choiceOption];
        if(!snapshot||JSON.stringify(snapshot)!==JSON.stringify(pending.retreatSnapshot)||!pick){clear();return state;}
        const keys=[...pending.retreatKeys,pick.key],selected=keys.map(k=>snapshot.cards.find(p=>p.key===k));
        if(selected.some(p=>!p)||new Set(keys).size!==keys.length){clear();return state;}
        if(selected.reduce((n,p)=>n+p.value,0)<snapshot.cost){retreatManualChoice(state,side,pending.retreatAction,snapshot,keys);return state;}
        if(!retreatSelectedPayment(state,side,state.sides[side].active,snapshot,keys)){clear();return state;}
        clear();return applyActionRaw(state,side,pending.retreatAction,{snapshot,keys});
      }
      if(pending.special==='snap99CuboneRetreat'){
        const board=state.sides[side],pick=pending.opts?.[matched.choiceOption],paid=pending.retreatPaid;
        if(board.active?.uid!==pending.sourceUid||!pick||!paid||!snap99RetreatRecoveryOptions(state,side,paid,pending.retreatPouch).some(o=>pick.uid?o.uid===pick.uid:o.type===pick.type))throw new Error('Cubone Tree retreat recovery is no longer legal.');
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        return snap99CompleteRetreat(state,side,pending.retreatAction,paid,pending.retreatBalloon,pending.retreatPouch,pick);
      }
      if(pending.special==='ex14TimeTravel'){
        const board=state.sides[side],slot=findSlotByUid(state,side,pending.sourceUid);
        if(!slot||slot.cardId!=='ex14-100')throw new Error('Time Travel source is no longer legal.');
        if(matched.choiceOption===0&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)){
          const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Gold Star Time Travel',heads,results:[heads]});
          if(heads){
            // Discard attachments without invoking KO-only recovery or Lost City.
            board.energyDiscard=board.energyDiscard||{};
            for(const [type,n] of Object.entries(slot.energy||{}))if(Number(n)>0)board.energyDiscard[type]=Number(board.energyDiscard[type]||0)+Number(n);
            board.discard.push(...toolsOf(slot),...temporaryTrainersOf(slot),...(slot.specialEnergy||[]));
            const stack=slot.stack||[slot.cardId];for(const [i,id] of stack.slice(0,-1).entries())board.discard.push({uid:slot.uid+'-time-travel-stack-'+i,cardId:id});
            board.deck.push({uid:slot.uid,cardId:slot.cardId});
            if(board.active===slot)board.active=null;else board.bench.splice(board.bench.indexOf(slot),1);
            state.log.push({type:'koPrevented',side,cardId:slot.cardId,reason:'Gold Star Time Travel'});
          }
        }
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='snap99CuboneGroupKO'){
        const board=state.sides[side],pick=pending.opts?.[matched.choiceOption],knocked=snap99KnockedSlots(state),opts=snap99OrdinaryGroupKOOptions(state,knocked),slot=findSlotByUid(state,side,pick?.slotUid);
        if(!slot||!pick||!opts.some(o=>o.slotUid===pick.slotUid&&(pick.uid?o.uid===pick.uid:o.type===pick.type)))throw new Error('Cubone Tree group KO recovery is no longer legal.');
        board.snap99CuboneReservedSlot=slot.uid;slot.snap99KORecoveryPick=pick;state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='snap99CuboneKO'){
        const board=state.sides[side],slot=findSlotByUid(state,side,pending.sourceUid),pick=pending.opts?.[matched.choiceOption],opts=slot?effects.snap99RecoveryOptions(state,board,slot,data.cardById,{excludeReturns:true}):[];
        if(!slot||!pick||!opts.some(o=>pick.uid?o.uid===pick.uid:o.type===pick.type))throw new Error('Cubone Tree KO recovery is no longer legal.');
        slot.snap99KORecoveryPick=pick;state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='snap99CuboneFossil'){
        const board=state.sides[side],slot=findSlotByUid(state,side,pending.sourceUid),opts=slot&&!slot.pl1LostZoneOnKO?effects.snap99RecoveryOptions(state,board,slot,data.cardById,{excludeReturns:true}):[];
        if(!slot||!effects.snap99RecoverSelected(state,board,slot,data.cardById,pending.opts?.[matched.choiceOption],opts))throw new Error('Cubone Tree recovery is no longer legal.');
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';return snap99DiscardFossilResolved(state,side,slot);
      }
      if(pending.special==='sv4pt5MimedSource'||pending.special==='sv4pt5MimedEffects'){
        const origin=pending.originSide,pick=pending.opts?.[matched.choiceOption],source=findSlotByUid(state,origin,pending.sourceUid);
        if(!pick||!source)throw new Error('Mimed Games selection is no longer legal.');
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(pending.special==='sv4pt5MimedEffects')return finishMimedGames(state,origin,{...pending.attackAction,copiedEffectSelection:JSON.stringify(pick)});
        const action={...pending.attackAction,...pick},chosen=data.cardById(pick.choiceCardId)?.attacks?.[pick.choiceAttackIndex];
        state.log.push({type:'copyAttack',side:origin,chosenBy:side,fromCardId:pick.choiceCardId,attack:chosen?.name});
        // A mirror copy would repeat the same mandatory choice indefinitely. End that branch with no effect.
        if(!chosen||chosen.effect?.opponentChooses)return finishDeclaredAttack(state,origin,pending.attackAction);
        const nested=effects.choicesForEffect(chosen.effect,{...effectContext(state,origin,{},source),isAttack:true,attack:chosen,choiceDepth:1});
        if(nested.length>1){
          const targetInfo=x=>{const zone=x.target||x.effectTarget||x.choiceTarget,idx=x.benchIndex??x.effectBenchIndex??x.choiceBenchIndex,enemy=String(zone||'').startsWith('opponent')||!x.target&&String(chosen.effect?.target||'').startsWith('opponent'),board=state.sides[enemy?(origin==='player'?'opponent':'player'):origin],bench=/bench/i.test(zone||''),slot=bench?slotForTarget(board,'bench',idx):/active/i.test(zone||'')?board.active:null;return {label:slot?(enemy?'Opposing ':'Your ')+(bench?'Bench '+(Number(idx)+1):'Active')+' — '+data.cardById(slot.cardId)?.name:null,cardId:slot?.cardId};};
          const labels=nested.map((x,i)=>x.choiceLabel||[x.choiceSkip?'Skip':null,targetInfo(x).label,x.choiceCardId?data.cardById(x.choiceCardId)?.name:null,x.effectEnergyType,x.effectSpecialEnergyUid?'Special Energy':null,x.effectSelection||null].filter(Boolean).join(' · ')||'Option '+(i+1));
          beginEffectChoice(state,origin,source,{kind:'option',side:'self',special:'sv4pt5MimedEffects',opts:nested,options:labels,optionCardIds:nested.map(x=>x.choiceCardId||targetInfo(x).cardId||null),attackAction:action,prompt:'Mimed Games — choose the copied attack’s effect'});return state;
        }
        return finishMimedGames(state,origin,{...action,copiedEffectSelection:JSON.stringify(nested[0]||{})});
      }
      if(pending.special==='auroraNormalPayment'){
        const ss=state.sides[side],pay=ss.hand[matched.choiceHandIndex],energy=ss.hand.find(x=>x.uid===pending.auroraEnergyUid),target=findSlotByUid(state,side,pending.auroraTargetUid);
        if(!pay||!energy||pay.uid===energy.uid||!target||!physicalHandEnergyTargetLegal(state,side,data.cardById(energy.cardId),target))throw new Error('Aurora Energy payment is no longer legal.');
        ss.discard.push(...ss.hand.splice(matched.choiceHandIndex,1));state.log.push({type:'auroraPayment',side,energyUid:energy.uid,paymentUid:pay.uid,cardId:pay.cardId});state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        return attachPhysicalHandEnergy(state,side,{handIndex:ss.hand.indexOf(energy),target:target===ss.active?'active':'bench',benchIndex:target.benchSlot});
      }
      if(pending.special==='swsh7SpiritMask'){
        const board=state.sides[side],ref=board.hand[matched.choiceHandIndex];if(!ref)throw new Error('Choose a card from your hand.');board.hand.splice(matched.choiceHandIndex,1);const c=data.cardById(ref.cardId);if(c?.basicEnergy){const t=c.energyType||c.subtype;board.energyDiscard[t]=Number(board.energyDiscard[t]||0)+1;}else board.discard.push(ref);state.log.push({type:'swsh7SpiritMask',side,cardId:ref.cardId});state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='sv6HandheldFan'){
        const p=findSlotByUid(state,pending.attackerSide,pending.attackerUid),pick=pending.opts?.[matched.choiceOption],dst=state.sides[pending.attackerSide].bench.find(t=>t.uid===pick?.targetUid);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(p&&dst&&p!==dst&&pick){if(pick.uid){effects.movePhysicalSpecial(state,data.cardById,p,dst,pick.uid);}else {effects.neoConsumeBasicUnit(state,p,effects.neoBasicUnits(state,p,data.cardById).find(u=>u.originalType===pick.type),dst);}state.log.push({type:'sv6HandheldFan',side,attackerUid:p.uid,targetUid:dst.uid,energy:pick.uid||pick.type});}
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='swsh6RuggedHelmet'){
        const p=findSlotByUid(state,pending.attackerSide,pending.attackerUid),board=state.sides[pending.attackerSide],pick=pending.opts?.[matched.choiceOption];state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(p&&pick){if(pick.uid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===pick.uid);if(i>=0)board.hand.push(...p.specialEnergy.splice(i,1));}else if(pick.cardId&&effects.neoConsumeBasicUnit(state,p,effects.neoBasicUnits(state,p,data.cardById).find(u=>u.originalType===pick.type))){board.hand.push({uid:'swsh6-helmet-'+state.turnNumber+'-'+p.uid+'-'+board.hand.length,cardId:pick.cardId,zoneGenerated:true});}state.log.push({type:'swsh6RuggedHelmet',side,attackerUid:p.uid,energy:pick.uid||pick.type});}
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='swsh1SnapTrap'){
        const p=findSlotByUid(state,pending.attackerSide,pending.attackerUid),source=findSlotByUid(state,side,pending.sourceUid),pick=pending.opts?.[matched.choiceOption];state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(p&&pick){const target=p===state.sides[pending.attackerSide].active?'opponentActive':'opponentBench';effects.applyEffect({type:'discardEnergyCard',target,amount:1},{...effectContext(state,side,{choiceTarget:p===state.sides[pending.attackerSide].active?'active':'bench',choiceBenchIndex:p.benchSlot,effectEnergyType:pick.type,effectSpecialEnergyUid:pick.uid},source),isAbility:true});}
        if(pending.snap99PsychicDisruption&&p&&pick)state.log.push({type:'snap99PsychicDisruption',side,sourceUid:pending.sourceUid,attackerUid:p.uid,energy:pick.uid||pick.type});
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='ex14SkillCopyHand'){
        const ss=state.sides[side],ref=ss.hand[Number(matched.choiceHandIndex)],card=data.cardById(ref?.cardId);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!ref||!pending.allowedUids.includes(ref.uid)||card?.kind!=='pokemon')return finishDeclaredAttack(state,side,pending.attackAction);
        ss.hand.splice(Number(matched.choiceHandIndex),1);ss.discard.push(ref);state.log.push({type:'skillCopyDiscard',side,cardId:ref.cardId,uid:ref.uid});
        const opts=[],ctx={...effectContext(state,side,{},ss.active),isAttack:true,choiceDepth:1};
        for(const [i,atk] of (card.attacks||[]).entries()){
          const blocked=!card.battleEnabled||!effects.supportsEffect(atk.effect)||atk.effect?.type==='copyAttack'||['sm10HypnoticReign','sm10Sv7Seek','sm10Sv10HaughtyOrder'].includes(atk.effect?.rule)||(atk.gxAttack||/\bGX\b/i.test(atk.name))&&(ss.gxAttackUsed||ss.sm11GxLocked)||atk.vstarPower&&ss.vstarPowerUsed;
          const payable=!blocked&&ctx.canPayCopiedCost(atk),nested=payable?effects.choicesForEffect(atk.effect,{...ctx,attack:atk}):[];
          for(const sub of nested.length?nested:[{}])opts.push({i,sub,payable,label:atk.name+(!payable?' — unavailable / insufficient Energy':sub.choiceLabel?' — '+sub.choiceLabel:'')});
        }
        if(!opts.length)return finishDeclaredAttack(state,side,pending.attackAction);
        beginEffectChoice(state,side,ss.active,{kind:'option',side:'self',options:opts.map(x=>x.label),optionCardIds:opts.map(()=>card.id),opts,copyCardId:card.id,special:'ex14SkillCopyAttack',optional:false,attackAction:{...pending.attackAction,skillCopyUid:ref.uid},prompt:'Skill Copy — choose an attack from '+card.name});return state;
      }
      if(pending.special==='ex16SkillHackHand'){
        const board=state.sides[side],enemy=state.sides[side==='player'?'opponent':'player'],ref=enemy.hand[matched.choiceHandIndex],card=data.cardById(ref?.cardId),source=findSlotByUid(state,side,pending.sourceUid);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!source||!ref||!pending.allowedUids.includes(ref.uid)||!card?.battleEnabled)return finishDeclaredAttack(state,side,pending.attackAction);
        const opts=[],ctx={...effectContext(state,side,{},source),isAttack:true,choiceDepth:1,ignoreUseCosts:false};
        for(const [i,atk] of (card.attacks||[]).entries()){
          if(!effects.supportsEffect(atk.effect)||atk.effect?.type==='copyAttack'||['ex16:97:skillHack','sm10HypnoticReign','sm10Sv7Seek','sm10Sv10HaughtyOrder'].includes(atk.effect?.rule)||(atk.gxAttack||/\bGX\b/i.test(atk.name))&&(board.gxAttackUsed||board.sm11GxLocked)||atk.vstarPower&&board.vstarPowerUsed)continue;
          const nested=effects.choicesForEffect(atk.effect,{...ctx,attack:atk});
          for(const sub of nested.length?nested:[{}]){
            const target=sub.target||sub.choiceTarget||sub.effectTarget,idx=sub.benchIndex??sub.choiceBenchIndex??sub.effectBenchIndex;
            const label=sub.choiceLabel||[target?target+(/bench/i.test(target)&&idx!=null?' '+(Number(idx)+1):''):null,sub.choiceCardId?data.cardById(sub.choiceCardId)?.name:null,sub.effectEnergyType,sub.choiceSkip?'Skip':null,sub.effectSelection].filter(Boolean).join(' · ');
            opts.push({i,sub,label:atk.name+(label?' — '+label:'')});
          }
        }
        if(!opts.length)return finishDeclaredAttack(state,side,pending.attackAction);
        beginEffectChoice(state,side,source,{kind:'option',side:'self',special:'ex16SkillHackAttack',opts,options:opts.map(o=>o.label),optionCardIds:opts.map(()=>card.id),copyCardId:card.id,attackAction:{...pending.attackAction,skillHackUid:ref.uid},prompt:'Skill Hack — choose the copied attack and its payment'});return state;
      }
      if(pending.special==='sm10HypnoticHand'||pending.special==='sm10HypnoticAttack'||pending.special==='sv7SeekAttack'||pending.special==='sv10HaughtyOrderAttack'||pending.special==='ex14SkillCopyAttack'||pending.special==='ex16SkillHackAttack'){
        const ss=state.sides[side],enemy=state.sides[side==='player'?'opponent':'player'];state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(pending.special==='sm10HypnoticHand'){
          if(matched.choiceSkip)return finishDeclaredAttack(state,side,pending.attackAction);
          const ref=enemy.hand[matched.choiceHandIndex],card=data.cardById(ref?.cardId);if(!ref||!pending.allowedUids.includes(ref.uid))return finishDeclaredAttack(state,side,pending.attackAction);
          const opts=[];for(const [i,atk] of (card.attacks||[]).entries()){if(atk.gxAttack||/\bGX\b/i.test(atk.name)||atk.effect?.type==='copyAttack'||atk.effect?.rule==='sm10HypnoticReign')continue;const nested=effects.choicesForEffect(atk.effect,{...effectContext(state,side),isAttack:true,attack:atk});for(const sub of nested.length?nested:[{}])opts.push({i,sub,label:atk.name+(sub.choiceLabel?' — '+sub.choiceLabel:'')});}
          if(!opts.length)return finishDeclaredAttack(state,side,pending.attackAction);
          enemy.discard.push(...enemy.hand.splice(matched.choiceHandIndex,1));knowledgePublicHandRemoval(state,side==='player'?'opponent':'player',matched.choiceHandIndex,ref);beginEffectChoice(state,side,ss.active,{kind:'option',side:'self',options:opts.map(x=>x.label),opts,copyCardId:card.id,special:'sm10HypnoticAttack',attackAction:pending.attackAction});return state;
        }
        if(matched.choiceSkip)return finishDeclaredAttack(state,side,pending.attackAction);
        const opt=pending.opts[matched.choiceOption],copyCardId=opt.cardId||pending.copyCardId,action={...pending.attackAction,choiceCardId:copyCardId,choiceAttackIndex:opt.i,copiedEffectSelection:JSON.stringify(opt.sub)},rule=data.cardById(copyCardId)?.attacks?.[opt.i]?.effect?.rule;
        if(pending.special==='ex16SkillHackAttack'){
          if(!enemy.hand.some(r=>r.uid===action.skillHackUid&&r.cardId===copyCardId))return finishDeclaredAttack(state,side,pending.attackAction);
          const chosen=data.cardById(copyCardId)?.attacks?.[opt.i];
          if(chosen?.gxAttack||/\bGX\b/i.test(chosen?.name||''))state.sm10GXAttack={side,uid:ss.active.uid,turn:state.turnNumber};
        }
        if(pending.special==='ex14SkillCopyAttack'){
          const chosen=data.cardById(copyCardId)?.attacks?.[opt.i];
          action.det1CopiedCostPaid=!!(opt.payable&&chosen&&ss.discard.some(r=>r.uid===action.skillCopyUid&&r.cardId===copyCardId)&&effectContext(state,side,{},ss.active).canPayCopiedCost(chosen)&&!(chosen.vstarPower&&ss.vstarPowerUsed)&&!((chosen.gxAttack||/\bGX\b/i.test(chosen.name))&&(ss.gxAttackUsed||ss.sm11GxLocked)));
          if(!action.det1CopiedCostPaid)return finishDeclaredAttack(state,side,action);
          if(chosen?.gxAttack||/\bGX\b/i.test(chosen?.name||''))state.sm10GXAttack={side,uid:ss.active.uid,turn:state.turnNumber};
        }
        if(['dc1RockStomp','dc1DualBlizzard','sv10LavaBurst' ,'sv10CrescendoWave','sv10ErasureBall','sv8pt5FlashingSpear','sv2Graffiti','sv6SpillTea','czPsyPurge','swsh11ScrapShort','swsh11MaxFrost','swsh11FloeReturn','wpBurningFire','me2InfernoX','swsh9DynamicSpark','swsh7ExtremeFreeze','svpThunderstrikeTail','svpTwoBumpBolt','swsh7SpiralBurst','swsh7MaxBurst','swsh6Tentacles','sv5TricolorPump','sv5CrossBreaker','sv5BellowingThunder','sv4MagmaPurge','swsh6MaxLance','swsh6RepeatedStrike','swsh4FlyingFury','swsh35Whisk','swsh2MaxBeating','sm12FabledFlarebolts','sm10Fireball','sm10RocketSplash','crushBurn','bw10:crushAndBurn','sandyFear','sm75ExplosiveJet','sm8LavaFlow','sm8MindBlown','sm9ElectromagneticBomb'].includes(rule)&&sm7BeforeAttack(state,side,action,rule,0))return state;
        return finishDeclaredAttack(state,side,action);
      }
      if(pending.special==='sm10HypnoPromote'){
        const board=state.sides[pending.victim],index=benchArrayIndex(board,matched.choiceBenchIndex),[incoming]=board.bench.splice(index,1);incoming.benchSlot=null;incoming.movedToActiveTurn=state.turnNumber;board.active=incoming;effects.snap99WaterfallEntry(state,board);state.log.push({type:'promote',side:pending.victim,cardId:incoming.cardId,reason:'Hypnotic Pendulum'});state.pendingChoice=null;state.choiceSide=null;resumeAfterPromotion(state);return state;
      }
      if(pending.special==='sv5HeavyBaton'){
        const src=findSlotByUid(state,side,pending.sourceUid),pick=pending.opts?.[matched.choiceOption],dst=state.sides[side].bench.find(p=>p.uid===pick?.uid);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!matched.choiceSkip&&src&&dst&&effects.neoConsumeBasicUnit(state,src,effects.neoBasicUnits(state,src,data.cardById).find(u=>u.originalType===pick?.type),dst)){state.log.push({type:'sv5HeavyBaton',side,sourceUid:src.uid,targetUid:dst.uid,energyType:pick.type});if(sv5HeavyBatonChoice(state,side,src,pending.left-1,pending.koResume,pending.koCause))return state;}
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='sv151ElectricalGrounding'){
        const src=findSlotByUid(state,side,pending.sourceUid),dst=findSlotByUid(state,side,pending.receiverUid),unit=pending.units?.[matched.choiceOption];
        if(!matched.choiceSkip&&src&&dst){if(unit?.type==='Lightning'){moveTypedBasicChoice(state,src,dst,unit,'Lightning');}else if(unit?.uid){const i=(src.specialEnergy||[]).findIndex(x=>x.uid===unit.uid&&effects.attachedSpecialProvidesType(x,'Lightning',src,data.cardById,state));if(i>=0)effects.movePhysicalSpecial(state,data.cardById,src,dst,unit.uid);}}
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='swsh5DeepSeaKing'){
        const src=findSlotByUid(state,side,pending.sourceUid),dst=findSlotByUid(state,side,pending.receiverUid),unit=pending.units?.[matched.choiceOption];
        if(src&&dst){if(matched.choiceSkip){(src.swsh5DeepSeaSeen||(src.swsh5DeepSeaSeen=[])).push(dst.uid);}else if(unit?.type==='Water'){moveTypedBasicChoice(state,src,dst,unit,'Water');}else if(unit?.uid){const i=(src.specialEnergy||[]).findIndex(x=>x.uid===unit.uid&&effects.attachedSpecialProvidesType(x,'Water',src,data.cardById,state));if(i>=0)effects.movePhysicalSpecial(state,data.cardById,src,dst,unit.uid);}}
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='sm7Grounding'||pending.special==='sm7WishPrize'){
        const ss=state.sides[side];
        if(pending.special==='sm7Grounding'&&!matched.choiceSkip){const src=findSlotByUid(state,side,pending.sourceUid),dst=findSlotByUid(state,side,pending.receiverUid),t=pending.types?.[matched.choiceOption];if(src&&dst)effects.neoConsumeBasicUnit(state,src,effects.neoBasicUnits(state,src,data.cardById).find(u=>u.originalType===t),dst);}
        if(pending.special==='sm7WishPrize'){const ref=state.sm7WishPrize?.ref;delete state.sm7WishPrize;if(ref){const idx=emptyBenchSlots(ss)[0];if(matched.choiceOption===1&&idx!=null&&(ss.prizes.length||ref.cardId==='sv3pt5-113')&&eternalZoneCanPlace(state,side,ref.cardId)){placeOnBench(ss,makePokemonSlot(ref.cardId,ss.turnCount,ref.uid),idx);let bonus=true;if(ref.cardId==='sv3pt5-113'){bonus=effects.coin({...effectContext(state,side,{},ss.active),isAbility:true});state.log.push({type:'coin',side,reason:'Lucky Bonus',heads:bonus,results:[bonus]});}if(bonus&&ss.prizes.length){const queue=state.pendingPrizeClaims||(state.pendingPrizeClaims=[]);const claim=queue.find(x=>x.side===side);if(claim)claim.remaining++;else queue.push({side,remaining:1});}}else ss.hand.push(ref);}}
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='swsh2NaturalDraw'){
        const board=state.sides[side],ref=pending.drawRef;state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(Number(matched.choiceOption)===1){
          if(pending.nugget){board.discard.push(ref);for(let i=0;i<3;i++)drawCard(board);state.log.push({type:'swsh2Nugget',side,cardId:ref.cardId});}
          else {const idx=emptyBenchSlots(board)[0];if(idx==null)throw new Error('Top Entry needs a free Bench slot.');const placed=placeOnBench(board,makePokemonSlot(ref.cardId,board.turnCount,ref.uid),idx);state.log.push({type:'swsh2TopEntry',side,cardId:ref.cardId});triggerAbilities(state,'benched',side,placed,{fromDeck:true});if(pending.emergency){for(let i=0;i<3;i++)drawCard(board);state.log.push({type:'swsh12EmergencyEntry',side,cardId:ref.cardId});}}
          // The intercepted physical card was drawn but never added to hand.
          finishTurnStart(state,side,ref,true,false);
        }else{board.deck.unshift(ref);finishTurnStart(state,side,drawCard(board),true,false);}
        return state;
      }
      if(pending.special==='sm7BeforeAttack'){
        const ss=state.sides[side],opponent=state.sides[side==='player'?'opponent':'player'],rule=pending.rule;let count=pending.count||0;
        if(rule==='bw10:crushAndBurn'){
          if(!matched.choiceSkip){
            const pick=pending.opts?.[matched.choiceOption],p=findSlotByUid(state,side,pick?.slotUid);
            if(p&&pick){
              if(pick.uid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===pick.uid);if(i>=0){const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);count++;}}
              else {const unit=effects.neoBasicUnits(state,p,data.cardById)[pick.unitIndex];if(unit&&unit.type===pick.type&&unit.originalType===pick.originalType&&effects.neoConsumeBasicUnit(state,p,unit)){snap99SequentialPayment(state,side,pending.attackAction,p,unit.originalType,null);count++;}}
            }
          }
          state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
          if(!matched.choiceSkip&&sm7BeforeAttack(state,side,pending.attackAction,rule,count))return state;
          return snap99FinishSequentialPayment(state,side,{...pending.attackAction,sm7SelectedCount:count});
        }
        if(!matched.choiceSkip&&['swsh7SpiralBurst','swsh7MaxBurst'].includes(rule)){const o=pending.opts?.[matched.choiceOption];if(o&&Number(ss.active.energy?.[o.type]||0)>=o.n){ss.active.energy[o.type]-=o.n;effects.snap99DiscardAttachedBasic(state,ss,ss.active,o.type,o.n,data.cardById);count=o.n;}state.pendingChoice=null;state.choiceSide=null;state.phase='battle';return finishDeclaredAttack(state,side,{...pending.attackAction,sm7SelectedCount:count});}
        if(['svpThunderstrikeTail','svpTwoBumpBolt'].includes(rule)){
          const p=attackSource(state,side,pending.attackAction),t=matched.effectEnergyType,typed=rule==='svpTwoBumpBolt';
          if(!matched.choiceSkip&&p&&count<2){
            if(t&&(!typed||t==='Lightning')&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}
            else if(matched.effectSpecialEnergyUid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===matched.effectSpecialEnergyUid&&(!typed||effects.attachedSpecialProvidesType(r,'Lightning',p,data.cardById,state)));if(i>=0){const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);count++;}}
          }
          state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
          if(!matched.choiceSkip&&sm7BeforeAttack(state,side,pending.attackAction,rule,count))return state;
          return snap99FinishSequentialPayment(state,side,{...pending.attackAction,sm7SelectedCount:count});
        }
        if(['dc1RockStomp','dc1DualBlizzard'].includes(rule)){
          const dual=rule==='dc1DualBlizzard',t=dual?'Water':'Fighting',p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex);
          if(!matched.choiceSkip&&p&&(!dual||p===ss.active)){
            if(matched.effectEnergyType===t&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}
            else if(matched.effectSpecialEnergyUid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(r,t,p,data.cardById,state));if(i>=0){const ref=p.specialEnergy[i],provided=specialEnergyProvides(ref,p,state),units=Math.max(1,Number(provided[t]||0),Number(provided.Miracle||0),Number(provided.Rainbow||0));p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);count+=units;}}
          }
          state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
          if(!matched.choiceSkip&&sm7BeforeAttack(state,side,pending.attackAction,rule,count))return state;
          return snap99FinishSequentialPayment(state,side,{...pending.attackAction,sm7SelectedCount:count});
        }
        if(!matched.choiceSkip){if(['sv8pt5FlashingSpear','sv10ErasureBall'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=matched.effectEnergyType;if(count<2&&ss.bench.includes(p)){if(t&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(rule==='sv10ErasureBall'&&matched.effectSpecialEnergyUid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===matched.effectSpecialEnergyUid);if(i>=0){const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);count++;}}}}else if(rule==='sv5TricolorPump'){const ref=ss.hand[matched.choiceHandIndex];if(data.cardById(ref?.cardId)?.kind==='energy'&&count<3){ss.discard.push(...ss.hand.splice(matched.choiceHandIndex,1));count++;}}else if(rule==='sv2Graffiti'){const ref=ss.hand[matched.choiceHandIndex],c=data.cardById(ref?.cardId);if(c?.basicEnergy){const t=c.energyType||c.subtype;ss.discard.push(...ss.hand.splice(matched.choiceHandIndex,1));const types=pending.attackAction.sv2GraffitiTypes||(pending.attackAction.sv2GraffitiTypes=[]);if(!types.includes(t))types.push(t);count=types.length;}}else if(rule==='swsh11ScrapShort'){const i=matched.choiceDiscardIndex,ref=ss.discard[i];if(ref&&data.cardById(ref.cardId)?.trainerType==='Tool'&&effects.effectOperationAllowed({state,side,cardById:data.cardById,isAttack:true},{kind:'takeDiscardCard'})){(ss.lostZone||(ss.lostZone=[])).push(...ss.discard.splice(i,1));count++;}}else if(['swsh11MaxFrost','swsh11FloeReturn'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),returning=rule==='swsh11FloeReturn';if(p&&(returning||p===ss.active)){if(matched.effectEnergyType==='Water'&&Number(p.energy?.Water)>0){p.energy.Water--;if(returning){(ss.energySupply||(ss.energySupply=[])).push('Water');}else snap99SequentialPayment(state,side,pending.attackAction,p,'Water',null);count++;}else if(matched.effectSpecialEnergyUid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(r,'Water',p,data.cardById,state));if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);if(returning)ss.deck.push(ref);else snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}}else if(rule==='swsh6Tentacles'){const ref=ss.hand[matched.choiceHandIndex];if(ref&&data.cardById(ref.cardId)?.rapidStrike){ss.deck.push(...ss.hand.splice(matched.choiceHandIndex,1));state.log.push({type:'revealHand',side,cards:[ref.cardId]});count++;}}else if(['sv6SpillTea','czPsyPurge','wpBurningFire','me2InfernoX','swsh7ExtremeFreeze','swsh9DynamicSpark'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=['wpBurningFire','me2InfernoX'].includes(rule)?'Fire':rule==='sv6SpillTea'?'Grass':rule==='czPsyPurge'?'Psychic':rule==='swsh9DynamicSpark'?'Lightning':'Water';if(p&&matched.effectEnergyType===t&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(p&&matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(x=>x.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(x,t,p,data.cardById,state));if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}else if(['sv5CrossBreaker','sv5BellowingThunder'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=matched.effectEnergyType,metal=rule==='sv5CrossBreaker';if(p&&(!metal||p===ss.active)){if(t&&(!metal||t==='Metal')&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(metal&&matched.effectSpecialEnergyUid){const i=(p.specialEnergy||[]).findIndex(r=>r.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(r,'Metal',p,data.cardById,state));if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}}else if(['sv4MagmaPurge','swsh6MaxLance','swsh6RepeatedStrike'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=matched.effectEnergyType;if(p&&(rule!=='swsh6MaxLance'||p===ss.active)){if(t&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(r=>r.uid===matched.effectSpecialEnergyUid);if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}}else if(rule==='swsh4FlyingFury'){const o=pending.opts?.[matched.choiceOption],p=pokemonOn(ss).find(p=>p.uid===o?.slotUid),list=toolsOf(p),i=list.findIndex(r=>r.uid===o?.uid);if(p&&i>=0){ss.discard.push(...list.splice(i,1));p.tool=list.shift()||null;p.extraTools=list;count++;}}else if(rule==='sv10CrescendoWave'){const p=attackSource(state,side,pending.attackAction),ref=ss.hand[matched.choiceHandIndex],c=data.cardById(ref?.cardId);if(p&&c?.basicEnergy&&c.subtype==='Water'){attachPhysicalHandEnergy(state,side,{handIndex:matched.choiceHandIndex,target:p===ss.active?'active':'bench',benchIndex:p.benchSlot},true);count++;}}else if(['swsh2MaxBeating','sv10LavaBurst'].includes(rule)){const p=ss.active,t=rule==='sv10LavaBurst'?'Fire':'Grass';if(matched.effectEnergyType===t&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(r=>r.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(r,t,p,data.cardById,state));if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}else if(rule==='sm12FabledFlarebolts'){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=matched.effectEnergyType;if(ss.bench.includes(p)&&['Fire','Lightning'].includes(t)&&Number(p.energy?.[t])>0){p.energy[t]--;snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}}else if(rule==='sm10Fireball'){const i=matched.choiceHandIndex,ref=ss.hand[i],c=data.cardById(ref?.cardId);if(c?.basicEnergy&&c.subtype==='Fire'){ss.discard.push(...ss.hand.splice(i,1));count++;}}else if(rule==='sm10RocketSplash'){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex);if(p&&matched.effectEnergyType==='Water'&&Number(p.energy?.Water)>0){p.energy.Water--;ss.deck.push({uid:'sm10-rocket-'+state.turnNumber+'-'+count+'-'+p.uid,cardId:'neo1-111',zoneGenerated:false});count++;}else if(p&&matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(x=>x.uid===matched.effectSpecialEnergyUid&&effects.attachedSpecialProvidesType(x,'Water',p,data.cardById,state));if(i>=0){ss.deck.push(...p.specialEnergy.splice(i,1));count++;}}}else if(rule==='sm9ElectromagneticBomb'){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex);if(p&&ss.bench.includes(p)){if(matched.effectEnergyType==='Lightning'&&p.energy.Lightning>0){p.energy.Lightning--;ss.active.energy.Lightning=Number(ss.active.energy.Lightning||0)+1;count++;}else if(matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(x=>x.uid===matched.effectSpecialEnergyUid);if(i>=0){ss.active.specialEnergy.push(...p.specialEnergy.splice(i,1));count++;}}}}else if(['swsh35Whisk','crushBurn','sm75ExplosiveJet','sm8LavaFlow','sm8MindBlown'].includes(rule)){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex),t=matched.effectEnergyType;if(p&&t&&Number(p.energy?.[t])>0){p.energy[t]--;if(rule==='sm8MindBlown'){const ids={Grass:'neo1-108',Fire:'neo1-107',Water:'neo1-111',Lightning:'neo1-109',Psychic:'neo1-110',Fighting:'neo1-106',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal',Fairy:'sm1-172'};ss.lostZone.push({uid:'sm8-lost-'+state.turnNumber+'-'+ss.lostZone.length,cardId:ids[t],zoneGenerated:true});}else snap99SequentialPayment(state,side,pending.attackAction,p,t,null);count++;}else if(p&&matched.effectSpecialEnergyUid){const i=p.specialEnergy.findIndex(x=>x.uid===matched.effectSpecialEnergyUid);if(i>=0){{const [ref]=p.specialEnergy.splice(i,1);if(rule==='sm8MindBlown')ss.lostZone.push(ref);else snap99SequentialPayment(state,side,pending.attackAction,p,null,ref);};count++;}}}else{const i=matched.choiceDeckIndex,ref=opponent.deck[i];if(ref&&pending.allowedUids.includes(ref.uid)&&data.cardById(ref.cardId)?.kind==='pokemon'){opponent.discard.push(...opponent.deck.splice(i,1));count++;}}}
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!matched.choiceSkip&&sm7BeforeAttack(state,side,pending.attackAction,rule,count,pending.allowedUids))return state;
        if(rule==='swsh6Tentacles'&&count)shuffle(state,ss.deck);if(rule==='sandyFear')shuffle(state,opponent.deck);if(rule==='sm10RocketSplash'&&count)shuffle(state,ss.deck);if(rule==='swsh11FloeReturn'&&count){shuffle(state,ss.deck);shuffle(state,ss.energySupply);ss.nextEnergyType=ss.energySupply[0]||null;}
        return snap99FinishSequentialPayment(state,side,{...pending.attackAction,sm7SelectedCount:count});
      }
      if(pending.special==='swsh7PrizeReaction'){
        const ss=state.sides[side],ref=state.swsh7PrizeReaction?.ref;delete state.swsh7PrizeReaction;state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(ref){let used=false;if(!matched.choiceSkip&&ref.cardId==='swsh7-146'){const pick=ss.deck[matched.choiceDeckIndex],idx=emptyBenchSlots(ss)[0];if(pick&&pending.allowedUids.includes(pick.uid)&&idx!=null&&eternalZoneCanPlace(state,side,pick.cardId)){ss.deck.splice(matched.choiceDeckIndex,1);const placed=placeOnBench(ss,makePokemonSlot(pick.cardId,ss.turnCount,pick.uid),idx);ss.discard.push(ref);shuffle(state,ss.deck);triggerAbilities(state,'benched',side,placed,{fromDeck:true});used=true;}}
          if(!matched.choiceSkip&&ref.cardId==='swsh7-165'){const p=slotForTarget(ss,matched.choiceTarget,matched.choiceBenchIndex);if(p&&pending.allowedUids.includes(p.uid)){p.specialEnergy.push(ref);triggerAbilities(state,'energyAttached',side,p,{energyType:'Colorless',energyCardId:ref.cardId,fromHand:false,fromZone:false,specialEnergy:true});used=true;}}
          if(!used)ss.hand.push(ref);state.log.push({type:'swsh7PrizeReaction',side,cardId:ref.cardId,used});}
        if(state.phase==='effectChoice'){state.pendingChoice.resume='knockout';state.pendingChoice.koResume=pending.koResume;state.pendingChoice.koCause=pending.koCause;return state;}
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='swsh7ToolOverflow'){
        const ss=state.sides[side],p=findSlotByUid(state,side,pending.sourceUid),list=toolsOf(p),i=matched.choiceToolIndex;if(p&&list[i]){const [ref]=list.splice(i,1);state.sides[ref.ownerSide||side].discard.push(ref);p.tool=list.shift()||null;p.extraTools=list;state.log.push({type:'swsh7ToolOverflow',side,cardId:ref.cardId});}state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);if(!paused&&state.phase==='battle'){if(pending.koResume==='endTurn')endTurn(state);else if(pending.koResume==='advanceTurn')advanceTurn(state);else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);}return state;
      }
      if(pending.special==='chooseClassicPrize'){
        const claims=state.pendingPrizeClaims||[],entry=claims[0];
        if(!entry||entry.side!==side||!awardClassicPrize(state,side,matched.choicePrizeIndex,entry.discardInstead))throw new Error('Choose a remaining Prize card.');
        entry.remaining--;
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const paused=resolveKnockOut(state,pending.koResume,pending.koCause);
        if(!paused&&state.phase==='battle'){
          if(pending.koResume==='endTurn')endTurn(state);
          else if(pending.koResume==='advanceTurn')advanceTurn(state);
          else if(pending.koResume==='repeatAttack')finishRepeatAttack(state);
        }
        return state;
      }
      if(pending.special==='skyFieldBenchTrim'){
        discardSkyFieldBench(state,side,matched.choiceBenchIndex);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!reconcileSkyField(state)&&!checkNarrowGymOverflow(state))resolveKnockOut(state,null);
        return state;
      }
      if(pending.special==='narrowGymReturn'){
        narrowGymReturnToHand(state,side,matched.choiceBenchIndex);
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(!checkNarrowGymOverflow(state))resolveKnockOut(state,null);
        return state;
      }
      if(pending.special==='coinReroll'){
        if(Number(matched.choiceOption)===0){restoreState(state,pending.keepState);return state;}
        const snapshot=pending.snapshot,rngAfter=pending.rerollRngState,ownerSide=pending.rerollOwnerSide,scope=pending.rerollScope,actionSide=pending.actionSide,originalAction=pending.originalAction;
        restoreState(state,snapshot);state.rngState=rngAfter;const owner=state.sides[ownerSide];owner.coinRerollUsedTurn=owner.coinRerollUsedTurn||{};owner.coinRerollUsedTurn[scope]=state.turnNumber;
        return applyAction(state,actionSide,originalAction);
      }
      if(pending.special==='pl1PowerSpray'){
        const abilitySide=pending.abilitySide,from=findSlotByUid(state,abilitySide,pending.abilitySourceUid),
          ability=from&&abilitiesFor(data.cardById(from.cardId),from,state)[pending.abilityIndex||0];
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(Number(matched.choiceOption)===1){const index=state.sides[side].hand.findIndex(r=>r.cardId==='pl1-117');
          if(index<0)throw new Error('Power Spray is not in your hand.');
          state.sides[side].discard.push(...state.sides[side].hand.splice(index,1));
          state.log.push({type:'platinumPowerSpray',side,cancelled:ability?.name,from:from?.cardId});return state;}
        if(from&&ability){effects.applyEffect(ability.effect,{...effectContext(state,abilitySide,{type:'ability',target:from===state.sides[abilitySide].active?'active':'bench',benchIndex:from.benchSlot},from),isAbility:true});
          state.log.push({type:'ability',side:abilitySide,cardId:from.cardId,ability:ability.name});
          if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'ability';else resolveKnockOut(state,null);}return state;
      }
      if(pending.special==='pl1InvisibleTentacles'){
        const owner=state.sides[side],index=Number(matched.choiceHandIndex);
        if(!Number.isInteger(index)||!owner.hand[index])throw new Error('Discard one card to attack through Invisible Tentacles.');
        const [ref]=owner.hand.splice(index,1);owner.discard.push(ref);
        state.log.push({type:'platinumInvisibleTentacles',side,discarded:ref.cardId});
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        state.pl1InvisibleTentaclesResolved={side,turn:state.turnNumber};
        return applyAction(state,side,pending.attackAction);
      }
      if(pending.special==='sv7Goad'){
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const switched=matched.choiceTarget==='bench'&&effects.switchPokemon(state.sides[pending.targetSide],matched.choiceBenchIndex,state);
        return finishDeclaredAttack(state,pending.originSide,{...pending.attackAction,sv7GoadResolved:true,sv7GoadSwitched:!!switched});
      }
      if(pending.special==='dp3PoisonRub'){
        // Attacker chooses the optional replacement BEFORE the attack runs.
        // Re-run the already-declared attack against the incoming defender so
        // damage, Weakness, Resistance, reactive Bodies and KO all use it.
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        if(matched.choiceTarget==='bench')effects.switchPokemon(state.sides[pending.targetSide],matched.choiceBenchIndex,state);
        state.dp3PoisonRubResolved={side:pending.originSide,sourceUid:pending.sourceUid,turn:state.turnNumber};
        try{return applyAction(state,pending.originSide,pending.attackAction);}finally{delete state.dp3PoisonRubResolved;}
      }
      if(pending.special==='ex16FlygonShield'){
        const owner=state.sides[pending.originSide],target=findSlotByUid(state,pending.originSide,pending.targetUid);
        if(pending.stage==='count'){
          const n=Math.max(0,Math.min(4,Number(matched.choiceOption)||0,owner.hand.length));
          if(n){state.pendingChoice={...pending,kind:'handCard',stage:'discard',remaining:n,discarded:0};return state;}
        }else if(pending.stage==='discard'){
          const i=Number(matched.choiceHandIndex);if(!owner.hand[i])throw new Error('Choose a card to discard for Psychic Protector.');
          owner.discard.push(...owner.hand.splice(i,1));const remaining=pending.remaining-1;
          if(remaining>0){state.pendingChoice={...pending,remaining,discarded:pending.discarded+1};return state;}
          pending.discarded++;
        }
        if(target)target.ex16FlygonShieldCount=Number(pending.discarded||0);
        state.ex16FlygonPendingAttack={sourceSide:pending.sourceSide,targetUid:pending.targetUid};
        state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
        const result=applyAction(state,pending.sourceSide,pending.attackAction);
        delete state.ex16FlygonPendingAttack;return result;
      }
      const originSide=pending.originSide,source=findSlotByUid(state,originSide,pending.sourceUid)||state.sides[originSide].active;
      const after=(pending.afterEffects||[]).slice(),resume=pending.resume,isAttack=!!pending.isAttack,isAbility=!!pending.isAbility||resume==='ability',koResume=pending.koResume,koCause=pending.koCause;
      state.pendingChoice=null;state.choiceSide=null;state.phase='battle';
      let chosen=matched;
      if(pending.special==='auroraEffectPayment'){
        const board=state.sides[pending.selectionSide||originSide],pay=board.hand[matched.choiceHandIndex];if(!pay||pay.uid===pending.auroraEnergyUid)throw new Error('Invalid Aurora Energy payment.');
        chosen={...pending.auroraOriginalAction,auroraPaymentUid:pay.uid};
      }
      const ctx={...effectContext(state,originSide,{...chosen,trainerRef:pending.trainerRef||null},source),trainerRef:pending.trainerRef||null,isAttack,isAbility,isStadium:resume==='stadiumAction',resolvingChoice:true};
      const continuation=pending.discardContinuation;
      if(continuation){ctx.discardContinuation=continuation;ctx.preventedTargets=new Set(continuation.preventedTargets||[]);ctx.dealtDamage=continuation.dealtDamage;}
      effects.applyEffect(pending.effect,ctx);
      if(state.phase==='effectChoice'){state.pendingChoice.afterEffects=[...(state.pendingChoice.afterEffects||[]),...after];state.pendingChoice.resume=resume||state.pendingChoice.resume;state.pendingChoice.isAttack=isAttack||state.pendingChoice.isAttack;state.pendingChoice.isAbility=isAbility||state.pendingChoice.isAbility;state.pendingChoice.koResume=koResume;state.pendingChoice.koCause=koCause;if(continuation&&!state.pendingChoice.discardContinuation)state.pendingChoice.discardContinuation=continuation;return state;}
      for(let i=0;i<after.length;i++){const afterCtx={...ctx,resolvingChoice:false,...(continuation?{action:continuation.action}: {})};effects.applyEffect(after[i],afterCtx);if(state.phase==='effectChoice'){state.pendingChoice.afterEffects=[...(state.pendingChoice.afterEffects||[]),...after.slice(i+1)];state.pendingChoice.resume=resume||state.pendingChoice.resume;state.pendingChoice.isAttack=isAttack||state.pendingChoice.isAttack;state.pendingChoice.isAbility=isAbility||state.pendingChoice.isAbility;state.pendingChoice.koResume=koResume;state.pendingChoice.koCause=koCause;if(continuation&&!state.pendingChoice.discardContinuation)state.pendingChoice.discardContinuation=continuation;return state;}}
      if(resume==='dp2PowerCancel'){
        const deferred=state.dp2DeferredAbility;delete state.dp2DeferredAbility;
        if(deferred&&!state.dp2PowerCancelled){const actor=state.sides[deferred.side],powerSource=pokemonOn(actor).find(p=>p.uid===deferred.sourceUid),ability=data.cardById(powerSource?.cardId)?.abilities?.[deferred.abilityIndex];
          if(powerSource&&ability){effects.applyEffect(ability.effect,{...effectContext(state,deferred.side,{},powerSource),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume=state.pendingChoice.resume||'ability';return state;}}
        }
        delete state.dp2PowerCancelled;const paused=resolveKnockOut(state,null);if(paused)return state;return state;
      }
      if(resume==='dp2CharityTail'){
        const queued=state.dp2QueuedCharityTail;delete state.dp2QueuedCharityTail;
        if(queued)return applyAction(state,queued.side,queued.attack);
      }
      if(resume==='dp3DigTrapEnd'){
        if(!resolveKnockOut(state,'advanceTurn'))advanceTurn(state);
        return state;
      }
      if(resume==='dp7ContinueEndTurn'){endTurn(state);return state;}
      if(resume==='npArenaCheckup'){finishEndTurnCheckup(state);return state;}
      if(resume==='starPieceCheckup'){
        if(!beginSkyridgeStarPieceChoice(state)&&!resolveKnockOut(state,'advanceTurn'))advanceTurn(state);
        return state;
      }
      if(resume==='knockout'){const paused=resolveKnockOut(state,koResume,koCause);if(paused)return state;if(state.phase==='battle'){if(koResume==='endTurn')endTurn(state);else if(koResume==='advanceTurn')advanceTurn(state);else if(koResume==='repeatAttack')finishRepeatAttack(state);}return state;}
      const attackOwner=(pending.xy3ControlledSupporter&&state.xy3ForcedSupporter?.controllerSide)||originSide;
      if(pending.xy3ControlledSupporter)delete state.xy3ForcedSupporter;
      if(resume==='attack')finalizeAttackResult(state);
      const paused=resolveKnockOut(state,resume==='attack'?'endTurn':null,isAttack?'attack':null);if(paused)return state;
      if(resume==='attack'&&state.phase==='battle'&&(state.snap99DuelEnding||!(state.sides[attackOwner].active?.dp7LinkLightningReady===state.turnNumber)))endTurn(state);
      return state;
    }
    const s = state.sides[side];
    if (matched.type === 'promote'){
      const index=benchArrayIndex(s,matched.benchIndex);
      if(index<0)throw new Error('That Bench slot is empty.');
      const [incoming]=s.bench.splice(index,1);
      const fromBench=Number(incoming.benchSlot);
      incoming.benchSlot=null;
      incoming.movedToActiveTurn=state.turnNumber;
      s.active=incoming;
      effects.snap99LavaEntry(state,s);effects.snap99WaterfallEntry(state,s);
      state.log.push({type:'promote',side,cardId:incoming.cardId,benchIndex:fromBench});
      resumeAfterPromotion(state);
      return state;
    }
    if(matched.type==='setupTicket'||matched.type==='setupFlip'){
      resolveOpeningToss(state,matched.type==='setupTicket');return state;
    }
    if(matched.type==='setupContinue'){state.openingToss.stage='done';if(!state.sides.opponent.active)autoSetup(state,'opponent');return state;}
    if (matched.type === 'setupActive'){
      const [ref] = s.hand.splice(matched.handIndex,1);
      s.active = makePokemonSlot(ref.cardId,0,ref.uid);
      state.log.push({type:'setupActive',side,cardId:ref.cardId,target:'active'});
      return state;
    }
    if (matched.type === 'setupBench'){
      const [ref] = s.hand.splice(matched.handIndex,1);
      placeOnBench(s,makePokemonSlot(ref.cardId,0,ref.uid),matched.benchIndex);
      state.log.push({type:'setupBench',side,cardId:ref.cardId,target:'bench',benchIndex:matched.benchIndex});
      return state;
    }
    if (matched.type === 'setupReady'){
      if (!s.active) throw new Error('Choose an Active Pokémon first.');
      state.phase = 'battle';
      state.setupSide = null;
      if(state.format==='classic'){const a=state.sides.player.active?.cardId==='dp7-48',b=state.sides.opponent.active?.cardId==='dp7-48';
        if(a!==b){state.firstSide=a?'player':'opponent';state.log.push({type:'dp7Overeager',side:state.firstSide});}}
      state.activeSide = state.firstSide;
      state.turnNumber = 1;
      beginTurn(state,state.firstSide);
      return state;
    }
    const foeSide = side === 'player' ? 'opponent' : 'player';
    const foe = state.sides[foeSide];

    if(matched.type==='vUnionBench'){
      const c=data.cardById(matched.cardId),parts=c.vUnionParts.map(id=>s.discard.find(r=>r.cardId===id));
      if(parts.some(r=>!r)||s.vUnionUsed?.includes(c.vUnionGroup)||!emptyBenchSlots(s).includes(matched.benchIndex))throw new Error('V-UNION needs all four distinct pieces in your discard pile and an empty Bench slot.');
      for(const ref of parts)s.discard.splice(s.discard.indexOf(ref),1);
      const placed=makePokemonSlot(c.id,s.turnCount,parts[0].uid);placed.vUnionParts=parts.map(r=>({...r}));
      // One logical Pokémon: the physical pieces are NOT evolution stages.
      (s.vUnionUsed||(s.vUnionUsed=[])).push(c.vUnionGroup);placeOnBench(s,placed,matched.benchIndex);
      state.log.push({type:'vUnionBench',side,cardId:c.id,benchIndex:matched.benchIndex,parts:parts.map(r=>r.cardId)});
      triggerAbilities(state,'benched',side,placed,{fromDiscard:true,vUnion:true});resolveKnockOut(state,null);return state;
    }
    if(matched.type==='legendBench'){
      const first=s.hand[matched.handIndex],second=s.hand[matched.secondHandIndex];
      const pairs={'hgss1-111':'hgss1-112','hgss1-113':'hgss1-114','hgss2-90':'hgss2-91','hgss2-92':'hgss2-93','hgss2-94':'hgss2-95','hgss3-87':'hgss3-88','hgss3-89':'hgss3-90','hgss4-99':'hgss4-100','me55c-99':'me55c-100','hgss4-101':'hgss4-102'};const required=pairs[first?.cardId]||null;
      if(!required||second?.cardId!==required||emptyBenchSlots(s).indexOf(matched.benchIndex)<0)throw new Error('Both matching LEGEND halves must be in hand.');
      for(const i of [matched.handIndex,matched.secondHandIndex].sort((a,b)=>b-a))s.hand.splice(i,1);
      const placed=makePokemonSlot(first.cardId,s.turnCount,first.uid);placed.stack=[first.cardId,second.cardId];placed.legendHalfUids=[first.uid,second.uid];
      placeOnBench(s,placed,matched.benchIndex);state.log.push({type:'legendBench',side,cardId:first.cardId,otherHalf:second.cardId,benchIndex:matched.benchIndex});
      triggerAbilities(state,'benched',side,placed,{fromHand:true,legendPair:true});resolveKnockOut(state,null);return state;
    }
    if (matched.type === 'bench'){
      const [ref] = s.hand.splice(matched.handIndex,1);
      knowledgePublicHandRemoval(state,side,matched.handIndex,ref);
      const placed=placeOnBench(s,makePokemonSlot(ref.cardId,s.turnCount,ref.uid),matched.benchIndex);
      state.log.push({type:'bench',side,cardId:ref.cardId,benchIndex:matched.benchIndex});
      if(state.format==='classic'&&["sv2-71","sv4pt5-137"].includes(ref.cardId))state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Swelling Flash',fromHand:true});
      if(state.format==='classic'&&['me6-88','me6-124'].includes(ref.cardId)){if(s.me6ExcitedDiveUsed?.turn!==state.turnNumber)s.me6ExcitedDiveUsed={turn:state.turnNumber,uids:[]};s.me6ExcitedDiveUsed.uids.push(ref.uid);state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Excited Dive',fromHand:true});}
      if(state.format==='classic'&&ref.cardId==='sv7-101'){
        if(s.sv7EmergencyRotationUsed?.turn!==state.turnNumber)s.sv7EmergencyRotationUsed={turn:state.turnNumber,uids:[]};
        s.sv7EmergencyRotationUsed.uids.push(ref.uid);
        state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Emergency Rotation',fromHand:true});
      }
      if(state.format==='classic'&&['swsh4-3','smp-SM197'].includes(ref.cardId)){
        state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Elusive Master',fromHand:true});
        for(let i=0;i<3;i++)drawCard(s);
      }
      if(state.format==='classic'&&['swsh10-142','swsh12-213'].includes(activeStadium(state,placed)?.cardId)&&data.cardById(placed.cardId)?.kind==='pokemon'&&data.cardById(placed.cardId)?.stage==='Basic'){placed.damage=Number(placed.damage||0)+20;state.log.push({type:'stadiumCounters',side,cardId:placed.cardId,stadium:activeStadium(state,placed).cardId,amount:20});}
      if(state.format==='classic'&&activeStadium(state,placed)?.cardId==='dc1-32'&&data.cardById(placed.cardId)?.stage==='Basic'&&!data.cardById(placed.cardId)?.name?.startsWith("Team Magma's ")){placed.damage=Number(placed.damage||0)+20;state.log.push({type:'stadiumCounters',side,cardId:placed.cardId,stadium:'dc1-32',amount:20});}
      if(state.format==='classic'&&activeStadium(state,placed)?.cardId==='ex4-83'&&data.cardById(placed.cardId)?.stage==='Basic'&&!data.cardById(placed.cardId)?.name?.startsWith("Team Magma's")){placed.damage=Number(placed.damage||0)+10;state.log.push({type:'ex4MagmaHideout',side,cardId:placed.cardId,damage:10});}
      if(activeStadium(state,placed)?.cardId==='SNAPFLORIO-106'&&data.cardById(placed.cardId)?.stage==='Basic'){
        placed.damage=Number(placed.damage||0)+20;
        state.log.push({type:'stadiumDamage',side,cardId:placed.cardId,stadium:'SNAPFLORIO-106',amount:20});
      }
      if(activeStadium(state,placed)?.cardId==='gym2-119'){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Rocket Minefield Gym',heads,results:[heads]});if(!heads)placed.damage=Number(placed.damage||0)+20;}
      if(state.format==='classic'&&data.cardById(placed.cardId)?.stage==='Basic'){
        const otherSide=side==='player'?'opponent':'player';if(Number(state.sides[side].dp7LandShakeUntil||0)>=Number(state.turnNumber)){placed.damage=Number(placed.damage||0)+20;state.log.push({type:'dp7LandShake',side,amount:20,cardId:placed.cardId});}
      }
      triggerAbilities(state,'benched',side,placed,{fromHand:true});triggerAbilities(state,'opponentBenched',foeSide,null,{target:placed,fromHand:true,sourceSide:side});if(state.format==='classic')triggerAbilities(state,'opponentBenched',side,null,{target:placed,fromHand:true,sourceSide:side});
      if(state.format==='classic'&&state.phase==='battle'&&data.cardById(placed.cardId)?.attacks?.some(a=>a.name==='Spore')){
        const sources=pokemonOn(s).filter(p=>(data.cardById(p.cardId)?.reprintOf||p.cardId)==='sm11-14'&&!effects.abilitiesSuppressed(state,side,p,data.cardById));
        if(sources.length)beginEffectChoice(state,side,sources[0],{kind:'option',side:'self',options:['Make opposing Active Asleep and Poisoned','Skip Bursting Spores'],effect:{type:'sm7Rule',rule:'sm11BurstingSpores'},isAbility:true});
      }
      if(['SNAPFLORIO-106','ex4-83','dc1-32','pl1-111','swsh10-142','swsh12-213','me1-127'].includes(activeStadium(state)?.cardId))resolveKnockOut(state,null);
      if(state.format==='classic'&&ref.cardId==='ex8-102'&&state.phase==='battle'){
        beginEffectChoice(state,side,placed,{kind:'option',side:'self',options:['Do not move basic Energy','Move basic Energy to Rayquaza ex'],
          effect:{type:'neoRule',rule:'ex8:power:102',rayUid:placed.uid,step:'offer'},resume:'trainer'});
      }
      // EX FireRed & LeafGreen's Legendary Ascent is optional and triggers
      // only when the Bird is played from hand, never from an automatic search.
      if(state.format==='classic'&&['ex6-114','ex6-115','ex6-116'].includes(ref.cardId)&&state.phase==='battle'){
        const energyType=ref.cardId==='ex6-114'?'Water':ref.cardId==='ex6-115'?'Fire':'Lightning';
        beginEffectChoice(state,side,placed,{kind:'option',side:'self',options:['Keep '+data.cardById(ref.cardId).name+' on the Bench','Switch '+data.cardById(ref.cardId).name+' to Active'],
          effect:{type:'neoRule',rule:'ex6:legendaryAscent',birdUid:placed.uid,energyType},resume:'trainer'});
      }
      return state;
    }
    if (matched.type === 'evolve'){
      const [ref] = s.hand.splice(matched.handIndex,1);
      knowledgePublicHandRemoval(state,side,matched.handIndex,ref);
      const target = slotForTarget(s,matched.target,matched.benchIndex);
      const xy4SpiritLink=state.format==='classic'&&!effects.toolEffectsSuppressed(state,data.cardById,target)&&(
        toolsOf(target).some(t=>effects.usefulToolRecipient(data.cardById(t.cardId),data.cardById(target.cardId))&&effects.spiritLinkEvolution(data.cardById(t.cardId),data.cardById(ref.cardId)))||
        (['xy4-35','xy4-121'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy4-95'))||
        (['xy4-24','xy4-24a','xy4-120'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy4-100'))||
        (['xy5-94','xy5-154'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy5-123'))||
        (['xy5-106','xy5-156'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy5-130'))||
        (['xy5-86','xy5-151','xy7-97'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy5-131'))||
        (['xy5-55','xy5-149','xy7-96'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy5-132'))||
        (['xy6-35','xy6-100'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy6-83'))||
        (['xy6-59','xy6-102'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy6-85'))||
        (['xy6-61','xy6-76','xy6-105','xy7-98'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy6-87'))||
        (['xy7-28','xy7-88'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy7-70'))||
        (['xy7-8','xy7-85'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy7-80'))||
        (['xy7-43','xy7-92'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy7-81'))||
        (['xy8-35','xy8-156'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy8-139'))||
        (['xy8-22','xy8-154'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy8-142'))||
        (['xy8-63','xy8-64','xy8-159','xy8-160'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy8-144'))||
        // XY9 BREAKpoint reuses the same Mega turn-ending exception.
        (['xy9-27','xy9-115'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy9-101'))||
        (['xy9-77','xy9-120'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy9-111'))||
        // XY10 Fates Collide matching Spirit Links reuse the existing Mega turn exemption.
        (['xy10-26','xy10-118'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy10-90'))||
        (['xy10-69','xy10-121'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy10-91'))||
        (ref.cardId==='xy10-85'&&toolsOf(target).some(t=>t.cardId==='xy10-92'))||
        // XY11 Spirit Links keep the exact source/target pairing.
        (['xy11-68','xy11-109'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy11-106'))||
        (['xy11-79','xy11-112'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy11-101'))||
        // XY12 Evolutions: matching physical Spirit Links only.
        (['xy12-2','xy12-100'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy12-89'))||
        (['xy12-13','xy12-101'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy12-75'))||
        (['xy12-22','xy12-102'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy12-73'))||
        (ref.cardId==='xy12-27'&&toolsOf(target).some(t=>t.cardId==='xy12-86'))||
        (['xy12-65','xy12-105'].includes(ref.cardId)&&toolsOf(target).some(t=>t.cardId==='xy12-81')));
      const xy10Kinesis=['xy10-26','xy10-118'].includes(ref.cardId)&&
        ['xy10-25','xy10-117','xy10-125'].includes(target.cardId)&&
        !effects.abilitiesSuppressed(state,side,target,data.cardById);
      const dp2SlakothWasAsleep=target.cardId==='dp2-99'&&!!target.conditions?.sleep;
      if(state.format==='classic'&&data.cardById(target.cardId)?.name==='Eevee-GX'&&effects.evolutionRule(state,side,target,'evolutionAsName',data.cardById)?.name==='Eevee'&&!effects.healingIsBlocked(state,target,data.cardById)){const healed=Number(target.damage||0);target.damage=0;state.log.push({type:'ability',side,cardId:target.cardId,ability:'Ascension DNA',healed});}
      target.cardId = ref.cardId;
      target.stack.push(ref.cardId);
      if(ref.cardId==='dp2-68')target.dp2EvolvedFromSleep=dp2SlakothWasAsleep;
      const levelUp=!!data.cardById(ref.cardId)?.isLevelX;
      // LV.X is a level-up of the SAME Pokémon, not an evolution. Preserve
      // current Special Conditions, delayed effects, attack restrictions,
      // damage, and attachments. Normal evolutions still clear them.
      // θ Max is an Ancient Trait, NOT an Ability: evolving into this print
      // heals its inherited damage even while the Pokémon's Abilities are off.
      // Respect genuine healing prevention (such as a healing-blocking attack).
      if(!levelUp&&state.format==='classic'&&data.cardById(ref.cardId)?.ancientTrait?.name==='θ Max'&&
         !effects.healingIsBlocked(state,target,data.cardById)){
        const healed=Number(target.damage||0);
        target.damage=0;
        state.log.push({type:'xy7ThetaMax',side,targetUid:target.uid,cardId:ref.cardId,healed});
      }
      if(!levelUp){
        const keepPoison=!!target.conditions?.poison&&[foeSide].some(opp=>[state.sides[opp].active,...state.sides[opp].bench].some(p=>['sv1-127','dp2-36','sm9-63'].includes(p?.cardId)&&!effects.abilitiesSuppressed(state,opp,p,data.cardById)));
        const poison=keepPoison?target.conditions.poison:null,burn=activeStadium(state,target)?.cardId==='ex12-74'||[side==='player'?'opponent':'player'].some(w=>pokemonOn(state.sides[w]).some(p=>['dp7-97','dpp-DP31'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,w,p,data.cardById)))?target.conditions?.burn:null;
        const keepSM4=activeStadium(state,target)?.cardId==='sm4-99'?{...(target.conditions||{})}:null;
        effects.clearTemporaryEffects(state,target,true);if(keepSM4)target.conditions={...keepSM4};if(poison)target.conditions.poison=poison;if(burn)target.conditions.burn=burn;
      }
      target.playedOnSideTurn=s.turnCount;target.evolvedOnTurn=state.turnNumber;
      state.log.push({type:levelUp?'levelUp':'evolve',side,cardId:ref.cardId,target:matched.target,benchIndex:matched.benchIndex});
      // Leveling up is not evolving, and must not retrigger evolve-from-hand Powers.
      if(!levelUp)triggerAbilities(state,'evolved',side,target,{fromHand:true});
      if(xy10Kinesis)effects.applyEffect({type:'xy10Final',rule:'kinesis'},{...effectContext(state,side,{},target),isAbility:true,eventData:{fromHand:true}});
      if(state.format==='classic'&&ref.cardId==='xy1-95'&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        for(const p of pokemonOn(s)){
          const en=effectiveEnergy(state,side,p);
          if(Number(en.Fairy||0)>0||Number(en.Miracle||0)>0)p.conditions={};
        }
      }
      if(levelUp)triggerAbilities(state,'levelUp',side,target,{fromHand:true});
      if(levelUp&&['dp2-122','dpp-DP12'].includes(ref.cardId)&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        beginEffectChoice(state,side,target,{kind:'option',side:'self',options:['Decline Stance','Use Stance to prevent the next attack'],effect:{type:'neoRule',rule:'dp2:122:stance',stage:'offer'},resume:'trainer'});
      }
      if(state.format==='classic'&&ref.cardId==='ex5-12'&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){
        for(const w of ['player','opponent'])for(const slot of pokemonOn(state.sides[w]))if(!data.cardById(slot.cardId)?.pokemonEx&&!effects.healingIsBlocked(state,slot,data.cardById))slot.damage=0;
        state.log.push({type:'ex5HealingShower',side});
      }
      if(state.format==='classic'&&ref.cardId==='ex3-18'&&!effects.abilitiesSuppressed(state,side,target,data.cardById)){effects.applyEffect({type:'neoRule',rule:'ex3:looseShell'},effectContext(state,side,matched,target));if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'trainer';}

      resolveKnockOut(state,null);
      // XY printed Mega Evolution rule: when a Pokemon becomes a Mega,
      // the active player's turn ends immediately. Never allow a Mega to
      // evolve and attack in the same turn; no speculative permanent lock.
      if(state.format==='classic'&&data.cardById(ref.cardId)?.megaEvolution&&!data.cardById(ref.cardId)?.megaEvolutionEx&&!xy4SpiritLink){
        state.log.push({type:'megaEvolutionEndTurn',side,cardId:ref.cardId});
        if(state.phase==='battle')endTurn(state);
      }
      return state;
    }
    if(matched.type==='snap99ZipHand'){
      const [ref]=s.hand.splice(matched.handIndex,1),old=s.active;
      effects.applyEffect({type:'returnToHand',target:'self',returnBasicEnergy:true},{...effectContext(state,side,{},old),isAbility:true});
      if(s.active){s.hand.splice(matched.handIndex,0,ref);return state;}
      (s.sharedAbilityUsed||(s.sharedAbilityUsed={})).snap99ZipUp=s.turnCount;s.active=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);s.active.movedToActiveTurn=state.turnNumber;effects.snap99LavaEntry(state,s);
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Zip Up',fromHand:true});resolveKnockOut(state,null);return state;
    }
    if(matched.type==='swsh8Pitch'){
      const [ref]=s.hand.splice(matched.handIndex,1);s.deck.push(ref);
      const journal=knowledgeActions.get(state);if(journal){journal.audited=true;knowledgePublicHandRemoval(state,side,matched.handIndex,ref);const v=journal.sides[side];v.deck.push(ref);knowledgeEvent(journal,v,'pitchBottom',{cards:[ref.cardId]});}
      s.swsh8PitchTurn=state.turnNumber;state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Pitch a Pyukumuku',fromHand:true,cards:[ref.cardId]});effectContext(state,side,{}).drawCard(s);return state;
    }
    if(matched.type==='sm7FallingStar'){
      const [ref]=s.hand.splice(matched.handIndex,1),old=s.active,idx=emptyBenchSlots(s)[0];
      effects.clearTemporaryEffects(state,old);placeOnBench(s,old,idx);s.active=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);s.active.movedToActiveTurn=state.turnNumber;effects.spikemuthSwitch(state,s,old);
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Falling Star',fromHand:true});resolveKnockOut(state,null);return state;
    }
    if(matched.type==='bw7Busybody'){
      const [ref]=s.hand.splice(matched.handIndex,1);if(!ref||ref.cardId!=='bw7-126')throw new Error('Audino left the hand.');
      s.discard.push(ref);if(s.active){s.active.damage=Math.max(0,Number(s.active.damage||0)-effects.legendaryHealAmount(state,s.active,data.cardById,(10)));
        const statuses=['poison','burn','sleep','paralysis','confusion'].filter(key=>s.active.conditions?.[key]);
        if(statuses.length===1)delete s.active.conditions[statuses[0]];
        if(statuses.length>1)beginEffectChoice(state,side,s.active,{kind:'option',side:'self',options:statuses.map(status=>'Remove '+status),effect:{type:'neoRule',rule:'bw7:busybodyCondition',statuses},resume:'ability'});
      }
      state.log.push({type:'ability',side,cardId:'bw7-126',ability:'Busybody',fromHand:true});if(state.phase!=='effectChoice')resolveKnockOut(state,null);return state;
    }
    if (matched.type === 'trainer'){
      playTrainer(state,side,matched);
      return state;
    }
    if(matched.type==='swsh10GrantRecover'){
      effects.applyEffect({type:'sm7Rule',rule:'swsh10GrantRecover',grantUid:matched.sourceUid},effectContext(state,side,{},s.active));if(state.phase==='effectChoice')state.pendingChoice.resume='trainer';return state;
    }
    if(matched.type==='bw10DiscardAbility'){
      const index=(s.discard||[]).findIndex(ref=>ref.uid===matched.sourceUid&&ref.cardId===matched.cardId);
      if(index<0||!['bw10-3','bw10-27','bw10-53','bw10-102','bw9-4'].includes(matched.cardId))
        throw new Error('BW10 discard Ability source is no longer available');
      s.bw10DiscardAbilityUsed=s.bw10DiscardAbilityUsed||{};
      if(s.bw10DiscardAbilityUsed[matched.sourceUid]===Number(s.turnCount))
        throw new Error('BW10 discard Ability already used this turn');
      const propagation=['bw9-4','bw10-102'].includes(matched.cardId);
      if(!effects.effectOperationAllowed({state,side,cardById:data.cardById,isAbility:true},{kind:'takeDiscardCard'}))throw new Error('Discard recovery is protected');
      if(propagation&&s.hand.length>=Number(s.handLimit||8))throw new Error('Hand is full');
      const [ref]=s.discard.splice(index,1);
      // deck[0] is the next draw. Prehistoric Call places the Restored
      // Pokémon on the *bottom*, while Propagation returns Exeggcute to hand.
      if(propagation)s.hand.push(ref);else {
        s.deck.push(ref);
        // Explicit public movement: the discarded physical card is known, not
        // any other card in the hidden deck. Verify journal order at commit.
        const journal=knowledgeActions.get(state);
        if(journal){journal.audited=true;const v=journal.sides[side];v.deck.push(ref);knowledgeEvent(journal,v,'returnBottom',{cards:[ref.cardId],usedOnTurn:Number(s.turnCount)});}
      }
      s.bw10DiscardAbilityUsed[ref.uid]=Number(s.turnCount);
      state.log.push({type:'ability',side,cardId:ref.cardId,
        ability:propagation?'Propagation':'Prehistoric Call',fromDiscard:true});
      return state;
    }
    if(matched.type==='abilityDiscard'&&['swsh12-140','swsh12-187'].includes(matched.cardId)){
      const i=s.discard.findIndex(r=>r.uid===matched.sourceUid&&r.cardId===matched.cardId),[ref]=s.discard.splice(i,1),p=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);
      placeOnBench(s,p,emptyBenchSlots(s)[0]);(s.swsh12RevivingUsed||(s.swsh12RevivingUsed={}))[ref.uid]=s.turnCount;
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Reviving Flame',fromDiscard:true});
      effects.applyEffect({type:'sm7Rule',rule:'swsh12RevivingFlame',left:4},{...effectContext(state,side,{},p),isAbility:true});
      if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}return state;
    }
    if(matched.type==='abilityDiscard'&&(data.cardById(matched.cardId)?.reprintOf||matched.cardId)==='swsh11-66'){
      const i=s.discard.findIndex(r=>r.uid===matched.sourceUid&&r.cardId===matched.cardId),[ref]=s.discard.splice(i,1),p=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);p.damage=30;placeOnBench(s,p,emptyBenchSlots(s)[0]);(s.swsh11GateUsed||(s.swsh11GateUsed={}))[ref.uid]=s.turnCount;state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Netherworld Gate',fromDiscard:true});triggerAbilities(state,'benched',side,p,{fromDiscard:true});if(state.phase!=='effectChoice')resolveKnockOut(state,null);return state;
    }
    if(matched.type==='abilityDiscard'&&matched.cardId==='swsh9-37'){
      const i=s.discard.findIndex(r=>r.uid===matched.sourceUid&&r.cardId===matched.cardId),[ref]=s.discard.splice(i,1);const p=placeOnBench(s,makePokemonSlot(ref.cardId,s.turnCount,ref.uid),emptyBenchSlots(s)[0]);
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Emergency Surfacing',fromDiscard:true});for(let j=0;j<3;j++)effectContext(state,side,{}).drawCard(s);return state;
    }
    if(matched.type==='abilityDiscard'&&['sm8-97','smp-SM151'].includes(matched.cardId)){
      const i=s.discard.findIndex(r=>r.uid===matched.sourceUid),ref=s.discard.splice(i,1)[0],p=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);placeOnBench(s,p,emptyBenchSlots(s)[0]);(s.sm8DoorUsed||(s.sm8DoorUsed={}))[ref.uid]=s.turnCount;
      if(foe.bench.length)beginEffectChoice(state,side,p,{kind:'pokemon',side:'self',selectionSide:foeSide,includeActive:false,effect:{type:'sm7Rule',rule:'sm8DistortionDoor',left:2,used:[]},resume:'trainer'});return state;
    }
    if(matched.type==='sm11ElectricSwamp'){
      const ref=s.hand.splice(matched.handIndex,1)[0],placed=placeOnBench(s,makePokemonSlot(ref.cardId,s.turnCount,ref.uid),emptyBenchSlots(s)[0]);
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Electric Swamp',fromHand:true});
      effects.applyEffect({type:'sm7Rule',rule:'sm11ElectricSwamp'},{...effectContext(state,side,{},placed),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}return state;
    }
    if(matched.type==='sm8HandAbility'){
      const ref=s.hand.splice(matched.handIndex,1)[0];s.lostZone.push(ref);const top=foe.deck[0];state.log.push({type:'inspectTop',side,cards:[top.cardId],privateTo:side});if(data.cardById(top.cardId)?.trainerType==='Supporter')beginEffectChoice(state,side,s.active,{kind:'option',side:'self',options:['Leave on deck','Put '+data.cardById(top.cardId).name+' in Lost Zone'],effect:{type:'sm7Rule',rule:'sm8MountainPass',uid:top.uid},resume:'trainer'});return state;
    }
    if(matched.type==='abilityDiscard'&&['sm3-88','sm3-88a','sm3-139','sm3-158','sma-SV70'].includes(matched.cardId)){
      // The card itself must be present and the Bench must have a free slot.
      const at=s.discard.findIndex(r=>r.uid===matched.sourceUid&&r.cardId===matched.cardId);
      if(at<0||s.bench.length>=Number(s.benchLimit||3))throw new Error('Darkrai-GX Restoration is no longer legal.');
      s.sm3RestorationUsed=s.sm3RestorationUsed||{};
      if(s.sm3RestorationUsed[matched.sourceUid]===s.turnCount)throw new Error('Restoration already used this turn.');
      const [ref]=s.discard.splice(at,1),newSlot=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);
      const atBench=emptyBenchSlots(s)[0];placeOnBench(s,newSlot,atBench);
      s.sm3RestorationUsed[matched.sourceUid]=s.turnCount;
      // Energy is taken from an actual discard source, never created from the
      // fresh Zone. Physical Basic Darkness cards are preferred if present.
      const actual=s.discard.findIndex(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&(c.energyType||c.subtype)==='Darkness';});
      if(actual>=0)s.discard.splice(actual,1);
      else if(Number(s.energyDiscard?.Darkness||0)>0)s.energyDiscard.Darkness--;
      else {state.log.push({type:'sm3Restoration',side,cardId:ref.cardId,energyAttached:0});triggerAbilities(state,'benched',side,newSlot,{fromDiscard:true});return state;}
      newSlot.energy.Darkness=1;
      state.log.push({type:'sm3Restoration',side,cardId:ref.cardId,energyAttached:1,targetUid:newSlot.uid});
      triggerAbilities(state,'benched',side,newSlot,{fromDiscard:true});
      return state;
    }
    if(matched.type==='abilityDiscard'){
      const ref=s.discard.find(x=>x.uid===matched.sourceUid&&x.cardId===matched.cardId);
      const card=data.cardById(ref?.cardId),ability=card?.abilities?.find(a=>a.name==='Rebirth');
      if(!ref||!ability)throw new Error('Rebirth source has left the discard pile');
      s.bw6RebirthUsed=s.bw6RebirthUsed||{};s.bw6RebirthUsed[ref.uid]=s.turnCount;
      const source=makePokemonSlot(ref.cardId,s.turnCount,ref.uid);
      effects.applyEffect({...ability.effect,sourceUid:ref.uid},{...effectContext(state,side,matched,source),isAbility:true});
      if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'ability';
      state.log.push({type:'ability',side,cardId:ref.cardId,ability:'Rebirth',fromDiscard:true});
      if(state.phase!=='effectChoice')resolveKnockOut(state,null);
      return state;
    }
    if (matched.type === 'ability'){
      const source=slotForTarget(s,matched.target,matched.benchIndex),ability=abilitiesFor(data.cardById(source.cardId),source,state)[matched.abilityIndex||0];
      s.abilityUsed=s.abilityUsed||{};if(ability.oncePerTurn!==false){s.abilityUsed[source.uid+':'+(matched.abilityIndex||0)]=s.turnCount;s.abilityUsed[source.uid+':name:'+ability.name]=s.turnCount;}
      if(ability.name==='Blinking Lights'&&source.cardId==='sm12-72')source.sm12InspectedTop=foe.deck[0]?.uid;
      if(ability.name==='Nurse Call')s.pl1NurseCallUsedTurn=s.turnCount;
      if(source.cardId==='ex5-16')s.ex5HealDanceUsedTurn=state.turnNumber;
      if(['ex5-23','ex5-25','ex5-26','ex5-30'].includes(source.cardId))s.ex5TemperamentalWeatherTurn=s.turnCount;
      if(ability.lentalSharedOnce==='scavenge')s.lentalScavengeUsedTurn=s.turnCount;
      if(ability.name==='Duplicate')(s.sharedAbilityUsed||(s.sharedAbilityUsed={})).duplicate=s.turnCount;
      if(ability.sharedOncePerTurn)(s.sharedAbilityUsed||(s.sharedAbilityUsed={}))[ability.sharedOncePerTurn]=s.turnCount;
      if(ability.vstarPower)s.vstarPowerUsed=true;
      if(state.format==='classic'&&ability.printedPowerType==='power'&&
         pokemonOn(foe).filter(p=>data.cardById(p.cardId)?.isPokemonSP).length>=3&&
         foe.hand.some(r=>r.cardId==='pl1-117')){
        beginEffectChoice(state,foeSide,foe.active,{kind:'option',side:'self',
          options:['Allow '+ability.name,'Play Power Spray to cancel '+ability.name],
          special:'pl1PowerSpray',abilitySide:side,abilitySourceUid:source.uid,abilityIndex:matched.abilityIndex||0});
        state.log.push({type:'platinumPowerSprayOffered',side:foeSide,sourceUid:source.uid});return state;
      }
      if(state.format==='classic'){
        const blocker=pokemonOn(foe).find(p=>p.cardId==='dp2-2'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById)&&
          !p.conditions?.sleep&&!p.conditions?.paralysis&&!p.conditions?.confusion&&foe.hand.length>=2&&Number(p.dp2PowerCancelUsedTurn)!==state.turnNumber);
        if(blocker&&ability.printedPowerType==='power'){
          state.dp2DeferredAbility={side,sourceUid:source.uid,abilityIndex:matched.abilityIndex||0};
          state.dp2PowerCancelled=false;
          beginEffectChoice(state,foeSide,blocker,{kind:'option',side:'self',options:['Allow '+ability.name,'Discard 2 cards to cancel '+ability.name],
            effect:{type:'neoRule',rule:'dp2:2:powerCancel',stage:'offer'},resume:'dp2PowerCancel'});
          state.log.push({type:'ability',side,cardId:source.cardId,ability:ability.name,cancelOffered:true});return state;
        }
      }
      effects.applyEffect(ability.effect,{...effectContext(state,side,matched,source),isAbility:true});
      if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'ability';
      state.log.push({type:'ability',side,cardId:source.cardId,ability:ability.name,target:matched.effectTarget,benchIndex:matched.effectBenchIndex});
      ex14DarkEyes(state,side,source,ability);
      // Primal Claw responds after a real Poké-Power action, not after
      // merely inspecting a Power or using a passive Poké-Body.
      if(state.format==='classic'&&ability.printedPowerType==='power')
        triggerAbilities(state,'opponentPower',foeSide,null,{source,sourceSide:side});
      if(state.phase!=='effectChoice')resolveKnockOut(state,null);
      return state;
    }
    if(matched.type==='stadiumAction'&&matched.snap99Second){const st=state.snap99SecondStadium;if(!st||effects.snap99SignNumber(st)!==2||!effects.snap99HasSign(state,2,null,data.cardById))throw new Error('No second Stadium action.');(s.snap99StadiumUsed||(s.snap99StadiumUsed={}))['SNAP99-sign-2']=state.turnNumber;effects.applyEffect({type:'snap99Pinsir'},{...effectContext(state,side,matched),isStadium:true});resolveKnockOut(state,null);state.log.push({type:'stadiumAction',side,cardId:st.cardId});return state;}
    if(matched.type==='stadiumAction'){const stadium=data.cardById(activeStadium(state)?.cardId),effect=stadium?.effect?.type==='stadiumAction'?stadium.effect.effect:null;if(!effect||!effects.newMoonAllowsStadiumAction(state,side,data.cardById))throw new Error('No Stadium action is available.');s.stadiumActionUsedTurn=state.turnNumber;s.stadiumActionUsedUid=state.stadium.uid;if(stadium.id.startsWith('SNAP99-'))(s.snap99StadiumUsed||(s.snap99StadiumUsed={}))[stadium.reprintOf||stadium.id]=state.turnNumber;const beforeHeal=stadium.effect.endTurnIfHealed?pokemonOn(s).map(p=>[p,Number(p.damage||0)]):[];effects.applyEffect(effect,{...effectContext(state,side,matched),isStadium:true});const healed=beforeHeal.some(([p,before])=>Number(p.damage||0)<before);if(state.phase==='effectChoice')state.pendingChoice.resume=state.pendingChoice.resume||'stadiumAction';else resolveKnockOut(state,null);state.log.push({type:'stadiumAction',side,cardId:stadium.id});if(healed&&state.phase==='battle'&&state.activeSide===side)endTurn(state);return state;}
    if (matched.type === 'attachSpecial'){
      const ref=s.hand[matched.handIndex];if(ref?.cardId==='swsh1-186'){
        const target=slotForTarget(s,matched.target,matched.benchIndex);beginEffectChoice(state,side,target,{kind:'handCard',side:'self',excludeUids:[ref.uid],special:'auroraNormalPayment',prompt:'Discard another card to attach Aurora Energy',auroraEnergyUid:ref.uid,auroraTargetUid:target.uid});return state;
      }return attachPhysicalHandEnergy(state,side,matched);
    }
    if (matched.type === 'attach'){
      const target = slotForTarget(s,matched.target,matched.benchIndex);
      const type = s.energyType;
      target.energy[type] = Number(target.energy[type] || 0) + 1;
      s.energyUsed = true;
      if(state.format==='classic'&&type==='Fairy'&&pokemonOn(s).some(p=>p.cardId==='xy1-95'&&
        !effects.abilitiesSuppressed(state,side,p,data.cardById)))target.conditions={};
      state.log.push({type:'attach',side,target:matched.target,benchIndex:matched.benchIndex,cardId:target.cardId,energyType:type});triggerAbilities(state,'energyAttached',side,target,{energyType:type,fromZone:true,normalZoneAttachment:true});triggerAbilities(state,'opponentEnergyAttached',side==='player'?'opponent':'player',null,{target,energyType:type,fromZone:true,sourceSide:side});
      offerExpeditionHarvestBounty(state,side,target);if(state.phase!=='effectChoice')resolveKnockOut(state,null);
      return state;
    }
    if(matched.type==='discardFossil'){
      const slot=slotForTarget(s,matched.target,matched.benchIndex);
      if(!slot||(!['ex16-84','ex16-85','ex16-86','dp2-116','dp2-117','dp5-84','dp5-89','dp5-91','dp6-138','dp6-139'].includes(slot.cardId)&&data.cardById(slot.cardId)?.effect?.type!=='playFossil'))throw new Error('This card is not a Fossil.');
      const opts=slot.pl1LostZoneOnKO?[]:effects.snap99RecoveryOptions(state,s,slot,data.cardById,{excludeReturns:true});
      if(opts.length>1){beginEffectChoice(state,side,slot,{kind:'option',side:'self',special:'snap99CuboneFossil',opts,options:opts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand'});return state;}
      return snap99DiscardFossilResolved(state,side,slot);
    }
    if (matched.type === 'retreat'){
      if(action.manualPayment===true&&!manualRetreat){
        const snapshot=retreatManualSnapshot(state,side,matched);
        if(snapshot?.cost>0&&retreatCanComplete(snapshot.cards,[],snapshot.cost)){retreatManualChoice(state,side,matched,snapshot);return state;}
      }
      const foeSide=side==='player'?'opponent':'player';
      if(state.format==='classic'&&pokemonOn(foe).some(p=>(data.cardById(p.cardId)?.reprintOf||p.cardId)==='me4-68'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))){
        const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Slimy Sliding',heads,results:[heads]});
        if(!heads){state.log.push({type:'retreatFailed',side,reason:'Slimy Sliding'});return state;}
      }
      if(state.format==='classic'&&activeStadium(state,s.active)?.cardId==='ecard3-132'){
        const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Skyridge Mirage Stadium',heads,results:[heads]});
        if(!heads){s.skyridgeMirageFailedTurn=state.turnNumber;state.log.push({type:'retreatFailed',side,reason:'Mirage Stadium'});return state;}
      }
      if(state.format==='classic'&&effects.activeSpecialEnergy(state,s.active,data.cardById).some(ref=>ref.cardId==='ex10-98'))return state;
    const chase=state.format==='classic'&&foe.active?.cardId==='neo4-57'&&!foe.active.conditions?.sleep&&!foe.active.conditions?.paralysis&&!foe.active.conditions?.confusion&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById);
      if(chase){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Neo Destiny Unown Chase',heads,results:[heads]});if(heads){s.active.damage=Number(s.active.damage||0)+10;if(resolveKnockOut(state,null,'effect'))return state;if(!s.active)return state;}}
      if(state.format==='classic'&&s.active?.neoPursuit&&state.turnNumber<=s.active.neoPursuit.until){
        const source=state.sides[foeSide].active;
        if(source?.uid===s.active.neoPursuit.sourceUid){s.active.damage=Number(s.active.damage||0)+10;state.log.push({type:'retaliate',side:foeSide,reason:'Neo Discovery Pursuit',amount:10});
          if(resolveKnockOut(state,null,'effect'))return state;if(!s.active)return state;
        }
      }
      const balloon=state.format==='classic'?activeToolsOf(state,s.active).find(ref=>['neo3-60','ex3-82','ex8-84'].includes(ref.cardId)):null;
      const cost=balloon?0:retreatCost(state,side);
      const paid=manualRetreat?(manualRetreat.snapshot.sourceUid===s.active.uid&&manualRetreat.snapshot.cost===cost?retreatSelectedPayment(state,side,s.active,manualRetreat.snapshot,manualRetreat.keys):null):spendRetreatEnergy(state,side,s.active,cost);
      if (!paid) throw new Error('Not enough Energy to retreat.');
      const pouch=state.format==='classic'&&activeToolsOf(state,s.active).some(r=>r.cardId==='sm4-92');
      const opts=snap99RetreatRecoveryOptions(state,side,paid,pouch);
      if(opts.length>1){beginEffectChoice(state,side,s.active,{kind:'option',side:'self',special:'snap99CuboneRetreat',opts,options:opts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand',retreatAction:matched,retreatPaid:paid,retreatBalloon:balloon,retreatPouch:pouch});return state;}
      return snap99CompleteRetreat(state,side,matched,paid,balloon,pouch,null);
    }
    if (matched.type === 'attack'){
      const attacker=attackSource(state,side,matched);
      if(state.format==='classic'&&!(state.pl1InvisibleTentaclesResolved?.side===side&&state.pl1InvisibleTentaclesResolved?.turn===state.turnNumber)&&
         pokemonOn(foe).some(p=>(p.cardId==='pl1-124'||abilitiesFor(data.cardById(p.cardId),p,state).some(a=>a.effect?.rule==='dpp:invisibleTentacles'))&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))){
        if(!s.hand.length){state.log.push({type:'attackFailed',side,reason:'Invisible Tentacles: no hand card to discard'});return state;}
        beginEffectChoice(state,side,attacker,{kind:'handCard',side:'self',
          special:'pl1InvisibleTentacles',attackAction:{...matched},
          prompt:'Invisible Tentacles — discard one hand card to attack'});return state;
      }
      if(state.format==='classic'&&activeStadium(state)?.cardId==='SNAPFOUNJA-082'&&foe.active&&data.cardById(foe.active.cardId)?.types?.some(t=>t==='Water'||t==='Fighting')){const results=[flipTurnCoin(state,side),flipTurnCoin(state,side)];state.log.push({type:'coin',side,reason:'Muddy Pond',heads:results.filter(Boolean).length,results});if(results.every(x=>!x)){state.log.push({type:'attackFailed',side,reason:'Muddy Pond'});endTurn(state);return state;}}
      const attackerCard=data.cardById(attacker.cardId),attackSourceCard=data.cardById(matched.attackCardId||attacker.cardId),attack=attackSourceCard.attacks[matched.attackIndex];
      if(state.format==='classic'&&attacker.cardId==='dp3-34'&&attack.name==='Poison Rub'&&foe.bench.length&&
         !(state.dp3PoisonRubResolved?.side===side&&state.dp3PoisonRubResolved?.sourceUid===attacker.uid&&state.dp3PoisonRubResolved?.turn===state.turnNumber)){
        beginEffectChoice(state,side,attacker,{kind:'switchBench',side:'self',selectionSide:foeSide,
          optional:true,special:'dp3PoisonRub',targetSide:foeSide,attackAction:{...matched},
          prompt:'Poison Rub — switch the Defending Pokémon before damage?'});
        return state;
      }
      if(state.format==='classic'&&attacker.cardId==='dp2-3'&&attack.name==='Charity Tail'&&state.dp2CharityTailChoice==null&&foe.hand.length>=2){
        state.dp2QueuedCharityTail={side,attack:{...matched}};
        beginEffectChoice(state,foeSide,foe.active,{kind:'option',side:'self',options:['Keep hand — take 80 damage','Discard 2 cards — reduce damage to 10'],effect:{type:'neoRule',rule:'dp2:3:charityTail',stage:'offer'},resume:'dp2CharityTail'});
        return state;
      }
      // The attacker resumes only after the defending player has completed their Charity Tail discard.
      if(state.format==='classic'&&foe.active?.cardId==='ex16-94'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)&&foe.hand.length&&
         !(state.ex16FlygonPendingAttack&&state.ex16FlygonPendingAttack.sourceSide===side&&state.ex16FlygonPendingAttack.targetUid===foe.active.uid)){
        beginEffectChoice(state,foeSide,foe.active,{kind:'option',side:'self',special:'ex16FlygonShield',stage:'count',
          options:Array.from({length:Math.min(4,foe.hand.length)+1},(_,i)=>'Discard '+i+' card'+(i===1?'':'s')+' for Psychic Protector'),
          sourceSide:side,targetUid:foe.active.uid,attackAction:{...matched}});return state;
      }

      // Holon Circle: the declared attack does NOTHING and the Stadium is
      // discarded, for either attacking player (including 0-damage attacks).
      if(state.format==='classic'&&attacker.cardId==='ex14-89'&&attack.name==='Mega Burn'&&
         Number(attacker.ex14MegaBurnLockUntil||0)>=Number(state.turnNumber)){
        state.log.push({type:'attackFailed',side,reason:'Mega Burn cannot be used on the following turn'});return state;
      }
      if(state.format==='classic'&&activeStadium(state,attacker)?.cardId==='ex14-79'){
        const stadium=state.stadium;state.sides[stadium.ownerSide||'player'].discard.push({uid:stadium.uid,cardId:stadium.cardId});
        state.stadium=null;state.log.push({type:'attackFailed',side,reason:'Holon Circle',cardId:attackerCard.id,attack:attack.name});
        endTurn(state);return state;
      }
      if(attacker.ex14SandAttackUntil>=state.turnNumber){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,reason:'Sand Attack'});
        if(!heads){state.log.push({type:'attackFailed',side,reason:'Sand Attack'});endTurn(state);return state;}}
      for(const tool of toolsOf(attacker))if(['ex14-76','ex14-80'].includes(tool.cardId))tool.ex14UsedTurn=state.turnNumber;
      if(attack.gxAttack||/\bGX\b/i.test(attack.name||'')){s.gxAttackUsed=true;s.sm11LastGxTurn=state.turnNumber;}
      if(attack.vstarPower)s.vstarPowerUsed=true;
      if(state.format==='classic'&&foe.active?.cardId&&data.cardById(foe.active.cardId)?.baby){
        const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,reason:'Neo Baby Pokémon rule',results:[heads]});if(!heads){state.log.push({type:'attackFailed',side,reason:'Baby Pokémon rule'});endTurn(state);return state;}
      }
      if(attacker===s.active&&snap99SurgeDash(state,foeSide,foe.active)){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,reason:'Surge Dash',results:[heads]});if(!heads){state.log.push({type:'attackFailed',side,reason:'Surge Dash'});endTurn(state);return state;}}
      if(attacker.attackGate&&(attacker.attackGate.expiresTurn==null||state.turnNumber<=attacker.attackGate.expiresTurn)){const flips=Math.max(1,Math.min(2,Number(attacker.attackGate.coins||1)));const results=Array.from({length:flips},()=>flipTurnCoin(state,side)),heads=results.every(Boolean);state.log.push({type:'coin',side,heads,reason:'attackGate',results});if(!heads){state.log.push({type:'attackFailed',side,reason:'attackGate'});endTurn(state);return state;}}
      if(attacker.conditions?.confusion){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,heads,status:'confusion',results:[heads]});if(!heads){const amount=state.format==='classic'?(Number(attacker.conditions.confusion?.selfDamage)||30)+(attacker.cardId==='base5-43'&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById)?30:0):0;if(amount){attacker.damage=Number(attacker.damage||0)+amount;state.log.push({type:'selfDamage',side,amount,status:'confusion'});}state.log.push({type:'attackFailed',side,reason:'confusion'});endTurn(state);return state;}}
      if(attacker.cardId==='gym2-13'&&!(attacker.conditions?.sleep||attacker.conditions?.paralysis)){
        const first=flipTurnCoin(state,side),second=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Misty Gyarados Rebellion',heads:[first,second].filter(Boolean).length,results:[first,second]});
        if(!first&&!second){effects.applyEffect({type:'shuffleIntoDeck',target:'self',includeAttached:true},{...effectContext(state,side,matched,attacker),isAttack:true});state.log.push({type:'attackFailed',side,reason:'Rebellion'});resolveKnockOut(state,'endTurn');if(state.phase==='battle')endTurn(state);return state;}
      }
      const ninja=foe.active&&(foe.active.temporaryTrainers||[]).find(r=>data.cardById(r.cardId)?.id==='gym2-115');
      if(ninja&&foe.bench.length&&!(foe.active?.cardId==='SNAP99-115'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById))){
        const old=foe.active;{
          const idx=foe.bench[0].benchSlot; const attached=old.temporaryTrainers||[];
          old.temporaryTrainers=attached.filter(ref=>ref.uid!==ninja.uid);foe.discard.push(ninja);
          const incoming=foe.bench.find(p=>p.benchSlot===idx);if(incoming){foe.bench[foe.bench.indexOf(incoming)]=old;old.benchSlot=idx;incoming.benchSlot=null;incoming.movedToActiveTurn=state.turnNumber;foe.active=incoming;}
          state.log.push({type:'gymEffect',side:foeSide,rule:'Ninja Trick',switched:true});
        }
      }
      // Cradily Drain Down changes the Active Pokémon BEFORE damage, so the new
      // defender receives ordinary Active Weakness, Resistance and KO handling.
      if(state.format==='classic'&&attacker.cardId==='dp6-21'&&attack.name==='Drain Down'&&matched.effectSelection){
        const target=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(target){effects.switchPokemon(foe,Number(target.benchSlot),state);state.log.push({type:'dp6DrainDown',side,targetUid:target.uid,preDamage:true});}
      }
      if(state.format==='classic'&&attacker.cardId==='dp6-44'&&attack.name==='Burning Scent'&&matched.effectSelection){const target=foe.bench.find(p=>p.uid===matched.effectSelection);if(target){effects.switchPokemon(foe,Number(target.benchSlot),state);state.log.push({type:'dp6BurningScent',side,targetUid:target.uid,preDamage:true});}}
      if(state.format==='classic'&&attacker.cardId==='ex15-2'&&attack.name==='Drag Off'&&matched.effectSelection){
        const chosen=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(chosen){effects.switchPokemon(foe,Number(chosen.benchSlot),state);matched.ex15DragOffResolved=true;
          state.log.push({type:'ex15DragOff',side,targetUid:chosen.uid,preDamage:true});}}
      if(state.format==='classic'&&['ex8-2','ex8-104'].includes(attacker.cardId)&&matched.effectSelection&&['Luring Antenna','Drag Off'].includes(attack.name)){
        const incoming=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(incoming){effects.switchPokemon(foe,Number(incoming.benchSlot),state);matched.ex8PreSwitchResolved=true;}
      }
      if(state.format==='classic'&&attacker.cardId==='ex7-103'&&attack.name==='Drag Off'&&matched.effectSelection){
        const incoming=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(incoming){effects.switchPokemon(foe,Number(incoming.benchSlot),state);matched.ex7DragOffResolved=true;}
      }
      // EX Team Aqua's Crawdaunt: Aqua Reverse switches the selected Team
      // Magma defender *before* damage, so the incoming Active's weakness,
      // resistance and defensive Bodies are applied to the actual hit.
      if(state.format==='classic'&&attacker.cardId==='ex5-95'&&attack.name==='Metal Reversal'&&matched.effectSelection){
        const incoming=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(incoming){effects.switchPokemon(foe,Number(incoming.benchSlot),state);matched.ex5MetalReversalResolved=true;}
      }
      if(state.format==='classic'&&attacker.cardId==='ex5-12'&&attack.name==='Distorted Wave'&&foe.active){
        foe.active.damage=Math.max(0,Number(foe.active.damage||0)-effects.legendaryHealAmount(state,foe.active,data.cardById,(30)));matched.ex5DistortedWaveResolved=true;
      }
      if(state.format==='classic'&&attacker.cardId==='ex4-2'&&attack.name==='Aqua Reverse'&&matched.effectSelection){
        const incoming=foe.bench.find(p=>p.uid===matched.effectSelection);
        if(incoming&&data.cardById(incoming.cardId)?.name.startsWith("Team Magma's")){
          effects.applyEffect({type:'neoRule',rule:'ex4:2:0'},{...effectContext(state,side,matched,attacker),isAttack:true});
          matched.ex4AquaReverseResolved=true;
        }
      }
      if(state.format==='classic')for(const ref of activeToolsOf(state,attacker)){if(ref.cardId==='ex8-85')attacker.skyridgeCrystalShardUsedTurn=state.turnNumber;
        if(ref.cardId==='ex8-92')ref.strengthCharmUsedTurn=state.turnNumber;}
      // Capture the number of attached Energy *cards* before paying attack costs.
      // Mr. Mime's Airy Wall applies based on the attacker's attachments when
      // it attacks, not after a discard-as-cost attack removes those cards.
      if(state.format==='classic'){
        attacker.dp2AttackEnergyCountAtDeclaration=Object.values(attacker.energy||{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0)+(attacker.specialEnergy||[]).length;
        attacker.dp2AttackEnergyCountAtDeclarationTurn=state.turnNumber;
      }
      if(state.format==='classic'&&Number(attacker.bw9NoAttackUntil||0)>=Number(state.turnNumber))throw new Error('This Pokémon cannot attack this turn.');
      // Snapshot physical Energy BEFORE resolving attack costs or their pending effects.
      if(state.format==='classic'&&['Fire','Metal'].some(t=>data.cardById(attacker.cardId)?.types?.includes(t)))attacker.dp7PreAttackEnergy={...attacker.energy};
      // XY8 Burning Energy: capture the specific physical card refs at attack
      // declaration. Only a discard caused by this Pokémon's own attack can
      // return them; ordinary discards and opponent attacks cannot.
      if(state.format==='classic')state.me4NitroAttack={side,attackerUid:attacker.uid,turn:state.turnNumber,discardedUids:[],excludedUids:[],cardUids:effects.effectiveTypes(state,side,attacker,data.cardById).includes('Fire')?effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>['me4-86','me6-134'].includes(r.cardId)).map(r=>r.uid):[]};
      if(state.format==='classic')state.sv6BoomerangAttack={side,attackerUid:attacker.uid,turn:state.turnNumber,cardUids:effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>r.cardId==='sv6-166').map(r=>r.uid)};
      if(state.format==='classic')state.xy8BurningAttack={side,attackerUid:attacker.uid,turn:state.turnNumber,
        cardUids:(attacker.specialEnergy||[]).filter(r=>r.cardId==='xy8-151').map(r=>r.uid)};
      // A copied attack can require the same staged pre-damage payment as the original.
      // Preserve the declaring attack and chosen copy; only the payment rule is borrowed.
      if(attack.effect?.swsh4CoinCopy){
        matched.swsh4CopyHeads=effects.coin({...effectContext(state,side,matched,attacker),isAttack:true});
        state.log.push({type:'coin',side,reason:'Mini-Metronome',heads:matched.swsh4CopyHeads,results:[matched.swsh4CopyHeads]});
        if(!matched.swsh4CopyHeads)return finishDeclaredAttack(state,side,matched);
      }
      if(attack.effect?.opponentChooses){
        const opts=pokemonOn(foe).flatMap(slot=>(data.cardById(slot.cardId)?.attacks||[]).map((move,i)=>({choiceTarget:slot===foe.active?'active':'bench',choiceBenchIndex:slot.benchSlot,choiceCardId:slot.cardId,choiceAttackIndex:i})));
        if(opts.length){beginEffectChoice(state,side,attacker,{kind:'option',side:'opponent',special:'sv4pt5MimedSource',opts,optionCardIds:opts.map(x=>x.choiceCardId),options:opts.map(x=>data.cardById(x.choiceCardId).name+' — '+data.cardById(x.choiceCardId).attacks[x.choiceAttackIndex].name+(x.choiceTarget==='bench'?' (Bench '+(Number(x.choiceBenchIndex)+1)+')':' (Active)')),attackAction:matched,prompt:'Mimed Games — choose an attack for Mime Jr. to use'});return state;}
        return finishDeclaredAttack(state,side,matched);
      }
      if(attack.effect?.source==='skillCopy'){
        const pool=s.hand.filter(ref=>{const card=data.cardById(ref.cardId);return card?.kind==='pokemon'&&['Basic','Stage 1','Stage 2','BREAK','VMAX','VSTAR','Mega','Restored'].includes(card.stage);});
        if(pool.length){beginEffectChoice(state,side,attacker,{kind:'handCard',side:'self',allowedUids:pool.map(r=>r.uid),optional:false,special:'ex14SkillCopyHand',attackAction:matched,prompt:'Skill Copy — discard a Pokémon from your hand'});return state;}
        return finishDeclaredAttack(state,side,matched);
      }
      const copiedSource=attack.effect?.type==='copyAttack' &&(attack.name==='Nightcap'||attack.effect.det1Copy||attack.effect.sm12Copy)?slotForTarget(attack.effect.source==='selfBench'?s:foe,matched.choiceTarget,matched.choiceBenchIndex):null;
      const copiedAttack=attack.effect?.source==='dragonDiscard'&&s.discard.some(r=>r.cardId===matched.choiceCardId)?data.cardById(matched.choiceCardId)?.attacks?.[matched.choiceAttackIndex]:attack.effect?.source==='previousEvolution'&&(attacker.stack||[]).slice(0,-1).includes(matched.choiceCardId)?data.cardById(matched.choiceCardId)?.attacks?.[matched.choiceAttackIndex]:attack.effect?.type==='sm2Rule'&&attack.effect.rule==='copycat'&&foe.lastAttackTurn===state.turnNumber-1?data.cardById(foe.lastAttackCardId)?.attacks?.find(a=>a.name===foe.lastAttackName&&!a.name.endsWith('-GX')):copiedSource&&data.cardById(copiedSource.cardId)?.attacks?.[matched.choiceAttackIndex];
      if(attack.effect?.det1Copy)matched.det1CopiedCostPaid=!!copiedAttack&&effectContext(state,side).canPayCopiedCost(copiedAttack);
      if(state.format==='classic'){const gx=attack.gxAttack||/\bGX\b/i.test(attack.name)||copiedAttack&&(copiedAttack.gxAttack||/\bGX\b/i.test(copiedAttack.name));if(gx)state.sm10GXAttack={side,uid:attacker.uid,turn:state.turnNumber};else delete state.sm10GXAttack;}
      if(attack.effect?.rule==='ex16:97:skillHack'){
        // The opponent's hand becomes known only after the attack is declared.
        knowledgeReveal(state,side,foeSide,'revealHand',foe.hand);
        state.log.push({type:'revealHand',side,revealedSide:foeSide,cards:foe.hand.map(r=>r.cardId),reason:'Skill Hack'});
        const pool=foe.hand.filter(r=>data.cardById(r.cardId)?.kind==='pokemon'&&data.cardById(r.cardId)?.battleEnabled&&(data.cardById(r.cardId)?.attacks||[]).length);
        const action={...matched,skillHackResolved:true};
        if(pool.length){beginEffectChoice(state,side,attacker,{kind:'opponentHandCard',side:'self',special:'ex16SkillHackHand',allowedUids:pool.map(r=>r.uid),attackAction:action,prompt:'Skill Hack — choose a Pokémon from the revealed hand'});return state;}
        return finishDeclaredAttack(state,side,action);
      }
      if(attack.effect?.rule==='sm10HypnoticReign'){
        knowledgeReveal(state,side,foeSide,'revealHand',foe.hand);
        state.log.push({type:'revealHand',side,revealedSide:foeSide,cards:foe.hand.map(x=>x.cardId)});
        const pool=foe.hand.filter(x=>data.cardById(x.cardId)?.kind==='pokemon'&&data.cardById(x.cardId)?.battleEnabled&&(data.cardById(x.cardId)?.attacks||[]).some(a=>!a.gxAttack&&!/\bGX\b/i.test(a.name)));
        if(pool.length){beginEffectChoice(state,side,attacker,{kind:'handCard',side:'self',selectionSide:foeSide,allowedUids:pool.map(x=>x.uid),optional:true,special:'sm10HypnoticHand',attackAction:matched});return state;}
      }
      if(attack.effect?.rule==='sm10Sv10HaughtyOrder'){
        const revealed=foe.deck.slice(0,10),opts=[];
        knowledgeReveal(state,side,foeSide,'revealTop',revealed);
        state.log.push({type:'revealDeck',side,revealedSide:foeSide,cards:revealed.map(x=>x.cardId),reason:'Haughty Order'});
        for(const ref of revealed){const card=data.cardById(ref.cardId);if(card?.kind!=='pokemon'||!card.battleEnabled)continue;
          for(const [i,atk] of (card.attacks||[]).entries()){
            if(atk.gxAttack||atk.vstarPower||/\bGX\b/i.test(atk.name)||atk.effect?.type==='copyAttack'||['sm10HypnoticReign','sm10Sv7Seek','sm10Sv10HaughtyOrder'].includes(atk.effect?.rule)||!effects.supportsEffect(atk.effect))continue;
            const nested=effects.choicesForEffect(atk.effect,{...effectContext(state,side,{},attacker),isAttack:true,attack:atk,choiceDepth:1});
            for(const sub of nested.length?nested:[{}])opts.push({i,sub,cardId:card.id,label:card.name+' — '+atk.name+(sub.choiceLabel?' — '+sub.choiceLabel:'')});
          }
        }
        shuffle(state,foe.deck);
        if(opts.length){beginEffectChoice(state,side,attacker,{kind:'option',side:'self',options:opts.map(x=>x.label),optionCardIds:opts.map(x=>x.cardId),opts,optional:true,special:'sv10HaughtyOrderAttack',attackAction:matched,revealedCardIds:revealed.map(x=>x.cardId),prompt:'Haughty Order — choose an attack from the revealed cards'});return state;}
        return finishDeclaredAttack(state,side,matched);
      }
      if(attack.effect?.rule==='sm10Sv7Seek'){
        // Only reveal after declaring the attack; previews and legalActions
        // must never inspect or mutate the private top card.
        const ref=s.deck.shift(),card=data.cardById(ref?.cardId);
        if(ref){(card?.prismStar?s.lostZone:s.discard).push(ref);state.log.push({type:'sv7SeekDiscard',side,cardId:ref.cardId,uid:ref.uid});}
        if(ref&&card?.battleEnabled&&effects.matchesFilter(card,{kind:'pokemon',hasRuleBox:false})&&!card.radiant&&!card.tera){
          const opts=[];for(const [i,atk] of (card.attacks||[]).entries()){
            if(atk.gxAttack||atk.vstarPower||/\bGX\b/i.test(atk.name)||atk.effect?.type==='copyAttack'||['sm10HypnoticReign','sm10Sv7Seek'].includes(atk.effect?.rule)||!effects.supportsEffect(atk.effect))continue;
            const nested=effects.choicesForEffect(atk.effect,{...effectContext(state,side,{},attacker),isAttack:true,attack:atk,choiceDepth:1});
            for(const sub of nested.length?nested:[{}])opts.push({i,sub,label:atk.name+(sub.choiceLabel?' — '+sub.choiceLabel:'')});
          }
          if(opts.length){beginEffectChoice(state,side,attacker,{kind:'option',side:'self',options:opts.map(x=>x.label),optionCardIds:opts.map(()=>card.id),opts,copyCardId:card.id,special:'sv7SeekAttack',attackAction:{...matched,sv7SeekUid:ref.uid},prompt:'Seek Inspiration — choose an attack from '+card.name});return state;}
        }
        return finishDeclaredAttack(state,side,matched);
      }
      const paymentEffect=attack.effect?.det1Copy&&!matched.det1CopiedCostPaid?attack.effect:copiedAttack?.effect||attack.effect;
      const sm7Rule=paymentEffect?.type==='sm7Rule'||paymentEffect?.rule==='bw10:crushAndBurn'?paymentEffect.rule:null;
      if(['dc1RockStomp','dc1DualBlizzard','sv10LavaBurst','sv10CrescendoWave','sv10ErasureBall','sv8pt5FlashingSpear','sv2Graffiti','sv6SpillTea','czPsyPurge','swsh11ScrapShort','swsh11MaxFrost','swsh11FloeReturn','wpBurningFire','me2InfernoX','swsh9DynamicSpark','swsh7ExtremeFreeze','svpThunderstrikeTail','svpTwoBumpBolt','swsh7SpiralBurst','swsh7MaxBurst','swsh6Tentacles','sv5TricolorPump','sv5CrossBreaker','sv5BellowingThunder','sv4MagmaPurge','swsh6MaxLance','swsh6RepeatedStrike','swsh4FlyingFury','swsh35Whisk','swsh2MaxBeating','sm12FabledFlarebolts','sm10Fireball','sm10RocketSplash','crushBurn','bw10:crushAndBurn','sandyFear','sm75ExplosiveJet','sm8LavaFlow','sm8MindBlown','sm9ElectromagneticBomb'].includes(sm7Rule)&&sm7BeforeAttack(state,side,matched,sm7Rule,0))return state;
      if(sm7Rule==='sandyFear')shuffle(state,foe.deck);
      return finishDeclaredAttack(state,side,matched);
    }
    if(matched.type==='xy4DiscardRoboSubstitute'){
      const ss=state.sides[side],slot=slotForTarget(ss,matched.target,matched.benchIndex);
      if(!slot||slot.cardId!=='xy4-102'||slot===ss.active&&!ss.bench.length)throw new Error('Cannot discard Robo Substitute without a replacement Active.');
      discardKnockedOut(state,ss,slot);
      if(slot===ss.active){const chosen=ss.bench.shift();chosen.benchSlot=null;ss.active=chosen;effects.clearTemporaryEffects(state,chosen);}
      else ss.bench.splice(ss.bench.indexOf(slot),1);
      state.log.push({type:'xy4RoboSubstituteDiscarded',side,uid:slot.uid});return;
    }
    if (matched.type === 'endTurn'){
      endTurn(state);
      return state;
    }
    throw new Error(`Unimplemented Pocket action: ${matched.type}`);
  }

  // Pre-damage choices are resolved once, after attack declaration (including
  // confusion/GX use). Both paths continue into the same damage pipeline.
  // A selectable attack's multiple payment clicks constitute one discard event.
  // Preserve eligible cards in the serialized attack action until payment ends.
  function snap99SequentialPayment(state,side,action,slot,type,ref){
    const nitro=state.me4NitroAttack;if(['me4-86','me6-134'].includes(ref?.cardId)&&nitro?.side===side&&nitro.turn===state.turnNumber&&nitro.attackerUid===slot.uid&&nitro.cardUids.includes(ref.uid)&&effects.specialEnergyTextActive(state,ref,data.cardById,slot)&&!nitro.discardedUids.includes(ref.uid))nitro.discardedUids.push(ref.uid);
    const board=state.sides[side],opts=effects.snap99RecoveryOptions(state,board,slot,data.cardById,{basicGrass:type==='Grass'?1:0,specials:ref?[ref]:[]});
    if(!opts.length){if(ref){if(!effects.snap99DiscardAttachedSpecial(state,board,slot,ref,data.cardById))board.discard.push(ref);}else effects.snap99DiscardAttachedBasic(state,board,slot,type,1,data.cardById);return;}
    const escrow=action.snap99SequentialPayment||(action.snap99SequentialPayment={turn:state.turnNumber,side,sourceUid:slot.uid,opts:[],grass:0,specials:[]});
    const o={...opts[0],slotUid:slot.uid};
    if(ref){escrow.specials.push(ref);escrow.opts.push(o);}else{escrow.grass++;if(!escrow.opts.some(x=>!x.uid))escrow.opts.push(o);}
  }
  function snap99FinishSequentialPayment(state,side,action){
    const escrow=action.snap99SequentialPayment;
    if(!escrow)return finishDeclaredAttack(state,side,action);
    const clean={...action};delete clean.snap99SequentialPayment;
    if(escrow.opts.length===1){effects.snap99ResolvePayment(state,state.sides[side],escrow,escrow.opts[0]);return finishDeclaredAttack(state,side,clean);}
    const board=state.sides[side],counts={},seen={};
    const opts=escrow.opts.map(o=>{const p=findSlotByUid(state,side,o.slotUid),label=o.label+' — '+(data.cardById(p?.cardId)?.name||'Pokémon')+(p===board.active?' (Active)':' (Bench '+(Number(p?.benchSlot)+1)+')');counts[label]=(counts[label]||0)+1;return {...o,label};}).map(o=>counts[o.label]>1?{...o,label:o.label+' ('+(seen[o.label]=(seen[o.label]||0)+1)+')'}:o);
    beginEffectChoice(state,side,attackSource(state,side,clean),{kind:'option',side:'self',special:'snap99CuboneSequentialPayment',opts,options:opts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand',escrow,attackAction:clean});return state;
  }
  function sm7BeforeAttack(state,side,attackAction,rule,count,allowedUids){
    const ss=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide];
    let spec;
    if(rule==='bw10:crushAndBurn'){
      const opts=pokemonOn(ss).flatMap(p=>{
        const label=(p===ss.active?'Active':'Bench '+(Number(p.benchSlot)+1))+' '+data.cardById(p.cardId)?.name;
        return [...effects.neoBasicUnits(state,p,data.cardById).map((u,unitIndex)=>({slotUid:p.uid,unitIndex,type:u.type,originalType:u.originalType,label:label+' — '+u.type+' Energy'+(u.originalType!==u.type?' (original '+u.originalType+')':'')})),...(p.specialEnergy||[]).map(r=>({slotUid:p.uid,uid:r.uid,label:label+' — '+(data.cardById(r.cardId)?.name||'Special Energy')}))];
      });
      if(!opts.length)return false;
      spec={kind:'option',opts,options:opts.map(o=>'Discard '+o.label+' (+30 damage)')};
    }
    else if(['dc1RockStomp','dc1DualBlizzard'].includes(rule)){const dual=rule==='dc1DualBlizzard',t=dual?'Water':'Fighting',pool=dual?[ss.active]:pokemonOn(ss);if(dual&&count>=2||!pool.some(p=>p&&(Number(p.energy?.[t]||0)>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,t,p,data.cardById,state)))))return false;spec={kind:'energySource',includeSpecial:true,energyTypes:[t],...(dual?{energySourceUid:ss.active.uid}:{})};}
    else if(['svpThunderstrikeTail','svpTwoBumpBolt'].includes(rule)){
      const p=attackSource(state,side,attackAction),typed=rule==='svpTwoBumpBolt';
      const available=p?Object.entries(p.energy||{}).reduce((n,[t,v])=>n+(!typed||t==='Lightning'?Number(v||0):0),0)+(p.specialEnergy||[]).filter(r=>!typed||effects.attachedSpecialProvidesType(r,'Lightning',p,data.cardById,state)).length:0;
      if(count>=2||available<(typed||count?1:2))return false;
      spec={kind:'energySource',includeSpecial:true,energySourceUid:p.uid,...(typed?{energyTypes:['Lightning']}:{} )};
    }
    else if(rule==='sv5TricolorPump'){const pool=ss.hand.filter(r=>data.cardById(r.cardId)?.kind==='energy');if(count>=3||!pool.length)return false;spec={kind:'handCard',allowedUids:pool.map(r=>r.uid),filter:{kind:'energy'}};}
    else if(rule==='sv2Graffiti'){const pool=ss.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy);if(!pool.length)return false;spec={kind:'handCard',allowedUids:pool.map(r=>r.uid)};}
    else if(rule==='swsh11ScrapShort'){if(!effects.effectOperationAllowed({state,side,cardById:data.cardById,isAttack:true},{kind:'takeDiscardCard'}))return false;const pool=ss.discard.filter(r=>data.cardById(r.cardId)?.trainerType==='Tool');if(!pool.length)return false;spec={kind:'discardCard',allowedUids:pool.map(r=>r.uid)};}
    else if(['swsh11MaxFrost','swsh11FloeReturn'].includes(rule)){const pool=rule==='swsh11MaxFrost'?[ss.active]:pokemonOn(ss);if(!pool.some(p=>p&&(Number(p.energy?.Water||0)>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,'Water',p,data.cardById,state)))))return false;spec={kind:'energySource',includeSpecial:true,energyTypes:['Water'],...(rule==='swsh11MaxFrost'?{energySourceUid:ss.active.uid}:{})};}
    else if(['swsh7SpiralBurst','swsh7MaxBurst'].includes(rule)){const opts=['Fire','Lightning'].flatMap(type=>Array.from({length:Math.min(rule==='swsh7SpiralBurst'?2:Infinity,Number(ss.active.energy?.[type]||0))},(_,i)=>({type,n:i+1})));if(!opts.length)return false;spec={kind:'option',opts,options:opts.map(o=>`Discard ${o.n} basic ${o.type} Energy (+${80*o.n} damage)`)};}
    else if(rule==='swsh6Tentacles'){const pool=ss.hand.filter(x=>data.cardById(x.cardId)?.rapidStrike);if(!pool.length)return false;spec={kind:'handCard',allowedUids:pool.map(x=>x.uid)};}
    else if(rule==='sv5CrossBreaker'){const p=ss.active;if(count>=2||!p||!(Number(p.energy?.Metal)>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,'Metal',p,data.cardById,state))))return false;spec={kind:'energySource',energySourceUid:p.uid,includeSpecial:true,energyTypes:['Metal']};}
    else if(['sv8pt5FlashingSpear','sv10ErasureBall'].includes(rule)){const special=rule==='sv10ErasureBall';if(count>=2||!ss.bench.some(p=>Object.values(p.energy||{}).some(n=>Number(n)>0)||special&&(p.specialEnergy||[]).length))return false;spec={kind:'energySource',onlyBench:true,includeSpecial:special};}
    else if(rule==='sv5BellowingThunder'){if(!pokemonOn(ss).some(p=>Object.values(p.energy||{}).some(n=>Number(n)>0)))return false;spec={kind:'energySource'};}
    else if(['sv4MagmaPurge','swsh6MaxLance','swsh6RepeatedStrike'].includes(rule)){const activeOnly=rule==='swsh6MaxLance',pool=activeOnly?[ss.active]:pokemonOn(ss);if(rule==='sv4MagmaPurge'&&count>=4||activeOnly&&count>=2||!pool.some(p=>p&&(Object.values(p.energy||{}).some(n=>n>0)||(p.specialEnergy||[]).length)))return false;spec={kind:'energySource',includeSpecial:true,...(activeOnly?{energySourceUid:ss.active.uid}:{})};}
    else if(rule==='swsh4FlyingFury'){const opts=pokemonOn(ss).flatMap(p=>toolsOf(p).map(r=>({slotUid:p.uid,uid:r.uid,label:data.cardById(p.cardId)?.name+' — '+data.cardById(r.cardId)?.name})));if(!opts.length)return false;spec={kind:'option',opts,options:opts.map(o=>o.label)};}
    else if(rule==='sv10CrescendoWave'){const pool=ss.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Water');if(!pool.length)return false;spec={kind:'handCard',allowedUids:pool.map(r=>r.uid)};}
    else if(['swsh2MaxBeating','sv10LavaBurst'].includes(rule)){const p=ss.active,t=rule==='sv10LavaBurst'?'Fire':'Grass';if(count>=(rule==='sv10LavaBurst'?5:3)||!(Number(p.energy?.[t])>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,t,p,data.cardById,state))))return false;spec={kind:'energySource',energySourceUid:p.uid,includeSpecial:true,energyTypes:[t]};}
    else if(rule==='sm12FabledFlarebolts'){if(count>=3||!ss.bench.some(p=>Number(p.energy?.Fire||0)+Number(p.energy?.Lightning||0)>0))return false;spec={kind:'energySource',onlyBench:true,energyTypes:['Fire','Lightning']};}
    else if(rule==='sm10Fireball'){const pool=ss.hand.filter(x=>data.cardById(x.cardId)?.basicEnergy&&data.cardById(x.cardId)?.subtype==='Fire');if(!pool.length)return false;spec={kind:'handCard',allowedUids:pool.map(x=>x.uid)};}
    else if(['sv6SpillTea','czPsyPurge','wpBurningFire','me2InfernoX','swsh7ExtremeFreeze','swsh9DynamicSpark'].includes(rule)){const t=['wpBurningFire','me2InfernoX'].includes(rule)?'Fire':rule==='sv6SpillTea'?'Grass':rule==='czPsyPurge'?'Psychic':rule==='swsh9DynamicSpark'?'Lightning':'Water';if(['czPsyPurge','sv6SpillTea'].includes(rule)&&count>=3)return false;if(!pokemonOn(ss).some(p=>Number(p.energy?.[t])>0||(p.specialEnergy||[]).some(x=>effects.attachedSpecialProvidesType(x,t,p,data.cardById,state))))return false;spec={kind:'energySource',includeSpecial:true,energyTypes:[t]};}
    else if(rule==='sm10RocketSplash'){if(!pokemonOn(ss).some(p=>Number(p.energy?.Water)>0||(p.specialEnergy||[]).some(x=>effects.attachedSpecialProvidesType(x,'Water',p,data.cardById,state))))return false;spec={kind:'energySource',includeSpecial:true,energyTypes:['Water']};}
    else if(rule==='sm9ElectromagneticBomb'){if(!ss.bench.some(p=>Number(p.energy?.Lightning)>0||(p.specialEnergy||[]).some(ref=>effects.attachedSpecialProvidesType(ref,'Lightning',p,data.cardById,state))))return false;spec={kind:'energySource',onlyBench:true,includeSpecial:true,energyTypes:['Lightning']};}
    else if(rule==='sm8LavaFlow'){if(!Object.values(ss.active?.energy||{}).some(n=>n>0))return false;spec={kind:'energySource',energySourceUid:ss.active.uid};}
    else if(rule==='sm75ExplosiveJet'||rule==='sm8MindBlown'){
      const blazing=state.format==='classic'&&ss.sm8BlazingTurn===state.turnNumber;
      const hasFire=p=>blazing?Object.values(p.energy||{}).some(n=>Number(n)>0)||(p.specialEnergy||[]).length>0:Number(p.energy?.Fire)>0||(p.specialEnergy||[]).some(ref=>effects.attachedSpecialProvidesType(ref,'Fire',p,data.cardById,state));
      if(!pokemonOn(ss).some(hasFire))return false;
      spec={kind:'energySource',includeSpecial:true,...(blazing?{}:{energyTypes:['Fire']})};
    }
    else if(rule==='crushBurn'||rule==='swsh35Whisk'){if(!pokemonOn(ss).some(p=>Object.values(p.energy||{}).some(n=>Number(n)>0)||(p.specialEnergy||[]).length))return false;spec={kind:'energySource',includeSpecial:true};}
    else{allowedUids=allowedUids||foe.deck.slice(0,13).map(x=>x.uid);if(!foe.deck.some(x=>allowedUids.includes(x.uid)&&data.cardById(x.cardId)?.kind==='pokemon'))return false;spec={kind:'deckCard',selectionSide:foeSide,allowedUids,filter:{kind:'pokemon'}};}
    beginEffectChoice(state,side,ss.active,{...spec,side:'self',optional:rule!=='dc1DualBlizzard'&&(rule!=='svpThunderstrikeTail'||count===0),special:'sm7BeforeAttack',rule,attackAction,count,prompt:rule==='bw10:crushAndBurn'?'Crush and Burn — discard Energy cards or finish ('+(30*count)+' damage)':rule==='svpThunderstrikeTail'?'Discard exactly 2 Energy for +100 damage (optional)':rule==='svpTwoBumpBolt'?'Discard up to 2 Lightning Energy for +80 damage each':rule==='dc1DualBlizzard'?'Discard 2 Water Energy from this Pokémon':rule==='dc1RockStomp'?'Discard Fighting Energy from your Pokémon (40 damage per Energy)':rule==='sv10LavaBurst'?'Discard up to 5 Fire Energy (70 damage each)':rule==='sv10CrescendoWave'?'Attach Basic Water Energy from hand before damage':rule==='sv10ErasureBall'?'Discard up to 2 Energy from your Bench (+60 damage each)':rule==='sv8pt5FlashingSpear'?'Discard up to 2 Basic Energy from your Bench (+90 damage each)':rule==='sv6SpillTea'?'Discard up to 3 Grass Energy cards from your Pokémon (70 damage each)':rule==='sv5TricolorPump'?'Discard up to 3 Energy cards from hand (60 damage each)':rule==='sv5CrossBreaker'?'Discard up to 2 Metal Energy from this Pokémon (120 damage each)':rule==='sv5BellowingThunder'?'Discard Basic Energy from your Pokémon (70 damage each)':rule==='sv4MagmaPurge'?'Discard up to 4 Energy from your Pokémon (60 damage each)':rule==='sv2Graffiti'?'Discard Basic Energy (40 damage per distinct type)':rule==='czPsyPurge'?'Discard up to 3 Psychic Energy from your Pokémon (90 damage per card)':rule==='swsh11ScrapShort'?'Put a Pokémon Tool from discard in the Lost Zone (+40 damage)':rule==='swsh11MaxFrost'?'Discard Water Energy from this Pokémon (+50 damage)':rule==='swsh11FloeReturn'?'Return Water Energy from your Pokémon (40 damage each)':rule==='swsh9DynamicSpark'?'Discard Lightning Energy from your Pokémon for 60 damage per card':rule==='wpBurningFire'?'Discard Fire Energy from your Pokémon (+10 damage per card)':rule==='me2InfernoX'?'Discard Fire Energy from your Pokémon for 90 damage per card':rule==='swsh7ExtremeFreeze'?'Discard Water Energy from your Pokémon for 60 damage per card':['swsh7SpiralBurst','swsh7MaxBurst'].includes(rule)?'Discard basic Energy of ONE type (Fire or Lightning)':rule==='swsh6Tentacles'?'Reveal a Rapid Strike card and shuffle it into your deck for 40 damage':rule==='swsh6MaxLance'?'Discard up to 2 Energy from this Pokémon for 120 damage each':rule==='swsh6RepeatedStrike'?'Discard any Energy from your Pokémon for 30 damage each':rule==='swsh4FlyingFury'?'Discard any attached Tools for 40 damage per card':rule==='swsh35Whisk'?'Discard any attached Energy for 60 damage per card':rule==='swsh2MaxBeating'?'Discard up to 3 Grass Energy from the Active Pokémon':rule==='sm12FabledFlarebolts'?'Discard up to 3 Basic Fire or Lightning Energy from Bench':rule==='sm10Fireball'?'Discard Fire Energy from hand':rule==='sm10RocketSplash'?'Shuffle attached Water Energy into deck':rule==='sm9ElectromagneticBomb'?'Move Lightning Energy from your Bench':rule==='sm8LavaFlow'?'Discard Basic Energy for Lava Flow':rule==='sm8MindBlown'?'Put Fire Energy in the Lost Zone':rule==='sm75ExplosiveJet'?'Discard Fire Energy for Explosive Jet':rule==='crushBurn'?'Discard Energy for Crush and Burn-GX':'Choose Pokémon among the original top 13 cards'});return true;
  }
  function finishMimedGames(state,side,action){
    const chosen=data.cardById(action.choiceCardId)?.attacks?.[action.choiceAttackIndex],board=state.sides[side];
    if(chosen?.gxAttack||/\bGX\b/i.test(chosen?.name||'')){if(board.gxAttackUsed||board.sm11GxLocked)return finishDeclaredAttack(state,side,{...action,choiceAttackIndex:undefined});board.gxAttackUsed=true;board.sm11LastGxTurn=state.turnNumber;state.sm10GXAttack={side,uid:board.active.uid,turn:state.turnNumber};}
    // The shared copied-attack resolver consumes the VSTAR marker exactly once.
    if(chosen?.vstarPower&&board.vstarPowerUsed)return finishDeclaredAttack(state,side,{...action,choiceAttackIndex:undefined});
    const sm7Rule=chosen?.effect?.type==='sm7Rule'||chosen?.effect?.rule==='bw10:crushAndBurn'?chosen.effect.rule:null,matched=action;
    if(['dc1RockStomp','dc1DualBlizzard','sv10LavaBurst','sv10CrescendoWave','sv10ErasureBall','sv8pt5FlashingSpear','sv2Graffiti','sv6SpillTea','czPsyPurge','swsh11ScrapShort','swsh11MaxFrost','swsh11FloeReturn','wpBurningFire','me2InfernoX','swsh9DynamicSpark','swsh7ExtremeFreeze','svpThunderstrikeTail','svpTwoBumpBolt','swsh7SpiralBurst','swsh7MaxBurst','swsh6Tentacles','sv5TricolorPump','sv5CrossBreaker','sv5BellowingThunder','sv4MagmaPurge','swsh6MaxLance','swsh6RepeatedStrike','swsh4FlyingFury','swsh35Whisk','swsh2MaxBeating','sm12FabledFlarebolts','sm10Fireball','sm10RocketSplash','crushBurn','bw10:crushAndBurn','sandyFear','sm75ExplosiveJet','sm8LavaFlow','sm8MindBlown','sm9ElectromagneticBomb'].includes(sm7Rule)&&sm7BeforeAttack(state,side,matched,sm7Rule,0))return state;
    if(sm7Rule==='sandyFear')shuffle(state,state.sides[side==='player'?'opponent':'player'].deck);
    return finishDeclaredAttack(state,side,action);
  }
  function finishDeclaredAttack(state,side,matched){
    const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide],attacker=attackSource(state,side,matched),attackerCard=data.cardById(attacker.cardId),attackSourceCard=data.cardById(matched.attackCardId||attacker.cardId),attack=attackSourceCard.attacks[matched.attackIndex];
      const sv7Goad=attack.effect?.sv7Goad||(attack.effect?.rule==='sm10Sv7Seek'&&matched.sv7SeekUid&&data.cardById(matched.choiceCardId)?.attacks?.[matched.choiceAttackIndex]?.effect?.sv7Goad);
      if(state.format==='classic'&&sv7Goad&&!matched.sv7GoadResolved){
        if(foe.bench.length&&!effects.attackEffectsPrevented(state,foeSide,foe.active,attacker,data.cardById)&&!effects.protectedFromEffects(foe.active,{...effectContext(state,side,matched,attacker),isAttack:true})){
          beginEffectChoice(state,side,attacker,{kind:'switchBench',side:'opponent',selectionSide:foeSide,special:'sv7Goad',targetSide:foeSide,attackAction:{...matched},prompt:"Goad 'n' Grab — choose your new Active Pokémon"});return state;
        }
        matched={...matched,sv7GoadResolved:true,sv7GoadSwitched:false};
      }
      // Only audited, single-payment damage resolvers may escrow a recovery
      // choice. No speculative attack replay or second coin flip is needed.
      const context={...effectContext(state,side,matched,attacker),isAttack:true};
      if(state.format==='classic'&&['pl3:143:malevolentFire','pl3:145:dragonRush','pl3:146:finalBlowup','dp3:3:blastBurn','sv3LevinStrike','sv2ParalyzingBall','swsh7ElectronCrush','swsh4GulpMissile'].includes(attack.effect?.rule))context.snap99PrePayment={};
      const result=effects.resolveAttack(attack,context);
      if(sv7Goad)result.damage=matched.sv7GoadSwitched?160:0;
      const escrow=context.snap99PrePayment?.value;
      if(escrow){const {damageTarget,...savedResult}=result;
        beginEffectChoice(state,side,attacker,{kind:'option',side:'self',special:'snap99CubonePreDamage',opts:escrow.opts,options:escrow.opts.map(o=>o.label),prompt:'Cubone Tree — choose the Grass Energy to return to hand',escrow,attackAction:matched,attackResult:savedResult,damageTargetUid:damageTarget?.uid||null,damageTargetDefined:damageTarget!==undefined});return state;}
      return snap99CompleteResolvedAttack(state,side,matched,result,context);
  }
  function snap99CompleteResolvedAttack(state,side,matched,result,context){
      const s=state.sides[side],foeSide=side==='player'?'opponent':'player',foe=state.sides[foeSide],attacker=attackSource(state,side,matched),attackerCard=data.cardById(attacker.cardId),attackSourceCard=data.cardById(matched.attackCardId||attacker.cardId),attack=attackSourceCard.attacks[matched.attackIndex];
      const sv7Goad=attack.effect?.sv7Goad||(attack.effect?.rule==='sm10Sv7Seek'&&matched.sv7SeekUid&&data.cardById(matched.choiceCardId)?.attacks?.[matched.choiceAttackIndex]?.effect?.sv7Goad);
      context=context||{...effectContext(state,side,matched,attacker),isAttack:true};
      if(attack.effect?.det1Copy||attack.effect?.sm12Copy||attack.effect?.source==='dragonDiscard'||state.format==='classic'&&attack.effect?.type==='copyAttack'&&attack.effect.source!=='previousEvolution'&&matched.copiedEffectSelection!=null||attack.effect?.rule==='ex16:97:skillHack'&&matched.skillHackResolved&&matched.choiceCardId||['sm10HypnoticReign','sm10Sv7Seek','sm10Sv10HaughtyOrder'].includes(attack.effect?.rule)){context.action={...JSON.parse(matched.copiedEffectSelection||'{}'),sm7SelectedCount:matched.sm7SelectedCount};context.attack=data.cardById(matched.choiceCardId)?.attacks?.[matched.choiceAttackIndex];}
      if(result.copyResolution){const leaf=result.copyResolution;context.action=leaf.action;context.attack=data.cardById(leaf.cardId)?.attacks?.[leaf.attackIndex];}
      // Some printed attacks explicitly resolve an effect BEFORE damage.
      // A Pokémon Tool removed by Peck Off must not reduce the incoming hit.
      // General timing metadata keeps those pre-damage effects out of the
      // ordinary post-damage queue, without affecting other attack effects.
      if(state.format==='classic'&&result.pendingEffects?.length){
        const before=result.pendingEffects.filter(e=>e?.timing==='beforeDamage');
        for(const effect of before)effects.applyEffect(effect,context);
        if(before.length)result.pendingEffects=result.pendingEffects.filter(e=>e?.timing!=='beforeDamage');
      }

      if(attacker?.dp7LinkLightningReady===state.turnNumber&&matched.attackCardId!==attacker.cardId)delete attacker.dp7LinkLightningReady;
      if(attack.name==='Charity Tail'&&attacker.cardId==='dp2-3')delete state.dp2CharityTailChoice;
      if(state.format==='classic'&&attacker.cardId==='ex1-19'&&attack.name==='Spit Up'&&Number(attacker.ex1StockpileUntil)===state.turnNumber)result.damage=70;
      if(state.format==='classic'&&activeToolsOf(state,attacker).some(ref=>ref.cardId==='ecard3-122'))attacker.skyridgeCrystalShardUsedTurn=state.turnNumber;
      if(state.format==='classic'&&matched.attackCardId&&matched.attackCardId!==attacker.cardId&&activeToolsOf(state,attacker).some(r=>r.cardId==='ecard2-128'))attacker.aquapolisMemoryBerryUsedTurn=state.turnNumber;
      if(state.format==='classic'&&activeToolsOf(state,attacker).some(r=>r.cardId==='neo4-101'))result.damageRules={...(result.damageRules||{}),ignoreResistance:true};
      // Platinum Rampardos Iron Skull: attacks bypass resistance and defending effects.
      if(state.format==='classic'&&attacker.cardId==='pl1-13'&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))result.damageRules={...(result.damageRules||{}),ignoreResistance:true,ignoreEffects:true};
      if(state.format==='classic'&&attackerCard.abilities?.some(a=>['Azure Seas','Despotic Fang','Bladed Armament'].includes(a.name)&&a.effect?.type==='damageRule')&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))result.damageRules={...(result.damageRules||{}),ignoreEffects:true};
      if(attack.lentalSnore&&foe.active?.conditions?.sleep){result.damage=Number(result.damage||0)+100;delete foe.active.conditions.sleep;state.log.push({type:'lentalSnore',side,bonus:100});}
      const repeatEffect=(result.pendingEffects||[]).find(e=>e?.type==='repeatAttack');
      if(repeatEffect)state.pendingRepeatAttack={side,sourceUid:attacker.uid,attackName:attack.name,amount:Number(repeatEffect.secondDamage||0)};
      const leapFrog=state.format==='classic'&&attacker.cardId==='SNAPFOUNJA-032'&&matched.target==='opponentBench';
      const defender=result.damageTarget===undefined?(leapFrog?foe.bench.find(x=>Number(x.benchSlot)===Number(matched.benchIndex)):foe.active):result.damageTarget;
      if(!defender)throw new Error('No legal target remains for this attack.');
      if(defender.cardId==='SNAP99-shielded-mew'&&snap99DisruptionTarget(context.attack||attack,result))effects.snap99QueueDisruption(state,foeSide,defender,attacker,data.cardById);
      const isActive=defender===foe.active;
      const hoodAttacker=state.format==='classic'&&(effects.guardianOfLove(state,side,attacker,data.cardById)||activeToolsOf(state,attacker).some(r=>r.cardId==='sm10-186'));
      if(state.format==='classic'&&isActive&&attacker.sm10GrandioseUntil===state.turnNumber&&result.damage>0)result.damage+=120;
      const kartenvoy=state.format==='classic'&&isActive&&attackerCard.ultraBeast&&s.sm10KartenvoyTurn===state.turnNumber;
      if(kartenvoy)result.damageRules={...result.damageRules,ignoreEffects:true};
      state.pendingAttackResult={defenderSide:foeSide,defenderUid:defender.uid,turn:state.turnNumber,before:attackResultSnapshot(defender)};
      let damage=result.damage;
      if(state.format==='classic'&&attacker.cardId==='hgss2-85'&&attack.name==='Dragon Steam'&&
         pokemonOn(foe).some(p=>data.cardById(p.cardId)?.types?.includes('Fire')))damage=20;
      if(state.format==='classic'&&attacker.cardId==='hgss2-86'&&attack.name==='Powerful Spark'){
        const count=pokemonOn(s).reduce((sum,p)=>sum+Object.values(p.energy||{}).reduce((n,k)=>n+Number(k||0),0)+(p.specialEnergy||[]).length,0);
        damage+=10*count;
      }
      // Ludicolo's Cheerful Voice applies to its attacks on the *next own*
      // turn, after the Power has ended the current turn.
      if(state.format==='classic'&&attacker.cardId==='pl1-34'&&Number(attacker.pl1CheerfulVoiceUntil)===state.turnNumber){
        damage=Number(damage||0)+60;state.log.push({type:'platinumCheerfulVoice',side,bonus:60});
      }
      if(state.format==='classic'&&attacker.cardId==='dp2-26'&&attackSourceCard.name==='Magikarp'&&
          !effects.abilitiesSuppressed(state,side,attacker,data.cardById)&&damage>0)damage+=30;
      if(state.format==='classic'&&attacker.cardId==='ecard3-38'&&attack.name==='Mega Punch'&&
        Number(attacker.skyridgeFocusNextTurn)===state.turnNumber)damage=80;
      if(state.format==='classic'&&damage>0){
        // Unown [A]: at most one Anger Power modifies each Hidden Power.
        if(attackerCard.name.startsWith('Unown [')&&attack.name==='Hidden Power'){
          const support=pokemonOn(s).find(slot=>['neo2-14','neo2-33'].includes(slot.cardId)&&!effects.abilitiesSuppressed(state,side,slot,data.cardById));
          if(support)damage+=10*Math.floor(Number(support.damage||0)/10);
          if(attacker.cardId==='neo4-58'&&attacker.lastDamageSource?.attack&&attacker.lastDamageSource.side===foeSide&&attacker.lastDamageSource.turn===state.turnNumber-1)damage+=Number(attacker.neoDestinyLastHitAmount||0);
          if(pokemonOn(s).some(p=>p.cardId==='neo4-30'&&!effects.abilitiesSuppressed(state,side,p,data.cardById))){let bonus=0;for(let i=0;i<100;i++){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Neo Destiny Unown XXXXX',heads,results:[heads]});if(!heads)break;bonus+=10;}damage+=bonus;}
        }
      }
      if(state.format==='classic'&&attacker.cardId==='base5-43'&&attacker.conditions?.confusion&&damage>0&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))damage+=30;
      // Neo Genesis Heracross #6: Final Blow changes Megahorn's base to 120
      // only while Heracross has 20 HP or less and its Power is functioning.
      if(state.format==='classic'&&attackerCard.id==='neo1-6'&&attack.name==='Megahorn'&&
         maxHp(state,side,attacker)-Number(attacker.damage||0)<=20&&
         !effects.abilitiesSuppressed(state,side,attacker,data.cardById)&&
         !attacker.conditions?.sleep&&!attacker.conditions?.confusion&&!attacker.conditions?.paralysis&&damage>0){damage=120;}
      if(!isActive&&damage>0&&state.format==='classic'&&attacker.cardId==='sm6-26'&&attack.name==='Sharpshooting')for(const boost of attacker.nextAttackBonuses||[])if(Number(boost.turn)===state.turnNumber&&boost.attackName===attack.name)damage+=Number(boost.amount||0);
      if(!isActive&&damage>0&&state.format==='classic'){if(result.damageRules?.ignoreWeakness&&result.damageRules?.ignoreResistance&&result.damageRules?.ignoreEffects)damage=effects.outgoingAttackDamage(state,side,attacker,foeSide,damage,data.cardById);else damage=effects.wideLensBenchMatchup(state,side,attacker,foeSide,defender,damage,data.cardById,result.pendingEffects?.some(e=>e.type==='neoRule'&&e.rule==='base5:stare'));}
      if(!isActive&&damage>0&&state.format==='classic'&&activeToolsOf(state,attacker).some(ref=>ref.cardId==='ecard1-150')){
        // Direct attacks on the Bench have no Weakness/Resistance; Strength
        // Charm still adds ten to an attack that dealt nonzero damage.
        damage+=10;
      }
      if(isActive&&damage>0&&state.format==='classic'&&
        ['Nidoran ♀','Nidorina','Nidoqueen','Nidoran ♂','Nidorino'].includes(attackerCard.name)&&
        pokemonOn(s).some(p=>p.cardId==='ex6-8'&&!effects.abilitiesSuppressed(state,side,p,data.cardById)))damage+=10;
      if(isActive&&damage>0&&state.format==='classic'&&effects.activeSpecialEnergy(state,attacker,data.cardById).some(r=>r.cardId==='ex7-95'))damage+=10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>r.cardId==='ex7-95').length;
      if(isActive&&damage>0){
        if(state.format==='classic'&&attacker.cardId==='ex12-23'&&pokemonOn(s).some(p=>
           ['Kabuto','Kabutops','Kabutops ex'].includes(data.cardById(p.cardId)?.name))&&
           !effects.abilitiesSuppressed(state,side,attacker,data.cardById))damage+=20;
        // The creator's Battle Stick is an attached Tool, not a global buff.
        if(state.format==='classic'&&pokemonOn(s).some(slot=>slot.cardId==='SNAPFOUNJA-036'&&!effects.abilitiesSuppressed(state,side,slot,data.cardById)))damage+=20;
        if(attackerCard.name==='Bidoof'&&activeToolsOf(state,attacker).some(r=>r.cardId==='SNAPFLORIO-103'))damage+=20;
        if(state.format==='classic'&&attackerCard.id==='neo1-38'&&attack.name==='Floodlight'&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))damage+=10*Number(attacker.energy?.Water||0);
        if(state.format==='classic'&&attackerCard.id==='dp3-3'&&foe.prizes.length<=3&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))damage+=50;
        if(state.format==='classic'&&isActive&&(attackerCard.teamPlasma||activeToolsOf(state,attacker).some(r=>r.cardId==='bw9-104'))&&
           !['bw9-53','bwp-BW82','bw9-111'].includes(attacker.cardId)){
          const deoxys=pokemonOn(s).filter(p=>['bw9-53','bwp-BW82','bw9-111'].includes(p.cardId)&&!effects.abilitiesSuppressed(state,side,p,data.cardById)).length;
          damage+=10*deoxys;
        }
        damage+=effects.modifierAmount(state,side,attacker,'attackDamage',data.cardById)+effects.modifierAmount(state,side,attacker,'attackDamageAllTargets',data.cardById)+effects.attackSpecificBonus(attacker,attack.name,state.turnNumber);for(const boost of attacker.nextAttackBonuses||[])if(Number(boost.turn)===state.turnNumber&&(boost.attackName===attack.name||boost.attackName==='*'))damage+=Number(boost.amount||0);}
      let resistanceReason='';const matchupTrace={};
      if(state.format==='classic'&&!isActive&&foe.active?.cardId==='ex1-10'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)&&
        !foe.active.conditions?.sleep&&!foe.active.conditions?.paralysis&&!foe.active.conditions?.confusion)damage=Math.max(0,damage-10);
      if(isActive){
        if(!kartenvoy&&state.format==='classic'&&foe.active?.cardId==='ex1-10'&&!effects.abilitiesSuppressed(state,foeSide,foe.active,data.cardById)&&
          !foe.active.conditions?.sleep&&!foe.active.conditions?.paralysis&&!foe.active.conditions?.confusion)damage=Math.max(0,damage-10);
        if(state.format==='classic'&&damage>0&&attackerCard.types?.includes('Darkness'))
          damage+=10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(ref=>['hgss3-79','col1-86'].includes(ref.cardId)).length;
        if(state.format==='classic'&&damage>0&&!effects.spectralBreachActive(state,data.cardById,attacker)&&!miraculousWindActive(state)&&
          (attackerCard.types?.includes('Darkness')||/Dark/i.test(attackerCard.name||'')))
          damage+=10*(attacker.specialEnergy||[]).filter(r=>['ex1-93','ex9-86','ex10-96','ex11-103','ex13-94','ex16-87','dp2-119','dp3-129','dp5-93'].includes(r.cardId)).length;
        if(!kartenvoy)damage+=effects.modifierAmount(state,foeSide,defender,'damageTaken',data.cardById);
        if(state.format==='classic'&&damage>0){const metal=miraculousWindActive(state)?0:effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>['neo1-19','ecard1-159','ecard2-143'].includes(r.cardId)).length;if(metal&&!attackerCard.types?.includes('Metal'))damage=Math.max(0,damage-metal*10);}
        if(state.format==='classic'&&damage>0)damage=Math.max(0,damage-10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>['ex9-87','ex14-88','pop5-4'].includes(r.cardId)).length);
        if(result.damageRules?.ignoreWeakness&&damage>0){if(!result.damageRules?.ignoreEffects)damage+=effects.modifierAmount(state,foeSide,defender,'postWeaknessDamageTaken',data.cardById);if(s.sm12AlteredCreation)damage+=30;damage+=effects.swsh3ActiveDamageBonus(state,side,attacker,foeSide,defender,data.cardById);damage=effects.outgoingAttackDamage(state,side,attacker,foeSide,damage,data.cardById);if(!result.damageRules?.ignoreEffects)damage=Math.max(0,damage-effects.snap99MtReduction(state,side,attacker,foeSide,defender,data.cardById));}
        if(!result.damageRules?.ignoreWeakness){
          const beforeMatchup=damage,defCard=data.cardById(defender.cardId),resistance=defender.resistanceOverride||defCard?.resistance;
          if(!result.damageRules?.ignoreResistance&&!effects.dampeningShieldActive(state,data.cardById)&&state.format==='classic'&&activeStadium(state,defender)?.cardId!=='hgss3-76'&&beforeMatchup>0&&resistance&&effects.effectiveTypes(state,side,attacker,data.cardById).includes(resistance)){
            resistanceReason=`${resistance} resistance (${defCard?.resistanceValue||'-30'})`;
          }
          if(activeStadium(state,defender)?.cardId==='gym2-113'&&attackerCard.types?.includes('Water')&&data.cardById(defender.cardId)?.name?.startsWith("Blaine's"))result.damageRules={...result.damageRules,ignoreWeakness:true};
          // Plasma Frigate prevents Weakness, not Resistance or other effects.
          if(state.format==='classic'&&toolsOf(attacker).some(r=>r.cardId==='bw10-88')&&
              !attackerCard.pokemonEX&&data.cardById(defender.cardId)?.pokemonEX)damage+=30;
          if(state.format==='classic'&&Number(s.bw10IrisUntil||0)>=Number(state.turnNumber)&&isActive)
            damage+=10*Number(foe.prizesTaken||0);
          if(state.format==='classic'&&Number(attacker?.bw10NextAttackBonusUntil||0)>=Number(state.turnNumber)&&isActive)
            damage+=50;
          if(state.format==='classic'&&Number(attacker?.bw10LeafWallopUntil||0)>=Number(state.turnNumber)&&isActive&&attack.name==='Leaf Wallop')
            damage+=40;
          const noPlasmaWeakness=state.format==='classic'&&(
            pokemonOn(foe).some(p=>p.cardId==='bw11-12'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))&&
              (Object.values(defender.energy||{}).some(n=>Number(n)>0)||(defender.specialEnergy||[]).length>0)||activeStadium(state,defender)?.cardId==='bw8-124'&&effects.activeSpecialEnergy(state,defender,data.cardById).some(r=>['bw8-127','bw9-106','bw10-91'].includes(r.cardId))||Number(defender.bw9NoWeaknessUntil||0)>=Number(state.turnNumber));
          const oldWeakness=defender.weaknessOverride;
          if(noPlasmaWeakness)defender.weaknessOverride='__bw8_no_weakness__';
          try{damage=effects.attackDamageWithState(state,side,attacker,foeSide,defender,damage,data.cardById,kartenvoy,true,!!result.damageRules?.ignoreResistance,matchupTrace,!!result.damageRules?.ignorePrevention,result.damageRules?.matchupType);}finally{if(noPlasmaWeakness)defender.weaknessOverride=oldWeakness;}
          if(!kartenvoy&&state.format==='classic'&&damage>0&&Number(defender.sm3ScreechUntil||0)>=Number(state.turnNumber)&&
             defender.sm3ScreechSource===side)damage+=60; // AFTER Weakness and Resistance
          if(!kartenvoy&&state.format==='classic'&&Number(defender.xy11LockOn?.turn)===Number(state.turnNumber)&&
             defender.xy11LockOn.sourceSide===side&&damage>0)
            damage+=120; // AFTER Weakness and Resistance, before other damage modifiers.

          if(state.format==='classic'&&!result.damageRules?.ignoreEffects&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
            if(defender.cardId==='dp2-45'&&defender.conditions?.sleep)damage=Math.max(0,damage-40);
            if(defender.cardId==='dp2-25'&&isActive&&attackerCard.stage==='Stage 2')damage=Math.max(0,damage-20);
          }
          if(!result.damageRules?.ignoreResistance&&!effects.dampeningShieldActive(state,data.cardById)&&activeStadium(state,defender)?.cardId==='gym2-109'&&defender.resistanceOverride!==null&&data.cardById(defender.cardId)?.resistance&&attackerCard.types?.includes(data.cardById(defender.cardId).resistance))damage+=20;if(!result.damageRules?.ignoreResistance&&!effects.dampeningShieldActive(state,data.cardById)&&state.format==='classic'&&activeStadium(state,defender)?.cardId==='gym1-115'&&attackerCard.name?.startsWith("Brock's")&&damage>0){const defenderRes=data.cardById(defender.cardId)?.resistance;if(defenderRes&&attackerCard.types?.includes(defenderRes))damage+=30;}if(state.format==='classic'&&activeStadium(state,defender)?.cardId==='gym1-120'&&attackerCard.name?.startsWith("Lt. Surge's")){const heads=flipTurnCoin(state,side);state.log.push({type:'coin',side,reason:'Vermilion City Gym',heads,results:[heads]});if(heads&&damage>0)damage+=10;else if(!heads)attacker.damage=Number(attacker.damage||0)+10;}
        }
        if(state.format==='classic'&&damage>0){
          const rainbowCount=effects.activeSpecialEnergy(state,attacker,data.cardById).filter(ref=>ref.cardId==='ex4-88').length;damage=Math.max(0,damage-10*rainbowCount);
          const charms=activeToolsOf(state,attacker).filter(ref=>['ex4-74','ex15-81'].includes(ref.cardId));if(charms.length){damage+=10;for(const charm of charms)charm.strengthCharmUsedTurn=state.turnNumber;}
        }
        if(damage>0){
          // Frog Song adds 40 *after* Weakness and Resistance when the attack
          // actually damaged the Defending Pokémon, rather than multiplying
          // the bonus through the matchup calculation.
          if(state.format==='classic'&&['neo2-8','neo2-27'].includes(attackerCard.id)&&
            !effects.abilitiesSuppressed(state,side,attacker,data.cardById)&&
            !attacker.conditions?.sleep&&!attacker.conditions?.confusion&&!attacker.conditions?.paralysis&&
            [s,foe].flatMap(board=>pokemonOn(board)).filter(slot=>['Poliwag','Poliwhirl','Poliwrath','Politoed'].includes(data.cardById(slot.cardId)?.name)).length>3)damage+=40;
          if(!kartenvoy&&state.format==='classic'&&defender.dp1SandEject?.sourceSide===side&&Number(defender.dp1SandEject.turn)===Number(state.turnNumber))damage+=40;
          damage+=effects.modifierAmount(state,side,attacker,'postWeaknessAttackDamage',data.cardById)+effects.modifierAmount(state,side,attacker,'bwpSnarlDamage',data.cardById);
          // Great Encounters Mawile: Jaw Bite boosts only an attack that
          // actually hits the same Defending Pokemon on the next own turn.
          if(!kartenvoy&&state.format==='classic'&&defender.dp4JawBite?.sourceSide===side&&
             Number(defender.dp4JawBite.triggerTurn)===Number(state.turnNumber))damage+=20;
          if(state.format==='classic'){
            // Neo/e-Card Darkness Energy adds +10 AFTER Weakness/Resistance,
            // even on non-Dark attackers; EX-era Darkness Energy adds +10
            // BEFORE matchup but only on Darkness / 'Dark' named attackers.
            damage+=10*effects.activeSpecialEnergy(state,attacker,data.cardById).filter(r=>['neo1-104','ecard1-158','ecard2-142'].includes(r.cardId)).length;
            if(!kartenvoy&&defender.neoScreech&&state.turnNumber<=defender.neoScreech.expiresTurn)damage+=20;
          }
        }if(damage>0&&state.format==='classic'&&s.gymMistyBonusTurn===state.turnNumber&&attackerCard.name?.startsWith("Misty's"))damage+=20;if(damage>0&&state.format==='classic'&&s.gymCharity?.turn===state.turnNumber&&s.gymCharity.activeUid===attacker.uid)damage=Math.max(0,damage-Number(s.gymCharity.reduce||0));
      }
      // Fossil Haunter's Transparency is a passive coin flip on every incoming
      // attack (including status-only attacks). A heads prevents all effects.
      if(state.format==='classic'&&!result.damageRules?.ignoreEffects&&['ecard2-17','ecard2-H13','ex8-79'].includes(defender.cardId)&&Number(defender.damage||0)>0&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
        const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:defender.cardId==='ex8-79'?'EX Deoxys Fluff':'Aquapolis Fluff',heads,results:[heads]});
        if(heads){result.pendingEffects=[];result.damageRules={...result.damageRules,ignoreEffects:true};damage=0;}
      }
      const transparency=result.damageRules?.ignoreEffects||result.damageRules?.ignorePrevention?null:effects.findPassiveRule(state,foeSide,defender,'fossilTransparency',data.cardById);
      const transparencyHeads=!!transparency&&flipTurnCoin(state,foeSide);
      if(transparency)state.log.push({type:'coin',side:foeSide,heads:transparencyHeads,reason:'fossilTransparency',results:[transparencyHeads]});
      let guard=result.damageRules?.ignoreEffects?null:effects.attackIsPrevented(state,foeSide,defender,attacker,data.cardById);
      if(result.damageRules?.ignorePrevention&&guard)guard=null;
      if(transparencyHeads&&!result.damageRules?.ignorePrevention)guard={effects:true};if(guard?.maxDamage!=null&&damage>Number(guard.maxDamage))guard=null;if(guard?.minDamage!=null&&Math.max(0,damage-effects.modifierAmount(state,foeSide,defender,'damageReduction',data.cardById,attacker))<Number(guard.minDamage))guard=null;const preGuardDamage=damage;if(guard?.firstDamage&&preGuardDamage>0)effects.consumeDamageGuard(defender,'firstDamage');
      damage=guard||damage<=0?0:Math.max(0,damage-(result.damageRules?.ignoreEffects?0:effects.modifierAmount(state,foeSide,defender,'damageReduction',data.cardById,attacker)));
      if(state.format==='classic'&&!result.damageRules?.ignoreEffects&&
          ((['bw9-85','bw9-112'].includes(defender.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)&&attackerCard.abilities?.length)||
           (['bw9-118','bw10-20','bw11-66'].includes(defender.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)&&attackerCard.pokemonEX)))damage=0;
      if(state.format==='classic'&&data.cardById(attacker.cardId)?.pokemonEX&&pokemonOn(foe).some(p=>p.cardId==='bw8-90'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))&&effects.effectiveTypes(state,foeSide,defender,data.cardById).includes('Metal')&&!result.damageRules?.ignoreEffects)damage=0;
      if(state.format==='classic'&&!result.damageRules?.ignoreEffects){
        if(state.format==='classic'&&activeToolsOf(state,defender).some(r=>r.cardId==='bw10-89')&&
            !data.cardById(defender.cardId)?.pokemonEX&&
            (attackerCard.teamPlasma||activeToolsOf(state,attacker).some(r=>r.cardId==='bw9-104')))damage=0;
        if(!isActive&&pokemonOn(foe).some(p=>p.cardId==='bw9-47'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById)))damage=0;
        if(['bw9-22'].includes(defender.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById))damage=Math.max(0,damage-20);
        if(Number(defender.bw9PivotUntil||0)>=Number(state.turnNumber))damage+=20;
        if(Number(attacker?.bw9GrowlUntil||0)>=Number(state.turnNumber))damage=Math.max(0,damage-20);
      }
      if(!kartenvoy&&state.format==='classic'&&damage>0&&['dp2-116','pl1-119'].includes(defender.cardId)){
        let results=[];for(let i=0;i<50;i++){const heads=flipTurnCoin(state,foeSide);results.push(heads);if(!heads)break;damage=Math.max(0,damage-10);}
        state.log.push({type:'coin',side:foeSide,reason:'Armor Stone',heads:results.filter(Boolean).length,results});
      }
      if(state.format==='classic'&&damage>0&&['dp2-117','pl1-120'].includes(defender.cardId)&&Number(defender.damage||0)+damage>=maxHp(state,foeSide,defender)){
        let results=[];for(let i=0;i<50;i++){const heads=flipTurnCoin(state,foeSide);results.push(heads);if(!heads)break;attacker.damage=Number(attacker.damage||0)+10;}
        state.log.push({type:'coin',side:foeSide,reason:'Skull Stone',heads:results.filter(Boolean).length,results});
      }
      if(!kartenvoy&&damage>0&&Number(defender.neoDestinyReflectUntil||0)>=state.turnNumber){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Neo Destiny Reflect Shield',heads,results:[heads]});if(heads){damage=0;attacker.damage=Number(attacker.damage||0)+20;}}
      if(!kartenvoy)damage=gymDamageDefender(state,foeSide,defender,attacker,damage);
      // SM5 Ancient Crystal: attached Tool reduces damage to the four Regis
      // after Weakness and Resistance, with standard Tool suppression and
      // Shred-style ignore-effects respected. Not a global Metal shield.
      if(state.format==='classic'&&damage>0&&!result.damageRules?.ignoreEffects&&
         activeToolsOf(state,defender).some(ref=>ref.cardId==='sm5-118')&&
         ['Regirock','Regice','Registeel','Regigigas'].includes(data.cardById(defender.cardId)?.name))
        damage=Math.max(0,damage-30);
      if(!kartenvoy&&state.format==='classic'&&damage>0&&['ex1-26','ex1-43'].includes(defender.cardId)&&
         !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
        const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Hard Cocoon',heads,results:[heads]});
        if(heads)damage=Math.max(0,damage-30);
      }
      if(!kartenvoy&&state.format==='classic'&&damage>0&&Number(defender.ex1TearyEyesUntil||0)>=state.turnNumber)damage=Math.max(0,damage-10);
      if(state.format==='classic'){
        const metal=miraculousWindActive(state)?0:effects.activeSpecialEnergy(state,defender,data.cardById).filter(r=>(['neo1-19','ecard1-159','ecard2-143'].includes(r.cardId)||['ex9-88','ex1-94','ex10-97','ex11-107','ex13-95','ex16-88','dp2-120','dp3-130','dp5-95'].includes(r.cardId)&&data.cardById(defender.cardId)?.types?.includes('Metal'))).length;
        const xy5Shield=miraculousWindActive(state)||!data.cardById(defender.cardId)?.types?.includes('Metal')?0:effects.activeSpecialEnergy(state,defender,data.cardById).filter(r=>r.cardId==='xy5-143').length;
        damage=result.damageRules?.ignoreEffects?damage:Math.max(0,damage-(metal+xy5Shield)*10);
        // Aquapolis Dense Body / Energy Barrier: actual Basic-stage and
        // attached Basic Energy counts, not approximate generic modifiers.
        if(!result.damageRules?.ignoreEffects&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
          if(defender.cardId==='ecard2-33'&&attackerCard.stage==='Basic')damage=Math.max(0,damage-20);
          if(defender.cardId==='ecard2-95'){
            const basics=Object.values(defender.energy||{}).reduce((n,x)=>n+Number(x||0),0);
            damage=Math.max(0,damage-Math.min(20,basics*10));
          }
        }
        if(activeStadium(state,attacker)?.cardId==='neo1-97'&&attackerCard.types?.includes('Colorless'))damage=Math.max(0,damage-30);
      }
      if(state.format==='classic'&&damage>0&&!result.damageRules?.ignoreEffects&&activeToolsOf(state,defender).some(r=>['ex3-83','ex15-72'].includes(r.cardId)))damage=Math.max(0,damage-20);
      // EX16 Drake's Stadium: active Colorless Pokémon receive -10 after matchup.
      if(state.format==='classic'&&activeStadium(state,defender)?.cardId==='ex16-72'&&isActive&&data.cardById(defender.cardId)?.types?.includes('Colorless'))damage=Math.max(0,damage-10);
      if(!kartenvoy&&state.format==='classic'&&damage>0&&Number(defender.ex6ExpandUntil||0)>=state.turnNumber)damage=Math.max(0,damage-10);
      if(damage>0&&!result.damageRules?.ignoreEffects){const coinGuard=effects.findPassiveRule(state,foeSide,defender,'coinDamageGuard',data.cardById);if(coinGuard&&!['pgo-57','det1-9','sv6-96','sv6pt5-73','sv8pt5-45'].includes(data.cardById(defender.cardId)?.reprintOf||defender.cardId)){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,heads,reason:'coinDamageGuard',results:[heads]});if(heads)damage=coinGuard.preventAll?(result.damageRules?.ignorePrevention?damage:0):Math.max(0,damage-Number(coinGuard.reduction||0));}}
      if(state.format==='classic'&&damage>0&&!result.damageRules?.ignoreEffects){
        damage=effects.neoDiscoveryReduction(state,foeSide,side,attacker,damage,data.cardById);
        if(defender.neoSlime&&state.turnNumber<=defender.neoSlime.until){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Neo Discovery Slime',heads,results:[heads]});if(!heads)damage=0;}
      }
      if(activeStadium(state,defender)?.cardId==='SNAPFLORIO-112'&&!isActive)damage=0;
      if(state.format==='classic'&&!isActive&&state.sides[foeSide].active?.cardId==='neo4-45'&&Number(state.sides[foeSide].neoDestinyBenchGuardUntil||0)>=state.turnNumber)damage=0;
      // Apply printed Lental protection after Weakness, Resistance and ordinary modifiers.
      if(!result.damageRules?.ignoreEffects)damage=Math.max(0,damage-effects.lentalDefenseReduction(state,foeSide,defender,attackerCard,data.cardById));
      if(!kartenvoy&&state.format==='classic'&&damage>0&&defender===state.sides[foeSide].active){
      const refs=[defender.tool,...(defender.extraTools||[])].filter(Boolean),fruit=refs.find(ref=>ref.cardId==='SNAPFLORIO-115');
      if(fruit){if(defender.tool?.uid===fruit.uid)defender.tool=defender.extraTools?.shift()||null;
        else defender.extraTools=(defender.extraTools||[]).filter(ref=>ref.uid!==fruit.uid);
        state.sides[foeSide].discard.push(fruit);damage=0;
        state.log.push({type:'toolGuard',side:foeSide,toolId:fruit.cardId,prevented:true});}
    }
    if(!kartenvoy&&state.format==='classic'&&defender.cardId==='ex16-94'&&damage>0){
      damage=Math.max(0,damage-10*Number(defender.ex16FlygonShieldCount||0));
      delete defender.ex16FlygonShieldCount;
    }

    if(state.format==='classic'&&damage>0&&!result.damageRules?.ignoreEffects&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      if(defender.cardId==='dp3-11'){
        const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Cotton Spore',heads,results:[heads]});if(heads)damage=0;
      }
      if(defender.cardId==='dp3-109'&&(attacker.specialEnergy||[]).length)damage=0;
      if(defender.cardId==='dp3-52'){
        const basics=Object.keys(defender.energy||{}).filter(t=>Number(defender.energy[t])>0);
        if(basics.some(t=>effects.effectiveTypes(state,side,attacker,data.cardById).includes(t)))damage=Math.max(0,damage-40);
      }
      if(Number(defender.dp3ProtectUntil||0)>=state.turnNumber)damage=0;
      if(Number(defender.dp3MegatonShieldUntil||0)>=state.turnNumber)damage=Math.max(0,damage-40);
    }
    if(state.format==='classic'&&damage>0&&!result.damageRules?.ignoreEffects&&
       !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      if(defender.cardId==='xy4-50'&&Number(defender.damage||0)===0)
        damage=Math.max(0,damage-50);
      if(['xy4-65','xy4-65a'].includes(defender.cardId)&&(attacker?.specialEnergy||[]).length)
        damage=0;
    }
    if(!kartenvoy&&state.format==='classic'&&defender.cardId==='pl3-37'&&damage>=70&&Number(defender.damage||0)+damage>=maxHp(state,foeSide,defender)&&
       !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      damage=Math.max(0,maxHp(state,foeSide,defender)-10-Number(defender.damage||0));
      state.log.push({type:'pl3FocusWall',side:foeSide,remainingHp:10});
    }
    if(!kartenvoy&&state.format==='classic'&&defender.cardId==='pl4-69'&&damage>0&&damage<=30&&Number(defender.pl4HardenUntil||0)>=Number(state.turnNumber))damage=0;
    if(sv7Goad&&!matched.sv7GoadSwitched)damage=0;
    if(!result.damageRules?.ignoreEffects&&!result.damageRules?.ignorePrevention)damage=effects.det1EvasionDamage(state,foeSide,defender,damage,data.cardById,random);
    if(!result.damageRules?.ignoreEffects){damage=effects.sv7BerryDamage(state,foeSide,defender,attacker,damage,data.cardById);if(!result.damageRules?.ignorePrevention)damage=effects.sv7ImperviousDamage(state,foeSide,defender,attacker,damage,data.cardById);}
    defender.damage=Number(defender.damage||0)+damage;effects.snap99EvaluationRecord(state,side,defender,'damage',damage);
    // Bastiodon Counter Head returns exactly the actual attack damage as
    // damage counters, even when Bastiodon is knocked out by that hit.
    if(state.format==='classic'&&damage>0&&Number(defender.xy11CounterHead?.turn)===Number(state.turnNumber)&&
       attacker){
      attacker.damage=Number(attacker.damage||0)+damage;
      state.log.push({type:'xy11CounterHead',side:foeSide,sourceUid:defender.uid,targetUid:attacker.uid,damage});
    }
    // Beedrill's Allergic Shock applies only when the SAME Defending Pokémon
    // is damaged on the attacker's NEXT turn. It never bypasses a zero-damage
    // guard and retreat/evolution clears the condition as usual.
    if(state.format==='classic'&&damage>0&&defender.xy5AllergicShock?.side===side&&
       Number(defender.xy5AllergicShock.triggerTurn)===Number(state.turnNumber)){
      defender.damage=Math.max(Number(defender.damage||0),maxHp(state,foeSide,defender));
      state.log.push({type:'xy5AllergicShockKO',side,targetUid:defender.uid,cardId:defender.cardId});
      delete defender.xy5AllergicShock;
    }
    // Furious Fists Hawlucha-EX Counterattack: resolves before the KO check,
    // even when the damaged Active Hawlucha-EX will be knocked out.
    if(!hoodAttacker&&state.format==='classic'&&damage>0&&defender===foe.active&&defender.cardId==='xy3-64'&&attacker&&
       !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      attacker.damage=Number(attacker.damage||0)+20;
      state.log.push({type:'xy3Counterattack',side:foeSide,sourceUid:defender.uid,targetUid:attacker.uid,counters:2});
    }
    // Chesnaught's Spiky Shield reacts even if the hit itself knocks it out;
    // apply the return counters before checking either player's Prizes.
    if(!hoodAttacker&&state.format==='classic'&&damage>0&&(defender.cardId==='xy1-14'||(defender.cardId==='smp-SM236'&&defender===state.sides[foeSide].active))&&attacker&&
       !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      attacker.damage=Number(attacker.damage||0)+30;
      state.log.push({type:'spikyShield',side:foeSide,amount:30,sourceUid:defender.uid});
    }
    if(!hoodAttacker&&state.format==='classic'&&damage>0&&defender===foe.active&&defender.cardId==='pl2-49'&&
       !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)&&attacker){
      const energyTypes=Object.entries(attacker.energy||{}).filter(([,n])=>Number(n)>0).map(([type])=>type),special=attacker.specialEnergy||[];
      if(energyTypes.length||special.length){
        const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Rising Rivals Energy Shark',heads,results:[heads]});
        if(heads){if(special.length){const ref=attacker.specialEnergy.shift();if(!effects.snap99DiscardAttachedSpecial(state,s,attacker,ref,data.cardById))s.discard.push(ref);state.log.push({type:'pl2EnergyShark',side:foeSide,discarded:ref.cardId});}
          else if(energyTypes.length){const type=energyTypes[0];attacker.energy[type]--;effects.snap99DiscardAttachedBasic(state,s,attacker,type,1,data.cardById);state.log.push({type:'pl2EnergyShark',side:foeSide,discarded:type});}}
      }
    }
    if(state.format==='classic'&&damage>0)for(const ref of activeToolsOf(state,defender))if(ref.cardId==='dp6-129')ref.dp6BubbleCoatDamagedTurn=state.turnNumber;
    if(state.format==='classic'&&damage>0&&defender.cardId==='dp2-61'&&Number(defender.dp2SpikeArmorUntil||0)>=state.turnNumber){attacker.damage=Number(attacker.damage||0)+40;state.log.push({type:'dp2SpikeArmor',side:foeSide,target:attacker.cardId,amount:40});}
    if(!hoodAttacker&&damage>0&&state.format==='classic'&&defender===foe.active&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
      const priorConditions={...attacker.conditions};
      if(defender.cardId==='ex7-18')attacker.conditions={...(attacker.conditions||{}),poison:true};
      if(defender.cardId==='ex14-13'){
        attacker.conditions={...(attacker.conditions||{}),sleep:true};
        state.log.push({type:'ex14FluffyFur',side:foeSide,source:defender.cardId,status:'sleep'});
      }
      if(defender.cardId==='ex7-98')attacker.damage=Number(attacker.damage||0)+20;
      if(['ex2-2','ex2-57'].includes(defender.cardId))attacker.conditions={...(attacker.conditions||{}),poison:true};
      if(['ex2-15','ex2-65'].includes(defender.cardId))attacker.conditions={...(attacker.conditions||{}),burn:true};
      if(defender.cardId==='ex2-90')attacker.damage=Number(attacker.damage||0)+10;
      if(defender.cardId==='ex16-84'&&attacker){attacker.damage=Number(attacker.damage||0)+10;state.log.push({type:'ex16JaggedStone',side:foeSide,amount:10});}
      for(const [k,v] of Object.entries(attacker.conditions||{}))if(JSON.stringify(priorConditions[k])!==JSON.stringify(v)){attacker.sm10AbilityConditions=attacker.sm10AbilityConditions||{};attacker.sm10AbilityConditions[k]=JSON.stringify(v);}
    }
    if(damage>0&&state.format==='classic')for(const ref of toolsOf(attacker))if(ref.cardId==='ecard1-150')ref.strengthCharmUsedTurn=state.turnNumber;
    if(damage>0)effects.florioReactToAttackDamage?.(state,foeSide,defender,side,attacker,damage,data.cardById,random);
      if(state.format==='classic'&&damage>0&&attacker){
        if(!hoodAttacker&&defender.cardId==='SNAPFOUNJA-003'&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Swing Back',heads,results:[heads]});if(heads)attacker.damage=Number(attacker.damage||0)+20;}
        if(!hoodAttacker&&defender.cardId==='SNAPFOUNJA-020'&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Fever Spore',heads,results:[heads]});if(heads){defender.conditions={...(defender.conditions||{}),sleep:true};attacker.conditions={...(attacker.conditions||{}),sleep:true};}}
        if(defender.founjaWaitPreyUntil>=state.turnNumber){const types=Object.entries(attacker.energy||{});for(const [type,n] of types){effects.snap99DiscardAttachedBasic(state,s,attacker,type,Number(n),data.cardById);}for(const ref of attacker.specialEnergy||[])if(!effects.snap99DiscardAttachedSpecial(state,s,attacker,ref,data.cardById))s.discard.push(ref);for(const [type] of types)attacker.energy[type]=0;attacker.specialEnergy=[];state.log.push({type:'founjaWaitForPrey',side:foeSide,cardId:defender.cardId});}
      }
      if(state.format==='classic'&&damage>0){
        // Resolve reactive attacks before KO; Wobbuffet can counter even when
        // the incoming blow knocks it out.
        if(defender.neoCounter&&state.turnNumber<=defender.neoCounter.until){const heads=flipTurnCoin(state,foeSide);state.log.push({type:'coin',side:foeSide,reason:'Neo Discovery Counter',heads,results:[heads]});if(heads){const reflected=effects.attackDamageWithState(state,foeSide,defender,side,attacker,damage,data.cardById,false,false);attacker.damage=Number(attacker.damage||0)+Math.max(0,reflected);}}
        if(defender.neoSecretePoison&&state.turnNumber<=defender.neoSecretePoison.until){attacker.conditions={...(attacker.conditions||{}),poison:true};for(const b of s.bench)b.damage=Number(b.damage||0)+effects.neoDiscoveryReduction(state,side,foeSide,defender,10,data.cardById);}
      }
      if(damage>0&&s.gym2KogaPoisonTurn===state.turnNumber&&attackerCard.name?.startsWith("Koga's"))defender.conditions={...(defender.conditions||{}),poison:true};
      gymReactiveDamage(state,foeSide,defender,side,attacker,damage);
      if(state.format==='classic'&&damage>0&&defender===foe.active&&effects.effectiveTypes(state,foeSide,defender,data.cardById).includes('Darkness')&&attacker){for(const source of pokemonOn(foe)){if(!['me1-87','me1-148'].includes(source.cardId)||effects.abilitiesSuppressed(state,foeSide,source,data.cardById))continue;attacker.damage=Number(attacker.damage||0)+10;state.log.push({type:'me1SpitefulSwirl',side:foeSide,sourceUid:source.uid,targetUid:attacker.uid,amount:10});}}
      if(state.format==='classic'&&damage>0){
        // EX Unseen Forces reactive Stages of Evolution / Silver Sparkle.
        if(['ex10-105','dp3-37'].includes(defender?.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
          triggerAbilities(state,'damaged',foeSide,defender,{source:{side,uid:attacker?.uid,attack:attack.name},damage});
        }
        if(!hoodAttacker&&defender?.cardId==='ex10-26'&&Array.isArray(defender.stack)&&defender.stack.length>1&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)&&foe.active===defender){
          attacker.damage=Number(attacker.damage||0)+20;state.log.push({type:'ex10SpiralCounter',side:foeSide,amount:20});
        }
      }

      if(!hoodAttacker&&state.format==='classic'&&damage>0&&defender===foe.active&&['ex1-22','ex1-51'].includes(defender.cardId)&&
         !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){
        const amount=defender.cardId==='ex1-22'?20:10;attacker.damage=Number(attacker.damage||0)+amount;
        state.log.push({type:'ex1RoughSkin',side:foeSide,cardId:defender.cardId,amount});
      }
      if(damage>0){if(defender.cardId==='sm6-46'&&Number(defender.damage)>=maxHp(state,foeSide,defender))defender.sm6DamageKOOnTurn=state.turnNumber;defender.lastDamageSource={side,uid:attacker.uid,cardId:attacker.cardId,attack:true,turn:state.turnNumber,damage,damageKo:Number(defender.damage)>=maxHp(state,foeSide,defender),...(attack.effect?.type==='snap99VictoriousEmerge'&&defender===foe.active&&[state.stadium,state.snap99SecondStadium].some(st=>st?.cardId==='SNAP99-whirlpool')?{snap99Emerge:true}:{})};defender.neoDestinyLastHitAmount=damage;}
      if(damage>0&&defender.legendaryMirrorShellUntil>=state.turnNumber&&state.format==='classic'){attacker.damage=Number(attacker.damage||0)+damage;state.log.push({type:'legendaryMirrorShell',side:foeSide,amount:damage,cardId:defender.cardId});}
      if(damage>0&&state.format==='classic'&&defender===foe.active&&['ex12-78','ex13-91'].includes(defender.cardId))attacker.damage=Number(attacker.damage||0)+10;
      if(!hoodAttacker&&damage>0&&state.format==='classic'&&defender===foe.active&&defender.cardId==='ex12-70'&&
         !effects.abilitiesSuppressed(state,foeSide,defender,data.cardById))attacker.conditions={...(attacker.conditions||{}),poison:true};
      if(!hoodAttacker&&damage>0&&state.format==='classic'&&defender===foe.active&&['ex16-41','ex16-47'].includes(defender.cardId)&&!effects.abilitiesSuppressed(state,foeSide,defender,data.cardById)){attacker.damage=Number(attacker.damage||0)+10;state.log.push({type:'ex16RoughSkin',side:foeSide,cardId:defender.cardId,amount:10});}
      // Sun & Moon Poison Barb is a reactive Tool, not an Ability.
      if(state.format==='classic'&&damage>0&&defender===foe.active&&attacker&&
          activeToolsOf(state,defender).some(ref=>ref.cardId==='sm1-124')&&
          !effects.statusIsPrevented(state,attacker,data.cardById,'poison')){
        attacker.conditions={...(attacker.conditions||{}),poison:{amount:10}};if(attacker.sm10AbilityConditions)delete attacker.sm10AbilityConditions.poison;
        state.log.push({type:'sm1PoisonBarb',side:foeSide,attackerUid:attacker.uid});
      }
      if(damage>0&&defender.retaliate&&(defender.retaliate.expiresTurn==null||state.turnNumber<=defender.retaliate.expiresTurn)&&(!defender.retaliate.sm10Counters||!effects.metalGogglesActive(state,side,attacker,data.cardById))){const amount=defender.retaliate.reflectActual?damage:Number(defender.retaliate.amount||0);attacker.damage=Number(attacker.damage||0)+amount;state.log.push({type:'retaliate',side:foeSide,amount,cardId:defender.cardId});}
      if(state.format==='classic')foe.neoObservedAttack={turn:state.turnNumber,cardId:attackSourceCard.id,attackIndex:matched.attackIndex,witnesses:pokemonOn(foe).map(x=>x.uid)};
      if(state.format==='classic')attacker.pl1LastAttackTurn=state.turnNumber;
      state.log.push({type:'attack',side,sourceUid:attacker.uid,sourceBenchIndex:state.snap99Duel?.positions[side]??(matched.sourceUid?attacker.benchSlot:undefined),cardId:attackerCard.id,attack:attack.name,damage,damageReason:[damage===0?resistanceReason:'',matchupTrace.weakness||'',attack.effect?.rule==='founja:swiftBeak'&&Number(attacker.movedToActiveTurn)===Number(state.turnNumber)?'Bench → Active this turn: +80':''].filter(Boolean).join(' · '),target:isActive&&!state.snap99Duel?'active':'bench',benchIndex:isActive&&state.snap99Duel?state.snap99Duel.positions[foeSide]:defender.benchSlot});s.lastAttackName=attack.name;if(attack.effect?.rule==='swsh7YogaLoop')s.swsh7YogaLoopTurn=s.turnCount;s.lastAttackTurn=state.turnNumber;s.lastAttackOwnTurn=s.turnCount;s.lastAttackCardId=attackerCard.id;s.lastAttackUid=attacker.uid;s.attackCounts=s.attackCounts||{};s.attackCounts[attack.name]=Number(s.attackCounts[attack.name]||0)+1;attacker.attackUseCount=Number(attacker.attackUseCount||0)+1;
      if(damage>0&&state.format==='classic'&&defender===foe.active&&
        !effects.guardianOfLove(state,side,attacker,data.cardById)&&pokemonOn(foe).some(p=>p.cardId==='pl2-29'&&!effects.abilitiesSuppressed(state,foeSide,p,data.cardById))&&!effects.metalGogglesActive(state,side,attacker,data.cardById)){
        attacker.damage=Number(attacker.damage||0)+20;
        state.log.push({type:'pl2Territoriality',side:foeSide,counters:2});
      }
      if(damage>0&&state.format==='classic'&&defender===foe.active&&activeToolsOf(state,defender).some(r=>r.cardId==='bw3-94')){attacker.damage=Number(attacker.damage||0)+20;state.log.push({type:'bw3RockyHelmet',side:foeSide,amount:20});}
      // Dangerous Energy puts two DAMAGE COUNTERS on an attacking Pokemon-EX
      // for each attached copy, even when the holder is knocked out. The
      // defender must be a Darkness Pokemon in the Active position.
      if(state.format==='classic'&&damage>0&&defender===foe.active&&attacker&&
         data.cardById(attacker.cardId)?.pokemonEX&&
         effects.effectiveTypes(state,foeSide,defender,data.cardById).includes('Darkness')){
        const copies=effects.activeSpecialEnergy(state,defender,data.cardById).filter(r=>r.cardId==='xy7-82').length;
        if(copies){attacker.damage=Number(attacker.damage||0)+20*copies;
          state.log.push({type:'xy7DangerousEnergy',side:foeSide,targetUid:attacker.uid,counters:2*copies});}
      }
      if(damage>0){const eventData={attacker:attacker,damage,source:{side,attack:true,uid:attacker.uid,cardId:attacker.cardId}};triggerAbilities(state,'damagedByAttack',foeSide,defender,eventData);if(['dp3-73','dp3-101'].includes(defender.cardId))triggerAbilities(state,'damaged',foeSide,defender,eventData);triggerPersistent(state,'damagedByAttack',foeSide,defender,eventData);}
      if(sv6FestivalLead(state,side,attacker)&&attacker===s.active&&!state.xy5BarrageSecond&&!state.xy5BarragePending)state.xy5BarragePending={side,turn:state.turnNumber,sourceUid:attacker.uid,sourceCardId:attacker.cardId,festival:true,attackIndex:matched.attackIndex,attackCardId:matched.attackCardId};
      if(state.format==='classic'&&(data.cardById(attacker.cardId)?.ancientTrait?.name==='Ω Barrage'||data.cardById(attacker.cardId)?.abilities?.some(a=>a.effect?.rule==='swsh7FluffyBarrage')&&!effects.abilitiesSuppressed(state,side,attacker,data.cardById))&&
         !state.xy5BarrageSecond&&!state.xy5BarragePending)
        state.xy5BarragePending={side,turn:state.turnNumber,sourceUid:attacker.uid,...(data.cardById(attacker.cardId)?.abilities?.some(a=>a.effect?.rule==='swsh7FluffyBarrage')?{fluffy:true,sourceCardId:attacker.cardId}:{})};
      if(guard?.effects||Number(defender.neoDestinyPreventEffectsUntil||0)>=state.turnNumber||effects.attackEffectsPrevented(state,foeSide,defender,attacker,data.cardById)||state.sides[foeSide].active!==defender&&attack.effect?.rule!=='swsh7YogaLoop'&&!result.pendingEffects?.some(e=>e.type==='neoRule'&&e.rule==='base5:stare'))context.preventedTargets=new Set([defender.uid,...[state.sides[foeSide].active?.uid].filter(Boolean)]);context.dealtDamage=damage;
      if(state.format==='classic'&&damage>0&&defender.cardId==='SNAPFLORIO-005'&&Object.values(defender.energy||{}).some(n=>Number(n)>0))result.pendingEffects.unshift({type:'lentalRule',rule:'pinsirWait114',defenderUid:defender.uid,damage});
      for(let i=0;i<result.pendingEffects.length;i++){effects.applyEffect(result.pendingEffects[i],context);if(state.phase==='effectChoice'){state.pendingChoice.afterEffects=[...(state.pendingChoice.afterEffects||[]),...result.pendingEffects.slice(i+1)];state.pendingChoice.resume='attack';state.pendingChoice.isAttack=true;return state;}}
      if(matched.sourceUid&&attacker!==s.active){attacker.conditions={};delete attacker.sm10AbilityConditions;}
      finalizeAttackResult(state);
      if(repeatEffect){const paused=resolveKnockOut(state,'repeatAttack','attack');if(paused)return state;finishRepeatAttack(state);return state;}
      const paused=resolveKnockOut(state,'endTurn','attack');
      if(!paused&&state.phase==='battle'&&(state.snap99DuelEnding||!(attacker?.dp7LinkLightningReady===state.turnNumber)))endTurn(state);
      return state;
  }

  function cloneState(state){return JSON.parse(JSON.stringify(state));}
  function restoreState(state,snapshot){for(const key of Object.keys(state))delete state[key];Object.assign(state,cloneState(snapshot));return state;}
  function effectContainsCoin(effect){if(!effect||typeof effect!=='object')return false;const type=String(effect.type||'');if(effect.swsh4CoinCopy||type.startsWith('coin')||['allHeadsEffect','allHeadsBonus','attackCoinGate','coinAttackGate','coinAnyHeadsGate','snap99LostBubble'].includes(type))return true;if(Array.isArray(effect.effects)&&effect.effects.some(effectContainsCoin))return true;if(effect.heads&&effectContainsCoin(effect.heads))return true;if(effect.tails&&effectContainsCoin(effect.tails))return true;if(effect.effect&&effectContainsCoin(effect.effect))return true;if(Array.isArray(effect.options)&&effect.options.some(x=>effectContainsCoin(x?.effect)))return true;return false;}
  function rerollContext(state,side,action){
    if(!state||!action)return null;
    if(state.phase==='effectChoice'){
      const p=state.pendingChoice;if(!p||p.special==='coinReroll')return null;
      const scope=p.resume==='trainer'?'trainer':(p.resume==='attack'||p.isAttack?'attack':null);if(!scope||!effectContainsCoin(p.effect))return null;
      const ownerSide=p.originSide||side,subject=scope==='attack'?(findSlotByUid(state,ownerSide,p.sourceUid)||state.sides[ownerSide].active):null;return {ownerSide,scope,subject};
    }
    if(action.type==='attack'){
      const slot=attackSource(state,side,action),sourceCard=data.cardById(action.attackCardId||slot?.cardId),attack=sourceCard?.attacks?.[action.attackIndex];if(!slot||!effectContainsCoin(attack?.effect))return null;return {ownerSide:side,scope:'attack',subject:slot};
    }
    if(action.type==='trainer'){
      const card=data.cardById(action.cardId);if(!effectContainsCoin(card?.effect))return null;return {ownerSide:side,scope:'trainer',subject:null};
    }
    return null;
  }
  // Neo Discovery Spikes reacts to a Benched Pokemon becoming Active on its
  // own turn. Observe the state transition for all switch and promotion paths.
  function neoSpikesAfterAction(state,before){
    if(state.format!=='classic')return;
    let hit=false;
    for(const side of ['player','opponent']){
      const ss=state.sides[side],old=before[side];if(!old||state.activeSide!==side||!ss.active||ss.active.uid===old.uid||!old.bench.has(ss.active.uid))continue;
      const foe=state.sides[side==='player'?'opponent':'player'];
      for(const slot of pokemonOn(foe)){
        if(!['neo2-2','neo2-21'].includes(slot.cardId)||effects.abilitiesSuppressed(state,foe.id,slot,data.cardById)||slot.conditions?.sleep||slot.conditions?.confusion||slot.conditions?.paralysis)continue;
        ss.active.damage=Number(ss.active.damage||0)+10;state.log.push({type:'neoEffect',side:foe.id,rule:'Spikes',targetCardId:ss.active.cardId,amount:10});hit=true;
      }
    }
    if(hit)resolveKnockOut(state,null,'effect');
  }
  // Aerodactyl ex Primal Lock: tools are discarded immediately on entering play.
  function sandstormToolLock(state){
    if(state.format!=='classic')return;
    for(const owner of ['player','opponent']){
      const holder=pokemonOn(state.sides[owner]).some(p=>p.cardId==='ex2-94'&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
      if(!holder)continue;
      const enemy=state.sides[owner==='player'?'opponent':'player'];
      for(const slot of pokemonOn(enemy)){
        const worn=toolsOf(slot);if(worn.length){enemy.discard.push(...worn);slot.tool=null;slot.extraTools=[];state.log.push({type:'ex2PrimalLock',side:owner,removed:worn.map(x=>x.cardId)});}
      }
    }
  }
  function normalizePrismStarDiscard(state){
    if(state.format!=='classic')return;
    for(const side of ['player','opponent']){
      const ss=state.sides[side],kept=[];
      for(const ref of ss.discard||[]){
        if(data.cardById(ref?.cardId)?.prismStar){
          // Preserve original uid and return it only to the owner's Lost Zone.
          const owner=ref.ownerSide&&state.sides[ref.ownerSide]?ref.ownerSide:side;
          state.sides[owner].lostZone.push(ref);
          state.log.push({type:'prismStarLostZone',side:owner,cardId:ref.cardId,uid:ref.uid});
        }else kept.push(ref);
      }
      ss.discard=kept;
    }
  }
  // Surprise Spores tracks physical hand-to-discard transfers and effect ownership.
  function swsh12SporesSource(state,side,action){
    if(state.format!=='classic')return null;
    const active=state.activeSide, pending=state.pendingChoice;
    if(action.type==='effectChoice'){
      if(!pending||pending.originSide!==active)return null;
      const t=data.cardById(pending.trainerRef?.cardId);
      if(t)return ['Item','Supporter'].includes(t.trainerType)?active:null;
      if(pending.isAttack||pending.isAbility||pending.swsh12SporesSource===active)return active;
      return null;
    }
    if(state.phase!=='battle'||side!==active)return null;
    if(action.type==='attack')return active;
    if(action.type==='trainer'){
      const t=data.cardById(action.cardId||state.sides[side].hand[action.handIndex]?.cardId);
      return ['Item','Supporter'].includes(t?.trainerType)?active:null;
    }
    if(action.type==='ability'){
      const slot=slotForTarget(state.sides[side],action.target,action.benchIndex),a=abilitiesFor(data.cardById(slot?.cardId),slot,state)[action.abilityIndex||0];
      return a?.printedPowerType==='ability'?active:null;
    }
    if(['evolve','bench','abilityDiscard','sm8HandAbility','sm11ElectricSwamp'].includes(action.type))return active;
    return null;
  }
  function neoMonitoredAction(state,side,action){
    if(state.format!=='classic')return neoMonitoredActionRaw(state,side,action);
    const unions=['player','opponent'].flatMap(who=>pokemonOn(state.sides[who]).filter(p=>p.vUnionParts?.length===4).map(p=>({who,uid:p.uid,parts:p.vUnionParts.map(r=>({...r})),cardId:p.cardId})));
    if(!unions.length)return neoMonitoredActionRaw(state,side,action);
    const zones=['hand','deck','discard','lostZone','prizes'];
    const old=new Set(['player','opponent'].flatMap(w=>zones.flatMap(z=>(state.sides[w][z]||[]).map(r=>r.uid))));
    const result=neoMonitoredActionRaw(state,side,action);
    for(const u of unions){
      if(['player','opponent'].some(w=>pokemonOn(state.sides[w]).some(p=>p.uid===u.uid&&p.vUnionParts?.length===4)))continue;
      const board=state.sides[u.who];let destination=null;
      for(const who of [u.who,u.who==='player'?'opponent':'player'])for(const zone of zones){const list=state.sides[who][zone];if(!list)continue;const i=list.findIndex(r=>r.cardId===u.cardId&&(r.uid===u.uid||!old.has(r.uid)));if(i>=0&&!destination)destination={list,i};}
      // Generic move/KO paths transfer the logical card. Preserve every other physical piece in the same destination.
      if(destination){destination.list.splice(destination.i,1,...u.parts.map(r=>({...r})));}
      else{board.discard.push(...u.parts.map(r=>({...r})));state.log.push({type:'vUnionFallbackDiscard',side:u.who,cardId:u.cardId});}
    }
    enforceHandLimit(state);
    return result;
  }
  function neoMonitoredActionRaw(state,side,action){
    const sporesSource=swsh12SporesSource(state,side,action),sporesOwner=sporesSource==='player'?'opponent':'player';
    const sporesHand=sporesSource?(state.sides[sporesOwner].hand||[]).filter(r=>data.cardById(r.cardId)?.battleEnabled&&data.cardById(r.cardId)?.abilities?.some(a=>a.effect?.rule==='swsh12SurpriseSpores')&&!effects.abilitiesSuppressed(state,sporesOwner,r,data.cardById,'hand')):[];
    const before=Object.fromEntries(['player','opponent'].map(who=>{
      const board=state.sides[who];if(state.snap99DuelProjected&&state.snap99Duel){const virtualIndex=Number(state.snap99Duel.positions[who]),realActive=board.bench.find(p=>Number(p.benchSlot)===virtualIndex);return [who,{uid:realActive?.uid,bench:new Set([...board.bench.filter(p=>p!==realActive),board.active].filter(Boolean).map(p=>p.uid))}];}
      return [who,{uid:board.active?.uid,bench:new Set((board.bench||[]).map(p=>p.uid))}];
    }));
    const healingBefore=Object.fromEntries(['player','opponent'].map(who=>[who,Object.fromEntries(pokemonOn(state.sides[who]).map(p=>[p.uid,Number(p.damage||0)]))]));
    const snap99TurnOwner=state.activeSide;const turnOfAction=state.turnNumber;
    const sm11Attachments=effects.sm11ReturnSnapshot(state,data.cardById);
    const sv65Recovery=effects.sv65RecoverySnapshot(state);
    // Public, per-Pokemon denial history. Opponent-caused loss only; no hidden
    // cards, no self-paid attack/retreat costs, and no KO/removed slot records.
    const origin=state.phase==='effectChoice'?(state.pendingChoice?.originSide||side):side;
    const deniedOwner=origin==='player'?'opponent':'player';
    const attachedCards=p=>Object.values(p.energy||{}).reduce((n,v)=>n+Math.max(0,Number(v)||0),0)+(p.specialEnergy||[]).length;
    const denialBefore=state.format==='classic'?new Map(pokemonOn(state.sides[deniedOwner]).map(p=>[p.uid,attachedCards(p)])):null;
    const snap99LogStart=state.log.length;
    const primaryBefore=state.stadium?.uid;
    if(state.format==='classic'&&action.type==='attack')state.snap99AttackSerial=Number(state.snap99AttackSerial||0)+1;
    const wpTowerBefore=effects.wpTowerSnapshot(state);
    const result=applyActionRaw(state,side,action);
    if(['player','opponent'].some(w=>['neo3-17','neo3-22','neo3-27'].includes(state.sides[w].active?.cardId)))effects.applyContinuousRules(state,data.cardById);
    effects.wpTowerRestore(state,wpTowerBefore,data.cardById);
    if(state.snap99Duel&&state.phase==='battle'&&state.turnNumber===turnOfAction){snap99DuelRestore(state,true);endTurn(state);}
    else if(state.snap99Duel)snap99DuelRestore(state,state.phase==='finished');
    if(state.snap99DuelEnding&&state.phase==='battle'&&state.turnNumber===turnOfAction)endTurn(state);
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of state.sides[who].bench)if(p.snap99TransformCard)delete p.snap99TransformCard;
    if(state.snap99SecondStadium&&primaryBefore&&primaryBefore!==state.stadium?.uid){if(!state.stadium){state.stadium=state.snap99SecondStadium;delete state.snap99SecondStadium;}else effects.snap99DiscardSecond(state,side);}

    if(['sv6-149','sv8pt5-108'].includes(state.stadium?.cardId))effects.applyContinuousRules(state,data.cardById);
    if(sporesSource&&state.phase==='effectChoice'&&state.pendingChoice?.originSide===sporesSource&&state.turnNumber===turnOfAction)state.pendingChoice.swsh12SporesSource=sporesSource;
    if(sporesHand.length&&sporesHand.some(r=>state.sides[sporesOwner].discard.some(d=>d.uid===r.uid)))
      state.swsh12SporesPending={source:sporesSource,owner:sporesOwner,turn:turnOfAction};
    // Wait until the triggering attack/Trainer/Ability finishes its choices.
    // E.g. Jessie & James still has its own mandatory discard after the
    // defender chooses Amoonguss. Emptying the hand mid-choice would stall it.
    const spores=state.swsh12SporesPending;
    if(spores&&(state.phase!=='effectChoice'||state.turnNumber!==spores.turn||state.pendingChoice?.special==='chooseClassicPrize')){
      delete state.swsh12SporesPending;
      const board=state.sides[spores.source],discarded=board.hand.splice(0);
      board.discard.push(...discarded);
      state.log.push({type:'swsh12SurpriseSpores',side:spores.owner,discarded:discarded.length});
    }
    if(state.cel25cOpenPrizes)for(const who of ['player','opponent'])for(const ref of state.sides[who].prizes||[])ref.faceUp=true;
    for(const owner of ['player','opponent']){
      const incoming=state.sides[owner].active,previous=before[owner];
      if(incoming&&previous&&incoming.uid!==previous.uid&&(previous.uid||previous.bench.has(incoming.uid))&&!state.log.slice(snap99LogStart).some(l=>l.type==='snap99LavaEntry'&&l.targetUid===incoming.uid))effects.snap99LavaEntry(state,state.sides[owner]);
      if(incoming&&previous&&incoming.uid!==previous.uid&&previous.bench.has(incoming.uid)&&!state.log.slice(snap99LogStart).some(l=>l.type==='snap99WaterfallEntry'&&l.targetUid===incoming.uid))effects.snap99WaterfallEntry(state,state.sides[owner]);
      if(incoming&&previous&&incoming.uid!==previous.uid&&previous.bench.has(incoming.uid))
        {incoming.movedToActiveTurn=turnOfAction;if(incoming.cardId==='sm8-144'&&state.activeSide===owner&&state.turnNumber===turnOfAction&&state.phase==='battle'&&incoming.sm8PathUsed!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)&&state.sides[owner].bench.some(p=>Object.values(p.energy||{}).some(n=>n>0)||(p.specialEnergy||[]).length)){incoming.sm8PathUsed=turnOfAction;effects.applyEffect({type:'sm7Rule',rule:'sm8PathLife'},effectContext(state,owner,{},incoming));}}
    }
    if(state.format==='classic'&&state.turnNumber===turnOfAction){
      const owner=state.activeSide,board=state.sides[owner],outgoing=board.bench.find(p=>p.uid===before[owner].uid),incoming=board.active;
      if(incoming&&['me1-100','me1-163','me1-181','mep-11'].includes(incoming.cardId)&&before[owner].bench.has(incoming.uid)&&incoming.uid!==before[owner].uid){
        const sources=pokemonOn(board).filter(p=>p.cardId==='me1-101'&&p.me1AssistTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,p,data.cardById));
        if(sources.length)board.me1AssistPending={turn:turnOfAction,targetUid:incoming.uid,uids:sources.map(p=>p.uid)};
      }
      if(outgoing&&['me1-38','me1-141'].includes(outgoing.cardId)&&outgoing.me1ReloadTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,outgoing,data.cardById)){
        outgoing.me1ReloadTurn=turnOfAction;board.me1ReloadPending={uid:outgoing.uid,turn:turnOfAction};
      }
      if(state.phase==='battle'&&board.me1ReloadPending){const pending=board.me1ReloadPending;delete board.me1ReloadPending;const source=board.bench.find(p=>p.uid===pending.uid);
        if(pending.turn===turnOfAction&&source&&!effects.abilitiesSuppressed(state,owner,source,data.cardById)){const ability=data.cardById(source.cardId)?.abilities?.find(a=>a.event==='me1MovedBench');if(ability){effects.applyEffect(ability.effect,{...effectContext(state,owner,{},source),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}}}
      }
    }
    if(state.format==='classic'&&state.turnNumber===turnOfAction&&state.phase==='battle'){
      const owner=state.activeSide,board=state.sides[owner],pending=board.me1AssistPending;
      if(pending){if(pending.turn!==turnOfAction||board.active?.uid!==pending.targetUid)delete board.me1AssistPending;else{
        while(pending.uids.length&&state.phase==='battle'){const uid=pending.uids.shift(),source=pokemonOn(board).find(p=>p.uid===uid);if(!source||effects.abilitiesSuppressed(state,owner,source,data.cardById))continue;source.me1AssistTurn=turnOfAction;const ability=data.cardById(source.cardId)?.abilities?.find(a=>a.event==='me1LatiasPromoted');if(ability){effects.applyEffect(ability.effect,{...effectContext(state,owner,{},source),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}}}if(!pending.uids.length)delete board.me1AssistPending;
      }}
    }
    if(state.format==='classic'&&state.turnNumber===turnOfAction&&state.phase==='battle'){
      const owner=state.activeSide,board=state.sides[owner],incoming=board.active;
      const sv4Moved=incoming&&before[owner].uid!==incoming.uid&&before[owner].bench.has(incoming.uid)&&incoming.sv4MovedUsedTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)?data.cardById(incoming.cardId)?.abilities?.find(a=>a.event==='sv4MovedActive'):null;
      if(sv4Moved&&(sv4Moved.effect.rule!=='sm11BurningRoad'||board.bench.some(p=>Number(p.energy?.Fire||0)>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,'Fire',p,data.cardById,state))))){
        incoming.sv4MovedUsedTurn=turnOfAction;effects.applyEffect(sv4Moved.effect,{...effectContext(state,owner,{},incoming),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}
      }
      if(incoming&&before[owner].uid!==incoming.uid&&before[owner].bench.has(incoming.uid)&&["sv2-134","sv4pt5-183"].includes(incoming.cardId)&&incoming.sv2AssaultTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)&&state.sides[owner==='player'?'opponent':'player'].bench.some(p=>data.cardById(p.cardId)?.stage==='Basic')){
        incoming.sv2AssaultTurn=turnOfAction;effects.applyEffect({type:'sm7Rule',rule:'sv2Assault'},{...effectContext(state,owner,{},incoming),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}
      }
      if(incoming&&before[owner].uid!==incoming.uid&&before[owner].bench.has(incoming.uid)&&['swsh10-134','swsh10-180'].includes(incoming.cardId)&&incoming.swsh10FrontierTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)&&board.bench.some(p=>Object.values(p.energy||{}).some(n=>Number(n)>0)||(p.specialEnergy||[]).length)){
        incoming.swsh10FrontierTurn=turnOfAction;effects.applyEffect({type:'sm7Rule',rule:'swsh10FrontierRoad'},{...effectContext(state,owner,{},incoming),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}
      }
      if(incoming&&before[owner].uid!==incoming.uid&&before[owner].bench.has(incoming.uid)&&['swsh1-34','swsh45sv-SV017'].includes(incoming.cardId)&&incoming.swsh1LiberoTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)&&(Number(board.energyDiscard?.Fire||0)>0||board.discard.some(x=>data.cardById(x.cardId)?.basicEnergy&&data.cardById(x.cardId)?.subtype==='Fire'))){
        incoming.swsh1LiberoTurn=turnOfAction;effects.applyEffect({type:'sm7Rule',rule:'sm12DiscardAttach',left:2,energyType:'Fire',sourceSelf:true,optional:true},{...effectContext(state,owner,{},incoming),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}
      }
      if(incoming&&before[owner].uid!==incoming.uid&&before[owner].bench.has(incoming.uid)&&['sm11-25','sm11-216','sm11-238','swsh4-174','swshp-SWSH043'].includes(incoming.cardId)&&incoming.sm11BurningRoadTurn!==turnOfAction&&!effects.abilitiesSuppressed(state,owner,incoming,data.cardById)&&board.bench.some(p=>Number(p.energy?.[['swsh4-174','swshp-SWSH043'].includes(incoming.cardId)?'Fighting':'Fire']||0)>0||(p.specialEnergy||[]).some(r=>effects.attachedSpecialProvidesType(r,['swsh4-174','swshp-SWSH043'].includes(incoming.cardId)?'Fighting':'Fire',p,data.cardById,state)))){
        incoming.sm11BurningRoadTurn=turnOfAction;effects.applyEffect({type:'sm7Rule',rule:'sm11BurningRoad',energyType:['swsh4-174','swshp-SWSH043'].includes(incoming.cardId)?'Fighting':'Fire'},{...effectContext(state,owner,{},incoming),isAbility:true});if(state.phase==='effectChoice'){state.pendingChoice.resume='ability';state.pendingChoice.isAbility=true;}
      }
    }
    // XY3 Herbal/Strong Energy may only remain on a Pokémon of the printed
    // type. Evolving or changing its type must immediately discard it; a
    // retained off-type Strong Energy must never provide an attack bonus.
    if(state.format==='classic')for(const owner of ['player','opponent']){
      const board=state.sides[owner];for(const pokemon of pokemonOn(board)){
        const types=data.cardById(pokemon.cardId)?.types||[],kept=[];
        for(const ref of pokemon.specialEnergy||[]){
          if(!effects.specialEnergyTextActive(state,ref,data.cardById)){kept.push(ref);continue;}
          const mon=data.cardById(pokemon.cardId),wrongStrike=effects.teamEnergyRecipientEligible(ref,pokemon,data.cardById)===false;
          if(wrongStrike){board.discard.push(ref);state.log.push({type:'swsh5StrikeEnergyDiscard',side:owner,cardId:ref.cardId});continue;}
          if(['ex8-95','ex15-89','pop4-10'].includes(ref.cardId)&&(!['Stage 1','Stage 2'].includes(mon?.stage)||mon?.pokemonEx)){board.discard.push(ref);state.log.push({type:'scrambleEnergyDiscard',side:owner,cardId:ref.cardId});continue;}
          const required=ref.cardId==='xy9-113'?'Water':ref.cardId==='xy8-151'?'Fire':ref.cardId==='xy3-103'?'Grass':['xy3-104','xy10-115'].includes(ref.cardId)?'Fighting':ref.cardId==='xy4-112'?'Psychic':ref.cardId==='xy5-143'?'Metal':ref.cardId==='xy5-144'?'Fairy':ref.cardId==='xy6-97'?'Dragon':null;
          if(required&&!types.includes(required)){
            board.discard.push(ref);state.log.push({type:'xy3SpecialEnergyDiscard',side:owner,uid:ref.uid,reason:'ineligibleAttachedType',cardId:ref.cardId});
          }else kept.push(ref);
        }
        pokemon.specialEnergy=kept;
        for(const [id,status] of [['swsh6-157','poison'],['swsh6-159','paralysis']])if(kept.some(ref=>ref.cardId===id&&effects.specialEnergyTextActive(state,ref,data.cardById)))delete (pokemon.conditions||{})[status];
      }
    }
    // Team Flare Tools keep their original owner's discard destination even
    // when knocked off an opponent's EX by damage, Xerosic or Tool removal.
    if(state.format==='classic')for(const who of ['player','opponent']){
      const sideState=state.sides[who],keep=[];
      for(const ref of sideState.discard||[]){const owner=ref?.ownerSide;
        if(['xy4-97','xy4-98'].includes(ref?.cardId)&&owner&&owner!==who&&state.sides[owner])state.sides[owner].discard.push(ref);
        else keep.push(ref);}
      sideState.discard=keep;
    }
    // Alpha Recovery doubles healing actually received in this action,
    // including resolved choices and Trainer/attack/evolution heals.
    if(state.format==='classic')for(const who of ['player','opponent'])for(const p of pokemonOn(state.sides[who])){
      const old=healingBefore[who][p.uid];
      if(old!=null&&Number(p.damage||0)<old){p.xy8HealedTurn=turnOfAction;if(effects.effectiveTypes(state,who,p,data.cardById).includes('Water'))state.sides[who].smpWaterHealedTurn=turnOfAction;}
      if(old==null||data.cardById(p.cardId)?.ancientTrait?.name!=='α Recovery')continue;
      const healed=Math.max(0,Number(old)-Number(p.damage||0));
      if(healed&&!effects.healingIsBlocked(state,p,data.cardById)){
        const extra=Math.min(healed,Number(p.damage||0));p.damage-=extra;
        state.log.push({type:'xy5AlphaRecovery',side:who,targetUid:p.uid,extraHealed:extra});
      }
    }
    for(const owner of ['player','opponent'])for(const p of pokemonOn(state.sides[owner]))if(p.snap99FrozenMelody&&p.cardId!=='SNAP99-144')delete p.snap99FrozenMelody;
    if(state.format==='classic'&&state.turnNumber===turnOfAction&&activeStadium(state)?.cardId==='me1-127'&&state.phase==='battle'){
      const owner=snap99TurnOwner,board=state.sides[owner];let hit=false;for(const p of board.bench){if(before[owner].bench.has(p.uid)||before[owner].uid===p.uid||p.me1RuinsTurn===turnOfAction||data.cardById(p.cardId)?.stage!=='Basic'||effects.effectiveTypes(state,owner,p,data.cardById).includes('Darkness'))continue;p.damage=Number(p.damage||0)+20;p.me1RuinsTurn=turnOfAction;state.log.push({type:'stadiumDamage',side:owner,cardId:p.cardId,stadium:'me1-127',amount:20});hit=true;}if(hit)resolveKnockOut(state,null,'effect');
    }
    neoSpikesAfterAction(state,before);sandstormToolLock(state);effects.sm11ReturnDiscarded(state,sm11Attachments);normalizePrismStarDiscard(state);effects.sv65EnforceRecovery(state,sv65Recovery);
    if(state.sm11LazyEnd){const pending=state.sm11LazyEnd;if(state.turnNumber!==pending.turn||state.phase==='finished')delete state.sm11LazyEnd;else if(state.phase==='battle'&&state.activeSide===pending.side){delete state.sm11LazyEnd;endTurn(state);}}
    if(state.phase==='battle'&&fossilDittoLethal(state))resolveKnockOut(state,null,'effect');
    if(state.phase==='battle')effects.snap99ApplyThickSmog(state,data.cardById);
    if(state.phase==='battle')snap99WaterfallOffer(state,null,null);
    if(state.phase==='battle')sv6ZeroOffer(state,null,null);
    enforceHandLimit(state);
    reconcileSkyField(state);
    if(denialBefore)for(const p of pokemonOn(state.sides[deniedOwner])){
      if(denialBefore.has(p.uid)&&attachedCards(p)<denialBefore.get(p.uid)){
        const turns=(p.cpuDenialTurns||[]).filter(t=>turnOfAction-t<=6);
        if(!turns.includes(turnOfAction))turns.push(turnOfAction);
        p.cpuDenialTurns=turns.slice(-3);
      }
    }
    return result;
  }
  function applyAction(state,side,action){
    const observer=knowledgeObservers.get(state);let journal=null,ok=false;
    if(observer&&!knowledgeActions.has(state))try{journal=beginKnowledgeAction(state,observer,action);}catch(_){knowledgeObservers.delete(state);}
    try{
      if(state.snap99Duel&&!state.snap99DuelProjected)snap99DuelProject(state);
      try{const result=applyActionInner(state,side,action);ok=true;return result;}finally{if(state.snap99DuelProjected)snap99DuelRestore(state,state.phase==='finished');}
    }finally{
      simulationActions.delete(state);
      // A diagnostic observer must never interrupt a real action. On adapter
      // failure detach it rather than allowing questionable memory to persist.
      if(journal)try{finishKnowledgeAction(state,journal,ok);}catch(_){knowledgeObservers.delete(state);}
    }
  }
  function applyActionInner(state,side,action){
    if(action?.type==='trainer'&&action.cardId==='SNAP99-evaluation'){const next=cloneState(state);neoMonitoredAction(next,side,action);for(const key of Object.keys(state))if(!(key in next))delete state[key];Object.assign(state,next);return state;}
    const rc=rerollContext(state,side,action),source=rc&&effects.coinRerollSource?.(state,rc.ownerSide,rc.scope,rc.subject,data.cardById);
    if(!source)return neoMonitoredAction(state,side,action);
    const snapshot=cloneState(state),logStart=state.log?.length||0,result=neoMonitoredAction(state,side,action),newLogs=(state.log||[]).slice(logStart),flipped=['Glimwood Tangle','Backtrack Badge'].includes(source.abilityName)
      ?!newLogs.some(x=>x?.type==='attackFailed')&&newLogs.some(x=>x?.type==='coin'&&!x.status&&(!x.side||x.side===rc.ownerSide)&&!['Sand Attack','Neo Baby Pokémon rule','Misty Gyarados Rebellion','attackGate','Surge Dash'].includes(x.reason))
      :newLogs.some(x=>x?.type==='coin');
    if(!flipped)return result;
    const keepState=cloneState(state),rngAfter=state.rngState;state.phase='effectChoice';state.choiceSide=rc.ownerSide;delete state.winner;delete state.reason;
    state.pendingChoice={kind:'option',options:['Keep results','Reroll'],side:rc.ownerSide,originSide:rc.ownerSide,sourceUid:source.sourceUid,special:'coinReroll',keepState,snapshot,originalAction:cloneState(action),actionSide:side,rerollRngState:rngAfter,rerollOwnerSide:rc.ownerSide,rerollScope:rc.scope};
    return state;
  }

  // Evaluation uses an isolated snapshot per printed attack. Choice policy is provisional:
  // take the first legal non-skip action except purely optional redistribution.
  // No private logs/state escape the harness.
  const SNAP99_EVALUATION_POINTS=Object.freeze({size:1,pose:20,same:30,confusion:30,paralysis:30,sleep:20,directKO:50});
  const SNAP99_EVALUATION_RARITY=Object.freeze({common:0,uncommon:20,rare:40,'double-rare':60,ultra:80,illustration:80,'special-illustration':100,'historic-chase':100,secret:120,promo:40});
  function snap99EvaluationSpecial(card){
    const classified=rarity?.classify(card);if(!classified||!classified.originalRarity||['Unknown','No Rarity'].includes(classified.originalRarity))return null;
    return SNAP99_EVALUATION_RARITY[classified.rarityClass]??null;
  }
  function snap99EvaluationBase(state,side){
    state=cloneState(state);
    const board=state.sides[side],slot=board.active,card=data.cardById(slot?.cardId);
    if(!card||!slot)throw new Error('Evaluation requires an Active Pokémon');
    const name=classicCardName(card.name),same=board.bench.filter(p=>classicCardName(data.cardById(p.cardId)?.name)===name).length;
    return {size:Math.max(0,maxHp(state,side,slot)-Number(slot.damage||0)),pose:(card.attacks||[]).reduce((n,a)=>n+String(a.cost||'').length*SNAP99_EVALUATION_POINTS.pose,0),same:same*SNAP99_EVALUATION_POINTS.same,special:snap99EvaluationSpecial(card)};
  }
  function snap99EvaluationDemonstrate(state,side,attackIndex,seed){
    if(state.format!=='classic'||state.phase!=='battle'||!['player','opponent'].includes(side))throw new Error('Evaluation requires a Classic battle');
    if(!Number.isInteger(seed)||seed<=0||seed>0xffffffff)throw new Error('An independent nonzero RNG seed is required');
    const card=data.cardById(state.sides[side].active?.cardId),attack=card?.attacks?.[attackIndex];
    if(!attack)throw new Error('Missing printed attack');
    const sim=cloneState(state);sim.activeSide=side;sim.rngState=seed;sim.log=[];snap99EvaluationStates.add(sim);const events=effects.snap99EvaluationCapture(sim,side);
    const options=legalActions(sim,side).filter(a=>a.type==='attack'&&!a.sourceUid&&a.attackCardId===card.id&&a.attackIndex===attackIndex);
    if(!options.length)return {attack:attack.name,available:false,choicesResolved:true,activeDamage:0,coins:[],checkupCoins:[],technique:{damage:0,benchDamage:0,counters:0,conditions:0,checkup:0,directKO:0,total:0}};
    applyAction(sim,side,options[0]);
    // Resolve only attack choices, not subsequent promotion or turn actions.
    for(let i=0;i<256&&sim.phase==='effectChoice';i++){
      const who=sim.choiceSide,choices=legalActions(sim,who),p=sim.pendingChoice;
      // Moving Energy between allied Pokémon scores no Technique points. Stop
      // at a legal optional skip/Done instead of cycling the same Energy forever.
      const redistribution=p?.effect?.type==='redistributeEnergy';
      const done=redistribution&&(p.effect.phase==='continue'?choices.find(a=>a.choiceOption===1):choices.find(a=>a.choiceSkip));
      const choice=done||choices.find(a=>a.type==='effectChoice'&&!a.choiceSkip)||choices[0];
      if(!choice)break;applyAction(sim,who,choice);
    }
    const logs=sim.log||[],hits=logs.filter(x=>x.type==='attack'&&x.side===side&&x.attack===attack.name);
    const resolved=sim.phase!=='effectChoice',technique={damage:0,benchDamage:0,counters:0,conditions:0,checkup:0,directKO:0,total:0};
    const statuses=new Map(),kos=new Set();
    for(const event of events){
      if(event.kind==='damage')technique[event.position==='bench'?'benchDamage':'damage']+=event.amount;
      else if(event.kind==='counters')technique.counters+=event.amount;
      else if(event.kind==='status')statuses.set(event.uid+':'+event.status,event);
      else if(event.kind==='directKO')kos.add(event.uid);
    }
    for(const event of statuses.values())technique.conditions+=SNAP99_EVALUATION_POINTS[event.status]||0;
    technique.directKO=kos.size*SNAP99_EVALUATION_POINTS.directKO;
    // Only one Checkup, and only the poison/burn actually inflicted or reapplied
    // by this demonstration earns points. The real engine supplies the tick.
    const attackCoins=logs.filter(x=>x.type==='coin'&&Array.isArray(x.results)).map(x=>({results:x.results.map(Boolean)}));
    const checkupCoins=[];
    const enemy=sim.sides[side==='player'?'opponent':'player'].active;
    if(resolved&&enemy&&Number(enemy.damage||0)<maxHp(sim,side==='player'?'opponent':'player',enemy)&&['poison','burn'].some(k=>enemy.conditions?.[k]&&statuses.has(enemy.uid+':'+k))){
      const start=events.length,logStart=sim.log.length;checkup(sim);
      checkupCoins.push(...sim.log.slice(logStart).filter(x=>x.type==='coin'&&Array.isArray(x.results)).map(x=>({side:x.side,status:x.status||null,results:x.results.map(Boolean)})));
      for(const event of events.slice(start))if(event.kind==='tick'&&statuses.has(event.uid+':'+event.status))technique.checkup+=event.amount;
    }
    technique.total=Object.entries(technique).filter(([k])=>k!=='total').reduce((n,[,v])=>n+v,0);
    return {attack:attack.name,available:true,choicesResolved:resolved,activeDamage:hits.reduce((n,x)=>n+Number(x.damage||0),0),coins:attackCoins,checkupCoins,technique};
  }

  // Caller supplies one independent seed per printed attack.
  // Unknown rarity and unresolved choices cannot silently produce a final total.
  function snap99EvaluationReport(state,side,seeds){
    const card=data.cardById(state.sides[side]?.active?.cardId),attacks=card?.attacks||[];
    if(!Array.isArray(seeds)||seeds.length!==attacks.length||new Set(seeds).size!==seeds.length)throw new Error('Supply one distinct independent seed per printed attack');
    const base=snap99EvaluationBase(state,side),demonstrations=attacks.map((_,i)=>snap99EvaluationDemonstrate(state,side,i,seeds[i]));
    const technique=demonstrations.reduce((n,d)=>n+d.technique.total,0);
    const choicesResolved=demonstrations.every(d=>d.choicesResolved);
    return {...base,technique,demonstrations,choicesResolved,provisionalTotal:choicesResolved&&base.special!==null?base.size+base.pose+technique+base.same+base.special:null};
  }

  // No random preview: only public requirements and known rarity are checked.
  function snap99EvaluationEligible(state,side){return state.phase==='battle'&&state.activeSide===side&&state.snap99EvaluationLast?.turn!==state.turnNumber&&['player','opponent'].every(w=>{const b=state.sides[w];return b.active&&b.bench.some(Boolean)&&snap99EvaluationSpecial(data.cardById(b.active.cardId))!==null;});}
  // Standalone development transaction, also used for direct regression testing.
  // Reports contain only public card identities, points and demonstrated coin results.
  function snap99EvaluationCommit(state,side){
    if(state.format!=='classic'||state.phase!=='battle'||state.activeSide!==side)throw new Error('Evaluation requires your Classic battle turn');
    const sides=['player','opponent'];
    if(!sides.every(w=>state.sides[w].active&&state.sides[w].bench.some(Boolean)))throw new Error('Evaluation requires a Bench on both sides');
    const next=cloneState(state),ss=next.sides[side],index=ss.hand.findIndex(r=>r.cardId==='SNAP99-evaluation');
    if(index<0||ss.supporterUsed||next.snap99EvaluationLast?.turn===next.turnNumber)throw new Error('Evaluation Supporter unavailable');
    if(snap99SlowShuffle(next)&&ss.snap99HandPlayTurn===next.turnNumber&&Number(ss.snap99HandPlayCount||0)>=1)throw new Error('Evaluation hand-play limit');
    if(effects.isActionLocked(next,side,'Trainer',data.cardById)||effects.isActionLocked(next,side,'Supporter',data.cardById)||Number(ss.bw9SupportersLockedUntil||0)>=next.turnNumber)throw new Error('Evaluation Supporter locked');
    // Spend the card before taking either demonstration snapshot. Only the
    // transaction consumes the battle RNG; isolated attacks use substreams.
    const [ref]=ss.hand.splice(index,1);ref.pl2PlayedThisTurn=next.turnNumber;ss.discard.push(ref);ss.supporterUsed=true;ss.bw8SupportersPlayed=Number(ss.bw8SupportersPlayed||0)+1;
    (ss.sm10SupporterTurns||(ss.sm10SupporterTurns={}))["Professor Oak's Evaluation"]=next.turnNumber;
    ss.snap99OakPlayedTurn=next.turnNumber;(ss.snap99TrainerTurns||(ss.snap99TrainerTurns={}))[ref.cardId]=next.turnNumber;
    if(ss.snap99HandPlayTurn!==next.turnNumber){ss.snap99HandPlayTurn=next.turnNumber;ss.snap99HandPlayCount=0;}ss.snap99HandPlayCount=Number(ss.snap99HandPlayCount||0)+1;
    next.log.push({type:'trainer',side,cardId:ref.cardId});
    const report=snap99EvaluationResolvePaid(next,side);
    // Atomically publish only after all simulations and removal succeeded.
    for(const k of Object.keys(state))if(!(k in next))delete state[k];Object.assign(state,next);
    return cloneState(report);
  }
  function snap99EvaluationResolvePaid(next,side){
    const sides=['player','opponent'];
    if(!snap99EvaluationEligible(next,side))throw new Error('Evaluation score incomplete or prerequisites not met');
    const reports={};
    for(const who of sides){const card=data.cardById(next.sides[who].active.cardId),seeds=(card.attacks||[]).map(()=>{random(next);return next.rngState;});reports[who]={cardId:card.id,...snap99EvaluationReport(next,who,seeds)};}
    if(sides.some(w=>reports[w].provisionalTotal===null))throw new Error('Evaluation score incomplete');
    const p=reports.player.provisionalTotal,o=reports.opponent.provisionalTotal,loser=p===o?null:p<o?'player':'opponent';
    const report={turn:next.turnNumber,playedBy:side,reports,loser,winner:loser?(loser==='player'?'opponent':'player'):null};
    next.snap99EvaluationLast=report;
    next.log.push({type:'snap99Evaluation',side,playerScore:p,opponentScore:o,loser});
    if(loser){
      const board=next.sides[loser],slot=board.active;
      // Match existing Classic whole-stack return representation. Basic Energy
      // is stored as counts; materialize the canonical zone-generated refs.
      const ids={Fighting:'gym1-127',Fire:'gym1-128',Grass:'gym1-129',Lightning:'gym1-130',Psychic:'gym1-131',Water:'gym1-132',Fairy:'sm3-169',Darkness:'lental-basic-darkness',Metal:'lental-basic-metal'};
      const refs=(slot.stack||[slot.cardId]).map((cardId,i)=>({uid:`${slot.uid}-evaluation-${next.turnNumber}-${i}`,cardId}));
      for(const [type,n] of Object.entries(slot.energy||{}))for(let i=0;i<Number(n||0);i++){
        if(!ids[type]||!data.cardById(ids[type]))throw new Error('Unknown Evaluation basic Energy type: '+type);
        refs.push({uid:`${slot.uid}-evaluation-${next.turnNumber}-${type}-${i}`,cardId:ids[type],zoneGenerated:true});
      }
      board.deck.push(...refs);const shuffled=new Set([loser]);
      for(const attached of [...(slot.specialEnergy||[]),...toolsOf(slot),...temporaryTrainersOf(slot)]){
        const owner=sides.includes(attached.ownerSide)?attached.ownerSide:loser;
        next.sides[owner].deck.push(attached);shuffled.add(owner);
      }
      board.active=null;for(const owner of shuffled)shuffle(next,next.sides[owner].deck);
      // Do not treat the removed slot as a KO. Use ordinary mandatory promotion
      // and recompute HP-dependent KOs on the remaining field.
      resolveKnockOut(next,null);
    }
    return report;
  }

  function publicSnapshot(state){ return JSON.parse(JSON.stringify(state)); }

  return {classicItemPlayLocked,snap99HandPlayBlocked,watchKnowledge,snap99EvaluationBase,snap99EvaluationDemonstrate,snap99EvaluationReport,snap99EvaluationCommit,createBattle,makePokemonSlot,eternalZoneActive,eternalZoneCanPlace,legalActions,prepareSimulationAction,attackOptions,abilitiesFor,benchAttackOptions,attackAvailability,attackCost,openingAttackAllowed,attackDamagePreview,effectiveEnergy,energyValues,specialEnergyProvides,liveSpecialEnergySupply,retreatPaymentPreview,energyCostLabel,applyAction,publicSnapshot,drawCard,endTurn,benchSlotAt,benchArrayIndex,normalizeBenchSlots,random,shuffle,checkup,effectContext,maxHp,retreatCost};
});
