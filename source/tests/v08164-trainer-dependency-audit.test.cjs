'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const A='../app/src/main/assets/',C=require(A+'tcg-classic-battle-data'),B=require(A+'tcg-classic-deck-builder'),D=require(A+'tcg-classic-decks'),S=require(A+'tcg-deck-synergy'),core=require(A+'tcgp-battle-core');
const card=C.cardById,ctx=(ids,types)=>S.context(ids.map(card),types),score=(id,ids,types)=>S.trainerScore(card(id),ctx(ids,types));
const pod='sv5-158',future='sv4-70',ordinary='base1-58',supply='sm6-109',outlet='base1-71',tree='SNAPFOUNJA-081',illumina='SNAPFLORIO-048';
test('Reboot Pod needs a Future recipient, matching demand, supply and distinct discard outlet',()=>{
 assert.equal(card(pod).aceSpec,true);assert.deepEqual(S.trainerResourceRequirement(card(pod)),{source:'discard',trait:'future'});
 for(const ids of [[ordinary,supply,outlet],[future],[future,supply],[future,outlet],[future,supply,'base1-81']])assert.equal(score(pod,ids,['Lightning']),-Infinity,ids.join(','));
 assert.equal(score(pod,[future,supply,outlet],[]),-Infinity);
 assert.ok(Number.isFinite(score(pod,[future,supply,outlet],['Lightning'])));
 assert.deepEqual(S.trainerResourcePlan(card(pod),ctx([future,supply,outlet],['Lightning'])),{cardId:pod,type:'Lightning',source:'discard',sources:[supply],outlets:[outlet],physical:false});
 assert.ok(S.report([future,pod].map(card),['Lightning']).dead.includes('Reboot Pod'));
});
test('both Booster Capsule prints and Techno Radar reprints retain exact recipient guards',()=>{
 for(const t of C.CARDS.filter(c=>c.battleEnabled&&['Ancient Booster Energy Capsule','Future Booster Energy Capsule','Techno Radar','Awakening Drum'].includes(c.name))){
 const ancient=t.name==='Ancient Booster Energy Capsule'||t.name==='Awakening Drum';const good=ancient?'sv4-123':future,bad=ancient?future:'sv4-123';
 assert.equal(score(t.id,[ordinary],['Lightning','Darkness']),-Infinity,t.id);assert.equal(score(t.id,[bad],['Lightning','Darkness']),-Infinity,t.id);assert.ok(Number.isFinite(score(t.id,[good],['Lightning','Darkness'])),t.id);
 }
});
test('Illumina Tree requires a real own Illumina Pokemon, not just another Trainer named Illumina',()=>{
 for(const ids of [[ordinary],[ordinary,tree],[ordinary,'SNAPFOUNJA-077']])assert.equal(score(tree,ids,['Lightning']),-Infinity);
 assert.ok(Number.isFinite(score(tree,[illumina],['Lightning'])));
 assert.ok(S.report([ordinary,tree].map(card),['Lightning']).dead.includes('Illumina Tree'));
 for(const id of ['SNAPFLORIO-107','SNAPFOUNJA-077']){assert.equal(score(id,[ordinary],['Lightning']),-Infinity);assert.ok(Number.isFinite(score(id,[illumina],['Lightning'])));assert.ok(Number.isFinite(score(id,[ordinary,tree],['Lightning'])));}
});
const sets=['sv4','sv5','base1','sm6','swsh1','SNAPFOUNJA','SNAPFLORIO'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false&&!c.basicEnergy).map(c=>({gameplayId:c.id,quantity:4}));
function legal(inv,options){const r=B.buildDeck(inv,options);assert.ok(r.ok,r.errors.join('; '));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
for(const style of ['competitive','random'])test(`${style} focused Future attacker reserves a supported Reboot Pod, never an unsupported one`,()=>{
 const opts={style,sets,focusCardId:future,types:['Lightning'],randomSeed:17,basicOnly:true};const r=legal(rows,opts);const p=r.plan.trainerResourceEngines.find(x=>x.cardId===pod);assert.ok(p);assert.equal(p.type,'Lightning');assert.equal(r.cards.filter(id=>id===pod).length,1);assert.ok([...p.sources,...p.outlets].every(id=>r.cards.includes(id)));
 const reduced=rows.filter(r=>!S.trainerEngineSupply(card(r.gameplayId),'Lightning'));const b=legal(reduced,opts);assert.ok(b.cards.includes(future));assert.ok(!b.cards.includes(pod));
});
test('non-Illumina and non-Future inventory never generates unsupported tree, pod or Crystalbloom',()=>{
 const inv=rows.filter(r=>{const c=card(r.gameplayId);return !(c.kind==='pokemon'&&(c.future||c.name.includes('Illumina')));});
 for(const style of ['competitive','random']){const r=legal(inv,{style,sets,focusCardId:'base1-58',types:['Lightning'],randomSeed:17,basicOnly:true});assert.ok(!r.cards.some(id=>[tree,pod,'SNAPFOUNJA-077','SNAPFLORIO-107'].includes(id)));}
});
test('Illumina Tree heals only Illumina Active Pokémon between turns, for either side',()=>{
 for(const side of ['player','opponent']){const foe=side==='player'?'opponent':'player';const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:55,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=6;
 for(const [who,id] of [[side,illumina],[foe,ordinary]]){const ss=s.sides[who];ss.turnCount=3;ss.active=core.makePokemonSlot(id,1,who);ss.active.damage=30;ss.bench=[{...core.makePokemonSlot(illumina,1,who+'bench'),benchSlot:0,damage:30}];}
 s.stadium={cardId:tree,uid:'tree',ownerSide:side};const a=core.legalActions(s,side).find(a=>a.type==='endTurn');assert.ok(a);core.applyAction(s,side,a);assert.equal(s.sides[side].active.damage,10);assert.equal(s.sides[foe].active.damage,30);assert.equal(s.sides[side].bench[0].damage,30);
 }
});
