'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/tcg-classic-battle-data.js'),B=require('../app/src/main/assets/tcg-classic-deck-builder.js'),D=require('../app/src/main/assets/tcg-classic-decks.js'),S=require('../app/src/main/assets/tcg-deck-synergy.js');
const rows=C.CARDS.filter(c=>c.battleEnabled&&c.deckEligible!==false).map(c=>({gameplayId:c.id,quantity:4}));
const meta=id=>S.metadata(C.cardById(id)),route=id=>meta(id).resourceRoutes;
function legal(r,inv=rows){assert.ok(r.ok,r.errors?.join(' '));assert.ok(D.validateDraft(r.cards,inv,{requireFull:true}).ok);return r;}
test('metadata distinguishes resource origins and exact attachment restrictions across eras',()=>{
 const whale=C.cardById('sm9-160');assert.deepEqual(S.energyDemand(whale),{units:{Water:8},peak:8});
 for(const id of ['base1-2','bw7-31','swsh1-64','sv2-60'])assert.ok(route(id).some(r=>S.resourceMatch(r,whale,['Water'])),id);
 assert.ok(!route('swsh11-40').some(r=>S.resourceMatch(r,whale,['Water'])),'Swim Freely restriction');
 assert.ok(!route('swsh7-63').some(r=>S.resourceMatch(r,C.cardById('base1-2'),['Psychic','Water'])),'self-only attachment');
 assert.ok(!route('swsh1-64').some(r=>S.resourceMatch(r,whale,['Fire'])));
 assert.ok(route('SNAPFOUNJA-075').some(r=>S.supplies(r,'Water')&&!S.supplies(r,'Fire')));
 assert.ok(route('swsh2-156').some(r=>S.supplies(r,'Water')));
 assert.ok(!route('sm7-130').some(r=>S.supplies(r,'Water')),'discard is not Zone');
 assert.ok(!route('sv3-189').some(r=>S.supplies(r,'Water')),'conditional KO is not unconditional supply');
 assert.ok(!route('sm2-119').some(r=>S.supplies(r,'Water')),'Aqua Patch attaches, not hand supply');
 for(const row of rows)assert.ok(Array.isArray(meta(row.gameplayId).resourceRoutes));
});
test('Wailord focused competitive and random packages contain usable cross-era accelerator AND supply',()=>{
 for(const style of ['competitive','random']){
  const opts={focusCardId:'sm9-160',style,randomSeed:17};const r=legal(B.buildDeck(rows,opts));const pack=r.plan.resourceEngines[0];assert.ok(pack);assert.equal(pack.anchor,'sm9-160');assert.equal(pack.type,'Water');assert.ok(r.cards.includes(pack.anchor));assert.ok(r.cards.includes(pack.accelerator));assert.notEqual(C.cardById(pack.accelerator).setId,'sm9');assert.ok(pack.prerequisites.every(id=>r.cards.includes(id)));assert.ok(pack.sources.every(id=>r.cards.includes(id)&&route(id).some(x=>S.supplies(x,'Water'))));assert.ok(route(pack.accelerator).some(x=>S.resourceMatch(x,C.cardById(pack.anchor),r.energyTypes)));assert.deepEqual(r.cards,B.buildDeck(rows,opts).cards);
 }
});
test('a missing accelerator family or hand supply is not falsely reported as a complete package',()=>{
 const inv=rows.filter(row=>!meta(row.gameplayId).resourceRoutes.some(r=>S.supplies(r,'Water')));const r=legal(B.buildDeck(inv,{focusCardId:'sm9-160'}),inv);assert.deepEqual(r.plan.resourceEngines,[]);
});
test('Surging Sparks Mesprit needs both actual lake partners and Meowstic needs named Item',()=>{
 assert.deepEqual(meta('sv8-79').requiredPartnerNames,['Uxie','Azelf']);assert.deepEqual(meta('sv8-204').requiredPartnerNames,['Uxie','Azelf']);assert.deepEqual(meta('sv8-85').requiredTrainerNames,['Chill Teaser Toy']);
 for(const [focusCardId,names] of [['sv8-79',['Uxie','Azelf']],['sv8-85',['Chill Teaser Toy']]]){
  const opts={focusCardId,sets:['sv8']};const r=legal(B.buildDeck(rows,opts));assert.ok(r.cards.includes(focusCardId));for(const name of names){assert.ok(r.cards.some(id=>C.cardById(id).name===name));const inv=rows.filter(row=>C.cardById(row.gameplayId).name!==name);const missing=B.buildDeck(inv,opts);assert.equal(missing.ok,false);assert.match(missing.errors.join(' '),new RegExp(name));}
 }
});
const core=require('../app/src/main/assets/tcgp-battle-core.js');
const slot=(cardId,uid,energy={})=>({cardId,uid,stack:[cardId],damage:0,energy,specialEnergy:[],conditions:{},tool:null,extraTools:[],playedOnSideTurn:1});
for(const side of ['player','opponent'])test(side+' Water Lily to Ice Dance to Wailord Super Splash is a real battle route',()=>{
 const s=core.createBattle({format:'classic',playerDeck:C.CLASSIC30_LOANER_DECK,opponentDeck:C.CLASSIC30_LOANER_DECK,seed:773,firstSide:'player',playerEnergyTypes:['Water'],opponentEnergyTypes:['Water']});s.phase='battle';s.activeSide=side;s.turnNumber=7;
 const us=s.sides[side],them=s.sides[side==='player'?'opponent':'player'];
 us.turnCount=4;us.active=slot('swsh1-64','moth');us.bench=[{...slot('sm9-160','whale',{Water:2}),benchSlot:0}];us.hand=[{cardId:'SNAPFOUNJA-075',uid:'lily'},{cardId:'base1-95',uid:'switch'}];us.energySupply=Array(8).fill('Water');us.nextEnergyType='Water';us.discard=[];us.energyDiscard={};them.active=slot('base1-4','foe');them.bench=[];
 const action=(type,pred=()=>true)=>{const who=s.choiceSide||side;const a=core.legalActions(s,who).find(x=>x.type===type&&pred(x));assert.ok(a,`${type} not legal`);core.applyAction(s,who,a);};
 const resolve=()=>{let n=0;while(s.phase==='effectChoice'&&n++<30)action('effectChoice',a=>!a.choiceSkip);assert.notEqual(s.phase,'effectChoice');};
 for(let seed=1;seed<100000;seed++){const probe={rngState:seed};if([0,1,2].every(()=>core.random(probe)<.5)){s.rngState=seed;break;}}
 action('trainer',a=>a.cardId==='SNAPFOUNJA-075');resolve();assert.equal(us.hand.filter(r=>C.cardById(r.cardId)?.kind==='energy').length,3);
 for(let i=0;i<3;i++){action('ability',a=>a.cardId==='swsh1-64');resolve();}
 assert.equal(us.bench[0].energy.Water,5);action('trainer',a=>a.cardId==='base1-95');resolve();assert.equal(us.active.cardId,'sm9-160');assert.ok(core.legalActions(s,side).some(a=>a.type==='attack'&&a.attackIndex===0));
});
