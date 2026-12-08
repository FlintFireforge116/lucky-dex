'use strict';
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


const config={maxMs:2500,maxNodes:128,maxActions:4,maxLines:2,beamWidth:2,reserveExtension:true};
const cases=[['powered-active','base1-52',{Fighting:1},'base1-7',{}],['wrong-color-active','base1-60',{},'base1-52',{}],['immediate-active','base1-7',{},'base1-7',{}]];
const results=cases.map(([name,active,activeEnergy,bench,benchEnergy])=>{
 const s=scene('opponent',active,'base1-60'),b=s.sides.opponent;b.active.energy=activeEnergy;b.bench=[{...core.makePokemonSlot(bench,1,'bench'),energy:benchEnergy,benchSlot:0}];
 const o=p.observe(s),w=worlds(o),sim=p.simulate(o,w[0].scenario,w[0].seed);
 const summarize=r=>({status:r.status,action:r.action,achievedTurns:r.achievedTurns,expanded:r.diagnostics.expanded,score:r.plan?.best?.mean??null});
 return {name,menu:sim.options().map(a=>({action:a,priority:sim.orderScore(a)})),baseline:summarize(clock(()=>0,()=>p.planAdaptiveExpert(o,w,config))),prioritized:summarize(clock(()=>0,()=>p.planAdaptiveExpert(o,w,{...config,prioritizeActions:true})))};
});
console.log(JSON.stringify({scope:'Fixed clock and node budget; isolated synthetic fixtures, not live strength measurements',config,results},null,2));
