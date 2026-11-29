'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const c=C.cardById,dce=c('base1-96'),sets=['base1','xy10','sm9','sv8'];
const rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false&&p.id!==dce.id).map(p=>({gameplayId:p.id,quantity:4}));
const build=(id,style='competitive',inv=rows,extra={})=>{const r=B.buildDeck(inv,{sets,focusCardId:id,style,randomSeed:17,...extra});assert.ok(r.ok,r.errors?.join('; '));assert.ok(C.validateDeck(r.cards).ok);return r;};
const doubles=r=>r.cards.filter(id=>c(id).name===dce.name);
test('double Colorless demand is per repeatable attack, not one pip or an unpayable attack',()=>{
 assert.equal(S.doubleColorlessRoutes(dce,c('base1-3'),['Fighting']).length,2);
 for(const id of ['base1-4','base1-16','base1-58','sm9-160','sv8-80','swsh12-136'])assert.deepEqual(S.doubleColorlessRoutes(dce,c(id),['Fire','Water','Lightning','Psychic','Grass']),[],id);
 const mon={kind:'pokemon',attacks:[{name:'Mixed',cost:'WCC'},{name:'GX',cost:'CCCC',gxAttack:true},{name:'One',cost:'WCC',vstarPower:true},{name:'Not supported',cost:'CC',implemented:false}]};
 assert.deepEqual(S.doubleColorlessRoutes(dce,mon,['Water']).map(r=>r.attack),['Mixed']);assert.deepEqual(S.doubleColorlessRoutes(dce,mon,['Fire']),[]);
 assert.deepEqual(S.doubleColorlessRoutes(c('swsh9-151'),mon,['Water']),[],'Double Turbo has a separate damage penalty contract');
});
test('focused decks reserve DCE for the featured attack, in both modes, without Base Set ownership',()=>{
 for(const style of ['competitive','random']){const r=build('base1-3',style);assert.deepEqual(doubles(r),['xy10-114','xy10-114']);const e=r.selectionReport.entries.find(e=>e.cardId==='xy10-114');assert.ok(e.reasons.some(x=>x.role==='special-energy-acceleration'&&x.relatedIds.includes('base1-3')&&x.detail.includes('Double-edge')));}
 for(const id of ['base1-16','base1-4','sm9-160','sv8-80'])assert.equal(doubles(build(id)).length,0,id);
});
test('one owned DCE stays one, and unowned reprints cannot appear',()=>{
 const r=build('base1-3','competitive',rows.map(r=>r.gameplayId==='xy10-114'?{...r,quantity:1}:r));assert.deepEqual(doubles(r),['xy10-114']);
 assert.deepEqual(doubles(build('base1-3','competitive',rows.filter(r=>r.gameplayId!=='xy10-114'))),[]);
});
test('explicit manual Energy choices are preserved and not falsely explained as double-unit acceleration',()=>{
 const r=build('base1-4','competitive',rows,{cards:['base1-4','xy10-114']});assert.ok(doubles(r).includes('xy10-114'));const e=r.selectionReport.entries.find(x=>x.cardId==='xy10-114');assert.equal(e.retainedQuantity,1);assert.ok(!e.reasons.some(x=>x.role==='special-energy-acceleration'));assert.ok(r.selectionReport.reviewIds.includes('xy10-114'));
});
for(const side of ['player','opponent'])test(side+' two-unit Energy makes Chansey Scrunch legal through ordinary hand attachment',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:792,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side];us.turnCount=4;us.active=core.makePokemonSlot('base1-3',1,'chansey');us.hand=[{uid:'dce',cardId:'xy10-114'}];us.handEnergyUsed=false;us.energyUsed=false;us.energyAvailable=true;us.energyType='Fighting';
 assert.equal(core.attackAvailability(s,side,0).usable,false);const a=core.legalActions(s,side).find(a=>a.type==='attachSpecial'&&a.target==='active');assert.ok(a);core.applyAction(s,side,a);assert.equal(core.attackAvailability(s,side,0).usable,true);assert.equal(core.attackAvailability(s,side,1).usable,false);assert.equal(us.energyUsed,false);assert.ok(us.handEnergyUsed);
});
test('Holon explanation links an actual selected payoff and matching Zone type',()=>{
 const inv=C.CARDS.filter(p=>p.setId==='ex11'&&p.battleEnabled&&p.deckEligible!==false).map(p=>({gameplayId:p.id,quantity:4}));
 const r=B.buildDeck(inv,{sets:['ex11'],types:['Lightning','Metal'],focusCardId:'ex11-13',style:'competitive',randomSeed:7});assert.ok(r.ok,r.errors?.join('; '));
 const e=r.selectionReport.entries.find(x=>x.cardId==='ex11-105');assert.ok(e?.reasons.some(x=>x.role==='holon-energy-support'&&x.relatedIds.includes('ex11-13')&&x.detail.includes('Lightning')));assert.ok(!r.selectionReport.reviewIds.includes('ex11-105'));
});
