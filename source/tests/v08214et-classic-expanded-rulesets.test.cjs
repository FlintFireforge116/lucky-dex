'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data'),R=require('../app/src/main/assets/tcg-classic-rulesets'),B=require('../app/src/main/assets/tcg-classic-deck-builder'),O=require('../app/src/main/assets/tcg-classic-opponents');
const find=(name,set)=>C.CARDS.find(c=>c.name===name&&(!set||c.setId===set)&&c.deckEligible);
const rows=C.CARDS.filter(c=>c.setId==='base1'&&c.deckEligible&&c.battleEnabled).map(c=>({gameplayId:c.id,quantity:4}));
const rules={allowedEras:['Base'],allowedSets:['base1'],pokemonGenerations:[1],allowedRarities:['Common','Uncommon'],pokemonTypes:['Grass','Colorless'],allowedEnergyTypes:['Grass'],maxSpecialEnergy:0};
test('expanded schema normalizes and rejects invalid or empty lists',()=>{
 const r=R.normalize({...rules,pokemonGenerations:[3,1,3]});assert.deepEqual(r.pokemonGenerations,[1,3]);assert.ok(Object.isFrozen(r.pokemonGenerations));
 for(const bad of [{allowedEras:[]},{allowedEras:['Bad']},{allowedRarities:[]},{allowedRarities:['common']},{allowedEnergyTypes:['Colorless']},{allowedEnergyTypes:['Dragon']},{allowedEnergyTypes:[]},{pokemonGenerations:[]},{pokemonGenerations:['1']},{pokemonGenerations:[10]}])assert.throws(()=>R.normalize(bad));
});
test('series and species generation are independent; all component species must qualify',()=>{
 assert.deepEqual(R.pokemonGenerations(find('Swampert')), [3]);assert.deepEqual(R.pokemonGenerations(find('Alolan Vulpix')), [1]);
 const tag=C.cardById('sm9-1');assert.deepEqual(R.pokemonGenerations(tag).sort(),[1,2]);assert.ok(R.cardIssues(tag,R.normalize({pokemonGenerations:[1]})).some(s=>s.includes('generation')));assert.ok(!R.cardIssues(tag,R.normalize({pokemonGenerations:[1,2]})).some(s=>s.includes('generation')));
 const c=C.cardById('base1-44');assert.ok(R.cardIssues(c,R.normalize({allowedEras:['XY'],pokemonGenerations:[1]})).some(s=>s.includes('era')));
 assert.equal(R.pokemonGenerations({kind:'pokemon',name:'Unknown imaginary species'}),null);
 assert.ok(R.cardIssues({...c,name:'Unknown imaginary species'},R.normalize({pokemonGenerations:[1]})).some(s=>s.includes('unknown')));
});
test('rarity applies to every physical card, including legacy Base Set trainers and energy',()=>{
 for(const [id,rarity] of [['base1-1','Rare Holo'],['base1-70','Rare'],['base1-88','Uncommon'],['base1-90','Uncommon'],['base1-91','Common'],['base1-96','Uncommon'],['base2-64','Common']])assert.equal(R.printedRarity(C.cardById(id)),rarity,id);
 assert.ok(R.cardIssues(C.cardById('base1-70'),R.normalize({allowedRarities:['Common']})).some(s=>s.includes('rarity')));
 assert.ok(R.cardIssues({...C.cardById('base1-91'),setId:'unknown',rarity:undefined},R.normalize({allowedRarities:['Common']})).some(s=>s.includes('unknown')));
});
test('Energy Zone requires explicit legal types, independent of card printed types',()=>{
 const deck=C.CLASSIC30_LOANER_DECK,r={allowedEnergyTypes:['Grass','Water']};
 for(const zone of [undefined,[],['Fire'],['Grass','Fire'],['Grass','Grass'],['Colorless']])assert.ok(R.validate(deck,r,zone).violations.some(v=>v.code==='ENERGY_ZONE_RESTRICTION'));
 assert.ok(R.validate(deck,r,['Grass','Water']).ok);assert.ok(R.validate(deck,{}).ok);
});
test('both player styles and CPU honor combined restrictions',()=>{
 for(const style of ['random','competitive']){const d=B.buildDeck(rows,{style,types:['Grass'],sets:['base1'],randomSeed:17,ruleset:rules});assert.ok(d.ok,d.errors?.join('; '));assert.ok(R.validate(d.cards,rules,d.energyTypes).ok);}
 for(const difficulty of ['Beginner','Intermediate','Advanced','Expert']){const d=O.generate({difficulty,type:'Grass',sets:['base1'],seed:17,ruleset:rules});assert.ok(d.ok,d.error);assert.ok(R.validate(d.cards,rules,d.energyTypes).ok);assert.ok(O.deckMatchesDifficulty(d.cards,difficulty));}
});
test('incompatible zones and unknown pools fail closed',()=>{
 const bad={...rules,allowedEnergyTypes:['Water']};const d=B.buildDeck(rows,{style:'random',types:['Grass'],sets:['base1'],randomSeed:17,ruleset:bad});assert.equal(d.ok,false);
 assert.equal(O.generate({difficulty:'Beginner',type:'Grass',sets:['base1'],seed:17,ruleset:{...rules,pokemonGenerations:[9]}}).ok,false);
});
test('existing drafts cannot silently lose cards under new non-composition restrictions',()=>{
 const d=B.buildDeck(rows,{style:'random',types:['Grass'],sets:['base1'],randomSeed:17,cards:['base1-70'],ruleset:{allowedRarities:['Common','Uncommon']}});assert.equal(d.ok,false);assert.ok(d.errors.some(s=>s.includes('draft')));
});
test('automatic generation without selected type uses a permitted Energy Zone',()=>{
 const d=B.buildDeck(rows,{style:'random',sets:['base1'],randomSeed:17,ruleset:rules});assert.ok(d.ok,d.errors?.join('; '));assert.ok(R.validate(d.cards,rules,d.energyTypes).ok);
});
