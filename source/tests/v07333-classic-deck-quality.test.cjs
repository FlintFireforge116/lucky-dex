'use strict';
// v0.69.333: permanent cross-era Classic deckbuilding quality gate.
const {test}=require('node:test'), assert=require('node:assert/strict');
const classic=require('../app/src/main/assets/tcg-classic-battle-data.js');
const decks=require('../app/src/main/assets/tcg-classic-decks.js');
const builder=require('../app/src/main/assets/tcg-classic-deck-builder.js');
const synergy=require('../app/src/main/assets/tcg-deck-synergy.js');

// These sets use checked-in stubs until their Gradle generator runs. This early
// deck-quality gate executes BEFORE those generators, so audit their full cards
// in each set's post-generation audit instead. Keep this list in sync with newly pinned expansions (including SM5).
const emptyLocalCatalogues=new Set(['bw11','xy1','xy2','xy3','xy4','xy5','xy6','xy7','xy8','xy9','xy10','sm2','sm5','sm6']);
// DET1 and the three prerequisite SWSH promo prints are deliberately mixed-only.
// Each has a separate mixed-set audit below; never skip a complete expansion here.
const mixedOnlyCatalogues=new Set(['det1','swshp','sv6']);
// Complete promotional collections can still lack the evolutionary lines or
// Trainer support needed to stand alone. Audit them in mixed pools instead.
// BW, XY and SM remain mixed-only even when their print catalogues are complete.
const completeMixedOnlyFixtures=[['pop1','pop1-14','Water'],['pop2','pop2-14','Water'],['pop3','pop3-6','Water'],['pop4','pop4-11','Water'],['pop5','pop5-1','Fire'],['pop6','pop6-3','Water'],['pop7','pop7-14','Lightning'],['pop8','pop8-12','Fire'],['pop9','pop9-13','Fire'],['ru1','ru1-4','Fire'],['clv','clv-3','Grass'],['clc','clc-3','Fire'],['clb','clb-3','Water'],['fut20','fut20-3','Grass'],['tot2023','tot2023-swsh11-16','Grass'],['tot2024','tot2024-sv6-12','Grass'],['tot2022','tot2022-swsh8-16','Grass'],['mep','mep-37','Grass'],['svp','svp-1','Grass'],['bwp','bwp-BW01','Grass'],['smp','smp-SM01','Grass'],['xyp','xyp-XY01','Grass'],['hgssp','hgssp-HGSS03','Lightning'],['dpp','dpp-DP01','Grass'],['np','np-3','Grass'],['basep','basep-1','Lightning'],['me55c','me55c-58','Lightning'],['mcd11','mcd11-1','Grass'],['mcd12','mcd12-2','Grass'],['mcd14','mcd14-2','Grass'],['mcd15','mcd15-1','Grass'],['mcd16','mcd16-1','Fire'],['mcd17','mcd17-1','Grass'],['mcd18','mcd18-1','Fire'],['mcd19','mcd19-1','Grass'],['mcd21','mcd21-1','Grass'],['mcd22','mcd22-1','Grass'],['mcd23','mcd23-1','Grass'],['mcd24','mcd24-2','Lightning']].filter(([id])=>builder.SET_IDS.includes(id)&&classic.SETS.find(s=>s.id===id)?.complete===true);
for(const [id] of completeMixedOnlyFixtures)mixedOnlyCatalogues.add(id);
// Shrouded Fable is mixed-only until its catalogue is complete. Once complete,
// it automatically joins the standalone deck-quality gate above.
const shroudedFable=require('../app/src/main/assets/tcg-classic-shrouded-fable.js');
if(!shroudedFable.SET.complete)mixedOnlyCatalogues.add('sv6pt5');
if(!require('../app/src/main/assets/tcg-classic-stellar-crown.js').SET.complete)mixedOnlyCatalogues.add('sv7');
if(!require('../app/src/main/assets/tcg-classic-surging-sparks.js').SET.complete)mixedOnlyCatalogues.add('sv8');
// Prismatic Evolutions has its own mixed-set and standalone-rejection gate until completion.
if(!require('../app/src/main/assets/tcg-classic-prismatic-evolutions.js').SET.complete)mixedOnlyCatalogues.add('sv8pt5');
// Explicitly incomplete registered expansions are mixed-only. Discover them from
// metadata rather than adding a new exception for every staged release. The
// paired test below proves the restriction on both player and CPU surfaces.
const incompleteCatalogues=classic.SETS.filter(s=>s.complete===false&&builder.SET_IDS.includes(s.id));
for(const set of incompleteCatalogues)mixedOnlyCatalogues.add(set.id);
function ownedFor(set){return classic.CARDS.filter(c=>c.setId===set&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));}
function trainerCounts(ids){
 const byName=new Map();
 for(const c of ids.map(classic.cardById).filter(c=>c?.kind==='trainer'))byName.set(c.name,(byName.get(c.name)||0)+1);
 return byName;
}
function assertDeckQuality(result,owned,description){
 assert.equal(result.ok,true,`${description}: ${result.errors?.join('; ')}`);
 assert.equal(result.cards.length,30,`${description}: exactly thirty physical cards`);
 const validation=decks.validateDraft(result.cards,owned,{requireFull:true});
 assert.equal(validation.ok,true,`${description}: ${validation.errors?.join('; ')}`);
 const energy=decks.analyzeDeck(result.cards,result.energyTypes);
 assert.deepEqual(energy.missingEnergyTypes,[],`${description}: no unsupported attack type`);
 const cards=result.cards.map(classic.cardById);
 assert.deepEqual(synergy.report(cards,result.energyTypes,'any').dead,[],`${description}: no known dead-effect Trainers`);
 assert.ok(cards.filter(c=>c?.aceSpec).length<=1,`${description}: one ACE SPEC total`);
 assert.ok(cards.filter(c=>c?.name==='Miracle Energy').length<=1,`${description}: Miracle Energy limited`);
 return trainerCounts(result.cards);
}

