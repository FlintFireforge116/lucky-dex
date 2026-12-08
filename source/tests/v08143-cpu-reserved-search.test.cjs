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


const config={maxMs:2500,maxNodes:256,maxActions:2,maxLines:1,beamWidth:2};
test('explicit live reserve budgets both time and nodes for the fifth turn',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),r=p.planAdaptiveExpert(o,worlds(o),{...config,reserveExtension:true});
 assert.equal(r.diagnostics.attempts[0].allocatedMs,2000);assert.equal(r.diagnostics.attempts[0].nodeBudget,192);assert.equal(r.diagnostics.attempts[1].incremental,true);assert.equal(r.achievedTurns,5);assert.ok(r.diagnostics.expanded<=256);
}));
test('reserved time survives an interrupted base search without fabricating depth',()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7'));let calls=0;
 const r=clock(()=>++calls>=65?2100:0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,reserveExtension:true}));
 assert.equal(r.diagnostics.attempts[0].allocatedMs,2000);assert.ok(r.diagnostics.attempts.every(a=>a.allocatedMs<=2500));assert.ok(r.diagnostics.expanded<=256);if(r.plan)assert.equal(r.achievedTurns,r.plan.best.achievedTurns);
});
test('reserve flag validated and offline envelope unchanged by default',()=>clock(()=>0,()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),w=worlds(o);assert.throws(()=>p.planAdaptiveExpert(o,w,{...config,reserveExtension:1}),/Planning sandbox/);const r=p.planAdaptiveExpert(o,w,config);assert.equal(r.diagnostics.attempts[0].allocatedMs,undefined);assert.equal(r.achievedTurns,5);
}));
