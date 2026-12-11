'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),data=require(A+'tcgp-battle-data'),P=require(A+'tcgp-battle-planning');
const base=data.CLASSIC.CLASSIC30_LOANER_DECK,other=w=>w==='player'?'opponent':'player',ref=(cardId,uid)=>({cardId,uid}),fx=require(A+'tcgp-battle-effects'),pairs=[['bw10-3','bw10-87'],['bw10-27','bw10-79'],['bw10-53','bw10-82']];
function scene(w,id='bw10-3',fossil='bw10-87'){
 const list=[id,id,fossil,...base.slice(3)];assert.ok(data.CLASSIC.validateDeck(list).ok);
 const s=core.createBattle({format:'classic',playerDeck:list,opponentDeck:list,seed:120,firstSide:w});s.phase='battle';s.activeSide=w;s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who],pool=list.map((id,i)=>ref(id,`private-${who}-${i}`));const active=pool.splice(pool.findIndex(r=>r.cardId==='base1-60'),1)[0];b.active=core.makePokemonSlot(active.cardId,1,active.uid);b.bench=[];b.hand=pool.splice(2,1);b.discard=pool.splice(0,2);b.lostZone=[];b.turnCount=4;b.prizes=pool.splice(pool.length-5);b.deck=pool;b.energyTypes=['Fire'];b.energyType='Fire';b.energySupply=Array(240).fill('Fire');b.supporterUsed=false;b.stadiumUsed=false;}
 return {s,b:s.sides[w],list};
}
function call(s,w,i=0){const b=s.sides[w],a=core.legalActions(s,w).find(a=>a.type==='bw10DiscardAbility'&&a.sourceUid===b.discard[i].uid);assert.ok(a);core.applyAction(s,w,a);return a;}
function q(o,list){return P.sampleScenario(o,{ownDeck:list,opponentHypotheses:[{deck:list,energyTypes:['Fire']}]},71);}
function act(s,w,pred){const a=core.legalActions(s,w).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,w)));core.applyAction(s,w,a);return a;}
function exactWorld(s,o){return Object.fromEntries(['player','opponent'].map(w=>{const b=s.sides[w];return [w,{deck:b.deck.map(r=>r.cardId),prizes:b.prizes.filter(r=>!r.faceUp).map(r=>r.cardId),...(w===o.viewer?{energyTail:b.energySupply.slice(o.sides[w].energyPreview.length)}:{hand:b.hand.map(r=>r.cardId),energyTypes:b.energyTypes,energyType:b.energyType,energySupply:b.energySupply})}];}));}
function sim(s,w){const o=P.observe(s,w);return P.simulate(o,exactWorld(s,o),91);}
function slot(id,uid,energy={}){return {...core.makePokemonSlot(id,1,uid),energy};}
function attack(x,i=0){const a=x.options().findIndex(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a>=0,JSON.stringify(x.options()));return a;}
function end(x){const i=x.options().findIndex(a=>a.type==='endTurn');assert.ok(i>=0);x.step(i);}
function backup(b,uid='backup'){b.bench=[{...slot('base1-58',uid,{Fire:1}),benchSlot:0}];b.retreated=false;}
function has(x,type){return x.options().some(a=>a.type===type);}
function installOcto(s,w,id='swsh1-113'){
 const foe=other(w),b=s.sides[w],f=s.sides[foe];b.active=slot(id,'octo-live',{Fighting:2});f.active=slot('base1-60','target-live',{Fire:2});backup(b,'source-backup');backup(f,'target-backup');f.hand=[ref('base1-95','switch-card')];
 act(s,w,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.activeSide,foe);assert.equal(f.active.swsh1Octolock.sourceUid,b.active.uid);return f;
}
for(const w of ['player','opponent']){
 for(const id of ['swsh1-113','swsh45sv-SV073'])test(w+' actual '+id+' Octolock preserves cost and retreat lock but permits Switch',()=>{
  const {s}=scene(w),foe=other(w),f=installOcto(s,w,id),o=P.observe(s,foe),x=sim(s,foe),z=x.scenarioSnapshot();
  assert.equal(o.sides[foe].active.swsh1Octolock.sourceUid,o.sides[w].active.uid);assert.ok(!JSON.stringify(o).includes('octo-live'));assert.equal(core.attackCost(z,foe,data.cardById(f.active.cardId).attacks[1]),'RRCC');assert.equal(has(x,'attack'),false);assert.equal(has(x,'retreat'),false);assert.ok(x.options().some(a=>a.type==='trainer'&&a.cardId==='base1-95'));
  const i=x.options().findIndex(a=>a.type==='trainer'&&a.cardId==='base1-95');x.step(i);if(x.scenarioSnapshot().phase==='choice')x.step(0);assert.equal(x.scenarioSnapshot().sides[foe].active.cardId,'base1-58');assert.equal(x.scenarioSnapshot().sides[foe].bench[0].swsh1Octolock,undefined);
 });
 test(w+' Octolock stops after source switches and never matches a same-card replacement',()=>{
  const {s}=scene(w),foe=other(w),f=installOcto(s,w),x=sim(s,foe);end(x);const i=x.options().findIndex(a=>a.type==='retreat');assert.ok(i>=0,JSON.stringify(x.options()));x.step(i);assert.equal(x.scenarioSnapshot().sides[foe].active.swsh1Octolock,undefined);end(x);assert.ok(has(x,'attack'));assert.ok(has(x,'retreat'));
  f.active.swsh1Octolock.sourceUid='departed-source';s.sides[w].active.uid='replacement-same-card';const o=P.observe(s,foe),y=sim(s,foe);assert.match(o.sides[foe].active.swsh1Octolock.sourceUid,/departed/);assert.ok(has(y,'attack'));assert.ok(has(y,'retreat'));
 });
 test(w+' actual Mean Look retains active-source identity, including a departed source',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('neo1-24','murkrow',{Darkness:1});f.active=slot('base1-60','target',{Fire:2});backup(f);f.hand=[ref('base1-95','switch-card')];act(s,w,a=>a.type==='attack'&&a.attackIndex===0);
  let x=sim(s,foe);assert.ok(!has(x,'retreat'));assert.ok(!x.options().some(a=>a.type==='trainer'&&a.cardId==='base1-95'));assert.ok(has(x,'attack'));
  f.active.neoMeanLook.sourceUid='old-murkrow';x=sim(s,foe);assert.ok(has(x,'retreat'));assert.ok(x.options().some(a=>a.type==='trainer'&&a.cardId==='base1-95'));
 });
 test(w+' actual Jaw Clamp restricts switching until the correct expiry',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('neo1-31','croconaw',{Water:3});f.active=slot('sv2-143','target',{Fire:4});backup(f);f.hand=[ref('base1-95','switch-card')];act(s,w,a=>a.type==='attack'&&a.attackIndex===1);const x=sim(s,foe);assert.equal(x.scenarioSnapshot().sides[foe].active.neoJawClamp.expiresTurn,9);assert.ok(!has(x,'retreat'));assert.ok(!x.options().some(a=>a.type==='trainer'&&a.cardId==='base1-95'));end(x);end(x);assert.ok(has(x,'retreat'));
 });
 test(w+' Spider Web with a benched or departed source follows current engine semantics',()=>{
  const {s,b}=scene(w),foe=other(w);b.active.energy={Fire:2};backup(b);const f=s.sides[foe];backup(f,'web-source');b.active.neoWebLock={sourceUid:f.bench[0].uid,side:foe};let x=sim(s,w);assert.ok(has(x,'retreat'));b.active.neoWebLock.sourceUid=f.active.uid;x=sim(s,w);assert.ok(!has(x,'retreat'));b.active.neoWebLock.sourceUid='gone';x=sim(s,w);assert.ok(has(x,'retreat'));
 });
 test(w+' Freeze and Scary Face do not depend on surviving attacker; Amnesia is named and timed',()=>{
  const {s,b}=scene(w);b.active.energy={Fire:2};backup(b);b.active.neoAttackLock={sourceUid:'departed'};let x=sim(s,w);assert.ok(!has(x,'attack'));assert.ok(has(x,'retreat'));delete b.active.neoAttackLock;
  b.active.neoScaryFace={sourceUid:'departed',expiresTurn:8};x=sim(s,w);assert.ok(!has(x,'attack'));assert.ok(!has(x,'retreat'));end(x);end(x);assert.ok(has(x,'attack'));assert.ok(has(x,'retreat'));delete b.active.neoScaryFace;
  const a=data.cardById(b.active.cardId).attacks[1];b.active.neoAmnesia={attackName:a.name,expiresTurn:8};x=sim(s,w);assert.ok(!x.options().some(a=>a.type==='attack'&&a.attackIndex===1));assert.ok(x.options().some(a=>a.type==='attack'&&a.attackIndex===0));end(x);end(x);assert.ok(x.options().some(a=>a.type==='attack'&&a.attackIndex===1));
 });
 test(w+' actual Screech increases later attack damage but expires',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('neo1-31','croconaw',{Water:3});f.active=slot('sv2-143','target');act(s,w,a=>a.type==='attack'&&a.attackIndex===0);const x=sim(s,foe);assert.equal(x.scenarioSnapshot().sides[foe].active.neoScreech.expiresTurn,10);end(x);const i=attack(x,1);delete f.active.neoScreech;const y=sim(s,foe);end(y);x.step(i);y.step(attack(y,1));assert.equal(y.scenarioSnapshot().sides[foe].active.damage,30);assert.equal(x.scenarioSnapshot().sides[foe].active.damage,50);
 });
 test(w+' strict source projection and no hidden UID reads',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active.swsh1Octolock={sourceUid:f.active.uid,sourceSide:foe,fromAttack:true};const good=P.observe(s,w),trap=new Proxy({},{get(){throw Error('hidden read');}});f.hand=f.hand.map(()=>trap);b.deck=b.deck.map(()=>trap);assert.deepEqual(P.observe(s,w),good);
  b.active.swsh1Octolock.sourceSide=w;assert.throws(()=>P.observe(s,w),/linked attack side/);b.active.swsh1Octolock.sourceSide=foe;b.active.swsh1Octolock.secret='private';assert.throws(()=>P.observe(s,w),/unsupported linked attack effect/);delete b.active.swsh1Octolock.secret;
  b.active.neoJawClamp={sourceUid:f.active.uid,expiresTurn:10};assert.throws(()=>P.observe(s,w),/linked attack timer/);delete b.active.neoJawClamp;Object.defineProperty(b.active.swsh1Octolock,'sourceUid',{get(){throw Error('accessor invoked');}});assert.throws(()=>P.observe(s,w),/linked attack field/);
 });
 test(w+' four-turn Expert replan preserves linked attack identities',()=>{
  const {s,b,list}=scene(w),foe=other(w),t=P.trackBattle(s,w),clock=globalThis.performance;try{b.active.swsh1Octolock={sourceUid:s.sides[foe].active.uid,sourceSide:foe,fromAttack:true};b.active.sm11AttackEffectKeys=['swsh1Octolock'];b.active.neoAmnesia={attackName:'Flame Tail',expiresTurn:8};globalThis.performance={now:()=>0};const h=P.createTacticalSession(list,42,'Expert',w),next=h.choose(s,core.legalActions(s,w),0);assert.ok(next,JSON.stringify(h.summary()));assert.ok(h.summary().achievedTurns>=4,JSON.stringify(h.summary()));}finally{globalThis.performance=clock;t.stop();}
 });
}
for(const w of ['player','opponent']){
 test(w+' Octolock and historical locks remove false immediate and one-Energy threat estimates',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('base1-60','attacker',{Fire:2});f.active=slot('base1-60','target');f.active.damage=10;
  let score=P.evaluatePosition(P.observe(s,w),true);assert.ok(score.enemy.knockoutExposure<0);assert.ok(score.own.attackPressure>0);
  b.active.swsh1Octolock={sourceUid:f.active.uid,sourceSide:foe,fromAttack:true};score=P.evaluatePosition(P.observe(s,w),true);assert.equal(score.enemy.knockoutExposure,0);assert.equal(score.enemy.futureKnockoutExposure,0);assert.equal(score.own.attackPressure,0);
  b.active.energy.Fire=3;score=P.evaluatePosition(P.observe(s,w),true);assert.ok(score.enemy.futureKnockoutExposure<0);delete b.active.swsh1Octolock;b.active.neoAttackLock={sourceUid:'departed'};score=P.evaluatePosition(P.observe(s,w),true);assert.equal(score.own.attackPressure,0);assert.equal(score.enemy.knockoutExposure,0);assert.equal(score.enemy.futureKnockoutExposure,0);
 });
 test(w+' Screech improves audited plain-attack KO ordering without inventing repeatable damage',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('base1-60','attacker',{Fire:2});f.active=slot('sv2-143','target');f.active.damage=100;
  const x=sim(s,w),i=attack(x,1),score=x.orderScore(x.options()[i],true);
  f.active.neoScreech={sourceUid:'old-source',expiresTurn:8};const y=sim(s,w),j=attack(y,1);assert.ok(y.orderScore(y.options()[j],true)>score);assert.equal(P.evaluatePosition(P.observe(s,w),true).enemy.twoHitExposure,0);y.step(j);assert.ok(y.scenarioSnapshot().log.some(l=>l.type==='attack'&&l.damage===50));
  f.active.neoScreech.expiresTurn=7;const expired=sim(s,w);assert.equal(expired.orderScore(expired.options()[attack(expired,1)],true),score);
  f.active.damage=70;f.active.neoScreech.expiresTurn=8;assert.equal(P.evaluatePosition(P.observe(s,w),true).enemy.twoHitExposure,0);
 });
}
