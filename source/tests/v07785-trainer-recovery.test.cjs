'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const c=C.cardById,score=(id,ids,energy=[])=>S.trainerScore(c(id),S.context(ids.map(c),energy));
const yes=(id,ids,e)=>assert.ok(Number.isFinite(score(id,ids,e)),id+' should be eligible');
const no=(id,ids,e)=>assert.equal(score(id,ids,e),-Infinity,id+' should be excluded');
test('typed recovery checks real Energy supply rather than Pokémon typing',()=>{
 no('sm10-173',['base1-46'],['Water']);yes('sm10-173',['base1-58'],['Fire']);
 yes('sm10-173',['base1-58','base1-98'],['Water']);no('sm10-173',['base1-58','base1-102'],['Water']);
 no('base1-81',['base1-58'],['Metal']);yes('base1-81',['base1-58'],['Lightning']);yes('sv1-171',['base1-58'],['Metal']);
});
test('trainer recovery needs a selected matching Trainer, not the collection or itself',()=>{
 no('pl3-140',['base1-58','base1-71']);yes('pl3-140',['base1-58','swsh1-178']);
 no('sv4pt5-83',['base1-58','swsh1-178']);const nem=C.CARDS.find(x=>x.name==='Nemona'&&x.battleEnabled);assert.ok(nem);yes('sv4pt5-83',['base1-58',nem.id]);
 no('sm4-96',['base1-58','sm4-96','sm4-110']);yes('sm4-96',['base1-58','swsh1-178']);
 no('sm5-132',['base1-58','base1-71']);yes('sm5-132',['base1-58','swsh1-178']);
 const single=C.CARDS.find(x=>x.trainerType==='Supporter'&&x.tags?.includes('single-strike')&&x.battleEnabled);assert.ok(single);yes('swsh6-156',['base1-58',single.id]);no('swsh6-156',['base1-58','swsh1-178']);
});
test('mixed recovery uses OR, Special Charge needs physical Special Energy, Revive is friendly only',()=>{
 yes('sv6-155',['base1-58']);no('sv6-155',['swsh7-28']);yes('sv6-155',['swsh7-28'],['Metal']);yes('sv6pt5-61',['swsh7-28']);
 no('xy11-105',['base1-58'],['Lightning']);yes('xy11-105',['base1-58','base1-96'],['Lightning']);
 no('base1-89',['base1-2']);yes('base1-89',['base1-58']);assert.equal(S.trainerTargetRequirement(c('base1-86')),null);
 no('sv1-183',['base1-2']);yes('sv1-183',['base1-58']);
});
test('random and competitive decks reject absent recovery targets',()=>{
 const ids=['base1-58','sv8-69','base1-71','base1-88','base1-91','base1-90','base1-87','base1-93','base1-79','base1-85','sm10-173','sv4pt5-83','swsh6-156','xy11-105','sm5-132'];
 for(const style of ['random','competitive']){const r=B.buildDeck(ids.map(gameplayId=>({gameplayId,quantity:4})),{focusCardId:'sv8-69',types:['Lightning'],style,randomSeed:19});assert.ok(r.ok,r.errors?.join(';'));assert.ok(C.validateDeck(r.cards).ok);for(const id of ['sm10-173','sv4pt5-83','swsh6-156','xy11-105','sm5-132'])assert.ok(!r.cards.includes(id),id);}
});
for(const side of ['player','opponent'])test(side+' Fire Crystal recovers Fire from discard ledger only',()=>{
 const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:785,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;
 const us=s.sides[side],them=s.sides[foe];us.turnCount=4;them.turnCount=4;us.active=core.makePokemonSlot('base1-58',1,'active');them.active=core.makePokemonSlot('base1-63',1,'foe');us.bench=[];them.bench=[];us.hand=[{cardId:'sm10-173',uid:'crystal'}];us.energyDiscard={Fire:2,Water:2};us.discard=[];
 const a=core.legalActions(s,side).find(a=>a.type==='trainer'&&a.cardId==='sm10-173');assert.ok(a);core.applyAction(s,side,a);
 for(let i=0;i<2;i++){assert.equal(s.phase,'effectChoice');const choices=core.legalActions(s,s.choiceSide||side),pick=choices.find(a=>a.effectEnergyType==='Fire');assert.ok(pick);assert.ok(!choices.some(a=>a.effectEnergyType==='Water'));core.applyAction(s,s.choiceSide||side,pick);}
 assert.equal(us.energyDiscard.Fire,0);assert.equal(us.energyDiscard.Water,2);assert.equal(us.hand.filter(r=>c(r.cardId)?.subtype==='Fire').length,2);
});
