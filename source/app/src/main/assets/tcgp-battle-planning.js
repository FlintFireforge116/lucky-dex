/* Phase 2, stage 1: Classic planning sandbox with opt-in shadow diagnostics.
 * Never pass a live battle to a planner. observe() is the tactical boundary;
 * trackBattle() owns the visibility-filtered engine event subscription.
 * Deliberately supports only ordinary battle-phase positions with known metadata;
 * unresolved choices and unclassified historical mechanics fail closed for now.
 */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./tcgp-battle-core'),require('./tcgp-battle-data'),require('./tcgp-battle-effects'));
  else root.LuckyDexTCGPBattlePlanning=factory(root.LuckyDexTCGPBattleCore,root.LuckyDexTCGPBattleData,root.LuckyDexTCGPBattleEffects);
})(typeof globalThis!=='undefined'?globalThis:this,function(core,data,effects){
  'use strict';
  const SIDES=['player','opponent'],TYPES=['Grass','Fire','Water','Lightning','Psychic','Fighting','Darkness','Metal','Fairy','Colorless'];
  const clone=x=>JSON.parse(JSON.stringify(x));
  const issued=new WeakSet();
  const freeze=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freeze);Object.freeze(x);}return x;};
  const observationErrors=new WeakMap();
  const fail=(msg,category)=>{const error=new Error('Planning sandbox: '+msg);if(category)observationErrors.set(error,category);throw error;};
  const observationKeyCategories=new Map([['battle','battle-fields'],['side','side-fields'],['Pokémon','pokemon-fields'],['Stadium','stadium'],['modifier','modifier'],['modifier filter','modifier'],['visible card','visible-card'],['conditions','status'],['condition','status'],['rules','rules'],['delayed effect','delayed-effect'],['delayed payload','delayed-effect'],['persistent attack effect','attack-effect'],['Pokémon field attackGuard','attack-effect'],['Pokémon field attackGate','attack-effect']]);
  function countObservationFailure(stats,reason,error){if(reason!=='unsupported-observation')return;const category=observationErrors.get(error)||'other';stats.observationFailures[category]=(stats.observationFailures[category]||0)+1;}
  const sideOf=x=>{if(!SIDES.includes(x))fail('invalid side');return x;};
  const num=x=>{if(!Number.isSafeInteger(x)||x<0)fail('invalid counter');return x;};
  const bool=x=>{if(typeof x!=='boolean')fail('invalid flag');return x;};
  const energy=x=>{if(!TYPES.includes(x))fail('invalid Energy type');return x;};
  const card=x=>{if(typeof x!=='string'||!data.cardById(x))fail('unknown scenario/public card');return x;};
  const list=x=>{if(!Array.isArray(x))fail('invalid list');return x;};
  // Reject unclassified metadata by key only, not by inspecting its private value.
  function keys(obj,allowed,label){if(!obj||typeof obj!=='object'||Array.isArray(obj))fail('invalid '+label,observationKeyCategories.get(label));for(const k of Object.keys(obj))if(!allowed.includes(k))fail('unsupported '+label+' field: '+k,observationKeyCategories.get(label));}
  function energyCounts(obj){keys(obj,TYPES,'Energy counts');return Object.fromEntries(Object.keys(obj).sort().map(k=>[k,num(obj[k])]));}
  function conditions(obj){keys(obj,['sleep','confusion','paralysis','poison','burn'],'conditions');return Object.fromEntries(Object.keys(obj).sort().map(k=>{const v=obj[k];if(typeof v==='boolean')return [k,v];keys(v,['amount','appliedTurn','selfDamage',...(['sleep','paralysis'].includes(k)?['recoveryCoins']:[])],'condition');if(v.recoveryCoins!==undefined&&v.recoveryCoins!==2)fail('unsupported status recovery coins');return [k,Object.fromEntries(Object.keys(v).sort().map(p=>[p,num(v[p])]))];}));}
  // Do not retain live UIDs (they can encode original deck-list positions).
  function publicRef(r,uid,turn){keys(r,['uid','cardId','faceUp','ownerSide','zoneGenerated',...(turn===undefined?[]:['pl2PlayedThisTurn','attachedTurn','sm10FromHand'])],'visible card');const o={uid,cardId:card(r.cardId)};if(r.faceUp!==undefined)o.faceUp=bool(r.faceUp);if(r.ownerSide!==undefined)o.ownerSide=sideOf(r.ownerSide);if(r.zoneGenerated!==undefined)o.zoneGenerated=bool(r.zoneGenerated);if(r.pl2PlayedThisTurn!==undefined){if(turn===undefined||data.cardById(o.cardId).trainerType!=='Supporter')fail('invalid public Supporter reference');o.pl2PlayedThisTurn=num(r.pl2PlayedThisTurn);if(o.pl2PlayedThisTurn>turn)fail('future Supporter reference');}if(r.attachedTurn!==undefined){if(turn===undefined||data.cardById(o.cardId).kind!=='trainer')fail('invalid attachment history');o.attachedTurn=num(r.attachedTurn);if(o.attachedTurn>turn)fail('future attachment history');}if(r.sm10FromHand!==undefined){if(turn===undefined||!['Tool','Pokémon Tool'].includes(data.cardById(o.cardId).trainerType)||o.attachedTurn===undefined)fail('invalid Tool history');o.sm10FromHand=bool(r.sm10FromHand);}return o;}
  // Audited public Stadiums with no external state requirements. All other
  // Stadiums and additional metadata still fail closed. Do not copy live UIDs.
  // Exact printed roots; no generic permission for unclassified Stadium choices.
  const stadiumActionIds=new Set(['sv4pt5-81','neo4-100','neo3-61','neo4-99','dp1-114','bw4-90','swsh3-169','swsh7-144','swsh7-230','swsh2-169','swsh8-282','sm5-130','sv9-150','sv10-244','bwp-BW28','bwp-BW39','SNAP99-sign-2','SNAP99-cosmic-2','SNAP99-lab','SNAP99-whirlpool','SNAP99-reflecting-pool']);
  const plainStadiums=new Set(['neo1-97','SNAPFOUNJA-078','swsh10-155','swsh10-214','ex14-75','swsh6-148','swsh10-213','sm10-183','ex11-94','hgss3-76','xy5-140','sv3-192','sv1-167','swsh3-170','sm11-193','sm10-179','ex3-85','pop3-10','ex16-79','SNAP99-lava','SNAP99-waterfall','SNAP99-fallen-logs',...Array.from({length:6},(_,i)=>'SNAP99-sign-'+(i+1)),...Array.from({length:6},(_,i)=>'SNAP99-cosmic-'+(i+1)),...stadiumActionIds]);
  function publicStadium(r,uid='obs-stadium'){
    if(r==null)return null;
    const id=card(r.cardId),c=data.cardById(id);
    if(c.kind!=='trainer'||c.trainerType!=='Stadium')fail('unsupported Stadium card','stadium');
    const orient=id==='xy9-110'?['xy9DownSide']:id==='xy8-145'?['xy8BenchSide','xy8DamageSide']:id==='xy10-94'?['xy10ChaosSide','xy10ChaosMode']:null;
    if(!orient&&!plainStadiums.has(id))fail('unsupported Stadium effect','stadium');
    keys(r,['uid','cardId','ownerSide','newMoonBefore',...(orient||[])],'Stadium');
    if(Object.hasOwn(r,'newMoonBefore')&&!Object.hasOwn(Object.getOwnPropertyDescriptor(r,'newMoonBefore'),'value'))fail('unsupported Stadium field: newMoonBefore');
    const out={uid,cardId:id,ownerSide:sideOf(r.ownerSide)};
    if(orient)for(const k of orient){if(k==='xy10ChaosMode'){if(!['sp','cp'].includes(r[k]))fail('invalid Chaos Tower mode');out[k]=r[k];}else out[k]=sideOf(r[k]);}
    if(id==='xy8-145'&&out.xy8BenchSide===out.xy8DamageSide)fail('invalid Parallel City orientation');
    if(id==='xy10-94'&&out.xy10ChaosSide!==out.ownerSide)fail('invalid Chaos Tower controller');
    return out;
  }
  // Silent Lab's exception is tied to individual Lunatone already in play.
  // Never copy live UIDs; only current public board references can be mapped.
  function projectStadiumHistory(raw,out,refs){
    if(!raw||!Object.hasOwn(raw,'newMoonBefore'))return;
    const xs=raw.newMoonBefore;
    if(!Array.isArray(xs)||xs.length>8)fail('invalid New Moon history');
    const ids=exactArray(xs,xs.length,'New Moon history');
    if(ids.some(id=>typeof id!=='string'||!id)||new Set(ids).size!==ids.length)fail('invalid New Moon history');
    // Only Silent Lab consumes this history. Other Stadiums receive a fresh
    // list on replacement, so dropping irrelevant history is safe.
    if(out.cardId!=='xy5-140')return;
    out.newMoonBefore=ids.map(id=>{
      const found=SIDES.flatMap(w=>refs[w]).filter(x=>x.live===id&&x.slot.cardId==='sv3-92');
      if(found.length!==1)fail('unsupported New Moon reference');return found[0].public;
    });
  }
  // Only public, finite, structurally audited effects. Unknown references and
  // effect fields fail closed; live UIDs never leave this observation boundary.
  function timedSlotEffect(r,kind){
    const allowed=kind==='attackGuard'?['type','kind','target','duration','fromAttack','expiresTurn','effects','preventEffects','preventDamage','minDamage','maxDamage']:['type','target','duration','expiresTurn','coins','reason'];
    keys(r,allowed,'Pokémon field '+kind);const out={};
    if(!Number.isSafeInteger(r.expiresTurn)||r.expiresTurn<0)fail('unsupported nonfinite '+kind);
    for(const k of Object.keys(r)){
      const v=r[k];if(k==='type'){if(v!==(kind==='attackGuard'?'preventDamage':'attackCoinGate'))fail('unsupported guard type');}
      else if(k==='kind'){if(!['preventDamage','preventAll','preventEx','effectsOnly'].includes(v))fail('unsupported guard kind');}
      else if(k==='target'){if(v!==(kind==='attackGuard'?'self':'opponentActive'))fail('unsupported guard target');}
      else if(k==='duration'){if(!['opponentTurn','nextOwnTurn'].includes(v))fail('unsupported guard duration');}
      else if(k==='reason'){if(v!=='Smokescreen')fail('unsupported attack gate reason');}
      else if(['fromAttack','effects','preventEffects','preventDamage'].includes(k))bool(v);
      else {num(v);if(k==='coins'&&![1,2].includes(v))fail('unsupported attack gate coins');}
      out[k]=v;
    }return out;
  }
  function publicAbilityUses(raw,slots,turnCount){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('invalid Ability usage ledger');
    const out={};for(const key of Object.keys(raw)){
      // Both core and legacy AI only consult equality with the current side
      // turn. Expired entries cannot become active again as turns increase.
      // Inspect plain numeric data only; never invoke an unknown accessor.
      const entry=Object.getOwnPropertyDescriptor(raw,key);
      if(entry&&Number.isSafeInteger(entry.value)&&entry.value>=0&&entry.value<turnCount)continue;
      const found=slots.filter(x=>key.startsWith(x.live+':')).sort((a,b)=>b.live.length-a.live.length)[0];if(!found)fail('unsupported Ability usage reference');
      const suffix=key.slice(found.live.length+1);
      const names=found.slot.stack.flatMap(id=>{const c=data.cardById(id);return (c?.abilities?.length?c.abilities:Array.isArray(c?.ability)?c.ability:[c?.ability]).filter(Boolean).map(a=>a.name);});
      // Tool-provided and copied powers require further explicit auditing.
      if(!/^(0|[1-9][0-9]?)$/.test(suffix)&&!(suffix.startsWith('name:')&&names.includes(suffix.slice(5))))fail('unsupported Ability usage key');
      if(!entry||!Object.hasOwn(entry,'value'))fail('unsupported Ability usage reference');const used=num(entry.value);if(used>turnCount)fail('future Ability usage');out[found.public+':'+suffix]=used;
    }return out;
  }
  // Shared usage is keyed by printed Ability family, never physical card UID.
  // The engine compares these counters with the owner's turnCount, not the
  // global turn. Keep current uses for BOTH sides; drop only expired uses.
  const sharedAbilityKeys=['ex10SnappyMove','duplicate','excitingStage','rapidStrikeSearch','direflameWings','Direflame Wings',"Dragon's Hoard",'snap99ZipUp','snap99MetalPull','snap99Rescue','sv2Squawk','sv3QuickSearch','sv65FlipTheScript','sv65SubjugatingChains','sv7FanCall','me1LunarCycle','me1RunErrand'];
  function publicSharedAbilityUses(raw,turnCount){
    keys(raw,sharedAbilityKeys,'shared Ability usage');
    const out={};for(const k of Reflect.ownKeys(raw)){
      if(!sharedAbilityKeys.includes(k))fail('unsupported shared Ability usage key');
      const d=Object.getOwnPropertyDescriptor(raw,k);
      if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid shared Ability usage entry');
      const used=num(d.value);if(used>turnCount)fail('future shared Ability usage');
      if(used===turnCount)out[k]=used;
    }return out;
  }
  // Netherworld Gate is a once-per-side-turn ledger keyed by the physical
  // card, even after that card has moved back to discard. Expired entries
  // cannot become active again. Never read hidden opponent zone identities.
  const isGateCard=id=>(data.cardById(id)?.reprintOf||id)==='swsh11-66';
  const discardFamilies={
    swsh11GateUsed:isGateCard,
    sm3RestorationUsed:id=>['sm3-88','sm3-88a','sm3-139','sm3-158','sma-SV70'].includes(id),
    sm8DoorUsed:id=>['sm8-97','smp-SM151'].includes(id),
    swsh12RevivingUsed:id=>['swsh12-140','swsh12-187'].includes(id),
    bw6RebirthUsed:id=>['bw6-22','bw6-119'].includes(id),
    bw10DiscardAbilityUsed:id=>['bw9-4','bw10-102','bw10-3','bw10-27','bw10-53'].includes(id)
  };
  const discardLedgerKeys=Object.keys(discardFamilies);
  function publicDiscardUses(raw,live,projected,turnCount,own,field,remembered){
    const accepts=discardFamilies[field],label=field==='swsh11GateUsed'?'Gate':field;
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('invalid '+label+' usage ledger');
    const out={};let unresolved=0;
    for(const uid of Object.keys(raw)){
      const entry=Object.getOwnPropertyDescriptor(raw,uid);
      if(!entry||!Object.hasOwn(entry,'value'))fail('invalid '+label+' usage entry');
      const used=num(entry.value);if(used>turnCount)fail('future '+label+' usage');if(used<turnCount)continue;
      const matches=[];
      [live.active,...live.bench].forEach((p,i)=>{if(p?.uid===uid&&p.stack.some(accepts))matches.push(i===0?projected.active.uid:projected.bench[i-1].uid);});
      for(const zone of ['discard','lostZone',...(own?['hand']:[])])live[zone].forEach((r,i)=>{if(r.uid===uid&&accepts(r.cardId))matches.push(zone==='hand'?'obs-'+live.id+'-hand-'+i:projected[zone][i].uid);});
      // The inactive side's discard abilities cannot be used again before
      // beginTurn increments its turnCount. Unobservable departed identities
      // therefore need not be represented; retain CP's stricter Gate policy.
      if(matches.length!==1){if(matches.length===0&&own&&field==='bw10DiscardAbilityUsed'){unresolved++;continue;}if(matches.length===0&&!own&&field!=='swsh11GateUsed')continue;fail('unsupported current '+label+' usage reference');}out[matches[0]]=used;
    }
    if(own&&field==='bw10DiscardAbilityUsed'){
      const bottom=remembered?.bottomDeck||[],current=bottom.flatMap((r,i)=>r.usedOnTurn===turnCount&&accepts(r.cardId)?[projected.deckCount-bottom.length+i]:[]);
      if(current.length!==unresolved)fail('unsupported current '+label+' usage reference');
      for(const i of current)out['hyp-'+live.id+'-deck-'+i]=turnCount;
    }
    return out;
  }
  function publicModifiers(raw,refs){
    return list(raw).map(m=>{
      keys(m,['type','stat','amount','scope','duration','ownerSide','sourceSide','sourceUid','targetUid','fromAttack','filter','startsTurn','expiresTurn','neoTrainerModifier'],'modifier');
      if(m.type!=='modifier'||!['damageReduction','attackDamage'].includes(m.stat)||!Number.isSafeInteger(m.amount)||Math.abs(m.amount)>10000)fail('unsupported modifier stat','modifier');
      if(!Number.isSafeInteger(m.expiresTurn)||m.expiresTurn<0||m.duration!==undefined&&!['turn','opponentTurn','nextOwnTurn'].includes(m.duration))fail('unsupported modifier duration','modifier');
      if(m.scope!==undefined&&!['self','team','both','active','opponentActive'].includes(m.scope))fail('unsupported modifier scope','modifier');
      if(m.filter!==undefined)keys(m.filter,[],'modifier filter');
      const out={type:m.type,stat:m.stat,amount:m.amount,ownerSide:sideOf(m.ownerSide),sourceSide:sideOf(m.sourceSide),expiresTurn:m.expiresTurn};
      for(const k of ['scope','duration'])if(m[k]!==undefined)out[k]=m[k];
      if(m.fromAttack!==undefined)out.fromAttack=bool(m.fromAttack);
      // A public, resolved Trainer source is needed for Legendary Body immunity.
      if(m.neoTrainerModifier!==undefined){const id=card(m.neoTrainerModifier),c=data.cardById(id),e=c.effect;if(m.fromAttack!==false||c.kind!=='trainer'||c.trainerType==='Stadium'||e?.type!=='modifier'||['stat','amount','scope','duration'].some(k=>e[k]!==m[k]))fail('unsupported Trainer modifier source','modifier');out.neoTrainerModifier=id;}
      if(m.filter!==undefined)out.filter={};
      if(m.startsTurn!==undefined)out.startsTurn=m.startsTurn===null?null:num(m.startsTurn);
      for(const [key,who] of [['sourceUid',out.sourceSide],['targetUid',out.ownerSide]]){
        if(m[key]===null&&key==='targetUid'&&['team','both','active','opponentActive'].includes(m.scope)){out[key]=null;continue;}
        const found=refs[who].find(x=>x.live===m[key]);if(!found)fail('unsupported modifier reference','modifier');out[key]=found.public;
      }return out;
    });
  }
  // Public post-attack history: preserve engine semantics, not original UIDs.
  const slotHistoryCounters=['dp2AttackEnergyCountAtDeclaration','dp2AttackEnergyCountAtDeclarationTurn','pl1LastAttackTurn','attackUseCount','dp7DiscardedBasicAttackTurn','neoDestinyLastHitAmount','lastHandEnergyAttachedTurn','lastRetreatedTurn','sm10ToolFromHandTurn','xy8HealedTurn'];
  const persistentSlotTimers=['healingBlockedUntil','sm1NoHealUntil','swsh7SparkTrapUntil','swsh7PrimevalUntil','swsh2NoHandEnergyUntil','ex5NoHandEnergyUntil','xy4NoHandEnergyUntil','gymEnergyLock'];
  const persistentSlotKeys=[...persistentSlotTimers,'retaliate','retreatRetaliation','nextAttackBonuses','stackedAttackBonuses','energyAttachStatusTrap'];
  const linkedAttackKeys=['swsh1Octolock','neoMeanLook','neoWebLock','neoJawClamp','neoScaryFace','neoAttackLock','neoAmnesia','neoScreech'];
  const slotHistoryKeys=[...linkedAttackKeys,...slotHistoryCounters,'snap99BenchedOnSideTurn','snap99PinsirBonusTurn','snap99UpstreamTurn','snap99HatchedTurn','snap99ClampTurn','snap99FrozenMelody','snap99BubbleBroken','snap99BubbleBlockedAttack','snap99AdaptiveType','dp2TorridDamage','lastHandEnergyType','dp7DiscardedBasicAttack','lastDamageSource','lastAttackResult','locks','sm11AttackEffectKeys','xy8DragonDance','cpuDenialTurns','sm10AbilityConditions'];
  const koHistoryTurns=['dp3AllyKoPreviousTurn','lastKnockoutTurn','lastOpponentAttackKoTurn','dppLastDamageKoTurn','pl1GrassKoTurn'];
  const koHistoryCards=['lastOpponentAttackKoCardIds','dppLastDamageKoIds'];
  const sideHistoryKeys=[...koHistoryTurns,...koHistoryCards,'lastAttackName','lastAttackTurn','lastAttackOwnTurn','lastAttackCardId','lastAttackUid','attackCounts','neoObservedAttack','snap99OakPlayedTurn','snap99TrainerTurns','snap99StadiumUsed','snap99CuboneTurn','snap99FluffruitTurn','sm10SupporterTurns','sm5CynthiaTurn','sm12TagSupporterTurn','sv5AncientSupporterTurn','sv5FutureSupporterTurn','holonSupporterPlayedTurn','swsh6StrikeSupporterTurns','stadiumActionUsedTurn','stadiumActionUsedUid','sm12FullForceTurn','smpWaterHealedTurn','swsh10GrantTurn','swsh10GrantCount'];
  let knownAttackNames=null;
  function publicAttackName(name){
    if(!knownAttackNames)knownAttackNames=new Set([...(data.CARDS||[]),...(data.CLASSIC?.CARDS||[])].flatMap(c=>(c.attacks||[]).map(a=>a.name)));
    if(typeof name!=='string'||!knownAttackNames.has(name))fail('unsupported public attack name');return name;
  }
  function publicUid(refs,who,uid){
    if(typeof uid!=='string'||!uid.length)fail('unsupported attack history reference');
    const found=refs[who].find(r=>r.live===uid);if(found)return found.public;
    // A past attacker/witness can have left play. Only preserve equality of
    // these audited history references; never inspect a hidden zone to find it.
    // Separate namespace prevents a departed identity matching a live slot.
    const departed={live:uid,public:'obs-'+who+'-departed-'+refs[who].filter(r=>r.departed).length,departed:true};
    refs[who].push(departed);return departed.public;
  }
  function publicDelayed(raw,refs,turn){return list(raw).map(r=>{
    keys(r,['event','dueTurn','endingSide','originSide','sourceUid','targetUid','spot','fromAttack','effect'],'delayed effect');
    if(r.event!=='endOpponentNextTurn'||r.spot!=null)fail('unsupported delayed target');
    const ending=sideOf(r.endingSide),origin=sideOf(r.originSide),due=num(r.dueTurn);
    if(ending===origin||due<turn||due>turn+1)fail('unsupported delayed timing');
    const effect=r.effect;keys(effect,['type','target','amount','status'],'delayed payload');
    if(effect.target!==undefined&&effect.target!=='eventPokemon')fail('unsupported delayed payload target');
    const e={type:effect.type};if(effect.target!==undefined)e.target=effect.target;
    if(['damage','placeDamageCounters'].includes(e.type)){if(effect.status!==undefined||!Number.isSafeInteger(effect.amount)||effect.amount<=0||effect.amount>10000||effect.amount%10)fail('unsupported delayed damage');e.amount=effect.amount;}
    else if(e.type==='status'){if(effect.amount!==undefined||!['sleep','confusion','paralysis','poison','burn'].includes(effect.status))fail('unsupported delayed status');e.status=effect.status;}
    else if(e.type==='knockOut'||e.type==='discardPokemon'){if(effect.amount!==undefined||effect.status!==undefined)fail('unsupported delayed payload');}
    else fail('unsupported delayed payload');
    const target=refs[ending].find(x=>!x.departed&&x.live===r.targetUid);if(!target)fail('unsupported delayed target reference');
    const source=r.sourceUid===null?null:publicUid(refs,origin,r.sourceUid);
    const out={event:r.event,dueTurn:due,endingSide:ending,originSide:origin,sourceUid:source,targetUid:target.public,effect:e};
    if(r.spot===null)out.spot=null;if(r.fromAttack!==undefined)out.fromAttack=bool(r.fromAttack);return out;
  });}
  function publicLocks(raw){return list(raw).map(l=>{
    keys(l,['type','action','attackName','duration','target','fromAttack','expiresTurn','amount'],'attack lock');
    if(!['attack','retreat','ability','attackReduction'].includes(l.action))fail('unsupported lock action');
    if(!Number.isSafeInteger(l.expiresTurn)||l.expiresTurn<0)fail('unsupported nonfinite lock');
    const out={action:l.action,expiresTurn:l.expiresTurn};
    if(l.type!==undefined){if(l.type!=='lock')fail('unsupported lock type');out.type=l.type;}
    if(l.duration!==undefined){if(!['opponentTurn','nextOwnTurn','turn'].includes(l.duration))fail('unsupported lock duration');out.duration=l.duration;}
    if(l.target!==undefined){if(!['self','opponentActive','active','defender'].includes(l.target))fail('unsupported lock target');out.target=l.target;}
    if(l.attackName!==undefined){if(l.action!=='attack')fail('unsupported named lock');out.attackName=publicAttackName(l.attackName);}
    if(l.fromAttack!==undefined)out.fromAttack=bool(l.fromAttack);
    if(l.amount!==undefined){if(l.action!=='attackReduction')fail('unsupported lock amount');out.amount=num(l.amount);}
    return out;
  });}
  function publicDamageSource(r,refs,turn){
    if(r===null)return null;
    keys(r,['side','uid','cardId','attack','turn','damage','damageKo','snap99Emerge'],'damage source');
    const who=sideOf(r.side),out={side:who,uid:publicUid(refs,who,r.uid),cardId:card(r.cardId),attack:bool(r.attack),turn:num(r.turn)};
    if(out.turn>turn)fail('future damage source');
    if(r.damage!==undefined)out.damage=num(r.damage);
    for(const k of ['damageKo','snap99Emerge'])if(r[k]!==undefined)out[k]=bool(r[k]);return out;
  }
  function publicAttackResult(r,turn){
    if(r===null)return null;
    keys(r,['turn','damage','conditions','energyCardsDiscarded','attackGate','locks','weaknessOverride','resistanceOverride'],'attack result');
    const out={turn:num(r.turn),damage:num(r.damage),conditions:conditions(r.conditions),energyCardsDiscarded:num(r.energyCardsDiscarded),attackGate:r.attackGate===null?null:timedSlotEffect(r.attackGate,'attackGate'),locks:publicLocks(r.locks)};
    if(out.turn>turn)fail('future attack result');
    for(const k of ['weaknessOverride','resistanceOverride'])out[k]=r[k]===null?null:energy(r[k]);return out;
  }
  // Stealthy Hood distinguishes Ability-inflicted conditions from attack status
  // by exact JSON equality. Preserve that relationship when normalizing a slot.
  function publicAbilityConditions(raw,original,projected){
    keys(raw,['sleep','confusion','paralysis','poison','burn'],'Ability condition history');
    const out={};for(const k of Object.keys(raw)){
      const marker=raw[k];if(typeof marker!=='string'||marker.length>128)fail('invalid Ability condition marker');
      let v;try{v=JSON.parse(marker);}catch(_){fail('invalid Ability condition marker');}
      conditions({[k]:v});if(JSON.stringify(v)!==marker)fail('invalid Ability condition serialization');
      if(JSON.stringify(original[k])===marker)out[k]=JSON.stringify(projected[k]);
      else {if(JSON.stringify(projected[k])===marker)fail('ambiguous stale Ability condition marker');out[k]=marker;}
    }return out;
  }
  // These references are public attack aftermath, not card-zone identities.
  // Resolve them only after both boards have detached UIDs. A departed source
  // gets a nonmatching synthetic identity, never a lookup into a hidden zone.
  function projectLinkedAttacks(raw,out,refs,who,turn){
    const foe=who==='player'?'opponent':'player';
    for(const k of linkedAttackKeys)if(Object.hasOwn(raw,k)){
      const d=Object.getOwnPropertyDescriptor(raw,k);if(!Object.hasOwn(d,'value'))fail('invalid linked attack field');
      const r=d.value;if(r===undefined)continue;
      const fields=k==='swsh1Octolock'?['sourceUid','sourceSide','fromAttack']:
        ['neoMeanLook','neoWebLock'].includes(k)?['sourceUid','side']:
        k==='neoAttackLock'?['sourceUid']:k==='neoAmnesia'?['attackName','expiresTurn']:['sourceUid','expiresTurn'];
      keys(r,fields,'linked attack effect');
      for(const f of fields){const x=Object.getOwnPropertyDescriptor(r,f);if(!x||!Object.hasOwn(x,'value'))fail('invalid linked attack field');}
      const v={};
      if(fields.includes('sourceUid'))v.sourceUid=publicUid(refs,foe,r.sourceUid);
      for(const f of ['sourceSide','side'])if(fields.includes(f)){if(r[f]!==foe)fail('invalid linked attack side');v[f]=foe;}
      if(fields.includes('fromAttack')){if(r.fromAttack!==true)fail('invalid linked attack origin');v.fromAttack=true;}
      if(fields.includes('expiresTurn')){const t=num(r.expiresTurn);if(t>turn+(k==='neoScreech'?2:1))fail('invalid linked attack timer');v.expiresTurn=t;}
      if(fields.includes('attackName'))v.attackName=publicAttackName(r.attackName);
      out[k]=v;
    }
  }
  function projectSlotHistory(raw,out,refs,turn,ownerTurn){
    // Joyful Jump uses the owner's turn counter, NOT the global battle turn.
    // The marker can remain on evolved slots; preserve its timing while live.
    if(Object.hasOwn(raw,'snap99BenchedOnSideTurn')){
      const d=Object.getOwnPropertyDescriptor(raw,'snap99BenchedOnSideTurn');
      if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid Chansey bench history');
      const t=num(d.value);if(t>ownerTurn)fail('future Chansey bench history');
      if(t>=ownerTurn-1)out.snap99BenchedOnSideTurn=t;
    }
    // Pinsir Shadow's bonus belongs to the recipient, even after Stadium replacement.
    if(Object.hasOwn(raw,'snap99PinsirBonusTurn')){
      const d=Object.getOwnPropertyDescriptor(raw,'snap99PinsirBonusTurn');
      if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid Pinsir bonus history');
      const t=num(d.value);if(t>turn)fail('future Pinsir bonus history');
      if(t===turn)out.snap99PinsirBonusTurn=t;
    }
    for(const k of ['snap99UpstreamTurn','snap99HatchedTurn','snap99ClampTurn'])if(raw[k]!==undefined){const t=num(raw[k]);if(t>turn)fail('future Snap Pokémon history');out[k]=t;}
    if(raw.dp2TorridDamage!==undefined){if(![0,30].includes(raw.dp2TorridDamage))fail('unsupported Torrid Damage');out.dp2TorridDamage=raw.dp2TorridDamage;}
    if(raw.snap99FrozenMelody!==undefined)out.snap99FrozenMelody=bool(raw.snap99FrozenMelody);
    // The broken bubble belongs to the physical in-play Mew, not its position.
    if(raw.snap99BubbleBroken!==undefined){if(raw.cardId!=='SNAP99-151')fail('unexpected Psychic Bubble state');out.snap99BubbleBroken=bool(raw.snap99BubbleBroken);}
    // The blocked-attack key is only consumed during the same resolving attack.
    // observe() accepts ordinary battle decisions only, and every new attack
    // increments snap99AttackSerial. Do not leak its embedded live attacker UID.
    if(raw.snap99BubbleBlockedAttack!==undefined){if(raw.cardId!=='SNAP99-151'||raw.snap99BubbleBroken!==true||typeof raw.snap99BubbleBlockedAttack!=='string'||!/^\d+:\d+:.+$/.test(raw.snap99BubbleBlockedAttack))fail('invalid Psychic Bubble attack history');}
    if(raw.snap99AdaptiveType!==undefined)out.snap99AdaptiveType=energy(raw.snap99AdaptiveType);
    if(raw.sm10AbilityConditions!==undefined)out.sm10AbilityConditions=publicAbilityConditions(raw.sm10AbilityConditions,raw.conditions,out.conditions);
    if(raw.xy8DragonDance!==undefined)out.xy8DragonDance=bool(raw.xy8DragonDance);
    if(raw.cpuDenialTurns!==undefined){const ts=list(raw.cpuDenialTurns).map(num);if(ts.length>3||ts.some((t,i)=>t>turn||i>0&&t<=ts[i-1]))fail('invalid public denial history');out.cpuDenialTurns=ts;}
    for(const k of slotHistoryCounters)if(raw[k]!==undefined){out[k]=num(raw[k]);if(k.endsWith('Turn')&&out[k]>turn)fail('future slot attack history');}
    if(raw.lastHandEnergyType!==undefined){if(raw.lastHandEnergyAttachedTurn===undefined)fail('missing hand Energy attachment turn');
      // Special Energy providers can report a wildcard here; this is historical
      // attachment metadata, not a Basic Energy pool or a zone supply type.
      out.lastHandEnergyType=raw.lastHandEnergyType==='Miracle'?'Miracle':energy(raw.lastHandEnergyType);}
    if(raw.lastHandEnergyAttachedTurn!==undefined&&raw.lastHandEnergyType===undefined)fail('missing hand Energy attachment type');
    if(raw.dp7DiscardedBasicAttack!==undefined)out.dp7DiscardedBasicAttack=energyCounts(raw.dp7DiscardedBasicAttack);
    if(raw.lastDamageSource!==undefined)out.lastDamageSource=publicDamageSource(raw.lastDamageSource,refs,turn);
    if(raw.lastAttackResult!==undefined)out.lastAttackResult=publicAttackResult(raw.lastAttackResult,turn);
    if(raw.locks!==undefined)out.locks=publicLocks(raw.locks);
    if(raw.sm11AttackEffectKeys!==undefined)out.sm11AttackEffectKeys=list(raw.sm11AttackEffectKeys).map(k=>{if(!['attackGuard','attackGate','weaknessOverride','weaknessOverrideExpiresTurn','xy4TrickStickerUntil','resistanceOverride','typeOverride',...persistentSlotKeys,...linkedAttackKeys].includes(k))fail('unsupported tracked attack effect');return k;});
  }
  let knownSupporterNames=null;
  function publicSupporterTurns(raw,turn,allowed){
    if(!raw||typeof raw!=='object'||Array.isArray(raw))fail('invalid Supporter history');
    return Object.fromEntries(Object.keys(raw).map(k=>{if(!allowed.has(k))fail('unknown public Supporter history key');const t=num(raw[k]);if(t>turn)fail('future Supporter history');return [k,t];}));
  }
  // Publicly played Trainer IDs and used Stadium actions, never hidden refs.
  // Pester Ball protects the Bench for one additional turn; other consumers
  // consult only the current global turn.
  function projectSnapHistory(raw,out,turn){
    for(const field of ['snap99TrainerTurns','snap99StadiumUsed']){
      if(!Object.hasOwn(raw,field))continue;
      const d=Object.getOwnPropertyDescriptor(raw,field);
      if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid Snap history');
      const history=d.value;
      if(!history||typeof history!=='object'||Array.isArray(history)||![Object.prototype,null].includes(Object.getPrototypeOf(history)))fail('invalid Snap history');
      const projected={};
      for(const id of Reflect.ownKeys(history)){
        const entry=Object.getOwnPropertyDescriptor(history,id);
        if(typeof id!=='string'||!id.startsWith('SNAP99-')||!entry.enumerable||!Object.hasOwn(entry,'value'))fail('invalid Snap history entry');
        const c=data.cardById(id);
        if(c?.kind!=='trainer'||(field==='snap99StadiumUsed'&&(c.trainerType!=='Stadium'||c.effect?.type!=='stadiumAction'||c.reprintOf)))fail('unknown Snap history card');
        const t=num(entry.value);if(t>turn)fail('future Snap history');
        if(t===turn||(field==='snap99TrainerTurns'&&id==='SNAP99-pester'&&t===turn-1))projected[id]=t;
      }
      if(Object.keys(projected).length)out[field]=projected;
    }
  }
  function projectSideHistory(raw,out,refs,who,turn,stadium){
    projectSnapHistory(raw,out,turn);
    for(const k of ['snap99CuboneTurn','snap99FluffruitTurn'])if(raw[k]!==undefined){const t=num(raw[k]);if(t>turn)fail('future Snap side history');if(t===turn)out[k]=t;}
    // Grant is a public, global-turn damage modifier. Preserve the exact
    // accumulated count, not a guessed single use. Expired grants never recur.
    if(Object.hasOwn(raw,'swsh10GrantTurn')||Object.hasOwn(raw,'swsh10GrantCount')){
      const td=Object.getOwnPropertyDescriptor(raw,'swsh10GrantTurn'),cd=Object.getOwnPropertyDescriptor(raw,'swsh10GrantCount');
      if(!td||!cd||!Object.hasOwn(td,'value')||!Object.hasOwn(cd,'value')||!td.enumerable||!cd.enumerable)fail('invalid Grant history');
      const t=num(td.value),n=num(cd.value);if(t>turn||n<1||n>10000)fail('invalid Grant history');
      if(t===turn){out.swsh10GrantTurn=t;out.swsh10GrantCount=n;}
    }
    if(raw.smpWaterHealedTurn!==undefined){out.smpWaterHealedTurn=num(raw.smpWaterHealedTurn);if(out.smpWaterHealedTurn>turn)fail('future Water healing history');}
    if(raw.stadiumActionUsedTurn!==undefined||raw.stadiumActionUsedUid!==undefined){const t=num(raw.stadiumActionUsedTurn);if(t>turn||typeof raw.stadiumActionUsedUid!=='string')fail('invalid Stadium action history');out.stadiumActionUsedTurn=t;out.stadiumActionUsedUid=stadium&&raw.stadiumActionUsedUid===stadium.uid?'obs-stadium':'obs-departed-stadium';}
    for(const k of ['sm12FullForceTurn','sm5CynthiaTurn','sm12TagSupporterTurn','sv5AncientSupporterTurn','sv5FutureSupporterTurn','holonSupporterPlayedTurn'])if(raw[k]!==undefined){out[k]=num(raw[k]);if(out[k]>turn)fail('future Supporter history');}
    if(raw.sm10SupporterTurns!==undefined){if(!knownSupporterNames)knownSupporterNames=new Set([...(data.CARDS||[]),...(data.CLASSIC?.CARDS||[])].filter(c=>c.trainerType==='Supporter').map(c=>c.name));out.sm10SupporterTurns=publicSupporterTurns(raw.sm10SupporterTurns,turn,knownSupporterNames);}
    if(raw.swsh6StrikeSupporterTurns!==undefined)out.swsh6StrikeSupporterTurns=publicSupporterTurns(raw.swsh6StrikeSupporterTurns,turn,new Set(['single','rapid']));
    if(raw.snap99OakPlayedTurn!==undefined){out.snap99OakPlayedTurn=num(raw.snap99OakPlayedTurn);if(out.snap99OakPlayedTurn>turn)fail('future Oak history');}
    for(const k of koHistoryTurns){
      if(k==='pl1GrassKoTurn'){
        // Shaymin LV.X checks the preceding global attack turn. Keep the
        // current turn too: it becomes the preceding turn after endTurn.
        if(Object.hasOwn(raw,k)){const d=Object.getOwnPropertyDescriptor(raw,k);if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid Grass knockout history');const t=num(d.value);if(t>turn)fail('future knockout history');if(t>=turn-1)out[k]=t;}
      }else if(raw[k]!==undefined){out[k]=num(raw[k]);if(out[k]>turn)fail('future knockout history');}
    }
    for(const k of koHistoryCards)if(raw[k]!==undefined)out[k]=list(raw[k]).map(card);
    const last=['lastAttackName','lastAttackTurn','lastAttackOwnTurn','lastAttackCardId','lastAttackUid'];
    if(last.some(k=>raw[k]!==undefined)){
      const id=card(raw.lastAttackCardId),name=publicAttackName(raw.lastAttackName);
      out.lastAttackName=name;out.lastAttackCardId=id;out.lastAttackUid=publicUid(refs,who,raw.lastAttackUid);
      out.lastAttackTurn=num(raw.lastAttackTurn);out.lastAttackOwnTurn=num(raw.lastAttackOwnTurn);
      if(out.lastAttackTurn>turn||out.lastAttackOwnTurn>out.turnCount)fail('future attack history');
    }
    if(raw.attackCounts!==undefined){const counts=raw.attackCounts;if(!counts||typeof counts!=='object'||Array.isArray(counts))fail('invalid attack counts');out.attackCounts=Object.fromEntries(Object.keys(counts).map(k=>[publicAttackName(k),num(counts[k])]));}
    if(raw.neoObservedAttack!==undefined){const r=raw.neoObservedAttack;keys(r,['turn','cardId','attackIndex','witnesses'],'observed attack');const id=card(r.cardId),index=num(r.attackIndex),t=num(r.turn);if(t>turn||!data.cardById(id).attacks?.[index])fail('invalid observed attack');out.neoObservedAttack={turn:t,cardId:id,attackIndex:index,witnesses:list(r.witnesses).map(uid=>publicUid(refs,who,uid))};}
  }
  // Perfection records the actual attacker in lastAttackCardId and the
  // printed donor/index in the opposing side's public attack witness. Verify
  // the two records together after both sides have been projected. The donor
  // can have left play; never inspect hidden zones to recover its identity.
  function validateAttackHistory(observation){
    for(const who of SIDES){
      const b=observation.sides[who];if(b.lastAttackCardId===undefined)continue;
      const attacker=data.cardById(b.lastAttackCardId);
      if(attacker.attacks?.some(a=>a.name===b.lastAttackName))continue;
      const witness=observation.sides[who==='player'?'opponent':'player'].neoObservedAttack;
      const donor=witness&&data.cardById(witness.cardId);
      if(!['sm11-71','sm11-222','sm11-242'].includes(attacker.reprintOf||attacker.id)||
         witness?.turn!==b.lastAttackTurn||!donor?.battleEnabled||
         !effects.matchesFilter(donor,{isExOrGX:true})||donor.attacks?.[witness.attackIndex]?.name!==b.lastAttackName)
        fail('unsupported copied attack history');
    }
  }
  // Public, finite Energy and suppression state. Keep original physical
  // counters and remap conversion endpoints, never hidden identities.
  const energySlotTurns=['aquapolisIonCoatingUntil','expeditionBasicFireUntil','sm10AbilityLockUntil','neoDestinyPowerLockUntil','neoGazeUntil'];
  const energySideTurns=['sm8BlazingTurn','swsh10CologneTurn','xy9ShadowStitchUntil','swsh8PitchTurn','bw4PokemonCenterUsed','dp7EmperorAuraUntil','gym2PowerLockUntil','ex14PowerLockUntil','founjaNoHealUntil'];
  const energyBattleTurns=['xy7HexManiacUntil','xy11WickedWindUntil','neoPowerLockUntil'];
  function publicTurns(raw,out,fields,turn){
    for(const k of fields)if(Object.hasOwn(raw,k)){const d=Object.getOwnPropertyDescriptor(raw,k);if(!Object.hasOwn(d,'value'))fail('invalid public Energy timer');if(d.value===undefined)continue;const t=num(d.value);
      const ahead=['sm10AbilityLockUntil','neoDestinyPowerLockUntil','neoPowerLockUntil'].includes(k)?2:['xy7HexManiacUntil','xy9ShadowStitchUntil','xy11WickedWindUntil','dp7EmperorAuraUntil','gym2PowerLockUntil','ex14PowerLockUntil','founjaNoHealUntil'].includes(k)?1:0;
      if(t>turn+ahead)fail('invalid public Energy timer');out[k]=t;}
  }
  function publicConversions(raw,refs,who,turn,used){
    const out=[],sources=new Set();
    for(const r of list(raw)){
      keys(r,['turn','sourceUid','targetUid','from','to'],'Energy conversion');
      const t=num(r.turn);if(t>turn)fail('future Energy conversion');if(t<turn)continue;
      const source=refs[who].find(x=>x.live===r.sourceUid&&!x.departed);
      if(!source||sources.has(source.public))fail('unsupported Energy conversion source');
      sources.add(source.public);
      const from=energy(r.from),to=energy(r.to);if(from===to||from==='Colorless'||to==='Colorless')fail('invalid Energy conversion types');
      let target=null;
      if(r.targetUid!==null){
        const matches=SIDES.flatMap(w=>refs[w]).filter(x=>!x.departed&&x.live===r.targetUid);
        if(matches.length!==1)fail('unsupported Energy conversion target');target=matches[0];
        const k=target.public+':'+from;used[k]=(used[k]||0)+1;
        if(used[k]>(target.slot.energy[from]||0))fail('Energy conversion exceeds physical Basic Energy');
      }
      // A consumed record with a null target still prevents another use of
      // this converter in the same turn. Do not drop it before simulation.
      out.push({turn:t,sourceUid:source.public,targetUid:target?.public??null,from,to});
    }
    return out;
  }
  // The same exact pair identities as the shared LEGEND assembly resolver.
  // Reprints must not substitute for a physical half from another pair.
  const legendPairs=new Map([['hgss1-111','hgss1-112'],['hgss1-113','hgss1-114'],['hgss2-90','hgss2-91'],['hgss2-92','hgss2-93'],['hgss2-94','hgss2-95'],['hgss3-87','hgss3-88'],['hgss3-89','hgss3-90'],['hgss4-99','hgss4-100'],['me55c-99','me55c-100'],['hgss4-101','hgss4-102']]);
  const unionGroups=new Set(data.CLASSIC.CARDS.filter(c=>c.pokemonVUnion&&c.battleEnabled).map(c=>c.vUnionGroup));
  function unionParts(id){const c=data.cardById(id),ids=c?.vUnionParts;return c?.pokemonVUnion&&Array.isArray(ids)&&ids.length===4&&ids[0]===id&&new Set(ids).size===4&&ids.every(x=>data.cardById(x)?.pokemonVUnion&&data.cardById(x).vUnionGroup===c.vUnionGroup&&data.cardById(x).battleEnabled)?ids:null;}
  function exactArray(raw,n,label){if(!Array.isArray(raw)||raw.length!==n||Reflect.ownKeys(raw).length!==n+1)fail('invalid '+label);return Array.from({length:n},(_,i)=>{const d=Object.getOwnPropertyDescriptor(raw,String(i));if(!d||!Object.hasOwn(d,'value')||!d.enumerable)fail('invalid '+label);return d.value;});}
  function publicUnionUses(raw){if(!Array.isArray(raw)||raw.length>unionGroups.size)fail('invalid V-UNION usage');const xs=exactArray(raw,raw.length,'V-UNION usage');if(xs.some(x=>!unionGroups.has(x))||new Set(xs).size!==xs.length)fail('invalid V-UNION usage');return xs;}
  function publicAssembly(p,o,turn){
    for(const k of ['legendHalfUids','vUnionParts'])if(Object.hasOwn(p,k)&&!Object.hasOwn(Object.getOwnPropertyDescriptor(p,k),'value'))fail('invalid assembly references');
    const c=data.cardById(o.cardId);if(c?.pokemonVUnion&&p.vUnionParts===undefined||c?.stage==='LEGEND'&&p.legendHalfUids===undefined)fail('missing assembly references');
    if(p.legendHalfUids!==undefined){const ids=exactArray(p.legendHalfUids,2,'LEGEND references');if(o.stack.length!==2||o.stack[0]!==o.cardId||legendPairs.get(o.cardId)!==o.stack[1]||ids[0]!==p.uid||ids.some(x=>typeof x!=='string'||!x)||ids[0]===ids[1]||p.vUnionParts!==undefined)fail('unsupported LEGEND pair');o.legendHalfUids=[o.uid,o.uid+'-legend-1'];}
    if(p.vUnionParts!==undefined){const ids=unionParts(o.cardId),parts=exactArray(p.vUnionParts,4,'V-UNION parts');if(!ids||o.stack.length!==1||o.stack[0]!==o.cardId||parts.some((r,i)=>!r||r.cardId!==ids[i]||typeof r.uid!=='string'||!r.uid)||parts[0].uid!==p.uid||new Set(parts.map(r=>r.uid)).size!==4)fail('unsupported V-UNION parts');o.vUnionParts=parts.map((r,i)=>publicRef(r,i===0?o.uid:o.uid+'-union-'+i,turn));}
  }
  // Audited public attack aftermath. Accept only engine-defined fields, finite
  // timers and printed attack names; never copy arbitrary nested objects.
  function publicPersistentEffects(p,o,turn){
    const read=(r,k)=>{const d=Object.getOwnPropertyDescriptor(r,k);if(!d||!Object.hasOwn(d,'value'))fail('invalid persistent attack field');return d.value;};
    const shape=(r,ks)=>{keys(r,ks,'persistent attack effect');for(const k of Object.keys(r))read(r,k);};
    const timer=(n,ahead=1)=>{const t=num(n);if(t>turn+ahead)fail('invalid persistent attack timer');return t;};
    const amount=n=>{const v=num(n);if(v%10||v>100000)fail('invalid persistent attack amount');return v;};
    const name=n=>n==='*'?n:publicAttackName(n);
    for(const k of persistentSlotKeys)if(Object.hasOwn(p,k)){
      const r=read(p,k);if(r===undefined)continue;
      if(persistentSlotTimers.includes(k)){o[k]=timer(r);continue;}
      if(k==='retaliate'){
        shape(r,['type','target','amount','duration','reflectActual','sm10Counters','sm9CounterPlacement','expiresTurn']);
        if(r.type!=='retaliateDamage'||!['opponentTurn','whileActive'].includes(r.duration)||r.target!==undefined&&r.target!=='self')fail('invalid retaliation descriptor');
        const expiresTurn=r.duration==='whileActive'&&r.expiresTurn===null?null:timer(r.expiresTurn);
        if(r.duration==='whileActive'&&expiresTurn!==null)fail('invalid retaliation duration');
        const v={type:r.type,amount:amount(r.amount),duration:r.duration,expiresTurn};
        if(r.target!==undefined)v.target=r.target;
        for(const f of ['reflectActual','sm10Counters','sm9CounterPlacement'])if(r[f]!==undefined)v[f]=bool(r[f]);o[k]=v;
      }else if(k==='retreatRetaliation'){
        shape(r,['amount','expiresTurn']);o[k]={amount:amount(r.amount),expiresTurn:timer(r.expiresTurn)};
      }else if(k==='nextAttackBonuses'){
        o[k]=exactArray(r,r?.length,'next attack bonuses').map(v=>{shape(v,['attackName','amount','turn']);return {attackName:name(v.attackName),amount:amount(v.amount),turn:timer(v.turn,2)};});
      }else if(k==='stackedAttackBonuses'){
        if(!r||typeof r!=='object'||Array.isArray(r))fail('invalid stacked attack bonuses');o[k]=Object.fromEntries(Object.keys(r).map(n=>[publicAttackName(n),amount(read(r,n))]));
      }else if(k==='energyAttachStatusTrap'){
        shape(r,['status','damageCounters','neo3TriggeredPoison','expiresTurn']);
        const v={expiresTurn:timer(r.expiresTurn),neo3TriggeredPoison:bool(r.neo3TriggeredPoison)};
        if(r.status!==undefined){if(!['sleep','confusion','paralysis','poison','burn'].includes(r.status))fail('invalid attachment trap status');v.status=r.status;}
        if(r.damageCounters!==undefined)v.damageCounters=amount(r.damageCounters);
        if(!v.status&&!v.damageCounters||v.neo3TriggeredPoison&&(v.status!=='poison'||v.damageCounters))fail('invalid attachment trap');o[k]=v;
      }
    }
  }
  function publicSlot(p,uid,turn){if(p===null)return null;keys(p,['uid','cardId','stack','legendHalfUids','vUnionParts','damage','energy','specialEnergy','playedOnSideTurn','benchSlot','conditions','tool','extraTools','temporaryTrainers','evolvedOnTurn','movedToActiveTurn','bw7RetreatAdjustment','dp2RetreatAdjustment','attackGuard','attackGate','energyTypeOverride','weaknessOverride','resistanceOverride','weaknessOverrideExpiresTurn','xy4TrickStickerUntil','typeOverride',...persistentSlotKeys,...energySlotTurns,...slotHistoryKeys],'Pokémon');if(Number(p.bw7RetreatAdjustment||0)!==0||Number(p.dp2RetreatAdjustment||0)!==0)fail('unsupported retreat modifier','pokemon-fields');const o={uid,cardId:card(p.cardId),stack:list(p.stack).map(card),damage:num(p.damage),energy:energyCounts(p.energy),specialEnergy:list(p.specialEnergy).map((r,i)=>publicRef(r,uid+'-special-'+i,turn)),playedOnSideTurn:num(p.playedOnSideTurn),benchSlot:p.benchSlot===null?null:num(p.benchSlot),conditions:conditions(p.conditions),tool:p.tool?publicRef(p.tool,uid+'-tool',turn):null,extraTools:list(p.extraTools).map((r,i)=>publicRef(r,uid+'-tool-'+i,turn)),temporaryTrainers:list(p.temporaryTrainers).map((r,i)=>publicRef(r,uid+'-temporary-'+i,turn))};for(const k of ['evolvedOnTurn','movedToActiveTurn'])if(p[k]!==undefined)o[k]=num(p[k]);for(const k of ['attackGuard','attackGate'])if(p[k]!==undefined)o[k]=timedSlotEffect(p[k],k);publicTurns(p,o,energySlotTurns,turn);
    if(p.energyTypeOverride!==undefined){const q=p.energyTypeOverride;keys(q,['type','duration','expiresTurn'],'Energy type override');const t=num(q.expiresTurn);if(t>turn||q.duration!==undefined&&q.duration!=='turn')fail('invalid public Energy override');o.energyTypeOverride={type:energy(q.type),expiresTurn:t,...(q.duration===undefined?{}:{duration:q.duration})};}
    // Matchup overrides are public effects, not hidden card information.
    // Preserve even expired type overrides: the resolver checks their timer.
    for(const k of ['weaknessOverride','resistanceOverride','weaknessOverrideExpiresTurn','xy4TrickStickerUntil','typeOverride']){
      if(Object.hasOwn(p,k)&&!Object.hasOwn(Object.getOwnPropertyDescriptor(p,k),'value'))fail('invalid public matchup field');
    }
    for(const k of ['weaknessOverride','resistanceOverride'])if(p[k]!==undefined)o[k]=energy(p[k]);
    for(const k of ['weaknessOverrideExpiresTurn','xy4TrickStickerUntil'])if(p[k]!==undefined){const t=num(p[k]);if(t>turn+2)fail('invalid public matchup timer');o[k]=t;}
    if(p.typeOverride!==undefined){const q=p.typeOverride;keys(q,['type','types','expiresTurn'],'type override');
      for(const k of Object.keys(q))if(!Object.hasOwn(Object.getOwnPropertyDescriptor(q,k),'value'))fail('invalid public type override');
      const t=num(q.expiresTurn);if(t>turn+2||Object.hasOwn(q,'type')===Object.hasOwn(q,'types'))fail('invalid public type override');
      if(Object.hasOwn(q,'type'))o.typeOverride={type:energy(q.type),expiresTurn:t};
      else {const ts=exactArray(q.types,q.types?.length,'type override').map(energy);if(!ts.length||ts.length>TYPES.length||new Set(ts).size!==ts.length)fail('invalid public type override');o.typeOverride={types:ts,expiresTurn:t};}
    }
    publicPersistentEffects(p,o,turn);publicAssembly(p,o,turn);return o;}
  const RULES={id:'classic',deckSize:30,openingHand:7,prizeCount:5,winMode:'prizes',winPoints:null,handLimit:8,benchSize:3,firstTurnEnergy:true};
  const counters=['benchLimit','points','prizesTaken','turnCount','pointsGainedThisTurn','pointsGainedLastTurn','knockoutsTaken','bw8SupportersPlayed','sm11LastGxTurn','snap99HandPlayTurn','snap99HandPlayCount'];
  const flags=['energyAvailable','energyUsed','handEnergyUsed','retreated','supporterUsed','stadiumUsed','gxAttackUsed','vstarPowerUsed','sm11GxLocked'];
  const sideKeys=['id','deck','hand','discard','lostZone','energyDiscard','energySupply','active','bench','prizes','handLimit','energyTypes','energyType','nextEnergyType','lastKnockedOutCardIds','birthdayDeclared','birthdayVirtual','abilityUsed','sharedAbilityUsed','vUnionUsed',...discardLedgerKeys,'neoEnergyConversions',...energySideTurns,...sideHistoryKeys,...counters,...flags];
  function observe(state,viewer='opponent',memory=null){
    sideOf(viewer);
    const memoryData=memory===null?null:memories.get(memory)?.();
    if(memory!==null&&!memoryData)fail('requires an issued knowledge tracker');
    if(memoryData&&memoryData.viewer!==viewer)fail('knowledge viewer mismatch');
    if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer)fail('requires an ordinary Classic decision on observer turn');
    keys(state,['schema','format','rules','rngState','phase','winner','reason','setupSide','firstSide','activeSide','turnNumber','log','sides','pendingChoice','choiceSide','stadium','modifiers','pendingPrizeClaims','classicOpponent','openingToss','lentalDamOverflow','snap99AttackSerial','snap99WaterfallQueue','snap99EvaluationLast','snap99SecondStadium','delayedEffects','pendingAfterPromotion','promotionQueue','promotionSide','wpChainQueue','sm10GXAttack',...energyBattleTurns],'battle');
    if(state.snap99WaterfallQueue!==undefined&&list(state.snap99WaterfallQueue).length)fail('unsupported pending Waterfall','pending-effect');
    // Evolution initializes this queue even if no eligible Eevee exists.
    // Nonempty queues represent pending effects and remain unsupported.
    if(state.wpChainQueue!==undefined&&list(state.wpChainQueue).length)fail('unsupported pending Chain Reaction','pending-effect');
    if(state.pendingAfterPromotion!=null||state.promotionSide!=null||state.promotionQueue!==undefined&&list(state.promotionQueue).length)fail('unsupported active promotion','pending-effect');
    // UI opponent descriptor is ignored entirely; a completed opening toss has no pending choice.
    if(state.openingToss&&state.openingToss.stage!=='done')fail('opening toss not completed');
    if(state.schema!==1||state.winner||state.reason||state.pendingChoice||state.choiceSide||state.setupSide||state.lentalDamOverflow||state.pendingPrizeClaims?.length)fail('unsupported active effect or nonstandard battle','pending-effect');
    keys(state.rules,Object.keys(RULES),'rules');if(Object.entries(RULES).some(([k,v])=>state.rules[k]!==v))fail('unsupported rules profile','rules');
    const observation={schema:1,viewer,firstSide:sideOf(state.firstSide),activeSide:viewer,turnNumber:num(state.turnNumber),stadium:publicStadium(state.stadium),sides:{}};const refs={};publicTurns(state,observation,energyBattleTurns,observation.turnNumber);
    for(const who of SIDES){const b=state.sides[who];keys(b,sideKeys,'side');if(b.id!==who||b.handLimit!==8)fail('unsupported side bookkeeping','side-fields');
      // Virtual birthdays are a public match rule, not a private declaration.
      // Preserve the rule in sampled worlds; never read the other side's declaration.
      if(who===viewer&&b.birthdayDeclared)fail('birthday mechanic not yet supported');
      const own=who===viewer,uid='obs-'+who;
      const o={active:publicSlot(b.active,uid+'-active',observation.turnNumber),bench:list(b.bench).map((p,i)=>publicSlot(p,uid+'-bench-'+i,observation.turnNumber)),discard:list(b.discard).map((r,i)=>publicRef(r,uid+'-discard-'+i,observation.turnNumber)),lostZone:list(b.lostZone).map((r,i)=>publicRef(r,uid+'-lost-'+i,observation.turnNumber)),energyDiscard:energyCounts(b.energyDiscard),deckCount:list(b.deck).length,handCount:list(b.hand).length,prizes:list(b.prizes).map((r,i)=>r.faceUp===true?publicRef(r,uid+'-prize-'+i):null),lastKnockedOutCardIds:list(b.lastKnockedOutCardIds).map(card)};
      if(!o.active)fail('missing Active');refs[who]=[b.active,...b.bench].map((slot,i)=>({live:slot.uid,public:i===0?o.active.uid:o.bench[i-1].uid,slot:i===0?o.active:o.bench[i-1]}));if(refs[who].some(x=>typeof x.live!=='string')||new Set(refs[who].map(x=>x.live)).size!==refs[who].length)fail('invalid public Pokémon references');// Preserve only same-turn departed identities already visible to this observer.
      // The synthetic UID must equal the zone ref if it re-enters play.
      const visibleAbilityRefs=[...refs[who]];
      if(Object.keys(b.abilityUsed||{}).some(k=>Object.getOwnPropertyDescriptor(b.abilityUsed,k)?.value===b.turnCount))for(const zone of ['discard','lostZone',...(own?['hand']:[])]){
        const projected=zone==='hand'?b.hand.map((r,i)=>publicRef(r,uid+'-hand-'+i,observation.turnNumber)):o[zone];
        b[zone].forEach((r,i)=>{const pr=projected[i];if(data.cardById(pr.cardId)?.kind==='pokemon'&&typeof r.uid==='string'&&!visibleAbilityRefs.some(x=>x.live===r.uid))visibleAbilityRefs.push({live:r.uid,public:pr.uid,slot:{stack:[pr.cardId]}});});
      }
      o.birthdayVirtual=bool(b.birthdayVirtual??false);o.abilityUsed=publicAbilityUses(b.abilityUsed||{},visibleAbilityRefs,num(b.turnCount??0));for(const k of counters)o[k]=num(b[k]??0);for(const k of flags)o[k]=bool(b[k]??false);
      if(Object.hasOwn(b,'sharedAbilityUsed')){const d=Object.getOwnPropertyDescriptor(b,'sharedAbilityUsed');if(!d||!Object.hasOwn(d,'value'))fail('invalid shared Ability usage ledger');o.sharedAbilityUsed=publicSharedAbilityUses(d.value,o.turnCount);}
      if(Object.hasOwn(b,'vUnionUsed')){const d=Object.getOwnPropertyDescriptor(b,'vUnionUsed');if(!d||!Object.hasOwn(d,'value'))fail('invalid V-UNION usage');o.vUnionUsed=publicUnionUses(d.value);}
      for(const p of [o.active,...o.bench])if(p?.vUnionParts&&!o.vUnionUsed?.includes(data.cardById(p.cardId).vUnionGroup))fail('missing V-UNION usage');
      for(const k of discardLedgerKeys)if(b[k]!==undefined)o[k]=publicDiscardUses(b[k],b,o,o.turnCount,own,k,memoryData?.sides[who]);
      // Only the observer sees its own Energy queue preview (current plus next two).
      if(own){o.hand=b.hand.map((r,i)=>publicRef(r,uid+'-hand-'+i,observation.turnNumber));o.energyTypes=list(b.energyTypes).map(energy);o.energyType=b.energyType===null?null:energy(b.energyType);o.energySupplyCount=list(b.energySupply).length;o.energyPreview=b.energySupply.slice(0,2).map(energy);}
      // The opponent Energy supply, hand, deck and unseen Prize identities are never read.
      publicTurns(b,o,energySideTurns,observation.turnNumber);observation.sides[who]=o;
    }
    projectStadiumHistory(state.stadium,observation.stadium,refs);
    const usedConversions={};for(const who of SIDES)if(state.sides[who].neoEnergyConversions!==undefined)observation.sides[who].neoEnergyConversions=publicConversions(state.sides[who].neoEnergyConversions,refs,who,observation.turnNumber,usedConversions);
    if(state.snap99AttackSerial!==undefined)observation.snap99AttackSerial=num(state.snap99AttackSerial);
    if(state.snap99SecondStadium!=null){const a=effects.snap99SignNumber(state.stadium),b=effects.snap99SignNumber(state.snap99SecondStadium);if(!a||!b||a===b)fail('invalid second Snap Stadium');keys(state.snap99SecondStadium,['uid','cardId','ownerSide'],'second Snap Stadium');observation.snap99SecondStadium=publicStadium(state.snap99SecondStadium,'obs-second-stadium');}
    if(state.snap99EvaluationLast!==undefined){const d=Object.getOwnPropertyDescriptor(state.snap99EvaluationLast,'turn');if(!d||!Object.hasOwn(d,'value'))fail('invalid Evaluation history');const t=num(d.value);if(t>observation.turnNumber)fail('future Evaluation history');if(t===observation.turnNumber)observation.snap99EvaluationLast={turn:t};}
    // Force Guard only consults a GX declaration during that exact turn.
    // Expired markers have no effect and cannot become current again.
    if(state.sm10GXAttack!==undefined){const r=state.sm10GXAttack;keys(r,['side','uid','turn'],'GX attack marker');const t=num(r.turn),who=sideOf(r.side);if(t>observation.turnNumber)fail('future GX attack marker');if(t===observation.turnNumber){const found=refs[who].find(x=>x.live===r.uid);if(!found||who!==viewer)fail('unsupported current GX attack reference');observation.sm10GXAttack={side:who,uid:found.public,turn:t};}}
    for(const who of SIDES){const raw=state.sides[who],out=observation.sides[who];projectSideHistory(raw,out,refs,who,observation.turnNumber,state.stadium);projectSlotHistory(raw.active,out.active,refs,observation.turnNumber,out.turnCount);projectLinkedAttacks(raw.active,out.active,refs,who,observation.turnNumber);raw.bench.forEach((slot,i)=>{projectSlotHistory(slot,out.bench[i],refs,observation.turnNumber,out.turnCount);projectLinkedAttacks(slot,out.bench[i],refs,who,observation.turnNumber);});}
    validateAttackHistory(observation);
    observation.modifiers=publicModifiers(state.modifiers||[],Object.fromEntries(SIDES.map(w=>[w,refs[w].filter(r=>!r.departed)])));
    if(state.delayedEffects!==undefined)observation.delayedEffects=publicDelayed(state.delayedEffects,refs,observation.turnNumber);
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
  function checkMemory(b){if(knownTotal(b)>b.handCount||b.topDeck.length+(b.bottomDeck||[]).length>b.deckCount)fail('knowledge exceeds zone count');}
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
      const allowed={revealHand:['cards'],revealTop:['cards'],handAdd:['count','cards'],handRemove:['count','cards'],draw:['count','cards'],shuffle:[],deckChange:['count'],handReset:['count'],forgetDeckOrder:[],returnBottom:['cards','usedOnTurn'],pitchBottom:['cards'],publicTopInsert:['cards'],publicBottomInsert:['cards'],supplementalEnergy:['cardId','zoneGenerated','count']};
      if(!Object.hasOwn(allowed,kind))fail('unsupported knowledge event');
      keys(event,['audience','side','kind',...allowed[kind]],'knowledge event');
      const seen=event.cards===undefined?null:knownIds(event.cards);
      const count=event.count===undefined?null:num(event.count);
      if(['handAdd','handRemove','draw'].includes(kind)&&(count===null||(seen&&seen.length!==count)))fail('event count mismatch');
      switch(kind){
        case 'supplementalEnergy':{
          const id=card(event.cardId),generated=bool(event.zoneGenerated);
          if(audience!=='public'||!data.cardById(id)?.basicEnergy||!count||count>240)fail('invalid public supplemental Energy');
          const pool=b.supplementalEnergy||(b.supplementalEnergy={}),key=id+'|'+(generated?'1':'0');
          pool[key]=Math.min(240,(pool[key]||0)+count);break;
        }
        case 'revealHand':
          if(!seen||seen.length!==b.handCount)fail('hand reveal count mismatch');
          b.knownHand={};for(const id of seen)addKnown(b,id);break;
        case 'returnBottom':{
          const turn=num(event.usedOnTurn);
          if(audience!=='public'||!seen||seen.length!==1||!['bw10-3','bw10-27','bw10-53'].includes(seen[0]))fail('invalid public bottom return');
          (b.bottomDeck||(b.bottomDeck=[])).push({cardId:seen[0],usedOnTurn:turn});b.deckCount++;break;}
        case 'pitchBottom':{
          if(audience!=='public'||!seen||seen.length!==1||(data.cardById(seen[0])?.reprintOf||seen[0])!=='swsh8-77')fail('invalid public Pitch return');
          (b.bottomDeck||(b.bottomDeck=[])).push({cardId:seen[0]});b.deckCount++;break;}
        case 'publicTopInsert':case 'publicBottomInsert':{
          if(audience!=='public'||!seen||seen.length!==1||data.cardById(seen[0]).basicEnergy)fail('invalid public deck insertion');
          if(kind==='publicTopInsert')b.topDeck.unshift(seen[0]);
          else (b.bottomDeck||(b.bottomDeck=[])).push({cardId:seen[0]});
          b.deckCount++;break;}
        case 'revealTop':{
          if(!seen||seen.length>b.deckCount)fail('deck reveal count mismatch');
          const bottom=b.bottomDeck||[],start=b.deckCount-bottom.length;
          for(let i=0;i<seen.length;i++){const known=i<b.topDeck.length?b.topDeck[i]:i>=start?bottom[i-start].cardId:null;if(known&&seen[i]!==known)fail('revealed top contradicts remembered order');}
          if(seen.length>b.topDeck.length)b.topDeck=seen.slice(0,start);break;}
        case 'handAdd':
          b.handCount+=count;if(seen)for(const id of seen)addKnown(b,id);break;
        case 'handRemove': {
          if(count>b.handCount)fail('hand removal exceeds count');
          if(seen){for(const id of seen){if(knownTotal(b)===b.handCount&&!b.knownHand[id])fail('departure contradicts known hand');subtractKnown(b,id);b.handCount--;}}
          else {for(const id of Object.keys(b.knownHand))subtractKnown(b,id,count);b.handCount-=count;}
          break;}
        case 'draw': {
          if(count>b.deckCount)fail('draw exceeds deck count');
          const bottom=b.bottomDeck||[],start=b.deckCount-bottom.length;
          for(let i=0;i<count;i++){const known=i<b.topDeck.length?b.topDeck[i]:i>=start?bottom[i-start].cardId:null;
            if(seen&&known&&seen[i]!==known)fail('draw contradicts remembered order');if(seen||known)addKnown(b,seen?seen[i]:known);}
          if(b.bottomDeck)b.bottomDeck=bottom.slice(Math.max(0,count-start));
          b.topDeck=b.topDeck.slice(count);b.deckCount-=count;b.handCount+=count;break;}
        case 'shuffle':case 'forgetDeckOrder':b.topDeck=[];delete b.bottomDeck;break;
        // Arbitrary deck insertions/removals/reorders must invalidate order unless
        // the adapter can express them using an exact draw. Count is the new size.
        case 'deckChange':if(count===null)fail('missing deck count');b.deckCount=count;b.topDeck=[];delete b.bottomDeck;break;
        case 'handReset':if(count===null)fail('missing hand count');b.handCount=count;b.knownHand={};break;
      }
      checkMemory(b);next.sequence++;next.recent.push({sequence:next.sequence,side:who,kind,audience});next.recent=next.recent.slice(-32);ledger=next;return true;
    }
    const api=Object.freeze({accept,snapshot:()=>freeze(clone(ledger))});memories.set(api,()=>ledger);return api;
  }
  const liveTrackers=new WeakMap();
  function trackBattle(state,viewer='opponent'){
    sideOf(viewer);if(state?.format!=='classic')fail('Classic tracking only');
    let trackers=liveTrackers.get(state);if(!trackers){trackers=new Map();liveTrackers.set(state,trackers);}
    if(trackers.has(viewer))fail('battle already tracked');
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
    const handle=Object.freeze({snapshot:()=>current().snapshot(),observe:()=>observe(state,viewer,current()),stop(){if(!stopped){stopped=true;unsubscribe();trackers.delete(viewer);if(!trackers.size&&liveTrackers.get(state)===trackers)liveTrackers.delete(state);}}});
    trackers.set(viewer,handle);return handle;
  }
  function trackedObservation(state,viewer='opponent'){const handle=liveTrackers.get(state)?.get(viewer);if(!handle||handle.snapshot().viewer!==viewer)fail('no matching live tracker');return handle.observe();}
  function attachKnowledge(observation,memory){
    const get=memories.get(memory);if(!get)fail('requires an issued knowledge tracker');const k=get();if(k.viewer!==observation.viewer)fail('knowledge viewer mismatch');
    for(const who of SIDES){const b=k.sides[who],o=observation.sides[who];if(b.handCount!==o.handCount||b.deckCount!==o.deckCount)fail('knowledge zone counts stale');}
    observation.knowledge=clone(k);
  }
  function constrainScenario(o,who,hand,deck){
    if(!o.knowledge)return;const b=o.knowledge.sides[who],counts={};for(const r of hand)counts[r.cardId]=(counts[r.cardId]||0)+1;
    if(Object.entries(b.knownHand).some(([id,n])=>(counts[id]||0)<n))fail('scenario contradicts known hand');
    if(b.topDeck.some((id,i)=>deck[i]!==id)||(b.bottomDeck||[]).some((r,i,a)=>deck[deck.length-a.length+i]!==r.cardId))fail('scenario contradicts known deck order');
  }
  function ids(value,count,label){if(!Array.isArray(value)||value.length!==count)fail('scenario '+label+' count mismatch');return value.map(card);}
  function materialize(observation,scenario,seed){
    if(!issued.has(observation))fail('requires an issued observation');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    keys(scenario,SIDES,'scenario');const state={schema:1,format:'classic',rules:{...RULES},rngState:seed,phase:'battle',winner:null,reason:null,setupSide:null,firstSide:observation.firstSide,activeSide:observation.activeSide,turnNumber:observation.turnNumber,log:[],stadium:clone(observation.stadium),modifiers:clone(observation.modifiers),sides:{}};
    for(const k of energyBattleTurns)if(observation[k]!==undefined)state[k]=observation[k];
    if(observation.snap99AttackSerial!==undefined)state.snap99AttackSerial=observation.snap99AttackSerial;
    if(observation.snap99SecondStadium)state.snap99SecondStadium=clone(observation.snap99SecondStadium);
    if(observation.snap99EvaluationLast)state.snap99EvaluationLast=clone(observation.snap99EvaluationLast);
    if(observation.sm10GXAttack!==undefined)state.sm10GXAttack=clone(observation.sm10GXAttack);
    if(observation.delayedEffects!==undefined)state.delayedEffects=clone(observation.delayedEffects);
    for(const who of SIDES){const o=observation.sides[who],q=scenario[who],own=who===observation.viewer;keys(q,own?['deck','prizes','energyTail','supplementalFlags']:['deck','hand','prizes','energyTypes','energyType','energySupply','supplementalFlags'],'scenario side');const prefix='hyp-'+who,flagsByZone=q.supplementalFlags||{};keys(flagsByZone,own?['deck']:['hand','deck'],'supplemental flags');
      const refs=(xs,z)=>{const flags=flagsByZone[z]||{};for(const [i,v] of Object.entries(flags)){if(!/^(0|[1-9]\d*)$/.test(i)||Number(i)>=xs.length||!data.cardById(xs[Number(i)])?.basicEnergy||typeof v!=='boolean')fail('invalid supplemental flag');}return xs.map((id,i)=>({uid:prefix+'-'+z+'-'+i,cardId:id,...(Object.hasOwn(flags,i)?{zoneGenerated:flags[i]}:{})}));};
      const hand=own?clone(o.hand):refs(ids(q.hand,o.handCount,'hand'),'hand');
      const deck=ids(q.deck,o.deckCount,'deck');constrainScenario(observation,who,hand,deck);
      const hiddenPrizes=ids(q.prizes,o.prizes.filter(x=>x===null).length,'hidden Prize');let j=0;
      const prizes=o.prizes.map((r,i)=>r?clone(r):{uid:prefix+'-prize-'+i,cardId:hiddenPrizes[j++]});
      const types=own?[...o.energyTypes]:list(q.energyTypes).map(energy);if(!types.length||types.length>8||new Set(types).size!==types.length)fail('invalid scenario Energy types');
      const supply=own?[...o.energyPreview,...list(q.energyTail).map(energy)]:list(q.energySupply).map(energy);if(own&&supply.length!==o.energySupplyCount)fail('scenario Energy supply count mismatch');if(supply.some(t=>!types.includes(t)))fail('scenario Energy not in Zone types');
      const b={id:who,deck:refs(deck,'deck'),hand,prizes,discard:clone(o.discard),lostZone:clone(o.lostZone),energyDiscard:clone(o.energyDiscard),active:clone(o.active),bench:clone(o.bench),handLimit:8,energyTypes:types,energyType:own?o.energyType:(q.energyType===null?null:energy(q.energyType)),nextEnergyType:supply[0]||null,energySupply:supply,lastKnockedOutCardIds:[...o.lastKnockedOutCardIds],birthdayDeclared:false,birthdayVirtual:o.birthdayVirtual,abilityUsed:clone(o.abilityUsed)};
      if(b.energyType!==null&&!types.includes(b.energyType))fail('scenario current Energy not in Zone types');for(const k of [...counters,...flags])b[k]=o[k];for(const k of [...sideHistoryKeys,...energySideTurns,'neoEnergyConversions','sharedAbilityUsed','vUnionUsed',...discardLedgerKeys])if(o[k]!==undefined)b[k]=clone(o[k]);state.sides[who]=b;
    }
    return state;
  }
  // Offline determinization. Inputs are candidate DECK LISTS, never a hidden
  // zone/order from a live match. Own list may be the CPU's original deck list;
  // enemy lists must come from public priors, not the actual player deck.
  // Strict multiset conservation intentionally rejects generated/transferred
  // physical cards and other unclassified provenance rather than guessing.
  // Historical public materializations bound (not identify) unknown Basic Energy.
  // Any unexplained surplus outside that bound still rejects. Since cards can
  // be consumed/recovered, this is an explicitly approximate prior, not an
  // inventory of actual hidden locations or flags. Never assign to prizes.
  function supplementalPool(o,who,surplus,known){
    if(!Number.isInteger(surplus)||surplus<0)return null;if(!surplus)return [];
    const history=o.knowledge?.sides[who]?.supplementalEnergy||{},pool=[];
    for(const [key,count] of Object.entries(history)){const [id,flag]=key.split('|');for(let i=0;i<count;i++)pool.push({id,generated:flag==='1'});}
    for(const id of known.filter(x=>!nonBasic(x))){const i=pool.findIndex(x=>x.id===id);if(i>=0)pool.splice(i,1);}
    return pool.length>=surplus?pool:null;
  }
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
    function reserve(who,deck,publicCards){
      const b=o.sides[who],own=who===o.viewer,k=o.knowledge?.sides[who],knownHand=own?[]:Object.entries(k?.knownHand||{}).flatMap(([id,n])=>Array(n).fill(id)),topDeck=[...(k?.topDeck||[])],bottomDeck=(k?.bottomDeck||[]).map(r=>r.cardId),hiddenPrizes=b.prizes.filter(r=>r===null).length;
      const rest=[...deck];for(const id of [...publicCards,...knownHand.filter(nonBasic),...topDeck.filter(nonBasic),...bottomDeck.filter(nonBasic)]){const i=rest.indexOf(id);if(i<0)return null;rest.splice(i,1);}
      const handUnknown=own?0:b.handCount-knownHand.length,deckUnknown=b.deckCount-topDeck.length-bottomDeck.length;
      const surplus=handUnknown+deckUnknown+hiddenPrizes-rest.length;
      if(handUnknown<0||deckUnknown<0||surplus>handUnknown+deckUnknown||rest.length<hiddenPrizes)return null;
      const supplemental=supplementalPool(o,who,surplus,[...knownHand,...topDeck,...bottomDeck,...(own?b.hand.map(r=>r.cardId):[])]);if(!supplemental)return null;
      return {rest,knownHand,topDeck,bottomDeck,handUnknown,deckUnknown,hiddenPrizes,surplus,supplemental};
    }
    const own=o.viewer,enemy=own==='player'?'opponent':'player',ownVisible=physicalEvidence(o,own),enemyVisible=physicalEvidence(o,enemy);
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
    function zones(r,ownSide){const pool=shuffle(r.rest);
      if(!r.surplus){const hand=ownSide?null:shuffle([...r.knownHand,...pool.splice(0,r.handUnknown)]),deck=[...r.topDeck,...pool.splice(0,r.deckUnknown),...r.bottomDeck],prizes=pool;return ownSide?{deck,prizes}:{hand,deck,prizes};}
      const prizes=pool.splice(pool.length-r.hiddenPrizes),unknown=shuffle([...pool.map(id=>({id})),...shuffle(r.supplemental).slice(0,r.surplus)]);
      const hand=ownSide?[]:shuffle([...r.knownHand.map(id=>({id})),...unknown.splice(0,r.handUnknown)]),deck=[...r.topDeck.map(id=>({id})),...unknown,...r.bottomDeck.map(id=>({id}))];
      const flags=xs=>Object.fromEntries(xs.flatMap((x,i)=>x.generated===undefined?[]:[[i,x.generated]]));
      const supplementalFlags=ownSide?{deck:flags(deck)}:{hand:flags(hand),deck:flags(deck)};
      return {...(ownSide?{}:{hand:hand.map(x=>x.id)}),deck:deck.map(x=>x.id),prizes,supplementalFlags};}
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
  // Build public-only priors. No ownership, player deck, live state or RNG input.
  // This is a diverse heuristic prior, not a claim about the player's actual deck.
  const nonBasic=id=>!data.cardById(id)?.basicEnergy;
  function physicalEvidence(o,who){
    const b=o.sides[who],out=[];
    function ref(r){if(!r)return;if(r.ownerSide&&r.ownerSide!==who)fail('unsupported physical card provenance');
      // Classic deck validation excludes every Basic Energy print. Any visible
      // Basic Energy ref is additional to the original thirty, even when a
      // recovery effect sets zoneGenerated=false. Keep the actual ref in the
      // observation/materializer (that flag can affect subsequent effects).
      if(data.cardById(r.cardId)?.basicEnergy)return;
      if(r.zoneGenerated)fail('unsupported physical card provenance');out.push(r.cardId);}
    for(const p of [b.active,...b.bench])if(p){if(p.vUnionParts){for(const r of p.vUnionParts)ref(r);}else if(p.legendHalfUids){out.push(...p.stack);}else{if(!p.stack.length||p.stack[p.stack.length-1]!==p.cardId||data.cardById(p.cardId)?.pokemonVUnion||data.cardById(p.cardId)?.stage==='LEGEND')fail('unsupported Pokémon stack');out.push(...p.stack);}for(const r of [...p.specialEnergy,p.tool,...p.extraTools,...p.temporaryTrainers])ref(r);}
    for(const r of [...b.discard,...b.lostZone,...b.prizes])ref(r);
    if(o.stadium?.ownerSide===who)ref(o.stadium);
    if(o.snap99SecondStadium?.ownerSide===who)ref(o.snap99SecondStadium);
    if(who===o.viewer)for(const r of b.hand)ref(r);
    return out;
  }
  // A visible assembly piece is evidence for that print only. Complete the
  // matching package in some hypotheses, not in the observation or every
  // world: incomplete manual decks are legal. Never substitute another print.
  const multipartPriorSets=new WeakMap();
  function assemblyHypothesisPackages(evidence,usedGroups){
    const seen=new Set(evidence),packages=[],registered=new Set();
    function consider(parts,group){
      const signature=parts.join('|');if(registered.has(signature))return;
      registered.add(signature);
      if(group&&usedGroups?.includes(group))return;
      const missing=parts.filter(id=>!seen.has(id));
      if(missing.length&&missing.length<parts.length&&missing.every(id=>{const c=data.cardById(id);return c?.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy;}))packages.push({parts,missing,seen:parts.length-missing.length});
    }
    for(const id of seen){const c=data.cardById(id);if(c?.pokemonVUnion){const parts=unionParts(c.vUnionParts?.[0]);if(parts?.includes(id))consider(parts,c.vUnionGroup);}}
    for(const [a,b] of legendPairs)if(seen.has(a)||seen.has(b))consider([a,b],null);
    return packages.sort((a,b)=>b.seen-a.seen||a.parts[0].localeCompare(b.parts[0]));
  }
  function publicHypotheses(o,seed,count=6){
    if(!issued.has(o))fail('requires an issued observation');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    if(!Number.isInteger(count)||count<1||count>16)fail('hypothesis count must be 1–16');
    const who=o.viewer==='player'?'opponent':'player',b=o.sides[who],k=o.knowledge?.sides[who];
    const hand=Object.entries(k?.knownHand||{}).flatMap(([id,n])=>Array(n).fill(id)),top=[...(k?.topDeck||[]),...(k?.bottomDeck||[]).map(r=>r.cardId)],evidence=[...physicalEvidence(o,who),...hand.filter(nonBasic),...top.filter(nonBasic)];
    const surplus=evidence.length+b.handCount-hand.length+b.deckCount-top.length+b.prizes.filter(x=>x===null).length-30;
    if(surplus>b.handCount-hand.length+b.deckCount-top.length||!supplementalPool(o,who,surplus,[...hand,...top]))fail('unsupported physical counts');
    const classic=data.CLASSIC,known=evidence.map(id=>classic.cardById(id));
    if(known.some(c=>!c||!c.battleEnabled||c.deckEligible===false||c.basicEnergy))fail('ineligible evidence');
    const packages=assemblyHypothesisPackages(evidence,b.vUnionUsed);
    const code=Object.fromEntries(Object.entries(classic.ENERGY_CODE).map(([t,c])=>[c,t]));
    const inferred=new Set();for(const p of [b.active,...b.bench].filter(Boolean))for(const [t,n] of Object.entries(p.energy))if(n>0&&t!=='Colorless')inferred.add(t);
    for(const c of known)if(c.kind==='pokemon')for(const a of c.attacks||[])for(const x of a.cost||'')if(code[x]&&x!=='C')inferred.add(code[x]);
    const types=[...inferred].sort(),names=new Set(known.filter(c=>c.kind==='pokemon').map(c=>c.name)),sets=new Set(known.map(c=>c.setId));
    const pool=classic.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy);
    const basics=pool.filter(c=>c.kind==='pokemon'&&c.stage==='Basic'&&!c.pokemonVUnion&&c.id!=='swsh4-66'&&(c.attacks||[]).length);
    const matching=basics.filter(c=>c.types?.some(t=>types.includes(t))||c.types?.includes('Colorless'));
    const family=pool.filter(c=>c.kind==='pokemon'&&!c.pokemonVUnion&&(names.has(c.name)||names.has(c.evolvesFrom)||known.some(k=>k.evolvesFrom===c.name)));
    const trainers=pool.filter(c=>c.kind==='trainer'&&!c.aceSpec&&!c.prismStar&&['draw','search','drawCards','searchDeck','switch','heal','drawUntil'].includes(c.effect?.type));
    const energyPool=pool.filter(c=>c.kind==='energy'&&c.specialEnergy&&c.effect?.provides?.Colorless&&!c.prismStar);
    let rng=seed>>>0;function random(){rng=(rng+0x6D2B79F5)>>>0;let t=Math.imul(rng^(rng>>>15),rng|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}
    const pick=xs=>xs[Math.floor(random()*xs.length)],result=[],seen=new Set();
    // Candidate fill is bounded, with final canonical validation. Name limits
    // here are a conservative prefilter, not a replacement for the validator.
    const name=c=>String(c.name).replace(/^Imposter Professor Oak$/,'Impostor Professor Oak').replace(/[’]/g,"'").replace(/^Boss's Orders \([^)]*\)$/,"Boss's Orders").replace(/\s+(?=[♀♂])/g,'').replace(/\s*δ\s*$/u,'').trim();
    const completed=[];
    for(let attempt=0;attempt<count*12&&result.length<count;attempt++){
      const deck=[...evidence],copies=new Map();for(const c of known)copies.set(name(c),(copies.get(name(c))||0)+1);
      function add(c){if(!c||deck.length>=30||(copies.get(name(c))||0)>=Math.min(4,c.maxDeckCopies||4)||c.pokemonVUnion||c.radiant||c.pokemonStar||c.prismStar||c.aceSpec||name(c).startsWith('Shining '))return false;deck.push(c.id);copies.set(name(c),(copies.get(name(c))||0)+1);return true;}
      let addedPackage=false;
      // Alternate completion and ordinary fill. Rotate competing exact
      // print packages on subsequent completion attempts. Capacity and name
      // limits apply atomically, so a speculative package cannot crowd out
      // mandatory evidence or manufacture a duplicate physical piece.
      if(packages.length&&attempt%2===0){
        const start=Math.floor(attempt/2)%packages.length;
        for(let j=0;j<packages.length;j++){
          const pack=packages[(start+j)%packages.length],cards=pack.missing.map(id=>classic.cardById(id)),extra=new Map();
          for(const c of cards)extra.set(name(c),(extra.get(name(c))||0)+1);
          const reserveBasic=deck.some(id=>classic.cardById(id)?.stage==='Basic')?0:1;
          if(deck.length+cards.length+reserveBasic>30||[...extra].some(([n,k])=>(copies.get(n)||0)+k>4))continue;
          for(const c of cards){deck.push(c.id);copies.set(name(c),(copies.get(name(c))||0)+1);}addedPackage=true;
        }
      }
      const local=matching.filter(c=>sets.has(c.setId)),basicPool=matching.length?matching:basics,trainerLocal=trainers.filter(c=>sets.has(c.setId));
      const targets=[10,14,18][attempt%3];let tries=0;
      while(deck.length<30&&tries++<240){const n=deck.filter(id=>classic.cardById(id)?.kind==='pokemon').length,needBasic=!deck.some(id=>classic.cardById(id)?.stage==='Basic');let options;
        if(needBasic||n<targets&&random()<0.8){const present=new Set(deck.map(id=>classic.cardById(id).name)),usableFamily=family.filter(c=>c.stage==='Basic'||c.evolvesFrom&&present.has(c.evolvesFrom));options=!needBasic&&usableFamily.length&&random()<0.3?usableFamily:local.length&&random()<0.45?local:basicPool;}
        else if(energyPool.length&&random()<0.14)options=energyPool;else options=trainerLocal.length&&random()<0.4?trainerLocal:trainers;
        if(!options.length||!add(pick(options)))add(pick(basicPool));
      }
      if(!classic.validateDeck(deck).ok)continue;
      const signature=[...deck].sort().join('|');if(seen.has(signature))continue;seen.add(signature);
      // Zone types are a hypothesis based on observed attachments and printed
      // costs. Select at most eight distinct types; do not read private Zone.
      const costs=new Map();for(const id of deck){const c=classic.cardById(id);if(c.kind==='pokemon')for(const a of c.attacks||[])for(const x of a.cost||'')if(code[x]&&x!=='C')costs.set(code[x],(costs.get(code[x])||0)+1);}
      const ranked=[...costs].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([t])=>t);
      const energyTypes=[...new Set([...types,...ranked.slice(0,Math.max(2,types.length))])].slice(0,8);if(!energyTypes.length)energyTypes.push(pick(['Fire','Water','Fighting','Psychic','Lightning','Grass']));
      result.push({deck,energyTypes,weight:1});completed.push(addedPackage);
    }
    if(!result.length)fail('no public hypothesis could be constructed');
    // Retain both generated interpretations in the two-world live search.
    // Only internal equal-weight prior lists are stratified, not caller priors.
    if(completed.includes(true)&&completed.includes(false))multipartPriorSets.set(result,[result.filter((_,i)=>completed[i]),result.filter((_,i)=>!completed[i])]);
    return freeze(result);
  }
  // First shared static evaluator. Public board plus an optional observer-only
  // hand adjustment for Expert; printed-cost readiness
  // is an estimate, not legalActions. No simulated opponent replies here.
  function evaluatePosition(o,strategic=false){
    if(!issued.has(o))fail('requires an issued observation');const useStrategy=bool(strategic),board=energyBoard(o),score=scorePublicPosition(o,useStrategy,board);
    return useStrategy?withObserverHandQuality(score,o.viewer,o.viewer,board,o.sides[o.viewer].hand,o.sides[o.viewer].deckCount):score;
  }
  // This board contains only public resources. In particular, even a synthetic
  // opponent's sampled hand and future deck order cannot influence this estimate.
  function energyBoard(o){
    const sides={};for(const who of SIDES){const b=o.sides[who],v={active:b.active,bench:b.bench,discard:b.discard||[],lostZone:b.lostZone||[],energyDiscard:b.energyDiscard||{},hand:[],deck:[],prizes:Array(b.prizes.length).fill(null)};
      for(const k of [...counters,...flags,...sideHistoryKeys,...energySideTurns,'neoEnergyConversions'])if(b[k]!==undefined)v[k]=b[k];sides[who]=v;}
    return {format:'classic',turnNumber:o.turnNumber,activeSide:o.activeSide,stadium:o.stadium||null,snap99SecondStadium:o.snap99SecondStadium||null,modifiers:o.modifiers||[],...Object.fromEntries(energyBattleTurns.filter(k=>o[k]!==undefined).map(k=>[k,o[k]])),sides};
  }
  // Exact cost matching, including separate flexible units. A printed readiness
  // estimate, not full attack legality (effects and costs resolve in simulation).
  // Bounded subset search only for flexible pools; common Basic-only positions
  // retain the cheap typed-shortfall formula. Never enumerate unbounded costs.
  function missingEnergy(available,cost){
    if(effects.canPayCost(available,cost))return 0;
    const total=effects.totalEnergy(available),counts={};for(const x of cost)if(x!=='C')counts[energyCode[x]]=(counts[energyCode[x]]||0)+1;
    const simple=Math.max(1,cost.length-total,Object.entries(counts).reduce((n,[t,v])=>n+Math.max(0,v-(available[t]||0)),0));
    if(!available.Miracle&&!available.Crystal&&!available.__sm5UnitCards&&!available.__towerBasics)return simple;
    if(cost.length>8)return simple;
    let level=new Set([Array.from(cost).sort().join('')]);
    for(let missing=1;missing<=cost.length;missing++){
      const next=new Set();for(const c of level)for(let i=0;i<c.length;i++){if(i&&c[i]===c[i-1])continue;const part=c.slice(0,i)+c.slice(i+1);if(next.has(part))continue;if(effects.canPayCost(available,part))return missing;next.add(part);}level=next;
    }return cost.length;
  }
  // A bounded pre-matchup damage estimate for audited, deterministic root
  // effects. Never execute attacks, inspect hidden zones or sample coins here.
  // Other effects (including sequences, costs and conditional choices) keep
  // the previous printed estimate; actual outcomes are resolved by simulation.
  const publicAftermathDamageFields={noop:['type'],nextAttackBonus:['type','attackName','amount'],stackAttackBonus:['type','attackName','amount'],retaliateDamage:['type','target','duration','amount','reflectActual','sm10Counters'],healingBlock:['type','target','duration'],energyAttachStatusTrap:['type','target','status','damageCounters','neo3TriggeredPoison'],retreatRetaliation:['type','target','amount']};
  function publicAttackDamage(board,who,slot,attack,available,auditedOnly=false){
    const base=Math.max(0,Number(attack?.damage)||0),e=attack?.effect;
    if(!e)return base;
    // These simple secondary effects do not change the printed Active hit.
    // In particular Dark Mind still deals its printed damage if no Bench exists.
    if(e.type==='benchDamage'&&e.side==='opponent'&&Number.isInteger(e.amount)&&e.amount>0&&Object.keys(e).every(k=>['type','side','amount','all'].includes(k)))return base;
    if(e.type==='status'&&e.target==='opponentActive'&&Object.keys(e).every(k=>['type','target','status','amount'].includes(k)))return base;
    // These effects change subsequent actions, not the attack's printed
    // damage. Keep compound/conditional effects on the conservative path.

    if(Object.hasOwn(publicAftermathDamageFields,e.type)&&Object.keys(e).every(k=>publicAftermathDamageFields[e.type].includes(k)))return base;
    if(!slot||!Number.isFinite(e.amount))return auditedOnly?null:base;
    const foe=who==='player'?'opponent':'player',own=board.sides[who],enemy=board.sides[foe],defender=enemy.active;
    const allowed=extra=>Object.keys(e).every(k=>['type','amount','mode',...extra].includes(k));
    const slots=b=>[b.active,...b.bench].filter(Boolean);let amount;
    if(e.type==='energyDamage'&&allowed(['source','all','allInPlay','energyType','energyTypes','extraAbove','maxCount','countCards','specialCardsOnly','basicOnly','countProvidedType'])){
      const list=e.allInPlay?[...slots(own),...slots(enemy)]:e.source==='both'?[slot,defender].filter(Boolean):e.all?slots(e.source==='opponent'?enemy:own):[e.source==='opponent'?defender:slot].filter(Boolean);
      // Ditto's copied Energy semantics are deliberately left to the resolver.
      if(e.energyType&&effects.isFossilDitto(slot))return auditedOnly?null:base;
      const count=p=>{if(e.specialCardsOnly)return (p.specialEnergy||[]).length;if(e.countCards)return effects.totalEnergy(p.energy||{})+(p.specialEnergy||[]).length;
        const side=slots(own).includes(p)?who:foe,pool=e.basicOnly?p.energy||{}:p===slot&&available?available:core.effectiveEnergy(board,side,p);
        return e.energyType?Number(pool[e.energyType]||0)+(e.countProvidedType?Number(pool.Miracle||0)+Number(pool.Rainbow||0)+(pool.__sm5UnitCards||[]).filter(types=>types.includes(e.energyType)).length:0):Array.isArray(e.energyTypes)?e.energyTypes.reduce((n,t)=>n+Number(pool[t]||0),0):effects.totalEnergy(pool);};
      let n=Math.max(0,list.reduce((sum,p)=>sum+count(p),0)-Number(e.extraAbove||0));if(e.maxCount!=null)n=Math.min(n,Number(e.maxCount));amount=n*e.amount;
    }else if(e.type==='benchCountDamage'&&allowed(['side','includeActive','pokemonType'])){
      const list=e.includeActive?slots(e.side==='opponent'?enemy:own):e.side==='both'?[...own.bench,...enemy.bench]:(e.side==='opponent'?enemy:own).bench;
      amount=list.filter(p=>p&&(!e.pokemonType||data.CLASSIC.hasType(data.cardById(p.cardId),e.pokemonType))).length*e.amount;
    }else if(e.type==='damageFromDamage'&&allowed(['source','all','benchOnly'])){
      const b=e.source==='self'?own:enemy;amount=(e.all?(e.benchOnly?b.bench:slots(b)).reduce((n,p)=>n+Number(p?.damage||0),0):Number((e.source==='self'?slot:defender)?.damage||0))*e.amount;
    }else if(e.type==='statusDamage'&&allowed(['status']))amount=defender?.conditions?.[e.status]?e.amount:0;
    else return auditedOnly?null:base;
    return Math.max(0,e.mode==='replace'?amount:base+amount);
  }
  // Printed Prize estimates only: the engine resolves actual modifiers,
  // simultaneous KOs, prize choices and the final winner. A board on match
  // point deserves more protection, not less just because the Prize cap fell.
  function printedMatchPoint(board,who,slot){
    const foe=who==='player'?'opponent':'player',left=board.sides[foe].prizes.length;
    return !!slot&&left>0&&left<=data.CLASSIC.prizeValue(data.cardById(slot.cardId));
  }
  // Energy saturation is a strategic-only heuristic. Keep raw effective
  // Energy in the diagnostic breakdown, but offset units that cannot advance
  // a printed attack, an ordinary evolution, or an audited reserve use.
  // Never inspect a hand/deck to infer future evolutions or transfers.
  const energyInvestmentProfiles=new WeakMap(),energyEvolutionProfiles=new WeakMap();
  let energyEvolutionIndex;
  function walkInvestmentEffect(e,visit){
    if(!e||typeof e!=='object')return;
    if(e.type)visit(e);
    for(const v of Object.values(e))if(v&&typeof v==='object')walkInvestmentEffect(v,visit);
  }
  function investmentProfile(c){
    if(!c)return {attacks:[],team:false};
    if(energyInvestmentProfiles.has(c))return energyInvestmentProfiles.get(c);
    const code=data.CLASSIC.ENERGY_CODE,valid=x=>typeof x==='string'&&Array.from(x).every(k=>energyCode[k]);
    let team=false;
    const attacks=(c.attacks||[]).filter(a=>valid(a.cost||'')).map(a=>{
      let cost=String(a.cost||''),repeat='',unbounded=[],uncertain=false;
      const atLeast=(k,n)=>{
        if(!Number.isInteger(n)||n<0||n>20||!k)return;
        if(k==='C'){cost+='C'.repeat(Math.max(0,n-cost.length));return;}
        const missing=Math.max(0,n-Array.from(cost).filter(x=>x===k).length);
        for(let i=0;i<missing;i++)cost=cost.includes('C')?cost.replace('C',k):cost+k;
      };
      walkInvestmentEffect(a.effect,e=>{
        if(e.type==='energyDamage'&&e.source!=='opponent'){
          if(e.all||e.allInPlay)team=true;
          else if(e.specialCardsOnly){} // Special Energy has a conservative path below.
          else if(e.energyTypes?.length||e.excludeCostColorless)uncertain=true;
          else if(e.maxCount==null)unbounded.push(e.energyType||'*');
          else atLeast(e.energyType?code[e.energyType]:'C',Number(e.extraAbove||0)+Number(e.maxCount));
        }else if(e.type==='sm9ExtraEnergy'&&valid(e.cost)){
          // Printed GX threshold is a complete cost, not seven extra copies
          // of an already-expanded requirement.
          for(const k of new Set(e.cost))if(k!=='C')atLeast(k,Array.from(e.cost).filter(x=>x===k).length);
          atLeast('C',e.cost.length);
        }else if(['discardEnergy','discardEnergyCard'].includes(e.type)&&e.target==='self'&&!e.specialOnly&&Number.isInteger(e.amount)&&e.amount>0&&e.amount<=8){
          // One extra payment buffer for a subsequent attack. All-Energy
          // discards do not benefit from a larger payment.
          repeat+=(code[e.energyType]||'C').repeat(e.amount);
        }else if(['selfEnergyAtLeast','sv5OwnEnergyAtLeast'].includes(e.type))atLeast(code[e.energyType]||'C',e.amount);
        else if(e.type==='selfHasEnergyType')atLeast(code[e.energyType],1);
        else if(['coinDamageByEnergy','energyTypeCountDamage','selfMoreEnergy','sv7MoreEnergy','equalEnergyCount','selfDistinctEnergyTypesAtLeast','dp6EnergySplit'].includes(e.type))uncertain=true;
        else if(['teamEnergyAtLeast','swsh10FieldEnergyAtLeast','redistributeEnergy','moveEnergy'].includes(e.type))team=true;
        // Legacy bespoke energy-dependent attacks are not safe to cap from
        // printed costs alone. Only exempt when their text signals a scaling
        // mechanic, not merely an all-Energy discard.
        else if(e.rule&&/for each|times the number|more damage|extra energy|more energy|number of energy/i.test(a.text||'')&&/energy/i.test(a.text||''))uncertain=true;
      });
      return {attack:a,cost:cost+repeat,unbounded,uncertain};
    });
    for(const a of c.abilities||[])walkInvestmentEffect(a.effect,e=>{
      if(['redistributeEnergy','moveEnergy','teamEnergyAtLeast','swsh10FieldEnergyAtLeast'].includes(e.type)||['ex1:energyTrans','bw6:darkTrance'].includes(e.rule)||e.rule&&/move (?:any|an?|as many|1|one).*energy/i.test(a.text||''))team=true;
    });
    const profile={attacks,team};energyInvestmentProfiles.set(c,profile);return profile;
  }
  function investmentEvolutions(c){
    if(!ordinaryLine(c)||c.stage==='Stage 2')return [];
    if(energyEvolutionProfiles.has(c))return energyEvolutionProfiles.get(c);
    // Same-set ordinary evolutions are a public catalogue prior, not a claim
    // that any of them is in the deck. This keeps the candidate set bounded.
    if(!energyEvolutionIndex){energyEvolutionIndex=new Map();for(const x of data.CLASSIC.CARDS){if(!x.battleEnabled||!ordinaryLine(x)||!x.evolvesFrom)continue;const k=x.setId+'|'+x.evolvesFrom;if(!energyEvolutionIndex.has(k))energyEvolutionIndex.set(k,[]);energyEvolutionIndex.get(k).push(x);}}
    const next=(energyEvolutionIndex.get(c.setId+'|'+c.name)||[]).filter(x=>nextInLine(c,x)),out=[...next];
    for(const x of next)if(x.stage==='Stage 1')out.push(...(energyEvolutionIndex.get(x.setId+'|'+x.name)||[]).filter(y=>nextInLine(x,y)));
    energyEvolutionProfiles.set(c,out);return out;
  }
  function investmentTeam(board,who){const b=board.sides[who];return [b.active,...b.bench].some(p=>p&&investmentProfile(data.cardById(p.cardId)).team);}
  function surplusEnergy(board,who,p,available,shared){
    if(!p||shared||p.specialEnergy?.length||effects.isFossilDitto(p)||p.snap99TransformCard)return 0;
    const basic=p.energy||{},total=effects.totalEnergy(basic);
    if(!total||effects.totalEnergy(available)!==total||Object.keys(available).some(k=>k.startsWith('__')||Number(available[k]||0)!==Number(basic[k]||0))||Object.keys(basic).some(k=>Number(basic[k]||0)!==Number(available[k]||0)))return 0;
    const c=data.cardById(p.cardId),own=board.sides[who];if(!c)return 0;
    const match=(cost,unbounded)=>{
      const remaining={...basic};let used=0,wild=0;
      for(const k of cost){if(k==='C'){wild++;continue;}const t=energyCode[k];if(remaining[t]>0){remaining[t]--;used++;}}
      for(const t of new Set(unbounded)){if(t==='*')return total;used+=Number(remaining[t]||0);remaining[t]=0;}
      return used+Math.min(wild,total-used);
    };
    // Retreatment can have value even on a non-attacker. Do not double count
    // the same Energy for attacking and retreating.
    let useful=Math.min(total,Math.max(0,Number(c.retreat)||0));
    for(const candidate of [c,...investmentEvolutions(c)]){
      for(const a of investmentProfile(candidate).attacks){
        if((a.attack.gxAttack||/\bGX\b/i.test(a.attack.name||''))&&(own.gxAttackUsed||own.sm11GxLocked)||a.attack.vstarPower&&own.vstarPowerUsed)continue;
        if(a.uncertain)return 0;
        let cost=a.cost;
        if(candidate===c&&p.swsh1Octolock)cost+='C'.repeat(Math.max(0,linkedCost(board,who,p,a.attack).length-String(a.attack.cost||'').length));
        useful=Math.max(useful,match(cost,a.unbounded));if(useful>=total)return 0;
      }
    }
    return Math.max(0,total-useful);
  }
  function saturationAdjustment(surplus){return surplus?-2*surplus-Math.min(1.5,surplus*0.25):0;}
  // Public evolution value not captured by printed HP/damage alone. The
  // audited Fossil coin guard is an expected benefit, not guaranteed survival.
  // Use the actual passive query so status and Ability locks remove the bonus.
  function transparencyValue(board,who,p){
    if(!p||!['base3-6','base3-21','base6-46'].includes(p.cardId)||effects.isFossilDitto(p)||p.snap99TransformCard)return 0;
    if(!effects.findPassiveRule(board,who,p,'fossilTransparency',data.cardById))return 0;
    return Math.min(8,Math.max(0,effects.maxHp(board,who,p,data.cardById)-p.damage)*0.10);
  }
  // An ordinary Stage 1 with a stronger same-set Stage 2 is one turn closer
  // to a useful attacker. Catalogue-only prior; never assume the card is held.
  function evolutionRunway(board,who,p){
    if(!p||effects.isFossilDitto(p)||p.snap99TransformCard)return 0;
    const c=data.cardById(p.cardId);if(!ordinaryLine(c)||c.stage!=='Stage 1')return 0;
    const candidates=investmentEvolutions(c);if(!candidates.length)return 0;
    const available=core.effectiveEnergy(board,who,p);
    const potential=x=>Math.max(0,...(x.attacks||[]).filter(a=>!a.gxAttack&&!a.vstarPower&&!/\bGX\b/i.test(a.name||'')&&Array.from(a.cost||'').every(k=>energyCode[k])).map(a=>Math.min(120,Math.max(0,Number(a.damage)||0))/(1+missingEnergy(available,a.cost||''))**2));
    const before=potential(c);
    return Math.max(0,...candidates.map(x=>{const gain=Math.max(0,potential(x)-before),hp=Math.max(0,Number(x.hp||0)-Number(c.hp||0));return Math.min(4,gain*0.10+hp*0.04); }));
  }
  function scorePublicPosition(o,strategic=false,publicBoard=energyBoard(o)){
    const code=energyCode;
    function slotValue(p,enemy,own,who,shared){
      if(!p)return {hp:0,energy:0,readiness:0,damage:0,setup:0,development:0,surplus:0};const c=data.cardById(p.cardId),hp=Math.max(0,Number(c.hp||0)-p.damage),available=core.effectiveEnergy(publicBoard,who,p);
      const total=effects.totalEnergy(available),blocked=p.conditions.sleep||p.conditions.paralysis||(c.abilities||[]).some(a=>a.effect?.type==='attackRequirement'&&a.effect.condition?.type==='opponentPrizesAtMost'&&enemy.prizes.length>a.effect.condition.amount);
      let readiness=0,damage=0,development=0;for(const a of c.attacks||[]){if((a.gxAttack||/\bGX\b/i.test(a.name||''))&&(own.gxAttackUsed||own.sm11GxLocked)||a.vstarPower&&own.vstarPowerUsed||strategic&&linkedAttackLocked(publicBoard,p,a))continue;const cost=Array.from(strategic?linkedCost(publicBoard,who,p,a):a.cost||'');if(cost.some(x=>!code[x]))continue;const missing=missingEnergy(available,cost.join(''));
        if(!blocked){readiness=Math.max(readiness,1/(1+missing));if(!missing)damage=Math.max(damage,strategic?publicAttackDamage(publicBoard,who,p,a,available):Number(a.damage)||0);
          // Reward partial progress toward a stronger non-GX/VSTAR attack, not
          // simply the existence of any cheap payable attack. No extra
          // simulated attachments or guesses at future Energy types.
          if(strategic&&missing&&!a.gxAttack&&!a.vstarPower&&!/\bGX\b/i.test(a.name||'')){
            const printed=Math.max(0,Number(a.damage)||0);
            development=Math.max(development,Math.min(120,printed)/(1+missing)**2);
          }}}
      if(p.conditions.confusion){damage*=0.5;development*=0.5;}
      return {hp,energy:total,readiness,damage,development,setup:p.stack.length-1,surplus:strategic?surplusEnergy(publicBoard,who,p,available,shared):0};
    }
    function side(who){const b=o.sides[who],enemy=o.sides[who==='player'?'opponent':'player'],shared=strategic&&investmentTeam(publicBoard,who),active=slotValue(b.active,enemy,b,who,shared),bench=b.bench.map(p=>slotValue(p,enemy,b,who,shared));const all=[active,...bench],sum=k=>all.reduce((n,p)=>n+p[k],0);return {active,bench,base:{prizes:b.prizesTaken*100,boardHp:sum('hp')*0.12,resources:b.handCount*3+b.deckCount*0.12,energy:sum('energy')*2,readiness:active.readiness*12+bench.reduce((n,p)=>n+p.readiness*4,0),attackPressure:active.damage*0.25,setup:sum('setup')*3,...(strategic?{energySaturation:saturationAdjustment(sum('surplus'))}:{})}};}
    const enemySide=o.viewer==='player'?'opponent':'player',a=side(o.viewer),b=side(enemySide);
    if(strategic){
      // Bounded, symmetric heuristics: a prepared replacement is useful,
      // but only the strongest reserve gets the bonus. Printed threats are
      // estimates, never substitute for resolved engine damage or legality.
      const matchups={};
      for(const [who,foe,info] of [[o.viewer,enemySide,a],[enemySide,o.viewer,b]]){
        const slot=o.sides[who].active,target=o.sides[foe].active,profile={repeatable:0};
        const damage=slot&&target&&info.active.damage>0?directPublicDamage(publicBoard,who,slot,target,profile):0;
        matchups[who]={damage,repeatable:profile.repeatable,hp:slot?Math.max(0,effects.maxHp(publicBoard,who,slot,data.cardById)-slot.damage):0};
      }
      function add(who,info,foe){
        const board=o.sides[who],enemy=o.sides[foe],active=board.active;
        const readyReserve=Math.max(0,...info.bench.map(p=>Math.min(120,p.damage)));
        info.base.reservePressure=readyReserve*0.15;
        // Active and best reserve only; don't reward a whole bench of
        // identical chance guards or hypothetical future evolutions.
        info.base.passiveProtection=transparencyValue(publicBoard,who,active)+Math.max(0,...board.bench.map(p=>transparencyValue(publicBoard,who,p)))*0.5;
        info.base.evolutionRunway=Math.max(evolutionRunway(publicBoard,who,active),...board.bench.map(p=>evolutionRunway(publicBoard,who,p)*0.8));

        // Same cap/weight as reservePressure: crossing the affordability
        // threshold cannot lose the development credit. Only the best
        // reserve contributes, so distributing redundant investments does
        // not manufacture extra strategic value.
        info.base.reserveDevelopment=Math.max(0,...info.bench.map(p=>p.development-readyReserve))*0.15;
        info.base.boardSecurity=active&&!board.bench.length?-12:0;
        // Low hand count matters more when neither the Active nor a reserve
        // has a payable printed attack. Use already-computed public readiness,
        // not sampled hand contents, future draws or actual attack legality.
        const stalled=active&&info.active.readiness<1&&info.bench.every(p=>p.readiness<1);
        const shortage=board.deckCount===0?3:Math.max(0,3-board.handCount);
        info.base.resourceStarvation=stalled&&shortage>0?-5*shortage:0;
        // Classic has no deck-out loss. Remaining cards are future draw
        // opportunities, not life points. Give the last few cards a modest
        // scarcity premium and discount crowded hands; keep emergency access
        // to the first four cards more valuable than stockpiling the deck.
        const deckCount=board.deckCount,handCount=board.handCount;
        info.base.deckRunway=1.8*Math.min(3,deckCount)+0.8*Math.min(4,Math.max(0,deckCount-3));
        info.base.handCrowding=handCount>4?-1.5*(handCount-4):0;
        const threat=matchups[foe].damage,hp=matchups[who].hp;
        const threatened=hp>0&&threat>=hp;
        // Active damage already receives a larger payoff on completion.
        // Discount unfinished investment when a known KO threatens it;
        // actual resolved attacks and terminal results still dominate.
        info.base.activeDevelopment=Math.max(0,info.active.development-Math.min(120,info.active.damage))*(threatened?0.075:0.15);
        // Printed prize value is only an estimate; modifiers and prevention
        // are resolved by the engine in simulated actions. Cap by prizes left.
        const prizeRisk=active?Math.min(enemy.prizes.length,data.CLASSIC.prizeValue(data.cardById(active.cardId))):0;
        const engines=publicResourceEngineValue(publicBoard,who,board.handCount,board.deckCount);
        info.base.resourceEngines=engines.total;
        const exposure=12*prizeRisk+Math.min(6,info.active.energy)*3+(board.bench.length?0:12)+engines.activeMarginal;
        info.base.knockoutExposure=threatened?-exposure:0;
        // A one-attachment counterattack is a possibility, not a known card
        // in the opponent's hand. Discount it and never double count a KO.
        info.base.futureKnockoutExposure=!threatened&&hp>0&&oneBasicCounterThreat(publicBoard,foe,enemy.active,active,hp)?-exposure/2:0;
        // Discount a two-hit threat: the second attack requires another
        // turn and the same matchup. A Bench offers an escape opportunity,
        // not a guarantee of retreat. Never stack with a current/one-Basic KO
        // or assume the attacker survives an available lethal counterattack.
        const repeat=matchups[foe].repeatable;
        info.base.twoHitExposure=hp>0&&threat<hp&&repeat>0&&2*repeat>=hp&&
          !info.base.futureKnockoutExposure&&matchups[foe].hp>matchups[who].damage?
          -Math.min(18,exposure*0.5)*(board.bench.length?0.5:1):0;
        info.base.matchPointExposure=printedMatchPoint(publicBoard,who,active)?(threatened?-48:info.base.futureKnockoutExposure<0?-24:0):0;
      }
      add(o.viewer,a,enemySide);add(enemySide,b,o.viewer);
    }
    const own=a.base,enemy=b.base,total=x=>Object.values(x).reduce((a,n)=>a+n,0);return freeze({score:total(own)-total(enemy),own,enemy,approximate:true});
  }
  // Bounded adjustment to the existing hand-count score. This is exclusively
  // the observer's own known hand (or its hypothetical future hand after a
  // simulated draw). Never use the opponent's sampled or live hand identities.
  // Group by compatible predecessor so multiple prints cannot claim the same
  // evolution slot. A missing intermediary is still a possible future draw.
  function observerHandQuality(board,who,hand,deckCount){
    if(!hand.length)return 0;
    const b=board.sides[who],field=lineSlots(b),fieldCards=field.map(p=>data.cardById(p.cardId)),held=hand.map(r=>data.cardById(r.cardId)),available=[...fieldCards,...held];
    const lines=new Map(),items=new Map();let value=0;
    for(const c of held){
      if(!c?.battleEnabled)continue;
      if(ordinaryLine(c)&&c.stage!=='Basic'){
        const key=c.stage+'|'+c.evolvesFrom;
        if(!lines.has(key))lines.set(key,[]);lines.get(key).push(c);
      }else if(c.kind==='trainer'&&c.trainerType==='Item'&&c.effect){
        const e=c.effect,only=ks=>Object.keys(e).every(k=>ks.includes(k));
        const draw=e.type==='draw'&&only(['type','side','amount'])&&(!e.side||e.side==='self')&&Number.isInteger(e.amount)&&e.amount>0;
        const heal=e.type==='heal'&&e.target==='selfPokemon'&&only(['type','target','amount'])&&Number.isInteger(e.amount)&&e.amount>0;
        if(draw||heal){const key=c.name+'|'+e.type+'|'+e.amount;if(!items.has(key))items.set(key,{e,n:0});items.get(key).n++;}
      }
    }
    for(const cards of lines.values()){
      const c=cards[0];let capacity=available.filter(x=>nextInLine(x,c)).length;
      if(c.stage==='Stage 2'){
        const heldMiddle=held.filter(x=>nextInLine(x,c));
        // A held Stage 1 needs its own Basic recipient; do not treat a pile
        // of stranded intermediates as multiple established Stage 1 slots.
        const basics=available.filter(x=>heldMiddle.some(y=>nextInLine(x,y))).length;
        capacity=fieldCards.filter(x=>nextInLine(x,c)).length+Math.min(heldMiddle.length,basics);
      }
      const covered=Math.min(cards.length,capacity);
      if(covered){value+=covered*0.25-(cards.length-covered);continue;}
      // Same-set catalogue route only, never an assumption about deck contents.
      const bridge=c.stage==='Stage 2'&&available.some(x=>ordinaryLine(x)&&x.stage==='Basic'&&investmentEvolutions(x).some(y=>cards.some(z=>y.stage==='Stage 2'&&y.name===z.name&&y.evolvesFrom===z.evolvesFrom)));
      value-=cards.length*(bridge?0.5:1.25);
    }
    if(items.size){
      const locked=core.classicItemPlayLocked(board,who);
      for(const {e,n} of items.values()){
        if(locked){value-=0.5*n;continue;}
        if(e.type==='draw'){
          // Count cards available, not their order or identities. Keep live
          // refills neutral to avoid discouraging spending a useful draw Item.
          value-=deckCount===0?n:0.5*Math.max(0,n-Math.ceil(deckCount/e.amount));
        }else{
          const damage=field.filter(p=>!effects.healingIsBlocked(board,p,data.cardById)).reduce((sum,p)=>sum+Math.max(0,p.damage||0),0);
          // No damage or blocked healing is only a soft discount: it may be
          // useful after an opposing attack. Do not value unknown effects.
          value-=damage===0?0.75*n:0.5*Math.max(0,n-Math.ceil(damage/e.amount));
        }
      }
    }
    return Math.max(-6,Math.min(2,value));
  }
  function withObserverHandQuality(base,viewer,observer,board,hand,deckCount){
    const quality=observerHandQuality(board,observer,hand,deckCount);
    // Preserve the exact public score/cache and opposite-view antisymmetry.
    // Do not expose hand identities in diagnostics or shared cache keys.
    if(!quality)return base;
    const own=viewer===observer;
    return freeze({...base,score:base.score+(own?quality:-quality),own:{...base.own,...(own?{handQuality:quality}:{})},enemy:{...base.enemy,...(own?{}:{handQuality:quality})}});
  }
  // A session owns its state; actions are selected by index from its own legal list.
  // No callbacks to live UI, reward system or existing CPU. Diagnostics remain
  // synthetic and developer-only. Opponent policies must not inspect the full
  // scenario when tactical search is later introduced.
  function simulate(observation,scenario,seed){return createSimulation(observation,scenario,seed);}
  function createSimulation(observation,scenario,seed,scoreCache,transitionCache){
    const state=materialize(observation,scenario,seed);
    return simulationSession(state,observation.viewer,state.turnNumber,0,undefined,scoreCache,transitionCache);
  }
  // Scores are deterministic functions of the complete projected public
  // board, not of the sampled hidden identities or RNG. Reuse only inside
  // one search (and its forks/extension); bound retained entries.
  function publicScoreCache(){return new Map();}
  // Ordering-only printed attack estimate; use the shared live Energy provider
  // on an isolated public board, including conditional and flexible Energy.
  const energyCode=Object.fromEntries(Object.entries(data.CLASSIC?.ENERGY_CODE||{}).map(([t,c])=>[c,t]));
  // Risk-aware Energy allocation can use the same audited deterministic
  // public damage model as attack scoring. Keep the old printed estimate for
  // baseline ordering and unknown/compound effects; this is not a legal menu.
  // Use shared cost calculation for Octolock, retaining previous printed-cost
  // heuristics elsewhere. Legacy attack locks have distinct expiry semantics.
  function linkedCost(board,who,slot,attack){return slot.swsh1Octolock?core.attackCost(board,who,attack,slot):attack.cost||'';}
  function linkedAttackLocked(board,slot,attack){return !!(slot.neoAttackLock||slot.neoScaryFace&&board.turnNumber<=slot.neoScaryFace.expiresTurn||slot.neoAmnesia&&board.turnNumber<=slot.neoAmnesia.expiresTurn&&slot.neoAmnesia.attackName===attack.name);}
  function printedAttackPotential(board,who,slot,dynamicDamage=false){
    if(!slot)return 0;
    const available=core.effectiveEnergy(board,who,slot);let best=0;
    for(const a of data.cardById(slot.cardId)?.attacks||[]){
      if(linkedAttackLocked(board,slot,a))continue;
      const cost=Array.from(linkedCost(board,who,slot,a));if(cost.some(c=>!energyCode[c]))continue;
      if(a.gxAttack||a.vstarPower||/\bGX\b/i.test(a.name||''))continue;
      const missing=missingEnergy(available,cost.join(''));
      const printed=Math.max(0,Number(a.damage)||0);
      const damage=dynamicDamage?(publicAttackDamage(board,who,slot,a,available,true)??printed):printed;
      best=Math.max(best,(15+Math.min(180,damage))/(1+missing)**2);
    }
    return best;
  }
  // Bounded public matchup hint. Full damage/guard resolvers may roll coins;
  // never invoke them here. Unknown effect roots are excluded from KO hints.
  function publicMatchupDamage(board,who,slot,defender,attack,available,resourceRoot=false){
    if(!slot||!defender||!attack)return null;
    const raw=resourceRoot?Math.max(0,Number(attack.damage)||0):publicAttackDamage(board,who,slot,attack,available,true);
    if(raw===null)return null;if(!raw)return 0;
    const foe=who==='player'?'opponent':'player',c=data.cardById(slot.cardId),d=data.cardById(defender.cardId);
    if(!c||!d)return null;
    let n=raw+effects.modifierAmount(board,who,slot,'attackDamage',data.cardById)+effects.modifierAmount(board,who,slot,'attackDamageAllTargets',data.cardById);
    n+=effects.attackSpecificBonus(slot,attack.name)+ (slot.nextAttackBonuses||[]).filter(b=>b.turn===board.turnNumber&&(b.attackName===attack.name||b.attackName==='*')).reduce((sum,b)=>sum+b.amount,0);
    const types=effects.effectiveTypes(board,who,slot,data.cardById);
    if(defender===board.sides[foe].active&&board.sides[who].swsh10GrantTurn===board.turnNumber&&types.includes('Fighting'))n+=30*board.sides[who].swsh10GrantCount;
    n=effects.outgoingAttackDamage(board,who,slot,foe,n,data.cardById);
    if(n<=0)return 0;
    const tools=effects.activeToolsOf(board,defender,data.cardById),stadium=Number(board.xy11WickedWindUntil||0)>=board.turnNumber||effects.newMoonProtects(board,defender,data.cardById)?null:board.stadium?.cardId;
    const noWeakness=tools.some(r=>['xy5-142','xy5-164','sm3-126'].includes(r.cardId));
    if(!noWeakness&&types.includes(defender.weaknessOverride??d.weakness)){const v=String(d.weaknessValue||'');if(/^×[0-9]+$/.test(v))n*=Number(v.slice(1));else if(/^\+[0-9]+$/.test(v))n+=Number(v.slice(1));}
    if(!['ex5-91','xy2-91','hgss3-76'].includes(stadium)&&types.includes(defender.resistanceOverride??d.resistance)&&/^-[0-9]+$/.test(String(d.resistanceValue)))n-=Math.abs(Number(d.resistanceValue));
    if(n<=0)return 0;
    // The live engine applies PlusPower AFTER Weakness and Resistance,
    // only when a positive hit survives the matchup calculation.
    n+=effects.modifierAmount(board,who,slot,'postWeaknessAttackDamage',data.cardById);
    if(defender.neoScreech&&board.turnNumber<=defender.neoScreech.expiresTurn)n+=20;
    const reduced=Math.max(0,n-effects.modifierAmount(board,foe,defender,'damageReduction',data.cardById,slot));
    const g=defender.attackGuard;
    if(g&&board.turnNumber<=g.expiresTurn&&['preventDamage','preventAll','preventEx',undefined].includes(g.kind)&&!g.attackerFilter&&!g.attackerStatus&&
       (g.kind!=='preventEx'||c.pokemonEX||c.pokemonEx||c.isEx)&&
       (g.maxDamage==null||n<=g.maxDamage)&&(g.minDamage==null||reduced>=g.minDamage))return 0;
    return reduced;
  }
  // A narrow repeatability hint, not a guarantee of future attack damage.
  // Only plain attacks, with no attached Special Energy, transient modifiers,
  // guard or damaging condition on the attacker. Real transitions determine
  // whether the second attack actually happens and how much damage it deals.
  function activePublicRetaliation(board,who,slot,defender,damage){
    if(damage<=0||!slot||!defender)return 0;
    const r=defender.retaliate;if(!r&&defender.swsh7SparkTrapUntil!==board.turnNumber)return 0;
    const metal=effects.metalGogglesActive(board,who,slot,data.cardById);
    let n=r&&(r.expiresTurn===null||board.turnNumber<=r.expiresTurn)&&(!r.sm10Counters||!metal)?(r.reflectActual?damage:r.amount):0;
    if(defender.swsh7SparkTrapUntil===board.turnNumber&&!metal&&!effects.attackEffectsPrevented(board,who,slot,defender,data.cardById))n+=120;
    return n;
  }
  function repeatablePublicAttack(board,who,slot,defender,attack){
    return !attack.effect&&!slot.specialEnergy?.length&&!slot.conditions?.poison&&!slot.conditions?.burn&&
      !slot.snap99TransformCard&&!effects.isFossilDitto(slot)&&!defender.attackGuard&&!board.modifiers?.length&&!slot.temporaryTrainers?.length&&
      !(slot.nextAttackBonuses||[]).some(b=>b.turn>=board.turnNumber&&(b.attackName===attack.name||b.attackName==='*'))&&
      !activePublicRetaliation(board,who,slot,defender,1)&&
      !(defender.neoScreech&&board.turnNumber<=defender.neoScreech.expiresTurn)&&
      !(board.sides[who].swsh10GrantTurn===board.turnNumber&&effects.effectiveTypes(board,who,slot,data.cardById).includes('Fighting'));
  }
  function directPublicDamage(board,who,slot,defender,profile,allowedIndices=null){
    if(!slot||!defender||slot.conditions?.sleep||slot.conditions?.paralysis||slot.conditions?.confusion||slot.attackGate?.expiresTurn>=board.turnNumber)return 0;
    const c=data.cardById(slot.cardId);if(!c)return 0;
    if((c.abilities||[]).some(a=>a.effect?.type==='attackRequirement'))return 0;
    const available=core.effectiveEnergy(board,who,slot);let best=0;
    for(const [i,a] of (c.attacks||[]).entries()){
      if(allowedIndices&&!allowedIndices.has(i))continue;
      if(a.gxAttack||a.vstarPower||/\bGX\b/i.test(a.name||'')||effects.isLocked(board,slot,'attack',a.name)||linkedAttackLocked(board,slot,a))continue;
      const cost=Array.from(linkedCost(board,who,slot,a));if(cost.some(x=>!energyCode[x])||!effects.canPayCost(available,cost.join('')))continue;
      const damage=publicMatchupDamage(board,who,slot,defender,a,available)||0;
      best=Math.max(best,damage);
      if(profile&&damage>profile.repeatable&&repeatablePublicAttack(board,who,slot,defender,a))profile.repeatable=damage;
    }
    return best;
  }
  // Public, conditional counterattack estimate: at most one hypothetical
  // ordinary Basic Energy, not a prediction of a sampled hand or deck draw.
  // Restrict to plain Energy pools and deterministic printed attacks. Current
  // locks/modifiers are retained; future turn changes are simulated separately.
  function oneBasicCounterThreat(board,who,slot,defender,hp){
    if(!slot||!defender||slot.specialEnergy?.length||slot.conditions?.sleep||slot.conditions?.paralysis||slot.conditions?.confusion||slot.attackGate?.expiresTurn>=board.turnNumber)return false;
    const c=data.cardById(slot.cardId);if(!c||(c.abilities||[]).some(a=>a.effect?.type==='attackRequirement'))return false;
    const pool=core.effectiveEnergy(board,who,slot),basic=slot.energy||{};
    if(TYPES.some(t=>Number(pool[t]||0)!==Number(basic[t]||0))||Object.keys(pool).some(k=>!TYPES.includes(k))||SIDES.some(w=>(board.sides[w].neoEnergyConversions||[]).some(r=>r.targetUid===slot.uid)))return false;
    const candidates=(c.attacks||[]).filter(a=>!a.effect&&!a.gxAttack&&!a.vstarPower&&!/\bGX\b/i.test(a.name||'')&&Number(a.damage)>0&&!effects.isLocked(board,slot,'attack',a.name)&&!linkedAttackLocked(board,slot,a)&&Array.from(linkedCost(board,who,slot,a)).every(x=>energyCode[x])&&missingEnergy(pool,linkedCost(board,who,slot,a))===1);
    for(const a of candidates){
      const counts={};for(const x of linkedCost(board,who,slot,a))if(x!=='C')counts[energyCode[x]]=(counts[energyCode[x]]||0)+1;
      const deficits=Object.keys(counts).filter(t=>counts[t]>Number(pool[t]||0));
      if(deficits.length>1)continue;
      // One representative Basic for a purely Colorless shortfall; do not
      // assume an unavailable printed Colorless Basic Energy card exists.
      const type=deficits[0]||TYPES.find(t=>t!=='Colorless'&&basic[t]>0)||'Fighting';
      if(type==='Colorless')continue;
      const preview={...slot,energy:{...basic,[type]:Number(basic[type]||0)+1}},side={...board.sides[who],active:preview};
      const after={...board,sides:{...board.sides,[who]:side}},available=core.effectiveEnergy(after,who,preview);
      if(effects.canPayCost(available,linkedCost(after,who,preview,a))&&(publicMatchupDamage(after,who,preview,defender,a,available)||0)>=hp)return true;
    }
    return false;
  }
  // Reserve development is ordering-only: preview the recipient as the
  // replacement after losing the Active, not as an extra attacker alongside
  // it. No KO triggers, prizes, hypothetical draws or actual promotion occur.
  function replacementDamage(board,who,slot){
    const side=board.sides[who],foe=who==='player'?'opponent':'player';
    if(!slot||!side.bench.includes(slot))return 0;
    const active={...slot,benchSlot:null},field={...board,sides:{...board.sides,[who]:{...side,active,bench:side.bench.filter(p=>p!==slot)}}};
    return Math.min(120,directPublicDamage(field,who,active,field.sides[foe].active));
  }
  // Reward improvement to the best genuinely attack-ready replacement, not
  // every additional powered bench Pokémon. An immediate counter-KO remains
  // more urgent; a possible one-Basic threat is worth less than a current KO.
  // Reuse only original-board estimates from the exact immutable sandbox
  // snapshot. Proposed attachments and promotion previews never enter this
  // cache. Identity keys avoid conflating identical-looking slots or worlds.
  function attachmentOrderContext(state){
    const board=energyBoard(state);
    const cached=fn=>{const entries=[];return (...args)=>{
      const hit=entries.find(e=>e.args.length===args.length&&e.args.every((v,i)=>v===args[i]));
      if(hit)return hit.value;
      const value=fn(...args);if(entries.length<32)entries.push({args,value});return value;
    };};
    return {board,
      potential:cached((who,slot)=>printedAttackPotential(board,who,slot,true)),
      damage:cached((who,slot,target)=>directPublicDamage(board,who,slot,target)),
      repeatable:cached((who,slot,target)=>{const profile={repeatable:0};directPublicDamage(board,who,slot,target,profile);return profile.repeatable;}),
      replacement:cached((who,slot)=>replacementDamage(board,who,slot)),
      hp:cached((who,slot)=>Math.max(0,effects.maxHp(board,who,slot,data.cardById)-slot.damage)),
      possible:cached((who,slot,target,hp)=>oneBasicCounterThreat(board,who,slot,target,hp))};
  }
  function reserveAttachmentBonus(context,after,who,slot,preview){
    const board=context.board;
    const side=board.sides[who],foe=who==='player'?'opponent':'player',active=side.active,target=board.sides[foe].active;
    if(!active||!target||!side.bench.includes(slot))return 0;
    const next=replacementDamage(after,who,preview),old=context.replacement(who,slot);
    if(next<=old)return 0;
    const activeDamage=context.damage(who,active,target),enemyHp=context.hp(foe,target);
    if(!enemyHp||activeDamage>=enemyHp)return 0;
    let best=old;
    for(const p of side.bench)if(p!==slot){best=Math.max(best,context.replacement(who,p));if(best>=next)return 0;}
    const hp=context.hp(who,active);
    if(!hp)return 0;
    const threatened=context.damage(foe,target,active)>=hp;
    const possible=!threatened&&context.possible(foe,target,active,hp);
    return (next-best)*(threatened?0.75:possible?0.5:activeDamage>0?0.25:0);
  }
  // Ordering-only resource hint for simple, unconditional self-cost roots.
  // Physical cards, not supplied units: a Double Colorless is one card.
  // Leave compound, conditional, random and bespoke costs to the simulation.
  function publicAttackResourceCost(board,who,slot,attack){
    const e=attack?.effect;if(!e||!slot)return null;
    const only=keys=>Object.keys(e).every(k=>['type','amount',...keys].includes(k));
    const finite=Number.isInteger(e.amount)&&e.amount>0;
    if(e.type==='selfDamage'&&finite&&only(['asCounters'])){
      const g=slot.attackGuard;
      const protectedRecoil=!e.asCounters&&((g?.duration==='nextOwnTurn'&&(g.expiresTurn==null||board.turnNumber<=g.expiresTurn))||effects.activeToolsOf(board,slot,data.cardById).some(r=>r.cardId==='xy2-95'));
      const recoil=protectedRecoil?0:e.amount,hp=Math.max(0,effects.maxHp(board,who,slot,data.cardById)-slot.damage);
      // A possible self-KO is expensive, especially with no replacement.
      // It is not prohibited: actual simultaneous KOs and wins are simulated.
      const selfKo=hp>0&&recoil>=hp;
      return {penalty:Math.min(100,recoil*0.5)+(selfKo?(board.sides[who].bench.length?80:120):0),selfKo};
    }
    if(!['discardEnergy','discardEnergyCard'].includes(e.type)||e.target!=='self'||(!finite&&e.amount!=='all')||!only(['target','energyType','useCost','chooseEachEnergy','strictEnergyType','specialOnly']))return null;
    const basic=effects.projectedBasicEnergy(board,who,slot,data.cardById),basics=effects.totalEnergy(basic),specials=(slot.specialEnergy||[]).length,total=basics+specials;
    // Typed Special Energy eligibility and ambiguous conditional payments
    // are deliberately not approximated here.
    if(e.energyType&&e.type==='discardEnergyCard'&&specials)return null;
    const eligible=e.specialOnly?specials:e.energyType?Number(basic[e.energyType]||0):e.type==='discardEnergy'?basics:total;
    const lost=Math.min(eligible,e.amount==='all'?eligible:e.amount);
    let penalty=lost?12*lost+16*lost/Math.max(1,total):0;
    // For a simple Basic-only typed payment, check whether the remaining
    // printed pool would still cover this attack, before a new attachment.
    // Skip modified pools rather than guessing conditional/multiplied units.
    if(lost&&e.energyType&&!specials&&!e.specialOnly){
      const live=core.effectiveEnergy(board,who,slot),cost=String(attack.cost||'');
      if(TYPES.every(t=>Number(live[t]||0)===Number(basic[t]||0))&&effects.totalEnergy(live)===basics&&effects.canPayCost(live,cost)){
        const after={...basic,[e.energyType]:Math.max(0,eligible-lost)};
        if(!effects.canPayCost(after,cost))penalty+=12;
      }
    }
    return {penalty:Math.min(160,penalty)};
  }
  function remainingPrintedHp(slot){return slot?Math.max(0,(data.cardById(slot.cardId)?.hp||0)-(slot.damage||0)):0;}
  // Marginal hand retention, for the acting side's own hand only. This is
  // deliberately an ordering hint, not a claim that a stranded evolution is
  // worthless: a subsequent draw or search may complete its line. Unknown
  // Trainers, Energy and special evolution mechanics keep neutral value.
  function handRetentionPriority(hand,field,index){
    const c=data.cardById(hand[index]);
    if(!ordinaryLine(c))return 3;
    const rest=hand.filter((_,i)=>i!==index).map(id=>data.cardById(id));
    const available=[...field.map(id=>data.cardById(id)),...rest];
    if(c.stage==='Basic')return rest.some(x=>nextInLine(c,x))?6:3;
    const direct=available.filter(x=>nextInLine(x,c)).length;
    if(direct){
      // Identical extra copies may be redundant; different printings are
      // not interchangeable. Held predecessors count as future recipients.
      return rest.filter(x=>x?.id===c.id).length>=direct?1:6;
    }
    if(c.stage==='Stage 2'&&available.some(x=>ordinaryLine(x)&&x.stage==='Basic'&&investmentEvolutions(x).some(y=>y.stage==='Stage 2'&&y.name===c.name&&y.evolvesFrom===c.evolvesFrom)))return 5;
    return 0;
  }
  function heldCardRetention(b,index){return handRetentionPriority(b.hand.map(r=>r.cardId),lineSlots(b).map(p=>p.cardId),index);}
  function ownHandPaymentOrder(state,actor,a){
    const q=state.pendingChoice,b=state.sides[actor],e=q?.effect;
    if(state.phase!=='effectChoice'||q?.kind!=='handCard'||q.optional||q.side!==actor||q.originSide!==actor||(q.selectionSide&&q.selectionSide!==actor)||!['discardChosenHand','shuffleChosenHand'].includes(e?.type)||e.side&&e.side!=='self'||!Number.isInteger(a.choiceHandIndex)||b.hand[a.choiceHandIndex]?.cardId!==a.choiceCardId)return null;
    const value=heldCardRetention(b,a.choiceHandIndex);
    return 25+(3-value)*8;
  }
  // Ordering-only draw sequencing. Never inspect the identities or order of
  // unseen cards. Actual legal actions, draw limits and search remain authoritative.
  function publicDrawOrder(state,actor,a,legal,orderContext){
    const b=state.sides[actor],c=data.cardById(a.cardId);let e,ability,spent=0;
    if(a.type==='trainer'){
      if(a.swsh4Substitution||a.effectSelection||!c||c.kind!=='trainer')return null;
      e=c.effect;spent=1;
    }else if(a.type==='stadiumAction'){
      if(!stadiumActionIds.has(a.cardId)||state.stadium?.cardId!==a.cardId)return null;
      e=c?.effect?.effect;
    }else if(a.type==='ability'){
      // Transformed/copied or injected moves may not use printed indices.
      const source=a.target==='active'?b.active:b.bench.find(p=>p.benchSlot===a.benchIndex);
      if(a.choiceLabel||!source||source.cardId!==c?.id||c.isLevelX||c.breakEvolution||source.snap99TransformCard||effects.isFossilDitto(source))return null;
      const printed=(c.abilities?.length?c.abilities:Array.isArray(c.ability)?c.ability:[c.ability]).filter(Boolean);
      ability=printed[a.abilityIndex];if(ability?.type!=='activated'||ability.oncePerTurn===false||ability.vstarPower)return null;
      e=ability.effect;
    }else return null;
    // The exact unconditional discard-entire-hand / self-draw sequence
    // can be a safe refill when the Trainer is literally the last card.
    // Do not promote it if any other card would be lost, if an attack is
    // available, or if it would leave no card for the next turn's draw.
    if(spent&&e?.type==='sequence'&&Object.keys(e).every(k=>['type','effects'].includes(k))&&e.effects?.length===2){
      const [discard,draw]=e.effects;
      if(discard?.type==='discardHand'&&discard.side==='self'&&discard.amount===999&&Object.keys(discard).every(k=>['type','side','amount'].includes(k))&&
        draw?.type==='draw'&&draw.side==='self'&&Number.isInteger(draw.amount)&&draw.amount>0&&Object.keys(draw).every(k=>['type','side','amount'].includes(k))){
        const gain=Math.min(draw.amount,b.handLimit??Infinity,b.deck.length);
        if(b.hand.length===1&&gain>=3&&gain<b.deck.length&&!legal.some(x=>x.type==='attack'))return 86+Math.min(24,gain*4);
        // Do not burn a useful evolution that can be legally played now.
        // Use only the acting side's legal menu; never inspect future draws.
        if(legal.some(x=>x.type==='evolve'&&(()=>{const slot=x.target==='active'?b.active:b.bench.find(p=>p.benchSlot===x.benchIndex);return (evolutionOrder(state,actor,x,slot)??0)>=45;})()))return 9;
        // Refill a hand consisting entirely of stranded evolutions.
        // Marginally redundant copies are NOT all expendable together. Do not inspect a single deck identity,
        // reward deck-out, or sacrifice unknown Trainers/Energy. Require a
        // meaningful net gain, not just cycling a nearly full hand.
        const spentIndex=a.handIndex;
        if(Number.isInteger(spentIndex)&&b.hand[spentIndex]?.cardId===c.id&&b.hand.length>1&&gain>=b.hand.length+1&&gain<b.deck.length&&
          b.hand.every((_,i)=>i===spentIndex||heldCardRetention(b,i)===0))return 78+Math.min(16,gain*2);
        // A late reset that replaces a reasonably stocked hand with at
        // most four cards is usually a poor use of scarce future draws.
        // Keep it legal: the search can still discover a winning reset.
        if(b.deck.length<=4&&b.hand.length>=4&&gain<=b.hand.length)return 12;

      }
    }
    // Classic Lillie's Determination: shuffle rather than discard; the
    // opening five-Prize bonus is public. Preserve playable evolutions
    // before a reset, and do not promote recycling a healthy large hand.
    if(spent&&state.format==='classic'&&['me1-119','me1-169','me1-184','me2pt5-192'].includes(c.id)&&e?.type==='sequence'&&e.effects?.length===2){
      const [shuffle,bonus]=e.effects;
      if(shuffle.type==='handShuffle'&&shuffle.side==='self'&&shuffle.draw===6&&bonus.type==='draw'&&bonus.amount===2&&bonus.optionalCondition===true&&bonus.condition?.type==='sm6OwnPrizes'&&bonus.condition.values?.length===1&&bonus.condition.values[0]===5){
        const held=Math.max(0,b.hand.length-1),pool=b.deck.length+held;
        const draw=Math.min(b.handLimit??8,pool,b.prizes.length===5?8:6);
        if(legal.some(x=>x.type==='evolve'&&(()=>{const slot=x.target==='active'?b.active:b.bench.find(p=>p.benchSlot===x.benchIndex);return (evolutionOrder(state,actor,x,slot)??0)>=45;})()))return 9;
        if(draw<=held)return 12;
        if(held<=2&&draw-held>=3)return 70+Math.min(24,(draw-held)*4);
        return 35+Math.min(24,(draw-held)*4);
      }
    }
    if(!e||!['draw','drawToHandSize'].includes(e.type))return null;
    const allowed=e.type==='draw'?['type','side','amount','fromBottom']:['type','size','fieldFilter'];
    if(Object.keys(e).some(k=>!allowed.includes(k)))return null;
    const hand=Math.max(0,b.hand.length-spent),limit=b.handLimit==null?Infinity:Number(b.handLimit),deck=b.deck.length;
    let wanted;
    if(e.type==='draw'){
      if(e.side&&e.side!=='self'||!Number.isInteger(e.amount)||e.amount<=0)return null;
      wanted=e.amount;
    }else{
      let goal=e.size;
      if(e.fieldFilter){if(Object.keys(e.fieldFilter).some(k=>k!=='tag')||typeof e.fieldFilter.tag!=='string')return null;
        goal=[b.active,...b.bench].filter(p=>p&&effects.matchesFilter(data.cardById(p.cardId),e.fieldFilter,p)).length;}
      if(!Number.isInteger(goal)||goal<0)return null;
      wanted=Math.max(0,goal-hand);
    }
    const gain=Math.max(0,Math.min(wanted,limit-hand,deck));
    if(!gain)return 1;
    // Drawing the final card may still be correct if it enables a win, but
    // do not order it ahead of ordinary setup. Leave the action legal.
    if(gain===deck)return 5;
    // Prefer spending useful held resources before consuming the last few
    // draws. A low-hand emergency keeps its original priority.
    if(spent&&e.type==='draw'&&deck<=4&&deck-gain<=2&&hand>=3)return 18+Math.min(8,gain*4);
    if(e.type==='drawToHandSize'){
      // If a real hand-consuming setup action is available, a one-card draw
      // can be deferred to refill a larger gap. Never force this sequence.
      if(gain===1&&limit-hand>=2&&deck>=3&&legal.some(x=>['bench','evolve','attachSpecial'].includes(x.type)))return 9;
      // For audited fixed-size repeatable Abilities, a productive hand
      // play before a modest refill gains another card. Do not postpone a
      // large emergency refill, a field-count draw, or risk deck exhaustion.
      if(ability&&resourceEngineAbilities(c).includes(e)&&gain>=2&&gain<=3&&deck>gain+1&&limit-hand>=gain+1&&
        legal.some(x=>['bench','evolve','attachSpecial'].includes(x.type)&&tacticalOrderScore(state,actor,x,true,[],orderContext)>=45))return 9;
      return 82+Math.min(20,gain*4);
    }
    const supporter=spent&&(c.trainerType||c.subtype)==='Supporter';
    return (ability?65:supporter?44:57)+Math.min(24,gain*4);
  }
  // Ordering hints for unconditional healing and explicitly typed, single-target
  // discard acceleration. The engine still decides legality and actual outcomes.
  function publicRecoveryOrder(state,actor,a,orderContext){
    const b=state.sides[actor],c=data.cardById(a.cardId);let e,source,ability;
    const get=(target,index)=>target==='active'?b.active:target==='bench'?b.bench.find(p=>p.benchSlot===index):null;
    if(a.type==='trainer'){
      if(!c||c.kind!=='trainer'||a.swsh4Substitution||a.effectSelection||a.choiceLabel)return null;
      e=c.effect;
    }else if(a.type==='stadiumAction'){
      if(!stadiumActionIds.has(a.cardId)||state.stadium?.cardId!==a.cardId)return null;
      e=c?.effect?.effect;
    }else if(a.type==='ability'){
      source=get(a.target,a.benchIndex);
      if(a.choiceLabel||!source||source.cardId!==c?.id||c.isLevelX||c.breakEvolution||source.snap99TransformCard||effects.isFossilDitto(source))return null;
      ability=(c.abilities?.length?c.abilities:Array.isArray(c.ability)?c.ability:[c.ability]).filter(Boolean)[a.abilityIndex];
      if(ability?.type!=='activated'||ability.oncePerTurn===false||ability.vstarPower)return null;
      e=ability.effect;
    }else return null;
    // Legacy Dynamotor opens a source/target choice rather than emitting
    // targeted roots. Rank its best legal public recipient using the same
    // estimate as the direct attachment descriptor.
    if(ability&&e?.type==='sm7Rule'&&resourceEngineAbilities(c).includes(e)){
      const gain=legacyAccelerationRootPriority(state,actor,a,orderContext);
      return gain>0?37+gain:1;
    }
    if(!e||!['heal','healSelf','attachEnergyFromDiscard'].includes(e.type)||!Number.isInteger(e.amount)||e.amount<=0)return null;
    const allowed=['type','amount','target','filter',...(e.type==='attachEnergyFromDiscard'?['energyType','basicEnergy']:[])];
    if(Object.keys(e).some(k=>!allowed.includes(k)))return null;
    const context=orderContext(),board=context.board,foe=actor==='player'?'opponent':'player',enemy=board.sides[foe].active;
    const selected=get(a.effectTarget??(ability?undefined:a.target),a.effectBenchIndex??(ability?undefined:a.benchIndex));
    let targets;
    switch(e.type==='healSelf'?'self':e.target){
      case 'self':targets=[source];break;
      case 'selfActive':targets=[b.active];break;
      case 'selfAll':targets=[b.active,...b.bench];break;
      case 'selfBenchAll':targets=b.bench;break;
      case 'selfPokemon':targets=[selected];break;
      case 'selfBench':targets=[b.bench.includes(selected)?selected:null];break;
      default:return null;
    }
    targets=targets.filter(p=>p&&effects.matchesFilter(data.cardById(p.cardId),e.filter,p,board,data.cardById));
    if(!targets.length)return null;
    const supporter=!ability&&(c.trainerType||c.subtype)==='Supporter';
    if(e.type!=='attachEnergyFromDiscard'){
      let value=0;
      for(const p of targets){
        if(!p.damage||effects.healingIsBlocked(board,p,data.cardById))continue;
        const healed=Math.min(p.damage,effects.legendaryHealAmount(board,p,data.cardById,e.amount));
        if(healed<=0)continue;
        value+=healed*(p===b.active?0.65:0.35);
        if(p===b.active&&enemy){const hp=context.hp(actor,p),threat=context.damage(foe,enemy,p);
          if(hp>0&&threat>=hp&&threat<hp+healed)value+=55;
          else if(hp>0&&threat<hp&&2*threat>=hp){
            const repeat=context.repeatable(foe,enemy,p);
            if(repeat>0&&2*repeat>=hp&&2*repeat<hp+healed&&context.damage(actor,p,enemy)<context.hp(foe,enemy))value+=25;
          }}
      }
      return value>0?(ability?43:supporter?20:32)+Math.min(100,value):1;
    }
    if(targets.length!==1||!TYPES.includes(e.energyType)||e.amount>4)return null;
    return discardAccelerationOrder(state,actor,targets[0],e.energyType,e.amount,ability?34:supporter?15:26,context);
  }
  function discardAccelerationOrder(state,actor,p,t,amount,base,context){
    const b=state.sides[actor],available=Number(b.energyDiscard?.[t]||0)+b.discard.filter(r=>{const d=data.cardById(r.cardId);return d?.basicEnergy&&(d.energyType||d.subtype)===t;}).length;
    const n=Math.min(available,amount);if(!n)return 1;
    const after=energyBoard(state),side=after.sides[actor],preview={...p,energy:{...p.energy,[t]:Number(p.energy[t]||0)+n}};
    if(p===b.active)side.active=preview;else side.bench=side.bench.map(q=>q===p?preview:q);
    const gain=Math.max(0,printedAttackPotential(after,actor,preview,true)-context.potential(actor,p));
    return base+Math.min(130,gain*(p===b.active?1.5:1.1)+reserveAttachmentBonus(context,after,actor,p,preview))+n*3;
  }
  // Psychic Embrace is a finite discard-funded repeatable Ability, with a
  // real 20-damage cost. Use only public resources and the actual legal menu.
  function psychicEmbraceSource(c,index){
    const a=c?.abilities?.[index];return c?.name==='Gardevoir ex'&&a?.type==='activated'&&a.oncePerTurn===false&&a.effect?.type==='lentalRule'&&a.effect.rule==='sv1:psychicEmbrace';
  }
  function psychicEmbracePriority(state,actor,a,orderContext=()=>attachmentOrderContext(state)){
    if(state?.format!=='classic'||!a)return null;
    const b=state.sides[actor],q=state.pendingChoice;
    if(!b)return null;
    let source,targets;
    if(a.type==='ability'&&state.phase==='battle'){
      source=a.target==='active'?b.active:b.bench.find(p=>p.benchSlot===a.benchIndex);
      if(!psychicEmbraceSource(data.cardById(a.cardId),a.abilityIndex)||source?.cardId!==a.cardId)return null;
      targets=[b.active,...b.bench];
    }else if(a.type==='effectChoice'&&state.phase==='effectChoice'&&q?.kind==='energyTarget'&&q.side===actor&&q.originSide===actor&&q.resume==='ability'&&!q.isAttack&&!q.trainerRef&&q.effect?.type==='lentalRule'&&q.effect.rule==='sv1:psychicEmbrace'&&q.effect.remaining===1){
      source=[b.active,...b.bench].find(p=>p?.uid===q.sourceUid);
      if(!source||!data.cardById(source.cardId)?.abilities?.some((_,i)=>psychicEmbraceSource(data.cardById(source.cardId),i)))return null;
      if(a.choiceSkip)return 0;
      if(a.effectEnergyType!=='Psychic')return null;
      const p=a.choiceTarget==='active'?b.active:a.choiceTarget==='bench'?b.bench.find(p=>p.benchSlot===a.choiceBenchIndex):null;
      if(!p||p.cardId!==a.choiceCardId)return null;
      targets=[p];
    }else return null;
    if(source.snap99TransformCard||effects.isFossilDitto(source))return null;
    const context=orderContext(),board=context.board,foe=actor==='player'?'opponent':'player',enemy=board.sides[foe].active;
    if(!effects.effectOperationAllowed({state:board,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'})||
       !(Number(b.energyDiscard?.Psychic||0)>0||b.discard.some(r=>{const c=data.cardById(r.cardId);return c?.basicEnergy&&(c.energyType||c.subtype)==='Psychic';})))return 0;
    const value=p=>{
      if(!p||!effects.matchesFilter(data.cardById(p.cardId),{kind:'pokemon',subtype:'Psychic'},p,board,data.cardById)||context.hp(actor,p)<=20)return -100;
      const after=energyBoard(state),side=after.sides[actor],preview={...p,damage:Number(p.damage||0)+20,energy:{...p.energy,Psychic:Number(p.energy?.Psychic||0)+1}};
      if(p===b.active)side.active=preview;else side.bench=side.bench.map(x=>x===p?preview:x);
      const gain=Math.max(0,printedAttackPotential(after,actor,preview,true)-context.potential(actor,p));
      const hp=enemy?context.hp(foe,enemy):0,oldHit=enemy?context.damage(actor,b.active,enemy):0,newHit=enemy?directPublicDamage(after,actor,side.active,enemy):0;
      const hitGain=Math.max(0,Math.min(hp,newHit)-Math.min(hp,oldHit));
      // Includes team-wide scaling (Photon Kinesis) even when the recipient
      // is not the attacker. Cap overkill and price the damage on the target.
      const ownHp=context.hp(actor,p),threat=enemy?context.damage(foe,enemy,p):0;
      const exposure=threat>=ownHp-20&&threat<ownHp?(p===b.active?65:25):0;
      const finish=hp>0&&oldHit<hp&&newHit>=hp;
      return Math.min(140,Math.max(gain*(p===b.active?1.15:0.7),hitGain*1.15)+(finish?65:0)+reserveAttachmentBonus(context,after,actor,p,preview))-10-exposure;
    };
    return Math.max(a.type==='ability'?0:-100,...targets.map(value));
  }
  // Transfer Charge spends the attack to recover up to two Basic Psychic
  // Energy. Rank its actual source/recipient choices, including team-wide
  // Photon Kinesis payoff. No damage is charged (unlike Psychic Embrace).
  function transferChargeChoicePriority(state,actor,a,orderContext=()=>attachmentOrderContext(state)){
    const q=state?.pendingChoice,e=q?.effect,b=state?.sides?.[actor];
    if(state?.format!=='classic'||state.phase!=='effectChoice'||state.choiceSide!==actor||q?.side!==actor||q.originSide!==actor||q.resume!=='attack'||!q.isAttack||q.trainerRef||a?.type!=='effectChoice'||
      e?.type!=='sm7Rule'||e.rule!=='sm12DiscardAttach'||e.energyType!=='Psychic'||e.basicOnly!==true||e.optional!==true||![1,2].includes(e.left)||
      (e.requireFirst!==undefined&&e.requireFirst!==false)||e.fixedUid!==undefined||Object.keys(e).some(k=>!['type','rule','left','energyType','basicOnly','optional','stage','types','energyTypeChosen','requireFirst','fixedUid'].includes(k)))return null;
    const source=b?.active,c=data.cardById(source?.cardId);
    if(!source||source.uid!==q.sourceUid||source.snap99TransformCard||effects.isFossilDitto(source)||c?.name!=='Mewtwo ex'||!c.attacks?.some(x=>x.name==='Transfer Charge'&&x.effect?.rule==='sm12DiscardAttach'&&x.effect.left===2&&x.effect.energyType==='Psychic'))return null;
    const context=orderContext(),board=context.board,foe=actor==='player'?'opponent':'player',enemy=board.sides[foe].active;
    const available=Number(b.energyDiscard?.Psychic||0)+b.discard.filter(r=>{const d=data.cardById(r.cardId);return d?.basicEnergy&&(d.energyType||d.subtype)==='Psychic';}).length;
    const canRecover=available>0&&effects.effectOperationAllowed({state:board,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'});
    const value=p=>{
      if(!p||!canRecover||context.hp(actor,p)<=0||p.gymEnergyLock)return 0;
      const after=energyBoard(state),side=after.sides[actor],preview={...p,energy:{...p.energy,Psychic:Number(p.energy?.Psychic||0)+1}};
      if(p===b.active)side.active=preview;else side.bench=side.bench.map(x=>x===p?preview:x);
      const gain=Math.max(0,printedAttackPotential(after,actor,preview,true)-context.potential(actor,p));
      const hp=enemy?context.hp(foe,enemy):0,oldHit=enemy?context.damage(actor,source,enemy):0,newHit=enemy?directPublicDamage(after,actor,side.active,enemy):0;
      const hitGain=Math.max(0,Math.min(hp,newHit)-Math.min(hp,oldHit));
      const exposed=enemy&&context.damage(foe,enemy,p)>=context.hp(actor,p);
      // A threatened Active can still be the best target, but do not blindly
      // stockpile recovered Energy there if a healthy reserve gains more.
      const development=Math.max(gain,hitGain)+reserveAttachmentBonus(context,after,actor,p,preview);
      const capacity=surplusEnergy(after,actor,preview,core.effectiveEnergy(after,actor,preview),investmentTeam(after,actor))<=surplusEnergy(board,actor,p,core.effectiveEnergy(board,actor,p),investmentTeam(board,actor));
      return Math.min(140,development*(exposed?0.5:1)+(capacity?2:0));
    };
    if(e.stage==='source'&&q.kind==='option'){
      if(a.choiceSkip)return 0;
      if(!Number.isInteger(a.choiceOption)||e.types?.[a.choiceOption]!=='Psychic')return null;
      const best=Math.max(0,...[b.active,...b.bench].map(value));return best>0?best:-1;
    }
    if(e.stage!=='target'||q.kind!=='pokemon'||q.selectionSide!==actor||e.energyTypeChosen!=='Psychic'||a.choiceSkip)return null;
    const target=a.choiceTarget==='active'?b.active:a.choiceTarget==='bench'?b.bench.find(p=>p.benchSlot===a.choiceBenchIndex):null;
    return target&&target.cardId===a.choiceCardId&&q.allowedUids?.includes(target.uid)?value(target):null;
  }
  // Shared root/source test for audited one-unit discard acceleration. A
  // saturated Bench must not waste a limited search attempt opening a menu
  // that our own choice policy will immediately decline.
  function legacyAccelerationRootPriority(state,actor,a,orderContext=()=>attachmentOrderContext(state)){
    if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==actor||a?.type!=='ability')return null;
    const b=state.sides[actor],source=a.target==='active'?b.active:a.target==='bench'?b.bench.find(p=>p.benchSlot===a.benchIndex):null;
    const c=data.cardById(a.cardId),e=c?.abilities?.[a.abilityIndex]?.effect;
    if(!source||source.cardId!==a.cardId||source.snap99TransformCard||effects.isFossilDitto(source)||e?.type!=='sm7Rule'||e.rule!=='sm12DiscardAttach'||!resourceEngineAbilities(c).includes(e))return null;
    if(!effects.effectOperationAllowed({state,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'}))return 0;
    const context=orderContext();
    return Math.max(0,...b.bench.filter(p=>!p.gymEnergyLock).map(p=>discardAccelerationOrder(state,actor,p,e.energyType,1,0,context)-3));
  }
  function legacyAccelerationChoiceOrder(state,actor,a,orderContext=()=>attachmentOrderContext(state)){
    const q=state.pendingChoice,e=q?.effect,b=state.sides[actor];
    if(state.format!=='classic'||state.phase!=='effectChoice'||state.choiceSide!==actor||a?.type!=='effectChoice'||q?.side!==actor||q.originSide!==actor||q.resume!=='ability'||q.isAttack||q.trainerRef||
      e?.type!=='sm7Rule'||e.rule!=='sm12DiscardAttach'||e.left!==1||e.benchOnly!==true||!TYPES.includes(e.energyType))return null;
    const source=[b.active,...b.bench].find(p=>p?.uid===q.sourceUid);
    if(!source||effects.isFossilDitto(source)||source.snap99TransformCard||!resourceEngineAbilities(data.cardById(source.cardId)).some(x=>x.type==='sm7Rule'&&x.energyType===e.energyType))return null;
    if(Object.keys(e).some(k=>!['type','rule','left','energyType','benchOnly','basicOnly','optional','stage','types','energyTypeChosen'].includes(k)))return null;
    const context=orderContext();
    if(e.stage==='source'&&q.kind==='option'){
      if(a.choiceSkip)return 25;
      if(!Number.isInteger(a.choiceOption)||e.types?.[a.choiceOption]!==e.energyType)return null;
      const gain=Math.max(0,...b.bench.filter(p=>!p.gymEnergyLock).map(p=>discardAccelerationOrder(state,actor,p,e.energyType,1,0,context)-3));
      return gain>0?25+gain:1;
    }
    if(e.stage!=='target'||q.kind!=='pokemon'||q.selectionSide!==actor||e.energyTypeChosen!==e.energyType||a.choiceTarget!=='bench')return null;
    const p=b.bench.find(p=>p.benchSlot===a.choiceBenchIndex&&p.cardId===a.choiceCardId&&q.allowedUids?.includes(p.uid));
    return p?discardAccelerationOrder(state,actor,p,e.energyType,1,34,context):null;
  }

  // Ordinary evolution lines only. Exotic timing, inherited attacks and
  // transformed forms remain engine-resolved with their previous ordering.
  function ordinaryLine(c){return c?.kind==='pokemon'&&['Basic','Stage 1','Stage 2'].includes(c.stage)&&!c.isLevelX&&!c.breakEvolution&&!c.pokemonVMAX&&!c.pokemonVSTAR&&!c.pokemonMega&&!c.mega&&!c.megaEvolution&&!c.baby&&!c.pokemonVUnion&&!/^M |^Mega /i.test(c.name||'');}
  function nextInLine(base,evo){return ordinaryLine(base)&&ordinaryLine(evo)&&evo.evolvesFrom===base.name&&((base.stage==='Basic'&&evo.stage==='Stage 1')||(base.stage==='Stage 1'&&evo.stage==='Stage 2'));}
  function lineSlots(b){return [b.active,...b.bench].filter(Boolean);}
  function heldLine(b,c){return b.hand.reduce((n,r)=>n+Number(nextInLine(c,data.cardById(r.cardId))),0);}
  function unservedLine(b,c){return Math.max(0,heldLine(b,c)-lineSlots(b).filter(p=>data.cardById(p.cardId)?.name===c.name).length);}
  // Conservative repeatable resource engines. Recognise only unconditional
  // printed modern Abilities with audited descriptors; not triggered effects,
  // once-per-game powers, costs, conditional draw, or arbitrary sequences.
  function engineEffectKind(e){
    if(!e)return null;const only=keys=>Object.keys(e).every(k=>keys.includes(k));
    if((e.type==='draw'&&only(['type','amount','side'])&&(!e.side||e.side==='self')&&Number.isInteger(e.amount)&&e.amount>0)||
      (e.type==='drawToHandSize'&&only(['type','size'])&&Number.isInteger(e.size)&&e.size>0))return 'draw';
    const plain=e.type==='attachEnergyFromDiscard'&&e.amount===1&&['selfBench','selfActive'].includes(e.target)&&only(['type','target','amount','energyType','basicEnergy']);
    const legacy=e.type==='sm7Rule'&&e.rule==='sm12DiscardAttach'&&e.left===1&&e.benchOnly===true&&only(['type','rule','left','energyType','benchOnly','basicOnly','optional']);
    return (plain||legacy)&&TYPES.includes(e.energyType)?'acceleration':null;
  }
  function resourceEngineAbilities(c){
    if(!ordinaryLine(c)||!c.battleEnabled)return [];
    return (c.abilities||[]).filter(a=>a.type==='activated'&&a.oncePerTurn===true&&a.printedPowerType==='ability'&&!a.disabledByStatus&&
      Object.keys(a).every(k=>['name','text','type','printedPowerType','disabledByStatus','oncePerTurn','effect'].includes(k))).map(a=>a.effect).filter(engineEffectKind);
  }
  function engineProfile(state,actor,source,hand,deck,durable=false,abilities=resourceEngineAbilities(data.cardById(source.cardId))){
    const b=state.sides[actor];
    if(!abilities.length||effects.isFossilDitto(source)||source.snap99TransformCard||Number(source.neoDestinyPowerLockUntil||0)>=state.turnNumber||effects.isLocked(state,source,'ability')||effects.abilitiesSuppressed(state,actor,source,data.cardById))return {draw:0,acceleration:0};
    let draw=0,acceleration=0;
    for(const e of abilities){
      if(engineEffectKind(e)==='draw'){
        const n=Math.min(e.type==='draw'?e.amount:Math.max(0,e.size-hand),Math.max(0,(b.handLimit??8)-hand),Math.max(0,deck));
        if(n>0&&n<deck)draw=Math.max(draw,Math.min(35,10+n*5));
        // A temporarily full hand does not make a repeatable engine worthless.
        // Give only a small residual value, and never assume future draws.
        else if(durable&&n===0&&deck>=3)draw=Math.max(draw,10);
        continue;
      }
      const t=e.energyType;
      if(!effects.effectOperationAllowed({state,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'}))continue;
      if(!(Number(b.energyDiscard?.[t]||0)>0||b.discard.some(r=>{const d=data.cardById(r.cardId);return d?.basicEnergy&&(d.energyType||d.subtype)===t;})))continue;
      const board=durable?state:energyBoard(state),side=board.sides[actor];
      for(const p of (e.target==='selfActive'?[b.active]:b.bench)){
        // This is a team-development bonus, not another self-attack bonus.
        if(!p||p===source)continue;
        const before=printedAttackPotential(board,actor,p,true),preview={...p,energy:{...p.energy,[t]:Number(p.energy[t]||0)+1}};
        const after={...board,sides:{...board.sides,[actor]:{...side,active:p===b.active?preview:side.active,bench:side.bench.map(q=>q===p?preview:q)}}};
        const gain=printedAttackPotential(after,actor,preview,true)-before;
        if(gain>0)acceleration=Math.max(acceleration,Math.min(40,12+gain*0.6));
      }
    }
    return {draw,acceleration};
  }
  function engineOpportunity(state,actor,source,hand,deck){
    const e=engineProfile(state,actor,source,hand,deck);return Math.max(e.draw,e.acceleration);
  }
  // Retain a modest public value for engines at the search frontier. Credit
  // the strongest source in each category, not every duplicate or a promised
  // number of future activations. Used-this-turn is deliberately irrelevant.
  function publicResourceEngineValue(board,who,hand,deck){
    const b=board.sides[who];let draw=0,acceleration=0,reserveDraw=0,reserveAcceleration=0;
    for(const p of [b.active,...b.bench]){
      if(!p)continue;const abilities=resourceEngineAbilities(data.cardById(p.cardId));if(!abilities.length)continue;
      const e=engineProfile(board,who,p,hand,deck,true,abilities);
      draw=Math.max(draw,e.draw);acceleration=Math.max(acceleration,e.acceleration);
      if(p!==b.active){reserveDraw=Math.max(reserveDraw,e.draw);reserveAcceleration=Math.max(reserveAcceleration,e.acceleration);}
    }
    const value=(d,a)=>Math.min(12,d*0.4)+Math.min(16,a*0.4);
    const total=value(draw,acceleration);return {total,activeMarginal:total-value(reserveDraw,reserveAcceleration)};
  }
  function engineEvolutionBonus(state,actor,slot,c,hand,deck){
    if(!resourceEngineAbilities(c).length||!slot||!nextInLine(data.cardById(slot.cardId),c)||effects.isFossilDitto(slot)||slot.snap99TransformCard)return 0;
    const b=state.sides[actor],preview={...slot,cardId:c.id,stack:[...slot.stack,c.id],conditions:{}};
    const after={...state,sides:{...state.sides,[actor]:{...b,active:slot===b.active?preview:b.active,bench:b.bench.map(p=>p===slot?preview:p)}}};
    return Math.max(0,engineOpportunity(after,actor,preview,hand,deck)-engineOpportunity(state,actor,slot,hand,deck));
  }
  function evolutionOrder(state,actor,a,slot){
    const b=state.sides[actor],c=data.cardById(a.cardId),base=data.cardById(slot?.cardId);
    if(!slot||!nextInLine(base,c)||effects.isFossilDitto(slot)||slot.snap99TransformCard)return null;
    const board=energyBoard(state),after=energyBoard(state),side=after.sides[actor],preview={...slot,cardId:c.id,stack:[...slot.stack,c.id]};
    // Evolution clears Special Conditions; the preview reflects that for the
    // audited passive only. Other temporary effects remain engine-resolved.
    preview.conditions={};
    if(slot===b.active)side.active=preview;else side.bench=side.bench.map(p=>p===slot?preview:p);
    const progress=Math.max(0,evolutionRunway(after,actor,preview)-evolutionRunway(board,actor,slot));
    const protection=Math.max(0,transparencyValue(after,actor,preview)-transparencyValue(board,actor,slot));
    const gain=printedAttackPotential(after,actor,preview)-printedAttackPotential(board,actor,slot);
    const hp=effects.maxHp(after,actor,preview,data.cardById)-effects.maxHp(board,actor,slot,data.cardById);
    return Math.max(5,Math.min(160,(slot===b.active?53:40)+Math.max(-55,Math.min(80,gain*(slot===b.active?1.1:0.8)))+Math.max(-20,Math.min(30,hp*0.35))+(heldLine(b,c)>0?12:0)+progress*2+protection*2+engineEvolutionBonus(state,actor,slot,c,Math.max(0,b.hand.length-1),b.deck.length)));
  }
  // Use only the acting side's hand and public board. Never scan a sampled
  // deck for future evolution partners before an actual search choice.
  function basicSetupOrder(b,c){
    if(!ordinaryLine(c)||c.stage!=='Basic')return null;
    const same=lineSlots(b).filter(p=>data.cardById(p.cardId)?.name===c.name).length;
    return (b.bench.length===0?70:20)+Math.min(35,unservedLine(b,c)*35)-Math.min(12,same*6);
  }
  // A bounded sequencing hint: putting a new Basic onto the Bench can
  // unlock a held, unconditional typed discard-attachment Item that has no
  // matching recipient yet. Never inspect a deck for potential search hits.
  // The shared lock/filter checks and actual simulated actions remain authoritative.
  function benchAccelerationOrder(state,actor,c){
    const b=state.sides[actor];
    if(!ordinaryLine(c)||c.stage!=='Basic'||!c.battleEnabled||b.bench.length>=Number(b.benchLimit??3))return 0;
    const items=b.hand.map(r=>data.cardById(r.cardId)).filter(t=>{
      const e=t?.effect;
      return t?.kind==='trainer'&&t.battleEnabled&&t.trainerType==='Item'&&e?.type==='attachEnergyFromDiscard'&&e.target==='selfBench'&&e.amount===1&&TYPES.includes(e.energyType)&&
        Object.keys(e).every(k=>['type','target','amount','energyType','basicEnergy','filter'].includes(k))&&e.filter?.subtype===e.energyType&&Object.keys(e.filter).length===1&&effects.matchesFilter(c,e.filter);
    });
    if(!items.length||core.classicItemPlayLocked(state,actor)||!core.eternalZoneCanPlace(state,actor,c.id)||!effects.effectOperationAllowed({state,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'}))return 0;
    const types=[...new Map(items.map(t=>[t.effect.energyType,t.effect])).values()].filter(e=>
      !b.bench.some(p=>effects.matchesFilter(data.cardById(p.cardId),e.filter,p))&&
      (Number(b.energyDiscard?.[e.energyType]||0)>0||b.discard.some(r=>{const d=data.cardById(r.cardId);return d?.basicEnergy&&(d.energyType||d.subtype)===e.energyType;}))).map(e=>e.energyType);
    if(!types.length)return 0;
    const board=energyBoard(state),side=board.sides[actor],candidate=core.makePokemonSlot(c.id,b.turnCount,'planning-preview-bench'),used=new Set(b.bench.map(p=>p.benchSlot));
    candidate.benchSlot=Array.from({length:Number(b.benchLimit??3)},(_,i)=>i).find(i=>!used.has(i));
    side.bench=[...side.bench,candidate];
    // Recheck the same shared restrictions on the proposed public board;
    // the candidate itself could introduce a passive lock.
    const previewState={...state,sides:{...state.sides,[actor]:{...b,bench:side.bench}}};
    if(core.classicItemPlayLocked(previewState,actor)||!effects.effectOperationAllowed({state:previewState,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'}))return 0;
    const before=printedAttackPotential(board,actor,candidate,true);let best=0;
    for(const type of types){
      const next={...candidate,energy:{[type]:1}};side.bench[side.bench.length-1]=next;
      best=Math.max(best,printedAttackPotential(board,actor,next,true)-before);
      side.bench[side.bench.length-1]=candidate;
    }
    return Math.min(40,Math.max(0,best));
  }
  function searchPokemonOrder(state,actor,a){
    const pending=state.pendingChoice,b=state.sides[actor];
    if(state.phase!=='effectChoice'||pending?.kind!=='deckCard'||pending.side!==actor||pending.originSide!==actor||(pending.selectionSide&&pending.selectionSide!==actor)||pending.effect?.type!=='searchChosen'||(pending.effect.source||'deck')!=='deck'||!Number.isInteger(a.choiceDeckIndex))return null;
    const c=data.cardById(a.choiceCardId);if(!ordinaryLine(c))return null;
    // The choice itself reveals this candidate; no other deck identity or
    // order is read. Existing held copies cover corresponding board slots.
    const held=b.hand.filter(r=>data.cardById(r.cardId)?.name===c.name).length;
    if(c.stage==='Basic'){
      const same=lineSlots(b).filter(p=>data.cardById(p.cardId)?.name===c.name).length;
      return Math.max(5,(b.bench.length===0?45:25)+Math.min(35,Math.max(0,unservedLine(b,c)-held)*35)-Math.min(20,(same+held)*10))+(held===0?benchAccelerationOrder(state,actor,c):0);
    }
    const targets=lineSlots(b).filter(p=>nextInLine(data.cardById(p.cardId),c));
    const alternatives=b.hand.filter(r=>targets.some(p=>nextInLine(data.cardById(p.cardId),data.cardById(r.cardId)))).length;
    if(targets.length>alternatives){
      // Only a revealed candidate; search adds a card and evolution spends
      // it again. Respect deck depletion, and do not promise immediate use.
      const engine=Math.max(0,...targets.map(p=>engineEvolutionBonus(state,actor,p,c,b.hand.length,Math.max(0,b.deck.length-1))));
      const bridge=c.stage==='Stage 1'&&b.hand.some(r=>nextInLine(c,data.cardById(r.cardId)));
      return 95+(targets.includes(b.active)?10:0)+engine+(bridge?18:0);
    }
    if(targets.length)return 15;
    // An evolution for a held pre-evolution is a useful future option, but
    // never preferred to a currently uncovered board evolution.
    return held===0&&b.hand.some(r=>nextInLine(data.cardById(r.cardId),c))?50:8;
  }
  // Only a legal own-deck search candidate is scored. The live caller passes
  // the actual menu; the sandbox passes its hypothetical menu. Never read a
  // different deck index or the identities of the opposing hand or deck.
  function acquisitionChoicePriority(state,actor,a){
    const q=state.pendingChoice,b=state.sides[actor],e=q?.effect;
    if(state.format!=='classic'||state.phase!=='effectChoice'||state.choiceSide!==actor||q?.special||q?.kind!=='deckCard'||q.side!==actor||q.originSide!==actor||(q.selectionSide&&q.selectionSide!==actor)||e?.type!=='searchChosen'||(e.source||'deck')!=='deck'||!Number.isInteger(a.choiceDeckIndex)||a.choiceSkip||a.type!=='effectChoice')return null;
    // Preserve exotic source-selection, distinct-name/type and other special
    // searches on their existing policy. Ordinary multi-card searches re-rank
    // after every selection, using the newly acquired card in hand.
    if(Object.keys(e).some(k=>!['type','source','amount','remaining','filter','optional'].includes(k)))return null;
    const c=data.cardById(a.choiceCardId);if(!c||!c.battleEnabled)return null;
    if(ordinaryLine(c)){
      const priority=searchPokemonOrder(state,actor,a);
      return c.stage==='Basic'&&b.bench.length>=Number(b.benchLimit??3)?Math.min(18,priority):priority;
    }
    if(c.kind!=='trainer')return null;
    const eff=c.effect,copies=b.hand.filter(r=>data.cardById(r.cardId)?.name===c.name).length;
    // Unrecognised Trainers keep neutral value. Do not guess at complex costs,
    // random effects or whether a future turn makes a locked Item playable.
    if(!eff||c.trainerType!=='Item')return null;
    const only=(obj,ks)=>Object.keys(obj).every(k=>ks.includes(k));
    if(eff.type==='draw'&&only(eff,['type','side','amount'])&&(!eff.side||eff.side==='self')&&Number.isInteger(eff.amount)&&eff.amount>0){
      if(core.classicItemPlayLocked(state,actor))return 12;
      const deck=Math.max(0,b.deck.length-1),gain=Math.min(eff.amount,deck,Math.max(0,(b.handLimit??8)-b.hand.length));
      if(!gain)return 5;
      return Math.max(12,(b.hand.length<=1?58:b.hand.length<=3?42:22)+Math.min(10,gain*5)-copies*16-(deck<=2&&b.hand.length>=3?18:0));
    }
    if(eff.type==='heal'&&eff.target==='selfPokemon'&&only(eff,['type','target','amount'])&&Number.isInteger(eff.amount)&&eff.amount>0){
      if(core.classicItemPlayLocked(state,actor))return 12;
      const board=energyBoard(state);
      const best=Math.max(0,...lineSlots(b).filter(p=>!effects.healingIsBlocked(board,p,data.cardById)).map(p=>Math.min(effects.legendaryHealAmount(board,p,data.cardById,eff.amount),p.damage||0)));
      return best?Math.max(12,25+Math.min(30,best)-copies*15):8;
    }
    return null;
  }
  // Risk-aware switch ordering uses only the public board. The live resolver
  // still decides payment, triggers, KO resolution and subsequent legality.
  function publicSwitchOrder(state,actor,a,incoming){
    const b=state.sides[actor],foe=actor==='player'?'opponent':'player',outgoing=b.active;
    if(!incoming||a.type==='retreat'&&!outgoing||a.type==='promote'&&outgoing)return null;
    const board=energyBoard(state);
    const physical=p=>effects.totalEnergy(p.energy||{})+(p.specialEnergy||[]).length;
    const profile=(field,p)=>{
      if(!p)return {potential:0,damage:0,hp:0,exposure:0};
      const target=field.sides[foe].active,hp=Math.max(0,effects.maxHp(field,actor,p,data.cardById)-p.damage),threat=directPublicDamage(field,foe,target,p);
      const prizes=Math.min(field.sides[foe].prizes.length,data.CLASSIC.prizeValue(data.cardById(p.cardId)));
      return {potential:printedAttackPotential(field,actor,p),damage:directPublicDamage(field,actor,p,target),hp,
        exposure:hp>0&&threat>=hp?25+prizes*18+Math.min(6,physical(p))*6+publicResourceEngineValue(field,actor,b.hand.length,b.deck.length).activeMarginal+(printedMatchPoint(field,actor,p)?48:0):0};
    };
    const before=profile(board,outgoing),after=clone(board),side=after.sides[actor],index=side.bench.findIndex(p=>p.uid===incoming.uid);
    if(index<0)return null;
    let paidCards=0;
    if(a.type==='retreat'){
      // Converted Basic payment records and exceptional switch triggers are
      // left to full simulation. Never guess which conversion gets consumed.
      if(SIDES.some(w=>(board.sides[w].neoEnergyConversions||[]).some(r=>r.targetUid===outgoing.uid)))return null;
      const payment=core.retreatPaymentPreview(board,actor);if(!payment)return null;
      const leaving=side.active;
      for(const r of payment.basic){leaving.energy[r.type]=Math.max(0,Number(leaving.energy[r.type]||0)-r.count);paidCards+=r.count;}
      const spent=new Set(payment.special.map(r=>r.uid));leaving.specialEnergy=leaving.specialEnergy.filter(r=>!spent.has(r.uid));paidCards+=spent.size;
      if(payment.balloon){if(leaving.tool?.cardId===payment.balloon)leaving.tool=leaving.extraTools.shift()||null;else{const i=leaving.extraTools.findIndex(r=>r.cardId===payment.balloon);if(i>=0)leaving.extraTools.splice(i,1);}paidCards++;}
      leaving.benchSlot=incoming.benchSlot;effects.clearTemporaryEffects(after,leaving);side.active=side.bench[index];side.bench[index]=leaving;
    }else side.active=side.bench.splice(index,1)[0];
    side.active.benchSlot=null;side.active.movedToActiveTurn=after.turnNumber;
    const trap=after.sides[foe].active?.retreatRetaliation;
    const retreatDamage=a.type==='retreat'&&trap&&(trap.expiresTurn===null||after.turnNumber<=trap.expiresTurn)?trap.amount:0;
    if(retreatDamage)side.active.damage+=retreatDamage;
    const next=profile(after,side.active);
    // Threat is a current-board estimate, not a promise about the next turn.
    // Penalise exposing a prepared or multi-Prize Pokémon, reward readiness,
    // and count actual cards paid rather than the nominal retreat cost.
    if(a.type==='promote')return 30+next.potential*0.55+next.damage*0.55+Math.min(150,next.hp)*0.2-next.exposure;
    return 20+(next.potential-before.potential)*0.55+(next.damage-before.damage)*0.5+Math.max(-20,Math.min(20,(next.hp-before.hp)*0.15))+before.exposure-next.exposure-paidCards*10-Math.min(100,retreatDamage*0.5)-(retreatDamage&&next.hp===0?120:0);
  }
  // Coordinate one currently legal manual Basic attachment with a separate,
  // audited same-type Bench-only discard attachment. Do not presume a future
  // draw, activation, or recipient that the current menu cannot support.
  function coordinatedBasicOrder(state,actor,a,t,gain,legal,context){
    const b=state.sides[actor];
    if(gain<=0||!b.bench.length||!legal.length||!TYPES.includes(t))return 0;
    const sameManual=x=>x.type===a.type&&(a.type==='attach'||x.cardId===a.cardId&&x.handIndex===a.handIndex);
    const manualBench=new Set(legal.filter(x=>sameManual(x)&&x.target==='bench').map(x=>x.benchIndex));
    if(!manualBench.size)return 0;
    // Zone and physical hand attachments have independent allowances. If a
    // second same-type manual source is already legal, do not claim scarcity.
    if(legal.some(x=>x.target==='active'&&x.type!==a.type&&
      (x.type==='attach'?b.energyType===t:x.type==='attachSpecial'&&data.cardById(x.cardId)?.basicEnergy&&(data.cardById(x.cardId).energyType||data.cardById(x.cardId).subtype)===t)))return 0;
    if(!(Number(b.energyDiscard?.[t]||0)>0||b.discard.some(r=>{const d=data.cardById(r.cardId);return d?.basicEnergy&&(d.energyType||d.subtype)===t;}))||
      !effects.effectOperationAllowed({state,side:actor,cardById:data.cardById},{kind:'takeDiscardEnergy'}))return 0;
    const recipients=new Set();
    for(const x of legal){
      if(x.type!=='trainer'&&x.type!=='ability')continue;
      const c=data.cardById(x.cardId);let e,index;
      if(x.type==='trainer'){
        e=c?.effect;index=x.effectBenchIndex??x.benchIndex;
        if(c?.trainerType!=='Item'||x.swsh4Substitution||x.effectSelection||x.choiceLabel||e?.type!=='attachEnergyFromDiscard'||e.target!=='selfBench'||e.amount!==1||e.energyType!==t||
          Object.keys(e).some(k=>!['type','target','amount','energyType','basicEnergy','filter'].includes(k))||e.filter?.subtype!==t||Object.keys(e.filter).length!==1||(x.effectTarget??x.target)!=='bench')continue;
      }else{
        const source=x.target==='active'?b.active:b.bench.find(p=>p.benchSlot===x.benchIndex);
        if(!source||source.cardId!==c?.id||x.choiceLabel||source.snap99TransformCard||effects.isFossilDitto(source))continue;
        e=c.abilities?.[x.abilityIndex]?.effect;
        if(!resourceEngineAbilities(c).includes(e)||e.energyType!==t)continue;
        if(e.type==='sm7Rule'){
          for(const p of b.bench)if(manualBench.has(p.benchSlot))recipients.add(p);
          continue;
        }
        if(e.target!=='selfBench'||x.effectTarget!=='bench')continue;
        index=x.effectBenchIndex;
      }
      const p=b.bench.find(p=>p.benchSlot===index);
      if(p&&manualBench.has(index)&&effects.matchesFilter(data.cardById(p.cardId),e.filter,p,context.board,data.cardById))recipients.add(p);
    }
    let best=0;
    for(const p of recipients){
      // Compare splitting the two sources with concentrating both on this
      // reserve. Only credit useful first acceleration, and never claim
      // that a second attachment on the reserve would be worthless.
      const before=context.potential(actor,p),board=context.board,side=board.sides[actor];
      const potential=n=>{const preview={...p,energy:{...p.energy,[t]:Number(p.energy[t]||0)+n}},after={...board,sides:{...board.sides,[actor]:{...side,bench:side.bench.map(q=>q===p?preview:q)}}};return printedAttackPotential(after,actor,preview,true);};
      const first=potential(1);if(first<=before)continue;
      const second=Math.max(0,potential(2)-first);
      best=Math.max(best,Math.min(35,first-before,Math.max(0,gain-second)));
    }
    return best;
  }
  // Fixed counter placement is not ordinary attack damage: no Weakness,
  // Resistance or damage-only prevention. Use the shared protection queries
  // and public board only; actual counters, KOs and Prize awards are simulated.
  function fixedCounterEffect(e){
    return e?.type==='placeDamageCounters'&&['opponentPokemon','opponentBench'].includes(e.target)&&
      Number.isInteger(e.amount)&&e.amount>0&&e.amount%10===0&&Object.keys(e).every(k=>['type','target','amount'].includes(k));
  }
  function counterTargetOrder(state,actor,source,target,amount,kind,orderContext){
    const foe=actor==='player'?'opponent':'player',b=state.sides[foe],context=orderContext(),board=context.board;
    const hp=context.hp(foe,target);if(hp<=0)return 0;
    const ctx={state:board,side:actor,foeSide:foe,attacker:source,defender:b.active,cardById:data.cardById,isAttack:kind==='attack',isAbility:kind==='ability'};
    if(effects.counterPlacementBlocked(ctx,target)||effects.protectedFromEffects(target,ctx)||
      ctx.isAttack&&(effects.attackEffectsPrevented(board,foe,target,source,data.cardById)||
        target.attackGuard||Number(target.neoDestinyPreventEffectsUntil||0)>=board.turnNumber))return 0;
    // Cap useful counters at remaining HP; favour actual Prize thresholds,
    // then preparing a future KO. Never score an already lethal target twice.
    let value=Math.min(120,hp,amount);
    if(amount>=hp){
      const prizes=Math.min(board.sides[actor].prizes.length,data.CLASSIC.prizeValue(data.cardById(target.cardId)));
      value+=180+45*prizes+(printedMatchPoint(board,foe,target)?150:0);
      // Only marginal value of the opposing audited engine; an identical
      // usable backup may make this particular engine redundant.
      if(resourceEngineAbilities(data.cardById(target.cardId)).length){
        const side=board.sides[foe],after={...board,sides:{...board.sides,[foe]:{...side,active:side.active===target?null:side.active,bench:side.bench.filter(p=>p!==target)}}};
        const before=publicResourceEngineValue(board,foe,b.hand.length,b.deck.length).total;
        value+=Math.max(0,before-publicResourceEngineValue(after,foe,b.hand.length,b.deck.length).total);
      }
    }else if(hp<=2*amount)value+=15;
    return value;
  }
  function counterAttackOrder(state,actor,a,source,attack,orderContext){
    const e=attack?.effect,b=state.sides[actor],foe=state.sides[actor==='player'?'opponent':'player'];
    if(!fixedCounterEffect(e)||source!==b.active||!source||source.cardId!==a.attackCardId||effects.isFossilDitto(source)||source.snap99TransformCard||
      source.conditions?.confusion||source.attackGate?.expiresTurn>=state.turnNumber)return null;
    const target=a.target==='opponentActive'&&e.target==='opponentPokemon'?foe.active:
      a.target==='opponentBench'?foe.bench.find(p=>p.benchSlot===a.benchIndex):null;
    if(!target)return null;
    // Keep the previous printed Active damage ordering for compound roots.
    return 1000+Math.min(500,Math.max(0,Number(attack.damage)||0))+counterTargetOrder(state,actor,source,target,e.amount,'attack',orderContext);
  }
  // Fixed ordinary Bench damage is separate from counter placement. Only
  // audited simple roots are ranked; all other attacks retain prior ordering.
  function benchDamageAttackOrder(state,actor,a,source,attack,orderContext){
    const e=attack?.effect,b=state.sides[actor],foe=actor==='player'?'opponent':'player',enemy=state.sides[foe];
    if(e?.type!=='benchDamage'||e.side!=='opponent'||!Number.isInteger(e.amount)||e.amount<=0||
      Object.keys(e).some(k=>!['type','side','amount','all'].includes(k))||!source||source!==b.active||source.cardId!==a.attackCardId||
      effects.isFossilDitto(source)||source.snap99TransformCard||source.conditions?.confusion||source.attackGate?.expiresTurn>=state.turnNumber)return null;
    const targets=e.all?enemy.bench:a.target==='opponentBench'?enemy.bench.filter(p=>p.benchSlot===a.benchIndex):[];
    if(!targets.length)return null;
    const context=orderContext(),board=context.board,ctx={state:board,side:actor,foeSide:foe,attacker:source,defender:enemy.active,cardById:data.cardById,isAttack:true};
    // The main Active hit can suppress secondary effects. Be conservative
    // about guards; don't promise a secondary KO from an uncertain root.
    if(enemy.active&&(enemy.active.attackGuard||effects.attackEffectsPrevented(board,foe,enemy.active,source,data.cardById)))return null;
    let value=0,prizes=0;const knocked=[];
    for(const target of targets){
      const hp=context.hp(foe,target);if(hp<=0)continue;
      const n=effects.fixedBenchDamagePreview(e,ctx,target);if(!(n>0))continue;
      value+=Math.min(120,hp,n);
      if(n>=hp){knocked.push(target);prizes+=data.CLASSIC.prizeValue(data.cardById(target.cardId));}
      else if(hp<=2*n)value+=15;
    }
    // Count the primary hit too: a PlusPower-assisted Active KO is not
    // merely a Bench snipe. Combine printed Prize values before checking
    // match point; the real engine still resolves prevention and prizes.
    const mainDamage=publicMatchupDamage(board,actor,source,enemy.active,attack)??Math.max(0,Number(attack.damage)||0);
    const mainHp=enemy.active?context.hp(foe,enemy.active):0,mainKo=mainHp>0&&mainDamage>=mainHp;
    const mainPrizes=mainKo?data.CLASSIC.prizeValue(data.cardById(enemy.active.cardId)):0;
    const remaining=b.prizes.length;
    if(knocked.length){
      value+=180*Math.min(3,knocked.length)+45*Math.min(remaining,prizes);
      // Evaluate removal jointly, so two identical engines knocked out at
      // once are not each treated as having a surviving redundant copy.
      if(knocked.some(p=>resourceEngineAbilities(data.cardById(p.cardId)).length)){
        const side=board.sides[foe],after={...board,sides:{...board.sides,[foe]:{...side,bench:side.bench.filter(p=>!knocked.includes(p))}}};
        value+=Math.max(0,publicResourceEngineValue(board,foe,enemy.hand.length,enemy.deck.length).total-publicResourceEngineValue(after,foe,enemy.hand.length,enemy.deck.length).total);
      }
    }
    return 1000+Math.min(500,mainDamage)+(mainKo?250:0)+Math.min(850,value)+(remaining>0&&prizes+mainPrizes>=remaining?150:0);
  }
  // Free counter pools allow the same recipient repeatedly. Rank each legal
  // first choice by the best bounded allocation of the entire remaining pool,
  // not just the next ten damage. This is an ordering hint, not an engine
  // transition: every actual counter, protection check and KO is simulated.
  function freeCounterChoiceOrder(state,actor,a,legal,orderContext){
    const q=state.pendingChoice,e=q?.effect,b=state.sides[actor],foe=actor==='player'?'opponent':'player',enemy=state.sides[foe];
    if(state.phase!=='effectChoice'||q?.kind!=='pokemon'||q.side!==actor||q.originSide!==actor||q.selectionSide!==foe||q.resume!=='attack'||!q.isAttack||q.trainerRef||q.discardContinuation||q.afterEffects?.length||q.optional||q.filter||q.excludeUids?.length||q.allowedUids||q.includeActive!==true||
      e?.type!=='distributeDiscardCounters'||e.amount!==10||!Number.isInteger(e.remaining)||e.remaining<1||e.remaining>32||Object.keys(e).some(k=>!['type','amount','remaining','sm9CounterPlacement'].includes(k)))return null;
    const source=b.active;
    if(!source||source.uid!==q.sourceUid||effects.isFossilDitto(source)||source.snap99TransformCard||!data.cardById(source.cardId)?.attacks?.some(x=>x.effect?.type===e.type&&x.effect.amount===e.amount&&Object.keys(x.effect).every(k=>['type','amount','remaining'].includes(k))&&(x.effect.remaining===undefined||x.effect.remaining>=e.remaining)))return null;
    if(!legal.length||legal.length>9||legal.some(x=>x.type!=='effectChoice'||x.choiceSkip))return null;
    const targetFor=x=>x.choiceTarget==='active'?enemy.active:x.choiceTarget==='bench'?enemy.bench.find(p=>p.benchSlot===x.choiceBenchIndex):null;
    const target=targetFor(a);if(!target||target.cardId!==a.choiceCardId)return null;
    const context=orderContext();
    if(!context.freeCounterScores){
      const pool=e.remaining,limit=b.prizes.length,entries=[];let pendingPrizes=0;
      for(const x of legal){
        const p=targetFor(x);if(!p||p.cardId!==x.choiceCardId||entries.some(z=>z.p===p))return null;
        const hp=context.hp(foe,p),prizes=Math.min(limit,data.CLASSIC.prizeValue(data.cardById(p.cardId))),hits=Math.ceil(hp/e.amount);
        if(!hp)pendingPrizes=Math.min(limit,pendingPrizes+prizes);
        // The same shared protection queries as fixed counter ordering. A
        // blocked or already lethal target cannot usefully consume a counter.
        const max=hp&&counterTargetOrder(state,actor,source,p,e.amount,'attack',orderContext)>0?Math.min(pool,hits):0;
        const options=[{n:0,v:0,prizes:0}];
        for(let n=1;n<=max;n++){
          const ko=n===hits,amount=n*e.amount;
          // Keep the existing capped damage and KO weights, but award the
          // match-point bonus only once for the entire allocation below.
          const v=ko?counterTargetOrder(state,actor,source,p,amount,'attack',orderContext)-(printedMatchPoint(context.board,foe,p)?150:0):Math.min(120,hp,amount)+(hp<=2*amount?15:0);
          options.push({n,v,prizes:ko?prizes:0});
        }
        entries.push({p,hits,options});
      }
      const scores=new Map(),stride=limit+1;
      for(const first of entries){
        if(first.options.length<2){scores.set(first.p,25);continue;}
        // DP over used counters and capped printed Prizes. Requiring at
        // least one counter on the first recipient yields its best complete
        // allocation. Unusable leftovers may be mandatory but add no value.
        let dp=new Map([[pendingPrizes,0]]);
        for(const entry of entries){
          const next=new Map();
          for(const [key,value] of dp){const used=Math.floor(key/stride),taken=key%stride;
            for(const opt of entry.options){if((entry===first&&!opt.n)||used+opt.n>pool)continue;
              const k=(used+opt.n)*stride+Math.min(limit,taken+opt.prizes),v=value+opt.v;
              if(v>(next.get(k)??-Infinity))next.set(k,v);
            }
          }
          dp=next;
        }
        let best=0;for(const [key,v] of dp)best=Math.max(best,v+(limit>0&&pendingPrizes<limit&&key%stride===limit?5000:0));
        // Equal complete allocations prefer the recipient closest to KO.
        scores.set(first.p,25+best+1/Math.max(1,first.hits));
      }
      context.freeCounterScores=scores;
    }
    return context.freeCounterScores.get(target)??null;
  }
  // Distinct ordinary damage recipients: compare the complete remaining
  // selection, including already lethal Pokemon awaiting KO resolution.
  // At most nine recipients (512 subsets); no extra engine transitions.
  function multiDamageChoiceOrder(state,actor,a,legal,orderContext){
    const q=state.pendingChoice,e=q?.effect,b=state.sides[actor],foe=actor==='player'?'opponent':'player',enemy=state.sides[foe];
    if(state.phase!=='effectChoice'||q?.kind!=='pokemon'||q.side!==actor||q.originSide!==actor||q.selectionSide!==foe||q.resume!=='attack'||!q.isAttack||q.trainerRef||q.discardContinuation||q.afterEffects?.length||q.filter||q.allowedUids||
      e?.type!=='multiTargetDamage'||!['opponentPokemon','opponentBench'].includes(e.target)||q.includeActive!==(e.target==='opponentPokemon')||!!q.optional!==!!e.upTo||
      !Number.isInteger(e.amount)||e.amount<=0||!Number.isInteger(e.count)||e.count<1||e.count>9||!Number.isInteger(e.remaining)||e.remaining<1||e.remaining>e.count||
      Object.keys(e).some(k=>!['type','target','amount','count','upTo','ignoreWeaknessResistance','ignoreTargetEffects','remaining','chosenUids'].includes(k)))return null;
    const chosen=e.chosenUids||[],exclude=q.excludeUids||[];
    if(!Array.isArray(chosen)||!Array.isArray(exclude)||chosen.length!==e.count-e.remaining||new Set(chosen).size!==chosen.length||exclude.length!==chosen.length||chosen.some(uid=>!exclude.includes(uid)))return null;
    const source=b.active,descriptor=Object.fromEntries(Object.entries(e).filter(([k])=>!['remaining','chosenUids'].includes(k)));
    if(!source||source.uid!==q.sourceUid||effects.isFossilDitto(source)||source.snap99TransformCard||!data.cardById(source.cardId)?.attacks?.some(x=>x.effect?.type===e.type&&Object.keys(x.effect).length===Object.keys(descriptor).length&&Object.entries(descriptor).every(([k,v])=>x.effect[k]===v)))return null;
    if(!legal.length||legal.length>10||legal.some(x=>x.type!=='effectChoice'||x.choiceSkip&&!q.optional))return null;
    const targetFor=x=>x.choiceTarget==='active'?enemy.active:x.choiceTarget==='bench'?enemy.bench.find(p=>p.benchSlot===x.choiceBenchIndex):null;
    const target=targetFor(a);if(!a.choiceSkip&&(!target||target.cardId!==a.choiceCardId||chosen.includes(target.uid)))return null;
    const context=orderContext();
    if(!context.multiDamageScores){
      const board=context.board,ctx={state:board,side:actor,foeSide:foe,attacker:source,defender:enemy.active,cardById:data.cardById,isAttack:true};
      const limit=b.prizes.length,entries=[],pending=[enemy.active,...enemy.bench].filter(p=>p&&context.hp(foe,p)<=0);
      const prize=p=>data.CLASSIC.prizeValue(data.cardById(p.cardId)),pendingPrizes=pending.reduce((n,p)=>n+prize(p),0);
      for(const x of legal){if(x.choiceSkip)continue;const p=targetFor(x);
        if(!p||p.cardId!==x.choiceCardId||chosen.includes(p.uid)||entries.some(z=>z.p===p)||e.target==='opponentBench'&&p===enemy.active)return null;
        const hp=context.hp(foe,p),n=hp>0?effects.fixedMultiTargetDamagePreview(descriptor,ctx,p):0;
        // A single unknown defense can alter the best complete allocation.
        if(n===null)return null;
        const ko=hp>0&&n>=hp,v=n>0?Math.min(120,hp,n)+(ko?180+45*Math.min(limit,prize(p)):hp<=2*n?15:0):0;
        entries.push({p,ko,v});
      }
      if(!entries.length||entries.length>9)return null;
      const scores=new Map(entries.map(x=>[x.p,25])),engineCache=new Map();
      const engineValue=knocked=>{
        if(!knocked.some(p=>resourceEngineAbilities(data.cardById(p.cardId)).length))return 0;
        const key=knocked.map(p=>p.uid).join('|');if(engineCache.has(key))return engineCache.get(key);
        const side=board.sides[foe],after={...board,sides:{...board.sides,[foe]:{...side,active:knocked.includes(side.active)?null:side.active,bench:side.bench.filter(p=>!knocked.includes(p))}}};
        const v=Math.max(0,publicResourceEngineValue(board,foe,enemy.hand.length,enemy.deck.length).total-publicResourceEngineValue(after,foe,enemy.hand.length,enemy.deck.length).total);
        engineCache.set(key,v);return v;
      };
      for(let mask=1;mask<(1<<entries.length);mask++){
        const picked=entries.filter((x,i)=>mask&(1<<i));if(picked.length>e.remaining||picked.some(x=>!x.v))continue;
        const knocked=picked.filter(x=>x.ko).map(x=>x.p),taken=pendingPrizes+knocked.reduce((n,p)=>n+prize(p),0);
        // Subtract the already-counted Prize contribution above, then cap
        // the aggregate printed Prize estimate. Award match point once.
        const v=picked.reduce((n,x)=>n+x.v-(x.ko?45*Math.min(limit,prize(x.p)):0),0)+45*Math.min(Math.max(0,limit-pendingPrizes),taken-pendingPrizes)+
          (limit>0&&pendingPrizes<limit&&taken>=limit?5000:0)+Math.max(0,engineValue([...pending,...knocked])-engineValue(pending));
        for(const x of picked)scores.set(x.p,Math.max(scores.get(x.p),25+v+x.v/10000));
      }
      context.multiDamageScores=scores;
    }
    return a.choiceSkip?26:context.multiDamageScores.get(target)??null;
  }
  function counterChoiceOrder(state,actor,a,orderContext){
    const q=state.pendingChoice,e=q?.effect,b=state.sides[actor],foe=actor==='player'?'opponent':'player';
    if(state.phase!=='effectChoice'||q?.kind!=='pokemon'||q.side!==actor||q.originSide!==actor||q.selectionSide!==foe||q.trainerRef||q.discardContinuation||q.afterEffects?.length)return null;
    const source=[b.active,...b.bench].find(p=>p?.uid===q.sourceUid);
    if(!source||effects.isFossilDitto(source)||source.snap99TransformCard)return null;
    const multi=e?.type==='multiTargetDamage'&&e.countersOnly===true&&e.target==='opponentPokemon'&&Number.isInteger(e.amount)&&e.amount>0&&e.amount%10===0&&
      Number.isInteger(e.count)&&e.count>0&&Number.isInteger(e.remaining)&&e.remaining>0&&e.remaining<=e.count&&Array.isArray(e.chosenUids)&&
      Object.keys(e).every(k=>['type','target','amount','count','countersOnly','optionalFirst','remaining','chosenUids'].includes(k));
    // The audited evolution Ability uses distinct recipients. Match its
    // printed descriptor, rather than assigning a value to arbitrary choices.
    if(!multi||!data.cardById(source.cardId)?.abilities?.some(x=>x.type==='triggered'&&x.event==='evolved'&&x.effect?.type==='multiTargetDamage'&&x.effect.countersOnly===true&&x.effect.target===e.target&&x.effect.amount===e.amount&&x.effect.count===e.count))return null;
    if(a.choiceSkip)return q.optional?26:null;
    const enemy=state.sides[foe],target=a.choiceTarget==='active'?enemy.active:a.choiceTarget==='bench'?enemy.bench.find(p=>p.benchSlot===a.choiceBenchIndex):null;
    if(!target||target.cardId!==a.choiceCardId||!q.allowedUids?.includes(target.uid)||e.chosenUids.includes(target.uid))return null;
    const kind=q.isAttack?'attack':q.isAbility||q.resume==='ability'?'ability':'other';
    return 25+counterTargetOrder(state,actor,source,target,e.amount,kind,orderContext);
  }
  // Tactical Trainer ordering is deliberately narrow: use the currently legal
  // acting-side menu and public board, never simulate a draw or assume that a
  // switch/boost must succeed. Full engine transitions decide outcomes.
  function tacticalTrainerOrder(state,actor,a,legal,orderContext){
    if(a.type!=='trainer'||a.effectSelection||a.swsh4Substitution||a.choiceLabel||state.turnNumber<=1)return null;
    const c=data.cardById(a.cardId),e=c?.effect,foe=actor==='player'?'opponent':'player';
    const plus=x=>{const t=data.cardById(x.cardId),m=t?.effect;return x.type==='trainer'&&t?.trainerType==='AttachedTrainer'&&t.name==='PlusPower'&&m?.type==='modifier'&&m.stat==='postWeaknessAttackDamage'&&m.amount===10&&m.scope==='self'&&m.duration==='whileInPlay'&&Object.keys(m).every(k=>['type','stat','amount','scope','duration'].includes(k));};
    const boost=plus(a),switching=c?.trainerType==='Item'&&['Gust of Wind','Switch'].includes(c.name)&&e?.type==='switch'&&Object.keys(e).every(k=>['type','side'].includes(k))&&e.side===(c.name==='Switch'?'self':'opponent');
    if(!boost&&!switching)return null;
    const context=orderContext(),board=context.board,own=board.sides[actor],enemy=board.sides[foe];
    if(!own.active||!enemy.active)return null;
    // Use actual root attacks for the unchanged Active, and only printed
    // audited attacks for the hypothetical switch. No copied/extra attacks.
    if(own.active.snap99TransformCard||effects.isFossilDitto(own.active))return null;
    const legalIndices=new Set(legal.filter(x=>x.type==='attack'&&!x.sourceUid&&(x.attackCardId||x.cardId)===own.active.cardId&&Number.isInteger(x.attackIndex)).map(x=>x.attackIndex));
    const legalAttack=legalIndices.size>0;
    const best=legalAttack?directPublicDamage(board,actor,own.active,enemy.active,undefined,legalIndices):0;
    const afterDamage=(field,unchanged=true)=>directPublicDamage(field,actor,field.sides[actor].active,field.sides[foe].active,undefined,unchanged?legalIndices:null);
    const oldHp=context.hp(foe,enemy.active),oldKo=oldHp>0&&best>=oldHp;
    const prize=p=>Math.min(own.prizes.length,data.CLASSIC.prizeValue(data.cardById(p.cardId)));
    const oldPrize=oldKo?prize(enemy.active):0;
    const addBoost=(field,n,cardId)=>{const p=field.sides[actor].active;p.temporaryTrainers=[...(p.temporaryTrainers||[]),...Array.from({length:n},(_,i)=>({uid:'planning-pluspower-'+i,cardId,ownerSide:actor,attachedTurn:field.turnNumber}))];};
    const countBoost=target=>{const picks=legal.filter(x=>plus(x)&&x.target===target.target&&x.benchIndex===target.benchIndex);return {count:Math.min(2,new Set(picks.map(x=>x.handIndex)).size),id:picks[0]?.cardId};};
    if(boost){
      if(a.target!=='active'||!legalAttack||!best||oldKo)return 8;
      const after=clone(board);addBoost(after,1,a.cardId);
      const next=afterDamage(after);
      if(next>=oldHp&&oldHp>0)return 160;
      // Two legal copies may together cross the threshold. Do not reward
      // spending one when even the bounded combination cannot reach it.
      const more=countBoost({target:'active'});
      if(more.count===2){addBoost(after,1,more.id);if(afterDamage(after)>=oldHp)return 125;}
      return next>best?30:8;
    }
    const targetSide=e.side==='self'?actor:foe,side=board.sides[targetSide],out=side.active;
    if(a.target!==(targetSide===actor?'bench':'opponentBench'))return null;
    const incoming=side.bench.find(p=>p.benchSlot===a.benchIndex);
    if(!incoming)return null;
    // Exceptional switch blockers and triggered Stadium entries are not
    // covered by a static switch preview; defer to the ordinary search.
    if(['neo3-17','neo3-22','neo3-27','SNAP99-115','bw8-104'].includes(out.cardId)||incoming.cardId==='SNAP99-149'||data.cardById(out.cardId)?.abilities?.some(x=>x.name==='Ninja Body')||['swsh3-170','SNAP99-waterfall','SNAP99-lava'].includes(board.stadium?.cardId))return null;
    if([out,incoming].some(p=>p.snap99TransformCard||effects.isFossilDitto(p)))return null;
    const after=clone(board),b=after.sides[targetSide],index=b.bench.findIndex(p=>p.uid===incoming.uid),leaving=b.active;
    leaving.benchSlot=incoming.benchSlot;b.active=b.bench[index];b.bench[index]=leaving;b.active.benchSlot=null;b.active.movedToActiveTurn=after.turnNumber;effects.clearTemporaryEffects(after,leaving);
    const source=after.sides[actor].active,defender=after.sides[foe].active;
    const hp=Math.max(0,effects.maxHp(after,foe,defender,data.cardById)-defender.damage);
    const next=afterDamage(after,targetSide===foe);
    const ko=hp>0&&next>=hp;
    if(ko&&prize(defender)>oldPrize)return 150+Math.min(3,prize(defender))*15;
    if(!ko&&next>0&&!oldKo&&hp>0){
      const available=countBoost(targetSide===actor?{target:'bench',benchIndex:a.benchIndex}:{target:'active'});
      if(available.count){addBoost(after,available.count,available.id);if(afterDamage(after,targetSide===foe)>=hp)return 130;}
    }
    if(targetSide===actor){
      const oldThreat=context.damage(foe,enemy.active,own.active),oldOwnHp=context.hp(actor,own.active),newOwnHp=Math.max(0,effects.maxHp(after,actor,source,data.cardById)-source.damage),newThreat=directPublicDamage(after,foe,defender,source);
      if(oldOwnHp>0&&oldThreat>=oldOwnHp&&newOwnHp>newThreat&&!oldKo)return 90+Math.min(35,next);
      if(!oldKo&&next>best)return 45+Math.min(60,next-best);
    }
    return 12;
  }
  function tacticalOrderScore(state,actor,a,riskAware=false,legal=[],orderContext=()=>attachmentOrderContext(state)){
    const b=state.sides[actor];if(!b)return 0;
    const bench=b.bench.find(p=>p.benchSlot===a.benchIndex),slot=a.target==='active'?b.active:bench;
    if(a.type==='endTurn')return 2000; // Preserve a cheap completed baseline.
    if(a.type==='attack'){
      const source=a.sourceUid?[b.active,...b.bench].find(p=>p?.uid===a.sourceUid):b.active;
      const attack=data.cardById(a.attackCardId||a.cardId||source?.cardId)?.attacks?.[a.attackIndex];
      if(riskAware){const counter=counterAttackOrder(state,actor,a,source,attack,orderContext);if(counter!==null)return counter;}
      if(riskAware){const spread=benchDamageAttackOrder(state,actor,a,source,attack,orderContext);if(spread!==null)return spread;}
      const board=attack?.effect||riskAware?energyBoard(state):null;
      const raw=publicAttackDamage(board,actor,source,attack);
      if(riskAware&&source&&source===b.active&&!source.conditions?.confusion&&!(source.attackGate?.expiresTurn>=board.turnNumber)){const foe=actor==='player'?'opponent':'player',target=board.sides[foe].active;
        const resource=publicAttackResourceCost(board,actor,source,attack);
        const damage=publicMatchupDamage(board,actor,source,target,attack,undefined,resource!==null);
        if(damage!==null){const hp=target?Math.max(0,effects.maxHp(board,foe,target,data.cardById)-target.damage):0;
          const ko=hp>0&&damage>=hp;
          let trade=0;
          const retaliation=activePublicRetaliation(board,actor,source,target,damage),sourceHp=Math.max(0,effects.maxHp(board,actor,source,data.cardById)-source.damage);
          const retaliatoryKo=sourceHp>0&&retaliation>=sourceHp;
          if(resource?.selfKo||retaliatoryKo){
            // Only deterministic recoil roots enter this estimate. A favorable
            // printed trade or match-point KO may justify losing our attacker;
            // never infer a terminal result here (actual awards can differ).
            const own=board.sides[actor],enemy=board.sides[foe];
            const given=Math.min(enemy.prizes.length,data.CLASSIC.prizeValue(data.cardById(source.cardId)));
            const taken=ko?Math.min(own.prizes.length,data.CLASSIC.prizeValue(data.cardById(target.cardId))):0;
            const ourFinish=ko&&(printedMatchPoint(board,foe,target)||!enemy.bench.length);
            const theirFinish=printedMatchPoint(board,actor,source)||!own.bench.length;
            trade=ko?30*(taken-given):0;
            if(ourFinish!==theirFinish)trade+=ourFinish?150:-150;
          }
          // A repeatable nonlethal hit crossing the two-hit threshold is
          // more useful than equal chip damage that needs another turn.
          // Keep this below an immediate KO and discount a possible escape.
          let twoHit=0;
          if(hp>0&&!ko&&2*damage>=hp&&!attack.gxAttack&&!attack.vstarPower&&!/\bGX\b/i.test(attack.name||'')&&repeatablePublicAttack(board,actor,source,target,attack)){
            const context=orderContext();
            if(context.damage(actor,source,target)<hp&&context.hp(actor,source)>context.damage(foe,target,source))twoHit=board.sides[foe].bench.length?10:20;
          }
          return 1000+Math.min(500,damage)+(ko?250:0)-(resource?.penalty||0)-Math.min(120,retaliation*0.5)-(retaliatoryKo&&!resource?.selfKo?(board.sides[actor].bench.length?80:120):0)+trade+twoHit;}}
      return 1000+Math.min(500,raw);
    }
    if(a.type==='attach'||a.type==='attachSpecial'){
      const c=a.type==='attachSpecial'?data.cardById(a.cardId):null;
      const t=a.type==='attach'?b.energyType:c?.basicEnergy?(c.energyType||c.subtype):null;
      if(!slot||(!TYPES.includes(t)&&!c?.specialEnergy))return 15;
      const context=riskAware?orderContext():null,board=context?context.board:energyBoard(state),after=energyBoard(state),old=after.sides[actor];
      // Replace only the recipient in a detached board so continuous effects
      // (e.g. Luminous Energy, multipliers) see the proposed physical card.
      const preview={...slot,energy:{...slot.energy},specialEnergy:[...slot.specialEnergy]};
      if(t&&TYPES.includes(t))preview.energy[t]=(preview.energy[t]||0)+1;
      else preview.specialEnergy.push({uid:'planning-preview-energy',cardId:c.id});
      if(slot===b.active)old.active=preview;else old.bench=old.bench.map(p=>p===slot?preview:p);
      const gain=printedAttackPotential(after,actor,preview,riskAware)-(context?context.potential(actor,slot):printedAttackPotential(board,actor,slot,false));
      const hp=context?context.hp(actor,slot):remainingPrintedHp(slot);let weight=slot===b.active?2:1.25;
      const foe=state.sides[actor==='player'?'opponent':'player']?.active;
      // Preserve immediate counter-KOs and last-Pokémon survival priorities.
      // A vulnerable Active with a backup receives a modest ordering discount,
      // not a ban; effects, modifiers, future attachments and switches may
      // change the actual result, which remains evaluated by the engine.
      const enemy=actor==='player'?'opponent':'player';
      if(riskAware&&slot===b.active&&b.bench.length&&hp>0&&foe&&context.damage(enemy,foe,slot)>=hp){
        const counter=directPublicDamage(after,actor,preview,foe),enemyHp=Math.max(0,effects.maxHp(after,enemy,foe,data.cardById)-foe.damage);
        if(!enemyHp||counter<enemyHp)weight=0.5;
      }
      const trap=slot.energyAttachStatusTrap,trapOpen=riskAware&&slot===b.active&&trap?.expiresTurn===state.turnNumber&&(a.type==='attachSpecial'||trap.neo3TriggeredPoison);
      const trapDamage=trapOpen&&!effects.metalGogglesActive(board,actor,slot,data.cardById)?Number(trap.damageCounters||0):0;
      const trapPenalty=trapDamage?Math.min(100,trapDamage*0.5)+(trapDamage>=hp?120:0):trapOpen&&trap.status&&!effects.statusIsPrevented(board,slot,data.cardById,trap.status)?15:0;
      const saturation=riskAware&&t&&gain<=0&&!investmentTeam(board,actor)?Math.max(0,surplusEnergy(after,actor,preview,core.effectiveEnergy(after,actor,preview),false)-surplusEnergy(board,actor,slot,core.effectiveEnergy(board,actor,slot),false)):0;
      return 10-trapPenalty-12*saturation+Math.max(0,gain)*weight+Math.min(5,hp/40)+(riskAware&&slot!==b.active?reserveAttachmentBonus(context,after,actor,slot,preview):0)+(riskAware&&slot===b.active&&weight===2&&TYPES.includes(t)?coordinatedBasicOrder(state,actor,a,t,gain,legal,context):0);
    }
    if(riskAware&&a.type==='bw10DiscardAbility'){
      const fossil={'bw10-3':'bw10-87','bw10-27':'bw10-79','bw10-53':'bw10-82'}[a.cardId];
      // The matching BW10 Item examines the bottom seven. Do not inspect
      // their contents to rank the return: an exact legal Item and free
      // Bench slot suffice. The actual resolver decides the outcome.
      if(fossil&&b.bench.length<Number(b.benchLimit||3)&&legal.some(x=>x.type==='trainer'&&x.cardId===fossil))return 85;
    }
    if(riskAware&&(a.type==='legendBench'||a.type==='vUnionBench'))return 90;
    if(a.type==='evolve')return (riskAware?evolutionOrder(state,actor,a,slot):null)??(a.target==='active'?65:48);
    if(a.type==='bench'){const c=data.cardById(a.cardId),base=riskAware?basicSetupOrder(b,c):null;return base===null?(b.bench.length===0?70:20):base+benchAccelerationOrder(state,actor,c);}
    if(a.type==='effectChoice'&&riskAware)return freeCounterChoiceOrder(state,actor,a,legal,orderContext)??multiDamageChoiceOrder(state,actor,a,legal,orderContext)??counterChoiceOrder(state,actor,a,orderContext)??psychicEmbracePriority(state,actor,a,orderContext)??transferChargeChoicePriority(state,actor,a,orderContext)??legacyAccelerationChoiceOrder(state,actor,a,orderContext)??ownHandPaymentOrder(state,actor,a)??acquisitionChoicePriority(state,actor,a)??searchPokemonOrder(state,actor,a)??25;
    if(a.type==='trainer'||a.type==='ability'||a.type==='stadiumAction')return riskAware?(tacticalTrainerOrder(state,actor,a,legal,orderContext)??publicDrawOrder(state,actor,a,legal,orderContext)??(()=>{const v=psychicEmbracePriority(state,actor,a,orderContext);return v===null?null:v>0?35+v:1;})()??publicRecoveryOrder(state,actor,a,orderContext)??40):40;
    if(a.type==='retreat'&&bench){const strategic=riskAware?publicSwitchOrder(state,actor,a,bench):null;if(strategic!==null)return strategic;const board=energyBoard(state);return 20+Math.max(0,printedAttackPotential(board,actor,bench)-printedAttackPotential(board,actor,b.active));}
    if(a.type==='promote'&&bench)return (riskAware?publicSwitchOrder(state,actor,a,bench):null)??(30+printedAttackPotential(energyBoard(state),actor,bench));
    return 25;
  }
  // Internal canonical menu projection. The public options() API continues
  // returning detached copies; no mutable map or raw engine action is exposed.
  const indexedMenus=new WeakMap();
  const canonicalAction=x=>x&&typeof x==='object'?(Array.isArray(x)?x.map(canonicalAction):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonicalAction(x[k])]))):x;
  const canonicalActionKey=a=>JSON.stringify(canonicalAction(a));
  function simulationSession(initial,observer,start,initialSteps,initialMemo,scoreCache=publicScoreCache(),transitionCache){
    // State belongs exclusively to the sandbox. Forks share a read-only
    // snapshot until stepping; all engine calls receive detached copies.
    let state=initial,steps=initialSteps,memo=initialMemo||{};
    function actor(){if(state.phase==='finished')return null;return state.phase==='effectChoice'?state.choiceSide:state.phase==='promote'?(state.promotionSide||state.activeSide):state.activeSide;}
    function menu(side){
      if(!memo.menu){const normalized=clone(state);memo.menu={state:normalized,actions:core.legalActions(normalized,side,true)};}
      return memo.menu;
    }
    function options(){const side=actor();return side?clone(menu(side).actions):[];}
    function indexedMenu(){
      if(memo.indexedMenu)return memo.indexedMenu;
      const m=new Map();
      // Preserve the old JSON-detached action semantics and ambiguity rule.
      for(const [i,a] of options().entries()){const k=canonicalActionKey(a);m.set(k,m.has(k)?null:{a,i});}
      return memo.indexedMenu=m;
    }
    // Forks of this exact snapshot share the estimates; step() replaces the
    // memo with the child's memo, including on a cached prefix transition.
    function orderContext(){return memo.attachmentOrder||(memo.attachmentOrder=attachmentOrderContext(state));}
    function step(index){
      if(steps>=256)fail('simulation action budget exhausted');const side=actor();if(!side)fail('finished simulation');
      // Reuse only an identical action on the identical sampled snapshot.
      // The caller still charges every logical expansion against its budget.
      const cached=transitionCache&&memo.transitions?.get(index);
      if(cached){state=cached.state;memo=cached.memo;steps++;transitionCache.hits++;return summary();}
      // legalActions performs continuous-rule reconciliation. Cache its
      // normalized snapshot AND its menu together, then copy the selected
      // action with that snapshot. structuredClone retains undefined fields and internal reference links
      // created by reconciliation. On older WebViews recompute as before.
      let next,action;
      if(typeof structuredClone==='function'){
        let normalized;try{normalized=menu(side);}catch(_){/* fall through to reconciliation */}
        if(normalized){
          if(!Number.isInteger(index)||index<0||index>=normalized.actions.length)fail('invalid legal action index');
          // Clone the selected action with its normalized state in ONE graph,
          // retaining aliases to state while avoiding all unused menu entries.
          try{const detached=structuredClone({state:normalized.state,action:normalized.actions[index]});next=detached.state;action=detached.action;core.prepareSimulationAction?.(next,side,action,normalized.actions,index);}catch(_){/* fall through to reconciliation */}
        }
      }
      if(!next){next=clone(state);const actions=core.legalActions(next,side);if(!Number.isInteger(index)||index<0||index>=actions.length)fail('invalid legal action index');action=actions[index];}
      core.applyAction(next,side,action);
      const childMemo={};
      // Keep early prefixes for recovery, never an entire search tree.
      // Stop inserting when full so late branches cannot evict root prefixes.
      if(transitionCache&&steps<3&&transitionCache.entries<64){
        (memo.transitions||(memo.transitions=new Map())).set(index,{state:next,memo:childMemo});
        transitionCache.entries++;
      }
      state=next;memo=childMemo;steps++;return summary();
    }
    function positionKey(){if(memo.position===undefined){const snapshot={...state};delete snapshot.log;memo.position=JSON.stringify(snapshot);}return memo.position;}
    function summary(){return {phase:state.phase,actor:actor(),turnNumber:state.turnNumber,completedTurns:state.turnNumber-start,steps,winner:state.winner||null};}
    function evaluate(viewer=observer,strategic=false){
      sideOf(viewer);if(state.phase==='finished')return freeze({score:state.winner===viewer?1000000:SIDES.includes(state.winner)?-1000000:0,terminal:true,approximate:false});
      if(state.phase!=='battle')fail('resolve pending choices before evaluation');
      return projectedScore(viewer,strategic);
    }
    function projectedScore(viewer,strategic=false){
      // Synthetic state can acquire ordinary effect bookkeeping after a step.
      // Project only the fields needed for the static score; this is not a
      // relaxation of observe() or materialization's strict live boundary.
      const key=viewer+':'+strategic;
      const scores=memo.scores||(memo.scores=new Map());
      if(scores.has(key))return scores.get(key);
      const board=energyBoard(state);for(const who of SIDES){const b=state.sides[who];board.sides[who].handCount=b.hand.length;board.sides[who].deckCount=b.deck.length;}
      const signature=JSON.stringify([viewer,strategic,board]);
      let score=scoreCache.get(signature);
      if(!score){
        score=scorePublicPosition({...board,viewer},strategic,board);
        if(scoreCache.size>=512)scoreCache.delete(scoreCache.keys().next().value);
        scoreCache.set(signature,score);
      }
      // The shared cache is public-only. Hand-sensitive scores are memoized
      // solely on this exact synthetic snapshot and fixed observer. In
      // particular a requested reverse perspective never reads that side's hand.
      if(strategic)score=withObserverHandQuality(score,viewer,observer,board,state.sides[observer].hand,state.sides[observer].deck.length);
      scores.set(key,score);return score;
    }
    // A KO may finish our attack but await the opponent's mandatory promotion
    // before the engine advances the turn. Value the immediate KO without
    // choosing their replacement. Other opponent choices remain unscored.
    function promotionBoundary(){
      if(state.phase!=='promote'||actor()===observer||state.activeSide!==observer||state.turnNumber!==start||state.pendingAfterPromotion!=='endTurn'||state.promotionQueue?.length||state.pendingPrizeClaims?.length)return null;
      return projectedScore(observer);
    }
    function replyPromotionPending(){
      return state.phase==='promote'&&actor()===observer&&state.activeSide!==observer&&state.turnNumber===start+1&&state.pendingAfterPromotion==='endTurn'&&!state.promotionQueue?.length&&!state.pendingPrizeClaims?.length;
    }
    // Generalized boundary for alternating search: a clean KO ending the
    // current turn, with the other side's mandatory promotion still pending.
    function turnPromotionBoundary(current,turn,strategic=false){
      if(state.phase!=='promote'||actor()===current||state.activeSide!==current||state.turnNumber!==start+turn||state.pendingAfterPromotion!=='endTurn'||state.promotionQueue?.length||state.pendingPrizeClaims?.length)return null;
      return projectedScore(observer,strategic);
    }
    function orderScore(a,riskAware=false){
      const calculate=()=>tacticalOrderScore(state,actor(),a,riskAware,riskAware&&(['ability','trainer','stadiumAction','attach','attachSpecial','bw10DiscardAbility'].includes(a.type)||a.type==='effectChoice'&&['distributeDiscardCounters','multiTargetDamage'].includes(state.pendingChoice?.effect?.type))?menu(actor()).actions:[],orderContext);
      // Four-turn, narrow recovery and fifth-turn extension can rank the
      // same retained opening snapshots again. Cache only scalar menu
      // selectors, on early prefixes, with the exact same immutable memo.
      // Complex payloads and baseline tiers keep the original path.
      if(!riskAware||steps>=3||!['attack','attach','attachSpecial','bench','evolve','trainer','ability','retreat','stadiumAction','promote','effectChoice'].includes(a?.type)||!Object.values(a).every(v=>v===undefined||v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v)))return calculate();
      const key=JSON.stringify(a),cache=memo.orderScores||(memo.orderScores=new Map());
      if(cache.has(key))return cache.get(key);
      const value=calculate();if(cache.size<48)cache.set(key,value);return value;
    }
    // Explicit diagnostic snapshot: only the synthetic battle, never live data.
    const session=Object.freeze({options,step,summary,evaluate,orderScore,scenarioSnapshot:()=>clone(state),promotionBoundary,replyPromotionPending,turnPromotionBoundary,positionKey,fork:()=>simulationSession(state,observer,start,steps,memo,scoreCache,transitionCache)});
    indexedMenus.set(session,indexedMenu);return session;
  }
  // Intern the exact serialized sampled positions within ONE seen-set scope.
  // No hashing, omitted fields or cross-stage identity reuse: Map compares the
  // entire original string. Encode each ordered world ID and its done bit in
  // an unambiguous decimal tuple, rather than joining several large JSONs.
  // The table dies with the stage; positionKey() itself is unchanged.
  function compactPositionKey(){
    const ids=new Map();
    return ws=>ws.map(w=>{
      const full=w.sim.positionKey();let id=ids.get(full);
      if(id===undefined){id=ids.size;ids.set(full,id);}
      return id*2+(w.done?1:0);
    }).join(',');
  }
  // Offline one-turn beam search on an explicitly sampled world. No opponent
  // decision is executed (even a mandatory promotion); stop at that boundary.
  // This is not yet a live policy: a deterministic hypothetical world can
  // produce optimistic continuations after unknown draws/coin outcomes.
  function planCurrentTurn(o,scenario,seed,config={}){
    keys(config,['beamWidth','maxActions','maxNodes'],'current-turn search config');
    const bounded=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail('invalid '+label);return n;};
    const width=bounded(config.beamWidth??6,1,16,'beam width'),depth=bounded(config.maxActions??8,1,24,'action depth'),budget=bounded(config.maxNodes??96,1,512,'node budget');
    const root=simulate(o,scenario,seed),initialScore=root.evaluate().score;
    const positionKey=sim=>sim.positionKey();
    // Including the synthetic RNG and choice progress prevents merging different
    // chance branches or incomplete multi-pick effects. No live UIDs are used.
    const seen=new Set([positionKey(root)]);let frontier=[{sim:root,path:[],score:initialScore}],best=null,expanded=0,duplicates=0,blocked=0,invalid=0,pruned=0,finished=0,boundaries=0;
    const better=(a,b)=>a.score>b.score||(a.score===b.score&&a.path.length<b.path.length);
    for(let level=0;level<depth&&frontier.length&&expanded<budget;level++){
      const next=[];
      for(const node of frontier){
        if(expanded>=budget)break;
        const here=node.sim.summary();if(here.actor!==o.viewer||here.completedTurns!==0)continue;
        let actions;try{actions=node.sim.options();}catch(e){invalid++;continue;}
        // Try terminating actions before optional setup so the search has a
        // complete baseline even when the branch budget is small.
        const order=actions.map((a,i)=>({a,i})).sort((x,y)=>priority(x.a)-priority(y.a)||x.i-y.i);
        for(const {a,i} of order){
          if(expanded>=budget)break;expanded++;
          try{
            const sim=node.sim.fork(),after=sim.step(i),path=[...node.path,{actor:here.actor,turn:here.turnNumber,action:a,index:i}];
            if(after.phase==='finished'||after.completedTurns>=1&&after.phase==='battle'){
              const candidate={path,score:sim.evaluate().score,summary:after};finished++;if(!best||better(candidate,best))best=candidate;continue;
            }
            if(after.actor!==o.viewer||after.completedTurns!==0){
              blocked++;const boundary=sim.promotionBoundary();if(boundary){const candidate={path,score:boundary.score,summary:after,boundary:'opponent-promotion'};boundaries++;if(!best||better(candidate,best))best=candidate;}continue;
            }
            const key=positionKey(sim);if(seen.has(key)){duplicates++;continue;}seen.add(key);
            // Pending choices are not positions we can evaluate yet. Keep
            // their last evaluated score until our mandatory picks resolve.
            const score=after.phase==='battle'?sim.evaluate().score:node.score;
            next.push({sim,path,score});
          }catch(e){invalid++;}
        }
      }
      next.sort((a,b)=>b.score-a.score||a.path.length-b.path.length);pruned+=Math.max(0,next.length-width);frontier=next.slice(0,width);
    }
    function priority(a){return a.type==='endTurn'?0:a.type==='attack'?1:2;}
    return freeze({status:best?(best.boundary?'boundary':'complete'):'no-complete-plan',viewer:o.viewer,horizon:1,initialScore,best:best?{...best,improvement:best.score-initialScore}:null,stats:{expanded,duplicates,blocked,invalid,pruned,finished,boundaries,nodeBudget:budget,beamWidth:width,maxActions:depth},approximate:true,offlineOnly:true});
  }
  // Construct independent scenario and resolution seeds from a caller-owned
  // stream. No access to the actual battle or live random state.
  function samplePlanningWorlds(o,prior,seed,count=4){
    if(!issued.has(o))fail('requires an issued observation');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    if(!Number.isInteger(count)||count<2||count>16)fail('world count must be 2–16');
    let x=seed>>>0;
    const next=()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return x>>>0;};
    const stratified=multipartPriorSets.get(prior?.opponentHypotheses);
    return freeze(Array.from({length:count},(_,i)=>({scenario:sampleScenario(o,stratified?{...prior,opponentHypotheses:[stratified[i%2][Math.floor(i/2)%stratified[i%2].length]]}:prior,next()),seed:next()})));
  }
  // Offline sample-average search. A single open-loop sequence must be legal
  // across every unfinished sample. Never choose a different continuation just
  // because we know a sampled future draw or coin result. Completed worlds are
  // retained in the denominator, including losses; unsupported worlds are not
  // silently dropped. Actual observation-dependent branching is future work.
  function planUncertainCurrentTurn(o,worlds,config={}){
    if(!issued.has(o))fail('requires an issued observation');
    keys(config,['beamWidth','maxActions','maxNodes'],'uncertain search config');
    const bounded=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail('invalid '+label);return n;};
    const width=bounded(config.beamWidth??6,1,16,'beam width'),depth=bounded(config.maxActions??8,1,24,'action depth'),budget=bounded(config.maxNodes??384,2,2048,'node budget');
    list(worlds);if(worlds.length<2||worlds.length>16||budget<worlds.length)fail('requires 2–16 worlds and a complete sample budget');
    const seeds=new Set();const roots=worlds.map(w=>{keys(w,['scenario','seed'],'uncertain world');if(seeds.has(w.seed))fail('duplicate world seed');seeds.add(w.seed);const sim=simulate(o,w.scenario,w.seed);return {sim,score:sim.evaluate().score,done:false};});
    // Canonical action object equality, not independent action-list indices.
    // Index remapping is local to the synthetic session only.
    const canonical=x=>x&&typeof x==='object'?(Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))):x;
    const actionKey=a=>JSON.stringify(canonical(a));
    const aggregate=ws=>{const scores=ws.map(w=>w.score),mean=scores.reduce((a,b)=>a+b,0)/scores.length;return {mean,min:Math.min(...scores),max:Math.max(...scores),wins:ws.filter(w=>w.done&&w.sim.summary().winner===o.viewer).length,losses:ws.filter(w=>w.done&&w.sim.summary().winner===(o.viewer==='player'?'opponent':'player')).length};};
    const initialScore=aggregate(roots).mean;
    const keyOf=compactPositionKey();
    const seen=new Set([keyOf(roots)]),rootReports=new Map();
    let frontier=[{ws:roots,path:[],...aggregate(roots)}],best=null,expanded=0,invalid=0,blocked=0,duplicates=0,pruned=0,finished=0,budgetCut=false;
    const better=(a,b)=>a.mean>b.mean||a.mean===b.mean&&(a.min>b.min||a.min===b.min&&a.path.length<b.path.length);
    const order=(a,b)=>b.mean-a.mean||b.min-a.min||a.path.length-b.path.length;
    const priority=a=>a.type==='endTurn'?0:a.type==='attack'?1:2;
    outer:for(let level=0;level<depth&&frontier.length;level++){
      const next=[];
      for(const node of frontier){
        const active=node.ws.filter(w=>!w.done);if(!active.length)continue;
        let menus;try{menus=active.map(w=>new Map(w.sim.options().map((a,i)=>[actionKey(a),{a,i}])));}catch(e){invalid++;continue;}
        const common=[...menus[0].entries()].filter(([k])=>menus.every(m=>m.has(k))).sort((a,b)=>priority(a[1].a)-priority(b[1].a)||a[0].localeCompare(b[0]));
        if(!common.length){blocked++;continue;}
        for(const [k,{a}] of common){
          if(expanded+active.length>budget){budgetCut=true;break;}
          let idx=0,failed=false,ws=[];
          for(const w of node.ws){
            if(w.done){ws.push(w);continue;}
            const pick=menus[idx++].get(k);expanded++;
            try{
              const sim=w.sim.fork(),after=sim.step(pick.i);
              if(after.phase==='finished'||after.completedTurns>=1&&after.phase==='battle'){ws.push({sim,score:sim.evaluate().score,done:true});continue;}
              if(after.actor!==o.viewer||after.completedTurns!==0){const boundary=sim.promotionBoundary();if(!boundary){blocked++;failed=true;break;}ws.push({sim,score:boundary.score,done:true});continue;}
              ws.push({sim,score:after.phase==='battle'?sim.evaluate().score:w.score,done:false});
            }catch(e){invalid++;failed=true;break;}
          }
          if(failed)continue; // never average over a selectively successful subset
          const candidate={ws,path:[...node.path,a],...aggregate(ws)};
          if(ws.every(w=>w.done)){
            finished++;const rootKey=actionKey(candidate.path[0]),prev=rootReports.get(rootKey);
            if(!prev||better(candidate,prev))rootReports.set(rootKey,candidate);
            if(!best||better(candidate,best))best=candidate;
            continue;
          }
          const key=keyOf(ws);if(seen.has(key)){duplicates++;continue;}seen.add(key);next.push(candidate);
        }
        if(budgetCut)break;
      }
      next.sort(order);pruned+=Math.max(0,next.length-width);frontier=next.slice(0,width);
      if(budgetCut)break outer;
    }
    // Do not export sampled card identities, future action indices, RNG, or
    // speculative logs. Only the common first action is a recommendation.
    const report=x=>({action:x.path[0],mean:x.mean,min:x.min,max:x.max,wins:x.wins,losses:x.losses,steps:x.path.length,samples:worlds.length,achievedTurns:Math.min(1,...x.ws.map(w=>w.sim.summary().completedTurns))});
    return freeze({status:best?'complete':'no-complete-plan',viewer:o.viewer,horizon:1,initialScore,best:best?{...report(best),improvement:best.mean-initialScore}:null,candidates:[...rootReports.values()].sort(order).map(report),stats:{expanded,invalid,blocked,duplicates,pruned,finished,budgetCut,nodeBudget:budget,beamWidth:width,maxActions:depth},approximate:true,offlineOnly:true});
  }
  // Offline two-turn adversarial beam search. First retain diverse complete
  // own-turn lines, then independently search the opponent's minimizing reply
  // to each. Actions are shared across unfinished worlds, not chosen using
  // hypothetical private knowledge. This is a conservative open-loop model,
  // not a full information-set game tree or a calibrated opponent policy.
  function planTwoTurns(o,worlds,config={}){
    if(!issued.has(o))fail('requires an issued observation');
    keys(config,['beamWidth','maxActions','maxNodes','maxLines'],'two-turn search config');
    const bounded=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail('invalid '+label);return n;};
    const width=bounded(config.beamWidth??5,1,16,'beam width'),depth=bounded(config.maxActions??8,1,24,'action depth'),budget=bounded(config.maxNodes??512,4,4096,'node budget'),lineLimit=bounded(config.maxLines??8,1,16,'own line limit');
    list(worlds);if(worlds.length<2||worlds.length>16||budget<2*worlds.length)fail('requires 2–16 worlds and a two-turn sample budget');
    const canonical=x=>x&&typeof x==='object'?(Array.isArray(x)?x.map(canonical):Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])]))):x;
    const key=a=>JSON.stringify(canonical(a)),enemy=o.viewer==='player'?'opponent':'player',seeds=new Set();
    const roots=worlds.map(w=>{keys(w,['scenario','seed'],'two-turn world');if(seeds.has(w.seed))fail('duplicate world seed');seeds.add(w.seed);const sim=simulate(o,w.scenario,w.seed);return {sim,score:sim.evaluate().score,done:false};});
    const aggregate=ws=>{const scores=ws.map(w=>w.score);return {mean:scores.reduce((a,b)=>a+b,0)/scores.length,min:Math.min(...scores),max:Math.max(...scores),wins:ws.filter(w=>w.sim.summary().winner===o.viewer).length,losses:ws.filter(w=>w.sim.summary().winner===enemy).length};};
    const initialScore=aggregate(roots).mean,stats={expanded:0,ownExpanded:0,replyExpanded:0,invalid:0,blocked:0,duplicates:0,pruned:0,budgetCut:false,ownLines:0,replyLines:0,incompleteReplies:0,nodeBudget:budget,beamWidth:width,maxActionsPerTurn:depth,maxLines:lineLimit};
    const rank=(a,b)=>b.mean-a.mean||b.min-a.min||a.path.length-b.path.length;
    const reverse=(a,b)=>a.mean-b.mean||a.min-b.min||a.path.length-b.path.length;
    const priority=a=>a.type==='endTurn'?0:a.type==='attack'?1:2;
    // No synthetic action is exported except the first own legal action.
    function search(start,reply,allowance){
      const position=compactPositionKey();
      const actor=reply?enemy:o.viewer,sort=reply?reverse:rank,complete=[],seen=new Set([position(start)]);
      let used=0,frontier=[{ws:start,path:[],...aggregate(start)}];
      if(start.every(w=>w.done))return {complete:frontier,used};
      outer:for(let level=0;level<depth&&frontier.length;level++){
        const next=[];
        for(const node of frontier){
          const active=node.ws.filter(w=>!w.done);if(!active.length)continue;
          // At the end of their reply, our own mandatory replacement is our
          // decision, not theirs. Use a public, conservative HP-based policy.
          const ownPromotion=reply&&active.every(w=>w.sim.replyPromotionPending());
          if(!ownPromotion&&active.some(w=>w.sim.summary().actor!==actor)){stats.blocked++;continue;}
          let menus;try{menus=active.map(w=>{const m=new Map();for(const [i,a] of w.sim.options().entries()){const k=key(a);m.set(k,m.has(k)?null:{a,i});}return m;});}catch(_){stats.invalid++;continue;}
          let common=[...menus[0]].filter(([k,v])=>v&&menus.every(m=>m.get(k))).sort((a,b)=>priority(a[1].a)-priority(b[1].a)||a[0].localeCompare(b[0]));
          if(ownPromotion){
            const hp=a=>active.reduce((n,w)=>{const p=w.sim.scenarioSnapshot().sides[o.viewer].bench.find(p=>p.benchSlot===a.benchIndex);return n+(p?Math.max(0,(data.cardById(p.cardId)?.hp||0)-p.damage):0);},0);
            common=common.filter(([,v])=>v.a.type==='promote').sort((a,b)=>hp(b[1].a)-hp(a[1].a)||a[0].localeCompare(b[0])).slice(0,1);
          }
          if(!common.length){stats.blocked++;continue;}
          for(const [k,{a}] of common){
            if(used+active.length>allowance){stats.budgetCut=true;break outer;}
            let j=0,failed=false;const ws=[];
            for(const w of node.ws){
              if(w.done){ws.push(w);continue;}
              const pick=menus[j++].get(k);used++;stats.expanded++;stats[reply?'replyExpanded':'ownExpanded']++;
              try{
                const sim=w.sim.fork(),after=sim.step(pick.i);
                if(after.phase==='finished'){ws.push({sim,score:sim.evaluate().score,done:true});continue;}
                if(after.phase==='battle'&&after.completedTurns>=(reply?2:1)){ws.push({sim,score:sim.evaluate().score,done:true});continue;}
                // Opponent's promotion after our KO belongs to their reply.
                // Do not choose it on their behalf during our maximizing stage.
                if(!reply&&after.phase==='promote'&&after.actor===enemy&&after.completedTurns===0){const b=sim.promotionBoundary();if(b){ws.push({sim,score:b.score,done:true});continue;}}
                if((after.actor!==actor&&!(reply&&sim.replyPromotionPending()))||after.completedTurns>(reply?1:0)){stats.blocked++;failed=true;break;}
                ws.push({sim,score:after.phase==='battle'?sim.evaluate().score:w.score,done:false});
              }catch(_){stats.invalid++;failed=true;break;}
            }
            if(failed)continue;
            const candidate={ws,path:[...node.path,a],...aggregate(ws)};
            const signature=position(ws);if(seen.has(signature)){stats.duplicates++;continue;}seen.add(signature);
            if(ws.every(w=>w.done)){complete.push(candidate);continue;}
            next.push(candidate);
          }
        }
        next.sort(sort);stats.pruned+=Math.max(0,next.length-width);frontier=next.slice(0,width);
      }
      return {complete:complete.sort(sort),used};
    }
    const own=search(roots,false,Math.max(worlds.length,Math.floor(budget*0.4)));
    // Keep one line per distinct first action before filling remaining slots.
    const lines=[],seenRoots=new Set();for(const c of own.complete){const k=key(c.path[0]);if(!seenRoots.has(k)&&lines.length<lineLimit){seenRoots.add(k);lines.push(c);}}
    for(const c of own.complete)if(lines.length<lineLimit&&!lines.includes(c))lines.push(c);
    stats.ownLines=lines.length;const evaluated=[];
    for(const [i,c] of lines.entries()){
      const start=c.ws.map(w=>({...w,done:w.sim.summary().phase==='finished'}));
      const allowance=Math.floor((budget-stats.expanded)/(lines.length-i));
      const reply=search(start,true,allowance),worst=reply.complete[0];
      if(!worst){stats.incompleteReplies++;continue;}
      stats.replyLines+=reply.complete.length;
      evaluated.push({action:c.path[0],ownMean:c.mean,mean:worst.mean,min:worst.min,max:worst.max,wins:worst.wins,losses:worst.losses,ownSteps:c.path.length,replySteps:worst.path.length,samples:worlds.length,achievedTurns:Math.min(...worst.ws.map(w=>w.sim.summary().completedTurns)),terminalWorlds:worst.ws.filter(w=>w.sim.summary().phase==='finished').length});
    }
    const reports=new Map();for(const c of evaluated){const k=key(c.action),old=reports.get(k);if(!old||c.mean>old.mean||c.mean===old.mean&&c.min>old.min)reports.set(k,c);}
    const candidates=[...reports.values()].sort((a,b)=>b.mean-a.mean||b.min-a.min||a.ownSteps-b.ownSteps);
    return freeze({status:candidates.length?'complete':'no-complete-plan',viewer:o.viewer,horizon:2,initialScore,best:candidates[0]||null,candidates,stats,approximate:true,offlineOnly:true});
  }
  // Bounded alternating-turn search for Advanced. The maximizing follow-up
  // is evaluated separately for every retained minimizing reply, before
  // selecting the worst reply. This is not a greedy three-turn rollout.
  // Common action sequences across sampled worlds remain conservative.
  function planThreeTurns(o,worlds,config={}){
    return planAlternatingTurns(o,worlds,config,3);
  }
  // Expert remains offline. Explicit 4/5-turn horizon, shared budget, no
  // substitution of a shallower result when deeper search cannot finish.
  function planExpert(o,worlds,config={}){
    keys(config,['horizon','beamWidth','maxActions','maxNodes','maxLines','maxMs'],'expert search config');
    const {horizon=5,...options}=config;
    if(horizon!==4&&horizon!==5)fail('Expert horizon must be four or five turns');
    return planAlternatingTurns(o,worlds,options,horizon);
  }
  function planAlternatingTurns(o,worlds,config,horizon,retain=null,prepared=null){
    if(!issued.has(o))fail('requires an issued observation');
    keys(config,['beamWidth','maxActions','maxNodes','maxLines','maxMs','prioritizeActions','riskAware','strategicEvaluation','openingCoverage','replyDiversity','advancedOpeningCoverage'],'alternating search config');
    const prioritize=config.prioritizeActions===undefined?false:bool(config.prioritizeActions);
    const riskAware=config.riskAware===undefined?false:bool(config.riskAware);
    const strategic=config.strategicEvaluation===undefined?false:bool(config.strategicEvaluation);
    const openingCoverage=config.openingCoverage===undefined?false:bool(config.openingCoverage);
    const replyDiversity=config.replyDiversity===undefined?false:bool(config.replyDiversity);
    const advancedOpeningCoverage=config.advancedOpeningCoverage===undefined?false:bool(config.advancedOpeningCoverage);
    if(advancedOpeningCoverage&&horizon!==3)fail('Advanced opening coverage requires three turns');
    if(replyDiversity&&horizon!==3)fail('reply diversity candidate requires three turns');
    const bounded=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail('invalid '+label);return n;};
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
    let deadline=config.maxMs===undefined?Infinity:now()+bounded(config.maxMs,1,30000,'time budget');
    const expert=horizon>3,width=bounded(config.beamWidth??(expert?4:5),1,16,'beam width'),depth=bounded(config.maxActions??8,1,24,'action depth'),budget=bounded(config.maxNodes??(expert?4096:1536),6,8192,'node budget'),lineLimit=bounded(config.maxLines??(expert?2:4),1,12,'line limit');
    list(worlds);if(worlds.length<2||worlds.length>16||budget<horizon*worlds.length)fail('requires 2–16 worlds and sufficient horizon sample budget');
    const key=canonicalActionKey,enemy=o.viewer==='player'?'opponent':'player',seeds=new Set();
    const scoreCache=publicScoreCache();
    const roots=worlds.map((w,i)=>{keys(w,['scenario','seed'],'three-turn world');if(seeds.has(w.seed))fail('duplicate world seed');seeds.add(w.seed);const sim=prepared?prepared[i].fork():createSimulation(o,w.scenario,w.seed,scoreCache);return {sim,score:sim.evaluate(o.viewer,strategic).score,done:false,boundary:false};});
    const aggregate=ws=>{const scores=ws.map(w=>w.score);return {mean:scores.reduce((a,b)=>a+b,0)/scores.length,min:Math.min(...scores),max:Math.max(...scores),wins:ws.filter(w=>w.sim.summary().winner===o.viewer).length,losses:ws.filter(w=>w.sim.summary().winner===enemy).length};};
    const initialScore=aggregate(roots).mean;let stats={expanded:0,stageExpanded:Array(horizon).fill(0),stageLines:Array(horizon).fill(0),invalid:0,blocked:0,duplicates:0,pruned:0,budgetCut:false,incompleteBranches:0,boundaryLeaves:0,nodeBudget:budget,beamWidth:width,maxActionsPerTurn:depth,maxLines:lineLimit};
    if(config.maxMs!==undefined)stats.timeCut=false;
    function expired(){if(deadline===Infinity||now()<deadline)return false;stats.timeCut=true;return true;}
    const order=stage=>(a,b)=>(stage%2===0?1:-1)*(b.mean-a.mean||b.min-a.min)||((a.path?.length||0)-(b.path?.length||0));
    const priority=a=>a.type==='endTurn'?0:a.type==='attack'?1:2;
    function search(start,stage,allowance){
      const position=compactPositionKey();
      const actor=stage%2?enemy:o.viewer,sort=order(stage),complete=[],seen=new Set([position(start)]);
      // Strategic Expert retains its existing protected opening breadth. The
      // offline Advanced experiment uses it only on its first three turns.
      const earlyAdvanced=advancedOpeningCoverage&&o.sides[o.viewer].turnCount<=3;
      const opening=stage===0&&((expert&&riskAware&&openingCoverage&&prioritize)||earlyAdvanced)&&width>1&&lineLimit>1;
      if(opening){stats.openingQuotaCuts=0;stats.openingDiversitySwaps=0;}
      let used=0,frontier=[{ws:start,path:[],...aggregate(start)}];
      if(start.every(w=>w.done))return {complete:frontier,used};
      outer:for(let level=0;level<depth&&frontier.length;level++){
        const next=[];
        for(const [nodeIndex,node] of frontier.entries()){
          const active=node.ws.filter(w=>!w.done);if(!active.length)continue;
          if(active.some(w=>w.sim.summary().actor!==actor)){stats.blocked++;continue;}
          let menus;try{menus=active.map(w=>indexedMenus.get(w.sim)());}catch(_){stats.invalid++;continue;}
          const common=[...menus[0]].filter(([k,v])=>v&&menus.every(m=>m.get(k)));
          if(prioritize){
            const ranked=common.map(entry=>({entry,score:active.reduce((n,w)=>n+w.sim.orderScore(entry[1].a,riskAware),0)}));
            ranked.sort((a,b)=>b.score-a.score||a.entry[0].localeCompare(b.entry[0]));
            common.splice(0,common.length,...ranked.map(x=>x.entry));
          }else common.sort((a,b)=>priority(a[1].a)-priority(b[1].a)||a[0].localeCompare(b[0]));
          if(!common.length){stats.blocked++;continue;}
          // Root fanout must leave enough work to actually finish a setup
          // line. On later levels give each surviving opening a fair share
          // rather than exhausting the entire stage on the first beam node.
          const left=allowance-used;
          const reserve=opening&&level+1<depth?Math.min(Math.floor(left/3),width*worlds.length*2):0;
          const quota=opening?used+Math.max(active.length,Math.floor((left-reserve)/(frontier.length-nodeIndex))):allowance;
          for(const [k,{a}] of common){
            if(expired())break outer;
            if(used+active.length>allowance){stats.budgetCut=true;break outer;}
            if(opening&&used+active.length>quota){stats.openingQuotaCuts++;stats.budgetCut=true;break;}
            let j=0,failed=false;const ws=[];
            for(const w of node.ws){
              if(w.done){ws.push(w);continue;}
              const pick=menus[j++].get(k);used++;stats.expanded++;stats.stageExpanded[stage]++;
              try{
                const sim=w.sim.fork(),after=sim.step(pick.i);
                if(after.phase==='finished'||after.phase==='battle'&&after.completedTurns===stage+1){ws.push({sim,score:sim.evaluate(o.viewer,strategic).score,done:true,boundary:false});continue;}
                // Hand the next actor their mandatory promotion, not the
                // current actor. At the horizon value the KO but don't take
                // a beyond-horizon choice; explicitly report the short boundary.
                const b=sim.turnPromotionBoundary(actor,stage,strategic);
                if(b){ws.push({sim,score:b.score,done:true,boundary:true});continue;}
                if(after.actor!==actor||after.completedTurns>stage){stats.blocked++;failed=true;break;}
                ws.push({sim,score:after.phase==='battle'?sim.evaluate(o.viewer,strategic).score:w.score,done:false,boundary:false});
              }catch(_){stats.invalid++;failed=true;break;}
            }
            if(failed)continue;
            const candidate={ws,path:[...node.path,a],...aggregate(ws)};
            // A productive Psychic Embrace activation opens a choice without
            // changing the static score yet. Preserve at most one such setup
            // in the existing opening beam, with room for selection + attack.
            if(opening&&strategic&&level+2<depth&&a.type==='ability'&&psychicEmbraceSource(data.cardById(a.cardId),a.abilityIndex)&&ws.every(w=>!w.done&&w.sim.summary().phase==='effectChoice')&&active.every(w=>w.sim.orderScore(a,true)>35))candidate.accelerationSetup=true;
            const signature=position(ws);if(seen.has(signature)){stats.duplicates++;continue;}seen.add(signature);
            if(ws.every(w=>w.done)){complete.push(candidate);continue;}
            next.push(candidate);
          }
        }
        next.sort(sort);stats.pruned+=Math.max(0,next.length-width);
        if(opening){
          const distinct=new Set(),selected=[];
          for(const c of next){if(selected.length>=width)break;const k=key(c.path[0]);if(!distinct.has(k)){distinct.add(k);selected.push(c);}}
          stats.openingDiversitySwaps+=selected.filter(c=>next.indexOf(c)>=width).length;
          for(const c of next)if(selected.length<width&&!selected.includes(c))selected.push(c);
          if(!selected.some(c=>c.accelerationSetup)){
            const setup=next.find(c=>c.accelerationSetup);
            // Keep the highest-ranked existing candidate; use only a spare
            // beam slot, never a completed line or a larger work allowance.
            if(setup&&selected.length>1){selected[selected.length-1]=setup;stats.accelerationSetupRetained=(stats.accelerationSetupRetained||0)+1;}
          }
          frontier=selected;
        }else frontier=next.slice(0,width);
      }
      if(opening)stats.openingCompletedRoots=new Set(complete.map(c=>key(c.path[0]))).size;
      return {complete:complete.sort(sort),used};
    }
    function diverse(complete,count=true,stage=0){
      const lines=[],seen=new Set();
      // The minimizing actor's real threat is its attack, not whether it
      // attached Energy or played a Trainer first. Keep the worst immediate
      // reply, then prioritize distinct attacks/targets over setup permutations.
      // This operates only on legal sampled lines, never on live hidden cards.
      if((riskAware||replyDiversity)&&stage%2===1){
        const tactics=new Set();
        for(const c of complete){
          if(lines.length>=lineLimit)break;
          const attacks=c.path.filter(a=>a.type==='attack').map(a=>[a.cardId,a.attackCardId,a.attackIndex,a.target??'active',a.benchIndex??null]);
          // A non-attacking switch is a different defensive reply from passing.
          const switches=c.path.filter(a=>a.type==='retreat'||a.type==='promote').map(a=>[a.type,a.benchIndex]);
          const tactic=key(attacks.length?['attack',attacks]:['no-attack',switches]);
          if(!tactics.has(tactic)){tactics.add(tactic);lines.push(c);seen.add(key(c.path[0]));}
        }
        // Only aggregate counts leave the planner; never expose sampled moves.
        stats.replyTacticalSelections=(stats.replyTacticalSelections||0)+lines.length;
        stats.replyDiversityGroups=(stats.replyDiversityGroups||0)+(lines.length>1?1:0);
        // Count when diversity retained a reply outside the top raw lines.
        stats.replyDiversitySwaps=(stats.replyDiversitySwaps||0)+lines.filter(c=>complete.indexOf(c)>=lineLimit).length;
      }
      for(const c of complete){const k=key(c.path[0]);if(!seen.has(k)&&lines.length<lineLimit){seen.add(k);lines.push(c);}}
      for(const c of complete)if(lines.length<lineLimit&&!lines.includes(c))lines.push(c);
      if(count)stats.pruned+=complete.length-lines.length;return lines;
    }
    function leaf(c,count=true){
      const terminalWorlds=c.ws.filter(w=>w.sim.summary().phase==='finished').length,boundaryWorlds=c.ws.filter(w=>w.boundary).length;
      if(count)stats.boundaryLeaves+=boundaryWorlds?1:0;
      return {mean:c.mean,min:c.min,max:c.max,wins:c.wins,losses:c.losses,achievedTurns:Math.min(...c.ws.map(w=>w.sim.summary().completedTurns)),terminalWorlds,boundaryWorlds,steps:[]};
    }
    function descend(start,stage,allowance,tree,checkpoint=null){
      if(start.every(w=>w.sim.summary().phase==='finished')){if(tree)tree.terminal=start;if(checkpoint)checkpoint.reply={...leaf({ws:start,...aggregate(start)},false),steps:[0]};return {...leaf({ws:start,...aggregate(start)}),steps:Array(horizon-stage).fill(0)};}
      const startCount=stats.expanded,remaining=horizon-stage,activeCount=start.filter(w=>!w.done).length;
      if(expired()||allowance<activeCount){stats.incompleteBranches++;return null;}
      // Reserve work for future stages; share the remaining allowance fairly
      // among retained lines. No branch may exceed its parent's budget.
      const stageBudget=remaining===1?allowance:Math.min(allowance,Math.max(activeCount,Math.floor(allowance/remaining)));
      const {complete}=search(start,stage,stageBudget);stats.stageLines[stage]+=complete.length;
      if(!complete.length){stats.incompleteBranches++;return null;}
      // Save the worst completed opposing reply only if this reply search
      // was not interrupted by its clock. Never score a favourable subset
      // of root openings as if the full comparison had completed.
      if(checkpoint&&stage===1&&!stats.timeCut)checkpoint.reply={...leaf(complete[0],false),steps:[complete[0].path.length]};
      if(remaining===1){if(tree)tree.complete=diverse(complete,false,stage);const c=complete[0];return {...leaf(c),steps:[c.path.length]};}
      const lines=diverse(complete,true,stage),results=[];if(tree)tree.children=[];
      for(const [i,c] of lines.entries()){
        const next=c.ws.map(w=>({...w,done:w.sim.summary().phase==='finished',boundary:false}));
        const nextBudget=Math.floor((allowance-(stats.expanded-startCount))/(lines.length-i));
        const child=tree?{}:null;const future=descend(next,stage+1,nextBudget,child);if(!future)continue;
        if(tree)tree.children.push({steps:c.path.length,child});
        results.push({...future,steps:[c.path.length,...future.steps]});
      }
      // A missing minimizing reply is not evidence of safety. Decline this
      // retained line rather than quietly choosing only its favourable replies.
      if(!results.length||stage%2===1&&results.length<lines.length){stats.incompleteBranches++;return null;}
      return results.sort(order(stage))[0];
    }
    const own=search(roots,0,Math.floor(budget/horizon));stats.stageLines[0]=own.complete.length;
    const lines=diverse(own.complete),evaluated=[],retainedRoots=[];
    const checkpointEnabled=!!retain?.collectCheckpoint&&horizon===4&&new Set(lines.map(c=>key(c.path[0]))).size>=2;
    const openingCheckpoint=checkpointEnabled?lines.map(c=>reportLine(c.path[0],c.mean,c.path.length,{...leaf(c,false),steps:[]})):[];
    const replyCheckpoint=[];
    for(const [i,c] of lines.entries()){
      const start=c.ws.map(w=>({...w,done:w.sim.summary().phase==='finished',boundary:false}));
      const tree=retain?{}:null,checkpoint=checkpointEnabled?{}:null;
      const future=descend(start,1,Math.floor((budget-stats.expanded)/(lines.length-i)),tree,checkpoint);
      if(checkpoint?.reply)replyCheckpoint.push(reportLine(c.path[0],c.mean,c.path.length,checkpoint.reply));
      if(!future)continue;
      if(retain)retainedRoots.push({action:c.path[0],ownMean:c.mean,steps:c.path.length,tree});
      evaluated.push(reportLine(c.path[0],c.mean,c.path.length,future));
    }
    function reportLine(action,ownMean,ownSteps,future){return {action,ownMean,mean:future.mean,min:future.min,max:future.max,wins:future.wins,losses:future.losses,ownSteps,replySteps:future.steps[0],followupSteps:future.steps[1],...(expert?{turnSteps:[ownSteps,...future.steps]}:{}),samples:worlds.length,achievedTurns:future.achievedTurns,terminalWorlds:future.terminalWorlds,boundaryWorlds:future.boundaryWorlds};}
    function report(evaluated,requested,reportStats=stats){
    const reports=new Map();for(const c of evaluated){const k=key(c.action),old=reports.get(k);if(!old||c.mean>old.mean||c.mean===old.mean&&c.min>old.min)reports.set(k,c);}
    const candidates=[...reports.values()].sort(order(0)),best=candidates[0]||null;
    return freeze({status:best?(best.boundaryWorlds?'promotion-boundary':'complete'):'no-complete-plan',viewer:o.viewer,horizon:requested,initialScore,best,candidates,stats:reportStats,approximate:true,offlineOnly:true});
    }
    const base=report(evaluated,horizon);
    // Preserve a same-depth comparison across every retained opening line.
    // The checkpoint reports actual work from the source attempt, including
    // deeper work that did not finish. No extra simulation or new budget.
    if(checkpointEnabled){
      const repliesComplete=replyCheckpoint.length===lines.length;
      retain.checkpoint=report(repliesComplete?replyCheckpoint:openingCheckpoint,repliesComplete?2:1,{...stats,checkpointSourceHorizon:horizon});
    }
    // A private one-use continuation over the same sampled worlds. Never
    // retain this tree across a real action or a different observation.
    if(retain&&horizon===4&&base.best){retain.extend=(extra,ms)=>{
      retain.extend=null;
      deadline=now()+ms;
      stats={expanded:0,stageExpanded:Array(5).fill(0),stageLines:Array(5).fill(0),invalid:0,blocked:0,duplicates:0,pruned:0,budgetCut:false,incompleteBranches:0,boundaryLeaves:0,nodeBudget:extra,beamWidth:width,maxActionsPerTurn:depth,maxLines:lineLimit,timeCut:false,priorExpanded:base.stats.expanded};
      function extend(tree,stage,allowance){
        if(tree.terminal)return {...leaf({ws:tree.terminal,...aggregate(tree.terminal)}),steps:Array(5-stage).fill(0)};
        const initial=stats.expanded,results=[];
        if(expired()){stats.incompleteBranches++;return null;}
        const lines=stage===3?tree.complete:tree.children;
        for(const [i,c] of lines.entries()){
          const left=Math.floor((allowance-(stats.expanded-initial))/(lines.length-i));
          let future,steps;
          if(stage===3){
            const next=c.ws.map(w=>({...w,done:w.sim.summary().phase==='finished',boundary:false}));
            steps=c.path.length;
            if(next.every(w=>w.done))future={...leaf({ws:next,...aggregate(next)}),steps:[0]};
            else if(left>=next.filter(w=>!w.done).length&&!expired()){
              const {complete}=search(next,4,left);stats.stageLines[4]+=complete.length;
              if(complete.length)future={...leaf(complete[0]),steps:[complete[0].path.length]};
            }
          }else{steps=c.steps;future=extend(c.child,stage+1,left);}
          if(future)results.push({...future,steps:[steps,...future.steps]});
        }
        // Missing adversarial replies invalidate a retained branch.
        if(!results.length||stage%2===1&&results.length<lines.length){stats.incompleteBranches++;return null;}
        return results.sort(order(stage))[0];
      }
      const upgraded=[];
      for(const [i,c] of retainedRoots.entries()){
        const future=extend(c.tree,1,Math.floor((extra-stats.expanded)/(retainedRoots.length-i)));
        if(future)upgraded.push(reportLine(c.action,c.ownMean,c.steps,future));
      }
      // Do not silently compare a surviving subset of the four-turn roots.
      // Use exact sampled action identity, not action type or array length.
      // Terminal and promotion-boundary lines still use the existing leaf rules.
      if(openingCoverage&&riskAware){
        const covered=new Set(upgraded.map(c=>key(c.action)));
        stats.extensionMissingRoots=base.candidates.filter(c=>!covered.has(key(c.action))).length;
      }
      return report(upgraded,5);
    };}
    return base;
  }
  // Offline adaptive Expert: one aggregate budget; a forced root is not a
  // completed horizon. A four-turn fallback is explicitly labelled, never
  // blended with five-turn evaluations. Time checks are cooperative only.
  function planAdaptiveExpert(o,worlds,config={}){
    if(!issued.has(o))fail('requires an issued observation');
    keys(config,['maxNodes','maxMs','beamWidth','maxActions','maxLines','reserveExtension','prioritizeActions','riskAware','strategicEvaluation','openingCoverage','checkpointRecovery'],'adaptive expert config');
    const reserveExtension=config.reserveExtension===undefined?false:bool(config.reserveExtension);
    const prioritizeActions=config.prioritizeActions===undefined?false:bool(config.prioritizeActions);
    const riskAware=config.riskAware===undefined?false:bool(config.riskAware);
    const strategicEvaluation=config.strategicEvaluation===undefined?false:bool(config.strategicEvaluation);
    const openingCoverage=config.openingCoverage===undefined?false:bool(config.openingCoverage);
    const checkpointRecovery=config.checkpointRecovery===undefined?false:bool(config.checkpointRecovery);
    const bounded=(n,lo,hi,label)=>{if(!Number.isInteger(n)||n<lo||n>hi)fail('invalid '+label);return n;};
    list(worlds);if(worlds.length<2||worlds.length>16)fail('requires 2–16 worlds');
    const cap=bounded(config.maxNodes??4096,5*worlds.length,8192,'node budget'),ms=bounded(config.maxMs??5000,1,30000,'time budget');
    const options={beamWidth:bounded(config.beamWidth??4,1,16,'beam width'),maxActions:bounded(config.maxActions??8,1,24,'action depth'),maxLines:bounded(config.maxLines??2,1,12,'line limit'),prioritizeActions,riskAware,strategicEvaluation,openingCoverage};
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now(),start=now(),remaining=()=>Math.floor(ms-(now()-start));
    const transitionCache=reserveExtension&&riskAware?{entries:0,hits:0}:undefined;
    const seeds=new Set(),scoreCache=publicScoreCache(),prepared=worlds.map(w=>{keys(w,['scenario','seed'],'adaptive world');if(seeds.has(w.seed))fail('duplicate world seed');seeds.add(w.seed);return createSimulation(o,w.scenario,w.seed,scoreCache,transitionCache);});
    const menus=prepared.map(sim=>sim.options());
    const rootCount=Math.max(...menus.map(m=>m.length)),first=menus[0][0],rootKey=shadowActionKey(first);
    const forced=!!rootKey&&menus.every(m=>m.length===1&&shadowActionKey(m[0])===rootKey);
    // Visible branching and public board size are proxies for work, not
    // estimates of win probability. Never inspect live hidden identities.
    const board=o.sides.player.bench.length+o.sides.opponent.bench.length;
    const complexity=rootCount<=3&&board===0?'small':rootCount<=8&&board<=2?'medium':'large';
    const budget=Math.min(cap,complexity==='small'?Math.max(768,5*worlds.length):complexity==='medium'?2048:cap);
    const attempts=[];let expanded=0,chosen=null,selectedReducedBreadth=false;const retained={collectCheckpoint:checkpointRecovery&&riskAware&&reserveExtension&&openingCoverage};
    function record(r,n,incremental=false,allocatedMs=null,reducedBreadth=false){expanded+=r.stats.expanded;
      attempts.push({horizon:r.horizon,status:r.status,expanded:r.stats.expanded,nodeBudget:n,...(reserveExtension?{allocatedMs}:{}),timeCut:!!r.stats.timeCut,budgetCut:r.stats.budgetCut,achievedTurns:r.best?.achievedTurns??0,...(incremental?{incremental:true,priorExpanded:r.stats.priorExpanded}:{}),...(reducedBreadth?{reducedBreadth:true}:{}),...(openingCoverage?{comparedRoots:r.candidates.length,...(r.stats.openingCompletedRoots!==undefined?{completedRoots:r.stats.openingCompletedRoots,openingQuotaCuts:r.stats.openingQuotaCuts,openingDiversitySwaps:r.stats.openingDiversitySwaps,...(r.stats.accelerationSetupRetained?{accelerationSetupRetained:r.stats.accelerationSetupRetained}:{})}:{})}:{})});
      // A fifth turn is useful only if the earlier comparison survives.
      // Keep the complete four-turn report intact; never mix horizon scores.
      const coverageRejected=incremental&&!!chosen&&!!r.best&&r.stats.extensionMissingRoots>0;
      if(incremental&&r.stats.extensionMissingRoots!==undefined){
        attempts[attempts.length-1].missingRoots=r.stats.extensionMissingRoots;
        attempts[attempts.length-1].coverageRejected=coverageRejected;
      }
      if(!coverageRejected&&r.best&&(!chosen||r.best.achievedTurns>chosen.best.achievedTurns||!incremental&&r.best.achievedTurns===chosen.best.achievedTurns)){chosen=r;selectedReducedBreadth=reducedBreadth;}
    }
    function run(horizon,n,limit=Infinity,retain=null,reducedBreadth=false){const left=Math.min(remaining(),limit);if(left<1||n<horizon*worlds.length)return;
      const r=planAlternatingTurns(o,worlds,{...options,...(reducedBreadth?{beamWidth:1,maxLines:1}:{}),maxNodes:n,maxMs:left},horizon,retain,prepared);record(r,n,false,left,reducedBreadth);}
    function upgrade(reducedBreadth=false){const left=remaining(),n=budget-expanded;if(left<1||n<worlds.length||!retained.extend)return;record(retained.extend(n,left),n,true,left,reducedBreadth);}
    if(!forced&&remaining()>0){
      // Under the tight live deadline, seek a four-turn result first. Keep
      // it if a subsequent five-turn search cannot improve actual depth.
      // On more generous offline budgets, reserve both nodes and time for
      // the four-turn retry rather than letting the first attempt consume all.
      const left=remaining(),minFour=4*worlds.length,minFive=5*worlds.length;
      if(ms<=2500&&budget>=minFour){
        const reserve=Math.max(minFive,Math.floor(budget*0.25));
        const split=budget>=minFour+minFive;
        // Live searches reserve a real wall-clock window as well as nodes.
        // Offline callers retain the wider original search unless opting in.
        const baseMs=reserveExtension&&split?Math.max(1,Math.floor(left*0.8)):left;
        run(4,split?Math.max(minFour,budget-reserve):budget,baseMs,retained);
        if(!chosen){
          // A failed four-turn search is not a reason to spend the reserved
          // work on a still harder five-turn search. In the live risk-aware
          // policy, narrow breadth, not the adversarial horizon. The retry
          // still evaluates the worst retained reply at every minimizing turn.
          if(reserveExtension&&riskAware){
            const narrow=options.beamWidth>1||options.maxLines>1;
            run(4,budget-expanded,Infinity,retained,narrow);
            if(chosen&&chosen.best.achievedTurns>=4)upgrade(narrow);
          }else run(5,budget-expanded);
        }
        else if(chosen.best.achievedTurns>=4)upgrade();
      }else{
        const reserve=Math.max(minFour,Math.floor(budget*0.35)),split=budget>=minFour+minFive;
        run(5,split?Math.max(minFive,budget-reserve):budget,split?Math.max(1,Math.floor(left*0.65)):left);
        if(!chosen)run(4,budget-expanded);
      }
    }
    // The existing live guard refuses a lone budget-cut pass. A completed
    // comparison is more useful than that rejected result or no result at all.
    const rejectedPass=chosen?.best?.action?.type==='endTurn'&&chosen.candidates.length===1&&rootCount>1&&attempts.some(a=>a.budgetCut||a.timeCut);
    // A deadline-truncated deep result with only one root also cannot
    // compare alternatives. Prefer the complete two-turn comparison (with
    // an opposing reply), but never discard a sampled terminal win or replace
    // a non-pass deep result with an own-turn-only heuristic.
    const incompleteDeepComparison=!!chosen&&retained.checkpoint?.horizon===2&&chosen.candidates.length<retained.checkpoint.candidates.length&&attempts.some(a=>a.timeCut)&&!(chosen.best.wins===worlds.length&&chosen.best.terminalWorlds===worlds.length);
    const terminalWin=chosen?.best?.wins===worlds.length&&chosen.best.terminalWorlds===worlds.length;
    const checkpointSelected=!!retained.checkpoint?.best&&!terminalWin&&(!chosen||rejectedPass||incompleteDeepComparison);
    if(checkpointSelected){chosen=retained.checkpoint;selectedReducedBreadth=false;}
    const status=forced?'forced-root':checkpointSelected?'checkpoint-fallback':chosen?(chosen.horizon===4?'four-turn-fallback':chosen.status):remaining()<1?'time-limit':'no-complete-plan';
    return freeze({status,requestedHorizon:5,selectedHorizon:chosen?.horizon??null,achievedTurns:chosen?.best?.achievedTurns??0,action:forced?first:chosen?.best?.action??null,plan:chosen,diagnostics:{complexity,rootCount,publicBenchCount:board,nodeBudget:budget,expanded,timeBudgetMs:ms,elapsedMs:Math.max(0,Math.round(now()-start)),timeCut:remaining()<1||attempts.some(a=>a.timeCut),selectedReducedBreadth,...(checkpointRecovery?{checkpointHorizon:retained.checkpoint?.horizon??0,checkpointSelected}:{}),...(transitionCache?{reusedTransitions:transitionCache.hits,transitionCacheEntries:transitionCache.entries}:{}),attempts},offlineOnly:true});
  }
  // Shadow diagnostics are deliberately unable to return a playable action.
  // The adapter only compares stable, explicitly classified root-action fields.
  // UIDs, targets requiring private identities, and unresolved choice menus
  // are not mapped. No live legalActions or applyAction calls occur here.
  // Audited one-card removal/payment roots. An attached Special Energy is
  // public, but its physical UID is different in every observation. Transport
  // only its public slot, ordinal and printed identity; never a synthetic UID.
  const mappedEnergyRoots=new WeakMap();
  function auditedEnergyTrainer(a){
    if(a?.type!=='trainer'||!Number.isSafeInteger(a.handIndex)||a.handIndex<0)return false;
    const targets=a.cardId==='base1-92'?['opponentActive','opponentBench']:a.cardId==='base1-90'?['active','bench']:[];
    if(!targets.includes(a.target))return false;
    return ['active','opponentActive'].includes(a.target)?a.benchIndex===undefined:Number.isSafeInteger(a.benchIndex)&&a.benchIndex>=0;
  }
  function energyTrainerSlot(a,board,viewer){
    if(!SIDES.includes(viewer)||!auditedEnergyTrainer(a)||board?.sides?.[viewer]?.hand?.[a.handIndex]?.cardId!==a.cardId)return null;
    const who=a.target.startsWith('opponent')?(viewer==='player'?'opponent':'player'):viewer,b=board.sides[who];
    if(!b)return null;
    return ['active','opponentActive'].includes(a.target)?b.active:b.bench.find(p=>p?.benchSlot===a.benchIndex);
  }
  function publicEnergyRoot(a,board,viewer){
    if(!auditedEnergyTrainer(a)||typeof a.effectSpecialEnergyUid!=='string'||Object.keys(a).some(k=>!['type','cardId','handIndex','target','benchIndex','effectSpecialEnergyUid'].includes(k)))return null;
    const refs=energyTrainerSlot(a,board,viewer)?.specialEnergy;if(!Array.isArray(refs))return null;
    const indices=refs.map((r,i)=>r.uid===a.effectSpecialEnergyUid?i:-1).filter(i=>i>=0);
    if(indices.length!==1)return null;
    const i=indices[0],id=refs[i].cardId;if(!data.cardById(id)?.specialEnergy)return null;
    const {effectSpecialEnergyUid,...root}=a;return {...root,effectSpecialEnergyIndex:i,effectSpecialEnergyCardId:id};
  }
  // Discard is public to both seats, but the live UID is not. Transport only
  // an exact ordinal and printed identity for audited discard abilities.
  // Prehistoric Call uses a public bottom return; Propagation returns to hand.
  function auditedDiscardCard(id,type){return typeof id==='string'&&(type==='swsh10GrantRecover'?['swsh10-144','swsh10-185','swsh10-203'].includes(data.cardById(id)?.reprintOf||id)&&data.cardById(id)?.battleEnabled===true:type==='bw10DiscardAbility'?discardFamilies.bw10DiscardAbilityUsed(id):type==='abilityDiscard'&&(id==='swsh9-37'||discardLedgerKeys.some(k=>k!=='bw10DiscardAbilityUsed'&&discardFamilies[k](id))));}
  const discardRootType=t=>t==='abilityDiscard'||t==='bw10DiscardAbility'||t==='swsh10GrantRecover';
  function publicDiscardRoot(a,board,viewer){
    if(!discardRootType(a?.type)||!auditedDiscardCard(a.cardId,a.type)||!SIDES.includes(viewer)||typeof a.sourceUid!=='string'||Object.keys(a).some(k=>!['type','cardId','sourceUid'].includes(k)))return null;
    const refs=board?.sides?.[viewer]?.discard;if(!Array.isArray(refs))return null;
    const indices=refs.map((r,i)=>r.uid===a.sourceUid?i:-1).filter(i=>i>=0);
    if(indices.length!==1||refs[indices[0]].cardId!==a.cardId)return null;
    return {type:a.type,cardId:a.cardId,discardIndex:indices[0]};
  }
  // Hand roots expose only the observer's own hand ordinal and printed card.
  // Source UIDs never cross the worker boundary, even for a revealed card.
  const handRootTypes=['bw7Busybody','swsh8Pitch','sm7FallingStar','sm11ElectricSwamp','sm8HandAbility','snap99ZipHand'];
  const uidHandRoot=t=>t==='sm11ElectricSwamp'||t==='sm8HandAbility';
  function auditedHandRoot(a){
    if(!a||!handRootTypes.includes(a.type)||!Number.isSafeInteger(a.handIndex)||a.handIndex<0)return false;
    const ids={bw7Busybody:'bw7-126',swsh8Pitch:'swsh8-77',sm7FallingStar:'sm7-83',sm11ElectricSwamp:'sm11-66',sm8HandAbility:'sm8-165',snap99ZipHand:'SNAP99-014'};
    const id=a.type==='swsh8Pitch'?(data.cardById(a.cardId)?.reprintOf||a.cardId):a.cardId;
    if(id!==ids[a.type]||!data.cardById(a.cardId)?.battleEnabled)return false;
    const target=a.type==='sm7FallingStar'||a.type==='snap99ZipHand';
    return (target?a.target==='active':a.target===undefined)&&Object.keys(a).length===(target?4:3)&&Object.keys(a).every(k=>['type','cardId','handIndex',...(target?['target']:[])].includes(k));
  }
  function publicHandRoot(a,board,viewer){
    if(!uidHandRoot(a?.type)||!SIDES.includes(viewer)||typeof a.sourceUid!=='string')return null;
    const {sourceUid,...root}=a;if(!auditedHandRoot(root))return null;
    const hand=board?.sides?.[viewer]?.hand;if(!Array.isArray(hand)||hand[a.handIndex]?.cardId!==a.cardId||hand[a.handIndex]?.uid!==sourceUid||hand.filter(r=>r.uid===sourceUid).length!==1)return null;
    return root;
  }
  function publicLiveRoot(a,board,viewer){return publicEnergyRoot(a,board,viewer)||publicDiscardRoot(a,board,viewer)||publicHandRoot(a,board,viewer);}
  const assemblyRootTypes=['legendBench','vUnionBench'];
  function assemblyKey(a){
    const legend=a.type==='legendBench',fields=legend?['type','cardId','benchIndex','handIndex','secondHandIndex']:['type','cardId','benchIndex'];
    if(Object.keys(a).length!==fields.length||Reflect.ownKeys(a).length!==fields.length||fields.some(k=>!Object.hasOwn(a,k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(a,k),'value'))||!(legend?legendPairs.has(a.cardId):unionParts(a.cardId))||!Number.isSafeInteger(a.benchIndex)||a.benchIndex<0||legend&&(!Number.isSafeInteger(a.handIndex)||a.handIndex<0||!Number.isSafeInteger(a.secondHandIndex)||a.secondHandIndex<0||a.handIndex===a.secondHandIndex))return null;
    return JSON.stringify(fields.sort().map(k=>[k,a[k]]));
  }
  // Only the exact audited voluntary disposal roots. Active Fossil menus
  // include benchIndex:undefined in the engine, but JSON transport omits it.
  const disposalRootTypes=['discardFossil','xy4DiscardRoboSubstitute'];
  function disposalKey(a){
    const actual=Reflect.ownKeys(a);
    if(actual.some(k=>typeof k!=='string'||!Object.hasOwn(Object.getOwnPropertyDescriptor(a,k),'value')||!Object.getOwnPropertyDescriptor(a,k).enumerable))return null;
    const fossil=a.type==='discardFossil',fields=fossil?['type','target','cardId']:['type','target'];
    if(a.target==='bench')fields.push('benchIndex');
    else if(a.target!=='active')return null;
    if(a.target==='active'&&fossil&&Object.hasOwn(a,'benchIndex')&&a.benchIndex===undefined)actual.splice(actual.indexOf('benchIndex'),1);
    if(actual.length!==fields.length||fields.some(k=>!actual.includes(k))||a.target==='bench'&&(!Number.isSafeInteger(a.benchIndex)||a.benchIndex<0))return null;
    if(fossil){const c=data.cardById(a.cardId);if(!c?.battleEnabled||c.effect?.type!=='playFossil'||c.effect.sm12Doll&&a.target!=='active')return null;}
    else if(!data.cardById('xy4-102')?.battleEnabled)return null;
    return JSON.stringify(fields.sort().map(k=>[k,a[k]]));
  }
  function shadowActionKey(a){
    if(disposalRootTypes.includes(a?.type))return disposalKey(a);
    if(assemblyRootTypes.includes(a?.type))return assemblyKey(a);
    if(handRootTypes.includes(a?.type))return auditedHandRoot(a)?JSON.stringify(Object.keys(a).sort().map(k=>[k,a[k]])):null;
    if(discardRootType(a?.type)){
      if(!auditedDiscardCard(a.cardId,a.type)||!Number.isSafeInteger(a.discardIndex)||a.discardIndex<0||Object.keys(a).length!==3||Object.keys(a).some(k=>!['type','cardId','discardIndex'].includes(k)))return null;
      return JSON.stringify([['cardId',a.cardId],['discardIndex',a.discardIndex],['type',a.type]]);
    }
    if(!a||!['attach','attachSpecial','attack','bench','evolve','trainer','retreat','endTurn','stadiumAction','ability'].includes(a.type))return null;
    // Only exact audited Stadium roots, never attached hidden selectors.
    if(a.type==='stadiumAction'&&(Reflect.ownKeys(a).length!==2||Reflect.ownKeys(a).some(k=>!['type','cardId'].includes(k)||!Object.hasOwn(Object.getOwnPropertyDescriptor(a,k),'value')||!Object.getOwnPropertyDescriptor(a,k).enumerable)||!stadiumActionIds.has(a.cardId)||data.cardById(a.cardId)?.effect?.type!=='stadiumAction'))return null;
    const allowed=['type','target','benchIndex','handIndex','cardId','attackIndex','attackCardId'];
    // Mawile Wonder Bomb and Twin Grapple choose a public Basic Energy type.
    // Special Energy UID selections must not cross the live boundary.
    if(a.type==='attack'&&a.effectEnergyType!==undefined){
      const id=a.attackCardId||a.cardId;if(a.cardId!==id||!((id==='xyp-XY103'&&a.attackIndex===1)||(id==='xyp-XY104'&&a.attackIndex===0))||!TYPES.includes(a.effectEnergyType))return null;
      allowed.push('effectEnergyType');
    }
    // Neo Genesis Lugia's all-Basic payment has a stable public signature.
    // UID-bearing Special Energy plans and copied attacks remain fail-closed.
    const neoLugiaBasicPayment=a.type==='attack'&&a.cardId==='neo1-9'&&a.attackCardId==='neo1-9'&&a.attackIndex===0&&a.effectSelection===JSON.stringify(['Fire','Water','Lightning'].map(t=>[t,'basic:'+t+':0']));
    if(neoLugiaBasicPayment)allowed.push('effectSelection');
    if(a.type==='ability'){
      const c=data.cardById(a.cardId),abilities=(c?.abilities?.length?c.abilities:Array.isArray(c?.ability)?c.ability:[c?.ability]).filter(Boolean);
      const index=n=>Number.isSafeInteger(n)&&n>=0;
      const target=(t,i)=>['active','opponentActive'].includes(t)?i===undefined:['bench','opponentBench'].includes(t)&&index(i);
      if(!index(a.abilityIndex)||abilities[a.abilityIndex]?.type!=='activated'||!['active','bench'].includes(a.target)||!target(a.target,a.benchIndex))return null;
      if(a.effectTarget===undefined?a.effectBenchIndex!==undefined:!target(a.effectTarget,a.effectBenchIndex))return null;
      if(a.effectEnergyType!==undefined&&!TYPES.includes(a.effectEnergyType))return null;
      // Ordinary core-generated roots use only these scalar public selectors.
      if(Object.keys(a).some(k=>!['type','cardId','abilityIndex','target','benchIndex','effectTarget','effectBenchIndex','effectEnergyType'].includes(k)))return null;
      allowed.push('abilityIndex','effectTarget','effectBenchIndex','effectEnergyType');
    }
    if(a.type==='trainer'){
      if(a.effectEnergyType!==undefined||a.effectSpecialEnergyIndex!==undefined||a.effectSpecialEnergyCardId!==undefined){
        if(!auditedEnergyTrainer(a)||Object.keys(a).some(k=>!['type','cardId','handIndex','target','benchIndex','effectEnergyType','effectSpecialEnergyIndex','effectSpecialEnergyCardId'].includes(k)))return null;
        if(a.effectEnergyType!==undefined){if(!TYPES.includes(a.effectEnergyType)||a.effectSpecialEnergyIndex!==undefined||a.effectSpecialEnergyCardId!==undefined)return null;allowed.push('effectEnergyType');}
        else {if(!Number.isSafeInteger(a.effectSpecialEnergyIndex)||a.effectSpecialEnergyIndex<0||!data.cardById(a.effectSpecialEnergyCardId)?.specialEnergy)return null;allowed.push('effectSpecialEnergyIndex','effectSpecialEnergyCardId');}
      }
      // Rare Candy/Breeder identifies the actual evolution by printed card ID,
      // not a hidden deck position. The observer's own hand is exact.
      if(a.evolutionCardId!==undefined){const trainer=data.cardById(a.cardId),evo=data.cardById(a.evolutionCardId);
        if(trainer?.effect?.type!=='rareCandy'||evo?.kind!=='pokemon'||!(evo.stage==='Stage 2'||trainer.effect.allowStage1&&evo.stage==='Stage 1')||!['active','bench'].includes(a.target)||!Number.isSafeInteger(a.handIndex)||a.handIndex<0||a.target==='bench'&&(!Number.isSafeInteger(a.benchIndex)||a.benchIndex<0)||a.target==='active'&&a.benchIndex!==undefined)return null;
        allowed.push('evolutionCardId');}
      // Only audited fixed modes, not arbitrary effect/choice payloads or UIDs.
      if(a.effectSelection!==undefined){
        const modes={'xy8-145':['selfBench','opponentBench'],'xy9-110':['selfDown','opponentDown'],'xy10-94':['selfCP','selfSP'],'swsh12-163':['one','four'],'sm5-129':['one','four'],'sm5-168':['one','four']};
        if(!modes[a.cardId]?.includes(a.effectSelection)||!Number.isSafeInteger(a.handIndex)||a.handIndex<0)return null;
        // These two handlers emit purely presentational choiceLabel strings;
        // the engine resolves the effect using the fixed mode, never the label.
        if(a.choiceLabel!==undefined){
          const labels={'swsh12-163':{one:'Heal 10 damage from Active Pokémon',four:'Play four Quad Stone — heal all Pokémon'}};
          if(labels[a.cardId]?.[a.effectSelection]!==a.choiceLabel)return null;
        }
        allowed.push('effectSelection');
      }
    }
    const pairs=[];for(const k of Object.keys(a).sort()){const v=a[k];if(v===undefined||k==='choiceLabel'&&(neoLugiaBasicPayment||a.type==='trainer'&&a.effectSelection!==undefined))continue;if(!allowed.includes(k)||!['string','number','boolean'].includes(typeof v))return null;pairs.push([k,v]);}
    return JSON.stringify(pairs);
  }
  function createShadowSession(ownDeck,seed){
    const deck=list(ownDeck).map(card);if(!data.CLASSIC?.validateDeck(deck).ok)fail('invalid shadow own deck');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    let lastTurn=null;const reports=[];let bound=null;
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
    function compare(state,legacy){
      // One attempt per CPU turn, bounded storage and no work in mandatory choices.
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!=='opponent'||!legacy||reports.length>=40)return;
      if(bound&&bound!==state)return;if(!bound)bound=state;
      if(lastTurn===state.turnNumber)return;lastTurn=state.turnNumber;
      const t=now();let report={status:'unsupported-observation',expanded:0,agreement:null,scoreGap:null};
      try{
        const o=trackedObservation(state,'opponent');report.status='unsupported-hypothesis';
        const next=((seed^Math.imul(o.turnNumber,0x9e3779b1))>>>0)||1;
        const priors=publicHypotheses(o,next,2),worlds=samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:priors},next,2);
        report.status='search-error';
        const r=planUncertainCurrentTurn(o,worlds,{maxNodes:64,beamWidth:3,maxActions:5});
        report.expanded=r.stats.expanded;report.status=r.best?'unmapped':'no-complete-plan';
        const a=shadowActionKey(legacy),b=shadowActionKey(r.best?.action);
        if(a&&b){report.status='compared';report.agreement=a===b;const c=r.candidates.find(x=>shadowActionKey(x.action)===a);if(c)report.scoreGap=r.best.mean-c.mean;}
      }catch(_){/* Deliberately no private error text or speculative state in diagnostics. */}
      reports.push(freeze({...report,ms:Math.max(0,Math.round(now()-t))}));
    }
    function summary(){const compared=reports.filter(r=>r.status==='compared');return freeze({attempts:reports.length,compared:compared.length,agree:compared.filter(r=>r.agreement).length,disagree:compared.filter(r=>!r.agreement).length,unavailable:reports.length-compared.length,meanMs:reports.length?Math.round(reports.reduce((n,r)=>n+r.ms,0)/reports.length):0,maxMs:Math.max(0,...reports.map(r=>r.ms)),expanded:reports.reduce((n,r)=>n+r.expanded,0),reasons:Object.fromEntries([...new Set(reports.map(r=>r.status))].map(k=>[k,reports.filter(r=>r.status===k).length])),scoredComparisons:compared.filter(r=>r.scoreGap!==null).length});}
    return Object.freeze({compare,summary});
  }
  // Only a unique, fully classified root action may cross the live boundary.
  // Return the engine's actual menu entry, never a synthetic action or UID.
  function mapLiveRoot(action,legal,state,viewer){
    if(!action||!Array.isArray(legal))return null;
    // The UI asks the shared AI to validate its proposal against a fresh
    // legal menu. Only a previously issued live entry can take this path;
    // arbitrary UID-bearing objects (including worker messages) fail closed.
    const issuedRoot=mappedEnergyRoots.get(action);
    if(issuedRoot){
      const b=issuedRoot.state;
      if(b.turnNumber!==issuedRoot.turn||b.log?.length!==issuedRoot.logLength||b.phase!=='battle'||b.activeSide!==issuedRoot.viewer||shadowActionKey(publicLiveRoot(action,b,issuedRoot.viewer)||action)!==shadowActionKey(issuedRoot.root))return null;
      return mapLiveRoot(issuedRoot.root,legal,b,issuedRoot.viewer);
    }
    const key=shadowActionKey(action);if(!key)return null;
    if(disposalRootTypes.includes(action.type)){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer)return null;
      const b=state.sides[viewer];if(!b)return null;
      const slots=action.target==='active'?[b.active]:b.bench.filter(p=>p.benchSlot===action.benchIndex);
      const id=action.type==='discardFossil'?action.cardId:'xy4-102';
      if(slots.length!==1||slots[0]?.cardId!==id||action.type==='xy4DiscardRoboSubstitute'&&action.target==='active'&&!b.bench.length)return null;
      const matches=legal.filter(a=>shadowActionKey(a)===key);if(matches.length!==1)return null;
      const chosen=matches[0];mappedEnergyRoots.set(chosen,{state,viewer,turn:state.turnNumber,logLength:state.log?.length,root:freeze({...action})});return chosen;
    }
    if(assemblyRootTypes.includes(action.type)){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer)return null;
      const b=state.sides[viewer];if(!b||b.bench.some(p=>p.benchSlot===action.benchIndex))return null;
      if(action.type==='legendBench'){if(b.hand[action.handIndex]?.cardId!==action.cardId||b.hand[action.secondHandIndex]?.cardId!==legendPairs.get(action.cardId))return null;}
      else if(b.vUnionUsed?.includes(data.cardById(action.cardId).vUnionGroup)||!unionParts(action.cardId).every(id=>b.discard.some(r=>r.cardId===id)))return null;
      const matches=legal.filter(a=>shadowActionKey(a)===key);if(matches.length!==1)return null;
      const chosen=matches[0];mappedEnergyRoots.set(chosen,{state,viewer,turn:state.turnNumber,logLength:state.log?.length,root:freeze({...action})});return chosen;
    }
    if(action.effectSpecialEnergyIndex!==undefined){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer)return null;
      const refs=energyTrainerSlot(action,state,viewer)?.specialEnergy;
      if(refs?.[action.effectSpecialEnergyIndex]?.cardId!==action.effectSpecialEnergyCardId)return null;
      const matches=legal.filter(a=>shadowActionKey(publicEnergyRoot(a,state,viewer))===key);
      if(matches.length!==1)return null;
      const chosen=matches[0];mappedEnergyRoots.set(chosen,{state,viewer,turn:state.turnNumber,logLength:state.log?.length,root:freeze({...action})});return chosen;
    }
    if(discardRootType(action.type)){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer||state.sides[viewer]?.discard?.[action.discardIndex]?.cardId!==action.cardId)return null;
      const matches=legal.filter(a=>shadowActionKey(publicDiscardRoot(a,state,viewer))===key);
      if(matches.length!==1)return null;
      const chosen=matches[0];mappedEnergyRoots.set(chosen,{state,viewer,turn:state.turnNumber,logLength:state.log?.length,root:freeze({...action})});return chosen;
    }
    if(handRootTypes.includes(action.type)){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer||state.sides[viewer]?.hand?.[action.handIndex]?.cardId!==action.cardId)return null;
      const matches=legal.filter(a=>shadowActionKey(uidHandRoot(action.type)?publicHandRoot(a,state,viewer):a)===key);
      if(matches.length!==1)return null;
      const chosen=matches[0];mappedEnergyRoots.set(chosen,{state,viewer,turn:state.turnNumber,logLength:state.log?.length,root:freeze({...action})});return chosen;
    }
    const matches=legal.filter(a=>shadowActionKey(a)===key);
    return matches.length===1?matches[0]:null;
  }
  // Fixed diagnostic categories only: never expose raw errors, UIDs, cards,
  // sampled worlds or private zone contents to the caller.
  const hypothesisFailureCategories=new Map([
    ['unsupported physical card provenance','physical-provenance'],['unsupported Pokémon stack','pokemon-stack'],['unsupported physical counts','physical-counts'],['ineligible evidence','ineligible-evidence'],['no public hypothesis could be constructed','no-legal-public-prior'],['own deck hypothesis contradicts observed cards or zone counts','own-list-contradiction'],['no opponent hypothesis matches observation','opponent-list-contradiction'],['invalid Classic candidate deck','invalid-candidate'],['invalid hypothesis Energy types','energy-types'],['invalid Energy type','energy-types'],['scenario contradicts known hand','known-hand-conflict'],['scenario contradicts known deck order','known-deck-conflict'],['invalid supplemental flag','supplemental-energy-flags'],['scenario Energy supply count mismatch','energy-supply-count'],['scenario Energy not in Zone types','energy-supply-types'],['scenario current Energy not in Zone types','energy-supply-types']
  ].map(([message,label])=>['Planning sandbox: '+message,label]));
  function countHypothesisFailure(stats,reason,error){if(reason!=='unsupported-hypothesis')return;const label=hypothesisFailureCategories.get(error?.message)||'other';stats.hypothesisFailures[label]=(stats.hypothesisFailures[label]||0)+1;}
  function countUnmapped(stats,action){const type=action?.type;const label=['attach','attachSpecial','attack','bench','evolve','trainer','retreat','endTurn','stadiumAction','ability','abilityHand','abilityDiscard','bw10DiscardAbility','swsh10GrantRecover',...handRootTypes,...assemblyRootTypes,...disposalRootTypes].includes(type)?type:'other';stats.unmappedTypes[label]=(stats.unmappedTypes[label]||0)+1;}
  function createBeginnerSession(ownDeck,seed,viewer='opponent'){
    sideOf(viewer);
    const deck=list(ownDeck).map(card);if(!data.CLASSIC?.validateDeck(deck).ok)fail('invalid planning own deck');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    let bound=null,turn=null,attempts=0,lastStamp=null;const stats={attempted:0,selected:0,fallback:0,expanded:0,maxMs:0,achievedTurns:0,depthCounts:{},reasons:{},totalMs:0,hypothesisFailures:{},observationFailures:{},unmappedTypes:{}};
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
    function choose(state,legal,actionCount){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer||!Array.isArray(legal))return null;
      if(bound&&bound!==state)return null;if(!bound)bound=state;
      if(turn!==state.turnNumber){turn=state.turnNumber;attempts=0;lastStamp=null;}
      // Never repeat planning work on the same inspected step; re-observe after
      // each real action. A per-turn cap also bounds repeated optional actions.
      const stamp=String(actionCount);if(attempts>=4||lastStamp===stamp)return null;
      lastStamp=stamp;attempts++;stats.attempted++;const start=now();let reason='unsupported-observation';
      try{
        const o=trackedObservation(state,viewer);reason='unsupported-hypothesis';
        const next=((seed^Math.imul(o.turnNumber,0x9e3779b1)^Math.imul(attempts,0x85ebca6b))>>>0)||1;
        const priors=publicHypotheses(o,next,2),worlds=samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:priors},next,2);
        reason='search-error';const r=planUncertainCurrentTurn(o,worlds,{maxNodes:64,beamWidth:3,maxActions:5});stats.expanded+=r.stats.expanded;
        const chosen=mapLiveRoot(publicLiveRoot(r.best?.action,o,viewer)||r.best?.action,legal,state,viewer);
        if(chosen){stats.selected++;const depth=r.best?.achievedTurns??0;stats.achievedTurns=Math.max(stats.achievedTurns,depth);stats.depthCounts[depth]=(stats.depthCounts[depth]||0)+1;return chosen;}
        reason=r.best?'unmapped':r.status;if(r.best)countUnmapped(stats,r.best.action);
      }catch(error){countObservationFailure(stats,reason,error);countHypothesisFailure(stats,reason,error);/* Fail closed; no speculative identities or raw errors. */}
      finally{const ms=Math.max(0,Math.round(now()-start));stats.maxMs=Math.max(stats.maxMs,ms);stats.totalMs+=ms;}
      stats.fallback++;stats.reasons[reason]=(stats.reasons[reason]||0)+1;return null;
    }
    Object.defineProperties(choose,{tacticalDifficulty:{value:'Beginner'},tacticalViewer:{value:viewer}});
    return Object.freeze({choose,summary:()=>freeze({...stats,reasons:{...stats.reasons},depthCounts:{...stats.depthCounts},hypothesisFailures:{...stats.hypothesisFailures},observationFailures:{...stats.observationFailures},unmappedTypes:{...stats.unmappedTypes}})});
  }
  // Explicitly opted-in higher-tier sessions: separate horizons and bounded
  // attempts. Only Expert may reuse an explicitly completed checkpoint.
  const LIVE_TIERS=Object.freeze({Intermediate:{horizon:2,maxNodes:256,beamWidth:3,maxLines:3,maxActions:6},Advanced:{horizon:3,maxNodes:512,beamWidth:3,maxLines:2,maxActions:6},Expert:{horizon:5,maxNodes:512,beamWidth:2,maxLines:2,maxActions:5,maxMs:2500,reserveExtension:true,prioritizeActions:true,riskAware:true,strategicEvaluation:true,openingCoverage:true,checkpointRecovery:true}});
  // The worker receives only an issued, visibility-filtered observation and the
  // CPU's own original deck. All hypothetical worlds remain in the search realm.
  function tacticalWork({observation:o,deck,next,difficulty,config}){
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now(),start=now();
    let reason='unsupported-hypothesis';
    try{
      const priors=publicHypotheses(o,next,2),worlds=samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:priors},next,2);
      reason='search-error';
      const expert=difficulty==='Expert',liveConfig=expert?{...config,maxMs:Math.floor(config.maxMs-(now()-start))}:config;
      if(expert&&liveConfig.maxMs<1)return {reason:'time-limit',expanded:0};
      const r=difficulty==='Intermediate'?(config.horizon===1?planUncertainCurrentTurn(o,worlds,{maxNodes:config.maxNodes,beamWidth:config.beamWidth,maxActions:config.maxActions}):planTwoTurns(o,worlds,config)):difficulty==='Advanced'?planThreeTurns(o,worlds,config):planAdaptiveExpert(o,worlds,liveConfig);
      // A deep line consisting only of the cheap pass root is not a
      // meaningful comparison when the budget excluded every alternative.
      // Use the existing same-tier fallback rather than repeatedly passing
      // because a broad board could not finish another opening line.
      const uncontestedPass=expert&&config.riskAware&&config.reserveExtension&&r.action?.type==='endTurn'&&r.diagnostics.rootCount>1&&r.plan?.candidates.length===1&&r.diagnostics.attempts.some(a=>a.budgetCut||a.timeCut);
      const raw=uncontestedPass?null:expert?r.action:r.best?.action, key=shadowActionKey(publicLiveRoot(raw,o,o.viewer)||raw),unmapped={unmappedTypes:{}};
      if(raw&&!key)countUnmapped(unmapped,raw);
      const upgrades=expert?r.diagnostics.attempts.filter(a=>a.incremental):[];
      const recovery=expert?r.diagnostics.attempts.filter(a=>a.reducedBreadth):[];
      // Serialize only whitelisted root selectors (including no synthetic UIDs).
      return {reason:uncontestedPass?'uncontested-pass':r.status,expanded:r.stats?.expanded??r.diagnostics.expanded,action:key?Object.fromEntries(JSON.parse(key)):null,hasProposal:!uncontestedPass&&!!(r.best||r.action),unmappedTypes:unmapped.unmappedTypes,depth:r.best?.achievedTurns??r.achievedTurns??0,extensionAttempts:upgrades.length,extensionCoverageRejections:upgrades.filter(a=>a.coverageRejected).length,extensionExpanded:upgrades.reduce((n,a)=>n+a.expanded,0),extensionSelection:expert&&r.plan?.stats.priorExpanded!==undefined,recoveryAttempts:recovery.filter(a=>!a.incremental).length,recoveryExpanded:recovery.reduce((n,a)=>n+a.expanded,0),recoverySelection:expert&&r.diagnostics.selectedReducedBreadth,checkpointSelection:expert&&r.diagnostics.checkpointSelected,timeCut:expert&&r.diagnostics.timeCut};
    }catch(error){const diag={hypothesisFailures:{}};countHypothesisFailure(diag,reason,error);return {reason,expanded:0,hypothesisFailures:diag.hypothesisFailures};}
  }
  // Dedicated worker transport. The main-page API cannot reissue arbitrary
  // cloned observations. Only this isolated worker endpoint can do so.
  if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){
    globalThis.addEventListener('message',event=>{
      const m=event.data;if(m?.kind!=='lucky-tactical-search'||!Number.isSafeInteger(m.id))return;
      let result={reason:'worker-error',expanded:0};
      try{const o=freeze(m.task.observation);issued.add(o);result=tacticalWork({...m.task,observation:o});}catch(_){/* Fail closed. */}
      globalThis.postMessage({kind:'lucky-tactical-result',id:m.id,result});
    });
    globalThis.postMessage({kind:'lucky-tactical-ready'});
  }
  // Android's existing file:// save origin must not change. Fetch the APK's
  // generated, self-contained worker as a Blob asynchronously, then run it in
  // a real dedicated worker. No native bridge, eval, network or live state.
  function createPackagedWorker(env=globalThis){
    let xhr=null,worker=null,url=null,closed=false;
    const adapter={onmessage:null,onerror:null,onmessageerror:null,
      postMessage(message){if(!worker||closed)throw Error('Worker not ready');worker.postMessage(message);},
      terminate(){if(closed)return;closed=true;const request=xhr;xhr=null;try{request?.abort();}catch(_){}try{worker?.terminate();}catch(_){}worker=null;release();}};
    function release(){if(url!==null){try{env.URL.revokeObjectURL(url);}catch(_){}url=null;}}
    function error(reason){if(closed)return;adapter.terminate();adapter.onerror?.({luckyWorkerReason:reason});}
    // Defer setup so callers have installed the adapter callbacks even when
    // XHR/Blob/Worker construction throws synchronously.
    Promise.resolve().then(()=>{
      if(closed)return;
      try{
        xhr=new env.XMLHttpRequest();xhr.open('GET','tcgp-battle-planning-local.js',true);xhr.responseType='blob';
        xhr.onerror=()=>error('worker-local-load');xhr.onabort=()=>error('worker-local-load');
        xhr.onload=()=>{
          if(closed)return;const request=xhr;xhr=null;
          if(!request||!(request.status===0||request.status===200)||!request.response?.size){error('worker-local-load');return;}
          try{
            url=env.URL.createObjectURL(new env.Blob([request.response],{type:'text/javascript'}));
            worker=new env.Worker(url);
          }catch(_){error('worker-create');return;}
          let started=false;
          worker.onmessage=event=>{if(closed)return;if(event.data?.kind==='lucky-tactical-ready'){started=true;release();}adapter.onmessage?.(event);};
          worker.onerror=()=>error(started?'worker-runtime-error':'worker-startup-error');
          worker.onmessageerror=()=>{if(!closed)adapter.onmessageerror?.();};
        };xhr.send();
      }catch(_){error('worker-local-load');}
    });
    return adapter;
  }
  function createWorkerSearch(makeWorker){
    const production=makeWorker===undefined;
    if(production)makeWorker=()=>globalThis.location?.protocol==='file:'?createPackagedWorker():new Worker('tcgp-battle-planning-worker.js');
    let worker=null,closed=false,closedReason='worker-unavailable',ready=false,pending=null,serial=0;
    const failure=reason=>({reason,expanded:0});
    function finish(result){if(!pending)return;const p=pending;pending=null;clearTimeout(p.timer);p.resolve(result);}
    function close(reason='worker-cancelled'){if(closed)return;closed=true;closedReason=production?reason:'worker-unavailable';ready=false;const w=worker;worker=null;try{w?.terminate();}catch(_){}finish(failure(reason));}
    function send(){if(!ready||!pending)return;clearTimeout(pending.timer);pending.timer=setTimeout(()=>close('worker-timeout'),Math.max(1000,(pending.task.config.maxMs||5000)+1500));try{worker.postMessage({kind:'lucky-tactical-search',id:pending.id,task:pending.task});}catch(_){close(production?'worker-post-error':'worker-unavailable');}}
    try{
      worker=makeWorker();
      worker.onmessage=event=>{const m=event.data;if(closed)return;if(m?.kind==='lucky-tactical-ready'){if(!ready){ready=true;send();}return;}if(m?.kind==='lucky-tactical-result'&&pending&&m.id===pending.id)finish(m.result||failure('worker-error'));};
      worker.onerror=event=>close(production?(['worker-local-load','worker-create','worker-startup-error','worker-runtime-error'].includes(event?.luckyWorkerReason)?event.luckyWorkerReason:(ready?'worker-runtime-error':'worker-startup-error')):'worker-unavailable');worker.onmessageerror=()=>close('worker-error');
    }catch(_){close(production?'worker-create':'worker-unavailable');}
    function search(task){if(closed)return Promise.resolve(failure(closedReason));if(pending)return Promise.resolve(failure('worker-busy'));
      // Enforce the observation boundary *before* structured cloning. Even an
      // accidental caller passing a live state or a forged clone cannot send it.
      let payload;
      try{keys(task,['observation','deck','next','difficulty','config'],'worker task');if(!issued.has(task.observation))fail('requires an issued observation');
        const deck=list(task.deck).map(card);if(!Object.prototype.hasOwnProperty.call(LIVE_TIERS,task.difficulty))fail('invalid worker tier');
        if(!Number.isInteger(task.next)||task.next<1||task.next>0xffffffff)fail('invalid worker seed');
        keys(task.config,['horizon','maxNodes','maxMs','beamWidth','maxActions','maxLines','reserveExtension','prioritizeActions','riskAware','strategicEvaluation','openingCoverage','checkpointRecovery','replyDiversity','advancedOpeningCoverage'],'worker config');
        const config={};for(const [k,v] of Object.entries(task.config)){if(typeof v!=='boolean'&&(!Number.isSafeInteger(v)||v<1))fail('invalid worker config value');config[k]=v;}
        payload={observation:task.observation,deck,next:task.next,difficulty:task.difficulty,config};
      }catch(_){return Promise.resolve(failure('worker-invalid-task'));}
      return new Promise(resolve=>{const timeout=ready?Math.max(1000,(payload.config.maxMs||5000)+1500):20000;
        pending={id:++serial,task:payload,resolve,timer:setTimeout(()=>close('worker-timeout'),timeout)};send();});}
    return Object.freeze({search,close});
  }
  // Distribute the existing turn deadline, not the adversarial horizon.
  // Estimate branching from distinct supported live roots, not hidden cards,
  // hypothetical states or duplicate copies of the same printed hand card.
  function expertTimeAllocation(legal,remaining,slots,maxMs){
    const attackOnly=legal.some(a=>a.type==='attack')&&legal.every(a=>a.type==='attack'||a.type==='endTurn');
    if(attackOnly||slots<=1)return {kind:attackOnly?'terminal':'final',ms:Math.min(maxMs,remaining)};
    const setup=legal.every(a=>['attach','attachSpecial','bench','endTurn'].includes(a.type));
    const roots=new Set(),families=new Set();let unsupported=false;
    for(const a of legal){
      if(a.type==='endTurn')continue;
      const key=shadowActionKey(a);if(!key){unsupported=true;continue;}
      const equivalentCopy=a.cardId&&['attachSpecial','bench','evolve','trainer'].includes(a.type);
      roots.add(equivalentCopy?JSON.stringify(JSON.parse(key).filter(([k])=>k!=='handIndex')):key);
      families.add(a.type==='attachSpecial'?'attach':a.type);
      // Beyond this threshold the menu is already wide. Avoid needless work.
      if(roots.size>=12)break;
    }
    const share=Math.max(1,Math.floor(remaining/slots));
    let kind=setup?'setup':'tactical';
    let allowance=setup?Math.min(1500,share):Math.min(2000,Math.max(share,remaining-1000*(slots-1)));
    if(setup&&!unsupported&&roots.size<=2){kind='setup-simple';allowance=Math.min(1000,share);}
    else if(setup&&roots.size>=10){kind='setup-wide';allowance=Math.max(allowance,Math.min(2000,Math.max(share,remaining-1250*(slots-1))));}
    else if(!setup&&(roots.size>=12||roots.size>=6&&families.size>=3)){
      kind='tactical-wide';allowance=Math.min(2250,Math.max(share,remaining-1000*(slots-1)));
    }
    // Existing per-search and turn ceilings still apply. Unused time carries
    // forward, and a narrow but consequential tactical menu is not shortened.
    return {kind,ms:Math.min(maxMs,remaining,allowance)};
  }
  // Optional late searches are reserved for real tactical alternatives, not
  // repeated trivial setup or unsupported roots. The live menu is already
  // public to the acting seat; this is only an admission policy, not legality.
  function extraTacticalMenu(state,viewer,legal){
    const roots=new Set();let tactical=false;
    try{
      for(const a of legal){
        const key=shadowActionKey(a)||shadowActionKey(publicLiveRoot(a,state,viewer));
        if(!key)continue;
        const equivalentCopy=a.cardId&&['attachSpecial','bench','evolve','trainer'].includes(a.type);
        roots.add(equivalentCopy?JSON.stringify(JSON.parse(key).filter(([k])=>k!=='handIndex')):key);
        if(['attack','retreat','evolve','trainer','ability','stadiumAction','abilityDiscard','bw10DiscardAbility','swsh10GrantRecover',...handRootTypes,...assemblyRootTypes,...disposalRootTypes].includes(a.type))tactical=true;
        if(tactical&&roots.size>=2)return true;
      }
    }catch(_){/* Unsupported menu or board: do not unlock extra speculation. */}
    return false;
  }
  function createTacticalSession(ownDeck,seed,difficulty,viewer='opponent',options={}){
    keys(options,['strategicEvaluation','offlineBenchmark','offlineExpertBreadth','offlineAdvancedTactics','offlineIntermediateOwnTurn','offlineAdvancedReplyDiversity','offlineAdvancedStrategicEvaluation','offlineAdvancedOpeningCoverage','offlineAdvancedCombatReserve'],'tactical session options');
    if(options.offlineIntermediateOwnTurn!==undefined&&(difficulty!=='Intermediate'||options.offlineIntermediateOwnTurn!==true||Object.keys(options).length!==1))fail('invalid offline Intermediate own-turn profile');
    if(options.offlineAdvancedCombatReserve!==undefined&&(difficulty!=='Advanced'||options.offlineAdvancedCombatReserve!==true||Object.keys(options).length!==1))fail('invalid offline Advanced combat reserve');
    if(options.offlineAdvancedOpeningCoverage!==undefined&&(difficulty!=='Advanced'||options.offlineAdvancedOpeningCoverage!==true||Object.keys(options).length!==1))fail('invalid offline Advanced opening coverage');
    if(options.offlineAdvancedStrategicEvaluation!==undefined&&(difficulty!=='Advanced'||options.offlineAdvancedStrategicEvaluation!==true||Object.keys(options).length!==1))fail('invalid offline Advanced strategic evaluation');
    if(options.offlineAdvancedReplyDiversity!==undefined&&(difficulty!=='Advanced'||options.offlineAdvancedReplyDiversity!==true||Object.keys(options).length!==1))fail('invalid offline Advanced reply diversity');
    if(options.offlineAdvancedTactics!==undefined&&(difficulty!=='Advanced'||options.offlineAdvancedTactics!==true||Object.keys(options).length!==1))fail('invalid offline Advanced tactics');
    if(options.offlineExpertBreadth!==undefined&&(difficulty!=='Expert'||options.offlineExpertBreadth!==3||options.offlineBenchmark!==undefined))fail('invalid offline Expert breadth');
    if(options.offlineBenchmark!==undefined&&(options.offlineBenchmark!=='quick'||difficulty!=='Expert'||typeof options.strategicEvaluation!=='boolean'))fail('invalid offline benchmark profile');
    if(options.strategicEvaluation!==undefined&&(difficulty!=='Expert'||typeof options.strategicEvaluation!=='boolean'))fail('invalid strategic evaluation override');
    sideOf(viewer);if(difficulty==='Beginner')return createBeginnerSession(ownDeck,seed,viewer);
    if(!Object.prototype.hasOwnProperty.call(LIVE_TIERS,difficulty))fail('unknown live tactical difficulty');
    const deck=list(ownDeck).map(card);if(!data.CLASSIC?.validateDeck(deck).ok)fail('invalid planning own deck');
    if(!Number.isInteger(seed)||seed<1||seed>0xffffffff)fail('explicit independent nonzero seed required');
    const {horizon,...config}=LIVE_TIERS[difficulty];
    const ownTurn=options.offlineIntermediateOwnTurn===true,combatReserve=options.offlineAdvancedCombatReserve===true;
    if(ownTurn){config.horizon=1;delete config.maxLines;}
    // Explicit offline evaluation ablation; existing callers keep their default.
    if(options.strategicEvaluation!==undefined)config.strategicEvaluation=options.strategicEvaluation;
    // Explicit offline A/B experiment: widen only the beam, with all existing budgets intact.
    if(options.offlineExpertBreadth!==undefined)config.beamWidth=options.offlineExpertBreadth;
    // Offline Advanced candidate: tactical action ordering only; retain the
    // existing board evaluation, horizon, budgets and fallback.
    if(options.offlineAdvancedTactics===true){config.prioritizeActions=true;config.riskAware=true;}
    if(options.offlineAdvancedReplyDiversity===true)config.replyDiversity=true;
    // Offline evaluator-only ablation: no Expert action ordering or deeper search.
    if(options.offlineAdvancedOpeningCoverage===true)config.advancedOpeningCoverage=true;
    if(options.offlineAdvancedStrategicEvaluation===true)config.strategicEvaluation=true;
    // Reduced-work ablation only: not representative of the default live Expert.
    const quick=options.offlineBenchmark==='quick';if(quick){config.maxNodes=128;config.checkpointRecovery=false;}
    const expert=difficulty==='Expert',turnNodeCap=quick?128:1536,turnMsCap=5000,attemptCap=quick?1:expert?3:2;
    let bound=null,turn=null,attempts=0,lastStamp=null,turnNodes=0,turnMs=0,turnSearchSelections=0;
    const stats={difficulty,requestedHorizon:ownTurn?1:horizon,attempted:0,selected:0,fallback:0,expanded:0,maxMs:0,forced:0,fourTurnFallback:0,achievedTurns:0,reasons:{},depthCounts:{},totalMs:0,replans:0,budgetSkips:0,capSkips:0,extraAttempts:0,extraSelections:0,extraBudgetSkips:0,extraPolicySkips:0,maxTurnNodes:0,maxTurnMs:0,extensionAttempts:0,extensionSelections:0,extensionCoverageRejections:0,extensionExpanded:0,recoveryAttempts:0,recoveryExpanded:0,recoverySelections:0,checkpointSelections:0,timeCutSearches:0,allocatedMs:0,budgetAllocations:{},hypothesisFailures:{},observationFailures:{},unmappedTypes:{}};
    if(combatReserve)stats.combatReserveSkips=0;
    const now=()=>typeof performance!=='undefined'?performance.now():Date.now();
    function* decision(state,legal,actionCount){
      if(state?.format!=='classic'||state.phase!=='battle'||state.activeSide!==viewer||!Array.isArray(legal))return null;
      if(bound&&bound!==state)return null;if(!bound)bound=state;
      if(turn!==state.turnNumber){turn=state.turnNumber;attempts=0;lastStamp=null;turnNodes=0;turnMs=0;turnSearchSelections=0;}
      const stamp=String(actionCount);if(lastStamp===stamp)return null;lastStamp=stamp;
      const extra=expert&&!quick&&attempts>=attemptCap;
      if(attempts>=attemptCap){
        if(!extra||attempts>=attemptCap+2){stats.capSkips++;return null;}
        if(turnNodeCap-turnNodes<128||turnMsCap-turnMs<500){stats.budgetSkips++;stats.extraBudgetSkips++;return null;}
        if(!turnSearchSelections||!extraTacticalMenu(state,viewer,legal)){stats.capSkips++;stats.extraPolicySkips++;return null;}
      }
      // Reserve only the second search. Normal attachments precede combat;
      // a retreat-only terminal menu also merits comparison with passing.
      if(combatReserve&&attempts===1){
        const hasAttachment=legal.some(a=>a.type==='attach'||a.type==='attachSpecial');
        const combat=legal.some(a=>a.type==='attack')||legal.some(a=>a.type==='retreat')&&legal.every(a=>a.type==='retreat'||a.type==='endTurn');
        if(hasAttachment||!combat){stats.combatReserveSkips++;return null;}
      }
      if(expert&&(turnNodeCap-turnNodes<10||turnMsCap-turnMs<1)){stats.budgetSkips++;return null;}
      if(attempts>0)stats.replans++;attempts++;stats.attempted++;if(extra)stats.extraAttempts++;const start=now();let reason='unsupported-observation';
      try{
        const o=trackedObservation(state,viewer);
        // A single classified live legal action needs no speculative search.
        if(expert&&legal.length===1&&shadowActionKey(legal[0])&&!handRootTypes.includes(legal[0].type)){stats.selected++;stats.forced++;stats.depthCounts[0]=(stats.depthCounts[0]||0)+1;return legal[0];}
        reason='unsupported-hypothesis';
        const next=((seed^Math.imul(o.turnNumber,0x9e3779b1)^Math.imul(attempts,0x85ebca6b))>>>0)||1;
        // Keep the original first three allocations exactly as before. A
        // fourth mixed tactical menu can reserve at least 500ms for a fifth
        // when both resources permit it; terminal and final menus get the
        // remaining allowance, bounded by the normal per-search ceiling.
        const remainingMs=turnMsCap-turnMs,remainingNodes=turnNodeCap-turnNodes;
        const slots=extra?(attempts===attemptCap+1&&remainingMs>=1000&&remainingNodes>=256?2:1):attemptCap-attempts+1;
        const allocation=expert?(quick?{kind:'quick',ms:Math.min(config.maxMs,remainingMs)}:expertTimeAllocation(legal,remainingMs,slots,config.maxMs)):null;
        if(extra){
          if(slots===2&&allocation.kind!=='terminal')allocation.ms=Math.min(allocation.ms,remainingMs-500);
          allocation.kind='extra-'+allocation.kind;
        }
        const liveConfig=expert?{...config,maxNodes:Math.min(config.maxNodes,turnNodeCap-turnNodes),maxMs:Math.floor(allocation.ms-(now()-start))}:config;
        if(expert&&liveConfig.maxMs<(extra?500:1)){reason='time-limit';}
        else {
          if(expert){stats.allocatedMs+=liveConfig.maxMs;stats.budgetAllocations[allocation.kind]=(stats.budgetAllocations[allocation.kind]||0)+1;}
          const r=yield {observation:o,deck,next,difficulty,config:liveConfig};
          reason=r.reason;const expanded=r.expanded||0;stats.expanded+=expanded;turnNodes+=expanded;
          for(const [k,n] of Object.entries(r.hypothesisFailures||{}))stats.hypothesisFailures[k]=(stats.hypothesisFailures[k]||0)+n;
          if(expert){stats.extensionAttempts+=r.extensionAttempts||0;stats.extensionCoverageRejections+=r.extensionCoverageRejections||0;stats.extensionExpanded+=r.extensionExpanded||0;stats.recoveryAttempts+=r.recoveryAttempts||0;stats.recoveryExpanded+=r.recoveryExpanded||0;if(r.timeCut)stats.timeCutSearches++;}
          const chosen=r.action?.effectSpecialEnergyUid!==undefined?null:mapLiveRoot(r.action,legal,state,viewer);
          if(chosen){stats.selected++;turnSearchSelections++;if(extra)stats.extraSelections++;const depth=r.depth||0;stats.achievedTurns=Math.max(stats.achievedTurns,depth);stats.depthCounts[depth]=(stats.depthCounts[depth]||0)+1;if(r.reason==='forced-root')stats.forced++;if(r.reason==='four-turn-fallback')stats.fourTurnFallback++;if(r.extensionSelection)stats.extensionSelections++;if(expert&&r.recoverySelection)stats.recoverySelections++;if(expert&&r.checkpointSelection)stats.checkpointSelections++;return chosen;}
          if(r.hasProposal){reason='unmapped';if(r.action)countUnmapped(stats,r.action);else for(const [k,n] of Object.entries(r.unmappedTypes||{}))stats.unmappedTypes[k]=(stats.unmappedTypes[k]||0)+n;}
        }
      }catch(error){countObservationFailure(stats,reason,error);countHypothesisFailure(stats,reason,error);/* No raw errors or hypothetical card identities leave planner. */}
      finally{const ms=Math.max(0,Math.ceil(now()-start));turnMs+=ms;stats.maxMs=Math.max(stats.maxMs,ms);stats.totalMs+=ms;stats.maxTurnMs=Math.max(stats.maxTurnMs,turnMs);stats.maxTurnNodes=Math.max(stats.maxTurnNodes,turnNodes);}
      stats.fallback++;stats.reasons[reason]=(stats.reasons[reason]||0)+1;return null;
    }
    function choose(state,legal,actionCount){if(inFlight)return null;const g=decision(state,legal,actionCount),first=g.next();return first.done?first.value:g.next(tacticalWork(first.value)).value;}
    let inFlight=false;
    async function chooseAsync(state,legal,actionCount,search){
      if(inFlight)return null;inFlight=true;
      const turnAtStart=state?.turnNumber,phaseAtStart=state?.phase,logAtStart=state?.log?.length;
      const g=decision(state,legal,actionCount);try{const first=g.next();if(first.done)return first.value;
        let result;try{result=await search(first.value);}catch(_){result={reason:'worker-error',expanded:0};}
        if(state.turnNumber!==turnAtStart||state.phase!==phaseAtStart||state.log?.length!==logAtStart||state.activeSide!==viewer)result={reason:'stale-observation',expanded:result?.expanded||0};
        return g.next(result).value;
      }finally{inFlight=false;}
    }
    Object.defineProperties(choose,{tacticalDifficulty:{value:difficulty},tacticalViewer:{value:viewer}});
    return Object.freeze({choose,chooseAsync,summary:()=>freeze({...stats,...(expert?{budgetTurn:turn,remainingTurnMs:Math.max(0,turnMsCap-turnMs),remainingTurnNodes:Math.max(0,turnNodeCap-turnNodes),turnAttempts:attempts}:{}),budgetAllocations:{...stats.budgetAllocations},reasons:{...stats.reasons},depthCounts:{...stats.depthCounts},hypothesisFailures:{...stats.hypothesisFailures},observationFailures:{...stats.observationFailures},unmappedTypes:{...stats.unmappedTypes}})});
  }
  // Shared opt-in profile for the Classic Test Lab and its offline league.
  // A null Beginner session deliberately selects the normal direct legal policy.
  function createCalibratedTacticalSession(ownDeck,seed,difficulty,viewer='opponent'){
    sideOf(viewer);
    if(difficulty==='Beginner')return null;
    return createTacticalSession(ownDeck,seed,difficulty,viewer,difficulty==='Intermediate'?{offlineIntermediateOwnTurn:true}:{});
  }
  return Object.freeze({createCalibratedTacticalSession,handRetentionPriority,acquisitionChoicePriority,psychicEmbracePriority,transferChargeChoicePriority,legacyAccelerationChoiceOrder,legacyAccelerationRootPriority,createWorkerSearch,createTacticalSession,createBeginnerSession,mapLiveRoot,createShadowSession,observe,simulate,createKnowledge,trackBattle,trackedObservation,sampleScenario,publicHypotheses,evaluatePosition,planCurrentTurn,samplePlanningWorlds,planUncertainCurrentTurn,planTwoTurns,planThreeTurns,planExpert,planAdaptiveExpert});
});
