'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const effects=require('../app/src/main/assets/tcgp-battle-effects'),snap=require('../app/src/main/assets/tcg-classic-snap99'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core');
const deck=[...Array(4).fill('sv1-30'),...Array(4).fill('sv1-32'),...Array(4).fill('sv1-33'),...Array(4).fill('sv1-36'),...Array(4).fill('sv1-188'),...Array(4).fill('sv1-180'),...Array(4).fill('sv1-189'),...Array(2).fill('sv1-194')];
const ref=(cardId,uid)=>({cardId,uid});
function scene(side,id,foeId='sv8-133'){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:32,firstSide:side,playerEnergyTypes:['Fighting','Fire'],opponentEnergyTypes:['Fighting','Fire']});s.phase='battle';s.activeSide=side;s.turnNumber=8;for(const who of [side,foe]){const b=s.sides[who];b.turnCount=4;b.active=core.makePokemonSlot(who===side?id:foeId,1,who+'a');b.active.energy={Grass:4,Lightning:4,Fire:4,Water:4,Darkness:4,Psychic:4,Fighting:4};b.bench=[{...core.makePokemonSlot('sv1-36',1,who+'b'),benchSlot:0}];}return {s,foe,us:s.sides[side],them:s.sides[foe]};}
function act(s,side,pred){const a=core.legalActions(s,side).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,side)));core.applyAction(s,side,a);}
function finish(s){for(let i=0;i<80&&s.phase==='effectChoice';i++)act(s,s.choiceSide,a=>a.type==='effectChoice'&&!a.choiceSkip);assert.notEqual(s.phase,'effectChoice');}
function attack(s,side,i,pred=()=>true){act(s,side,a=>a.type==='attack'&&a.attackIndex===i&&pred(a));finish(s);}
function bench(b,id,i,uid){const p={...core.makePokemonSlot(id,1,uid),benchSlot:i};b.bench.push(p);return p;}
const flute=(s,side,us)=>{us.hand.push(ref('SNAP99-flute','flute'));act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-flute');};
const countEnergy=p=>Object.values(p.energy||{}).reduce((a,b)=>a+b,0)+(p.specialEnergy||[]).length;
const play=(s,side,us,id,pred=()=>true)=>{us.hand.push(ref('SNAP99-'+id,id+'-'+us.hand.length));act(s,side,a=>a.type==='trainer'&&a.cardId==='SNAP99-'+id&&pred(a));};
const settle=s=>{for(let i=0;i<40&&['effectChoice','prizeChoice','promote'].includes(s.phase);i++){const who=s.choiceSide||s.prizeSide||s.promotionSide||s.pendingPrizeClaims?.[0]?.side;const actions=core.legalActions(s,who);assert.ok(actions.length,JSON.stringify({phase:s.phase,who}));core.applyAction(s,who,actions.find(a=>!a.choiceSkip)||actions[0]);}assert.ok(!['effectChoice','prizeChoice','promote'].includes(s.phase));};
const open=(side,id,foe='SNAP99-130')=>{const x=scene(side,id,foe);x.s.turnNumber=1;x.us.turnCount=1;x.them.turnCount=0;x.us.hand=[];return x;};
const attacks=(s,side)=>core.legalActions(s,side).filter(a=>a.type==='attack');


const commit=(s,side)=>{s.sides[side].hand.push(ref('SNAP99-evaluation','eval'));return core.snap99EvaluationCommit(s,side);};
for(const side of ['player','opponent']){
 test(side+' committed Evaluation removes lower-scoring opponent without prizes or turn advance',()=>{
  const {s,foe,them}=scene(side,'SNAP99-078','SNAP99-129');them.active.energy={Water:2};them.active.conditions={poison:{amount:10}};them.active.specialEnergy=[ref('base1-96','dce')];them.active.tool=ref('sv1-166','tool');
  const before=them.deck.length,prizes=JSON.stringify([s.sides.player.prizes,s.sides.opponent.prizes]),rng=s.rngState;
  const r=commit(s,side);assert.equal(r.loser,foe);assert.equal(s.sides[foe].active,null);assert.equal(s.phase,'promote');assert.equal(s.promotionSide,foe);assert.equal(s.sides[foe].deck.length,before+5);assert.ok(s.sides[foe].deck.some(x=>x.uid==='dce'));assert.ok(s.sides[foe].deck.some(x=>x.uid==='tool'));assert.equal(JSON.stringify([s.sides.player.prizes,s.sides.opponent.prizes]),prizes);assert.equal(s.turnNumber,8);assert.notEqual(s.rngState,rng);assert.equal(s.sides[side].supporterUsed,true);assert.ok(s.sides[side].discard.some(x=>x.uid==='eval'));assert.deepEqual(s.snap99EvaluationLast,r);assert.equal(s.sides[side].active.damage,0);assert.throws(()=>core.snap99EvaluationCommit(s,side));
  act(s,foe,a=>a.type==='promote');assert.equal(s.phase,'battle');assert.equal(s.activeSide,side);assert.equal(s.turnNumber,8);
 });
 test(side+' losing own Evaluation returns entire evolution stack and consumes Supporter',()=>{
  const {s,us}=scene(side,'SNAP99-080','SNAP99-078');us.active.stack=['SNAP99-079','SNAP99-080'];us.active.damage=120;us.active.energy={};us.active.conditions={paralysis:true};const before=us.deck.length;const r=commit(s,side);assert.equal(r.loser,side);assert.equal(s.sides[side].deck.length,before+2);assert.ok(s.sides[side].deck.some(x=>x.cardId==='SNAP99-079'));assert.ok(s.sides[side].deck.some(x=>x.cardId==='SNAP99-080'));assert.equal(s.sides[side].supporterUsed,true);assert.equal(s.sides[side].active,null);
 });
 test(side+' tie consumes card, leaves boards untouched, stores stable result',()=>{
  const {s}=scene(side,'SNAP99-078','SNAP99-078');const before=JSON.stringify([s.sides.player.active,s.sides.opponent.active]);const r=commit(s,side);assert.equal(r.loser,null);assert.equal(r.winner,null);assert.equal(s.phase,'battle');assert.equal(JSON.stringify([s.sides.player.active,s.sides.opponent.active]),before);assert.deepEqual(core.publicSnapshot(s).snap99EvaluationLast,r);assert.throws(()=>core.snap99EvaluationCommit(s,side));assert.equal(s.sides[side].supporterUsed,true);
 });
 test(side+' rejects missing Bench without mutation or RNG consumption',()=>{const {s,them,us}=scene(side,'SNAP99-078','SNAP99-129');them.bench=[];us.hand.push(ref('SNAP99-evaluation','eval'));const before=JSON.stringify(s);assert.throws(()=>core.snap99EvaluationCommit(s,side),/Bench/);assert.equal(JSON.stringify(s),before);});
 test(side+' unknown rarity transaction rolls back entirely',()=>{const {s,us}=scene(side,'SNAP99-078','base1-2');us.hand.push(ref('SNAP99-evaluation','eval'));const before=JSON.stringify(s);assert.throws(()=>core.snap99EvaluationCommit(s,side),/incomplete/);assert.equal(JSON.stringify(s),before);});
 test(side+' committed result contains no hidden cards or RNG seed',()=>{const {s,them}=scene(side,'SNAP99-113','SNAP99-129');them.hand=[ref('sv1-188','private-hand-uid')];const r=commit(s,side);const text=JSON.stringify(r);assert.ok(!text.includes('private-hand-uid'));assert.ok(!text.includes('rngState'));assert.ok(!text.includes('seed'));assert.ok(r.reports[side].demonstrations.some(d=>d.coins.length));});
 test(side+' Evaluation is offered through ordinary legal actions',()=>{const {s,us}=scene(side,'SNAP99-078','SNAP99-129');us.hand.push(ref('SNAP99-evaluation','eval'));assert.ok(core.legalActions(s,side).some(a=>a.cardId==='SNAP99-evaluation'));});
}
