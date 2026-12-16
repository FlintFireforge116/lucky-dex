#!/usr/bin/env node
'use strict';
const P=require('../app/src/main/assets/snap99-final-pokemon'),L=require('../app/src/main/assets/tcg-classic-snap99');
const rows=P.audit(L.DESIGN);const summary={printedPokemon:P.POKEMON.length,legacyMapped:rows.filter(r=>r.status==='mapped').length,newPokemon:rows.filter(r=>r.status==='new').length,changedMetadata:rows.filter(r=>r.changes.length).length,evolutions:P.EVOLUTIONS.length,eggParents:P.EVOLUTIONS.filter(r=>r.egg).length,unresolvedEffectReview:rows.filter(r=>r.effectReview).length};
console.log(JSON.stringify({summary,rows},null,2));
