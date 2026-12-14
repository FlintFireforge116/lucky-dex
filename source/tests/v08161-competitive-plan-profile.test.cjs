'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',B=require(A+'tcg-classic-deck-builder'),C=require(A+'tcg-classic-battle-data'),O=require(A+'tcg-deck-optimizer');
const profile=(ids,energy)=>B.competitivePlanProfile(ids.map(C.cardById),energy);
test('same-family spare attackers count as reserves; off-type attacks do not',()=>{
 const one=profile(['base1-47'],['Fighting']),two=profile(['base1-47','base1-47'],['Fighting']),wrong=profile(['base1-47','base1-47'],['Water']);
 assert.equal(one.earlyAttackSlots,1);assert.equal(two.earlyAttackSlots,2);assert.equal(two.components.reserve,8);assert.equal(one.components.reserve,0);assert.equal(wrong.earlyAttackSlots,0);assert.equal(wrong.components.pressure,0);assert.ok(two.score>one.score);
});
test('late Prize gate cannot masquerade as a repeatable early attacker',()=>{
 const p=profile(['sm12-164','sm12-164'],['Psychic','Metal']);assert.equal(p.earlyAttackSlots,0);assert.equal(p.components.reserve,0);assert.equal(p.components.pressure,0);assert.equal(p.components.prizeDurability,0);
});
test('evolution pressure requires a complete in-deck line and correct Energy',()=>{
 assert.equal(profile(['base1-32'],['Psychic']).components.pressure,0);
 assert.ok(profile(['base1-43','base1-32'],['Psychic']).components.pressure>0);
 assert.equal(profile(['base1-43','base1-32'],['Water']).components.pressure,0);
});
test('typed Trainer setup score requires a matching target in the candidate',()=>{
 const valid=profile(['base1-69','sm8-234'],['Grass']),invalid=profile(['base1-43','sm8-234'],['Psychic']);
 assert.ok(valid.setup.basic>0);assert.equal(invalid.setup.basic,0);assert.ok(valid.components.setup>invalid.components.setup);
});
test('Classic Competitive bonus is bounded and does not change legacy, Random or Pocket assessments',()=>{
 const candidate={cards:['base1-47','base1-47','base1-91'],energyTypes:['Fighting']};
 const old=O.evaluate(candidate,'any','classic'),random=O.evaluate(candidate,'any','classic','random'),comp=O.evaluate(candidate,'any','classic','competitive');
 assert.deepEqual(random,old);assert.equal(comp.score,old.score+comp.strategic.score);assert.ok(comp.strategic.score<=85);assert.equal(comp.strategic.approximate,true);
 const pocket={cards:['A1-001','A1-027'],energyTypes:['Grass']};assert.deepEqual(O.evaluate(pocket,'any','pocket','competitive'),O.evaluate(pocket,'any','pocket'));
});
test('candidate comparison uses the strategic assessment only for Classic Competitive',async()=>{
 const candidate={ok:true,cards:['base1-47','base1-47','base1-91'],energyTypes:['Fighting'],archetypeKey:'diglett'};
 for(const style of ['competitive','random']){const result=await O.optimise({format:'classic',options:{style},maxCandidates:1,build:()=>candidate});assert.equal(!!result.assessment.strategic,style==='competitive');assert.equal(result.ranking,result.assessment.score);}
});

