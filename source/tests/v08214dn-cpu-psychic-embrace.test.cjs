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
const AI=require(A+'tcgp-battle-ai'),B=require('../scripts/audit-cpu-tactics.cjs');
function fixture(w,id='sv1-86'){
 const s=scene(w,'sv4-58'),b=s.sides[w];b.active.energy={Psychic:2};b.energyUsed=true;b.energyAvailable=false;b.energyDiscard={Psychic:2};bench(s,w,id);bench(s,w,'sv1-84');s.sides[other(w)].active=core.makePokemonSlot('sv4-58',1,other(w)+'active');return s;
}
function menu(s,w){return core.legalActions(s,w);}
function use(s,w,pred){const a=menu(s,w).find(pred);assert.ok(a,JSON.stringify(menu(s,w)));core.applyAction(s,w,a);return a;}
const root=a=>a.type==='ability'&&classic.cardById(a.cardId)?.name==='Gardevoir ex';
const play=(sim,pred)=>{const i=sim.options().findIndex(pred);assert.ok(i>=0,JSON.stringify(sim.options()));sim.step(i);};
for(const w of ['player','opponent']){
 test(w+' team damage scaling rewards safe Psychic Embrace even with Lightning Mewtwo Active',()=>{const s=fixture(w),a=menu(s,w).find(root);assert.ok(a);const before=JSON.stringify(s),v=p.psychicEmbracePriority(s,w,a);assert.ok(v>0,String(v));assert.equal(JSON.stringify(s),before);const sim=simFor(s),r=sim.options().find(root);assert.ok(sim.orderScore(r,true)>40);assert.equal(sim.orderScore(r,false),40);});
 test(w+' no discard means zero value even when core exposes root',()=>{const s=fixture(w);s.sides[w].energyDiscard={};const a=menu(s,w).find(root);assert.ok(a);assert.equal(p.psychicEmbracePriority(s,w,a),0);});
 test(w+' live and simulated choice agree and repeated use consumes Energy and pays damage',()=>{const s=fixture(w),sim=simFor(s);for(let i=0;i<2;i++){use(s,w,root);play(sim,root);assert.equal(s.pendingChoice.kind,'energyTarget');assert.ok(!menu(s,w).some(a=>a.choiceTarget==='active'));const choices=sim.options(),a=AI.chooseAction(s,w,'Expert',i*2+1);assert.ok(!a.choiceSkip,JSON.stringify(a));const match=choices.find(x=>x.choiceCardId===a.choiceCardId&&x.choiceBenchIndex===a.choiceBenchIndex);assert.ok(match);assert.equal(sim.orderScore(match,true),Math.max(...choices.map(x=>sim.orderScore(x,true))));const slot=s.sides[w].bench[a.choiceBenchIndex],old=slot.damage,energy=slot.energy.Psychic||0;core.applyAction(s,w,a);sim.step(choices.indexOf(match));assert.equal(slot.damage,old+20);assert.equal(slot.energy.Psychic,energy+1);assert.equal(s.sides[w].energyDiscard.Psychic,1-i);assert.equal(sim.scenarioSnapshot().sides[w].energyDiscard.Psychic,1-i);}assert.equal(p.psychicEmbracePriority(s,w,menu(s,w).find(root)),0);});
 test(w+' lethal recipients excluded, no useful excess attachment favours skip',()=>{const s=fixture(w),b=s.sides[w];b.active.energy={Psychic:12};b.bench[0].energy={Psychic:3};b.bench[1].damage=50;b.bench[1].energy={Psychic:3};use(s,w,root);const choices=menu(s,w);assert.ok(!choices.some(a=>a.choiceBenchIndex===1));assert.equal(AI.chooseAction(s,w,'Expert',1).choiceSkip,true);});
 test(w+' alternate Gardevoir printing uses same scoring; private opponent hand/deck not read',()=>{const s=fixture(w,'sv4pt5-233'),a=menu(s,w).find(root),v=p.psychicEmbracePriority(s,w,a);assert.ok(v>0);for(const b of Object.values(s.sides))for(const r of b.deck)Object.defineProperty(r,'cardId',{get(){throw Error('hidden deck');}});s.sides[other(w)].hand=[{get cardId(){throw Error('hidden hand');}}];assert.equal(p.psychicEmbracePriority(s,w,a),v);});
 test(w+' telemetry distinguishes an exposed Ability from real discard fuel',()=>{const s=fixture(w),a=menu(s,w).find(root);const r=B.traceDecision(s,w,'planned',a,menu(s,w));assert.equal(r.legalPsychicEmbrace,1);assert.equal(r.psychicDiscard[w],2);assert.ok(r.legalAbilities>=1);s.sides[w].energyDiscard.Psychic=0;assert.equal(B.traceDecision(s,w,'planned',a,menu(s,w)).psychicDiscard[w],0);});
}
for(const w of ['player','opponent'])test(w+' fixed-work Expert discovers a winning Psychic Embrace and Photon Kinesis combination',()=>{
 const s=fixture(w),f=other(w),b=s.sides[w];b.prizes=b.prizes.slice(0,1);b.prizesTaken=4;b.energyDiscard.Psychic=1;s.sides[f].active.damage=130;bench(s,f,'base1-60');
 const o=p.observe(s,w),q=scenario(o),worlds=[{scenario:q,seed:71},{scenario:q,seed:72}],clock=globalThis.performance;let result;
 try{globalThis.performance={now:()=>0};result=p.planAdaptiveExpert(o,worlds,{maxNodes:1024,maxMs:2000,beamWidth:4,maxActions:8,maxLines:2,prioritizeActions:true,riskAware:true,strategicEvaluation:true});}finally{globalThis.performance=clock;}
 assert.ok(root(result.action),JSON.stringify(result));assert.equal(result.plan.best.wins,2,JSON.stringify(result.plan.best));
 const sim=simFor(s);play(sim,root);play(sim,a=>a.choiceCardId==='sv1-86');play(sim,a=>a.type==='attack'&&a.attackIndex===1);if(sim.summary().phase==='effectChoice'){assert.ok(sim.options().length);sim.step(0);}assert.equal(sim.summary().phase,'finished');
});
