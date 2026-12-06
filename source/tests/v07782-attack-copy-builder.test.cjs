'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js'),O=require('../app/src/main/assets/tcg-classic-opponents.js'),P=require('../app/src/main/assets/tcgp-battle-decks.js'),core=require('../app/src/main/assets/tcgp-battle-core.js');
const card=C.cardById,sets=['base1','xy10','sm11','sm12','swsh7','swsh8','swsh12','sv5','sv8'];
const rows=C.CARDS.filter(c=>sets.includes(c.setId)&&c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const opts={sets,focusCardId:'swsh12-136',theme:'attack-copy',types:['Dragon'],style:'competitive',randomSeed:17};
const make=(o=opts,inv=rows)=>{const r=B.buildDeck(inv,o);assert.ok(r.ok,r.errors?.join(';'));assert.ok(D.readiness({cards:r.cards,energyMode:'manual',energyTypes:r.energyTypes},inv).ok);return r;};
test('copy metadata distinguishes source, donor traits, printed costs and non-repeatable attacks',()=>{
 assert.equal(S.copyRoutes(card('swsh12-136'))[0].cost,'anchor');assert.equal(S.copyRoutes(card('swsh12-136'))[0].source,'discard');assert.equal(S.copyRoutes(card('xy10-29'))[0].cost,'donor');assert.equal(S.copyRoutes(card('sm11-71'))[0].filter,'ex-gx');assert.equal(S.copyRoutes(card('swsh8-114'))[0].filter,'fusion-strike');assert.equal(S.copyRoutes(card('sv3pt5-151')).length,0);
 const donor=(a,d,e)=>S.copyDonorAttacks(card(a),card(d),e);
 assert.equal(donor('swsh12-136','swsh7-112',['Grass','Fire'])[0].damage,210);assert.equal(donor('swsh12-136','sm12-158',['Grass','Fire']).length,1);assert.equal(donor('swsh12-136','swsh7-112',['Grass']).length,0);assert.equal(donor('swsh12-136','base1-58',['Grass','Fire']).length,0);assert.equal(donor('swsh12-136','swsh12-201',['Grass','Fire']).length,0);
 assert.equal(donor('xy10-29','swsh7-179',['Psychic'])[0].damage,120);assert.equal(donor('xy10-29','swsh7-179',['Fire']).length,0);assert.equal(donor('sm11-71','sv5-139',['Psychic']).length,0);assert.equal(donor('swsh8-114','sv5-139',['Psychic']).length,0);assert.equal(donor('swsh8-114','swsh8-209',['Psychic'])[0].damage,80);
 assert.ok(S.copyDiscardPriority(card('base1-71'))>S.copyDiscardPriority(card('base1-88')));assert.equal(S.copyDiscardOutlet(card('base1-91')),false);assert.equal(S.copyDiscardOutlet(card('base1-81')),false);assert.equal(S.copyDiscardOutlet(card('base1-74')),false);
});
test('competitive Regidrago discovers off-colour discard donors and preserves the saved Grass/Fire Zone',()=>{
 const r=make();assert.ok(r.cards.includes('swsh12-135'));assert.ok(r.cards.includes('swsh12-136'));assert.ok(r.cards.includes('base1-71'));assert.ok(r.cards.includes('swsh7-112'));assert.ok(r.cards.includes('sm12-158'));assert.deepEqual(r.energyTypes,['Grass','Fire']);assert.deepEqual(D.analyzeDeck(r.cards).recommendedEnergyTypes,['Grass','Fire']);
 assert.equal(r.cards.filter(id=>id==='swsh7-112').length,1);assert.equal(r.cards.filter(id=>id==='sm12-158').length,1);assert.ok(r.plan.attackCopy.routes.some(x=>x.cardId==='swsh7-112'&&x.attack==='Heavy Impact'));assert.ok(!r.cards.some(id=>card(id).name==='Tera Orb'));
 const noOutlet=r.cards.filter(id=>!S.copyDiscardOutlet(card(id)));assert.ok(D.analyzeDeck(noOutlet,r.energyTypes).missingEnergyTypes.includes('Metal'));const noAnchor=r.cards.filter(id=>id!=='swsh12-136');assert.ok(D.analyzeDeck(noAnchor,r.energyTypes).missingEnergyTypes.includes('Metal'));
});
test('Random varies donors; missing source or missing anchor cannot masquerade as an attack-copy deck',()=>{
 const seen=new Set();for(const seed of [1,17,99,217]){const r=make({...opts,style:'random',randomSeed:seed});seen.add(r.plan.attackCopy.routes.filter(x=>x.cardId!=='swsh12-135').map(x=>x.cardId).sort().join(','));assert.deepEqual(r.energyTypes,['Grass','Fire']);}assert.ok(seen.size>1);
 const noOutlet=rows.filter(r=>!S.copyDiscardOutlet(card(r.gameplayId)));assert.equal(B.buildDeck(noOutlet,opts).ok,false);
 const noDonor=rows.filter(r=>{const c=card(r.gameplayId);return c.kind!=='pokemon'||['Regidrago V','Regidrago VSTAR'].includes(c.name);});assert.equal(B.buildDeck(noDonor,opts).ok,false);
 assert.equal(B.buildDeck(rows,{...opts,focusCardId:'sv5-139',types:['Psychic']}).ok,false);
});
test('Mew, Mewtwo and Mew-GX, Mew VMAX use their actual source filters and stay legal; CPU shares the theme',()=>{
 for(const id of ['xy10-29','sm11-71','swsh8-114']){const r=make({...opts,focusCardId:id,types:['Psychic']});assert.ok(r.cards.includes(id));assert.ok(r.plan.attackCopy.routes.length);assert.deepEqual(r.energyTypes,['Psychic']);assert.ok(!r.cards.some(id=>card(id).name==='Tera Orb'));}
 assert.ok(B.THEMES.some(x=>x.id==='attack-copy'));assert.ok(O.THEMES.some(x=>x.id==='attack-copy'));assert.ok(!P.THEMES.some(x=>x.id==='attack-copy'));
 // Dragon copy anchors in this pool require multi-prize cards, forbidden at Intermediate.
 assert.equal(O.generate({sets,type:'Dragon',theme:'attack-copy',seed:17,difficulty:'Intermediate'}).ok,false);
 for(const type of ['Dragon','Psychic']){const r=O.generate({sets,type,theme:'attack-copy',seed:17,difficulty:type==='Dragon'?'Advanced':'Intermediate'});assert.ok(r.ok,r.error);assert.ok(C.validateDeck(r.cards).ok);assert.equal(D.analyzeDeck(r.cards,r.energyTypes).missingEnergyTypes.length,0);}
});
const slot=(id,uid,energy={})=>({...core.makePokemonSlot(id,1,uid),energy});
function fixture(side,id,energy){const foe=side==='player'?'opponent':'player',s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:782,firstSide:side});s.phase='battle';s.activeSide=side;s.turnNumber=8;const us=s.sides[side],them=s.sides[foe];us.turnCount=4;them.turnCount=4;us.active=slot(id,'anchor',energy);us.hand=[];us.bench=[];us.discard=[];them.active=slot('sv8-133','foe');them.bench=[{...slot('sv8-69','foe-bench'),benchSlot:0}];return {s,us,them,side};}
function act(h,pred){const who=h.s.choiceSide||h.side,a=core.legalActions(h.s,who).find(pred);assert.ok(a,JSON.stringify(core.legalActions(h.s,who)));core.applyAction(h.s,who,a);}
function resolve(h){let i=0;while(h.s.phase==='effectChoice'&&i++<30)act(h,a=>!a.choiceSkip);assert.notEqual(h.s.phase,'effectChoice');}
for(const side of ['player','opponent']){
 test(side+' Computer Search discards Dialga then Apex Dragon borrows Heavy Impact without Metal or Psychic',()=>{
  const h=fixture(side,'swsh12-136',{Grass:2,Fire:1});h.us.hand=[{cardId:'base1-71',uid:'computer'},{cardId:'swsh7-112',uid:'dialga'},{cardId:'base1-88',uid:'oak'}];
  assert.ok(!core.legalActions(h.s,side).some(a=>a.type==='attack'&&a.choiceCardId==='swsh7-112'));
  act(h,a=>a.type==='trainer'&&a.cardId==='base1-71');resolve(h);assert.ok(h.us.discard.some(r=>r.uid==='dialga'));act(h,a=>a.type==='attack'&&a.choiceCardId==='swsh7-112'&&a.choiceAttackIndex===1);resolve(h);assert.equal(h.them.active.damage,210);assert.ok(h.us.discard.some(r=>r.uid==='dialga'));
 });
 test(side+' Mew and Perfection retain the donor cost; Mew VMAX pays Cross Fusion Strike cost',()=>{
  for(const [id,donor,idx,energy,damage] of [['xy10-29','swsh7-179',1,{Psychic:3},120],['sm11-71','sm12-217',0,{Psychic:3},80],['swsh8-114','swsh8-209',1,{Psychic:2},80]]){
   const h=fixture(side,id,{Fire:1});h.us.bench=[{...slot(donor,'donor'),benchSlot:0}];const pick=a=>a.type==='attack'&&(id==='swsh8-114'?a.choiceCardId===donor&&a.choiceAttackIndex===idx:a.attackCardId===donor&&a.attackIndex===idx);assert.ok(!core.legalActions(h.s,side).some(pick));h.us.active.energy=energy;act(h,pick);resolve(h);assert.equal(h.them.active.damage,damage);
  }
 });
}
