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
for(const w of ['player','opponent']){
 test(w+' refill before fixed draw when hand is low',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-91');const r=ranked(s);assert.ok(r.score('ability','sm1-113')>r.score('trainer','base1-91'));assert.equal(r.score('ability','sm1-113',false),40);});
 test(w+' defer one-card refill for legal bench setup',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-91','base1-60');const r=ranked(s),a=r.menu.find(a=>a.type==='bench');assert.ok(a);assert.ok(r.sim.orderScore(a,true)>r.score('ability','sm1-113'));const i=r.menu.indexOf(a);r.sim.step(i);const next=r.sim.options().find(a=>a.type==='ability'&&a.cardId==='sm1-113');assert.ok(next);assert.ok(r.sim.orderScore(next,true)>60);});
 test(w+' do not defer one-card refill when no setup exists',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-91','base1-91');const r=ranked(s);assert.ok(r.score('ability','sm1-113')>r.score('trainer','base1-91'));});
 test(w+' Fusion Strike count is based on public board',()=>{const s=scene(w,'swsh8-185');hand(s,w,'base1-91');bench(s,w,'swsh8-128');bench(s,w,'swsh8-128');const r=ranked(s);assert.ok(r.score('ability','swsh8-185')>r.score('trainer','base1-91'));const a=r.menu.find(a=>a.type==='ability'&&a.cardId==='swsh8-185');r.sim.step(r.menu.indexOf(a));assert.equal(r.sim.scenarioSnapshot().sides[w].hand.length,3);});
 test(w+' prefer free fixed draw to Supporter draw when equal',()=>{const s=scene(w,'me1-104');hand(s,w,'swsh4-148','base1-91');const r=ranked(s);assert.ok(r.score('ability','me1-104')>r.score('trainer','swsh4-148'));assert.ok(r.score('trainer','base1-91')>r.score('trainer','swsh4-148'));});
 test(w+' last deck card remains legal but deprioritised',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-91');s.sides[w].deck.length=1;const r=ranked(s);assert.equal(r.score('ability','sm1-113'),5);assert.equal(r.score('trainer','base1-91'),5);});
 test(w+' no ordering bonus for wasteful capped draw',()=>{const s=scene(w,'swsh9-22');hand(s,w,...Array(8).fill('base1-91'));const r=ranked(s);assert.ok(!r.menu.some(a=>a.type==='ability')||r.score('ability','swsh9-22')===1);assert.ok(r.score('trainer','base1-91')<65);});
 test(w+' sampled deck identities do not influence draw order',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-91');const a=simFor(s),b=simFor(s,q=>q[w].deck.fill('base1-91'));const score=x=>x.orderScore(x.options().find(a=>a.type==='ability'),true);assert.equal(score(a),score(b));});
 test(w+' compound Professor Oak remains at legacy priority',()=>{const s=scene(w,'sm1-113');hand(s,w,'base1-88');const r=ranked(s);assert.equal(r.score('trainer','base1-88'),40);});
}
