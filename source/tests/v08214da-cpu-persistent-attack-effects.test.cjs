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
for(const w of ['player','opponent']){
 test(w+' actual Counter Punch persists and retaliatory KO is penalized',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('dp6-99','hitmonchan',{Fighting:1});f.active=slot('base1-60','ponyta',{Fire:2});f.bench=[{...slot('base1-58','backup'),benchSlot:0}];
  act(s,w,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(s.activeSide,foe);assert.equal(b.active.retaliate.amount,40);
  const x=sim(s,foe),i=attack(x,1),risk=x.orderScore(x.options()[i],true);assert.equal(x.scenarioSnapshot().sides[w].active.retaliate.amount,40);
  const effect=b.active.retaliate;delete b.active.retaliate;const plain=sim(s,foe);assert.ok(risk<plain.orderScore(plain.options()[attack(plain,1)],true)-80);b.active.retaliate=effect;
  x.step(i);assert.ok(x.scenarioSnapshot().log.some(l=>l.type==='retaliate'&&l.amount===40));assert.equal(x.scenarioSnapshot().sides[foe].active,null);
 });
 test(w+' reflection and Metal Goggles follow engine damage',()=>{
  const {s,b}=scene(w),foe=other(w);b.active=slot('base1-60','ponyta',{Fire:2});s.sides[foe].active=slot('sv2-143','mabosstiff');const d=s.sides[foe].active;d.retaliate={type:'retaliateDamage',target:'self',duration:'opponentTurn',amount:0,reflectActual:true,sm10Counters:true,expiresTurn:8};
  const x=sim(s,w),i=attack(x,1),risk=x.orderScore(x.options()[i],true);x.step(i);assert.equal(x.scenarioSnapshot().sides[w].active.damage,30);
  b.active.tool=ref('sm9-148','goggles'); // Metal Goggles requires a Metal Pokémon.
  b.active=slot('base1-60','ponyta',{Fire:2});b.active.typeOverride={type:'Metal',expiresTurn:8};b.active.tool=ref('sm9-148','goggles');
  const y=sim(s,w),j=attack(y,1);assert.ok(y.orderScore(y.options()[j],true)>risk);y.step(j);assert.equal(y.scenarioSnapshot().sides[w].active.damage,0);
 });
 test(w+' actual Swords Dance bonus boosts KO hint only on matching turn',()=>{
  const {s,b}=scene(w),foe=other(w);b.active=slot('base2-10','scyther',{Grass:3});s.sides[foe].active=slot('base1-60','ponyta');
  act(s,w,a=>a.type==='attack'&&a.attackIndex===0);assert.deepEqual(b.active.nextAttackBonuses,[{attackName:'Slash',amount:30,turn:10}]);
  const x=sim(s,foe);end(x);const i=attack(x,1);assert.ok(x.orderScore(x.options()[i],true)>=1300);x.step(i);assert.ok(x.scenarioSnapshot().log.some(l=>l.type==='attack'&&l.attack==='Slash'&&l.damage===60));
 });
 test(w+' expired or differently named bonuses are not counted',()=>{
  const {s,b}=scene(w),foe=other(w);b.active=slot('base2-10','scyther',{Grass:3});s.sides[foe].active=slot('base1-60','ponyta');
  let x=sim(s,w),i=attack(x,1),baseScore=x.orderScore(x.options()[i],true);
  b.active.nextAttackBonuses=[{attackName:'Slash',amount:30,turn:7},{attackName:'Swords Dance',amount:30,turn:8}];x=sim(s,w);assert.equal(x.orderScore(x.options()[attack(x,1)],true),baseScore);
  b.active.stackedAttackBonuses={Slash:30};x=sim(s,w);assert.ok(x.orderScore(x.options()[attack(x,1)],true)>baseScore+250);
 });
 test(w+' actual healing lock remains active then expires',()=>{
  const {s,b}=scene(w),foe=other(w);b.active=slot('sm5-172','lunala',{Psychic:4});s.sides[foe].active=slot('sv2-143','mabosstiff');act(s,w,a=>a.type==='attack'&&a.attackIndex===0);const x=sim(s,foe);let z=x.scenarioSnapshot();assert.equal(z.sides[foe].active.healingBlockedUntil,9);assert.equal(fx.healingIsBlocked(z,z.sides[foe].active,data.cardById),true);end(x);z=x.scenarioSnapshot();assert.equal(fx.healingIsBlocked(z,z.sides[foe].active,data.cardById),false);
 });
 test(w+' attachment trap counters on hand but not normal Zone',()=>{
  const {s,b}=scene(w),foe=other(w);b.active=slot('sv2-143','mabosstiff');b.energyAvailable=true;b.energyUsed=false;b.handEnergyUsed=false;b.hand=[ref('base1-98','handfire')];b.active.energyAttachStatusTrap={damageCounters:80,neo3TriggeredPoison:false,expiresTurn:8};
  const x=sim(s,w),a=x.options().find(a=>a.type==='attachSpecial'&&a.target==='active'),zone=x.options().find(a=>a.type==='attach'&&a.target==='active');assert.ok(a&&zone,JSON.stringify(x.options()));
  const trapScore=x.orderScore(a,true),zscore=x.orderScore(zone,true);const y=x.fork();x.step(x.options().findIndex(v=>v.type==='attachSpecial'&&v.target==='active'));assert.equal(x.scenarioSnapshot().sides[w].active.damage,80);y.step(y.options().findIndex(v=>v.type==='attach'&&v.target==='active'));assert.equal(y.scenarioSnapshot().sides[w].active.damage,0);assert.ok(trapScore<zscore);
 });
 test(w+' strict public fields and hidden-zone isolation',()=>{
  const {s,b,list}=scene(w),foe=other(w);b.active.retaliate={type:'retaliateDamage',amount:40,duration:'opponentTurn',expiresTurn:9};const good=P.observe(s,w);const trap=new Proxy({}, {get(){throw Error('private read');}});s.sides[foe].hand=s.sides[foe].hand.map(()=>trap);b.deck=b.deck.map(()=>trap);assert.deepEqual(P.observe(s,w),good);
  b.active.retaliate.secret='hidden';assert.throws(()=>P.observe(s,w),/unsupported persistent attack effect/);delete b.active.retaliate.secret;
  b.active.retaliate.expiresTurn=11;assert.throws(()=>P.observe(s,w),/persistent attack timer/);b.active.retaliate.expiresTurn=9;
  b.active.nextAttackBonuses=[{attackName:'not a printed name',amount:30,turn:8}];assert.throws(()=>P.observe(s,w),/attack name/);delete b.active.nextAttackBonuses;
  Object.defineProperty(b.active.retaliate,'amount',{enumerable:true,get(){throw Error('accessor invoked');}});assert.throws(()=>P.observe(s,w),/persistent attack field/);
 });
 test(w+' full Expert replan with persistent attack state',()=>{
  const {s,b,list}=scene(w),t=P.trackBattle(s,w),clock=globalThis.performance;try{b.active.nextAttackBonuses=[{attackName:'Flame Tail',amount:30,turn:8}];b.active.energyAttachStatusTrap={status:'sleep',neo3TriggeredPoison:false,expiresTurn:8};s.sides[other(w)].active.retaliate={type:'retaliateDamage',amount:40,duration:'opponentTurn',expiresTurn:8};s.sides[other(w)].active.sm11AttackEffectKeys=['retaliate'];globalThis.performance={now:()=>0};const h=P.createTacticalSession(list,42,'Expert',w),next=h.choose(s,core.legalActions(s,w),0);assert.ok(next,JSON.stringify(h.summary()));assert.ok(h.summary().achievedTurns>=4,JSON.stringify(h.summary()));}finally{globalThis.performance=clock;t.stop();}
 });
}
for(const w of ['player','opponent']){
 test(w+' actual Spark Trap inflicts counters even on a knockout',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('swsh7-59','dracozolt',{Lightning:1});f.active=slot('sv2-143','mabosstiff',{Darkness:3});f.bench=[{...slot('base1-58','backup'),benchSlot:0}];b.active.damage=240;b.bench=[{...slot('base1-58','their-backup'),benchSlot:0}];
  act(s,w,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(b.active.swsh7SparkTrapUntil,9);const x=sim(s,foe),i=attack(x,1);const score=x.orderScore(x.options()[i],true);delete b.active.swsh7SparkTrapUntil;const y=sim(s,foe);assert.ok(score<y.orderScore(y.options()[attack(y,1)],true));x.step(i);assert.ok(x.scenarioSnapshot().log.some(l=>l.type==='swsh7SparkTrap'&&l.amount===120));
 });
 test(w+' actual Electrified Incisors carries attachment trap to opponent turn',()=>{
  const {s,b}=scene(w),foe=other(w),f=s.sides[foe];b.active=slot('me1-51','pachirisu',{Lightning:1});f.active=slot('sv2-143','mabosstiff');act(s,w,a=>a.type==='attack'&&a.attackIndex===0);assert.equal(f.active.energyAttachStatusTrap.damageCounters,80);f.hand=[ref('base1-98','handfire')];f.handEnergyUsed=false;const x=sim(s,foe),i=x.options().findIndex(a=>a.type==='attachSpecial'&&a.target==='active');assert.ok(i>=0);x.step(i);assert.equal(x.scenarioSnapshot().sides[foe].active.damage,f.active.damage+80);
 });
 test(w+' retreat retaliation damages incoming Pokemon only before expiry',()=>{
  const {s,b}=scene(w),foe=other(w);b.active.energy={Fire:1};b.retreated=false;b.bench=[{...slot('sv2-143','backup'),benchSlot:0}];s.sides[foe].active.retreatRetaliation={amount:40,expiresTurn:8};let x=sim(s,w),i=x.options().findIndex(a=>a.type==='retreat');assert.ok(i>=0);const score=x.orderScore(x.options()[i],true);s.sides[foe].active.retreatRetaliation.expiresTurn=7;const y=sim(s,w),j=y.options().findIndex(a=>a.type==='retreat');assert.ok(score<y.orderScore(y.options()[j],true));x.step(i);y.step(j);assert.equal(x.scenarioSnapshot().sides[w].active.damage,40);assert.equal(y.scenarioSnapshot().sides[w].active.damage,0);
 });
 test(w+' hand Energy restrictions preserve Zone option and expire',()=>{
  const {s,b}=scene(w);b.hand=[ref('base1-98','handfire')];b.energyAvailable=true;b.energyUsed=false;b.handEnergyUsed=false;for(const k of ['swsh2NoHandEnergyUntil','ex5NoHandEnergyUntil','xy4NoHandEnergyUntil']){b.active[k]=8;const x=sim(s,w);assert.ok(x.options().some(a=>a.type==='attach'));assert.ok(!x.options().some(a=>a.type==='attachSpecial'));end(x);end(x);assert.ok(x.options().some(a=>a.type==='attachSpecial'));delete b.active[k];}
 });
 test(w+' side and slot healing blocks survive projection without conflation',()=>{
  const {s,b}=scene(w),foe=other(w);b.founjaNoHealUntil=8;b.active.sm1NoHealUntil=9;b.bench=[{...slot('base1-58','backup'),benchSlot:0}];const x=sim(s,w);let z=x.scenarioSnapshot();assert.ok(fx.healingIsBlocked(z,z.sides[w].bench[0],data.cardById));assert.ok(!fx.healingIsBlocked(z,z.sides[foe].active,data.cardById));end(x);z=x.scenarioSnapshot();assert.ok(!fx.healingIsBlocked(z,z.sides[w].bench[0],data.cardById));assert.ok(fx.healingIsBlocked(z,z.sides[w].active,data.cardById));end(x);z=x.scenarioSnapshot();assert.ok(!fx.healingIsBlocked(z,z.sides[w].active,data.cardById));
 });
}
for(const w of ['player','opponent'])test(w+' actual Extra Comet Punch repeats at boosted damage',()=>{
 const {s,b}=scene(w),foe=other(w);b.active=slot('ex10-36','clefable',{Fire:2});s.sides[foe].active=slot('sv2-143','mabosstiff');act(s,w,a=>a.type==='attack'&&a.attackIndex===1);const x=sim(s,foe);end(x);const i=attack(x,1);assert.ok(x.orderScore(x.options()[i],true)>=1060);x.step(i);assert.ok(x.scenarioSnapshot().log.some(l=>l.type==='attack'&&l.attack==='Extra Comet Punch'&&l.damage===60));
});