// 1214hh: compare real printed attacks, not rarity or speculative effects.
const matchup=(ids,types)=>O.competitiveMatchupProfile(ids.map(C.cardById),types);
const twice=ids=>[...ids,...ids];
const oldFeraligatr=['sm35-18','sm35-19','sm35-20'];
const newFeraligatr=['swsh8-55','swsh8-56','swsh8-57'];
test('high-HP targets distinguish stronger ordinary attacks and setup burden',()=>{
 const a=matchup(twice(oldFeraligatr),['Water']),b=matchup(twice(newFeraligatr),['Water']);
 assert.equal(a.best.damage,130);assert.equal(a.best.setupTurns,4);assert.equal(a.best.knockouts.find(k=>k.hp===280).attackTurns,3);
 assert.equal(b.best.damage,140);assert.equal(b.best.setupTurns,3);assert.equal(b.best.knockouts.find(k=>k.hp===280).attackTurns,2);assert.ok(b.score>a.score);
 assert.ok(matchup(oldFeraligatr,['Water']).score<a.score);assert.equal(a.best.prizes,1);
});
test('incomplete evolution and off-type damage never become an available route',()=>{
 assert.equal(matchup(['sm35-20'],['Water']).best,null);
 assert.equal(matchup(['swsh8-157'],['Darkness']).best,null);
 assert.equal(matchup(twice(oldFeraligatr),['Fire']).best,null);
});
test('Gengar VMAX lock and Mega Darkrai conditional damage remain conservative',()=>{
 const g=matchup(twice(['swsh8-156','swsh8-157']),['Darkness']).best;
 assert.equal(g.cardId,'swsh8-157');assert.equal(g.repeatTurns,2);assert.equal(g.knockouts.find(k=>k.hp===320).attackTurns,3);assert.equal(g.prizes,3);
 const d=matchup(['me5-48','me5-48'],['Darkness']).best;
 assert.equal(d.damage,110);assert.equal(d.attack,'Dusk Raid');assert.equal(d.knockouts.find(k=>k.hp===280).attackTurns,3);
 assert.equal(matchup(['sm12-164'],['Psychic','Metal']).best,null);
});
test('full competitive comparison adds matchup evidence; themes, Random and Pocket are unchanged',()=>{
 const cards=[...twice(oldFeraligatr),...Array(24).fill('base1-91')],candidate={cards,energyTypes:['Water']};
 const x=O.evaluate(candidate,'any','classic','competitive'),r=O.evaluate(candidate,'any','classic','random');
 assert.equal(x.score,r.score+x.strategic.score+x.matchup.score);assert.ok(x.matchup.score>0);assert.equal(r.matchup,undefined);
 assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
 assert.equal(O.evaluate(candidate,'any','pocket','competitive').matchup,undefined);
});
test('Classic competitive comparison always selects the best evaluated full plan across seeds',async()=>{
 const filler=Array(24).fill('base1-91');
 const a={ok:true,cards:[...twice(oldFeraligatr),...filler],energyTypes:['Water'],archetypeKey:'old'},b={ok:true,cards:[...twice(newFeraligatr),...filler],energyTypes:['Water'],archetypeKey:'new'};
 const scores=[a,b].map(c=>O.evaluate(c,'any','classic','competitive').score);assert.notEqual(scores[0],scores[1]);
 for(const seed of [1,2,3,4]){let i=0;const r=await O.optimise({format:'classic',options:{style:'competitive'},maxCandidates:2,seed,build:()=>[a,b][i++]});assert.equal(r.ranking,Math.max(...scores));assert.equal(r.rankedCandidates,2);}
});
test('real Water comparison keeps owned and set restrictions while ranking full legal decks',async()=>{
 const D=require(A+'tcg-classic-decks'),sets=['base1','sm35','swsh8','me5'];
 const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
 const candidates=[];const options={style:'competitive',types:['Water'],sets};
 const result=await O.buildClassic({rows,options,seed:13,maxCandidates:4,fixedCandidates:true,build:(r,o)=>{
  const x=B.buildDeck(r,o);assert.ok(x.ok,x.errors?.join('; '));assert.equal(x.cards.length,30);
  assert.ok(D.validateDraft(x.cards,rows,{requireFull:true}).ok);assert.ok(C.validateDeck(x.cards).ok);
  assert.ok(x.cards.every(id=>B.allowedInSetPool(C.cardById(id),sets)));assert.ok(x.energyTypes.includes('Water'));
  assert.equal(D.analyzeDeck(x.cards,x.energyTypes).missingEnergyTypes.length,0);
  candidates.push(O.evaluate(x,'any','classic','competitive').score);return x;
 }});
 assert.equal(candidates.length,4);assert.equal(result.ranking,Math.max(...candidates));assert.ok(result.assessment.matchup.best);
});