test('BREAKpoint generated catalogue is exempt from early local deck gate and audited after generation',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const gradle=fs.readFileSync(path.join(__dirname,'../app/build.gradle'),'utf8');
 assert.ok(emptyLocalCatalogues.has('xy9'));
 assert.match(gradle,/tasks\.register\('generateXY9ForApk'/);
 assert.match(gradle,/tasks\.register\('auditXY9ForApk'/);
 assert.match(gradle,/dependsOn tasks\.named\('generateXY9ForApk'\)/);
});

test('pinned BREAKthrough catalogue is audited after generation, not by the early local-stub deck gate',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const gradle=fs.readFileSync(path.join(__dirname,'../app/build.gradle'),'utf8');
 assert.ok(emptyLocalCatalogues.has('xy8'),'XY8 is a generated catalogue and must be skipped by the early deck gate');
 assert.match(gradle,/tasks\.register\('generateXY8ForApk'/);
 assert.match(gradle,/tasks\.register\('auditXY8ForApk'/);
 assert.match(gradle,/dependsOn tasks\.named\('generateXY8ForApk'\)/,
  'XY8 specific audit must run AFTER the pinned generator');
});

test('Ultra Prism pinned catalogue is quality-gated after generation, not from the early local stub',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const gradle=fs.readFileSync(path.join(__dirname,'../app/build.gradle'),'utf8');
 assert.ok(emptyLocalCatalogues.has('sm5'),'SM5 requires its verified 178-card source before a meaningful deck audit');
 assert.match(gradle,/tasks\.register\('generateSM5ForApk'/);
 assert.match(gradle,/tasks\.register\('auditSM5ForApk'/);
 assert.match(gradle,/dependsOn tasks\.named\('generateSM5ForApk'\)/);
});

test('Forbidden Light generated deck catalogue is tested after its official SHA-pinned source is built',()=>{
 const fs=require('node:fs'),path=require('node:path');
 const gradle=fs.readFileSync(path.join(__dirname,'../app/build.gradle'),'utf8');
 assert.ok(emptyLocalCatalogues.has('sm6'),'SM6 cannot be judged from its pre-generator empty stub');
 assert.match(gradle,/tasks\.register\('generateSM6ForApk'/);
 assert.match(gradle,/tasks\.register\('auditSM6ForApk'/);
 assert.match(gradle,/dependsOn tasks\.named\('generateSM6ForApk'\)/);
});

test('explicitly incomplete registered sets reject standalone decks and stay legal in mixed pools',()=>{
 const cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 for(const set of incompleteCatalogues){
  const local=ownedFor(set.id);
  if(!local.length&&emptyLocalCatalogues.has(set.id))continue; // generated stubs have post-generation gates
  assert.ok(local.length,`${set.id}: incomplete registration must expose playable cards`);
  const focus=local.map(row=>classic.cardById(row.gameplayId)).find(c=>c.kind==='pokemon'&&c.stage==='Basic'&&c.attacks?.length);
  assert.ok(focus,`${set.id}: playable Basic for mixed-pool audit`);
  const type=focus.types[0];
  const companion=classic.SETS.find(s=>s.id!==set.id&&s.complete===true&&builder.SET_IDS.includes(s.id)&&ownedFor(s.id).length>=30);
  assert.ok(companion,`${set.id}: complete mixed-pool companion`);
  const sets=[set.id,companion.id],owned=sets.flatMap(ownedFor);
  for(const [style,randomSeed] of [['competitive',3],['random',24]]){
   const rejected=builder.buildDeck(local,{sets:[set.id],style,randomSeed,types:[type]});
   assert.equal(rejected.ok,false,`${set.id}/${style}: standalone must be rejected until complete`);
   assert.match(rejected.errors.join(' '),/partially implemented|another set/i);
   const result=builder.buildDeck(owned,{sets,style,randomSeed,types:[type],focusCardId:focus.id});
   assertDeckQuality(result,owned,`${set.id}+${companion.id}/${style}`);
   assert.ok(result.cards.includes(focus.id),'mixed deck retains selected print');
   assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)),'mixed deck respects set filter');
  }
  const rejected=cpu.generate({sets:[set.id],type,seed:42});
  assert.equal(rejected.ok,false,`${set.id}: CPU standalone must be rejected`);
  assert.match(rejected.error,/partially implemented|another set/i);
  const mixed=cpu.generate({sets,type,seed:42});
  assertDeckQuality(mixed,owned,`${set.id}+${companion.id}/CPU`);
  assert.ok(mixed.cards.every(id=>sets.includes(classic.cardById(id).setId)),'mixed CPU respects set filter');
 }
});

test('complete mixed-only promotional collections reject solo decks and support legal mixed pools',()=>{
 const cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 for(const [id,focus,type] of completeMixedOnlyFixtures){
  if(id==='svp')assert.equal(classic.SETS.find(s=>s.id===id)?.mixedOnly,true);else assert.equal(classic.SETS.find(s=>s.id===id)?.complete,true,`${id}: complete catalogue`);
  const local=ownedFor(id),sets=[id,'base1'],owned=sets.flatMap(ownedFor);
  assert.ok(local.some(c=>c.gameplayId===focus),`${id}: focus is playable`);
  for(const [style,randomSeed] of [['competitive',3],['random',24]]){
   const solo=builder.buildDeck(local,{sets:[id],style,types:[type],randomSeed});
   assert.equal(solo.ok,false,`${id}/${style}: solo rejected`);
   assert.match(solo.errors.join(' '),/another set/i);
   const mixed=builder.buildDeck(owned,{sets,style,types:[type],focusCardId:focus,randomSeed});
   assertDeckQuality(mixed,owned,`${id}+base1/${style}`);
   assert.ok(mixed.cards.includes(focus),`${id}/${style}: retains selected print`);
   assert.ok(mixed.cards.every(c=>sets.includes(classic.cardById(c).setId)),`${id}/${style}: respects set filter`);
  }
  const solo=cpu.generate({sets:[id],type,seed:42});
  assert.equal(solo.ok,false,`${id}: CPU solo rejected`);
  assert.match(solo.error,/another set/i);
  const mixed=cpu.generate({sets,type,seed:42});
  assertDeckQuality(mixed,owned,`${id}+base1/CPU`);
  assert.ok(mixed.cards.every(c=>sets.includes(classic.cardById(c).setId)),`${id}: CPU respects set filter`);
 }
});

test('all locally populated Classic sets generate legal, Energy-compatible, usable 30-card decks under two styles',()=>{
 let audited=0;
 for(const set of builder.SET_IDS){
  // These pinned-source expansions are separately tested after pinned generation on GitHub;
  // do not make the regression depend on whether they are generated locally.
  if(emptyLocalCatalogues.has(set)||mixedOnlyCatalogues.has(set))continue;
  const owned=ownedFor(set);
  assert.ok(owned.length*4>=30,`${set}: missing cards from a previously populated catalogue`);
  for(const [style,randomSeed] of [['competitive',3],['random',24]]){
   const label=`${set}/${style}`;
   const result=builder.buildDeck(owned,{sets:[set],style,randomSeed});
   const trainers=assertDeckQuality(result,owned,label);
   // Deliberate 4-of packages remain possible for very restricted early-era
   // card pools; don't enforce a blanket cap on Trainer copies.
   if(!['base2','base3','base5','neo2','neo3','ex2','ex12','ex13','bw5'].includes(set)){
    const fourOf=[...trainers].filter(([,count])=>count>=4);
    assert.ok(fourOf.length<3,`${label}: excessive unrelated 4-copy Trainer packages ${JSON.stringify(fourOf)}`);
   }
   audited++;
  }
 }
 assert.equal(audited,2*builder.SET_IDS.filter(set=>!emptyLocalCatalogues.has(set)&&!mixedOnlyCatalogues.has(set)).length,
   'audit two independent choices from each currently populated Classic set ID');
 assert.ok(audited>=118,'do not silently lose previously audited Classic sets');
});

test('Detective Pikachu mixed-set owned decks and CPU remain legal in both styles',()=>{
 const sets=['det1','sm9'],owned=sets.flatMap(ownedFor),cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 assert.ok(ownedFor('det1').length>=16);assert.ok(ownedFor('sm9').length>=94);
 for(const [style,randomSeed] of [['competitive',3],['random',24]]){
  const result=builder.buildDeck(owned,{sets,style,randomSeed,types:['Fire'],focusCardId:'det1-4'});
  assertDeckQuality(result,owned,'det1+sm9/'+style);assert.ok(result.cards.includes('det1-4'),'retains the selected Detective Pikachu card');
  assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
 }
 const result=cpu.generate({sets,type:'Fire',seed:42});assert.ok(result.ok,result.error);assert.ok(classic.validateDeck(result.cards).ok);assert.deepEqual(decks.analyzeDeck(result.cards,result.energyTypes).missingEnergyTypes,[]);
 assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
});
test('partial SWSH promos retain exact prerequisites, reject standalone drafts, and build legal mixed Gallery decks',()=>{
 const sets=['swsh12pt5gg','swshp'],promo=ownedFor('swshp'),owned=sets.flatMap(ownedFor),cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 for(const id of ['swshp-SWSH223','swshp-SWSH229','swshp-SWSH266'])assert.ok(promo.some(c=>c.gameplayId===id),id);
 assert.equal(promo.length,classic.SETS.find(s=>s.id==='swshp').cardCount,'all enabled promos visible to builder');
 for(const style of ['competitive','random']){
  assert.equal(builder.buildDeck(promo,{sets:['swshp'],style,types:['Psychic'],randomSeed:3}).ok,false);
  for(const [suffix,parents] of [['GG44',['swshp-SWSH223','swshp-SWSH229']],['GG45',['swshp-SWSH266']],['GG46',['swshp-SWSH266']]]){
   const focus='swsh12pt5gg-'+suffix,label=focus+'/'+style;
   const result=builder.buildDeck(owned,{sets,style,types:['Psychic'],focusCardId:focus,randomSeed:3});
   assertDeckQuality(result,owned,label);assert.ok(result.cards.includes(focus),label+' keeps the chosen evolution');
   assert.ok(result.cards.some(id=>parents.includes(id)),label+' retains a legal Basic prerequisite');
   assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)),label+' stays within selected sets');
  }
 }
 assert.equal(cpu.generate({sets:['swshp'],type:'Psychic',seed:42}).ok,false);
 // The three Gallery evolution prerequisites are two-Prize Pokémon V.
 // Beginner and Intermediate must exclude them. Exercise the V evolution
 // path explicitly with an upper-tier opponent.
 for(const difficulty of ['Beginner','Intermediate','Advanced','Expert']){
  const result=cpu.generate({sets,type:'Psychic',seed:42,difficulty});
  assertDeckQuality(result,owned,'mixed Gallery/promo CPU/'+difficulty);
  assert.equal(result.deckDifficulty,difficulty);
  assert.ok(cpu.deckMatchesDifficulty(result.cards,difficulty));
  assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
  if(['Beginner','Intermediate'].includes(difficulty))assert.ok(!result.cards.some(id=>id.startsWith('swshp-')&&classic.prizeValue(classic.cardById(id))>1));
  if(['Advanced','Expert'].includes(difficulty)){
   assert.ok(result.cards.some(id=>id.startsWith('swshp-')),difficulty+' exercises the mixed promo pool');
   // The expanded promo pool gives the CPU other legal evolution families.
   // Require Gallery evolutions to remain reachable across fixed seeds,
   // while checking the legality of every generated candidate.
   const galleryIds=['swsh12pt5gg-GG44','swsh12pt5gg-GG45','swsh12pt5gg-GG46'];
   const candidates=[result,...[2,3,4].map(seed=>cpu.generate({sets,type:'Psychic',seed,difficulty}))];
   for(const candidate of candidates){
    assertDeckQuality(candidate,owned,'mixed Gallery/promo CPU/'+difficulty+'/alternate seed');
    assert.ok(cpu.deckMatchesDifficulty(candidate.cards,difficulty));
    assert.ok(candidate.cards.every(id=>sets.includes(classic.cardById(id).setId)));
   }
   assert.ok(candidates.some(candidate=>candidate.cards.some(id=>galleryIds.includes(id))),difficulty+' exercises a Gallery evolution across fixed seeds');
  }
 }

});
test('Shrouded Fable partial catalogue rejects standalone generation and supports legal mixed decks',()=>{
 const sets=['sv6','sv6pt5'],partial=ownedFor('sv6pt5'),owned=sets.flatMap(ownedFor),cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 assert.ok(partial.length>0,'do not silently lose Shrouded Fable');
 for(const [style,randomSeed] of [['competitive',3],['random',24]]){
  if(!shroudedFable.SET.complete){
   const solo=builder.buildDeck(partial,{sets:['sv6pt5'],style,types:['Grass'],randomSeed});
   assert.equal(solo.ok,false);assert.match(solo.errors.join('; '),/partially implemented/);
  }
  const focus='sv6pt5-3',label='sv6+sv6pt5/'+style;
  const result=builder.buildDeck(owned,{sets,style,types:['Grass'],focusCardId:focus,randomSeed});
  assertDeckQuality(result,owned,label);assert.ok(result.cards.includes(focus),label+' retains chosen Shrouded Fable card');
  assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)),label+' stays within selected sets');
 }
 if(!shroudedFable.SET.complete){const solo=cpu.generate({sets:['sv6pt5'],type:'Grass',seed:42});assert.equal(solo.ok,false);assert.match(solo.error,/partially implemented/);}
 const result=cpu.generate({sets,type:'Grass',seed:42});assertDeckQuality(result,owned,'mixed Shrouded Fable CPU');
 assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
});
test('modern and dense historical sets diversify Trainers while retaining functional combos',()=>{
 for(const set of ['gym2','neo4','ecard3','dp5','hgss2','bw4']){
  const owned=ownedFor(set),result=builder.buildDeck(owned,{sets:[set],style:'competitive',randomSeed:3});
  const trainers=assertDeckQuality(result,owned,set);
  const cards=[...trainers.values()];
  assert.ok(cards.filter(count=>count===4).length<=1,`${set}: no repeated four-copy generic Trainer shells`);
  assert.ok(trainers.size>=5,`${set}: varied support roles expected`);
 }
});

