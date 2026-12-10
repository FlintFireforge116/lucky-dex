'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning');
const copy=x=>JSON.parse(JSON.stringify(x)),other=s=>s==='opponent'?'player':'opponent',filler='base1-60';
function scene(viewer='opponent',attacker='base1-7',defender='base1-60'){
 const deck=classic.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const w of ['player','opponent']){const b=s.sides[w],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:w+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(w===viewer?attacker:defender,1,w+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function scenario(o){const q={};for(const w of ['player','opponent']){const b=o.sides[w];q[w]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(w===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
const worlds=(o,seeds=[1,8192])=>seeds.map(seed=>({scenario:scenario(o),seed}));
function expert(s,viewer='opponent',cfg={}){const o=p.observe(s,viewer);return p.planExpert(o,worlds(o),cfg);}

function replyScene(w){const s=scene(w,'base1-7','base1-7');for(const who of ['player','opponent']){const b=s.sides[who];b.active.energy={Fighting:3};b.bench=[{...core.makePokemonSlot('base1-7',1,who+'backup'),benchSlot:0}];}return s;}
const cfg={maxMs:30000,maxNodes:4096,beamWidth:5,maxLines:2,maxActions:4,prioritizeActions:true,riskAware:true,strategicEvaluation:true};
function run(s,w,options={}){const o=p.observe(s,w),old=globalThis.performance;try{globalThis.performance={now:()=>0};return p.planAdaptiveExpert(o,worlds(o),{...cfg,...options});}finally{globalThis.performance=old;}}
for(const w of ['player','opponent'])test(w+' retains tactically distinct minimizing replies under the same budget',()=>{const s=replyScene(w),before=copy(s),r=run(s,w);assert.ok(r.plan);assert.ok(r.plan.stats.replyDiversityGroups>0);assert.ok(r.plan.stats.replyDiversitySwaps>0);assert.equal(r.plan.stats.replyTacticalSelections,2*r.plan.stats.replyDiversityGroups);assert.ok(r.diagnostics.expanded<=cfg.maxNodes);assert.deepEqual(s,before);assert.ok(core.legalActions(copy(s),w).some(a=>JSON.stringify(a)===JSON.stringify(r.action)));});

test('single retained reply does not expand the configured line budget',()=>{const r=run(replyScene('opponent'),'opponent',{maxLines:1});assert.ok(r.plan);assert.equal(r.plan.stats.replyDiversityGroups,0);assert.equal(r.plan.stats.replyDiversitySwaps,0);assert.equal(r.plan.stats.maxLines,1);assert.ok(r.diagnostics.expanded<=cfg.maxNodes);});
test('legacy ordering remains unchanged when risk-aware ordering is disabled',()=>{const r=run(replyScene('opponent'),'opponent',{riskAware:false});assert.ok(r.plan);assert.equal(r.plan.stats.replyDiversityGroups,undefined);assert.ok(r.diagnostics.expanded<=cfg.maxNodes);});
test('live private zone identities and RNG cannot change reply selection or diagnostics',()=>{const s=replyScene('opponent'),before=run(s,'opponent'),trap=x=>new Proxy(x,{get(t,k){if(k==='uid'||k==='cardId')throw Error('private');return Reflect.get(t,k);}});for(const b of Object.values(s.sides)){b.deck=b.deck.map(trap);b.prizes=b.prizes.map(trap);}s.sides.player.hand=s.sides.player.hand.map(trap);Object.defineProperty(s,'rngState',{get(){throw Error('private RNG');}});assert.deepEqual(run(s,'opponent'),before);});
