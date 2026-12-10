'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects'),P=require(A+'tcgp-battle-planning'),M=require('../scripts/benchmark-cpu-archetypes.cjs');
const copy=structuredClone,other=w=>w==='player'?'opponent':'player';
function scene(w,name='lightning-tempo'){
 const d=M.archetypes.find(x=>x.name===name),deck=[...d.cards].sort();
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,playerEnergyTypes:d.energy,opponentEnergyTypes:d.energy,firstSide:w,seed:120,manualPlayerSetup:false});
 return {s,deck};
}
function menu(s,w){core.legalActions(s,w);return core.legalActions(s,w,true);}
function prepare(s,w,actions,i){const d=copy({state:s,action:actions[i]});assert.equal(core.prepareSimulationAction(d.state,w,d.action,actions,i),true);return d;}
function counts(fn){const original=fx.effectOperationAllowed,continuous=fx.applyContinuousRules;let enumeration=0,reconciliation=0;try{fx.effectOperationAllowed=(ctx,op)=>{if(op?.kind==='takeDiscardCard'&&/\bat (?:enumerateLegalActions|legalActionsRaw) \(/.test(new Error().stack))enumeration++;return original(ctx,op);};fx.applyContinuousRules=(...args)=>{reconciliation++;return continuous(...args);};fn();return {enumeration,reconciliation};}finally{fx.effectOperationAllowed=original;fx.applyContinuousRules=continuous;}}
for(const w of ['player','opponent']){
 test(w+' prepared legal attachment skips second full menu but still reconciles and matches ordinary engine outcome',()=>{
  const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(a=>a.type==='attach');assert.ok(i>=0);const d=prepare(s,w,actions,i),normal=copy(s),before=copy(s);
  const old=counts(()=>core.applyAction(normal,w,copy(actions[i]))),fast=counts(()=>core.applyAction(d.state,w,d.action));
  assert.equal(old.enumeration,1);assert.equal(fast.enumeration,0);assert.ok(old.reconciliation>0);assert.equal(fast.reconciliation,old.reconciliation);assert.deepEqual(d.state,normal);assert.deepEqual(s,before);
 });
 test(w+' every ordinary prepared menu choice matches shared engine including Trainers and end turn',()=>{
  let prepared=0;
  for(const name of ['lightning-tempo','psychic-evolution','defensive-control']){const {s}=scene(w,name),actions=menu(s,w);for(const [i,a] of actions.entries()){
   const d=copy({state:s,action:a}),normal=copy(s);if(core.prepareSimulationAction(d.state,w,d.action,actions,i))prepared++;
   core.applyAction(normal,w,copy(a));core.applyAction(d.state,w,d.action);assert.deepEqual(d.state,normal,`${name} ${JSON.stringify(a)}`);
  }}assert.ok(prepared>10);
 });
 test(w+' changed hand, Energy-use flag and Ability lock reject stale prepared actions',()=>{
  const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(a=>a.type==='attach'),d=prepare(s,w,actions,i);d.state.sides[w].energyUsed=true;assert.throws(()=>core.applyAction(d.state,w,d.action),/only be attached once|Illegal Pocket action/i);
  const j=actions.findIndex(a=>a.type==='trainer'),t=prepare(s,w,actions,j);t.state.sides[w].hand=[];assert.throws(()=>core.applyAction(t.state,w,t.action),/Illegal Pocket action/);
  const k=actions.findIndex(a=>a.type==='ability');if(k>=0){const q=prepare(s,w,actions,k);q.state.xy7HexManiacUntil=q.state.turnNumber;assert.throws(()=>core.applyAction(q.state,w,q.action),/Illegal Pocket action/);}
 });
 test(w+' copied or altered menus and changed action payloads never authorize a move',()=>{
  const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(a=>a.type==='attach'),d=copy({state:s,action:actions[i]});assert.equal(core.prepareSimulationAction(d.state,w,d.action,copy(actions),i),false);assert.equal(core.prepareSimulationAction(d.state,other(w),d.action,actions,i),false);assert.equal(core.prepareSimulationAction(d.state,w,d.action,actions,-1),false);
  const a=prepare(s,w,actions,i);a.action.type='invalid';assert.throws(()=>core.applyAction(a.state,w,a.action),/Illegal Pocket action/);
  const forged={...actions[i],type:'invalid'};actions[i]=forged;assert.equal(core.prepareSimulationAction(d.state,w,forged,actions,i),false);assert.throws(()=>core.applyAction(d.state,w,forged),/Illegal Pocket action/);
 });
 test(w+' reconciliation opening mandatory Tool overflow rejects prepared end turn and preserves the actual choice',()=>{
  const {s}=scene(w);const b=s.sides[w];b.active=core.makePokemonSlot('bw10-41',1,w+'toolbox');b.active.tool={uid:'one',cardId:'swsh9-135'};b.active.extraTools=[{uid:'two',cardId:'swsh9-136'}];s.turnNumber=8;
  const actions=menu(s,w),i=actions.findIndex(a=>a.type==='endTurn'),d=prepare(s,w,actions,i),normal=copy(s);for(const x of [d.state,normal])x.xy7HexManiacUntil=x.turnNumber;
  assert.throws(()=>core.applyAction(normal,w,copy(actions[i])),/Illegal Pocket action/);assert.throws(()=>core.applyAction(d.state,w,d.action),/Illegal Pocket action/);assert.equal(d.state.phase,'effectChoice');assert.equal(d.state.pendingChoice.special,'swsh7ToolOverflow');assert.deepEqual(d.state,normal);
 });
 test(w+' any intervening ordinary state change triggers full enumeration even for a still legal action',()=>{
  const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(a=>a.type==='attach'),d=prepare(s,w,actions,i),normal=copy(s);for(const x of [d.state,normal])x.sides[w].active.damage+=10;
  const a=counts(()=>core.applyAction(normal,w,copy(actions[i]))),b=counts(()=>core.applyAction(d.state,w,d.action));assert.equal(b.enumeration,a.enumeration);assert.equal(b.reconciliation,a.reconciliation);assert.deepEqual(d.state,normal);
 });
 test(w+' real planner forks preserve every root outcome and no prepared ticket leaks to sibling',()=>{
  const {s,deck}=scene(w),o=P.observe(s,w),world=P.samplePlanningWorlds(o,{ownDeck:deck,opponentHypotheses:P.publicHypotheses(o,32,2)},32,2)[0],root=P.simulate(o,world.scenario,world.seed),actions=root.options(),before=root.scenarioSnapshot();
  for(const [i,a] of actions.entries()){const direct=copy(before),legal=core.legalActions(direct,w),child=root.fork();assert.deepEqual(JSON.parse(JSON.stringify(legal[i])),a);core.applyAction(direct,w,legal[i]);child.step(i);assert.deepEqual(child.scenarioSnapshot(),JSON.parse(JSON.stringify(direct)));assert.deepEqual(root.scenarioSnapshot(),before);}
 });
}
test('ordinary menus, older WebViews and non-battle phases never issue prepared validation tickets',()=>{
 const {s}=scene('player');let actions=core.legalActions(s,'player');let i=actions.findIndex(x=>x.type==='endTurn');assert.equal(core.prepareSimulationAction(copy(s),'player',copy(actions[i]),actions,i),false);
 const old=globalThis.structuredClone;try{globalThis.structuredClone=undefined;actions=core.legalActions(s,'player',true);i=actions.findIndex(x=>x.type==='endTurn');assert.equal(core.prepareSimulationAction(copy(s),'player',copy(actions[i]),actions,i),false);}finally{globalThis.structuredClone=old;}
 s.phase='promote';s.promotionSide='player';actions=core.legalActions(s,'player',true);assert.equal(core.prepareSimulationAction(copy(s),'player',actions[0]||{},actions,0),false);
});
for(const w of ['player','opponent']){
 test(w+' attacks and bookkeeping-changing menus keep full validation',()=>{
  const {s}=scene(w);s.turnNumber=8;s.sides[w].turnCount=4;s.sides[w].active.energy={Lightning:5,Water:5,Psychic:5,Fire:5,Fighting:5,Grass:5};
  const actions=menu(s,w),i=actions.findIndex(x=>x.type==='attack');assert.ok(i>=0);assert.equal(core.prepareSimulationAction(copy(s),w,copy(actions[i]),actions,i),false);
  delete s.sides[w].dp7EmperorAuraUntil;const next=core.legalActions(s,w,true),j=next.findIndex(x=>x.type==='endTurn');assert.equal(s.sides[w].dp7EmperorAuraUntil,0);assert.equal(core.prepareSimulationAction(copy(s),w,copy(next[j]),next,j),false);
 });
 test(w+' graph comparison rejects new hidden properties and alias changes, and tickets cannot survive live observation',()=>{
  const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(x=>x.type==='attach');const d=prepare(s,w,actions,i),normal=copy(s);
  for(const x of [d.state,normal])Object.defineProperty(x,'extraValidationMarker',{value:true,enumerable:false});
  const a=counts(()=>core.applyAction(normal,w,copy(actions[i]))),b=counts(()=>core.applyAction(d.state,w,d.action));assert.equal(b.enumeration,a.enumeration);assert.deepEqual(d.state,normal);
  const q=prepare(s,w,actions,i),stop=core.watchKnowledge(q.state,w,()=>{});try{assert.equal(core.prepareSimulationAction(q.state,w,q.action,actions,i),false);assert.equal(counts(()=>core.applyAction(q.state,w,q.action)).enumeration,1);}finally{stop();}
  s.probeA={n:1};s.probeB={n:1};const aliasedMenu=menu(s,w),j=aliasedMenu.findIndex(a=>a.type==='attach'),z=prepare(s,w,aliasedMenu,j),plain=copy(s);for(const x of [z.state,plain])x.probeB=x.probeA;assert.equal(JSON.stringify(z.state),JSON.stringify(s));assert.equal(counts(()=>core.applyAction(z.state,w,z.action)).enumeration,1);core.applyAction(plain,w,copy(aliasedMenu[j]));assert.deepEqual(z.state,plain);
 });
}
for(const w of ['player','opponent'])test(w+' reconciliation itself can invalidate a previously exact prepared action',()=>{
 const {s}=scene(w),actions=menu(s,w),i=actions.findIndex(x=>x.type==='attach'),d=prepare(s,w,actions,i),normal=copy(s),original=fx.applyContinuousRules;
 try{fx.applyContinuousRules=(state,...args)=>{original(state,...args);state.sides[w].energyUsed=true;};for(const x of [d.state,normal])assert.throws(()=>core.applyAction(x,w,x===d.state?d.action:copy(actions[i])),/only be attached once|Illegal Pocket action/i);assert.deepEqual(d.state,normal);}finally{fx.applyContinuousRules=original;}
});