// 1214hi: choose evidence-backed starting cores before completing a deck.
test('prospective shortlist respects owned copies, evolution roots and exclusions',()=>{
 const cards=[...oldFeraligatr,...newFeraligatr,'me5-15','me5-16'].map(C.cardById).filter(Boolean),candidates=['sm35-20','swsh8-57','me5-16'].map(C.cardById),owned=new Map(cards.map(c=>[c.id,3]));
 const ranked=excluded=>B.competitiveCoreShortlist(candidates,cards,owned,['Water'],new Set(excluded),()=>0);
 const list=ranked([]);assert.ok(list.length>=2);assert.ok(list.find(x=>x.card.id==='swsh8-57').route.score>list.find(x=>x.card.id==='sm35-20').route.score);
 assert.ok(ranked([B.archetypeKey(C.cardById('swsh8-57'))]).every(x=>x.family!=='Totodile'));
 owned.set('swsh8-57',1);assert.equal(ranked([]).find(x=>x.card.id==='swsh8-57').route.copies,1);
 owned.set('swsh8-57',0);assert.ok(!ranked([]).some(x=>x.card.id==='swsh8-57'));
});
test('ranked and completed core assessments use exactly the same attack route evidence',()=>{
 const line=newFeraligatr.map(C.cardById),card=line.at(-1),routes=B.competitiveAttackRoutes(card,line,['Water'],2);
 const finished=matchup(twice(newFeraligatr),['Water']).best;
 assert.deepEqual(routes.find(r=>r.attack===finished.attack),finished);
 assert.deepEqual(B.competitiveAttackRoutes(card,line,['Fire'],2),[]);
 assert.deepEqual(B.competitiveAttackRoutes(card,line.slice(0,-1),['Water'],2),[]);
});
test('comparison budgets reserve an exploration slot and leave Random and themed modes unranked',async()=>{
 const candidate={ok:true,cards:['base1-47','base1-47','base1-91'],energyTypes:['Fighting'],archetypeKey:'diglett'};
 for(const [style,theme,expected] of [['competitive','any',[true,true,true,false]],['competitive','spread',[false,false,false,false]],['random','any',[false,false,false,false]]]){
  const flags=[];await O.optimise({format:'classic',options:{style,theme},maxCandidates:4,fixedCandidates:true,build:(r,o)=>{flags.push(!!o._competitiveCoreRank);return candidate;}});assert.deepEqual(flags,expected);
 }
});
test('real ranked comparison constructs distinct Water cores while preserving all restrictions',async()=>{
 const D=require(A+'tcg-classic-decks'),sets=['base1','sm35','swsh8','me5'];
 const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
 const variants=[];await O.buildClassic({rows,options:{style:'competitive',types:['Water'],sets,requireSelectedTypes:true},seed:13,maxCandidates:4,fixedCandidates:true,build:(r,o)=>{
  const x=B.buildDeck(r,o);assert.ok(x.ok,x.errors?.join('; '));assert.ok(D.validateDraft(x.cards,rows,{requireFull:true}).ok);assert.ok(C.validateDeck(x.cards).ok);
  assert.ok(x.cards.every(id=>B.allowedInSetPool(C.cardById(id),sets)));assert.ok(x.energyTypes.includes('Water'));assert.equal(D.analyzeDeck(x.cards,x.energyTypes).missingEnergyTypes.length,0);
  variants.push(x);return x;
 }});
 assert.equal(variants.length,4);assert.ok(variants.slice(0,3).every(x=>x.coreSelection?.cardId===x.focusCardId&&x.coreSelection.score>0));
 assert.equal(new Set(variants.slice(0,3).map(x=>x.coreSelection.family)).size,3);assert.equal(variants[3].coreSelection,undefined);
});

// 1214hj: Energy evidence comes from the finished deck, not the owned pool.
const assisted=(ids,monId,attack,types)=>{
 const cards=ids.map(C.cardById);assert.ok(cards.every(Boolean));const mon=C.cardById(monId),line=B.familyLine(mon,cards);
 return B.competitiveAttackRoutes(mon,line,types,1,cards).find(r=>r.attack===attack);
};
test('unconditional double Colorless can save a turn but not typed Energy or evolution turns',()=>{
 const base=assisted(oldFeraligatr,'sm35-20','Hydro Splash',['Water']);
 const boost=assisted([...oldFeraligatr,'base1-96','base1-96'],'sm35-20','Hydro Splash',['Water']);
 assert.equal(base.setupTurns,4);assert.equal(boost.manualSetupTurns,4);assert.equal(boost.setupTurns,3);assert.equal(boost.assistance.kind,'double-colorless');assert.ok(boost.score>base.score);
 assert.equal(assisted([...oldFeraligatr,'swsh9-151'],'sm35-20','Hydro Splash',['Water']).assistance,undefined);
 assert.equal(assisted([...newFeraligatr,'base1-96'],'swsh8-57','Crunch',['Water']).assistance,undefined);
 assert.equal(assisted(['sm9-160','base1-96'],'sm9-160','Super Splash',['Water']).assistance,undefined);
});
test('hand accelerator needs the actual evolution line, hand supply, and a way out of the Bench',()=>{
 const ids=['sm9-160','swsh1-63','swsh1-64','swsh2-156','base1-95'];
 const run=xs=>assisted(xs,'sm9-160','Super Splash',['Water']);
 const a=run(ids);assert.equal(a.manualSetupTurns,5);assert.equal(a.setupTurns,4);assert.equal(a.assistance.kind,'hand-ability');assert.deepEqual(a.assistance.sources,['swsh2-156']);
 for(const missing of ['swsh1-63','swsh1-64','swsh2-156','base1-95'])assert.equal(run(ids.filter(x=>x!==missing)).assistance,undefined,missing);
 assert.equal(run(['sm9-160','swsh1-63','swsh1-64','base1-95','sm7-130']).assistance,undefined,'recovery is not hand supply');
});
test('discard acceleration requires both supply and a distinct outlet; cannot stack speculative shortcuts',()=>{
 const ids=['sm2-47','swsh7-54','swsh7-55','base1-71','bw4-89','base1-95'];
 const run=xs=>assisted(xs,'sm2-47','Sky-High Claws',['Lightning']);
 // Use an unconditional generic search card if Cilan print differs.
 const S=require(A+'tcg-deck-synergy');const source=C.CARDS.find(c=>c.battleEnabled&&c.deckEligible!==false&&S.trainerEngineSupply(c,'Lightning')&&c.id!=='base1-71');assert.ok(source);ids[4]=source.id;
 const a=run(ids);assert.equal(a.assistance.kind,'discard-ability');assert.equal(a.setupTurns,2);assert.deepEqual(a.assistance.outlets,['base1-71']);
 for(const missing of ['swsh7-54','swsh7-55','base1-71',source.id,'base1-95'])assert.equal(run(ids.filter(x=>x!==missing)).assistance,undefined,missing);
 const repeated=run([...ids,...ids.slice(1)]);assert.equal(repeated.setupTurns,2);
});
test('Trainer engines must support this attacker, not merely another Pokémon in the deck',()=>{
 const water=['sm9-160','sm2-119','swsh2-156','base1-71','base1-95'];
 const good=assisted(water,'sm9-160','Super Splash',['Water']);assert.equal(good.assistance.kind,'trainer');assert.equal(good.assistance.name,'Aqua Patch');assert.equal(good.setupTurns,4);
 assert.equal(assisted(water.filter(id=>id!=='base1-71'),'sm9-160','Super Splash',['Water']).assistance,undefined);
 assert.equal(assisted([...water,'sm2-47'],'sm2-47','Sky-High Claws',['Water','Lightning']).assistance,undefined);
});

