'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const card=C.cardById, sets=['sv4','sm9','swsh9','swsh11','base1','swsh1','SNAPFOUNJA','sv6'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,focusCardId:'sv4-123',theme:'poison',types:['Darkness'],style:'competitive'};
function build(inv,options=opts){const r=B.buildDeck(inv,options);assert.ok(r.ok,r.errors?.join(';'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
test('retreat metadata separates real Bench pressure from own retreat, attack-only locks, and symmetrical Stadiums',()=>{
 for(const id of ['sm9-88','sv6-5','sm1-87','bw7-45']){assert.equal(S.pokemonThemeScore(card(id),'poison'),0);assert.ok(S.complementaryStatusScore(card(id),'poison')>0,id);}
 for(const id of ['sv6-114','bw8-101','swsh6-92'])assert.equal(S.complementaryStatusScore(card(id),'poison'),0,id);
 assert.ok(S.metadata(card('swsh9-85')).retreatPressure.some(r=>r.status==='poison'&&r.bench));
 assert.ok(S.metadata(card('ex12-11')).retreatPressure.some(r=>r.source==='attack'&&!r.bench));
 assert.ok(S.metadata(card('swsh2-160')).retreatPressure.some(r=>r.symmetric));
 assert.ok(!S.metadata(card('sv4-164')).retreatPressure.length);
 assert.equal(S.complementaryStatusScore(card('sm9-88'),'sleep'),0);
 assert.equal(S.complementaryStatusScore(card('swsh9-85'),'burn'),0);
});
test('conditional Poison source must actually have its named Tool before complementary selection',()=>{
 assert.equal(S.statusPressureSource([card('sv4-123'),card('sm9-88')],'poison'),false);
 assert.equal(S.statusPressureSource([card('sv4-123'),card('sv4-159'),card('sm9-88')],'poison'),true);
 assert.equal(S.report([card('sm9-88')],['Darkness'],'poison').complementaryRoles.length,0);
});
test('competitive and seeded random Poison decks discover cross-era Absol and retain the actual anchor',()=>{
 for(const style of ['competitive','random']){const r=build(rows,{...opts,style,randomSeed:17});assert.ok(r.cards.includes('sv4-123'));assert.ok(r.cards.includes('sm9-88'));assert.ok(r.plan.complementaryRoles.some(p=>p.cardId==='sm9-88'&&p.bench&&p.filter.stage==='Basic'));assert.ok(r.plan.complementaryRoles.some(p=>p.cardId==='SNAPFOUNJA-074'));assert.deepEqual(r.energyTypes,['Darkness']);}
 const absent=rows.filter(r=>card(r.gameplayId).name!=='Absol');const r=build(absent);assert.ok(r.cards.includes('sv4-123'));assert.ok(!r.cards.some(id=>card(id).name==='Absol'));
});
test('an isolated passive retreat helper cannot become the primary Poison anchor',()=>{
 const inv=rows.filter(r=>card(r.gameplayId).kind!=='pokemon'||r.gameplayId==='sm9-88');const r=B.buildDeck(inv,{...opts,focusCardId:undefined});assert.equal(r.ok,false);
});
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
for(const side of ['player','opponent'])test(side+' actual opponent retreat cost is increased by Benched Absol and poisoned-opponent Muk',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:777,firstSide:'player'});s.phase='battle';const foe=side==='player'?'opponent':'player';s.activeSide=foe;s.turnNumber=7;
 const us=s.sides[side],them=s.sides[foe];us.active=slot('sv4-123','bonnet');us.bench=[];them.active=slot('base1-58','foe');them.bench=[{...slot('base1-58','backup'),benchSlot:0}];const base=core.retreatCost(s,foe);
 us.bench=[{...slot('sm9-88','absol'),benchSlot:0},{...slot('swsh9-85','muk'),benchSlot:1}];assert.equal(core.retreatCost(s,foe),base+1);
 them.active.conditions.poison=true;assert.equal(core.retreatCost(s,foe),base+2);
 them.active.conditions={};assert.equal(core.retreatCost(s,foe),base+1);
 them.active=slot('base1-4','evolved');assert.equal(core.retreatCost(s,foe),card('base1-4').retreat);
});
test('Burn strategy discovers a complete Spidops ex line without replacing the Scovillain anchor or diluting Energy',()=>{
 const scope=['sv5','sv6','sv1','base1','swsh1','sm9'];const inv=C.CARDS.filter(c=>scope.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
 const r=build(inv,{sets:scope,focusCardId:'sv5-22',theme:'burn',types:['Grass'],style:'competitive'});
 assert.ok(r.cards.includes('sv5-22'));assert.ok(r.cards.some(id=>card(id).name==='Spidops ex'));assert.ok(r.cards.some(id=>card(id).name==='Tarountula'));assert.deepEqual(r.energyTypes,['Grass']);
 assert.ok(r.plan.complementaryRoles.some(p=>card(p.cardId).name==='Spidops ex'&&p.bench));
});
