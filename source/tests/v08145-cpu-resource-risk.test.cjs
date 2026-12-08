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

function riskScene({damage=50,foeDamage=0,foeEnergy={Fighting:1},backup=true,attacker='base1-7',defender='base1-7'}={}){
 const s=scene('opponent',attacker,defender),b=s.sides.opponent;b.active.damage=damage;s.sides.player.active.damage=foeDamage;s.sides.player.active.energy=foeEnergy;
 if(backup)b.bench=[{...core.makePokemonSlot('base1-7',1,'bench'),benchSlot:0}];return s;
}
function scores(s){const {sim,menu}=ranked(s),a=find(menu,'attach','active'),b=menu.find(a=>a.type==='attach'&&a.target==='bench');return {active:sim.orderScore(a,true),old:sim.orderScore(a,false),bench:b?sim.orderScore(b,true):null};}
test('visible powered knockout threat shifts investment from damaged Active to backup',()=>{const r=scores(riskScene());assert.ok(r.old>r.bench);assert.ok(r.active<r.bench);});
test('unpowered opponent does not trigger printed threat discount',()=>{const r=scores(riskScene({foeEnergy:{}}));assert.equal(r.active,r.old);});
test('healthy Active remains preferred when printed damage cannot knock it out',()=>{const r=scores(riskScene({damage:0}));assert.equal(r.active,r.old);});
test('preserves attachment that enables immediate counter-knockout',()=>{const r=scores(riskScene({foeDamage:50}));assert.equal(r.active,r.old);});
test('last Pokemon is not discounted',()=>{const r=scores(riskScene({backup:false}));assert.equal(r.active,r.old);});
test('printed weakness can flag a threat that raw damage would miss',()=>{const r=scores(riskScene({attacker:'base1-58',damage:0}));assert.ok(r.active<r.old);});
test('printed resistance can reduce a threat below knockout range',()=>{const s=riskScene({attacker:'base1-57',damage:30});s.sides.opponent.active.energy={Fighting:1};const r=scores(s);assert.ok(r.old>20);assert.equal(r.active,r.old);});
test('risk-aware search is legal, bounded, nonmutating and opt-in offline',()=>clock(()=>0,()=>{const s=riskScene(),before=JSON.stringify(s),o=p.observe(s),w=worlds(o),r=p.planAdaptiveExpert(o,w,{...config,riskAware:true});assert.ok(r.action);assert.ok(core.legalActions(JSON.parse(before),'opponent').some(a=>JSON.stringify(a)===JSON.stringify(r.action)));assert.equal(JSON.stringify(s),before);assert.ok(r.diagnostics.expanded<=config.maxNodes);assert.throws(()=>p.planAdaptiveExpert(o,w,{...config,riskAware:1}),/Planning sandbox/);assert.deepEqual(p.planAdaptiveExpert(o,w,config),p.planAdaptiveExpert(o,w,{...config,riskAware:false}));}));
