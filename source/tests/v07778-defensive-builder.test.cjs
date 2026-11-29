'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),E=require('../app/src/main/assets/tcgp-battle-effects.js');
const card=C.cardById,sets=['sv6','sm8','sm11','pl4','base1','swsh12','sv2','sm12','sv8'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,focusCardId:'sv6-2',theme:'healing',types:['Grass'],style:'competitive'};
function build(inv,options=opts){const r=B.buildDeck(inv,options);assert.ok(r.ok,r.errors?.join(';'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
test('defensive graph distinguishes self, team, recipient type and matchup-only effects',()=>{
 assert.ok(S.defensiveAnchor(card('sv6-2'),['Grass']));assert.ok(!S.defensiveSupport(card('sv6-2'),card('swsh12-38'),['Water']).length);
 assert.ok(S.defensiveSupport(card('sm11-9'),card('sv6-2'),['Grass']).some(r=>r.amount===40&&r.nonStacking));
 assert.ok(!S.defensiveSupport(card('sm11-9'),card('swsh12-38'),['Water']).length);
 assert.ok(!S.defensiveSupport(card('sm8-33'),card('swsh12-38'),['Water']).length);
 assert.ok(S.defensiveSupport(card('sm8-33'),card('sv6-2'),['Grass']).some(r=>r.role==='healing'));
 assert.ok(!S.defensiveSupport(card('sv3pt5-3'),card('sv6-2'),['Grass']).length);
 assert.ok(!S.defensiveSupport(card('det1-6'),card('sv6-2'),['Grass']).length);
 assert.ok(!S.defensiveSupport(card('swsh11-69'),card('sv6-2'),['Grass']).length);
 assert.ok(!S.defensiveAnchor(card('sm4-17'),['Water']));
});
test('healing trainer cannot earn theme points for an incompatible recipient',()=>{
 const ctx=S.context([card('sv6-2')],['Grass'],'healing');assert.equal(S.trainerScore(card('sv8-167'),ctx),-Infinity);assert.equal(S.trainerScore(card('sv8-172'),ctx),-Infinity);assert.ok(Number.isFinite(S.trainerScore(card('base1-94'),ctx)));
});
test('focused tank deck finds compatible repeat healing and mitigation across eras with no extra type',()=>{
 const r=build(rows);assert.ok(r.cards.includes('sv6-2'));assert.deepEqual(r.energyTypes,['Grass']);assert.ok(r.plan.defensiveSupport.some(x=>x.cardId==='sm8-33'&&x.role==='healing'));assert.ok(r.plan.defensiveSupport.some(x=>x.cardId==='sm11-9'&&x.role==='mitigation'));for(const n of ['Sewaddle','Swadloon'])assert.ok(r.cards.some(id=>card(id).name===n));assert.ok(!r.cards.includes('sv8-167'));assert.ok(!r.cards.includes('sv8-172'));
 const random=build(rows,{...opts,style:'random',randomSeed:17});assert.ok(random.plan.defensiveSupport.some(x=>x.role==='healing'));assert.ok(random.plan.defensiveSupport.some(x=>x.role==='mitigation'));assert.deepEqual(random.energyTypes,['Grass']);
});
test('missing Leavanny excludes its package but retains the chosen tank and other valid protection',()=>{
 const inv=rows.filter(r=>card(r.gameplayId).name!=='Leavanny');const r=build(inv);assert.ok(r.cards.includes('sv6-2'));assert.ok(!r.cards.some(id=>card(id).name==='Leavanny'));assert.ok(r.plan.defensiveSupport.some(x=>x.role==='mitigation'&&x.cardId==='pl4-15'));
});
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
for(const side of ['player','opponent'])test(side+' actual Tangrowth armor, nonstacking Leavanny mitigation and Shaymin recovery',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:778,firstSide:'player'});s.phase='battle';s.activeSide=side;s.turnNumber=7;const foe=side==='player'?'opponent':'player',us=s.sides[side];us.turnCount=4;us.active=slot('sv6-2','tank',{Grass:1});us.active.damage=60;s.sides[foe].active=slot('base1-58','foe');us.bench=[];
 assert.equal(E.modifierAmount(s,side,us.active,'damageReduction',card),30);us.bench=[{...slot('sm11-9','leaf'),benchSlot:0},{...slot('sm11-9','leaf2'),benchSlot:1},{...slot('sm8-33','shay'),benchSlot:2}];assert.equal(E.modifierAmount(s,side,us.active,'damageReduction',card),70);
 const a=core.legalActions(s,side).find(x=>x.type==='ability'&&x.cardId==='sm8-33');assert.ok(a);core.applyAction(s,side,a);assert.equal(us.active.damage,40);assert.ok(!core.legalActions(s,side).some(x=>x.type==='ability'&&x.cardId==='sm8-33'));
});
