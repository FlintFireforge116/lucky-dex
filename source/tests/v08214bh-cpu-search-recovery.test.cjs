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


const config={maxMs:2500,maxNodes:128,maxActions:2,maxLines:2,beamWidth:2,reserveExtension:true,riskAware:true,prioritizeActions:true};
function interrupted(s,viewer,opts={},cut=8){const o=p.observe(s,viewer);let calls=0;return clock(()=>++calls>=cut?2100:0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,...opts}));}
for(const viewer of ['opponent','player'])test(viewer+' interrupted wide search retries four turns with reduced breadth',()=>{
 const s=scene(viewer,'base1-7','base1-7'),before=JSON.stringify(s),r=interrupted(s,viewer);
 assert.equal(r.diagnostics.attempts[0].status,'no-complete-plan');const retry=r.diagnostics.attempts[1];assert.equal(retry.horizon,4);assert.equal(retry.reducedBreadth,true);assert.equal(retry.achievedTurns,4);assert.ok(r.achievedTurns>=4);assert.ok(r.action);assert.equal(r.plan.stats.beamWidth,1);assert.equal(r.plan.stats.maxLines,1);assert.ok(r.diagnostics.expanded<=config.maxNodes);assert.equal(r.diagnostics.expanded,r.diagnostics.attempts.reduce((n,a)=>n+a.expanded,0));assert.equal(JSON.stringify(s),before);assert.ok(core.legalActions(s,viewer).some(a=>JSON.stringify(a)===JSON.stringify(r.action)));
});
test('no remaining time means no retry or fabricated depth',()=>{const o=p.observe(scene('opponent','base1-7','base1-7'));let calls=0;const r=clock(()=>++calls>=8?2500:0,()=>p.planAdaptiveExpert(o,worlds(o),config));assert.equal(r.diagnostics.attempts.length,1);assert.equal(r.achievedTurns,0);assert.equal(r.action,null);});
test('non-risk-aware policy retains historical five-turn retry',()=>{const r=interrupted(scene('opponent','base1-7','base1-7'),'opponent',{riskAware:false});assert.equal(r.diagnostics.attempts[1].horizon,5);assert.equal(r.diagnostics.attempts[1].reducedBreadth,undefined);});
test('successful base search does not invoke narrow recovery',()=>{const o=p.observe(scene('opponent','base1-7','base1-7')),r=clock(()=>0,()=>p.planAdaptiveExpert(o,worlds(o),{...config,maxNodes:512}));assert.ok(r.achievedTurns>=4);assert.ok(r.diagnostics.attempts.every(a=>!a.reducedBreadth));});
test('tight node budget retains recovered four-turn plan without claiming a fifth',()=>{const r=interrupted(scene('opponent','base1-7','base1-7'),'opponent',{maxNodes:32});assert.equal(r.achievedTurns,4);assert.equal(r.status,'four-turn-fallback');assert.equal(r.diagnostics.attempts.length,2);assert.equal(r.diagnostics.expanded,32);});
test('recovered four-turn prefix extends incrementally when work remains',()=>{const r=interrupted(scene('opponent','base1-7','base1-7'),'opponent');assert.equal(r.achievedTurns,5);const a=r.diagnostics.attempts[2];assert.equal(a.incremental,true);assert.equal(a.reducedBreadth,true);assert.equal(a.priorExpanded,r.diagnostics.attempts[1].expanded);assert.deepEqual(r.plan.stats.stageExpanded.slice(0,4),[0,0,0,0]);});
test('retry cannot access hidden identities or live RNG',()=>{const s=scene('opponent','base1-7','base1-7'),a=interrupted(s,'opponent'),trap=x=>new Proxy(x,{get(t,k){if(k==='uid'||k==='cardId')throw Error('private');return Reflect.get(t,k);}});for(const b of Object.values(s.sides)){b.deck=b.deck.map(trap);b.prizes=b.prizes.map(trap);}s.sides.player.hand=s.sides.player.hand.map(trap);Object.defineProperty(s,'rngState',{get(){throw Error('private RNG');}});assert.deepEqual(interrupted(s,'opponent'),a);});
