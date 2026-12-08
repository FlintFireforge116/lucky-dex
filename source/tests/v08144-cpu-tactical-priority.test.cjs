'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning');
const filler='base1-60';
function scene(viewer='opponent',attacker='base1-7',defender='base1-60'){
 const deck=classic.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const w of ['player','opponent']){const b=s.sides[w],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:w+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(w===viewer?attacker:defender,1,w+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function scenario(o){const q={};for(const w of ['player','opponent']){const b=o.sides[w];q[w]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(w===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
const worlds=(o,seeds=[1,8192])=>seeds.map(seed=>({scenario:scenario(o),seed}));

function clock(now,fn){const old=globalThis.performance;try{globalThis.performance={now};return fn();}finally{globalThis.performance=old;}}


const config={maxMs:2500,maxNodes:256,maxActions:2,maxLines:1,beamWidth:2,reserveExtension:true,prioritizeActions:true};
function ranked(s){const o=p.observe(s),w=worlds(o)[0],sim=p.simulate(o,w.scenario,w.seed);return {o,sim,menu:sim.options(),score:a=>sim.orderScore(a)};}
function find(m,type,target,benchIndex){const a=m.find(a=>a.type===type&&a.target===target&&(benchIndex===undefined||a.benchIndex===benchIndex));assert.ok(a,JSON.stringify(m));return a;}
test('Energy ordering favors preparing an attack instead of overattaching to a ready Active',()=>{
 const s=scene(),b=s.sides.opponent;b.active=core.makePokemonSlot('base1-52',1,'active');b.active.energy={Fighting:1};b.bench=[{...core.makePokemonSlot('base1-7',1,'bench'),benchSlot:0}];
 const {menu,score}=ranked(s);assert.ok(score(find(menu,'attach','bench',0))>score(find(menu,'attach','active')));
});
test('Energy ordering distinguishes a useful colored attachment from one that cannot help',()=>{
 const s=scene('opponent','base1-60'),b=s.sides.opponent;b.bench=[{...core.makePokemonSlot('base1-52',1,'bench'),benchSlot:0}];b.active.energy={Fire:0};
 const {menu,score}=ranked(s);assert.ok(score(find(menu,'attach','bench',0))>score(find(menu,'attach','active')));
});
test('when both are unpowered, immediate Active readiness has priority over identical Bench setup',()=>{
 const s=scene(),b=s.sides.opponent;b.bench=[{...core.makePokemonSlot('base1-7',1,'bench'),benchSlot:0}];
 const {menu,score}=ranked(s);assert.ok(score(find(menu,'attach','active'))>score(find(menu,'attach','bench',0)));
});
test('tactical ordering still returns mapped legal actions, preserves state and aggregate budgets',()=>clock(()=>0,()=>{
 const s=scene('opponent','base1-7','base1-7'),before=JSON.stringify(s),o=p.observe(s),r=p.planAdaptiveExpert(o,worlds(o),config);assert.ok(r.action);assert.ok(core.legalActions(JSON.parse(before),'opponent').some(a=>JSON.stringify(a)===JSON.stringify(r.action)));assert.equal(JSON.stringify(s),before);assert.ok(r.diagnostics.expanded<=config.maxNodes);assert.equal(r.achievedTurns,5);
}));
test('rejects nonboolean priority flag and preserves original default offline behavior',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),w=worlds(o);assert.throws(()=>p.planAdaptiveExpert(o,w,{...config,prioritizeActions:1}),/Planning sandbox/);const {prioritizeActions,...defaults}=config;assert.deepEqual(p.planAdaptiveExpert(o,w,defaults),p.planAdaptiveExpert(o,w,{...defaults,prioritizeActions:false}));
}));
