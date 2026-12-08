'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),classic=require(A+'tcg-classic-battle-data'),p=require(A+'tcgp-battle-planning');
const filler='base1-60',fx=require(A+'tcgp-battle-effects'),data=require(A+'tcgp-battle-data');
function scene(viewer='opponent',attacker='base1-7',defender='base1-60'){
 const deck=classic.CLASSIC30_LOANER_DECK,s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:viewer});s.turnNumber=8;
 for(const w of ['player','opponent']){const b=s.sides[w],refs=(n,z)=>Array.from({length:n},(_,i)=>({uid:w+z+i,cardId:filler}));b.turnCount=4;b.active=core.makePokemonSlot(w===viewer?attacker:defender,1,w+'active');b.bench=[];b.hand=[];b.deck=refs(5,'deck');b.discard=[];b.lostZone=[];b.energyUsed=false;b.energyAvailable=true;b.energyDiscard={};b.energyTypes=['Fighting'];b.energyType='Fighting';b.energySupply=Array(240).fill('Fighting');b.prizes=refs(5,'prize');}
 return s;
}
function scenario(o){const q={};for(const w of ['player','opponent']){const b=o.sides[w];q[w]={deck:Array(b.deckCount).fill(filler),prizes:Array(b.prizes.filter(x=>x===null).length).fill(filler),...(w===o.viewer?{energyTail:Array(b.energySupplyCount-b.energyPreview.length).fill(b.energyTypes[0])}:{hand:Array(b.handCount).fill(filler),energyTypes:['Fighting'],energyType:'Fighting',energySupply:Array(240).fill('Fighting')})};}return q;}
const worlds=(o,seeds=[1,8192])=>seeds.map(seed=>({scenario:scenario(o),seed}));

function clock(now,fn){const old=globalThis.performance;try{globalThis.performance={now};return fn();}finally{globalThis.performance=old;}}
test('tight Expert budget secures four complete turns before attempting five',()=>clock(()=>0,()=>{
 const s=scene('opponent','base1-7','base1-7'),o=p.observe(s),r=p.planAdaptiveExpert(o,worlds(o),{maxMs:2500,maxNodes:10,maxActions:1,maxLines:1});
 assert.equal(r.diagnostics.attempts[0].horizon,4);assert.equal(r.selectedHorizon,4);assert.equal(r.achievedTurns,4);assert.equal(r.status,'four-turn-fallback');assert.ok(r.action);assert.ok(r.diagnostics.expanded<=10);
}));
test('a tight deadline never labels an incomplete search as a four- or five-turn result',()=>{
 const o=p.observe(scene()),w=worlds(o);let t=0;const r=clock(()=>t++,()=>p.planAdaptiveExpert(o,w,{maxMs:4,maxNodes:100}));
 assert.equal(r.action,null);assert.equal(r.achievedTurns,0);assert.equal(r.selectedHorizon,null);assert.equal(r.status,'time-limit');
});
test('roomy search reserves a separate four-turn deadline after a cut-off five-turn attempt',()=>{
 const o=p.observe(scene('opponent','base1-7','base1-7')),w=worlds(o);let t=0;
 const r=clock(()=>t+=100,()=>p.planAdaptiveExpert(o,w,{maxMs:3000,maxNodes:512,maxActions:5,maxLines:2}));
 assert.equal(r.diagnostics.attempts[0].horizon,5);assert.equal(r.diagnostics.attempts[0].timeCut,true);assert.equal(r.diagnostics.attempts[1].horizon,4);assert.ok(r.diagnostics.expanded<=512);
});
test('printed metadata is refreshed after a card changes, and temporary suppression expires',()=>{
 const s=scene(),slot=s.sides.opponent.active,normal={id:slot.cardId,name:'Test',stage:'Basic',types:['Water'],abilities:[{printedPowerType:'ability',type:'passive'}]},lookup=id=>({[normal.id]:normal,changed:{...normal,id:'changed',pokemonV:true}}[id]||null);
 assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),false);slot.abilitySuppressed={duration:'whileActive'};assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),true);delete slot.abilitySuppressed;
 s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),true);s.turnNumber++;assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),false);
 s.stadium={uid:'path',cardId:'swsh6-148',ownerSide:'player'};assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),false);slot.cardId='changed';assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),true);delete s.stadium;assert.equal(fx.abilitiesSuppressed(s,'opponent',slot,lookup),false);
});
test('missing card lookups remain null and real printed cards still resolve',()=>{for(const id of [undefined,null,''])assert.equal(data.cardById(id),null);assert.equal(data.cardById('base1-7').id,'base1-7');});
