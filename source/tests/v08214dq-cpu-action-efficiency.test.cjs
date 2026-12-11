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
function simFor(s,change){const o=p.observe(s,s.activeSide),q=scenario(o);if(change)change(q);return p.simulate(o,q,71);}
function ranked(s){const sim=simFor(s),menu=sim.options();return {sim,menu,score:(type,id,risk=true)=>{const a=menu.find(a=>a.type===type&&a.cardId===id);assert.ok(a,JSON.stringify(menu));const before=sim.scenarioSnapshot(),n=sim.orderScore(a,risk);assert.deepEqual(sim.scenarioSnapshot(),before);return n;}};}
function play(sim,predicate){const actions=sim.options(),i=actions.findIndex(predicate);assert.ok(i>=0,JSON.stringify(actions));sim.step(i);}
function legacyScene(w){const s=scene(w,'swsh7-55');bench(s,w,'base1-58').energy={Lightning:1};bench(s,w,'base1-58').energy={Lightning:4};s.sides[w].energyDiscard={Lightning:1};return s;}
const AI=require(A+'tcgp-battle-ai');

const attackCases=[['me1-93','Welcoming Tail',240,40,false],['me1-150','Welcoming Tail',240,40,false],['sm7-101','Divine Paper',130,40,true],['sma-SV33','Divine Paper',130,40,true],['SNAPFLORIO-092','Busy Buzz',100,20,false]];
for(const w of ['player','opponent']){
 for(const [id,name,opening,later,opposing] of attackCases)test(w+' '+id+' exact five Prize live and simulation damage',()=>{for(const n of [4,5]){
  const s=scene(w,id),b=s.sides[w],foe=other(w),f=s.sides[foe];b.active.energy={Metal:2};b.energyAvailable=false;b.energyUsed=true;
  f.active=core.makePokemonSlot('me1-22',1,foe+'target'); // high HP target, no Metal weakness
  const target=f.active;const c=classic.cardById(id),i=c.attacks.findIndex(a=>a.name===name);assert.ok(i>=0);
  s.sides[opposing?foe:w].prizes.length=n;
  const a=core.legalActions(s,w).find(a=>a.type==='attack'&&a.attackIndex===i);assert.ok(a);
  const sim=simFor(s);play(sim,x=>x.type==='attack'&&x.attackIndex===i);core.applyAction(s,w,a);
  assert.equal(target.damage,n===5?opening:later);assert.equal(sim.scenarioSnapshot().sides[foe].active.damage,target.damage);
 }});
 test(w+' productive vs saturated legacy root and fallback, no hidden access',()=>{const s=legacyScene(w),b=s.sides[w];b.energyUsed=true;b.energyAvailable=false;b.active.energy={Lightning:2};
  const root=core.legalActions(s,w).find(a=>a.type==='ability');assert.ok(root);const good=p.legacyAccelerationRootPriority(s,w,root);assert.ok(good>0,good);
  const rankedGood=ranked(s).score('ability',root.cardId);b.bench[0].energy.Lightning=4;assert.equal(p.legacyAccelerationRootPriority(s,w,root),0);assert.ok(ranked(s).score('ability',root.cardId)<rankedGood);
  assert.notEqual(AI.chooseAction(s,w,'Expert',0)?.type,'ability');
  b.bench[0].energy.Lightning=1;
  for(const x of Object.values(s.sides))for(const r of x.deck)Object.defineProperty(r,'cardId',{get(){throw Error('hidden deck');}});
  s.sides[other(w)].hand=[{get cardId(){throw Error('hidden hand');}}];assert.equal(p.legacyAccelerationRootPriority(s,w,root),good);
  b.energyDiscard={};assert.equal(p.legacyAccelerationRootPriority(s,w,root),0);
 });
 test(w+' useful legacy acceleration re-evaluates after attachment',()=>{const s=legacyScene(w),b=s.sides[w];b.active.energy={Lightning:2};b.energyUsed=true;b.energyAvailable=false;
  const a=core.legalActions(s,w).find(a=>a.type==='ability');assert.ok(p.legacyAccelerationRootPriority(s,w,a)>0);const chosen=AI.chooseAction(s,w,'Expert',0);assert.equal(chosen.type,'ability');core.applyAction(s,w,chosen);
  for(let i=0;i<2;i++){const x=AI.chooseAction(s,w,'Expert',i+1);assert.ok(x&&!x.choiceSkip);core.applyAction(s,w,x);}
  assert.equal(b.bench[0].energy.Lightning,2);assert.equal(b.energyDiscard.Lightning,0);assert.equal(p.legacyAccelerationRootPriority(s,w,a),0);
 });
}
test('playable text changes only explicit opening conditions; printed metadata and parity preserved',()=>{
 for(const id of ['me1-93','me1-150','sm7-101','sma-SV33'])assert.match(classic.cardById(id).attacks[0].text,/exactly 5 Prize/);
 for(const id of ['sm10-164','sm10-229'])assert.match(classic.cardById(id).text,/exactly 5 Prize/);
 assert.match(require(A+'tcg-classic-mega-evolution').CARDS.find(c=>c.id==='me1-93').attacks[0].text,/exactly 6 Prize/);
 assert.deepEqual(classic.cardById('sm6-80').attacks.find(x=>x.name==="Lord's Valley").effect.condition.values,[2,4,6]);
 assert.equal(classic.cardById('sm7-100').attacks.find(x=>x.name==='Moon Raker').effect.rule,'moonRaker');
});
