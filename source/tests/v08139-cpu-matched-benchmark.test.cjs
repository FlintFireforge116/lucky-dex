'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),C=require(A+'tcg-classic-battle-data'),P=require(A+'tcgp-battle-planning'),AI=require(A+'tcgp-battle-ai'),B=require('../scripts/audit-cpu-tactics.cjs');
const d=C.CLASSIC30_LOANER_DECK,copy=x=>JSON.parse(JSON.stringify(x));
const fresh=(firstSide='player')=>core.createBattle({format:'classic',playerDeck:d,opponentDeck:d,seed:120,firstSide});
function act(s,w,p){const a=core.legalActions(s,w).find(p);assert.ok(a);core.applyAction(s,w,a);}
for(const viewer of ['player','opponent'])test('two trackers isolate private reveal: '+viewer,()=>{
 const s=fresh(viewer),enemy=viewer==='player'?'opponent':'player',a=P.trackBattle(s,viewer),b=P.trackBattle(s,enemy),u=s.sides[viewer],e=s.sides[enemy];
 s.turnNumber=8;u.turnCount=e.turnCount=4;u.active=core.makePokemonSlot('sm10-119',1,viewer+'active');u.active.energy={Darkness:3,Colorless:2};u.energyAvailable=false;e.active=core.makePokemonSlot('base1-60',1,enemy+'active');e.hand=[{cardId:'base1-60',uid:'secret'}];
 // Reconcile counts before the action, without inspecting private cards.
 a.snapshot();b.snapshot();act(s,viewer,x=>x.type==='attack'&&x.attackIndex===0);
 assert.equal(a.snapshot().sides[enemy].knownHand['base1-60'],1);assert.ok(!b.snapshot().recent.some(x=>x.kind==='revealHand'));assert.deepEqual(b.snapshot().sides[enemy].knownHand,{});
 a.stop();assert.throws(()=>a.snapshot(),/stopped/);assert.doesNotThrow(()=>b.snapshot());assert.doesNotThrow(()=>P.trackBattle(s,viewer));assert.throws(()=>P.trackBattle(s,enemy),/already tracked/);b.stop();
});
test('callback failure/mutation cannot affect another observer or committed state',()=>{
 const s=fresh(),baseline=copy(s),packets=[];const bad=core.watchKnowledge(s,'player',p=>{p.invalid.push('player');p.counts.player.handCount=999;p.events.length=0;throw Error('failed');});const good=core.watchKnowledge(s,'opponent',p=>packets.push(p));
 for(const x of [s,baseline])act(x,'player',a=>a.type==='endTurn');assert.deepEqual(s,baseline);assert.equal(bad.isActive(),false);assert.equal(good.isActive(),true);assert.equal(packets.length,1);assert.notEqual(packets[0].counts.player.handCount,999);assert.ok(!packets[0].invalid.includes('player'));
});
for(const tier of AI.DIFFICULTIES)test('player seat explicit '+tier+' uses actual legal menu',()=>{
 const s=fresh(),h=P.trackBattle(s,'player'),other=P.trackBattle(s,'opponent'),session=P.createTacticalSession(d,42,tier,'player');let n=0;const original=globalThis.performance;try{globalThis.performance={now:()=>0};const a=AI.chooseAction(s,'player',tier,0,session.choose);assert.ok(core.legalActions(s,'player').some(x=>AI.sameAction(a,x)));const r=session.summary();assert.equal(r.attempted,1);assert.equal(r.selected+r.fallback,1);assert.equal(Object.values(r.depthCounts).reduce((a,b)=>a+b,0),r.selected);assert.ok(r.achievedTurns<=[1,2,3,5][AI.DIFFICULTIES.indexOf(tier)]);core.applyAction(s,'player',a);}finally{globalThis.performance=original;h.stop();other.stop();}
});
test('player cannot be controlled by an untagged or opposite-side policy',()=>{const s=fresh();let calls=0;const fn=()=>{calls++;return null;};fn.tacticalDifficulty='Expert';AI.chooseAction(s,'player','Expert',0,fn);fn.tacticalViewer='opponent';AI.chooseAction(s,'player','Expert',0,fn);assert.equal(calls,0);});
test('matched tasks use identical lists and all four seat/start permutations; legacy smoke',()=>{const tasks=B.tasks({mode:'legacy'});assert.equal(tasks.length,4);assert.equal(new Set(tasks.map(t=>t.fixture.competitiveSide+'/'+t.fixture.firstSide)).size,4);assert.deepEqual(tasks[0].pair.competitive,tasks[0].pair.random);const g=B.play(tasks[0],{maxActions:4});assert.equal(g.status,'action-cap');assert.equal(g.planner.higher.enabled,false);assert.equal(B.summarize([g]).unresolved,1);assert.throws(()=>B.tasks({mode:'same-tier'}),/settings/);});
test('experimental runner reports both perspectives and does not count incomplete games as wins',()=>{const t=B.tasks({lower:'Beginner',higher:'Beginner'})[0],g=B.play(t,{maxActions:4});assert.equal(g.status,'action-cap');assert.ok(g.planner.higher.enabled&&g.planner.lower.enabled);const s=B.summarize([g]);assert.equal(s.unresolved,1);assert.equal(s.wins.higher+s.wins.lower+s.wins.draw,0);assert.ok(s.planner.higher.attempted+s.planner.lower.attempted>0);});
test('turn limit is not treated as a win and same-tier comparison keeps labels separate',()=>{const g={status:'finished',reason:'turn-limit',winnerStyle:'competitive',planner:{higher:{enabled:true,attempted:1,selected:1,depthCounts:{4:1}},lower:{enabled:false}}},s=B.summarize([g]);assert.equal(s.turnLimit,1);assert.equal(s.wins.higher,0);assert.equal(s.planner.higher.depthCounts[4],1);assert.equal(B.tasks({mode:'same-tier',lower:'Expert',higher:'Expert'}).length,4);});
test('real Energy attachment and retreat history preserve public markers in sampled engine',()=>{
 const s=fresh(),h=P.trackBattle(s,'player'),b=s.sides.player;
 act(s,'player',x=>x.type==='attach'&&x.target==='active');
 const attached=P.trackedObservation(s,'player');assert.ok(attached.sides.player.active.energy);assert.equal(attached.sides.player.active.lastHandEnergyType,b.active.lastHandEnergyType);assert.equal(attached.sides.player.active.lastHandEnergyAttachedTurn,b.active.lastHandEnergyAttachedTurn);
 // Actual retreat when payable; use a legal bench and sufficient retreat Energy.
 b.active.energy={Fighting:4};if(!b.bench.length)b.bench.push({...core.makePokemonSlot('base1-60',1,'bench-fixture'),benchSlot:0});const out=b.active;act(s,'player',x=>x.type==='retreat');assert.equal(out.lastRetreatedTurn,s.turnNumber);const o=P.trackedObservation(s,'player');assert.ok(o.sides.player.bench.some(x=>x.lastRetreatedTurn===s.turnNumber));h.stop();
});
test('audited public history survives materialization and rejects future/invalid values',()=>{
 const s=fresh(),p=s.sides.player.active;p.lastHandEnergyType='Fighting';p.lastHandEnergyAttachedTurn=s.turnNumber;p.lastRetreatedTurn=s.turnNumber;
 const o=P.observe(s,'player'),world=P.samplePlanningWorlds(o,{ownDeck:d,opponentHypotheses:[{deck:d,energyTypes:['Fire','Fighting']}]},42,2)[0],q=P.simulate(o,world.scenario,world.seed).scenarioSnapshot().sides.player.active;
 for(const k of ['lastHandEnergyType','lastHandEnergyAttachedTurn','lastRetreatedTurn'])assert.equal(q[k],p[k]);p.lastRetreatedTurn=s.turnNumber+1;assert.throws(()=>P.observe(s,'player'),/future slot/);p.lastRetreatedTurn=s.turnNumber;p.lastHandEnergyType='invalid';assert.throws(()=>P.observe(s,'player'),/Energy type/);delete p.lastHandEnergyType;assert.throws(()=>P.observe(s,'player'),/missing hand Energy/);
});
