'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),S=require(A+'tcg-deck-synergy'),B=require(A+'tcg-classic-deck-builder'),core=require(A+'tcgp-battle-core');
const c=C.cardById, route=(id,mon,zone=['Grass'],roster=[])=>S.conditionalEnergyRoutes(c(id),mon,zone,roster);
const mon={kind:'pokemon',name:'Test',stage:'Stage 2',attacks:[{name:'Hit',cost:'GGCC'},{name:'Short',cost:'C'}]};
const families=[
 [['sv2-192','sv4-266'],3,true,'Prize'],[['sv5-162'],2,true,'ACE SPEC'],[['sm4-100','sm4-122'],2,true,'Prize'],[['ex8-95','ex15-89','pop4-10'],3,true,'Prize'],[['pl2-102'],2,false,'Prize'],[['ex4-88','ex9-87','ex14-88','pop5-4'],2,true,'evolved'],[['swsh9-151','swsh10-216'],2,false,'20'],[['sm10-190','sm10-234','ecard2-145','ex8-93','ex10-98','ex15-87','pop5-8','rsv10pt5-86','me2-124'],3,false,'discarded'],[['sm5-136'],4,true,'three Stage 2']
];
for(const [ids,units,rainbow,condition] of families)for(const id of ids)test(id+' identifies exact potential route, excludes short attacks',()=>{
 const p={...mon,attacks:[{name:'Hit',cost:rainbow?'GGCC':'GCCC'},{name:'Short',cost:'C'}]};
 const r=route(id,p,['Grass'],[p,p,p]);assert.equal(r.length,1);assert.equal(r[0].units,units);assert.equal(r[0].rainbow,rainbow);assert.ok(r[0].condition.includes(condition));assert.equal(r[0].attack,'Hit');
});
test('evolution, rule-box and stage-specific conditions do not affect legal fallback',()=>{
 const basic={...mon,stage:'Basic'},ex={...mon,pokemonEx:true},v={...mon,pokemonV:true},one={...mon,stage:'Stage 1'};
 for(const id of ['sv2-192','sv4-266']){for(const p of [basic,ex,v,{...mon,prismStar:true}])assert.deepEqual(route(id,p),[]);assert.equal(S.specialEnergyRecipientRequirement(c(id)),false);}
 assert.deepEqual(route('sv5-162',one),[]);assert.equal(route('sv5-162',ex).length,1);assert.equal(S.specialEnergyRecipientRequirement(c('sv5-162')),false);
 assert.deepEqual(route('sm4-100',ex),[]);assert.deepEqual(route('sm4-100',{...mon,pokemonGX:true}),[]);
 assert.deepEqual(route('pl2-102',{...mon,stage:'Level-Up'}),[]);assert.deepEqual(route('ex8-95',basic),[]);assert.deepEqual(route('sm5-136',mon,['Grass'],[mon,mon]),[]);
});
test('typed Energy matching and once-per-game attacks cannot create fake routes',()=>{
 assert.deepEqual(route('swsh9-151',mon,['Water']),[]);assert.equal(route('sv5-162',mon,['Water']).length,1);
 assert.deepEqual(route('sv5-162',{...mon,attacks:[{name:'Hit',cost:'GGGC'}]},['Water']),[]);
 assert.deepEqual(route('sv5-162',{...mon,attacks:[{name:'Hit',cost:'GG',gxAttack:true}]}),[]);
});
const sets=['sv5','sv2','sv4','base1','swsh9','sm4','pl2'];
const energies=['sv5-162','sv2-192','sv4-266','sm4-100','sm4-122','pl2-102','swsh9-151','base1-96'];
const rows=C.CARDS.filter(p=>sets.includes(p.setId)&&p.battleEnabled&&p.deckEligible!==false&&(p.kind==='trainer'||p.basicEnergy||['sv5-3','sv5-4','sv5-5','sv2-160','sv2-161','sv2-162','base1-3',...energies].includes(p.id))).map(p=>({gameplayId:p.id,quantity:4}));
function build(id,style,allowed,extra={}){const r=B.buildDeck(rows.filter(x=>!energies.includes(x.gameplayId)||allowed.includes(x.gameplayId)),{sets,focusCardId:id,style,randomSeed:203,...extra});assert.ok(r.ok,r.errors?.join('; '));assert.ok(C.validateDeck(r.cards).ok);return r;}
for(const style of ['random','competitive']){
 test(style+' Neo Upper selected once for Stage 2; DCE wins when available',()=>{
  const r=build('sv5-5',style,['sv5-162']);assert.equal(r.cards.filter(x=>x==='sv5-162').length,1);assert.ok(r.selectionReport.entries.find(x=>x.cardId==='sv5-162').reasons.some(x=>x.role==='conditional-energy-acceleration'));
  const normal=build('sv5-5',style,['sv5-162','base1-96']);assert.equal(normal.cards.filter(x=>x==='base1-96').length,2);assert.ok(!normal.cards.includes('sv5-162'));
 });
 test(style+' behind-on-Prizes acceleration is a single fallback across reprints',()=>{
  const r=build('sv2-162',style,['sv2-192','sv4-266','sm4-100','sm4-122','pl2-102']);assert.equal(r.cards.filter(x=>energies.includes(x)).length,1);assert.ok(r.cards.some(x=>['sv2-192','sv4-266'].includes(x)));assert.ok(r.selectionReport.entries.some(e=>e.reasons.some(x=>x.role==='conditional-energy-acceleration'&&x.detail.includes('behind on Prizes'))));
 });
 test(style+' Basic cannot use Neo Upper acceleration; manual fallback remains legal',()=>{
  const r=build('base1-3',style,['sv5-162']);assert.ok(!r.cards.includes('sv5-162'));const manual=build('base1-3',style,['sv5-162'],{cards:['base1-3','sv5-162']});assert.ok(manual.cards.includes('sv5-162'));assert.ok(!manual.selectionReport.entries.find(x=>x.cardId==='sv5-162').reasons.some(x=>x.role==='conditional-energy-acceleration'));
 });
}
for(const side of ['player','opponent'])test(side+' live Reversal and Neo Upper update with actual recipient and Prize state',()=>{
 const state=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:203,firstSide:side});state.phase='battle';const own=state.sides[side],opp=state.sides[side==='player'?'opponent':'player'];own.active=core.makePokemonSlot('sv2-162',1,'slot');own.prizes=[{},{}];opp.prizes=[{}];
 const ref={uid:'energy',cardId:'sv2-192',provides:{Colorless:1}};own.active.specialEnergy=[ref];assert.equal(core.effectiveEnergy(state,side,own.active).Miracle,3);opp.prizes=[{},{}];assert.equal(core.effectiveEnergy(state,side,own.active).Colorless,1);
 ref.cardId='sv5-162';assert.equal(core.effectiveEnergy(state,side,own.active).Miracle,2);own.active.cardId='sv2-79';assert.equal(core.effectiveEnergy(state,side,own.active).Colorless,1);ref.cardId='sv2-192';opp.prizes=[{}];assert.equal(core.effectiveEnergy(state,side,own.active).Colorless,1);
});
