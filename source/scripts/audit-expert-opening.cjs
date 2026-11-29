#!/usr/bin/env node
'use strict';
// Matched generation probes, not held-out battles. Preserve prior rows exactly.
const O=require('../app/src/main/assets/tcg-classic-opponents.js'),C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
const cases=[{type:'Fire',theme:'any',seed:257},{type:'Grass',theme:'any',seed:149},{type:'Psychic',theme:'any',seed:227},{type:'Water',theme:'any',seed:311}];
function generate(options,difficulty='Expert'){
 const r=O.generate({...options,difficulty});
 if(!r.ok||!C.validateDeck(r.cards).ok||D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length||r.cards.some(id=>!B.allowedInSetPool(C.cardById(id),O.SETS))||r.type!==options.type||r.theme!==options.theme||r.tacticalDifficulty!==O.TACTICAL_LEVEL||!r.cards.includes(r.selectionReport.anchorId))throw Error('Illegal or inconsistent generated deck '+JSON.stringify(options));
 return {options,cards:r.cards,energyTypes:r.energyTypes,anchorId:r.selectionReport.anchorId,strength:O.rosterStrength(r.cards,r.energyTypes,r.selectionReport),setup:B.deckSetupProfile(r.cards.map(C.cardById)),comparison:r.rosterComparison,readiness:O.openingReadiness(r.cards,r.energyTypes)};
}
function summarize(rows){return {decks:rows.length,changed:rows.filter(r=>JSON.stringify([r.old.cards,r.old.energyTypes])!==JSON.stringify([r.new.cards,r.new.energyTypes])).length,oldReliable:rows.reduce((n,r)=>n+r.old.setup.reliableEarlySlots,0),newReliable:rows.reduce((n,r)=>n+r.new.setup.reliableEarlySlots,0),oldBasics:rows.reduce((n,r)=>n+r.old.strength.basicSlots,0),newBasics:rows.reduce((n,r)=>n+r.new.strength.basicSlots,0)};}
if(require.main===module){const saved=require('../docs/CLASSIC_EXPERT_OPENING_CALIBRATION.json');const rows=saved.rows.map(r=>({...r,new:generate(r.options)}));console.log(JSON.stringify({...saved,rows,summary:summarize(rows)},null,2));}
module.exports={cases,generate,summarize};
