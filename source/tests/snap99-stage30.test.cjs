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
 test(side+' own-turn Poison Checkup KO never recovers Grass Energy',()=>{
  const {s,us,them,foe}=fixture(side,'SNAP99-129');us.active.damage=20;us.active.conditions={poison:{amount:10}};us.active.energy={Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];const prizes=them.prizes.length;
  core.endTurn(s);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);assert.ok(us.discard.some(r=>r.uid==='rainbow'));assert.equal(us.snap99CuboneTurn,undefined);assert.equal(them.prizes.length,prizes-1);assert.equal(s.activeSide,foe);assert.equal(s.snap99BetweenTurns,undefined);
 });
 test(side+' own-turn Burn Checkup KO never recovers Grass Energy',()=>{
  const {s,us}=fixture(side,'SNAP99-129',true);us.active.damage=10;us.active.conditions={burn:{amount:20}};us.active.energy={Grass:1};core.endTurn(s);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.snap99CuboneTurn,undefined);
 });
 test(side+' New Moon prevents Cubone recovery on detached Egg',()=>{
  const {s,us}=fixture(side,'SNAP99-078');us.bench=[];bench(us,'sv3-92',0,'moon');bench(us,'sv3-93',1,'sun');const p=bench(us,'SNAP99-egg-zapdos',2,'egg');p.energy={Grass:2};p.specialEnergy=[ref('ex1-95','rainbow')];assert.equal(effects.newMoonProtects(s,p,data.cardById),true);act(s,side,a=>a.type==='discardFossil'&&a.benchIndex===2);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);assert.ok(us.discard.some(r=>r.uid==='rainbow'));assert.equal(us.snap99CuboneTurn,undefined);
 });
 test(side+' suppressed New Moon permits detached Egg recovery',()=>{
  const {s,us}=fixture(side,'SNAP99-078',true);us.bench=[];bench(us,'sv3-92',0,'moon');bench(us,'sv3-93',1,'sun');const p=bench(us,'SNAP99-egg-zapdos',2,'egg');p.energy={Grass:2};s.xy7HexManiacUntil=s.turnNumber;assert.equal(effects.newMoonProtects(s,p,data.cardById),false);act(s,side,a=>a.type==='discardFossil'&&a.benchIndex===2);settle(s);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);
 });
 test(side+' Wicked Wind suppresses Cubone for detached Egg',()=>{
  const {s,us}=fixture(side,'SNAP99-078');const p=bench(us,'SNAP99-egg-zapdos',1,'egg');p.energy={Grass:1};s.xy11WickedWindUntil=s.turnNumber;act(s,side,a=>a.type==='discardFossil'&&a.benchIndex===1);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.snap99CuboneTurn,undefined);
 });
 test(side+' Aquapolis attachment-triggered discard recovers Grass',()=>{
  const {s,us}=fixture(side,'ecard2-10');us.active.energy={Grass:1};us.hand=[ref('base1-98','fire')];us.handEnergyUsed=false;const actions=core.legalActions(s,side);const a=actions.find(a=>a.cardId==='base1-98'&&a.target==='active');assert.ok(a,JSON.stringify(actions));core.applyAction(s,side,a);settle(s);assert.equal(us.active.energy.Grass,0);assert.equal(us.active.energy.Fire,1);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass||0,0);
 });
}
for(const side of ['player','opponent']){
 test(side+' Wash Away heals bench and recovers Grass without duplicating Rainbow',()=>{const {s,us}=fixture(side,'neo4-52');const p=us.bench[0];us.active.energy={Water:1};p.damage=20;p.energy={Grass:2};p.specialEnergy=[ref('ex1-95','rainbow')];us.forceFirstCoinHeadTurn=s.turnNumber;begin(s,side,0);settle(s);assert.equal(p.damage,0);assert.equal(countEnergy(p),0);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.ok(us.discard.some(r=>r.uid==='rainbow'));});
 test(side+' Electric Blast recovers a Rainbow providing Lightning without retaining it attached',()=>{const {s,us}=fixture(side,'ecard3-19');us.active.energy={Lightning:3};us.active.specialEnergy=[ref('ex1-95','rainbow')];act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.effectSelection==='discard');settle(s);assert.ok(us.hand.some(r=>r.uid==='rainbow'));assert.equal(us.energyDiscard.Lightning,3);assert.equal(us.active.specialEnergy.length,0);});
}
for(const side of ['player','opponent']){
 test(side+' Super Energy Removal 2 self-discard recovers Grass on two tails',()=>{const {s,us}=fixture(side,'SNAP99-078',true);us.dp2ForceTailsUntil=s.turnNumber;us.active.energy={Grass:2,Fire:1};us.hand=[ref('ecard2-134','ser')];act(s,side,a=>a.type==='trainer'&&a.cardId==='ecard2-134');settle(s);assert.equal(countEnergy(us.active),0);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.energyDiscard.Fire,1);});
 test(side+' Dual Burn retains its two failed-coin payments',()=>{const {s,us}=fixture(side,'ecard2-148');us.dp2ForceTailsUntil=s.turnNumber;us.active.energy={Grass:2,Psychic:2,Lightning:1};begin(s,side,1);settle(s);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.equal(countEnergy(us.active),3);});
 test(side+' Burn Booster recovers its Grass payment',()=>{const {s,us}=fixture(side,'ecard3-8');us.active.energy={Grass:3};begin(s,side,1);settle(s);assert.equal(recovered(us),1);assert.equal(us.active.energy.Grass,2);assert.equal(us.energyDiscard.Grass||0,0);});
 test(side+' Critical Move recovers selected Basic Grass and keeps attack lock',()=>{const {s,us}=fixture(side,'ex16-13');us.active.energy={Grass:4};begin(s,side,0);settle(s);assert.equal(recovered(us),1);assert.equal(us.active.energy.Grass,3);assert.ok(us.active.ex16CriticalMoveBlockedUntil>8);});
 test(side+' Lightning Sphere may recover Rainbow Energy used as Lightning',()=>{const {s,us}=fixture(side,'ecard3-28');us.active.energy={Lightning:3};us.active.specialEnergy=[ref('ex1-95','rainbow')];us.forceFirstCoinHeadTurn=s.turnNumber;act(s,side,a=>a.type==='attack'&&a.attackIndex===0&&a.effectSelection==='try');settle(s);assert.ok(us.hand.some(r=>r.uid==='rainbow'));assert.equal(us.energyDiscard.Lightning,3);assert.equal(us.active.specialEnergy.length,0);});
}