test('Dragon Frontiers Bench-only Stage 2 ex supporters need not add irrelevant attack Energy types',()=>{
 const owned=ownedFor('ex15'),result=builder.buildDeck(owned,{sets:['ex15'],style:'random',randomSeed:24});
 assertDeckQuality(result,owned,'Dragon Frontiers');
 assert.ok(result.energyTypes.length<=2,'do not add third and fourth Basic Energy solely to attack from utility Bench');
});

test('automatic Trainer ownership restriction does not strip intentionally selected legal copies',()=>{
 const owned=ownedFor('base1');
 const result=builder.buildDeck(owned,{sets:['base1'],style:'competitive',randomSeed:3,cards:['base1-91','base1-91','base1-91','base1-91']});
 assertDeckQuality(result,owned,'retained user selection');
 assert.equal(result.cards.filter(id=>id==='base1-91').length,4,'existing legal four-copy preference is preserved');
});

test('mixed-era collections remain coherent instead of mixing irrelevant support',()=>{
 const eras=[
  ['base1','base2','base3'], ['gym1','gym2'],
  ['neo1','neo2','neo3','neo4'],['ex11','ex12','ex13','ex14','ex15'],
  ['dp5','dp6','dp7'],['pl1','pl2','pl3','pl4'],
  ['hgss1','hgss2','hgss3','hgss4'],['bw3','bw4','bw5'],
  ['bw6','bw7','bw8'],['bw8','bw9','bw10']
 ];
 for(const sets of eras){
  const owned=classic.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
  assertDeckQuality(builder.buildDeck(owned,{sets,style:'competitive',randomSeed:7}),owned,sets.join('+'));
 }
});

