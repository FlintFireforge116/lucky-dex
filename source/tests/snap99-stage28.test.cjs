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


const choose=(s,pred)=>act(s,s.choiceSide,a=>a.type==='effectChoice'&&pred(a));
function fixture(side,id,cosmic=false){const x=scene(side,id,'SNAP99-130');x.s.stadium={cardId:cosmic?'SNAP99-cosmic-4':'SNAP99-sign-4',uid:'tree',ownerSide:side};x.us.hand=[];x.us.energyDiscard={};return x;}
function begin(s,side,i){act(s,side,a=>a.type==='attack'&&a.attackIndex===i);}
function recovered(us){return us.hand.filter(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Grass').length;}
for(const side of ['player','opponent']){
 for(const pick of [0,1])test(side+' simultaneous Fiery Explosion lets owner choose '+(pick?'Rainbow':'Basic Grass'),()=>{
  const {s,us,them}=fixture(side,'SNAP99-146',!!pick);us.active.energy={Fire:4,Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];const p=us.active,target=them.active;begin(s,side,0);
  assert.equal(s.phase,'effectChoice');assert.match(s.pendingChoice.prompt,/Cubone Tree/);assert.equal(s.choiceSide,side);assert.equal(p.energy.Grass,2);assert.equal(p.specialEnergy.length,1);assert.equal(target.damage,180);
  choose(s,a=>a.choiceOption===pick);finish(s);assert.equal(countEnergy(p),0);assert.equal(us.energyDiscard.Fire,4);assert.equal(us.energyDiscard.Grass,pick?2:1);assert.equal(recovered(us),pick?0:1);assert.equal(us.hand.some(r=>r.uid==='rainbow'),!!pick);assert.equal(us.discard.some(r=>r.uid==='rainbow'),!pick);assert.equal(us.snap99CuboneTurn,8);assert.equal(target.damage,180);
 });
 test(side+' identical Basic Grass payments do not require another prompt',()=>{const {s,us}=fixture(side,'SNAP99-146');us.active.energy={Fire:4,Grass:2};begin(s,side,0);assert.notEqual(s.phase,'effectChoice');assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);});
 test(side+' two distinct Special Energy providers preserve selected physical card',()=>{const {s,us}=fixture(side,'SNAP99-146');us.active.energy={Fire:4};us.active.specialEnergy=[ref('ex1-95','rainbow1'),ref('ex1-95','rainbow2')];begin(s,side,0);assert.equal(s.phase,'effectChoice');choose(s,a=>a.choiceOption===1);finish(s);assert.ok(us.hand.some(r=>r.uid==='rainbow2'));assert.ok(us.discard.some(r=>r.uid==='rainbow1'));assert.equal(us.active.specialEnergy.length,0);});
}
for(const side of ['player','opponent']){
 test(side+' simultaneous discard after earlier Cubone recovery does not prompt or refund',()=>{const {s,us}=fixture(side,'SNAP99-146');us.snap99CuboneTurn=s.turnNumber;us.active.energy={Fire:4,Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];begin(s,side,0);assert.notEqual(s.phase,'effectChoice');assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);assert.ok(us.discard.some(r=>r.uid==='rainbow'));});
 test(side+' simultaneous discard without Cubone retains ordinary resolution',()=>{const {s,us}=fixture(side,'SNAP99-146');s.stadium=null;us.active.energy={Fire:4,Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];begin(s,side,0);assert.notEqual(s.phase,'effectChoice');assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);assert.ok(us.discard.some(r=>r.uid==='rainbow'));});
 test(side+' Cubone in second slot offers the same recovery options',()=>{const {s,us}=fixture(side,'SNAP99-146',true);s.snap99SecondStadium=s.stadium;s.stadium={cardId:'SNAP99-sign-1',uid:'rock',ownerSide:side};us.active.energy={Fire:4,Grass:1};us.active.specialEnergy=[ref('ex1-95','rainbow')];begin(s,side,0);assert.equal(s.phase,'effectChoice');choose(s,a=>a.choiceOption===1);finish(s);assert.ok(us.hand.some(r=>r.uid==='rainbow'));assert.equal(us.energyDiscard.Grass,1);});
}
