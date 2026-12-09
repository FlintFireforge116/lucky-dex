'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/';
// The source archive contains a BW11 placeholder; APK CI must use all 140
// authentic generated prints. Locally exercise the exact generated target in
// this isolated test process without changing any packaged catalogue asset.
const bw11Path=require.resolve(A+'tcg-classic-legendary-treasures');
const bw11=require(bw11Path),fixtureBW11=require('./fixtures/bw11-101-generated.json');
if(process.env.GITHUB_ACTIONS==='true')assert.equal(bw11.CARDS.length,140,'Generate Legendary Treasures before APK audit');
if(!bw11.CARDS.length){
 require.cache[bw11Path].exports={...bw11,CARDS:[fixtureBW11],cardById:id=>id===fixtureBW11.id?fixtureBW11:null};
}else{
 const actual=bw11.CARDS.find(c=>c.id===fixtureBW11.id);
 assert.ok(actual,'Generated Legendary Treasures is missing White Kyurem-EX');
 assert.deepEqual(actual.attacks,fixtureBW11.attacks,'Generated Ice Burn/Dragon Stream differs from the pinned fixture');
}
const data=require(A+'tcg-classic-battle-data'),core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects');
function scene(side,id,name,{bench=false,ownBench=false}={}){const s=core.createBattle({format:'classic',playerDeck:data.CLASSIC30_LOANER_DECK,opponentDeck:data.CLASSIC30_LOANER_DECK,seed:31,firstSide:side,playerEnergyTypes:['Metal'],opponentEnergyTypes:['Metal']});s.phase='battle';s.activeSide=side;s.turnNumber=8;const other=side==='player'?'opponent':'player';for(const w of ['player','opponent']){const b=s.sides[w];b.turnCount=4;b.hand=[];b.discard=[];b.energyDiscard={};b.active=core.makePokemonSlot(w===side?id:'LAB-SUBSTITUTE',1,w+'a');b.active.weaknessOverride='None';b.active.resistanceOverride='None';b.bench=(w===side?ownBench:bench)?[0,1].map(i=>({...core.makePokemonSlot('LAB-SUBSTITUTE',1,w+'b'+i),benchSlot:i})):[];}const us=s.sides[side],them=s.sides[other],a=data.cardById(id).attacks.find(a=>a.name===name);assert.ok(a);for(const [t,k] of Object.entries(data.ENERGY_CODE)){const n=String(a.cost).split(k).length-1;if(n)us.active.energy[t]=n;}return {s,us,them,side,id,name};}
function attacks(h){return core.legalActions(h.s,h.side).filter(a=>a.type==='attack'&&data.cardById(a.attackCardId).attacks[a.attackIndex].name===h.name);}
const refs=(...ids)=>ids.map((cardId,i)=>({cardId,uid:'special'+i}));
const expected={"dp6-29":"Major Earthquake","dp6-32":"High Tide","dp7-3":"Spreading Fire","col1-2":"Cell Storm","col1-SL1":"Cell Storm","bw7-103":"Ice Burn","bw7-146":"Ice Burn","bw11-101":"Ice Burn","bwp-BW63":"Ice Burn","xy11-87":"Calamity Blast","sm10-50":"Hail Prison","swsh4-106":"Hazardous Claws","swsh4-175":"Hazardous Claws","swsh6-39":"Hail Prison","swsh10-50":"Radiating Pulse","swsh10-168":"Radiating Pulse","SNAP99-145":"Thunderous Explosion","sv8-103":"Guarded Rolling","sv10-42":"Inferno Kick Flurry","sv10-192":"Inferno Kick Flurry","me2pt5-48":"Ice Prison","me2pt5-170":"Feathery Strike","me2pt5-249":"Feathery Strike","pop9-1":"Jet Sword"};
const cases=Object.entries(expected).map(([id,name])=>{
 const card=data.cardById(id);assert.ok(card,`Missing audited print ${id}`);
 const a=card.attacks.find(a=>a.name===name);assert.ok(a&&a.damage>0&&a.effect?.type==='sequence',`Missing audited compound attack ${id} ${name}`);
 const discard=a.effect.effects.find(e=>e.type==='discardEnergyCard'&&Number(e.amount)>1&&!e.useCost&&!e.required&&!e.condition);
 assert.ok(discard?.chooseEachEnergy,`Missing sequential discard implementation ${id} ${name}`);
 return {id,name,a,discard};
});
assert.equal(cases.length,24);
// A newly registered unrelated attack is not a regression in an audited
// print. Ensure every opt-in is nevertheless exercised, including new ones.
const enabled=data.CARDS.flatMap(c=>(c.attacks||[]).filter(a=>a.effect?.type==='sequence'&&a.effect.effects.some(e=>e.type==='discardEnergyCard'&&e.chooseEachEnergy)).map(a=>`${c.id}:${a.name}`));
assert.deepEqual(enabled.sort(),cases.map(c=>`${c.id}:${c.name}`).sort());
function start(h){const a=attacks(h).find(a=>a.effectBenchIndex===1||a.benchIndex===1)||attacks(h)[0];assert.ok(a,'attack legal');core.applyAction(h.s,h.side,a);}
function pick(h,fn){assert.equal(h.s.phase,'effectChoice');assert.equal(h.s.pendingChoice.kind,'energySource');const as=core.legalActions(h.s,h.side);const a=as.find(fn);assert.ok(a,JSON.stringify(as));assert.ok(!as.some(a=>a.choiceSkip));core.applyAction(h.s,h.side,a);}
function waive(h){h.us.active.wpColoring='Grass';h.us.sm12SolarPowerTurn=h.us.turnCount;}
function fixture(side,c,mode){const h=scene(side,c.id,c.name,{bench:true,ownBench:true});h.us.active.damage=c.a.effect.effects.some(e=>e.type==='heal')?60:0;h.us.active.energy={};const t=c.discard.energyType||'Grass';if(mode!=='empty')h.us.active.energy[t]=mode==='partial'?1:4;if(mode==='mixed')h.us.active.specialEnergy=refs(c.discard.energyType?'sm7-151':'sm2-166',c.discard.energyType?'sm7-151':'sm2-166');waive(h);return h;}
function outcome(h,c){for(const e of c.a.effect.effects){if(e.type==='heal')assert.equal(h.us.active.damage,0);if(e.type==='status'&&e.status==='paralysis')assert.ok(h.them.active.conditions.paralysis);if(e.type==='status'&&e.status==='poison')assert.ok(h.them.active.conditions.poison);if(e.type==='benchDamage'){const b=e.side==='self'?h.us.bench:h.them.bench;if(e.all)assert.ok(b.every(p=>p.damage===e.amount));else assert.deepEqual(b.map(p=>p.damage),[0,e.amount]);}if(e.type==='multiTargetDamage'){for(let i=0;i<2;i++){assert.equal(h.s.pendingChoice?.kind,'pokemon');const as=core.legalActions(h.s,h.side);core.applyAction(h.s,h.side,as[0]);}assert.ok(h.them.bench.every(p=>p.damage===e.amount));}}assert.notEqual(h.s.phase,'effectChoice');assert.ok(h.them.active.damage>=Number(c.a.damage));}
for(const side of ['player','opponent'])for(const c of cases)for(const mode of ['mixed','partial','empty'])test(`${side} ${c.id} ${c.name} ${mode}`,()=>{const h=fixture(side,c,mode),t=c.discard.energyType||'Grass';start(h);if(mode==='mixed'){pick(h,a=>a.effectSpecialEnergyUid==='special1');for(let i=1;i<c.discard.amount;i++)pick(h,a=>a.effectEnergyType===t);assert.deepEqual(h.us.active.specialEnergy.map(r=>r.uid),['special0']);assert.equal(h.us.active.energy[t],5-c.discard.amount);assert.equal(h.us.energyDiscard[t],c.discard.amount-1);assert.equal(h.us.discard.filter(r=>r.uid==='special1').length,1);}else if(mode==='partial'){pick(h,a=>a.effectEnergyType===t);assert.equal(h.us.active.energy[t],0);}outcome(h,c);});
for(const side of ['player','opponent']){
 test(`${side} Guarded Rolling grants exactly 100 damage reduction after choices`,()=>{const c=cases.find(c=>c.id==='sv8-103'),h=fixture(side,c,'mixed');start(h);pick(h,a=>a.effectSpecialEnergyUid==='special1');pick(h,a=>a.effectEnergyType==='Grass');assert.equal(fx.modifierAmount(h.s,side,h.us.active,'damageReduction',data.cardById),100);});
 test(`${side} original attack effect protection survives Energy choices`,()=>{const c=cases.find(c=>c.id==='swsh6-39'),h=fixture(side,c,'mixed');h.them.active.neoDestinyPreventEffectsUntil=h.s.turnNumber;start(h);assert.deepEqual(h.s.pendingChoice.discardContinuation.preventedTargets,[h.them.active.uid,h.them.active.uid].filter((x,i,a)=>a.indexOf(x)===i));pick(h,a=>a.effectSpecialEnergyUid==='special1');pick(h,a=>a.effectEnergyType==='Grass');assert.equal(h.them.active.damage,160);assert.ok(!h.them.active.conditions.paralysis);});
 test(`${side} Inferno Kick Flurry no Bench still damages and discards`,()=>{const c=cases.find(c=>c.id==='sv10-42'),h=fixture(side,c,'mixed');h.them.bench=[];start(h);pick(h,a=>a.effectSpecialEnergyUid==='special1');pick(h,a=>a.effectEnergyType==='Grass');assert.equal(h.them.active.damage,120);assert.notEqual(h.s.phase,'effectChoice');});
 for(const id of ['bw7-103','bw11-101'])test(`${side} ${id} Ice Burn applies burn exactly once following payment`,()=>{const c=cases.find(c=>c.id===id),h=fixture(side,c,'mixed');start(h);pick(h,a=>a.effectSpecialEnergyUid==='special1');pick(h,a=>a.effectEnergyType==='Fire');assert.equal(h.them.active.damage,170);});
 test(`${side} real printed attack cost cannot be skipped`,()=>{const h=scene(side,'swsh6-39','Hail Prison');h.us.active.energy={};assert.equal(attacks(h).length,0);});
}
