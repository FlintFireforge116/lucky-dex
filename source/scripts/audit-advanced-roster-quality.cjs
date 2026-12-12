#!/usr/bin/env node
'use strict';
const O=require('../app/src/main/assets/tcg-classic-opponents'),C=require('../app/src/main/assets/tcg-classic-battle-data'),A=require('./audit-generated-decks.cjs'),{sets}=require('./audit-restricted-middle-tiers.cjs');
const cases=[['Fire',93],['Lightning',173],['Psychic',149],['Water',17],['Water',41731],['Fire',271],['Lightning',337],['Psychic',421]];
function run(scenarios=cases){const inventory=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));return scenarios.map(([type,seed])=>{const opts={type,seed,difficulty:'Advanced',sets:sets.slice()},r=O.generate(opts);return {opts,ok:r.ok,error:r.error,cards:r.cards,energy:r.energyTypes,anchor:r.selectionReport?.anchorId,middle:r.restrictedMiddleComparison,strength:r.ok?O.rosterStrength(r.cards,r.energyTypes,r.selectionReport):null,readiness:r.ok?O.openingReadiness(r.cards,r.energyTypes):null,audit:A.auditOne({...opts,theme:'any'},r,inventory)};});}
if(require.main===module){const type=process.argv[2],scenarios=type?cases.filter(c=>c[0]===type):cases;if(!scenarios.length)throw Error('Unknown type');const rows=run(scenarios);console.log(JSON.stringify(rows,null,2));if(rows.some(r=>!r.ok||r.audit.issues.length||!O.deckMatchesDifficulty(r.cards,r.opts.difficulty)))process.exitCode=1;}
module.exports={cases,run};
