/* Phase 2, stage 1: offline Classic planning sandbox. Not loaded by the live UI.
 * Never pass a live battle to a planner. observe() is the tactical boundary;
 * trackBattle() owns the visibility-filtered engine event subscription.
 * Deliberately supports only ordinary battle-phase positions with known metadata;
 * unresolved choices and unclassified historical mechanics fail closed for now.
 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./tcgp-battle-core'),require('./tcgp-battle-data'));
  else root.LuckyDexTCGPBattlePlanning=factory(root.LuckyDexTCGPBattleCore,root.LuckyDexTCGPBattleData);
})(typeof globalThis!=='undefined'?globalThis:this,function(core,data){
  'use strict';
  const SIDES=['player','opponent'],TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const issued=new WeakSet();
  const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
  const fail=msg=>{throw new Error('Planning sandbox: '+msg);};
  const sideOf=x=>{if(!SIDES.includes(x))fail('invalid side');return x;};
  const num=x=>{if(!Number.isSafeInteger(x)||x<0)fail('invalid counter');return x;};
  const bool=x=>{if(typeof x!=='boolean')fail('invalid flag');return x;};
  const energy=x=>{if(!TYPES.includes(x))fail('invalid Energy type');return x;};
  const card=x=>{if(typeof x!=='string'||!data.cardById(x))fail('unknown scenario/public card');return x;};
  const list=x=>{if(!Array.isArray(x))fail('invalid list');return x;};
  // Reject unclassified metadata by key only, not by inspecting its private value.
  function keys(obj,allowed,label){if(!obj||typeof obj!=='object'||Array.isArray(obj))fail('invalid '+label);for(const k of Object.keys(obj))if(!allowed.includes(k))fail('unsupported '+label+' field: '+k);}
  function energyCounts(obj){keys(obj,TYPES,'Energy counts');return Object.fromEntries(Object.keys(obj).sort().map(k=>[k,num(obj[k])]));}
  function conditions(obj){keys(obj,['sleep','confusion','paralysis','poison','burn'],'conditions');return Object.fromEntries(Object.keys(obj).sort().map(k=>{const v=obj[k];if(typeof v==='boolean')return [k,v];keys(v,['amount','appliedTurn','selfDamage'],'condition');return [k,Object.fromEntries(Object.keys(v).sort().map(p=>[p,num(v[p])]))];}));}
  // Do not retain live UIDs (they can encode original deck-list positions).
  function publicRef(r,uid){keys(r,['uid','cardId','faceUp','ownerSide','zoneGenerated'],'visible card');const o={uid,cardId:card(r.cardId)};if(r.faceUp!==undefined)o.faceUp=bool(r.faceUp);if(r.ownerSide!==undefined)o.ownerSide=sideOf(r.ownerSide);if(r.zoneGenerated!==undefined)o.zoneGenerated=bool(r.zoneGenerated);return o;}
  function publicSlot(p,uid){if(p===null)return null;keys(p,['uid','cardId','stack','damage','energy','specialEnergy','playedOnSideTurn','benchSlot','conditions','tool','extraTools','temporaryTrainers','evolvedOnTurn','movedToActiveTurn'],'Pokémon');const o={uid,cardId:card(p.cardId),stack:list(p.stack).map(card),damage:num(p.damage),energy:energyCounts(p.energy),specialEnergy:list(p.specialEnergy).map((r,i)=>publicRef(r,uid+'-special-'+i)),playedOnSideTurn:num(p.playedOnSideTurn),benchSlot:p.benchSlot===null?null:num(p.benchSlot),conditions:conditions(p.conditions),tool:p.tool?publicRef(p.tool,uid+'-tool'):null,extraTools:list(p.extraTools).map((r,i)=>publicRef(r,uid+'-tool-'+i)),temporaryTrainers:list(p.temporaryTrainers).map((r,i)=>publicRef(r,uid+'-temporary-'+i))};for(const k of ['evolvedOnTurn','movedToActiveTurn'])if(p[k]!==undefined)o[k]=num(p[k]);return o;}
  const RULES={id:'classic',deckSize:30,openingHand:7,prizeCount:5,winMode:'prizes',winPoints:null,handLimit:8,benchSize:3,firstTurnEnergy:true};
  const counters=['benchLimit','points','prizesTaken','turnCount','pointsGainedThisTurn','pointsGainedLastTurn','knockoutsTaken','bw8SupportersPlayed'];
  const flags=['energyAvailable','energyUsed','handEnergyUsed','retreated','supporterUsed','stadiumUsed'];
  const sideKeys=['id','deck','hand','discard','lostZone','energyDiscard','energySupply','active','bench','prizes','handLimit','energyTypes','energyType','nextEnergyType','lastKnockedOutCardIds','birthdayDeclared','birthdayVirtual','abilityUsed',...counters,...flags];
  function observe(state,viewer='opponent',memory=null){
    sideOf(viewer);
    if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer)fail('requires an ordinary Classic decision on observer turn');
    keys(state,['schema','format','rules','rngState','phase','winner','reason','setupSide','firstSide','activeSide','turnNumber','log','sides','pendingChoice','choiceSide','stadium','modifiers','pendingPrizeClaims'],'battle');
    if(state.schema!==1||state.winner||state.reason||state.pendingChoice||state.choiceSide||state.setupSide||state.stadium||state.modifiers?.length||state.pendingPrizeClaims?.length)fail('unsupported active effect or nonstandard battle');
    keys(state.rules,Object.keys(RULES),'rules');if(Object.entries(RULES).some(([k,v])=>state.rules[k]!==v))fail('unsupported rules profile');
    const observation={schema:1,viewer,firstSide:sideOf(state.firstSide),activeSide:viewer,turnNumber:num(state.turnNumber),sides:{}};
    for(const who of SIDES){const b=state.sides[who];keys(b,sideKeys,'side');if(b.id!==who||b.handLimit!==8||Object.keys(b.abilityUsed||{}).length)fail('unsupported side bookkeeping');
      // Birthday mechanics are private/unclassified for this first stage.
      if(who===viewer&&(b.birthdayDeclared||b.birthdayVirtual))fail('birthday mechanic not yet supported');
      const own=who===viewer,uid='obs-'+who;
      const o={active:publicSlot(b.active,uid+'-active'),bench:list(b.bench).map((p,i)=>publicSlot(p,uid+'-bench-'+i)),discard:list(b.discard).map((r,i)=>publicRef(r,uid+'-discard-'+i)),lostZone:list(b.lostZone).map((r,i)=>publicRef(r,uid+'-lost-'+i)),energyDiscard:energyCounts(b.energyDiscard),deckCount:list(b.deck).length,handCount:list(b.hand).length,prizes:list(b.prizes).map((r,i)=>r.faceUp===true?publicRef(r,uid+'-prize-'+i):null),lastKnockedOutCardIds:list(b.lastKnockedOutCardIds).map(card)};
      if(!o.active)fail('missing Active');for(const k of counters)o[k]=num(b[k]??0);for(const k of flags)o[k]=bool(b[k]??false);
      // Only the observer sees its own Energy queue preview (current plus next two).
      if(own){o.hand=b.hand.map((r,i)=>publicRef(r,uid+'-hand-'+i));o.energyTypes=list(b.energyTypes).map(energy);o.energyType=b.energyType===null?null:energy(b.energyType);o.energySupplyCount=list(b.energySupply).length;o.energyPreview=b.energySupply.slice(0,2).map(energy);}
      // The opponent Energy supply, hand, deck and unseen Prize identities are never read.
      observation.sides[who]=o;
    }
    if(memory!==null)attachKnowledge(observation,memory);
    freeze(observation);issued.add(observation);return observation;
  }
  // Only a trusted visibility-aware engine adapter may feed this ledger. Never
  // forward raw battle logs, hidden-zone arrays or hypothetical search events.
  const memories=new WeakMap();
  const knownTotal=b=>Object.values(b.knownHand).reduce((a,n)=>a+n,0);
  function addKnown(b,id){b.knownHand[id]=(b.knownHand[id]||0)+1;}
  function subtractKnown(b,id,n=1){const left=Math.max(0,(b.knownHand[id]||0)-n);if(left)b.knownHand[id]=left;else delete b.knownHand[id];}
  function knownIds(value){return list(value).map(card);}
  function checkMemory(b){if(knownTotal(b)>b.handCount||b.topDeck.length>b.deckCount)fail('knowledge exceeds zone count');}
  function createKnowledge(observation){
    if(!issued.has(observation))fail('requires an issued observation');
    return makeKnowledge(observation);
  }
  function makeKnowledge(observation){
    const viewer=observation.viewer;
    let ledger={viewer,sides:{},recent:clone(observation.knowledge?.recent||[]),sequence:observation.knowledge?.sequence||0};
    for(const who of SIDES){const b=observation.sides[who];ledger.sides[who]=observation.knowledge?clone(observation.knowledge.sides[who]):{handCount:b.handCount,deckCount:b.deckCount,knownHand:{},topDeck:[]};}
    function accept(event){
      // Check audience BEFORE reading any private payload or even its event kind.
      if(!event||typeof event!=='object')fail('invalid knowledge event');
      const audience=event.audience;
      if(audience!=='public'&&!SIDES.includes(audience))fail('invalid event audience');
      if(audience!=='public'&&audience!==viewer)return false;
      const who=sideOf(event.side),kind=event.kind,next=clone(ledger),b=next.sides[who];
      const allowed={revealHand:['cards'],revealTop:['cards'],handAdd:['count','cards'],handRemove:['count','cards'],draw:['count','cards'],shuffle:[],deckChange:['count'],handReset:['count'],forgetDeckOrder:[]};
      if(!Object.hasOwn(allowed,kind))fail('unsupported knowledge event');
      keys(event,['audience','side','kind',...allowed[kind]],'knowledge event');
      const seen=event.cards===undefined?null:knownIds(event.cards);
      const count=event.count===undefined?null:num(event.count);
      if(['handAdd','handRemove','draw'].includes(kind)&&(count===null||(seen&&seen.length!==count)))fail('event count mismatch');
      switch(kind){
        case 'revealHand':
          if(!seen||seen.length!==b.handCount)fail('hand reveal count mismatch');
          b.knownHand={};for(const id of seen)addKnown(b,id);break;
        case 'revealTop':
          if(!seen||seen.length>b.deckCount)fail('deck reveal count mismatch');
          for(let i=0;i<Math.min(seen.length,b.topDeck.length);i++)if(seen[i]!==b.topDeck[i])fail('revealed top contradicts remembered order');
          if(seen.length>b.topDeck.length)b.topDeck=seen;break;
        case 'handAdd':
          b.handCount+=count;if(seen)for(const id of seen)addKnown(b,id);break;
        case 'handRemove': {
          if(count>b.handCount)fail('hand removal exceeds count');
          if(seen){for(const id of seen){if(knownTotal(b)===b.handCount&&!b.knownHand[id])fail('departure contradicts known hand');subtractKnown(b,id);b.handCount--;}}
          else {for(const id of Object.keys(b.knownHand))subtractKnown(b,id,count);b.handCount-=count;}
          break;}
        case 'draw': {
          if(count>b.deckCount)fail('draw exceeds deck count');
          const prefix=b.topDeck.slice(0,count);
          if(seen&&prefix.some((id,i)=>seen[i]!==id))fail('draw contradicts remembered order');
          for(const id of seen||prefix)addKnown(b,id);
          b.topDeck=b.topDeck.slice(count);b.deckCount-=count;b.handCount+=count;break;}
        case 'shuffle':case 'forgetDeckOrder':b.topDeck=[];break;
        // Arbitrary deck insertions/removals/reorders must invalidate order unless
        // the adapter can express them using an exact draw. Count is the new size.
        case 'deckChange':if(count===null)fail('missing deck count');b.deckCount=count;b.topDeck=[];break;
        case 'handReset':if(count===null)fail('missing hand count');b.handCount=count;b.knownHand={};break;
      }
      checkMemory(b);next.sequence++;next.recent.push({sequence:next.sequence,side:who,kind,audience});next.recent=next.recent.slice(-32);ledger=next;return true;
    }
    const api=Object.freeze({accept,snapshot:()=>freeze(clone(ledger))});memories.set(api,()=>ledger);return api;
  }
  const liveTrackers=new WeakMap();
  function trackBattle(state,viewer='opponent'){
    sideOf(viewer);if(state?.format!=='classic')fail('Classic tracking only');
    if(liveTrackers.has(state))fail('battle already tracked');
    const countOnly=()=>({viewer,sides:Object.fromEntries(SIDES.map(w=>[w,{handCount:num(state.sides[w].hand.length),deckCount:num(state.sides[w].deck.length)}]))});
    let tracker=makeKnowledge(countOnly()),stopped=false;
    function resetSide(w,b){tracker.accept({audience:'public',side:w,kind:'handReset',count:b.handCount});tracker.accept({audience:'public',side:w,kind:'deckChange',count:b.deckCount});}
    const unsubscribe=core.watchKnowledge(state,viewer,packet=>{
      if(stopped)return;
      try{
        for(const w of packet.invalid)resetSide(w,packet.counts[w]);
        for(const event of packet.events)tracker.accept(event);
        const k=tracker.snapshot();for(const w of SIDES)if(k.sides[w].handCount!==packet.counts[w].handCount||k.sides[w].deckCount!==packet.counts[w].deckCount)resetSide(w,packet.counts[w]);
      }catch(_){tracker=makeKnowledge({viewer,sides:packet.counts});}
    });
    function current(){if(stopped)fail('tracking stopped');if(!unsubscribe.isActive())fail('tracking detached');const k=tracker.snapshot(),counts=countOnly().sides;for(const w of SIDES)if(k.sides[w].handCount!==counts[w].handCount||k.sides[w].deckCount!==counts[w].deckCount)resetSide(w,counts[w]);return tracker;}
    const handle=Object.freeze({snapshot:()=>current().snapshot(),observe:()=>observe(state,viewer,current()),stop(){if(!stopped){stopped=true;unsubscribe();liveTrackers.delete(state);}}});
    liveTrackers.set(state,handle);return handle;
  }
  function trackedObservation(state,viewer='opponent'){const handle=liveTrackers.get(state);if(!handle||handle.snapshot().viewer!==viewer)fail('no matching live tracker');return handle.observe();}
  function attachKnowledge(observation,memory){
    const get=memories.get(memory);if(!get)fail('requires an issued knowledge tracker');const k=get();if(k.viewer!==observation.viewer)fail('knowledge viewer mismatch');
    for(const who of SIDES){const b=k.sides[who],o=observation.sides[who];if(b.handCount!==o.handCount||b.deckCount!==o.deckCount)fail('knowledge zone counts stale');}
    observation.knowledge=clone(k);
  }
  function constrainScenario(o,who,hand,deck){
    if(!o.knowledge)return;const b=o.knowledge.sides[who],counts={};for(const r of hand)counts[r.cardId]=(counts[r.cardId]||0)+1;
    if(Object.entries(b.knownHand).some(([id,n])=>(counts[id]||0)<n))fail('scenario contradicts known hand');
    if(b.topDeck.some((id,i)=>deck[i]!==id))fail('scenario contradicts known deck order');
  }
  function ids(value,count,label){if(!Array.isArray(value)||value.length!==count)fail('scenario '+label+' count mismatch');return value.map(card);}
  function materialize(observation,scenario,seed){
    if(!issued.has(observation))fail('requires an issued observation');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    keys(scenario,SIDES,'scenario');const state={schema:1,format:'classic',rules:{...RULES},rngState:seed,phase:'battle',winner:null,reason:null,setupSide:null,firstSide:observation.firstSide,activeSide:observation.activeSide,turnNumber:observation.turnNumber,log:[],sides:{}};
    for(const who of SIDES){const o=observation.sides[who],q=scenario[who],own=who===observation.viewer;keys(q,own?['deck','prizes','energyTail']:['deck','hand','prizes','energyTypes','energyType','energySupply'],'scenario side');const prefix='hyp-'+who,refs=(xs,z)=>xs.map((id,i)=>({uid:prefix+'-'+z+'-'+i,cardId:id}));
      const hand=own?clone(o.hand):refs(ids(q.hand,o.handCount,'hand'),'hand');
      const deck=ids(q.deck,o.deckCount,'deck');constrainScenario(observation,who,hand,deck);
      const hiddenPrizes=ids(q.prizes,o.prizes.filter(x=>x===null).length,'hidden Prize');let j=0;
      const prizes=o.prizes.map((r,i)=>r?clone(r):{uid:prefix+'-prize-'+i,cardId:hiddenPrizes[j++]});
      const types=own?[...o.energyTypes]:list(q.energyTypes).map(energy);if(!types.length||types.length>8||new Set(types).size!==types.length)fail('invalid scenario Energy types');
      const supply=own?[...o.energyPreview,...list(q.energyTail).map(energy)]:list(q.energySupply).map(energy);if(own&&supply.length!==o.energySupplyCount)fail('scenario Energy supply count mismatch');if(supply.some(t=>!types.includes(t)))fail('scenario Energy not in Zone types');
      const b={id:who,deck:refs(deck,'deck'),hand,prizes,discard:clone(o.discard),lostZone:clone(o.lostZone),energyDiscard:clone(o.energyDiscard),active:clone(o.active),bench:clone(o.bench),handLimit:8,energyTypes:types,energyType:own?o.energyType:(q.energyType===null?null:energy(q.energyType)),nextEnergyType:supply[0]||null,energySupply:supply,lastKnockedOutCardIds:[...o.lastKnockedOutCardIds],birthdayDeclared:false,birthdayVirtual:false,abilityUsed:{}};
      if(b.energyType!==null&&!types.includes(b.energyType))fail('scenario current Energy not in Zone types');for(const k of [...counters,...flags])b[k]=o[k];state.sides[who]=b;
    }
    return state;
  }
  // Offline determinization. Inputs are candidate DECK LISTS, never a hidden
  // zone/order from a live match. Own list may be the CPU's original deck list;
  // enemy lists must come from public priors, not the actual player deck.
  // Strict multiset conservation intentionally rejects generated/transferred
  // physical cards and other unclassified provenance rather than guessing.
  function sampleScenario(o,prior,seed){
    if(!issued.has(o))fail('requires an issued observation');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    keys(prior,['ownDeck','opponentHypotheses'],'scenario prior');
    const hypotheses=list(prior.opponentHypotheses);
    if(!hypotheses.length||hypotheses.length>256)fail('requires 1–256 opponent hypotheses');
    let rng=seed>>>0;
    function random(){rng=(rng+0x6D2B79F5)>>>0;let t=Math.imul(rng^(rng>>>15),rng|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}
    function shuffle(xs){const out=[...xs];for(let i=out.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
    function legalList(xs){const deck=list(xs).map(card);if(!data.CLASSIC?.validateDeck(deck).ok)fail('invalid Classic candidate deck');return deck;}
    function visible(who){
      const b=o.sides[who],cards=[];
      function ref(r){if(!r)return;if(r.zoneGenerated||r.ownerSide&&r.ownerSide!==who)fail('unsupported physical card provenance');cards.push(r.cardId);}
      for(const p of [b.active,...b.bench])if(p){if(!p.stack.length||p.stack[p.stack.length-1]!==p.cardId)fail('unsupported Pokémon stack');cards.push(...p.stack);for(const r of [...p.specialEnergy,p.tool,...p.extraTools,...p.temporaryTrainers])ref(r);}
      for(const r of [...b.discard,...b.lostZone,...b.prizes])ref(r);
      if(who===o.viewer)for(const r of b.hand)ref(r);
      return cards;
    }
    function reserve(who,deck,publicCards){
      const b=o.sides[who],own=who===o.viewer,k=o.knowledge?.sides[who],knownHand=own?[]:Object.entries(k?.knownHand||{}).flatMap(([id,n])=>Array(n).fill(id)),topDeck=[...(k?.topDeck||[])],hiddenPrizes=b.prizes.filter(r=>r===null).length;
      const rest=[...deck];for(const id of [...publicCards,...knownHand,...topDeck]){const i=rest.indexOf(id);if(i<0)return null;rest.splice(i,1);}
      const handUnknown=own?0:b.handCount-knownHand.length,deckUnknown=b.deckCount-topDeck.length;
      if(handUnknown<0||deckUnknown<0||rest.length!==handUnknown+deckUnknown+hiddenPrizes)return null;
      return {rest,knownHand,topDeck,handUnknown,deckUnknown,hiddenPrizes};
    }
    const own=o.viewer,enemy=own==='player'?'opponent':'player',ownVisible=visible(own),enemyVisible=visible(enemy);
    const ours=reserve(own,legalList(prior.ownDeck),ownVisible);
    if(!ours)fail('own deck hypothesis contradicts observed cards or zone counts');
    let total=0;const compatible=[];
    for(const h of hypotheses){keys(h,['deck','energyTypes','weight'],'opponent hypothesis');const deck=legalList(h.deck),types=list(h.energyTypes).map(energy),weight=h.weight===undefined?1:h.weight;
      if(!types.length||types.length>8||new Set(types).size!==types.length)fail('invalid hypothesis Energy types');
      if(!Number.isSafeInteger(weight)||weight<1||weight>1000000)fail('invalid hypothesis weight');
      const r=reserve(enemy,deck,enemyVisible);if(r){total+=weight;compatible.push({r,types,weight});}
    }
    if(!compatible.length)fail('no opponent hypothesis matches observation');
    let roll=random()*total,selected=compatible[compatible.length-1];for(const h of compatible){roll-=h.weight;if(roll<0){selected=h;break;}}
    function zones(r,ownSide){const pool=shuffle(r.rest),hand=ownSide?null:shuffle([...r.knownHand,...pool.splice(0,r.handUnknown)]),deck=[...r.topDeck,...pool.splice(0,r.deckUnknown)],prizes=pool;
      return ownSide?{deck,prizes}:{hand,deck,prizes};}
    function energyTail(types,n){return Array.from({length:n},()=>types[Math.floor(random()*types.length)]);}
    const b=o.sides[own],e=o.sides[enemy],q={};q[own]={...zones(ours,true),energyTail:energyTail(b.energyTypes,b.energySupplyCount-b.energyPreview.length)};
    // Opponent Zone choices are explicit prior assumptions, not observations.
    // Estimate remaining supply using turns taken; extra draws/returns are not
    // inferred. The unknown tail uses independent type samples (not an exact
    // reconstruction of the original balanced 240-card queue).
    q[enemy]={...zones(selected.r,false),energyTypes:[...selected.types],energyType:selected.types[Math.floor(random()*selected.types.length)],energySupply:energyTail(selected.types,Math.max(0,240-e.turnCount))};
    // Reuse the strict materializer as a final compatibility check. This also
    // detects any inconsistent remembered own hand, before returning a scenario.
    materialize(o,q,seed);
    return freeze(q);
  }
  // A session owns its state; actions are selected by index from its own legal list.
  // No callbacks to live UI, reward system or existing CPU. Diagnostics remain
  // synthetic and developer-only. Opponent policies must not inspect the full
  // scenario when tactical search is later introduced.
  function simulate(observation,scenario,seed){
    let state=materialize(observation,scenario,seed),steps=0;const start=state.turnNumber;
    function actor(){if(state.phase==='finished')return null;return state.phase==='effectChoice'?state.choiceSide:state.phase==='promote'?(state.promotionSide||state.activeSide):state.activeSide;}
    function options(){const side=actor();return side?clone(core.legalActions(clone(state),side)):[];}
    function step(index){if(steps>=256)fail('simulation action budget exhausted');const side=actor();if(!side)fail('finished simulation');const next=clone(state),actions=core.legalActions(next,side);if(!Number.isInteger(index)||index<0||index>=actions.length)fail('invalid legal action index');core.applyAction(next,side,actions[index]);state=next;steps++;return summary();}
    function summary(){return {phase:state.phase,actor:actor(),turnNumber:state.turnNumber,completedTurns:state.turnNumber-start,steps,winner:state.winner||null};}
    // Explicit diagnostic snapshot: only the synthetic battle, never live data.
    return Object.freeze({options,step,summary,scenarioSnapshot:()=>clone(state)});
  }
  return Object.freeze({observe,simulate,createKnowledge,trackBattle,trackedObservation,sampleScenario});
});
