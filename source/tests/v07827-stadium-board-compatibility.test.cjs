'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,ctx=(ids,energy=['Grass'])=>S.context(ids.map(c),energy),score=(id,ids,energy)=>S.trainerScore(c(id),ctx(ids,energy));
const yes=(id,ids,energy)=>assert.ok(Number.isFinite(score(id,ids,energy)),id+' should match '+ids);
const no=(id,ids,energy)=>assert.equal(score(id,ids,energy),-Infinity,id+' should reject '+ids);
test('typed Stadium healing requires actual Pokémon, not just matching Zone Energy',()=>{
 for(const id of ['swsh7-144','swsh7-230']){no(id,['base1-58'],['Metal']);yes(id,['neo1-13'],['Grass']);}
 assert.equal(S.boardRequirementMet(c('SNAPFLORIO-113'),ctx(['base1-44'])),true);
 assert.equal(S.boardRequirementMet(c('SNAPFLORIO-113'),ctx(['base1-58'])),false);
});
test('bench search Stadiums respect Basic and Rule Box filters',()=>{
 for(const id of ['sv2-171','sv3-229','sv4pt5-76']){yes(id,['base1-58']);no(id,['swsh1-138']);no(id,['base1-30']);}
 for(const id of ['swsh7-161','swsh7-232']){yes(id,['base1-58'],['Lightning']);no(id,['base1-44'],['Lightning']);}
});
test('evolution search Stadiums require a real target; Grand Tree requires a matching Basic and Stage 1',()=>{
 for(const id of ['swsh2-170','swsh35-68','swsh7-234']){no(id,['base1-44']);yes(id,['base1-30']);}
 no('sv7-136',['base1-44','base1-15']);no('sv7-136',['base1-44','base1-40']);yes('sv7-136',['base1-44','base1-30']);
 no('sm6-115',['base1-58']);yes('sm6-115',['sma-SV71']);
});
test('Area Zero both prints require actual Tera trait; no change to Pocket or unaudited effects',()=>{
 for(const id of ['sv7-131','sv7-174']){no(id,['base1-58']);yes(id,['sv1-32']);assert.equal(S.boardRequirement({...c(id),battleFormat:'pocket'}),null);}
 assert.equal(S.boardRequirement({...c('sv7-131'),effect:{type:'draw',amount:2}}),null);
});
