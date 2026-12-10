'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects'),data=require(A+'tcgp-battle-data'),classic=require(A+'tcg-classic-battle-data');
const other=w=>w==='player'?'opponent':'player',deck=classic.CLASSIC30_LOANER_DECK;
function scene(w,id='base1-58'){
 const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:w});s.phase='battle';s.activeSide=w;s.turnNumber=8;s.stadium=null;
 for(const who of ['player','opponent']){const b=s.sides[who];b.active=core.makePokemonSlot(who===w?id:'base1-60',1,who+'a');b.bench=[{...core.makePokemonSlot('base1-60',1,who+'b'),benchSlot:0}];b.hand=[];b.turnCount=4;}
 return s;
}
for(const w of ['player','opponent']){
 test(w+' one suppression query reuses Stadium lookup, board inputs and subject metadata',()=>{
  const s=scene(w),p=s.sides[w].active;let stadiumReads=0,benchReads=0,subjectReads=0;
  Object.defineProperty(s,'stadium',{get(){stadiumReads++;return null;}});
  for(const b of Object.values(s.sides)){const bench=b.bench;Object.defineProperty(b,'bench',{get(){benchReads++;return bench;}});}
  const lookup=id=>{if(id===p.cardId)subjectReads++;return data.cardById(id);};
  assert.equal(fx.abilitiesSuppressed(s,w,p,lookup),false);
  assert.ok(stadiumReads<=2,`stadium reads ${stadiumReads}`);assert.ok(benchReads<=12,`bench reads ${benchReads}`);assert.ok(subjectReads<=5,`subject reads ${subjectReads}`);
 });
 test(w+' next query sees Stadium, Tool and turn changes without stale cache',()=>{
  const s=scene(w,'swsh7-55'),p=s.sides[w].active,foe=s.sides[other(w)];
  const query=()=>fx.abilitiesSuppressed(s,w,p,data.cardById);
  assert.equal(query(),false);foe.bench[0]=core.makePokemonSlot('bw6-54',1,'garb');foe.bench[0].tool={uid:'tool',cardId:'bw6-114'};assert.equal(query(),true);foe.bench[0].tool=null;assert.equal(query(),false);
  s.xy7HexManiacUntil=s.turnNumber;assert.equal(query(),true);s.turnNumber++;assert.equal(query(),false);
  const rule=core.makePokemonSlot('sv2-15',1,'rule');s.sides[w].active=rule;s.stadium={uid:'path',cardId:'swsh6-148'};assert.equal(fx.abilitiesSuppressed(s,w,rule,data.cardById),true);s.xy11WickedWindUntil=s.turnNumber;assert.equal(fx.abilitiesSuppressed(s,w,rule,data.cardById),false);
 });
 test(w+' recursive New Moon and Initialization queries respond to source changes',()=>{
  const s=scene(w,'sv2-15'),b=s.sides[w],foe=s.sides[other(w)],p=b.active;s.stadium={uid:'path',cardId:'swsh6-148'};
  b.bench=[core.makePokemonSlot('sv3-92',1,'moon'),core.makePokemonSlot('sv3-93',1,'sun')];
  assert.equal(fx.abilitiesSuppressed(s,w,p,data.cardById),false);b.bench.pop();assert.equal(fx.abilitiesSuppressed(s,w,p,data.cardById),true);
  s.stadium=null;foe.active=core.makePokemonSlot('sv6-77',1,'init');assert.equal(fx.abilitiesSuppressed(s,w,p,data.cardById),true);foe.active.abilitySuppressed=true;assert.equal(fx.abilitiesSuppressed(s,w,p,data.cardById),false);
 });
 test(w+' live engine still rejects previously legal Ability after suppression',()=>{
  const s=scene(w,'swsh9-121'),b=s.sides[w];b.hand=[];const a=core.legalActions(s,w).find(a=>a.type==='ability');assert.ok(a);s.xy7HexManiacUntil=s.turnNumber;assert.ok(!core.legalActions(s,w).some(x=>x.type==='ability'));assert.throws(()=>core.applyAction(s,w,a),/Illegal Pocket action/);
 });
}
for(const w of ['player','opponent']){
 test(w+' absent passive rule avoids suppression scans; matching nested rules and raw attachments still checked',()=>{
  const s=scene(w),p=s.sides[w].active;let stadiumReads=0;Object.defineProperty(s,'stadium',{get(){stadiumReads++;return null;}});
  assert.equal(fx.findPassiveRule(s,w,p,'preventDamage',data.cardById),null);assert.equal(stadiumReads,0);
  const rule={type:'preventDamage',effects:true},ability={type:'passive',effect:{type:'sequence',effects:[rule]},printedPowerType:'ability'};
  const lookup=id=>id===p.cardId?{...data.cardById(id),abilities:[ability]}:id==='custom-tool'?{kind:'trainer',trainerType:'Tool',effect:rule}:data.cardById(id);
  assert.equal(fx.findPassiveRule(s,w,p,'preventDamage',lookup),rule);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.findPassiveRule(s,w,p,'preventDamage',lookup),null);delete s.xy7HexManiacUntil;
  p.tool={uid:'custom',cardId:'custom-tool'};assert.equal(fx.findPassiveRule(s,w,p,'preventDamage',id=>id==='custom-tool'?lookup(id):data.cardById(id)),rule);
 });
 test(w+' continuous status cleanup checks nested relevant effects and honours suppression',()=>{
  const s=scene(w),p=s.sides[w].active,rule={type:'preventStatus',clearExisting:true,scope:'self',status:'poison'};
  const lookup=id=>id===p.cardId?{...data.cardById(id),abilities:[{type:'passive',printedPowerType:'ability',effect:{type:'sequence',effects:[rule]}}]}:data.cardById(id);
  p.conditions={poison:{amount:10}};s.xy7HexManiacUntil=s.turnNumber;fx.applyContinuousRules(s,lookup);assert.ok(p.conditions.poison);delete s.xy7HexManiacUntil;fx.applyContinuousRules(s,lookup);assert.equal(p.conditions.poison,undefined);
 });
}
