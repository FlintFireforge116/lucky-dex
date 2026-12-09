'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',data=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core');
const modern=['bw1-71','bw4-102','bwp-BW09','sm8-106','rsv10pt5-62','rsv10pt5-143'];

function scene(side,id,targetId,energy){const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:31,firstSide:side,playerEnergyTypes:['Metal'],opponentEnergyTypes:['Metal']});s.phase='battle';s.activeSide=side;s.turnNumber=8;const other=side==='player'?'opponent':'player';for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot(w===side?id:targetId,1,w+'a');b.active.weaknessOverride='None';b.active.resistanceOverride='None';b.bench=[{...core.makePokemonSlot('LAB-SUBSTITUTE',1,w+'b'),benchSlot:0}];}const us=s.sides[side],them=s.sides[other];us.active.energy={...energy};const attacker=us.active,defender=them.active;defender.energy={Metal:1,Lightning:1};if(id==='sm8-106')them.prizes.length=2;return {s,side,id,us,them,attacker,defender};}
const ui=require(A+'tcgp-battle-ui');

for(const side of ['player','opponent'])for(const id of ['bw1-71','sv3pt5-151','dp1-22'])for(const targetIndex of [null,0,2])test(`${side} ${id} copies Nightcap then Aqua Dive to ${targetIndex}`,()=>{
 const h=scene(side,id,'sm8-106',{Psychic:3});h.them.prizes.length=2;h.them.bench=[0,2].map(i=>({...core.makePokemonSlot('sv2-41',1,'donor'+i),benchSlot:i}));
 const opts=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='sm8-106'&&a.choiceAttackIndex===0);
 const parsed=opts.map(a=>[a,JSON.parse(a.copiedEffectSelection||'{}')]);
 const match=parsed.find(([a,n])=>n.choiceCardId==='sv2-41'&&n.choiceAttackIndex===1&&n.choiceBenchIndex===2&& (targetIndex===null?n.target==='opponentActive':n.target==='opponentBench'&&n.benchIndex===targetIndex));assert.ok(match,JSON.stringify(opts));
 const [a,n]=match;assert.equal(JSON.parse(n.copiedEffectSelection).target,targetIndex===null?'opponentActive':'opponentBench');
 const label=ui._test.copiedAttackLabel(a,h.s,side);assert.match(label,/COPY Nihilego/);assert.match(label,/COPY Paldean Tauros \(Bench 3\): Aqua Dive/);assert.match(label,new RegExp('Target '+(targetIndex===null?'Active':'Bench '+(targetIndex+1))));
 assert.ok(!parsed.some(([a,n])=>n.choiceCardId==='sm8-106'&&n.choiceAttackIndex===0));
 core.applyAction(h.s,side,a);assert.equal(h.defender.damage,targetIndex===null?60:0);for(const b of h.them.bench)assert.equal(b.damage,b.benchSlot===targetIndex?60:0);
});
for(const side of ['player','opponent'])for(const id of ['bw1-71','sv3pt5-151','dp1-22'])test(`${side} ${id} copies Nightcap then Kindle with physical payment`,()=>{
 const h=scene(side,id,'sm8-106',{Psychic:2,Water:1});h.them.prizes.length=2;h.them.bench=[{...core.makePokemonSlot('gym1-61',1,'donor'),benchSlot:2}];
 const opts=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='sm8-106'&&a.choiceAttackIndex===0);const a=opts.find(a=>{const n=JSON.parse(a.copiedEffectSelection||'{}');return n.choiceCardId==='gym1-61'&&n.choiceAttackIndex===0&&/Water Energy/.test(n.choiceLabel||'');});assert.ok(a,JSON.stringify(opts));
 core.applyAction(h.s,side,a);assert.equal(h.defender.damage,10);assert.equal(h.us.energyDiscard.Water,1);assert.equal(h.attacker.energy.Psychic,2);
 const p=h.s.pendingChoice;assert.ok(p);const choose=core.legalActions(h.s,side).find(a=>/Lightning Energy/.test(p.options[a.choiceOption]));assert.ok(choose);core.applyAction(h.s,side,choose);assert.equal(h.them.energyDiscard.Lightning,1);assert.equal(h.defender.energy.Metal,1);
});
for(const side of ['player','opponent'])test(`${side} nested copy retains actual post-hit search choice`,()=>{
 const h=scene(side,'sv3pt5-151','sm8-106',{Psychic:3});h.them.prizes.length=2;h.them.bench=[{...core.makePokemonSlot('bw1-71',1,'donor'),benchSlot:2}];h.us.deck=[{uid:'first',cardId:'base1-98'},{uid:'second',cardId:'base1-99'}];
 const opts=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='sm8-106'&&a.choiceAttackIndex===0);const a=opts.find(a=>{const n=JSON.parse(a.copiedEffectSelection||'{}');return n.choiceCardId==='bw1-71'&&n.choiceAttackIndex===0;});assert.ok(a,JSON.stringify(opts));
 core.applyAction(h.s,side,a);assert.equal(h.s.phase,'effectChoice');const pick=core.legalActions(h.s,side).find(a=>a.choiceDeckIndex===h.us.deck.findIndex(r=>r.uid==='second'));assert.ok(pick);core.applyAction(h.s,side,pick);assert.ok(h.us.hand.some(r=>r.uid==='second'));assert.ok(h.us.deck.some(r=>r.uid==='first'));
});

for(const side of ['player','opponent'])test(`${side} copying Nightcap respects its printed Prize condition`,()=>{
 const h=scene(side,'bw1-71','sm8-106',{Psychic:3});h.them.bench=[{...core.makePokemonSlot('sv2-41',1,'donor'),benchSlot:2}];
 for(const n of [1,3]){h.them.prizes.length=n;assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='attack'&&a.choiceCardId==='sm8-106'&&a.choiceAttackIndex===0));}
 h.them.prizes.length=2;assert.ok(core.legalActions(h.s,side).some(a=>a.type==='attack'&&a.choiceCardId==='sm8-106'&&a.choiceAttackIndex===0));
});
for(const side of ['player','opponent'])test(`${side} mirror Foul Play offers terminating Nasty Plot but not endless copy`,()=>{
 const h=scene(side,'bw1-71','bw1-71',{Psychic:3});h.us.deck=[{uid:'first',cardId:'base1-98'},{uid:'second',cardId:'base1-99'}];
 const opts=core.legalActions(h.s,side).filter(a=>a.type==='attack'&&a.choiceCardId==='bw1-71'&&a.choiceAttackIndex===1);assert.equal(opts.length,1);
 assert.equal(JSON.parse(opts[0].copiedEffectSelection).choiceAttackIndex,0);core.applyAction(h.s,side,opts[0]);assert.equal(h.s.phase,'effectChoice');const pick=core.legalActions(h.s,side).find(a=>a.choiceDeckIndex===h.us.deck.findIndex(r=>r.uid==='second'));assert.ok(pick);core.applyAction(h.s,side,pick);assert.ok(h.us.hand.some(r=>r.uid==='second'));
});

for(const side of ['player','opponent'])test(`${side} compound Mini-Metronome mirror terminates menu expansion`,()=>{
 const h=scene(side,'ecard2-39','ecard2-39',{Psychic:3});const opts=core.legalActions(h.s,side).filter(a=>a.type==='attack');assert.ok(opts.length>0);assert.ok(opts.length<12);
});