// 1214hk: exact natural sample coverage and bounded one-search assistance.
const evolutionDeck=ids=>[...ids,...Array(30-ids.length).fill('base1-91')].map(C.cardById);
const evolutionProfile=(ids,line=oldFeraligatr,draw=10)=>B.evolutionAccessProfile(line.map(C.cardById),evolutionDeck(ids),draw);
test('natural evolution coverage matches an exhaustive three-card sample',()=>{
 const ids=[...twice(oldFeraligatr),'sm1-123','swsh1-163'],cards=evolutionDeck(ids),line=oldFeraligatr;
 let natural=0,search=0,total=0;
 for(let i=0;i<30;i++)for(let j=i+1;j<30;j++)for(let k=j+1;k<30;k++){
   const sample=[cards[i].id,cards[j].id,cards[k].id],missing=line.filter(id=>!sample.includes(id));total++;
   if(!missing.length){natural++;search++;}else if(missing.length===1&&(missing[0]===line[0]?sample.includes('sm1-123'):sample.includes('swsh1-163')))search++;
 }
 const p=evolutionProfile(ids,line,3);assert.ok(Math.abs(p.natural-natural/total)<1e-10);assert.ok(Math.abs(p.withSearch-search/total)<1e-10);
});
test('balanced copies and the actual missing stage determine access, not general draw roles',()=>{
 const one=evolutionProfile(oldFeraligatr),two=evolutionProfile(twice(oldFeraligatr)),three=evolutionProfile([...twice(oldFeraligatr),...oldFeraligatr]);
 assert.ok(one.natural<two.natural&&two.natural<three.natural);assert.equal(two.natural,two.withSearch);
 assert.ok(Math.abs(two.natural-.1547555892383481)<1e-10);
 const thin=evolutionProfile([oldFeraligatr[0],oldFeraligatr[0],oldFeraligatr[0],oldFeraligatr[1],oldFeraligatr[2],oldFeraligatr[2]]);
 assert.ok(thin.natural<two.natural);assert.ok(thin.stages[1].missing>thin.stages[0].missing);
 const nest=evolutionProfile([...twice(oldFeraligatr),'sm1-123']),incense=evolutionProfile([...twice(oldFeraligatr),'swsh1-163']);
 assert.deepEqual(nest.stages.map(s=>s.searchSlots),[1,0,0]);assert.deepEqual(incense.stages.map(s=>s.searchSlots),[0,1,1]);
 assert.equal(evolutionProfile([...twice(oldFeraligatr),'sm8-234']).withSearch,two.natural);
 const costly=evolutionProfile([...twice(oldFeraligatr),'base1-71']);assert.ok(costly.withSearch>two.natural);assert.ok(costly.stages.every(s=>s.searchWeight<1));
});
test('compatible predecessor prints count, but different endpoint attacks do not',()=>{
 const p=evolutionProfile([...oldFeraligatr,...newFeraligatr]);assert.deepEqual(p.stages.map(s=>s.copies),[2,2,1]);
 assert.equal(evolutionProfile(oldFeraligatr.slice(1)),null);assert.equal(B.evolutionAccessProfile(oldFeraligatr.map(C.cardById),oldFeraligatr.map(C.cardById)),null);
 const g=['swsh8-156','swsh8-157'],vg=evolutionProfile([...twice(g),'swsh11-153'],g);assert.deepEqual(vg.stages.map(s=>s.searchSlots),[0,0]);
 const good=evolutionProfile([...twice(g),'swsh1-163'],g);assert.ok(good.withSearch>vg.withSearch);assert.ok(good.withSearch<=1);
});
test('full ordinary Classic competitive comparisons expose evolution access, not Random or themed builds',()=>{
 const cards=evolutionDeck([...twice(newFeraligatr),'swsh1-163']).map(c=>c.id),candidate={cards,energyTypes:['Water']};
 const a=O.evaluate(candidate,'any','classic','competitive');assert.ok(a.matchup.best.evolutionAccess);assert.equal(a.matchup.best.evolutionAccess.draw,10);
 assert.equal(O.evaluate(candidate,'any','classic','random').matchup,undefined);assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
});

