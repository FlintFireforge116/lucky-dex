'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning'),effects=require(A+'tcgp-battle-effects');
const deck=classic.CLASSIC30_LOANER_DECK,other=w=>w==='player'?'opponent':'player',filler='base1-60';
function scene(viewer='opponent',id='base1-7'){
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const who of ['player','opponent']){const b=s.sides[who],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:who+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(who===viewer?id:'base1-60',1,who+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function add(slot,...ids){slot.specialEnergy.push(...ids.map((cardId,i)=>({uid:'e'+slot.uid+'-'+(slot.specialEnergy.length+i),cardId})));}
function bench(s,who,id){const slot=core.makePokemonSlot(id,1,who+'-b'+s.sides[who].bench.length);slot.benchSlot=s.sides[who].bench.length;s.sides[who].bench.push(slot);return slot;}
const evalFor=(s,w=s.activeSide)=>p.evaluatePosition(p.observe(s,w),true);
function expected(s,w){const slot=s.sides[w].active,en=core.effectiveEnergy(s,w,slot);return Math.max(0,...classic.cardById(slot.cardId).attacks.filter(a=>!a.gxAttack&&!a.vstarPower&&effects.canPayCost(en,a.cost)).map(a=>Number(a.damage)||0))*0.25;}
function scenario(o){const q={};for(const who of ['player','opponent']){const b=o.sides[who];q[who]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(who===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
function attackScore(s,index,risk=true){const who=s.activeSide,o=p.observe(s,who),sim=p.simulate(o,scenario(o),71),before=sim.scenarioSnapshot(),a=sim.options().find(a=>a.type==='attack'&&a.attackIndex===index);assert.ok(a,JSON.stringify(sim.options()));const result=sim.orderScore(a,risk);assert.deepEqual(sim.scenarioSnapshot(),before);return result-1000;}
function pressure(s){return evalFor(s).own.attackPressure*4;}


for(const w of ['player','opponent']){
 test(w+' conserve Fire Energy when neither attack knocks out',()=>{const s=scene(w,'base1-46');s.sides[w].active.energy={Fire:2};assert.ok(attackScore(s,0)>attackScore(s,1));assert.equal(attackScore(s,1,false),30);});
 test(w+' spend Energy to take a knockout',()=>{const s=scene(w,'base1-46');s.sides[w].active.energy={Fire:2};s.sides[other(w)].active.damage=10;assert.ok(attackScore(s,1)>attackScore(s,0)+150);});
 test(w+' surplus Energy reduces scarcity penalty',()=>{const s=scene(w,'base1-46');s.sides[w].active.energy={Fire:2};const low=attackScore(s,1);s.sides[w].active.energy={Fire:4};assert.ok(attackScore(s,1)>low);});
 test(w+' Fire Spin values physical cards not supplied units',()=>{const s=scene(w,'base1-4');s.sides[w].active.energy={Fire:4};add(s.sides[w].active,'base1-96');s.sides[other(w)].active=core.makePokemonSlot('base1-3',1,other(w)+'active');const cost=attackScore(s,0);assert.ok(cost<76&&cost>60, String(cost));assert.equal(attackScore(s,0,false),100);});
 test(w+' recoil and possible self knockout reduce ordering',()=>{const s=scene(w,'base1-3');s.sides[w].active.energy={Colorless:4};s.sides[other(w)].active=core.makePokemonSlot('base1-3',1,other(w)+'active');const safe=attackScore(s,1);assert.equal(safe,40);s.sides[w].active.damage=50;assert.ok(attackScore(s,1)<safe-100);assert.equal(attackScore(s,1,false),80);});
 test(w+' active next-own-turn guard prevents recoil penalty',()=>{const s=scene(w,'base1-3');s.sides[w].active.energy={Colorless:4};s.sides[w].active.damage=50;s.sides[other(w)].active=core.makePokemonSlot('base1-3',1,other(w)+'active');s.sides[w].active.attackGuard={kind:'preventDamage',duration:'nextOwnTurn',expiresTurn:s.turnNumber+2};assert.equal(attackScore(s,1),80);});
 test(w+' random recoil attack stays on existing estimate',()=>{const s=scene(w,'base1-58');s.sides[w].active.energy={Lightning:2};assert.equal(attackScore(s,1),30);});
 test(w+' actual Ember consumes one Energy and resolves damage',()=>{const s=scene(w,'base1-46');s.sides[w].active.energy={Fire:2};const o=p.observe(s,w),sim=p.simulate(o,scenario(o),71),options=sim.options(),i=options.findIndex(a=>a.type==='attack'&&a.attackIndex===1);assert.ok(i>=0);sim.step(i);const b=sim.scenarioSnapshot();assert.equal(b.sides[w].active.energy.Fire,1);assert.equal(b.sides[other(w)].active.damage,30);});
}
