'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),effects=require(A+'tcgp-battle-effects');
const deck=classic.CLASSIC30_LOANER_DECK,other=w=>w==='player'?'opponent':'player',filler='base1-60';
function scene(viewer='opponent',id='base1-7'){
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:who+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(who===viewer?id:'base1-60',1,who+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function bench(s,who,id){const slot=core.makePokemonSlot(id,1,who+'-b'+s.sides[who].bench.length);slot.benchSlot=s.sides[who].bench.length;s.sides[who].bench.push(slot);return slot;}
function scenario(o){const q={};for(const who of ['player','opponent']){const b=o.sides[who];q[who]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(who===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
function hand(s,w,...ids){s.sides[w].hand=ids.map((cardId,i)=>({uid:w+'hand'+i,cardId}));}
function simFor(s,change){const o=p.observe(s,s.activeSide),q=scenario(o);if(change)change(q);return p.simulate(o,q,71);}
function ranked(s){const sim=simFor(s),menu=sim.options();return {sim,menu,score:(type,id,risk=true)=>{const a=menu.find(a=>a.type===type&&a.cardId===id);assert.ok(a,JSON.stringify(menu));const before=sim.scenarioSnapshot(),n=sim.orderScore(a,risk);assert.deepEqual(sim.scenarioSnapshot(),before);return n;}};}
function find(r,type,id,predicate=()=>true){const a=r.menu.find(a=>a.type===type&&a.cardId===id&&predicate(a));assert.ok(a,JSON.stringify(r.menu));return a;}
function score(r,a){const before=r.sim.scenarioSnapshot(),n=r.sim.orderScore(a,true);assert.deepEqual(r.sim.scenarioSnapshot(),before);return n;}
function play(sim,predicate){const actions=sim.options(),i=actions.findIndex(predicate);assert.ok(i>=0,JSON.stringify(actions));sim.step(i);}
function engineScene(w,id='swsh7-55'){const s=scene(w);bench(s,w,'swsh7-54');bench(s,w,'base1-58').energy={Lightning:1};hand(s,w,id);s.sides[w].energyDiscard={Lightning:1};return s;}
function evolve(r,id){play(r.sim,a=>a.type==='evolve'&&a.cardId===id);}
function activate(r,id){play(r.sim,a=>a.type==='ability'&&a.cardId===id);}
function drawScene(w,n=3){const s=scene(w,'swsh9-121');hand(s,w,...Array(n).fill('base1-91'));s.sides[w].deck.push({uid:'extra',cardId:filler},{uid:'extra2',cardId:filler});return s;}
function legacyScene(w){const s=scene(w,'swsh7-55');bench(s,w,'base1-58').energy={Lightning:1};bench(s,w,'base1-58').energy={Lightning:4};s.sides[w].energyDiscard={Lightning:1};return s;}
function choice(sim,predicate){const a=sim.options().find(predicate);assert.ok(a,JSON.stringify(sim.options()));return a;}
function order(sim,a,risk=true){const before=sim.scenarioSnapshot(),v=sim.orderScore(a,risk);assert.deepEqual(sim.scenarioSnapshot(),before);return v;}
for(const w of ['player','opponent']){
 test(w+' play productive Basic before two-card refill, then actually draw three',()=>{const s=drawScene(w);s.sides[w].hand[0].cardId='base1-58';const r=ranked(s),a=find(r,'bench','base1-58');assert.ok(score(r,a)>r.score('ability','swsh9-121'));assert.equal(r.score('ability','swsh9-121',false),40);play(r.sim,x=>x.type==='bench');assert.ok(order(r.sim,choice(r.sim,x=>x.type==='ability'))>60);activate(r,'swsh9-121');assert.equal(r.sim.scenarioSnapshot().sides[w].hand.length,5);assert.equal(r.sim.scenarioSnapshot().sides[w].deck.length,4);});
 test(w+' defer three-card refill for useful held evolution',()=>{const s=drawScene(w,2);bench(s,w,'base1-58');s.sides[w].hand[0].cardId='base1-14';const r=ranked(s),a=find(r,'evolve','base1-14');assert.ok(score(r,a)>r.score('ability','swsh9-121'));});
 test(w+' avoid deferral for low-value duplicate bench',()=>{const s=drawScene(w);bench(s,w,'base1-58');s.sides[w].hand[0].cardId='base1-58';const r=ranked(s);assert.ok(r.score('ability','swsh9-121')>r.score('bench','base1-58'));});
 test(w+' preserve emergency four-card refill',()=>{const s=drawScene(w,1);s.sides[w].hand[0].cardId='base1-58';const r=ranked(s);assert.ok(r.score('ability','swsh9-121')>r.score('bench','base1-58'));});
 test(w+' no defer if extra draw would empty deck',()=>{const s=drawScene(w);s.sides[w].deck.length=3;s.sides[w].hand[0].cardId='base1-58';const r=ranked(s);assert.ok(r.score('ability','swsh9-121')>r.score('bench','base1-58'));});
 test(w+' legacy acceleration root matches direct descriptor priority',()=>{const s=legacyScene(w),r=ranked(s);const n=r.score('ability','swsh7-55');s.sides[w].active.cardId='swsh8-280';s.sides[w].active.stack=['swsh8-280'];const d=ranked(s),a=find(d,'ability','swsh8-280',a=>a.effectBenchIndex===0);assert.equal(n,score(d,a));assert.ok(n>40);});
 test(w+' legacy source and target ordering completes productive attachment',()=>{const r=ranked(legacyScene(w));activate(r,'swsh7-55');const sim=r.sim,a=choice(sim,x=>x.choiceOption===0),z=choice(sim,x=>x.choiceSkip);assert.ok(order(sim,a)>order(sim,z));play(sim,x=>x.choiceOption===0);const good=choice(sim,x=>x.choiceBenchIndex===0),bad=choice(sim,x=>x.choiceBenchIndex===1);assert.ok(order(sim,good)>order(sim,bad));assert.equal(order(sim,good,false),25);play(sim,x=>x.choiceBenchIndex===0);assert.equal(sim.scenarioSnapshot().sides[w].bench[0].energy.Lightning,2);assert.equal(sim.scenarioSnapshot().sides[w].energyDiscard.Lightning,0);assert.ok(!sim.options().some(x=>x.type==='ability'&&x.cardId==='swsh7-55'));});
 test(w+' legacy source may skip if both targets saturated',()=>{const s=legacyScene(w);s.sides[w].bench[0].energy={Lightning:4};const r=ranked(s);activate(r,'swsh7-55');const sim=r.sim;assert.ok(order(sim,choice(sim,x=>x.choiceSkip))>order(sim,choice(sim,x=>x.choiceOption===0)));});
 test(w+' legacy scoring independent of sampled deck contents',()=>{const s=legacyScene(w),a=simFor(s),b=simFor(s,q=>q[w].deck.fill('base1-91'));for(const sim of [a,b]){play(sim,x=>x.type==='ability');play(sim,x=>x.choiceOption===0);}assert.deepEqual(a.options().map(x=>order(a,x)),b.options().map(x=>order(b,x)));});
 test(w+' physical typed discard produces same legacy root score',()=>{const s=legacyScene(w),n=ranked(s).score('ability','swsh7-55');s.sides[w].energyDiscard={};s.sides[w].discard=[{uid:'physical',cardId:'base1-100'}];assert.equal(ranked(s).score('ability','swsh7-55'),n);});
}