// 1214hl: tactical coverage is tied to real effect recipients and breakpoints.
test('trainer utility separates own mobility from opponent gust, and needs a spare Basic',()=>{
 const anchor=C.cardById('sm35-20'),pokemon=['sm35-18','sm35-18','sm35-19','sm35-20'].map(C.cardById),route={cardId:anchor.id,damage:130};
 const utility=id=>B.competitiveTrainerUtility(C.cardById(id),anchor,pokemon,route);
 assert.equal(utility('base1-95').mobility,1);assert.equal(utility('base1-95').gust,0);
 assert.equal(utility('base1-93').gust,1);assert.equal(utility('base1-93').mobility,0);
 assert.equal(utility('swsh2-154').gust,1);
 assert.equal(utility('bw8-120').gust,0);assert.ok(utility('bw8-120').mobility>0);
 assert.equal(utility('swsh10-154').mobility,0);
 assert.equal(B.competitiveTrainerUtility(C.cardById('base1-95'),anchor,pokemon.slice(1),route).mobility,0);
 const basic=C.cardById('base1-47');assert.ok(B.competitiveTrainerUtility(C.cardById('base1-95'),basic,[basic,basic],{cardId:basic.id,damage:30}).mobility<1);
});
test('damage and healing credit real thresholds without assuming conditional or off-type modifiers',()=>{
 const anchor=C.cardById('sm35-20'),pokemon=['sm35-18','sm35-18','sm35-19','sm35-20'].map(C.cardById),route={cardId:anchor.id,damage:130};
 const utility=id=>B.competitiveTrainerUtility(C.cardById(id),anchor,pokemon,route);
 assert.ok(utility('swsh4-154').damage>0);assert.equal(utility('sm8-172').damage,0);assert.equal(utility('sm2-121').damage,0);assert.equal(utility('swsh9-135').damage,0);
 assert.equal(utility('sv6pt5-55').damage,0);assert.ok(utility('base1-94').healing>0);assert.equal(utility('base1-90').healing,0);
 assert.equal(utility('sm11-198').healing,0);
 const basic=C.cardById('base1-47');assert.equal(B.competitiveTrainerUtility(C.cardById('base1-94'),basic,[basic,basic],{cardId:basic.id,damage:30}).healing,0);
});
test('coverage saturates independently; diverse tactical support outranks redundant gust',()=>{
 const pokemon=['sm35-18','sm35-18','sm35-19','sm35-20'].map(C.cardById),anchor=pokemon.at(-1),route={cardId:anchor.id,damage:130};
 const score=ids=>B.competitiveTrainerCoverageScore(B.competitiveTrainerCoverage(ids.map(C.cardById),anchor,pokemon,route));
 assert.equal(score(Array(4).fill('base1-93')),score(Array(2).fill('base1-93')));
 assert.ok(score(['base1-93','base1-95','base1-94','swsh4-154'])>score(Array(4).fill('base1-93')));
 assert.ok(score(Array(8).fill('base1-93'))<=12);
});
test('completed competitive deck receives bounded tactical credit, not Random or themed comparison',()=>{
 const ids=[...twice(oldFeraligatr),...Array(20).fill('base1-91'),'base1-95','base1-93','swsh4-154','base1-94'];
 const candidate={cards:ids,energyTypes:['Water']},p=O.evaluate(candidate,'any','classic','competitive');
 assert.ok(p.matchup.trainerSupport.score>0&&p.matchup.trainerSupport.score<=12);
 assert.equal(O.evaluate(candidate,'any','classic','random').matchup,undefined);
 assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
});

