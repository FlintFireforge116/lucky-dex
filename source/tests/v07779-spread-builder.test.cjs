'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),O=require('../app/src/main/assets/tcg-classic-opponents.js'),P=require('../app/src/main/assets/tcgp-battle-decks.js'),core=require('../app/src/main/assets/tcgp-battle-core.js'),fx=require('../app/src/main/assets/tcgp-battle-effects.js');
const card=C.cardById,sets=['sv8','base3','base1','sm8','swsh11','sm4','swsh2'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,focusCardId:'sv8-80',theme:'spread',types:['Psychic'],style:'competitive'};
function build(inv=rows,options=opts){const r=B.buildDeck(inv,options);assert.ok(r.ok,r.errors?.join(';'));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
test('spread graph distinguishes damage, counters, field payoffs, movement and self-damage',()=>{
 const routes=id=>S.metadata(card(id)).spreadRoutes;
 assert.ok(routes('sv8-78').some(r=>r.role==='seed'&&r.target==='field'&&r.mechanic==='counters'));
 assert.ok(routes('sv8-80').some(r=>r.role==='payoff'&&r.target==='field'));
 assert.ok(routes('base3-5').some(r=>r.role==='move'));assert.ok(routes('base3-5').some(r=>r.mechanic==='damage'));
 assert.ok(routes('sm4-37').every(r=>r.role==='payoff'));assert.equal(routes('base3-43').length,0);assert.equal(routes('base1-34').length,0);
 assert.ok(S.spreadReport([card('sv8-80')],['Psychic']).missing.length);assert.ok(!S.spreadReport([card('sv8-78'),card('sv8-80')],['Water']).routes.length);
 assert.ok(S.spreadReport([card('base3-5'),card('base1-31')],['Psychic']).missing.some(r=>r.cardId==='base1-31'));
});
test('competitive builder discovers Uxie, Azelf and Fossil Gengar without unrelated Pokemon',()=>{
 const r=build();assert.ok(r.cards.includes('sv8-80'));assert.ok(r.cards.includes('sv8-78'));assert.deepEqual(r.energyTypes,['Psychic']);
 const g=r.cards.find(id=>card(id).name==='Gengar');assert.ok(g);for(const name of ['Gastly','Haunter'])assert.ok(r.cards.some(id=>card(id).name===name));
 assert.ok(r.plan.spread.links.some(x=>x.sourceId==='sv8-78'&&x.payoffId==='sv8-80'));assert.ok(r.plan.spread.links.some(x=>x.payoffId===g&&x.role==='move'));assert.equal(r.plan.spread.missing.length,0);
 assert.ok(r.cards.filter(id=>card(id).kind==='pokemon').every(id=>S.metadata(card(id)).spreadRoutes.length||['Gastly','Haunter','Dragapult V'].includes(card(id).name)));
});
test('random style can discover alternative setup and keeps chosen payoff',()=>{const r=build(rows,{...opts,style:'random',randomSeed:17});assert.ok(r.cards.includes('sv8-80'));assert.ok(r.plan.spread.links.some(x=>x.payoffId==='sv8-80'&&x.sourceId!=='sv8-78'));assert.deepEqual(r.energyTypes,['Psychic']);});
test('unavailable Uxie selects alternative seeds; payoff-only inventory fails explicitly',()=>{const r=build(rows.filter(x=>x.gameplayId!=='sv8-78'));assert.ok(r.plan.spread.links.some(x=>x.payoffId==='sv8-80'));assert.ok(!r.cards.includes('sv8-78'));const inv=rows.filter(x=>card(x.gameplayId).kind!=='pokemon'||x.gameplayId==='sv8-80');assert.equal(B.buildDeck(inv,opts).ok,false);});
test('classic player and CPU expose spread without changing Pocket theme list',()=>{assert.ok(B.THEMES.some(t=>t.id==='spread'));assert.ok(O.THEMES.some(t=>t.id==='spread'));assert.ok(!P.THEMES.some(t=>t.id==='spread'));const r=O.generate({sets,type:'Psychic',theme:'spread',seed:17});assert.ok(r.ok,r.error);assert.ok(S.spreadReport(r.cards.map(card),r.energyTypes).routes.some(r=>r.role==='seed'));});
for(const side of ['player','opponent'])test(side+' Uxie seeds counters, Fossil Gengar moves one, Azelf exploits the entire field',()=>{
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:779,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const us=s.sides[side],them=s.sides[foe];us.turnCount=4;them.turnCount=4;
 const slot=(id,uid,energy={})=>({...core.makePokemonSlot(id,1,uid),energy});us.active=slot('sv8-78','uxie',{Psychic:1});us.bench=[{...slot('sv8-80','azelf',{Psychic:2}),benchSlot:0},{...slot('base3-5','gengar'),benchSlot:1}];them.active=slot('sv8-133','target');them.bench=[{...slot('sv8-133','b1'),benchSlot:0},{...slot('sv8-133','b2'),benchSlot:1}];
 const act=(pred,who=side)=>{const a=core.legalActions(s,who).find(pred);assert.ok(a,JSON.stringify(core.legalActions(s,who)));core.applyAction(s,who,a);};
 act(a=>a.type==='attack');assert.deepEqual([them.active,...them.bench].map(p=>p.damage),[20,20,20]);
 // Re-enter the next friendly turn with no intervening opposing board change.
 s.phase='battle';s.activeSide=side;s.turnNumber+=2;us.turnCount+=1;
 act(a=>a.type==='ability'&&a.cardId==='base3-5');act(a=>a.choiceTarget==='bench'&&a.choiceBenchIndex===0,s.choiceSide);act(a=>a.choiceTarget==='active',s.choiceSide);
 assert.deepEqual([them.active,...them.bench].map(p=>p.damage),[30,10,20]);fx.switchPokemon(us,0,s);const before=them.active.damage;act(a=>a.type==='attack');assert.equal(them.active.damage-before,70);
});
