#!/usr/bin/env node
'use strict';
const O=require('../app/src/main/assets/tcg-classic-opponents.js'),C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
// Fixed cases chosen for composition, not wins. Include the exact EX era of
// the reported Zygarde-EX and eras containing TAG TEAM and VMAX/VSTAR.
const scenarios=[
 {difficulty:'Beginner',type:'Fighting',sets:['xy10','xy11','xy12'],seed:901},
 {difficulty:'Beginner',type:'Psychic',sets:['sm9','sm10','sm11','sm12'],seed:902},
 {difficulty:'Intermediate',type:'Grass',sets:['xy10','xy11','xy12','sm9','sm10','sm11','sm12'],seed:903},
 {difficulty:'Intermediate',type:'Water',sets:['swsh9','swsh10','swsh11','swsh12','swsh12pt5'],seed:904},
 {difficulty:'Advanced',type:'Fighting',sets:['xy10','xy11','xy12'],seed:905},
 {difficulty:'Expert',type:'Psychic',sets:['sm9','sm10','sm11','sm12'],seed:906},
 {difficulty:'Beginner',type:'Fighting',seed:907},
 {difficulty:'Intermediate',type:'Fire',seed:908},
 {difficulty:'Intermediate',type:'Colorless',sets:['swsh9','swsh10','swsh11','swsh12'],seed:909},
 {difficulty:'Intermediate',type:'Colorless',seed:910}
];
function inspect(options,r){
 const issues=[];
 if(!r.ok)return {options,ok:false,error:r.error,issues:['generation unavailable']};
 const cards=r.cards.map(C.cardById),mons=cards.filter(c=>c?.kind==='pokemon'),prizes={};
 for(const c of mons){const n=C.prizeValue(c);prizes[n]=(prizes[n]||0)+1;}
 if(!C.validateDeck(r.cards).ok)issues.push('illegal deck');
 if(!O.deckMatchesDifficulty(r.cards,options.difficulty))issues.push('tier violation');
 if(r.deckDifficulty!==options.difficulty||r.tacticalDifficulty!==O.TACTICAL_LEVEL)issues.push('policy mismatch');
 if(r.type!==options.type)issues.push('wrong type');
 if(r.cards.some(id=>!B.allowedInSetPool(C.cardById(id),options.sets||O.SETS)))issues.push('outside set pool');
 if(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length)issues.push('missing Energy');
 return {options,ok:true,anchor:r.selectionReport?.anchorId||null,basicSlots:mons.filter(c=>c.stage==='Basic').length,pokemonSlots:mons.length,prizeSlots:prizes,energyTypes:r.energyTypes,cards:r.cards,issues};
}
if(require.main===module){const rows=scenarios.map(o=>inspect(o,O.generate(o)));console.log(JSON.stringify({schema:1,scope:'Post-v833 ordinary lower-tier construction sample; historical decks not modified; no win-rate claims',rows},null,2));if(rows.some(r=>r.issues.length))process.exitCode=1;}
module.exports={scenarios,inspect};
