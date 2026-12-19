'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{Worker}=require('node:worker_threads');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),ai=require(A+'tcgp-battle-ai');
const deck=classic.CLASSIC30_LOANER_DECK,viewer='opponent',dir=path.resolve(__dirname,A);
function fresh(){const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});p.trackBattle(s,viewer);return s;}
const menu=s=>core.legalActions(s,viewer);
function browserWorker(){
 // Execute the actual browser bootstrap and bundled scripts in a dedicated
 // Node worker's separate global realm, with browser importScripts semantics.
 const w=new Worker(`const {parentPort,workerData}=require('node:worker_threads'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const listeners=[];const c=vm.createContext({console,performance,WorkerGlobalScope:class {static [Symbol.hasInstance](){return true;}},postMessage:m=>parentPort.postMessage(m),addEventListener:(k,f)=>{if(k==='message')listeners.push(f);}});
 c.importScripts=(...files)=>{for(const f of files)vm.runInContext(fs.readFileSync(path.join(workerData,f),'utf8'),c,{filename:f});};
 parentPort.on('message',data=>listeners.forEach(f=>f({data})));
 c.importScripts('tcgp-battle-planning-worker.js');`,{eval:true,workerData:dir});
 const adapter={postMessage:m=>w.postMessage(m),terminate:()=>w.terminate()};w.on('message',data=>adapter.onmessage?.({data}));w.on('error',error=>{adapter.error=error;adapter.onerror?.(error);});return adapter;
}
test('real dedicated worker imports all browser assets and reproduces Intermediate decision without leaking live state',{timeout:90000},async t=>{
 // Correctness is independent of host scheduling. Keep actual worker messages,
 // search limits and heartbeat; drive transport watchdog time separately below.
 t.mock.timers.enable({apis:['setTimeout']});
 const s=fresh(),m=menu(s),expected=p.createTacticalSession(deck,42,'Intermediate').choose(s,m,0),session=p.createTacticalSession(deck,42,'Intermediate');
 let transport,posted,heartbeats=0;const w=p.createWorkerSearch(()=>{transport=browserWorker();const send=transport.postMessage;transport.postMessage=m=>{posted=m;send(m);};return transport;});
 const tick=setInterval(()=>heartbeats++,5);
 try{const proposal=await session.chooseAsync(s,m,0,w.search);assert.ok(proposal,JSON.stringify(session.summary())+' '+String(transport.error));assert.deepEqual(proposal,expected);assert.ok(m.includes(proposal));assert.ok(heartbeats>0);assert.equal(session.summary().selected,1);assert.equal(posted.task.observation.sides.player.hand,undefined);assert.equal(posted.task.observation.sides.player.deck,undefined);assert.equal(posted.task.observation.rngState,undefined);assert.equal(posted.task.observation.log,undefined);assert.deepEqual(posted.task.deck,deck);assert.deepEqual(Object.keys(posted.task).sort(),['config','deck','difficulty','next','observation']);const policy=(_state,legal)=>p.mapLiveRoot(proposal,legal);Object.defineProperties(policy,{tacticalDifficulty:{value:'Intermediate'},tacticalViewer:{value:viewer}});const chosen=ai.chooseAction(s,viewer,'Intermediate',0,policy);assert.deepEqual(chosen,proposal);core.applyAction(s,viewer,chosen);assert.ok(s.sides.opponent.active.energy.Fighting>0);
 // Reuse the loaded worker for the actual live Expert configuration. A
 // deadline-limited search may legitimately return no complete plan.
 const e=fresh(),em=menu(e),expert=p.createTacticalSession(deck,42,'Expert'),b=heartbeats,answer=await expert.chooseAsync(e,em,0,w.search),r=expert.summary();
 assert.ok(heartbeats>b);assert.equal(r.attempted,1);assert.ok(r.expanded<=512);assert.equal(posted.task.config.strategicEvaluation,true);assert.ok(r.achievedTurns<=5);
 if(answer){assert.ok(em.includes(answer));assert.equal(r.selected,1);}else {assert.equal(r.selected,0);assert.ok(Object.keys(r.reasons).every(k=>['time-limit','no-complete-plan','unmapped'].includes(k)),JSON.stringify(r));}
 }
 finally{clearInterval(tick);w.close();}
});
test('worker unavailable falls back without a synchronous search',async()=>{const w=p.createWorkerSearch(()=>{throw Error('unsupported');}),s=fresh(),h=p.createTacticalSession(deck,42,'Expert');assert.equal(await h.chooseAsync(s,menu(s),0,w.search),null);assert.equal(h.summary().reasons['worker-unavailable'],1);assert.equal(h.summary().expanded,0);w.close();});
test('cancel resolves pending work; late and wrong-ID replies cannot win',async()=>{let fake;const w=p.createWorkerSearch(()=>fake={postMessage(m){this.sent=m;},terminate(){this.ended=true;}});fake.onmessage({data:{kind:'lucky-tactical-ready'}});const result=w.search({observation:p.trackedObservation(fresh(),viewer),deck,next:42,difficulty:'Expert',config:{maxMs:500}});fake.onmessage({data:{kind:'lucky-tactical-result',id:999,result:{reason:'bad'}}});w.close();assert.equal((await result).reason,'worker-cancelled');fake.onmessage({data:{kind:'lucky-tactical-result',id:fake.sent.id,result:{reason:'bad'}}});assert.ok(fake.ended);assert.equal((await w.search({config:{}})).reason,'worker-unavailable');});
test('stale observation and duplicate pending searches cannot select a root',async()=>{const s=fresh(),m=menu(s),h=p.createTacticalSession(deck,42,'Intermediate');let resolve;const task=h.chooseAsync(s,m,0,()=>new Promise(r=>resolve=r));assert.equal(await h.chooseAsync(s,m,1,()=>{throw Error('duplicate');}),null);s.turnNumber++;resolve({reason:'complete',action:m[0],hasProposal:true,depth:2,expanded:1});assert.equal(await task,null);assert.equal(h.summary().reasons['stale-observation'],1);assert.equal(h.summary().selected,0);});
test('worker bootstrap tracks exact Classic script registration order and main UI guards stale results',()=>{const html=fs.readFileSync(path.join(dir,'index.html'),'utf8'),boot=fs.readFileSync(path.join(dir,'tcgp-battle-planning-worker.js'),'utf8'),ui=fs.readFileSync(path.join(dir,'tcgp-battle-ui.js'),'utf8');const main=[...html.matchAll(/<script src="(tcg-classic-[^"]+)"/g)].map(m=>m[1]),worker=[...boot.matchAll(/'(tcg-classic-[^']+)'/g)].map(m=>m[1]);assert.deepEqual(worker,main.slice(0,main.indexOf('tcg-classic-battle-data.js')+1));assert.match(ui,/if\(currentBattle!==battle\|\|screen!=='battle'\)return;\s*if\(plannerSession!==session\|\|plannerWorker!==worker\)\{cpuPending=false;renderBattle\(\);maybeCpu\(count\);return;\}\s*if\(battle.turnNumber!==turn\|\|battle.phase!==phase\|\|battle.log.length!==before\|\|cpuActions!==count\|\|!cpuOwnsNextAction\(\)\|\|battleOverlay==='evaluation'\)\{[^}]+return;\}/);assert.match(ui,/mapLiveRoot\(proposal,legal\)/);assert.match(ui,/if\(next!=='battle'\)stopPlannerWorker\(\)/);});

test('worker boundary rejects live states, forged observations and extra payload fields before posting',async()=>{let fake;const w=p.createWorkerSearch(()=>fake={postMessage(){throw Error('private payload posted');},terminate(){}});fake.onmessage({data:{kind:'lucky-tactical-ready'}});const s=fresh(),observation=p.trackedObservation(s,viewer),base={deck,next:42,difficulty:'Expert',config:{maxMs:500}};try{for(const task of [{...base,observation:s},{...base,observation:structuredClone(observation)},{...base,observation,liveState:s},{...base,observation,config:{maxMs:s}}])assert.equal((await w.search(task)).reason,'worker-invalid-task');}finally{w.close();}});

// Exercise the unmodified production watchdog with virtual time, independently
// of real worker startup, catalogue load, CPU scheduling or CI contention.
test('worker startup watchdog expires at 20 seconds and cancels pending work',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let fake;const w=p.createWorkerSearch(()=>fake={postMessage(){assert.fail('unready worker received task');},terminate(){this.ended=true;}});
 try{const pending=w.search({observation:p.trackedObservation(fresh(),viewer),deck,next:42,difficulty:'Intermediate',config:{maxNodes:256}});t.mock.timers.tick(19999);assert.equal(fake.ended,undefined);t.mock.timers.tick(1);assert.equal((await pending).reason,'worker-timeout');assert.ok(fake.ended);assert.equal((await w.search({config:{}})).reason,'worker-unavailable');}finally{w.close();}
});
test('ready worker watchdog preserves tier deadline and accepts timely replies',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});let fake;const w=p.createWorkerSearch(()=>fake={postMessage(m){this.sent=m;},terminate(){this.ended=true;}});
 const task={observation:p.trackedObservation(fresh(),viewer),deck,next:42,difficulty:'Expert',config:{maxMs:2500}};
 try{const first=w.search(task);t.mock.timers.tick(19000);fake.onmessage({data:{kind:'lucky-tactical-ready'}});assert.ok(fake.sent);t.mock.timers.tick(3999);assert.equal(fake.ended,undefined);const result={reason:'complete',expanded:1};fake.onmessage({data:{kind:'lucky-tactical-result',id:fake.sent.id,result}});assert.deepEqual(await first,result);t.mock.timers.tick(10000);assert.equal(fake.ended,undefined);const second=w.search(task);t.mock.timers.tick(3999);assert.equal(fake.ended,undefined);t.mock.timers.tick(1);assert.equal((await second).reason,'worker-timeout');assert.ok(fake.ended);}finally{w.close();}
});
