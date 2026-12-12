'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const route=id=>S.metadata(C.cardById(id)).resourceRoutes;
const filtered=rows.filter(r=>!route(r.gameplayId).some(x=>x.mode==='accelerate'&&x.source==='hand'));
const legal=(r,inv=rows)=>{assert.ok(r.ok,r.errors?.join(' '));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;};
test('discard engine metadata recognises real, restricted and reusable attachment routes',()=>{
 for(const [id,anchor,type] of [['swsh7-55','base1-16','Lightning'],['sm6-51','base1-10','Psychic'],['sm75-6','base1-4','Fire'],['sm2-85','base1-10','Psychic']]){
  const target=C.cardById(anchor);
  assert.ok(route(id).some(r=>S.discardResourceMatch(r,target,[type])),id);
 }
 for(const id of ['ecard2-8','swsh6-97','swsh10-40','sv8-130','swsh12pt5-69'])assert.ok(!route(id).some(r=>S.discardResourceMatch(r,C.cardById('base1-10'),['Psychic','Lightning','Water','Darkness','Metal'])),id);
 assert.ok(route('swsh12pt5-69').some(r=>r.recipientName==='Lunatone'));
 assert.ok(route('base1-71').some(r=>S.seedsDiscard(r,'Lightning')));
 assert.ok(route('sm6-104').some(r=>S.seedsDiscard(r,'Water')&&!S.seedsDiscard(r,'Lightning')));
 assert.ok(!route('sm7-130').some(r=>S.seedsDiscard(r,'Water')));
});
test('cross-era discard package reserves accelerator, family, supply and actual discard outlet',()=>{
 const opts={focusCardId:'base1-16',style:'competitive',randomSeed:17};const r=legal(B.buildDeck(filtered,opts),filtered);const p=r.plan.discardEngines[0];assert.ok(p);assert.equal(p.anchor,'base1-16');assert.equal(p.type,'Lightning');const accelerator=C.cardById(p.accelerator);assert.ok(route(p.accelerator).some(x=>x.mode==='accelerate'&&x.source==='discard'&&x.type==='Lightning'&&x.benchOnly&&S.discardResourceMatch(x,C.cardById(p.anchor),[p.type])));assert.ok(p.benchOnly);assert.ok(p.prerequisites.some(id=>C.cardById(id).name===accelerator.evolvesFrom));assert.ok([p.anchor,p.accelerator,...p.prerequisites,...p.sources,...p.outlets].every(id=>r.cards.includes(id)));assert.ok(p.sources.every(id=>route(id).some(x=>S.supplies(x,'Lightning'))));assert.ok(p.outlets.every(id=>route(id).some(x=>S.seedsDiscard(x,'Lightning'))));assert.deepEqual(r.cards,B.buildDeck(filtered,opts).cards);
});
test('no fake complete package when the compatible discard outlet or supply is not owned',()=>{
 for(const remove of [r=>S.seedsDiscard(r,'Lightning'),r=>S.supplies(r,'Lightning')]){const inv=filtered.filter(row=>!route(row.gameplayId).some(remove));const r=legal(B.buildDeck(inv,{focusCardId:'base1-16',style:'competitive'}),inv);assert.deepEqual(r.plan.discardEngines,[]);}
});
test('focused Random explores both real routes without changing the requested anchor',()=>{
 const outputs=[1,5].map(randomSeed=>legal(B.buildDeck(rows,{focusCardId:'sv4-70',style:'random',randomSeed})));assert.ok(outputs.every(r=>r.cards.includes('sv4-70')));assert.ok(outputs.some(r=>r.plan.discardEngines.length));assert.ok(outputs.some(r=>r.plan.resourceEngines.length));
});
const core=require('../app/src/main/assets/tcgp-battle-core.js');
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
// Both the original Flaaffy and newer Eelektrik can supply this exact
// route; verify their executable outcomes on both seats.
for(const accelerator of ['swsh7-55','me2pt5-60'])for(const side of ['player','opponent'])test(side+' '+accelerator+' Lady -> Computer Search -> Dynamotor -> Zapdos is a real resource route',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:774,firstSide:'player',playerEnergyTypes:['Lightning'],opponentEnergyTypes:['Lightning']});s.phase='battle';s.activeSide=side;s.turnNumber=7;
 const us=s.sides[side],them=s.sides[side==='player'?'opponent':'player'];us.turnCount=4;us.active=slot(accelerator,'dynamotor');us.bench=[{...slot('base1-16','zapdos',{Lightning:3}),benchSlot:0}];us.hand=[{cardId:'sm6-109',uid:'lady'},{cardId:'base1-71',uid:'computer'},{cardId:'base1-95',uid:'switch'}];us.energySupply=Array(8).fill('Lightning');us.nextEnergyType='Lightning';us.discard=[];us.energyDiscard={};them.active=slot('base1-4','foe');them.bench=[];
 const action=(type,pred=()=>true)=>{const who=s.choiceSide||side;const a=core.legalActions(s,who).find(x=>x.type===type&&pred(x));assert.ok(a,`${type} not legal: ${JSON.stringify(core.legalActions(s,who))}`);core.applyAction(s,who,a);};
 const resolve=(pickEnergy=false)=>{let n=0;while(s.phase==='effectChoice'&&n++<30){const who=s.choiceSide||side;const actions=core.legalActions(s,who);const chosen=pickEnergy?actions.find(a=>!a.choiceSkip&&Number.isInteger(a.choiceHandIndex)&&C.cardById(us.hand[a.choiceHandIndex]?.cardId)?.basicEnergy):null;const a=chosen||actions.find(a=>!a.choiceSkip);assert.ok(a);core.applyAction(s,who,a);}assert.notEqual(s.phase,'effectChoice');};
 action('trainer',a=>a.cardId==='sm6-109');resolve();assert.ok(us.hand.filter(r=>C.cardById(r.cardId)?.basicEnergy).length>=2);
 action('trainer',a=>a.cardId==='base1-71');resolve(true);assert.equal((us.discard.filter(r=>C.cardById(r.cardId)?.basicEnergy).length+Number(us.energyDiscard.Lightning||0)),2);
 action('ability',a=>a.cardId===accelerator);resolve();assert.equal(us.bench[0].energy.Lightning,4);assert.equal((us.discard.filter(r=>C.cardById(r.cardId)?.basicEnergy).length+Number(us.energyDiscard.Lightning||0)),1);
 action('trainer',a=>a.cardId==='base1-95');resolve();assert.equal(us.active.cardId,'base1-16');assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===1));
});
