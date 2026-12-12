'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcgp-battle-core'),P=require(A+'tcgp-battle-planning'),D=require(A+'tcgp-battle-data'),AI=require(A+'tcgp-battle-ai');
const sides=['player','opponent'],other=w=>w==='player'?'opponent':'player',filler='base1-60',copy=x=>JSON.parse(JSON.stringify(x));
function scene(w){const deck=D.CLASSIC.CLASSIC30_LOANER_DECK,s=C.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:w,playerBirthdayVirtual:true,opponentBirthdayVirtual:true});s.turnNumber=8;for(const who of sides){const b=s.sides[who],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:'private-'+who+z+i,cardId:filler}));b.turnCount=4;b.active=C.makePokemonSlot('base1-7',1,'private-'+who+'active');b.bench=[];b.hand=[];b.deck=refs(8,'deck');b.discard=[];b.lostZone=[];b.prizes=refs(5,'prize');b.energyDiscard={};b.energyUsed=true;b.energyAvailable=false;b.energyTypes=['Grass'];b.energyType='Grass';b.energySupply=Array(240).fill('Grass');}return s;}
function scenario(o){return Object.fromEntries(sides.map(w=>{const b=o.sides[w];return [w,{deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(w===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill('Grass')}:{hand:Array(b.handCount).fill(filler),energyTypes:['Grass'],energyType:'Grass',energySupply:Array(240).fill('Grass')})}];}));}
function act(s,w,pred){const menu=C.legalActions(s,w),a=menu.find(pred);assert.ok(a,JSON.stringify(menu));C.applyAction(s,w,a);return a;}
function step(sim,pred){const menu=sim.options(),i=menu.findIndex(pred);assert.ok(i>=0,JSON.stringify(menu));sim.step(i);}
function settle(s){for(let i=0;i<12&&['effectChoice','prizeChoice','promote'].includes(s.phase);i++){const w=s.choiceSide||s.promotionSide||s.pendingPrizeClaims?.[0]?.side;act(s,w,a=>!a.choiceSkip);}assert.equal(s.phase,'battle');}
function settleSim(sim){for(let i=0;i<12&&['effectChoice','prizeChoice','promote'].includes(sim.summary().phase);i++)step(sim,a=>!a.choiceSkip);assert.equal(sim.summary().phase,'battle');}
function bench(b,id,index=0){const p=C.makePokemonSlot(id,1,'private-bench-'+index);p.benchSlot=index;b.bench.push(p);return p;}
function plan(o){return P.planExpert(o,[1,8192].map(seed=>({seed,scenario:scenario(o)})),{maxNodes:512,beamWidth:3,maxLines:2,maxActions:4,horizon:5});}
function playStadium(s,w,id){s.sides[w].hand=[{uid:'private-stadium',cardId:id}];s.sides[w].stadiumUsed=false;act(s,w,a=>a.type==='trainer'&&a.cardId===id);assert.equal(s.stadium.cardId,id);}
for(const w of sides){
 test(w+' Bench Shield can be considered and played by Beginner without crashing',()=>{
  const s=scene(w),b=s.sides[w];bench(b,'base1-44');b.hand=[{uid:'private-shield',cardId:'pl4-83'}];
  const menu=C.legalActions(s,w);assert.equal(menu.filter(a=>a.cardId==='pl4-83').length,2);
  const choice=AI.chooseAction(s,w,'Beginner',0);assert.ok(menu.some(a=>AI.sameAction(a,choice)));assert.equal(choice.cardId,'pl4-83');C.applyAction(s,w,choice);assert.equal(b.hand.length,0);assert.ok([b.active,...b.bench].some(p=>p.tool?.cardId==='pl4-83'));
  const next=AI.chooseAction(s,w,'Beginner',1);assert.ok(next);assert.ok(C.legalActions(s,w).some(a=>AI.sameAction(a,next)));
 });
 for(const [id,mon,energy,expected] of [['sm11-193','sm11-127',{},0],['ex3-85','base1-60',{},0],['pop3-10','base1-4',{Fire:2},2]])test(w+' '+id+' real Stadium play, retreat legality and payment parity',()=>{
  const s=scene(w),b=s.sides[w];b.active=C.makePokemonSlot(mon,1,'private-retreater');b.active.energy=energy;bench(b,'base1-7');
  const printed=C.retreatCost(s,w);assert.ok(printed>expected);assert.ok(!C.legalActions(s,w).some(a=>a.type==='retreat'));playStadium(s,w,id);assert.equal(C.retreatCost(s,w),expected);
  const before=copy(s),o=P.observe(s,w),sim=P.simulate(o,scenario(o),42);assert.equal(o.stadium.cardId,id);assert.equal(o.stadium.ownerSide,w);assert.ok(!JSON.stringify(o).includes('private-'));assert.deepEqual(copy(s),before);assert.equal(C.retreatCost(sim.scenarioSnapshot(),w),expected);
  step(sim,a=>a.type==='retreat');act(s,w,a=>a.type==='retreat');settleSim(sim);settle(s);assert.equal(sim.scenarioSnapshot().sides[w].active.cardId,b.active.cardId);assert.deepEqual(sim.scenarioSnapshot().sides[w].bench[0].energy,b.bench[0].energy);assert.equal(b.active.cardId,'base1-7');
 });
 for(const behind of [false,true])test(w+' Martial Arts Dojo '+(behind?'behind':'tied')+' Prize bonus live and simulated',()=>{
  const s=scene(w),b=s.sides[w],foe=s.sides[other(w)];b.active.energy={Fighting:1};foe.active=C.makePokemonSlot('base1-15',1,'private-defender');if(behind)foe.prizes.pop();playStadium(s,w,'sm10-179');
  const o=P.observe(s,w),sim=P.simulate(o,scenario(o),42);const attack=a=>a.type==='attack'&&a.attackIndex===0;step(sim,attack);act(s,w,attack);assert.equal(foe.active.damage,behind?60:30);assert.equal(sim.scenarioSnapshot().sides[other(w)].active.damage,foe.active.damage);
 });
 for(const id of ['sm11-193','sm10-179','ex3-85','pop3-10'])test(w+' '+id+' five-turn search and unsupported metadata rejection',()=>{
  const s=scene(w);playStadium(s,w,id);const before=copy(s),o=P.observe(s,w),r=plan(o);assert.equal(r.status,'complete');assert.equal(r.best.achievedTurns,5);assert.ok(r.stats.expanded>0);assert.deepEqual(copy(s),before);
  s.stadium.unknownPrivateMarker=true;assert.throws(()=>P.observe(s,w),/unsupported Stadium field/);delete s.stadium.unknownPrivateMarker;s.stadium.cardId='gym1-103';assert.throws(()=>P.observe(s,w),/unsupported Stadium/);
 });
}
