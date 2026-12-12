'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data'),R=require('../app/src/main/assets/tcg-classic-rulesets'),B=require('../app/src/main/assets/tcg-classic-deck-builder'),O=require('../app/src/main/assets/tcg-classic-opponents');
const rows=C.CARDS.filter(c=>c.setId==='base1'&&c.deckEligible&&c.battleEnabled).map(c=>({gameplayId:c.id,quantity:4}));
const rules={allowedSets:['base1'],pokemonTypes:['Grass','Colorless'],maxPrizeValue:1};
const opts={style:'random',types:['Grass'],sets:['base1'],randomSeed:17};
test('partial construction reserves minima and checks a whole line before adding it',()=>{
 const r=R.normalize({minPokemon:20,maxPokemon:20,minTrainers:10,maxTrainers:10,maxSpecialEnergy:0});
 const p='base1-44',t='base1-91';
 assert.ok(R.compositionRoom(Array(19).fill(p),[p],r));
 assert.equal(R.compositionRoom(Array(19).fill(p),[p,p],r),false);
 assert.equal(R.compositionRoom(Array(10).fill(t),[t],r),false);
 assert.equal(R.compositionRoom([],[null],r),false);
 assert.equal(R.compositionRoom(Array(19).fill(p),['base1-96'],r),false);
});
test('both player styles generate low-Trainer and all-Pokemon decks with legal Energy Zone',()=>{
 for(const style of ['random','competitive'])for(const maxTrainers of [0,5]){
  const r={...rules,maxTrainers,maxSpecialEnergy:0};const d=B.buildDeck(rows,{...opts,style,ruleset:r});assert.ok(d.ok,d.errors?.join('; '));const v=R.validate(d.cards,r);assert.ok(v.ok,v.errors.join('; '));assert.ok(v.counts.Pokemon>=30-maxTrainers);assert.equal(v.counts.SpecialEnergy,0);assert.ok(d.energyTypes.includes('Grass'));
  assert.ok(d.cards.every(id=>d.cards.filter(x=>x===id).length<=4));
 }
});
test('exact mixed composition is generated for all four CPU tiers',()=>{
 const r={...rules,minPokemon:20,maxPokemon:20,minTrainers:10,maxTrainers:10,maxSpecialEnergy:0};
 for(const difficulty of ['Beginner','Intermediate','Advanced','Expert']){const d=O.generate({difficulty,type:'Grass',sets:['base1'],seed:17,ruleset:r});assert.ok(d.ok,d.error);assert.ok(O.deckMatchesDifficulty(d.cards,difficulty));const v=R.validate(d.cards,r);assert.ok(v.ok,v.errors.join('; '));assert.deepEqual(v.counts,{Pokemon:20,Trainers:10,SpecialEnergy:0});}
});
test('existing cards cannot be silently discarded to meet caps',()=>{
 const r={...rules,maxTrainers:0,maxSpecialEnergy:0};const d=B.buildDeck(rows,{...opts,cards:['base1-91'],ruleset:r});assert.equal(d.ok,false);assert.match(d.errors.join(' '),/Existing draft conflicts/);
 const e=B.buildDeck(rows,{...opts,cards:['base1-44'],ruleset:r});assert.ok(e.ok,e.errors?.join('; '));assert.ok(e.cards.includes('base1-44'));
});
test('empty rules retain exact deterministic unrestricted generation; impossible inventory rejects',()=>{
 const a=B.buildDeck(rows,opts),b=B.buildDeck(rows,{...opts,ruleset:{}});assert.ok(a.ok&&b.ok);assert.deepEqual(a.cards,b.cards);assert.deepEqual(a.energyTypes,b.energyTypes);
 assert.equal(B.buildDeck([{gameplayId:'base1-44',quantity:4}],{...opts,ruleset:{maxTrainers:0,maxSpecialEnergy:0}}).ok,false);
});
