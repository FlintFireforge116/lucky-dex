'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../app/src/main/assets/tcg-classic-battle-data'),R=require('../app/src/main/assets/tcg-classic-rulesets'),B=require('../app/src/main/assets/tcg-classic-deck-builder'),O=require('../app/src/main/assets/tcg-classic-opponents');
const rows=C.CARDS.filter(c=>c.setId==='base1'&&c.deckEligible&&c.battleEnabled).map(c=>({gameplayId:c.id,quantity:4}));
const rules={allowedSets:['base1'],maxHP:100,maxPrizeValue:1,bannedMechanics:['Rule Box'],pokemonTypes:['Grass','Colorless']};
const opts={style:'random',types:['Grass'],sets:['base1'],randomSeed:17};
const opp={difficulty:'Beginner',type:'Grass',sets:['base1'],seed:17};
test('canonical immutable schema, rejects unknown fields and invalid constraints',()=>{
 const input={allowedSets:['sv1','base1','sv1'],maxTrainers:5};const r=R.normalize(input);assert.deepEqual(r.allowedSets,['base1','sv1']);assert.ok(Object.isFrozen(r)&&Object.isFrozen(r.allowedSets));assert.equal(input.allowedSets.length,3);
 for(const bad of [null,[],{schema:2},{maxTrainer:5},{allowedSets:[]},{pokemonTypes:['Bogus']},{pokemonStages:[]},{bannedMechanics:['nonsense']},{bannedCardIds:['invalid']},{maxHP:'100'},{minHP:120,maxHP:100},{minTrainers:30},{maxPokemon:0},{maxPokemon:10,maxTrainers:10,maxSpecialEnergy:5}])assert.throws(()=>R.normalize(bad));
});
test('strict print-set and all printed type checks, plus HP and stage',()=>{
 const r=R.normalize({allowedSets:['base1'],pokemonTypes:['Grass'],maxHP:100,pokemonStages:['Basic']});assert.deepEqual(R.cardIssues(C.cardById('base1-44'),r),[]);
 assert.ok(R.cardIssues(C.cardById('base1-4'),r).length>=3);assert.ok(R.cardIssues(C.cardById('ex4-1'),R.normalize({pokemonTypes:['Grass']})).length);assert.deepEqual(R.cardIssues(C.cardById('ex4-1'),R.normalize({pokemonTypes:['Grass','Darkness']})),[]);
 assert.deepEqual(R.cardIssues(C.cardById('base1-91'),r),[]);assert.ok(R.cardIssues(C.cardById('LAB-SUBSTITUTE'),r).length);
});
test('known Rule Box families and multi-Prize restriction cover modern and legacy prints',()=>{
 for(const id of ['sv1-245','ex1-96','bw4-5','swsh10-27','swshp-SWSH139'])assert.ok(R.mechanics(C.cardById(id)).includes('Rule Box'),id);
 assert.ok(R.cardIssues(C.cardById('sv1-245'),R.normalize({maxPrizeValue:1})).length);assert.deepEqual(R.mechanics(C.cardById('base1-58')),[]);
});
test('core legality still enforced and copy-slot counts reported separately',()=>{
 const deck=C.CLASSIC30_LOANER_DECK.slice();assert.ok(C.validateDeck(deck).ok);assert.ok(R.validate(deck,{}).ok);
 const result=R.validate(deck,{maxPokemon:5,maxTrainers:1,bannedCardIds:[deck[0]]});assert.equal(result.ok,false);assert.ok(result.violations.some(v=>v.code==='COMPOSITION_LIMIT'));assert.ok(result.violations.some(v=>v.code==='CARD_RESTRICTION'));assert.equal(Object.values(result.counts).reduce((a,b)=>a+b),30);
 assert.equal(R.validate(Array(30).fill('base1-58'),{}).ok,false);assert.equal(R.validate([],{}).ok,false);
});
test('available inventory filters retain quantities and identify impossible capacity',()=>{
 const filtered=R.filterRows(rows,rules);assert.ok(filtered.length<rows.length);assert.ok(filtered.every(r=>r.quantity===4&&!R.cardIssues(C.cardById(r.gameplayId),R.normalize(rules)).length));
 assert.ok(R.poolIssues([],rules).length);assert.ok(R.poolIssues([{gameplayId:'base1-58',quantity:4}],{}).length);assert.deepEqual(R.poolIssues(rows,rules),[]);
});
test('player generator applies shared restrictions and preserves owned quantities',()=>{
 const r=B.buildDeck(rows,{...opts,ruleset:rules});assert.ok(r.ok,r.errors?.join('; '));assert.ok(R.validate(r.cards,rules).ok);assert.ok(C.validateDeck(r.cards).ok);assert.ok(r.cards.every(id=>r.cards.filter(x=>x===id).length<=4));assert.deepEqual(r.ruleset,R.normalize(rules));
 const invalid=B.buildDeck(rows,{...opts,ruleset:{maxTrainer:5}});assert.equal(invalid.ok,false);
 const constrained=B.buildDeck(rows,{...opts,ruleset:{...rules,maxTrainers:5}});assert.ok(constrained.ok,constrained.errors?.join('; '));assert.ok(R.validate(constrained.cards,{...rules,maxTrainers:5}).ok);
});
test('CPU generator applies identical restriction validation, keeps tier and rejects malformed inputs',()=>{
 const r=O.generate({...opp,ruleset:rules});assert.ok(r.ok,r.error);assert.ok(R.validate(r.cards,rules).ok);assert.ok(O.deckMatchesDifficulty(r.cards,'Beginner'));assert.deepEqual(r.ruleset,R.normalize(rules));
 assert.equal(O.generate({...opp,ruleset:{maxHP:1}}).ok,false);assert.equal(O.generate({...opp,ruleset:{typo:true}}).ok,false);
});
test('unrestricted paths remain equivalent to explicit empty rules on fixture and browser load order is correct',()=>{
 const a=B.buildDeck(rows,opts),b=B.buildDeck(rows,{...opts,ruleset:{}});assert.ok(a.ok&&b.ok);assert.deepEqual(a.cards,b.cards);assert.deepEqual(a.energyTypes,b.energyTypes);
 const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');assert.ok(html.indexOf('src="tcg-classic-battle-data.js"')<html.indexOf('src="tcg-classic-rulesets.js"'));assert.ok(html.indexOf('src="tcg-classic-rulesets.js"')<html.indexOf('src="tcg-classic-deck-builder.js"'));
});
