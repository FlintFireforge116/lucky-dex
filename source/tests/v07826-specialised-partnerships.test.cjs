'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const c=C.cardById,contract=id=>S.trainerTargetRequirement(c(id)),score=(id,ids)=>S.trainerScore(c(id),S.context(ids.map(c),['Grass','Water','Lightning','Metal']));
const finite=(id,ids)=>assert.ok(Number.isFinite(score(id,ids)),id+' should be useful for '+ids);
const reject=(id,ids)=>assert.equal(score(id,ids),-Infinity,id+' should be excluded for '+ids);
test('exact named tools require their actual recipient, not a related species',()=>{
 for(const id of ['sm9-143','sm9-157']){assert.equal(contract(id).partnership,'memory');finite(id,['sm4-90']);reject(id,['base1-58']);}
 finite('swsh45-62',['swsh1-138']);reject('swsh45-62',['swsh2-139']);
 finite('swsh7-151',['swsh7-64']);finite('swsh7-151',['swsh7-94']);reject('swsh7-151',['swsh7-74']);
 finite('swsh7-155',['swsh7-74']);reject('swsh7-155',['swsh7-64']);
});
test('Ultra Beast tools and supporter use the executable Ultra Beast trait',()=>{
 for(const id of ['sm10-164','sm10-229','sm12-185','sm10-188']){assert.equal(contract(id).partnership,'ultraBeast');finite(id,['sma-SV71']);reject(id,['sm9-33']);}
 assert.deepEqual(contract('sm10-164'),contract('sm10-229'));
});
test('Tag Switch and Ogres Mask need two physical roster slots, not generic Energy or Pokemon ex',()=>{
 for(const id of ['sm11-209','sm11-254']){finite(id,['sm9-33','base1-58']);reject(id,['sm9-33']);reject(id,['base1-58','base1-58']);assert.ok(!S.metadata(c(id)).roles.includes('energy'));}
 reject('sv6-159',['sv6-25']);reject('sv6-159',['sv6-25','sv3pt5-183']);finite('sv6-159',['sv6-25','sv6-25']);
 assert.ok(score('sv6-159',['sv6-25','sv6-64'])>score('sv6-159',['sv6-25','sv6-25']));
});
test('partnership contracts are Classic-only and require the audited executable rule',()=>{
 for(const id of ['sm9-143','sm9-157','swsh45-62','swsh7-151','swsh7-155','sm10-164','sm10-229','sm12-185','sm10-188','sm11-209','sm11-254','sv6-159']){
  assert.ok(contract(id));assert.equal(S.trainerTargetRequirement({...c(id),battleFormat:'pocket'}),null);assert.equal(S.trainerTargetRequirement({...c(id),effect:{type:'noop'}}),null);
 }
});