test('CPU uses the same improved shared builder and keeps valid single-/mixed-era teams',()=>{
 const cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 for(const [sets,type] of [
  [['gym2'],'Psychic'],[['neo4'],'Fire'],[['ex15'],'Grass'],
  [['dp5'],'Psychic'],[['hgss2'],'Water'],[['bw3'],'Fire'],
  [['bw10'],'Water'],[['gym1','gym2'],'Psychic']
 ]){
  const label=sets.join('+')+'/'+type;
  const result=cpu.generate({sets,type,seed:42});
  assert.equal(result.ok,true,`${label}: ${result.error||''}`);
  assert.equal(classic.validateDeck(result.cards).ok,true,`${label}: legal CPU deck`);
  assert.deepEqual(decks.analyzeDeck(result.cards,result.energyTypes).missingEnergyTypes,[],`${label}: legal CPU Energy`);
  assert.deepEqual(synergy.report(result.cards.map(classic.cardById),result.energyTypes,'any').dead,[],`${label}: no known dead Trainers`);
 }
});

// Completed 151 must support both standalone and mixed decks.
test('151 complete catalogue supports standalone and mixed decks',()=>{
 const sets=['sv3pt5','sv3'],owned=sets.flatMap(ownedFor),cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 assert.ok(!mixedOnlyCatalogues.has('sv3pt5'));
 for(const [style,randomSeed] of [['competitive',3],['random',24]]){
  assertDeckQuality(builder.buildDeck(ownedFor('sv3pt5'),{sets:['sv3pt5'],style,randomSeed}),ownedFor('sv3pt5'),'151/'+style);
  const result=builder.buildDeck(owned,{sets,style,randomSeed,types:['Fire'],focusCardId:'sv3pt5-6'});
  assertDeckQuality(result,owned,'151+Obsidian Flames/'+style);
  assert.ok(result.cards.includes('sv3pt5-6'),'retains the selected 151 Charizard ex');
  assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
 }
 assert.ok(cpu.generate({sets:['sv3pt5'],type:'Fire',seed:3}).ok);
 const result=cpu.generate({sets,type:'Fire',seed:42});
 assert.ok(result.ok,result.error);assert.ok(classic.validateDeck(result.cards).ok);
 assert.deepEqual(decks.analyzeDeck(result.cards,result.energyTypes).missingEnergyTypes,[]);
 assert.ok(result.cards.every(id=>sets.includes(classic.cardById(id).setId)));
});

