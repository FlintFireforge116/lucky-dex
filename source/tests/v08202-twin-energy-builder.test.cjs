'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),core=require(A+'tcgp-battle-core');
const c=C.cardById,twins=['swsh2-174','swsh2-209'],dce='base1-96',sets=['base1','swsh2','swsh1','sm1'];
const rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false&&(p.kind==='trainer'||p.basicEnergy||[...twins,dce,'base1-3','swsh1-141','sm1-138','base1-58'].includes(p.id))).map(p=>({gameplayId:p.id,quantity:4}));
const build=(id,style,inv,extra={})=>{const r=B.buildDeck(inv,{sets,focusCardId:id,style,randomSeed:202,...extra});assert.ok(r.ok,r.errors?.join('; '));assert.ok(C.validateDeck(r.cards).ok);return r;};
const count=r=>r.cards.filter(id=>twins.includes(id)||c(id)?.name==='Double Colorless Energy').length;
for(const id of twins)test(id+' two-unit route respects actual V/GX restriction, not modern ex',()=>{
 const e=c(id),mon={kind:'pokemon',attacks:[{name:'Attack',cost:'WCC'}]};
 assert.deepEqual(S.doubleColorlessRoutes(e,mon,['Water']).map(x=>x.attack),['Attack']);
 assert.deepEqual(S.doubleColorlessRoutes(e,mon,['Fire']),[]);
 for(const flag of ['pokemonV','pokemonGX'])assert.deepEqual(S.doubleColorlessRoutes(e,{...mon,[flag]:true},['Water']),[]);
 assert.equal(S.doubleColorlessRoutes(e,{...mon,pokemonEx:true},['Water']).length,1);
 assert.equal(S.specialEnergyRecipientRequirement(e),false,'one-unit attachment is still legal');
 assert.ok(Number.isFinite(S.generalSpecialEnergyScore(e,mon)));
});
for(const style of ['random','competitive']){
 test(style+' reserves Twin Energy when DCE is unowned and records actual route',()=>{
  const r=build('base1-3',style,rows.filter(x=>x.gameplayId!==dce));assert.equal(count(r),2);
  assert.ok(r.selectionReport.entries.some(e=>twins.includes(e.cardId)&&e.reasons.some(x=>x.role==='special-energy-acceleration'&&x.relatedIds.includes('base1-3'))));
 });
 test(style+' shares two-slot budget between DCE and Twin, preferring unconditional DCE',()=>{
  const r=build('base1-3',style,rows);assert.equal(count(r),2);assert.equal(r.cards.filter(id=>id===dce).length,2);
  const one=build('base1-3',style,rows.map(x=>x.gameplayId===dce?{...x,quantity:1}:x));assert.equal(count(one),2);assert.equal(one.cards.filter(id=>id===dce).length,1);
 });
 test(style+' V attacker does not reserve Twin for unavailable second unit; manual copy stays legal',()=>{
  const inv=rows.filter(x=>x.gameplayId!==dce),r=build('swsh1-141',style,inv);assert.equal(count(r),0);
  const manual=build('swsh1-141',style,inv,{cards:['swsh1-141',twins[0]]});assert.ok(manual.cards.includes(twins[0]));assert.ok(!manual.selectionReport.entries.find(e=>e.cardId===twins[0]).reasons.some(x=>x.role==='special-energy-acceleration'));
 });
}
for(const side of ['player','opponent'])for(const id of twins)test(side+' '+id+' actual attachment supplies two units to ordinary/modern ex, one to V/GX',()=>{
 for(const [mon,expected] of [['base1-3',true],['sv7-128',true],['swsh1-141',false],['sm1-100',false]]){
  const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:202,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;us.active=core.makePokemonSlot(mon,1,'recipient');us.hand=[{uid:'twin',cardId:id}];us.handEnergyUsed=false;us.energyUsed=false;us.energyAvailable=true;us.energyType='Fighting';if(mon==='swsh1-141')us.active.energy.Fighting=1;
  const a=core.legalActions(s,side).find(a=>a.type==='attachSpecial'&&a.target==='active');assert.ok(a);core.applyAction(s,side,a);assert.equal(core.attackAvailability(s,side,0).usable,expected);
 }
});
