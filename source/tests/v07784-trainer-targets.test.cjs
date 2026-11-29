'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),FX=require('../app/src/main/assets/tcgp-battle-effects.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const c=C.cardById,score=(id,ids,energy=[])=>S.trainerScore(c(id),S.context(ids.map(c),energy));
const allowed=(id,ids,energy)=>assert.ok(Number.isFinite(score(id,ids,energy)),id+' should be compatible');
const rejected=(id,ids,energy)=>assert.equal(score(id,ids,energy),-Infinity,id+' should be excluded');
test('search contracts use exact printed HP, retreat, stage and rule-box filters',()=>{
 allowed('swsh5-129',['base1-58']);rejected('swsh5-129',['swsh7-112']);
 const zero=C.CARDS.find(x=>x.kind==='pokemon'&&x.battleEnabled&&x.retreat===0);assert.ok(zero);
 allowed('swsh10-141',[zero.id]);rejected('swsh10-141',['base1-58']);
 allowed('sm11-191',['sm11-71']);rejected('sm11-191',['sv8-133','swsh7-28']);
 allowed('sv8-189',['sv8-133']);rejected('sv8-189',['swsh7-112']);
 allowed('swsh1-163',['base1-42']);rejected('swsh1-163',['base1-63']);
 allowed('bw4-88',['base1-2']);rejected('bw4-88',['base1-58']);
 assert.deepEqual(S.metadata(c('swsh10-141')).roles,['search']);
 assert.deepEqual(S.metadata(c('swsh1-164')).roles,['search']);
 assert.deepEqual(S.metadata(c('swsh1-179')).roles,['search']);
});
test('evolution shortcuts require a coherent evolution line, not just a Stage 2 in the collection',()=>{
 rejected('base1-76',['base1-63']);rejected('base1-76',['base1-63','base1-42']);rejected('base1-76',['base1-46','base1-42','base1-2']);
 allowed('base1-76',['base1-63','base1-42','base1-2']);allowed('hgss2-82',['base1-63','base1-42']);
 rejected('hgss2-82',['base1-46','base1-42']);
});
test('named and trait restricted Trainers reject lookalike or unrelated recipients',()=>{
 allowed('swsh5-130',['swsh7-29']);rejected('swsh5-130',['swsh7-28']);
 allowed('swsh6-144',['swsh5-85']);rejected('swsh6-144',['base1-58']);
 allowed('sv7-132',['sv8-133']);rejected('sv7-132',['sm11-71']);
 allowed('sm6-103',['sm6-73']);rejected('sm6-103',['base1-58']);
 allowed('sm5-121',['sm4-90']);rejected('sm5-121',['base1-58'],['Lightning']);
 rejected('swsh2-165',['swsh7-28','sm11-71']);allowed('swsh2-165',['base1-58']);allowed('sv4-171',['swsh7-28']);
});
test('typed recovery uses the handler parameter, and does not confuse Water and Psychic',()=>{
 allowed('swsh4-157',['base1-63'],['Lightning']);allowed('swsh4-157',['base1-58'],['Water']);rejected('swsh4-157',['base1-58'],['Lightning']);
 allowed('sv4-181',['base1-58'],['Psychic']);rejected('sv4-181',['base1-63'],['Water']);
 assert.deepEqual(S.metadata(c('sv4-181')).roles,['recovery','energy-recovery']);
});
test('audited static filters match engine semantics for every covered print and sample Pokémon',()=>{
 const trainers=C.CARDS.filter(x=>x.battleEnabled&&x.deckEligible!==false&&S.trainerTargetRequirement(x));assert.ok(trainers.length>=130);
 const samples=['base1-58','base1-2','base1-42','swsh7-112','sm11-71','sv8-133','swsh7-29','sm4-90','sm6-73','base1-63'];
 for(const t of trainers){const req=S.trainerTargetRequirement(t);if(!req.filter||req.zoneAlternative||S.ownerRequirement(t))continue;
  for(const id of samples)if(!FX.matchesFilter(c(id),req.filter))rejected(t.id,[id]);
 }
});
test('actual Random and Competitive builds exclude incompatible search, shortcut and damage Trainers',()=>{
 const ids=['swsh7-112','sv8-69','base1-71','base1-88','base1-91','base1-90','base1-86','base1-87','base1-93','base1-79','base1-81','base1-85','swsh5-129','swsh10-141','sm11-191','sv8-189','base1-76','swsh6-144','swsh5-130'];
 const inventory=ids.map(gameplayId=>({gameplayId,quantity:4}));
 for(const style of ['random','competitive'])for(const [focusCardId,types] of [['swsh7-112',['Dragon']],['sv8-69',['Lightning']]]){
  const r=B.buildDeck(inventory,{focusCardId,types,style,randomSeed:17});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);
  for(const id of ['swsh5-129','swsh10-141','sm11-191','sv8-189','base1-76','swsh5-130'])assert.ok(!r.cards.includes(id),id);
  if(focusCardId==='sv8-69')assert.ok(!r.cards.includes('swsh6-144'));
  if(focusCardId==='swsh7-112'&&style==='competitive')assert.ok(r.cards.includes('swsh6-144'));
 }
});
for(const side of ['player','opponent'])test(side+' Level Ball only offers eligible Pokémon, then puts the chosen card in hand',()=>{
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:784,firstSide:side});
 s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side],them=s.sides[foe];us.turnCount=4;them.turnCount=4;
 us.active=core.makePokemonSlot('base1-58',1,'active');them.active=core.makePokemonSlot('base1-63',1,'foe');us.bench=[];them.bench=[];
 us.hand=[{cardId:'swsh5-129',uid:'ball'}];us.deck=[{cardId:'base1-58',uid:'small'},{cardId:'swsh7-112',uid:'large'}];
 let a=core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='swsh5-129');assert.ok(a);core.applyAction(s,side,a);
 const choices=core.legalActions(s,s.choiceSide||side);assert.equal(s.phase,'effectChoice');assert.ok(choices.length);a=choices.find(x=>!x.choiceSkip);assert.ok(a);core.applyAction(s,s.choiceSide||side,a);
 assert.ok(us.hand.some(r=>r.uid==='small'));assert.ok(!us.hand.some(r=>r.uid==='large'));assert.ok(us.deck.some(r=>r.uid==='large'));
});
