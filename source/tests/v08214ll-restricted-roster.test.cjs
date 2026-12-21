'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const c=require('../app/src/main/assets/tcg-classic-battle-data.js'),b=require('../app/src/main/assets/tcg-classic-deck-builder.js'),d=require('../app/src/main/assets/tcg-classic-decks.js'),r=require('../app/src/main/assets/tcg-classic-rulesets.js');
const sets=['ex5','ex7','ex9','ex10','ex16'],ids=['ex5-73','ex5-34','ex10-71','ex10-10'];
const rows=q=>c.CARDS.filter(x=>sets.includes(x.setId)&&x.battleEnabled&&(x.kind==='trainer'||ids.includes(x.id))).map(x=>({gameplayId:x.id,quantity:ids.includes(x.id)?q:4}));
const opts={sets,types:['Water'],style:'competitive',randomSeed:13};
test('restricted singleton lines cannot be accepted as a good automatic roster',()=>{const out=b.buildDeck(rows(1),opts);assert.equal(out.ok,false);assert.match(out.errors.join(' '),/8 Pokémon and 4 opening Basics/);});
test('restricted builder reserves owned playable roster before Trainers',()=>{const owned=rows(3),out=b.buildDeck(owned,{...opts,ruleset:{allowedSets:sets}});assert.equal(out.ok,true,out.errors.join(' '));const mons=out.cards.map(c.cardById).filter(x=>x.kind==='pokemon');assert.ok(mons.length>=8);assert.ok(mons.filter(x=>x.stage==='Basic').length>=4);assert.equal(d.validateDraft(out.cards,owned,{requireFull:true}).ok,true);assert.equal(r.validate(out.cards,{allowedSets:sets},out.energyTypes).ok,true);});

test('restricted reserve can deepen a complete family when its Basic name is capped',()=>{
 const sets=['base1','sv2','swsh1','sm2'],allowed=new Set(['base1-58','sv2-62','swsh1-66']);
 const owned=c.CARDS.filter(x=>sets.includes(x.setId)&&x.battleEnabled&&x.deckEligible!==false&&(x.kind!=='pokemon'||allowed.has(x.id))).map(x=>({gameplayId:x.id,quantity:4}));
 const options={style:'competitive',types:['Lightning'],sets,requireSelectedTypes:true,randomSeed:13,_competitiveCoreRank:true};
 for(const [pikachu,other] of [['sv2-62','base1-58'],['base1-58','sv2-62']]){
  const available=pikachu==='sv2-62'?owned:owned.filter(x=>x.gameplayId!=='sv2-62');
  for(const mode of [options,{...options,ruleset:{allowedSets:sets}}]){
   const out=b.buildDeck(available,mode);
   assert.equal(out.ok,true,out.errors.join(' '));
   assert.equal(out.cards.filter(id=>id===pikachu).length,4);
   assert.equal(out.cards.filter(id=>id==='swsh1-66').length,4);
   assert.ok(!out.cards.includes(other));
   assert.ok(d.validateDraft(out.cards,available,{requireFull:true}).ok);
   assert.ok(r.validate(out.cards,{allowedSets:sets},out.energyTypes).ok);
  }
 }
});
