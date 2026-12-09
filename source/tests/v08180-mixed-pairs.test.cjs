'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',data=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
function scene(side,id,name,{bench=false,ownBench=false}={}){const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:31,firstSide:side,playerEnergyTypes:['Metal'],opponentEnergyTypes:['Metal']});s.phase='battle';s.activeSide=side;s.turnNumber=8;const other=side==='player'?'opponent':'player';for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot(w===side?id:'LAB-SUBSTITUTE',1,w+'a');b.active.weaknessOverride='None';b.active.resistanceOverride='None';b.bench=(w===side?ownBench:bench)?[0,1].map(i=>({...core.makePokemonSlot('LAB-SUBSTITUTE',1,w+'b'+i),benchSlot:i})):[];}const us=s.sides[side],them=s.sides[other],a=data.cardById(id).attacks.find(a=>a.name===name);assert.ok(a);for(const [t,k] of Object.entries(data.ENERGY_CODE)){const n=String(a.cost).split(k).length-1;if(n)us.active.energy[t]=n;}return {s,us,them,side,id,name};}
function attacks(h){return core.legalActions(h.s,h.side).filter(a=>a.type==='attack'&&data.cardById(a.attackCardId).attacks[a.attackIndex].name===h.name);}
const refs=(...ids)=>ids.map((cardId,i)=>({cardId,uid:'special'+i}));
function choose(h,match){assert.equal(h.s.phase,'effectChoice');const p=h.s.pendingChoice;assert.equal(p.kind,'option');const options=core.legalActions(h.s,h.side);assert.ok(!options.some(a=>a.choiceSkip));const a=options.find(a=>match(p.options[a.choiceOption]));assert.ok(a,JSON.stringify(p.options));assert.ok(data.cardById(a.choiceCardId)?.kind==='energy','Energy choice should identify actual Energy artwork');core.applyAction(h.s,h.side,a);}
function finish(h,damage){assert.notEqual(h.s.phase,'effectChoice');assert.equal(h.them.active.damage,damage);}
const cases=[
 ['ex3-90','Dragon Wave','Water','Lightning',70],['ex3-93','Mist Ball','Fire','Water',100],
 ['dp4-22','Mist Ball','Fire','Water',80],['pop7-3','Mist Ball','Fire','Water',80],
 ['dp6-142','Cyber Shock','Lightning','Metal',80],['dp7-24','Steam Twister','Fire','Water',120],
 ['pl4-96','Psychic Bolt','Lightning','Psychic',100],['col1-20','Inferno Spear','Fire','Lightning',100],
 ['col1-SL10','Inferno Spear','Fire','Lightning',100],['sm1-96','Dragon Wave','Grass','Lightning',130],
 ['sm3-100','Core Enforcer','Darkness','Fairy',150],['smp-SM48','Core Enforcer','Darkness','Fairy',150],
 ['xyp-XY141','Dragon Blast','Fire','Lightning',120],['xyp-XY39','Dragon Blast','Water','Lightning',150],
 ['smp-SM135','Mist Ball','Fire','Psychic',110]
];
function fixture(side,id,name,basic,specials=[]){const h=scene(side,id,name);h.us.active.energy=basic;h.us.active.specialEnergy=specials;h.us.active.wpColoring='Grass';h.us.sm12SolarPowerTurn=h.us.turnCount;h.s.rngState=123456789;return h;}
function start(h){const a=attacks(h);assert.equal(a.length,1);core.applyAction(h.s,h.side,a[0]);}
for(const side of ['player','opponent'])for(const [id,name,t1,t2,damage] of cases){
 test(`${side} ${id} ${name}: reserve Rainbow for second type`,()=>{const h=fixture(side,id,name,{[t1]:1},refs('hgss1-104'));start(h);assert.equal(h.s.pendingChoice.options.length,1);choose(h,x=>x.includes(t1+' Energy'));choose(h,x=>x.includes('Rainbow Energy'));finish(h,damage);assert.equal(h.us.energyDiscard[t1],1);assert.equal(h.us.discard.filter(r=>r.uid==='special0').length,1);if(id==='dp6-142')assert.ok(h.them.active.conditions.paralysis);});
 test(`${side} ${id} ${name}: choose Basics and preserve Rainbow`,()=>{const h=fixture(side,id,name,{[t1]:1,[t2]:1},refs('hgss1-104'));start(h);choose(h,x=>x.includes(t1+' Energy'));choose(h,x=>x.includes(t2+' Energy'));finish(h,damage);assert.deepEqual(h.us.energyDiscard,{[t1]:1,[t2]:1});assert.equal(h.us.active.specialEnergy[0].uid,'special0');});
 test(`${side} ${id} ${name}: partial payment preserves unrelated card`,()=>{const h=fixture(side,id,name,{[t2]:1,Colorless:1},refs('hgss1-103'));start(h);choose(h,x=>x.includes(t2+' Energy'));finish(h,damage);assert.deepEqual(h.us.energyDiscard,{[t2]:1});assert.equal(h.us.active.specialEnergy[0].uid,'special0');});
 test(`${side} ${id} ${name}: empty secondary payment preserves damage`,()=>{const h=fixture(side,id,name,{},refs('hgss1-103'));start(h);finish(h,damage);assert.equal(h.us.active.specialEnergy[0].uid,'special0');});
 test(`${side} ${id} ${name}: Luminous activates after Rainbow is removed`,()=>{const h=fixture(side,id,name,{},refs('hgss1-104','sv2-191'));start(h);choose(h,x=>x.includes('Rainbow Energy'));choose(h,x=>x.includes('Luminous Energy'));finish(h,damage);assert.deepEqual(h.us.discard.filter(r=>r.uid.startsWith('special')).map(r=>r.uid).sort(),['special0','special1']);});
}
for(const side of ['player','opponent'])test(`${side} Latias SM135 heads preserves both Energy`,()=>{const h=fixture(side,'smp-SM135','Mist Ball',{Fire:1,Psychic:1});h.s.rngState=1;start(h);finish(h,110);assert.deepEqual(h.us.active.energy,{Fire:1,Psychic:1});});
for(const side of ['player','opponent']){
 test(`${side} Cyber Shock respects effect prevention after both discards`,()=>{const h=fixture(side,'dp6-142','Cyber Shock',{Lightning:1,Metal:1});h.them.active.neoDestinyPreventEffectsUntil=h.s.turnNumber;start(h);choose(h,x=>x.includes('Lightning Energy'));choose(h,x=>x.includes('Metal Energy'));finish(h,80);assert.ok(!h.them.active.conditions.paralysis);assert.deepEqual(h.us.energyDiscard,{Lightning:1,Metal:1});});
 for(const [id,name,t1,t2,damage] of cases)test(`${side} ${id} ${name}: ordinary printed cost remains mandatory`,()=>{const h=scene(side,id,name);h.us.active.energy={};assert.equal(attacks(h).length,0);});
}