// 1214hm: replacement pressure and genuinely reachable discard recovery.
test('an independent fast attacker is a better reserve than another slow setup route',()=>{
 const main=twice(oldFeraligatr),empty=matchup(main,['Water']);
 assert.equal(empty.resilience.spareLines,1);assert.equal(empty.resilience.backup,null);
 const fast=matchup([...main,'swsh1-52'],['Water']);
 assert.equal(fast.resilience.backup.route.cardId,'swsh1-52');assert.equal(fast.resilience.backup.route.setupTurns,2);assert.ok(fast.resilience.components.backup>0);
 const slow=matchup([...main,'sm9-160'],['Water']); // five-Energy Wailord attack
 assert.equal(slow.resilience.backup,null);
 assert.equal(matchup([...main,'swsh1-52'],['Fire']).resilience.backup,null);
 assert.equal(matchup([...main,'swsh8-157'],['Water','Darkness']).resilience.backup,null,'no Gengar V in deck');
 assert.equal(B.competitiveBackupQuality({damage:20,repeatTurns:1,setupTurns:1,prizes:1}),0);
 assert.equal(B.competitiveBackupQuality({damage:40,repeatTurns:2,setupTurns:2,prizes:1}),0);
 assert.ok(B.competitiveBackupQuality({damage:80,repeatTurns:1,setupTurns:2,prizes:1})>B.competitiveBackupQuality({damage:80,repeatTurns:1,setupTurns:2,prizes:3}));
});
test('spares count complete lines, not surplus endpoints or incompatible prints',()=>{
 const thin=matchup([...oldFeraligatr,oldFeraligatr[2],oldFeraligatr[2]],['Water']);
 assert.equal(thin.resilience.spareLines,0);
 assert.equal(matchup(twice(oldFeraligatr),['Water']).resilience.spareLines,1);
 assert.equal(matchup([...twice(oldFeraligatr),...oldFeraligatr],['Water']).resilience.components.spares,4);
});
test('retrieval credits the actual evolution line and distinguishes return to hand from recycling',()=>{
 const line=oldFeraligatr.map(C.cardById),u=id=>B.competitiveRecoveryUtility(C.cardById(id),line);
 assert.equal(u('sm2-130'),1);assert.equal(u('swsh1-171'),.6);assert.equal(u('base1-89'),.3);
 assert.equal(u('base1-81'),0);assert.equal(u('sm5-132'),0);
 const trainer={kind:'trainer',effect:{type:'searchChosen',source:'discard',amount:1,filter:{kind:'pokemon',subtype:'Fire'}}};
 assert.equal(B.competitiveRecoveryUtility(trainer,line),0);
 assert.equal(B.competitiveRecoveryUtility({...trainer,effect:{...trainer.effect,filter:{kind:'pokemon',stage:'Basic'}}},line),.5);
 assert.equal(B.competitiveRecoveryUtility({...trainer,effect:{...trainer.effect,filter:{kind:'pokemon'},condition:{type:'prize'}}},line),0);
 assert.ok(B.competitiveRecoveryUtility(C.cardById('sm2-130'),line,3)<u('sm2-130'));
});
test('recovery saturates and remains a competitive-only estimate in completed decks',()=>{
 const ids=[...twice(oldFeraligatr),'swsh1-52','sm2-130','swsh1-171'];
 const p=matchup(ids,['Water']).resilience;assert.ok(p.components.recovery>0&&p.components.recovery<=4);assert.ok(p.score<=16);
 assert.equal(matchup([...ids,'sm2-130','sm2-130'],['Water']).resilience.components.recovery,4);
 const candidate={cards:[...ids,...Array(30-ids.length).fill('base1-91')],energyTypes:['Water']};
 assert.ok(O.evaluate(candidate,'any','classic','competitive').matchup.resilience);
 assert.equal(O.evaluate(candidate,'any','classic','random').matchup,undefined);
 assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
});

// 1214hn: opening simulation is a bounded setup probe, not battle evidence.
const openingProbe=(ids,energy=['Water'],samples=128,route={cardId:oldFeraligatr[2],attack:'Hydro Splash'})=>B.competitiveOpeningProfile([...ids,...Array(30-ids.length).fill('base1-94')].map(C.cardById),route,energy,samples);
test('opening probe is deterministic, order independent and bounded',()=>{
 const ids=twice(oldFeraligatr),p=openingProbe(ids),q=openingProbe([...ids].reverse());
 assert.deepEqual(p,q);assert.equal(p.samples,128);assert.equal(p.turns,4);assert.ok(p.score>=0&&p.score<=8);
 assert.equal(p.rates.powered3,0,'four printed energy cannot be attached in three ordinary turns');
 assert.ok(p.rates.powered4<=p.rates.stage4);assert.ok(p.rates.active4<=p.rates.powered4);assert.ok(p.rates.prizedLine>0);
 assert.equal(openingProbe(oldFeraligatr.slice(1)),null);assert.equal(openingProbe(ids,['Fire']),null);
});
test('more copies and compatible direct search improve opening access',()=>{
 const one=openingProbe(oldFeraligatr),two=openingProbe(twice(oldFeraligatr)),three=openingProbe([...twice(oldFeraligatr),...oldFeraligatr]);
 assert.ok(two.rates.stage3>one.rates.stage3&&three.rates.stage3>two.rates.stage3);
 const search=openingProbe([...twice(oldFeraligatr),...Array(4).fill('swsh1-163')]);
 assert.ok(search.rates.stage3>two.rates.stage3);
 const draw=openingProbe([...twice(oldFeraligatr),...Array(4).fill('base1-91')]);assert.ok(draw.rates.stage4>two.rates.stage4);
 const fake=openingProbe([...twice(oldFeraligatr),...Array(4).fill('base1-71')]);assert.ok(fake.approximate&&fake.manualEnergyOnly);
});
test('guaranteed Basic, inaccessible prizes and typed Energy supply affect the real setup route',()=>{
 const route={cardId:'me5-48',attack:'Dusk Raid'},ids=Array(4).fill('me5-48');
 const mono=openingProbe(ids,['Darkness'],128,route),dual=openingProbe(ids,['Darkness','Water'],128,route);
 assert.equal(mono.rates.root,1);assert.equal(mono.rates.powered3,1);assert.ok(dual.rates.powered3<mono.rates.powered3);
 const rare=openingProbe([...oldFeraligatr,'base1-47']);assert.ok(rare.rates.prizedLine>0);assert.ok(rare.rates.stage4<=1-rare.rates.prizedLine+1e-10);
});
test('opening evidence is only added to full ordinary Classic Competitive comparisons',()=>{
 const candidate={cards:[...twice(oldFeraligatr),...Array(24).fill('base1-91')],energyTypes:['Water']};
 const p=O.evaluate(candidate,'any','classic','competitive');assert.equal(p.matchup.opening.samples,48);assert.ok(p.matchup.opening.score<=8);
 assert.equal(O.evaluate(candidate,'any','classic','random').matchup,undefined);assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
});

