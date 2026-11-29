'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),D=require('../app/src/main/assets/tcg-classic-decks.js');
const inv=(sets,pokemon)=>C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&(c.kind!=='pokemon'||!pokemon||pokemon.includes(c.id))).map(c=>({gameplayId:c.id,quantity:4}));
function legal(rows,options){const r=B.buildDeck(rows,options);assert.ok(r.ok,r.errors?.join('; '));assert.ok(D.validateDraft(r.cards,rows,{requireFull:true}).ok);return r;}
const sets=['sv8','sv4','sv3pt5','sv5','base5','base1'];
test('non-anchor Meowstic reserves Toy atomically, and missing Toy cannot strand Espurr',()=>{
 const rows=inv(sets,['sv8-78','sv8-84','sv8-85','sv8-79','sv8-80']);const opts={focusCardId:'sv8-78',sets,style:'competitive'};
 const yes=legal(rows,opts);assert.ok(yes.cards.includes('sv8-85'));assert.ok(yes.cards.includes('sv8-84'));assert.ok(yes.cards.includes('sv8-166'));assert.deepEqual(yes.plan.namedDependencies.find(x=>x.cardId==='sv8-85'),{cardId:'sv8-85',name:'Chill Teaser Toy',ids:['sv8-166']});
 const no=legal(rows.filter(r=>r.gameplayId!=='sv8-166'),opts);assert.ok(!no.cards.includes('sv8-85'));assert.ok(!no.cards.includes('sv8-84'));assert.ok(no.cards.includes('sv8-78'));
});
test('exact lake trio requirements cannot be satisfied by unrelated Psychic Pokemon',()=>{
 const rows=inv(sets),opts={focusCardId:'sv8-79',sets,style:'competitive'};const yes=legal(rows,opts);assert.ok(yes.cards.includes('sv8-78')&&yes.cards.includes('sv8-80'));
 const no=B.buildDeck(rows.filter(r=>C.cardById(r.gameplayId).name!=='Azelf'),opts);assert.equal(no.ok,false);assert.match(no.errors.join(' '),/Azelf/);
});
test('cross-era physical Special Energy metadata distinguishes unrestricted from restricted candidates',()=>{
 const mon=C.cardById('sv3pt5-40');for(const name of ['Full Heal Energy','Potion Energy','Draw Energy','Mist Energy','Enriching Energy']){const e=C.CARDS.find(c=>c.battleEnabled&&c.name===name);assert.ok(Number.isFinite(S.generalSpecialEnergyScore(e,mon)),name);}
 for(const name of ['Single Strike Energy','Rapid Strike Energy','Fusion Strike Energy','Boost Energy','Holon Energy GL','Strong Energy']){const e=C.CARDS.find(c=>c.battleEnabled&&c.name===name);assert.equal(S.generalSpecialEnergyScore(e,mon),-Infinity,name);}
});
test('151 Wigglytuff can discover Team Rocket era unrestricted physical Energy',()=>{
 const sets=['sv3pt5','base5'];const rows=inv(sets),r=legal(rows,{sets,focusCardId:'sv3pt5-40'});const physical=r.cards.map(C.cardById).filter(c=>c.specialEnergy);assert.ok(physical.length>=2);assert.ok(physical.every(c=>Number.isFinite(S.generalSpecialEnergyScore(c,C.cardById('sv3pt5-40')))));assert.ok(physical.some(c=>['Potion Energy','Full Heal Energy'].includes(c.name)));
});
test('multi-seed generated decks have no unresolved audited named dependencies',()=>{
 const sets=['sv8','sv4','sv3pt5','sv5','SNAPFLORIO','SNAPFOUNJA'];const rows=inv(sets);
 for(const style of ['competitive','random'])for(const randomSeed of [1,2,3,11]){const r=legal(rows,{sets,style,randomSeed});const names=new Set(r.cards.map(id=>C.cardById(id).name));for(const id of r.cards){const m=S.metadata(C.cardById(id));for(const n of [...m.requiredPartnerNames,...m.requiredTrainerNames])assert.ok(names.has(n),`${id} needs ${n}`);}}
});
