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
 test(side+' own-turn recoil KO recovers first Grass and preserves normal Prize award',()=>{
  const {s,us,them}=fixture(side,'SNAP99-129');const p=us.active;p.damage=20;p.energy={Water:1,Grass:2};const prizes=them.prizes.length;begin(s,side,0);settle(s);
  assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.energyDiscard.Water,1);assert.equal(us.snap99CuboneTurn,8);assert.ok(us.discard.some(r=>r.cardId==='SNAP99-129'));assert.equal(them.prizes.length,prizes-1);assert.notEqual(us.active?.uid,p.uid);
 });
 test(side+' own-turn recoil KO recovers the exact Rainbow Energy',()=>{
  const {s,us}=fixture(side,'SNAP99-129',true);us.active.damage=20;us.active.energy={Water:1};us.active.specialEnergy=[ref('ex1-95','rainbow')];begin(s,side,0);settle(s);assert.equal(us.hand.filter(r=>r.uid==='rainbow').length,1);assert.ok(!us.discard.some(r=>r.uid==='rainbow'));assert.equal(us.snap99CuboneTurn,8);
 });
 test(side+' opponent-turn knockout does not recover attached Grass',()=>{
  const {s,us,them}=fixture(side,'SNAP99-078');them.active=core.makePokemonSlot('SNAP99-129',1,'target');them.active.energy={Grass:2};them.active.specialEnergy=[ref('ex1-95','rainbow')];them.hand=[];begin(s,side,0);settle(s);assert.equal(recovered(them),0);assert.equal(them.energyDiscard.Grass,2);assert.ok(them.discard.some(r=>r.uid==='rainbow'));assert.equal(them.snap99CuboneTurn,undefined);
 });
 test(side+' Lost Zone KO keeps all attachments in Lost Zone without consuming recovery',()=>{
  const {s,us}=fixture(side,'SNAP99-129');us.active.damage=20;us.active.energy={Water:1,Grass:2};us.active.specialEnergy=[ref('ex1-95','rainbow')];us.active.pl1LostZoneOnKO=true;begin(s,side,0);settle(s);assert.equal(recovered(us),0);assert.equal(us.snap99CuboneTurn,undefined);assert.ok(us.lostZone.some(r=>r.uid==='rainbow'));assert.equal(us.lostZone.filter(r=>data.cardById(r.cardId)?.basicEnergy&&data.cardById(r.cardId)?.subtype==='Grass').length,2);
 });
 test(side+' KO without Sign retains normal discard',()=>{
  const {s,us}=fixture(side,'SNAP99-129');s.stadium=null;us.active.damage=20;us.active.energy={Water:1,Grass:2};begin(s,side,0);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);assert.equal(us.energyDiscard.Water,1);
 });
 test(side+' already-used Cubone allowance stays spent on recoil KO',()=>{
  const {s,us}=fixture(side,'SNAP99-129');us.snap99CuboneTurn=8;us.active.damage=20;us.active.energy={Water:1,Grass:2};begin(s,side,0);settle(s);assert.equal(recovered(us),0);assert.equal(us.energyDiscard.Grass,2);
 });
 test(side+' Wait for Prey reactive Energy discard uses Cubone Tree',()=>{
  const {s,us,them}=fixture(side,'SNAP99-078');us.active.energy={Fire:2,Grass:2};them.active.founjaWaitPreyUntil=8;begin(s,side,0);settle(s);assert.equal(countEnergy(us.active),0);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.energyDiscard.Fire,2);assert.equal(them.active.damage,60);
 });
 test(side+' Suction Cups discards remaining Energy after free retreat',()=>{
  const {s,us,them}=fixture(side,'SNAP99-101','ecard2-26');them.active=core.makePokemonSlot('ecard2-26',1,'octillery');const p=us.active;p.energy={Grass:2,Fire:1};act(s,side,a=>a.type==='retreat');settle(s);assert.equal(countEnergy(p),0);assert.equal(recovered(us),1);assert.equal(us.energyDiscard.Grass,1);assert.equal(us.energyDiscard.Fire,1);assert.ok(s.log.some(x=>x.type==='aquapolisSuctionCups'));
 });
 test(side+' voluntarily discarded Egg recovers attached Grass without a Prize',()=>{
  const {s,us,them}=fixture(side,'SNAP99-078');const p=bench(us,'SNAP99-egg-zapdos',1,'egg');p.energy={Grass:1};const prizes=them.prizes.length;act(s,side,a=>a.type==='discardFossil'&&a.benchIndex===1);settle(s);assert.equal(recovered(us),1);assert.equal(them.prizes.length,prizes);assert.ok(!us.bench.some(q=>q.uid==='egg'));
 });
}