// 0.69.931: playing a Fossil AS a Basic Colorless Pokémon is not a
// Colorless roster requirement. The actual matching evolution line must
// remain intact; a symmetric Fossil search requires a friendly target.
test('Pitch Black Fossil roots do not require Colorless attackers and Quarry requires a physical Antique Item',()=>{
 const armor=classic.cardById('me5-72'),skull=classic.cardById('me5-73'),quarry=classic.cardById('me5-76');
 for(const [root,mid,top,zone] of [[armor,'me5-61','me5-62','Metal'],[skull,'me5-44','me5-45','Fighting']]){
  const mons=[classic.cardById(mid),classic.cardById(top)];
  const ctx=synergy.context([root,...mons],[zone]);
  assert.ok(!ctx.types.has('Colorless'));
  assert.ok(!synergy.metadata(root).energyTypes.includes('Colorless'));
  assert.ok(Number.isFinite(synergy.trainerScore(root,ctx)));
  assert.ok(Number.isFinite(synergy.trainerScore(quarry,ctx)));
  assert.equal(synergy.trainerScore(quarry,synergy.context(mons,[zone])),-Infinity);
 }
 const historical=classic.cardById('me3-68');
 assert.ok(Number.isFinite(synergy.trainerScore(quarry,synergy.context([historical],['Fighting']))));
 assert.equal(synergy.trainerScore(quarry,synergy.context([classic.cardById('base3-62')],['Fighting'])),-Infinity);
 const owned=ownedFor('me5');
 for(const [style,randomSeed] of [['competitive',3],['random',24]]){
  const result=builder.buildDeck(owned,{sets:['me5'],style,randomSeed});
  assertDeckQuality(result,owned,'Pitch Black fossil fix/'+style);
  const cards=result.cards.map(classic.cardById);
  if(cards.some(c=>c.id===quarry.id))assert.ok(cards.some(c=>c.effect?.type==='playFossil'&&c.name.includes('Antique')));
  for(const root of [armor,skull])if(cards.some(c=>c.id===root.id))assert.ok(cards.some(c=>c.evolvesFrom===root.name));
 }
 const cpu=require('../app/src/main/assets/tcg-classic-opponents.js');
 for(const [root,type] of [[armor,'Metal'],[skull,'Fighting']]){
  for(const style of ['competitive','random']){
   const focused=builder.buildDeck(owned,{sets:['me5'],types:[type],style,randomSeed:3,focusCardId:root.id});
   assertDeckQuality(focused,owned,root.name+'/'+style);
   assert.ok(focused.cards.includes(root.id));
   assert.ok(focused.cards.some(id=>classic.cardById(id).evolvesFrom===root.name));
  }
  for(const difficulty of ['Beginner','Intermediate','Advanced','Expert']){
   const generated=cpu.generate({sets:['me5'],type,seed:23,difficulty});
   assertDeckQuality(generated,owned,root.name+'/CPU/'+difficulty);
  }
 }
});