// 1214ho: printed matchup exchanges across a fixed, shared threat panel.
test('printed type matchup uses Pokemon type rather than Energy and supports historical additive weakness',()=>{
 const d=O.printedMatchupDamage;
 assert.equal(d({types:['Fighting']},160,C.cardById('swsh8-157')),320);
 assert.equal(d({types:['Darkness']},160,C.cardById('swsh8-157')),160);
 assert.equal(d({types:['Fighting']},100,C.cardById('swsh7-64')),70);
 assert.equal(d({types:['Fighting']},10,C.cardById('swsh7-64')),0);
 assert.equal(d({types:['Water']},100,{weakness:'Water',weaknessValue:'+20'}),120);
 assert.equal(d({types:['Water']},0,{weakness:'Water',weaknessValue:'+20'}),0);
});
test('alternate ready attackers cover weaknesses without assuming conditional damage or energy disruption',()=>{
 const main={cardId:'me5-48',attack:'Dusk Raid',root:'Darkrai',damage:110,setupTurns:2,repeatTurns:1,copies:2};
 const reserve={cardId:'swsh1-116',attack:'Max Rockfall',root:'Stonjourner V',damage:200,setupTurns:3,repeatTurns:1,copies:2};
 const cards=['me5-48','swsh1-115','swsh1-116'].map(C.cardById);
 const solo=O.competitiveCounterplayProfile(cards,[main],main),mixed=O.competitiveCounterplayProfile(cards,[main,reserve],main);
 assert.equal(solo.cases.length,11);assert.ok(mixed.score>=solo.score);assert.ok(mixed.score<=8);
 const gengar=mixed.cases.find(c=>c.id==='swsh8-157');assert.equal(gengar.answer.cardId,reserve.cardId);assert.equal(gengar.answer.outgoing,400);assert.equal(gengar.answer.koTurns,1);assert.ok(gengar.alternate);
 const disruption=mixed.cases.find(c=>c.id==='swsh8-57');assert.match(disruption.label,/damage only/);
 assert.equal(solo.cases.find(c=>c.id==='me5-48').primary.incoming,110);
});
test('counterplay requires a full ordinary Classic Competitive candidate and cannot invent a missing evolution',()=>{
 const cards=['me5-48','me5-48','swsh1-116',...Array(27).fill('base1-91')],candidate={cards,energyTypes:['Darkness','Fighting']};
 const p=O.evaluate(candidate,'any','classic','competitive').matchup.counterplay;
 assert.equal(p.cases.length,11);assert.ok(p.cases.every(c=>c.answer?.cardId!=='swsh1-116'));
 assert.equal(O.evaluate(candidate,'any','classic','random').matchup,undefined);
 assert.equal(O.evaluate(candidate,'spread','classic','competitive').matchup,undefined);
 assert.equal(matchup(['me5-48'],['Darkness']).counterplay,undefined);
});

