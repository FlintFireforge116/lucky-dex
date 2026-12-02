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


const demonstrate=(s,side,i,seed=1234)=>{const before=JSON.stringify(s),r=core.snap99EvaluationDemonstrate(s,side,i,seed);assert.equal(JSON.stringify(s),before);assert.equal(r.choicesResolved,true);return r.technique;};
for(const side of ['player','opponent']){
 test(side+' Technique includes overkill damage and opposing Bench damage once',()=>{const {s,us,them}=scene(side,'SNAP99-084','SNAP99-129');us.active.energy={};them.active.damage=20;assert.deepEqual(demonstrate(s,side,1),{damage:20,benchDamage:20,counters:0,conditions:0,checkup:0,directKO:0,total:40});});
 test(side+' Technique excludes allied Lava Burst damage',()=>{const {s,us}=scene(side,'SNAP99-006','SNAP99-130');us.active.energy={};s.stadium={cardId:'SNAP99-lava',uid:'lava',ownerSide:side};const r=demonstrate(s,side,1);assert.equal(r.damage,120);assert.equal(r.benchDamage,40);assert.equal(r.total,160);});
 test(side+' Technique includes Confusion but not unrelated Poison',()=>{const {s,them}=scene(side,'SNAP99-016','SNAP99-130');them.active.conditions={poison:{amount:50}};const r=demonstrate(s,side,0);assert.equal(r.damage,10);assert.equal(r.conditions,30);assert.equal(r.checkup,0);assert.equal(r.total,40);});
 test(side+' Technique counts one tick of reapplied modified Poison with Virbank City Gym',()=>{const {s,them}=scene(side,'SNAP99-089','SNAP99-130');them.active.conditions={poison:{amount:50}};s.stadium={cardId:'bw8-126',uid:'virbank',ownerSide:side};const r=demonstrate(s,side,1);assert.equal(r.damage,0);assert.equal(r.checkup,70);assert.equal(r.total,70);});
 test(side+' Technique counts only one Burn tick and excludes unrelated existing Poison',()=>{const {s,them}=scene(side,'SNAP99-059','SNAP99-130');them.active.conditions={poison:{amount:50}};const r=demonstrate(s,side,1);assert.equal(r.damage,60);assert.equal(r.checkup,20);assert.equal(r.total,80);});
 test(side+' Technique counts selectable damage counters without double counting',()=>{const {s}=scene(side,'SNAP99-delta-4','SNAP99-130');const r=demonstrate(s,side,1);assert.equal(r.damage,0);assert.equal(r.benchDamage,0);assert.equal(r.counters,100);assert.equal(r.total,100);});
 test(side+' Technique direct KO awards fixed points and no fake HP damage',()=>{const {s}=scene(side,'dp7-20','SNAP99-078');const r=demonstrate(s,side,0);assert.equal(r.damage,0);assert.equal(r.directKO,50);assert.equal(r.total,50);});
 test(side+' Technique does not award a failed direct KO against an evolved Pokemon',()=>{const {s,them}=scene(side,'dp7-20','SNAP99-130');them.active.stack=['SNAP99-129','SNAP99-130'];const r=demonstrate(s,side,0);assert.equal(r.directKO,0);});
 test(side+' Technique does not award direct KO bonus for normal damage KO',()=>{const {s}=scene(side,'SNAP99-078','SNAP99-129');const r=demonstrate(s,side,0);assert.equal(r.total,60);assert.equal(r.directKO,0);});
 test(side+' Technique honors Mew shield and excludes retaliatory damage',()=>{const {s}=scene(side,'SNAP99-078','SNAP99-151');assert.equal(demonstrate(s,side,0).total,0);});
}

for(const side of ['player','opponent']){
 test(side+' report scores two independent attacks from original battlefield without mutation',()=>{const {s,us}=scene(side,'SNAP99-078','SNAP99-129');us.active.energy={};const before=JSON.stringify(s),r=core.snap99EvaluationReport(s,side,[1234,5678]);assert.equal(r.technique,140);assert.equal(r.size,110);assert.equal(r.pose,100);assert.equal(r.special,20);assert.equal(r.provisionalTotal,370);assert.equal(r.demonstrations.length,2);assert.equal(JSON.stringify(s),before);assert.throws(()=>core.snap99EvaluationReport(s,side,[1234,1234]),/distinct/);});
 test(side+' historical rarity maps through canonical classifier, missing metadata remains unknown',()=>{const {s}=scene(side,'neo1-1','SNAP99-130');assert.equal(core.snap99EvaluationBase(s,side).special,40);s.sides[side].active=core.makePokemonSlot('base1-2',1,'base');assert.equal(core.snap99EvaluationReport(s,side,[1234]).provisionalTotal,null);});
 test(side+' Checkup records actual burn recovery coin without touching live RNG',()=>{const {s}=scene(side,'SNAP99-059','SNAP99-130');const before=JSON.stringify(s),r=core.snap99EvaluationDemonstrate(s,side,1,1234);assert.equal(r.checkupCoins.filter(c=>c.status==='burn').length,1);assert.equal(JSON.stringify(s),before);});
 test(side+' Koffing Smoke successful attack-triggered statuses contribute a single tick each',()=>{const {s,us}=scene(side,'SNAP99-078','SNAP99-130');s.stadium={cardId:'SNAP99-sign-3',uid:'smoke',ownerSide:side};us.active.energy={Fire:1};const scores=new Set();for(const seed of [1234,5678,900000,123456789,4294967295]){const r=demonstrate(s,side,0,seed);scores.add(r.checkup);assert.ok([0,30].includes(r.checkup));}assert.deepEqual(scores,new Set([0,30]));});
}
for(const side of ['player','opponent']){
 test(side+' Cubone fixture recovers the attached Grass payment from Amazing Burst',()=>{const {s,us}=scene(side,'swsh4-138','SNAP99-130');s.stadium={cardId:'SNAP99-sign-4',uid:'sign',ownerSide:side};us.active.energy={Grass:1,Lightning:1,Fighting:1};us.hand=[];us.energyDiscard={};attack(s,side,0);assert.equal(countEnergy(us.active),0);assert.equal(Number(us.energyDiscard.Grass||0),0);assert.ok(us.hand.some(x=>data.cardById(x.cardId)?.subtype==='Grass'));assert.equal(us.energyDiscard.Lightning,1);assert.equal(us.energyDiscard.Fighting,1);});
}
