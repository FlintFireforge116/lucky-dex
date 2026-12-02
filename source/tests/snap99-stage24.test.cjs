'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const snap=require('../app/src/main/assets/tcg-classic-snap99');
// Exercise the actual registered print, with no fixture injection.
assert.ok(snap.cardById('SNAP99-evaluation')?.battleEnabled);
const effects=require('../app/src/main/assets/tcgp-battle-effects'),data=require('../app/src/main/assets/tcg-classic-battle-data'),core=require('../app/src/main/assets/tcgp-battle-core'),ui=require('../app/src/main/assets/tcgp-battle-ui');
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



const offer=(s,side)=>core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='SNAP99-evaluation');
const addEval=(s,side)=>s.sides[side].hand.push(ref('SNAP99-evaluation','eval'));
for(const side of ['player','opponent']){
 test(side+' ordinary Supporter path commits once and uses ordinary payment/history',()=>{
  const {s,foe}=scene(side,'SNAP99-078','SNAP99-129');addEval(s,side);const rng=s.rngState,action=offer(s,side);assert.ok(action);assert.equal(s.rngState,rng);assert.ok(offer(s,side));assert.equal(s.rngState,rng);core.applyAction(s,side,action);assert.equal(s.snap99EvaluationLast.loser,foe);assert.equal(s.sides[side].supporterUsed,true);assert.equal(s.sides[side].bw8SupportersPlayed,1);assert.equal(s.sides[side].snap99HandPlayCount,1);assert.equal(s.sides[side].snap99OakPlayedTurn,8);assert.equal(s.sides[side].discard.filter(x=>x.uid==='eval').length,1);assert.equal(s.log.filter(x=>x.type==='snap99Evaluation').length,1);assert.equal(s.log.filter(x=>x.type==='trainer'&&x.cardId==='SNAP99-evaluation').length,1);assert.equal(s.phase,'promote');assert.equal(s.promotionSide,foe);assert.throws(()=>core.applyAction(s,side,action));
 });
 test(side+' normal action rejects missing Bench, unknown rarity and used Supporter without consuming RNG',()=>{
  const {s,foe}=scene(side,'SNAP99-078','SNAP99-129');addEval(s,side);const rng=s.rngState;const bench=s.sides[foe].bench;s.sides[foe].bench=[];assert.equal(offer(s,side),undefined);s.sides[foe].bench=bench;s.sides[side].supporterUsed=true;assert.equal(offer(s,side),undefined);s.sides[side].supporterUsed=false;s.sides[foe].active.cardId='base1-2';assert.equal(offer(s,side),undefined);assert.equal(s.rngState,rng);
 });
 test(side+' ordinary Trainer prevention resolves without producing an Evaluation report',()=>{
  const {s}=scene(side,'SNAP99-078','SNAP99-129');addEval(s,side);s.sides[side].xy4DizzyingWindUntil=8;s.rngState=0x80000000;const action=offer(s,side);assert.ok(action);core.applyAction(s,side,action);const prevented=s.log.find(x=>x.type==='xy4DizzyingWind'&&x.noEffect);assert.ok(prevented);assert.equal(s.snap99EvaluationLast,undefined);assert.ok(s.sides[side].discard.some(x=>x.uid==='eval'));
 });
}
test('committed score screen progressively reveals categories, technique and outcome without mutating report',()=>{
 const {s}=scene('player','SNAP99-113','SNAP99-129');addEval(s,'player');core.applyAction(s,'player',offer(s,'player'));const r=s.snap99EvaluationLast,before=JSON.stringify(s),html=ui._test.evaluationScreenHtml;
 assert.match(html(r,0),/NEXT SCORE/);assert.doesNotMatch(html(r,0),/Technique · attack demonstrations|returns to its owner/);assert.match(html(r,1),/SIZE/);assert.match(html(r,3),/Technique · attack demonstrations/);assert.match(html(r,3),/Rollout/);assert.match(html(r,6),/CONTINUE BATTLE/);assert.match(html(r,6),/No Prize awarded/);assert.equal(html(r,6),html(r,6));assert.equal(JSON.stringify(s),before);
 assert.equal(ui._test.evaluationReportFromLogs(s,[]),null);assert.deepEqual(ui._test.evaluationReportFromLogs(s,s.log),r);
});
test('tie presentation reports neither removal nor extra Prize; no previous result on unrelated log',()=>{
 const {s}=scene('player','SNAP99-078','SNAP99-078');addEval(s,'player');core.applyAction(s,'player',offer(s,'player'));const r=s.snap99EvaluationLast;assert.equal(r.loser,null);assert.match(ui._test.evaluationScreenHtml(r,6),/Tie! Neither Pokémon is removed/);assert.equal(ui._test.evaluationReportFromLogs(s,[{type:'attack'}]),null);
});
