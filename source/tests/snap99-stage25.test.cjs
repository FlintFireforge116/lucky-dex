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
const ai=require('../app/src/main/assets/tcgp-battle-ai');
const estimate=ai._test.snap99EvaluationEstimate;
function cleanScene(side,id,foeId){const x=scene(side,id,foeId);for(const who of ['player','opponent']){const b=x.s.sides[who];b.hand=[];b.active.energy={};b.bench[0].energy={};b.energySupply=[];b.energyTypes=[];b.energyAvailable=false;b.energyUsed=true;}addEval(x.s,side);return x;}
for(const side of ['player','opponent']){
 test(side+' forecasts favourable Evaluation without mutating live state or RNG',()=>{
  const {s,foe}=cleanScene(side,'SNAP99-078','SNAP99-129');s.sides[foe].active.energy={Water:4};const a=offer(s,side);assert.ok(a);const before=JSON.stringify(s),r=estimate(s,side,a);assert.ok(r);assert.equal(r.wins,r.samples);assert.equal(r.losses,0);assert.equal(JSON.stringify(s),before);
  for(const difficulty of ai.DIFFICULTIES)assert.equal(ai.chooseAction(s,side,difficulty,0)?.cardId,'SNAP99-evaluation',difficulty);
  assert.equal(s.snap99EvaluationLast,undefined);
 });
 test(side+' declines certain loss and tie at every difficulty',()=>{
  for(const [own,enemy] of [['SNAP99-129','SNAP99-078'],['SNAP99-078','SNAP99-078']]){
    const {s}=cleanScene(side,own,enemy),a=offer(s,side),r=estimate(s,side,a);assert.ok(r);assert.equal(r.wins,0);
    for(const difficulty of ai.DIFFICULTIES)assert.notEqual(ai.chooseAction(s,side,difficulty,0)?.cardId,'SNAP99-evaluation',difficulty);
  }
 });
 test(side+' estimates do not depend on actual RNG or hidden opposing hand, either deck or face-down prizes',()=>{
  const {s,foe}=cleanScene(side,'SNAP99-113','SNAP99-078');s.sides[foe].hand=[ref('sv1-188','hidden1')];const a=offer(s,side),r=estimate(s,side,a);assert.ok(r);assert.ok(r.wins>0&&r.losses>0,JSON.stringify(r));
  const t=JSON.parse(JSON.stringify(s));t.rngState=987654321;t.sides[foe].hand=[ref('sv1-30','hidden2')];for(const who of ['player','opponent']){t.sides[who].deck=t.sides[who].deck.map((_,i)=>ref('sv1-36','hidden-deck-'+i));t.sides[who].prizes=t.sides[who].prizes.map((_,i)=>({...ref('sv1-194','hidden-prize-'+i),faceUp:false}));}
  assert.deepEqual(estimate(t,side,a),r);
  const projected=ai._test.evaluate(ai._test.publicPosition(s,side),a,side,3);assert.equal(projected.next,null);
 });
 test(side+' preserves a certain winning attack instead of removal without a Prize',()=>{
  const {s,foe}=cleanScene(side,'SNAP99-078','SNAP99-129');s.sides[side].active.energy={Fire:3};s.sides[side].prizes=s.sides[side].prizes.slice(0,1);assert.ok(offer(s,side));for(const difficulty of ai.DIFFICULTIES)assert.equal(ai.chooseAction(s,side,difficulty,0)?.type,'attack',difficulty);
 });
}
test('risk thresholds distinguish difficulty and reject negative expected value',()=>{
 const worth=ai._test.snap99EvaluationWorth, sample={winRate:.75,lossRate:.25,utility:40};assert.equal(worth(sample,0),false);assert.equal(worth(sample,1),false);assert.equal(worth(sample,2),true);assert.equal(worth(sample,3),true);assert.equal(worth({...sample,utility:-10},3),false);assert.equal(worth(null,3),false);
});
test('masked forecast accounts for Trainer prevention without committing results',()=>{
 const {s}=cleanScene('opponent','SNAP99-078','SNAP99-129');s.sides.opponent.xy4DizzyingWindUntil=8;const a=offer(s,'opponent'),r=estimate(s,'opponent',a);assert.ok(r);assert.ok(r.prevented>0&&r.wins>0,JSON.stringify(r));assert.equal(r.wins+r.losses+r.ties+r.prevented,r.samples);assert.equal(s.snap99EvaluationLast,undefined);
});
test('CPU uses ordinary alternative Supporter rather than losing Evaluation',()=>{
 const {s}=cleanScene('opponent','SNAP99-129','SNAP99-078');s.sides.opponent.hand.push(ref('sv1-189','research'));const a=offer(s,'opponent');assert.ok(a);assert.equal(estimate(s,'opponent',a).wins,0);assert.equal(ai.chooseAction(s,'opponent','Beginner',0)?.cardId,'sv1-189');
});
