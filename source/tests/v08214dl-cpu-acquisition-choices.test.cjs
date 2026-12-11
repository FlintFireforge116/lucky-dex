'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),effects=require(A+'tcgp-battle-effects');
const AI=require(A+'tcgp-battle-ai');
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
function deckSize(s,w,n){s.sides[w].deck=Array.from({length:n},(_,i)=>({uid:w+'deck'+i,cardId:filler}));}
function play(sim,predicate){const menu=sim.options(),i=menu.findIndex(predicate);assert.ok(i>=0,JSON.stringify(menu));sim.step(i);}
function choiceRank(sim,id,risk=true){const a=sim.options().find(a=>a.choiceCardId===id);assert.ok(a,JSON.stringify(sim.options()));const before=sim.scenarioSnapshot(),n=sim.orderScore(a,risk);assert.deepEqual(sim.scenarioSnapshot(),before);return n;}
function setDeck(s,w,ids){s.sides[w].deck=ids.map((cardId,i)=>({uid:w+'deck'+i,cardId}));}
function livePlay(s,w,pred){const a=core.legalActions(s,w).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,w)));core.applyAction(s,w,a);return a;}
function openSearch(s,w,ids){
 setDeck(s,w,ids);const sim=simFor(s,q=>q[w].deck=ids.slice());
 const root=a=>a.type==='trainer'&&a.cardId==='base1-71';play(sim,root);livePlay(s,w,root);
 for(const id of ['base1-4','base1-32']){play(sim,a=>a.choiceCardId===id);livePlay(s,w,a=>a.choiceCardId===id);}
 assert.equal(sim.summary().phase,'effectChoice');assert.equal(s.pendingChoice.kind,'deckCard');return sim;
}
function pick(s,w,sim,id){
 const before=JSON.stringify(s),a=AI.chooseAction(s,w,'Expert',2);assert.equal(JSON.stringify(s),before);assert.equal(a.choiceCardId,id);
 assert.equal(choiceRank(sim,id),Math.max(...sim.options().map(x=>sim.orderScore(x,true))));
 core.applyAction(s,w,a);play(sim,x=>x.choiceCardId===id);assert.ok(s.sides[w].hand.some(x=>x.cardId===id));assert.ok(sim.scenarioSnapshot().sides[w].hand.some(x=>x.cardId===id));
}
for(const w of ['player','opponent']){
 test(w+' unrestricted Computer Search fetches missing Stage 1 before draw and stranded Stage 2',()=>{const s=scene(w,'base3-33');hand(s,w,'base1-71','base1-4','base1-32','base3-5');const sim=openSearch(s,w,['base1-91','base3-5','base3-6','base1-94',filler]);assert.ok(choiceRank(sim,'base3-6')>choiceRank(sim,'base1-91'));pick(s,w,sim,'base3-6');livePlay(s,w,a=>a.type==='evolve'&&a.cardId==='base3-6');play(sim,a=>a.type==='evolve'&&a.cardId==='base3-6');assert.equal(s.sides[w].active.cardId,'base3-6');});
 test(w+' alternate evolution print in hand makes another copy redundant',()=>{const s=scene(w,'base3-33');hand(s,w,'base1-71','base1-4','base1-32','base3-21');const sim=openSearch(s,w,['base3-6','base1-91',filler,filler,filler]);assert.ok(choiceRank(sim,'base1-91')>choiceRank(sim,'base3-6'));pick(s,w,sim,'base1-91');});
 test(w+' sparse hand prefers Bill over useless Potion and stranded evolution',()=>{const s=scene(w,'base1-7');hand(s,w,'base1-71','base1-4','base1-32');const sim=openSearch(s,w,['base1-94','base3-5','base1-91',filler,filler]);assert.ok(choiceRank(sim,'base1-91')>choiceRank(sim,'base1-94'));assert.equal(choiceRank(sim,'base1-94'),8);pick(s,w,sim,'base1-91');});
 test(w+' duplicate draw and low deck runway reduce search priority',()=>{const s=scene(w,'base1-7');hand(s,w,'base1-71','base1-4','base1-32','base1-91','base1-91','base1-93');s.sides[w].active.damage=30;const sim=openSearch(s,w,['base1-91','base1-94',filler]);assert.ok(choiceRank(sim,'base1-94')>choiceRank(sim,'base1-91'));pick(s,w,sim,'base1-94');});
 test(w+' choice score never reads other deck positions or opposing hidden cards',()=>{const s=scene(w,'base3-33');hand(s,w,'base1-71','base1-4','base1-32','base3-5');const sim=openSearch(s,w,['base3-6','base1-91',filler,filler,filler]);const a=core.legalActions(s,w).find(x=>x.choiceCardId==='base3-6');const baseline=p.acquisitionChoicePriority(s,w,a);for(const z of ['hand','deck'])Object.defineProperty(s.sides[other(w)],z,{get(){throw Error('hidden '+z);}});for(const r of s.sides[w].deck)Object.defineProperty(r,'cardId',{get(){throw Error('unlisted deck card');}});assert.equal(p.acquisitionChoicePriority(s,w,a),baseline);assert.equal(choiceRank(sim,'base3-6'),baseline);});
 test(w+' unsupported and wrong-side choices retain neutral fallback',()=>{const s=scene(w,'base1-7');hand(s,w,'base1-71','base1-4','base1-32');openSearch(s,w,['base1-95','base1-91',filler,filler,filler]);const actions=core.legalActions(s,w),draw=actions.find(x=>x.choiceCardId==='base1-91');assert.equal(p.acquisitionChoicePriority(s,w,actions.find(x=>x.choiceCardId==='base1-95')),null);assert.equal(p.acquisitionChoicePriority(s,other(w),draw),null);s.pendingChoice.effect.distinctNames=true;assert.equal(p.acquisitionChoicePriority(s,w,draw),null);});
}