// 1214hp: Random comparison is a discovery policy, not a near-best score band.
const discoveryFixture=(id,dead,basics=2,ranking=0)=>({cards:[...Array(basics).fill(id),...Array(30-basics).fill('base1-91')],assessment:{dead},ranking,focusCardId:id});
test('Random discovery can select lower-scoring functional candidates across seeds',()=>{
 const strong=discoveryFixture('base1-47',0,2,300),unusual=discoveryFixture('base1-69',0,2,100);
 const pool=O.randomComparisonPool([strong,unusual]);assert.deepEqual(pool,[strong,unusual]);
 const picks=Array.from({length:64},(_,i)=>O.randomComparisonChoice(pool,i));
 assert.ok(picks.includes(strong));assert.ok(picks.includes(unusual));
 assert.equal(O.randomComparisonChoice(pool,47),O.randomComparisonChoice(pool,47));
});
test('Random discovery prefers usable Trainers and a spare Basic, with graceful narrow-pool fallback',()=>{
 const clean=discoveryFixture('base1-47',0),one=discoveryFixture('base1-69',0,1),dead=discoveryFixture('base1-43',1,3);
 assert.deepEqual(O.randomComparisonPool([clean,one,dead]),[clean]);
 assert.deepEqual(O.randomComparisonPool([one,dead]),[one]);
 assert.deepEqual(O.randomComparisonPool([dead]),[dead]);
 assert.deepEqual(O.randomComparisonPool([{cards:['base1-47']}]),[]);
});
test('Random discovery does not override focused, themed, constrained, CPU or simulated comparisons',()=>{
 assert.equal(O.ordinaryRandomComparison('classic',{style:'random'},false),true);
 for(const options of [{style:'competitive'},{theme:'spread'},{focusCardId:'base1-47'},{cards:['base1-47']},{rarityFocus:'ultra'},{basicOnly:true},{ruleset:{}},{_compositionRules:{}},{opponentDeckDifficulty:'Expert'}]){
  assert.equal(O.ordinaryRandomComparison('classic',{style:'random',...options},false),false);
 }
 assert.equal(O.ordinaryRandomComparison('pocket',{style:'random'},false),false);
 assert.equal(O.ordinaryRandomComparison('classic',{style:'random'},true),false);
});
test('real Random comparison requests distinct featured names and keeps all candidates legal',async()=>{
 const D=require(A+'tcg-classic-decks'),sets=['base1','sm35','swsh8','me5'];
 const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false&&sets.includes(c.setId)).map(c=>({gameplayId:c.id,quantity:4}));
 const variants=[];const result=await O.buildClassic({rows,options:{style:'random',types:['Water'],sets,requireSelectedTypes:true},seed:13,maxCandidates:4,fixedCandidates:true,build:(r,o)=>{
  assert.deepEqual(o._randomComparisonFeaturedIds,variants.map(x=>x.focusCardId));
  const x=B.buildDeck(r,o);assert.ok(x.ok,x.errors?.join('; '));assert.ok(D.validateDraft(x.cards,rows,{requireFull:true}).ok);assert.ok(C.validateDeck(x.cards).ok);
  assert.ok(x.cards.every(id=>B.allowedInSetPool(C.cardById(id),sets)));assert.equal(D.analyzeDeck(x.cards,x.energyTypes).missingEnergyTypes.length,0);
  variants.push(x);return x;
 }});
 assert.equal(variants.length,4);assert.equal(new Set(variants.map(x=>C.cardById(x.focusCardId).name)).size,4);
 assert.equal(result.optimisation.selectionPolicy,'random-discovery');assert.ok(result.optimisation.discoveryCandidates>=1);
 assert.ok(variants.some(x=>x.focusCardId===result.focusCardId));assert.equal(result.assessment.strategic,undefined);
});

// 1214hr: shuffled, mixed-type Energy supplies are not a fixed rotation.
test('mixed Zone waiting time counts typed misses and useful Colorless draws',()=>{
 const types=['Fighting','Darkness'];
 assert.equal(B.competitiveZoneTurns('FFF',types),6);
 assert.equal(B.competitiveZoneTurns('FFC',types),4.25);
 assert.equal(B.competitiveZoneTurns('FD',types),3);
 assert.equal(B.competitiveZoneTurns('CC',types),2);
 assert.equal(B.competitiveZoneTurns('FFF',['Fighting']),3);
 assert.equal(B.competitiveZoneTurns('W',types),null);
 assert.equal(B.competitiveZoneTurns('FD',['Darkness','Fighting']),3);
});
test('mixed Zone route discounts narrow typed costs without changing earliest legal setup',()=>{
 const line=['swsh1-115','swsh1-116'].map(C.cardById),mon=line[1];
 const route=types=>B.competitiveAttackRoutes(mon,line,types,2).find(r=>r.attack==='Max Rockfall');
 const mono=route(['Fighting']),mixed=route(['Fighting','Darkness']);
 assert.equal(mono.setupTurns,3);assert.equal(mixed.setupTurns,3);
 assert.equal(mono.zoneSetupTurns,3);assert.equal(mixed.zoneSetupTurns,6);
 assert.ok(mixed.score<mono.score);assert.equal(B.competitiveBackupQuality(mixed),0);
});
test('restricted ranked comparison selects a safer owned compatible Pikachu print',()=>{
 const D=require(A+'tcg-classic-decks'),sets=['base1','sv2','swsh1','sm2'];
 const allowed=new Set(['base1-58','sv2-62','swsh1-66']);
 const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&(c.kind!=='pokemon'||allowed.has(c.id))).map(c=>({gameplayId:c.id,quantity:4}));
 const options={style:'competitive',types:['Lightning'],sets,requireSelectedTypes:true,randomSeed:13,_competitiveCoreRank:true};
 const build=rs=>{const x=B.buildDeck(rs,options);assert.ok(x.ok,x.errors?.join('; '));assert.ok(D.validateDraft(x.cards,rs,{requireFull:true}).ok);assert.equal(x.focusCardId,'swsh1-66');return x;};
 const best=build(rows);assert.ok(best.cards.includes('sv2-62'));assert.ok(!best.cards.includes('base1-58'));
 const fallback=build(rows.filter(r=>r.gameplayId!=='sv2-62'));assert.ok(fallback.cards.includes('base1-58'));assert.ok(!fallback.cards.includes('sv2-62'));
});
