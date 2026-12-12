#!/usr/bin/env node
'use strict';
// Fixed composition cohort; no battle-strength or elapsed-device-time claims.
const O=require('../app/src/main/assets/tcg-classic-opponents'),C=require('../app/src/main/assets/tcg-classic-battle-data'),A=require('./audit-generated-decks.cjs');
const sets=['base1','base2','base3','base5','gym1','gym2','neo1','neo2','neo3','neo4','sv3pt5','sv8'];
const scenarios=[['Fire',93],['Lightning',173],['Psychic',149],['Water',17]];
function run(cases=scenarios){const inventory=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));return cases.flatMap(([type,seed])=>O.DECK_LEVELS.map(difficulty=>{const opts={type,seed,difficulty,sets:sets.slice()},r=O.generate(opts);return {opts,ok:r.ok,error:r.error,cards:r.cards,energy:r.energyTypes,comparison:r.rosterComparison,restricted:r.restrictedRosterComparison,middle:r.restrictedMiddleComparison,anchor:r.selectionReport?.anchorId,strength:r.ok?O.rosterStrength(r.cards,r.energyTypes,r.selectionReport):null,readiness:r.ok?O.openingReadiness(r.cards,r.energyTypes):null,audit:A.auditOne({...opts,theme:'any'},r,inventory)};}));}
if(require.main===module){const type=process.argv[2],cases=type?scenarios.filter(s=>s[0]===type):scenarios;if(!cases.length)throw Error('Unknown type; choose Fire, Lightning, Psychic or Water');const rows=run(cases);console.log(JSON.stringify(rows,null,2));if(rows.some(r=>!r.ok||r.audit.issues.length||!O.deckMatchesDifficulty(r.cards,r.opts.difficulty)))process.exitCode=1;}
module.exports={run,sets,scenarios};