for(const w of ['player','opponent']){
 test(w+' missing intermediate gets extra priority over an unrelated uncovered evolution',()=>{const s=scene(w,'base1-7');bench(s,w,'base3-33');bench(s,w,'base1-46');hand(s,w,'base1-71','base1-4','base1-32','base3-5');const sim=openSearch(s,w,['base1-24','base3-6','base1-91',filler,filler]);assert.ok(choiceRank(sim,'base3-6')>choiceRank(sim,'base1-24'));pick(s,w,sim,'base3-6');});
 test(w+' full Bench discounts new Basic while retaining legal choice',()=>{const s=scene(w,'base1-7');for(let i=0;i<3;i++)bench(s,w,'base1-60');hand(s,w,'base1-71','base1-4','base1-32');const sim=openSearch(s,w,['base1-58','base1-91',filler,filler,filler]);assert.ok(choiceRank(sim,'base1-58')<=18);pick(s,w,sim,'base1-91');});
 test(w+' public Item lock lowers known draw and heal acquisition priority without reading hidden identities',()=>{const s=scene(w,'base1-7');s.sides[w].active.damage=20;hand(s,w,'base1-71','base1-4','base1-32');openSearch(s,w,['base1-91','base1-94','base1-95',filler,filler]);const choices=core.legalActions(s,w),draw=choices.find(a=>a.choiceCardId==='base1-91'),heal=choices.find(a=>a.choiceCardId==='base1-94');assert.ok(p.acquisitionChoicePriority(s,w,draw)>12);s.sides[w].actionLocks=[{cardType:'Item',expiresTurn:s.turnNumber}];for(const z of ['hand','deck'])Object.defineProperty(s.sides[other(w)],z,{get(){throw Error('hidden '+z);}});assert.equal(p.acquisitionChoicePriority(s,w,draw),12);assert.equal(p.acquisitionChoicePriority(s,w,heal),12);assert.equal(p.acquisitionChoicePriority(s,w,choices.find(a=>a.choiceCardId==='base1-95')),null);});
}

for(const w of ['player','opponent'])test(w+' healing lock removes Potion acquisition benefit',()=>{const s=scene(w,'base1-7');s.sides[w].active.damage=20;hand(s,w,'base1-71','base1-4','base1-32');openSearch(s,w,['base1-94','base1-91',filler,filler,filler]);const a=core.legalActions(s,w).find(x=>x.choiceCardId==='base1-94');assert.ok(p.acquisitionChoicePriority(s,w,a)>8);s.sides[w].active.healingBlockedUntil=s.turnNumber;assert.equal(p.acquisitionChoicePriority(s,w,a),8);});
