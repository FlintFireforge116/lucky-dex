'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcgp-battle-core'),D=require(A+'tcgp-battle-data'),P=require(A+'tcgp-battle-planning');
const sides=['player','opponent'],other=w=>w==='player'?'opponent':'player',base=D.CLASSIC.CLASSIC30_LOANER_DECK;
const basic=r=>D.cardById(r.cardId)?.basicEnergy;
function scene(w,id='swsh8-113'){
 const list=[id,...base.slice(1)];assert.ok(D.CLASSIC.validateDeck(list).ok);const s=C.createBattle({format:'classic',playerDeck:list,opponentDeck:list,seed:120,firstSide:w,playerBirthdayVirtual:true,opponentBirthdayVirtual:true});s.phase='battle';s.activeSide=w;s.turnNumber=8;
 for(const who of sides){const b=s.sides[who],pool=list.map((cardId,i)=>({uid:`private-${who}-${i}`,cardId})),take=id=>pool.splice(pool.findIndex(r=>r.cardId===id),1)[0],slot=id=>{const r=take(id);return C.makePokemonSlot(id,1,r.uid);};b.active=slot(id);b.bench=[slot('base1-60')];b.bench[0].benchSlot=0;b.active.energy=who===w?{Psychic:1}:{};b.active.specialEnergy=who===w?[take('base1-96')]:[];b.hand=[];b.discard=[];b.lostZone=[];b.energyDiscard={};b.turnCount=4;b.prizes=pool.splice(-5);b.deck=pool;b.energyTypes=['Psychic'];b.energyType='Psychic';b.energySupply=Array(240).fill('Psychic');b.energyUsed=true;b.energyAvailable=false;b.supporterUsed=false;b.stadiumUsed=false;}
 return {s,list,b:s.sides[w]};
}
function act(s,w,pred){const menu=C.legalActions(s,w),a=menu.find(pred);assert.ok(a,JSON.stringify(menu));C.applyAction(s,w,a);return a;}
function leap(s,w,keep=false){act(s,w,a=>a.type==='attack'&&a.attackIndex===1);assert.equal(s.phase,'effectChoice');act(s,w,a=>a.type==='effectChoice'&&a.choiceOption===(keep?1:0));for(let i=0;i<8&&['effectChoice','prizeChoice','promote'].includes(s.phase);i++){const actor=s.choiceSide||s.promotionSide||s.pendingPrizeClaims?.[0]?.side;act(s,actor,a=>!a.choiceSkip);}assert.equal(s.phase,'battle');}
function tracked(s,fn){const trackers=Object.fromEntries(sides.map(w=>[w,P.trackBattle(s,w)]));try{return fn(trackers);}finally{Object.values(trackers).forEach(t=>t.stop());}}
function prior(list){return {ownDeck:list,opponentHypotheses:[{deck:list,energyTypes:['Psychic']}]};}
for(const w of sides){
 test(w+' Psychic Leap reports only new physical Basic Energy and keeps both original decks conserved',()=>{const {s,list,b}=scene(w);tracked(s,ts=>{
  C.legalActions(s,w);assert.equal(ts[w].snapshot().sides[w].supplementalEnergy,undefined);leap(s,w);
  const refs=b.deck.filter(basic);assert.equal(refs.length,1);const id=refs[0].cardId;assert.equal(refs[0].zoneGenerated,false);assert.ok(b.deck.some(r=>r.cardId==='swsh8-113'));assert.ok(b.deck.some(r=>r.cardId==='base1-96'));assert.equal(b.active.cardId,'base1-60');
  for(const v of [other(w),w]){if(s.activeSide!==v)act(s,s.activeSide,a=>a.type==='endTurn');const k=ts[v].snapshot();assert.deepEqual(k.sides[w].supplementalEnergy,{[id+'|0']:1});assert.equal(k.sides[other(w)].supplementalEnergy,undefined);assert.ok(!JSON.stringify(k).includes('private-'));const o=ts[v].observe(),world=P.sampleScenario(o,prior(list),42),hyp=P.simulate(o,world,43).scenarioSnapshot();const physical=[...hyp.sides[w].hand,...hyp.sides[w].deck].filter(basic);assert.equal(physical.length,1);assert.equal(physical[0].cardId,id);assert.equal(physical[0].zoneGenerated,false);assert.ok(hyp.sides[w].prizes.every(r=>!basic(r)));assert.ok(!JSON.stringify(o).includes('private-'));}
  const o=ts[s.activeSide].observe();assert.ok(P.publicHypotheses(o,42).length);const r=P.planExpert(o,[42,44].map(seed=>({seed,scenario:P.sampleScenario(o,prior(list),seed)})),{maxNodes:512,beamWidth:3,maxLines:2,maxActions:4,horizon:5});assert.ok(r.stats.expanded>0,JSON.stringify(r));assert.ok(r.best?.achievedTurns>=1,JSON.stringify(r));
 });});
 test(w+' Psychic Leap keep choice creates no supplemental evidence',()=>{const {s,b}=scene(w);tracked(s,ts=>{leap(s,w,true);assert.equal(b.active.cardId,'swsh8-113');assert.equal(b.active.energy.Psychic,1);assert.ok(!b.deck.some(basic));for(const v of sides)assert.equal(ts[v].snapshot().sides[w].supplementalEnergy,undefined);});});
 test(w+' multiple types are recorded at actual count and existing Special Energy is not counted',()=>{const {s,b}=scene(w);b.active.energy={Psychic:2,Fire:1};tracked(s,ts=>{leap(s,w);const want={};for(const r of b.deck.filter(basic)){assert.equal(r.zoneGenerated,false);const key=r.cardId+'|0';want[key]=(want[key]||0)+1;}assert.equal(Object.values(want).reduce((a,b)=>a+b,0),3);for(const v of sides)assert.deepEqual(ts[v].snapshot().sides[w].supplementalEnergy,want);});});
}
for(const w of sides)test(w+' Flower Bearing records the opposing owner and preserves bottom-only return',()=>{
 const {s}=scene(w,'swsh4-15'),b=s.sides[w],f=s.sides[other(w)];b.active.energy={Grass:2};f.active.energy={Psychic:1,Water:2};s.rngState=2;
 function attack(x){act(x,w,a=>a.type==='attack'&&a.attackIndex===1);for(let i=0;i<8&&['effectChoice','prizeChoice','promote'].includes(x.phase);i++){const actor=x.choiceSide||x.promotionSide||x.pendingPrizeClaims?.[0]?.side;act(x,actor,a=>!a.choiceSkip);}}
 const clone=JSON.parse(JSON.stringify(s));attack(clone);
 tracked(s,ts=>{attack(s);assert.deepEqual(s,clone);assert.equal(b.active.cardId,'swsh4-15');assert.equal(f.active.cardId,'base1-60');assert.equal(f.deck.slice(-4).filter(basic).length,3);const expected={};for(const r of f.deck.filter(basic)){assert.equal(r.zoneGenerated,false);const key=r.cardId+'|0';expected[key]=(expected[key]||0)+1;}assert.equal(Object.values(expected).reduce((a,b)=>a+b,0),3);for(const v of sides){assert.deepEqual(ts[v].snapshot().sides[other(w)].supplementalEnergy,expected);assert.equal(ts[v].snapshot().sides[w].supplementalEnergy,undefined);}});
});
