'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',core=require(A+'tcgp-battle-core'),fx=require(A+'tcgp-battle-effects'),data=require(A+'tcgp-battle-data'),classic=require(A+'tcg-classic-battle-data');
const other=w=>w==='player'?'opponent':'player',deck=classic.CLASSIC30_LOANER_DECK;
function scene(w){const s=core.createBattle({format:'classic',playerDeck:deck,opponentDeck:deck,seed:120,firstSide:w});s.phase='battle';s.activeSide=w;s.turnNumber=8;s.stadium=null;for(const who of ['player','opponent']){const b=s.sides[who];b.active=core.makePokemonSlot(who===w?'base1-58':'base1-60',1,who+'a');b.bench=[{...core.makePokemonSlot('base1-63',1,who+'b'),benchSlot:0}];b.hand=[];b.turnCount=4;}return s;}
const passive=effect=>({name:'Synthetic passive',type:'passive',printedPowerType:'ability',effect:{type:'sequence',effects:[effect]}});
function lookupFor(p,e){return id=>id===p.cardId?{...data.cardById(id),abilities:[passive(e)]}:data.cardById(id);}
for(const w of ['player','opponent']){
 test(w+' no matching Tool capacity or coin bonus avoids suppression stadium reads',()=>{
  const s=scene(w),p=s.sides[w].active;let reads=0;Object.defineProperty(s,'stadium',{get(){reads++;return null;}});
  assert.equal(fx.toolCapacity(s,w,p,data.cardById),1);assert.equal(reads,0);
  assert.equal(fx.coinBonusAmount(s,w,p,'Test Attack',data.cardById),0);assert.equal(reads,0);
 });
 test(w+' nested Tool capacity honours suppression and live conditions',()=>{
  const s=scene(w),p=s.sides[w].active,lookup=lookupFor(p,{type:'toolCapacity',amount:3,condition:{type:'sv10NoAttachedEnergy'}});
  assert.equal(fx.toolCapacity(s,w,p,lookup),3);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.toolCapacity(s,w,p,lookup),1);delete s.xy7HexManiacUntil;p.energy={Water:1};assert.equal(fx.toolCapacity(s,w,p,lookup),1);
 });
 test(w+' nested attack requirement honours suppression and live conditions',()=>{
  const s=scene(w),p=s.sides[w].active,lookup=lookupFor(p,{type:'attackRequirement',condition:{type:'sv10NoAttachedEnergy'}});
  p.energy={Water:1};assert.equal(fx.passiveAttackAllowed(s,w,p,lookup),false);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.passiveAttackAllowed(s,w,p,lookup),true);delete s.xy7HexManiacUntil;p.energy={};assert.equal(fx.passiveAttackAllowed(s,w,p,lookup),true);
 });
 test(w+' nested coin bonus matches attack name and obeys live suppression',()=>{
  const s=scene(w),p=s.sides[w].active,lookup=lookupFor(p,{type:'coinBonus',attackName:'Test Attack',amount:2});let reads=0;Object.defineProperty(s,'stadium',{get(){reads++;return null;}});
  assert.equal(fx.coinBonusAmount(s,w,p,'Other Attack',lookup),0);assert.equal(reads,0);assert.equal(fx.coinBonusAmount(s,w,p,'Test Attack',lookup),2);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.coinBonusAmount(s,w,p,'Test Attack',lookup),0);
 });
 test(w+' nested coin reroll matches scope and obeys suppression',()=>{
  const s=scene(w),p=s.sides[w].active,lookup=lookupFor(p,{type:'coinReroll',scope:'trainer'});let reads=0;Object.defineProperty(s,'stadium',{get(){reads++;return null;}});
  assert.equal(fx.coinRerollSource(s,w,'trainer',p,data.cardById),null);assert.equal(reads,0);
  assert.equal(fx.coinRerollSource(s,w,'trainer',p,lookup)?.sourceUid,p.uid);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.coinRerollSource(s,w,'trainer',p,lookup),null);
 });
 test(w+' nested healing block preserves scope and suppression',()=>{
  const s=scene(w),p=s.sides[w].active,op=s.sides[other(w)].active,lookup=lookupFor(p,{type:'healingBlock',scope:'opponentActive'});
  assert.equal(fx.healingIsBlocked(s,p,lookup),false);assert.equal(fx.healingIsBlocked(s,op,lookup),true);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.healingIsBlocked(s,op,lookup),false);
 });
 test(w+' nested previous evolution attack access retains suppression',()=>{
  const s=scene(w),p=s.sides[w].active;p.stack=['base1-58',p.cardId];const lookup=lookupFor(p,{type:'previousEvolutionAttacks',scope:'self'});
  assert.equal(fx.canUsePreviousEvolutionAttacks(s,w,p,lookup),true);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.canUsePreviousEvolutionAttacks(s,w,p,lookup),false);
 });
 test(w+' copied and inherited effects still participate in capacity queries',()=>{
  const s=scene(w),b=s.sides[w],foe=s.sides[other(w)];b.active=core.makePokemonSlot('base3-3',1,w+'ditto');const lookup=lookupFor(foe.active,{type:'toolCapacity',amount:2});assert.equal(fx.toolCapacity(s,w,b.active,lookup),2);s.xy7HexManiacUntil=s.turnNumber;assert.equal(fx.toolCapacity(s,w,b.active,lookup),1);delete s.xy7HexManiacUntil;
  const p=b.active=core.makePokemonSlot('base1-58',1,w+'upgrade');p.stack=['base1-63',p.cardId];const inherited=id=>id===p.cardId?{...data.cardById(id),isLevelX:true,abilities:[]}:id==='base1-63'?{...data.cardById(id),abilities:[passive({type:'toolCapacity',amount:2})]}:data.cardById(id);assert.equal(fx.toolCapacity(s,w,p,inherited),2);
 });
}
